"use client"

/** Mi perfil: datos, direcciones, saldo a favor, cierre de sesión y solicitud de eliminación de datos. */

import { BookOpen, CalendarSync, ChevronRight, Gift, Info, LogOut, MapPin, MessageCircle, Pencil, Star, Trash2, UserX } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { RequireAuth } from "@/components/account/require-auth"
import { describedBy, Field } from "@/components/forms/field"
import { FormAlert } from "@/components/forms/form-alert"
import { useStore } from "@/components/store/store-provider"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { whatsappUrl } from "@/config/brand"
import { formatPEN } from "@/domain/money"
import { REFERRAL_REWARD_CENTS } from "@/domain/referral"
import { useAddresses, useGateway, useRefreshAccount, useResetSession } from "@/features/gateway/provider"
import type { AddressDTO, AddressInput, Viewer } from "@/features/types"
import { cn } from "@/lib/utils"

export function ProfilePage() {
  return <RequireAuth>{(viewer) => <Profile viewer={viewer} />}</RequireAuth>
}

function initials(name: string | null, email: string) {
  const source = name?.trim() || email
  const parts = source.split(/[\s@.]+/).filter(Boolean)
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase()
}

function Row({
  icon: Icon,
  label,
  hint,
  href,
  onClick,
  external,
  tone,
}: {
  icon: typeof MapPin
  label: string
  hint?: string
  href?: string
  onClick?: () => void
  external?: boolean
  tone?: "danger"
}) {
  const content = (
    <>
      <Icon className={cn("size-5 shrink-0", tone === "danger" ? "text-destructive" : "text-primary")} aria-hidden />
      <span className="flex flex-1 flex-col text-left">
        <span className={cn("text-label-lg", tone === "danger" && "text-destructive")}>{label}</span>
        {hint && <span className="text-body-sm text-muted-foreground">{hint}</span>}
      </span>
      <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
    </>
  )
  const cls = "flex min-h-14 w-full items-center gap-3 px-4 py-3 hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
  if (href && external)
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
        {content}
      </a>
    )
  if (href)
    return (
      <Link href={href} className={cls}>
        {content}
      </Link>
    )
  return (
    <button type="button" onClick={onClick} className={cls}>
      {content}
    </button>
  )
}

function Profile({ viewer }: { viewer: Viewer }) {
  const gateway = useGateway()
  const refresh = useRefreshAccount()
  const resetSession = useResetSession()
  const router = useRouter()
  const { settings } = useStore()
  const [dataOpen, setDataOpen] = useState(false)
  const [addressesOpen, setAddressesOpen] = useState(false)
  const district = settings.districts.find((d) => d.slug === viewer.districtSlug)?.name
  const firstName = viewer.fullName?.split(" ")[0]
  const credits = viewer.credits.incidents + viewer.credits.referrals

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <header className="flex items-center gap-4">
        <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-primary text-headline-md text-primary-foreground" aria-hidden>
          {initials(viewer.fullName, viewer.email)}
        </span>
        <div className="min-w-0">
          <h1 className="font-display text-display-sm lg:text-display-lg">¡Hola{firstName ? `, ${firstName}` : ""}!</h1>
          <p className="truncate text-body-md text-muted-foreground">{[district, viewer.email].filter(Boolean).join(" · ")}</p>
        </div>
      </header>

      {viewer.deletionRequestedAt && (
        <FormAlert tone="info" title="Solicitud de eliminación recibida">
          <p>Nuestro equipo eliminará tus datos personales y te confirmará por correo. Si fue un error, escríbenos por WhatsApp.</p>
        </FormAlert>
      )}

      {credits > 0 && (
        <Link href="/invitar" className="flex items-center justify-between rounded-xl bg-accent p-4 text-accent-foreground">
          <span className="text-label-lg">Saldo a favor disponible</span>
          <span className="text-headline-md tabular-nums">{formatPEN(credits)}</span>
        </Link>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="text-label-sm font-semibold text-muted-foreground uppercase">Perfil</h2>
        <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-card">
          <Row icon={Pencil} label="Mis datos" hint={[viewer.fullName, viewer.phone].filter(Boolean).join(" · ") || "Agrega tu nombre y celular"} onClick={() => setDataOpen(true)} />
          <Row icon={MapPin} label="Direcciones de entrega" onClick={() => setAddressesOpen(true)} />
          <Row icon={CalendarSync} label="Pedido fijo semanal" href="/pedido-fijo" />
          <Row icon={Gift} label="Invitar amigos" hint={`Gana ${formatPEN(REFERRAL_REWARD_CENTS)} para ambos`} href="/invitar" />
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-label-sm font-semibold text-muted-foreground uppercase">Ayuda y legal</h2>
        <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-card">
          <Row icon={MessageCircle} label="Chatea por WhatsApp" href={whatsappUrl("Hola, necesito ayuda con mi cuenta.")} external />
          <Row icon={Info} label="Información legal" href="/legal" />
          <Row icon={BookOpen} label="Libro de reclamaciones" href="/libro-de-reclamaciones" />
        </div>
      </section>

      <section className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-card">
        <Row
          icon={LogOut}
          label="Cerrar sesión"
          onClick={async () => {
            await gateway.signOut()
            router.replace("/")
            toast.success("Cerraste sesión")
            await resetSession()
          }}
        />
        <DeleteDataRow
          disabled={!!viewer.deletionRequestedAt}
          onConfirm={async () => {
            const r = await gateway.requestDataDeletion()
            if (!r.ok) return toast.error(r.error)
            toast.success("Recibimos tu solicitud")
            await refresh()
          }}
        />
      </section>

      <ProfileSheet open={dataOpen} onOpenChange={setDataOpen} viewer={viewer} />
      <AddressesSheet open={addressesOpen} onOpenChange={setAddressesOpen} />
    </div>
  )
}

function DeleteDataRow({ onConfirm, disabled }: { onConfirm: () => void; disabled: boolean }) {
  if (disabled) return <Row icon={UserX} label="Eliminación de datos solicitada" tone="danger" onClick={() => undefined} />
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button type="button" className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted">
          <UserX className="size-5 text-destructive" aria-hidden />
          <span className="flex-1 text-label-lg text-destructive">Solicitar eliminación de datos</span>
          <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Solicitar la eliminación de tus datos?</AlertDialogTitle>
          <AlertDialogDescription>
            Conforme a la Ley N.° 29733, eliminaremos tus datos personales. Conservaremos solo lo que la ley exige para tus comprobantes y
            reclamos. Los pedidos en curso se completan antes.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={onConfirm}>
            Solicitar eliminación
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function ProfileSheet({ open, onOpenChange, viewer }: { open: boolean; onOpenChange: (o: boolean) => void; viewer: Viewer }) {
  const gateway = useGateway()
  const refresh = useRefreshAccount()
  const [fullName, setFullName] = useState(viewer.fullName ?? "")
  const [phone, setPhone] = useState(viewer.phone ?? "")
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 sm:max-w-md">
        <SheetHeader className="border-b border-border p-4">
          <SheetTitle>Mis datos</SheetTitle>
        </SheetHeader>
        <form
          method="post"
          className="flex flex-col gap-4 p-4"
          noValidate
          onSubmit={async (e) => {
            e.preventDefault()
            setError(null)
            setPending(true)
            const r = await gateway.updateProfile({ fullName, phone })
            setPending(false)
            if (!r.ok) return setError(r.error)
            toast.success("Datos actualizados")
            await refresh()
            onOpenChange(false)
          }}
        >
          {error && <FormAlert>{error}</FormAlert>}
          <Field id="p-name" label="Nombre y apellido">
            <Input {...describedBy("p-name")} autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </Field>
          <Field id="p-phone" label="Celular" hint="Lo usamos para coordinar tu pedido por WhatsApp.">
            <Input {...describedBy("p-phone", undefined, true)} type="tel" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
          <Field id="p-email" label="Correo electrónico" hint="Para cambiarlo, escríbenos por WhatsApp.">
            <Input {...describedBy("p-email", undefined, true)} value={viewer.email} disabled />
          </Field>
          <Button type="submit" size="lg" disabled={pending}>
            {pending ? "Guardando…" : "Guardar"}
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  )
}

const EMPTY_ADDRESS: AddressInput = { label: "", districtSlug: "", line1: "", reference: "", isDefault: false }

function AddressesSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const gateway = useGateway()
  const refresh = useRefreshAccount()
  const { settings } = useStore()
  const { data: addresses = [] } = useAddresses(open)
  const [editing, setEditing] = useState<AddressInput | null>(null)
  const [error, setError] = useState<string | null>(null)
  const districtName = (slug: string) => settings.districts.find((d) => d.slug === slug)?.name ?? slug
  const edit = (a: AddressDTO) => setEditing({ id: a.id, label: a.label ?? "", districtSlug: a.districtSlug, line1: a.line1, reference: a.reference ?? "", isDefault: a.isDefault })

  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o)
        if (!o) setEditing(null)
      }}
    >
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto sm:max-w-md">
        <SheetHeader className="border-b border-border p-4">
          <SheetTitle>{editing ? (editing.id ? "Editar dirección" : "Nueva dirección") : "Direcciones de entrega"}</SheetTitle>
        </SheetHeader>
        {editing ? (
          <form
            method="post"
            className="flex flex-col gap-4 p-4"
            noValidate
            onSubmit={async (e) => {
              e.preventDefault()
              setError(null)
              const r = await gateway.saveAddress(editing)
              if (!r.ok) return setError(r.error)
              toast.success("Dirección guardada")
              await refresh()
              setEditing(null)
            }}
          >
            {error && <FormAlert>{error}</FormAlert>}
            <Field id="a-label" label={<>Nombre <span className="font-normal text-muted-foreground">(opcional)</span></>}>
              <Input {...describedBy("a-label")} placeholder="Casa, oficina…" value={editing.label} onChange={(e) => setEditing({ ...editing, label: e.target.value })} />
            </Field>
            <Field id="a-district" label="Distrito">
              <Select
                {...describedBy("a-district")}
                size="lg"
                placeholder="Elige tu distrito"
                value={editing.districtSlug}
                onValueChange={(v) => setEditing({ ...editing, districtSlug: v })}
                options={settings.districts.map((d) => ({ value: d.slug, label: d.name }))}
              />
            </Field>
            <Field id="a-line" label="Dirección">
              <Input {...describedBy("a-line")} autoComplete="street-address" placeholder="Calle, número y departamento" value={editing.line1} onChange={(e) => setEditing({ ...editing, line1: e.target.value })} />
            </Field>
            <Field id="a-ref" label="Referencia">
              <Input {...describedBy("a-ref")} placeholder="Ej. frente al parque" value={editing.reference} onChange={(e) => setEditing({ ...editing, reference: e.target.value })} />
            </Field>
            <label className="flex items-center gap-3 text-body-md">
              <Checkbox checked={editing.isDefault} onCheckedChange={(v) => setEditing({ ...editing, isDefault: v === true })} /> Usar como predeterminada
            </label>
            <div className="grid gap-2">
              <Button type="submit" size="lg">
                Guardar dirección
              </Button>
              <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                Volver
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col gap-3 p-4">
            {addresses.length === 0 && <p className="text-body-md text-muted-foreground">Aún no guardas direcciones.</p>}
            {addresses.map((a) => (
              <div key={a.id} className="flex items-start gap-3 rounded-lg border border-border bg-card p-4">
                <MapPin className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="flex items-center gap-2 text-label-lg">
                    {a.label ?? districtName(a.districtSlug)}
                    {a.isDefault && <Star className="size-4 fill-dorado text-dorado" aria-label="Predeterminada" />}
                  </span>
                  <span className="text-body-sm text-muted-foreground">
                    {a.line1}, {districtName(a.districtSlug)}
                  </span>
                </div>
                <Button variant="ghost" size="icon-sm" aria-label={`Editar ${a.line1}`} onClick={() => edit(a)}>
                  <Pencil className="size-4" aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Eliminar ${a.line1}`}
                  onClick={async () => {
                    const r = await gateway.deleteAddress(a.id)
                    if (!r.ok) return toast.error(r.error)
                    await refresh()
                  }}
                >
                  <Trash2 className="size-4" aria-hidden />
                </Button>
              </div>
            ))}
            <Button variant="outline" size="lg" onClick={() => setEditing(EMPTY_ADDRESS)}>
              Agregar dirección
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
