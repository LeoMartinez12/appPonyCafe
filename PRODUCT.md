# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Estudiantes y personal del Instituto Tecnológico de Morelia (clientes):** Consultan el menú de cafetería desde móvil o computadora entre clases, personalizan bebidas, aplican su Beca Alimenticia diaria o pagan con saldo PonyPay, programan recolecciones sin hacer fila y rastrean el avance de su pedido por folio.
- **Baristas y personal de caja (vendedores):** Operan en tablet o mostrador bajo ritmo de hora pico universitario; gestionan comandas en vivo (inmediatas y programadas), personalizaciones/notas por vaso, disponibilidad y catálogo de productos, y realizan el arqueo de turno diario.

## Product Purpose

Digitalizar el punto de venta y pedidos de las cafeterías del Instituto Tecnológico de Morelia (PonyCafe) para eliminar filas en recesos, reducir errores de preparación en barra y garantizar control auditable de ventas, saldo PonyPay y el límite diario de la Beca Alimenticia (1 uso por matrícula al día).

## Positioning

POS universitario hecho a la medida del campus IT Morelia: une menú fotográfico con personalización exacta por bebida, validación transaccional diaria de Beca Alimenticia y saldo PonyPay, recolección programada por bloque horario y consola de barra en vivo en una sola aplicación sin dependencias externas complejas.

## Operating Context

- Uso simultáneo en pantallas de mostrador/laptop para barra (`vendor.html`) y navegadores móviles/desktop para clientes (`index.html`, `catalog.html`, `cart.html`).
- Horario de servicio universitario (`07:30 – 19:30`, hora local de Morelia) con picos fuertes entre cambios de clase.
- Persistencia en PostgreSQL (`pg.Pool`) con respaldo automático en memoria cuando la BD no está activa.

## Capabilities and Constraints

- Stack fijo: Node.js + Express (`server.js`), PostgreSQL (`db.js`, `schema.sql`, `init-db.js`), HTML/CSS/JS vanilla (`index.html`, `catalog.html`, `cart.html`, `vendor.html`, `app.js`, `vendor.js`, `styles.css`).
- Precios finales con IVA incluido (sin recargos extra en caja).
- Beca Alimenticia: 20% de descuento validado por matrícula, estrictamente 1 vez por día natural en hora local.
- Métodos de pago: Efectivo, Tarjeta y PonyPay (descuento transaccional sobre saldo).
- Entregas inmediatas o programadas con mínimo 15 minutos de anticipación en hora local.
- Código fuente limpio sin comentarios innecesarios.

## Brand Commitments

- Nombre oficial: **PonyCafe** (Cafeterías del Instituto Tecnológico de Morelia).
- Emblema oficial: `PonyCafe_LOGO.jpg`.
- Paleta institucional vinculante: tonos piedra cálidos (`--stone-50` a `--stone-900`) y tostado ámbar (`--amber-50` a `--amber-950`), con semánticos funcionales `--emerald-*` y `--red-*` únicamente para estados operativos.
- Referencia de dirección editorial y composición: `Recursos/original-273de0556f7d1334a0aaee377e142836.webp` y `Recursos/original-4f3180299c843495e37cde1143b58a02.webp` (titulares display en mayúsculas, cinta oscura de especialidades, tarjetas de producto con fotografía circular cenital y barra inferior dividida precio + acción).

## Evidence on Hand

- Logotipo oficial en `PonyCafe_LOGO.jpg`.
- Set uniforme de 12 fotografías cenitales de estudio en `img/productos/` para los 12 productos semilla.
- 3 cuentas universitarias de prueba en `cuentas_ponypay` (`2024TEST`, `2024BECA`, `2024PONY`).

## Product Principles

- **Velocidad en barra sobre ornamento:** En caja (`cart.html`) y consola de vendedor (`vendor.html`), la legibilidad de modificadores, notas por bebida, horarios programados y estados siempre manda sobre la decoración.
- **Identidad editorial en vitrina:** La portada (`index.html`) y el catálogo (`catalog.html`) presentan el café y la panadería con jerarquía tipográfica clara y fotografía real sin sacrificar el pedido en 2 clics.
- **Integridad de datos en hora local:** Toda regla de negocio diaria (beca, horarios programados, arqueo del turno) se calcula en hora local del campus y con consistencia entre PostgreSQL y el modo fallback.
- **Respaldo elegante:** Cualquier producto nuevo creado sin fotografía o con enlace roto muestra un identificador visual limpio de su categoría.
