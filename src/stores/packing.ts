"use client"

/** Productos verificados de los pedidos a medio armar. Se guarda en el equipo para no perderlo al recargar o si vence la sesión. */

import { create } from "zustand"
import { persist } from "zustand/middleware"

interface PackingState {
  /** Ids de línea verificados, por pedido. */
  checked: Record<string, string[]>
  toggle: (orderId: string, lineId: string) => void
  clear: (orderId: string) => void
}

export const usePackingStore = create<PackingState>()(
  persist(
    (set) => ({
      checked: {},
      toggle: (orderId, lineId) =>
        set(({ checked }) => {
          const current = checked[orderId] ?? []
          return { checked: { ...checked, [orderId]: current.includes(lineId) ? current.filter((l) => l !== lineId) : [...current, lineId] } }
        }),
      clear: (orderId) =>
        set(({ checked }) => {
          const next = { ...checked }
          delete next[orderId]
          return { checked: next }
        }),
    }),
    { name: "market-packing", version: 1 },
  ),
)
