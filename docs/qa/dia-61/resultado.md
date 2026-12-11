# Día 61 — Auditoría de accesibilidad (Lighthouse) y corrección de contrastes y etiquetas

Fecha de trabajo: viernes 11/12/2026 (bloque del jueves 10/12 tras la reprogramación por los feriados del 08 y 09/12). Objetivo: auditar la accesibilidad con Lighthouse, corregir contrastes y etiquetas y comprobar foco, nombres accesibles y contraste después de los cambios.

## Cómo se probó

- **Lighthouse 13.8.0**, categoría Accesibilidad, en móvil y escritorio, sobre la compilación de producción (`vite preview`): portada, carta, pedido, reserva y acceso al panel. Son 10 informes. Resumen de antes y después en [lighthouse.json](lighthouse.json).
- **axe-core 4.14.1**, el motor de las auditorías de Lighthouse, con [auditar-accesibilidad.mjs](auditar-accesibilidad.mjs) (Playwright + Chrome) a 1280 × 800 y 390 × 844. Revisa 17 estados por tamaño (34 en total), incluidos los que Lighthouse no alcanza: carrito abierto con un producto, formularios de pedido y reserva con errores, login con error y el panel completo (resumen, pedidos en tablero y tabla, detalle de pedido, reservas, carta, nuevo plato con errores y confirmación de desactivación). Se activó también la regla `target-size` (WCAG 2.2).
- **Teclado:** enlace de salto de la web y del panel, indicador de foco en 25 tabulaciones por la carta, foco dentro de los modales y vuelta del foco al cerrarlos con Escape.
- **Panel sin tocar el proyecto real:** [supabase-simulado.mjs](supabase-simulado.mjs) intercepta todas las peticiones a Supabase y responde con una sesión de administrador y datos ficticios. No se envió nada al proyecto real.

## Resultados

| | Antes | Después |
|---|---|---|
| Lighthouse, portada (móvil / escritorio) | 96 / 96 | 100 / 100 |
| Lighthouse, carta, pedido, reserva y acceso al panel | 100 | 100 |
| axe: reglas incumplidas (34 estados) | 3 | 0 |
| Pruebas de teclado | 3/5 | 5/5 |

## Problemas encontrados y corregidos

1. **Puntos del carrusel de la portada demasiado pequeños** (Lighthouse `target-size`). Medían 14 × 14 px y sus áreas táctiles ampliadas se solapaban. Ahora cada botón mide 44 × 44 px y el punto de 14 px se dibuja dentro (`src/pages/HomePage.css`). El aspecto no cambia, solo hay más separación entre puntos ([captura](inicio-puntos-carrusel-390.png)).
2. **Nombre accesible del logo distinto del texto visible** (`label-content-name-mismatch`, WCAG 2.5.3) en la cabecera, el pie y el panel. Un lector de pantalla anunciaba «El Arrecife, ir al inicio», pero se ve «El Arrecife de Mamafé», y quien usa control por voz dice lo que ve. Se quitó el `aria-label` y el enlace usa su texto visible con un espacio entre las dos líneas (`Header.tsx`, `Footer.tsx`, `AdminLayout.tsx`).
3. **Contraste insuficiente** (`color-contrast`, WCAG 1.4.3). Las etiquetas superiores del panel (`.admin-eyebrow`) estaban en 4,30:1 y ahora en 4,91:1. «(opcional)» en el formulario de platos pasó de 4,33:1 a 5,83:1.
4. **El buscador de la carta no mostraba un foco perceptible**. El contorno tenía un 10 % de opacidad. Ahora es de 2 px, sólido y separado del campo (`src/pages/MenuPage.css`).
5. **«Saltar al contenido» del panel no movía el foco**. Era un `Link` del router: cambiaba la URL a `#admin-main`, pero el foco seguía en el enlace. Ahora es un enlace normal y el foco pasa al contenido.

## Revisado sin cambios

- Lighthouse y axe no detectan contraste con fondo degradado. Afecta a los textos de los huecos de foto provisionales de la portada (dentro de un `role="img"` y temporales hasta que lleguen las fotos) y a casos donde otro elemento tapa el fondo. Las letras de los iconos del panel son decorativas (`aria-hidden`).
- En los modales del panel, el foco entra en el diálogo y vuelve al botón que lo abrió. El enlace de salto de la web pública funciona.

## Pendiente

- Probar con un lector de pantalla real (NVDA en Windows o TalkBack en Android) y en un teléfono físico. Esta auditoría es automática y con teclado.
- Repetir Lighthouse sobre la URL publicada cuando se despliegue (días 68–69).
