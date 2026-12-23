/**
 * Tono de aviso generado con Web Audio (sin archivo de sonido).
 * Los navegadores bloquean el audio hasta que la persona interactúa con la página: `unlockChime` se llama en
 * un clic o tecla y `playChime` se omite en silencio si el audio sigue bloqueado.
 */

/** Notas del tono: frecuencia (Hz) e inicio (s). */
const NOTES = [
  { hz: 880, at: 0 },
  { hz: 1174.66, at: 0.18 },
  { hz: 880, at: 0.5 },
  { hz: 1174.66, at: 0.68 },
] as const
const NOTE_SECONDS = 0.35
const VOLUME = 0.35

let context: AudioContext | null = null

function getContext(): AudioContext | null {
  try {
    context ??= new AudioContext()
    return context
  } catch {
    return null
  }
}

/** Habilita el audio. Debe llamarse dentro de un gesto de la persona (clic o tecla). */
export function unlockChime() {
  void getContext()
    ?.resume()
    .catch(() => {})
}

/** Reproduce el tono. Devuelve false, sin lanzar error, si el navegador no permite audio. */
export async function playChime(): Promise<boolean> {
  const ctx = getContext()
  if (!ctx) return false
  try {
    // Con el audio bloqueado resume() queda pendiente sin resolver: se espera un momento y se desiste.
    await Promise.race([ctx.resume(), new Promise((resolve) => setTimeout(resolve, 500))])
    // No se programan notas en pausa: sonarían tarde, cuando la persona vuelva a hacer clic.
    if (ctx.state !== "running") return false
    for (const { hz, at } of NOTES) {
      const start = ctx.currentTime + at
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(VOLUME, start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, start + NOTE_SECONDS)
      const oscillator = ctx.createOscillator()
      oscillator.frequency.value = hz
      oscillator.connect(gain).connect(ctx.destination)
      oscillator.start(start)
      oscillator.stop(start + NOTE_SECONDS)
    }
    return true
  } catch {
    return false
  }
}
