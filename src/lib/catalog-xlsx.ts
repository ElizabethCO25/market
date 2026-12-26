/** Libro de Excel (.xlsx) con el catálogo completo de productos y precios. */

import writeXlsxFile, { type CellObject, type Row } from "write-excel-file/universal"

const GREEN = "#0F3B24"
const SOLES = "S/ #,##0.00"

export interface CatalogXlsxRow {
  category: string
  name: string
  origin: string | null
  unitLabel: string
  priceCents: number
  compareAtPriceCents: number | null
  isAvailable: boolean
}

/** Genera el libro. Los precios van como número en soles para poder sumar o filtrar en Excel. */
export function buildCatalogXlsx(items: readonly CatalogXlsxRow[]): Promise<ArrayBuffer> {
  const header = (value: string): CellObject => ({ value, fontWeight: "bold", textColor: "#FFFFFF", backgroundColor: GREEN })
  const rows: Row[] = [
    [{ value: "Catálogo de productos y precios", fontWeight: "bold", fontSize: 14 }],
    ["Categoría", "Producto", "Origen", "Presentación", "Precio", "Precio regular (promoción)", "Disponible"].map(header),
    ...items.map(
      (i): Row => [
        i.category,
        i.name,
        i.origin,
        i.unitLabel,
        { value: i.priceCents / 100, format: SOLES },
        i.compareAtPriceCents !== null ? { value: i.compareAtPriceCents / 100, format: SOLES } : null,
        i.isAvailable ? "Sí" : "No",
      ],
    ),
  ]
  return writeXlsxFile(rows, {
    sheet: "Catálogo",
    columns: [{ width: 16 }, { width: 32 }, { width: 18 }, { width: 20 }, { width: 11 }, { width: 14 }, { width: 11 }],
    stickyRowsCount: 2,
  }).toArrayBuffer()
}
