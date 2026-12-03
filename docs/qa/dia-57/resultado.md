# Día 57 — QA responsive de la carta y el checkout

Fecha: jueves 03/12/2026. Revisión de la carta pública (`/carta`), el checkout (`/pedidos`) y el panel del carrito en anchos de móvil, horizontal y tableta, buscando sobre todo desplazamiento horizontal y elementos que se salgan o se tapen.

## Cómo se probó

- Script [revisar-responsive.mjs](revisar-responsive.mjs) con Playwright y Google Chrome 158 (`channel: 'chrome'`), sobre `npx vite --port 5199`. Emulación móvil táctil (`isMobile`, `hasTouch`, escala 2).
- Siete tamaños: 320 × 568, 360 × 800, 375 × 812, 390 × 844, 414 × 896, 667 × 375 (horizontal) y 768 × 1024.
- Diez estados por tamaño: carta (inicio, mitad, opciones de un plato abiertas, final); checkout vacío y con errores de validación; checkout con carrito y delivery, resumen de la orden, recojo seleccionado; panel del carrito abierto.
- En cada estado se compara `scrollWidth` con el ancho visible y se listan los elementos visibles que salen del viewport (ignorando los recortados a propósito por un contenedor con `overflow`). En el panel del carrito también se comprueba que quede dentro de la pantalla.
- Para el checkout con productos se crea un borrador local con los módulos de la web: 5 líneas, los dos platos de nombre más largo (p. ej. «Panceta al Cilindro con Fetuchinis a la Huancaína»), cantidad 12 en la primera línea, nombre y dirección ficticios largos. **No se envía ningún pedido.**
- Capturas a 320 × 568 y 667 × 375 inspeccionadas visualmente.

## Resultados

- **70 de 70 comprobaciones correctas:** sin desplazamiento horizontal ni elementos fuera de pantalla en ningún tamaño ni estado. Detalle en [resultados.json](resultados.json).
- **Defecto encontrado y corregido — cabecera a 320 px:** el botón «Reservar» tapaba el final de la marca «el arrecife». No lo detectaba la medición de desbordamiento porque era una superposición dentro de la pantalla, no una salida. Corrección en `src/App.css`: para anchos de hasta 374 px se reducen el tamaño de la marca (24 → 21 px), el espaciado de letras y el relleno de «Reservar». Medido tras el cambio: separación de 30 px a 320, 50 px a 360 y ningún solape entre 320 y 700 px. Captura: [cabecera-corregida-320x568.png](cabecera-corregida-320x568.png). El botón del carrito conserva 44 × 44 px.
- **Errores de consola:** 37, todos `net::ERR_NAME_NOT_RESOLVED`. Vienen de las peticiones a Supabase: la URL de `.env.local` no se resuelve en este equipo, así que la web usa la carta y el modo local de respaldo. No afectan al diseño, pero confirman que la conexión real sigue sin probar.
- `npm run lint` y `npm run build` correctos (sigue el aviso de chunk > 500 kB); `npm test`: 141 aprobadas.

## Observaciones para el día 58 (ajustes de UI)

- **No se pueden añadir productos desde la carta.** `useCart` tiene `addItem`, `setQuantity` y `removeItem`, pero ningún componente los usa (tampoco en el historial de Git): la carta solo muestra precios y el panel del carrito no tiene controles de cantidad ni eliminar. Un cliente real no puede llenar el carrito, así que el checkout con productos solo se pudo probar con un borrador preparado. Es el hallazgo más importante del día.
- En horizontal (667 px), la línea decorativa del encabezado de la carta (`.menu-hero::after`) cruza el texto «y algo para cada antojo». Es tenue, pero conviene moverla u ocultarla entre 500 y 900 px.
- A 320 px el texto de ayuda del buscador se corta («Busca un plato, bebida o ingre…»). Se entiende, pero se podría acortar.
- Al desplazarse por la carta, el buscador fijo tapa parte del título de la categoría actual. Es el comportamiento esperado de un elemento fijo; revisar si molesta en un teléfono real.

## Alcance

Emulación en Chrome de escritorio; no sustituye la prueba en un teléfono físico (teclado virtual, barra del navegador, áreas seguras, selectores nativos), que sigue pendiente. No se revisaron `/reservas` ni el panel administrativo (no forman parte del objetivo del día).

Mensaje sugerido: `fix: keep header brand and reserve button from overlapping on 320px screens`.
