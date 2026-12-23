# Checklist de seguridad

Estado al 17/12/2026. ✓ = implementado y verificado en código · ☐ = pendiente de configuración o decisión.

## Identidad y acceso
- ✓ Supabase Auth con sesión en cookies httpOnly (`@supabase/ssr`); contraseñas de 8 caracteres o más con mayúscula, minúscula y número (`src/domain/password.ts`).
- ☐ Exigir los mismos requisitos en el Dashboard de Supabase (*Password requirements*, ver `supabase.md`).
- ✓ Roles en `perfiles.rol`, leídos siempre en el servidor; el navegador nunca decide permisos.
- ✓ Panel con ingreso separado y MFA TOTP obligatorio para ADMINISTRADORA (`aal2`).
- ✓ El panel cierra la sesión tras 10 min sin actividad, con aviso previo (control del navegador, decisión 0013). Reparto: 3 horas desde el ingreso.
- ✓ Rol Repartidor con acceso mínimo: solo repartos del día, sin datos de contacto tras la entrega (decisión 0014).
- ✓ Cada acción del panel revalida sesión, rol, nivel MFA y límite de uso (`adminRun`).
- ✓ No se puede quitar a la última administradora ni auto-revocarse.
- ☐ Activar TOTP en el Supabase remoto (*Authentication → Multi-Factor*).
- ☐ Activar protección contra contraseñas filtradas y CAPTCHA en Supabase Auth (recomendado antes de la venta general).

## Datos
- ✓ RLS activada en todas las tablas públicas: por la API de Supabase solo se lee el catálogo, comunicados y textos legales, y cada cliente solo sus propios datos; nadie escribe por esa vía. La app lee y escribe con Prisma desde el servidor.
- ✓ Totales, precios, delivery, adelanto y estados se calculan y validan en el servidor y con restricciones en la base.
- ✓ Entradas validadas con zod; operaciones de estado con bloqueo optimista.
- ✓ Correos enmascarados en los registros del servidor; sin datos personales en URLs ni en GA4.
- ✓ Exportación CSV solo para administración y auditada.
- ✓ Solicitud de eliminación de datos desde Mi perfil.
- ☐ Definir quién atiende las solicitudes de eliminación y en qué plazo (Ley 29733).

## Secretos
- ✓ `.env` fuera del repositorio; `.env.example` sin valores reales.
- ✓ `SUPABASE_SERVICE_ROLE_KEY` solo en servidor (`server-only`), usada únicamente para subir fotos.
- ✓ Cron protegido con `CRON_SECRET`.
- ☐ Guardar los secretos de producción en un gestor de contraseñas y rotarlos si alguien deja el equipo.

## Aplicación web
- ✓ CSP restrictiva, HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP (decisión 0010).
- ✓ Server Actions de Next.js con verificación de origen (protección CSRF incorporada).
- ✓ Límites de uso: pedidos 5/min, incidencias 5/10 min, invitaciones, reclamos 3/10 min por IP, panel 120/min.
- ✓ Panel con `noindex`; el service worker nunca guarda en caché panel, API ni páginas con datos personales.
- ✓ Subida de fotos: tipo (JPEG/PNG/WebP) y tamaño (2 MB) validados en servidor y en el bucket.
- ☐ Límites de uso distribuidos (Upstash/Vercel KV) y Vercel Firewall si aparece tráfico abusivo.

## Operación
- ✓ Auditoría de toda acción del panel con antes/después.
- ✓ Dependencias con versiones fijadas y `npm ci` en CI.
- ☐ Activar Dependabot / alertas de seguridad de GitHub.
- ☐ Revisar *Supabase → Advisors → Security* después de cada migración (hoy solo avisos informativos de "RLS sin políticas", que es intencional).
