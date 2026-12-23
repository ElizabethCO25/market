/**
 * Requisitos de seguridad de la contraseña. Única fuente para la validación en vivo de los formularios y para `passwordSchema`.
 * Deben coincidir con Supabase Auth (`minimum_password_length` y `password_requirements` en supabase/config.jsonc y en el
 * Dashboard del proyecto), que es quien los exige en el servidor. Supabase solo cuenta letras sin tilde (a-z, A-Z), por eso
 * "Ñ" o "Á" no valen como mayúscula.
 */

export const PASSWORD_MIN_LENGTH = 8
/** Límite de bcrypt. */
export const PASSWORD_MAX_LENGTH = 72

export interface PasswordRule {
  id: "length" | "upper" | "lower" | "digit"
  /** Texto breve de la validación en vivo ("Te falta: mayúscula · número"). */
  short: string
  /** Mensaje cuando el servidor rechaza la contraseña por esta regla. */
  message: string
  test: (password: string) => boolean
}

export const PASSWORD_RULES: readonly PasswordRule[] = [
  {
    id: "length",
    short: `${PASSWORD_MIN_LENGTH} caracteres`,
    message: `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`,
    test: (p) => p.length >= PASSWORD_MIN_LENGTH,
  },
  { id: "upper", short: "mayúscula", message: "La contraseña debe incluir una mayúscula (A-Z).", test: (p) => /[A-Z]/.test(p) },
  { id: "lower", short: "minúscula", message: "La contraseña debe incluir una minúscula (a-z).", test: (p) => /[a-z]/.test(p) },
  { id: "digit", short: "número", message: "La contraseña debe incluir un número (0-9).", test: (p) => /[0-9]/.test(p) },
]

/** Estado de cada requisito para la contraseña escrita. */
export function checkPassword(password: string) {
  const rules = PASSWORD_RULES.map((r) => ({ id: r.id, short: r.short, met: r.test(password) }))
  const met = rules.filter((r) => r.met).length
  return { rules, met, valid: met === rules.length }
}
