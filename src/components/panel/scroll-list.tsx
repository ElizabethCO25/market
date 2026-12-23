/** Zona con desplazamiento propio para listas largas del panel: la página no crece con la cantidad de datos. */

import { cn } from "@/lib/utils"

/**
 * Ocupa como máximo dos tercios del alto de la pantalla, para que siempre quede página visible desde donde seguir bajando.
 * Recibe foco con el teclado, así se puede recorrer sin mouse.
 */
export function ScrollList({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className={cn(
        // El margen negativo deja espacio al foco y a la sombra de las tarjetas sin mover el contenido.
        "relative -m-1 max-h-[66dvh] overflow-y-auto rounded-xl p-1 pr-3 scrollbar-soft outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
        className,
      )}
    >
      {children}
    </div>
  )
}
