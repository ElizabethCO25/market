/** Ítems de navegación compartidos por el menú lateral y la navegación móvil. */

import {
  BookOpenText,
  Gift,
  Home,
  type LucideIcon,
  ReceiptText,
  Repeat,
  Scale,
  ShoppingBasket,
  SprayCan,
  UserRound,
} from "lucide-react"
import { brand } from "@/config/brand"

export interface NavItem {
  href: string
  label: string
  shortLabel?: string
  icon: LucideIcon
}

/** Menú principal (desktop: menú lateral; móvil: navegación inferior + perfil). */
export const MAIN_NAV: NavItem[] = [
  { href: "/", label: "Catálogo semanal", shortLabel: "Inicio", icon: Home },
  { href: "/pedido-fijo", label: "Pedido fijo", icon: Repeat },
  { href: "/pedidos", label: "Mis pedidos", shortLabel: "Pedidos", icon: ReceiptText },
  { href: "/perfil", label: "Mi perfil", icon: UserRound },
]

/** Accesos a "Completa tu mercado" (decisión 0022): abarrotes y limpieza, con conteo de productos. */
export const MARKET_SECTIONS_NAV: { categorySlug: string; label: string; icon: LucideIcon }[] = [
  { categorySlug: "abarrotes", label: `${brand.name} Abarrotes`, icon: ShoppingBasket },
  { categorySlug: "limpieza", label: `${brand.name} Limpieza`, icon: SprayCan },
]

export const SECONDARY_NAV: NavItem[] = [
  { href: "/invitar", label: "Invitar amigos", icon: Gift },
  { href: "/legal", label: "Información legal", icon: Scale },
  { href: "/libro-de-reclamaciones", label: "Libro de reclamaciones", icon: BookOpenText },
]
