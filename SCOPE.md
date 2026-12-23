# Alcance del MVP

Fuentes: documento de alcance funcional y UX, documento técnico y de arquitectura, prompt maestro y pantallas de Stitch
(`docs/design/`). Las decisiones que resolvieron conflictos entre fuentes están en `docs/decisions/0002`.

## Bloques de entrega

### Bloque 1 · Cimientos y tienda ✓ entregado
- Proyecto Next.js 16 + TypeScript estricto + Tailwind 4 + shadcn/ui con los tokens de la guía de estilos.
- Modelo de datos completo (Prisma) y seed demo editable: 50 productos, 5 categorías + Ofertas, configuración, textos legales, comunicados.
- Reglas de negocio puras con pruebas: dinero en céntimos, mínimo S/ 49 configurable, delivery S/ 7,90 / gratis desde S/ 149, fuera de zona configurable, adelanto 50 %, cierre viernes 24:00 (Lima), código `P+YYMMDD-XXX`, estados y transiciones.
- Layout: cabecera de marca desktop (solo "Iniciar sesión / Mi perfil" y carrito), menú lateral colapsable, navegación inferior móvil, footer con Libro de Reclamaciones.
- Bienvenida 0.1–0.4, catálogo con búsqueda instantánea, 6 categorías, carruseles, detalle de producto (peso/unidades), carrito persistente en panel lateral con deshacer, aviso de agotado y cambio de precio, información legal.

### Bloque 2 · Cuenta y pedido ✓ entregado
Supabase Auth (correo + contraseña y Google), código de invitación (referidos, S/ 15 para ambos), RLS, entrega, resumen,
registro del pedido en servidor (idempotente, snapshot, correlativo diario), WhatsApp, pedido registrado, mis pedidos con
línea de tiempo, pedir lo mismo, pedido fijo, mi perfil, saldo a favor, reportar un problema, eliminación de datos y libro de reclamaciones.

### Bloque 3 · Panel y salida a producción ✓ entregado
Login de personal con MFA, pedidos y adelantos, pagos, productos y precios (importación con validación y reversión),
configuración y personal, auditoría, reclamos, incidencias, pedidos fijos, lista de compra y ruta del domingo, GA4, PWA,
rate limiting, CSP, E2E con Playwright y guía de despliegue.

Detalle de cada bloque en `docs/checkpoints/` y mapa de funcionalidades en `docs/features.md`.

### Ampliaciones posteriores (pedidas por Elizabeth)
- **Cierre automático de la sesión del panel** (23/12/2026): 10 minutos sin actividad, con aviso en pantalla y sonido 2 minutos antes. Decisión 0013.
- **Rol Repartidor** (23/12/2026): acceso solo a los repartos del día, con cobro del saldo y sesión de 3 horas. Decisión 0014.
- **Ruta del domingo ampliada** (23/12/2026): lista de compra en Excel y por WhatsApp, orden automático de paradas con ajuste manual, entregas por distrito y resumen en vivo para Administración. Decisiones 0016 y 0017.
- **Checklist de armado** (23/12/2026): menú propio con verificación del contenido, avisos de datos y cantidades. Decisión 0018.

## Para salir a la venta general
Despliegue en Vercel, configuración del Dashboard de Supabase (Auth, Google, SMTP, TOTP), primera administradora,
datos reales (marca, WhatsApp, RUC, fotos y precios) y prueba de carga básica. Ver `docs/operations/despliegue.md`.

## Qué NO se implementó y por qué
Pagos en línea y tarjetas almacenadas, WhatsApp Business API, ruteo con mapas y ubicación exacta, foto de entrega, facturación
electrónica/SUNAT, app nativa, notificaciones push, microservicios y analítica avanzada. Están fuera del alcance acordado
o no se justifican con el volumen inicial; el detalle, la alternativa usada en el MVP y la hoja de ruta V2 están en
`docs/operations/recomendaciones-v2.md`.
