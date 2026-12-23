# Market

PWA de compra semanal de frutas, verduras y hierbas con entrega a domicilio en seis distritos de Lima
(Jesús María, San Isidro, Magdalena del Mar, Miraflores, Lince y San Borja), con panel interno para operar la semana.

> "Market" es un nombre provisional. La marca se configura con las variables `NEXT_PUBLIC_BRAND_*`.

El MVP **no cobra en línea**: el cliente arma su pedido, el servidor calcula el total, el pedido se registra
con un código `P+YYMMDD-XXX` y se continúa por WhatsApp para coordinar el adelanto del 50 %. El equipo confirma el
adelanto, compra, arma y entrega desde el panel (`/panel`).

Vista previa estática (modo demo, sin servidor): https://elizabethco25.github.io/Market/

## Requisitos

- Node.js 22.12 o superior
- Docker (para Supabase local) o un proyecto de Supabase

## Puesta en marcha local

```bash
cp .env.example .env               # completar con los valores de `npx supabase status`
npm install                        # también genera el cliente Prisma
npx supabase start                 # Auth, Postgres y Storage locales (Docker)
npx prisma migrate deploy          # aplica migraciones
npm run db:seed                    # catálogo demo, configuración y textos legales
npm run dev                        # http://localhost:3000
```

Para entrar al panel: crear una cuenta en `/registro` y luego `npm run staff:grant -- correo@dominio ADMINISTRADORA`.
Sin `DATABASE_URL` la tienda corre en modo demo de solo lectura (decisión 0007).

## Scripts

| Script | Uso |
| --- | --- |
| `npm run dev` / `build` / `start` | Desarrollo, build y servidor de producción |
| `npm run lint` | ESLint |
| `npm run typecheck` | Tipos de rutas + `tsc` |
| `npm test` | Pruebas unitarias (Vitest) |
| `npm run test:e2e` | Recorridos E2E (Playwright) contra Supabase local |
| `npm run db:migrate` / `db:deploy` / `db:seed` | Prisma |
| `npm run staff:grant -- <correo> <ROL>` | Dar rol REPARTIDOR / OPERADOR / ADMINISTRADORA / CLIENTE |
| `npm run preview:static` | Vista previa estática para GitHub Pages |

## Documentación

| Documento | Para qué |
|---|---|
| [SCOPE.md](SCOPE.md) | Alcance, bloques entregados y qué no se implementó |
| [docs/features.md](docs/features.md) | Funcionalidades por tipo de usuario y ruta |
| [docs/glosario.md](docs/glosario.md) | Términos del negocio y su nombre en el código |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Flujo de trabajo, convenciones de código y comentarios, migraciones |
| [CHANGELOG.md](CHANGELOG.md) | Registro de cambios por versión |
| [SECURITY.md](SECURITY.md) | Cómo reportar vulnerabilidades |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Capas, datos, seguridad, caché y estructura de carpetas |
| [TECH_STACK.md](TECH_STACK.md) | Versiones exactas |
| [docs/domain/reglas-de-negocio.md](docs/domain/reglas-de-negocio.md) | Reglas de negocio y permisos |
| [docs/decisions](docs/decisions) | Decisiones (fecha, contexto, opciones, decisión, justificación, impacto) |
| [docs/checkpoints](docs/checkpoints) | Checkpoint por bloque |
| [docs/design](docs/design) | Sistema de diseño |
| [docs/operations](docs/operations) | Despliegue, variables, Supabase, respaldos, seguridad, rendimiento, carga, pruebas, manual del panel, V2 |

## Ramas y calidad

`main` = producción · `develop` = integración · `feature/*` (o `claude/*`) = trabajo. Todo cambio entra por PR con
lint, typecheck, pruebas unitarias, build y E2E en verde (`.github/workflows/ci.yml`). Commits con Conventional Commits.
