/**
 * Preparación global de Playwright: crea las cuentas de prueba (cliente, operación, reparto y administración) en Supabase local,
 * les asigna rol y reinicia el MFA de la administradora. Ver docs/operations/pruebas.md.
 */

import "dotenv/config"
import { createClient } from "@supabase/supabase-js"
import { Client } from "pg"

import { E2E_USERS } from "./fixtures"

const unquote = (v?: string) => (v ?? "").replace(/^"|"$/g, "")

/**
 * Prepara usuarios de prueba idempotentes: crea las cuentas en Supabase Auth (confirmadas),
 * su perfil con el rol correspondiente y borra los factores MFA de la administradora de prueba
 * para que cada corrida recorra el enrolamiento TOTP desde cero.
 * Se niega a correr contra un Supabase remoto para no tocar datos reales.
 */
export default async function globalSetup() {
  const url = unquote(process.env.NEXT_PUBLIC_SUPABASE_URL)
  const serviceKey = unquote(process.env.SUPABASE_SERVICE_ROLE_KEY)
  const dbUrl = unquote(process.env.DIRECT_URL || process.env.DATABASE_URL)
  if (!url || !serviceKey || !dbUrl) throw new Error("E2E: faltan NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY o DIRECT_URL")
  if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(url) && process.env.E2E_ALLOW_REMOTE !== "1") {
    throw new Error("E2E: solo se ejecuta contra Supabase local (127.0.0.1). Usa E2E_ALLOW_REMOTE=1 bajo tu responsabilidad.")
  }

  const supabase = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data: list, error: listError } = await supabase.auth.admin.listUsers({ perPage: 1000 })
  if (listError) throw listError

  const db = new Client({ connectionString: dbUrl })
  await db.connect()
  try {
    for (const u of Object.values(E2E_USERS)) {
      let id = list.users.find((x) => x.email === u.email)?.id
      if (!id) {
        const { data, error } = await supabase.auth.admin.createUser({
          email: u.email,
          password: u.password,
          email_confirm: true,
          user_metadata: { full_name: `E2E ${u.role.toLowerCase()}`, data_consent: true },
        })
        if (error) throw error
        id = data.user.id
      } else {
        // Cuenta de una corrida anterior: alinea la contraseña con la de fixtures.
        const { error } = await supabase.auth.admin.updateUserById(id, { password: u.password })
        if (error) throw error
      }
      await db.query(
        `INSERT INTO perfiles (id, email, nombre_completo, telefono, rol, activo, consentimiento_datos_en, actualizado_en)
         VALUES ($1, $2, $3, '987654321', $4, true, now(), now())
         ON CONFLICT (id) DO UPDATE SET rol = EXCLUDED.rol, activo = true, actualizado_en = now()`,
        [id, u.email, `E2E ${u.role.toLowerCase()}`, u.role],
      )
      if (u.role === "ADMINISTRADORA") await db.query("DELETE FROM auth.mfa_factors WHERE user_id = $1", [id])
    }
  } finally {
    await db.end()
  }
}
