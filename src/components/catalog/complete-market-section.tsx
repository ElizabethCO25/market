"use client"

/**
 * Sección "Completa tu mercado semanal" (decisión 0022): Abarrotes y Limpieza visibles
 * en el home, debajo de las secciones de fruta y verdura, sin competir por su protagonismo.
 */

import Image from "next/image"
import { ArrowRight, Plus, ShoppingBasket, SprayCan, type LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { brand } from "@/config/brand"
import { formatPEN } from "@/domain/money"
import { useAddToCart } from "@/hooks/use-add-to-cart"
import { priceUnit } from "@/lib/product"
import { cn } from "@/lib/utils"
import type { CatalogProduct } from "@/server/catalog"

interface MarketSectionDef {
  categorySlug: string
  shortLabel: string
  title: string
  description: string
  icon: LucideIcon
  tone: "secondary" | "accent"
  /** Productos a destacar, elegidos por ser los más característicos de la categoría; si falta alguno, se completa con los primeros del catálogo. */
  featuredSlugs: string[]
  /** Fotos de empaque curadas para el collage (entregadas por Elizabeth), sin la barra informativa de los proveedores. */
  collageImages: { src: string; alt: string }[]
}

const SECTIONS: MarketSectionDef[] = [
  {
    categorySlug: "abarrotes",
    shortLabel: "Abarrotes",
    title: `${brand.name} Abarrotes`,
    description: "Arroz, aceite de oliva, fideos, menestras, conservas y desayunos.",
    icon: ShoppingBasket,
    tone: "secondary",
    featuredSlugs: ["atun-trozos-florida-6x140g", "fideos-tornillo-don-vittorio-250g"],
    collageImages: [
      { src: "/brand/completa-tu-mercado/faraon-arroz.png", alt: "Arroz Faraón" },
      { src: "/brand/completa-tu-mercado/don-vittorio-pasta.png", alt: "Fideos Don Vittorio" },
    ],
  },
  {
    categorySlug: "limpieza",
    shortLabel: "Limpieza",
    title: `${brand.name} Limpieza`,
    description: "Detergentes, suavizantes, papel toalla, lavavajillas y cuidado del hogar.",
    icon: SprayCan,
    tone: "accent",
    featuredSlugs: ["lejia-sapolio-770ml", "detergente-polvo-marsella-2kg"],
    collageImages: [
      { src: "/brand/completa-tu-mercado/clorox-lejia.png", alt: "Lejía Clorox" },
      { src: "/brand/completa-tu-mercado/bolivar-detergente.png", alt: "Detergente Bolívar" },
    ],
  },
]

export function CompleteMarketSection({
  products,
  onSelectCategory,
}: {
  products: CatalogProduct[]
  onSelectCategory: (categorySlug: string) => void
}) {
  const sections = SECTIONS.map((section) => ({
    ...section,
    items: products.filter((p) => p.categorySlug === section.categorySlug),
  })).filter((section) => section.items.length > 0)

  if (sections.length === 0) return null

  return (
    <section aria-labelledby="completa-mercado-title" className="flex flex-col gap-4">
      <div>
        <p className="text-label-sm text-verde-bosque">Opcional en el mismo envío</p>
        <h2 id="completa-mercado-title" className="font-display text-headline-lg">
          Completa tu mercado semanal
        </h2>
        <p className="text-body-md text-muted-foreground">
          Suma básicos de despensa o limpieza sin hacer otro pedido ni salir de casa.
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {sections.map((section) => (
          <MarketCard key={section.categorySlug} section={section} onSelectCategory={onSelectCategory} />
        ))}
      </div>
    </section>
  )
}

function MarketCard({
  section,
  onSelectCategory,
}: {
  section: MarketSectionDef & { items: CatalogProduct[] }
  onSelectCategory: (categorySlug: string) => void
}) {
  const Icon = section.icon
  const bySlug = new Map(section.items.map((p) => [p.slug, p]))
  const picked = section.featuredSlugs.map((slug) => bySlug.get(slug)).filter((p): p is CatalogProduct => Boolean(p))
  const rest = section.items.filter((p) => !picked.includes(p))
  const featured = [...picked, ...rest].slice(0, 2)

  return (
    <article className={cn("flex min-w-0 flex-col gap-4 rounded-xl p-5", section.tone === "secondary" ? "bg-secondary" : "bg-accent")}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-card text-verde-bosque">
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="text-label-sm text-verde-bosque">{section.items.length} productos</span>
          </div>
          <div>
            <h3 className="font-display text-headline-md">{section.title}</h3>
            <p className="text-body-sm text-muted-foreground">{section.description}</p>
          </div>
        </div>
        <ProductCollage images={section.collageImages} />
      </div>
      <ul className="flex flex-col gap-2">
        {featured.map((p) => (
          <FeaturedProduct key={p.id} product={p} />
        ))}
      </ul>
      <Button
        variant={section.tone === "secondary" ? "default" : "outline"}
        onClick={() => onSelectCategory(section.categorySlug)}
        className="justify-between"
      >
        Ver los {section.items.length} productos de {section.shortLabel}
        <ArrowRight className="size-4" aria-hidden />
      </Button>
    </article>
  )
}

/** Collage de 2 fotos de empaque superpuestas, curadas para representar la categoría. */
function ProductCollage({ images }: { images: { src: string; alt: string }[] }) {
  if (images.length === 0) return null
  return (
    <div className="relative size-20 shrink-0">
      {images.slice(0, 2).map((image, i) => (
        <div
          key={image.src}
          className={cn(
            "absolute size-14 overflow-hidden rounded-xl border-2 border-card bg-card shadow-card",
            i === 0 ? "top-0 left-0 z-10" : "right-0 bottom-0",
          )}
        >
          <div className="relative size-full p-1">
            <Image src={image.src} alt={image.alt} fill sizes="56px" className="object-contain" />
          </div>
        </div>
      ))}
    </div>
  )
}

function FeaturedProduct({ product }: { product: CatalogProduct }) {
  const { quickAdd } = useAddToCart()
  return (
    <li className="flex items-center justify-between gap-3 rounded-lg bg-card px-3 py-2.5 shadow-card">
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-label-lg">{product.name}</span>
        <span className="text-body-sm text-muted-foreground tabular-nums">
          {formatPEN(product.priceCents)} /{priceUnit(product)}
        </span>
      </div>
      <button
        type="button"
        onClick={() => quickAdd(product)}
        disabled={!product.isAvailable}
        aria-label={`Agregar ${product.name}`}
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors duration-state-change hover:bg-primary/90 disabled:opacity-40"
      >
        <Plus className="size-5" aria-hidden />
      </button>
    </li>
  )
}
