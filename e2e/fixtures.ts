import crypto from "node:crypto"

/** Usuarios de prueba creados por global-setup (solo entornos locales o de CI). */
export const E2E_USERS = {
  cliente: { email: "e2e-cliente@market.test", password: "E2e-clave-1234", role: "CLIENTE" },
  operador: { email: "e2e-operador@market.test", password: "E2e-clave-1234", role: "OPERADOR" },
  // Empieza como cliente: la administradora le da el rol Repartidor desde Usuarios.
  repartidor: { email: "e2e-repartidor@market.test", password: "E2e-clave-1234", role: "CLIENTE" },
  admin: { email: "e2e-admin@market.test", password: "E2e-clave-1234", role: "ADMINISTRADORA" },
} as const

/** Código TOTP (RFC 6238, SHA-1, 6 dígitos, 30 s) a partir del secreto base32 que muestra el panel. */
export function totp(secret: string, now = Date.now()): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"
  let bits = ""
  for (const c of secret.replace(/=+$/, "").toUpperCase()) bits += alphabet.indexOf(c).toString(2).padStart(5, "0")
  const key = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)))
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(Math.floor(now / 30_000)))
  const h = crypto.createHmac("sha1", key).update(counter).digest()
  const o = h[19] & 15
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0")
}
