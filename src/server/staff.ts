/** Sesión del personal del panel: rol, nivel de MFA y paso pendiente del ingreso. Ver decisión 0008. */

import "server-only"
import { redirect } from "next/navigation"
import { roleAtLeast, staffHome, type StaffRole } from "@/domain/staff-role"
import { getSupabaseServerClient } from "@/lib/supabase/server"
import { isSupabaseConfigured } from "@/lib/supabase/config"
import { getDb, isDemoMode } from "./db"

export { ROLE_LABEL, type StaffRole } from "@/domain/staff-role"

export interface Staff {
  id: string
  email: string
  name: string
  role: StaffRole
}

/** Estado de la sesión del panel: decide a qué paso del ingreso enviar a la persona. */
export type StaffSessionState =
  | { step: "login" }
  | { step: "forbidden" }
  | { step: "mfa-enroll"; staff: Staff }
  | { step: "mfa-verify"; staff: Staff }
  | { step: "ready"; staff: Staff }

/** Error de acceso del personal (sin sesión, sin rol o sin MFA). `adminRun` lo convierte en mensaje. */
export class StaffAuthError extends Error {
  constructor(message = "No tienes permisos para esta acción.") {
    super(message)
  }
}

/**
 * Lee la sesión de Supabase y el rol en `perfiles`.
 * Las administradoras deben tener MFA (TOTP) verificado en la sesión (AAL2).
 */
export async function getStaffSession(): Promise<StaffSessionState> {
  if (isDemoMode || !isSupabaseConfigured) return { step: "login" }
  const supabase = await getSupabaseServerClient()
  const { data } = await supabase.auth.getUser()
  const user = data.user
  if (!user) return { step: "login" }

  const profile = await getDb().profile.findUnique({ where: { id: user.id } })
  if (!profile || profile.role === "CLIENTE" || !profile.isActive) return { step: "forbidden" }
  const staff: Staff = {
    id: profile.id,
    email: profile.email,
    name: profile.fullName ?? profile.email,
    role: profile.role,
  }

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
  if (aal?.currentLevel === "aal2") return { step: "ready", staff }
  if (aal?.nextLevel === "aal2") return { step: "mfa-verify", staff }
  // Sin factor inscrito: obligatorio para administración, opcional para operación y reparto.
  if (staff.role === "ADMINISTRADORA") return { step: "mfa-enroll", staff }
  return { step: "ready", staff }
}

/** Para páginas del panel (por omisión, desde Operación): redirige al ingreso si falta sesión, MFA o permisos. */
export async function requireStaffPage(min: StaffRole = "OPERADOR"): Promise<Staff> {
  const state = await getStaffSession()
  if (state.step === "login") redirect("/panel/ingresar")
  if (state.step === "forbidden") redirect("/panel/ingresar?error=permiso")
  if (state.step !== "ready") redirect("/panel/ingresar")
  if (!roleAtLeast(state.staff.role, min)) redirect(staffHome(state.staff.role))
  return state.staff
}

/** Para acciones del panel: lanza StaffAuthError en vez de redirigir. */
export async function requireStaff(min: StaffRole = "OPERADOR"): Promise<Staff> {
  const state = await getStaffSession()
  if (state.step !== "ready") throw new StaffAuthError("Tu sesión del panel expiró. Vuelve a ingresar.")
  if (!roleAtLeast(state.staff.role, min)) throw new StaffAuthError()
  return state.staff
}

/** true si la persona tiene al menos el rol pedido (ADMINISTRADORA incluye OPERADOR). */
export function hasRole(staff: Staff, min: StaffRole): boolean {
  return roleAtLeast(staff.role, min)
}
