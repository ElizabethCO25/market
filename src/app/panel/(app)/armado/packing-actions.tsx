"use client"

/** Verificación del contenido de un pedido y botón para marcarlo como armado. */

import { PackageCheck, Undo2 } from "lucide-react"
import { useTransition } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { allLinesChecked } from "@/domain/packing"
import { useMounted } from "@/hooks/use-mounted"
import { setPackedAction } from "@/server/actions/admin-ops"
import { usePackingStore } from "@/stores/packing"

const NONE: string[] = []

export function PackingForm({
  orderId,
  packed,
  editable,
  lines,
}: {
  orderId: string
  packed: boolean
  /** false cuando el pedido ya salió: solo se consulta. */
  editable: boolean
  lines: { id: string; name: string; quantity: string }[]
}) {
  const mounted = useMounted()
  const stored = usePackingStore((s) => s.checked[orderId]) ?? NONE
  const { toggle, clear } = usePackingStore.getState()
  const [pending, start] = useTransition()
  const checked = mounted ? stored : NONE
  const count = packed ? lines.length : lines.filter((l) => checked.includes(l.id)).length
  const ready = allLinesChecked(lines.map((l) => l.id), checked)

  const save = (next: boolean) =>
    start(async () => {
      const r = await setPackedAction({ orderId, packed: next, checkedLineIds: next ? checked : [] })
      if (!r.ok) return void toast.error(r.error)
      clear(orderId)
      toast.success(next ? "Pedido armado" : "Pedido devuelto a Por armar")
    })

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
        {lines.map((l) => (
          <li key={l.id}>
            <label className="flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2 text-body-md has-[:disabled]:cursor-default">
              <Checkbox checked={packed || checked.includes(l.id)} disabled={packed || pending} onCheckedChange={() => toggle(orderId, l.id)} />
              <span className="min-w-0 flex-1">{l.name}</span>
              <span className="shrink-0 font-semibold">{l.quantity}</span>
            </label>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-body-sm text-muted-foreground">
          {count} de {lines.length} verificados
        </p>
        {editable &&
          (packed ? (
            <Button size="sm" variant="outline" disabled={pending} onClick={() => save(false)}>
              <Undo2 className="size-4" aria-hidden /> Volver a Por armar
            </Button>
          ) : (
            <Button size="sm" disabled={pending || !ready} onClick={() => save(true)}>
              <PackageCheck className="size-4" aria-hidden /> {pending ? "Guardando…" : "Marcar armado"}
            </Button>
          ))}
      </div>
    </div>
  )
}
