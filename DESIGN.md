---
name: PonyCafe POS
description: Sistema editorial y operativo de cafeterías del Instituto Tecnológico de Morelia
colors:
  espresso-roast: "#451a03"
  amber-roast: "#78350f"
  amber-crema: "#92400e"
  amber-gold: "#f59e0b"
  amber-tint: "#fef3c7"
  amber-cream: "#fffbeb"
  stone-canvas: "#fafaf9"
  stone-surface: "#f5f5f4"
  stone-border: "#e7e5e4"
  stone-stroke: "#d6d3d1"
  stone-muted: "#78716c"
  stone-body: "#292524"
  stone-ink: "#1c1917"
  surface-white: "#ffffff"
  emerald-action: "#047857"
  emerald-action-hover: "#065f46"
  status-ready: "#047857"
  status-ready-bg: "#ecfdf5"
  status-ready-border: "#a7f3d0"
  status-alert: "#b91c1c"
  status-alert-bg: "#fef2f2"
  status-alert-border: "#fecaca"
typography:
  display:
    fontFamily: "Archivo, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(2.1rem, 4.8vw, 3.85rem)"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Archivo, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(1.65rem, 3vw, 2.35rem)"
    fontWeight: 800
    lineHeight: 1.08
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Archivo, Segoe UI, system-ui, sans-serif"
    fontSize: "1.04rem"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "0.01em"
  body:
    fontFamily: "Work Sans, system-ui, sans-serif"
    fontSize: "0.96rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Work Sans, system-ui, sans-serif"
    fontSize: "0.72rem"
    fontWeight: 700
    letterSpacing: "0.06em"
rounded:
  sm: "6px"
  md: "10px"
  lg: "14px"
  pill: "9999px"
spacing:
  xs: "0.4rem"
  sm: "0.75rem"
  md: "1.25rem"
  lg: "2rem"
  xl: "3rem"
components:
  button-primary:
    backgroundColor: "{colors.emerald-action}"
    textColor: "{colors.surface-white}"
    rounded: "{rounded.sm}"
    padding: "0.68rem 1.35rem"
  button-primary-hover:
    backgroundColor: "{colors.emerald-action-hover}"
  button-secondary:
    backgroundColor: "{colors.surface-white}"
    textColor: "{colors.stone-body}"
    rounded: "{rounded.sm}"
    padding: "0.68rem 1.25rem"
  input-field:
    backgroundColor: "{colors.stone-canvas}"
    textColor: "{colors.stone-ink}"
    rounded: "{rounded.sm}"
    padding: "0.6rem 0.8rem"
  card-surface:
    backgroundColor: "{colors.surface-white}"
    textColor: "{colors.stone-body}"
    rounded: "{rounded.md}"
    padding: "1.2rem"
---

# Design System: PonyCafe POS

## Overview

**Creative North Star: "La Barra Editorial del Campus"**

PonyCafe une dos mundos complementarios sobre una misma arquitectura de piedra cálida y café tostado: una vitrina editorial de cafetería de especialidad en la portada (`index.html`) y el catálogo (`catalog.html`), y una consola operativa limpia y sin distracciones en caja (`cart.html`) y barra (`vendor.html`). La jerarquía descansa en titulares en mayúsculas con `Archivo`, fotografía cenital circular real en el menú y superficies planas delimitadas por líneas de 1px.

Se rechazan los ornamentos innecesarios: cero emojis como sistema de iconos, cero etiquetas decorativas encima de títulos principales, cero bordes laterales gruesos y cero tarjetas con doble elevación (borde + sombra).

**Key Characteristics:**
- Paleta cálida institucional estricta (`--stone-*` y `--amber-*`) con contraste alto sobre café tostado (`#451a03`).
- Fotografía cenital circular de producto que sobresale sobre el borde superior de cada tarjeta del menú.
- Barra inferior dividida en catálogo que une precio tabular y botón `+` dentro de un mismo marco.
- Separación explícita entre vitrina editorial (`index.html`, `catalog.html`) y modo operativo rápido (`cart.html`, `vendor.html`).

## Colors

Paleta cálida de papel piedra y tueste ámbar, con acentos semánticos estrictamente limitados a estados operativos.

### Primary
- **Espresso Roast** (`#451a03`): Superficies oscuras editoriales (cinta de especialidades, pie de página, botones primarios activos y titulares principales).
- **Amber Roast** (`#78350f`): Estado hover de acciones primarias y botón principal de cobro en caja.
- **Amber Crema** (`#92400e`): Bordes activos al enfocar controles e indicadores de enfoque de teclado.
- **Amber Gold** (`#f59e0b`): Puntos separadores en la cinta oscura y paso activo del rastreador.
- **Amber Tint / Cream** (`#fef3c7` / `#fffbeb`): Fondos suaves para badges de categoría café, notas de barra y comandas programadas.

### Neutral
- **Stone Canvas** (`#fafaf9`): Lienzo principal de toda la aplicación.
- **Stone Surface** (`#f5f5f4`): Contenedor del hero editorial, encabezados de tablas y campos de entrada en reposo.
- **Stone Border / Stroke** (`#e7e5e4` / `#d6d3d1`): Líneas estructurales de 1px que definen jerarquía sin sombras.
- **Stone Muted** (`#78716c`): Metadatos, horarios y etiquetas secundarias.
- **Stone Body / Ink** (`#292524` / `#1c1917`): Texto principal y encabezados de tabla con contraste superior a 10:1.
- **Surface White** (`#ffffff`): Tarjetas de menú, paneles de resumen, comandas y modales.

### Semantic & Primary Actions
- **Emerald Action** (`#047857` / hover `#065f46`): Reservado exclusivamente para botones de acción primaria (`.btn-cart-link`, `.hero-search-btn`, `.btn-hero-primary`, `.btn-add`, `.btn-checkout`, `.btn-primary-action`, `.btn-vendor-save`, `.btn-vendor-primary`, botones activos de comandas) con texto `#ffffff` (contraste AA/AAA superior a 5.4:1).
- **Status Ready** (`#047857`): Beca Alimenticia validada, pedido listo en barra y conexión activa a PostgreSQL.
- **Status Alert** (`#b91c1c`): Productos agotados, órdenes canceladas y errores de validación.

**The Single-Palette Rule.** Toda superficie estructural se construye exclusivamente con `--stone-*` y `--amber-*`; `--emerald-700`/`--emerald-800` se reservan a botones de acción primaria y estados positivos, y `--red-*` a alertas/cancelaciones.

## Typography

**Display Font:** `Archivo` (pesos 600, 700, 800; respaldo `Segoe UI, system-ui, sans-serif`)
**Body Font:** `Work Sans` (pesos 400, 500, 600, 700; respaldo `system-ui, sans-serif`)

**Character:** `Archivo` entrega titulares compactos en mayúsculas con personalidad de barra editorial y números tabulares limpios; `Work Sans` garantiza lectura rápida en comandas, formularios y precios durante horas pico.

### Hierarchy
- **Display** (800, `clamp(2.1rem, 4.8vw, 3.85rem)`, line-height 0.98, tracking `-0.025em`): Titular principal del hero en portada.
- **Headline** (800, `clamp(1.65rem, 3vw, 2.35rem)`, line-height 1.08, tracking `-0.02em`): Encabezados de página (`Nuestro Menú`, `Carrito de Compras`).
- **Title** (800, `1.04rem`–`1.35rem`, line-height 1.2): Nombres de producto en mayúsculas, títulos de sección y encabezados de modal.
- **Body** (400–600, `0.86rem`–`0.96rem`, line-height 1.55, máximo `48ch–55ch` en subtítulos): Descripciones de producto, textos de ayuda y contenido de tickets.
- **Label** (700, `0.68rem`–`0.76rem`, uppercase, tracking `0.05em`–`0.08em`): Etiquetas de KPIs, formularios y encabezados de tabla.

**The Tabular Figures Rule.** Todo precio, folio, subtotal, reloj de barra y contador usa `font-variant-numeric: tabular-nums` para evitar saltos visuales al actualizar datos.

## Layout

Contenedor centrado de `76rem` para vistas de cliente (`index.html`, `catalog.html`, `cart.html`) y `82rem` para la consola de barra (`vendor.html`). El encabezado de 3 zonas permanece fijo en la parte superior (`sticky`). El hero editorial combina 3 columnas en escritorio (`190px 1fr 190px`) y colapsa limpiamente a 1 columna en móvil; la rejilla de catálogo escala de 1 → 2 → 3 → 4 columnas con separación vertical amplia (`3.75rem`) para dar aire a las fotografías circulares flotantes. En `cart.html` la columna de resumen es fija (`sticky`) a partir de `1024px`.

## Elevation & Depth

Las superficies en reposo son planas y se separan por contraste tonal y bordes nítidos de `1px solid var(--stone-200)`. Las sombras suaves se reservan únicamente para tres capas reales de profundidad: fotografías circulares de producto sobre el borde de tarjeta (`--shadow-photo`), modales centrados (`--shadow-modal`) y notificaciones toast (`--shadow-toast`).

**The One-Elevation Rule.** Ninguna tarjeta combina borde de 1px con sombra difusa en reposo; las tarjetas viven en plano con borde y responden al hover cambiando su borde a `--amber-800`.

## Shapes

Geometría arquitectónica precisa con esquinas contenidas: `6px` en botones, entradas y barras divididas; `10px` en tarjetas, paneles y tablas; `14px` en hero y modales; y `9999px` reservado estrictamente a fotografías circulares de producto, emblema del logo y píldoras compactas de estado/filtro.

## Components

### Buttons
- **Shape:** Rectángulo arquitectónico (`6px`).
- **Primary:** Fondo `#047857` (`--emerald-700`) con texto `#ffffff`, hover en `#065f46` (`--emerald-800`), relleno `0.68rem 1.35rem`.
- **Hover / Focus:** Transición de `180ms` en fondo y foco visible de `2px solid #92400e` con desplazamiento `2px`.
- **Secondary:** Fondo `#ffffff`, borde `1px solid #d6d3d1`, texto `#292524`; hover a `#f5f5f4`.

### Cards / Containers
- **Corner Style:** `10px` (`--radius-md`).
- **Background:** `#ffffff` sobre lienzo `#fafaf9` (o `#fffbeb` para comandas programadas activas).
- **Border:** `1px solid #e7e5e4`.
- **Catalog Signature Card:** Fotografía cenital circular de `132px x 132px` con margen superior negativo (`-3rem`), anillo `4px solid #fafaf9` y barra inferior unificada (`[ precio ] [ + ]`) enmarcada en `1px solid #d6d3d1`.

### Inputs / Fields
- **Style:** Fondo `#fafaf9`, borde `1px solid #d6d3d1`, radio `6px`, relleno `0.6rem 0.8rem`.
- **Focus:** Borde `#92400e` y fondo `#ffffff`.

### Navigation
- Encabezado fijo de 3 zonas (marca a la izquierda, 4 enlaces centrales con estado activo en `#fef3c7`, acciones `Rastrear` y `Carrito` a la derecha). En pantallas menores a `640px`, los enlaces pasan a una segunda fila ordenada con separador superior de 1px.

## Do's and Don'ts

### Do:
- **Do** usar iconos SVG inline consistentes de trazo `1.75px–2px` heredando `currentColor`.
- **Do** aplicar `font-variant-numeric: tabular-nums` en cualquier monto, folio, cantidad o reloj.
- **Do** mantener un respaldo visual limpio por categoría con SVG cuando un producto no tenga fotografía.

### Don't:
- **Don't** usar emojis como iconos de interfaz ni etiquetas kicker encima de encabezados principales.
- **Don't** agregar bordes laterales gruesos (`>1px`) ni combinar sombra difusa con borde en tarjetas planas.
- **Don't** introducir colores fuera de `--stone-*` y `--amber-*` salvo `--emerald-*` y `--red-*` en estados operativos.
