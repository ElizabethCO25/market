/**
 * Orden automático de las paradas del reparto, sin servicio de mapas. Ver decisión 0016.
 * 1. Distritos: prueba todos los recorridos posibles desde el punto de partida y elige el más corto.
 * 2. Dentro del distrito: agrupa por calle y ordena por número.
 * El orden manual de Operación siempre manda sobre el automático.
 */

export interface GeoPoint {
  lat: number
  lng: number
}

/**
 * Punto de partida del reparto. Las coordenadas son aproximadas: solo sirven para comparar distritos.
 * La dirección exacta no va en el código (repositorio público): se configura con ROUTE_ORIGIN_ADDRESS.
 */
export const ROUTE_ORIGIN = {
  address: "Jirón Diego de Almagro, Jesús María",
  districtSlug: "jesus-maria",
  point: { lat: -12.075, lng: -77.048 },
} as const

/** Centro aproximado de cada distrito de cobertura. */
export const DISTRICT_CENTERS: Readonly<Record<string, GeoPoint>> = {
  "jesus-maria": { lat: -12.0765, lng: -77.049 },
  "magdalena-del-mar": { lat: -12.091, lng: -77.069 },
  lince: { lat: -12.084, lng: -77.034 },
  "san-isidro": { lat: -12.098, lng: -77.036 },
  miraflores: { lat: -12.119, lng: -77.03 },
  "san-borja": { lat: -12.1, lng: -76.999 },
}

export interface RouteStop {
  id: string
  districtSlug: string
  addressLine: string
  /** Posición guardada a mano; null = orden automático. */
  routeOrder: number | null
  createdAt: Date
}

/** Distancia en línea recta en km. A escala de ciudad basta la aproximación plana. */
export function distanceKm(a: GeoPoint, b: GeoPoint): number {
  const kmPerDegree = 111.2
  const dLat = (a.lat - b.lat) * kmPerDegree
  const dLng = (a.lng - b.lng) * kmPerDegree * Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180)
  return Math.hypot(dLat, dLng)
}

/** Recorrido más corto que pasa una vez por cada distrito, sin volver al inicio. Los distritos sin ubicación van al final. */
export function orderDistricts(slugs: readonly string[], origin: GeoPoint = ROUTE_ORIGIN.point): string[] {
  const unique = Array.from(new Set(slugs)).sort()
  const known = unique.filter((s) => DISTRICT_CENTERS[s])
  let best: { path: string[]; km: number } = { path: [], km: Infinity }
  // Con seis distritos son 720 recorridos: se comparan todos y no hace falta aproximar.
  const visit = (path: string[], from: GeoPoint, km: number) => {
    if (km >= best.km) return
    if (path.length === known.length) {
      best = { path, km }
      return
    }
    for (const slug of known) {
      if (path.includes(slug)) continue
      const point = DISTRICT_CENTERS[slug]!
      visit([...path, slug], point, km + distanceKm(from, point))
    }
  }
  visit([], origin, 0)
  return [...best.path, ...unique.filter((s) => !DISTRICT_CENTERS[s])]
}

const STREET_TYPES = new Set(["av", "avda", "avenida", "jr", "jiron", "ca", "cl", "calle", "psje", "pje", "pasaje", "prol", "prolongacion", "malecon", "mal", "alameda", "ovalo", "parque"])

/** Separa calle y número: "Av. 28 de Julio 450, Dpto. 3" → { street: "28 de julio", number: 450 }. */
export function parseAddress(addressLine: string): { street: string; number: number | null } {
  const words = addressLine
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
  while (words.length > 1 && STREET_TYPES.has(words[0]!)) words.shift()
  // El primer dígito puede ser parte del nombre ("28 de Julio", "Calle 7"): el número va después.
  const at = words.findIndex((w, i) => i > 0 && /^\d+[a-z]?$/.test(w) && words[i + 1] !== "de")
  if (at < 0) return { street: words.join(" "), number: null }
  const street = words.slice(0, at).filter((w, i) => i === 0 || !["n", "no", "nro", "num", "numero"].includes(w))
  return { street: street.join(" "), number: parseInt(words[at]!, 10) }
}

function autoOrder<T extends RouteStop>(stops: readonly T[], originAddress: string): T[] {
  // Solo la parte anterior a la coma: el distrito no es parte de la calle.
  const origin = parseAddress(originAddress.split(",")[0]!)
  const rank = new Map(orderDistricts(stops.map((s) => s.districtSlug)).map((slug, i) => [slug, i]))
  return stops
    .map((stop) => {
      const { street, number } = parseAddress(stop.addressLine)
      const onOriginStreet = stop.districtSlug === ROUTE_ORIGIN.districtSlug && street === origin.street
      return {
        stop,
        district: rank.get(stop.districtSlug)!,
        street,
        onOriginStreet,
        // En la calle de partida se empieza por lo más cercano; en las demás, por numeración.
        position: number === null ? Infinity : onOriginStreet && origin.number !== null ? Math.abs(number - origin.number) : number,
      }
    })
    .sort(
      (a, b) =>
        a.district - b.district ||
        Number(b.onOriginStreet) - Number(a.onOriginStreet) ||
        a.street.localeCompare(b.street, "es") ||
        (a.position === b.position ? 0 : a.position - b.position) ||
        a.stop.createdAt.getTime() - b.stop.createdAt.getTime() ||
        a.stop.id.localeCompare(b.stop.id),
    )
    .map((x) => x.stop)
}

/** true si Operación ya guardó un orden a mano para esa entrega. */
export function hasManualOrder(stops: readonly Pick<RouteStop, "routeOrder">[]): boolean {
  return stops.some((s) => s.routeOrder !== null)
}

/**
 * Orden final de la ruta. Sin orden manual, todo es automático. Con orden manual, se respeta y cada pedido
 * que entró después se agrega tras la última parada de su distrito (o al final si es el primero de ese distrito).
 */
export function sortStops<T extends RouteStop>(stops: readonly T[], originAddress: string = ROUTE_ORIGIN.address): T[] {
  const auto = autoOrder(stops, originAddress)
  if (!hasManualOrder(stops)) return auto
  const result = auto.filter((s) => s.routeOrder !== null).sort((a, b) => a.routeOrder! - b.routeOrder!)
  for (const stop of auto) {
    if (stop.routeOrder !== null) continue
    const last = result.findLastIndex((s) => s.districtSlug === stop.districtSlug)
    result.splice(last < 0 ? result.length : last + 1, 0, stop)
  }
  return result
}

/** Mueve una parada a la posición indicada (desde 1) y corre las demás. */
export function moveStop<T>(stops: readonly T[], from: number, to: number): T[] {
  const next = [...stops]
  const [moved] = next.splice(from - 1, 1)
  if (moved !== undefined) next.splice(to - 1, 0, moved)
  return next
}
