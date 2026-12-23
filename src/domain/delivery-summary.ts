/** Resumen de una entrega: pedidos programados, en ruta y completados, en total y por distrito. */

import type { OrderStatus } from "./order-status"
import type { District } from "./settings"

/** Pedidos que entran en la compra y en la ruta: con adelanto confirmado o más avanzados. */
export const ROUTE_STATUSES = ["ADELANTO_CONFIRMADO", "EN_PREPARACION", "EN_CAMINO", "ENTREGADO"] as const satisfies readonly OrderStatus[]

export interface DistrictSummary {
  slug: string
  name: string
  scheduled: number
  completed: number
}

export interface DeliverySummary {
  /** Entregas programadas: suma de por salir, en ruta y completadas. */
  scheduled: number
  waiting: number
  onTheWay: number
  completed: number
  /** Pedidos sin adelanto confirmado: todavía no están programados. */
  unconfirmed: number
  districts: DistrictSummary[]
}

/** Cuenta los pedidos de una fecha. Muestra todos los distritos de cobertura, aunque estén en cero, y los demás solo si tienen pedidos. */
export function summarizeDeliveries(
  orders: readonly { status: OrderStatus; districtSlug: string; districtName: string }[],
  districts: readonly District[],
): DeliverySummary {
  const rows = new Map<string, DistrictSummary>(
    districts.filter((d) => d.inZone).map((d) => [d.slug, { slug: d.slug, name: d.name, scheduled: 0, completed: 0 }]),
  )
  const summary: DeliverySummary = { scheduled: 0, waiting: 0, onTheWay: 0, completed: 0, unconfirmed: 0, districts: [] }
  for (const o of orders) {
    if (o.status === "CANCELADO") continue
    if (o.status === "RECIBIDO") {
      summary.unconfirmed += 1
      continue
    }
    const row = rows.get(o.districtSlug) ?? { slug: o.districtSlug, name: o.districtName, scheduled: 0, completed: 0 }
    row.scheduled += 1
    summary.scheduled += 1
    if (o.status === "ENTREGADO") {
      row.completed += 1
      summary.completed += 1
    } else if (o.status === "EN_CAMINO") summary.onTheWay += 1
    else summary.waiting += 1
    rows.set(o.districtSlug, row)
  }
  summary.districts = Array.from(rows.values())
  return summary
}
