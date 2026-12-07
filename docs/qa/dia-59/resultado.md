# Día 59 — Persistencia del estado al recargar y errores de conexión

Fecha de trabajo: domingo 06/12/2026 (bloque previsto para el sábado 05/12).

## Bugs encontrados

1. **El carrito se perdía al recargar.** `CartProvider` solo leía el carrito del borrador del pedido, que se guarda al generar el resumen en `/pedidos`. Lo añadido desde la carta desaparecía al recargar, al cerrar la pestaña o si el móvil descartaba la página. Hasta el día 58 no había forma de añadir productos desde la web, así que el fallo no se había visto.
2. **La reserva enviada sin respuesta se perdía al recargar (modo conectado).** Si fallaba la red y se recargaba la página, el formulario quedaba vacío. Además, el reintento creaba un `request_id` nuevo, así que si la primera solicitud sí había llegado, la reserva podía duplicarse. En modo local, el resumen guardado se recuperaba, pero los campos aparecían vacíos.

## Correcciones

- `src/data/cartStorage.ts`: el carrito se guarda en LocalStorage (`el-arrecife:cart:v1`, solo plato, presentación y cantidad) cada vez que cambia. Al cargarlo se descartan solo las líneas mal formadas o repetidas. Los productos retirados se conservan para que el panel los muestre como «no disponible». Si el navegador bloquea el almacenamiento, el carrito sigue funcionando en memoria. Si no hay carrito guardado, se usan las líneas del último borrador de pedido, como antes.
- `src/context/CartProvider.tsx`: guarda los cambios y sincroniza las demás pestañas abiertas con el evento `storage`.
- `src/data/reservationPending.ts` y `src/pages/ReservationPage.tsx`: antes de enviar una reserva, se guardan los datos y el `request_id`. Al recargar, el formulario se rellena y se avisa: «Recuperamos tu solicitud anterior, pero no sabemos si llegó al restaurante. Vuelve a enviarla: si ya había llegado, no se duplicará.» El reintento usa el mismo `request_id`. Los datos se borran cuando el restaurante confirma la recepción. En modo local, el formulario también se rellena con la reserva guardada.
- Pedidos: no hizo falta cambiar nada. El borrador y el identificador de envío ya se recuperaban. Se verificó en el navegador.

## Cómo se probó

- Pruebas unitarias: `tests/cart-storage.test.mjs` (8) y `tests/reservation-pending.test.mjs` (4). Cubren recarga, carrito vacío frente a borrador antiguo, datos dañados, líneas repetidas, almacenamiento bloqueado y que solo se guarden los campos necesarios.
- Script [revisar-persistencia.mjs](revisar-persistencia.mjs) (Playwright + Google Chrome, 375 × 812 táctil). **Todas las peticiones a Supabase se cortan** con `context.route`: simula una red caída y garantiza que no se envió ningún pedido ni reserva real (20 peticiones bloqueadas).

## Resultados — 13/13 correctas

| Caso | Resultado |
| --- | --- |
| Carta sin conexión: aviso con «Reintentar» y carta de referencia visible | ✔ |
| Carrito conservado al recargar la carta (3 → 3) y mismas líneas en el panel | ✔ ✔ |
| Segunda pestaña abre con el mismo carrito; un cambio en una se refleja en la otra sin recargar | ✔ ✔ |
| Producto añadido sin conexión se conserva al volver y recargar | ✔ |
| Pedido con red caída: error reintentable y nunca «Pedido recibido» | ✔ |
| Tras recargar: resumen, datos de contacto y carrito recuperados; mismo identificador de envío | ✔ ✔ |
| Reserva con red caída: error reintentable y solicitud guardada | ✔ |
| Tras recargar: formulario relleno, aviso de solicitud sin confirmar y reintento con el mismo `request_id` | ✔ ✔ |
| Carrito o reserva dañados en el navegador no rompen la web (0 errores de página) | ✔ |

Detalle en [resultados.json](resultados.json). Capturas: `pedido-error-375x812.png`, `pedido-recuperado-375x812.png`, `reserva-recuperada-375x812.png`.

`npm test` 153 aprobadas (141 + 12 nuevas), `npm run lint` y `npm run build` correctos.

## Pendiente

- Repetir con el proyecto Supabase real: que el reintento con el mismo `request_id` devuelva la misma reserva o el mismo pedido (`duplicate: true`) cuando el primer envío sí llegó.
- **Datos personales:** la solicitud de reserva pendiente guarda nombre y teléfono en el navegador hasta que se confirma la recepción, igual que el borrador del pedido. Hay que incluirlo en la decisión pendiente sobre el aviso de privacidad y el plazo de conservación.
