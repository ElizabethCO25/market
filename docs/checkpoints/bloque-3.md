# Checkpoint · Bloque 3 (panel interno y salida a producción)

Fecha: 17/12/2026

## Entregado
- **Panel interno** en `/panel` con ingreso propio, roles OPERADOR / ADMINISTRADORA y MFA TOTP obligatorio para administración (decisión 0008).
- **Pedidos**: tablero con filtros por fecha de entrega, estado, distrito y búsqueda; confirmación del adelanto (registra el pago), estados con bloqueo optimista, cancelación con motivo y devolución del saldo usado, pagos de saldo y devoluciones, total final tras el pesado, WhatsApp al cliente.
- **Productos y precios**: edición rápida en la tabla (precio, modo de venta, mínimo, agotado), ficha completa con promoción y foto (Supabase Storage), historial diario de precios en la base (`precios_diarios`), **carga masiva CSV** con validación, aplicación todo-o-nada y **reversión** (decisión 0011).
- **Pedidos fijos**: listado, pausa y generación semanal automática por cron + botón manual (decisión 0009).
- **Lista de compra y ruta del domingo**: compra consolidada del sábado con notas de merma, orden de paradas, check de armado y cobro de saldo desde la ruta.
- **Incidencias** (crédito, reembolso, reposición, rechazo) y **reclamos** del Libro de Reclamaciones con plazo de 30 días, respuesta por correo y estados.
- **Configuración** de reglas (mínimo, delivery, cierre, ventana de entrega, horario de atención) y **personal** (alta y baja de roles).
- **Reportes** (pedidos, ventas, adelantos, cobrado, más vendidos) y **exportación CSV** (solo administración, queda auditada).
- **Auditoría** de toda acción del panel con antes/después.
- **Seguridad**: CSP y cabeceras (decisión 0010), límite de 120 acciones/min por persona en el panel, `noindex` en el panel, correos enmascarados en registros.
- **GA4** opcional (`NEXT_PUBLIC_GA_ID`), IP anonimizada y sin Google Signals; los 10 eventos del alcance ya se emiten.
- **PWA** instalable con página sin conexión (decisión 0012).
- **E2E** con Playwright: 3 recorridos prioritarios (cliente, operación, administración con MFA) y job `e2e` en CI sobre Supabase local.
- Migraciones `bloque3_ruta` y `storage_productos` aplicadas también en Supabase remoto.

## Verificación
- `npm run lint`, `npm run typecheck`, `npm test` (35 pruebas) y `npm run build` en verde.
- `npm run test:e2e`: 3/3 en verde contra Supabase local.
- Recorrido visual de las 12 pantallas del panel en 1440 px y 390 px sin errores de consola.

## Pendiente / riesgos
- Lanzamiento: dominio propio, verificación de Google OAuth (hoy en modo Prueba) y datos legales definitivos. Ver `docs/operations/pendientes-de-lanzamiento.md`.
- Despliegue en Vercel: falta importar el repo y cargar variables (requiere la contraseña de la base). Ver `docs/operations/despliegue.md`.
- Activar TOTP en el Supabase remoto antes de crear la primera administradora.
- El límite de uso es en memoria por instancia: suficiente para el volumen del MVP, no para tráfico malicioso distribuido (ver recomendaciones V2).
- La prueba de carga básica debe correrse sobre el entorno de producción antes de la venta general (`docs/operations/prueba-de-carga.md`).
