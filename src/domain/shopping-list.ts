/** Lista de compra del sábado: consolida las líneas de los pedidos y la formatea para WhatsApp. */

import { unitNoun } from "./presentation"

export interface ShoppingLineInput {
  productId: string
  productName: string
  unitShort: string
  quantityMode: "KG" | "UNIT"
  /** Gramos (KG) o unidades (UNIT). */
  quantity: number
  /** Peso estimado de las unidades; null si el producto no se pesa. */
  estimatedGrams: number | null
  compareAtPriceCents: number | null
}

export interface ShoppingItem {
  productId: string
  name: string
  /** Peso total, incluido el estimado de lo pedido por unidad. 0 si el producto no se pesa. */
  grams: number
  units: number
  /** Nombre de la unidad ya en singular o plural: "uds", "atados". */
  unit: string
  /** Pedidos que incluyen el producto. */
  orders: number
  promo: boolean
}

/** Suma las cantidades por producto, en orden alfabético. */
export function buildShoppingList(orders: readonly { lines: readonly ShoppingLineInput[] }[]): ShoppingItem[] {
  const items = new Map<string, ShoppingItem & { unitShort: string }>()
  for (const order of orders) {
    const seen = new Set<string>()
    for (const l of order.lines) {
      // Los productos por peso o unidad guardan "kg" como unidad corta: sus unidades son "uds", no "kg".
      const unitShort = l.unitShort === "kg" ? "ud" : l.unitShort
      const item = items.get(l.productId) ?? { productId: l.productId, name: l.productName, grams: 0, units: 0, unit: "", unitShort, orders: 0, promo: false }
      if (l.quantityMode === "KG") item.grams += l.quantity
      else {
        item.units += l.quantity
        item.grams += l.estimatedGrams ?? 0
      }
      item.promo ||= l.compareAtPriceCents !== null
      if (!seen.has(l.productId)) item.orders += 1
      seen.add(l.productId)
      items.set(l.productId, item)
    }
  }
  return Array.from(items.values(), ({ unitShort, ...item }) => ({ ...item, unit: item.units > 0 ? unitNoun(unitShort, item.units) : "" })).sort((a, b) =>
    a.name.localeCompare(b.name, "es"),
  )
}

/** Peso exacto en kilos ("1,25 kg"): al comprar no conviene redondear a un decimal. */
export function formatKilos(grams: number): string {
  return `${String(grams / 1000).replace(".", ",")} kg`
}

/** Cantidad a comprar: "2,5 kg", "4 atados" o "2,75 kg (incluye 3 uds)". */
export function shoppingQuantity({ grams, units, unit }: Pick<ShoppingItem, "grams" | "units" | "unit">): string {
  if (units === 0) return formatKilos(grams)
  if (grams === 0) return `${units} ${unit}`
  return `${formatKilos(grams)} (incluye ${units} ${unit})`
}

/** Cantidad de una sola línea al armar: manda lo que pidió el cliente ("2 uds (aprox. 0,36 kg)"). */
export function packingQuantity(line: ShoppingLineInput): string {
  const item = buildShoppingList([{ lines: [line] }])[0]!
  if (item.units === 0 || item.grams === 0) return shoppingQuantity(item)
  return `${item.units} ${item.unit} (aprox. ${formatKilos(item.grams)})`
}

/** Mensaje de WhatsApp con una casilla por producto. Los asteriscos y guiones bajos son la negrita y cursiva de WhatsApp. */
export function shoppingListMessage({
  deliveryLabel,
  orderCount,
  items,
  notes,
}: {
  deliveryLabel: string
  orderCount: number
  items: readonly ShoppingItem[]
  notes: Readonly<Record<string, string>>
}): string {
  const totalGrams = items.reduce((sum, i) => sum + i.grams, 0)
  const rows = items.map((i) => {
    const note = notes[i.productId]
    return `☐ ${i.name}: *${shoppingQuantity(i)}*${note ? `\n     _${note}_` : ""}`
  })
  return [
    `🛒 *Lista de compra · entrega ${deliveryLabel}*`,
    `${orderCount} ${orderCount === 1 ? "pedido" : "pedidos"} · ${items.length} ${items.length === 1 ? "producto" : "productos"}`,
    "",
    ...rows,
    ...(totalGrams > 0 ? ["", `*Peso total estimado: ${formatKilos(totalGrams)}*`] : []),
  ].join("\n")
}
