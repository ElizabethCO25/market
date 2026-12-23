/** Vencimiento de la sesión del panel: tiempos por rol y fase (activa, por vencer, vencida). Ver decisiones 0013 y 0014. */

import type { StaffRole } from "./staff-role"

const MINUTE = 60_000

/** Tiempo sin actividad tras el cual se cierra la sesión del panel. */
export const PANEL_IDLE_LIMIT_MS = 10 * MINUTE
/** Duración de la sesión de reparto: vence aunque se use, y se puede renovar desde el aviso. */
export const DELIVERY_SESSION_MS = 3 * 60 * MINUTE
/** Anticipación con la que se avisa antes del cierre. */
export const PANEL_IDLE_WARNING_MS = 2 * MINUTE
/** Cada cuánto se repite el sonido mientras el aviso sigue abierto. */
export const PANEL_CHIME_EVERY_MS = 30_000

export interface PanelSessionPolicy {
  limitMs: number
  /** true: el límite cuenta desde la última actividad. false: desde el ingreso o la última renovación. */
  renewOnActivity: boolean
}

/** Regla de vencimiento de cada rol. */
export function panelSessionPolicy(role: StaffRole): PanelSessionPolicy {
  return role === "REPARTIDOR"
    ? { limitMs: DELIVERY_SESSION_MS, renewOnActivity: false }
    : { limitMs: PANEL_IDLE_LIMIT_MS, renewOnActivity: true }
}

export type IdlePhase = "active" | "warning" | "expired"

/** Fase de la sesión según el inicio del conteo (última actividad o renovación). `remainingMs` nunca es negativo ni supera el límite. */
export function idleStatus(lastActivityAt: number, now: number, limitMs = PANEL_IDLE_LIMIT_MS): { phase: IdlePhase; remainingMs: number } {
  // Si el reloj del equipo retrocede, la última actividad queda "en el futuro": se trata como recién ocurrida.
  const idle = Math.max(0, now - lastActivityAt)
  const remainingMs = Math.max(0, limitMs - idle)
  if (remainingMs === 0) return { phase: "expired", remainingMs }
  return { phase: remainingMs <= PANEL_IDLE_WARNING_MS ? "warning" : "active", remainingMs }
}

/** Turno del sonido según el tiempo restante: cambia cada 30 s (2:00, 1:30, 1:00 y 0:30). */
export function chimeSlot(remainingMs: number): number {
  return Math.ceil(remainingMs / PANEL_CHIME_EVERY_MS)
}

/** Cuenta regresiva "1:05". Redondea hacia arriba para no mostrar 0:00 antes del cierre. */
export function formatCountdown(ms: number): string {
  const seconds = Math.ceil(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
}

/** Registro de actividad compartido entre pestañas. `sid` identifica la sesión a la que pertenece. */
export interface ActivityRecord {
  sid: string
  at: number
}

/** Lee el registro guardado; null si falta o está dañado. */
export function parseActivity(raw: string | null): ActivityRecord | null {
  if (!raw) return null
  try {
    const value: unknown = JSON.parse(raw)
    if (typeof value !== "object" || value === null) return null
    const { sid, at } = value as Partial<ActivityRecord>
    return typeof sid === "string" && typeof at === "number" && Number.isFinite(at) ? { sid, at } : null
  } catch {
    return null
  }
}

/** Identificador de sesión (`session_id`) del token de Supabase. Solo distingue sesiones: no valida la firma. */
export function sessionIdFromToken(token: string): string | null {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")
    const sid: unknown = JSON.parse(atob(payload)).session_id
    return typeof sid === "string" ? sid : null
  } catch {
    return null
  }
}
