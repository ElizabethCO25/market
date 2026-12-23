/** Panel → Checklist de armado: verificar el contenido y los datos de cada pedido antes de que salga. Ver decisión 0018. */

import { ChevronDown, TriangleAlert } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { Card, EmptyState, FilterChip, withParams } from "@/components/panel/filters"
import { PanelPageSkeleton } from "@/components/panel/page-skeleton"
import { PanelContent, PanelHeader } from "@/components/panel/panel-header"
import { ScrollList } from "@/components/panel/scroll-list"
import { SearchFilters } from "@/components/panel/search-filters"
import { OrderStatusPill, Tag } from "@/components/panel/status-pill"
import { balanceDueCents } from "@/domain/delivery"
import { ROUTE_STATUSES } from "@/domain/delivery-summary"
import { formatPEN } from "@/domain/money"
import { isPackable, isPacked, packingAlerts } from "@/domain/packing"
import { dbDateFromKey, formatLimaDate, fromDbDate } from "@/domain/schedule"
import { packingQuantity } from "@/domain/shopping-list"
import { currentDeliveryKey } from "@/server/admin/delivery"
import { deliveryDates } from "@/server/admin/orders"
import { sortRoute } from "@/server/admin/route"
import { getDb } from "@/server/db"
import { requireStaffPage } from "@/server/staff"
import { PackingForm } from "./packing-actions"

export const metadata: Metadata = { title: "Checklist de armado" }

type SP = Record<string, string | string[] | undefined>
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

export default function Page({ searchParams }: PageProps<"/panel/armado">) {
  return (
    <Suspense fallback={<PanelPageSkeleton />}>
      <PackingBoard searchParams={searchParams} />
    </Suspense>
  )
}

function Count({ label, value }: { label: string; value: number }) {
  return (
    <Card className="flex flex-col gap-1 p-4">
      <p className="text-label-sm text-muted-foreground">{label}</p>
      <p className="text-headline-lg tabular-nums">{value}</p>
    </Card>
  )
}

async function PackingBoard({ searchParams }: { searchParams: Promise<SP> }) {
  await requireStaffPage()
  const sp = await searchParams
  const { keys, current: fecha } = await deliveryDates(one(sp.fecha), await currentDeliveryKey())
  const base = { fecha: one(sp.fecha), q: one(sp.q), ver: one(sp.ver) }
  const route = await getDb().order.findMany({
    where: { deliveryDate: dbDateFromKey(fecha), status: { in: [...ROUTE_STATUSES] } },
    include: { lines: { orderBy: { productName: "asc" } }, payments: true },
  })
  const all = sortRoute(route).map((order, i) => ({
    order,
    stop: i + 1,
    packed: isPacked(order),
    editable: isPackable(order.status),
    alerts: isPackable(order.status) ? packingAlerts(order) : [],
  }))
  const packedCount = all.filter((o) => o.packed).length
  const pending = all.filter((o) => !o.packed)
  const q = base.q?.toLowerCase().trim()
  // Primero lo que falta armar; dentro de cada grupo, en el orden de la ruta.
  const shown = [...pending, ...all.filter((o) => o.packed)].filter(
    ({ order: o, packed }) =>
      (base.ver === "pendientes" ? !packed : base.ver === "armados" ? packed : true) &&
      (!q || o.code.toLowerCase().includes(q) || o.contactName.toLowerCase().includes(q)),
  )

  return (
    <>
      <PanelHeader title="Checklist de armado" subtitle={`Entrega del ${formatLimaDate(fromDbDate(dbDateFromKey(fecha)))} · ${packedCount} de ${all.length} armados`}>
        <FilterChip href={withParams("/panel/armado", base, { ver: undefined })} active={base.ver !== "pendientes" && base.ver !== "armados"}>
          Todos
        </FilterChip>
        <FilterChip href={withParams("/panel/armado", base, { ver: "pendientes" })} active={base.ver === "pendientes"}>
          Por armar
        </FilterChip>
        <FilterChip href={withParams("/panel/armado", base, { ver: "armados" })} active={base.ver === "armados"}>
          Armados
        </FilterChip>
      </PanelHeader>
      <PanelContent>
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <Count label="Por armar" value={pending.length} />
          <Count label="Armados" value={packedCount} />
          <Count label="Productos por armar" value={pending.reduce((sum, o) => sum + o.order.lines.length, 0)} />
          <Count label="Pedidos con avisos" value={all.filter((o) => o.alerts.length > 0).length} />
        </div>
        <Card className="p-4">
          <SearchFilters
            placeholder="Buscar pedido o cliente…"
            selects={[
              { name: "fecha", label: "Entrega vigente", options: keys.map((k) => ({ value: k, label: `Entrega ${formatLimaDate(fromDbDate(dbDateFromKey(k)))}` })) },
            ]}
          />
        </Card>
        {shown.length === 0 ? (
          <Card>
            <EmptyState title={all.length === 0 ? "Aún no hay pedidos confirmados para esta entrega" : "No hay pedidos con ese filtro"}>
              {all.length === 0 && "Los pedidos aparecen aquí cuando se confirma su adelanto."}
            </EmptyState>
          </Card>
        ) : (
          <ScrollList label="Pedidos por armar y armados">
            <ul className="flex flex-col gap-3">
              {shown.map(({ order: o, stop, packed, editable, alerts }) => (
                <li key={o.id}>
                  <Card>
                    {/* Plegado para ver muchos pedidos a la vez; si la búsqueda deja uno solo, se abre. */}
                    <details className="group" open={shown.length === 1}>
                      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl p-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 [&::-webkit-details-marker]:hidden">
                        <div className="min-w-0 flex-1">
                          <h2 className="text-title-md">
                            {o.code} · {o.contactName}
                          </h2>
                          <p className="text-body-sm text-muted-foreground">
                            Parada {stop} · {o.districtName} · {o.lines.length} {o.lines.length === 1 ? "producto" : "productos"}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <OrderStatusPill status={o.status} />
                            {packed && <Tag tone="green">Armado</Tag>}
                            {alerts.length > 0 && <Tag tone="kraft">{alerts.length === 1 ? "1 aviso" : `${alerts.length} avisos`}</Tag>}
                          </div>
                        </div>
                        <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
                      </summary>
                      <div className="flex flex-col gap-4 px-4 pb-4">
                        <p className="text-body-sm text-muted-foreground">
                          {o.addressLine} · Saldo por cobrar {formatPEN(balanceDueCents(o))}
                        </p>
                        {o.notes && <p className="rounded-xl bg-muted/60 px-4 py-3 text-body-md">Nota del cliente: {o.notes}</p>}
                        {alerts.length > 0 && (
                          <div className="flex items-start gap-2 rounded-xl bg-kraft/50 px-4 py-3 text-body-md">
                            <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
                            <div>
                              <ul>
                                {alerts.map((a) => (
                                  <li key={a}>{a}</li>
                                ))}
                              </ul>
                              <Link href={`/panel/pedidos?fecha=${fecha}&id=${o.code}`} className="font-semibold underline underline-offset-4">
                                Revisar en Pedidos
                              </Link>
                            </div>
                          </div>
                        )}
                        <PackingForm
                          orderId={o.id}
                          packed={packed}
                          editable={editable}
                          lines={o.lines.map((l) => ({ id: l.id, name: l.productName, quantity: packingQuantity(l) }))}
                        />
                      </div>
                    </details>
                  </Card>
                </li>
              ))}
            </ul>
          </ScrollList>
        )}
      </PanelContent>
    </>
  )
}
