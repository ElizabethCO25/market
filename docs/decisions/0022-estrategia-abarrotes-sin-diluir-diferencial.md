# 0022 · Estrategia de marca para Abarrotes y Limpieza (catálogo, home, precio y naming)

- **Fecha:** 26/12/2026

## Contexto

Las decisiones 0020 y 0021 resolvieron **cómo** cargar el catálogo de Abarrotes y Limpieza (fuente de datos, margen fijo
+S/ 2,00, fotos y descripciones propias). Quedaba pendiente una pregunta de **modelo de negocio**: el diferencial original
de Market es (1) fruta y verdura directo del agricultor, limpia y envasada, (2) precio igual o menor que una tienda del
distrito, (3) entrega directo a casa, (4) personalización y calidad de servicio. Esas cuatro patas dependen de que Market
controle el origen y la frescura. Abarrotes y limpieza son productos de marca estandarizados (el mismo producto que
vende cualquier súper o bodega), donde Market no compite por origen sino por precio y conveniencia — el riesgo es que,
si el catálogo mezcla ambas categorías sin jerarquía, el cliente deje de percibir a Market como "la marca que trae del
campo a tu puerta" y la perciba como un súper online más, sin diferencial visible.

Elizabeth definió la estrategia para evitar esa dilución, en cuatro puntos:

## Decisión

1. **Catálogo acotado, no de súper completo.** Abarrotes y Limpieza se mantienen como una selección curada de
   indispensables y los más pedidos, con un techo aproximado de **150 SKU** (en la práctica, las decisiones 0020 y 0021
   ya cargaron 151 productos entre ambas categorías — 116 + 35 —, que es el techo acordado). No se replica el catálogo
   completo de ningún proveedor.
2. **Jerarquía en el home: fruta y verdura primero, pero abarrotes visible, no escondido.** La portada y los carruseles
   siguen liderando con fruta y verdura (es la razón de ser de la marca). Abarrotes y Limpieza no compiten por ese
   protagonismo, pero sí deben tener presencia visible en el home (una sección o banner propio más abajo), para que el
   cliente sienta que "ya tiene todo lo de fruta y verdura de calidad, y además puede completar su mercado acá" — no que
   tiene que buscar esos productos en otro lado o en un menú escondido.
3. **Precio: más barato que la tienda del barrio, y con mayor variedad.** Elizabeth confirmó que los precios de
   Abarrotes y Limpieza (margen fijo +S/ 2,00 sobre el precio del proveedor, decisiones 0020/0021) ya están validados
   contra el comercio de barrio; no se requiere una comparación adicional. Para sostener esa promesa y revisarla cuando
   cambien los precios del proveedor, el administrador puede **descargar el catálogo completo con precios vigentes en
   Excel** desde Panel → Productos (`/panel/productos/exportar`, decisión 0022 — ver "Impacto" abajo).
4. **Naming/comunicación: título propio por categoría.** Se prueba con dos subsecciones separadas, **"Market
   Abarrotes"** y **"Market Limpieza"**, en vez de un único rótulo paraguas. El cliente elige si quiere completar su
   compra de la semana con una, con otra, con ambas o con ninguna.

## Impacto / pendientes de implementación

- No cambia el modelo de datos ni el catálogo ya cargado (decisiones 0020/0021 siguen vigentes).
- **Implementado:** sección "Completa tu mercado semanal" en el home (`src/components/catalog/complete-market-section.tsx`,
  insertada desde `catalog-view.tsx` por debajo del catálogo completo de fruta y verdura, solo cuando no hay búsqueda ni
  filtro activo): una tarjeta por **Market Abarrotes** y **Market Limpieza**, con el conteo real de productos activos de
  cada categoría, dos tarjetas de producto real (misma `ProductCard` del catálogo) con agregado rápido y un botón "Ver
  los N productos de..." que filtra el catálogo por esa categoría. El menú lateral (`src/components/layout/side-nav.tsx`)
  suma los mismos dos accesos directos con el conteo, debajo del menú principal. Se evaluó primero sobre recortes de un
  mockup hecho con Stitch (ver hilo del proyecto) antes de programarlo.
- **Implementado:** Panel → Productos → **Descargar Excel** (`/panel/productos/exportar`, solo personal con sesión;
  requiere rol Operación o superior). Exporta categoría, nombre, origen, presentación, precio vigente, precio regular
  de promoción y disponibilidad de todo el catálogo activo (`src/lib/catalog-xlsx.ts`). Queda auditado
  (`productos.exportar`), igual que el resto de exportaciones del panel.
- Métrica a monitorear desde que se lance la sección: % del ticket que corresponde a fruta/verdura vs. abarrotes y
  limpieza. Una caída sostenida de la proporción de fruta/verdura es la señal de que la marca se está corriendo hacia
  "súper online" y de que hay que reforzar la jerarquía del punto 2.
