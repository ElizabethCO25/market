import { describe, expect, it } from "vitest"
import { buildShoppingXlsx } from "@/lib/shopping-xlsx"
import { buildShoppingList, packingQuantity, shoppingListMessage, shoppingQuantity, type ShoppingLineInput } from "../shopping-list"

const line = (patch: Partial<ShoppingLineInput>): ShoppingLineInput => ({
  productId: "palta",
  productName: "Palta fuerte",
  unitShort: "kg",
  quantityMode: "KG",
  quantity: 1000,
  estimatedGrams: null,
  compareAtPriceCents: null,
  ...patch,
})
const herb = line({ productId: "culantro", productName: "Culantro", unitShort: "atado", quantityMode: "UNIT", quantity: 1 })

describe("lista de compra", () => {
  const items = buildShoppingList([
    { lines: [line({ quantity: 1250 }), herb] },
    { lines: [line({ quantityMode: "UNIT", quantity: 3, estimatedGrams: 750, compareAtPriceCents: 1500 }), herb] },
  ])

  it("suma por producto entre pedidos, en orden alfabético", () => {
    expect(items).toEqual([
      { productId: "culantro", name: "Culantro", grams: 0, units: 2, unit: "atados", orders: 2, promo: false },
      { productId: "palta", name: "Palta fuerte", grams: 2000, units: 3, unit: "uds", orders: 2, promo: true },
    ])
  })

  it("muestra el peso exacto y aclara qué parte se pidió por unidad", () => {
    expect(shoppingQuantity({ grams: 1250, units: 0, unit: "" })).toBe("1,25 kg")
    expect(shoppingQuantity(items[0]!)).toBe("2 atados")
    expect(shoppingQuantity(items[1]!)).toBe("2 kg (incluye 3 uds)")
  })

  it("al armar manda la cantidad que pidió el cliente", () => {
    expect(packingQuantity(line({ quantityMode: "UNIT", quantity: 2, estimatedGrams: 360 }))).toBe("2 uds (aprox. 0,36 kg)")
    expect(packingQuantity(line({ quantity: 1250 }))).toBe("1,25 kg")
    expect(packingQuantity(herb)).toBe("1 atado")
  })

  it("arma el mensaje de WhatsApp con una casilla por producto, notas y total", () => {
    expect(shoppingListMessage({ deliveryLabel: "Dom 27/12", orderCount: 2, items, notes: { palta: "calibre grande" } })).toBe(
      [
        "🛒 *Lista de compra · entrega Dom 27/12*",
        "2 pedidos · 2 productos",
        "",
        "☐ Culantro: *2 atados*",
        "☐ Palta fuerte: *2 kg (incluye 3 uds)*",
        "     _calibre grande_",
        "",
        "*Peso total estimado: 2 kg*",
      ].join("\n"),
    )
  })

  it("genera un archivo xlsx (zip)", async () => {
    const file = new Uint8Array(await buildShoppingXlsx({ title: "Lista", items, notes: {} }))
    expect(String.fromCharCode(...file.slice(0, 2))).toBe("PK")
  })
})
