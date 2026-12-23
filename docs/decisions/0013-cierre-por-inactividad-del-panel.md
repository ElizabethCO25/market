# 0013 · Cierre por inactividad del panel

- **Fecha:** 23/12/2026
- **Contexto:** la sesión del panel no tenía límite. Supabase Auth mantiene la sesión abierta de forma indefinida por omisión (el token de acceso se renueva solo) y los límites de duración e inactividad solo existen desde el plan Pro; el proyecto está en el plan gratuito. Un equipo desatendido dejaba a la vista pagos y datos personales.
- **Opciones:**
  1. *Inactivity timeout* de Supabase: requiere plan Pro, se aplica también a los clientes de la tienda y no avisa.
  2. Control en el panel: cuenta la inactividad en el navegador, avisa y cierra la sesión.
  3. Marca de actividad validada en el servidor en cada petición.
- **Decisión:** opción 2. Cierre a los **30 minutos** sin actividad y aviso **2 minutos** antes, para Operación y Administración. Los tiempos están en `src/domain/panel-session.ts` y el diálogo en `src/components/panel/session-guard.tsx`.
- **Justificación:** cubre el riesgo real (equipo desatendido) sin costo y sin afectar la tienda. La opción 3 agrega escrituras en cada petición y puede dejar fuera a alguien con la hora del equipo mal configurada.
- **Impacto:**
  - Cuenta como actividad mover o pulsar el mouse, tocar la pantalla, usar la rueda o el teclado, en cualquier pestaña del panel. Con el aviso abierto hay que elegir: "Seguir en el panel" (renueva la sesión) o "Cerrar sesión ahora".
  - Si el equipo se suspende o se cierra el navegador más de 30 minutos, la sesión se cierra al volver a abrir el panel. La pantalla puede verse un instante antes del cierre.
  - El cierre es solo en ese navegador. Tienda y panel comparten la cuenta: también se sale de la tienda en ese navegador. Navegar en la tienda no cuenta como actividad del panel ni muestra el aviso.
  - Es un control del navegador, no del servidor: no invalida una sesión copiada a otro equipo. Si se contrata el plan Pro, conviene sumar el límite de Supabase (Authentication → Sessions).
