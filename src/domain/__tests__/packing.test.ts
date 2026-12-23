import { describe, expect, it } from "vitest"
import { allLinesChecked, isPackable, isPacked, packingAlerts, type PackingCheckInput } from "../packing"

const order: PackingCheckInput = { inZone: true, contactPhone: "987 654 321", addressLine: "Av. Larco 900", finalTotalCents: 5000, lines: [{ sellMode: "KG" }] }

describe("checklist de armado", () => {
  it("exige verificar todos los productos", () => {
    expect(allLinesChecked(["a", "b"], ["b", "a"])).toBe(true)
    expect(allLinesChecked(["a", "b"], ["a", "x"])).toBe(false)
    expect(allLinesChecked([], [])).toBe(false)
  })

  it("solo se arma antes de salir a ruta; lo que ya salió cuenta como armado", () => {
    expect(isPackable("EN_PREPARACION")).toBe(true)
    expect(isPackable("EN_CAMINO")).toBe(false)
    expect(isPacked({ status: "EN_PREPARACION", packedAt: null })).toBe(false)
    expect(isPacked({ status: "EN_PREPARACION", packedAt: new Date() })).toBe(true)
    expect(isPacked({ status: "ENTREGADO", packedAt: null })).toBe(true)
  })

  it("avisa solo de los datos que faltan o no cuadran", () => {
    expect(packingAlerts(order)).toEqual([])
    expect(packingAlerts({ ...order, finalTotalCents: null })).toEqual(["Falta registrar el total con peso real."])
    expect(packingAlerts({ ...order, finalTotalCents: null, lines: [{ sellMode: "UNIT" }] })).toEqual([])
    expect(packingAlerts({ ...order, contactPhone: "1234", addressLine: "Residencial San Felipe", inZone: false })).toHaveLength(3)
  })
})
