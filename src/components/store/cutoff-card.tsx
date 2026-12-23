"use client"

/** Tarjeta del cierre semanal de pedidos y la entrega del domingo. */

import { CircleHelp, Clock, RefreshCw, Timer, Truck } from "lucide-react"
import { formatPEN } from "@/domain/money"
import { cutoffLabel, formatPricesUpdatedAt, formatRemaining, nextCutoff } from "@/domain/schedule"
import { useNowMinute } from "@/hooks/use-now"
import { useUI } from "@/stores/ui"
import { useStore } from "./store-provider"

/** Cierre semanal, cuenta regresiva, actualización de precios y acceso a "¿Cómo funciona?". */
export function CutoffCard() {
  const { settings, catalog } = useStore()
  const setWelcomeOpen = useUI((s) => s.setWelcomeOpen)
  const now = useNowMinute()
  const cutoff = now ? nextCutoff(now, settings) : null

  return (
    <section aria-label="Cierre de pedidos" className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-label-lg">
          <Clock className="size-5 text-primary" aria-hidden />
          Pedidos hasta {cutoffLabel(settings)}
        </p>
        <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-verde-bosque px-3 text-label-sm text-white" aria-live="polite">
          <Timer className="size-4" aria-hidden />
          {cutoff && now ? `Quedan ${formatRemaining(now, cutoff)}` : "Calculando…"}
        </span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-body-sm text-muted-foreground">
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {catalog.pricesUpdatedAt && (
            <span className="inline-flex items-center gap-1.5">
              <RefreshCw className="size-4" aria-hidden /> Precios actualizados el {formatPricesUpdatedAt(new Date(catalog.pricesUpdatedAt))}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <Truck className="size-4" aria-hidden /> Envío {formatPEN(settings.deliveryFeeCents)}
          </span>
        </span>
        <span>
          Mín. {formatPEN(settings.minOrderCents).replace(",00", "")} · Gratis +{formatPEN(settings.freeShippingThresholdCents).replace(",00", "")}
        </span>
      </div>
      <button
        type="button"
        onClick={() => setWelcomeOpen(true)}
        className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-full bg-accent px-4 text-label-lg text-accent-foreground hover:bg-accent/70"
      >
        <CircleHelp className="size-5" aria-hidden /> ¿Cómo funciona?
      </button>
    </section>
  )
}
