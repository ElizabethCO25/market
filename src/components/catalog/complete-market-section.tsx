"use client"

/**
 * Sección "Completa tu mercado semanal" (decisiones 0022 y 0023): Abarrotes y Limpieza visibles en el home,
 * debajo de las secciones de fruta y verdura, sin competir por su protagonismo.
 * Desde la iteración 1 del home se muestran como filas de productos ("Market Abarrotes", "Market Limpieza"),
 * igual que "Lo que más pides", con la cantidad de productos y el acceso "Mostrar todos".
 */

import { brand } from "@/config/brand"
import type { CatalogProduct } from "@/server/catalog"
import { Rail } from "./rail"

interface MarketSectionDef {
  categorySlug: string
  title: string
  /** Productos a destacar al inicio de la fila, por ser los más característicos; el resto se completa con el catálogo. */
  featuredSlugs: string[]
}

const SECTIONS: MarketSectionDef[] = [
  {
    categorySlug: "abarrotes",
    title: `${brand.name} Abarrotes`,
    featuredSlugs: ["atun-trozos-florida-6x140g", "fideos-tornillo-don-vittorio-250g"],
  },
  {
    categorySlug: "limpieza",
    title: `${brand.name} Limpieza`,
    featuredSlugs: ["lejia-sapolio-770ml", "detergente-polvo-marsella-2kg"],
  },
]

const ROW_SIZE = 8

export function CompleteMarketSection({
  products,
  onSelectCategory,
}: {
  products: CatalogProduct[]
  onSelectCategory: (categorySlug: string) => void
}) {
  const sections = SECTIONS.map((section) => ({
    ...section,
    items: products.filter((p) => p.categorySlug === section.categorySlug && p.isAvailable),
    total: products.filter((p) => p.categorySlug === section.categorySlug).length,
  })).filter((section) => section.items.length > 0)

  if (sections.length === 0) return null

  return (
    <section aria-labelledby="completa-mercado-title" className="flex flex-col gap-6 border-t border-border pt-8">
      <div>
        <p className="text-label-sm text-verde-bosque">Opcional en tu mismo envío</p>
        <h2 id="completa-mercado-title" className="font-display text-headline-lg">
          Completa tu mercado semanal
        </h2>
        <p className="text-body-md text-muted-foreground">
          Suma básicos de despensa o limpieza sin hacer otro pedido ni salir de casa.
        </p>
      </div>
      {sections.map((section) => {
        const bySlug = new Map(section.items.map((p) => [p.slug, p]))
        const picked = section.featuredSlugs.map((slug) => bySlug.get(slug)).filter((p): p is CatalogProduct => Boolean(p))
        const row = [...picked, ...section.items.filter((p) => !picked.includes(p))].slice(0, ROW_SIZE)
        return (
          <Rail
            key={section.categorySlug}
            id={`mercado-${section.categorySlug}`}
            headingLevel={3}
            title={section.title}
            count={section.total}
            products={row}
            action={{ label: "Mostrar todos", onClick: () => onSelectCategory(section.categorySlug) }}
          />
        )
      })}
    </section>
  )
}
