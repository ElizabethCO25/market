"use client"

/** Formularios de alta y baja de usuarios del panel. */

import { UserPlus } from "lucide-react"
import { useState, useTransition } from "react"
import { toast } from "sonner"
import { inputClass, MiniField } from "@/components/panel/form-bits"
import { Button } from "@/components/ui/button"
import { ROLE_LABEL, ROLE_SUMMARY, STAFF_ROLES, type StaffRole } from "@/domain/staff-role"
import { grantStaffAction, revokeStaffAction } from "@/server/actions/admin-ops"

export function AddStaffForm() {
  const [pending, start] = useTransition()
  const [email, setEmail] = useState("")
  const [role, setRole] = useState<StaffRole>("OPERADOR")
  return (
    <form
      className="flex flex-col gap-3 rounded-xl bg-muted/50 p-4"
      onSubmit={(e) => {
        e.preventDefault()
        start(async () => {
          const r = await grantStaffAction({ email, role })
          if (!r.ok) return void toast.error(r.error)
          toast.success("Acceso otorgado")
          setEmail("")
        })
      }}
    >
      <p className="text-label-lg">Agregar usuario</p>
      <p className="text-body-sm text-muted-foreground">La persona primero crea su cuenta en la tienda; luego le das acceso con su correo.</p>
      <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
        <MiniField label="Correo de la cuenta" id="st-email">
          <input id="st-email" type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
        </MiniField>
        <MiniField label="Rol" id="st-role">
          <select id="st-role" aria-describedby="st-role-help" className={inputClass} value={role} onChange={(e) => setRole(e.target.value as StaffRole)}>
            {STAFF_ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </select>
        </MiniField>
      </div>
      <p id="st-role-help" className="text-body-sm text-muted-foreground">
        {ROLE_LABEL[role]}: {ROLE_SUMMARY[role]}
      </p>
      <Button type="submit" variant="secondary" disabled={pending || !email}>
        <UserPlus className="size-5" aria-hidden /> Dar acceso
      </Button>
    </form>
  )
}

export function RevokeButton({ id, name }: { id: string; name: string }) {
  const [pending, start] = useTransition()
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      aria-label={`Desactivar acceso de ${name}`}
      onClick={() =>
        start(async () => {
          const r = await revokeStaffAction(id)
          if (!r.ok) return void toast.error(r.error)
          toast.success("Acceso retirado")
        })
      }
    >
      Desactivar
    </Button>
  )
}
