/** Lectura de los repartos del día para el rol Repartidor. Entrega solo los datos necesarios para repartir. */

import "server-only"
import { balanceDueCents, DELIVERY_STATUSES } from "@/domain/delivery"
import { dbDateFromKey, deliveryDateForCutoff, limaDateKey } from "@/domain/schedule"
import { getDb } from "../db"
import { loadStoreSettings } from "../settings"

/**
 * Fecha de reparto vigente: hoy si es día de entrega; si no, el siguiente día de entrega.
 * No es `nextDeliveryDate`, que tras el cierre de pedidos ya apunta a la semana siguiente.
 */
export async function currentDeliveryKey(now = new Date()): Promise<string> {
  return limaDateKey(deliveryDateForCutoff(now, await loadStoreSettings()))
}

/** Paradas del día en el orden de la ruta. Las entregadas no incluyen dirección ni teléfono. */
export async function listDeliveries() {
  const fecha = await currentDeliveryKey()
  const orders = await getDb().order.findMany({
    where: { deliveryDate: dbDateFromKey(fecha), status: { in: [...DELIVERY_STATUSES] } },
    select: {
      id: true,
      code: true,
      status: true,
      contactName: true,
      contactPhone: true,
      districtName: true,
      addressLine: true,
      addressReference: true,
      totalCents: true,
      finalTotalCents: true,
      payments: { select: { kind: true, amountCents: true } },
      _count: { select: { lines: true } },
    },
    orderBy: [{ routeOrder: { sort: "asc", nulls: "last" } }, { districtSlug: "asc" }, { createdAt: "asc" }],
  })
  const stops = orders.map((o, i) => ({
    id: o.id,
    code: o.code,
    position: i + 1,
    status: o.status,
    contactName: o.contactName,
    districtName: o.districtName,
    items: o._count.lines,
    dueCents: balanceDueCents(o),
    hasFinalTotal: o.finalTotalCents !== null,
    contact:
      o.status === "ENTREGADO" ? null : { phone: o.contactPhone, addressLine: o.addressLine, addressReference: o.addressReference },
  }))
  return { fecha, stops }
}

export type DeliveryStop = Awaited<ReturnType<typeof listDeliveries>>["stops"][number]
