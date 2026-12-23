"use client"

/** Producto editable de la lista: fila de tabla si hay ancho suficiente y tarjeta con etiquetas visibles si no. */

import { detectPresentation, PRESENTATIONS } from "@/domain/presentation"
import { Pencil, Plus } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useState, useTransition } from "react"
import { toast } from "sonner"
import { centsToInput, inputClass } from "@/components/panel/form-bits"
import { Tag } from "@/components/panel/status-pill"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import { formatPEN } from "@/domain/money"
import { formatGrams } from "@/domain/quantity"
import { assetPath } from "@/lib/asset"
import { cn } from "@/lib/utils"
import { quickUpdateProductAction } from "@/server/actions/admin-products"

export interface RowProduct {
  id: string
  name: string
  origin: string | null
  unitShort: string
  unitWeightGrams: number
  imageUrl: string | null
  category: string
  sellMode: "KG" | "UNIT" | "BOTH"
  minGrams: number
  priceCents: number
  compareAtPriceCents: number | null
  promoLabel: string | null
  isAvailable: boolean
}

const MODES = PRESENTATIONS.map((p) => ({ value: p.id, label: p.label }))
const MINIMUMS = [250, 500, 1000]

export function ProductRow({ product }: { product: RowProduct }) {
  const [pending, start] = useTransition()
  const [price, setPrice] = useState(centsToInput(product.priceCents))
  const dirty = price !== centsToInput(product.priceCents)

  const save = (patch: Parameters<typeof quickUpdateProductAction>[0], msg: string) =>
    start(async () => {
      const r = await quickUpdateProductAction(patch)
      if (!r.ok) {
        toast.error(r.error)
        setPrice(centsToInput(product.priceCents))
        return
      }
      toast.success(msg)
    })

  const td = "min-w-0 text-body-md @4xl:px-3 @4xl:py-3 @4xl:align-middle"
  // En tarjeta la etiqueta se ve; en tabla la reemplaza el encabezado de la columna.
  const label = "mb-1.5 block text-label-sm text-muted-foreground @4xl:sr-only"
  return (
    <tr role="row" className={cn("relative grid grid-cols-2 content-start gap-3 bg-card p-4 @4xl:table-row", pending && "opacity-60")}>
      <td role="cell" className={cn(td, "col-span-2 @4xl:pl-4")}>
        <Link href={`/panel/productos/${product.id}`} className="flex items-center gap-3 rounded-md hover:underline">
          <span className="relative size-11 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
            {product.imageUrl && <Image src={assetPath(product.imageUrl)} alt="" fill sizes="44px" className="object-contain" />}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="text-label-lg">{product.name}</span>
            <span className="text-body-sm text-muted-foreground">
              {product.category} · {product.unitWeightGrams > 0 ? `~${product.unitWeightGrams} g/ud` : product.origin ?? `Por ${product.unitShort}`}
            </span>
          </span>
        </Link>
      </td>
      <td role="cell" className={cn(td, "col-span-2")}>
        <label className={label} htmlFor={`mode-${product.id}`}>
          Modo de venta<span className="sr-only"> de {product.name}</span>
        </label>
        <Select
          id={`mode-${product.id}`}
          value={detectPresentation(product.sellMode, product.unitShort)}
          disabled={pending}
          options={MODES}
          onValueChange={(presentation) => save({ id: product.id, presentation }, "Presentación actualizada")}
        />
      </td>
      <td role="cell" className={td}>
        <label className={label} htmlFor={`min-${product.id}`}>
          Mínimo<span className="sr-only"> de {product.name}</span>
        </label>
        <Select
          id={`min-${product.id}`}
          placeholder="No aplica"
          value={String(product.minGrams)}
          disabled={pending || product.sellMode === "UNIT"}
          options={Array.from(new Set([...MINIMUMS, product.minGrams])).sort((a, b) => a - b).map((g) => ({ value: String(g), label: formatGrams(g) }))}
          onValueChange={(v) => save({ id: product.id, minGrams: Number(v) }, "Mínimo actualizado")}
        />
      </td>
      <td role="cell" className={td}>
        <label className={label} htmlFor={`price-${product.id}`}>
          Precio (S/)<span className="sr-only"> de {product.name}</span>
        </label>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (dirty) save({ id: product.id, price }, "Precio guardado")
          }}
        >
          <input id={`price-${product.id}`} className={cn(inputClass, "w-24")} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
          {dirty ? (
            <Button type="submit" size="sm" disabled={pending}>
              Guardar
            </Button>
          ) : (
            <span className="text-body-sm text-muted-foreground">/{product.unitShort}</span>
          )}
        </form>
      </td>
      <td role="cell" className={cn(td, "flex items-end @4xl:table-cell")}>
        <Link
          href={`/panel/productos/${product.id}#promocion`}
          className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-label-sm ${product.compareAtPriceCents ? "bg-kraft/60" : "border border-border hover:bg-muted"}`}
        >
          {product.compareAtPriceCents ? (
            <>
              {product.promoLabel ?? "Promo"} · {formatPEN(product.priceCents)} <Pencil className="size-3.5" aria-hidden />
            </>
          ) : (
            <>
              <Plus className="size-4" aria-hidden /> Añadir promo
            </>
          )}
        </Link>
      </td>
      <td role="cell" className={cn(td, "flex items-end justify-end @4xl:table-cell @4xl:pr-4")}>
        <div className="flex flex-wrap items-center justify-end gap-2 @4xl:flex-col @4xl:items-start">
          {product.isAvailable ? <Tag tone="green">Disponible</Tag> : <Tag>Agotado</Tag>}
          <Button
            size="sm"
            variant={product.isAvailable ? "outline" : "secondary"}
            disabled={pending}
            onClick={() => save({ id: product.id, isAvailable: !product.isAvailable }, product.isAvailable ? "Producto agotado" : "Producto reactivado")}
          >
            {product.isAvailable ? "Agotar" : "Reactivar"}
          </Button>
        </div>
      </td>
    </tr>
  )
}
