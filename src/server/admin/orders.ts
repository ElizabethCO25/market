/** Lecturas del panel para el tablero de pedidos: fechas de entrega disponibles, listado filtrado y detalle. */

import "server-only"
import { dbDateFromKey, dbDateKey, limaDateKey, nextDeliveryDate } from "@/domain/schedule"
import { ORDER_STATUSES, type OrderStatus } from "@/domain/order-status"
import type { Prisma } from "@/generated/prisma/client"
import { getDb } from "../db"
import { loadStoreSettings } from "../settings"

export interface OrderFilters {
  fecha?: string
  estado?: string
  distrito?: string
  q?: string
}

/** Fechas de entrega recientes (para el selector) y la elegida. Por omisión, `fallback` o la próxima entrega para pedidos nuevos. */
export async function deliveryDates(selected?: string, fallback?: string) {
  const settings = await loadStoreSettings()
  const upcoming = limaDateKey(nextDeliveryDate(new Date(), settings))
  const rows = await getDb().order.findMany({
    distinct: ["deliveryDate"],
    select: { deliveryDate: true },
    orderBy: { deliveryDate: "desc" },
    take: 12,
  })
  const keys = Array.from(new Set([upcoming, ...(fallback ? [fallback] : []), ...rows.map((r) => dbDateKey(r.deliveryDate))])).sort().reverse()
  const current = selected && /^\d{4}-\d{2}-\d{2}$/.test(selected) ? selected : (fallback ?? upcoming)
  return { keys, current, upcoming, settings }
}

/** Pedidos de una fecha de entrega con filtros de estado, distrito y búsqueda (código, cliente o celular). */
export async function listAdminOrders(f: OrderFilters & { fecha: string }) {
  const where: Prisma.OrderWhereInput = { deliveryDate: dbDateFromKey(f.fecha) }
  if (f.distrito) where.districtSlug = f.distrito
  const q = f.q?.trim().slice(0, 60)
  if (q) {
    where.OR = [
      { code: { contains: q.toUpperCase() } },
      { contactName: { contains: q, mode: "insensitive" } },
      { contactPhone: { contains: q.replace(/\s/g, "") } },
    ]
  }
  const all = await getDb().order.findMany({
    where,
    select: {
      id: true,
      code: true,
      status: true,
      contactName: true,
      districtName: true,
      districtSlug: true,
      totalCents: true,
      promoSavingsCents: true,
      createdAt: true,
      routeOrder: true,
    },
    orderBy: { createdAt: "asc" },
  })
  const counts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>
  for (const o of all) counts[o.status] += 1
  const estado = ORDER_STATUSES.includes(f.estado as OrderStatus) ? (f.estado as OrderStatus) : undefined
  return { orders: estado ? all.filter((o) => o.status === estado) : all, counts, total: all.length, estado }
}

/** Detalle completo de un pedido para el panel (líneas, pagos, eventos, incidencias y cliente). */
export async function getAdminOrder(code: string) {
  return getDb().order.findUnique({
    where: { code: code.slice(0, 20) },
    include: {
      lines: { orderBy: { productName: "asc" } },
      events: { orderBy: { createdAt: "asc" } },
      payments: { orderBy: { paidAt: "asc" } },
      incidents: { orderBy: { createdAt: "desc" } },
      profile: { select: { email: true, phone: true, fullName: true } },
    },
  })
}

export type AdminOrder = NonNullable<Awaited<ReturnType<typeof getAdminOrder>>>
