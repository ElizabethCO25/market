/** Reglas del reparto: saldo por cobrar y qué pedidos ve quien reparte. Ver decisión 0014. */

import type { OrderStatus } from "./order-status"

/** Estados visibles en la lista de repartos: listo para salir, en ruta y entregado. */
export const DELIVERY_STATUSES = ["EN_PREPARACION", "EN_CAMINO", "ENTREGADO"] as const satisfies readonly OrderStatus[]

export interface BalanceInput {
  totalCents: number
  /** Total con peso real; null si Operación aún no lo registra. */
  finalTotalCents: number | null
  payments: readonly { kind: "ADELANTO" | "SALDO" | "DEVOLUCION"; amountCents: number }[]
}

/** Saldo por cobrar: total final (o estimado) menos adelanto y saldo ya pagados. Nunca es negativo. */
export function balanceDueCents({ totalCents, finalTotalCents, payments }: BalanceInput): number {
  const paid = payments.filter((p) => p.kind !== "DEVOLUCION").reduce((sum, p) => sum + p.amountCents, 0)
  return Math.max(0, (finalTotalCents ?? totalCents) - paid)
}
