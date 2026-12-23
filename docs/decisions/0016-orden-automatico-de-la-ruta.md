# 0016 · Orden automático de la ruta sin servicio de mapas

- **Fecha:** 23/12/2026
- **Contexto:** la ruta se ordenaba por el nombre del distrito y la hora de registro, y Operación la corregía con flechas. Elizabeth pidió un orden congruente que salga de Jirón Diego de Almagro (Jesús María), sin pagar un servicio de mapas y con la opción de cambiarlo a mano.
- **Opciones:**
  1. API de rutas (Google, Mapbox): la más precisa, pero tiene costo por uso y envía las direcciones de los clientes a un tercero.
  2. Convertir direcciones en coordenadas con un servicio gratuito: también envía direcciones a un tercero y falla con direcciones mal escritas.
  3. Cálculo propio con los datos que ya existen (distrito y dirección escrita).
- **Decisión:** opción 3, en `src/domain/route-plan.ts`:
  1. **Entre distritos:** compara todos los recorridos posibles desde el punto de partida (con seis distritos son 720 como máximo) y elige el más corto, en línea recta entre los centros aproximados de los distritos. No vuelve al inicio. Con los seis: Jesús María, Magdalena del Mar, Lince, San Isidro, Miraflores y San Borja. Si un distrito no tiene pedidos, se omite y se recalcula.
  2. **Dentro del distrito:** junta las direcciones de la misma calle y sigue la numeración. En la calle de partida empieza por lo más cercano al local.
  3. **Fuera de zona:** siempre al final.
- **Orden manual:** manda sobre el automático. Al mover una parada se guarda la posición de todas (`orden_ruta`). Los pedidos que entran después se agregan tras la última parada de su distrito, o al final si es el primero. "Ordenar automáticamente" borra el orden manual de esa fecha, con confirmación y auditoría.
- **Justificación:** sin costo, sin compartir datos personales (Ley 29733) y siempre da el mismo resultado con los mismos pedidos.
- **Impacto y límites:**
  - Sin migración: `orden_ruta` vacío significa orden automático.
  - Ruta, Repartos y el reordenamiento usan la misma función (`sortRoute`), así Operación y el repartidor ven el mismo orden.
  - **No conoce la ubicación de cada calle.** Dentro de un distrito, las calles distintas van en orden alfabético, no por cercanía. Tampoco considera tráfico, sentido de las vías ni horarios. Operación debe revisar el orden dentro de los distritos con varias calles.
  - Los centros de los distritos y el punto de partida son coordenadas aproximadas puestas a mano: sirven para comparar distritos, no para navegar.
  - La dirección exacta de partida se configura con `ROUTE_ORIGIN_ADDRESS`, porque el repositorio es público. Cambiar a otra calle solo cambia el texto y la prioridad de esa calle; para salir de otro distrito hay que cambiar `ROUTE_ORIGIN` en el código.
