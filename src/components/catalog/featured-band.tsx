"use client"

/**
 * Banda oscura "Selección top · Germinados y brotes vivos" del home (iteración 1, decisión 0023).
 *
 * Destaca la categoría Germinados (producto diferencial de difícil acceso) con 3 productos reales del catálogo,
 * disponibles primero. En móvil las tarjetas se desplazan en horizontal; en escritorio van en 3 columnas.
 */

import Image from "next/image"
import { Button } from "@/components/ui/button"
import { assetPath } from "@/lib/asset"
import type { CatalogProduct } from "@/server/catalog"
import { ProductCard } from "./product-card"

export function FeaturedBand({ products, onSeeAll }: { products: CatalogProduct[]; onSeeAll: () => void }) {
  const items = products.filter((p) => p.categorySlug === "germinados")
  // Primero los disponibles y con foto; los agotados o sin foto solo completan si faltan.
  const rank = (p: CatalogProduct) => (p.isAvailable ? 0 : 2) + (p.imageUrl ? 0 : 1)
  const picked = [...items].sort((a, b) => rank(a) - rank(b)).slice(0, 3)
  if (picked.length === 0) return null

  return (
    <section aria-labelledby="germinados-title" className="flex flex-col gap-5 rounded-xl bg-primary p-5 text-primary-foreground lg:p-7">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <span className="w-fit rounded-full bg-verde-marca px-3 py-1 text-label-sm text-primary">Selección top</span>
          <h2 id="germinados-title" className="font-display text-headline-lg text-balance lg:text-display-sm">
            Germinados y brotes vivos
          </h2>
          <p className="max-w-md text-body-md text-primary-foreground/80">
            Productos de difícil acceso, frescos y listos para tus platos y ensaladas.
          </p>
        </div>
        <div className="relative size-24 shrink-0 sm:size-28 lg:size-36">
          <Image
            src={assetPath("/products/mix-de-germinados-100-g.png")}
            alt=""
            fill
            sizes="144px"
            className="object-contain drop-shadow-[0_10px_14px_rgb(0_0_0/0.35)]"
          />
        </div>
      </div>

      <ul className="scrollbar-none -mx-5 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-1 lg:mx-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-0">
        {picked.map((p) => (
          <li key={p.id} className="w-44 shrink-0 snap-start text-foreground lg:w-auto">
            <ProductCard product={p} />
          </li>
        ))}
      </ul>

      <Button variant="secondary" className="w-fit" onClick={onSeeAll}>
        Ver todos los germinados
      </Button>
    </section>
  )
}
