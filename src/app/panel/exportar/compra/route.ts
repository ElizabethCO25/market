/** GET /panel/exportar/compra: lista de compra de una entrega en Excel (desde Operación; queda auditado). */

import { roleAtLeast } from "@/domain/staff-role"
import { dbDateFromKey, formatLimaDate, fromDbDate } from "@/domain/schedule"
import { buildShoppingXlsx } from "@/lib/shopping-xlsx"
import { loadShoppingList } from "@/server/admin/shopping"
import { getDb, isDemoMode } from "@/server/db"
import { getStaffSession } from "@/server/staff"

export async function GET(request: Request) {
  if (isDemoMode) return new Response("Sin base de datos", { status: 503 })
  const state = await getStaffSession()
  if (state.step !== "ready" || !roleAtLeast(state.staff.role, "OPERADOR")) return new Response("No autorizado", { status: 401 })
  const fecha = new URL(request.url).searchParams.get("fecha") ?? ""
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || Number.isNaN(dbDateFromKey(fecha).getTime())) return new Response("Fecha inválida", { status: 400 })
  const { items, notes } = await loadShoppingList(fecha)
  const file = await buildShoppingXlsx({ title: `Lista de compra · entrega ${formatLimaDate(fromDbDate(dbDateFromKey(fecha)))}`, items, notes })
  await getDb().auditLog.create({ data: { actorId: state.staff.id, action: "compra.exportar", entity: "pedido", after: { fecha, productos: items.length } } })
  return new Response(file, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="lista-de-compra-${fecha}.xlsx"`,
      "Cache-Control": "no-store",
    },
  })
}
