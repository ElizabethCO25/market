# Stack tecnológico (versiones fijadas)

Fijado el 17/12/2026. No actualizar majors sin una decisión registrada en `docs/decisions/`.

| Capa | Paquete | Versión |
| --- | --- | --- |
| Runtime | Node.js | ≥ 22.12 (CI usa 22) |
| Framework | next | 16.5.3 (Active LTS; ver decisión 0001) |
| UI | react / react-dom | 19.3.1 |
| Lenguaje | typescript | 5.9.3 (strict) |
| Estilos | tailwindcss | 4.3.3 |
| Componentes | shadcn/ui (estilo new-york, Radix) | componentes copiados al repo; radix-ui 1.9.0 |
| Utilidades UI | class-variance-authority / clsx / tailwind-merge / tw-animate-css | 0.7.x / 2.1.1 / 3.7.3 / 1.5.0 |
| Íconos | lucide-react | 1.94.0 |
| Toasts | sonner | ver package-lock |
| Estado cliente | zustand | 5.1.0 (carrito persistido en localStorage) |
| Validación | zod | 4.6.7 |
| ORM | prisma / @prisma/client / @prisma/adapter-pg | 7.10.1 |
| Driver | pg | 8.23.1 |
| Tests unitarios | vitest | 5.1.2 |
| E2E | @playwright/test | 1.66.0 |
| Auth / Storage | @supabase/ssr / @supabase/supabase-js | 0.12.7 / 2.120.1 |
| Supabase local | supabase (CLI) | 3.7.0 |
| Estado servidor (cliente) | @tanstack/react-query | 5.108.8 |
| PDF (Libro de Reclamaciones) | pdf-lib | 1.17.1 |
| Excel (lista de compra) | write-excel-file | 4.1.23 |
| Correo | Resend (API HTTP, sin SDK) | — |
| Deploy | Vercel (región `gru1`, Cron) | — |
| Base de datos | Supabase PostgreSQL (`sa-east-1`) | 17 |
| Analítica | Google Analytics 4 | eventos tipados en `src/lib/analytics.ts`; script `next/script` si hay `NEXT_PUBLIC_GA_ID` |
| PWA | manifest de Next + service worker propio | `public/sw.js` |

Las versiones exactas de dependencias transitivas quedan en `package-lock.json` (se instala con `npm ci`).
