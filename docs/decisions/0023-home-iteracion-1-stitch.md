# 0023 · Home, iteración 1 del diseño de Stitch

- **Fecha:** 26/12/2026
- **Estado:** aplicada, revisable. Tomada por Claude al construir sobre el diseño que entregó Elizabeth (`stitch_market_microapp_visual_design`: home móvil 390 px y escritorio 1440 px).

## Contexto

Elizabeth pidió iterar la forma del home partiendo del bloque "Categorías destacadas", con tres condiciones: fotos reales de
productos (PNG con fondo recortado, el producto como protagonista, como en la iteración de fotos de frutas y verduras),
no perder el estilo de las fotos de la web, y usar el **tomate peruano que ya está en el catálogo** (los tomates de las
referencias de Stitch son extranjeros). La decisión 0022 ya fijaba la jerarquía: fruta y verdura primero; Abarrotes y
Limpieza visibles, pero sin competir por el protagonismo.

## Decisión

1. **Hero de cierre** (`cutoff-card.tsx`): titular en serif, pastilla con la cuenta regresiva, "Ver cosecha disponible" y
   "¿Cómo funciona?". El día de entrega y el día y la hora de cierre salen de la configuración de la tienda; no hay
   días escritos a mano. Se conservan precios actualizados, envío y mínimos.
2. **Categorías destacadas** (`home-categories.tsx`): Frutas y Verduras con tarjeta grande y foto; Abarrotes y Limpieza en
   tarjetas más chicas bajo "Complementos para tu mercado semanal". Hierbas, Tubérculos y Ofertas siguen accesibles como
   pastillas, para no perder ninguna entrada que existía. Germinados pasa a su banda.
3. **Collages con fotos reales:** `scripts/build-home-collages.mjs` compone una sola imagen por categoría
   (`public/brand/home/frutas.webp` y `verduras.webp`) con los PNG recortados de `public/products` y una sombra suave. La
   de Verduras usa `tomate-250-g.png`, el tomate peruano del catálogo. Para cambiar un producto del collage se edita la
   lista del script y se vuelve a ejecutar. Una imagen por tarjeta evita cargar cinco fotos por bloque.
4. **Banda "Germinados y brotes vivos"** (`featured-band.tsx`): fondo verde corporativo con tres productos reales de la
   categoría Germinados (los disponibles primero) y acceso a toda la categoría.
5. **"Completa tu mercado semanal"** (`complete-market-section.tsx`): pasa de dos tarjetas a dos filas de productos
   (Market Abarrotes y Market Limpieza) con conteo y "Mostrar todos", y sube antes del catálogo completo. `Rail` se movió a
   `rail.tsx` para reutilizarlo.
6. **Orden del home:** hero, comunicados, categorías, germinados, Lo que más pides, Promociones, Recomendados, Completa tu
   mercado, Catálogo completo. Con búsqueda o filtro activos solo aparece el resultado.

## Diferencias con el diseño de Stitch (a propósito)

- **Se mantienen** los comunicados de la semana, Promociones y Recomendados, que el diseño no mostraba pero son contenido que
  el panel administra. Si se quieren quitar del home, es un cambio aparte.
- **"Otros"** (miel, huevos) no existe en el catálogo: no se dibujó. Hierbas, Tubérculos y Ofertas ocupan ese lugar como
  pastillas.
- **Textos:** se sacaron las flechas al final de los botones y el punto medio entre palabras, que el sistema de diseño
  pide evitar (`docs/design/stitch-design-system.md`). La banda de germinados dice "frescos y listos para tus platos y
  ensaladas" en lugar de "cosechados bajo pedido", para no prometer algo que operaciones no ha confirmado. Las tarjetas
  no llevan los sellos "Selección top" ni "Cosecha limitada" por producto; no hay un dato que los respalde.
- **Fotos de Abarrotes y Limpieza:** los carriles usan las fotos del catálogo (con la barra informativa del proveedor en
  muchas). Las tarjetas chicas de categoría usan las cuatro fotos curadas de `public/brand/completa-tu-mercado`.

## Impacto

Sin cambios de modelo de datos, variables de entorno ni acciones del servidor. Solo presentación del home.
