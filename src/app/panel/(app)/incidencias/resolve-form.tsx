"use client"

/** Formulario para resolver una incidencia (crédito, reembolso, reposición, rechazo o revisión). */

import { useState, useTransition } from "react"
import { toast } from "sonner"
import { centsToInput, inputClass, MiniField } from "@/components/panel/form-bits"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import { resolveIncidentAction } from "@/server/actions/admin-ops"

type Decision = "CREDITO" | "REEMBOLSO" | "REPOSICION" | "RECHAZAR" | "REVISAR"

const DECISIONS: { value: Decision; label: string }[] = [
  { value: "CREDITO", label: "Aprobar crédito en tienda" },
  { value: "REEMBOLSO", label: "Aprobar reembolso (Yape/Plin)" },
  { value: "REPOSICION", label: "Reposición en el siguiente reparto" },
  { value: "REVISAR", label: "Marcar en revisión" },
  { value: "RECHAZAR", label: "Rechazar" },
]

export function ResolveForm({ id, preferred, suggestedCents }: { id: string; preferred: "CREDITO" | "REEMBOLSO" | "REPOSICION"; suggestedCents: number }) {
  const [pending, start] = useTransition()
  const [decision, setDecision] = useState<Decision>(preferred)
  const [amount, setAmount] = useState(centsToInput(suggestedCents))
  const [note, setNote] = useState("")
  const needsAmount = decision === "CREDITO" || decision === "REEMBOLSO"
  return (
    <form
      className="flex flex-col gap-3 border-t border-border pt-4"
      onSubmit={(e) => {
        e.preventDefault()
        start(async () => {
          const r = await resolveIncidentAction({ id, decision, amount, note })
          if (!r.ok) return void toast.error(r.error)
          toast.success(decision === "REVISAR" ? "Marcada en revisión" : decision === "RECHAZAR" ? "Incidencia rechazada" : "Incidencia resuelta")
        })
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <MiniField label="Resolución a aplicar" id="inc-decision">
          <Select id="inc-decision" value={decision} onValueChange={setDecision} options={DECISIONS} />
        </MiniField>
        <MiniField label="Monto de ajuste (S/)" id="inc-amount">
          <input id="inc-amount" className={inputClass} inputMode="decimal" disabled={!needsAmount} value={amount} onChange={(e) => setAmount(e.target.value)} />
        </MiniField>
      </div>
      <MiniField label="Nota interna o mensaje al cliente" id="inc-note">
        <textarea
          id="inc-note"
          className={`${inputClass} h-20 py-2`}
          maxLength={500}
          placeholder="Ej. Se abonó S/ 2,50 de crédito por 1 atado faltante de culantro."
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </MiniField>
      <Button type="submit" size="lg" disabled={pending}>
        {decision === "REVISAR" ? "Guardar" : decision === "RECHAZAR" ? "Rechazar incidencia" : "Aprobar y marcar resuelto"}
      </Button>
    </form>
  )
}
