"use client"

/** Acciones sobre un pedido en el panel: adelanto, estados, pagos, total final, cancelar y WhatsApp. */

import { Info } from "lucide-react"
import { useState, useTransition } from "react"
import { toast } from "sonner"
import { centsToInput, inputClass, MiniField, PAYMENT_METHODS, type PaymentMethodValue } from "@/components/panel/form-bits"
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
import { Select } from "@/components/ui/select"
import type { OrderStatus } from "@/domain/order-status"
import type { ActionResult } from "@/features/types"
import { track } from "@/lib/analytics"
import {
  changeOrderStatusAction,
  confirmAdvanceAction,
  registerPaymentAction,
  setFinalTotalAction,
} from "@/server/actions/admin-orders"

interface Props {
  order: { id: string; code: string; status: OrderStatus; advanceCents: number; pendingCents: number; finalTotalCents: number | null }
}

function useAction() {
  const [pending, start] = useTransition()
  const exec = (fn: () => Promise<ActionResult<unknown>>, success: string, after?: () => void) =>
    start(async () => {
      const r = await fn()
      if (!r.ok) {
        toast.error(r.error)
        return
      }
      toast.success(success)
      after?.()
    })
  return { pending, exec }
}

function PaymentForm({
  idPrefix,
  defaultCents,
  submitLabel,
  onSubmit,
  pending,
}: {
  idPrefix: string
  defaultCents: number
  submitLabel: string
  pending: boolean
  onSubmit: (v: { method: PaymentMethodValue; amount: string; reference: string }) => void
}) {
  const [method, setMethod] = useState<PaymentMethodValue>("YAPE")
  const [amount, setAmount] = useState(centsToInput(defaultCents))
  const [reference, setReference] = useState("")
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit({ method, amount, reference })
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <MiniField label="Medio de pago" id={`${idPrefix}-method`}>
          <Select id={`${idPrefix}-method`} value={method} onValueChange={setMethod} options={PAYMENT_METHODS} />
        </MiniField>
        <MiniField label="Monto (S/)" id={`${idPrefix}-amount`}>
          <input id={`${idPrefix}-amount`} className={inputClass} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </MiniField>
      </div>
      <MiniField label="N.° de operación (opcional)" id={`${idPrefix}-ref`}>
        <input id={`${idPrefix}-ref`} className={inputClass} maxLength={80} value={reference} onChange={(e) => setReference(e.target.value)} />
      </MiniField>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Guardando…" : submitLabel}
      </Button>
    </form>
  )
}

export function OrderActions({ order }: Props) {
  const { pending, exec } = useAction()
  const [finalAmount, setFinalAmount] = useState(order.finalTotalCents ? centsToInput(order.finalTotalCents) : "")
  const [reason, setReason] = useState("")
  const canCancel = !["ENTREGADO", "CANCELADO"].includes(order.status)
  const go = (to: "EN_PREPARACION" | "EN_CAMINO" | "ENTREGADO", label: string) =>
    exec(() => changeOrderStatusAction({ orderId: order.id, to }), label, () => {
      if (to === "ENTREGADO") track("order_delivered", { order_code: order.code })
    })

  return (
    <div className="flex flex-col gap-4">
      {order.status === "RECIBIDO" && (
        <>
          <p className="flex gap-2 rounded-lg bg-verde-suave/25 p-3 text-body-sm text-verde-bosque">
            <Info className="size-4 shrink-0 translate-y-0.5" aria-hidden />
            Coordina el 50 % de adelanto por WhatsApp. Al confirmarlo, el pedido pasa de Recepcionado a Adelanto confirmado.
          </p>
          <PaymentForm
            idPrefix="adv"
            defaultCents={order.advanceCents}
            submitLabel="Confirmar 50 % de adelanto"
            pending={pending}
            onSubmit={(v) =>
              exec(() => confirmAdvanceAction({ orderId: order.id, ...v }), "Adelanto confirmado", () =>
                track("advance_confirmed", { order_code: order.code }),
              )
            }
          />
        </>
      )}

      {(order.status === "ADELANTO_CONFIRMADO" || order.status === "EN_PREPARACION" || order.status === "EN_CAMINO") && (
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            exec(() => setFinalTotalAction({ orderId: order.id, amount: finalAmount }), "Total final guardado")
          }}
        >
          <MiniField label="Total final con peso real (S/)" id="final-total" className="flex-1">
            <input id="final-total" className={inputClass} inputMode="decimal" placeholder="Ej. 72,40" value={finalAmount} onChange={(e) => setFinalAmount(e.target.value)} />
          </MiniField>
          <Button type="submit" variant="outline" disabled={pending || !finalAmount}>
            Guardar
          </Button>
        </form>
      )}

      {order.status === "ADELANTO_CONFIRMADO" && (
        <Button size="lg" disabled={pending} onClick={() => go("EN_PREPARACION", "Pedido en preparación")}>
          Pasar a En preparación
        </Button>
      )}
      {order.status === "EN_PREPARACION" && (
        <Button size="lg" disabled={pending} onClick={() => go("EN_CAMINO", "Pedido en ruta")}>
          Pasar a En ruta
        </Button>
      )}
      {order.status === "EN_CAMINO" && (
        <>
          {order.pendingCents > 0 && (
            <PaymentForm
              idPrefix="bal"
              defaultCents={order.pendingCents}
              submitLabel="Registrar cobro del saldo"
              pending={pending}
              onSubmit={(v) => exec(() => registerPaymentAction({ orderId: order.id, kind: "SALDO", ...v }), "Cobro registrado")}
            />
          )}
          <Button size="lg" variant={order.pendingCents > 0 ? "outline" : "default"} disabled={pending} onClick={() => go("ENTREGADO", "Pedido entregado")}>
            Marcar como entregado
          </Button>
        </>
      )}
      {order.status === "CANCELADO" && (
        <details className="rounded-lg border border-border p-3">
          <summary className="min-h-11 cursor-pointer content-center text-label-lg">Registrar devolución</summary>
          <div className="pt-3">
            <PaymentForm
              idPrefix="ref"
              defaultCents={order.advanceCents}
              submitLabel="Registrar devolución"
              pending={pending}
              onSubmit={(v) => exec(() => registerPaymentAction({ orderId: order.id, kind: "DEVOLUCION", ...v }), "Devolución registrada")}
            />
          </div>
        </details>
      )}

      {canCancel && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" className="text-destructive">
              Cancelar pedido
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Cancelar el pedido {order.code}?</AlertDialogTitle>
              <AlertDialogDescription>
                El saldo a favor usado vuelve al cliente. Si ya pagó el adelanto, registra la devolución después.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <MiniField label="Motivo (visible en la cronología)" id="cancel-reason">
              <textarea id="cancel-reason" className={`${inputClass} h-20 py-2`} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
            </MiniField>
            <AlertDialogFooter>
              <AlertDialogCancel>Volver</AlertDialogCancel>
              <AlertDialogAction
                disabled={!reason.trim()}
                className="bg-destructive text-white hover:bg-destructive/90"
                onClick={() => exec(() => changeOrderStatusAction({ orderId: order.id, to: "CANCELADO", note: reason }), "Pedido cancelado")}
              >
                Cancelar pedido
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  )
}
