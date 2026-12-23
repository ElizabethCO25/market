# 0016 · Convertir un pedido en pedido fijo

- **Fecha:** 23/12/2026
- **Contexto:** quien repite su compra cada semana tenía que armar de nuevo la lista en Pedido fijo. Elizabeth pidió resaltar "Pedir lo mismo" y ofrecer un botón para programar ese mismo pedido.
- **Decisión:** el detalle del pedido (`/pedidos/detalle`) tiene el botón **Convertir en pedido fijo** (`src/components/orders/convert-standing-button.tsx`). Reutiliza `saveStandingOrder` y `updateStandingOrder("resume")`: no hay acción de servidor nueva ni migración.
- **Reglas:**
  - Hay un solo pedido fijo por cuenta. Si ya existe, un diálogo avisa que su lista será reemplazada; si no, se crea de inmediato.
  - Se copian los productos con cantidad válida y la dirección y referencia del pedido. Los productos que ya no están en el catálogo se omiten y se informan. Los agotados se conservan: cada semana se aplica lo vigente.
  - Si el pedido fijo estaba en pausa, se reactiva. Al guardar se quita la confirmación de la semana (regla existente).
  - Tras convertir se abre `/pedido-fijo` para ajustar cantidades.
- **Aviso de precios:** la pantalla Pedido fijo explica que los precios varían entre pedidos. Para avisar cambios, guarda en el navegador (`market-standing-subtotal`) el total de productos de la lista la última vez que se abrió y, si cambió, muestra cuánto subió o bajó. Limitación: es por navegador, no por cuenta; un aviso por correo o notificación requeriría guardar el último precio visto en la base de datos.
