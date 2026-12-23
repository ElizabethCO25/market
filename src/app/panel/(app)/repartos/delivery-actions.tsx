"use client"

/** Controles de cada parada: contacto con el cliente, salir a entregar y registrar la entrega con su cobro. */

import { CircleCheck, MessageCircle, Phone, Truck } from "lucide-react"
import { useState, useTransition } from "react"
import { toast } from "sonner"
import { inputClass, MiniField, PAYMENT_METHODS } from "@/components/panel/form-bits"
import { Button } from "@/components/ui/button"
import { customerWhatsappUrl } from "@/config/brand"
import { formatPEN } from "@/domain/money"
import type { OrderStatus } from "@/domain/order-status"
import { track } from "@/lib/analytics"
import { completeDeliveryAction, startDeliveryAction } from "@/server/actions/admin-delivery"

type Method = NonNullable<Parameters<typeof completeDeliveryAction>[0]["method"]>
const METHODS = PAYMENT_METHODS.filter((m) => m.value !== "OTRO")

export function ContactLinks({ phone, name }: { phone: string; name: string }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <Button asChild variant="outline">
        <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} aria-label={`Llamar a ${name}`}>
          <Phone className="size-4" aria-hidden /> Llamar
        </a>
      </Button>
      <Button asChild variant="outline">
        <a href={customerWhatsappUrl(phone)} target="_blank" rel="noopener noreferrer" aria-label={`Escribir a ${name} por WhatsApp`}>
          <MessageCircle className="size-4" aria-hidden /> WhatsApp
        </a>
      </Button>
    </div>
  )
}

export function StopForm({ id, code, status, dueCents }: { id: string; code: string; status: OrderStatus; dueCents: number }) {
  const [pending, start] = useTransition()
  // Sin valor inicial: obliga a elegir el medio de pago real antes de registrar el cobro.
  const [method, setMethod] = useState<Method | "">("")

  if (status === "EN_PREPARACION") {
    return (
      <Button
        size="lg"
        variant="secondary"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await startDeliveryAction(id)
            if (!r.ok) return void toast.error(r.error)
            toast.success(`${code} en ruta`)
          })
        }
      >
        <Truck className="size-5" aria-hidden /> {pending ? "Guardando…" : "Salir a entregar"}
      </Button>
    )
  }

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        start(async () => {
          const r = await completeDeliveryAction({ orderId: id, expectedCents: dueCents, method: method || undefined })
          if (!r.ok) return void toast.error(r.error)
          track("order_delivered", { order_code: code })
          toast.success(`${code} entregado`)
        })
      }}
    >
      {dueCents > 0 && (
        <MiniField label="¿Cómo pagó el saldo?" id={`method-${id}`}>
          <select id={`method-${id}`} className={inputClass} value={method} onChange={(e) => setMethod(e.target.value as Method | "")} required>
            <option value="">Elige el medio de pago</option>
            {METHODS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </MiniField>
      )}
      <Button type="submit" size="lg" disabled={pending || (dueCents > 0 && !method)}>
        <CircleCheck className="size-5" aria-hidden />
        {pending ? "Guardando…" : dueCents > 0 ? `Cobré ${formatPEN(dueCents)} y entregué` : "Marcar entregado"}
      </Button>
    </form>
  )
}
