/**
 * Arma los collages de las tarjetas "Frutas" y "Verduras" del home (decisión 0023).
 *
 * Por qué existe: el diseño de Stitch usa una foto compuesta por categoría. En vez de pedir 5 imágenes por tarjeta,
 * se componen una sola vez con las fotos reales del catálogo (PNG recortados, el producto es el protagonista),
 * se exportan como WebP con transparencia y el home carga 1 imagen por tarjeta.
 *
 * Uso: `node scripts/build-home-collages.mjs` (lee `public/products`, escribe `public/brand/home`).
 * Para cambiar qué productos aparecen, edita COLLAGES y vuelve a ejecutarlo.
 */
import sharp from "sharp"
import { mkdir } from "node:fs/promises"
import path from "node:path"

const ROOT = path.resolve(import.meta.dirname, "..")
const W = 1500
const H = 600

/** x, y = centro del producto en el lienzo; h = alto del producto; rot = giro en grados. El orden es de atrás hacia adelante. */
const COLLAGES = {
  frutas: [
    { file: "fresa-600-g.png", x: 240, y: 330, h: 320, rot: -8 },
    { file: "naranja-de-mesa.png", x: 1260, y: 335, h: 350, rot: 6 },
    { file: "manzana-roja.png", x: 1040, y: 360, h: 380, rot: -4 },
    { file: "palta-hass.png", x: 470, y: 360, h: 420, rot: -4 },
    { file: "mango-edward.png", x: 760, y: 320, h: 500, rot: 3 },
  ],
  verduras: [
    { file: "pimiento-rojo.png", x: 235, y: 345, h: 340, rot: -6 },
    { file: "zanahoria.png", x: 1250, y: 360, h: 320, rot: 8 },
    { file: "papa-amarilla.png", x: 1000, y: 380, h: 360, rot: 4 },
    { file: "lechuga-americana.png", x: 470, y: 330, h: 470, rot: -3 },
    // Tomate peruano que ya vive en la web (no el de las referencias de Stitch).
    { file: "tomate-250-g.png", x: 770, y: 345, h: 480, rot: 2 },
  ],
}

async function layer(item) {
  const src = sharp(path.join(ROOT, "public/products", item.file)).ensureAlpha()
  const trimmed = await src.trim({ threshold: 8 }).png().toBuffer()
  const body = await sharp(trimmed)
    .resize({ height: item.h })
    .rotate(item.rot, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer()
  const meta = await sharp(body).metadata()
  // Sombra suave: la silueta en verde bosque, desenfocada, para que el producto "flote".
  const shadow = await sharp(body)
    .ensureAlpha()
    .modulate({ brightness: 0 })
    .tint({ r: 16, g: 40, b: 24 })
    .blur(14)
    .linear([1, 1, 1, 0.28], [0, 0, 0, 0])
    .png()
    .toBuffer()
  const left = Math.round(item.x - meta.width / 2)
  const top = Math.round(item.y - meta.height / 2)
  return [
    { input: shadow, left, top: top + 16 },
    { input: body, left, top },
  ]
}

await mkdir(path.join(ROOT, "public/brand/home"), { recursive: true })
for (const [name, items] of Object.entries(COLLAGES)) {
  const layers = (await Promise.all(items.map(layer))).flat()
  await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(layers)
    .webp({ quality: 88, alphaQuality: 95 })
    .toFile(path.join(ROOT, `public/brand/home/${name}.webp`))
  console.log("OK", name)
}
