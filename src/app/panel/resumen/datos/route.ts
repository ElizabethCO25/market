/** GET /panel/resumen/datos: cifras de la entrega vigente que la pantalla Resumen consulta cada pocos segundos. */

import { loadLiveSummary } from "@/server/admin/summary"
import { isDemoMode } from "@/server/db"
import { getStaffSession } from "@/server/staff"

export async function GET() {
  if (isDemoMode) return new Response("Sin base de datos", { status: 503 })
  const state = await getStaffSession()
  if (state.step !== "ready" || state.staff.role !== "ADMINISTRADORA") return new Response("No autorizado", { status: 401 })
  return Response.json(await loadLiveSummary(), { headers: { "Cache-Control": "no-store" } })
}
