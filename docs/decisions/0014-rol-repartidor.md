# 0014 · Rol Repartidor

- **Fecha:** 23/12/2026
- **Contexto:** con el cierre a los 10 minutos (decisión 0013), quien reparte tendría que ingresar varias veces durante la ruta. Además, usar el rol Operación para repartir da acceso a precios, pagos y todos los pedidos, más de lo necesario. Elizabeth pidió un perfil Repartidor con acceso solo a los repartos y sesión de 3 horas.
- **Opciones:**
  1. Alargar la sesión de Operación los domingos.
  2. Un enlace de reparto sin cuenta.
  3. Un rol nuevo, por debajo de Operación, con su propia pantalla.
- **Decisión:** opción 3. Rol `REPARTIDOR` en `perfiles.rol` y pantalla `/panel/repartos`, la única que puede abrir. Los roles son jerárquicos: `REPARTIDOR` < `OPERADOR` < `ADMINISTRADORA` (`src/domain/staff-role.ts`).
- **Alcance del rol:**

  | Puede | No puede |
  |---|---|
  | Ver los repartos de la fecha vigente en el orden de la ruta | Ver pedidos de otras fechas, sin preparar o cancelados |
  | Ver nombre, dirección, referencia y teléfono hasta entregar | Ver esos datos de contacto después de la entrega |
  | Ver el saldo por cobrar y la cantidad de productos | Ver el correo, el historial, el detalle del pedido o la nota del cliente |
  | Pasar un pedido de "En preparación" a "En ruta" | Confirmar adelantos, cancelar o cambiar el orden de la ruta |
  | Registrar el cobro del saldo completo y marcar "Entregado" | Cambiar montos, registrar devoluciones o ajustar el total final |
  | | Abrir productos, incidencias, reclamos, usuarios, reportes, configuración o auditoría |

- **Sesión:** vence a las **3 horas** desde el ingreso, aunque se use, con aviso y sonido 2 minutos antes. "Continuar" la renueva por otras 3 horas, para no cortar una entrega en curso. Usa el mismo control del navegador que la decisión 0013, con las mismas limitaciones.
- **Justificación:** es el mínimo dato personal necesario para repartir (Ley 29733) y reutiliza el ingreso, la auditoría y los permisos existentes. Cobrar y entregar es una sola operación para que no quede una entrega sin su cobro ni un cobro doble.
- **Impacto:**
  - Migración `20261223180000_rol_repartidor`: agrega un valor al enum `Role`. Es aditiva, pero PostgreSQL no permite quitar un valor de un enum sin recrearlo. **Debe aplicarse antes de publicar este código:** sin ella no se puede asignar el rol.
  - La fecha de reparto es hoy si es día de entrega; si no, el siguiente. No usa la "próxima entrega" del resto del panel, que tras el cierre del viernes ya apunta a la semana siguiente.
  - Todas las personas con este rol ven todas las paradas: no hay asignación de pedidos por repartidor.
  - MFA opcional, como en Operación.
  - Si el cliente no paga o no está, el pedido sigue "En ruta" y lo resuelve Operación.
  - Nadie puede cambiar su propio rol desde Usuarios, para que la única administradora no pierda el acceso.
