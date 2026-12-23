"use client"

/** Controles de la ruta y la compra: mover paradas, acciones por parada (WhatsApp), check de armado y notas de compra. */

import { ArrowDown, ArrowUp, CircleAlert, MessageCircle, Wallet } from "lucide-react"
import Link from "next/link"
import { useState, useTransition } from "react"
import { toast } from "sonner"
import { inputClass } from "@/components/panel/form-bits"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { customerWhatsappUrl } from "@/config/brand"
import { moveRouteStopAction, saveShoppingNoteAction, togglePackedAction } from "@/server/actions/admin-ops"

export function MoveButtons({ fecha, orderId, first, last }: { fecha: string; orderId: string; first: boolean; last: boolean }) {
  const [pending, start] = useTransition()
  const move = (direction: "up" | "down") =>
    start(async () => {
      const r = await moveRouteStopAction({ fecha, orderId, direction })
      if (!r.ok) toast.error(r.error)
    })
  return (
    <div className="flex gap-1">
      <Button size="icon" variant="outline" aria-label="Subir parada" disabled={pending || first} onClick={() => move("up")}>
        <ArrowUp className="size-5" aria-hidden />
      </Button>
      <Button size="icon" variant="outline" aria-label="Bajar parada" disabled={pending || last} onClick={() => move("down")}>
        <ArrowDown className="size-5" aria-hidden />
      </Button>
    </div>
  )
}

export function StopActions({ code, phone }: { code: string; phone: string }) {
  return (
    <>
      <Button asChild size="sm">
        <Link href={`/panel/pedidos?id=${code}`}>
          <Wallet className="size-4" aria-hidden /> Cobrar saldo
        </Link>
      </Button>
      <Button asChild size="sm" variant="outline">
        <a href={customerWhatsappUrl(phone)} target="_blank" rel="noopener noreferrer">
          <MessageCircle className="size-4" aria-hidden /> WhatsApp
        </a>
      </Button>
      <Button asChild size="sm" variant="ghost" className="text-destructive">
        <Link href={`/panel/incidencias?q=${code}`}>
          <CircleAlert className="size-4" aria-hidden /> Incidencia
        </Link>
      </Button>
    </>
  )
}

export function PackedToggle({ orderId, packed, label }: { orderId: string; packed: boolean; label: string }) {
  const [pending, start] = useTransition()
  return (
    <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-border px-3 text-body-md has-[:checked]:bg-verde-suave/20">
      <Checkbox
        checked={packed}
        disabled={pending}
        onCheckedChange={() =>
          start(async () => {
            const r = await togglePackedAction(orderId)
            if (!r.ok) toast.error(r.error)
          })
        }
      />
      <span className="flex-1">{label}</span>
      <span className="text-body-sm text-muted-foreground">{packed ? "Listo" : "Pendiente"}</span>
    </label>
  )
}

export function NoteInput({ fecha, productId, initial }: { fecha: string; productId: string; initial: string }) {
  const [value, setValue] = useState(initial)
  const [saved, setSaved] = useState(initial)
  return (
    <input
      aria-label="Notas de merma o calibre"
      className={inputClass}
      placeholder="Notas de merma o calibre…"
      maxLength={200}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={async () => {
        if (value === saved) return
        const r = await saveShoppingNoteAction({ fecha, productId, note: value })
        if (!r.ok) return void toast.error(r.error)
        setSaved(value)
        toast.success("Nota guardada")
      }}
    />
  )
}
