# Variables de entorno

Plantilla: `.env.example`. Cada ambiente (Development, Preview, Production) tiene sus propios valores.

| Variable | Ámbito | Obligatoria | Descripción |
| --- | --- | --- | --- |
| `DATABASE_URL` | servidor | sí (sin ella: modo demo) | Conexión pooled a PostgreSQL (Supabase pooler, puerto 6543, `?pgbouncer=true`). |
| `DIRECT_URL` | CLI | sí | Conexión directa/sesión (puerto 5432) para migraciones, seed y `staff:grant`. |
| `NEXT_PUBLIC_SUPABASE_URL` | público | sí | URL del proyecto de Supabase. También alimenta la CSP y el dominio de imágenes. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | público | sí | Clave publicable (Auth desde el navegador). |
| `SUPABASE_SERVICE_ROLE_KEY` | servidor | para fotos | Clave secreta; solo la usa el servidor para subir fotos al bucket `productos`. |
| `CRON_SECRET` | servidor | en Vercel | Protege `/api/cron/pedidos-fijos`. |
| `ROUTE_ORIGIN_ADDRESS` | servidor | no | Dirección exacta desde donde sale el reparto. Vacía = "Jirón Diego de Almagro, Jesús María". No va en el código porque el repositorio es público. |
| `RESEND_API_KEY` | servidor | para correos | Sin ella los correos solo se registran en consola (desarrollo). |
| `EMAIL_FROM` | servidor | con Resend | Remitente verificado, p. ej. `Market <hola@market.pe>`. |
| `EMAIL_UNSUBSCRIBE_SECRET` | servidor | recomendado | Firma los enlaces de baja de correos. Sin él, la baja se ofrece respondiendo "BAJA" al correo. No cambiarlo una vez en uso. |
| `NEXT_PUBLIC_GA_ID` | público | no | ID de GA4 `G-XXXXXXXXXX`; vacío = sin analítica. |
| `NEXT_PUBLIC_SITE_URL` | público | sí | URL canónica (metadatos, enlaces de correo). |
| `NEXT_PUBLIC_BRAND_NAME` / `NEXT_PUBLIC_BRAND_TAGLINE` | público | no | Marca (provisional: Market). |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | público | sí | WhatsApp del negocio, formato internacional sin "+". |
| `NEXT_PUBLIC_CONTACT_EMAIL` | público | sí | Correo de contacto. |
| `NEXT_PUBLIC_LEGAL_NAME` / `_RUC` / `_ADDRESS` | público | sí | Datos del proveedor para el Libro de Reclamaciones. |
| `STATIC_EXPORT` / `NEXT_PUBLIC_BASE_PATH` | build | no | Solo para la vista previa estática de GitHub Pages. |
| `PW_CHROMIUM_PATH` / `E2E_PORT` | pruebas | no | Ruta de Chromium y puerto para Playwright. |

Nunca exponer claves secretas con prefijo `NEXT_PUBLIC_`. `.env` está en `.gitignore`.
