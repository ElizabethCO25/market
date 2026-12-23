/** Cambio de estado de un pedido dentro de una transacción. Lo comparten las acciones de pedidos y de reparto. */

import "server-only"
import { canTransition, ORDER_STATUS_LABEL, type OrderStatus } from "@/domain/order-status"
import type { Prisma } from "@/generated/prisma/client"
import type { Staff } from "../staff"
import { AdminError, audit } from "./run"

type Tx = Prisma.TransactionClient

/** Lee el pedido o lanza un error visible si no existe. */
export async function loadOrder(tx: Tx, orderId: string) {
  const order = await tx.order.findUnique({ where: { id: orderId } })
  if (!order) throw new AdminError("No encontramos el pedido.")
  return order
}

/** Devuelve al cliente el saldo a favor que usó en el pedido (cancelaciones). */
async function refundCredits(tx: Tx, orderId: string, profileId: string, code: string) {
  const used = await tx.creditEntry.findMany({ where: { orderId, amountCents: { lt: 0 } } })
  const refunded = await tx.creditEntry.count({ where: { orderId, amountCents: { gt: 0 }, note: { startsWith: "Devolución" } } })
  if (!used.length || refunded) return
  await tx.creditEntry.createMany({
    data: used.map((u) => ({
      profileId,
      orderId,
      reason: u.reason,
      amountCents: -u.amountCents,
      note: `Devolución por cancelación ${code}`,
    })),
  })
}

/** Pasa el pedido al estado `to` si la transición es válida; registra evento y auditoría. */
export async function transition(tx: Tx, staff: Staff, orderId: string, to: OrderStatus, note?: string) {
  const order = await loadOrder(tx, orderId)
  if (!canTransition(order.status, to)) {
    throw new AdminError(`No se puede pasar de ${ORDER_STATUS_LABEL[order.status]} a ${ORDER_STATUS_LABEL[to]}.`)
  }
  // Bloqueo optimista: si otra persona cambió el estado en paralelo, no se pisa.
  const updated = await tx.order.updateMany({ where: { id: orderId, status: order.status }, data: { status: to } })
  if (updated.count !== 1) throw new AdminError("El pedido cambió mientras lo editabas. Recarga e inténtalo otra vez.")
  await tx.orderEvent.create({ data: { orderId, fromStatus: order.status, toStatus: to, actorId: staff.id, note: note || null } })
  await audit(tx, staff, "pedido.estado", "pedido", orderId, { estado: order.status, codigo: order.code }, { estado: to, codigo: order.code })
  if (to === "CANCELADO") await refundCredits(tx, orderId, order.profileId, order.code)
  return order
}
