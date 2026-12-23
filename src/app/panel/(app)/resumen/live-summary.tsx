"use client"

/** Resumen de la entrega vigente que se actualiza solo. Ver decisión 0017. */

import { useEffect, useState } from "react"
import { DistrictSummaryCard } from "@/components/panel/district-summary"
import { Card } from "@/components/panel/filters"
import { PanelContent, PanelHeader } from "@/components/panel/panel-header"
import { dbDateFromKey, formatLimaDate, fromDbDate, limaParts } from "@/domain/schedule"
import type { LiveSummary } from "@/server/admin/summary"

/** Cada cuánto se consultan las cifras con la pestaña visible. */
const REFRESH_MS = 5_000

const clock = (iso: string) => {
  const p = limaParts(new Date(iso))
  return [p.hour, p.minute, new Date(iso).getUTCSeconds()].map((n) => String(n).padStart(2, "0")).join(":")
}

function Stat({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <Card className="flex flex-col gap-1 p-4">
      <p className="text-label-sm text-muted-foreground">{label}</p>
      <p className="text-headline-lg tabular-nums">{value}</p>
      <p className="text-body-sm text-muted-foreground">{hint}</p>
    </Card>
  )
}

export function LiveSummaryView({ initial }: { initial: LiveSummary }) {
  const [data, setData] = useState(initial)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const abort = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    let running = false
    // Encadena consultas en vez de usar un intervalo: una red lenta no las acumula.
    const refresh = async () => {
      clearTimeout(timer)
      if (running || document.hidden) return
      running = true
      try {
        const res = await fetch("/panel/resumen/datos", { cache: "no-store", signal: abort.signal })
        if (!res.ok) throw new Error(String(res.status))
        setData((await res.json()) as LiveSummary)
        setFailed(false)
      } catch {
        if (!abort.signal.aborted) setFailed(true)
      }
      running = false
      if (!abort.signal.aborted) timer = setTimeout(refresh, REFRESH_MS)
    }
    timer = setTimeout(refresh, REFRESH_MS)
    document.addEventListener("visibilitychange", refresh)
    return () => {
      abort.abort()
      clearTimeout(timer)
      document.removeEventListener("visibilitychange", refresh)
    }
  }, [])

  const percent = data.scheduled ? Math.round((data.completed / data.scheduled) * 100) : 0
  return (
    <>
      <PanelHeader title="Resumen de entregas" subtitle={`Entrega del ${formatLimaDate(fromDbDate(dbDateFromKey(data.fecha)))}`}>
        <p className={`text-body-sm ${failed ? "text-destructive" : "text-muted-foreground"}`} role={failed ? "alert" : undefined}>
          {failed ? `Sin conexión con el servidor. Últimos datos: ${clock(data.at)}` : `En vivo · actualizado ${clock(data.at)}`}
        </p>
      </PanelHeader>
      <PanelContent>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="Programados" value={data.scheduled} hint="Con adelanto confirmado" />
          <Stat label="Por salir" value={data.waiting} hint="Por preparar o en preparación" />
          <Stat label="En ruta" value={data.onTheWay} hint="Con el repartidor" />
          <Stat label="Completados" value={data.completed} hint={`${percent} % de los programados`} />
        </div>
        {data.unconfirmed > 0 && (
          <p className="rounded-xl bg-kraft/50 p-4 text-body-md">
            {data.unconfirmed === 1 ? "1 pedido sin adelanto confirmado, aún no programado." : `${data.unconfirmed} pedidos sin adelanto confirmado, aún no programados.`}
          </p>
        )}
        <DistrictSummaryCard districts={data.districts} />
      </PanelContent>
    </>
  )
}
