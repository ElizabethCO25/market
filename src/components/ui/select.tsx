"use client"

/**
 * Combo box único de la interfaz (Radix Select). Campo y lista desplegable usan los tokens de Market:
 * la flecha queda centrada en alto y a la misma distancia del borde que el texto, y las opciones se alinean con el valor elegido.
 */

import { Check, ChevronDown } from "lucide-react"
import { Select as SelectPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

export interface SelectOption<T extends string = string> {
  value: T
  label: string
}

/** Radix reserva "" para "sin selección"; las opciones vacías ("Todos…") viajan con este valor interno. */
const EMPTY = "__vacio__"

interface SelectProps<T extends string> {
  id?: string
  value: T | ""
  options: readonly SelectOption<T>[]
  onValueChange: (value: T) => void
  /** Texto cuando el valor no coincide con ninguna opción. */
  placeholder?: string
  /** `field`: campo de formulario. `pill`: filtro redondeado junto al buscador. */
  variant?: "field" | "pill"
  disabled?: boolean
  className?: string
  "aria-label"?: string
  "aria-describedby"?: string
}

export function Select<T extends string>({
  value,
  options,
  onValueChange,
  placeholder,
  variant = "field",
  disabled,
  className,
  ...trigger
}: SelectProps<T>) {
  const selected = options.find((o) => o.value === value)
  const pill = variant === "pill"
  return (
    <SelectPrimitive.Root
      value={selected ? selected.value || EMPTY : ""}
      disabled={disabled}
      onValueChange={(v) => {
        // El <select> oculto de Radix puede emitir "" al sincronizarse con el formulario: no es una elección.
        if (v) onValueChange((v === EMPTY ? "" : v) as T)
      }}
    >
      <SelectPrimitive.Trigger
        {...trigger}
        data-slot="select"
        className={cn(
          "group flex h-11 w-full min-w-0 cursor-pointer items-center justify-between gap-2 border border-border bg-background text-left text-body-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-60 data-[placeholder]:text-muted-foreground",
          pill ? "rounded-full px-4" : "rounded-lg px-3",
          className,
        )}
      >
        <span className="truncate">
          <SelectPrimitive.Value placeholder={placeholder}>{selected?.label}</SelectPrimitive.Value>
        </span>
        <SelectPrimitive.Icon asChild>
          <ChevronDown
            className="size-4 shrink-0 text-muted-foreground transition-transform duration-state-change group-data-[state=open]:rotate-180"
            aria-hidden
          />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={4}
          collisionPadding={16}
          className="z-50 max-h-[min(20rem,var(--radix-select-content-available-height))] w-max max-w-[calc(100vw-2rem)] min-w-(--radix-select-trigger-width) overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-lg data-[state=open]:animate-in data-[state=open]:fade-in-0"
        >
          <SelectPrimitive.Viewport className="p-1">
            {options.map((o) => (
              <SelectPrimitive.Item
                key={o.value}
                value={o.value || EMPTY}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-md text-body-md outline-none select-none data-[highlighted]:bg-accent data-[state=checked]:font-semibold data-[state=checked]:text-accent-foreground",
                  // Relleno del campo menos el de la lista (4 px): el texto de las opciones cae bajo el del campo.
                  pill ? "px-3" : "px-2",
                )}
              >
                <SelectPrimitive.ItemText>{o.label}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator>
                  <Check className="size-4 shrink-0 text-verde-bosque" aria-hidden />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  )
}
