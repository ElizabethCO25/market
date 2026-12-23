"use client"

/** Formulario de registro: datos, consentimiento de datos personales y código de invitación opcional. */

import { CircleCheck, Gift, MailCheck, Truck } from "lucide-react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useState } from "react"
import { AuthShell } from "@/components/account/auth-shell"
import type { AuthHighlights } from "@/components/account/auth-shell"
import { GoogleButton } from "@/components/account/google-button"
import { useStore } from "@/components/store/store-provider"
import { describedBy, Field } from "@/components/forms/field"
import { FormAlert } from "@/components/forms/form-alert"
import { PasswordChecklist } from "@/components/forms/password-checklist"
import { PasswordInput } from "@/components/forms/password-input"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { formatPEN } from "@/domain/money"
import { checkPassword } from "@/domain/password"
import { REFERRAL_REWARD_CENTS } from "@/domain/referral"
import { useNextPath } from "@/features/auth/use-next-path"
import { useGateway, useResetSession } from "@/features/gateway/provider"
import { track } from "@/lib/analytics"

type Done = { kind: "verify"; email: string } | { kind: "benefit"; code: string } | null

export function RegisterForm() {
  const gateway = useGateway()
  const router = useRouter()
  const refresh = useResetSession()
  const next = useNextPath()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [code, setCode] = useState(useSearchParams().get("codigo")?.toUpperCase() ?? "")
  const [codeState, setCodeState] = useState<"idle" | "valid" | "invalid">("idle")
  const [consent, setConsent] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState<Done>(null)
  const reward = formatPEN(REFERRAL_REWARD_CENTS)
  const { settings } = useStore()
  const highlights: AuthHighlights = {
    badge: { icon: Truck, text: `Entregas los domingos · ${settings.deliveryWindow.replace("–", " a ")} h` },
    card: { title: `${reward} para ambos`, body: "Usa un código de invitación y obtén saldo a favor desde tu primer pedido." },
    pill: "Piloto Lima · Frutas y verduras del día",
  }

  const checkCode = async () => {
    if (!code.trim()) return setCodeState("idle")
    const r = await gateway.checkInviteCode(code)
    setCodeState(r.ok ? "valid" : "invalid")
  }

  if (done?.kind === "verify") {
    return (
      <AuthShell title="Revisa tu correo" highlights={highlights}>
        <FormAlert tone="success" title="Te enviamos un enlace de confirmación">
          <p>
            Abre el correo que enviamos a <strong>{done.email}</strong> y toca el enlace para activar tu cuenta. Si no lo ves,
            revisa la carpeta de spam.
          </p>
        </FormAlert>
        <Button asChild variant="outline" size="lg">
          <Link href="/ingresar">Ir a iniciar sesión</Link>
        </Button>
      </AuthShell>
    )
  }

  if (done?.kind === "benefit") {
    return (
      <AuthShell title="Beneficio confirmado" highlights={highlights}>
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-accent text-primary">
            <CircleCheck className="size-8" aria-hidden />
          </span>
          <p className="text-title-md">Código agregado y confirmado</p>
          <p className="text-body-md text-muted-foreground">
            Se acreditó tu beneficio por invitación. Ambos reciben <strong className="text-foreground">{reward}</strong> de saldo a favor.
          </p>
        </div>
        <dl className="grid gap-2 rounded-lg bg-muted p-4 text-body-md">
          <div className="flex justify-between"><dt className="text-muted-foreground">Código aplicado</dt><dd className="font-semibold">{done.code}</dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">Tu saldo a favor</dt><dd className="font-semibold text-primary">+ {reward}</dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">Saldo para quien invitó</dt><dd className="font-semibold">+ {reward}</dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">Estado</dt><dd>Activo en tu cuenta</dd></div>
        </dl>
        <p className="text-body-sm text-muted-foreground">Quien te invitó recibe su saldo cuando registres tu primer pedido.</p>
        <div className="grid gap-2">
          <Button size="lg" onClick={() => router.replace(next)}>Ir al catálogo semanal</Button>
          <Button size="lg" variant="outline" onClick={() => router.replace("/invitar")}>Ver mi saldo y referidos</Button>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title="Crear cuenta"
      highlights={highlights}
      footer={
        <p>
          ¿Ya tienes cuenta?{" "}
          <Link href="/ingresar" className="font-semibold text-primary underline-offset-4 hover:underline">
            Iniciar sesión
          </Link>
        </p>
      }
    >
      <GoogleButton
        next={next}
        onError={setError}
        onDone={async () => {
          await refresh()
          router.replace(next)
        }}
      />
      <form
        method="post"
        className="flex flex-col gap-4"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault()
          const errs: Record<string, string> = {}
          if (!checkPassword(password).valid) errs.password = "Completa los requisitos de la contraseña."
          if (confirm !== password) errs.confirm = "Las contraseñas no coinciden."
          if (!consent) errs.consent = "Debes autorizar el tratamiento de datos para crear tu cuenta."
          setErrors(errs)
          setError(null)
          if (Object.keys(errs).length) return
          setPending(true)
          const r = await gateway.signUp({ email, password, inviteCode: code, dataConsent: consent })
          setPending(false)
          if (!r.ok) return setError(r.error)
          track("sign_up", { method: "email", invite: !!code })
          if (r.data.needsVerification) return setDone({ kind: "verify", email: email.trim().toLowerCase() })
          await refresh()
          if (code) setDone({ kind: "benefit", code: code.trim().toUpperCase() })
          else router.replace(next)
        }}
      >
        {error && <FormAlert>{error}</FormAlert>}
        <Field id="email" label="Correo electrónico" srOnlyLabel>
          <Input {...describedBy("email")} type="email" autoComplete="email" inputMode="email" placeholder="Correo electrónico" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field id="password" label="Contraseña" error={errors.password} srOnlyLabel>
          <PasswordInput
            {...describedBy("password", errors.password)}
            aria-describedby={errors.password ? "password-error password-rules" : "password-rules"}
            autoComplete="new-password"
            placeholder="Contraseña"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value)
              if (errors.password && checkPassword(e.target.value).valid) setErrors(({ password: _, ...rest }) => rest)
            }}
          />
          <PasswordChecklist id="password-rules" password={password} showMissing={!!errors.password} />
        </Field>
        <Field id="confirm" label="Confirmar contraseña" error={errors.confirm} srOnlyLabel>
          <PasswordInput {...describedBy("confirm", errors.confirm)} autoComplete="new-password" placeholder="Confirmar contraseña" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Field>
        <Field
          id="code"
          label={`Código de invitación (opcional · ${reward} para ambos)`}
          srOnlyLabel
          error={codeState === "invalid" ? "El código no existe o ya no está vigente." : undefined}
        >
          <div className="relative">
            <Gift className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              {...describedBy("code", codeState === "invalid" ? "x" : undefined)}
              className="pl-12 uppercase placeholder:normal-case"
              placeholder="Código de invitación (opcional)"
              autoComplete="off"
              value={code}
              onChange={(e) => {
                setCode(e.target.value)
                setCodeState("idle")
              }}
              onBlur={checkCode}
            />
          </div>
          {codeState === "valid" && (
            <p className="flex items-center gap-2 text-body-sm text-primary" role="status">
              <CircleCheck className="size-4" aria-hidden /> Código aplicado: {reward} para ti y {reward} para quien te invitó.
            </p>
          )}
        </Field>
        <div className="flex flex-col gap-1">
          <label className="flex items-start gap-3 px-1 text-body-sm">
            <Checkbox checked={consent} onCheckedChange={(v) => setConsent(v === true)} aria-invalid={!!errors.consent} className="mt-0.5" />
            <span>
              Autorizo el tratamiento de mis datos personales según la{" "}
              <Link href="/privacidad" className="text-primary underline underline-offset-4" target="_blank">
                política de privacidad
              </Link>
              .
            </span>
          </label>
          {errors.consent && <p className="text-body-sm text-destructive" role="alert">{errors.consent}</p>}
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Creando tu cuenta…" : "Crear cuenta"}
        </Button>
        <p className="flex items-center gap-2 text-body-sm text-muted-foreground">
          <MailCheck className="size-4" aria-hidden /> Te pediremos confirmar tu correo para proteger tu cuenta.
        </p>
      </form>
    </AuthShell>
  )
}
