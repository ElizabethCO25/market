"use server"

/**
 * Server Actions del reparto (rol mínimo Repartidor): salir a entregar y registrar la entrega con su cobro.
 * Solo operan sobre pedidos del día de reparto vigente. Ver decisión 0014.
 */

import { refresh } from "next/cache"
import { z } from "zod"
import { balanceDueCents } from "@/domain/delivery"
import { formatPEN } from "@/domain/money"
import { dbDateKey } from "@/domain/schedule"
import type { ActionResult } from "@/features/types"
import type { Prisma } from "@/generated/prisma/client"
import { currentDeliveryKey } from "../admin/delivery"
import { loadOrder, transition } from "../admin/order-transition"
import { AdminError, adminRun, audit } from "../admin/run"
import { getDb } from "../db"

/** Rechaza pedidos de otra fecha: el identificador llega del navegador y no se confía en él. */
async function requireToday(tx: Prisma.TransactionClient, orderId: string, today: string) {
  const order = await loadOrder(tx, orderId)
  if (dbDateKey(order.deliveryDate) !== today) throw new AdminError("El pedido no es de la fecha de reparto vigente.")
}

/** Pasa un pedido armado a "En ruta". */
export async function startDeliveryAction(orderId: string): Promise<ActionResult> {
  return adminRun("REPARTIDOR", async (staff) => {
    const id = z.uuid().parse(orderId)
    const today = await currentDeliveryKey()
    await getDb().$transaction(async (tx) => {
      await requireToday(tx, id, today)
      await transition(tx, staff, id, "EN_CAMINO")
    })
    refresh()
    return { ok: true, data: null }
  })
}

const completeSchema = z.object({
  orderId: z.uuid(),
  /** Saldo que vio quien reparte; si cambió, se rechaza para no registrar un cobro distinto. */
  expectedCents: z.number().int().min(0),
  method: z.enum(["YAPE", "PLIN", "TRANSFERENCIA", "EFECTIVO"]).optional(),
})

/** Marca el pedido como entregado y registra el cobro del saldo completo, si lo hay, en una sola operación. */
export async function completeDeliveryAction(input: z.input<typeof completeSchema>): Promise<ActionResult> {
  return adminRun("REPARTIDOR", async (staff) => {
    const data = completeSchema.parse(input)
    const today = await currentDeliveryKey()
    await getDb().$transaction(async (tx) => {
      await requireToday(tx, data.orderId, today)
      // Primero el estado: bloquea el pedido y evita un cobro doble si se pulsa dos veces.
      const { code } = await transition(tx, staff, data.orderId, "ENTREGADO")
      const order = await tx.order.findUniqueOrThrow({ where: { id: data.orderId }, include: { payments: true } })
      const due = balanceDueCents(order)
      if (due !== data.expectedCents) throw new AdminError(`El saldo cambió a ${formatPEN(due)}. Recarga antes de cobrar.`)
      if (due === 0) return
      if (!data.method) throw new AdminError("Elige cómo pagó el cliente.")
      const payment = await tx.payment.create({
        data: { orderId: order.id, kind: "SALDO", method: data.method, amountCents: due, paidAt: new Date(), recordedById: staff.id },
      })
      await audit(tx, staff, "pago.registrar", "pago", payment.id, null, {
        pedido: code,
        tipo: "SALDO",
        metodo: data.method,
        monto_centimos: due,
      })
    })
    refresh()
    return { ok: true, data: null }
  })
}
