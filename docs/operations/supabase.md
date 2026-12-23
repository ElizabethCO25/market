# Supabase: proyecto y configuración

- Proyecto: **market** · región `sa-east-1` (São Paulo, la más cercana a Lima)
- URL de API: `https://cwngoyamgsxstytawwel.supabase.co`
- Tablas, RLS, reglas de negocio y datos demo del catálogo: aplicados (migraciones `prisma/migrations/*`, registradas en `_prisma_migrations` para que `prisma migrate deploy` continúe desde ahí).

## Variables (Vercel y `.env` local)

| Variable | Dónde se obtiene | Visibilidad |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL de arriba | pública |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Dashboard → Project Settings → API Keys (publishable) | pública |
| `DATABASE_URL` | Dashboard → Connect → *Transaction pooler* (puerto 6543) + `?pgbouncer=true` | **solo servidor** |
| `DIRECT_URL` | Dashboard → Connect → *Session pooler* (puerto 5432) | **solo servidor** |
| `SUPABASE_SERVICE_ROLE_KEY` | Dashboard → Project Settings → API Keys (secret). Solo para subir fotos | **solo servidor** |

## Pasos pendientes en el Dashboard (no se pueden hacer desde el repositorio)

1. **Authentication → URL Configuration**: *Site URL* = dominio de la app; *Redirect URLs* = `https://<dominio>/auth/callback` y `http://localhost:3000/auth/callback`.
2. **Authentication → Sign In / Providers → Email**: confirmar correo activado; longitud mínima de contraseña 8 y *Password requirements* = **Lowercase, uppercase letters and digits**. Deben coincidir con `src/domain/password.ts`, que alimenta la lista en vivo del registro y la recuperación.
3. **Authentication → Sign In / Providers → Google**: activar con *Client ID* y *Secret* de Google Cloud (OAuth, origen autorizado = dominio; redirect = `https://cwngoyamgsxstytawwel.supabase.co/auth/v1/callback`).
4. **Authentication → Emails → Templates**: copiar `supabase/templates/recovery.html` (código de 6 dígitos) y `confirmation.html`. Para envíos reales, configurar SMTP propio (el de Supabase tiene un límite muy bajo).

5. **Authentication → Multi-Factor**: activar **TOTP** (obligatorio para el rol ADMINISTRADORA del panel).

## Storage

Bucket público `productos` (2 MB, JPEG/PNG/WebP) creado por la migración `20261217220500_storage_productos`. Sin
políticas de escritura: solo el servidor sube con la clave secreta.

## Migraciones aplicadas en remoto

`init`, `bloque2_pedido_fijo_reclamos`, `rls`, `reglas_negocio`, `bloque3_ruta`, `storage_productos`
(registradas en `_prisma_migrations`). Las siguientes se aplican con `prisma migrate deploy` (ver `despliegue.md`).

`20261223180000_rol_repartidor` (agrega `REPARTIDOR` al enum `Role`): aplicada en remoto el 23/12/2026 y registrada en `_prisma_migrations`.

Desarrollo local: `npx supabase start` replica esta configuración (`supabase/config.jsonc`).
