"use client"

/** Controles de la ruta y la compra: mover paradas, volver al orden automático, acciones por parada (WhatsApp) y notas de compra. */

import { ArrowDown, ArrowUp, CircleAlert, MessageCircle, Route, Wallet } from "lucide-react"
import Link from "next/link"
import { useState, useTransition } from "react"
import { toast } from "sonner"
import { inputClass } from "@/components/panel/form-bits"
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
import { customerWhatsappUrl } from "@/config/brand"
import { moveRouteStopAction, resetRouteOrderAction, saveShoppingNoteAction } from "@/server/actions/admin-ops"

export function MoveButtons({ fecha, orderId, code, position, total }: { fecha: string; orderId: string; code: string; position: number; total: number }) {
  const [pending, start] = useTransition()
  const move = (to: number) =>
    start(async () => {
      const r = await moveRouteStopAction({ fecha, orderId, position: to })
      if (!r.ok) toast.error(r.error)
    })
  return (
    <div className="flex w-full shrink-0 gap-1 pl-11 sm:w-auto sm:pl-0">
      <select
        aria-label={`Posición de ${code}`}
        className="h-11 rounded-lg border border-border bg-background px-2 text-body-md tabular-nums"
        value={position}
        disabled={pending || total < 2}
        onChange={(e) => move(Number(e.target.value))}
      >
        {Array.from({ length: total }, (_, i) => (
          <option key={i} value={i + 1}>
            {i + 1}
          </option>
        ))}
      </select>
      <Button size="icon" variant="outline" aria-label="Subir parada" disabled={pending || position === 1} onClick={() => move(position - 1)}>
        <ArrowUp className="size-5" aria-hidden />
      </Button>
      <Button size="icon" variant="outline" aria-label="Bajar parada" disabled={pending || position === total} onClick={() => move(position + 1)}>
        <ArrowDown className="size-5" aria-hidden />
      </Button>
    </div>
  )
}

/** Descarta el orden manual, con confirmación porque no se puede deshacer. */
export function AutoOrderButton({ fecha }: { fecha: string }) {
  const [pending, start] = useTransition()
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button size="sm" variant="outline" disabled={pending}>
          <Route className="size-4" aria-hidden /> Ordenar automáticamente
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Volver al orden automático?</AlertDialogTitle>
          <AlertDialogDescription>Se perderá el orden que definiste a mano para esta entrega.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Conservar mi orden</AlertDialogCancel>
          <AlertDialogAction
            onClick={() =>
              start(async () => {
                const r = await resetRouteOrderAction(fecha)
                if (!r.ok) return void toast.error(r.error)
                toast.success("Ruta ordenada automáticamente")
              })
            }
          >
            Ordenar automáticamente
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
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

export function NoteInput({ fecha, productId, initial }: { fecha: string; productId: string; initial: string }) {
  const [value, setValue] = useState(initial)
  const [saved, setSaved] = useState(initial)
  return (
    <input
      aria-label="Notas de merma o calibre"
      className={`${inputClass} bg-muted/40`}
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
