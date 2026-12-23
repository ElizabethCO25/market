"use client"

/**
 * Vencimiento de la sesión del panel (por inactividad o por tiempo, según el rol): avisa con un diálogo y un sonido antes de cerrar la sesión y la cierra al vencer.
 * La última actividad se comparte entre pestañas por localStorage. Ver decisiones 0013 y 0014.
 */

import { isAuthRetryableFetchError } from "@supabase/supabase-js"
import { useEffect, useRef, useState } from "react"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { chimeSlot, formatCountdown, idleStatus, parseActivity, sessionIdFromToken, type ActivityRecord, type PanelSessionPolicy } from "@/domain/panel-session"
import { playChime, unlockChime } from "@/lib/chime"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"

const STORAGE_KEY = "market-panel-activity"
const CHIME_KEY = "market-panel-chime"
const ACTIVITY_EVENTS = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"] as const
/** Frecuencia máxima con la que la actividad se escribe en localStorage. */
const WRITE_EVERY_MS = 5_000

function readStored(): ActivityRecord | null {
  try {
    return parseActivity(localStorage.getItem(STORAGE_KEY))
  } catch {
    return null
  }
}

function store(record: ActivityRecord) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(record))
  } catch {
    // Sin almacenamiento (modo privado estricto) el control sigue funcionando en esta pestaña.
  }
}

/** Reserva el turno del sonido: con varias pestañas abiertas suena una sola. */
function claimChime(turn: string): boolean {
  try {
    if (localStorage.getItem(CHIME_KEY) === turn) return false
    localStorage.setItem(CHIME_KEY, turn)
  } catch {
    // Sin almacenamiento cada pestaña suena por su cuenta.
  }
  return true
}

/** Cierra la sesión solo en este navegador y vuelve al ingreso con una carga completa, sin datos del panel en memoria. */
async function leave(reason?: "inactividad" | "tiempo") {
  try {
    await getSupabaseBrowserClient().auth.signOut({ scope: "local" })
  } finally {
    window.location.replace(reason ? `/panel/ingresar?motivo=${reason}` : "/panel/ingresar")
  }
}

export function PanelSessionGuard({ limitMs, renewOnActivity }: PanelSessionPolicy) {
  /** Milisegundos restantes mientras el aviso está abierto; null si no hay aviso. */
  const [remaining, setRemaining] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const activity = useRef<ActivityRecord | null>(null)
  const leaving = useRef(false)

  useEffect(() => {
    let cancelled = false
    let lastTurn = ""

    /** Evalúa la fase con la actividad más reciente de cualquier pestaña. */
    const check = () => {
      if (!activity.current || leaving.current) return null
      const shared = readStored()
      if (shared && shared.at > activity.current.at) activity.current = shared
      const { phase, remainingMs } = idleStatus(activity.current.at, Date.now(), limitMs)
      if (phase === "expired") {
        leaving.current = true
        void leave(renewOnActivity ? "inactividad" : "tiempo")
      }
      if (phase === "warning") {
        const turn = `${activity.current.at}-${chimeSlot(remainingMs)}`
        if (turn !== lastTurn && claimChime(turn)) void playChime()
        lastTurn = turn
      }
      setRemaining(phase === "active" ? null : remainingMs)
      return phase
    }

    const onActivity = () => {
      if (!renewOnActivity || !activity.current || Date.now() - activity.current.at < WRITE_EVERY_MS) return
      // Con el aviso abierto (o ya vencida, p. ej. al despertar el equipo) mover el mouse no renueva: hay que elegir.
      if (check() !== "active") return
      activity.current = { ...activity.current, at: Date.now() }
      store(activity.current)
    }

    void (async () => {
      const { data } = await getSupabaseBrowserClient().auth.getSession()
      if (cancelled) return
      const sid = (data.session && sessionIdFromToken(data.session.access_token)) ?? ""
      const stored = readStored()
      // Un registro de otra sesión no cuenta: quien acaba de ingresar empieza con el tiempo completo.
      if (stored?.sid === sid) activity.current = stored
      else store((activity.current = { sid, at: Date.now() }))
      check()
    })()

    const timer = setInterval(check, 1_000)
    document.addEventListener("visibilitychange", check)
    // Un clic o una tecla habilitan el audio; sin esa interacción el aviso se muestra igual, sin sonido.
    window.addEventListener("click", unlockChime, { capture: true })
    window.addEventListener("keydown", unlockChime, { capture: true })
    for (const type of ACTIVITY_EVENTS) window.addEventListener(type, onActivity, { capture: true, passive: true })
    return () => {
      cancelled = true
      clearInterval(timer)
      document.removeEventListener("visibilitychange", check)
      window.removeEventListener("click", unlockChime, { capture: true })
      window.removeEventListener("keydown", unlockChime, { capture: true })
      for (const type of ACTIVITY_EVENTS) window.removeEventListener(type, onActivity, { capture: true })
    }
  }, [limitMs, renewOnActivity])

  const stay = async () => {
    if (!activity.current || leaving.current) return
    activity.current = { ...activity.current, at: Date.now() }
    store(activity.current)
    setRemaining(null)
    const { error } = await getSupabaseBrowserClient().auth.refreshSession()
    // Un corte de red no saca a la persona; una sesión revocada o cerrada en otra pestaña, sí.
    if (error && !isAuthRetryableFetchError(error)) {
      leaving.current = true
      await leave()
    }
  }

  return (
    <AlertDialog open={remaining !== null}>
      <AlertDialogContent onEscapeKeyDown={(e) => e.preventDefault()}>
        <AlertDialogHeader>
          <AlertDialogTitle>Tu sesión está por finalizar</AlertDialogTitle>
          <AlertDialogDescription>
            {renewOnActivity
              ? "Por seguridad, cerraremos tu sesión por inactividad. Si tienes cambios sin guardar, elige Continuar."
              : `Por seguridad, tu sesión vence cada ${limitMs / 3_600_000} horas. Elige Continuar para seguir con el reparto.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <p role="timer" aria-label="Tiempo restante" className="text-center text-[40px] leading-none font-semibold text-primary tabular-nums">
          {formatCountdown(remaining ?? 0)}
        </p>
        <AlertDialogFooter>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => {
              setBusy(true)
              leaving.current = true
              void leave()
            }}
          >
            Cerrar sesión ahora
          </Button>
          {/* Cancel recibe el foco al abrir: Enter mantiene la sesión. */}
          <AlertDialogCancel variant="default" disabled={busy} onClick={stay}>
            Continuar
          </AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
