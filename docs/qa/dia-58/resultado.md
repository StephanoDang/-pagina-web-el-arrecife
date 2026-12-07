# Día 58 — Ajustes de UI en pantallas pequeñas

Fecha de trabajo: domingo 06/12/2026 (bloque previsto para el viernes 04/12). Objetivo: corregir lo que encontró el QA del día 57 y comprobar tamaños de controles y legibilidad en móviles.

## Cambios

- **Añadir desde la carta.** Cada presentación disponible tiene un botón «Añadir» (`src/components/DishCard.tsx`). En platos con varias presentaciones aparece al abrir «N opciones». Debajo del precio se muestra «N en tu carrito». Los platos no disponibles no tienen botón. El nombre accesible del botón incluye el plato y la presentación («Añadir Cebiche de Pescado, Personal, al carrito»). A ≤ 374 px el botón queda solo con «+» (44 × 44 px).
- **Controles del carrito.** El panel (`src/components/CartDrawer.tsx`) tiene −/+ de 44 × 44 px, cantidad anunciada y «Eliminar». «−» se desactiva en 1, para que no se borre una línea por error. Al eliminar, el foco pasa a la siguiente línea o al panel. Se añadió «Continuar con el pedido» (→ `/pedidos`), y «Seguir viendo la carta» queda como enlace secundario. Ya no se muestra la presentación «Única».
- **Encabezado de la carta.** La línea decorativa (`.menu-hero::after`) se oculta en anchos de hasta 900 px, donde cruzaba el texto.
- **Buscador.** El texto de ayuda pasa a «Plato, bebida o ingrediente», que cabe completo a 320 px.
- **Títulos de categoría.** «CEBICHES TRADICIONALES» se partía a mitad de palabra («TRADICIONALE / S») a 320 px. Ahora el corte es por palabras, con guiones si hacen falta, y el título baja a 20 px en anchos de hasta 374 px.
- **Legibilidad.** Los textos de 10–11 px pasan a 12 px: contador de opciones de cada categoría, cierre de la carta, grupos de categorías y «Encuentra tu favorito». Solo el sello decorativo del encabezado (oculto a lectores de pantalla) conserva letras de 7–9 px.

## Cómo se probó

Script [revisar-ui.mjs](revisar-ui.mjs) (Playwright + Google Chrome, emulación táctil) en 320 × 568, 360 × 800, 375 × 812, 390 × 844, 414 × 896, 667 × 375 y 768 × 1024. En cada tamaño:

1. Mide en la carta y el panel del carrito todos los controles visibles de menos de 44 × 44 px, los textos visibles de menos de 12 px y el desplazamiento horizontal.
2. Hace el flujo real: añade dos veces un plato de presentación única, abre las opciones de otro y añade una, abre el carrito, pulsa +, pulsa − dos veces y elimina una línea.

## Resultados

- **35/35 comprobaciones correctas** tras las correcciones: ningún control menor de 44 px, ningún texto menor de 12 px y sin desplazamiento horizontal. En la primera pasada, 21 comprobaciones fallaban solo por textos de 10–11 px.
- **Flujo correcto en los 7 tamaños:** «2 en tu carrito» en la tarjeta, contador del encabezado en 3, cantidad 2 → 3 → 1, «−» desactivado en 1, una línea tras eliminar, foco en el siguiente «Eliminar» y enlace a `/pedidos` presente. Detalle en [resultados.json](resultados.json).
- Sin errores de consola, aparte de los `ERR_NAME_NOT_RESOLVED` hacia Supabase ya conocidos (filtrados).
- `npm test` 153 aprobadas, `npm run lint` y `npm run build` correctos.

Capturas a 320 px y en horizontal: `carta-*`, `carta-anadido-*`, `carta-opciones-*`, `carrito-*` y `carrito-editado-*`.

## Pendiente

- Prueba en teléfono físico (táctil real, teclado virtual, barra del navegador).
- A 320 × 568, con el pie del carrito (IGV, total y dos botones) solo se ven una o dos líneas a la vez. Se puede desplazar, pero convendría compactar el pie en pantallas bajas si molesta en un teléfono real.
