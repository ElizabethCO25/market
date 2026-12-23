/** Busca la cuenta de ingreso (Supabase Auth) a la que se dará acceso al panel. */

import type { PrismaClient } from "@/generated/prisma/client"

export type AuthAccount = { id: string; email: string; user_metadata: Record<string, unknown> }
export type StaffAccountResult = { ok: true; user: AuthAccount } | { ok: false; error: string }

type AuthRow = { id: string; email: string; confirmed: boolean; metadata: Record<string, unknown> | null }

/**
 * Cuenta confirmada con ese correo de ingreso. Devuelve un error visible si no existe, si falta confirmar
 * el correo o si `perfiles` tiene ese correo en otra cuenta (o esa cuenta con otro correo).
 */
export async function findStaffAccount(db: Pick<PrismaClient, "$queryRaw" | "profile">, email: string): Promise<StaffAccountResult> {
  const [account] = await db.$queryRaw<AuthRow[]>`
    SELECT id::text AS id, email::text AS email, email_confirmed_at IS NOT NULL AS confirmed, raw_user_meta_data AS metadata
    FROM auth.users WHERE lower(email) = ${email} AND deleted_at IS NULL AND NOT is_sso_user LIMIT 1`
  if (!account) return { ok: false, error: "No existe una cuenta que ingrese con ese correo. Pide a la persona que se registre en la tienda primero." }
  if (!account.confirmed) return { ok: false, error: "La persona aún no confirma su correo. Pídele que abra el enlace que recibió al registrarse." }

  const profiles = await db.profile.findMany({ where: { OR: [{ id: account.id }, { email }] }, select: { id: true, email: true } })
  if (profiles.some((p) => p.id !== account.id || p.email.toLowerCase() !== email)) {
    return { ok: false, error: "Ese correo no coincide con el de su cuenta de ingreso. No se dio acceso: pide a soporte que corrija el perfil." }
  }
  return { ok: true, user: { id: account.id, email: account.email, user_metadata: account.metadata ?? {} } }
}
