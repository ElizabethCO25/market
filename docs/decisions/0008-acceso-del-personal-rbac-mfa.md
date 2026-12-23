# 0008 · Acceso del personal: roles y MFA

- **Fecha:** 17/12/2026
- **Actualización (23/12/2026):** la decisión 0014 agrega el rol `REPARTIDOR` y la 0013 el cierre automático de la sesión.
- **Contexto:** el panel interno maneja pagos, precios, datos personales y reclamos. El alcance pide "login de personal con MFA" y separar operación de administración. Clientes y personal comparten Supabase Auth.
- **Opciones:**
  1. Un segundo proveedor de identidad solo para el personal.
  2. Mismo Supabase Auth con rol en `perfiles.rol` y MFA TOTP de Supabase.
  3. Contraseña compartida del panel.
- **Decisión:** opción 2. Roles `CLIENTE`, `OPERADOR` y `ADMINISTRADORA` en `perfiles.rol`. MFA TOTP (app autenticadora) **obligatorio para ADMINISTRADORA** (sesión `aal2`) y opcional para OPERADOR. El panel vive en `/panel` con su propio ingreso (`/panel/ingresar`): contraseña → enrolamiento con QR la primera vez → código de 6 dígitos.
- **Justificación:** un solo sistema de cuentas, sin costo extra; el rol se lee siempre en el servidor (`src/server/staff.ts`) y cada acción del panel pasa por `adminRun(rolMinimo, …)`, que vuelve a validar sesión, rol y nivel MFA. La operadora del domingo no queda bloqueada si pierde el celular; la administradora sí exige segundo factor porque puede cambiar reglas y personal.
- **Impacto:**
  - La primera administradora se crea con `npm run staff:grant -- correo ADMINISTRADORA` (la persona primero se registra en la tienda). Las siguientes se gestionan en Panel → Usuarios.
  - No se puede revocar a la última administradora ni revocarse a sí misma.
  - En Supabase (remoto) hay que activar **Authentication → MFA → TOTP** (pendiente de Elizabeth). En local ya está en `supabase/config.jsonc`.
  - Toda acción queda en `auditoria` con persona, antes y después.
