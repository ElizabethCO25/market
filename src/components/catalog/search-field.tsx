"use client"

import { Search, X } from "lucide-react"
import { usePathname, useRouter } from "next/navigation"
import { fieldBase, fieldSize } from "@/components/ui/field-style"
import { useUI } from "@/stores/ui"
import { cn } from "@/lib/utils"

/** Búsqueda instantánea del catálogo (filtra mientras se escribe). */
export function SearchField({ className, id = "catalog-search" }: { className?: string; id?: string }) {
  const search = useUI((s) => s.search)
  const setSearch = useUI((s) => s.setSearch)
  const pathname = usePathname()
  const router = useRouter()

  return (
    <div role="search" className={cn("relative", className)}>
      <label htmlFor={id} className="sr-only">
        Buscar productos
      </label>
      <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <input
        id={id}
        type="search"
        inputMode="search"
        autoComplete="off"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value)
          if (pathname !== "/") router.push("/")
        }}
        placeholder="¿Qué necesitas esta semana?"
        className={cn(fieldBase, fieldSize.lg, "rounded-full pr-12 pl-12 [&::-webkit-search-cancel-button]:hidden")}
      />
      {search && (
        <button
          type="button"
          onClick={() => setSearch("")}
          aria-label="Limpiar búsqueda"
          className="absolute top-1/2 right-1 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
        >
          <X className="size-5" />
        </button>
      )}
    </div>
  )
}
