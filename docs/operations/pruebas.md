# Pruebas

| Nivel | Herramienta | Dónde | Cuándo corre |
|---|---|---|---|
| Unitarias (reglas de negocio) | Vitest | `src/domain/__tests__` | `npm test`, CI `verify` |
| Tipos y rutas | `next typegen` + `tsc` | todo `src` | `npm run typecheck`, CI `verify` |
| Estilo y errores comunes | ESLint | todo | `npm run lint`, CI `verify` |
| Build de producción | `next build` | todo | CI `verify` |
| E2E (recorridos prioritarios) | Playwright 1.66 | `e2e/` | `npm run test:e2e`, CI `e2e` |

## Recorridos E2E (`e2e/journeys.spec.ts`)
1. **Cliente**: agrega productos hasta superar el mínimo → ingresa → entrega → resumen → acepta términos → pedido registrado con código `P+YYMMDD-XXX` → enlace de WhatsApp con el código.
2. **Operación**: ingresa al panel como OPERADOR → abre ese pedido → confirma el adelanto (referencia Yape) → lo pasa a "En preparación". En **Checklist de armado**, verifica los productos y marca el pedido. En **Ruta**, comprueba el orden automático, mueve una parada, vuelve al automático, revisa el mensaje de WhatsApp y descarga el Excel.
3. **Administración**: ingresa como ADMINISTRADORA → enrola el autenticador (TOTP calculado en la prueba) → cambia el precio de "Tomate italiano" → la tienda muestra el precio nuevo al instante → abre **Usuarios** desde el menú. En **Resumen**, una entrega completada aparece sin recargar.
4. **Cierre por inactividad**: con el reloj simulado, el panel avisa a los 8 minutos (con sonido), permite continuar y, al llegar a 10 sin actividad, cierra la sesión y pide ingresar.
5. **Reparto**: la administradora da el rol Repartidor desde Usuarios → esa cuenta solo abre Repartos (las demás rutas la devuelven ahí) → sale a entregar, cobra y entrega. Con el reloj simulado, su sesión avisa a las 2 h 58 min, se renueva y vence a las 3 horas.
6. **Contraseña**: en el registro, cada requisito se marca al cumplirse y no se envía el formulario si falta alguno.

`e2e/global-setup.ts` crea (o reutiliza) cuatro cuentas `e2e-*@market.test`, les asigna rol y borra los factores MFA de la
administradora de prueba en cada corrida. **Se niega a correr contra un Supabase que no sea local.**

## Correr en local
```bash
npx supabase start                    # Supabase local (Docker)
npx prisma migrate deploy && npx prisma db seed
npm run build
npm run test:e2e                      # levanta next start en :3100 si no está corriendo
```
`.env` debe apuntar a Supabase local (URL `http://127.0.0.1:54321`, claves de `npx supabase status`, base en el puerto 54322).
Si el Chromium de Playwright no está instalado: `npx playwright install chromium` (o `PW_CHROMIUM_PATH=<ruta>`).

## Agregar pruebas
- Reglas nuevas de dinero, fechas o estados → prueba unitaria en `src/domain/__tests__` primero.
- Flujos nuevos críticos → un `test()` en `e2e/` con selectores por rol y texto visible (no por clases CSS).
