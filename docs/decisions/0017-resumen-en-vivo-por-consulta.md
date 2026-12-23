# 0017 · Resumen de entregas en vivo por consulta periódica

- **Fecha:** 23/12/2026
- **Contexto:** Administración necesita ver los pedidos programados y los completados mientras avanza el reparto, sin recargar la página.
- **Opciones:**
  1. Supabase Realtime sobre la tabla `pedidos`: avisa al instante, pero exige publicar la tabla y crear políticas RLS que abran pedidos de clientes al navegador del personal.
  2. Consultar las cifras al servidor cada pocos segundos.
- **Decisión:** opción 2. `/panel/resumen` consulta `/panel/resumen/datos` cada 5 segundos.
- **Justificación:** el retraso máximo de unos 5 segundos no cambia ninguna decisión del reparto. La respuesta solo lleva cantidades, sin datos personales, y pasa por el mismo control de rol y MFA del panel.
- **Impacto:**
  - La consulta se detiene con la pestaña oculta y se retoma al volver. Si falla, la pantalla lo avisa y muestra la hora de los últimos datos.
  - Muestra la fecha de reparto vigente (decisión 0014). Las entregas pasadas se ven en Reportes.
  - **Programado** = con adelanto confirmado o más avanzado. **Completado** = Entregado. Los pedidos sin adelanto se informan aparte y los cancelados no cuentan.
  - Consultar no cuenta como actividad: el panel sigue cerrando la sesión a los 10 minutos sin uso (decisión 0013), también con el resumen abierto.
