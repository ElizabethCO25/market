/** Libro de Excel (.xlsx) de la lista de compra, con casilla para marcar, totales y notas. */

import writeXlsxFile, { type CellObject, type Row } from "write-excel-file/universal"
import type { ShoppingItem } from "@/domain/shopping-list"

const GREEN = "#0F3B24"
const KILOS = "#,##0.00#"

/** Genera el archivo. Los kilos y unidades van como números para poder sumarlos o filtrarlos en Excel. */
export function buildShoppingXlsx({
  title,
  items,
  notes,
}: {
  title: string
  items: readonly ShoppingItem[]
  notes: Readonly<Record<string, string>>
}): Promise<ArrayBuffer> {
  const header = (value: string): CellObject => ({ value, fontWeight: "bold", textColor: "#FFFFFF", backgroundColor: GREEN })
  const bold = (value: string): CellObject => ({ value, fontWeight: "bold" })
  const totalGrams = items.reduce((sum, i) => sum + i.grams, 0)
  const rows: Row[] = [
    [{ value: title, fontWeight: "bold", fontSize: 14 }],
    ["Comprado", "Producto", "Peso total (kg)", "Unidades", "Tipo de unidad", "Pedidos", "Promoción", "Notas"].map(header),
    ...items.map((i): Row => [
      { value: "☐", align: "center" },
      i.name,
      i.grams > 0 ? { value: i.grams / 1000, format: KILOS } : null,
      i.units > 0 ? i.units : null,
      i.unit || null,
      i.orders,
      i.promo ? "Sí" : null,
      notes[i.productId] ?? null,
    ]),
    [null, bold(`Total: ${items.length} ${items.length === 1 ? "producto" : "productos"}`), { value: totalGrams / 1000, format: KILOS, fontWeight: "bold" }],
  ]
  return writeXlsxFile(rows, {
    sheet: "Lista de compra",
    columns: [{ width: 11 }, { width: 30 }, { width: 15 }, { width: 10 }, { width: 15 }, { width: 9 }, { width: 11 }, { width: 40 }],
    stickyRowsCount: 2,
  }).toArrayBuffer()
}
