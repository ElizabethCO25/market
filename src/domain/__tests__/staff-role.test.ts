import { describe, expect, it } from "vitest"
import { ROLE_LABEL, ROLE_SUMMARY, roleAtLeast, STAFF_ROLES, staffHome } from "../staff-role"

describe("roles del panel", () => {
  it("Repartidor no alcanza las pantallas de Operación ni de Administración", () => {
    expect(roleAtLeast("REPARTIDOR", "REPARTIDOR")).toBe(true)
    expect(roleAtLeast("REPARTIDOR", "OPERADOR")).toBe(false)
    expect(roleAtLeast("REPARTIDOR", "ADMINISTRADORA")).toBe(false)
  })

  it("conserva los permisos de Operación y Administración", () => {
    expect(roleAtLeast("OPERADOR", "OPERADOR")).toBe(true)
    expect(roleAtLeast("OPERADOR", "ADMINISTRADORA")).toBe(false)
    expect(STAFF_ROLES.every((min) => roleAtLeast("ADMINISTRADORA", min))).toBe(true)
  })

  it("cada rol tiene etiqueta, resumen e inicio que puede abrir", () => {
    for (const role of STAFF_ROLES) {
      expect(ROLE_LABEL[role]).toBeTruthy()
      expect(ROLE_SUMMARY[role]).toBeTruthy()
    }
    expect(staffHome("REPARTIDOR")).toBe("/panel/repartos")
    expect(staffHome("OPERADOR")).toBe("/panel/pedidos")
  })
})
