import { expect, test, type Page } from "@playwright/test"

import { E2E_USERS, totp } from "./fixtures"

/**
 * Los recorridos prioritarios, en serie porque comparten el pedido creado en el primero:
 *  1. Cliente: catálogo → carrito → entrega → resumen → pedido registrado → WhatsApp.
 *  2. Operación: confirma el adelanto del pedido y lo pasa a "En preparación".
 *  3. Administración (con MFA): cambia un precio y la tienda lo muestra al instante.
 *  4. Panel: avisa antes de cerrar la sesión por inactividad, permite seguir y la cierra al vencer.
 *  5. Registro: los requisitos de la contraseña se marcan en vivo (no crea cuentas).
 */
test.describe.configure({ mode: "serial" })

let orderCode = ""

async function staffLogin(page: Page, email: string, password: string) {
  await page.goto("/panel/ingresar")
  await page.fill("#staff-email", email)
  await page.fill("#staff-password", password)
  await page.locator("button[type=submit]").click()
}

test("cliente registra su pedido y puede escribir por WhatsApp", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "market-preferences",
      JSON.stringify({ state: { districtSlug: "miraflores", welcomeSeen: true, sidebarOpen: true }, version: 1 }),
    )
  })
  await page.goto("/")
  const addButtons = page.getByRole("button", { name: /^Agregar / })
  await expect(addButtons.first()).toBeVisible()
  // Al agregar, el botón pasa a "Cambiar cantidad de…", así que el primero disponible avanza solo.
  // Los productos que se venden por peso y unidad abren el detalle para elegir; los demás se agregan directo.
  const cartTotal = async () => {
    const m = (await page.getByRole("banner").innerText()).match(/Tu pedido\s*S\/\s*([\d ]+),(\d{2})/)
    return m ? Number(m[1].replace(/\s/g, "")) * 100 + Number(m[2]) : 0
  }
  // Agrega productos hasta superar con holgura el pedido mínimo (S/ 49 por defecto).
  for (let i = 0; i < 25 && (await cartTotal()) < 6000; i++) {
    const name = await addButtons.first().getAttribute("aria-label")
    await addButtons.first().click()
    const dialog = page.getByRole("dialog")
    if (await dialog.isVisible().catch(() => false)) await dialog.getByRole("button", { name: "Agregar", exact: true }).click()
    await expect(dialog).toBeHidden()
    // Un producto puede figurar en varias secciones: todas sus tarjetas dejan de decir "Agregar".
    await expect(page.getByRole("button", { name: name!, exact: true })).toHaveCount(0)
  }

  await page.goto("/checkout/entrega")
  await page.waitForURL(/ingresar/)
  await page.fill("#email", E2E_USERS.cliente.email)
  await page.fill("#password", E2E_USERS.cliente.password)
  await page.locator("button[type=submit]").click()
  await page.waitForURL((u) => u.pathname === "/checkout/entrega", { timeout: 30_000 })

  await page.locator("#addressLine").waitFor()
  await page.fill("#addressLine", "Av. Benavides 1240, Dpto. 402")
  await page.fill("#addressReference", "Frente al parque")
  await page.fill("#contactPhone", "987 654 321")
  await page.fill("#contactName", "Cliente E2E")
  await page.getByRole("button", { name: "Revisar resumen" }).click()
  await page.waitForURL(/resumen/)

  await page.getByRole("checkbox").last().check()
  await page.getByRole("button", { name: /Registrar pedido/ }).click()
  await page.waitForURL(/registrado/, { timeout: 20_000 })

  orderCode = new URL(page.url()).searchParams.get("codigo") ?? ""
  expect(orderCode).toMatch(/^P\d{6}-\d{3}$/)
  const wa = page.getByRole("link", { name: /Comunicarme por WhatsApp/ })
  await expect(wa).toHaveAttribute("href", new RegExp(`^https://wa\\.me/\\d+\\?text=.*${orderCode}`))
})

test("el registro marca en vivo los requisitos de la contraseña", async ({ page }) => {
  await page.goto("/registro")
  const rules = page.locator("#password-rules")
  await expect(rules).toHaveText("8 caracteres, mayúscula, minúscula y número")
  await expect(async () => {
    await page.fill("#password", "mercado")
    await expect(rules).toHaveText("Te falta: 8 caracteres · mayúscula · número", { timeout: 1_000 })
  }).toPass({ timeout: 20_000 })
  await page.fill("#password", "Mercado")
  await expect(rules).toHaveText("Te falta: 8 caracteres · número")
  await page.locator("button[type=submit]").click()
  await expect(page.locator("#password")).toHaveAttribute("aria-invalid", "true")
  await page.fill("#password", "Mercado1")
  await expect(rules).toHaveText("Contraseña segura")
  await expect(page.locator("#password")).not.toHaveAttribute("aria-invalid", "true")
})

test("operación confirma el adelanto y pasa el pedido a preparación", async ({ page }) => {
  test.skip(!orderCode, "Necesita el pedido del recorrido de cliente")
  await staffLogin(page, E2E_USERS.operador.email, E2E_USERS.operador.password)
  await page.waitForURL(/panel\/pedidos/, { timeout: 30_000 })

  await page.goto(`/panel/pedidos?id=${orderCode}`)
  await page.fill("#adv-ref", "YP-E2E-0001")
  await page.getByRole("button", { name: "Confirmar 50 % de adelanto" }).click()
  await expect(page.getByRole("button", { name: "Pasar a En preparación" })).toBeVisible()
  await page.getByRole("button", { name: "Pasar a En preparación" }).click()
  await expect(page.getByText("En preparación").first()).toBeVisible()

  // Usuarios es solo de Administración: no figura en el menú y la ruta directa devuelve a Pedidos.
  await expect(page.getByRole("link", { name: "Usuarios", exact: true })).toHaveCount(0)
  await page.goto("/panel/usuarios")
  await page.waitForURL(/panel\/pedidos/)
})

test("el panel avisa antes de cerrar la sesión por inactividad y la cierra al vencer", async ({ page }) => {
  // Cuenta las notas que realmente se programan: solo ocurre si el navegador permite audio.
  await page.addInitScript(() => {
    const create = AudioContext.prototype.createOscillator
    AudioContext.prototype.createOscillator = function () {
      document.documentElement.dataset.notes = String(Number(document.documentElement.dataset.notes ?? 0) + 1)
      return create.call(this)
    }
  })
  const notes = () => page.evaluate(() => Number(document.documentElement.dataset.notes ?? 0))
  await page.clock.install()
  await staffLogin(page, E2E_USERS.operador.email, E2E_USERS.operador.password)
  await page.waitForURL(/panel\/pedidos/, { timeout: 30_000 })
  await expect.poll(() => page.evaluate(() => localStorage.getItem("market-panel-activity"))).not.toBeNull()
  const warning = page.getByRole("alertdialog", { name: "Tu sesión está por finalizar" })

  await page.clock.fastForward("07:00")
  await expect(warning).toBeHidden()
  await page.clock.fastForward("01:10")
  await expect(warning).toBeVisible()
  await expect.poll(notes).toBe(4)
  // Mover el mouse no basta: hay que elegir.
  await page.mouse.move(200, 200)
  await page.mouse.move(300, 300)
  await page.clock.fastForward("00:05")
  await expect(warning).toBeVisible()

  // El sonido se repite cada 30 segundos.
  await page.clock.fastForward("00:30")
  await expect.poll(notes).toBe(8)

  await warning.getByRole("button", { name: "Continuar" }).click()
  await expect(warning).toBeHidden()
  await page.clock.fastForward("07:00")
  await expect(warning).toBeHidden()
  await page.reload()
  await expect(page.getByRole("heading", { name: "Pedidos", exact: true })).toBeVisible()

  await page.clock.fastForward("11:00")
  await page.waitForURL(/panel\/ingresar\?motivo=inactividad/)
  await expect(page.getByText("Cerramos tu sesión por inactividad")).toBeVisible()
  await page.goto("/panel/pedidos")
  await page.waitForURL(/panel\/ingresar/)
})

test("administración cambia un precio con MFA y la tienda lo refleja", async ({ page }) => {
  await staffLogin(page, E2E_USERS.admin.email, E2E_USERS.admin.password)
  const secret = (await page.locator("span.font-mono").textContent({ timeout: 20_000 }))!.trim()
  await page.fill("#staff-code", totp(secret))
  await page.locator("button[type=submit]").click()
  await page.waitForURL(/panel\/pedidos/, { timeout: 30_000 })

  const cents = 600 + Math.floor(Math.random() * 99)
  const input = `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, "0")}`
  await page.goto("/panel/productos")
  const row = page.locator("tr", { hasText: "Tomate italiano" })
  // Si se escribe antes de que React hidrate la fila, el valor se pierde y "Guardar" no aparece:
  // reintentar hasta que la fila responda.
  const save = row.getByRole("button", { name: "Guardar" })
  await expect(async () => {
    await row.locator("input[id^=price-]").fill(input)
    await expect(save).toBeVisible({ timeout: 1_000 })
  }).toPass({ timeout: 20_000 })
  await save.click()
  await expect(page.getByText("Precio guardado").first()).toBeVisible()

  await page.goto("/")
  await expect(page.getByText(`S/ ${input}`).first()).toBeVisible()

  await page.goto("/panel/pedidos")
  await page.getByRole("link", { name: "Usuarios", exact: true }).click()
  await page.waitForURL(/panel\/usuarios/)
  await expect(page.getByText(E2E_USERS.operador.email)).toBeVisible()
})
