"use client"

/** Fila editable de producto: precio, modo de venta, mínimo y agotado. */

import { detectPresentation, PRESENTATIONS } from "@/domain/presentation"
import { Pencil, Plus } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { useState, useTransition } from "react"
import { toast } from "sonner"
import { centsToInput, inputClass as baseInput } from "@/components/panel/form-bits"

const inputClass = baseInput.replace("w-full ", "")
import { Tag } from "@/components/panel/status-pill"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import { formatPEN } from "@/domain/money"
import { formatGrams } from "@/domain/quantity"
import { assetPath } from "@/lib/asset"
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

  const td = "px-4 py-3 align-middle text-body-md"
  return (
    <tr className={pending ? "opacity-60" : undefined}>
      <td className={td}>
        <Link href={`/panel/productos/${product.id}`} className="flex items-center gap-3 rounded-md hover:underline">
          <span className="relative size-11 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
            {product.imageUrl && <Image src={assetPath(product.imageUrl)} alt="" fill sizes="44px" className="object-contain" />}
          </span>
          <span className="flex flex-col">
            <span className="text-label-lg">{product.name}</span>
            <span className="text-body-sm text-muted-foreground">
              {product.unitWeightGrams > 0 ? `~${product.unitWeightGrams} g/ud` : product.origin ?? `Por ${product.unitShort}`}
            </span>
          </span>
        </Link>
      </td>
      <td className={`${td} text-muted-foreground`}>{product.category}</td>
      <td className={td}>
        <label className="sr-only" htmlFor={`mode-${product.id}`}>
          Presentación de {product.name}
        </label>
        <Select
          id={`mode-${product.id}`}
          className="w-52"
          value={detectPresentation(product.sellMode, product.unitShort)}
          disabled={pending}
          options={MODES}
          onValueChange={(presentation) => save({ id: product.id, presentation }, "Presentación actualizada")}
        />
      </td>
      <td className={td}>
        <label className="sr-only" htmlFor={`min-${product.id}`}>
          Mínimo de {product.name}
        </label>
        <Select
          id={`min-${product.id}`}
          className="w-28"
          placeholder="No aplica"
          value={String(product.minGrams)}
          disabled={pending || product.sellMode === "UNIT"}
          options={Array.from(new Set([...MINIMUMS, product.minGrams])).sort((a, b) => a - b).map((g) => ({ value: String(g), label: formatGrams(g) }))}
          onValueChange={(v) => save({ id: product.id, minGrams: Number(v) }, "Mínimo actualizado")}
        />
      </td>
      <td className={td}>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (dirty) save({ id: product.id, price }, "Precio guardado")
          }}
        >
          <label className="sr-only" htmlFor={`price-${product.id}`}>
            Precio de {product.name} en soles
          </label>
          <input id={`price-${product.id}`} className={`${inputClass} w-24`} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
          {dirty ? (
            <Button type="submit" size="sm" disabled={pending}>
              Guardar
            </Button>
          ) : (
            <span className="text-body-sm text-muted-foreground">/{product.unitShort}</span>
          )}
        </form>
      </td>
      <td className={td}>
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
      <td className={td}>{product.isAvailable ? <Tag tone="green">Disponible</Tag> : <Tag>Agotado</Tag>}</td>
      <td className={td}>
        <Button
          size="sm"
          variant={product.isAvailable ? "outline" : "secondary"}
          disabled={pending}
          onClick={() => save({ id: product.id, isAvailable: !product.isAvailable }, product.isAvailable ? "Producto agotado" : "Producto reactivado")}
        >
          {product.isAvailable ? "Agotar" : "Reactivar"}
        </Button>
      </td>
    </tr>
  )
}
