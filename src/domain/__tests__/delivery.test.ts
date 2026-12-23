import { describe, expect, it } from "vitest"
import { balanceDueCents, DELIVERY_STATUSES } from "../delivery"
import { deliveryDateForCutoff, limaDateKey } from "../schedule"
import { DEFAULT_SETTINGS } from "../settings"

describe("saldo por cobrar en el reparto", () => {
  const advance = { kind: "ADELANTO", amountCents: 3000 } as const

  it("usa el total final si existe y el estimado si no", () => {
    expect(balanceDueCents({ totalCents: 6000, finalTotalCents: null, payments: [advance] })).toBe(3000)
    expect(balanceDueCents({ totalCents: 6000, finalTotalCents: 6450, payments: [advance] })).toBe(3450)
  })

  it("descuenta saldos ya cobrados, ignora devoluciones y nunca es negativo", () => {
    expect(balanceDueCents({ totalCents: 6000, finalTotalCents: null, payments: [advance, { kind: "SALDO", amountCents: 3000 }] })).toBe(0)
    expect(balanceDueCents({ totalCents: 6000, finalTotalCents: null, payments: [advance, { kind: "DEVOLUCION", amountCents: 500 }] })).toBe(3000)
    expect(balanceDueCents({ totalCents: 2000, finalTotalCents: null, payments: [advance] })).toBe(0)
  })
})

describe("qué se reparte", () => {
  it("no muestra pedidos sin adelanto, sin preparar ni cancelados", () => {
    expect(DELIVERY_STATUSES).toEqual(["EN_PREPARACION", "EN_CAMINO", "ENTREGADO"])
  })

  it("el domingo en la mañana la fecha de reparto es ese mismo domingo", () => {
    const key = (iso: string) => limaDateKey(deliveryDateForCutoff(new Date(iso), DEFAULT_SETTINGS))
    expect(key("2026-12-27T14:00:00Z")).toBe("2026-12-27")
    expect(key("2026-12-28T04:59:00Z")).toBe("2026-12-27") // domingo 23:59 en Lima
    expect(key("2026-12-26T15:00:00Z")).toBe("2026-12-27")
  })
})
