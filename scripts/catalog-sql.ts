/**
 * Genera el SQL que carga el catálogo de prisma/data/catalogo.ts en Supabase (idempotente).
 * - Inserta o actualiza cada categoría (CATEGORIES) y cada producto (CATALOG) por `slug`.
 * - Desactiva (activo = false) los productos que no están en el catálogo. No borra nada.
 * Uso: npx tsx scripts/catalog-sql.ts > /tmp/catalogo.sql   (luego ejecutarlo en el SQL editor)
 */
import { CATALOG, CATEGORIES, catalogRow } from "../prisma/data/catalogo"

const q = (v: string) => `'${v.replace(/'/g, "''")}'`
const categoryRows = CATEGORIES.map((c) => `(gen_random_uuid(), ${q(c.slug)}, ${q(c.name)}, ${q(c.icon)}, ${c.sortOrder})`)
const rows = CATALOG.map((item, i) => {
  const r = catalogRow(item, i)
  const image = r.imageUrl ? q(r.imageUrl) : "NULL"
  return `(gen_random_uuid(), ${q(r.slug)}, ${q(r.name)}, ${q(r.description)}, (SELECT id FROM categorias WHERE slug = ${q(r.categorySlug)}), ${image}, ${q(r.sellMode)}::"SellMode", ${q(r.unitLabel)}, ${q(r.unitShort)}, ${r.priceCents}, ${r.minGrams}, ${r.stepGrams}, ${r.unitWeightGrams}, ${r.sortOrder}, now())`
})

console.log(`BEGIN;
INSERT INTO categorias (id, slug, nombre, icono, orden)
VALUES
${categoryRows.join(",\n")}
ON CONFLICT (slug) DO UPDATE SET nombre = EXCLUDED.nombre, icono = EXCLUDED.icono, orden = EXCLUDED.orden;
INSERT INTO productos (id, slug, nombre, descripcion, categoria_id, imagen_url, modo_venta, unidad_etiqueta, unidad_corta, precio_centimos, minimo_gramos, incremento_gramos, peso_unidad_gramos, orden, actualizado_en)
VALUES
${rows.join(",\n")}
ON CONFLICT (slug) DO UPDATE SET
  nombre = EXCLUDED.nombre, descripcion = EXCLUDED.descripcion, categoria_id = EXCLUDED.categoria_id,
  imagen_url = EXCLUDED.imagen_url, modo_venta = EXCLUDED.modo_venta, unidad_etiqueta = EXCLUDED.unidad_etiqueta,
  unidad_corta = EXCLUDED.unidad_corta, precio_centimos = EXCLUDED.precio_centimos, precio_regular_centimos = NULL,
  etiqueta_promocion = NULL, minimo_gramos = EXCLUDED.minimo_gramos, incremento_gramos = EXCLUDED.incremento_gramos,
  peso_unidad_gramos = EXCLUDED.peso_unidad_gramos, orden = EXCLUDED.orden, disponible = true, activo = true,
  precio_actualizado_en = now(), actualizado_en = now();
UPDATE productos SET activo = false, actualizado_en = now() WHERE slug NOT IN (${CATALOG.map((c) => q(c.slug)).join(", ")});
INSERT INTO auditoria (id, accion, entidad, despues) VALUES (gen_random_uuid(), 'catalogo.carga', 'producto', '{"productos": ${CATALOG.length}, "fuente": "prisma/data/catalogo.ts"}'::jsonb);
COMMIT;`)
