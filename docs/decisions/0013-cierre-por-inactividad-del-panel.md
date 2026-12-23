# 0013 · Cierre por inactividad del panel

- **Fecha:** 23/12/2026
- **Contexto:** la sesión del panel no tenía límite. Supabase Auth mantiene la sesión abierta de forma indefinida por omisión (el token de acceso se renueva solo) y los límites de duración e inactividad solo existen desde el plan Pro; el proyecto está en el plan gratuito. Un equipo desatendido dejaba a la vista pagos y datos personales.
- **Opciones:**
  1. *Inactivity timeout* de Supabase: requiere plan Pro, se aplica también a los clientes de la tienda y no avisa.
  2. Control en el panel: cuenta la inactividad en el navegador, avisa y cierra la sesión.
  3. Marca de actividad validada en el servidor en cada petición.
- **Decisión:** opción 2. Cierre a los **10 minutos** sin actividad y aviso **2 minutos** antes, con sonido (tiempo elegido por Elizabeth), para Operación y Administración. Los tiempos están en `src/domain/panel-session.ts` y el diálogo en `src/components/panel/session-guard.tsx`.
- **Justificación:** cubre el riesgo real (equipo desatendido) sin costo y sin afectar la tienda. La opción 3 agrega escrituras en cada petición y puede dejar fuera a alguien con la hora del equipo mal configurada.
- **Impacto:**
  - El rol Repartidor tiene otra regla: 3 horas desde el ingreso (decisión 0014).
  - Cuenta como actividad mover o pulsar el mouse, tocar la pantalla, usar la rueda o el teclado, en cualquier pestaña del panel. Con el aviso abierto hay que elegir: "Continuar" (renueva la sesión) o "Cerrar sesión ahora".
  - El sonido (`src/lib/chime.ts`) se repite cada 30 segundos mientras el aviso está abierto. Los navegadores bloquean el audio hasta el primer clic o tecla en la página; en ese caso el aviso se muestra igual, sin sonido. Con la pestaña en segundo plano, el navegador puede retrasar el aviso hasta un minuto.
  - Si el equipo se suspende o se cierra el navegador más de 10 minutos, la sesión se cierra al volver a abrir el panel. La pantalla puede verse un instante antes del cierre.
  - El cierre es solo en ese navegador. Tienda y panel comparten la cuenta: también se sale de la tienda en ese navegador. Navegar en la tienda no cuenta como actividad del panel ni muestra el aviso.
  - Es un control del navegador, no del servidor: no invalida una sesión copiada a otro equipo. Si se contrata el plan Pro, conviene sumar el límite de Supabase (Authentication → Sessions).
