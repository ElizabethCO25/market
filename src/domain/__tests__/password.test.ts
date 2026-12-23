import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { passwordSchema, signUpSchema } from "@/features/schemas"
import { checkPassword, PASSWORD_MIN_LENGTH, PASSWORD_RULES } from "../password"

const metIds = (p: string) => checkPassword(p).rules.filter((r) => r.met).map((r) => r.id)

describe("requisitos de contraseña", () => {
  it("marca cada requisito a medida que se cumple", () => {
    expect(metIds("")).toEqual([])
    expect(metIds("m")).toEqual(["lower"])
    expect(metIds("mE")).toEqual(["upper", "lower"])
    expect(metIds("mE1")).toEqual(["upper", "lower", "digit"])
    expect(metIds("mErcado1")).toEqual(["length", "upper", "lower", "digit"])
    expect(checkPassword("mErcado1").valid).toBe(true)
  })

  it("no cuenta letras con tilde ni Ñ como mayúscula (igual que Supabase Auth)", () => {
    expect(metIds("ÑÁñá")).toEqual([])
  })

  it("la validación acepta exactamente lo que la lista da por cumplido", () => {
    for (const p of ["", "corta1A", "sinmayuscula1", "SINMINUSCULA1", "SinNumeros", "Mercado1", "Clave larga 2026"]) {
      expect(passwordSchema.safeParse(p).success, p).toBe(checkPassword(p).valid)
    }
  })

  it("informa el requisito que falta y mantiene el máximo de bcrypt", () => {
    expect(passwordSchema.safeParse("sinmayuscula1").error?.issues.map((i) => i.message)).toEqual([
      PASSWORD_RULES.find((r) => r.id === "upper")!.message,
    ])
    expect(passwordSchema.safeParse("Aa1" + "x".repeat(70)).success).toBe(false)
    expect(signUpSchema.safeParse({ email: "a@b.pe", password: "mercado1", inviteCode: "", dataConsent: true }).success).toBe(false)
  })

  it("supabase/config.jsonc exige lo mismo", () => {
    const config = readFileSync(path.resolve(import.meta.dirname, "../../../supabase/config.jsonc"), "utf8")
    expect(config).toContain(`"minimum_password_length": ${PASSWORD_MIN_LENGTH},`)
    expect(config).toContain('"password_requirements": "lower_upper_letters_digits"')
  })
})
