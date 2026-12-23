/** Resumen de la entrega vigente para Administración: programados, en ruta y completados. */

import "server-only"
import { summarizeDeliveries, type DeliverySummary } from "@/domain/delivery-summary"
import { dbDateFromKey } from "@/domain/schedule"
import { getDb } from "../db"
import { loadStoreSettings } from "../settings"
import { currentDeliveryKey } from "./delivery"

export interface LiveSummary extends DeliverySummary {
  fecha: string
  /** Momento de la lectura (ISO). */
  at: string
}

/** Lee los pedidos de la entrega vigente y los resume. No incluye datos personales. */
export async function loadLiveSummary(): Promise<LiveSummary> {
  const now = new Date()
  const [fecha, settings] = await Promise.all([currentDeliveryKey(now), loadStoreSettings()])
  const orders = await getDb().order.findMany({
    where: { deliveryDate: dbDateFromKey(fecha) },
    select: { status: true, districtSlug: true, districtName: true },
  })
  return { ...summarizeDeliveries(orders, settings.districts), fecha, at: now.toISOString() }
}
