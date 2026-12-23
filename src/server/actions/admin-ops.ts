"use server"

/**
 * Server Actions del panel para operación y administración: pedidos fijos, ruta, lista de compra,
 * configuración, personal, reclamos e incidencias. Todas pasan por `adminRun` (rol, MFA, límite y auditoría).
 */

import { refresh, updateTag } from "next/cache"
import { z } from "zod"
import { parseSoles } from "@/domain/money"
import { ROUTE_STATUSES } from "@/domain/delivery-summary"
import { allLinesChecked, isPackable } from "@/domain/packing"
import { hasManualOrder, moveStop } from "@/domain/route-plan"
import { dbDateFromKey } from "@/domain/schedule"
import { DEFAULT_SETTINGS, type StoreSettings } from "@/domain/settings"
import { STAFF_ROLES } from "@/domain/staff-role"
import type { ActionResult } from "@/features/types"
import type { Prisma } from "@/generated/prisma/client"
import { getSupabaseAdminClient, PRODUCT_BUCKET } from "@/lib/supabase/admin"
import { sortRoute } from "../admin/route"
import { AdminError, adminRun, audit } from "../admin/run"
import { generateStandingOrders, type StandingRunResult } from "../admin/standing"
import { getDb } from "../db"
import type { Staff } from "../staff"
import { sendEmail } from "../email"
import { notifyIncidentResolved } from "../notifications"
import { loadStoreSettings, SETTINGS_TAG } from "../settings"
import { findStaffAccount } from "../staff-account"
import { ensureProfile } from "../viewer"

function money(value: string, label: string, allowZero = false): number {
  try {
    const c = parseSoles(value)
    if (c < 0 || (!allowZero && c === 0)) throw new Error()
    return c
  } catch {
    throw new AdminError(`${label}: monto inválido.`)
  }
}

/* ───────────── Pedidos fijos ───────────── */

export async function toggleStandingPauseAction(id: string): Promise<ActionResult> {
  return adminRun("OPERADOR", async (staff) => {
    const sid = z.uuid().parse(id)
    await getDb().$transaction(async (tx) => {
      const so = await tx.standingOrder.findUnique({ where: { id: sid } })
      if (!so) throw new AdminError("No encontramos el pedido fijo.")
      await tx.standingOrder.update({ where: { id: sid }, data: { isPaused: !so.isPaused } })
      await audit(tx, staff, "pedido_fijo.pausa", "pedido_fijo", sid, { pausado: so.isPaused }, { pausado: !so.isPaused })
    })
    refresh()
    return { ok: true, data: null }
  })
}

/** Genera manualmente los pedidos de la semana (el cron lo hace solo el sábado 00:05). */
export async function generateStandingOrdersAction(): Promise<ActionResult<StandingRunResult>> {
  return adminRun("ADMINISTRADORA", async (staff) => {
    const result = await generateStandingOrders(new Date(), staff.id)
    await getDb().auditLog.create({
      data: { actorId: staff.id, action: "pedido_fijo.generar", entity: "pedido_fijo", after: { creados: result.created.length, omitidos: result.skipped.length } },
    })
    refresh()
    return { ok: true, data: result }
  })
}

/* ───────────── Ruta del domingo y lista de compra ───────────── */

const fechaSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const moveSchema = z.object({ fecha: fechaSchema, orderId: z.uuid(), position: z.number().int().min(1).max(1000) })

/** Lleva una parada a otra posición. Desde ese momento la ruta queda en orden manual y se numeran todas las paradas. */
export async function moveRouteStopAction(input: z.input<typeof moveSchema>): Promise<ActionResult> {
  return adminRun("OPERADOR", async (staff) => {
    const data = moveSchema.parse(input)
    await getDb().$transaction(async (tx) => {
      const orders = await tx.order.findMany({
        where: { deliveryDate: dbDateFromKey(data.fecha), status: { in: [...ROUTE_STATUSES] } },
        select: { id: true, code: true, districtSlug: true, addressLine: true, routeOrder: true, createdAt: true },
      })
      const route = sortRoute(orders)
      const from = route.findIndex((o) => o.id === data.orderId) + 1
      if (from === 0) throw new AdminError("El pedido no está en la ruta de esa fecha.")
      const to = Math.min(data.position, route.length)
      if (to === from) return
      for (const [i, o] of moveStop(route, from, to).entries()) {
        if (o.routeOrder !== i + 1) await tx.order.update({ where: { id: o.id }, data: { routeOrder: i + 1 } })
      }
      await audit(tx, staff, "ruta.ordenar", "pedido", data.orderId, { posicion: from }, { codigo: route[from - 1]!.code, posicion: to })
    })
    refresh()
    return { ok: true, data: null }
  })
}

/** Descarta el orden manual de una fecha: la ruta vuelve al orden automático. */
export async function resetRouteOrderAction(fecha: string): Promise<ActionResult> {
  return adminRun("OPERADOR", async (staff) => {
    const key = fechaSchema.parse(fecha)
    await getDb().$transaction(async (tx) => {
      const where = { deliveryDate: dbDateFromKey(key) }
      const orders = await tx.order.findMany({ where: { ...where, routeOrder: { not: null } }, select: { code: true, routeOrder: true }, orderBy: { routeOrder: "asc" } })
      if (!hasManualOrder(orders)) return
      await tx.order.updateMany({ where, data: { routeOrder: null } })
      await audit(tx, staff, "ruta.automatica", "pedido", null, { orden: orders.map((o) => o.code) }, { fecha: key })
    })
    refresh()
    return { ok: true, data: null }
  })
}

const packedSchema = z.object({ orderId: z.uuid(), packed: z.boolean(), checkedLineIds: z.array(z.uuid()).max(300) })

/** Marca un pedido como armado (exige haber verificado todos sus productos) o lo devuelve a "Por armar". */
export async function setPackedAction(input: z.input<typeof packedSchema>): Promise<ActionResult> {
  return adminRun("OPERADOR", async (staff) => {
    const { orderId: id, packed, checkedLineIds } = packedSchema.parse(input)
    await getDb().$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id }, select: { packedAt: true, code: true, status: true, lines: { select: { id: true } } } })
      if (!order) throw new AdminError("No encontramos el pedido.")
      if (!isPackable(order.status)) throw new AdminError("El pedido ya salió o fue cancelado: no se puede cambiar su armado.")
      if ((order.packedAt !== null) === packed) return
      if (packed && !allLinesChecked(order.lines.map((l) => l.id), checkedLineIds)) throw new AdminError("Verifica todos los productos antes de marcarlo como armado.")
      await tx.order.update({ where: { id }, data: { packedAt: packed ? new Date() : null } })
      await audit(tx, staff, "pedido.armado", "pedido", id, { armado: !packed }, { armado: packed, codigo: order.code })
    })
    refresh()
    return { ok: true, data: null }
  })
}

const notesSchema = z.object({ fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), productId: z.uuid(), note: z.string().trim().max(200) })

/** Notas de merma o calibre por producto para la compra del sábado. */
export async function saveShoppingNoteAction(input: z.input<typeof notesSchema>): Promise<ActionResult> {
  return adminRun("OPERADOR", async (staff) => {
    const data = notesSchema.parse(input)
    const key = `compra:${data.fecha}`
    await getDb().$transaction(async (tx) => {
      const row = await tx.setting.findUnique({ where: { key } })
      const notes = { ...((row?.value as Record<string, string> | null) ?? {}) }
      if (data.note) notes[data.productId] = data.note
      else delete notes[data.productId]
      await tx.setting.upsert({ where: { key }, create: { key, value: notes, updatedById: staff.id }, update: { value: notes, updatedById: staff.id } })
    })
    // El mensaje de WhatsApp de la pantalla incluye las notas.
    refresh()
    return { ok: true, data: null }
  })
}

/* ───────────── Configuración y personal ───────────── */

const settingsSchema = z.object({
  minOrder: z.string(),
  freeShipping: z.string(),
  deliveryFee: z.string(),
  outOfZoneFee: z.string(),
  cutoffWeekday: z.number().int().min(0).max(6),
  cutoffHour: z.number().int().min(1).max(24),
  deliveryWindow: z.string().trim().regex(/^\d{2}:\d{2}–\d{2}:\d{2}$/, "Usa el formato 08:00–12:00."),
  supportHours: z.string().trim().min(3).max(80),
})

/** Guarda las reglas de venta y envío (solo administración) e invalida la caché de configuración. */
export async function saveSettingsAction(input: z.input<typeof settingsSchema>): Promise<ActionResult> {
  return adminRun("ADMINISTRADORA", async (staff) => {
    const parsed = settingsSchema.safeParse(input)
    if (!parsed.success) throw new AdminError(parsed.error.issues[0]?.message ?? "Revisa los datos.")
    const d = parsed.data
    const next: Partial<StoreSettings> = {
      minOrderCents: money(d.minOrder, "Pedido mínimo"),
      freeShippingThresholdCents: money(d.freeShipping, "Umbral de envío gratis"),
      deliveryFeeCents: money(d.deliveryFee, "Envío en zona", true),
      outOfZoneFeeCents: money(d.outOfZoneFee, "Envío fuera de zona", true),
      cutoffWeekday: d.cutoffWeekday,
      cutoffHour: d.cutoffHour,
      deliveryWindow: d.deliveryWindow,
      supportHours: d.supportHours,
    }
    if (next.freeShippingThresholdCents! <= next.minOrderCents!) throw new AdminError("El umbral de envío gratis debe ser mayor al pedido mínimo.")
    if (next.cutoffWeekday === DEFAULT_SETTINGS.deliveryWeekday) throw new AdminError("El cierre no puede ser el mismo día de la entrega.")
    await getDb().$transaction(async (tx) => {
      const current = await loadStoreSettings()
      const row = await tx.setting.findUnique({ where: { key: "store" } })
      const stored = { ...((row?.value as Record<string, unknown> | null) ?? {}), ...next }
      await tx.setting.upsert({
        where: { key: "store" },
        create: { key: "store", value: stored as Prisma.InputJsonValue, updatedById: staff.id },
        update: { value: stored as Prisma.InputJsonValue, updatedById: staff.id },
      })
      const before = Object.fromEntries(Object.keys(next).map((k) => [k, current[k as keyof StoreSettings]]))
      await audit(tx, staff, "configuracion.editar", "configuracion", "store", before as Prisma.InputJsonValue, next as Prisma.InputJsonValue)
    })
    updateTag(SETTINGS_TAG)
    return { ok: true, data: null }
  })
}

/* ───────────── Foto de las pantallas de acceso ───────────── */

const LOGIN_IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }
const MAX_LOGIN_IMAGE_BYTES = 2 * 1024 * 1024

/** Guarda la foto de fondo del login (tienda y panel) en la configuración, con auditoría. */
async function saveLoginImage(staff: Staff, url: string | null) {
  await getDb().$transaction(async (tx) => {
    const row = await tx.setting.findUnique({ where: { key: "store" } })
    const prev = (row?.value as Record<string, unknown> | null) ?? {}
    const stored = { ...prev, loginImageUrl: url }
    await tx.setting.upsert({
      where: { key: "store" },
      create: { key: "store", value: stored as Prisma.InputJsonValue, updatedById: staff.id },
      update: { value: stored as Prisma.InputJsonValue, updatedById: staff.id },
    })
    await audit(tx, staff, "configuracion.foto_acceso", "configuracion", "store", { loginImageUrl: (prev.loginImageUrl as string | null) ?? null }, { loginImageUrl: url })
  })
  updateTag(SETTINGS_TAG)
}

/** Sube una nueva foto de fondo para las pantallas de acceso (solo administración). */
export async function uploadLoginImageAction(form: FormData): Promise<ActionResult<{ url: string }>> {
  return adminRun("ADMINISTRADORA", async (staff) => {
    const file = form.get("file")
    if (!(file instanceof File)) throw new AdminError("Elige una imagen.")
    const ext = LOGIN_IMAGE_TYPES[file.type]
    if (!ext) throw new AdminError("Usa una imagen JPG, PNG o WebP.")
    if (file.size > MAX_LOGIN_IMAGE_BYTES) throw new AdminError("La imagen pesa más de 2 MB.")
    const supabase = getSupabaseAdminClient()
    if (!supabase) throw new AdminError("Falta configurar Supabase Storage en el servidor.")
    const path = `acceso/${crypto.randomUUID()}.${ext}`
    const { error } = await supabase.storage.from(PRODUCT_BUCKET).upload(path, file, { contentType: file.type, upsert: false })
    if (error) throw new AdminError("No pudimos subir la imagen. Inténtalo otra vez.")
    const { data } = supabase.storage.from(PRODUCT_BUCKET).getPublicUrl(path)
    await saveLoginImage(staff, data.publicUrl)
    return { ok: true, data: { url: data.publicUrl } }
  })
}

/** Vuelve a la foto de acceso por defecto de la marca. */
export async function resetLoginImageAction(): Promise<ActionResult> {
  return adminRun("ADMINISTRADORA", async (staff) => {
    await saveLoginImage(staff, null)
    return { ok: true, data: null }
  })
}

const staffSchema = z.object({ email: z.email("Correo inválido.").trim().toLowerCase(), role: z.enum(STAFF_ROLES) })

/**
 * Da acceso al panel a una cuenta existente (la persona debe haberse registrado antes).
 * La cuenta se busca por el correo con el que se ingresa (Supabase Auth), no por la copia en `perfiles`:
 * si difieren, el rol quedaría en una cuenta distinta de la que entra al panel.
 */
export async function grantStaffAction(input: z.input<typeof staffSchema>): Promise<ActionResult> {
  return adminRun("ADMINISTRADORA", async (staff) => {
    const parsed = staffSchema.safeParse(input)
    if (!parsed.success) throw new AdminError(parsed.error.issues[0]?.message ?? "Revisa los datos.")
    const { email, role } = parsed.data
    const account = await findStaffAccount(getDb(), email)
    if (!account.ok) throw new AdminError(account.error)
    // Evita que la única administradora se quite el acceso al asignarse otro rol.
    if (account.user.id === staff.id) throw new AdminError("No puedes cambiar tu propio rol.")
    // Quien confirmó su correo pero aún no abrió la tienda no tiene perfil: se crea aquí.
    await ensureProfile(account.user)
    await getDb().$transaction(async (tx) => {
      const profile = await tx.profile.findUniqueOrThrow({ where: { id: account.user.id } })
      await tx.profile.update({ where: { id: profile.id }, data: { role, isActive: true } })
      await audit(tx, staff, "personal.rol", "perfil", profile.id, { rol: profile.role, activo: profile.isActive }, { rol: role, activo: true, correo: email })
    })
    refresh()
    return { ok: true, data: null }
  })
}

/** Quita el acceso al panel (vuelve a ser cliente). No se puede quitar el propio acceso ni dejar el panel sin administración. */
export async function revokeStaffAction(profileId: string): Promise<ActionResult> {
  return adminRun("ADMINISTRADORA", async (staff) => {
    const id = z.uuid().parse(profileId)
    if (id === staff.id) throw new AdminError("No puedes quitarte tu propio acceso.")
    await getDb().$transaction(async (tx) => {
      const profile = await tx.profile.findUnique({ where: { id } })
      if (!profile || profile.role === "CLIENTE") throw new AdminError("Esa persona no es parte del personal.")
      if (profile.role === "ADMINISTRADORA") {
        const admins = await tx.profile.count({ where: { role: "ADMINISTRADORA", isActive: true } })
        if (admins <= 1) throw new AdminError("Debe quedar al menos una administradora activa.")
      }
      await tx.profile.update({ where: { id }, data: { role: "CLIENTE" } })
      await audit(tx, staff, "personal.rol", "perfil", id, { rol: profile.role }, { rol: "CLIENTE", correo: profile.email })
    })
    refresh()
    return { ok: true, data: null }
  })
}

/* ───────────── Libro de reclamaciones ───────────── */

const responseSchema = z.object({ id: z.uuid(), response: z.string().trim().min(20, "La respuesta debe tener al menos 20 caracteres.").max(4000) })

/** Responde un reclamo: guarda la respuesta, cambia el estado a RESPONDIDO y envía copia al consumidor. */
export async function respondComplaintAction(input: z.input<typeof responseSchema>): Promise<ActionResult> {
  return adminRun("ADMINISTRADORA", async (staff) => {
    const parsed = responseSchema.safeParse(input)
    if (!parsed.success) throw new AdminError(parsed.error.issues[0]?.message ?? "Revisa la respuesta.")
    const complaint = await getDb().$transaction(async (tx) => {
      const c = await tx.complaint.findUnique({ where: { id: parsed.data.id } })
      if (!c) throw new AdminError("No encontramos la hoja de reclamación.")
      if (c.status === "RESPONDIDO" || c.status === "CERRADO") throw new AdminError("Esta hoja ya fue respondida.")
      const updated = await tx.complaint.update({
        where: { id: c.id },
        data: { response: parsed.data.response, respondedAt: new Date(), status: "RESPONDIDO" },
      })
      await audit(tx, staff, "reclamo.responder", "reclamo", c.id, { estado: c.status }, { estado: "RESPONDIDO", hoja: c.sheetNumber })
      return updated
    })
    await sendEmail({
      to: complaint.email,
      subject: `Respuesta a tu hoja de reclamación ${complaint.sheetNumber}`,
      text: `Hola ${complaint.consumerName},\n\nRespondemos a tu ${complaint.kind === "RECLAMO" ? "reclamo" : "queja"} ${complaint.sheetNumber}:\n\n${complaint.response}\n\nGracias por escribirnos.`,
    })
    refresh()
    return { ok: true, data: null }
  })
}

/** Cambia el estado de una hoja de reclamación (en atención o cerrada). */
export async function setComplaintStatusAction(id: string, status: "EN_ATENCION" | "CERRADO"): Promise<ActionResult> {
  return adminRun("ADMINISTRADORA", async (staff) => {
    const cid = z.uuid().parse(id)
    const to = z.enum(["EN_ATENCION", "CERRADO"]).parse(status)
    await getDb().$transaction(async (tx) => {
      const c = await tx.complaint.findUnique({ where: { id: cid } })
      if (!c) throw new AdminError("No encontramos la hoja de reclamación.")
      if (to === "CERRADO" && c.status !== "RESPONDIDO") throw new AdminError("Responde la hoja antes de cerrarla.")
      await tx.complaint.update({ where: { id: cid }, data: { status: to } })
      await audit(tx, staff, "reclamo.estado", "reclamo", cid, { estado: c.status }, { estado: to, hoja: c.sheetNumber })
    })
    refresh()
    return { ok: true, data: null }
  })
}

/* ───────────── Incidencias ───────────── */

const incidentSchema = z.object({
  id: z.uuid(),
  decision: z.enum(["CREDITO", "REEMBOLSO", "REPOSICION", "RECHAZAR", "REVISAR"]),
  amount: z.string().optional().default(""),
  note: z.string().trim().max(500).optional().default(""),
})

/**
 * Resuelve una incidencia. Crédito: abona saldo a favor (incidencias) al cliente.
 * Reembolso: registra una devolución pendiente de pago manual. Reposición: se agenda en el siguiente pedido.
 */
export async function resolveIncidentAction(input: z.input<typeof incidentSchema>): Promise<ActionResult> {
  return adminRun("OPERADOR", async (staff) => {
    const d = incidentSchema.parse(input)
    // Holder de objeto: TypeScript no sigue las asignaciones dentro de la transacción.
    const sent: { mail: { to: { id: string; email: string }; incidentNumber: number; orderCode: string; decision: "CREDITO" | "REEMBOLSO" | "REPOSICION"; amountCents: number; note: string | null } | null } = { mail: null }
    await getDb().$transaction(async (tx) => {
      const inc = await tx.incident.findUnique({ where: { id: d.id }, include: { order: true } })
      if (!inc) throw new AdminError("No encontramos la incidencia.")
      if (inc.status === "RESUELTA" || inc.status === "RECHAZADA") throw new AdminError("La incidencia ya está cerrada.")
      if (d.decision === "REVISAR") {
        await tx.incident.update({ where: { id: inc.id }, data: { status: "EN_REVISION", resolutionNote: d.note || inc.resolutionNote } })
        await audit(tx, staff, "incidencia.estado", "incidencia", inc.id, { estado: inc.status }, { estado: "EN_REVISION" })
        return
      }
      if (d.decision === "RECHAZAR") {
        if (!d.note) throw new AdminError("Indica el motivo para el cliente.")
        await tx.incident.update({ where: { id: inc.id }, data: { status: "RECHAZADA", resolutionNote: d.note } })
        await audit(tx, staff, "incidencia.rechazar", "incidencia", inc.id, { estado: inc.status }, { estado: "RECHAZADA" })
        return
      }
      const amount = d.decision === "REPOSICION" ? 0 : money(d.amount, "Monto de ajuste")
      const cap = inc.order.finalTotalCents ?? inc.order.totalCents
      if (amount > cap) throw new AdminError("El ajuste no puede superar el total del pedido.")
      if (d.decision === "CREDITO") {
        await tx.creditEntry.create({
          data: { profileId: inc.profileId, amountCents: amount, reason: "INCIDENCIA", orderId: inc.orderId, incidentId: inc.id, note: `Incidencia #INC-${String(inc.number).padStart(3, "0")}` },
        })
      }
      await tx.incident.update({
        where: { id: inc.id },
        data: {
          status: "RESUELTA",
          preferredResolution: d.decision,
          resolutionNote: d.note || (d.decision === "REEMBOLSO" ? "Reembolso pendiente de transferencia." : null),
        },
      })
      await audit(tx, staff, "incidencia.resolver", "incidencia", inc.id, { estado: inc.status }, {
        estado: "RESUELTA",
        solucion: d.decision,
        monto_centimos: amount,
        pedido: inc.order.code,
      })
      const owner = await tx.profile.findUnique({ where: { id: inc.profileId }, select: { id: true, email: true } })
      if (owner?.email) {
        sent.mail = {
          to: owner,
          incidentNumber: inc.number,
          orderCode: inc.order.code,
          decision: d.decision,
          amountCents: amount,
          note: d.note || null,
        }
      }
    })
    // Correo después del commit: un fallo de envío no deshace la resolución.
    if (sent.mail) await notifyIncidentResolved(sent.mail.to, sent.mail)
    refresh()
    return { ok: true, data: null }
  })
}
