/** Ícono de cada categoría del catálogo. */

import { Apple, Carrot, Flower2, Leaf, type LucideIcon, ShoppingBasket, SprayCan, Sprout, Tag } from "lucide-react"

const ICONS: Record<string, LucideIcon> = {
  apple: Apple,
  leaf: Leaf,
  sprout: Sprout,
  flower: Flower2,
  carrot: Carrot,
  "shopping-basket": ShoppingBasket,
  "spray-can": SprayCan,
  tag: Tag,
}

export function CategoryIcon({ icon, className }: { icon: string; className?: string }) {
  const Icon = ICONS[icon] ?? Leaf
  return <Icon className={className} aria-hidden />
}

export const CATEGORY_ICON_BY_SLUG: Record<string, string> = {
  frutas: "apple",
  verduras: "leaf",
  germinados: "sprout",
  hierbas: "flower",
  tuberculos: "carrot",
  abarrotes: "shopping-basket",
  limpieza: "spray-can",
}
