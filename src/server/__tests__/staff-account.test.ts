/** Pruebas de la búsqueda de cuenta al dar acceso al panel. */

import { describe, expect, it } from "vitest"
import { findStaffAccount } from "../staff-account"

const EMAIL = "nueva@market.pe"
const auth = { id: "a", email: EMAIL, confirmed: true, metadata: null }

function db(accounts: unknown[], profiles: { id: string; email: string }[] = []) {
  return { $queryRaw: async () => accounts, profile: { findMany: async () => profiles } } as unknown as Parameters<typeof findStaffAccount>[0]
}

describe("findStaffAccount", () => {
  it("acepta una cuenta con perfil coincidente", async () => {
    expect(await findStaffAccount(db([auth], [{ id: "a", email: EMAIL }]), EMAIL)).toMatchObject({ ok: true, user: { id: "a" } })
  })
  it("acepta una cuenta confirmada que aún no tiene perfil", async () => {
    expect(await findStaffAccount(db([auth]), EMAIL)).toMatchObject({ ok: true, user: { id: "a", user_metadata: {} } })
  })
  it("rechaza si el correo figura en el perfil de otra cuenta", async () => {
    expect(await findStaffAccount(db([auth], [{ id: "b", email: EMAIL }]), EMAIL)).toMatchObject({ ok: false, error: expect.stringContaining("no coincide") })
  })
  it("rechaza si el perfil de la cuenta tiene otro correo", async () => {
    expect(await findStaffAccount(db([auth], [{ id: "a", email: "otro@market.pe" }]), EMAIL)).toMatchObject({ ok: false })
  })
  it("rechaza cuentas inexistentes o sin confirmar", async () => {
    expect(await findStaffAccount(db([]), EMAIL)).toMatchObject({ ok: false, error: expect.stringContaining("No existe") })
    expect(await findStaffAccount(db([{ ...auth, confirmed: false }]), EMAIL)).toMatchObject({ ok: false, error: expect.stringContaining("confirma") })
  })
})
