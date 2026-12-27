"use client"

/**
 * Bloque "Categorías destacadas" del home (iteración 1, decisión 0023).
 *
 * Jerarquía acordada en la decisión 0022: fruta y verdura primero y con foto grande; Abarrotes y Limpieza
 * visibles pero más chicos, como complemento. Las demás categorías (Hierbas, Tubérculos, Ofertas) quedan
 * como pastillas para no perder ninguna entrada. Cada tarjeta filtra el catálogo vía `onSelectCategory`.
 * Los collages de Frutas y Verduras los genera `scripts/build-home-collages.mjs` con fotos reales del catálogo.
 */

import Image from "next/image"
import { assetPath } from "@/lib/asset"
import { cn } from "@/lib/utils"
import type { CatalogProduct } from "@/server/catalog"
import { PROMO_FILTER } from "@/stores/ui"
import { CategoryIcon } from "./category-icon"

interface Chip {
  slug: string
  name: string
  icon: string | null
}

const MAIN = [
  { slug: "frutas", title: "Frutas", image: "/brand/home/frutas.webp", alt: "Palta, mango, fresas, manzanas y naranja" },
  { slug: "verduras", title: "Verduras", image: "/brand/home/verduras.webp", alt: "Lechuga, tomates, papa amarilla, pimiento y zanahorias" },
] as const

const COMPLEMENTS = [
  {
    slug: "abarrotes",
    title: "Abarrotes",
    images: [
      { src: "/brand/completa-tu-mercado/faraon-arroz.png", alt: "Arroz Faraón" },
      { src: "/brand/completa-tu-mercado/don-vittorio-pasta.png", alt: "Fideos Don Vittorio" },
    ],
  },
  {
    slug: "limpieza",
    title: "Limpieza",
    images: [
      { src: "/brand/completa-tu-mercado/clorox-lejia.png", alt: "Lejía Clorox" },
      { src: "/brand/completa-tu-mercado/bolivar-detergente.png", alt: "Detergente Bolívar" },
    ],
  },
] as const

const cardBase =
  "group flex w-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-card transition-all duration-state-change hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"

export function HomeCategories({
  products,
  category,
  chips,
  onSelect,
}: {
  products: CatalogProduct[]
  category: string
  chips: Chip[]
  onSelect: (slug: string) => void
}) {
  const count = (slug: string) => products.filter((p) => p.categorySlug === slug).length
  // Categorías que no tienen tarjeta propia (Hierbas, Tubérculos, Ofertas…). Germinados va en su banda.
  const shown = new Set<string>([...MAIN.map((m) => m.slug), ...COMPLEMENTS.map((c) => c.slug), "germinados"])
  const extra = chips.filter((c) => c.slug !== "todo" && !shown.has(c.slug))

  return (
    <section aria-labelledby="categorias-title" className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="categorias-title" className="text-headline-md">
          Categorías destacadas
        </h2>
        <span className="shrink-0 text-body-sm text-muted-foreground">{products.length} productos frescos</span>
      </div>

      <ul className="grid grid-cols-2 gap-3 lg:gap-4">
        {MAIN.map((m) => (
          <li key={m.slug}>
            <button type="button" onClick={() => onSelect(m.slug)} aria-pressed={category === m.slug} className={cn(cardBase, category === m.slug && "border-primary ring-2 ring-primary")}>
              <span className="relative block aspect-[4/3] w-full overflow-hidden bg-surface-low lg:aspect-[5/2]">
                <Image src={assetPath(m.image)} alt={m.alt} fill sizes="(min-width: 1024px) 40vw, 46vw" className="object-cover transition-transform duration-500 ease-out motion-safe:group-hover:scale-105 lg:object-contain lg:p-3" />
              </span>
              <span className="flex flex-col items-center gap-0.5 px-2 py-3 lg:py-4">
                <span className="font-display text-headline-md text-primary lg:text-headline-lg">{m.title}</span>
                <span className="text-body-sm text-muted-foreground">{count(m.slug)} productos</span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-2">
        <p className="text-label-sm text-verde-bosque">Complementos para tu mercado semanal</p>
        <ul className="grid grid-cols-2 gap-3 lg:gap-4">
          {COMPLEMENTS.map((c) => (
            <li key={c.slug}>
              <button type="button" onClick={() => onSelect(c.slug)} aria-pressed={category === c.slug} className={cn(cardBase, "p-2 lg:p-3", category === c.slug && "border-primary ring-2 ring-primary")}>
                <span className="flex h-24 items-center justify-center gap-2 rounded-lg bg-card lg:h-28">
                  {c.images.map((img) => (
                    <span key={img.src} className="relative h-full w-1/2">
                      <Image src={assetPath(img.src)} alt={img.alt} fill sizes="112px" className="object-contain" />
                    </span>
                  ))}
                </span>
                <span className="flex flex-col items-center pt-2 pb-1">
                  <span className="text-title-md text-primary">{c.title}</span>
                  <span className="text-body-sm text-muted-foreground">{count(c.slug)} productos</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {extra.length > 0 && (
        <ul className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0" aria-label="Más categorías">
          {extra.map((c) => (
            <li key={c.slug} className="shrink-0">
              <button
                type="button"
                onClick={() => onSelect(c.slug)}
                aria-pressed={category === c.slug}
                className={cn(
                  "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-label-lg transition-colors duration-state-change",
                  category === c.slug
                    ? "border-primary bg-primary text-primary-foreground"
                    : c.slug === PROMO_FILTER
                      ? "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80"
                      : "border-border bg-card hover:bg-muted",
                )}
              >
                <CategoryIcon icon={c.icon ?? "leaf"} className="size-4" />
                {c.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
