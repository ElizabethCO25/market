/** Lista en vivo de los requisitos de la contraseña: cada uno se marca al cumplirse mientras la persona escribe. */

import { Circle, CircleCheck } from "lucide-react"
import { checkPassword } from "@/domain/password"
import { cn } from "@/lib/utils"

export function PasswordChecklist({ id, password, showMissing = false }: { id: string; password: string; showMissing?: boolean }) {
  const { rules, met } = checkPassword(password)
  return (
    <div className="px-1">
      <ul id={id} aria-label="Requisitos de la contraseña" className="grid grid-cols-1 gap-x-2 gap-y-1.5 min-[360px]:grid-cols-2">
        {rules.map((r) => {
          const Icon = r.met ? CircleCheck : Circle
          return (
            <li
              key={r.id}
              data-met={r.met}
              className={cn(
                "flex items-center gap-2 text-body-sm transition-colors duration-state-change",
                r.met ? "font-medium text-primary" : showMissing ? "text-destructive" : "text-muted-foreground",
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden />
              <span>
                {r.label}
                <span className="sr-only">{r.met ? ": cumplido" : ": pendiente"}</span>
              </span>
            </li>
          )
        })}
      </ul>
      <p className="sr-only" role="status">
        {password ? `${met} de ${rules.length} requisitos cumplidos` : ""}
      </p>
    </div>
  )
}
