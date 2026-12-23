# Qué no se implementó y recomendaciones para V2+

## Qué NO se implementó en el MVP y por qué

| Funcionalidad | Por qué no | Alternativa en el MVP |
|---|---|---|
| Pagos en línea (tarjeta, Yape/Plin integrados) | Fuera del alcance acordado; comisiones y trámite con pasarela | Adelanto coordinado por WhatsApp y registrado en el panel |
| Tarjetas almacenadas | Requiere PCI y pasarela | — |
| WhatsApp Business API (mensajes automáticos) | Costo por conversación y aprobación de Meta | Enlaces `wa.me` con mensaje prearmado |
| Ruteo con mapas y ubicación exacta | Costo por uso y envío de direcciones de clientes a un tercero | Orden automático por distrito, calle y número, con ajuste manual (decisión 0016) |
| Foto de entrega / firma del cliente | No pedido en el alcance; agrega almacenamiento de imágenes personales | Estado "Entregado" + auditoría |
| Facturación electrónica SUNAT | Requiere OSE/PSE y RUC definitivo | Boleta manual fuera del sistema |
| App nativa | La PWA instalable cubre el caso | PWA |
| Notificaciones push | Requiere permisos y servicio de envío; poco valor con WhatsApp | WhatsApp |
| Límite de uso distribuido | Volumen inicial bajo | Límite en memoria por instancia |
| Paginación completa en el panel | Volumen inicial bajo | Listas acotadas a 200 filas |
| Analítica avanzada / BI | Fuera del alcance | GA4 + Reportes del panel + exportación CSV |
| Modo oscuro | Decisión 0004 | Solo modo claro |

## Recomendaciones V2 (por prioridad)
1. **Supabase Pro + PITR** antes de crecer: respaldos diarios restaurables (ver `backups-y-recuperacion.md`).
2. **Pago del adelanto en línea** (Yape/Plin vía pasarela local o Mercado Pago) con conciliación automática del estado.
3. **WhatsApp Business API** para confirmar pedido, recordar el adelanto y avisar "En camino".
4. **Límite de uso con Redis (Upstash)** y Vercel Firewall.
5. **Notas de crédito y comprobantes electrónicos** cuando la empresa tenga OSE.
6. **Mapa, foto de entrega y asignación de pedidos por repartidor** en la pantalla de repartos (la lista móvil ya existe, decisión 0014).
7. **Inventario y mermas** a partir de la lista de compra (compras vs. vendido).
8. **Segmentación y cupones** (reactivar clientes, promociones por distrito).
9. **Paginación y búsqueda de texto completo** en el panel.
10. **Pruebas E2E en móvil** (viewport 390 px) y pruebas visuales.
