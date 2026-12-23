"use client"

/** Ingreso del personal en pasos: contraseña → enrolamiento MFA con QR (primera vez) → código TOTP. */

import { ShieldCheck } from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"
import { FullLogo } from "@/components/account/auth-backdrop"
import { Field, describedBy } from "@/components/forms/field"
import { FormAlert } from "@/components/forms/form-alert"
import { PasswordInput } from "@/components/forms/password-input"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { brand } from "@/config/brand"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { panelStepAction, type PanelStep } from "@/server/actions/admin-session"

type Enroll = { factorId: string; qr: string; secret: string }

/** Motivos del cierre automático que llegan en `?motivo=`. */
const CLOSED_REASON: Record<string, string | undefined> = {
  inactividad: "Cerramos tu sesión por inactividad.",
  tiempo: "Tu sesión de reparto venció.",
}

export function PanelLogin() {
  const router = useRouter()
  const params = useSearchParams()
  const closedReason = CLOSED_REASON[params.get("motivo") ?? ""]
  const [step, setStep] = useState<PanelStep | "checking">(isSupabaseConfigured ? "checking" : "login")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [code, setCode] = useState("")
  const [enroll, setEnroll] = useState<Enroll | null>(null)
  const [error, setError] = useState<string | null>(params.get("error") === "permiso" ? "Tu cuenta no tiene acceso al panel." : null)
  const [pending, setPending] = useState(false)

  const advance = async () => {
    const next = await panelStepAction()
    if (next === "ready") {
      router.replace("/panel/pedidos")
      return
    }
    if (next === "forbidden") {
      await getSupabaseBrowserClient().auth.signOut()
      setError("Tu cuenta no tiene acceso al panel. Pide a la administradora que te habilite.")
      setStep("login")
      return
    }
    setStep(next)
  }

  useEffect(() => {
    if (!isSupabaseConfigured) return
    // La sesión puede existir de una visita anterior: se consulta el paso pendiente al montar.
    // Tras un cierre automático se asegura la salida (pudo fallar por un corte de red) y se pide ingresar.
    queueMicrotask(async () => {
      if (!closedReason) return advance()
      await getSupabaseBrowserClient().auth.signOut({ scope: "local" })
      setStep("login")
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Inscripción de TOTP (obligatoria para administración).
  useEffect(() => {
    if (step !== "mfa-enroll" || enroll) return
    const supabase = getSupabaseBrowserClient()
    ;(async () => {
      const { data: factors } = await supabase.auth.mfa.listFactors()
      for (const f of factors?.all ?? []) if (f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id })
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `${brand.name} panel` })
      if (error || !data) return setError("No pudimos iniciar la verificación en dos pasos. Recarga la página.")
      setEnroll({ factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret })
    })()
  }, [step, enroll])

  const verify = async () => {
    const supabase = getSupabaseBrowserClient()
    let factorId = enroll?.factorId
    if (!factorId) {
      const { data } = await supabase.auth.mfa.listFactors()
      factorId = data?.totp.find((f) => f.status === "verified")?.id
    }
    if (!factorId) return setError("No encontramos tu verificación en dos pasos.")
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() })
    if (error) return setError("El código no es válido o ya venció. Revisa la hora de tu teléfono e inténtalo otra vez.")
    await advance()
  }

  return (
    <div className="w-full max-w-md rounded-3xl border border-white/60 bg-white/95 p-6 shadow-2xl backdrop-blur-xl sm:p-8 [&_[data-slot=input]]:rounded-full [&_[data-slot=input]]:bg-surface-low">
      <div className="mb-6 flex flex-col items-center gap-2 text-center">
        <FullLogo />
        <h1 className="font-display text-[28px] leading-[34px] font-semibold text-primary">Panel de operación</h1>
        <p className="text-body-sm text-muted-foreground">
          {step === "mfa-enroll"
            ? "Activa la verificación en dos pasos con una app como Google Authenticator."
            : step === "mfa-verify"
              ? "Ingresa el código de 6 dígitos de tu app de autenticación."
              : `Acceso exclusivo para el equipo de ${brand.name}.`}
        </p>
      </div>

      {error && <FormAlert className="mb-4">{error}</FormAlert>}
      {closedReason && step === "login" && !error && (
        <p role="status" className="mb-4 rounded-xl bg-muted px-4 py-3 text-center text-body-sm text-foreground">
          {closedReason} Vuelve a ingresar para continuar.
        </p>
      )}
      {!isSupabaseConfigured && (
        <FormAlert className="mb-4">El panel necesita Supabase configurado. Esta vista previa no tiene servidor.</FormAlert>
      )}

      {step === "checking" && <p className="text-center text-body-md text-muted-foreground">Verificando sesión…</p>}

      {step === "login" && (
        <form
          method="post"
          noValidate
          className="flex flex-col gap-4"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!isSupabaseConfigured) return
            setError(null)
            setPending(true)
            const { error } = await getSupabaseBrowserClient().auth.signInWithPassword({ email: email.trim(), password })
            if (error) {
              setPending(false)
              return setError("Correo o contraseña incorrectos.")
            }
            await advance()
            setPending(false)
          }}
        >
          <Field id="staff-email" label="Correo electrónico" srOnlyLabel>
            <Input {...describedBy("staff-email")} type="email" autoComplete="username" placeholder="Correo electrónico" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Field>
          <Field id="staff-password" label="Contraseña" srOnlyLabel>
            <PasswordInput id="staff-password" autoComplete="current-password" placeholder="Contraseña" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </Field>
          <Button type="submit" size="lg" disabled={pending || !email || !password}>
            {pending ? "Ingresando…" : "Ingresar"}
          </Button>
        </form>
      )}

      {(step === "mfa-enroll" || step === "mfa-verify") && (
        <form
          method="post"
          noValidate
          className="flex flex-col gap-4"
          onSubmit={async (e) => {
            e.preventDefault()
            setError(null)
            setPending(true)
            await verify()
            setPending(false)
          }}
        >
          {step === "mfa-enroll" && (
            <div className="flex flex-col items-center gap-3 rounded-xl bg-muted/60 p-4">
              {enroll ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={enroll.qr} alt="Código QR para tu app de autenticación" width={176} height={176} className="rounded-lg bg-white p-2" />
                  <p className="text-center text-body-sm text-muted-foreground">
                    ¿No puedes escanear? Ingresa esta clave: <span className="font-mono break-all text-foreground">{enroll.secret}</span>
                  </p>
                </>
              ) : (
                <p className="text-body-sm text-muted-foreground">Generando código…</p>
              )}
            </div>
          )}
          <Field id="staff-code" label="Código de verificación">
            <Input
              {...describedBy("staff-code")}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            />
          </Field>
          <Button type="submit" size="lg" disabled={pending || code.length !== 6}>
            <ShieldCheck className="size-5" aria-hidden />
            {pending ? "Verificando…" : "Verificar e ingresar"}
          </Button>
          <button
            type="button"
            className="min-h-11 text-body-sm text-muted-foreground underline-offset-4 hover:underline"
            onClick={async () => {
              await getSupabaseBrowserClient().auth.signOut()
              setEnroll(null)
              setCode("")
              setStep("login")
            }}
          >
            Usar otra cuenta
          </button>
        </form>
      )}
    </div>
  )
}
