# 0018 · Checklist de armado como menú propio

- **Fecha:** 23/12/2026
- **Contexto:** el armado era una casilla por pedido dentro de Ruta, sin mostrar el contenido. Elizabeth pidió un menú independiente que liste los pedidos, permita marcar los armados, valide el contenido y los datos relevantes, y muestre cantidades.
- **Decisión:** pantalla `/panel/armado` para Operación y Administración. Cada pedido muestra sus productos y "Marcar armado" se habilita al verificar todos. El servidor repite esa validación. Ruta conserva solo un enlace con el avance.
- **Avisos que no bloquean:** falta el total con peso real, celular con formato no válido, dirección sin número y pedido fuera de zona. No bloquean porque se corrigen en Pedidos o con el cliente, y no deben detener el armado.
- **Impacto:**
  - Sin migración: usa `pedidos.armado_en`. El avance por producto de un pedido a medio armar se guarda en el navegador (`market-packing`), no en la base: dos personas que arman el mismo pedido en equipos distintos no ven el avance de la otra.
  - Solo se marca o desmarca en "Adelanto confirmado" o "En preparación". Lo que ya salió cuenta como armado.
  - Marcar armado no cambia el estado del pedido ni registra el peso real.
