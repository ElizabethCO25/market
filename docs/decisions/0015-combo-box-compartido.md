# 0015 · Combo box compartido en el panel

- **Fecha:** 23/12/2026
- **Contexto:** el panel usaba el `<select>` del navegador. La lista desplegable la dibuja cada sistema (fondo azul, esquinas rectas), no admite los tokens de Market, y la flecha quedaba pegada al borde derecho.
- **Decisión:** todos los combo boxes del panel usan `Select` (`src/components/ui/select.tsx`), sobre Radix Select, que ya era dependencia del proyecto. Se le pasan `options`, `value` y `onValueChange`; `variant="field"` para formularios y `variant="pill"` para filtros.
- **Reglas de estilo:**
  - Campo de 44 px de alto; flecha de 16 px centrada en alto y a la misma distancia del borde que el texto (12 px en `field`, 16 px en `pill`, más 1 px de borde).
  - La lista abre bajo el campo, mide al menos su ancho y el texto de las opciones cae en la misma vertical que el del campo.
  - Opciones de 44 px; la elegida va en negrita con un check.
- **Consecuencias:** en el celular se abre esta lista y no el selector nativo del sistema. Se mantiene el uso con teclado y lector de pantalla. En las pruebas E2E se elige por rol (`combobox` → `option`), no con `selectOption`.
- **Alcance:** solo el panel. En la tienda siguen con `<select>` nativo Pedido fijo, Perfil y Libro de Reclamaciones.
