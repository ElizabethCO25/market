/** Roles del personal del panel: jerarquía, etiquetas y pantalla de inicio. Ver decisiones 0008 y 0014. */

/** Roles del panel de menor a mayor alcance; cada uno incluye los permisos del anterior. */
export const STAFF_ROLES = ["REPARTIDOR", "OPERADOR", "ADMINISTRADORA"] as const

export type StaffRole = (typeof STAFF_ROLES)[number]

/** Etiqueta visible del rol. */
export const ROLE_LABEL: Record<StaffRole, string> = {
  REPARTIDOR: "Repartidor",
  OPERADOR: "Operación",
  ADMINISTRADORA: "Administración",
}

/** Qué puede hacer cada rol, para elegirlo al dar acceso. */
export const ROLE_SUMMARY: Record<StaffRole, string> = {
  REPARTIDOR: "Solo ve los repartos del día: dirección, contacto, saldo por cobrar y marcar entregado.",
  OPERADOR: "Pedidos, pedidos fijos, productos y precios, ruta e incidencias.",
  ADMINISTRADORA: "Todo el panel, con verificación en dos pasos obligatoria.",
}

/** true si el rol alcanza el mínimo pedido. */
export function roleAtLeast(role: StaffRole, min: StaffRole): boolean {
  return STAFF_ROLES.indexOf(role) >= STAFF_ROLES.indexOf(min)
}

/** Primera pantalla de cada rol; también es el destino si intenta abrir una sin permiso. */
export function staffHome(role: StaffRole): "/panel/repartos" | "/panel/pedidos" {
  return role === "REPARTIDOR" ? "/panel/repartos" : "/panel/pedidos"
}
