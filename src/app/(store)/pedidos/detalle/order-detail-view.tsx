"use client"

/** Detalle de un pedido del cliente: línea de tiempo, productos, pagos, cancelar, pedir lo mismo y convertirlo en pedido fijo. */

import { CircleCheck, Headset, MapPin, MessageCircle, Repeat, Scale, TriangleAlert, Truck } from "lucide-react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { PageSkeleton, RequireAuth } from "@/components/account/require-auth"
import { PageHeader } from "@/components/layout/page-header"
import { ConvertToStandingButton } from "@/components/orders/convert-standing-button"
import { lineQuantityText, minus, TotalRow } from "@/components/orders/order-parts"
import { OrderTimeline, StatusBadge, statusMessage } from "@/components/orders/status"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { whatsappUrl } from "@/config/brand"
import { formatPEN } from "@/domain/money"
import { formatGrams } from "@/domain/quantity"
import { formatLimaShortDay } from "@/domain/schedule"
import { useGateway, useOrder, useRefreshAccount } from "@/features/gateway/provider"
import { whatsappOrderMessage } from "@/features/orders"
import type { OrderDTO } from "@/features/types"
import { useRepeatOrder } from "@/hooks/use-repeat-order"
import { track } from "@/lib/analytics"
import { INCIDENT_TYPE_LABEL, RESOLUTION_LABEL } from "../reportar/incident-labels"

export function OrderDetailPage() {
  return <RequireAuth>{() => <Detail />}</RequireAuth>
}

function Detail() {
  const code = useSearchParams().get("codigo") ?? ""
  const { data: order, isPending, isError } = useOrder(code)
  if (isPending) return <PageSkeleton />
  if (isError || !order) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-16 text-center sm:px-6">
        <p className="text-title-md">No encontramos ese pedido en tu cuenta.</p>
        <Button asChild variant="outline">
          <Link href="/pedidos">Ver mis pedidos</Link>
        </Button>
      </div>
    )
  }
  return <OrderDetail order={order} />
}

function OrderDetail({ order }: { order: OrderDTO }) {
  const repeat = useRepeatOrder()
  const lastIncident = order.incidents[0]
  const adjustment = order.finalTotalCents !== null ? order.finalTotalCents - order.totalCents : 0
  const canReport = order.status !== "CANCELADO" && order.status !== "RECIBIDO"

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeader
          title={`Pedido ${order.code}`}
          description={`${formatLimaShortDay(new Date(order.deliveryDate))} · ${order.deliveryWindow} h`}
          backHref="/pedidos"
        />
        <Button asChild variant="outline" size="sm">
          <a
            href={whatsappUrl(whatsappOrderMessage(order, "ayuda"))}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track("whatsapp_opened", { source: "detalle_pedido" })}
          >
            <Headset className="size-4" aria-hidden /> Ayuda
          </a>
        </Button>
      </div>

      {lastIncident && lastIncident.status !== "RESUELTA" && lastIncident.status !== "RECHAZADA" && (
        <div className="flex gap-3 rounded-xl bg-accent p-4 text-accent-foreground" role="status">
          <CircleCheck className="mt-0.5 size-5 shrink-0" aria-hidden />
          <div>
            <p className="text-title-md">Reporte #INC-{String(lastIncident.number).padStart(3, "0")} registrado</p>
            <p className="text-body-md">
              {INCIDENT_TYPE_LABEL[lastIncident.type]} · Solución preferida: {RESOLUTION_LABEL[lastIncident.preferredResolution]}. Te
              escribiremos por WhatsApp.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-card">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-title-md">Estado del pedido</h2>
              <StatusBadge status={order.status} />
            </div>
            {statusMessage(order) && <p className="text-body-md text-muted-foreground">{statusMessage(order)}</p>}
            {order.status !== "CANCELADO" && <OrderTimeline order={order} />}
          </section>

          {adjustment !== 0 && (
            <section className="flex gap-3 rounded-xl border border-border bg-card p-5 shadow-card">
              <Scale className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              <div className="flex flex-1 flex-col gap-1">
                <div className="flex justify-between gap-3">
                  <h2 className="text-title-md">Ajuste por peso real</h2>
                  <span className="text-label-lg tabular-nums">
                    {adjustment > 0 ? "+ " : "- "}
                    {formatPEN(Math.abs(adjustment))}
                  </span>
                </div>
                <p className="text-body-md text-muted-foreground">
                  Al pesar tus productos frescos, el saldo contra entrega se ajustó según el peso exacto.
                </p>
              </div>
            </section>
          )}

          <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-card">
            <h2 className="text-title-md">Tu pedido ({order.lines.length})</h2>
            <ul className="divide-y divide-border">
              {order.lines.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 flex-col">
                    <span className="text-body-md">{l.productName}</span>
                    <span className="text-body-sm text-muted-foreground">
                      {lineQuantityText(l)}
                      {l.actualGrams && l.actualGrams !== l.estimatedGrams && ` · peso real ${formatGrams(l.actualGrams)}`}
                    </span>
                  </div>
                  <span className="text-label-lg tabular-nums">{formatPEN(l.actualSubtotalCents ?? l.subtotalCents)}</span>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <Button onClick={() => repeat(order.lines)}>
                <Repeat className="size-4" aria-hidden /> Pedir lo mismo
              </Button>
              <ConvertToStandingButton order={order} />
            </div>
          </section>

          {canReport && (
            <Link
              href={`/pedidos/reportar?codigo=${encodeURIComponent(order.code)}`}
              className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-card p-4 text-label-lg shadow-card hover:border-outline"
            >
              <TriangleAlert className="size-5 text-warning" aria-hidden /> Reportar un problema con este pedido
            </Link>
          )}
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24">
          <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-card">
            <h2 className="text-title-md">Tu pago</h2>
            <dl className="flex flex-col gap-2">
              <TotalRow label="Productos" value={formatPEN(order.subtotalCents)} tone="muted" />
              {order.promoSavingsCents > 0 && <TotalRow label="Ahorro por promociones" value={minus(order.promoSavingsCents)} tone="primary" />}
              {adjustment !== 0 && (
                <TotalRow label="Ajuste por peso real" value={`${adjustment > 0 ? "+ " : "- "}${formatPEN(Math.abs(adjustment))}`} tone="muted" />
              )}
              <TotalRow
                label={`Envío (${order.districtName})`}
                value={order.deliveryFeeCents ? formatPEN(order.deliveryFeeCents) : "Gratis"}
                tone="muted"
              />
              {order.credits.incidents > 0 && <TotalRow label="Saldo por incidencias" value={minus(order.credits.incidents)} tone="primary" />}
              {order.credits.referrals > 0 && <TotalRow label="Saldo por referidos" value={minus(order.credits.referrals)} tone="primary" />}
              <div className="border-t border-border pt-3">
                <TotalRow label={order.finalTotalCents !== null ? "Total final" : "Total estimado"} value={formatPEN(order.finalTotalCents ?? order.totalCents)} strong />
              </div>
              <TotalRow
                label="Adelanto 50 % (Yape / Plin)"
                value={`${formatPEN(order.advanceCents)} · ${order.advancePaidCents > 0 ? "Pagado" : "Pendiente"}`}
                tone="muted"
              />
              <TotalRow label="Saldo contra entrega" value={formatPEN((order.finalTotalCents ?? order.totalCents) - order.advanceCents)} tone="muted" />
            </dl>
          </section>

          <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-card">
            <h2 className="text-title-md">Detalles de la entrega</h2>
            <p className="flex gap-3 text-body-md">
              <Truck className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
              Reparto dominical · {order.deliveryWindow} h
            </p>
            <p className="flex gap-3 text-body-md">
              <MapPin className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
              <span>
                {order.addressLine}, {order.districtName}
                {order.addressReference && <span className="block text-body-sm text-muted-foreground">{order.addressReference}</span>}
              </span>
            </p>
          </section>

          <Button asChild variant="whatsapp" size="lg">
            <a
              href={whatsappUrl(whatsappOrderMessage(order, order.status === "RECIBIDO" ? "adelanto" : "ayuda"))}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => track("whatsapp_opened", { source: "detalle_pedido" })}
            >
              <MessageCircle className="size-5" aria-hidden /> Escribir por WhatsApp
            </a>
          </Button>
          {order.status === "RECIBIDO" && <CancelOrderButton code={order.code} />}
        </aside>
      </div>
    </div>
  )
}

function CancelOrderButton({ code }: { code: string }) {
  const gateway = useGateway()
  const refresh = useRefreshAccount()
  const [pending, setPending] = useState(false)
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" className="text-destructive">
          Cancelar pedido
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Cancelar el pedido {code}?</AlertDialogTitle>
          <AlertDialogDescription>
            Puedes cancelar sin costo antes del cierre semanal. Si usaste saldo a favor, vuelve a tu cuenta.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Mantener pedido</AlertDialogCancel>
          <AlertDialogAction
            disabled={pending}
            className="bg-destructive text-white hover:bg-destructive/90"
            onClick={async () => {
              setPending(true)
              const r = await gateway.cancelOrder(code)
              setPending(false)
              if (!r.ok) return toast.error(r.error)
              toast.success("Pedido cancelado")
              await refresh()
            }}
          >
            Sí, cancelar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
