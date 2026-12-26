# Checkpoint · Bloque 4 (abarrotes y limpieza)

Fecha: 26/12/2026

## Entregado
- **Punto de restauración**: commit `9e5776e` de `main` (estado "solo frutas y verduras"), documentado en la decisión 0019; no se pudo crear un tag de git por permisos de esta sesión, solo push a su rama de trabajo.
- **Dos categorías nuevas**: Abarrotes y Limpieza, con ícono propio (`shopping-basket`, `spray-can`) junto a las cinco ya existentes.
- **116 productos nuevos**, curados a partir del catálogo público del proveedor (Makro, sección mayorista de Plaza Vea) vía su API pública VTEX, sin packs grandes salvo casos puntuales (ver decisión 0020).
- **Precio**: regla de +S/ 2.00 sobre el precio del proveedor; Elizabeth revisó y ajustó el precio final de 25 productos donde ese margen resultaba demasiado alto o demasiado bajo en términos porcentuales.
- **Fotos propias**: las 116 imágenes se descargaron del proveedor y se editaron (recorte, fondo propio de la tienda, ajuste de contraste y color) antes de subirlas a `public/products/`; no son una copia 1:1 de las del proveedor.
- **Descripciones originales**: redactadas de cero para cada producto, no copiadas del proveedor.
- `scripts/catalog-sql.ts` ahora también crea/actualiza las categorías (antes solo productos), manteniendo la carga idempotente por `slug`.
- Catálogo activo: pasa de ~80 a ~196 productos.

## Verificación
- `npm run lint`, `npm run typecheck`, `npm test` (116 pruebas) y `npm run build` en verde.
- Se generó el SQL de carga (`scripts/catalog-sql.ts`) y se revisó manualmente antes de aplicarlo en Supabase: `/mnt/project-files/bloque-4-abarrotes-limpieza/carga-catalogo-abarrotes-limpieza.sql`.
- No se corrió `test:e2e` en este bloque (cambio de datos de catálogo, no de flujos).

## Pendiente / riesgos
- Aplicar `carga-catalogo-abarrotes-limpieza.sql` en el Supabase de producción (no se ejecuta solo con este PR).
- El proveedor usado (Makro) es mayorista: varias líneas de Limpieza (papel higiénico, papel toalla, bolsas de basura) no tienen presentaciones realmente chicas; se eligieron las más pequeñas disponibles. Si Elizabeth quiere formatos más chicos, habría que sumar otro proveedor para esas líneas.
- Reusar el catálogo de un retailer grande para reventa puede chocar con sus términos de uso; se avisó a Elizabeth, queda como decisión de negocio suya.
- No se automatizó aún la actualización periódica de precios/stock desde el proveedor (esta carga es manual, un momento en el tiempo).
