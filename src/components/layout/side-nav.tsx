"use client"

/** Menú lateral colapsable de la tienda con distrito y ventana de entrega. */

import { MapPin, Truck } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useStore } from "@/components/store/store-provider"
import { useMounted } from "@/hooks/use-mounted"
import { cn } from "@/lib/utils"
import { usePreferences } from "@/stores/preferences"
import { useUI } from "@/stores/ui"
import { MAIN_NAV, MARKET_SECTIONS_NAV, SECONDARY_NAV, type NavItem } from "./nav-items"

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-12 items-center gap-3 rounded-full px-4 text-label-lg transition-colors duration-state-change",
        active ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted",
      )}
    >
      <Icon className="size-5 shrink-0" aria-hidden />
      {item.label}
    </Link>
  )
}

/** Acceso a "Market Abarrotes"/"Market Limpieza": navega al catálogo y preselecciona la categoría. */
function MarketSectionLink({
  item,
  count,
  active,
  onNavigate,
}: {
  item: (typeof MARKET_SECTIONS_NAV)[number]
  count: number
  active: boolean
  onNavigate: (categorySlug: string) => void
}) {
  const Icon = item.icon
  return (
    <Link
      href="/"
      onClick={() => onNavigate(item.categorySlug)}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-12 items-center gap-3 rounded-full px-4 text-label-lg transition-colors duration-state-change",
        active ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted",
      )}
    >
      <Icon className="size-5 shrink-0" aria-hidden />
      <span className="flex-1">{item.label}</span>
      <span
        className={cn(
          "rounded-full px-2 py-0.5 text-label-sm tabular-nums",
          active ? "bg-primary-foreground/20" : "bg-muted text-muted-foreground",
        )}
      >
        {count}
      </span>
    </Link>
  )
}

/** Menú lateral desktop (colapsable). */
export function SideNav() {
  const pathname = usePathname()
  const mounted = useMounted()
  const sidebarOpen = usePreferences((s) => s.sidebarOpen)
  const districtSlug = usePreferences((s) => s.districtSlug)
  const setDistrictOpen = useUI((s) => s.setDistrictOpen)
  const category = useUI((s) => s.category)
  const setCategory = useUI((s) => s.setCategory)
  const { settings, catalog } = useStore()
  const open = mounted ? sidebarOpen : true
  const district = settings.districts.find((d) => d.slug === districtSlug)
  const marketSections = MARKET_SECTIONS_NAV.map((item) => ({
    item,
    count: catalog.products.filter((p) => p.categorySlug === item.categorySlug).length,
  })).filter((s) => s.count > 0)

  return (
    <aside
      id="side-nav"
      aria-label="Menú principal"
      hidden={!open}
      className="sticky top-[72px] hidden h-[calc(100dvh-72px)] w-[264px] shrink-0 flex-col justify-between border-r border-border bg-card px-4 py-6 lg:flex"
    >
      <nav className="flex flex-col gap-1">
        {MAIN_NAV.map((item) => (
          <NavLink key={item.href} item={item} active={pathname === item.href} />
        ))}
        {marketSections.length > 0 && (
          <>
            <div className="my-3 h-px bg-border" role="separator" />
            <p className="px-4 pb-1 text-label-sm text-muted-foreground">Completa tu mercado</p>
            {marketSections.map(({ item, count }) => (
              <MarketSectionLink
                key={item.categorySlug}
                item={item}
                count={count}
                active={pathname === "/" && category === item.categorySlug}
                onNavigate={setCategory}
              />
            ))}
          </>
        )}
        <div className="my-3 h-px bg-border" role="separator" />
        {SECONDARY_NAV.map((item) => (
          <NavLink key={item.href} item={item} active={pathname === item.href} />
        ))}
      </nav>
      <div className="flex flex-col gap-3 border-t border-border pt-4">
        <button
          type="button"
          onClick={() => setDistrictOpen(true)}
          className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-left hover:bg-muted"
        >
          <MapPin className="size-5 text-verde-bosque" aria-hidden />
          <span className="flex flex-col">
            <span className="text-label-sm text-muted-foreground">Entregar en</span>
            <span className="text-label-lg">{mounted && district ? district.name : "Elige tu distrito"}</span>
          </span>
        </button>
        <div className="flex items-center gap-3 px-3">
          <Truck className="size-5 text-verde-bosque" aria-hidden />
          <span className="flex flex-col">
            <span className="text-label-sm text-muted-foreground">Entrega semanal</span>
            <span className="text-body-md">Domingos {settings.deliveryWindow.replace("–", "–").replace(/^0/, "")} h</span>
          </span>
        </div>
      </div>
    </aside>
  )
}
