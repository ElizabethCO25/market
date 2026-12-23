import type { StoreSettings } from "./settings"

/** Lima no usa horario de verano: UTC−5 fijo. */
export const LIMA_OFFSET_MINUTES = -5 * 60
const DAY_MS = 24 * 60 * 60 * 1000

/** Fecha "de pared" en Lima representada en campos UTC. */
function toLimaWall(date: Date): Date {
  return new Date(date.getTime() + LIMA_OFFSET_MINUTES * 60 * 1000)
}

function fromLimaWall(wall: Date): Date {
  return new Date(wall.getTime() - LIMA_OFFSET_MINUTES * 60 * 1000)
}

export interface LimaDateParts {
  year: number
  month: number
  day: number
  weekday: number
  hour: number
  minute: number
}

/** Descompone una fecha UTC en sus partes en hora de Lima (UTC−5 fija, sin horario de verano). */
export function limaParts(date: Date): LimaDateParts {
  const w = toLimaWall(date)
  return {
    year: w.getUTCFullYear(),
    month: w.getUTCMonth() + 1,
    day: w.getUTCDate(),
    weekday: w.getUTCDay(),
    hour: w.getUTCHours(),
    minute: w.getUTCMinutes(),
  }
}

/** Próximo cierre de pedidos estrictamente posterior a `now`. */
export function nextCutoff(now: Date, s: Pick<StoreSettings, "cutoffWeekday" | "cutoffHour">): Date {
  const wall = toLimaWall(now)
  const midnight = Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate())
  const daysAhead = (s.cutoffWeekday - wall.getUTCDay() + 7) % 7
  let cutoffWall = midnight + daysAhead * DAY_MS + s.cutoffHour * 60 * 60 * 1000
  if (cutoffWall <= wall.getTime()) cutoffWall += 7 * DAY_MS
  return fromLimaWall(new Date(cutoffWall))
}

/** Domingo de entrega correspondiente a un cierre: el primer `deliveryWeekday` en o después del cierre. */
export function deliveryDateForCutoff(cutoff: Date, s: Pick<StoreSettings, "deliveryWeekday">): Date {
  const wall = toLimaWall(cutoff)
  const midnight = Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate())
  const daysAhead = (s.deliveryWeekday - wall.getUTCDay() + 7) % 7
  return fromLimaWall(new Date(midnight + daysAhead * DAY_MS))
}

/** Fecha de la próxima entrega para un pedido hecho en `now` (respeta el cierre semanal). */
export function nextDeliveryDate(now: Date, s: StoreSettings): Date {
  return deliveryDateForCutoff(nextCutoff(now, s), s)
}

/** "2d 5h", "5h 20 min" o "20 min". */
export function formatRemaining(from: Date, to: Date): string {
  const totalMinutes = Math.max(0, Math.floor((to.getTime() - from.getTime()) / 60000))
  const days = Math.floor(totalMinutes / (60 * 24))
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60)
  const minutes = totalMinutes % 60
  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes} min`
  return `${minutes} min`
}

const WEEKDAYS_SHORT = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"]
const WEEKDAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"]

/** Nombre corto del día de la semana (0 = domingo). */
export function weekdayShort(weekday: number): string {
  return WEEKDAYS_SHORT[weekday] ?? ""
}

/** Nombre completo del día de la semana (0 = domingo). */
export function weekdayName(weekday: number): string {
  return WEEKDAYS[weekday] ?? ""
}

/** dd/mm/aaaa en hora de Lima. */
export function formatLimaDate(date: Date): string {
  const p = limaParts(date)
  return `${String(p.day).padStart(2, "0")}/${String(p.month).padStart(2, "0")}/${p.year}`
}

/** "Dom 20/12". */
export function formatLimaShortDay(date: Date): string {
  const p = limaParts(date)
  const wd = weekdayShort(p.weekday)
  return `${wd.charAt(0).toUpperCase()}${wd.slice(1)} ${String(p.day).padStart(2, "0")}/${String(p.month).padStart(2, "0")}`
}

/** Etiqueta de cierre: "vie 24:00". */
export function cutoffLabel(s: Pick<StoreSettings, "cutoffWeekday" | "cutoffHour">): string {
  return `${weekdayShort(s.cutoffWeekday)} ${String(s.cutoffHour).padStart(2, "0")}:00`
}

/**
 * Las columnas DATE de Postgres llegan como medianoche UTC. Las convertimos a la medianoche
 * de Lima del mismo día calendario para no mostrar "sábado" en una entrega de domingo.
 */
export function fromDbDate(d: Date): Date {
  return fromLimaWall(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())))
}

/** Clave "AAAA-MM-DD" del día calendario de Lima. */
export function limaDateKey(date: Date): string {
  const p = limaParts(date)
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`
}

/** Clave "AAAA-MM-DD" → valor para una columna DATE (medianoche UTC). */
export function dbDateFromKey(key: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) throw new Error(`Fecha inválida: ${key}`)
  return new Date(`${key}T00:00:00Z`)
}

/** Columna DATE → clave "AAAA-MM-DD". */
export function dbDateKey(d: Date): string {
  return d.toISOString().slice(0, 10)
}

/** "16/12/2026 20:05" en hora de Lima. */
export function formatLimaDateTime(date: Date): string {
  const p = limaParts(date)
  return `${formatLimaDate(date)} ${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`
}

/** Fecha y hora de la última actualización de precios: "jue 17/12, 21:21 h" (hora de Lima). */
export function formatPricesUpdatedAt(date: Date): string {
  const p = limaParts(date)
  const day = `${String(p.day).padStart(2, "0")}/${String(p.month).padStart(2, "0")}`
  return `${weekdayShort(p.weekday)} ${day}, ${p.hour}:${String(p.minute).padStart(2, "0")} h`
}
