/** Lista de compra de una entrega: la usan la pantalla de Ruta y la exportación a Excel. */

import "server-only"
import { ROUTE_STATUSES } from "@/domain/delivery-summary"
import { dbDateFromKey } from "@/domain/schedule"
import { buildShoppingList } from "@/domain/shopping-list"
import { getDb } from "../db"

/** Notas de merma o calibre guardadas para una entrega, por id de producto. */
export async function loadShoppingNotes(fecha: string): Promise<Record<string, string>> {
  const row = await getDb().setting.findUnique({ where: { key: `compra:${fecha}` } })
  return (row?.value as Record<string, string> | null) ?? {}
}

/** Productos sumados de los pedidos con adelanto confirmado, con sus notas. */
export async function loadShoppingList(fecha: string) {
  const [orders, notes] = await Promise.all([
    getDb().order.findMany({
      where: { deliveryDate: dbDateFromKey(fecha), status: { in: [...ROUTE_STATUSES] } },
      select: { lines: true },
    }),
    loadShoppingNotes(fecha),
  ])
  return { items: buildShoppingList(orders), notes, orderCount: orders.length }
}
