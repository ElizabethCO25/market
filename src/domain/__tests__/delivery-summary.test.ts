import { describe, expect, it } from "vitest"
import { summarizeDeliveries } from "../delivery-summary"
import type { OrderStatus } from "../order-status"
import { DEFAULT_SETTINGS } from "../settings"

const order = (status: OrderStatus, districtSlug = "lince", districtName = "Lince") => ({ status, districtSlug, districtName })

describe("resumen de entregas", () => {
  it("cuenta programados, en ruta y completados; aparta los sin adelanto e ignora los cancelados", () => {
    const s = summarizeDeliveries(
      [order("RECIBIDO"), order("ADELANTO_CONFIRMADO"), order("EN_PREPARACION"), order("EN_CAMINO"), order("ENTREGADO"), order("CANCELADO")],
      DEFAULT_SETTINGS.districts,
    )
    expect(s).toMatchObject({ scheduled: 4, waiting: 2, onTheWay: 1, completed: 1, unconfirmed: 1 })
    expect(s.districts.find((d) => d.slug === "lince")).toMatchObject({ scheduled: 4, completed: 1 })
  })

  it("muestra los seis distritos aunque no tengan entregas y suma fuera de zona solo si hay", () => {
    expect(summarizeDeliveries([], DEFAULT_SETTINGS.districts).districts).toHaveLength(6)
    const s = summarizeDeliveries([order("ENTREGADO", "fuera-de-zona", "Otro distrito")], DEFAULT_SETTINGS.districts)
    expect(s.districts.at(-1)).toEqual({ slug: "fuera-de-zona", name: "Otro distrito", scheduled: 1, completed: 1 })
  })
})
