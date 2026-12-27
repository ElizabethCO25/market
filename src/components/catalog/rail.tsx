"use client"

/**
 * Carrusel horizontal de productos del home ("Lo que más pides", "Promociones", filas de Abarrotes y Limpieza).
 * Se separó de `catalog-view.tsx` en la iteración 1 del home (decisión 0023) para reutilizarlo en
 * "Completa tu mercado semanal" sin duplicar el scroll con `snap`.
 */

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { CatalogProduct } from "@/server/catalog"
import { ProductCard } from "./product-card"

export function Rail({
  id,
  title,
  subtitle,
  products,
  tone,
  action,
  count,
  headingLevel = 2,
}: {
  id: string
  title: string
  subtitle?: string
  products: CatalogProduct[]
  tone?: "accent"
  action?: { label: string; onClick: () => void }
  /** Total de productos de la categoría; se muestra como pastilla junto al título. */
  count?: number
  headingLevel?: 2 | 3
}) {
  if (products.length === 0) return null
  const Heading = headingLevel === 2 ? "h2" : "h3"
  return (
    <section
      aria-labelledby={`${id}-title`}
      className={cn("flex flex-col gap-3", tone === "accent" && "-mx-4 bg-accent/60 px-4 py-5 sm:-mx-6 sm:px-6 lg:mx-0 lg:rounded-xl lg:px-5")}
    >
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Heading
              id={`${id}-title`}
              className={cn(
                tone === "accent" || count !== undefined || headingLevel === 2 ? "font-display text-headline-lg" : "text-headline-md",
                tone === "accent" && "text-primary",
              )}
            >
              {title}
            </Heading>
            {count !== undefined && (
              <span className="rounded-full bg-secondary px-2.5 py-0.5 text-label-sm text-secondary-foreground">{count} productos</span>
            )}
          </div>
          {subtitle && <p className="text-body-sm text-muted-foreground">{subtitle}</p>}
        </div>
        {action && (
          <Button variant="link" size="sm" onClick={action.onClick}>
            {action.label}
          </Button>
        )}
      </div>
      <ul className="scrollbar-none -mx-4 flex sm:-mx-6 snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0">
        {products.map((p) => (
          <li key={p.id} className="snap-start">
            <ProductCard product={p} variant="rail" />
          </li>
        ))}
      </ul>
    </section>
  )
}
