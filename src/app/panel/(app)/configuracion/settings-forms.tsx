"use client"

/** Formularios de configuración de reglas de venta y envío. */

import { useState, useTransition } from "react"
import { toast } from "sonner"
import { centsToInput, inputClass, MiniField } from "@/components/panel/form-bits"
import { Button } from "@/components/ui/button"
import type { StoreSettings } from "@/domain/settings"
import { saveSettingsAction } from "@/server/actions/admin-ops"

const WEEKDAYS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"]

export function SettingsForm({ settings }: { settings: StoreSettings }) {
  const [pending, start] = useTransition()
  const [f, setF] = useState({
    minOrder: centsToInput(settings.minOrderCents),
    freeShipping: centsToInput(settings.freeShippingThresholdCents),
    deliveryFee: centsToInput(settings.deliveryFeeCents),
    outOfZoneFee: centsToInput(settings.outOfZoneFeeCents),
    cutoffWeekday: settings.cutoffWeekday,
    cutoffHour: settings.cutoffHour,
    deliveryWindow: settings.deliveryWindow,
    supportHours: settings.supportHours,
  })
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }))
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        start(async () => {
          const r = await saveSettingsAction(f)
          if (!r.ok) return void toast.error(r.error)
          toast.success("Configuración guardada", { description: "La tienda ya usa los nuevos valores." })
        })
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <MiniField label="Pedido mínimo (S/)" id="s-min">
          <input id="s-min" className={inputClass} inputMode="decimal" value={f.minOrder} onChange={(e) => set("minOrder", e.target.value)} />
        </MiniField>
        <MiniField label="Umbral envío gratis (S/)" id="s-free">
          <input id="s-free" className={inputClass} inputMode="decimal" value={f.freeShipping} onChange={(e) => set("freeShipping", e.target.value)} />
        </MiniField>
        <MiniField label="Envío en zona (S/)" id="s-fee">
          <input id="s-fee" className={inputClass} inputMode="decimal" value={f.deliveryFee} onChange={(e) => set("deliveryFee", e.target.value)} />
        </MiniField>
        <MiniField label="Envío fuera de zona (S/)" id="s-out">
          <input id="s-out" className={inputClass} inputMode="decimal" value={f.outOfZoneFee} onChange={(e) => set("outOfZoneFee", e.target.value)} />
        </MiniField>
        <MiniField label="Día de cierre semanal (Lima)" id="s-cut-day">
          <select id="s-cut-day" className={inputClass} value={f.cutoffWeekday} onChange={(e) => set("cutoffWeekday", Number(e.target.value))}>
            {WEEKDAYS.map((d, i) => (
              <option key={d} value={i}>
                {d}
              </option>
            ))}
          </select>
        </MiniField>
        <MiniField label="Hora de cierre" id="s-cut-hour">
          <select id="s-cut-hour" className={inputClass} value={f.cutoffHour} onChange={(e) => set("cutoffHour", Number(e.target.value))}>
            {Array.from({ length: 24 }, (_, i) => i + 1).map((h) => (
              <option key={h} value={h}>
                {String(h).padStart(2, "0")}:00
              </option>
            ))}
          </select>
        </MiniField>
        <MiniField label="Ventana de entrega del domingo" id="s-window">
          <input id="s-window" className={inputClass} value={f.deliveryWindow} onChange={(e) => set("deliveryWindow", e.target.value)} />
        </MiniField>
        <MiniField label="Atención por WhatsApp" id="s-support">
          <input id="s-support" className={inputClass} maxLength={80} value={f.supportHours} onChange={(e) => set("supportHours", e.target.value)} />
        </MiniField>
      </div>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Guardando…" : "Guardar configuración"}
      </Button>
    </form>
  )
}
