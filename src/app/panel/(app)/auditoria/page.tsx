/** Panel → Auditoría (solo administración): registro de acciones con filtros por tipo, persona y fecha. */

import type { Metadata } from "next"
import { Suspense } from "react"
import { Card, EmptyState, FilterChip, td, th, withParams } from "@/components/panel/filters"
import { PanelPageSkeleton } from "@/components/panel/page-skeleton"
import { PanelContent, PanelHeader } from "@/components/panel/panel-header"
import { SearchFilters } from "@/components/panel/search-filters"
import { Tag } from "@/components/panel/status-pill"
import { formatPEN } from "@/domain/money"
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/domain/order-status"
import { formatLimaDateTime } from "@/domain/schedule"
import type { Prisma } from "@/generated/prisma/client"
import { getDb } from "@/server/db"
import { requireStaffPage } from "@/server/staff"

export const metadata: Metadata = { title: "Auditoría" }

type SP = Record<string, string | string[] | undefined>
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

const TYPES = {
  precios: { label: "Precios", prefixes: ["producto.", "importacion."] },
  estados: { label: "Estados", prefixes: ["pedido.", "pedido_fijo.", "incidencia.", "reclamo.", "ruta."] },
  pagos: { label: "Pagos", prefixes: ["pago."] },
  accesos: { label: "Configuración y accesos", prefixes: ["configuracion.", "personal.", "perfil."] },
} as const

const ACTION_LABEL: Record<string, string> = {
  "producto.precio": "Precio",
  "producto.editar": "Producto",
  "producto.crear": "Producto nuevo",
  "producto.disponibilidad": "Disponibilidad",
  "importacion.aplicar": "Importación",
  "importacion.revertir": "Reversión",
  "pedido.crear": "Pedido nuevo",
  "pedido.estado": "Estado",
  "pedido.total_final": "Total final",
  "pedido.armado": "Armado",
  "pago.registrar": "Pago",
  "configuracion.editar": "Configuración",
  "personal.rol": "Personal",
  "reclamo.responder": "Reclamo",
  "reclamo.estado": "Reclamo",
  "incidencia.resolver": "Incidencia",
  "incidencia.rechazar": "Incidencia",
  "incidencia.estado": "Incidencia",
  "pedido_fijo.pausa": "Pedido fijo",
  "pedido_fijo.generar": "Pedidos fijos",
  "ruta.ordenar": "Ruta",
  "perfil.eliminacion": "Datos personales",
}

type J = Record<string, unknown> | null

function daysAgo(days: number) {
  return new Date(Date.now() - days * 86_400_000)
}

/** Resume un valor JSON de auditoría en texto legible, sin exponer más datos de los necesarios. */
function summarize(v: J): string {
  if (!v) return "—"
  if (typeof v.precio_centimos === "number") return formatPEN(v.precio_centimos)
  if (typeof v.monto_centimos === "number") return formatPEN(v.monto_centimos)
  if (typeof v.total_final_centimos === "number") return formatPEN(v.total_final_centimos)
  if (typeof v.estado === "string") return ORDER_STATUS_LABEL[v.estado as OrderStatus] ?? v.estado.toLowerCase().replace(/_/g, " ")
  if (typeof v.code === "string") return v.origen === "pedido_fijo" ? "Registrado (pedido fijo)" : "Registrado"
  if (typeof v.rol === "string") return v.rol.toLowerCase()
  if (typeof v.disponible === "boolean") return v.disponible ? "Disponible" : "Agotado"
  if (typeof v.pausado === "boolean") return v.pausado ? "Pausado" : "Activo"
  if (typeof v.armado === "boolean") return v.armado ? "Armado" : "Pendiente"
  const entries = Object.entries(v).filter(([k]) => !["nombre", "codigo", "correo"].includes(k)).slice(0, 3)
  return entries.map(([k, val]) => `${k.replace(/_/g, " ")}: ${typeof val === "number" && k.endsWith("centimos") ? formatPEN(val) : String(val)}`).join(" · ") || "—"
}

function element(entity: string, before: J, after: J): string {
  const v = { ...(before ?? {}), ...(after ?? {}) } as Record<string, unknown>
  const name = (v.nombre ?? v.codigo ?? v.code ?? v.pedido ?? v.hoja ?? v.archivo ?? v.correo) as string | undefined
  return name ? `${name}` : entity.replace(/_/g, " ")
}

export default function Page({ searchParams }: PageProps<"/panel/auditoria">) {
  return (
    <Suspense fallback={<PanelPageSkeleton />}>
      <AuditBoard searchParams={searchParams} />
    </Suspense>
  )
}

async function AuditBoard({ searchParams }: { searchParams: Promise<SP> }) {
  await requireStaffPage("ADMINISTRADORA")
  const sp = await searchParams
  const current = { tipo: one(sp.tipo), actor: one(sp.actor), dias: one(sp.dias), q: one(sp.q) }
  const db = getDb()
  const type = current.tipo && current.tipo in TYPES ? TYPES[current.tipo as keyof typeof TYPES] : null
  const where: Prisma.AuditLogWhereInput = {}
  if (type) where.OR = type.prefixes.map((p) => ({ action: { startsWith: p } }))
  if (current.actor) where.actorId = current.actor
  const days = Number(current.dias)
  if (days > 0) where.createdAt = { gte: daysAgo(days) }
  const [logs, staff] = await Promise.all([
    db.auditLog.findMany({ where, orderBy: { createdAt: "desc" }, take: 200 }),
    db.profile.findMany({ where: { role: { not: "CLIENTE" } }, select: { id: true, fullName: true, email: true } }),
  ])
  const actorIds = Array.from(new Set(logs.map((l) => l.actorId).filter(Boolean))) as string[]
  const actors = new Map(
    (await db.profile.findMany({ where: { id: { in: actorIds } }, select: { id: true, fullName: true, email: true, role: true } })).map((p) => [
      p.id,
      p.role === "CLIENTE" ? "Cliente" : (p.fullName ?? p.email),
    ]),
  )
  const q = current.q?.toLowerCase().trim()
  const rows = logs
    .map((l) => ({
      l,
      element: element(l.entity, l.before as J, l.after as J),
      before: summarize(l.before as J),
      after: summarize(l.after as J),
      actor: l.actorId ? (actors.get(l.actorId) ?? "—") : "Sistema",
    }))
    .filter((r) => !q || `${r.element} ${r.before} ${r.after} ${r.actor}`.toLowerCase().includes(q))

  return (
    <>
      <PanelHeader title="Auditoría" subtitle="Historial de cambios en precios, estados, pagos, configuración y accesos">
        <FilterChip href={withParams("/panel/auditoria", current, { tipo: undefined })} active={!type}>
          Todos
        </FilterChip>
        {Object.entries(TYPES).map(([k, t]) => (
          <FilterChip key={k} href={withParams("/panel/auditoria", current, { tipo: k })} active={current.tipo === k}>
            {t.label}
          </FilterChip>
        ))}
      </PanelHeader>
      <PanelContent>
        <Card className="p-4">
          <SearchFilters
            placeholder="Buscar por producto, pedido o valor…"
            count={`Mostrando ${rows.length}${logs.length === 200 ? " (últimos 200)" : ""}`}
            selects={[
              { name: "actor", label: "Todos los responsables", options: staff.map((s) => ({ value: s.id, label: s.fullName ?? s.email })) },
              {
                name: "dias",
                label: "Todas las fechas",
                options: [
                  { value: "1", label: "Últimas 24 h" },
                  { value: "7", label: "Últimos 7 días" },
                  { value: "30", label: "Últimos 30 días" },
                ],
              },
            ]}
          />
        </Card>
        <Card className="overflow-hidden">
          {rows.length === 0 ? (
            <EmptyState title="Sin registros con estos filtros" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px]">
                <thead className="border-b border-border bg-muted/40">
                  <tr>
                    <th className={th}>Fecha y hora</th>
                    <th className={th}>Tipo</th>
                    <th className={th}>Responsable</th>
                    <th className={th}>Elemento</th>
                    <th className={th}>Valor anterior</th>
                    <th className={th}>Valor nuevo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map(({ l, element, before, after, actor }) => (
                    <tr key={l.id}>
                      <td className={`${td} text-muted-foreground`}>{formatLimaDateTime(l.createdAt)}</td>
                      <td className={td}>
                        <Tag>{ACTION_LABEL[l.action] ?? l.action}</Tag>
                      </td>
                      <td className={td}>{actor}</td>
                      <td className={`${td} max-w-[220px] truncate`}>{element}</td>
                      <td className={`${td} max-w-[200px] truncate text-muted-foreground`}>{before}</td>
                      <td className={`${td} max-w-[220px] truncate font-semibold text-verde-bosque`}>{after}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </PanelContent>
    </>
  )
}
