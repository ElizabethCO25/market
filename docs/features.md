# Alcance funcional (qué hace la herramienta)

Mapa de funcionalidades por tipo de usuario, con la ruta donde vive cada una. Estado al cierre del bloque 3 (17/12/2026), ampliado en el bloque 4 (26/12/2026) con abarrotes y limpieza.
Reglas detalladas en `docs/domain/reglas-de-negocio.md`; decisiones en `docs/decisions/`.

## 1. Visitante (sin cuenta)

| Funcionalidad | Ruta | Notas |
|---|---|---|
| Bienvenida (4 pasos) y elección de distrito | `/` | Se muestra una vez por dispositivo. |
| Catálogo semanal: búsqueda instantánea, 8 categorías (Frutas, Verduras, Germinados, Hierbas, Tubérculos, Abarrotes, Limpieza y Ofertas), carruseles "Lo que más pides" y "Promociones" | `/` | Precio por kg o unidad, promociones con precio regular tachado, agotados visibles. |
| Inicio, forma nueva (decisión 0023): hero de cierre con cuenta regresiva, "Categorías destacadas" (tarjetas de foto para Frutas y Verduras; Abarrotes y Limpieza más chicas; pastillas para Hierbas, Tubérculos y Ofertas), banda "Germinados y brotes vivos" con 3 productos y "Completa tu mercado semanal" en filas con conteo y "Mostrar todos" | `/` | Orden: hero, comunicados, categorías, germinados, Lo que más pides, Promociones, Recomendados, Completa tu mercado, Catálogo completo. Con búsqueda o filtro activos solo se ve el resultado. |
| "Completa tu mercado semanal": sección en el home (debajo del catálogo de fruta y verdura) con una fila por **Market Abarrotes** y **Market Limpieza** (conteo de productos, hasta 8 productos con agregado rápido, "Mostrar todos"); accesos directos con conteo también en el menú lateral | `/` | Jerarquía del home de la decisión 0022: fruta y verdura primero, abarrotes/limpieza visibles pero no protagonistas. |
| Detalle de producto con elección de peso o unidades | `/` (diálogo) | Mínimo e incremento por producto. |
| Carrito en panel lateral, persistente, con deshacer | cabecera | Avisa cambios de precio y agotados. |
| Información legal (términos, privacidad, cancelaciones) | `/legal` | Textos editables en la base. |
| Libro de Reclamaciones virtual | `/libro-de-reclamaciones` | Hoja numerada, PDF y correo. |
| Instalar como app (PWA) y página sin conexión | navegador | `/offline`. |

## 2. Cliente (con cuenta)

| Funcionalidad | Ruta |
|---|---|
| Registro / ingreso con correo o Google, recuperación por código | `/registro`, `/ingresar`, `/recuperar` |
| Checkout: entrega (dirección, referencia, contacto) → resumen (saldo a favor, términos) → pedido registrado | `/checkout/entrega`, `/checkout/resumen`, `/checkout/registrado` |
| Continuar por WhatsApp con mensaje prearmado | pedido registrado / detalle |
| Mis pedidos con línea de tiempo, detalle, pedir lo mismo, cancelar antes del cierre | `/pedidos`, `/pedidos/detalle` |
| Reportar un problema (incidencia) | `/pedidos/reportar` |
| Pedido fijo semanal: lista, pausar, saltar semana | `/pedido-fijo` |
| Convertir un pedido anterior en pedido fijo (reemplaza la lista con confirmación) | `/pedidos/detalle` |
| Aviso de variación de precios en el pedido fijo | `/pedido-fijo` |
| Invitar amigos (código único, S/ 15 para ambos) | `/invitar` |
| Mi perfil: datos, direcciones, saldo a favor, eliminación de datos | `/perfil` |

## 3. Reparto (rol REPARTIDOR)

| Funcionalidad | Ruta |
|---|---|
| Repartos del día en orden de ruta: dirección, contacto (llamar, WhatsApp) y saldo por cobrar | `/panel/repartos` |
| Salir a entregar; cobrar el saldo y marcar entregado en un paso | `/panel/repartos` |
| Sesión de 3 horas con aviso y sonido 2 min antes | `/panel/repartos` |

## 4. Operación (rol OPERADOR)

| Funcionalidad | Ruta |
|---|---|
| Tablero de pedidos por fecha de entrega, estado, distrito y búsqueda; detalle lateral | `/panel/pedidos` |
| Confirmar adelanto, cambiar estado, cancelar con motivo, registrar saldo/devolución, total final, WhatsApp al cliente | `/panel/pedidos` |
| Aviso y cierre de sesión por inactividad (10 min, aviso con sonido 2 min antes) | todo `/panel` |
| Pedidos fijos: listado y pausa | `/panel/pedidos-fijos` |
| Productos: edición rápida, ficha completa, promoción, foto, agotar/reactivar, alta de productos | `/panel/productos`, `/panel/productos/[id]`, `/panel/productos/nuevo` |
| Carga masiva de precios con vista previa y reversión | `/panel/productos/importar` |
| Descarga del catálogo completo (todas las categorías) y precios vigentes en Excel | `/panel/productos/exportar` |
| Lista de compra del sábado: consolidada con totales, notas de merma, exportación a Excel y envío por WhatsApp con casillas | `/panel/ruta`, `/panel/exportar/compra` |
| Ruta del domingo: orden automático desde Jesús María, cambio manual de posición y cobro | `/panel/ruta` |
| Checklist de armado: verificación por producto, avisos de datos y cantidades | `/panel/armado` |
| Entregas por distrito (programadas y completadas) | `/panel/ruta` |
| Incidencias: resolver con crédito, reembolso, reposición o rechazo | `/panel/incidencias` |

## 5. Administración (rol ADMINISTRADORA, con MFA)

Todo lo de Operación, más:

| Funcionalidad | Ruta |
|---|---|
| Libro de reclamaciones: plazos, respuesta por correo, estados | `/panel/reclamos` |
| Resumen en vivo de la entrega: programados, por salir, en ruta, completados y avance por distrito | `/panel/resumen` |
| Reportes de la semana y exportación CSV de pedidos | `/panel/reportes`, `/panel/exportar` |
| Configuración de reglas (mínimo, delivery, cierre, entrega, horario de atención) y foto de acceso | `/panel/configuracion` |
| Usuarios del panel: dar o quitar acceso y rol (Repartidor, Operación o Administración) | `/panel/usuarios` |
| Generar pedidos fijos a mano | `/panel/pedidos-fijos` |
| Auditoría con filtros | `/panel/auditoria` |

## 6. Procesos automáticos

| Proceso | Cuándo | Dónde |
|---|---|---|
| Generación de pedidos fijos | sábado 00:05 (Lima) | `/api/cron/pedidos-fijos` (Vercel Cron) |
| Invalidación del catálogo al cambiar precios/configuración | al instante | `updateTag` |
| Correos (constancia de reclamo, respuesta, recuperación) | por evento | Resend / Supabase Auth |
| Eventos de analítica GA4 (10 eventos) | por evento | `src/lib/analytics.ts` |

## 7. Fuera del MVP
Ver `docs/operations/recomendaciones-v2.md` (qué no se implementó y por qué, y la hoja de ruta V2).
