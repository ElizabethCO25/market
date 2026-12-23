/** Panel → Lista de compra del sábado y ruta del domingo. */

import { TriangleAlert } from "lucide-react"
import type { Metadata } from "next"
import { Suspense } from "react"
import { Card, EmptyState, FilterChip, withParams } from "@/components/panel/filters"
import { PanelPageSkeleton } from "@/components/panel/page-skeleton"
import { PanelContent, PanelHeader } from "@/components/panel/panel-header"
import { SearchFilters } from "@/components/panel/search-filters"
import { OrderStatusPill, Tag } from "@/components/panel/status-pill"
import { balanceDueCents } from "@/domain/delivery"
import { formatPEN } from "@/domain/money"
import { formatGrams } from "@/domain/quantity"
import { dbDateFromKey, formatLimaDate, formatLimaShortDay, fromDbDate } from "@/domain/schedule"
import { deliveryDates } from "@/server/admin/orders"
import { getDb } from "@/server/db"
import { requireStaffPage } from "@/server/staff"
import { MoveButtons, NoteInput, PackedToggle, StopActions } from "./route-actions"

export const metadata: Metadata = { title: "Lista de compra y ruta del domingo" }

type SP = Record<string, string | string[] | undefined>
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

export default function Page({ searchParams }: PageProps<"/panel/ruta">) {
  return (
    <Suspense fallback={<PanelPageSkeleton />}>
      <RouteBoard searchParams={searchParams} />
    </Suspense>
  )
}

async function RouteBoard({ searchParams }: { searchParams: Promise<SP> }) {
  await requireStaffPage()
  const sp = await searchParams
  const current = { fecha: one(sp.fecha), vista: one(sp.vista), q: one(sp.q), promo: one(sp.promo) }
  const { keys, current: fecha } = await deliveryDates(current.fecha)
  const base = { ...current, fecha }
  const db = getDb()
  const deliveryDate = dbDateFromKey(fecha)
  // Entran a compra y ruta los pedidos con adelanto confirmado (o más avanzados).
  const orders = await db.order.findMany({
    where: { deliveryDate, status: { in: ["ADELANTO_CONFIRMADO", "EN_PREPARACION", "EN_CAMINO", "ENTREGADO"] } },
    include: { lines: true, payments: true },
    orderBy: [{ routeOrder: { sort: "asc", nulls: "last" } }, { districtSlug: "asc" }, { createdAt: "asc" }],
  })
  const pendingAdvance = await db.order.count({ where: { deliveryDate, status: "RECIBIDO" } })
  const notesRow = await db.setting.findUnique({ where: { key: `compra:${fecha}` } })
  const notes = (notesRow?.value as Record<string, string> | null) ?? {}

  const q = current.q?.toLowerCase().trim()
  const totals = new Map<string, { productId: string; name: string; grams: number; units: number; unitShort: string; promo: boolean }>()
  for (const o of orders)
    for (const l of o.lines) {
      const t = totals.get(l.productId) ?? { productId: l.productId, name: l.productName, grams: 0, units: 0, unitShort: l.unitShort, promo: false }
      if (l.quantityMode === "KG") t.grams += l.quantity
      else {
        t.units += l.quantity
        t.grams += l.estimatedGrams ?? 0
      }
      t.promo ||= l.compareAtPriceCents !== null
      totals.set(l.productId, t)
    }
  let shopping = Array.from(totals.values()).sort((a, b) => a.name.localeCompare(b.name, "es"))
  if (q) shopping = shopping.filter((s) => s.name.toLowerCase().includes(q))
  if (current.promo === "si") shopping = shopping.filter((s) => s.promo)
  if (current.promo === "no") shopping = shopping.filter((s) => !s.promo)
  const stops = q ? orders.filter((o) => o.code.toLowerCase().includes(q) || o.contactName.toLowerCase().includes(q)) : orders
  const view = current.vista === "ruta" ? "ruta" : "compra"
  const sunday = fromDbDate(deliveryDate)

  return (
    <>
      <PanelHeader title="Lista de compra y ruta del domingo" subtitle={`Sábado compra y armado · ${formatLimaShortDay(sunday)} entrega`}>
        <FilterChip href={withParams("/panel/ruta", base, { vista: undefined })} active={view === "compra"}>
          Lista de compra
        </FilterChip>
        <FilterChip href={withParams("/panel/ruta", base, { vista: "ruta" })} active={view === "ruta"}>
          Ruta del domingo
        </FilterChip>
      </PanelHeader>
      <PanelContent>
        <Card className="p-4">
          <SearchFilters
            placeholder="Buscar producto, pedido o cliente…"
            selects={[
              { name: "fecha", label: "Próxima entrega", options: keys.map((k) => ({ value: k, label: `Entrega ${formatLimaDate(fromDbDate(dbDateFromKey(k)))}` })) },
              {
                name: "promo",
                label: "Con o sin promo",
                options: [
                  { value: "si", label: "Con promoción" },
                  { value: "no", label: "Sin promoción" },
                ],
              },
            ]}
          />
        </Card>
        {pendingAdvance > 0 && (
          <p className="flex items-center gap-2 rounded-xl bg-kraft/50 p-4 text-body-md">
            <TriangleAlert className="size-5 shrink-0" aria-hidden />
            {pendingAdvance} pedido(s) siguen sin adelanto confirmado y no entran en la compra ni en la ruta.
          </p>
        )}
        {orders.length === 0 ? (
          <Card>
            <EmptyState title="Aún no hay pedidos confirmados para esta entrega">Los pedidos aparecen aquí cuando se confirma su adelanto.</EmptyState>
          </Card>
        ) : (
          <div className="grid items-start gap-5 xl:grid-cols-2">
            <Card className={`flex flex-col gap-4 p-5 ${view === "ruta" ? "hidden xl:flex" : ""}`}>
              <div className="flex items-baseline justify-between">
                <h2 className="text-headline-md">Compra del sábado</h2>
                <span className="text-body-sm text-muted-foreground">{shopping.length} productos sumados</span>
              </div>
              <ul className="flex flex-col gap-4">
                {shopping.map((s) => (
                  <li key={s.productId} className="flex flex-col gap-2 border-b border-border pb-4 last:border-0">
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-2 text-title-md">
                        {s.name} {s.promo && <Tag tone="green">Promo</Tag>}
                      </span>
                      <span className="text-title-md">
                        {s.grams > 0 ? formatGrams(s.grams) : ""}
                        {s.units > 0 ? ` (${s.units} ${s.unitShort})` : ""}
                      </span>
                    </div>
                    <NoteInput fecha={fecha} productId={s.productId} initial={notes[s.productId] ?? ""} />
                  </li>
                ))}
              </ul>
              <h3 className="mt-2 text-title-md">Checklist de armado</h3>
              <ul className="flex flex-col gap-2">
                {orders.map((o) => (
                  <li key={o.id}>
                    <PackedToggle orderId={o.id} packed={!!o.packedAt} label={`${o.code} · ${o.contactName} (${o.lines.length} ítems)`} />
                  </li>
                ))}
              </ul>
            </Card>

            <div className={`flex flex-col gap-4 ${view === "compra" ? "hidden xl:flex" : ""}`}>
              <p className="rounded-xl bg-kraft/50 p-4 text-body-md">
                {orders.length} paradas en la ventana del domingo. Ordena la ruta con las flechas; el orden queda guardado para el repartidor.
              </p>
              {stops.map((o, i) => {
                const due = balanceDueCents(o)
                return (
                  <Card key={o.id} className="flex flex-col gap-3 p-4">
                    <div className="flex items-start gap-3">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-label-lg text-primary-foreground">{i + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-title-md">
                          {o.districtName} · {o.code} {o.contactName}
                        </p>
                        <p className="text-body-sm text-muted-foreground">
                          {o.addressLine}
                          {o.addressReference ? ` · ${o.addressReference}` : ""} · Saldo {formatPEN(due)}
                        </p>
                        {o.promoSavingsCents > 0 && <Tag tone="green">Con promo (-{formatPEN(o.promoSavingsCents)})</Tag>}
                      </div>
                      <MoveButtons fecha={fecha} orderId={o.id} first={i === 0} last={i === stops.length - 1} />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <OrderStatusPill status={o.status} />
                      <StopActions code={o.code} phone={o.contactPhone} />
                    </div>
                  </Card>
                )
              })}
            </div>
          </div>
        )}
      </PanelContent>
    </>
  )
}
