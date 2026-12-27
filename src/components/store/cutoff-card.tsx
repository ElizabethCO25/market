"use client"

/**
 * Hero del home: cierre semanal de pedidos y entrega (decisión 0023, iteración 1 del home).
 *
 * Mantiene los datos operativos de siempre (cierre, cuenta regresiva, precios, envío, mínimos, "¿Cómo funciona?")
 * pero con el formato del diseño de Stitch: titular en serif, pastilla con cuenta regresiva y reloj decorativo.
 * Todo sale de la configuración de la tienda (`settings`); no hay días ni horas escritos a mano.
 */

import { CircleHelp, RefreshCw, Timer, Truck } from "lucide-react"
import { formatPEN } from "@/domain/money"
import { formatPricesUpdatedAt, formatRemaining, nextCutoff, weekdayName } from "@/domain/schedule"
import { useNowMinute } from "@/hooks/use-now"
import { useUI } from "@/stores/ui"
import { useStore } from "./store-provider"

/** Cierre semanal, cuenta regresiva, actualización de precios y acceso a "¿Cómo funciona?". */
export function CutoffCard({ onSeeHarvest }: { onSeeHarvest?: () => void }) {
  const { settings, catalog } = useStore()
  const setWelcomeOpen = useUI((s) => s.setWelcomeOpen)
  const now = useNowMinute()
  const cutoff = now ? nextCutoff(now, settings) : null
  const cutoffText = `${weekdayName(settings.cutoffWeekday)} a las ${String(settings.cutoffHour).padStart(2, "0")}:00`

  return (
    <section
      aria-label="Cierre de pedidos"
      className="flex flex-col gap-4 rounded-xl border border-kraft/40 bg-secondary p-5 shadow-card lg:p-8"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-3">
          <span
            className="inline-flex min-h-8 w-fit items-center gap-1.5 rounded-full bg-primary px-3 text-label-sm text-primary-foreground"
            aria-live="polite"
          >
            <Timer className="size-4" aria-hidden />
            {cutoff && now ? `Cierre en ${formatRemaining(now, cutoff)}` : "Calculando…"}
          </span>
          <h2 className="font-display text-headline-md text-balance text-primary sm:text-headline-lg lg:text-display-sm">
            Registra tu pedido y recibe lo más fresco este {weekdayName(settings.deliveryWeekday)}
          </h2>
          <p className="max-w-2xl text-body-md text-secondary-foreground/80">
            Tienes hasta el {cutoffText} para asegurar frutas y verduras selectas directo del agricultor.
          </p>
        </div>
        {/* Reloj decorativo: refuerza la idea de "cierre semanal" sin repetir el dato. */}
        <span
          aria-hidden
          className="hidden size-24 shrink-0 items-center justify-center rounded-full bg-card text-primary shadow-card sm:flex lg:size-28"
        >
          <Timer className="size-12 lg:size-14" strokeWidth={1.5} />
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {onSeeHarvest && (
          <button
            type="button"
            onClick={onSeeHarvest}
            className="inline-flex min-h-11 items-center rounded-full bg-primary px-4 text-label-lg text-primary-foreground hover:bg-primary/90"
          >
            Ver cosecha disponible
          </button>
        )}
        <button
          type="button"
          onClick={() => setWelcomeOpen(true)}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-card px-4 text-label-lg text-primary hover:bg-card/70"
        >
          <CircleHelp className="size-5" aria-hidden /> ¿Cómo funciona?
        </button>
      </div>

      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-kraft/30 pt-3 text-body-sm text-secondary-foreground/80">
        {catalog.pricesUpdatedAt && (
          <span className="inline-flex items-center gap-1.5">
            <RefreshCw className="size-4" aria-hidden /> Precios actualizados el {formatPricesUpdatedAt(new Date(catalog.pricesUpdatedAt))}
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <Truck className="size-4" aria-hidden /> Envío {formatPEN(settings.deliveryFeeCents)}
        </span>
        <span>
          Mín. {formatPEN(settings.minOrderCents).replace(",00", "")} · Gratis +{formatPEN(settings.freeShippingThresholdCents).replace(",00", "")}
        </span>
      </p>
    </section>
  )
}
