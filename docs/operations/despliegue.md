# Guía de despliegue (Vercel + Supabase)

Ambientes: **Production** (rama `main`), **Preview** (cada PR y `develop`) y **Development** (local). Cada uno con sus
propias variables. Región de funciones: `gru1` (São Paulo), junto a la base de Supabase en `sa-east-1`.

## 1. Primera vez

1. **Supabase (Dashboard del proyecto `market`)**
   1. *Authentication → URL Configuration*: Site URL = dominio final; Redirect URLs = `https://<dominio>/auth/callback`, `https://*-<equipo>.vercel.app/auth/callback` (previews) y `http://localhost:3000/auth/callback`.
   2. *Authentication → Sign In / Providers*: correo (mínimo 8 caracteres, con mayúscula, minúscula y número) y Google (ver `supabase.md`).
   3. *Authentication → Multi-Factor*: activar **TOTP** (obligatorio para administración).
   4. *Authentication → Emails*: plantillas de `supabase/templates/` y SMTP propio (Resend recomendado).
   5. *Project Settings → Database*: anotar la contraseña de la base (o restablecerla) para armar `DATABASE_URL` y `DIRECT_URL`.
2. **Vercel**
   1. *Add New → Project → Import Git Repository* `elizabethco25/market` (requiere la app de GitHub de Vercel con acceso al repo).
   2. Framework: Next.js (detectado). Build: `npm run build`. Install: `npm ci`. Node 22.
   3. *Settings → Git*: Production Branch = `main`.
   4. Cargar las variables de la tabla de abajo en Production y Preview.
   5. Desplegar. `vercel.json` ya fija la región y el cron de pedidos fijos.
3. **Primera administradora**: registrarse en la tienda con el correo que usará, luego desde una terminal con `DIRECT_URL` de producción:
   `npm run staff:grant -- correo@dominio.pe ADMINISTRADORA`. Al entrar en `/panel/ingresar` el sistema pedirá enrolar el autenticador.
4. **Dominio**: *Vercel → Settings → Domains*; actualizar `NEXT_PUBLIC_SITE_URL` y las URLs de Auth de Supabase.
   Pendiente para el lanzamiento junto con la verificación de Google OAuth: ver `pendientes-de-lanzamiento.md`.

## 2. Variables

| Variable | Production / Preview | Nota |
|---|---|---|
| `DATABASE_URL` | Transaction pooler (6543) `?pgbouncer=true&connection_limit=1` | solo servidor |
| `DIRECT_URL` | Session pooler (5432) | migraciones |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://cwngoyamgsxstytawwel.supabase.co` | pública |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | publishable key | pública |
| `SUPABASE_SERVICE_ROLE_KEY` | secret key | **solo servidor** (fotos) |
| `CRON_SECRET` | cadena aleatoria de 32+ caracteres | cron pedidos fijos |
| `RESEND_API_KEY` / `EMAIL_FROM` | clave de Resend y remitente verificado | correos |
| `NEXT_PUBLIC_GA_ID` | `G-XXXXXXXXXX` | opcional |
| `NEXT_PUBLIC_SITE_URL` | dominio final | |
| `NEXT_PUBLIC_BRAND_*`, `NEXT_PUBLIC_WHATSAPP_NUMBER`, `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_LEGAL_*` | datos reales | reemplazan los demo |

Detalle completo en `variables-de-entorno.md`. Nunca poner secretos con prefijo `NEXT_PUBLIC_`.

## 3. Migraciones

Las migraciones viven en `prisma/migrations`. Antes de fusionar a `main` un cambio de esquema:

```bash
DIRECT_URL="<session pooler de producción>" npx prisma migrate deploy
```

Reglas: solo migraciones aditivas o con plan de vuelta atrás; nunca `migrate dev` ni `db push` contra producción;
respaldo (`backups-y-recuperacion.md`) antes de migraciones destructivas.

## 4. Cada entrega

1. PR a `develop` con CI en verde (`verify` + `e2e`). Revisar la Preview de Vercel.
2. PR `develop → main`. Aplicar migraciones si las hay. Fusionar: Vercel despliega Production.
3. Humo en producción (5 min): catálogo carga, ingreso, carrito → resumen, `/panel/ingresar`, `/manifest.webmanifest`.
4. Vuelta atrás: *Vercel → Deployments → (anterior) → Promote to Production*. Si hubo migración, aplicar la reversa preparada.

## 5. Cron de pedidos fijos

`vercel.json`: `5 5 * * 6` (UTC) = sábado 00:05 hora de Lima. En el plan Hobby Vercel lo ejecuta dentro de esa hora
(00:05–01:04). Probar a mano: `curl -H "Authorization: Bearer $CRON_SECRET" https://<dominio>/api/cron/pedidos-fijos`.
Si cambia el día de cierre en Configuración, ajustar también este horario.

## 6. Vista previa estática (GitHub Pages)

Solo para mostrar la tienda en modo demo, sin servidor: `npm run preview:static` y publicar `out/` en la rama `gh-pages`
(ver decisión 0007). El panel y los pedidos no funcionan ahí.
