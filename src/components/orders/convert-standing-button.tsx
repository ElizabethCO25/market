"use client"

/**
 * "Convertir en pedido fijo": copia los productos y la dirección de un pedido al pedido fijo semanal del cliente.
 * Solo existe un pedido fijo por cuenta, así que si ya hay uno se pide confirmación antes de reemplazar su lista.
 */

import { CalendarSync } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { useStore } from "@/components/store/store-provider"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { isValidQuantity } from "@/domain/quantity"
import { useGateway, useRefreshAccount, useStandingOrder } from "@/features/gateway/provider"
import type { OrderDTO, StandingItem } from "@/features/types"
import { track } from "@/lib/analytics"
import { sellConfig } from "@/lib/product"

/** Productos del pedido que siguen en el catálogo con una cantidad válida; el resto se informa aparte. */
function standingItems(order: OrderDTO, productsById: ReturnType<typeof useStore>["productsById"]) {
  const items: StandingItem[] = []
  const skipped: string[] = []
  for (const l of order.lines) {
    const p = productsById.get(l.productId)
    if (!p || !isValidQuantity(sellConfig(p), { mode: l.mode, value: l.quantity })) skipped.push(l.productName)
    else items.push({ productId: l.productId, mode: l.mode, value: l.quantity })
  }
  return { items, skipped }
}

export function ConvertToStandingButton({ order }: { order: OrderDTO }) {
  const gateway = useGateway()
  const router = useRouter()
  const refresh = useRefreshAccount()
  const { productsById } = useStore()
  const standing = useStandingOrder()
  const [confirming, setConfirming] = useState(false)
  const [pending, setPending] = useState(false)

  const convert = async () => {
    const { items, skipped } = standingItems(order, productsById)
    if (!items.length) return void toast.error("Ningún producto de este pedido está disponible para un pedido fijo.")
    setPending(true)
    const saved = await gateway.saveStandingOrder({
      districtSlug: order.districtSlug,
      addressLine: order.addressLine,
      reference: order.addressReference ?? "",
      items,
    })
    // Si el pedido fijo estaba en pausa, se reactiva: quien convierte quiere que se programe solo.
    const resumed = saved.ok && standing.data?.isPaused ? await gateway.updateStandingOrder("resume") : saved
    setPending(false)
    if (!saved.ok || !resumed.ok) return void toast.error(!saved.ok ? saved.error : !resumed.ok ? resumed.error : "")
    track("standing_from_order", { items: items.length })
    await refresh()
    toast.success("Tu pedido fijo quedó programado", {
      description: skipped.length ? `No incluimos: ${skipped.join(", ")} (ya no están en el catálogo).` : "Se armará solo cada semana con estos productos.",
    })
    router.push("/pedido-fijo")
  }

  return (
    <>
      <Button
        variant="outline"
        disabled={pending || standing.isPending}
        onClick={() => (standing.data ? setConfirming(true) : void convert())}
      >
        <CalendarSync className="size-4" aria-hidden /> {pending ? "Programando…" : "Convertir en pedido fijo"}
      </Button>
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Reemplazar tu pedido fijo?</AlertDialogTitle>
            <AlertDialogDescription>
              Tu pedido fijo actual dejará de usarse y su lista será la de {order.code}. Podrás ajustar las cantidades después.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Volver</AlertDialogCancel>
            <AlertDialogAction onClick={() => void convert()}>Reemplazar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
