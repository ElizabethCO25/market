import { describe, expect, it } from "vitest"
import { DISTRICT_CENTERS, distanceKm, moveStop, orderDistricts, parseAddress, ROUTE_ORIGIN, sortStops, type RouteStop } from "../route-plan"
import { IN_ZONE_DISTRICTS } from "../settings"

let n = 0
const stop = (id: string, districtSlug: string, addressLine = "Calle A 1", routeOrder: number | null = null): RouteStop => ({
  id,
  districtSlug,
  addressLine,
  routeOrder,
  createdAt: new Date(2026, 11, 20, 0, n++),
})
const ids = (stops: RouteStop[]) => stops.map((s) => s.id)

describe("recorrido entre distritos", () => {
  it("conoce la ubicación de todos los distritos de cobertura", () => {
    expect(Object.keys(DISTRICT_CENTERS).sort()).toEqual(IN_ZONE_DISTRICTS.map((d) => d.slug).sort())
  })

  it("parte de Jesús María y encadena distritos vecinos, sin importar el orden de llegada", () => {
    const expected = ["jesus-maria", "magdalena-del-mar", "lince", "san-isidro", "miraflores", "san-borja"]
    expect(orderDistricts(expected)).toEqual(expected)
    expect(orderDistricts([...expected].reverse())).toEqual(expected)
  })

  it("ningún otro recorrido es más corto", () => {
    const km = (path: string[]) => path.reduce((a, s, i) => a + distanceKm(i ? DISTRICT_CENTERS[path[i - 1]!]! : ROUTE_ORIGIN.point, DISTRICT_CENTERS[s]!), 0)
    const permutations = (xs: string[]): string[][] => (xs.length ? xs.flatMap((x) => permutations(xs.filter((y) => y !== x)).map((p) => [x, ...p])) : [[]])
    const all = Object.keys(DISTRICT_CENTERS)
    expect(km(orderDistricts(all))).toBeCloseTo(Math.min(...permutations(all).map(km)), 9)
  })

  it("solo recorre los distritos con pedidos y deja fuera de zona al final", () => {
    expect(orderDistricts(["fuera-de-zona", "san-borja", "lince", "lince"])).toEqual(["lince", "san-borja", "fuera-de-zona"])
  })
})

describe("dirección", () => {
  it.each([
    ["Av. Benavides 1240, Dpto. 402", "benavides", 1240],
    ["Avenida 28 de Julio 450", "28 de julio", 450],
    ["Jr. Diego de Almagro N° 300", "diego de almagro", 300],
    ["Calle 7 nro. 120", "7", 120],
    ["Av. Pérez Araníbar 1500-B", "perez aranibar", 1500],
    ["Residencial San Felipe", "residencial san felipe", null],
  ])("%s", (line, street, number) => {
    expect(parseAddress(line)).toEqual({ street, number })
  })
})

describe("orden de las paradas", () => {
  it("agrupa por distrito, junta la misma calle y sigue la numeración", () => {
    const route = sortStops([
      stop("mir-900", "miraflores", "Av. Larco 900"),
      stop("lin", "lince", "Av. Arequipa 2000"),
      stop("mir-ben", "miraflores", "Av. Benavides 300"),
      stop("mir-100", "miraflores", "Avenida Larco 100"),
    ])
    expect(ids(route)).toEqual(["lin", "mir-ben", "mir-100", "mir-900"])
  })

  it("empieza por la calle de partida, desde lo más cercano", () => {
    const route = sortStops([
      stop("otra", "jesus-maria", "Av. Brasil 100"),
      stop("lejos", "jesus-maria", "Jr. Diego de Almagro 120"),
      stop("cerca", "jesus-maria", "Jirón Diego de Almagro 310"),
    ], "Jirón Diego de Almagro 300, Jesús María")
    expect(ids(route)).toEqual(["cerca", "lejos", "otra"])
  })

  it("respeta el orden manual y suma los pedidos nuevos junto a su distrito", () => {
    const route = sortStops([
      stop("b", "san-borja", undefined, 1),
      stop("l", "lince", undefined, 2),
      stop("nuevo-m", "miraflores"),
      stop("nuevo-b", "san-borja"),
    ])
    expect(ids(route)).toEqual(["b", "nuevo-b", "l", "nuevo-m"])
  })

  it("mueve una parada y corre las demás", () => {
    expect(moveStop(["a", "b", "c", "d"], 4, 1)).toEqual(["d", "a", "b", "c"])
    expect(moveStop(["a", "b", "c", "d"], 1, 3)).toEqual(["b", "c", "a", "d"])
  })
})
