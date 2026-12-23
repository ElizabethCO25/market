"use client"

/** Pedido fijo semanal del cliente: lista, pausar, saltar una semana, confirmar o eliminar. */

import { CalendarOff, Info, TrendingDown, TrendingUp, MapPin, MessageCircle, Plus, Search, ShoppingBasket, Trash2 } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import { PageSkeleton, RequireAuth } from "@/components/account/require-auth"
import { ProductImage } from "@/components/catalog/product-image"
import { Stepper } from "@/components/catalog/stepper"
import { describedBy, Field } from "@/components/forms/field"
import { PageHeader } from "@/components/layout/page-header"
import { minus, TotalRow } from "@/components/orders/order-parts"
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
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { Select } from "@/components/ui/select"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { whatsappUrl } from "@/config/brand"
import { formatPEN } from "@/domain/money"
import { freeShippingProgress } from "@/domain/pricing"
import { defaultMode, formatQuantity, minQuantity, stepValue } from "@/domain/quantity"
import { cutoffLabel, formatLimaDate, formatRemaining, nextCutoff, nextDeliveryDate } from "@/domain/schedule"
import { useAddresses, useGateway, useRefreshAccount, useStandingOrder } from "@/features/gateway/provider"
import type { StandingChange } from "@/features/gateway/types"
import type { AddressDTO, StandingItem, StandingOrderDTO, Viewer } from "@/features/types"
import { useNowMinute } from "@/hooks/use-now"
import { useStandingEstimate } from "@/hooks/use-standing-estimate"
import { sellConfig } from "@/lib/product"
import { cn } from "@/lib/utils"

export function StandingPage() {
  return <RequireAuth>{(viewer) => <Loader viewer={viewer} />}</RequireAuth>
}

function Loader({ viewer }: { viewer: Viewer }) {
  const standing = useStandingOrder()
  const addresses = useAddresses()
  if (standing.isPending || addresses.isPending) return <PageSkeleton />
  // key: reinicia el editor cuando cambia lo guardado en el servidor.
  return (
    <StandingEditor
      key={JSON.stringify(standing.data)}
      viewer={viewer}
      standing={standing.data ?? null}
      addresses={addresses.data ?? []}
    />
  )
}

const LAST_SEEN_KEY = "market-standing-subtotal"
/** Total de productos de la lista guardada la última vez que se abrió esta pantalla (solo en este navegador). */
const readLastSeenSubtotal = () => {
  const v = Number(window.localStorage.getItem(LAST_SEEN_KEY))
  return Number.isFinite(v) && v > 0 ? v : null
}
const writeLastSeenSubtotal = (cents: number) => window.localStorage.setItem(LAST_SEEN_KEY, String(cents))

const sameDay = (iso: string | null, d: Date) => !!iso && iso.slice(0, 10) === d.toISOString().slice(0, 10)

function StandingEditor({ viewer, standing, addresses }: { viewer: Viewer; standing: StandingOrderDTO | null; addresses: AddressDTO[] }) {
  const gateway = useGateway()
  const refresh = useRefreshAccount()
  const { settings, productsById } = useStore()
  // Solo se monta en el cliente (tras cargar la sesión), así que `new Date()` es seguro aquí.
  const now = useNowMinute() ?? new Date()
  const def = addresses.find((a) => a.isDefault) ?? addresses[0]
  const [items, setItems] = useState<StandingItem[]>(standing?.items ?? [])
  const [address, setAddress] = useState({
    districtSlug: standing?.districtSlug ?? def?.districtSlug ?? viewer.districtSlug ?? "",
    addressLine: standing?.addressLine ?? def?.line1 ?? "",
    reference: standing?.reference ?? def?.reference ?? "",
  })
  const [editingAddress, setEditingAddress] = useState<boolean>(!standing && !def)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const estimate = useStandingEstimate(items, address.districtSlug)
  // Aviso de cambio de precios: se compara el total de la lista guardada con el de la última visita a esta pantalla.
  const saved = useStandingEstimate(standing?.items ?? [], standing?.districtSlug ?? null)
  const savedSubtotal = standing ? saved.totals.subtotalCents : null
  const [lastSeenSubtotal] = useState(() => readLastSeenSubtotal())
  useEffect(() => {
    if (savedSubtotal !== null && savedSubtotal > 0) writeLastSeenSubtotal(savedSubtotal)
  }, [savedSubtotal])
  const priceChange = savedSubtotal !== null && lastSeenSubtotal !== null && savedSubtotal > 0 && savedSubtotal !== lastSeenSubtotal ? savedSubtotal - lastSeenSubtotal : 0
  const next = nextDeliveryDate(now, settings)
  const cutoff = nextCutoff(now, settings)
  const skipped = sameDay(standing?.skipDate ?? null, next)
  const confirmed = sameDay(standing?.confirmedFor ?? null, next)
  const dirty =
    !standing ||
    JSON.stringify(items) !== JSON.stringify(standing.items) ||
    address.districtSlug !== standing.districtSlug ||
    address.addressLine !== standing.addressLine ||
    (address.reference || null) !== standing.reference

  const save = async () => {
    setPending(true)
    const r = await gateway.saveStandingOrder({ ...address, items })
    setPending(false)
    if (!r.ok) {
      toast.error(r.error)
      return false
    }
    toast.success(standing ? "Cambios guardados" : "Pedido fijo creado")
    await refresh()
    return true
  }
  const change = async (c: StandingChange, message: string) => {
    if (c === "confirm" && dirty && !(await save())) return
    setPending(true)
    const r = await gateway.updateStandingOrder(c)
    setPending(false)
    if (!r.ok) return toast.error(r.error)
    toast.success(message)
    await refresh()
  }

  const setQty = (productId: string, value: number) =>
    setItems((cur) => (value <= 0 ? cur.filter((i) => i.productId !== productId) : cur.map((i) => (i.productId === productId ? { ...i, value } : i))))
  const remove = (productId: string) => {
    const prev = items
    setItems((cur) => cur.filter((i) => i.productId !== productId))
    toast("Producto quitado", { action: { label: "Deshacer", onClick: () => setItems(prev) } })
  }

  const district = settings.districts.find((d) => d.slug === address.districtSlug)
  const { totals } = estimate
  const whatsappText = `Hola, quiero actualizar mi pedido fijo semanal: ${estimate.lines
    .map((l) => `${l.product.name} ${formatQuantity({ mode: l.item.mode, value: l.item.value }, l.product.unitShort)}`)
    .join(", ")}.`

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
      <PageHeader title="Pedido fijo semanal" description={`Entrega cada domingo · ${settings.deliveryWindow} h`} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="flex flex-col gap-6">
          {standing && (
            <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span
                    className={cn(
                      "inline-flex rounded-full px-3 py-1 text-label-sm",
                      standing.isPaused ? "bg-muted text-muted-foreground" : "bg-accent text-accent-foreground",
                    )}
                  >
                    {standing.isPaused ? "Pausado" : skipped ? "Saltas esta semana" : confirmed ? "Confirmado" : "Activo"}
                  </span>
                  <p className="mt-2 text-title-md">Próxima entrega: {formatLimaDate(next)}</p>
                  <p className="text-body-sm text-muted-foreground">
                    Cierra {cutoffLabel(settings)} · En {formatRemaining(now, cutoff)}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pending}
                  onClick={() =>
                    standing.isPaused ? change("resume", "Pedido fijo reactivado") : change("pause", "Pedido fijo en pausa")
                  }
                >
                  {standing.isPaused ? "Reanudar" : "Pausar"}
                </Button>
              </div>
              {!standing.isPaused && (
                <p className="text-body-sm text-muted-foreground">
                  Si no respondes antes del cierre, tu pedido fijo se confirma con la lista de la semana anterior.
                </p>
              )}
            </section>
          )}

          {standing && !standing.isPaused && (
            <section className="flex items-center gap-3 rounded-xl bg-secondary p-4 text-secondary-foreground">
              <CalendarOff className="size-5 shrink-0" aria-hidden />
              <p className="flex-1 text-body-md">
                {skipped ? `No enviaremos tu pedido fijo el ${formatLimaDate(next)}.` : "¿No estarás este domingo?"}
              </p>
              <Button
                variant="outline"
                size="sm"
                disabled={pending}
                onClick={() => (skipped ? change("unskip", "Volvemos a enviar tu pedido este domingo") : change("skip", "Saltamos esta semana"))}
              >
                {skipped ? "Deshacer" : "Saltar esta semana"}
              </Button>
            </section>
          )}

          {priceChange !== 0 && (
            <section role="status" className="flex gap-3 rounded-xl bg-kraft/50 p-4 text-body-md">
              {priceChange > 0 ? <TrendingUp className="mt-0.5 size-5 shrink-0" aria-hidden /> : <TrendingDown className="mt-0.5 size-5 shrink-0" aria-hidden />}
              <p>
                <strong>Los precios cambiaron.</strong> Los productos de tu lista {priceChange > 0 ? "subieron" : "bajaron"}{" "}
                {formatPEN(Math.abs(priceChange))} desde tu última visita: ahora suman {formatPEN(savedSubtotal ?? 0)}.
              </p>
            </section>
          )}

          <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="text-title-md">
                Tu lista semanal <span className="font-normal text-muted-foreground">· {items.length} productos</span>
              </h2>
              <Button variant="outline" size="sm" onClick={() => setPickerOpen(true)}>
                <Plus className="size-4" aria-hidden /> Agregar
              </Button>
            </div>
            <p className="flex gap-2 rounded-lg bg-muted/60 p-3 text-body-sm text-muted-foreground">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                Los precios de frutas y verduras pueden variar de un pedido a otro. Cada semana se aplican los precios vigentes; si
                cambian, te lo avisamos aquí, en esta pantalla, junto con el nuevo total estimado.
              </span>
            </p>
            {items.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-6 text-center">
                <ShoppingBasket className="size-8 text-muted-foreground" aria-hidden />
                <p className="text-title-md">Tu lista semanal está vacía</p>
                <p className="text-body-md text-muted-foreground">Agrega frutas y verduras para recibirlas cada domingo.</p>
                <Button className="mt-2" onClick={() => setPickerOpen(true)}>
                  Agregar productos
                </Button>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {estimate.lines.map((l) => {
                  const config = sellConfig(l.product)
                  const q = { mode: l.item.mode, value: l.item.value }
                  return (
                    <li key={l.item.productId} className="flex flex-wrap items-center gap-3 py-3">
                      <div className="relative size-12 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                        <ProductImage product={l.product} sizes="48px" />
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="text-body-md">{l.product.name}</span>
                        <span className={cn("text-body-sm", l.unavailable ? "text-warning" : "text-muted-foreground")}>
                          {l.unavailable ? "Agotado esta semana · no suma al total" : formatPEN(l.subtotalCents)}
                        </span>
                      </div>
                      <Stepper
                        size="sm"
                        label={`cantidad de ${l.product.name}`}
                        valueText={formatQuantity(q, l.product.unitShort)}
                        onDecrement={() => {
                          const v = stepValue(config, q, -1)
                          if (v <= 0) remove(l.item.productId)
                          else setQty(l.item.productId, v)
                        }}
                        onIncrement={() => setQty(l.item.productId, stepValue(config, q, 1))}
                      />
                      <Button variant="ghost" size="icon-sm" aria-label={`Quitar ${l.product.name}`} onClick={() => remove(l.item.productId)}>
                        <Trash2 className="size-4" aria-hidden />
                      </Button>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-card">
            <div className="flex items-start justify-between gap-3">
              <div className="flex gap-3">
                <MapPin className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
                <div>
                  <h2 className="text-title-md">Dirección habitual</h2>
                  {!editingAddress && (
                    <p className="text-body-md">
                      {address.addressLine || "Sin dirección"}
                      {district && `, ${district.name}`}
                    </p>
                  )}
                </div>
              </div>
              {!editingAddress && (
                <Button variant="ghost" size="sm" onClick={() => setEditingAddress(true)}>
                  Cambiar
                </Button>
              )}
            </div>
            {editingAddress && (
              <div className="flex flex-col gap-3">
                {addresses.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {addresses.map((a) => (
                      <Button
                        key={a.id}
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setAddress({ districtSlug: a.districtSlug, addressLine: a.line1, reference: a.reference ?? "" })
                          setEditingAddress(false)
                        }}
                      >
                        {a.label ?? a.line1}
                      </Button>
                    ))}
                  </div>
                )}
                <Field id="so-district" label="Distrito">
                  <Select
                {...describedBy("so-district")}
                size="lg"
                placeholder="Elige tu distrito"
                value={address.districtSlug}
                onValueChange={(v) => setAddress((a) => ({ ...a, districtSlug: v }))}
                options={settings.districts.map((d) => ({ value: d.slug, label: d.name }))}
              />
                </Field>
                <Field id="so-line" label="Dirección">
                  <Input {...describedBy("so-line")} value={address.addressLine} placeholder="Calle, número y departamento" onChange={(e) => setAddress((a) => ({ ...a, addressLine: e.target.value }))} />
                </Field>
                <Field id="so-ref" label="Referencia">
                  <Input {...describedBy("so-ref")} value={address.reference} placeholder="Ej. frente al parque" onChange={(e) => setAddress((a) => ({ ...a, reference: e.target.value }))} />
                </Field>
              </div>
            )}
            {district && (
              <p className="text-body-sm text-muted-foreground">
                {district.inZone
                  ? `Entrega en tu zona · ${formatPEN(settings.deliveryFeeCents)} (gratis desde ${formatPEN(settings.freeShippingThresholdCents)})`
                  : `Fuera de zona · ${formatPEN(settings.outOfZoneFeeCents)}`}
              </p>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-card lg:sticky lg:top-24">
          {totals.missingForFreeShippingCents > 0 && items.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-body-sm">
                Te faltan <strong>{formatPEN(totals.missingForFreeShippingCents)}</strong> para envío gratis
              </p>
              <Progress value={freeShippingProgress(totals.subtotalCents, settings)} aria-label="Avance hacia el envío gratis" />
            </div>
          )}
          <dl className="flex flex-col gap-2">
            {totals.promoSavingsCents > 0 && <TotalRow label="Ahorro por promociones" value={minus(totals.promoSavingsCents)} tone="primary" />}
            <TotalRow label="Subtotal productos" value={formatPEN(totals.subtotalCents)} tone="muted" />
            <TotalRow label={`Envío${district ? ` en ${district.name}` : ""}`} value={totals.deliveryFeeCents ? formatPEN(totals.deliveryFeeCents) : "Gratis"} tone="muted" />
            <div className="border-t border-border pt-3">
              <TotalRow label="Total estimado" value={formatPEN(totals.totalCents)} strong />
            </div>
            <TotalRow label={`Adelanto del ${settings.advancePercent} %`} value={formatPEN(totals.advanceCents)} tone="muted" />
          </dl>
          {!totals.meetsMinimum && items.length > 0 && (
            <p className="rounded-lg bg-secondary p-3 text-body-sm text-secondary-foreground">
              El pedido mínimo semanal es de {formatPEN(settings.minOrderCents)} en productos. Te faltan {formatPEN(totals.missingForMinimumCents)}.
            </p>
          )}
          {confirmed && !dirty && (
            <p className="rounded-lg bg-accent p-3 text-body-sm text-accent-foreground" role="status">
              Lista guardada para el {formatLimaDate(next)}.
            </p>
          )}
          <div className="flex flex-col gap-2">
            {dirty && (
              <Button size="lg" disabled={pending || items.length === 0 || !address.addressLine || !address.districtSlug} onClick={save}>
                {standing ? "Guardar cambios" : "Crear pedido fijo"}
              </Button>
            )}
            {standing && !standing.isPaused && !skipped && (
              <Button
                size="lg"
                variant={dirty ? "outline" : "default"}
                disabled={pending || !totals.meetsMinimum}
                onClick={() => change("confirm", `Lista confirmada para el ${formatLimaDate(next)}`)}
              >
                Confirmar lista para este domingo
              </Button>
            )}
            <Button asChild variant="ghost">
              <a href={whatsappUrl(whatsappText)} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="size-4" aria-hidden /> Enviar cambios por WhatsApp
              </a>
            </Button>
            {standing && <DeleteStanding onConfirm={() => change("delete", "Pedido fijo eliminado")} />}
          </div>
        </aside>
      </div>

      <ProductPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        selected={new Set(items.map((i) => i.productId))}
        onAdd={(productId) => {
          const p = productsById.get(productId)
          if (!p) return
          const config = sellConfig(p)
          const mode = defaultMode(config)
          setItems((cur) => [...cur, { productId, mode, value: minQuantity(config, mode) }])
          toast.success(`${p.name} agregado a tu lista`)
        }}
      />
    </div>
  )
}

function DeleteStanding({ onConfirm }: { onConfirm: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" className="text-destructive">
          Eliminar pedido fijo
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Eliminar tu pedido fijo?</AlertDialogTitle>
          <AlertDialogDescription>Dejaremos de preparar tu lista cada semana. Tus pedidos anteriores no cambian.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Mantener</AlertDialogCancel>
          <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={onConfirm}>
            Eliminar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function ProductPicker({
  open,
  onOpenChange,
  selected,
  onAdd,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  selected: Set<string>
  onAdd: (productId: string) => void
}) {
  const { catalog } = useStore()
  const [query, setQuery] = useState("")
  const results = useMemo(() => {
    const q = query.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    return catalog.products.filter(
      (p) => p.isAvailable && (!q || p.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(q)),
    )
  }, [catalog.products, query])
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b border-border p-4">
          <SheetTitle>Agregar al pedido fijo</SheetTitle>
          <div className="relative mt-2">
            <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input className="pl-12" placeholder="Buscar producto" aria-label="Buscar producto" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </SheetHeader>
        <ul className="flex-1 divide-y divide-border overflow-y-auto px-4">
          {results.map((p) => (
            <li key={p.id} className="flex items-center gap-3 py-3">
              <div className="relative size-12 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                <ProductImage product={p} sizes="48px" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="text-body-md">{p.name}</span>
                <span className="text-body-sm text-muted-foreground">
                  {formatPEN(p.priceCents)} / {p.sellMode === "UNIT" ? p.unitShort : "kg"}
                </span>
              </div>
              <Button size="sm" variant={selected.has(p.id) ? "ghost" : "outline"} disabled={selected.has(p.id)} onClick={() => onAdd(p.id)}>
                {selected.has(p.id) ? "En tu lista" : "Agregar"}
              </Button>
            </li>
          ))}
          {results.length === 0 && <li className="py-8 text-center text-body-md text-muted-foreground">Sin resultados.</li>}
        </ul>
      </SheetContent>
    </Sheet>
  )
}
