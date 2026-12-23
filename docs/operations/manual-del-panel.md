# Manual del panel interno (operación semanal)

Acceso: `https://<dominio>/panel/ingresar`. Reparto ve solo Repartos. Operación ve Pedidos, Pedidos fijos, Productos, Checklist de armado, Ruta e Incidencias.
Administración ve además Reclamos, Reportes, Usuarios, Configuración y Auditoría, y necesita su app autenticadora (Google Authenticator, 1Password, etc.).

**Cierre por inactividad:** tras 10 minutos sin usar el panel, la sesión se cierra. Dos minutos antes aparece un aviso con sonido: elige **Continuar** para seguir o **Cerrar sesión ahora**. Si no eliges, se cierra y los cambios sin guardar se pierden.

Quien reparte tiene una sesión de 3 horas desde que ingresa, con el mismo aviso; **Continuar** la renueva por otras 3 horas.

## Reparto (rol Repartidor)
1. Ingresar en `/panel/ingresar` desde el celular. Se abre **Repartos** con las paradas en el orden que definió Operación.
2. Al salir con el pedido, tocar **Salir a entregar**. Usar **Llamar** o **WhatsApp** para avisar al cliente.
3. Al entregar, elegir cómo pagó y tocar **Cobré S/ … y entregué**. Si no hay saldo, el botón dice **Marcar entregado**.
4. Si dice "Monto estimado", confirmar el total con Operación antes de cobrar.
5. Si el cliente no está, no paga o paga otro monto, no marcar la entrega y avisar a Operación, que lo resuelve en Pedidos.

Los pedidos aparecen cuando Operación los pasa a **En preparación**.

## Ciclo semanal

| Cuándo | Qué hacer | Dónde |
|---|---|---|
| Lunes a viernes | Actualizar precios del día (uno por uno o carga masiva CSV) | Productos y precios |
| Al llegar cada pedido | Coordinar el adelanto por WhatsApp; al recibirlo, **Confirmar 50 % de adelanto** con método y referencia | Pedidos |
| Viernes 24:00 | Cierre automático de pedidos | — |
| Sábado 00:05 | Se generan los pedidos fijos (o "Generar pedidos ahora") | Pedidos fijos |
| Sábado | Comprar con la **Lista de compra** (solo pedidos con adelanto): **Enviar por WhatsApp** o **Exportar a Excel**; anotar mermas | Ruta del domingo → Lista de compra |
| Sábado / domingo temprano | Pasar pedidos a **En preparación**, verificar y marcar armado, ajustar **total final** tras pesar | Pedidos / Checklist de armado |
| Domingo 8:00–12:00 | Revisar el orden de las paradas, pasar a **En camino**, cobrar saldo, marcar **Entregado** | Ruta del domingo |
| Domingo 8:00–12:00 | Seguir el avance en vivo (Administración) | Resumen |
| Lunes | Resolver incidencias (crédito, reembolso, reposición) y responder reclamos dentro de su plazo | Incidencias / Reclamos |

## Reglas que el panel hace cumplir
- Un pedido solo avanza en orden: Recepcionado → Adelanto confirmado → En preparación → En camino → Entregado. Cancelar exige motivo y devuelve el saldo a favor usado.
- Si dos personas tocan el mismo pedido a la vez, la segunda recibe un aviso y debe recargar.
- Los pedidos sin adelanto confirmado no entran en la lista de compra ni en la ruta.
- Un precio cambiado no altera pedidos ya registrados.
- Toda acción queda en Auditoría con nombre y hora.

## Lista de compra y ruta
- **Enviar por WhatsApp** abre WhatsApp con la lista escrita y una casilla ☐ por producto; eliges a quién mandarla. Las casillas son texto: WhatsApp no permite marcarlas con un toque. Incluye las notas de merma o calibre.
- **Exportar a Excel** descarga la lista con columna "Comprado", pesos, unidades, notas y total.
- Las dos opciones llevan la lista completa, aunque tengas un filtro activo.
- La ruta sale ordenada desde Jirón Diego de Almagro, por distrito, calle y número. El sistema no conoce la ubicación de cada calle: revisa el orden dentro de cada distrito.
- Para cambiarla, elige el número de posición de la parada o usa las flechas. El repartidor ve el mismo orden. **Ordenar automáticamente** descarta tus cambios.

## Checklist de armado
Menú **Checklist de armado**: arriba, las cantidades (por armar, armados, productos por armar y pedidos con avisos). Los pedidos salen plegados y primero los que faltan; toca uno para abrirlo. Marca los productos a medida que los pones; al completarlos se habilita **Marcar armado**. Los avisos en ámbar señalan datos por revisar y no impiden armar. El avance de un pedido a medio armar queda solo en ese equipo. **Volver a Por armar** lo deshace mientras no haya salido.

## Resumen en vivo (Administración)
Menú **Resumen**: pedidos programados, por salir, en ruta y completados de la entrega vigente, y el avance por distrito. Se actualiza solo cada 5 segundos. La sesión igual se cierra a los 10 minutos sin mover el mouse ni tocar la pantalla.

## Presentación de los productos

Al crear o editar un producto, elige su **presentación**:

| Presentación | Cómo se vende | Ejemplos |
|---|---|---|
| Por kilo (peso) | Por peso, desde 250 g, 500 g o 1 kg | Limón, papas, uvas |
| Por peso o por unidad | Por peso o por unidades con peso estimado | Palta, manzana, mango |
| Por unidad | Por pieza | Piña, coliflor, choclo |
| Por atado | Por atado (se cuenta como unidad) | Culantro, perejil, acelga, apio |
| Por paquete de peso fijo | Envase con gramos fijos y precio por envase | Arándano 500 g, germinados 100 g |

La tienda muestra "S/ 2,39 / atado" y la cantidad como "1 atado", "2 atados". Para un paquete, indica los gramos y la etiqueta queda "Paquete de 500 g".

**Compra mínima e incremento** define desde cuánto se puede comprar un producto por peso y también cuánto suma o resta cada toque de los botones +/− en la tienda. No es el peso de cada pieza: ese va en **Peso aprox. por unidad (g)**. No aplica a productos por unidad, atado o paquete.

| Opción | Compra mínima | Cada toque de +/− |
|---|---|---|
| 250 g (¼ kg) | 250 g | 250 g |
| 500 g (½ kg) | 500 g | 500 g |
| 1 kg | 1 kg | 500 g |

La lista de productos se adapta al ancho: en pantalla grande es tabla (sin desplazar de lado) y en tablet o celular son tarjetas con sus etiquetas. El selector **Mínimo** de Productos cambia solo la compra mínima. Para cambiar también el incremento, edita la ficha.

El catálogo real se versiona en `prisma/data/catalogo.ts` y las fotos en `public/products/<slug>.webp`. Para recargarlo: `npx tsx scripts/catalog-sql.ts > catalogo.sql` y ejecutar el SQL en Supabase (actualiza por slug y oculta lo que no esté en la lista; no borra).

## Carga masiva de precios
1. Descargar la plantilla (trae slugs y precios actuales). 2. Editar en Excel/Sheets y guardar como CSV.
3. Subir → revisar la vista previa (errores en rojo, variaciones > 50 % en ámbar). 4. Aplicar. 5. Si algo salió mal: **Revertir** en el historial.

## Usuarios
Menú **Usuarios** (`/panel/usuarios`, solo Administración): dar o quitar el rol de Repartidor, Operación o Administración a una cuenta que ya exista en la tienda y tenga el correo confirmado. El rol se asigna a la cuenta que ingresa con ese correo. No edites correos a mano en la tabla `perfiles` de Supabase: no cambia el correo de ingreso y el panel rechazará dar acceso hasta corregirlo.
