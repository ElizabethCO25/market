---
name: "Market — Sistema de Diseño"
description: "Identidad visual y sistema de diseño para Market, servicio semanal de frutas y verduras frescas a domicilio en Lima."
---

## Overview

Market combina la calidez orgánica de un mercado seleccionado con la claridad y precisión de una aplicación moderna de comercio de alimentos. La interfaz prioriza la fotografía natural de frutas y verduras sobre superficies limpias y discretas, con una sola acción principal por pantalla y jerarquía evidente.

La dirección visual fusiona el carácter editorial de **Cormorant Garamond** para la marca y títulos destacados con la legibilidad geométrica de **Montserrat** para precios, etiquetas y controles táctiles, manteniendo un tono cercano, claro y confiable en español de Perú.

## Colors

La paleta preserva los colores oficiales de la Guía de Estilo de Market: **Verde Corporativo Oscuro** (`#0F3B24`) como color primario de acción y autoridad, **Verde Bosque** (`#4E8742`) para acentos secundarios, **Verde Principal (Marca)** (`#A3C52B`) para identidad e indicadores activos sobre fondos oscuros o con texto oscuro, **Marfil Natural** (`#E8DFC8`) y **Verde Suave** (`#BFC896`) para contenedores cálidos, junto a un fondo neutro claro (`#F5F5F2`) y tarjetas blancas (`#FFFFFF`) que dejan respirar las fotografías. El verde `#137547` se reserva exclusivamente para la acción de WhatsApp.

```yaml
colors:
  verde-corporativo: "#0F3B24"
  verde-bosque: "#4E8742"
  verde-marca: "#A3C52B"
  verde-suave: "#BFC896"
  marfil-natural: "#E8DFC8"
  kraft-premium: "#C9A77B"
  dorado-organico: "#B89A4A"
  whatsapp: "#137547"
  on-whatsapp: "#FFFFFF"
  light:
    primary: "#0F3B24"
    on-primary: "#FFFFFF"
    primary-container: "#EBF3EA"
    on-primary-container: "#0F3B24"
    secondary: "#4E8742"
    on-secondary: "#0D0D0D"
    secondary-container: "#E8DFC8"
    on-secondary-container: "#0F3B24"
    tertiary: "#A3C52B"
    on-tertiary: "#0F3B24"
    surface: "#F5F5F2"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#FAFAF8"
    surface-container: "#F0EFEA"
    surface-container-high: "#E8DFC8"
    on-surface: "#1D1D1F"
    on-surface-variant: "#6E6E73"
    outline: "#8B938B"
    outline-variant: "#DDE5DC"
    success: "#1A5213"
    on-success: "#FFFFFF"
    warning: "#B45309"
    on-warning: "#FFFFFF"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
  dark:
    primary: "#A3D1B1"
    on-primary: "#002110"
    primary-container: "#254F36"
    on-primary-container: "#CCFCDA"
    secondary: "#98D688"
    on-secondary: "#002200"
    secondary-container: "#1A5213"
    on-secondary-container: "#CAFFB9"
    tertiary: "#A3C52B"
    on-tertiary: "#171E00"
    surface: "#121613"
    surface-container-lowest: "#1A201B"
    surface-container-low: "#1F2620"
    surface-container: "#252D26"
    surface-container-high: "#2F3830"
    on-surface: "#EBF3EA"
    on-surface-variant: "#A6ADA5"
    outline: "#717972"
    outline-variant: "#2B322C"
    success: "#7EBA6F"
    on-success: "#002200"
    warning: "#FBBF24"
    on-warning: "#1B1B1D"
    error: "#FFB4AB"
    on-error: "#410002"
```

## Typography

**Cormorant Garamond** aporta elegancia editorial a la marca y titulares principales, mientras que **Montserrat** garantiza lectura rápida en móvil, etiquetas claras y alineación tabular (`tabular-nums`) para todos los precios en soles (`S/ 12,50`).

```yaml
typography:
  display-lg:
    fontFamily: "Cormorant Garamond"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Cormorant Garamond"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Cormorant Garamond"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Montserrat"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Montserrat"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Montserrat"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Montserrat"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 17px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Montserrat"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Montserrat"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
```

## Layout & Spacing

Retícula estricta de **8 px** (con medio paso de 4 px para microajustes). En móvil (`390 × 844 px`), márgenes laterales de `16 px` y áreas táctiles mínimas de `44 × 44 px`. En escritorio (`1440 px`), márgenes de `32 px` con distribución de dos columnas (catálogo a la izquierda y resumen de pedido lateral a la derecha).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 16px
  page-margin-desktop: 32px
```

## Elevation & Depth

Profundidad sutil mediante contraste tonal entre el lienzo `#F5F5F2` y tarjetas blancas `#FFFFFF` con borde fino de `1 px` (`outline-variant`) y sombra ambiental muy suave (`0 2px 10px rgba(15, 59, 36, 0.05)`). La barra superior usa superficie translúcida con desenfoque sutil y respaldo sólido. Las hojas inferiores y modales elevan la capa sobre un velo oscuro suave.

## Shapes

Esquinas orgánicas y generosas: `16 px` (`lg`) para tarjetas de producto y contenedores, `24 px` (`xl`) para hojas inferiores y paneles, y `9999px` (`full`) para botones principales, chips de categoría y botones de agregado rápido.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 14px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Transiciones rápidas y naturales entre `200 ms` y `350 ms` únicamente en respuesta a acciones del usuario (abrir hoja de detalle, agregar a la canasta, cambiar filtro). Se respeta `prefers-reduced-motion` y no se animan propiedades de layout.

```yaml
motion:
  state-change:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  sheet-enter:
    duration: 300ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  sheet-exit:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tono**: Cercano, experto y directo en español de Perú. Sin florituras ni disculpas en mensajes de error.
- **Mayúsculas**: Tipo oración en todos los títulos, botones y etiquetas. Evitar encabezados en mayúsculas sostenidas y etiquetas decorativas encima de los títulos.
- **Precios y fechas**: Soles peruanos con coma decimal y espacio para miles (`S/ 12,50`, `S/ 1 234,50`) y fechas `dd/mm/aaaa` en hora de Lima.
- **Acciones**: Verbos directos que describen el resultado exacto ("Agregar a tu pedido", "Ver pedido", "Abrir WhatsApp"). Evitar flechas al final de los botones y puntos medios decorativos entre palabras.

## Components

### Listas largas del panel
Una lista que crece con los datos no debe alargar la página. Se resuelve de dos formas, combinables:
- **Desplazamiento propio:** `ScrollList` (`src/components/panel/scroll-list.tsx`), con un alto máximo de dos tercios de la pantalla y barra fina en verde suave (`scrollbar-soft`). Los totales y botones quedan fuera de la zona que se desplaza.
- **Plegado:** cada elemento muestra solo su resumen y se abre al tocarlo (Checklist de armado).

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Searchbar** → `@components/searchbar.html` — `searchbar-standard`, `searchbar-with-suggestions`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
- **Campos** → `src/components/ui/field-style.ts` (estilo único de Input, Textarea y Select; `lg` 48 px en tienda, `compact` 44 px en panel).
- **Combo box** → `src/components/ui/select.tsx` — `field` (formularios), `pill` (filtros). No viene de Stitch; medidas y reglas en la decisión 0015.
- **Home (iteración 1)** → `src/components/catalog/home-categories.tsx`, `featured-band.tsx`, `rail.tsx` y `src/components/store/cutoff-card.tsx`. Tarjetas de categoría con foto (collage de `public/brand/home/`), banda oscura de germinados y filas de productos. Decisión 0023.
