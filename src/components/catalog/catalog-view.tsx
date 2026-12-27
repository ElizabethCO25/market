"use client"

/** Vista del catálogo: búsqueda, categorías, carruseles y grilla de productos. */

import { BadgeCheck, SearchX, Tag, Truck } from "lucide-react"
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react"
import { useStore } from "@/components/store/store-provider"
import { CutoffCard } from "@/components/store/cutoff-card"
import { Button } from "@/components/ui/button"
import { track } from "@/lib/analytics"
import { isPromo } from "@/lib/product"
import { cn } from "@/lib/utils"
import type { Announcement, CatalogProduct } from "@/server/catalog"
import { PROMO_FILTER, useUI } from "@/stores/ui"
import { CategoryIcon } from "./category-icon"
import { CompleteMarketSection } from "./complete-market-section"
import { ProductCard } from "./product-card"
import { SearchField } from "./search-field"

const PAGE_SIZE = 12

function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
}

export function CatalogView() {
  const { catalog } = useStore()
  const search = useUI((s) => s.search)
  const setSearch = useUI((s) => s.setSearch)
  const category = useUI((s) => s.category)
  const setCategory = useUI((s) => s.setCategory)
  const deferredSearch = useDeferredValue(search)
  const [limit, setLimit] = useState(PAGE_SIZE)
  const gridRef = useRef<HTMLElement>(null)

  useEffect(() => track("view_catalog"), [])

  useEffect(() => {
    const q = deferredSearch.trim()
    if (q.length < 2) return
    const id = setTimeout(() => track("search_product", { search_term_length: q.length }), 800)
    return () => clearTimeout(id)
  }, [deferredSearch])

  const filtered = useMemo(() => {
    const q = normalize(deferredSearch)
    return catalog.products.filter((p) => {
      const matchCategory =
        category === "todo" || (category === PROMO_FILTER ? isPromo(p) || Boolean(p.promoLabel) : p.categorySlug === category)
      return matchCategory && (!q || normalize(p.name).includes(q))
    })
  }, [catalog.products, category, deferredSearch])

  const filtering = category !== "todo" || deferredSearch.trim().length > 0
  const visible = filtering ? filtered : filtered.slice(0, limit)
  const available = catalog.products.filter((p) => p.isAvailable)
  const frequent = available.filter((p) => p.isFrequent).slice(0, 10)
  const promos = available.filter(isPromo).slice(0, 10)
  const recommended = available.filter((p) => p.isRecommended).slice(0, 10)

  function pickCategory(slug: string) {
    setCategory(slug)
    requestAnimationFrame(() => gridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }))
  }

  const chips = [
    { slug: "todo", name: "Todo", icon: null as string | null },
    ...catalog.categories.map((c) => ({ slug: c.slug, name: c.name, icon: c.icon })),
    { slug: PROMO_FILTER, name: "Ofertas", icon: "tag" },
  ]

  return (
    <div className="flex flex-col gap-8 px-4 pt-4 pb-40 sm:px-6 lg:px-8 lg:pt-8 lg:pb-16">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <CutoffCard />
        <Announcements items={catalog.announcements} />
      </div>

      <SearchField className="lg:hidden" />

      {!deferredSearch.trim() && (
        <section aria-labelledby="categorias-title" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h2 id="categorias-title" className="text-headline-md">
              Categorías destacadas
            </h2>
            <span className="text-body-sm text-muted-foreground">{catalog.products.length} productos frescos</span>
          </div>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:gap-3">
            {chips.slice(1).map((c) => (
              <li key={c.slug}>
                <button
                  type="button"
                  onClick={() => pickCategory(c.slug)}
                  aria-pressed={category === c.slug}
                  className={cn(
                    "flex min-h-[76px] w-full flex-col items-center justify-center gap-1.5 rounded-lg border px-2 text-label-sm transition-colors duration-state-change lg:min-h-[88px] lg:text-body-sm",
                    category === c.slug
                      ? "border-primary bg-primary text-primary-foreground"
                      : c.slug === PROMO_FILTER
                        ? "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80"
                        : "border-border bg-card hover:bg-muted",
                  )}
                >
                  <CategoryIcon icon={c.icon ?? "leaf"} className="size-5" />
                  {c.name}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!filtering && (
        <>
          <Rail id="frecuentes" title="Lo que más pides" products={frequent} />
          <Rail
            id="promociones"
            title="Promociones"
            subtitle="Precios especiales hasta el cierre del viernes"
            products={promos}
            tone="accent"
            action={{ label: "Ver todas", onClick: () => pickCategory(PROMO_FILTER) }}
          />
          <Rail id="recomendados" title="Recomendados para ti" products={recommended} />
        </>
      )}

      <section ref={gridRef} aria-labelledby="catalogo-title" className="flex scroll-mt-24 flex-col gap-4">
        <div className="flex items-baseline justify-between">
          <h2 id="catalogo-title" className="font-display text-headline-lg">
            {deferredSearch.trim() ? "Resultados" : "Catálogo completo"}
          </h2>
          <span className="text-body-sm text-muted-foreground" aria-live="polite">
            {filtered.length === 1 ? "1 producto" : `${filtered.length} productos`}
          </span>
        </div>

        <div className="scrollbar-none -mx-4 flex sm:-mx-6 gap-2 overflow-x-auto px-4 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0" role="toolbar" aria-label="Filtrar por categoría">
          {chips.map((c) => (
            <button
              key={c.slug}
              type="button"
              onClick={() => setCategory(c.slug)}
              aria-pressed={category === c.slug}
              className={cn(
                "min-h-11 shrink-0 rounded-full px-4 text-label-lg transition-colors duration-state-change",
                category === c.slug ? "bg-primary text-primary-foreground" : "border border-border bg-card hover:bg-muted",
              )}
            >
              {c.name}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border bg-card px-6 py-12 text-center">
            <SearchX className="size-10 text-muted-foreground" aria-hidden />
            <p className="text-title-md">No encontramos ese producto</p>
            <p className="text-body-md text-muted-foreground">Prueba con otro nombre o revisa todas las categorías.</p>
            <Button
              variant="outline"
              onClick={() => {
                setSearch("")
                setCategory("todo")
              }}
            >
              Limpiar búsqueda
            </Button>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:gap-4 xl:grid-cols-4 2xl:grid-cols-5">
            {visible.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        )}

        {!filtering && limit < filtered.length && (
          <Button variant="outline" className="self-center" onClick={() => setLimit(filtered.length)}>
            Ver más productos ({filtered.length - limit} restantes)
          </Button>
        )}
      </section>

      {!filtering && <CompleteMarketSection products={catalog.products} onSelectCategory={pickCategory} />}
    </div>
  )
}

function Rail({
  id,
  title,
  subtitle,
  products,
  tone,
  action,
}: {
  id: string
  title: string
  subtitle?: string
  products: CatalogProduct[]
  tone?: "accent"
  action?: { label: string; onClick: () => void }
}) {
  if (products.length === 0) return null
  return (
    <section
      aria-labelledby={`${id}-title`}
      className={cn("flex flex-col gap-3", tone === "accent" && "-mx-4 bg-accent/60 px-4 py-5 sm:-mx-6 sm:px-6 lg:mx-0 lg:rounded-xl lg:px-5")}
    >
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 id={`${id}-title`} className={cn(tone === "accent" ? "font-display text-headline-lg text-primary" : "text-headline-md")}>
            {title}
          </h2>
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

const TONES: Record<string, string> = {
  primary: "bg-primary text-primary-foreground",
  marfil: "bg-secondary text-secondary-foreground",
  accent: "bg-accent text-accent-foreground",
}

const ANNOUNCEMENT_ICONS = { "badge-check": BadgeCheck, tag: Tag, truck: Truck } as const

function Announcements({ items }: { items: Announcement[] }) {
  if (items.length === 0) return null
  return (
    <section aria-label="Comunicados de la semana" className="scrollbar-none -mx-4 flex sm:-mx-6 snap-x scroll-px-4 gap-3 overflow-x-auto px-4 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:scroll-px-0 lg:px-0">
      {items.map((a) => {
        const Icon = ANNOUNCEMENT_ICONS[a.icon as keyof typeof ANNOUNCEMENT_ICONS] ?? BadgeCheck
        return (
          <article
            key={a.id}
            className={cn("flex w-[85%] shrink-0 snap-start items-start justify-between gap-3 rounded-lg p-4 sm:w-80 xl:w-auto xl:min-w-[260px] xl:flex-1", TONES[a.tone] ?? TONES.primary)}
          >
            <div className="flex flex-col gap-1">
              {a.eyebrow && <p className={cn("text-label-sm", a.tone === "primary" ? "text-verde-marca" : "text-verde-bosque")}>{a.eyebrow}</p>}
              <h3 className="text-title-md">{a.title}</h3>
              <p className="text-body-sm opacity-80">{a.body}</p>
            </div>
            <Icon className={cn("size-6 shrink-0", a.tone === "primary" ? "text-verde-marca" : "text-verde-bosque")} aria-hidden />
          </article>
        )
      })}
    </section>
  )
}
