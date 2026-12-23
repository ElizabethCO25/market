/** Ruta de una entrega en su orden final, con el punto de partida configurado. */

import "server-only"
import { ROUTE_ORIGIN, sortStops, type RouteStop } from "@/domain/route-plan"

/** Dirección de partida. Se lee del entorno porque el repositorio es público. */
export function routeOriginAddress(): string {
  return process.env.ROUTE_ORIGIN_ADDRESS?.trim() || ROUTE_ORIGIN.address
}

/** Ordena las paradas; lo comparten Ruta, Repartos y el reordenamiento manual para mostrar siempre lo mismo. */
export function sortRoute<T extends RouteStop>(stops: readonly T[]): T[] {
  return sortStops(stops, routeOriginAddress())
}
