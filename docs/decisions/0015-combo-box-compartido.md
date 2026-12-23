# 0015 · Combo box compartido en el panel

- **Fecha:** 23/12/2026
- **Contexto:** el panel usaba el `<select>` del navegador. La lista desplegable la dibuja cada sistema (fondo azul, esquinas rectas), no admite los tokens de Market, y la flecha quedaba pegada al borde derecho.
- **Decisión:** todos los combo boxes del panel usan `Select` (`src/components/ui/select.tsx`), sobre Radix Select, que ya era dependencia del proyecto. Se le pasan `options`, `value` y `onValueChange`; `variant="field"` para formularios y `variant="pill"` para filtros.
- **Reglas de estilo:**
  - Campo de 44 px de alto; flecha de 16 px centrada en alto y a la misma distancia del borde que el texto (12 px en `field`, 16 px en `pill`, más 1 px de borde).
  - La lista abre bajo el campo, mide al menos su ancho y el texto de las opciones cae en la misma vertical que el del campo.
  - Opciones de 44 px; la elegida va en negrita con un check.
- **Consecuencias:** en el celular se abre esta lista y no el selector nativo del sistema. Se mantiene el uso con teclado y lector de pantalla. En las pruebas E2E se elige por rol (`combobox` → `option`), no con `selectOption`.
- **Alcance:** toda la plataforma (tienda, acceso y panel). Pedido fijo, Perfil y Libro de Reclamaciones usan `size="lg"` (48 px), igual que `Input`.
- **Campos homologados:** `Input`, `Textarea`, `Select`, `inputClass` del panel y los buscadores comparten `src/components/ui/field-style.ts` (borde, fondo, foco, error, deshabilitado). Dos alturas: `lg` 48 px para la tienda y `compact` 44 px para el panel. Texto de 16 px en móvil; el panel baja a 14 px desde 1024 px.
- **Lista de productos:** el corte entre tabla y tarjetas usa el ancho de la propia lista (container queries), no el de la ventana, porque el menú lateral se puede ocultar. Tabla desde 896 px de ancho de lista; dos columnas de tarjetas desde 672 px; una columna por debajo. Las etiquetas de cada campo se ven en tarjeta y pasan a encabezados de columna en tabla.
- **Pendiente conocido:** en Perfil aparece el error de hidratación de React n.º 418 en consola. Existía antes de este cambio (se comprobó con la versión anterior) y no afecta lo visible.
