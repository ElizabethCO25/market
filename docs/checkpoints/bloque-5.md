# Checkpoint · Bloque 5 (básicos de Tottus)

Fecha: 26/12/2026

## Entregado
- **35 productos nuevos** (25 Abarrotes, 10 Limpieza), identificados como básicos de hogar ausentes del catálogo tras revisar Tottus (retailer minorista, no mayorista) como referencia — ver decisión 0021.
- **Dos vacíos totales cerrados**: Especias (orégano, comino, pimienta, canela, ajo y cebolla en polvo, laurel, palillo/achiote, ajonjolí, nuez moscada, curry, kion, sazonador, sal de ajo) y Harina (sin preparar, preparada, integral, de maíz precocida, chuño).
- Además: salsas (picante, pizza, pesto, boloñesa), vinagre balsámico, papel toalla, pañuelos faciales (caja y bolsillo), accesorios de limpieza (mopa, paños de microfibra, recogedor, repuesto de mopa) y bolsas/film (herméticas, papel aluminio, film plástico).
- **Precio real del proveedor + S/ 2.00** de margen (a diferencia del bloque 4, esta vez sí se obtuvo el precio real de Tottus al momento de la consulta).
- **Fotos propias**: las 35 imágenes se descargaron del proveedor y se editaron (recorte, fondo propio de la tienda, ajuste de contraste y saturación) antes de subirlas a `public/products/`.
- **Descripciones originales**, redactadas de cero para cada producto.
- Propuesta revisada y aprobada por Elizabeth sin cambios antes de la carga.
- Catálogo activo: pasa de 196 a 231 productos.

## Verificación
- `npm run lint`, `npm run typecheck` y `npm test` (116 pruebas) en verde.
- Se generó el SQL de carga (`scripts/catalog-sql.ts`) y se revisó manualmente antes de aplicarlo en Supabase: `/mnt/project-files/bloque-5-tottus-basicos/carga-catalogo-tottus.sql`.
- No se corrió `test:e2e` en este bloque (cambio de datos de catálogo, no de flujos).

## Pendiente / riesgos
- Aplicar `carga-catalogo-tottus.sql` en el Supabase de producción (no se ejecuta solo con este PR).
- Dentro de Especias y Limpieza/Accesorios, Tottus tiene bastante más variedad de marcas; se eligió una marca representativa por producto para no duplicar básicos muy similares. Si Elizabeth prefiere otra marca puntual, se puede ajustar en una carga posterior.
- Igual que en el bloque 4, reusar el catálogo de un retailer para fijar qué vender puede chocar con sus términos de uso; queda como decisión de negocio de Elizabeth.
