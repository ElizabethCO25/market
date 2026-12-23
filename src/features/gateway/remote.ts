"use client"

/** Implementación real de la puerta de datos: llama a las Server Actions y a Supabase Auth desde el navegador. */

import type { AuthError } from "@supabase/supabase-js"
import { getSupabaseBrowserClient } from "@/lib/supabase/client"
import {
  applyInviteCodeAction,
  checkInviteCodeAction,
  deleteAddressAction,
  getReferralsAction,
  getStandingOrderAction,
  getViewerAction,
  listAddressesAction,
  requestDataDeletionAction,
  saveAddressAction,
  saveStandingOrderAction,
  updateProfileAction,
  updateStandingOrderStateAction,
} from "@/server/actions/account"
import { submitComplaintAction } from "@/server/actions/complaints"
import {
  cancelOrderAction,
  getOrderAction,
  listOrdersAction,
  placeOrderAction,
  reportIncidentAction,
} from "@/server/actions/orders"
import { emailSchema, firstIssue, passwordSchema, signUpSchema } from "../schemas"
import type { ActionResult } from "../types"
import type { Gateway } from "./types"

const okNull: ActionResult = { ok: true, data: null }

/** Traduce errores de Supabase Auth a mensajes claros (sin revelar si un correo existe). */
function authMessage(error: AuthError): string {
  switch (error.code) {
    case "invalid_credentials":
      return "Correo o contraseña incorrectos."
    case "email_not_confirmed":
      return "Confirma tu correo con el enlace que te enviamos antes de ingresar."
    case "user_already_exists":
    case "email_exists":
      return "Ya existe una cuenta con ese correo. Inicia sesión o recupera tu contraseña."
    case "weak_password":
      return "Usa una contraseña más segura: 8 caracteres o más, con mayúscula, minúscula y número."
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Hiciste varios intentos seguidos. Espera un momento y vuelve a intentarlo."
    case "otp_expired":
      return "El código venció o no es correcto. Pide uno nuevo."
    case "same_password":
      return "La nueva contraseña debe ser distinta de la anterior."
    default:
      return "No pudimos completar el ingreso. Inténtalo de nuevo."
  }
}

const origin = () => window.location.origin

/** Crea la puerta de datos real (Server Actions + Supabase Auth). */
export function createRemoteGateway(): Gateway {
  const auth = () => getSupabaseBrowserClient().auth
  return {
    mode: "remote",
    async getViewer() {
      const r = await getViewerAction()
      return r.ok ? r.data : null
    },
    async signIn(email, password) {
      const e = emailSchema.safeParse(email)
      if (!e.success) return { ok: false, error: firstIssue(e.error) }
      const { error } = await auth().signInWithPassword({ email: e.data, password })
      return error ? { ok: false, error: authMessage(error) } : okNull
    },
    async signUp(input) {
      const parsed = signUpSchema.safeParse(input)
      if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) }
      if (parsed.data.inviteCode) {
        const check = await checkInviteCodeAction(parsed.data.inviteCode)
        if (!check.ok) return check
      }
      const { data, error } = await auth().signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          emailRedirectTo: `${origin()}/auth/callback`,
          data: { invite_code: parsed.data.inviteCode || null, data_consent: true },
        },
      })
      if (error) return { ok: false, error: authMessage(error) }
      return { ok: true, data: { needsVerification: !data.session } }
    },
    async signInWithGoogle(next) {
      const { error } = await auth().signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${origin()}/auth/callback?next=${encodeURIComponent(next)}` },
      })
      return error ? { ok: false, error: "No pudimos conectar con Google. Inténtalo de nuevo." } : okNull
    },
    async signOut() {
      await auth().signOut()
    },
    async sendRecoveryCode(email) {
      const e = emailSchema.safeParse(email)
      if (!e.success) return { ok: false, error: firstIssue(e.error) }
      const { error } = await auth().resetPasswordForEmail(e.data)
      // Respuesta neutra aunque el correo no exista, salvo límites de envío.
      if (error && error.code?.startsWith("over_")) return { ok: false, error: authMessage(error) }
      return okNull
    },
    async verifyRecoveryCode(email, code) {
      const { error } = await auth().verifyOtp({ email: email.trim().toLowerCase(), token: code, type: "recovery" })
      return error ? { ok: false, error: authMessage(error) } : okNull
    },
    async updatePassword(password) {
      const p = passwordSchema.safeParse(password)
      if (!p.success) return { ok: false, error: firstIssue(p.error) }
      const { error } = await auth().updateUser({ password: p.data })
      return error ? { ok: false, error: authMessage(error) } : okNull
    },
    checkInviteCode: (code) => checkInviteCodeAction(code),
    updateProfile: (input) => updateProfileAction(input),
    listAddresses: () => listAddressesAction(),
    saveAddress: (input) => saveAddressAction(input),
    deleteAddress: (id) => deleteAddressAction(id),
    getReferrals: () => getReferralsAction(),
    applyInviteCode: (code) => applyInviteCodeAction(code),
    requestDataDeletion: () => requestDataDeletionAction(),
    listOrders: () => listOrdersAction(),
    getOrder: (code) => getOrderAction(code),
    placeOrder: (input) => placeOrderAction(input),
    cancelOrder: (code) => cancelOrderAction(code),
    reportIncident: (input) => reportIncidentAction(input),
    getStandingOrder: () => getStandingOrderAction(),
    saveStandingOrder: (input) => saveStandingOrderAction(input),
    updateStandingOrder: (change) => updateStandingOrderStateAction(change),
    submitComplaint: (input) => submitComplaintAction(input),
  }
}
