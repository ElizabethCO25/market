# Glosario

Términos del negocio y su nombre en el código, para que nuevos equipos hablen el mismo idioma que la operación.

| Término | En el código | Significado |
|---|---|---|
| Adelanto | `advanceCents`, pago `ADELANTO` | 50 % del total que el cliente paga (Yape, Plin, transferencia) para confirmar el pedido. |
| Saldo | `balanceCents`, pago `SALDO` | Lo que falta pagar al entregar: total final − adelanto. |
| Saldo a favor | `saldos` / `CreditEntry` | Crédito del cliente por referidos, incidencias o cancelaciones. Libro mayor: nunca se edita, se agregan movimientos. |
| Cierre | `nextCutoff`, `cutoffWeekday`, `cutoffHour` | Momento en que dejan de aceptarse pedidos para el domingo (inicial: viernes 24:00, Lima). |
| Entrega / ventana | `deliveryDate`, `deliveryWindow` | Domingo de 08:00 a 12:00. |
| Pedido mínimo | `minOrderCents` | Subtotal de productos mínimo para registrar (inicial: S/ 49). |
| En zona / fuera de zona | `inZone`, `OUT_OF_ZONE` | Distritos con tarifa normal vs. tarifa especial y cobertura por confirmar. |
| Código de pedido | `code` | `P` + fecha (YYMMDD, Lima) + correlativo del día. Ej.: P261220-001. |
| Snapshot | `lineas_de_pedido` | Copia del nombre y precio al registrar; los cambios de precio no afectan pedidos ya hechos. |
| Modo de venta | `SellMode` `KG` / `UNIT` / `BOTH` | Por peso, por unidad/atado/bandeja, o ambos (unidades convertidas a peso estimado). |
| Total final | `finalTotalCents` | Total real tras pesar; reemplaza al estimado para calcular el saldo. |
| Pedido fijo | `StandingOrder` | Lista semanal que se convierte en pedido cada sábado si no está pausada ni saltada. |
| Convertir en pedido fijo | `saveStandingOrder` | Copia las líneas y la dirección de un pedido al pedido fijo de la cuenta. |
| Saltar semana | `skipDate` | El pedido fijo no se genera solo para la próxima entrega. |
| Incidencia | `Incident` | "Reportar un problema": faltante, calidad, cantidad, etc. Se resuelve con crédito, reembolso o reposición. |
| Reclamo / hoja | `Complaint`, `LR-AAAA-NNN` | Registro del Libro de Reclamaciones (Indecopi). Respuesta en 30 días calendario. |
| Código de invitación | `referralCode` | Código personal `MKT-…`; S/ 15 para quien se registra y para quien invitó (tras el primer pedido). |
| Lista de compra | `/panel/ruta` | Consolidado de productos a comprar el sábado (solo pedidos con adelanto). |
| Ruta del domingo | `routeOrder`, `packedAt` | Orden de paradas del reparto. `routeOrder` vacío = orden automático. `packedAt`: momento en que se marcó armado (`/panel/armado`). |
| Pedido programado / completado | `ROUTE_STATUSES`, `ENTREGADO` | Programado: con adelanto confirmado o más avanzado. Completado: entregado. |
| Repartidor | `REPARTIDOR` | Rol del panel que solo ve los repartos del día, cobra el saldo y marca la entrega (`/panel/repartos`). |
| Fecha de reparto vigente | `currentDeliveryKey` | Hoy si es día de entrega; si no, el siguiente. Distinta de la "próxima entrega" para pedidos nuevos. |
| Operación / Administración | `OPERADOR` / `ADMINISTRADORA` | Roles del panel. Administración requiere MFA y gestiona reglas, personal y reclamos. |
| MFA / TOTP | Supabase Auth `aal2` | Segundo factor con código de 6 dígitos de una app autenticadora. |
| Auditoría | `auditoria` | Registro interno de quién cambió qué, con antes y después. |
| Modo demo | `isDemoMode`, `gateway/demo` | La tienda sin base de datos (vista previa estática). |
