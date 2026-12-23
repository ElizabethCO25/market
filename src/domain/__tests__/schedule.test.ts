import { describe, expect, it } from "vitest"
import { dbDateFromKey, dbDateKey, formatLimaDateTime, formatLimaShortDay, formatPricesUpdatedAt, fromDbDate, limaDateKey, formatRemaining, nextCutoff, nextDeliveryDate } from "../schedule"
import { DEFAULT_SETTINGS as S } from "../settings"

// 17/12/2026 es jueves.
describe("cierre semanal (viernes 24:00, hora de Lima)", () => {
  it("el cierre es el sábado 00:00 Lima = sábado 05:00 UTC", () => {
    const now = new Date("2026-12-17T15:00:00Z") // jue 10:00 Lima
    expect(nextCutoff(now, S).toISOString()).toBe("2026-12-19T05:00:00.000Z")
  })

  it("el viernes 23:59 Lima todavía entra en el cierre de esa semana", () => {
    const now = new Date("2026-12-19T04:59:00Z") // vie 23:59 Lima
    expect(nextCutoff(now, S).toISOString()).toBe("2026-12-19T05:00:00.000Z")
  })

  it("después del cierre pasa a la semana siguiente", () => {
    const now = new Date("2026-12-19T05:00:00Z") // sáb 00:00 Lima
    expect(nextCutoff(now, S).toISOString()).toBe("2026-12-26T05:00:00.000Z")
  })

  it("la entrega es el domingo siguiente al cierre", () => {
    const now = new Date("2026-12-17T15:00:00Z")
    expect(formatLimaShortDay(nextDeliveryDate(now, S))).toBe("Dom 20/12")
    const afterCutoff = new Date("2026-12-19T15:00:00Z")
    expect(formatLimaShortDay(nextDeliveryDate(afterCutoff, S))).toBe("Dom 27/12")
  })

  it("formatea el tiempo restante", () => {
    const from = new Date("2026-12-16T23:00:00Z")
    expect(formatRemaining(from, new Date("2026-12-19T05:00:00Z"))).toBe("2d 6h")
    expect(formatRemaining(from, new Date("2026-12-17T01:30:00Z"))).toBe("2h 30 min")
  })
})

describe("fromDbDate", () => {
  it("mantiene el día calendario de una columna DATE al mostrarla en Lima", () => {
    const sunday = fromDbDate(new Date("2026-12-20T00:00:00Z"))
    expect(sunday.toISOString()).toBe("2026-12-20T05:00:00.000Z")
  })
})

describe("claves de fecha", () => {
  it("convierte entre hora de Lima y columnas DATE", () => {
    expect(limaDateKey(new Date("2026-12-20T04:30:00Z"))).toBe("2026-12-19")
    expect(dbDateKey(dbDateFromKey("2026-12-20"))).toBe("2026-12-20")
    expect(formatLimaDateTime(new Date("2026-12-17T01:05:00Z"))).toBe("16/12/2026 20:05")
  })

  it("muestra el día de la última actualización de precios, no solo la hora", () => {
    // 02:21 UTC del 18/12 todavía es jueves 17 en Lima.
    expect(formatPricesUpdatedAt(new Date("2026-12-18T02:21:42Z"))).toBe("jue 17/12, 21:21 h")
    expect(formatPricesUpdatedAt(new Date("2026-12-20T13:05:00Z"))).toBe("dom 20/12, 8:05 h")
  })
})
