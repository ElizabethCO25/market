"use client"

/** Listado de pedidos del cliente con estado y acceso al detalle. */

import { ChevronRight, Repeat, ShoppingBasket } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { PageSkeleton, RequireAuth } from "@/components/account/require-auth"
import { PageHeader } from "@/components/layout/page-header"
import { OrderTimeline, StatusBadge, statusMessage, TRACK_STEPS } from "@/components/orders/status"
import { useStore } from "@/components/store/store-provider"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { formatPEN } from "@/domain/money"
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/domain/order-status"
import { formatLimaShortDay } from "@/domain/schedule"
import { useOrders } from "@/features/gateway/provider"
import type { OrderDTO, Viewer } from "@/features/types"
import { useRepeatOrder } from "@/hooks/use-repeat-order"
import { cn } from "@/lib/utils"
import { StandingSummaryCard } from "../pedido-fijo/standing-summary-card"

export function OrdersPage() {
  return <RequireAuth>{(viewer) => <Orders viewer={viewer} />}</RequireAuth>
}

const FILTERS: (OrderStatus | "TODOS")[] = ["TODOS", ...TRACK_STEPS, "CANCELADO"]
const detailHref = (o: OrderDTO) => `/pedidos/detalle?codigo=${encodeURIComponent(o.code)}`

function Orders({ viewer }: { viewer: Viewer }) {
  const { data: orders, isPending, isError, refetch } = useOrders()
  const { settings } = useStore()
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("TODOS")
  const repeat = useRepeatOrder()

  if (isPending) return <PageSkeleton />
  const district = settings.districts.find((d) => d.slug === viewer.districtSlug)?.name
  const subtitle = [viewer.fullName, district].filter(Boolean).join(" · ")

  if (isError || !orders) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <p className="text-body-md">No pudimos cargar tus pedidos.</p>
        <Button variant="outline" className="mt-3" onClick={() => refetch()}>
          Reintentar
        </Button>
      </div>
    )
  }

  const active = orders.find((o) => o.status !== "ENTREGADO" && o.status !== "CANCELADO")
  const counts = new Map<string, number>()
  for (const o of orders) counts.set(o.status, (counts.get(o.status) ?? 0) + 1)
  const visible = filter === "TODOS" ? orders : orders.filter((o) => o.status === filter)

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader title="Mis pedidos" description={subtitle || undefined} />

      {orders.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card p-8 text-center shadow-card">
          <span className="flex size-14 items-center justify-center rounded-full bg-accent text-primary">
            <ShoppingBasket className="size-7" aria-hidden />
          </span>
          <p className="text-title-md">Aún no tienes pedidos</p>
          <p className="text-body-md text-muted-foreground">Arma tu canasta antes del cierre del viernes y recíbela el domingo.</p>
          <Button asChild>
            <Link href="/">Ir al catálogo</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
          <div className="flex min-w-0 flex-col gap-6">
            {active && <ActiveOrderCard order={active} />}

            <section className="flex flex-col gap-3" aria-labelledby="todos">
              <div className="flex items-baseline justify-between">
                <h2 id="todos" className="text-headline-md">
                  Todos mis pedidos
                </h2>
                <span className="text-body-sm text-muted-foreground">{orders.length} pedidos</span>
              </div>
              <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0">
                {FILTERS.filter((f) => f === "TODOS" || counts.get(f)).map((f) => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={filter === f}
                    onClick={() => setFilter(f)}
                    className={cn(
                      "min-h-10 shrink-0 rounded-full border px-4 text-label-lg whitespace-nowrap",
                      filter === f ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card",
                    )}
                  >
                    {f === "TODOS" ? "Todos" : ORDER_STATUS_LABEL[f]} ({f === "TODOS" ? orders.length : counts.get(f)})
                  </button>
                ))}
              </div>
              <ul className="flex flex-col gap-3">
                {visible.map((o) => (
                  <li key={o.id} className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-card">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-col gap-1">
                        <span className="text-title-md">Pedido {o.code}</span>
                        <span className="text-body-sm text-muted-foreground">
                          {formatLimaShortDay(new Date(o.deliveryDate))} · {o.lines.length} productos · {formatPEN(o.finalTotalCents ?? o.totalCents)}
                        </span>
                      </div>
                      <StatusBadge status={o.status} short />
                    </div>
                    {statusMessage(o) && <p className="text-body-md">{statusMessage(o)}</p>}
                    <div className="flex flex-wrap items-center gap-2">
                      <Button asChild variant="outline" size="sm">
                        <Link href={detailHref(o)}>
                          {o.status === "ENTREGADO" ? "Ver detalle y ayuda" : "Ver detalle"} <ChevronRight className="size-4" aria-hidden />
                        </Link>
                      </Button>
                      {(o.status === "ENTREGADO" || o.status === "CANCELADO") && (
                        <Button variant="secondary" size="sm" onClick={() => repeat(o.lines)}>
                          <Repeat className="size-4" aria-hidden /> Pedir lo mismo
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </div>
          <StandingSummaryCard />
        </div>
      )}
    </div>
  )
}

function ActiveOrderCard({ order }: { order: OrderDTO }) {
  const index = TRACK_STEPS.indexOf(order.status)
  const next = TRACK_STEPS[index + 1]
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-card" aria-labelledby="en-curso">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="en-curso" className="text-headline-md">
            Pedido {order.code}
          </h2>
          <p className="text-body-sm text-muted-foreground">
            {formatLimaShortDay(new Date(order.deliveryDate))} · {order.deliveryWindow} h · {formatPEN(order.totalCents)}
          </p>
        </div>
        <span className="rounded-full bg-accent px-3 py-1 text-label-sm text-accent-foreground">En curso</span>
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex justify-between text-body-sm">
          <span>
            Paso {index + 1} de 5 · <strong>{ORDER_STATUS_LABEL[order.status]}</strong>
          </span>
          <span className="text-muted-foreground">{(index + 1) * 20} %</span>
        </div>
        <Progress value={(index + 1) * 20} aria-label="Avance del pedido" />
        {next && <p className="text-body-sm text-muted-foreground">Próximo: {ORDER_STATUS_LABEL[next]}.</p>}
      </div>
      <OrderTimeline order={order} />
      <Button asChild variant="outline">
        <Link href={detailHref(order)}>
          Ver detalle <ChevronRight className="size-4" aria-hidden />
        </Link>
      </Button>
    </section>
  )
}
