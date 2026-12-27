/** GET /panel/productos/exportar: catálogo completo (todas las categorías) y precios en Excel (queda auditado). */

import { buildCatalogXlsx, type CatalogXlsxRow } from "@/lib/catalog-xlsx"
import { detectPresentation, PRESENTATIONS } from "@/domain/presentation"
import { roleAtLeast } from "@/domain/staff-role"
import { limaDateKey } from "@/domain/schedule"
import { getDb, isDemoMode } from "@/server/db"
import { getStaffSession } from "@/server/staff"

export async function GET() {
  if (isDemoMode) return new Response("Sin base de datos", { status: 503 })
  const state = await getStaffSession()
  if (state.step !== "ready" || !roleAtLeast(state.staff.role, "OPERADOR")) return new Response("No autorizado", { status: 401 })
  const products = await getDb().product.findMany({
    where: { isActive: true },
    include: { category: true },
    orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }],
  })
  const rows: CatalogXlsxRow[] = products.map((p) => {
    const presentation = PRESENTATIONS.find((pr) => pr.id === detectPresentation(p.sellMode, p.unitShort))
    return {
      category: p.category.name,
      name: p.name,
      origin: p.origin,
      unitLabel: presentation ? presentation.unitLabel(p.unitWeightGrams ?? 0) : p.unitShort,
      priceCents: p.priceCents,
      compareAtPriceCents: p.compareAtPriceCents,
      isAvailable: p.isAvailable,
    }
  })
  const file = await buildCatalogXlsx(rows)
  await getDb().auditLog.create({ data: { actorId: state.staff.id, action: "productos.exportar", entity: "producto", after: { productos: rows.length } } })
  return new Response(file, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="catalogo-${limaDateKey(new Date())}.xlsx"`,
      "Cache-Control": "no-store",
    },
  })
}
