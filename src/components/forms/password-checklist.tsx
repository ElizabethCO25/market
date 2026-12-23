/**
 * Validación en vivo de la contraseña: una barra fina que se llena y una sola línea que dice qué falta.
 * Antes de escribir es solo una ayuda; al cumplir todo queda en "Contraseña segura".
 */

import { Check } from "lucide-react"
import { checkPassword } from "@/domain/password"
import { cn } from "@/lib/utils"

export function PasswordChecklist({ id, password, showMissing = false }: { id: string; password: string; showMissing?: boolean }) {
  const { rules, met, valid } = checkPassword(password)
  const missing = rules.filter((r) => !r.met)
  const started = password.length > 0 || showMissing
  const text = valid
    ? "Contraseña segura"
    : started
      ? `Te falta: ${missing.map((r) => r.short).join(" · ")}`
      : "8 caracteres, mayúscula, minúscula y número"
  return (
    <div className="px-4" data-met={met}>
      <div
        aria-hidden
        className={cn(
          "h-1 overflow-hidden rounded-full bg-border transition-[opacity,margin,height] duration-300 motion-reduce:transition-none",
          started ? "mb-1.5 opacity-100" : "mb-0 h-0 opacity-0",
        )}
      >
        <div
          className={cn(
            "h-full origin-left rounded-full transition-[transform,background-color] duration-300 ease-out motion-reduce:transition-none",
            showMissing && !valid ? "bg-destructive" : valid ? "bg-primary" : "bg-primary/50",
          )}
          style={{ transform: `scaleX(${met / rules.length})` }}
        />
      </div>
      <p
        id={id}
        role="status"
        className={cn(
          "-mr-3 flex items-center gap-1.5 text-body-sm transition-colors duration-300",
          valid ? "text-primary" : showMissing ? "text-destructive" : "text-muted-foreground",
        )}
      >
        {valid && <Check className="size-4 shrink-0 animate-in fade-in zoom-in-50 motion-reduce:animate-none" aria-hidden />}
        {text}
      </p>
    </div>
  )
}
