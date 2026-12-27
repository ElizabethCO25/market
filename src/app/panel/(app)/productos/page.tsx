/** Panel → Productos y precios: tabla con edición rápida y filtros. */

import { Download, FileUp, Plus } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { Card, EmptyState, FilterChip, th, withParams } from "@/components/panel/filters"
import { PanelPageSkeleton } from "@/components/panel/page-skeleton"
import { PanelContent, PanelHeader } from "@/components/panel/panel-header"
import { SearchFilters } from "@/components/panel/search-filters"
import { Button } from "@/components/ui/button"
import type { Prisma } from "@/generated/prisma/client"
import { getDb } from "@/server/db"
import { requireStaffPage } from "@/server/staff"
import { ProductRow } from "./product-row"

export const metadata: Metadata = { title: "Productos y precios" }

type SP = Record<string, string | string[] | undefined>
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

export default function Page({ searchParams }: PageProps<"/panel/productos">) {
  return (
    <>
      <PanelHeader title="Productos y precios" subtitle="Actualiza precios, modos de venta y mínimos por gramo o unidad">
        <Button asChild variant="outline">
          <Link href="/panel/productos/exportar" prefetch={false}>
            <Download className="size-5" aria-hidden /> Descargar Excel
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/panel/productos/importar">
            <FileUp className="size-5" aria-hidden /> Carga masiva
          </Link>
        </Button>
        <Button asChild>
          <Link href="/panel/productos/nuevo">
            <Plus className="size-5" aria-hidden /> Nuevo producto
          </Link>
        </Button>
      </PanelHeader>
      <Suspense fallback={<PanelPageSkeleton />}>
        <ProductsTable searchParams={searchParams} />
      </Suspense>
    </>
  )
}

async function ProductsTable({ searchParams }: { searchParams: Promise<SP> }) {
  await requireStaffPage()
  const sp = await searchParams
  const current = { q: one(sp.q), categoria: one(sp.categoria), modo: one(sp.modo), vista: one(sp.vista) }
  const db = getDb()
  const where: Prisma.ProductWhereInput = { isActive: true }
  if (current.q) where.name = { contains: current.q.slice(0, 60), mode: "insensitive" }
  if (current.categoria) where.category = { slug: current.categoria }
  if (current.modo === "KG" || current.modo === "UNIT" || current.modo === "BOTH") where.sellMode = current.modo
  const [all, categories] = await Promise.all([
    db.product.findMany({ where, include: { category: true }, orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }] }),
    db.category.findMany({ orderBy: { sortOrder: "asc" } }),
  ])
  const counts = {
    disponibles: all.filter((p) => p.isAvailable).length,
    promo: all.filter((p) => p.compareAtPriceCents !== null).length,
    agotados: all.filter((p) => !p.isAvailable).length,
  }
  const list =
    current.vista === "disponibles"
      ? all.filter((p) => p.isAvailable)
      : current.vista === "promo"
        ? all.filter((p) => p.compareAtPriceCents !== null)
        : current.vista === "agotados"
          ? all.filter((p) => !p.isAvailable)
          : all
  const chip = (vista: string | undefined, label: string) => (
    <FilterChip href={withParams("/panel/productos", current, { vista })} active={current.vista === vista}>
      {label}
    </FilterChip>
  )

  return (
    <PanelContent>
      <Card className="flex flex-col gap-4 p-4">
        <SearchFilters
          placeholder="Buscar por nombre de producto…"
          selects={[
            { name: "categoria", label: "Todas las categorías", options: categories.map((c) => ({ value: c.slug, label: c.name })) },
            {
              name: "modo",
              label: "Todas las presentaciones",
              options: [
                { value: "BOTH", label: "Por peso o por unidad" },
                { value: "KG", label: "Por kilo (peso)" },
                { value: "UNIT", label: "Por unidad, atado o paquete" },
              ],
            },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
          {chip(undefined, `Todos (${all.length})`)}
          {chip("disponibles", `Disponibles (${counts.disponibles})`)}
          {chip("promo", `Con promoción (${counts.promo})`)}
          {chip("agotados", `Agotados (${counts.agotados})`)}
          <p className="ml-auto text-body-sm text-muted-foreground">
            Mostrando {list.length} de {all.length} productos
          </p>
        </div>
      </Card>
      <Card className="overflow-hidden">
        {list.length === 0 ? (
          <EmptyState title="No hay productos con estos filtros" />
        ) : (
          // El corte depende del ancho de la tarjeta, no de la ventana: el menú lateral se puede ocultar.
          <div className="@container">
            <table role="table" className="block w-full @4xl:table @4xl:table-fixed">
              <thead role="rowgroup" className="hidden border-b border-border bg-muted/40 @4xl:table-header-group">
                <tr role="row">
                  <th role="columnheader" className={cn(th, "pl-4")}>Producto</th>
                  <th role="columnheader" className={cn(th, "w-[21%]")}>Modo de venta</th>
                  <th role="columnheader" className={cn(th, "w-[13%]")}>Mínimo</th>
                  <th role="columnheader" className={cn(th, "w-[17%]")}>Precio</th>
                  <th role="columnheader" className={cn(th, "w-[14%]")}>Promoción</th>
                  <th role="columnheader" className={cn(th, "w-[13%] pr-4")}>Estado</th>
                </tr>
              </thead>
              <tbody role="rowgroup" className="grid divide-y divide-border @2xl:grid-cols-2 @2xl:gap-px @2xl:divide-y-0 @2xl:bg-border @4xl:table-row-group @4xl:divide-y @4xl:bg-transparent">
                {list.map((p) => (
                  <ProductRow
                    key={p.id}
                    product={{
                      id: p.id,
                      name: p.name,
                      origin: p.origin,
                      unitShort: p.unitShort,
                      unitWeightGrams: p.unitWeightGrams,
                      imageUrl: p.imageUrl,
                      category: p.category.name,
                      sellMode: p.sellMode,
                      minGrams: p.minGrams,
                      priceCents: p.priceCents,
                      compareAtPriceCents: p.compareAtPriceCents,
                      promoLabel: p.promoLabel,
                      isAvailable: p.isAvailable,
                    }}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </PanelContent>
  )
}
