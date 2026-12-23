# Arquitectura

Monolito modular en Next.js 16 (App Router, Cache Components) desplegado en Vercel (`gru1`), con PostgreSQL, Auth y
Storage de Supabase (`sa-east-1`) y Prisma como capa de acceso a datos. Dos aplicaciones en un mismo despliegue:
la **tienda** (clientes) y el **panel** (`/panel`, personal).

```
Navegador ──► Next.js (Vercel)
               ├─ Server Components (lecturas con "use cache")
               ├─ Server Actions (escrituras; validan sesión, rol, zod y límites)
               ├─ Route Handlers: /auth/callback, /api/cron/pedidos-fijos, /panel/exportar
               └─ proxy.ts (refresca la sesión de Supabase en cookies)
                    │
                    ├─► Supabase Postgres (Prisma, pooler 6543)   datos de negocio
                    ├─► Supabase Auth (cookies, TOTP)              cuentas y MFA
                    ├─► Supabase Storage (bucket productos)        fotos
                    └─► Resend                                     correos
Vercel Cron (sábado 00:05 Lima) ──► /api/cron/pedidos-fijos
```

## Capas y carpetas

| Capa | Carpeta | Contenido |
| --- | --- | --- |
| Rutas | `src/app/(store)`, `src/app/(auth)`, `src/app/panel` | Páginas y layouts. Sin reglas críticas. `panel/(app)` agrupa las pantallas con sesión de personal. |
| Componentes | `src/components/*` | `ui` (shadcn), `catalog`, `cart`, `checkout`, `orders`, `account`, `layout`, `panel`, `pwa`, `analytics`. |
| Estado cliente | `src/stores` | Zustand: carrito (persistido), checkout, preferencias (distrito, bienvenida, menú) y UI efímera. |
| Puerta de datos del cliente | `src/features/gateway` | Misma interfaz con dos implementaciones: `remote` (Server Actions) y `demo` (localStorage, vista previa estática). |
| Aplicación | `src/server` | `server-only`. Lecturas (`catalog`, `settings`, `viewer`, `staff`, `admin/*`) y acciones (`actions/*`). |
| Dominio | `src/domain` | Reglas puras y probadas: dinero, cantidades, totales, cierre, código, estados, referidos, reclamos, importación de precios. |
| Infraestructura | `src/server/db.ts`, `src/lib/supabase`, `src/server/email.ts`, `prisma/` | Prisma + `pg`, clientes de Supabase (navegador, servidor, admin), correo. |
| Configuración | `src/config/brand.ts`, `.env` | Marca, contacto y datos legales por entorno. |

**Regla no negociable:** totales, delivery, adelanto, estados permitidos y snapshot de precios se calculan en el servidor.
El cliente solo previsualiza con las mismas funciones de `src/domain`.

## Seguridad y permisos

- **Clientes:** `requireProfile()` en cada acción; todo se filtra por el `perfil_id` de la sesión.
- **Personal:** `getStaffSession()` (`src/server/staff.ts`) devuelve el paso (`login`, `forbidden`, `mfa-enroll`, `mfa-verify`, `ready`).
  Las páginas usan `requireStaffPage()`; las acciones usan `adminRun(rolMinimo, fn)` (`src/server/admin/run.ts`), que
  revalida rol y MFA (roles jerárquicos en `src/domain/staff-role.ts`: Repartidor < Operación < Administración), aplica límite de 120 acciones/min y convierte errores en mensajes claros. `audit()` escribe en `auditoria`.
- **Base:** RLS en todas las tablas; restricciones CHECK para reglas de dinero y formato.
- **Web:** CSP y cabeceras en `next.config.ts` (decisión 0010).
- Detalle: `docs/operations/checklist-seguridad.md` y decisión 0008.

## Datos

- Montos en **céntimos enteros** (`Int`). Fechas en UTC; la UI muestra hora de Lima (UTC−5 fijo). Fechas de entrega como `DATE`.
- Tablas en español (`@@map`): `perfiles`, `direcciones`, `categorias`, `productos`, `precios_diarios`,
  `importaciones_precios`, `pedidos`, `lineas_de_pedido`, `eventos_pedido`, `pagos`, `pedidos_fijos`,
  `items_pedido_fijo`, `invitaciones`, `saldos`, `incidencias`, `reclamos`, `auditoria`, `configuracion`,
  `documentos_legales`, `comunicados`, `contadores_pedido`.
- `lineas_de_pedido` guarda el snapshot del producto y precio al crear el pedido.
- `pedidos.clave_idempotencia` es única (pedidos del cliente y `fijo:{id}:{fecha}` para los generados).
- `pedidos.orden_ruta` y `armado_en` sostienen la ruta del domingo. `orden_ruta` vacío = orden automático (`src/domain/route-plan.ts`, decisión 0016); Ruta y Repartos ordenan con `sortRoute` (`src/server/admin/route.ts`).
- El resumen en vivo (`/panel/resumen`) consulta `/panel/resumen/datos` cada 5 s y solo recibe cantidades (decisión 0017).
- `contadores_pedido` asigna el correlativo diario del código `P+YYMMDD-XXX` de forma atómica.
- `saldos` es un libro mayor (referidos, incidencias, uso en pedidos, devoluciones); el saldo es la suma.
- `eventos_pedido` es la línea de tiempo visible al cliente; `auditoria` es el registro interno con antes/después.
- `configuracion`: clave `store` (reglas editables) y claves `compra:{fecha}` (notas de la lista de compra).

## Conexiones

- `DATABASE_URL`: conexión pooled (Supabase pooler, puerto 6543) para la app.
- `DIRECT_URL`: conexión directa para migraciones y scripts (`prisma.config.ts`, `staff:grant`, E2E).

## Caché

- `getCatalog()` y `getStoreSettings()` usan `"use cache"` con `cacheLife("minutes")` y etiquetas `catalog` y `settings`.
- Las acciones del panel invalidan con `updateTag()` (precios, productos, importaciones, configuración) y refrescan la vista con `refresh()`.
- Datos personales y del panel nunca se guardan en caché compartida: se leen por petición dentro de `<Suspense>`.
- Un precio del catálogo nunca se toma como confirmado: el servidor recalcula al registrar el pedido.

## Carrito

Persistido en `localStorage` (`market-cart`), sobrevive a recargas, errores y sesión caducada. Guarda el precio al agregar
para avisar cambios de precio; los productos agotados se muestran pero no suman.

## Procesos en segundo plano

- **Pedidos fijos:** Vercel Cron → `/api/cron/pedidos-fijos` → `generateStandingOrders()` (`src/server/admin/standing.ts`), idempotente (decisión 0009).
- **Correo:** `sendEmail()` usa Resend si hay clave; si no, registra en consola con el destinatario enmascarado.

## PWA

`src/app/manifest.ts`, íconos en `public/brand/`, `public/sw.js` registrado en producción por
`src/components/pwa/register-sw.tsx`, respaldo `/offline` (decisión 0012).

## Pruebas

Unitarias en `src/domain/__tests__` (Vitest) y E2E en `e2e/` (Playwright). Ver `docs/operations/pruebas.md`.

## UI

shadcn/ui (Radix) con tokens de la guía de estilos en `src/app/globals.css`; tipografías Cormorant Garamond (títulos)
y Montserrat (cuerpo) con `next/font`; íconos Lucide; `prefers-reduced-motion` respetado; áreas táctiles ≥ 44 px.
El panel reutiliza los mismos tokens con componentes propios en `src/components/panel`.

## Cómo agregar una funcionalidad (guía para nuevos equipos)

1. Regla de negocio nueva → función pura + prueba en `src/domain`.
2. Cambio de datos → `prisma/schema.prisma` + migración SQL en `prisma/migrations` (aditiva) + RLS si es tabla nueva.
3. Lectura → función en `src/server` (con `"use cache"` y etiqueta solo si no tiene datos personales).
4. Escritura → Server Action en `src/server/actions` con zod, `requireProfile()` o `adminRun()`, y `audit()` si es del panel.
5. UI → ruta en `src/app` y componentes en `src/components`; textos en español peruano.
6. Registrar la decisión en `docs/decisions/` si cambia arquitectura, seguridad o alcance, y actualizar `docs/features.md`.
