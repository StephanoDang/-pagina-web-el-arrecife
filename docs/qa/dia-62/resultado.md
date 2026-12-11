# Día 62 — Usabilidad del Backoffice (formularios y tablas)

Fecha de trabajo: viernes 11/12/2026 (bloque del viernes tras la reprogramación por los feriados del 08 y 09/12). Objetivo: probar la usabilidad del panel con las tareas diarias del restaurante y registrar los problemas al crear platos y procesar pedidos.

## Cómo se probó

[revisar-usabilidad-panel.mjs](revisar-usabilidad-panel.mjs) (Playwright + Chrome) hace 13 tareas en escritorio (1280 × 800) y móvil (390 × 844). Por cada tarea registra si se completa, cuántas acciones necesita y qué se observa. Además mide si la página o las tablas se desbordan y si hay controles de menos de 44 px. Supabase se simula con datos ficticios ([../dia-61/supabase-simulado.mjs](../dia-61/supabase-simulado.mjs)). Resultados en [resultados.json](resultados.json).

Es una revisión guiada por tareas, hecha por el desarrollador con un script. **No es una prueba con el personal del restaurante**, que sigue pendiente.

## Tareas

| Tarea | Acciones | Resultado |
|---|---:|---|
| Iniciar sesión desde `/admin/pedidos` | 3 | Vuelve a la sección pedida. |
| Pedido pendiente → en preparación → entregado | 2 | Correcto, con aviso «PED-…: Entregado.» |
| Ver detalle de un pedido con delivery | 2 | Muestra dirección, teléfono, productos y total. |
| Filtrar el historial por estado (tabla) | 2 | 2 filas, las esperadas. |
| Confirmar una reserva | 1 | Correcto. |
| Cancelar una reserva | 2 | Ahora pide confirmación (antes 1 acción y sin confirmar). |
| Filtrar reservas pendientes | 1 | Mensaje claro cuando no hay resultados. |
| Ir a la última página de platos | 8 | «161–173 de 173» (antes «161–180 de 173»). |
| Crear un plato con precio inválido y corregirlo | 7 | Error claro y el foco va al campo del precio. Acepta coma decimal. |
| Buscar y editar el plato | 4 | Correcto. |
| Desactivar y reactivar el plato | 3 | Pide confirmación para desactivar; reactivar es directo. |
| Cerrar sesión y volver a `/admin` | 1 | Pide login. |

Todas las tareas se completan en los dos tamaños y no hubo errores de JavaScript.

## Problemas encontrados y corregidos

1. **La paginación de platos mostraba un rango falso** en la última página: «161–180 de 173» con 13 filas. Se añadió `formatPageRange` en `adminDishFilters.ts`, con una prueba unitaria.
2. **Cancelar una reserva no pedía confirmación.** Un toque accidental en «Cancelar», junto a «Confirmar», anulaba la reserva y el panel no permite deshacerlo. Ahora se abre «Confirmar cancelación», con el nombre, la fecha y la hora, y los botones «Volver» y «Cancelar reserva» ([captura](reserva-cancelar-movil.png)). Es el mismo patrón que al desactivar un plato.
3. **En móvil, la vista de tabla de pedidos desbordaba la página** porque los campos de fecha no se encogían. Ahora la tabla se desplaza dentro de su caja, como las demás (`AdminOrderManagementPage.css`).
4. **Tras un error de validación, el foco se quedaba en «Guardar plato».** Ahora pasa al primer campo con error.
5. **Doble punto en la hora**: «actualizados a las 2:15 p. m..». Corregido en `AdminSyncStatus.tsx`.
6. **«Entorno de demostración» en la barra lateral aunque el panel estuviera conectado.** Ahora muestra «Conectado al servicio» cuando hay Supabase.
7. **Botones repetidos sin contexto para lectores de pantalla.** «Ver detalle», «Editar», «Desactivar», «Reactivar», «Confirmar» y «Cancelar» ahora incluyen el código del pedido, el plato o el cliente (por ejemplo, «Ver detalle PED-2B3C4D5E»). El texto visible no cambia.
8. **Controles de 36–42 px.** Botones, campos, selectores, «Cerrar sesión», la «X» de los modales, la paginación y la navegación móvil pasan a 44 px de alto como mínimo, igual que en la web pública.

## Observaciones sin cambiar (decisión del restaurante)

- **Los cambios de estado de un pedido no se pueden deshacer** y «Marcar entregado» no pide confirmación. Es rápido para la cocina, pero un toque equivocado no se puede revertir desde el panel. Preguntar al restaurante si prefiere confirmación o un «Deshacer» de unos segundos.
- **El resumen del panel no muestra cifras**, como los pedidos pendientes o las reservas de hoy; solo tiene accesos directos.
- **Un plato nuevo se crea con una sola presentación («Única»)** y el formulario solo edita el precio de la primera. Para platos con varios tamaños hay que hacerlo desde Supabase.
- **En móvil, las tablas de reservas y platos se desplazan en horizontal** dentro de su caja (693 y 566 px de contenido en 356 px). Se puede usar, pero una vista en tarjetas sería más cómoda si el personal gestionará desde el teléfono.
- En algunas capturas, el botón «Tabla» o «Tablero» aparece a medio colorear porque se tomaron durante la transición de 140 ms. El estado es correcto.

## Pendiente

- Prueba con el personal del restaurante en su propio teléfono, con el proyecto real.
- Decidir sobre los puntos anteriores con el restaurante.
