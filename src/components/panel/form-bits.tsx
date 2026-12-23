"use client"

/** Piezas de formulario del panel: métodos de pago, estilos de campos y conversión de montos. */

import { fieldBase, fieldSize } from "@/components/ui/field-style"
import { cn } from "@/lib/utils"

export const PAYMENT_METHODS = [
  { value: "YAPE", label: "Yape" },
  { value: "PLIN", label: "Plin" },
  { value: "TRANSFERENCIA", label: "Transferencia" },
  { value: "EFECTIVO", label: "Efectivo" },
  { value: "OTRO", label: "Otro" },
] as const

export type PaymentMethodValue = (typeof PAYMENT_METHODS)[number]["value"]

/** Campo compacto del panel; mismo estilo que `Input` de la tienda. */
export const inputClass = `${fieldBase} ${fieldSize.compact} rounded-lg px-3`

export function MiniField({ label, id, children, className }: { label: string; id: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-label-sm text-muted-foreground">
        {label}
      </label>
      {children}
    </div>
  )
}

/** "1234" céntimos → "12,34" para inputs de monto. */
export const centsToInput = (cents: number) => (cents / 100).toFixed(2).replace(".", ",")
