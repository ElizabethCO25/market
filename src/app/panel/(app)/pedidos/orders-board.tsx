/** Tablero de pedidos: tabla filtrable y panel de detalle del pedido seleccionado. */

import { CircleAlert, MessageCircle } from "lucide-react"
import Link from "next/link"
import { Card, EmptyState, FilterChip, td, th, withParams } from "@/components/panel/filters"
import { PanelContent, PanelHeader } from "@/components/panel/panel-header"
import { SearchFilters } from "@/components/panel/search-filters"
import { OrderStatusPill, Tag } from "@/components/panel/status-pill"
import { customerWhatsappUrl } from "@/config/brand"
import { formatPEN } from "@/domain/money"
import { ORDER_STATUS_LABEL, ORDER_STATUSES } from "@/domain/order-status"
import { formatGrams } from "@/domain/quantity"
import { dbDateFromKey, formatLimaDate, formatLimaDateTime, formatLimaShortDay, fromDbDate } from "@/domain/schedule"
import { currentDeliveryKey } from "@/server/admin/delivery"
import { deliveryDates, getAdminOrder, listAdminOrders, type AdminOrder } from "@/server/admin/orders"
import { requireStaffPage } from "@/server/staff"
import { OrderActions } from "./order-actions"

type SP = Record<string, string | string[] | undefined>
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

const PAYMENT_LABEL = { ADELANTO: "Adelanto", SALDO: "Saldo", DEVOLUCION: "Devolución" } as const

export async function OrdersBoard({ searchParams }: { searchParams: Promise<SP> }) {
  await requireStaffPage()
  const sp = await searchParams
  const current = { fecha: one(sp.fecha), estado: one(sp.estado), distrito: one(sp.distrito), q: one(sp.q), id: one(sp.id) }
  const { keys, current: fecha, settings } = await deliveryDates(current.fecha, await currentDeliveryKey())
  const { orders, counts, total, estado } = await listAdminOrders({ ...current, fecha })
  const selectedCode = current.id ?? orders[0]?.code
  const selected = selectedCode ? await getAdminOrder(selectedCode) : null
  const base = { ...current, fecha }

  return (
    <>
      <PanelHeader
        title="Pedidos"
        subtitle={`Entrega ${formatLimaShortDay(fromDbDate(dbDateFromKey(fecha))).toLowerCase()} · ${settings.deliveryWindow} h`}
      >
        <div className="-mx-1 flex max-w-full gap-2 overflow-x-auto px-1 scrollbar-none">
          <FilterChip href={withParams("/panel/pedidos", base, { estado: undefined, id: undefined })} active={!estado}>
            Todos ({total})
          </FilterChip>
          {ORDER_STATUSES.map((s) => (
            <FilterChip key={s} href={withParams("/panel/pedidos", base, { estado: s, id: undefined })} active={estado === s}>
              {ORDER_STATUS_LABEL[s]} ({counts[s]})
            </FilterChip>
          ))}
        </div>
      </PanelHeader>
      <PanelContent>
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
          <div className="flex min-w-0 flex-col gap-4">
            <Card className="p-4">
              <SearchFilters
                placeholder="Buscar por código, cliente o celular…"
                count={`${orders.length} pedidos`}
                selects={[
                  {
                    name: "fecha",
                    label: "Próxima entrega",
                    options: keys.map((k) => ({ value: k, label: `Entrega ${formatLimaDate(fromDbDate(dbDateFromKey(k)))}` })),
                  },
                  {
                    name: "distrito",
                    label: "Todos los distritos",
                    options: settings.districts.map((d) => ({ value: d.slug, label: d.name })),
                  },
                ]}
              />
            </Card>
            <Card className="overflow-hidden">
              {orders.length === 0 ? (
                <EmptyState title="No hay pedidos con estos filtros">Prueba con otra fecha de entrega o quita filtros.</EmptyState>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px]">
                    <thead className="border-b border-border bg-muted/40">
                      <tr>
                        <th className={th}>Código</th>
                        <th className={th}>Cliente</th>
                        <th className={th}>Distrito</th>
                        <th className={`${th} hidden 2xl:table-cell`}>Promoción</th>
                        <th className={th}>Total</th>
                        <th className={th}>Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {orders.map((o) => {
                        const active = o.code === selected?.code
                        return (
                          <tr key={o.id} className={active ? "bg-verde-suave/20" : "hover:bg-muted/40"}>
                            <td className={td}>
                              <Link
                                href={withParams("/panel/pedidos", base, { id: o.code })}
                                scroll={false}
                                aria-current={active ? "true" : undefined}
                                className="font-semibold text-primary underline-offset-4 hover:underline"
                              >
                                {o.code}
                              </Link>
                            </td>
                            <td className={td}>{o.contactName}</td>
                            <td className={`${td} text-muted-foreground`}>{o.districtName}</td>
                            <td className={`${td} hidden 2xl:table-cell`}>{o.promoSavingsCents > 0 ? <Tag tone="green">-{formatPEN(o.promoSavingsCents)}</Tag> : "—"}</td>
                            <td className={`${td} font-semibold`}>{formatPEN(o.totalCents)}</td>
                            <td className={td}>
                              <OrderStatusPill status={o.status} />
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
          {selected ? <OrderDetail order={selected} /> : null}
        </div>
      </PanelContent>
    </>
  )
}

function Row({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: "green" }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <span className={tone === "green" ? "text-verde-bosque" : "text-muted-foreground"}>{label}</span>
      <span className={strong ? "font-semibold" : tone === "green" ? "text-verde-bosque" : ""}>{value}</span>
    </div>
  )
}

function OrderDetail({ order }: { order: AdminOrder }) {
  const paid = (kind: "ADELANTO" | "SALDO" | "DEVOLUCION") =>
    order.payments.filter((p) => p.kind === kind).reduce((a, p) => a + p.amountCents, 0)
  const final = order.finalTotalCents ?? order.totalCents
  const pending = Math.max(0, final - paid("ADELANTO") - paid("SALDO"))
  return (
    <Card className="flex flex-col gap-5 p-5 xl:sticky xl:top-24">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-headline-md">Pedido {order.code}</h2>
          <p className="text-body-sm text-muted-foreground">
            {order.contactName} · {order.addressLine}, {order.districtName}
          </p>
          {order.addressReference && <p className="text-body-sm text-muted-foreground">Ref.: {order.addressReference}</p>}
          <a
            href={customerWhatsappUrl(order.contactPhone)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-label-lg text-verde-bosque underline-offset-4 hover:underline"
          >
            <MessageCircle className="size-4" aria-hidden /> {order.contactPhone}
          </a>
        </div>
        <OrderStatusPill status={order.status} />
      </div>

      <div className="rounded-xl border border-border bg-muted/30 p-4 text-body-md">
        <Row label={`Adelanto del 50 %`} value={formatPEN(order.advanceCents)} strong />
        <Row label="Saldo al entregar" value={formatPEN(order.balanceCents)} />
        {order.promoSavingsCents > 0 && <Row label="Ahorro por promociones" value={`-${formatPEN(order.promoSavingsCents)}`} tone="green" />}
        {order.creditsAppliedCents > 0 && <Row label="Saldo a favor aplicado" value={`-${formatPEN(order.creditsAppliedCents)}`} tone="green" />}
        <Row label={`Delivery (${order.inZone ? "en zona" : "fuera de zona"})`} value={order.deliveryFeeCents ? formatPEN(order.deliveryFeeCents) : "Gratis"} />
        <div className="my-2 h-px bg-border" />
        <Row label="Total estimado" value={formatPEN(order.totalCents)} strong />
        {order.finalTotalCents !== null && <Row label="Total final (peso real)" value={formatPEN(order.finalTotalCents)} strong />}
        <Row label="Pendiente de cobro" value={formatPEN(pending)} />
      </div>

      <ul className="divide-y divide-border text-body-md">
        {order.lines.map((l) => (
          <li key={l.id} className="flex items-center justify-between gap-3 py-2">
            <span>
              {l.quantityMode === "KG" ? formatGrams(l.quantity) : `${l.quantity} ${l.unitShort}`} {l.productName}
              {l.compareAtPriceCents && <Tag tone="green">Promo</Tag>}
            </span>
            <span className="font-medium">{formatPEN(l.subtotalCents)}</span>
          </li>
        ))}
      </ul>
      {order.notes && <p className="rounded-lg bg-kraft/40 p-3 text-body-sm">Nota del cliente: {order.notes}</p>}
      {order.incidents.length > 0 && (
        <Link href="/panel/incidencias" className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-body-sm text-destructive">
          <CircleAlert className="size-4" aria-hidden /> {order.incidents.length} incidencia(s) reportada(s)
        </Link>
      )}

      <OrderActions
        order={{
          id: order.id,
          code: order.code,
          status: order.status,
          advanceCents: order.advanceCents,
          pendingCents: pending,
          finalTotalCents: order.finalTotalCents,
        }}
      />

      {order.payments.length > 0 && (
        <div>
          <h3 className="mb-2 text-title-md">Pagos registrados</h3>
          <ul className="flex flex-col gap-1 text-body-sm">
            {order.payments.map((p) => (
              <li key={p.id} className="flex justify-between gap-3">
                <span>
                  {PAYMENT_LABEL[p.kind]} · {p.method.toLowerCase()} {p.reference ? `· ${p.reference}` : ""}
                  <span className="block text-muted-foreground">{formatLimaDateTime(p.paidAt)}</span>
                </span>
                <span className="font-medium">{formatPEN(p.amountCents)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <h3 className="mb-2 text-title-md">Cronología</h3>
        <ol className="flex flex-col gap-2 border-l-2 border-border pl-4 text-body-sm">
          {order.events.map((e) => (
            <li key={e.id}>
              <span className="font-medium">{ORDER_STATUS_LABEL[e.toStatus]}</span>
              <span className="text-muted-foreground"> · {formatLimaDateTime(e.createdAt)}</span>
              {e.note && <span className="block text-muted-foreground">{e.note}</span>}
            </li>
          ))}
        </ol>
      </div>
    </Card>
  )
}
