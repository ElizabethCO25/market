# Reglas de negocio y seguridad de datos

Fuente de verdad: `src/domain/*` (código puro y probado) + restricciones en la base (`prisma/migrations/*_reglas_negocio`).
El servidor recalcula todo; el navegador solo muestra una vista previa.

## Configuración editable (tabla `configuracion`, clave `store`)

| Regla | Valor inicial | Dónde se aplica |
|---|---|---|
| Pedido mínimo (subtotal de productos) | S/ 49,00 (`minOrderCents: 4900`) | `buildOrderDraft` → rechaza `BELOW_MINIMUM` |
| Delivery en zona | S/ 7,90 bajo S/ 149,00; gratis desde S/ 149,00 | `deliveryFee` |
| Delivery fuera de zona | S/ 15,00 (demo) y cobertura confirmada por WhatsApp | `deliveryFee` |
| Adelanto | 50 % del total, redondeo half‑up al céntimo | `computeTotals` |
| Cierre semanal | viernes 24:00 (hora de Lima, UTC−5 fija) | `nextCutoff` |
| Entrega | domingo 08:00–12:00 | `deliveryDateForCutoff` |
| Distritos en zona | Jesús María, San Isidro, Magdalena del Mar, Miraflores, Lince, San Borja | `districts` |

Cambiar un valor = actualizar la fila `store` (panel de administración en el bloque 3). No requiere desplegar.

## Pedido

1. El cliente envía **solo productos y cantidades**; precios, promociones, delivery, saldo a favor, adelanto y fecha de entrega los calcula el servidor con los datos vigentes.
2. Cantidades válidas: por peso desde el mínimo y en incrementos del producto (máx. 20 kg por línea), por unidad de 1 a 50. Los productos `BOTH` aceptan peso o unidades (se convierte a peso estimado).
3. Productos agotados, retirados o cantidades inválidas bloquean el registro con un mensaje claro.
4. **Código** `P` + `YYMMDD` (fecha de Lima) + `-` + correlativo diario de 3+ dígitos (`P261220-001`). El correlativo sale de `contadores_pedido` con `INSERT … ON CONFLICT … RETURNING` dentro de una transacción serializable: no hay duplicados aunque dos pedidos lleguen a la vez.
5. **Idempotencia**: cada intento lleva una `clave_idempotencia` (UUID). Reintentos o doble clic devuelven el mismo pedido.
6. Se guarda una **foto** de cada línea (nombre, precio, precio regular, cantidad, peso estimado). Cambios posteriores de precio no alteran pedidos registrados.
7. Registrar el pedido **no cobra**: queda en `RECIBIDO` (“Recepcionado”) y se coordina el adelanto por WhatsApp. Abrir WhatsApp no cambia el estado.
8. Estados: `RECIBIDO → ADELANTO_CONFIRMADO → EN_PREPARACION → EN_CAMINO → ENTREGADO`; `CANCELADO` desde cualquier estado no final. El cliente solo puede cancelar en `RECIBIDO` y antes del cierre; el saldo a favor usado se devuelve.
9. La base exige: código con formato válido, montos ≥ 0, `total = subtotal + delivery − saldo aplicado` y `saldo = total − adelanto`.

## Saldo a favor y referidos

- Libro contable en `saldos`: abonos positivos, usos negativos ligados al pedido. Nunca se edita un saldo; se agrega un movimiento.
- Dos orígenes visibles: **incidencias** (incidencias, cancelaciones, ajustes) y **referidos**. Se consumen en ese orden y el cliente puede desmarcar cada uno en el resumen. El total nunca queda negativo.
- **Código de invitación** (único tipo de código): quien se registra con él recibe S/ 15,00 al instante; quien invitó recibe S/ 15,00 cuando la persona invitada registra su **primer pedido** (evita cuentas falsas para acumular saldo). Un código por cuenta; no se puede usar el propio.

## Reportar un problema, pedido fijo, reclamaciones

- Incidencias solo sobre pedidos propios no cancelados; tipo, productos afectados, descripción (mín. 10 caracteres) y solución preferida (crédito, reembolso o reposición). La resolución la registra el equipo.
- Pedido fijo: uno por cliente (índice único); pausar, saltar la próxima semana, confirmar lista o eliminar.
- Libro de Reclamaciones: sin registro, número de hoja `LR-AAAA-NNN`, plazo de respuesta registrado (`vence_en`), copia por correo y comprobante PDF.

## Seguridad

| Capa | Medida |
|---|---|
| Autenticación | Supabase Auth: correo + contraseña (8 caracteres o más, con mayúscula, minúscula y número; verificación de correo) y Google. Recuperación con código de 6 dígitos. Sesión en cookies `httpOnly` refrescadas por `src/proxy.ts`. |
| Autorización | Cada acción del servidor valida la sesión con `auth.getUser()` y filtra por `perfil_id` del usuario. Nunca se confía en ids enviados por el navegador. |
| Validación | `zod` en cliente y servidor (`src/features/schemas.ts`); el servidor siempre revalida. |
| Base de datos | **RLS activo en todas las tablas**. Sin políticas = nadie accede vía API pública. Lectura pública solo de catálogo, comunicados y textos legales; cada cliente solo puede leer sus propios datos. Las escrituras pasan exclusivamente por el servidor. |
| Claves | En el navegador solo la clave **publicable/anon**. La conexión a Postgres y la `service_role` viven solo en variables del servidor. |
| Abuso | Límite de frecuencia por usuario/IP en pedidos, incidencias, códigos y reclamos (`src/server/rate-limit.ts`). |
| Auditoría | `auditoria` registra creación de pedidos, solicitudes de eliminación de datos y **toda acción del panel** (persona, antes y después). |
| Personal | Roles `REPARTIDOR` / `OPERADOR` / `ADMINISTRADORA`, de menor a mayor alcance; MFA TOTP obligatorio para administración; cada acción revalida rol y MFA (`adminRun`). Ver decisiones 0008 y 0014. |
| Datos personales (Ley 29733) | Consentimiento registrado al crear la cuenta; solicitud de eliminación desde el perfil. |

## Panel interno (bloque 3)

| Acción | Rol mínimo | Regla |
|---|---|---|
| Ver repartos del día | Reparto | Solo pedidos `EN_PREPARACION`, `EN_CAMINO` o `ENTREGADO` de la fecha de reparto vigente. Tras la entrega se ocultan dirección y teléfono. |
| Salir a entregar | Reparto | De `EN_PREPARACION` a `EN_CAMINO`, solo en la fecha vigente. |
| Cobrar y entregar | Reparto | Registra un pago `SALDO` por el saldo completo, con el medio de pago, y pasa a `ENTREGADO` en la misma transacción. Si el saldo cambió, se rechaza. |
| Confirmar adelanto | Operación | Solo desde `RECIBIDO`; registra un pago `ADELANTO` con método y referencia; pasa a `ADELANTO_CONFIRMADO`. |
| Cambiar estado | Operación | Solo la transición siguiente permitida; bloqueo optimista (si otro lo cambió antes, se rechaza). Cancelar exige motivo y devuelve el saldo a favor usado. |
| Registrar saldo / devolución | Operación | Pagos `SALDO` o `DEVOLUCION`; montos > 0. |
| Total final tras pesar | Operación | Ajusta el total real; el saldo pendiente se recalcula. |
| Precios y productos | Operación | Cada cambio guarda historial (`precios_diarios`), auditoría e invalida la caché del catálogo. Pedidos ya registrados no cambian. |
| Carga masiva de precios | Operación | CSV validado antes de aplicar; todo o nada; máx. 500 filas; variaciones > 50 % se advierten. Reversión sin pisar cambios posteriores. |
| Lista de compra y ruta | Operación | Solo pedidos con adelanto confirmado o posteriores para la fecha elegida (por omisión, la fecha de reparto vigente). |
| Exportar o enviar la lista de compra | Operación | Siempre la lista completa, aunque haya filtros. La exportación a Excel queda auditada. No incluye datos de clientes. |
| Orden de la ruta | Operación | Automático: distritos por el recorrido más corto desde Jesús María y, dentro de cada uno, por calle y número; fuera de zona al final. El orden manual manda y los pedidos nuevos se suman junto a su distrito. Ver decisión 0016. |
| Marcar armado | Operación | Exige verificar todos los productos. Solo en `ADELANTO_CONFIRMADO` o `EN_PREPARACION`; lo que ya salió cuenta como armado. Los avisos de datos no bloquean. Ver decisión 0018. |
| Ver resumen en vivo | Administración | Fecha de reparto vigente. Programado = adelanto confirmado o posterior; completado = `ENTREGADO`. Ver decisión 0017. |
| Pausar pedido fijo | Operación | — |
| Generar pedidos fijos | Administración (y cron) | Idempotente por pedido fijo y fecha; omite pausados, semana saltada, sin celular y bajo mínimo; excluye agotados. |
| Resolver incidencia | Operación | Crédito (crea saldo a favor), reembolso (pendiente de transferencia), reposición, rechazo o revisión. |
| Responder reclamo | Administración | Respuesta enviada por correo al consumidor; plazo legal de 30 días calendario. |
| Configuración y personal | Administración | No se puede quitar a la última administradora ni a uno mismo, ni cambiar el propio rol. |
| Exportar CSV | Administración | Queda auditado. |

Límite de uso del panel: 120 acciones por minuto por persona.

Cierre por inactividad del panel: 10 minutos, con aviso y sonido 2 minutos antes (`src/domain/panel-session.ts`). Reparto: 3 horas desde el ingreso, renovables desde el aviso.
