/** Panel → Ruta del domingo: entregas por distrito, lista de compra (Excel y WhatsApp) y paradas en orden. Ver decisión 0016. */

import { Download, MessageCircle, PackageCheck, TriangleAlert } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { Card, EmptyState, FilterChip, withParams } from "@/components/panel/filters"
import { DistrictSummaryCard } from "@/components/panel/district-summary"
import { PanelPageSkeleton } from "@/components/panel/page-skeleton"
import { PanelContent, PanelHeader } from "@/components/panel/panel-header"
import { ScrollList } from "@/components/panel/scroll-list"
import { SearchFilters } from "@/components/panel/search-filters"
import { OrderStatusPill, Tag } from "@/components/panel/status-pill"
import { Button } from "@/components/ui/button"
import { whatsappShareUrl } from "@/config/brand"
import { balanceDueCents } from "@/domain/delivery"
import { ROUTE_STATUSES, summarizeDeliveries } from "@/domain/delivery-summary"
import { formatPEN } from "@/domain/money"
import { isPacked } from "@/domain/packing"
import { hasManualOrder } from "@/domain/route-plan"
import { dbDateFromKey, formatLimaDate, formatLimaShortDay, fromDbDate } from "@/domain/schedule"
import { buildShoppingList, formatKilos, shoppingListMessage, shoppingQuantity } from "@/domain/shopping-list"
import { currentDeliveryKey } from "@/server/admin/delivery"
import { deliveryDates } from "@/server/admin/orders"
import { routeOriginAddress, sortRoute } from "@/server/admin/route"
import { loadShoppingNotes } from "@/server/admin/shopping"
import { getDb } from "@/server/db"
import { loadStoreSettings } from "@/server/settings"
import { requireStaffPage } from "@/server/staff"
import { AutoOrderButton, MoveButtons, NoteInput, StopActions } from "./route-actions"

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
  const { keys, current: fecha } = await deliveryDates(current.fecha, await currentDeliveryKey())
  const base = { ...current, fecha }
  const db = getDb()
  const deliveryDate = dbDateFromKey(fecha)
  // Entran a compra y ruta los pedidos con adelanto confirmado (o más avanzados).
  const [route, unpaid, notes, settings] = await Promise.all([
    db.order.findMany({ where: { deliveryDate, status: { in: [...ROUTE_STATUSES] } }, include: { lines: true, payments: true } }),
    db.order.count({ where: { deliveryDate, status: "RECIBIDO" } }),
    loadShoppingNotes(fecha),
    loadStoreSettings(),
  ])
  const orders = sortRoute(route)
  const manual = hasManualOrder(orders)
  const summary = summarizeDeliveries(orders, settings.districts)
  const districtOrder = Array.from(new Set(orders.map((o) => o.districtName)))

  const q = current.q?.toLowerCase().trim()
  const fullList = buildShoppingList(orders)
  const totalGrams = fullList.reduce((sum, s) => sum + s.grams, 0)
  let shopping = fullList
  if (q) shopping = shopping.filter((s) => s.name.toLowerCase().includes(q))
  if (current.promo === "si") shopping = shopping.filter((s) => s.promo)
  if (current.promo === "no") shopping = shopping.filter((s) => !s.promo)
  const stops = orders
    .map((order, i) => ({ order, position: i + 1 }))
    .filter(({ order: o }) => !q || o.code.toLowerCase().includes(q) || o.contactName.toLowerCase().includes(q))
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
              { name: "fecha", label: "Entrega vigente", options: keys.map((k) => ({ value: k, label: `Entrega ${formatLimaDate(fromDbDate(dbDateFromKey(k)))}` })) },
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
        {unpaid > 0 && (
          <p className="flex items-center gap-2 rounded-xl bg-kraft/50 p-4 text-body-md">
            <TriangleAlert className="size-5 shrink-0" aria-hidden />
            {unpaid} pedido(s) siguen sin adelanto confirmado y no entran en la compra ni en la ruta.
          </p>
        )}
        {orders.length === 0 ? (
          <Card>
            <EmptyState title="Aún no hay pedidos confirmados para esta entrega">Los pedidos aparecen aquí cuando se confirma su adelanto.</EmptyState>
          </Card>
        ) : (
          <>
            <DistrictSummaryCard districts={summary.districts} />
            <div className="grid items-start gap-5 xl:grid-cols-2">
              <Card className={`flex flex-col gap-4 p-5 ${view === "ruta" ? "hidden xl:flex" : ""}`}>
                <div className="flex items-baseline justify-between">
                  <h2 className="text-headline-md">Compra del sábado</h2>
                  <span className="text-body-sm text-muted-foreground">{shopping.length} productos sumados</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button asChild size="sm">
                    <a
                      href={whatsappShareUrl(shoppingListMessage({ deliveryLabel: formatLimaShortDay(sunday), orderCount: orders.length, items: fullList, notes }))}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle className="size-4" aria-hidden /> Enviar por WhatsApp
                    </a>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <a href={`/panel/exportar/compra?fecha=${fecha}`} download>
                      <Download className="size-4" aria-hidden /> Exportar a Excel
                    </a>
                  </Button>
                  {shopping.length < fullList.length && (
                    <span className="text-body-sm text-muted-foreground">Se envía la lista completa, sin filtros.</span>
                  )}
                </div>
                <ScrollList label="Productos por comprar">
                  <ul className="flex flex-col gap-4">
                    {shopping.map((s) => (
                      <li key={s.productId} className="flex flex-col gap-2 border-b border-border pb-4 last:border-0">
                        <div className="flex items-center justify-between gap-3">
                          <span className="flex items-center gap-2 text-title-md">
                            {s.name} {s.promo && <Tag tone="green">Promo</Tag>}
                          </span>
                          <span className="text-title-md">
                            {shoppingQuantity(s)}
                          </span>
                        </div>
                        <NoteInput fecha={fecha} productId={s.productId} initial={notes[s.productId] ?? ""} />
                      </li>
                    ))}
                  </ul>
                </ScrollList>
                {totalGrams > 0 && (
                  <p className="flex items-center justify-between rounded-xl bg-muted/60 px-4 py-3">
                    <span className="text-body-md">Peso total estimado</span>
                    <span className="text-title-md">{formatKilos(totalGrams)}</span>
                  </p>
                )}
                <Button asChild variant="outline">
                  <Link href={`/panel/armado?fecha=${fecha}`}>
                    <PackageCheck className="size-5" aria-hidden /> Checklist de armado: {orders.filter(isPacked).length} de {orders.length}
                  </Link>
                </Button>
              </Card>

              <div className={`flex flex-col gap-4 ${view === "compra" ? "hidden xl:flex" : ""}`}>
                <Card className="flex flex-col gap-2 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-headline-md">{orders.length === 1 ? "1 parada" : `${orders.length} paradas`}</h2>
                    {manual ? <AutoOrderButton fecha={fecha} /> : <Tag tone="green">Orden automático</Tag>}
                  </div>
                  <p className="text-body-md">Sale de {routeOriginAddress()}.</p>
                  <p className="text-body-md text-muted-foreground">
                    {manual
                      ? "Orden definido a mano. Los pedidos nuevos se agregan junto a los de su distrito."
                      : `Recorrido: ${districtOrder.join(", ")}. Puedes cambiar cualquier parada; el orden queda guardado para el repartidor.`}
                  </p>
                </Card>
                <ScrollList label="Paradas de la ruta" className="flex flex-col gap-4">
                  {stops.map(({ order: o, position }) => {
                    const due = balanceDueCents(o)
                    return (
                      <Card key={o.id} className="flex shrink-0 flex-col gap-3 p-4">
                        <div className="flex flex-wrap items-start gap-3 sm:flex-nowrap">
                          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-label-lg text-primary-foreground">{position}</span>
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
                          <MoveButtons fecha={fecha} orderId={o.id} code={o.code} position={position} total={orders.length} />
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <OrderStatusPill status={o.status} />
                          <StopActions code={o.code} phone={o.contactPhone} />
                        </div>
                      </Card>
                    )
                  })}
                </ScrollList>
              </div>
            </div>
          </>
        )}
      </PanelContent>
    </>
  )
}
