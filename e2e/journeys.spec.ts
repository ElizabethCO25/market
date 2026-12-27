import "dotenv/config"
import { expect, test, type Page } from "@playwright/test"
import { Client } from "pg"

import { E2E_USERS, totp } from "./fixtures"

/**
 * Los recorridos prioritarios, en serie porque comparten el pedido creado en el primero:
 *  1. Cliente: catálogo → carrito → entrega → resumen → pedido registrado → WhatsApp.
 *  2. Operación: confirma el adelanto del pedido y lo pasa a "En preparación".
 *  3. Administración (con MFA): cambia un precio y la tienda lo muestra al instante.
 *  4. Panel: avisa antes de cerrar la sesión por inactividad, permite seguir y la cierra al vencer.
 *  5. Reparto: la administradora da el rol Repartidor, que solo ve los repartos, cobra y entrega; su sesión dura 3 horas.
 *  6. Ruta: orden automático y manual, lista de compra por WhatsApp y Excel, y resumen en vivo de Administración.
 *  7. Registro: los requisitos de la contraseña se marcan en vivo (no crea cuentas).
 */
test.describe.configure({ mode: "serial" })

let orderCode = ""

async function connectDb() {
  const db = new Client({ connectionString: (process.env.DIRECT_URL || process.env.DATABASE_URL || "").replace(/^"|"$/g, "") })
  await db.connect()
  return db
}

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

test("cliente convierte su pedido en pedido fijo", async ({ page }) => {
  test.skip(!orderCode, "Necesita el pedido del recorrido de cliente")
  await page.addInitScript(() => {
    localStorage.setItem("market-preferences", JSON.stringify({ state: { districtSlug: "miraflores", welcomeSeen: true, sidebarOpen: true }, version: 1 }))
  })
  await page.goto("/ingresar")
  await page.fill("#email", E2E_USERS.cliente.email)
  await page.fill("#password", E2E_USERS.cliente.password)
  await page.locator("form button[type=submit]").click()
  await page.waitForURL((u) => !u.pathname.includes("ingresar"))

  await page.goto(`/pedidos/detalle?codigo=${orderCode}`)
  await expect(page.getByRole("button", { name: "Pedir lo mismo" })).toBeVisible()
  const lines = await page.locator("section", { hasText: "Tu pedido (" }).locator("li").count()
  await page.getByRole("button", { name: "Convertir en pedido fijo" }).click()
  // Si ya había un pedido fijo (por ejemplo, de una corrida anterior contra la misma base), pide confirmar el reemplazo.
  const replace = page.getByRole("button", { name: "Reemplazar", exact: true })
  if (await replace.isVisible({ timeout: 2000 }).catch(() => false)) await replace.click()
  await page.waitForURL(/pedido-fijo/, { timeout: 20_000 })
  await expect(page.getByRole("heading", { name: "Pedido fijo semanal" })).toBeVisible()
  await expect(page.getByRole("button", { name: /^Quitar / })).toHaveCount(lines)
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

  // Ruta: la fecha del pedido puede ser la vigente o, tras el cierre del viernes, la siguiente.
  const db = await connectDb()
  const { rows } = await db.query("SELECT to_char(fecha_entrega, 'YYYY-MM-DD') AS fecha FROM pedidos WHERE codigo = $1", [orderCode])
  // Una segunda parada en Jesús María, registrada después: el orden automático la pone primero.
  const nearCode = orderCode.replace(/\d{3}$/, "999")
  await db.query("DELETE FROM pedidos WHERE codigo = $1", [nearCode])
  await db.query(
    `INSERT INTO pedidos (id, codigo, perfil_id, estado, clave_idempotencia, fecha_entrega, ventana_entrega, distrito, distrito_nombre, en_zona, direccion,
       contacto_nombre, contacto_telefono, subtotal_centimos, delivery_centimos, total_centimos, adelanto_centimos, saldo_centimos, terminos_aceptados_en, actualizado_en)
     SELECT gen_random_uuid(), $2, perfil_id, 'ADELANTO_CONFIRMADO', gen_random_uuid()::text, fecha_entrega, ventana_entrega, 'jesus-maria', 'Jesús María', true, 'Av. Brasil 100',
       'Vecina E2E', contacto_telefono, subtotal_centimos, delivery_centimos, total_centimos, adelanto_centimos, saldo_centimos, terminos_aceptados_en, now()
     FROM pedidos WHERE codigo = $1`,
    [orderCode, nearCode],
  )
  const fecha = rows[0].fecha as string
  // Armado: el botón se habilita solo con todos los productos verificados y el avance sobrevive a una recarga.
  await page.goto(`/panel/armado?fecha=${fecha}&q=${orderCode}`)
  const packing = page.locator("#contenido").getByRole("listitem").filter({ hasText: orderCode })
  const markPacked = packing.getByRole("button", { name: "Marcar armado" })
  await expect(markPacked).toBeDisabled()
  const boxes = packing.getByRole("checkbox")
  const total = await boxes.count()
  await expect(async () => {
    if (!(await boxes.first().isChecked())) await boxes.first().click()
    await expect(packing.getByText(`1 de ${total} verificados`)).toBeVisible({ timeout: 1_000 })
  }).toPass({ timeout: 20_000 })
  await page.reload()
  await expect(packing.getByText(`1 de ${total} verificados`)).toBeVisible()
  await expect(markPacked).toBeDisabled()
  for (let i = 1; i < total; i++) await boxes.nth(i).click()
  await markPacked.click()
  await expect(packing.getByText("Armado", { exact: true })).toBeVisible()

  await page.goto(`/panel/ruta?fecha=${fecha}`)
  const position = (code: string) => page.getByRole("combobox", { name: `Posición de ${code}` })
  const before = async (first: string, second: string) => Number(await position(first).innerText()) < Number(await position(second).innerText())
  await expect(page.getByText("Orden automático", { exact: true })).toBeVisible()
  await expect.poll(() => before(nearCode, orderCode)).toBe(true)
  await expect(async () => {
    await position(orderCode).click()
    await page.getByRole("option", { name: "1", exact: true }).click({ timeout: 3_000 })
    await expect(page.getByRole("button", { name: "Ordenar automáticamente" })).toBeVisible({ timeout: 3_000 })
  }).toPass({ timeout: 20_000 })
  await expect(position(orderCode)).toHaveText("1")
  await page.getByRole("button", { name: "Ordenar automáticamente" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Ordenar automáticamente" }).click()
  await expect(page.getByText("Orden automático", { exact: true })).toBeVisible()
  await expect.poll(() => before(nearCode, orderCode)).toBe(true)

  // La lista de compra sale por WhatsApp con casillas y se descarga en Excel.
  const share = await page.getByRole("link", { name: "Enviar por WhatsApp" }).getAttribute("href")
  const message = new URL(share!).searchParams.get("text")!
  expect(share).toMatch(/^https:\/\/wa\.me\/\?text=/)
  expect(message).toMatch(/^☐ .+: \*.+\*$/m)
  const xlsx = await page.request.get(`/panel/exportar/compra?fecha=${fecha}`)
  expect(xlsx.status()).toBe(200)
  expect(xlsx.headers()["content-type"]).toContain("spreadsheetml")
  expect((await xlsx.body()).subarray(0, 2).toString()).toBe("PK")
  await db.query("DELETE FROM pedidos WHERE codigo = $1", [nearCode])
  await db.end()

  // El resumen en vivo es solo de Administración.
  expect((await page.request.get("/panel/resumen/datos")).status()).toBe(401)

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

  // El resumen refleja una entrega completada sin recargar la página.
  const db = await connectDb()
  const { rows } = await db.query(
    `SELECT id, estado, to_char(fecha_entrega, 'YYYY-MM-DD') AS fecha FROM pedidos WHERE codigo = $1`,
    [orderCode],
  )
  await db.query(
    `UPDATE pedidos SET fecha_entrega = d.hoy + ((7 - extract(dow FROM d.hoy)::int) % 7)
     FROM (SELECT (now() AT TIME ZONE 'America/Lima')::date AS hoy) d WHERE codigo = $1`,
    [orderCode],
  )
  await page.goto("/panel/resumen")
  const completed = page.locator("section", { hasText: "Completados" }).locator("p").nth(1)
  const initial = Number(await completed.textContent())
  await db.query("UPDATE pedidos SET estado = 'ENTREGADO' WHERE id = $1", [rows[0].id])
  await expect(completed).toHaveText(String(initial + 1))
  await db.query("UPDATE pedidos SET estado = $2::\"OrderStatus\", fecha_entrega = $3::date WHERE id = $1", [rows[0].id, rows[0].estado, rows[0].fecha])
  await db.end()
  await page.goto("/panel/usuarios")

  // Da acceso como Repartidor a una cuenta que era solo cliente.
  await page.fill("#st-email", E2E_USERS.repartidor.email)
  await page.getByRole("combobox", { name: "Rol" }).click()
  await page.getByRole("option", { name: "Repartidor" }).click()
  await page.getByRole("button", { name: "Dar acceso" }).click()
  await expect(page.getByRole("listitem").filter({ hasText: E2E_USERS.repartidor.email })).toContainText("Repartidor")
})

test("reparto solo ve los repartos, cobra el saldo y entrega", async ({ page }) => {
  test.skip(!orderCode, "Necesita el pedido preparado por operación")
  // Tras el cierre del viernes el pedido queda para la semana siguiente: se mueve al reparto vigente.
  const db = await connectDb()
  await db.query(
    `UPDATE pedidos SET fecha_entrega = d.hoy + ((7 - extract(dow FROM d.hoy)::int) % 7)
     FROM (SELECT (now() AT TIME ZONE 'America/Lima')::date AS hoy) d WHERE codigo = $1`,
    [orderCode],
  )

  await staffLogin(page, E2E_USERS.repartidor.email, E2E_USERS.repartidor.password)
  await page.waitForURL(/panel\/repartos/, { timeout: 30_000 })
  await expect(page.locator("#panel-nav nav").getByRole("link")).toHaveText(["Repartos"])
  for (const path of ["pedidos", "productos", "ruta", "armado", "incidencias", "pedidos-fijos", "usuarios", "configuracion", "reportes", "resumen"]) {
    await page.goto(`/panel/${path}`)
    await page.waitForURL(/panel\/repartos/)
  }
  for (const path of ["exportar?fecha=2026-12-27", "exportar/compra?fecha=2026-12-27", "resumen/datos"]) {
    expect((await page.request.get(`/panel/${path}`)).status()).toBe(401)
  }

  const stop = page.locator("#contenido").getByRole("listitem").filter({ hasText: orderCode })
  await expect(stop).toContainText("Av. Benavides 1240")
  await stop.getByRole("button", { name: "Salir a entregar" }).click()
  const deliver = stop.getByRole("button", { name: /^Cobré S\/ .* y entregué$/ })
  await expect(deliver).toBeDisabled()
  await stop.getByRole("combobox", { name: "¿Cómo pagó el saldo?" }).click()
  await page.getByRole("option", { name: "Efectivo" }).click()
  await deliver.click()
  await expect(stop).toContainText("Entregado")
  // Con la entrega hecha se ocultan la dirección y el contacto.
  await expect(stop).not.toContainText("Av. Benavides 1240")
  await expect(stop.getByRole("link")).toHaveCount(0)

  // El cobro quedó registrado una sola vez y cubre todo el saldo.
  const { rows } = await db.query(
    `SELECT count(*) FILTER (WHERE g.tipo = 'SALDO')::int AS cobros,
            coalesce(p.total_final_centimos, p.total_centimos) - sum(g.monto_centimos)::int AS pendiente
     FROM pedidos p JOIN pagos g ON g.pedido_id = p.id WHERE p.codigo = $1 GROUP BY p.id`,
    [orderCode],
  )
  await db.end()
  expect(rows).toEqual([{ cobros: 1, pendiente: 0 }])
})

test("la sesión de reparto dura 3 horas y se puede renovar", async ({ page }) => {
  await page.clock.install()
  await staffLogin(page, E2E_USERS.repartidor.email, E2E_USERS.repartidor.password)
  await page.waitForURL(/panel\/repartos/, { timeout: 30_000 })
  await expect.poll(() => page.evaluate(() => localStorage.getItem("market-panel-activity"))).not.toBeNull()
  const warning = page.getByRole("alertdialog", { name: "Tu sesión está por finalizar" })

  await page.clock.fastForward("02:57:00")
  await expect(warning).toBeHidden()
  // La actividad no extiende la sesión: el aviso sale igual.
  await page.mouse.move(200, 200)
  await page.clock.fastForward("01:10")
  await expect(warning).toContainText("vence cada 3 horas")
  await warning.getByRole("button", { name: "Continuar" }).click()
  await expect(warning).toBeHidden()

  await page.clock.fastForward("03:01:00")
  await page.waitForURL(/panel\/ingresar\?motivo=tiempo/)
  await expect(page.getByText("Tu sesión de reparto venció.")).toBeVisible()
})
