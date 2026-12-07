# Día 60 — Optimización de imágenes y lazy loading

Fecha de trabajo: lunes 07/12/2026. Objetivo: optimizar la carga de imágenes (simuladas, porque el restaurante aún no entrega fotos), aplicar carga diferida y comparar la carga antes y después.

## Cambios

- **Fotos adaptables de la carta** (`src/data/imageSources.ts`, `src/components/DishCard.tsx`). Las fotos se alojarán en Cloudinary (decisión del 23/11). Para una URL de Cloudinary, la tarjeta ofrece al navegador versiones de 320, 480, 640, 960 y 1280 px en el formato más ligero que admita (`f_auto`), con calidad automática (`q_auto`) y sin ampliar nunca el original (`c_limit`). `sizes` describe el ancho real de la tarjeta en cada diseño (una columna hasta 500 px y dos por encima). Se respetan las transformaciones que ya traiga la URL, como un recorte. Otras URL se usan tal cual. 5 pruebas unitarias nuevas.
- **Espacio reservado** para cada foto: `width` y `height` con proporción 16:9, `decoding="async"` y un fondo neutro mientras llega. Se mantiene `loading="lazy"`.
- **Páginas descargadas aparte** (`src/pages/lazyPages.ts`, `src/lazyPage.ts`, `src/App.tsx`). La descarga inicial solo incluye la portada. La carta, el pedido, la reserva y el panel se descargan por separado. Cuando el navegador queda libre tras la primera carga, se adelantan la carta, el pedido y la reserva (no el panel, ni con el ahorro de datos activado), así que navegar a ellas sigue siendo inmediato.
- **Entrada directa a una página** (`src/main.tsx`). Si se abre directamente `/carta`, `/pedidos`, `/reservas` o `/admin`, se pide el código de esa página antes del primer render. Sin esto, React 19 mostraba «Cargando…» y luego esperaba al menos 300 ms más antes de enseñar la página: en escritorio, el primer plato tardaba 540 ms más que antes.
- **Aviso de carga y de fallo** (`src/components/PageLoader.tsx`, `App.css`). «Cargando…» solo aparece si la página tarda más de 0,4 s y ocupa la pantalla. En la primera medición era más bajo y el pie de página saltaba al llegar la carta (CLS 0,32). Si una página no se puede descargar, por una red caída o una versión nueva publicada, se muestra «No se pudo cargar esta sección» con «Volver a cargar». El encabezado y el pie se mantienen, y el aviso desaparece al ir a otra página.

## Cómo se probó

[medir-carga.mjs](medir-carga.mjs) compara dos compilaciones en modo local: «antes», el commit `cc9e819`, y «después», con estos cambios. Usa Playwright y Google Chrome en móvil (375 × 812, 2×) y escritorio (1366 × 768). Los tiempos son la mediana de 3 repeticiones, con la caché vacía.

- **Fotos simuladas.** A los 173 platos se les pone una URL de Cloudinary ficticia. El script responde como lo haría Cloudinary: sin transformaciones, la foto original (JPEG de 2400 × 1350, ≈ 770 kB); con `w_N`/`f_auto`, una WebP de N px. Las imágenes son lienzos con formas difuminadas y grano, así que pesan como una foto, aunque no igual.
- **Red simulada.** Todas las respuestas comparten un enlace de 1,6 Mbit/s con 150 ms de latencia, parecido a una 4G lenta. JS, CSS y HTML se cuentan comprimidos con gzip.
- **Casos.** (1) Portada. (2) Entrar directamente en la carta y recorrerla entera. (3) Ir de la portada a la carta tras 6 s.

[revisar-fallo-de-carga.mjs](revisar-fallo-de-carga.mjs) bloquea la descarga de la carta y comprueba el aviso y la recuperación: 5/5 correctas.

## Resultados

| | Antes | Después |
|---|---|---|
| Portada: JS + CSS iniciales (gzip) | 181 + 11 kB | 154 + 4 kB |
| Portada: carga completa (móvil / escritorio) | 1480 / 1469 ms | 1299 / 1285 ms |
| Portada: LCP (móvil / escritorio) | 1456 / 1444 ms | 1284 / 1272 ms |
| Carta: primer plato visible (móvil / escritorio) | 1624 / 1644 ms | 1652 / 1652 ms |
| Carta: fotos pedidas al abrirla, sin desplazar (móvil) | 4 fotos, 3082 kB | 4 fotos, 185 kB |
| Carta: fotos pedidas al abrirla, sin desplazar (escritorio) | 6 fotos, 4623 kB | 6 fotos, 90 kB |
| Carta recorrida entera: fotos (móvil) | 173 fotos, 133 MB (2400 px) | 173 fotos, 8,0 MB (960 px) |
| Carta recorrida entera: fotos (escritorio) | 173 fotos, 133 MB (2400 px) | 173 fotos, 2,6 MB (480 px) |
| Ancho descargado / ancho necesario | 3,5× (móvil), 5,1× (escritorio) | 1,4× (móvil), 1,0× (escritorio) |
| CLS en la carta | 0 | 0 |
| Portada → carta (tras 6 s en la portada) | 146 / 147 ms | 159 / 167 ms, sin peticiones nuevas |

- **Fotos.** Abrir la carta pide entre 17 y 50 veces menos datos en fotos, y recorrerla entera, 16 veces menos en móvil y 50 en escritorio. Con la versión anterior, ninguna de las 4–6 fotos visibles llegaba a mostrarse durante la prueba con esa red.
- **JS y CSS.** La descarga inicial de JS baja un 15 % y la de CSS un 64 %. La portada carga unos 190 ms antes. Después de 6 s se han descargado las otras páginas (177 kB de JS en total, casi lo mismo que antes), pero ya no compiten con la carga inicial.
- **Lo que no mejora.** Entrar directamente en la carta tarda lo mismo (+8 a +28 ms, dentro del ruido). El LCP de la carta sale peor (2,8 s frente a 1,5 s), pero no es comparable: en «después» el elemento más grande es una foto que sí llega, y en «antes» es un texto, porque las fotos de 770 kB no llegaban a mostrarse.
- **Ir de la portada a la carta** sigue siendo inmediato, porque la carta ya se había descargado. La diferencia de 13–20 ms es tiempo de dibujado.
- La compilación con Supabase sigue pasando de 500 kB (`index-*.js`, 542 kB sin comprimir): la mayor parte son React DOM y el cliente de Supabase, que se carga al iniciar para leer la carta.

Detalle completo en [resultados.json](resultados.json). Capturas: `carta-antes-*`, `carta-despues-*` y `fallo-de-carga-375x812.png`. `npm test` da 158 aprobadas, y `npm run lint` y `npm run build` terminan sin errores.

## Pendiente

- Repetir la medición con fotos reales en Cloudinary cuando el restaurante las entregue. Comprobar entonces que `f_auto` entrega AVIF o WebP y ajustar `sizes` si cambia el diseño de las tarjetas.
- Hoy los platos no tienen campo de foto en Supabase (`dishes` no tiene columna de imagen). Hay que añadirlo junto con la subida a Cloudinary.
- Fotos de la portada (carrusel, ambiente, plato y fachada): todavía son espacios reservados. Cuando lleguen, la primera del carrusel debe cargarse sin diferir (`fetchpriority="high"`) y el resto con `loading="lazy"`.
- Opcional: cargar el cliente de Supabase de forma diferida para bajar la descarga inicial de los 500 kB.
- Probarlo en un teléfono real con una conexión móvil.
