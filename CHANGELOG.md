# Registro de cambios

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y versionado semántico.

## [Sin publicar]

### Corregido
- Política de privacidad completa (Ley 29733 y D. S. 016-2024-JUS) con la divulgación de datos de Google y Uso Limitado; nueva página `/privacidad`. Google la había rechazado por contenido insuficiente.
- Ruta abre en la fecha de reparto vigente. Antes, desde el cierre del viernes, mostraba la entrega de la semana siguiente justo cuando tocaba comprar y repartir.
- Pedidos abre en la fecha de reparto vigente, igual que Ruta: antes, el domingo de reparto se abría ya en la entrega de la semana siguiente y había que elegir la fecha a mano.
- Lista de compra: las unidades de productos por peso o unidad ya no se muestran como "kg", y el peso no se redondea a un decimal.
- Ruta: al buscar, cada parada conserva su número real.
- Panel: los combo boxes de todas las pantallas usan un solo componente (`src/components/ui/select.tsx`): lista con el estilo de Market, opciones alineadas con el texto del campo y flecha centrada (decisión 0015).
- Panel → Productos: la lista se ajusta al ancho disponible y ya no deja columnas fuera de la vista. Con ancho amplio es una tabla de seis columnas sin desplazamiento horizontal (la categoría pasó bajo el nombre y Acción se unió a Estado); en tablet son tarjetas de dos columnas y en móvil, una. También se corrigió el ensanchado de la página en móvil por etiquetas ocultas.
- Usuarios: nadie puede cambiar su propio rol (antes la única administradora podía quitarse el acceso).
- Personal: al dar acceso, el panel busca la cuenta por su correo de ingreso, crea el perfil si falta y avisa si el correo figura en el perfil de otra cuenta (antes el rol podía quedar en una cuenta distinta).
- Móvil: los comunicados y carriles de productos respetan el margen lateral; Mis pedidos, el detalle del pedido y Pedido fijo ya no se desbordan; la tarjeta de acceso mantiene su margen derecho.
- Inicio: "Precios actualizados" muestra también el día (antes solo la hora, y parecía del mismo día).
- Panel: la sesión se lee solo en la petición real (`io()`), sin los errores de `Date.now()` durante el prerender en los logs.
- Vista previa (GitHub Pages): el ingreso con la cuenta de prueba fallaba porque los pedidos de ejemplo usaban productos del catálogo anterior.
- El isotipo de la cabecera es un PNG transparente (antes se veía el recuadro blanco).

### Cambiado
- Ficha de producto: la etiqueta "Cantidad mínima y paso" ahora dice "Compra mínima e incremento". El campo funciona igual: define el mínimo de compra y el incremento de los botones +/−.
- Campos homologados en toda la plataforma: `Input`, `Textarea`, `Select` y los campos del panel comparten un solo estilo (`src/components/ui/field-style.ts`). Tienda y acceso usan 48 px; el panel, 44 px. La tienda (Pedido fijo, Perfil y Libro de Reclamaciones) usa el mismo combo box que el panel; ya no queda ningún `<select>` nativo. En móvil el texto de los campos del panel sube a 16 px para que el iPhone no acerque la página al tocarlos. La casilla "Mostrar en Recomendados" usa el `Checkbox` de la marca.

### Agregado
- Inicio (iteración 1 del diseño de Stitch, decisión 0023): nuevo **hero de cierre** (titular, cuenta regresiva, "Ver cosecha disponible" y "¿Cómo funciona?"; días y horas salen de la configuración), **Categorías destacadas** con tarjetas de foto grande para Frutas y Verduras (collage con fotos reales del catálogo, incluido el tomate peruano) y tarjetas más chicas para Abarrotes y Limpieza, **banda oscura "Germinados y brotes vivos"** con 3 productos reales, y "Completa tu mercado semanal" convertido en filas de productos (Market Abarrotes y Market Limpieza) con conteo y "Mostrar todos". Hierbas, Tubérculos y Ofertas quedan como pastillas bajo las tarjetas. `scripts/build-home-collages.mjs` regenera los collages.
- Inicio: sección **"Completa tu mercado semanal"** (desde la decisión 0023 son filas de productos y va antes del catálogo completo) con una tarjeta por **Market Abarrotes** y **Market Limpieza** (conteo de productos, dos destacados con agregado rápido y botón "Ver los N productos de..."). Menú lateral: accesos directos a ambas con el conteo del catálogo activo. Cierra la jerarquía del home pendiente en la decisión 0022.
- Catálogo: dos categorías nuevas, **Abarrotes** y **Limpieza**, con 116 productos curados a partir del catálogo público del proveedor (Makro/Plaza Vea), precio con margen fijo sobre el del proveedor, fotos editadas (no son las del proveedor) y descripciones propias (decisión 0020). `scripts/catalog-sql.ts` ahora también crea o actualiza las categorías.
- Catálogo: 35 productos básicos más en Abarrotes y Limpieza (especias, harina, salsas, papel toalla, pañuelos, accesorios de limpieza, bolsas/film), identificados comparando el catálogo contra Tottus para cubrir vacíos de básicos de hogar; mismo esquema de margen, fotos editadas y descripciones propias (decisión 0021).
- Panel → Productos: botón **Descargar Excel** que exporta el catálogo activo completo (todas las categorías, con precio vigente y de promoción) desde `/panel/productos/exportar` (decisión 0022).
- Detalle del pedido: "Pedir lo mismo" pasa a botón principal y se suma **Convertir en pedido fijo**, que copia los productos y la dirección del pedido al pedido fijo semanal. Si ya existe uno, pide confirmación antes de reemplazar su lista; si estaba en pausa, lo reactiva. Los productos retirados del catálogo se omiten y se avisa cuáles (decisión 0016). En Mis pedidos, "Pedir lo mismo" también se resalta.
- Pedido fijo semanal: mensaje fijo que explica que los precios pueden variar de un pedido a otro y que el cambio se avisa en esa pantalla, y aviso "Los precios cambiaron" con cuánto subió o bajó la lista respecto a la última visita (se compara contra el último total visto en ese navegador).
- Ruta: la lista de compra se exporta a **Excel** y se envía por **WhatsApp** con una casilla por producto.
- Ruta: **orden automático** de las paradas desde Jirón Diego de Almagro (Jesús María), por distrito, calle y número. Se puede llevar cualquier parada a otra posición y volver al orden automático (decisión 0016). Variable opcional `ROUTE_ORIGIN_ADDRESS`.
- Ruta: entregas por distrito, programadas y completadas.
- Panel: menú **Checklist de armado** (`/panel/armado`) con verificación por producto, avisos de datos y cantidades; antes era una casilla dentro de Ruta (decisión 0018).
- Panel: las listas largas de Ruta y Checklist de armado tienen desplazamiento propio (`ScrollList`) y los pedidos por armar se muestran plegados, para que la página no crezca con la cantidad de pedidos.
- Panel: menú **Resumen** (`/panel/resumen`, solo Administración) con pedidos programados, en ruta y completados, actualizado cada 5 segundos (decisión 0017).
- Rol **Repartidor**: solo abre `/panel/repartos` (repartos del día, contacto del cliente, saldo por cobrar, salir a entregar, cobrar y marcar entregado). Se asigna en Panel → Usuarios y su sesión dura 3 horas (decisión 0014). Requiere la migración `20261223180000_rol_repartidor`.
- Panel: cierre de sesión tras 10 minutos sin actividad, con aviso en pantalla y sonido 2 minutos antes para continuar o cerrar sesión (decisión 0013). No afecta a la tienda.
- Validación en vivo de la contraseña (8 caracteres o más, mayúscula, minúscula y número) con una barra fina y una línea que dice qué falta, en Crear cuenta y Recuperar contraseña. Los requisitos viven en `src/domain/password.ts` y los usan el formulario y la validación. Las cuentas existentes siguen ingresando con su contraseña actual.
- Panel: **Usuarios** es un menú propio (`/panel/usuarios`, solo Administración); antes estaba dentro de Configuración.
- Nuevas pantallas de acceso (Iniciar sesión, Crear cuenta, Recuperar contraseña e ingreso al panel) según las referencias de Stitch: foto de fondo a pantalla completa, tarjeta con el logo completo y, en desktop, panel con foto y datos de la tienda.
- Foto de fondo de las pantallas de acceso editable desde Panel → Configuración (JPG, PNG o WebP; se reduce en el navegador a 2000 px y ≤ 2 MB y se guarda en Supabase Storage). Botón para volver a la foto por defecto.
- Presentaciones de venta: por kilo, por peso o unidad, por unidad, **por atado** y por paquete de peso fijo. Selector en el panel (ficha y tabla de productos) y textos en la tienda ("1 atado", "2 atados", "S/ 2,39 / atado").
- Catálogo real de 64 productos (`prisma/data/catalogo.ts`) con 62 fotos optimizadas en `public/products` y generador de SQL de carga (`scripts/catalog-sql.ts`).
- Fotos de producto sin fondo (PNG transparente recortado a la silueta) y tarjeta con escenario: la foto llena el espacio, flota con sombra y se acerca al pasar el cursor (respeta "reducir movimiento"). Scripts en `scripts/fotos`.
- La vista previa sin base de datos (GitHub Pages) muestra el catálogo real.
- Promociones por porcentaje: en la ficha del producto se escribe el % de descuento y el panel calcula el precio final sobre el precio base (y la etiqueta "15 % OFF").
- Comentarios de cabecera en todos los archivos de `src`, `prisma` y `e2e`, y JSDoc en las funciones exportadas de dominio, servidor, hooks, stores y librerías.
- Plantillas de correo con el diseño de la plataforma (`src/emails`): confirmación de cuenta, recuperación de contraseña, bienvenida, pedido registrado con adelanto, incidencia resuelta y beneficio por referido. Cifras y datos salen del dominio (mínimo, envío, cierre, entrega, marca).
- Correos transaccionales conectados: bienvenida al crear el perfil, pedido registrado, beneficio por referido (primer pedido del invitado) e incidencia resuelta. Se envían después del commit y nunca revierten la operación.
- `npm run emails:build` genera `supabase/templates/*.html` (confirmación y recuperación de Supabase Auth) desde la misma fuente. Una prueba detecta si los archivos quedaron desactualizados.
- Baja de correos (Ley 28493 y Código del Consumidor, art. 58): pie legal en todas las plantillas (remitente, RUC, domicilio y motivo del envío), enlace firmado "dejar de recibir", página `/correos/baja`, baja en un clic con `List-Unsubscribe` y columna `perfiles.correos_baja_en`. Los correos de beneficios dejan de enviarse con la baja; los avisos de servicio y de seguridad se mantienen.
- `docs/operations/pendientes-de-lanzamiento.md`: dominio propio, verificación de Google OAuth y datos legales definitivos antes de abrir a clientes.
- Guías del repositorio: `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`, glosario, plantillas de PR e issues, `.editorconfig`, `.nvmrc` y Dependabot.

## [0.3.0] - 2026-12-17 · Bloque 3: panel interno y salida a producción

### Agregado
- Panel `/panel` con roles OPERADOR / ADMINISTRADORA y MFA TOTP para administración.
- Pedidos y adelantos, pagos, estados con bloqueo optimista, total final y cancelación con devolución de saldo.
- Productos con fotos (Supabase Storage) y carga masiva CSV de precios con validación y reversión.
- Pedidos fijos con cron semanal, lista de compra y ruta del domingo.
- Incidencias, reclamos, configuración, personal, reportes, exportación CSV y auditoría.
- CSP y cabeceras de seguridad, límites de uso en el panel, GA4 opcional y PWA con página sin conexión.
- Pruebas E2E (Playwright) y job `e2e` en CI.
- Documentación de operación: despliegue, respaldos, checklists, prueba de carga, manual del panel y V2.

## [0.2.0] - 2026-12-17 · Bloque 2: cuentas y pedidos

### Agregado
- Supabase Auth (correo y Google), RLS y reglas de negocio en la base.
- Checkout con registro del pedido en servidor, código `P+YYMMDD-XXX` e idempotencia.
- Mis pedidos, pedido fijo, referidos, saldo a favor, reportar un problema y Libro de Reclamaciones.

### Cambiado
- Márgenes laterales unificados en la vista responsive.

## [0.1.0] - 2026-12-17 · Bloque 1: cimientos y tienda

### Agregado
- Proyecto Next.js 16, tokens de diseño, modelo de datos y seed demo.
- Catálogo, detalle de producto, carrito persistente, bienvenida, navegación e información legal.
- Modo demo sin base de datos y vista previa en GitHub Pages.
