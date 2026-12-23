import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const createOscillator = vi.fn()

/** Contexto de audio bloqueado por el navegador: resume() nunca resuelve. */
class BlockedAudioContext {
  state = "suspended"
  currentTime = 0
  resume = () => new Promise<void>(() => {})
  createOscillator = createOscillator
}

describe("sonido del aviso", () => {
  beforeEach(() => {
    vi.resetModules()
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it("se omite sin error ni notas pendientes si el navegador bloquea el audio", async () => {
    vi.stubGlobal("AudioContext", BlockedAudioContext)
    const { playChime } = await import("../chime")
    const result = playChime()
    await vi.advanceTimersByTimeAsync(500)
    expect(await result).toBe(false)
    expect(createOscillator).not.toHaveBeenCalled()
  })

  it("se omite sin error si el navegador no tiene Web Audio", async () => {
    vi.stubGlobal("AudioContext", undefined)
    const { playChime, unlockChime } = await import("../chime")
    expect(() => unlockChime()).not.toThrow()
    expect(await playChime()).toBe(false)
  })
})
