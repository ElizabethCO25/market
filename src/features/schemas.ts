import { z } from "zod"
import { PASSWORD_MAX_LENGTH, PASSWORD_RULES } from "@/domain/password"

/** Validaciones compartidas por formularios (cliente) y acciones (servidor). El servidor siempre revalida. */

const trimmed = (max: number) => z.string().trim().max(max)

/** Correo normalizado (minúsculas, sin espacios). */
export const emailSchema = z.string().trim().toLowerCase().email("Ingresa un correo válido.").max(254)
/** Contraseña nueva: cumple `PASSWORD_RULES` (los mismos requisitos que muestra el formulario) y el máximo de bcrypt. */
export const passwordSchema = z
  .string()
  .max(PASSWORD_MAX_LENGTH, "La contraseña es demasiado larga.")
  .superRefine((value, ctx) => {
    for (const rule of PASSWORD_RULES) if (!rule.test(value)) ctx.addIssue({ code: "custom", message: rule.message })
  })

/** Celular peruano: 9 dígitos que empiezan con 9 (se aceptan espacios y prefijo +51). */
export const phoneSchema = z
  .string()
  .transform((v) => v.replace(/[\s-]/g, "").replace(/^\+?51(?=9\d{8}$)/, ""))
  .pipe(z.string().regex(/^9\d{8}$/, "Ingresa un celular de 9 dígitos."))

/** Código de invitación normalizado (mayúsculas; solo letras, números y guiones; máx. 32). */
export const inviteCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .max(32)
  .regex(/^[A-Z0-9-]*$/, "El código solo puede tener letras, números y guiones.")

/** Datos de registro de cuenta. */
export const signUpSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  inviteCode: inviteCodeSchema,
  dataConsent: z.literal(true, { error: "Debes autorizar el tratamiento de datos para crear tu cuenta." }),
})

/** Datos editables del perfil. */
export const profileSchema = z.object({
  fullName: trimmed(80).min(3, "Ingresa tu nombre y apellido."),
  phone: phoneSchema,
})

/** Dirección de entrega (distrito, dirección, referencia y contacto). */
export const addressSchema = z.object({
  id: z.string().uuid().optional(),
  label: trimmed(40),
  districtSlug: z.string().min(1, "Elige tu distrito."),
  line1: trimmed(160).min(6, "Ingresa tu calle, número y departamento."),
  reference: trimmed(160),
  isDefault: z.boolean(),
})

const requestedItemSchema = z.object({
  productId: z.string().min(1).max(64),
  mode: z.enum(["kg", "unit"]),
  value: z.number().int().positive().max(20_000),
})

/**
 * Lo único que el navegador envía al registrar un pedido: productos, cantidades, entrega y uso de saldo.
 * Los montos nunca vienen del cliente.
 */
export const placeOrderSchema = z.object({
  idempotencyKey: z.string().uuid(),
  items: z.array(requestedItemSchema).min(1, "Tu canasta está vacía.").max(60),
  districtSlug: z.string().min(1, "Elige tu distrito."),
  addressLine: trimmed(160).min(6, "Ingresa tu calle, número y departamento."),
  addressReference: trimmed(160),
  contactName: trimmed(80).min(3, "Ingresa el nombre de quien recibe."),
  contactPhone: phoneSchema,
  notes: trimmed(300),
  acceptTerms: z.literal(true, { error: "Debes aceptar los términos de compra." }),
  saveAddress: z.boolean(),
  useCredits: z.object({ incidents: z.boolean(), referrals: z.boolean() }),
})

/** Reporte de un problema sobre un pedido. */
export const incidentSchema = z.object({
  orderCode: z.string().min(1).max(20),
  type: z.enum(["PRODUCTO_FALTANTE", "PRODUCTO_DANADO", "DIFERENCIA_PESO", "PROBLEMA_ENTREGA"]),
  affectedLineIds: z.array(z.string().max(64)).max(60),
  description: trimmed(1000).min(10, "Cuéntanos con un poco más de detalle (mínimo 10 caracteres)."),
  preferredResolution: z.enum(["CREDITO", "REEMBOLSO", "REPOSICION"]),
})

/** Lista del pedido fijo semanal. */
export const standingOrderSchema = z.object({
  districtSlug: z.string().min(1, "Elige tu distrito."),
  addressLine: trimmed(160).min(6, "Ingresa tu dirección habitual."),
  reference: trimmed(160),
  items: z.array(requestedItemSchema).max(60),
})

/** Hoja del Libro de Reclamaciones (datos del consumidor, bien y detalle). */
export const complaintSchema = z
  .object({
    kind: z.enum(["RECLAMO", "QUEJA"]),
    documentType: z.enum(["DNI", "CE", "PASAPORTE", "OTRO"]),
    documentNumber: trimmed(20).min(6, "Ingresa tu número de documento."),
    consumerName: trimmed(120).min(3, "Ingresa tus nombres y apellidos."),
    address: trimmed(200).min(6, "Ingresa tu domicilio."),
    phone: z.union([z.literal(""), phoneSchema]),
    email: emailSchema,
    isMinor: z.boolean(),
    guardianName: trimmed(120),
    orderCode: trimmed(20),
    eventDate: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
    amount: z.union([z.literal(""), z.string().trim().regex(/^\d{1,6}([.,]\d{1,2})?$/, "Monto inválido.")]),
    goodType: z.enum(["PRODUCTO", "SERVICIO"]),
    goodDescription: trimmed(200).min(3, "Describe el producto o servicio."),
    detail: trimmed(3000).min(30, "La descripción debe tener al menos 30 caracteres."),
    request: trimmed(1000).min(5, "Indica qué solución esperas."),
    declaration: z.literal(true, { error: "Debes declarar que la información es verdadera." }),
    dataConsent: z.literal(true, { error: "Debes autorizar el tratamiento de tus datos." }),
  })
  .refine((v) => !v.isMinor || v.guardianName.length >= 3, {
    path: ["guardianName"],
    message: "Ingresa el nombre del padre, madre o tutor.",
  })

/** Primer mensaje de error legible de un resultado de zod. */
export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Revisa los datos ingresados."
}

/** Errores por campo para pintar debajo de cada input. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.join(".")
    if (key && !out[key]) out[key] = issue.message
  }
  return out
}
