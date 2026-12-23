"use server"

/**
 * Server Actions del panel sobre pedidos: adelanto, cambios de estado, pagos y total final.
 * Las transiciones usan bloqueo optimista para que dos personas no pisen el mismo pedido.
 */

import { refresh } from "next/cache"
import { z } from "zod"
import { parseSoles } from "@/domain/money"
import type { ActionResult } from "@/features/types"
import { loadOrder, transition } from "../admin/order-transition"
import { AdminError, adminRun, audit } from "../admin/run"
import { getDb } from "../db"

const METHODS = ["YAPE", "PLIN", "TRANSFERENCIA", "EFECTIVO", "OTRO"] as const
const money = z.string().trim().min(1, "Ingresa un monto.").max(12)

const paymentSchema = z.object({
  orderId: z.uuid(),
  method: z.enum(METHODS),
  amount: money,
  reference: z.string().trim().max(80).optional().default(""),
})

/** Confirma el adelanto (pago manual por Yape/Plin/transferencia) y pasa el pedido a "Adelanto confirmado". */
export async function confirmAdvanceAction(input: z.input<typeof paymentSchema>): Promise<ActionResult<{ code: string }>> {
  return adminRun("OPERADOR", async (staff) => {
    const data = paymentSchema.parse(input)
    let amountCents: number
    try {
      amountCents = parseSoles(data.amount)
    } catch {
      throw new AdminError("Monto inválido.")
    }
    if (amountCents <= 0) throw new AdminError("El monto debe ser mayor a 0.")
    const order = await getDb().$transaction(async (tx) => {
      const order = await transition(tx, staff, data.orderId, "ADELANTO_CONFIRMADO", `Adelanto ${data.method.toLowerCase()}`)
      const payment = await tx.payment.create({
        data: {
          orderId: order.id,
          kind: "ADELANTO",
          method: data.method,
          amountCents,
          reference: data.reference || null,
          paidAt: new Date(),
          recordedById: staff.id,
        },
      })
      await audit(tx, staff, "pago.registrar", "pago", payment.id, null, {
        pedido: order.code,
        tipo: "ADELANTO",
        metodo: data.method,
        monto_centimos: amountCents,
      })
      return order
    })
    refresh()
    return { ok: true, data: { code: order.code } }
  })
}

const statusSchema = z.object({
  orderId: z.uuid(),
  to: z.enum(["EN_PREPARACION", "EN_CAMINO", "ENTREGADO", "CANCELADO"]),
  note: z.string().trim().max(300).optional().default(""),
})

/** Avanza o cancela un pedido respetando las transiciones permitidas. */
export async function changeOrderStatusAction(input: z.input<typeof statusSchema>): Promise<ActionResult<{ code: string }>> {
  return adminRun("OPERADOR", async (staff) => {
    const data = statusSchema.parse(input)
    if (data.to === "CANCELADO" && !data.note) throw new AdminError("Indica el motivo de la cancelación.")
    const order = await getDb().$transaction((tx) => transition(tx, staff, data.orderId, data.to, data.note))
    refresh()
    return { ok: true, data: { code: order.code } }
  })
}

const extraPaymentSchema = paymentSchema.extend({ kind: z.enum(["SALDO", "DEVOLUCION"]) })

/** Registra el cobro del saldo al entregar o una devolución. */
export async function registerPaymentAction(input: z.input<typeof extraPaymentSchema>): Promise<ActionResult> {
  return adminRun("OPERADOR", async (staff) => {
    const data = extraPaymentSchema.parse(input)
    let amountCents: number
    try {
      amountCents = parseSoles(data.amount)
    } catch {
      throw new AdminError("Monto inválido.")
    }
    if (amountCents <= 0) throw new AdminError("El monto debe ser mayor a 0.")
    await getDb().$transaction(async (tx) => {
      const order = await loadOrder(tx, data.orderId)
      if (data.kind === "SALDO" && order.status === "CANCELADO") throw new AdminError("El pedido está cancelado.")
      const payment = await tx.payment.create({
        data: {
          orderId: order.id,
          kind: data.kind,
          method: data.method,
          amountCents,
          reference: data.reference || null,
          paidAt: new Date(),
          recordedById: staff.id,
        },
      })
      await audit(tx, staff, "pago.registrar", "pago", payment.id, null, {
        pedido: order.code,
        tipo: data.kind,
        metodo: data.method,
        monto_centimos: amountCents,
      })
    })
    refresh()
    return { ok: true, data: null }
  })
}

const finalSchema = z.object({ orderId: z.uuid(), amount: money })

/** Registra el total final con el peso real; el saldo a cobrar se recalcula. */
export async function setFinalTotalAction(input: z.input<typeof finalSchema>): Promise<ActionResult> {
  return adminRun("OPERADOR", async (staff) => {
    const data = finalSchema.parse(input)
    let cents: number
    try {
      cents = parseSoles(data.amount)
    } catch {
      throw new AdminError("Monto inválido.")
    }
    if (cents <= 0) throw new AdminError("El total debe ser mayor a 0.")
    await getDb().$transaction(async (tx) => {
      const order = await loadOrder(tx, data.orderId)
      if (order.status === "ENTREGADO" || order.status === "CANCELADO") throw new AdminError("El pedido ya está cerrado.")
      await tx.order.update({ where: { id: order.id }, data: { finalTotalCents: cents } })
      await audit(tx, staff, "pedido.total_final", "pedido", order.id, { total_final_centimos: order.finalTotalCents }, { total_final_centimos: cents, codigo: order.code })
    })
    refresh()
    return { ok: true, data: null }
  })
}
