/** Entregas por distrito: cantidad programada y avance. Lo usan Ruta y Resumen. */

import type { DistrictSummary } from "@/domain/delivery-summary"
import { cn } from "@/lib/utils"
import { Card } from "./filters"

export function DistrictSummaryCard({ districts }: { districts: readonly DistrictSummary[] }) {
  const max = Math.max(1, ...districts.map((d) => d.scheduled))
  return (
    <Card className="p-5">
      <h2 className="text-title-md">Entregas por distrito</h2>
      <ul className="mt-4 grid grid-cols-2 gap-x-5 gap-y-4 sm:gap-x-8 xl:grid-cols-3">
        {districts.map((d) => (
          <li key={d.slug} className={cn("flex flex-col gap-1.5", d.scheduled === 0 && "text-muted-foreground")}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="truncate text-body-md">{d.name}</span>
              <span className="text-title-md tabular-nums">{d.scheduled}</span>
            </div>
            {/* El largo compara distritos; la parte oscura es lo ya entregado. */}
            <div className="h-2 rounded-full bg-muted" aria-hidden>
              <div className="h-full overflow-hidden rounded-full bg-verde-suave" style={{ width: `${(d.scheduled / max) * 100}%` }}>
                <div
                  className="h-full bg-primary transition-[width] duration-500 motion-reduce:transition-none"
                  style={{ width: `${d.scheduled ? (d.completed / d.scheduled) * 100 : 0}%` }}
                />
              </div>
            </div>
            <p className="text-body-sm text-muted-foreground">
              {d.scheduled === 0 ? "Sin entregas" : `${d.completed} de ${d.scheduled} completadas`}
            </p>
          </li>
        ))}
      </ul>
    </Card>
  )
}
