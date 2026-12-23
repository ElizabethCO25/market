import { describe, expect, it } from "vitest"
import {
  chimeSlot,
  DELIVERY_SESSION_MS,
  formatCountdown,
  idleStatus,
  PANEL_IDLE_LIMIT_MS,
  PANEL_IDLE_WARNING_MS,
  panelSessionPolicy,
  parseActivity,
  sessionIdFromToken,
} from "../panel-session"

const T0 = Date.UTC(2026, 11, 23, 15, 0, 0)
const warningAt = T0 + PANEL_IDLE_LIMIT_MS - PANEL_IDLE_WARNING_MS

describe("cierre por inactividad del panel", () => {
  it("cierra a los 10 minutos y avisa 2 minutos antes", () => {
    expect(PANEL_IDLE_LIMIT_MS).toBe(10 * 60_000)
    expect(PANEL_IDLE_WARNING_MS).toBe(2 * 60_000)
  })

  it("pasa de activa a por vencer y a vencida en los límites exactos", () => {
    expect(idleStatus(T0, T0)).toEqual({ phase: "active", remainingMs: PANEL_IDLE_LIMIT_MS })
    expect(idleStatus(T0, warningAt - 1).phase).toBe("active")
    expect(idleStatus(T0, warningAt)).toEqual({ phase: "warning", remainingMs: PANEL_IDLE_WARNING_MS })
    expect(idleStatus(T0, T0 + PANEL_IDLE_LIMIT_MS - 1).phase).toBe("warning")
    expect(idleStatus(T0, T0 + PANEL_IDLE_LIMIT_MS)).toEqual({ phase: "expired", remainingMs: 0 })
  })

  it("sigue vencida si el equipo estuvo suspendido varias horas", () => {
    expect(idleStatus(T0, T0 + 8 * 3_600_000)).toEqual({ phase: "expired", remainingMs: 0 })
  })

  it("trata una actividad en el futuro como recién ocurrida", () => {
    expect(idleStatus(T0 + 60_000, T0)).toEqual({ phase: "active", remainingMs: PANEL_IDLE_LIMIT_MS })
  })

  it("repite el sonido cada 30 segundos mientras dura el aviso", () => {
    const slots = Array.from({ length: 120 }, (_, i) => chimeSlot(PANEL_IDLE_WARNING_MS - i * 1000))
    expect([...new Set(slots)]).toEqual([4, 3, 2, 1])
    expect(slots.indexOf(3)).toBe(30)
  })

  it("muestra la cuenta regresiva en minutos y segundos", () => {
    expect(formatCountdown(120_000)).toBe("2:00")
    expect(formatCountdown(64_200)).toBe("1:05")
    expect(formatCountdown(1)).toBe("0:01")
  })
})

describe("sesión de reparto", () => {
  it("dura 3 horas y la actividad no la extiende", () => {
    expect(panelSessionPolicy("REPARTIDOR")).toEqual({ limitMs: 3 * 3_600_000, renewOnActivity: false })
    expect(panelSessionPolicy("OPERADOR")).toEqual({ limitMs: PANEL_IDLE_LIMIT_MS, renewOnActivity: true })
    expect(panelSessionPolicy("ADMINISTRADORA")).toEqual({ limitMs: PANEL_IDLE_LIMIT_MS, renewOnActivity: true })
  })

  it("avisa 2 minutos antes de las 3 horas", () => {
    const phase = (ms: number) => idleStatus(T0, T0 + ms, DELIVERY_SESSION_MS).phase
    expect(phase(60 * 60_000)).toBe("active")
    expect(phase(DELIVERY_SESSION_MS - PANEL_IDLE_WARNING_MS)).toBe("warning")
    expect(phase(DELIVERY_SESSION_MS)).toBe("expired")
  })
})

describe("registro de actividad", () => {
  it("lee un registro válido y descarta los dañados", () => {
    expect(parseActivity(JSON.stringify({ sid: "a", at: T0 }))).toEqual({ sid: "a", at: T0 })
    for (const raw of [null, "", "{", "null", "5", '{"sid":"a"}', '{"sid":1,"at":2}']) expect(parseActivity(raw)).toBeNull()
  })

  it("obtiene session_id del token y tolera tokens inválidos", () => {
    const token = (payload: object) => `h.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.s`
    expect(sessionIdFromToken(token({ session_id: "s-1", name: "Señora Ñandú" }))).toBe("s-1")
    expect(sessionIdFromToken(token({}))).toBeNull()
    expect(sessionIdFromToken("no-es-un-token")).toBeNull()
  })
})
