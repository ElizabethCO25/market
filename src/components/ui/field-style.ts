/** Estilo único de los campos (Input, Textarea, Select y campos del panel): borde, fondo, foco, error y deshabilitado. */

export const fieldBase =
  "w-full min-w-0 border border-input bg-card shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20"

/**
 * `lg` (48 px): tienda y acceso. `compact` (44 px): panel, con más datos por pantalla.
 * En móvil el texto nunca baja de 16 px: con menos, Safari de iPhone acerca la página al tocar el campo.
 */
export const fieldSize = {
  lg: "h-12 text-base",
  compact: "h-11 text-base lg:text-body-md",
} as const
