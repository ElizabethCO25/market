"use client"

/** Menú del panel filtrado por rol, con datos de la persona y cierre de sesión. */

import {
  BookOpenText,
  ChartColumn,
  Cog,
  Gauge,
  History,
  LogOut,
  Package,
  PackageCheck,
  ReceiptText,
  Repeat,
  TriangleAlert,
  Truck,
  Users,
} from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import type { StaffRole } from "@/domain/staff-role"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import { cn } from "@/lib/utils"
import { usePanelShell } from "./panel-shell"

const NAV: { href: string; label: string; icon: typeof Package; admin?: boolean }[] = [
  { href: "/panel/pedidos", label: "Pedidos", icon: ReceiptText },
  { href: "/panel/pedidos-fijos", label: "Pedidos fijos", icon: Repeat },
  { href: "/panel/productos", label: "Productos y precios", icon: Package },
  { href: "/panel/armado", label: "Checklist de armado", icon: PackageCheck },
  { href: "/panel/ruta", label: "Ruta del domingo", icon: Truck },
  { href: "/panel/incidencias", label: "Incidencias", icon: TriangleAlert },
  { href: "/panel/resumen", label: "Resumen", icon: Gauge, admin: true },
  { href: "/panel/reclamos", label: "Reclamos", icon: BookOpenText, admin: true },
  { href: "/panel/reportes", label: "Reportes", icon: ChartColumn, admin: true },
  { href: "/panel/usuarios", label: "Usuarios", icon: Users, admin: true },
  { href: "/panel/configuracion", label: "Configuración", icon: Cog, admin: true },
  { href: "/panel/auditoria", label: "Auditoría", icon: History, admin: true },
]

/** Quien reparte solo ve su lista. */
const DELIVERY_NAV: typeof NAV = [{ href: "/panel/repartos", label: "Repartos", icon: Truck }]

export function PanelNav({ name, role, roleLabel }: { name: string; role: StaffRole; roleLabel: string }) {
  const pathname = usePathname()
  const router = useRouter()
  const { close } = usePanelShell()
  const items = role === "REPARTIDOR" ? DELIVERY_NAV : NAV.filter((i) => !i.admin || role === "ADMINISTRADORA")
  return (
    <>
      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(item.href + "/")
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              onClick={close}
              className={cn(
                "flex min-h-12 items-center gap-3 rounded-full px-4 text-label-lg transition-colors duration-state-change",
                active ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted",
              )}
            >
              <Icon className="size-5 shrink-0" aria-hidden />
              {item.label}
            </Link>
          )
        })}
      </nav>
      <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
        <div className="px-2">
          <p className="truncate text-label-lg">{name}</p>
          <p className="text-body-sm text-muted-foreground">{roleLabel}</p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await getSupabaseBrowserClient().auth.signOut()
            router.replace("/panel/ingresar")
            router.refresh()
          }}
          className="flex min-h-11 items-center gap-3 rounded-lg px-2 text-body-md text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <LogOut className="size-5" aria-hidden />
          Cerrar sesión
        </button>
      </div>
    </>
  )
}

