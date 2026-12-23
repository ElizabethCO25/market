"use client"

/** Formulario del Libro de Reclamaciones virtual (consumidor, bien contratado y detalle) con comprobante PDF. */

import { CircleCheck, FileDown } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { describedBy, Field } from "@/components/forms/field"
import { FormAlert } from "@/components/forms/form-alert"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { brand, formatPhone } from "@/config/brand"
import { COMPLAINT_RESPONSE_DAYS } from "@/domain/complaint"
import { complaintSchema, fieldErrors } from "@/features/schemas"
import { useGateway, useViewer } from "@/features/gateway/provider"
import type { ComplaintInput, ComplaintReceipt } from "@/features/types"
import { track } from "@/lib/analytics"
import { cn } from "@/lib/utils"

const INITIAL: ComplaintInput = {
  kind: "RECLAMO",
  documentType: "DNI",
  documentNumber: "",
  consumerName: "",
  address: "",
  phone: "",
  email: "",
  isMinor: false,
  guardianName: "",
  orderCode: "",
  eventDate: "",
  amount: "",
  goodType: "PRODUCTO",
  goodDescription: "",
  detail: "",
  request: "",
  declaration: false,
  dataConsent: false,
}

const DOCUMENT_TYPES = [
  { value: "DNI", label: "DNI" },
  { value: "CE", label: "Carné de extranjería" },
  { value: "PASAPORTE", label: "Pasaporte" },
  { value: "OTRO", label: "Otro" },
]
const GOOD_TYPES: { value: ComplaintInput["goodType"]; label: string }[] = [
  { value: "PRODUCTO", label: "Producto" },
  { value: "SERVICIO", label: "Servicio" },
]

export function ComplaintForm() {
  const gateway = useGateway()
  const { data: viewer } = useViewer()
  const [form, setForm] = useState<ComplaintInput>(INITIAL)
  const [prefilled, setPrefilled] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [receipt, setReceipt] = useState<ComplaintReceipt | null>(null)
  const set = <K extends keyof ComplaintInput>(k: K, v: ComplaintInput[K]) => setForm((f) => ({ ...f, [k]: v }))
  const err = (k: string) => errors[k]

  // Prellenado único con la sesión (si existe), sin efectos.
  if (viewer && !prefilled) {
    setPrefilled(true)
    setForm((f) => ({ ...f, consumerName: f.consumerName || viewer.fullName || "", email: f.email || viewer.email, phone: f.phone || viewer.phone || "" }))
  }

  if (receipt) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
        <PageHeader title="Libro de reclamaciones" />
        <section className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card p-6 text-center shadow-card" role="status">
          <CircleCheck className="size-12 text-primary" aria-hidden />
          <h2 className="text-headline-md">Tu {receipt.kind === "RECLAMO" ? "reclamo" : "queja"} fue registrado</h2>
          <p className="text-body-md text-muted-foreground">
            Número de hoja: <strong className="text-foreground">{receipt.sheetNumber}</strong>. {brand.name} responderá en un plazo de{" "}
            {COMPLAINT_RESPONSE_DAYS} días calendario. Te enviamos una copia a {receipt.email}.
          </p>
          <Button
            size="lg"
            className="mt-2"
            onClick={async () => {
              const { downloadComplaintPdf } = await import("@/lib/complaint-pdf")
              await downloadComplaintPdf(receipt)
            }}
          >
            <FileDown className="size-5" aria-hidden /> Descargar comprobante
          </Button>
        </section>
      </div>
    )
  }

  return (
    <form
      className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-10"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault()
        setError(null)
        const parsed = complaintSchema.safeParse(form)
        if (!parsed.success) {
          setErrors(fieldErrors(parsed.error))
          requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus())
          return
        }
        setErrors({})
        setPending(true)
        const r = await gateway.submitComplaint(form)
        setPending(false)
        if (!r.ok) return setError(r.error)
        track("complaint_submitted", { kind: form.kind })
        toast.success(`Hoja ${r.data.sheetNumber} registrada`)
        setReceipt(r.data)
        window.scrollTo({ top: 0 })
      }}
    >
      <PageHeader title="Libro de reclamaciones" description={`Registra un reclamo o una queja sobre ${brand.name}. Recibirás una copia por correo.`} />

      <dl className="grid gap-3 rounded-xl bg-secondary p-5 text-body-md text-secondary-foreground sm:grid-cols-2">
        <div><dt className="text-body-sm opacity-80">Razón social</dt><dd>{brand.legalName}</dd></div>
        <div><dt className="text-body-sm opacity-80">RUC</dt><dd>{brand.ruc}</dd></div>
        <div><dt className="text-body-sm opacity-80">Domicilio comercial</dt><dd>{brand.legalAddress}</dd></div>
        <div><dt className="text-body-sm opacity-80">Teléfono y correo</dt><dd>{formatPhone(brand.whatsappNumber)} · {brand.email}</dd></div>
      </dl>

      <fieldset className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-card">
        <legend className="sr-only">1. Datos del consumidor</legend>
        <h2 aria-hidden="true" className="text-title-md">1. Datos del consumidor</h2>
        <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
          <Field id="c-doctype" label="Tipo de documento">
            <Select {...describedBy("c-doctype")} size="lg" value={form.documentType} onValueChange={(v) => set("documentType", v)} options={DOCUMENT_TYPES} />
          </Field>
          <Field id="c-docnum" label="Número" error={err("documentNumber")}>
            <Input {...describedBy("c-docnum", err("documentNumber"))} inputMode="numeric" placeholder="Ej. 45678912" value={form.documentNumber} onChange={(e) => set("documentNumber", e.target.value)} />
          </Field>
        </div>
        <Field id="c-name" label="Nombres y apellidos" error={err("consumerName")}>
          <Input {...describedBy("c-name", err("consumerName"))} autoComplete="name" placeholder="Nombre completo" value={form.consumerName} onChange={(e) => set("consumerName", e.target.value)} />
        </Field>
        <Field id="c-address" label="Domicilio" error={err("address")}>
          <Input {...describedBy("c-address", err("address"))} autoComplete="street-address" placeholder="Dirección completa y distrito" value={form.address} onChange={(e) => set("address", e.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="c-phone" label="Teléfono" error={err("phone")}>
            <Input {...describedBy("c-phone", err("phone"))} type="tel" inputMode="tel" placeholder="999 000 111" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
          </Field>
          <Field id="c-email" label="Correo electrónico" error={err("email")}>
            <Input {...describedBy("c-email", err("email"))} type="email" inputMode="email" autoComplete="email" placeholder="nombre@correo.pe" value={form.email} onChange={(e) => set("email", e.target.value)} />
          </Field>
        </div>
        <label className="flex items-center gap-3 text-body-md">
          <Checkbox checked={form.isMinor} onCheckedChange={(v) => set("isMinor", v === true)} /> Soy menor de edad
        </label>
        {form.isMinor && (
          <Field id="c-guardian" label="Padre, madre o tutor" error={err("guardianName")}>
            <Input {...describedBy("c-guardian", err("guardianName"))} placeholder="Nombre completo del representante" value={form.guardianName} onChange={(e) => set("guardianName", e.target.value)} />
          </Field>
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-card">
        <legend className="sr-only">2. Detalle del reclamo o queja</legend>
        <h2 aria-hidden="true" className="text-title-md">2. Detalle del reclamo o queja</h2>
        <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Tipo">
          {(
            [
              ["RECLAMO", "Reclamo", "Disconformidad con el producto o servicio."],
              ["QUEJA", "Queja", "Malestar por la atención recibida."],
            ] as const
          ).map(([value, label, hint]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={form.kind === value}
              onClick={() => set("kind", value)}
              className={cn(
                "flex flex-col items-start rounded-lg border bg-card p-4 text-left",
                form.kind === value ? "border-primary ring-1 ring-primary" : "border-border hover:border-outline",
              )}
            >
              <span className="text-label-lg">{label}</span>
              <span className="text-body-sm text-muted-foreground">{hint}</span>
            </button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
          <Field id="c-goodtype" label="Bien contratado">
            <Select {...describedBy("c-goodtype")} size="lg" value={form.goodType} onValueChange={(v) => set("goodType", v)} options={GOOD_TYPES} />
          </Field>
          <Field id="c-good" label="Descripción del producto o servicio" error={err("goodDescription")}>
            <Input {...describedBy("c-good", err("goodDescription"))} placeholder="Ej. Pedido semanal de frutas" value={form.goodDescription} onChange={(e) => set("goodDescription", e.target.value)} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field id="c-order" label={<>N.° de pedido <span className="font-normal text-muted-foreground">(opcional)</span></>}>
            <Input {...describedBy("c-order")} placeholder="P261220-001" value={form.orderCode} onChange={(e) => set("orderCode", e.target.value.toUpperCase())} />
          </Field>
          <Field id="c-date" label="Fecha" error={err("eventDate")}>
            <Input {...describedBy("c-date", err("eventDate"))} type="date" value={form.eventDate} onChange={(e) => set("eventDate", e.target.value)} />
          </Field>
          <Field id="c-amount" label="Monto (S/)" error={err("amount")}>
            <Input {...describedBy("c-amount", err("amount"))} inputMode="decimal" placeholder="0,00" value={form.amount} onChange={(e) => set("amount", e.target.value)} />
          </Field>
        </div>
        <Field id="c-detail" label="Descripción del motivo" error={err("detail")} hint={`${form.detail.trim().length}/30 caracteres mínimos`}>
          <Textarea {...describedBy("c-detail", err("detail"), true)} rows={5} placeholder="Mínimo 30 caracteres" value={form.detail} onChange={(e) => set("detail", e.target.value)} />
        </Field>
        <Field id="c-request" label="Pedido del consumidor" error={err("request")}>
          <Textarea {...describedBy("c-request", err("request"))} rows={3} placeholder="Qué solución esperas recibir" value={form.request} onChange={(e) => set("request", e.target.value)} />
        </Field>
      </fieldset>

      <div className="flex flex-col gap-3">
        <label className="flex items-start gap-3 text-body-md">
          <Checkbox className="mt-0.5" checked={form.declaration} aria-invalid={!!err("declaration")} onCheckedChange={(v) => set("declaration", v === true)} />
          Declaro que la información es verdadera.
        </label>
        {err("declaration") && <p className="text-body-sm text-destructive">{err("declaration")}</p>}
        <label className="flex items-start gap-3 text-body-md">
          <Checkbox className="mt-0.5" checked={form.dataConsent} aria-invalid={!!err("dataConsent")} onCheckedChange={(v) => set("dataConsent", v === true)} />
          Autorizo el tratamiento de mis datos para atender este reclamo (Ley 29733).
        </label>
        {err("dataConsent") && <p className="text-body-sm text-destructive">{err("dataConsent")}</p>}
      </div>

      {error && <FormAlert>{error}</FormAlert>}
      <Button type="submit" size="lg" disabled={pending} className="sm:self-start sm:px-10">
        {pending ? "Enviando…" : "Enviar reclamo"}
      </Button>
      <p className="text-body-sm text-muted-foreground">
        La formulación del reclamo no impide acudir a otras vías de solución de controversias ni es requisito previo para interponer una
        denuncia ante el INDECOPI.
      </p>
    </form>
  )
}
