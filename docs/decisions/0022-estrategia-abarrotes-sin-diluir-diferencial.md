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
3. **Precio: más barato que la tienda del barrio, y con mayor variedad.** A diferencia de fruta y verdura (donde el precio
   bajo viene de comprar directo al agricultor), en abarrotes y limpieza el argumento de precio depende de comparar
   contra la bodega/minimarket del distrito, no solo de aplicar el margen fijo de las decisiones 0020/0021. **Pendiente
   antes de comunicarlo como promesa de marca:** validar con una muestra de precios de bodegas/minimarkets de los 6
   distritos que el margen fijo (+S/ 2,00) efectivamente deja el precio final por debajo de esos comercios en la mayoría
   de los 151 productos; donde no sea así, ajustar precio puntual o margen antes de anunciarlo.
4. **Naming/comunicación: título propio para la sección**, distinto de "Market" a secas, para que visualmente se note que
   es un complemento y no el negocio principal. Se prueba esta opción (en vez de integrar abarrotes bajo el mismo
   rótulo que fruta y verdura). Nombre final de la sección: **pendiente de elegir** entre opciones como "Market
   Esencial", "Market Completo" o "Market + Hogar" (a definir con Elizabeth antes de implementar el home).

## Impacto / pendientes de implementación

- No cambia el modelo de datos ni el catálogo ya cargado (decisiones 0020/0021 siguen vigentes).
- Pendiente de diseño y desarrollo: sección de Abarrotes y Limpieza visible en el home, bajo un título propio, por
  debajo de las secciones de fruta y verdura (afecta `src/app` y los componentes de la página de inicio).
- Pendiente de validar: comparación de precios contra bodegas/minimarkets de los 6 distritos antes de comunicar "más
  barato que la tienda del barrio" como promesa explícita.
- Pendiente de decidir: nombre final de la sección (naming).
- Métrica a monitorear desde que se lance la sección: % del ticket que corresponde a fruta/verdura vs. abarrotes y
  limpieza. Una caída sostenida de la proporción de fruta/verdura es la señal de que la marca se está corriendo hacia
  "súper online" y de que hay que reforzar la jerarquía del punto 2.
