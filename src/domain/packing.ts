/** Reglas del checklist de armado: cuándo un pedido se puede marcar como armado y qué datos conviene revisar. Ver decisión 0018. */

import type { OrderStatus } from "./order-status"
import { parseAddress } from "./route-plan"

/** Estados en los que el pedido todavía está en el local y se puede armar o desarmar. */
export const PACKABLE_STATUSES = ["ADELANTO_CONFIRMADO", "EN_PREPARACION"] as const satisfies readonly OrderStatus[]

export function isPackable(status: OrderStatus): boolean {
  return (PACKABLE_STATUSES as readonly OrderStatus[]).includes(status)
}

/** Un pedido que ya salió cuenta como armado aunque nadie haya marcado la casilla. */
export function isPacked(order: { status: OrderStatus; packedAt: Date | null }): boolean {
  return order.packedAt !== null || !isPackable(order.status)
}

/** true si se verificaron todos los productos del pedido, ni uno menos. */
export function allLinesChecked(lineIds: readonly string[], checked: readonly string[]): boolean {
  const set = new Set(checked)
  return lineIds.length > 0 && lineIds.every((id) => set.has(id))
}

export interface PackingCheckInput {
  inZone: boolean
  contactPhone: string
  addressLine: string
  finalTotalCents: number | null
  lines: readonly { sellMode: "KG" | "UNIT" | "BOTH" }[]
}

/** Avisos sobre los datos del pedido. No bloquean el armado: los resuelve Operación. */
export function packingAlerts(order: PackingCheckInput): string[] {
  const alerts: string[] = []
  if (order.finalTotalCents === null && order.lines.some((l) => l.sellMode !== "UNIT")) alerts.push("Falta registrar el total con peso real.")
  if (!/^(51)?9\d{8}$/.test(order.contactPhone.replace(/\D/g, ""))) alerts.push("El celular del cliente no parece válido.")
  if (parseAddress(order.addressLine).number === null) alerts.push("La dirección no tiene número.")
  if (!order.inZone) alerts.push("Está fuera de zona: confirma la cobertura.")
  return alerts
}
