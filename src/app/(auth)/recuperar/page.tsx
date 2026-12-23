"use client"

/** Ruta /recuperar: recuperación de contraseña con código de 6 dígitos enviado por correo. */

import { CircleCheck, LockKeyhole, MailCheck } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { AuthShell } from "@/components/account/auth-shell"
import { DemoNotice } from "@/components/account/demo-notice"
import { describedBy, Field } from "@/components/forms/field"
import { FormAlert } from "@/components/forms/form-alert"
import { PasswordChecklist } from "@/components/forms/password-checklist"
import { PasswordInput } from "@/components/forms/password-input"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { checkPassword } from "@/domain/password"
import { useGateway, useResetSession } from "@/features/gateway/provider"

type Step = "email" | "code" | "done"

export default function RecoverPage() {
  const gateway = useGateway()
  const refresh = useResetSession()
  const [step, setStep] = useState<Step>("email")
  const [email, setEmail] = useState("")
  const [code, setCode] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const sendCode = async () => {
    setError(null)
    setPending(true)
    const r = await gateway.sendRecoveryCode(email)
    setPending(false)
    if (!r.ok) return setError(r.error)
    setStep("code")
  }

  return (
    <AuthShell
      title="Recuperar contraseña"
      intro="Te enviaremos un código de 6 dígitos al correo de tu registro."
      highlights={{ badge: { icon: LockKeyhole, text: "Código temporal de 6 dígitos" }, pill: "Acceso seguro a tu cuenta Market" }}
      footer={
        <Link href="/ingresar" className="text-primary underline-offset-4 hover:underline">
          Volver a iniciar sesión
        </Link>
      }
    >
      {step === "done" ? (
        <div className="flex flex-col gap-4">
          <FormAlert tone="success" title="Contraseña actualizada">
            <p>Ya puedes ingresar a tu cuenta con tu nueva contraseña.</p>
          </FormAlert>
          <Button asChild size="lg">
            <Link href="/">Ir al catálogo semanal</Link>
          </Button>
        </div>
      ) : step === "email" ? (
        <form
          method="post"
          className="flex flex-col gap-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void sendCode()
          }}
        >
          {error && <FormAlert>{error}</FormAlert>}
          <Field id="email" label="Correo electrónico registrado" srOnlyLabel>
            <Input {...describedBy("email")} type="email" autoComplete="email" inputMode="email" placeholder="Correo electrónico registrado" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? "Enviando…" : "Enviar código al correo"}
          </Button>
        </form>
      ) : (
        <form
          method="post"
          className="flex flex-col gap-4"
          noValidate
          onSubmit={async (e) => {
            e.preventDefault()
            setError(null)
            setInfo(null)
            if (!/^\d{6}$/.test(code)) return setError("Ingresa el código de 6 dígitos.")
            if (!checkPassword(password).valid) return setError("Completa los requisitos de la contraseña.")
            if (password !== confirm) return setError("Las contraseñas no coinciden. Revísalas e intenta de nuevo.")
            setPending(true)
            const v = await gateway.verifyRecoveryCode(email, code)
            const u = v.ok ? await gateway.updatePassword(password) : v
            setPending(false)
            if (!u.ok) return setError(u.error)
            await refresh()
            setStep("done")
          }}
        >
          <FormAlert tone="success" title="Código enviado">
            <p className="flex items-center gap-2">
              <MailCheck className="size-4" aria-hidden /> Si {email} tiene una cuenta, recibirás el código en unos segundos.
            </p>
          </FormAlert>
          <DemoNotice recovery />
          {error && <FormAlert>{error}</FormAlert>}
          {info && (
            <p className="flex items-center gap-2 text-body-sm text-primary" role="status">
              <CircleCheck className="size-4" aria-hidden /> {info}
            </p>
          )}
          <Field
            id="code"
            label="Código de verificación"
            action={
              <button
                type="button"
                className="text-body-sm text-primary underline-offset-4 hover:underline"
                onClick={async () => {
                  const r = await gateway.sendRecoveryCode(email)
                  if (r.ok) setInfo("Te enviamos un nuevo código a tu correo.")
                  else setError(r.error)
                }}
              >
                Reenviar código
              </button>
            }
          >
            <Input
              {...describedBy("code")}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              className="text-center text-headline-md tracking-[0.4em]"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            />
          </Field>
          <Field id="password" label="Nueva contraseña">
            <PasswordInput id="password" aria-describedby="password-rules" autoComplete="new-password" placeholder="Nueva contraseña" value={password} onChange={(e) => setPassword(e.target.value)} />
            <PasswordChecklist id="password-rules" password={password} />
          </Field>
          <Field id="confirm" label="Confirmar nueva contraseña">
            <PasswordInput id="confirm" autoComplete="new-password" placeholder="Repite tu nueva contraseña" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </Field>
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? "Guardando…" : "Guardar nueva contraseña"}
          </Button>
          <Button type="button" variant="ghost" onClick={() => setStep("email")}>
            Usar otro correo
          </Button>
        </form>
      )}
    </AuthShell>
  )
}
