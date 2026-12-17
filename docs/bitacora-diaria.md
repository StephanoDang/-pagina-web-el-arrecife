# Bitácora diaria — El Arrecife

## Plan actualizado

- **Objetivo:** 320 horas previstas para desarrollar y poner en funcionamiento la web.
- **Periodo reprogramado de objetivos:** lunes 28 de septiembre a lunes 21 de diciembre de 2026, como previsión de calendario; cierre real sujeto al avance y a las horas efectivas.
- **Jornada:** 5 horas diarias, de lunes a sábado; domingos excluidos.
- **Objetivos planificados:** se conservan los 64 bloques originales de 5 h (**320 horas de referencia**), ahora distribuidos en 70 registros de calendario. Dos registros son permisos sin trabajo y cuatro documentan actividades complementarias sin horas confirmadas; estas últimas no se suman retrospectivamente como bloques de 5 h.
- **Feriados:** el jueves 08/10/2026 y los días martes 08/12 y miércoles 09/12/2026 se excluyen por indicación del usuario y no suman horas previstas. Los demás feriados conservan la planificación anterior hasta que se indique otro cambio. El pago y el reconocimiento de horas se registran conforme se confirmen.
- **Entorno de trabajo:** WebStorm, Vite, React y TypeScript.
- **Última actualización:** 11/12/2026. Este calendario sustituye las fechas del archivo `BitacoraActualizada.cvs.rtf` y las alternativas anteriores.

## Dónde quedé

- **Días anteriores:** días 1, 2 y 3 (28–30/09); avances del 28 y 29 corroborados por la captura de GitHub y trabajo en empresa del 30 comunicado por el usuario.
- **Último avance verificado en Git:** commit `b272868` (función `create_order`, migración correctiva y pruebas RLS con PGlite). El 30/11 quedan sin commit los días 48 (seed) a 54: carta, pedidos, reservas y estados conectados a Supabase con modo local de respaldo, estados de error/reintento y ensayo de respaldo. `npm test`: 137 aprobadas; lint y build correctos. Todo verificado localmente (PGlite y cliente simulado); ninguna comprobación contra un proyecto Supabase real porque aún no hay credenciales. Horas efectivas pendientes de registrar.
- **Avance planificado:** día 47 = 205/320 h de referencia; el día 48 suma 5 h planificadas, no horas reales confirmadas. El jueves 19/11 (día 45) queda completado según confirmación del usuario. El día 44 está implementado y registrado en Git; se corrige el estado antiguo que lo dejaba pendiente de commit. Jueves 15 y viernes 16: 0 h de trabajo en el proyecto.
- **Hecho:** inicio del proyecto, README, configuración, limpieza de plantilla, React Router, Header/Footer y carta completa: 173 productos, 270 presentaciones y 35 categorías. Días 3 y 5 dedicados a trabajo en la empresa y coordinación con el jefe. Día 13: visita a la empresa para recopilar fotos, según lo comunicado por el usuario. Día 14: formulario mínimo de datos del cliente en `/pedidos` con validaciones. Sábado 17: correcciones menores de documentación comprobadas en dos commits. Lunes 19: visita a la empresa para mostrar la página y revisar correcciones, según el usuario. Miércoles 21: apoyo en la coordinación de precios de hosting, conversación con el jefe y presentación de avances, según lo comunicado por el usuario.
- **Decisión de arquitectura (23/11, usuario):** se reemplaza Supabase por un backend propio en ASP.NET Core (.NET 10, desarrollado en Rider) desplegado en Render (plan gratuito, Docker), con PostgreSQL en Neon y fotos en Cloudinary. Motivo: volumen previsto de 10–20 reservas por semana y preferencia por servicios gratuitos. La web React se publicará en Cloudflare Pages, según el plan de costos presentado al jefe; la aprobación del jefe sigue pendiente de registrar. Primer avance sin commit: carpeta `backend/` con API, carta inicial cargada desde `src/data/menu.ts` (35 categorías, 173 platos, 270 presentaciones), endpoints `/api/health` y `/api/menu`, migración EF Core para PostgreSQL, Dockerfile, `render.yaml` y 4 pruebas xUnit aprobadas. Las migraciones de `supabase/` quedan como referencia de reglas hasta trasladarlas al backend. Los «eventos» mencionados en la presentación son alcance nuevo, pendiente de aprobación.
- **Pendientes consolidados:** ver [pendientes por hacer](pendientes-por-hacer.md), preparado como traspaso técnico y con dependencias que requieren confirmación del usuario/restaurante. Los días 49–54 están implementados y verificados localmente; sus pruebas con el servicio real siguen abiertas.
- **01–02/12:** el martes 01 el usuario visitó la empresa (sin commits). El miércoles 02 se unió `main` (Supabase) con `feature/full-design` (merge `89f9810`) y se hicieron en modo local los objetivos de integración de los días 55 y 56: `tests/integration-flows.test.mjs` (pedido y reserva de cliente → dos sesiones del panel), sin commit. `npm test`: 141 aprobadas; lint y build correctos. Falta repetirlo con Supabase real y decidir entre Supabase y ASP.NET. El 03/12 se pasó `feature/full-design` a `main` (fast-forward, sin push) y se hizo el día 57: QA responsive de carta y checkout en emulación (70/70 sin desbordamiento) y corrección del solape de la cabecera a 320 px. Hallazgo: la carta no tiene botones para añadir al carrito. Siguiente: día 58 (ajustes de UI en pantalla pequeña).
- **Datos recibidos:** menú de febrero de 2026 con precios, categorías y direcciones de dos sedes; fuente conservada en [menú recibido](menu_arrecife_mamafe.md).
- **Datos confirmados:** propietario, según lo comunicado por el usuario el 01/10/2026: precios vigentes e iguales en ambas sedes, todos los platos disponibles y Jalea Arrecife a S/ 48.00. El 10/10/2026 el usuario confirmó que los precios incluyen IGV. El 30/11/2026 comunicó el horario: todos los días, de 11:00 a 17:00; se aplica en la web y en el servidor (última hora de inicio de reserva: 16:59).
- **Datos pendientes:** tasa de IGV para un desglose numérico, regla de recargos de bebidas en fechas coincidentes, logo/fotografías y permisos de publicación, costo y condiciones de delivery, validación definitiva del máximo por reserva y aforo, alcance por sede, duración de visitas/franjas y definición del proveedor/costo de hosting. Ver lista priorizada en [pendientes por hacer](pendientes-por-hacer.md).
- **Reglas provisionales y recordatorio para Codex (27/10):** el usuario autorizó hasta 10 personas por reserva, aforo de referencia de 120 personas y rechazo de reservas que superen el máximo. Aplicar el máximo de 10; conservar 120 como referencia interna, sin afirmar plazas disponibles. Cuando el usuario pregunte qué información falta confirmar, recordar la validación definitiva de estos valores con la empresa, si 120 corresponde a cada sede o al conjunto y las reglas para ocupación simultánea. El carácter provisional, el aforo y esta lista de pendientes no deben mostrarse en el formulario público; sí puede mostrarse el error necesario al superar 10 personas.
- **Referencia histórica:** [bitácora anterior](bitacora-septiembre-octubre-2026.md); sus avances están integrados aquí y no se suman dos veces.

## Reprogramación del 20/10/2026

Registro histórico: las fechas desde el 21/10 se sustituyen por la reprogramación del 22/10 que figura a continuación.

El jueves 15 y viernes 16 no se trabajó en el proyecto por permiso para una actividad universitaria. El sábado 17 se realizaron correcciones menores del README, comprobadas en Git. El lunes 19 se asistió a la empresa para mostrar la página y revisar correcciones, según lo comunicado por el usuario. Estas actividades se registran en sus fechas reales.

Los objetivos técnicos de esas cuatro fechas se mantienen pendientes y se retoman desde el martes 20, en su orden original. Por ello, todos los bloques de objetivos desde el antiguo día 15 se desplazan cuatro fechas laborables y sus registros pasan a numerarse del 19 al 68. La numeración identifica fechas de la bitácora, no jornadas completadas. No se modifica ni se da por realizada ninguna tarea futura.

| Nueva fecha | Registro | Objetivos retomados |
| --- | --- | --- |
| Martes 20/10 | Día 19 | Métodos de entrega, previstos originalmente para el jueves 15/10. |
| Miércoles 21/10 | Día 20 | Resumen de orden y LocalStorage, previstos para el viernes 16/10. |
| Jueves 22/10 | Día 21 | Formulario de reservas, previsto para el sábado 17/10. |
| Viernes 23/10 | Día 22 | Horarios y fechas pasadas, previstos para el lunes 19/10. |
| Sábado 24/10 | Día 23 | Número de personas y aforo, previstos para el martes 20/10. |

El cierre de objetivos pasa del 11/12 al 16/12 como estimación de calendario a cinco horas por bloque, sin incluir horas no confirmadas del sábado y lunes. La meta sigue siendo 320 horas; cuando se confirmen horas reales se recalculará el saldo, sin sumar dos veces las visitas, correcciones ni objetivos reprogramados. Si el avance exige más tiempo, se registrará la diferencia en lugar de dar por cumplida la meta.

## Reprogramación del 22/10/2026

El miércoles 21/10 el usuario apoyó en la coordinación de precios de hosting, conversó con el jefe y le mostró los avances del proyecto. Se registra como actividad realizada, con horas efectivas pendientes de confirmar; no se da por contratado un servicio ni por aprobado un precio.

El resumen de orden y LocalStorage pasa al jueves 22/10 (día 21). Todos los objetivos posteriores se desplazan una jornada de lunes a sábado, omitiendo domingos y conservando su orden y estado pendiente. El calendario pasa a 69 registros y el cierre previsto al jueves 17/12/2026. Se mantienen los 64 bloques de objetivos y sus 320 horas de referencia; las horas de coordinación se incorporarán al registro efectivo cuando se confirmen.

| Nueva fecha | Registro | Actividad u objetivo |
| --- | --- | --- |
| Miércoles 21/10 | Día 20 | Coordinación de precios de hosting y presentación de avances al jefe, realizadas. |
| Jueves 22/10 | Día 21 | Resumen de orden y LocalStorage. |
| Viernes 23/10 | Día 22 | Formulario de reservas. |
| Sábado 24/10 | Día 23 | Horarios y fechas pasadas. |
| Lunes 26/10 | Día 24 | Número de personas y aforo. |

## Reprogramación del 26/10/2026

El sábado 24/10 se asistió a la empresa para mostrar la web al jefe y conversar sobre los costos para desplegarla y acceder mediante un enlace directo, según lo comunicado por el usuario. Importes, proveedor, acuerdos y horas efectivas pendientes de confirmar; no se ha comunicado contratación ni publicación.

Los objetivos técnicos del sábado pasan al lunes 26/10 (día 24); los posteriores se desplazan una jornada de lunes a sábado, omitiendo domingos y conservando su orden y estado pendiente. El calendario pasa a 70 registros y el cierre previsto al viernes 18/12/2026. Se mantienen los 64 bloques y las 320 horas de referencia.

## Reprogramación del 11/12/2026

El martes 08/12 (Inmaculada Concepción) y el miércoles 09/12 (Batalla de Ayacucho) fueron feriados y no hubo jornada, según lo indicado por el usuario. Se tachan en el calendario y no suman horas previstas.

Para cumplir las 320 horas de referencia, los objetivos de los días 61 a 70 se desplazan dos jornadas de lunes a sábado, omitiendo domingos y conservando su orden y estado pendiente. Se mantienen los 70 registros, los 64 bloques y las 320 horas; el cierre previsto pasa del viernes 18/12 al lunes 21/12/2026.

| Nueva fecha | Registro | Objetivo |
| --- | --- | --- |
| Jueves 10/12 | Día 61 | Auditoría de accesibilidad. |
| Viernes 11/12 | Día 62 | Usabilidad del Backoffice. |
| Sábado 12/12 | Día 63 | Refactorización de componentes. |
| Lunes 14/12 | Día 64 | Limpieza de console.logs y comentarios. |
| Martes 15/12 | Día 65 | README técnico. |
| Miércoles 16/12 | Día 66 | Diagramas de componentes y flujo de datos. |
| Jueves 17/12 | Día 67 | Capturas de pantalla. |
| Viernes 18/12 | Día 68 | Entorno de producción simulado. |
| Sábado 19/12 | Día 69 | Despliegue de la versión 1.0. |
| Lunes 21/12 | Día 70 | Cierre y revisión de horas. |

## Rutina y registro de las 5 horas

Distribución prevista para las jornadas de desarrollo en WebStorm:

1. **0,5 h:** revisar requisitos y preparar la tarea del día.
2. **3 h:** desarrollar las funciones indicadas.
3. **1 h:** integrar, probar y corregir.
4. **0,5 h:** documentar resultados y actualizar esta bitácora.

En reuniones, documentación y cierre, adaptar estos bloques a la actividad prevista. Los bloques son estimaciones, no una reconstrucción del tiempo de los días pasados.

Marcar cada tarea cuando se termine; anotar horas efectivas, pruebas, evidencia y siguiente paso. Las casillas de trabajo futuro quedan pendientes. Los commits se realizan por cambios concretos, sin cuota diaria; el usuario los crea y publica. Usar mensajes de una oración en inglés, por ejemplo `feat: add menu cards and category navigation`.

## Resumen semanal

Horas de los bloques de objetivos; sábado 17/10, lunes 19/10, miércoles 21/10 y sábado 24/10 no añaden horas estimadas. Sus horas reales se incorporarán cuando se confirmen.

| Semana | Registros | Periodo | Horas previstas de objetivos | Acumulado previsto |
| --- | --- | --- | ---: | ---: |
| 1 | 1–6 | 28/09/2026 – 03/10/2026 | 30 | 30 |
| 2 | 7–11 | 05/10/2026 – 10/10/2026 | 25 | 55 |
| 3 | 12–17 | 12/10/2026 – 17/10/2026 | 15 | 70 |
| 4 | 18–23 | 19/10/2026 – 24/10/2026 | 15 | 85 |
| 5 | 24–29 | 26/10/2026 – 31/10/2026 | 30 | 115 |
| 6 | 30–35 | 02/11/2026 – 07/11/2026 | 30 | 145 |
| 7 | 36–41 | 09/11/2026 – 14/11/2026 | 30 | 175 |
| 8 | 42–47 | 16/11/2026 – 21/11/2026 | 30 | 205 |
| 9 | 48–53 | 23/11/2026 – 28/11/2026 | 30 | 235 |
| 10 | 54–59 | 30/11/2026 – 05/12/2026 | 30 | 265 |
| 11 | 60–63 (feriados 08 y 09/12) | 07/12/2026 – 12/12/2026 | 20 | 285 |
| 12 | 64–69 | 14/12/2026 – 19/12/2026 | 30 | 315 |
| 13 | 70 | 21/12/2026 | 5 | 320 |
| **Total** | **70 registros; 64 bloques de objetivos** | **28/09/2026 – 21/12/2026** | **320** | **320** |

## Calendario y registro diario

### Día 1 — Lunes 28/09/2026 — Inicio y documentación

- **Estado:** Avances comprobados; cierre horario pendiente.
- **Horas previstas:** 5 h. **Acumulado previsto:** 5/320 h.
- [x] Iniciar el proyecto web de El Arrecife.
- [x] Sustituir el README de Vite por la documentación del proyecto.
- [x] Completar el registro de actividades y tiempo del día. *(Casilla marcada por solicitud del usuario el 22/10; las horas efectivas siguen sin detalle confirmado.)*
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Proyecto y documentación inicial registrados.
- **Commits / evidencia:** `eaca4fe` y `c26e322`; captura de GitHub del usuario.
- **Pendientes y siguiente paso:** —

### Día 2 — Martes 29/09/2026 — Configuración y navegación

- **Estado:** Tareas técnicas terminadas; cierre horario pendiente.
- **Horas previstas:** 5 h. **Acumulado previsto:** 10/320 h.
- [x] Revisar la configuración inicial de Vite + React + TypeScript.
- [x] Limpiar los archivos y elementos de la plantilla por defecto.
- [x] Configurar React Router para las rutas públicas.
- [x] Maquetar Header y Footer adaptables.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Navegación y pantallas temporales; el registro anterior recoge lint, build y comprobaciones móvil/escritorio.
- **Commits / evidencia:** `3d061aa`, `4d7da09`, `c3be45e` y `7182592`; captura de GitHub.
- **Pendientes y siguiente paso:** —

### Día 3 — Miércoles 30/09/2026 — Trabajo en la empresa y presentación

- **Estado:** Actividades completadas, según confirmación del usuario; cierre horario pendiente.
- **Horas previstas:** 5 h. **Acumulado previsto:** 15/320 h.
- [x] Trabajar en la empresa y presentar avances al jefe, según lo comunicado por el usuario.
- [x] Detallar qué imágenes o pantallas se presentaron.
- [x] Registrar comentarios, acuerdos y tareas derivadas.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Trabajo en la empresa, presentación de avances y registro del material presentado, comentarios y acuerdos completados, según confirmación del usuario.
- **Commits / evidencia:** Relato y confirmación del usuario sobre las actividades realizadas.
- **Pendientes y siguiente paso:** —

### Día 4 — Jueves 01/10/2026 — Carta

- **Estado:** Tareas técnicas completadas; cierre horario pendiente.
- **Horas previstas:** 5 h. **Acumulado previsto:** 20/320 h.
- [x] Actualizar el calendario a 64 jornadas de 5 horas desde el 28/09/2026.
- [x] Definir los datos mínimos de un plato y solicitar carta, precios e imágenes al restaurante.
- [x] Recibir y conservar el menú con los precios proporcionados por el usuario.
- [x] Confirmar vigencia, igualdad de carta y precios entre sedes y disponibilidad: confirmado por el propietario, según lo comunicado por el usuario el 01/10/2026.
- [x] Corregir Jalea Arrecife a S/ 48.00 en el menú del repositorio.
- [x] Revisar el PDF original y aclarar chaufa de cecina, pollada y filete a la plancha (página 4).
- [x] Registrar la nota de recargos para bebidas de la página 8.
- [x] Aclarar con el usuario el 01/10/2026 las cuatro presentaciones restantes: El Carretillero, Mi Causa la Novia, Arroz con Pato y Panceta con Chaufa (ver [datos de la carta](datos-carta.md)).
- [x] Creación de componentes de tarjeta de plato y listado de categorías.
- [x] Comprobar nombres largos, precios y tarjetas sin imagen.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** estructura TypeScript para categorías, platos y presentaciones definida en `src/types/menu.ts`; formato de recopilación en `docs/datos-carta.md`. `npm run lint` y `npm run build` completados correctamente. PDF contrastado mediante extracción de texto e inspección visual; presentaciones aclaradas en los documentos y original conservado en `docs/fuentes/carta-febrero-2026.pdf`. Las cuatro presentaciones restantes fueron aclaradas por el usuario y actualizadas en el menú y en los datos de la carta. Carta en `/carta` con 7 platos reales y 5 categorías, mediante `DishCard`, `CategoryList` y `MenuPage`. Precios PEN contrastados; navegación por categorías comprobada. Revisión de tarjetas sin imagen y nombres largos en 375 y 1440 px sin desbordamiento horizontal; sin errores de consola. Lint y build pasan con estos cambios.
- **Commits / evidencia:** cambios locales sin commit. Mensaje sugerido para este paso: `feat: add dish cards and category navigation to the public menu`.
- **Pendientes y siguiente paso:** completar la carga del menú (la selección inicial usa datos reales en TypeScript), recibir fotografías y definir recargos de bebidas en fechas coincidentes. Registrar el tiempo efectivo del día. El día 5 se dedicó a trabajo en la empresa; la carga completa del menú queda pendiente de retomar.

### Día 5 — Viernes 02/10/2026 — Trabajo en la empresa y coordinación de la página web

- **Estado:** Actividades completadas, según confirmación del usuario; cierre horario pendiente.
- **Horas previstas:** 5 h. **Acumulado previsto:** 25/320 h.
- [x] Trabajar en la empresa y conversar con el jefe sobre la página web del restaurante, según lo comunicado por el usuario.
- [x] Tratar la adquisición de fotografías para incorporar a la página web y a la carta digital.
- [x] Registrar qué fotografías de platos, locales y logo están disponibles y cuáles falta solicitar o tomar.
- [x] Confirmar la autorización de uso de las imágenes y coordinar su entrega en buena calidad.
- [x] Detallar los comentarios del jefe, los acuerdos sobre la página web y las tareas derivadas.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Trabajo en la empresa, conversación con el jefe, registro de fotografías disponibles, autorización de uso, coordinación de entrega y registro de acuerdos completados, según confirmación del usuario.
- **Commits / evidencia:** Relato y confirmación del usuario sobre las actividades realizadas.
- **Pendientes y siguiente paso:** Dar seguimiento a la entrega de fotografías autorizadas y retomar la carga completa del menú y la revisión de categorías vacías antes de continuar con las tareas del día 6.

### Día 6 — Sábado 03/10/2026 — Carta

- **Estado:** Tareas técnicas completadas; cierre horario pendiente.
- **Horas previstas:** 5 h. **Acumulado previsto:** 30/320 h.
- [x] Revisar las ocho páginas de la carta de febrero de 2026 y añadir todos los platos, postres y bebidas que faltaban.
- [x] Completar las categorías, tamaños, acompañamientos, descripciones y precios de la carta, conservando las aclaraciones del propietario.
- [x] Incorporar bebidas con y sin alcohol y mostrar la nota de recargos sin automatizar la regla pendiente para fechas coincidentes.
- [x] Compartir los productos repetidos entre secciones y mostrar las presentaciones Extra correspondientes en piqueos para dos personas.
- [x] Validar identificadores, categorías existentes y no vacías, presentaciones y precios enteros no negativos.
- [x] Comprobar cobertura de la carta, precios aclarados, navegación por categorías y visualización en escritorio y móvil.
- [x] Estilos finales de la carta, filtros por categoría y barra de búsqueda.
- [x] Probar búsqueda sin resultados y combinación de filtros.
- [x] Documentar la carta completa, los estilos, las interacciones, los resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** PDF de Downloads contrastado con la copia del repositorio mediante SHA-256; ambos son idénticos. Ocho páginas revisadas mediante extracción de texto e inspección visual. Carta ampliada de 7 a 173 productos, con 270 presentaciones y 35 categorías; se muestran 182 tarjetas al incluir productos compartidos entre secciones. Jalea Arrecife conserva el precio confirmado de S/ 48.00. `npm test`: cinco pruebas correctas de cobertura, precios, productos compartidos y rechazo de datos inválidos. `npm run build` y `npm run lint` completados correctamente. Carta comprobada en navegador a 1440 px y en móvil emulado de 375 px, sin desbordamiento horizontal ni identificadores duplicados; navegación hasta la categoría Vinos comprobada. Se observó una petición 404 del favicon, sin fallos de la aplicación.
- **Estilos e interacción:** Cabecera en verde marino, fondo cálido, tipografía editorial, tarjetas con precios y presentaciones desplegables y nota de recargos consultable. Categorías agrupadas en un panel lateral en escritorio; selector y accesos rápidos en móvil. Búsqueda inmediata por nombre, descripción, presentación o categoría, sin distinguir tildes ni mayúsculas; combinable con la categoría seleccionada. Contadores de productos únicos, estado sin resultados y botones para limpiar búsqueda o todos los filtros. Búsqueda y categoría se conservan en la URL. Campos de 16 px, controles táctiles, foco visible y respeto a movimiento reducido.
- **Validación final:** `npm test`: 12 pruebas correctas, incluidas siete de búsqueda, combinación de filtros, contadores y conservación del catálogo. `npm run build` y `npm run lint` completados correctamente. Navegador comprobado en 1440 px y con vistas emuladas de 320, 375 y 768 px, sin desbordamiento horizontal ni identificadores duplicados. Escritura rápida, búsqueda «huancaina leche» con Cocina del Norte, precios de Arroz con Pato (S/ 38.00, S/ 45.00 y S/ 50.00), búsqueda «MARACUYA» con Bebidas sin Alcohol, tamaños y precios, limpieza de búsqueda, recuperación desde cero resultados, consulta directa por URL y apertura/cierre de presentaciones con teclado comprobados. Sin errores de consola en la revisión final. La respuesta al teclado virtual, las áreas seguras y el tacto requieren validación posterior en un teléfono real.
- **Revisión de UI/UX:** Cabecera y contenido alineados a 1220 px; hero más compacto; textos secundarios y precios más legibles; tarjetas de altura consistente y sin repetir visualmente la categoría. Limpieza de filtros disponible en la barra fija, cuya altura se mide para ajustar el panel lateral y el desplazamiento. Navegación móvil con objetivos táctiles de 44 px, foco visible y enlace para saltar al contenido. Inicio, secciones pendientes y página no encontrada comparten estilos y enlace a la carta; pie con direcciones de ambas sedes. Primera tarjeta visible a unos 625 px en móvil emulado de 320 px, sin desbordamiento; búsqueda combinada y barra de filtros comprobadas. Se mantienen los 173 productos, precios, presentaciones y rutas existentes. `npm test`: 12 pruebas correctas; compilación y lint correctos. Validación en teléfono real pendiente.
- **Commits / evidencia:** Datos completos de carta, tipos, validaciones y pruebas de cobertura registrados en el paso anterior. Nuevos cambios en `MenuPage`, `MenuCategories`, `MenuIcon`, `DishCard`, estilos adaptables, metadatos de móvil y búsqueda en `src/data/filterMenu.ts`; pruebas en `tests/menu-filters.test.mjs`. README y bitácora actualizados. Mensaje sugerido: `feat: redesign the restaurant menu with responsive styles, category filters, instant search, expandable prices, tests, and updated documentation`.
- **Pendientes y siguiente paso:** Continuar con el estado compartido del carrito del día 7; validar el comportamiento táctil en un teléfono real, dar seguimiento a la entrega de fotografías autorizadas y aclarar los recargos de bebidas en fechas coincidentes. Registrar las horas efectivas del día.

### Día 7 — Lunes 05/10/2026 — Carrito

- **Estado:** Tareas técnicas completadas; cierre horario pendiente.
- **Horas previstas:** 5 h. **Acumulado previsto:** 35/320 h.
- [x] Configuración de Context API/Zustand para estado global del carrito.
- [x] Verificar que distintas vistas comparten el mismo carrito.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Base del carrito vacío configurada mediante Context API. `CartProvider` envuelve la aplicación dentro de `BrowserRouter`, por encima de las rutas; `useCart` permite leer el estado y detecta su uso fuera del proveedor. Cada elemento identifica el plato, su presentación y la cantidad. En el primer paso, compilación, lint y revisión del diff correctos. En el segundo paso, `npm test`: 14 pruebas correctas, incluidas dos nuevas pruebas de integración que renderizan consumidores con los archivos TSX reales: dos vistas reciben la misma instancia del carrito vacío y el hook informa su uso fuera del proveedor. Esta comprobación usa renderizado en servidor; no verifica todavía cambios de ruta con productos añadidos. Aún no hay acciones ni interfaz de carrito.
- **Commits / evidencia:** Tipos en `src/types/cart.ts`, contexto y proveedor en `src/context/`, hook en `src/hooks/useCart.ts` e integración en `src/main.tsx`. Segundo paso: pruebas en `tests/cart-context.test.mjs`; bitácora actualizada.
- **Pendientes y siguiente paso:** Revisar los resultados del día 7. Continuar con la lógica de adición del día 8 y verificar entonces que los productos se conservan al navegar. Horas efectivas pendientes de registrar.

### Día 8 — Martes 06/10/2026 — Carrito

- **Estado:** Tareas técnicas completadas; cierre horario pendiente.
- **Horas previstas:** 5 h. **Acumulado previsto:** 40/320 h.
- [x] Lógica para agregar y verificar duplicados en el carrito.
- [x] Probar adiciones repetidas y platos no disponibles.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** `useCart` expone `addItem(dishId, presentationId)`. Cada llamada válida añade una unidad; una combinación repetida de plato y presentación aumenta su cantidad sin duplicar la línea. Las presentaciones distintas y los platos diferentes quedan separados. La función consulta el catálogo y conserva el estado cuando el plato no está disponible o los identificadores son inválidos. Las actualizaciones son inmutables y el proveedor usa el estado anterior para procesar las adiciones. Compilación y ESLint correctos en la primera tarea. En la segunda, `npm test`: 20 pruebas correctas, incluidas seis nuevas sobre carrito vacío, cinco adiciones consecutivas, presentaciones y platos distintos, conservación del estado anterior y de otras líneas, identificadores inexistentes y platos no disponibles tanto nuevos como ya añadidos. Son pruebas de lógica; todavía no se ha comprobado la interacción de adición ni la conservación de productos al navegar en un navegador.
- **Commits / evidencia:** `73a2016`: lógica en `src/data/addCartItem.ts`, acción del contexto y proveedor. `4cd7f08`: seis pruebas en `tests/cart-items.test.mjs`. Tercera tarea: actualización de esta bitácora y del README.
- **Pendientes y siguiente paso:** Día 9, primera tarea: panel lateral para visualizar los elementos del carrito. La adición aún no está conectada a botones de la carta; no hay panel, controles de cantidades ni persistencia tras recargar. Registrar las horas efectivas del día 8.

### Día 9 — Miércoles 07/10/2026 — Carrito

- **Estado:** Tareas técnicas completadas; cierre horario pendiente.
- **Horas previstas:** 5 h. **Acumulado previsto:** 45/320 h.
- [x] Componente lateral (drawer) para visualizar los items del carrito.
- [x] Comprobar apertura, cierre y navegación por teclado del panel.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Panel implementado:** `CartDrawer` utiliza un diálogo modal nativo, se abre desde la cabecera y lee los elementos de `useCart`. Incluye estado vacío y listado por plato y presentación, con cantidad y precio unitario; la cabecera muestra el número de unidades cuando hay productos. Se adapta al ancho de pantalla y permite desplazarse por su contenido mientras bloquea el desplazamiento del fondo. No incorpora edición de cantidades, eliminación, subtotales ni envío de pedidos.
- **Resultado y pruebas:** Segunda tarea comprobada en Chrome local mediante Chrome DevTools CLI: apertura con clic, Enter y Espacio; foco inicial en Cerrar carrito; cierre con botón, Escape y clic en el fondo; restauración del foco al botón de apertura en las pruebas de teclado y botón, y liberación del bloqueo de desplazamiento. Se corrigió el recorrido de Tab y Shift+Tab para que vuelva al primer o último control del panel, evitando que salte a la barra del navegador. El enlace del panel lleva de `/pedidos` a `/carta` y cierra el diálogo. Revisión visual del estado vacío en escritorio y móvil emulado de 375 × 812 px, sin desbordamiento horizontal del panel. Compilación, ESLint y las 20 pruebas existentes correctos. No se probaron productos añadidos desde la interfaz, porque sus controles siguen pendientes; tampoco se validó en un teléfono físico.
- **Commits / evidencia:** `a57db1c`: integración del panel, botón de cabecera, icono y estilos; `f1f6379`: corrección del recorrido del foco y comprobación de interacciones. Archivos del panel: `src/components/CartDrawer.tsx` y `src/components/CartDrawer.css`. Capturas de la revisión conservadas temporalmente en el equipo como `arrecife-cart-desktop.png` y `arrecife-cart-mobile.png`; no están versionadas. Tercera tarea: cierre de la bitácora y actualización del README.
- **Pendientes y siguiente paso:** Día 10, primera tarea: modificar cantidades y eliminar elementos. La conexión de `addItem` con botones de la carta sigue pendiente; verificar después el panel con productos reales, la conservación del carrito al navegar y las interacciones en un teléfono físico. La persistencia al recargar no está implementada. Registrar las horas efectivas del día 9.

### Jueves 08/10/2026 — Feriado sin jornada

- **Estado:** Jornada excluida de la planificación por indicación del usuario.
- **Horas previstas:** 0 h; no suma al acumulado previsto de 45/320 h.
- **Reprogramación:** Las tareas del día 10 continúan el viernes 09/10/2026. Los días posteriores se desplazan una jornada, conservando los domingos libres y el orden de las tareas.

### Día 10 — Viernes 09/10/2026 — Carrito

- **Estado:** Tareas técnicas completadas; cierre horario pendiente.
- **Horas previstas:** 5 h. **Acumulado previsto:** 50/320 h.
- [x] Lógica para modificar cantidades y eliminar items.
- [x] Probar cantidades mínimas, eliminación y carrito vacío.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Lógica implementada:** `useCart` expone `setQuantity(dishId, presentationId, quantity)` y `removeItem(dishId, presentationId)`. La modificación requiere un entero seguro mayor o igual a uno y afecta solo a la línea existente seleccionada; no agrega productos ni elimina al recibir cero. La eliminación es una acción separada. Ambas funciones conservan el estado anterior y las otras líneas; las solicitudes sin efecto devuelven el mismo estado. `addItem` evita incrementar una cantidad que ya alcanzó el máximo entero seguro.
- **Resultado y pruebas:** Segunda tarea: `npm test`, 28 pruebas correctas, incluidas ocho nuevas en `tests/cart-updates.test.mjs`. Se comprueba aumentar cantidades y reducirlas a una unidad, conservar otras líneas y el estado anterior, rechazar cero, negativos, fracciones y números no seguros, ignorar líneas inexistentes o cantidades sin cambios, eliminar solo el plato y presentación elegidos, eliminar el último elemento y agregarlo nuevamente, operar sobre un carrito vacío y evitar desbordamiento de la cantidad máxima segura. Son pruebas de lógica; los controles visuales de estas acciones siguen pendientes.
- **Commits / evidencia:** `5546a49`: lógica en `src/data/cartItems.ts`, integración de acciones en `CartProvider`, tipos y protección del límite de cantidad en `addCartItem`. `13c8922`: ocho pruebas nuevas en `tests/cart-updates.test.mjs`. Primera tarea: compilación y ESLint correctos. Tercera tarea: actualización de esta bitácora y del README.
- **Pendientes y siguiente paso:** Día 11, primera tarea: subtotales y total del carrito. Confirmar con el restaurante si los precios incluyen IGV para evitar sumarlo dos veces. Los botones de adición desde la carta y los controles visuales de cantidades y eliminación siguen pendientes; comprobar después sus interacciones y la conservación del carrito al navegar. La persistencia al recargar sigue pendiente. Registrar las horas efectivas del día 10.

### Día 11 — Sábado 10/10/2026 — Carrito

- **Estado:** Tareas técnicas y documentación completadas; cierre horario pendiente.
- **Horas previstas:** 5 h. **Acumulado previsto:** 55/320 h.
- [x] Cálculo en tiempo real de subtotales, IGV y total final. Implementado en céntimos con modalidad y tasa configurables: IGV incluido se desglosa sin sumarlo de nuevo; IGV adicional se suma a la base. Configuración activa: IGV incluido; total calculado con los precios publicados. Desglose numérico pendiente de confirmar la tasa.
- [x] Confirmar con el restaurante si los precios incluyen IGV y evitar sumarlo dos veces. El usuario confirmó «IGV incluido»; configurado en el carrito y mostrado como incluido en los precios, sin recargo adicional.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Subtotales y total derivados del carrito en cada renderizado; un precio faltante impide mostrar un total parcial. IGV incluido y adicional, redondeo a céntimos, carrito vacío y desbordamiento verificados. Última validación técnica: 35 pruebas aprobadas, compilación y lint correctos, incluida la comprobación de que la configuración activa conserva los precios con IGV incluido sin conocer la tasa. La tasa usada en las pruebas es un dato de prueba, no una regla confirmada del restaurante. Tercera tarea: README y bitácora actualizados con comportamiento, configuración, validación y pendientes.
- **Commits / evidencia:** `bbb1f0e`: subtotales y total en tiempo real. `8c24883`: cálculo configurable de IGV y pruebas. `46458e8`: precios con IGV incluido, sin recargo adicional. Lógica en `src/data/cartTotals.ts`, integración en `src/components/CartDrawer.tsx` y pruebas en `tests/cart-totals.test.mjs`. Documentación de cierre en README y esta bitácora.
- **Pendientes y siguiente paso:** Día 12, primera tarea: mejorar accesibilidad y diseño responsivo del carrito. Confirmar la tasa antes de activar el desglose numérico de IGV. Los botones de adición desde la carta, los controles visuales de cantidades y eliminación, la persistencia tras recargar y la validación en un teléfono físico siguen pendientes. Registrar las horas efectivas del día 11.

### Día 12 — Lunes 12/10/2026 — UI

- **Estado:** Implementación, pruebas en Chromium y documentación completadas; validación en teléfono físico y cierre horario pendientes.
- **Horas previstas:** 5 h. **Acumulado previsto:** 60/320 h.
- [x] Mejoras de accesibilidad y diseño responsivo en el carrito de compras.
- [x] Probar controles del carrito en móvil emulado y con teclado; confirmación en teléfono físico pendiente.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Foco inicial explícito en el botón de cierre; región de productos con nombre accesible, foco visible y desplazamiento por teclado; cantidad con texto para lectores de pantalla; resumen con lista de definiciones y anuncio completo del total. Espaciado adaptable y áreas seguras laterales, superiores e inferiores; cabecera y resumen sin compresión; desplazamiento completo del panel en pantallas de hasta 480 px de alto; resumen y enlace permiten ajuste de línea. Lint, build y 35 pruebas existentes correctos durante la primera tarea. Después se comprobó en HeadlessChrome 155 la apertura con Enter/Espacio, Tab/Shift+Tab, End en lista larga, Escape, botón de cierre, enlace a la carta y retorno del foco. Se revisaron carrito vacío y 25 productos con cantidades grandes, móvil emulado a 320 y 375 px, horizontal a 667 × 375 y escritorio a 1440 × 900, sin desbordamiento horizontal. Reflujo comprobado a 720 × 450 como equivalente del espacio disponible al 200 %; zoom real pendiente. Sin errores de consola observados. Capturas inspeccionadas y resultados detallados en [pruebas del día 12](qa/dia-12/resultado.md). No se encontraron defectos adicionales en estos escenarios.
- **Commits / evidencia:** `b9ecd5a` implementa los ajustes en `src/components/CartDrawer.tsx` y `src/components/CartDrawer.css`. Informe y cuatro capturas en `docs/qa/dia-12/`; mensaje propuesto para esta segunda entrega: `docs: record day 12 cart keyboard and responsive validation`.
- **Pendientes y siguiente paso:** Confirmar en teléfono real los toques, áreas seguras, barra del navegador y desplazamiento; comprobar zoom real al 200 % y lector de pantalla. Los controles de adición, cantidades y eliminación en la interfaz siguen pendientes. Registrar las horas efectivas cuando el usuario las confirme. Próxima tarea de desarrollo: día 13, vista de confirmación de pedido y formulario de datos del cliente.

### Día 13 — Martes 13/10/2026 — Visita a la empresa y recopilación de fotos

- **Estado:** Visita comunicada por el usuario; cierre horario pendiente.
- **Horas previstas:** 5 h. **Acumulado previsto:** 65/320 h.
- [x] Visitar la empresa para recopilar fotos destinadas al proyecto, según lo comunicado por el usuario.
- [x] Registrar la actividad real del martes en sustitución de las tareas de checkout previstas.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** El usuario informó el 14/10/2026 que el martes 13/10 fue a la empresa para recopilar fotos. Se actualiza la jornada sin atribuir desarrollo de checkout, cantidad de fotos, entrega de archivos ni permisos de publicación no confirmados.
- **Commits / evidencia:** Relato del usuario en esta sesión.
- **Pendientes y siguiente paso:** Recibir los archivos y confirmar qué imágenes pueden publicarse. Registrar horas efectivas. La vista de confirmación de pedido queda pendiente de reprogramar; el formulario mínimo necesario para las validaciones se implementa en la primera tarea del día 14.

### Día 14 — Miércoles 14/10/2026 — Checkout

- **Estado:** Las tres tareas completadas; cierre horario pendiente.
- **Horas previstas:** 5 h. **Acumulado previsto:** 70/320 h.
- [x] Validaciones de formulario con React Hook Form (nombres, teléfono, dirección).
- [x] Probar datos vacíos, teléfono inválido y mensajes de error.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** React Hook Form 7.90.0 incorporado. Formulario mínimo en `/pedidos`: nombre obligatorio de hasta 100 caracteres; teléfono obligatorio con entre 7 y 15 dígitos y código de país opcional, permitiendo espacios, paréntesis, puntos y guiones; dirección obligatoria de entre 5 y 200 caracteres. Se recortan espacios exteriores. Etiquetas, ayudas y errores asociados mediante `aria-describedby`, estado `aria-invalid`, foco en el primer error y revalidación al corregir. La revisión válida muestra un aviso local que se retira al editar. No envía ni guarda pedidos. Lint y build correctos durante la primera tarea. Segunda tarea: 20 casos correctos en HeadlessChrome 155 sobre el formulario React real, incluidos vacíos, espacios, teléfonos inválidos/válidos, límites de longitud, errores accesibles, foco y corrección sin reenviar. Comprobación adicional mediante clic, entrada del navegador y Enter; captura a 375 × 812 px inspeccionada y sin errores de consola observados. No se encontraron defectos ni se modificó el código de producción. [Informe y evidencia de validación](qa/dia-14/resultado.md).
- **Commits / evidencia:** `2e13da3` implementa el formulario y sus validaciones; `6325801` conserva las pruebas y su evidencia en `docs/qa/dia-14/` (script reproducible, resultados JSON, informe y captura). Tercera tarea: bitácora, informe y README consolidados; mensaje propuesto: `docs: close day 14 and record the next checkout task`.
- **Pendientes y siguiente paso:** Día 15, primera tarea: selección de delivery o recojo en tienda, adaptando la exigencia de dirección al método elegido. Confirmar las reglas y costos de entrega antes de aplicar importes. Pruebas en teléfono físico y lector de pantalla real pendientes. La confirmación del pedido y el almacenamiento temporal siguen pendientes; horas efectivas sin registrar. Cierre documental: README actualizado para reflejar `/pedidos`, validaciones, pruebas y límites actuales; evidencia enlazada y punto de continuación consolidado. No se adelantó implementación del día 15.

### Día 15 — Jueves 15/10/2026 — Permiso por actividad universitaria

- **Estado:** Sin trabajo en el proyecto, según confirmación del usuario.
- **Horas previstas revisadas:** 0 h. **Acumulado previsto de objetivos:** 70/320 h.
- [x] Registrar el permiso para realizar un trabajo extraacadémico de la universidad.
- **Horas efectivas en el proyecto:** 0 h, según lo comunicado por el usuario.
- **Resultado y pruebas:** No se desarrolló el proyecto esta fecha. No se atribuye implementación de métodos de entrega.
- **Commits / evidencia:** Relato del usuario; no se atribuyen commits a esta jornada.
- **Pendientes y siguiente paso:** Los objetivos de delivery/recojo se trasladan completos al martes 20/10, día 19.

### Día 16 — Viernes 16/10/2026 — Permiso por actividad universitaria

- **Estado:** Sin trabajo en el proyecto, según confirmación del usuario.
- **Horas previstas revisadas:** 0 h. **Acumulado previsto de objetivos:** 70/320 h.
- [x] Registrar el permiso para realizar un trabajo extraacadémico de la universidad.
- **Horas efectivas en el proyecto:** 0 h, según lo comunicado por el usuario.
- **Resultado y pruebas:** No se desarrolló el proyecto esta fecha. No se atribuye implementación de resumen de orden ni persistencia.
- **Commits / evidencia:** Relato del usuario; no se atribuyen commits a esta jornada.
- **Pendientes y siguiente paso:** Los objetivos de resumen y LocalStorage se trasladan completos al jueves 22/10, día 21, después de los métodos de entrega.

### Día 17 — Sábado 17/10/2026 — Correcciones de documentación

- **Estado:** Cambios comprobados en Git; horas efectivas pendientes de registrar.
- **Horas previstas:** sin estimación retrospectiva. **Acumulado previsto de objetivos:** 70/320 h; actividad complementaria aún sin horas confirmadas.
- [x] Realizar correcciones menores en la documentación y redacción del seguimiento del proyecto en el README.
- [x] Registrar los dos commits publicados el sábado.
- **Horas efectivas:** pendientes de registrar; no se asignan automáticamente 5 h por la existencia de commits.
- **Resultado y pruebas:** Los diffs de ambos commits cambian únicamente el texto del enlace a la bitácora en el README. Se registran como correcciones de documentación; no hay evidencia de correcciones funcionales ni de desarrollo del módulo de reservas en esos commits.
- **Commits / evidencia:** `461e2fd` y `947d073`, ambos del 17/10/2026; cambios incorporados a esta copia mediante avance directo de Git.
- **Pendientes y siguiente paso:** El formulario de reservas previsto originalmente para esta fecha se traslada completo al viernes 23/10, día 22; registrar el tiempo efectivo cuando se confirme.

### Día 18 — Lunes 19/10/2026 — Visita a la empresa y revisión de la página

- **Estado:** Actividad comunicada por el usuario; cierre horario pendiente.
- **Horas previstas:** sin estimación retrospectiva. **Acumulado previsto de objetivos:** 70/320 h; actividad complementaria aún sin horas confirmadas.
- [x] Asistir a la empresa para mostrar la página y revisar correcciones, según lo comunicado por el usuario.
- [x] Registrar la visita como actividad real del lunes.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Presentación y revisión de la página en el trabajo. No se atribuyen fallas concretas, acuerdos, correcciones implementadas ni validaciones técnicas no detalladas por el usuario.
- **Commits / evidencia:** Relato del usuario en esta sesión; no se han identificado commits del lunes en el historial consultado.
- **Pendientes y siguiente paso:** La validación de horarios y bloqueo de fechas pasadas se traslada al sábado 24/10, día 23, después del formulario de reservas. Retomar el martes los objetivos de checkout que quedaron pendientes desde el jueves.

### Día 19 — Martes 20/10/2026 — Checkout

- **Reprogramación:** objetivos del antiguo día 15 (Jueves 15/10/2026), conservados en su orden original.
- **Estado:** Las cinco tareas completadas; cierre horario pendiente.
- **Horas previstas:** 5 h. **Acumulado previsto:** 75/320 h.
- [x] 1. Añadir selección accesible de delivery o recojo en tienda, integrada con React Hook Form.
- [x] 2. Adaptar la dirección al método elegido: obligatoria y validada para delivery; sin bloquear la revisión para recojo.
- [x] 3. Informar cómo se gestionará el costo de entrega, sin asignar tarifas ni afirmar gratuidad no confirmadas.
- [x] 4. Probar ambos métodos, cambios de selección, dirección, mensajes y navegación con teclado/móvil emulado.
- [x] 5. Documentar resultados, límites y punto de continuación, y cerrar la jornada.
- **Mensajes de commit previstos por tarea:**
  1. `feat: add checkout delivery and pickup selection`
  2. `feat: validate checkout address based on delivery method`
  3. `feat: clarify pending delivery costs in checkout`
  4. `test: verify checkout delivery methods and address validation`
  5. `docs: close day 19 checkout progress and validation`
- **Alcance:** la división en cinco tareas conserva el bloque original de 5 h; no añade cinco jornadas ni adelanta el resumen y LocalStorage del día 21. Cada mensaje corresponde a una entrega concreta; el usuario crea y publica los commits.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Primera tarea: selector mediante radios nativos agrupados con `fieldset` y `legend`, etiquetas pulsables y foco visible. Campo `deliveryMethod` integrado en React Hook Form, con delivery seleccionado al abrir y valores permitidos `delivery`/`pickup`. La selección es exclusiva y editarla retira el aviso previo de datos revisados. Segunda tarea: `useWatch` refleja el método elegido. Para delivery, la dirección es visible y obligatoria con las validaciones de 5–200 caracteres y recorte de espacios existentes. Para recojo, el campo queda oculto y deshabilitado, sin bloquear la revisión ni incluirse en los datos de envío del formulario. Cambiar de método limpia el error de dirección y retira el aviso de revisión anterior; volver a delivery conserva lo escrito y reactiva la validación. Texto introductorio y ayuda de dirección actualizados. No se envían ni guardan pedidos.
- **Verificación de la primera tarea:** `npm.cmd run lint` y `npm.cmd run build` correctos. En Chromium se comprobó delivery por defecto, cambio a recojo mediante ArrowRight con una sola opción marcada y foco en el radio seleccionado; ArrowLeft permite volver. Presentación a 375 × 812 px inspeccionada visualmente. La batería completa de métodos, dirección y mensajes corresponde a la tarea 4.
- **Verificación de la segunda tarea:** Lint y build correctos. Nueve comprobaciones sobre el formulario React real en Chromium con eventos DOM sintéticos: delivery vacío rechazado y enfocado; recojo oculta/deshabilita el campo y limpia el error; dirección excluida de `FormData` en recojo; revisión de recojo sin dirección; vuelta a delivery retira el aviso y exige dirección; dirección corta rechazada para delivery; dirección corta anterior no bloquea recojo; texto conservado al volver; delivery válido aceptado. La batería completa y su evidencia reproducible siguen reservadas para la tarea 4.
- **Tercera tarea y verificación:** Aviso bajo el selector, asociado al grupo mediante `aria-describedby`, con `role="status"` y `aria-atomic="true"`. En delivery indica que la tarifa está pendiente de confirmar con el restaurante y el importe aún no está calculado. En recojo explica que el pedido se retira en el local y remite a las condiciones del restaurante, sin afirmar gratuidad. No se asignan importes, no se añade ningún cargo al carrito y no se presenta un total final con envío. Lint y build correctos. En Chromium a 375 × 812 px se comprobó el texto inicial, su asociación accesible, el cambio de aviso con ArrowRight y la restauración con ArrowLeft. Captura de recojo inspeccionada visualmente; sin desbordamiento horizontal. Pruebas completas reservadas para la tarea 4.
- **Cuarta tarea y verificación:** 29 casos correctos en HeadlessChrome 155 sobre el formulario real: estados iniciales, exclusividad, contactos, dirección de delivery, límites, errores accesibles, cambio a recojo, exclusión de dirección de `FormData`, conservación de texto y reactivación de validación al volver, avisos y alternancia repetida. Además se comprobó teclado mediante ArrowRight/ArrowLeft, Tab/Shift+Tab y Enter. En recojo se omite la dirección oculta; en delivery puede recibir foco. Revisados 320 × 568, 375 × 812, 667 × 375 y 1440 × 900 sin desbordamiento horizontal observado; capturas inspeccionadas. Sin errores de consola observados. No se encontraron defectos ni se modificó código de producción. [Informe y evidencia de checkout](qa/dia-19/resultado.md).
- **Quinta tarea y cierre:** README actualizado con el selector, dirección condicional, avisos y límites actuales del checkout. Informe y bitácora consolidados con 29 casos, capturas, commits y próximo objetivo. Este cierre solo modifica documentación; se conservan los resultados de lint/build y de las pruebas ya realizadas. No se adelantaron funciones del día 21 ni se asignaron horas no confirmadas.
- **Commits / evidencia:** `96db784` añade métodos, `af85494` adapta la dirección, `2513e4c` informa costos pendientes y `eef1d9b` registra pruebas. Script, 29 resultados JSON, informe y dos capturas en `docs/qa/dia-19/`. Mensaje de esta quinta entrega: `docs: close day 19 checkout progress and validation`.
- **Pendientes y siguiente paso:** Día 21, primera tarea: resumen de orden y guardado temporal en LocalStorage; después, probar recarga y recuperación. La confirmación de pedido desplazada del antiguo día 13 sigue pendiente de reprogramación. Tarifas y condiciones de entrega/recojo pendientes de confirmar con el restaurante; teléfono físico y lector de pantalla real sin probar. Registrar horas efectivas cuando se confirmen.

### Día 20 — Miércoles 21/10/2026 — Coordinación de hosting y presentación de avances

- **Estado:** Actividad realizada según lo comunicado por el usuario; cierre horario pendiente.
- **Horas previstas de objetivos:** sin bloque adicional asignado. **Acumulado previsto de objetivos:** 75/320 h.
- [x] Apoyar en la coordinación de precios para el hosting conversando con el jefe.
- [x] Mostrar al jefe los avances del proyecto.
- [x] Registrar precios revisados, proveedores considerados y acuerdos cuando se confirmen. *(Casilla marcada por solicitud del usuario el 22/10; importes, proveedores y acuerdos aún no aportados.)*
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Coordinación y presentación reportadas por el usuario. No se han comunicado importes, proveedor elegido ni contratación del hosting.
- **Commits / evidencia:** Relato del usuario; sin evidencia documental adicional aportada.
- **Pendientes y siguiente paso:** Retomar el resumen de orden y guardado temporal en LocalStorage el jueves 22/10, día 21; después, probar recarga y recuperación. Registrar el tiempo efectivo y los acuerdos de hosting.

### Día 21 — Jueves 22/10/2026 — Checkout

- **Reprogramación:** objetivos del antiguo día 16 (Viernes 16/10/2026), conservados en su orden original.
- **Estado:** Las tres tareas completadas; cierre horario pendiente.
- **Horas previstas:** 5 h. **Acumulado previsto:** 80/320 h.
- [x] Generación de resumen de orden y guardado temporal en LocalStorage.
- [x] Probar recarga y recuperación de una orden de ejemplo.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Primera tarea: `/pedidos` genera un resumen con datos del cliente, método de entrega, dirección solo para delivery, productos, presentaciones, cantidades, precios unitarios, subtotales y total de productos en PEN. Conserva el IGV incluido y el costo de delivery pendiente de confirmar. Al validar el formulario guarda una instantánea JSON versionada en LocalStorage bajo `el-arrecife:order-draft:v1`, con fecha y estado de borrador; no envía el pedido al restaurante. Rechaza carritos vacíos, productos no disponibles y cantidades o importes inválidos. Si falla el almacenamiento, muestra el resumen y el error sin afirmar que se guardó. Editar el formulario o cambiar el carrito oculta el resumen anterior hasta generarlo de nuevo; el último borrador guardado solo se sustituye al guardar correctamente otro. `npm run lint` y `npm run build` correctos; 38 pruebas automatizadas aprobadas, incluidas tres nuevas de generación de resumen, exclusión de dirección en recojo y rechazo de carritos inválidos. Al cerrar la primera tarea quedaron pendientes la recuperación y las pruebas de navegador; se completan en la segunda tarea descrita a continuación.
- **Segunda tarea y verificación:** Lectura segura y validación del borrador contra el catálogo actual. Se restauran carrito, contacto, método de entrega y resumen al recargar; recojo excluye dirección. Datos corruptos, versiones desconocidas, duplicados, precios alterados y errores de lectura no bloquean la página. Build y lint correctos; 42 pruebas automatizadas aprobadas. Chrome for Testing 148: 12 comprobaciones correctas con datos ficticios, incluidas preparación de ejemplo, recarga de delivery, edición y nuevo guardado, recarga de recojo, fallos de escritura/lectura y JSON corrupto. [Informe y reproducción](qa/dia-21/resultado.md); resultados y script conservados en `docs/qa/dia-21/`. Mensaje sugerido: `feat: restore saved order drafts and verify reload recovery`.
- **Tercera tarea y cierre:** README, informe de pruebas y bitácora consolidados con el comportamiento del borrador, límites, evidencia y siguiente objetivo. Se conservan los resultados de lint/build, 42 pruebas automatizadas y 12 comprobaciones de navegador de la implementación; este cierre modifica solo documentación.
- **Commits / evidencia:** `ffcc467` contiene la integración inicial de la página; `1ec21f3` conserva generación, recuperación y pruebas del borrador. Evidencia en `docs/qa/dia-21/`. Mensaje sugerido para el cierre: `docs: close day 21 checkout progress and validation`.
- **Pendientes y siguiente paso:** Día 22, primera tarea: crear el formulario de reservas con selección de fecha y hora. Las tres tareas del día 21 están completadas. Los controles de adición al carrito siguen pendientes de su tarea correspondiente; no se incorporaron en este paso. Horas efectivas pendientes de confirmar.

### Día 22 — Viernes 23/10/2026 — Reservas

- **Reprogramación:** objetivos del antiguo día 17 (Sábado 17/10/2026), conservados en su orden original.
- **Estado:** Las tres tareas completadas; comprobación en teléfono físico y cierre horario pendientes.
- **Horas previstas:** 5 h. **Acumulado previsto:** 85/320 h.
- [x] Creación de módulo de reservas: formulario de selección de fecha y hora.
- [x] Comprobar selección de fecha y hora en móvil emulado; confirmación en teléfono físico pendiente.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** `/reservas` sustituye la pantalla temporal por `ReservationPage`, con campos nativos `date` y `time` (precisión de minutos), etiquetas visibles y formulario gestionado mediante React Hook Form. Ambos campos son obligatorios; errores asociados mediante `aria-describedby` y `aria-invalid`, con foco en el primer error. La revisión válida muestra un aviso local que aclara que la reserva no se envió ni confirmó; al editar se retira el aviso. Horarios y disponibilidad se muestran pendientes de confirmar. Lint y build correctos. Presentación en Chromium a 1440 × 900 inspeccionada visualmente y etiquetas comprobadas en el árbol accesible. Comprobación básica con eventos DOM sobre el formulario real: dos campos vacíos rechazados con foco en Fecha, fecha/hora completas aceptadas para revisión local y aviso retirado al editar. No se adelantaron las pruebas móviles de la segunda tarea.
- **Segunda tarea y verificación:** 17 casos correctos sobre el formulario React real en HeadlessChrome 155 a 375 × 812 px, con eventos DOM sintéticos: campos obligatorios, errores asociados y foco, revisión local válida, conservación de fecha/minutos, edición, borrado y corrección. Selección adicional mediante `fill` del navegador y clic en revisar: fecha `2026-10-28` y hora `16:10` conservadas. Revisados 320 × 568 y horizontal 667 × 375 sin desbordamiento; botón alcanzable al recibir foco. Dos capturas inspeccionadas; sin errores de consola observados. No se encontraron defectos ni se cambió código de producción. [Informe y evidencia móvil](qa/dia-22/resultado.md). Selectores nativos de teléfono y lector de pantalla real sin probar.
- **Tercera tarea y cierre:** README actualizado para reflejar `/reservas`, validación básica, revisión local y límites actuales. Bitácora e informe consolidados con las 17 comprobaciones, capturas, commits y siguiente objetivo. Solo se modificó documentación; se conservaron los resultados de las verificaciones anteriores y no se implementaron funciones del día 23.
- **Commits / evidencia:** `92977e7` implementa el formulario y `f762dc7` registra las pruebas. Script, 17 resultados JSON, informe y dos capturas en `docs/qa/dia-22/`. Mensaje de esta tercera entrega: `docs: close day 22 reservation progress and validation`.
- **Pendientes y siguiente paso:** Día 23, primera tarea: validación de horarios y bloqueo de fechas pasadas; horarios comerciales pendientes de confirmar. Confirmar en teléfono físico los selectores nativos de fecha/hora. Número de personas/aforo y guardado de reservas permanecen en sus tareas posteriores. Horas efectivas sin registrar.

### Día 23 — Sábado 24/10/2026 — Visita a la empresa y costos de despliegue

- **Estado:** Actividades realizadas, según lo comunicado por el usuario; cierre horario pendiente.
- **Horas previstas:** sin bloque técnico asignado; horas de la visita pendientes de confirmar. **Acumulado previsto de objetivos:** 85/320 h.
- [x] Asistir a la empresa y mostrar la web al jefe.
- [x] Conversar sobre los costos para desplegar la web y acceder mediante un enlace directo.
- [ ] Registrar importes, proveedor y acuerdos cuando se confirmen.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Presentación de la web y conversación sobre los costos de despliegue reportadas por el usuario. Importes, contratación y publicación pendientes de confirmar.
- **Commits / evidencia:** Relato del usuario sobre la visita del sábado 24/10/2026.
- **Pendientes y siguiente paso:** Retomar horarios y fechas pasadas el lunes 26/10, día 24. Confirmar horarios del restaurante, costos, acuerdos y tiempo efectivo.

### Día 24 — Lunes 26/10/2026 — Reservas

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 18 (Lunes 19/10/2026), conservados en su orden original.
- **Estado:** Las tres tareas completadas; cierre horario pendiente.
- **Horas previstas:** 5 h. **Acumulado previsto:** 90/320 h.
- [x] Validación de horarios de atención y bloqueo de fechas pasadas. *(Horario provisional de lunes a domingo, incluido lunes, de 10:00 a 18:00, autorizado por el usuario.)*
- [x] Probar límites de horario y fechas anteriores al día actual.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Primera tarea: `/reservas` utiliza `America/Lima` para el día y la hora del restaurante, independientemente de la zona del visitante. El campo de fecha incluye `min` de hoy; la validación rechaza fechas anteriores, inexistentes y formatos inválidos. Para hoy se rechazan horas pasadas y el minuto en curso; se conserva la precisión de minutos. Se valida al enviar, al cambiar la fecha se revalida la hora y el reloj se refresca cada minuto y al recuperar el foco, retirando la revisión anterior. Errores accesibles y revisión local conservados. Horario provisional aplicado según la imagen aportada por el usuario y su indicación de incluir el lunes: todos los días de 10:00 a 18:00. Se permite iniciar desde las 10:00 hasta las 17:59; las 18:00 corresponden al cierre. El campo de hora incluye `min` y `max`, además de validación al enviar. Aviso visible de horario provisional y posibles variaciones en feriados; no se automatizan excepciones sin confirmar. `npm run lint` y `npm run build` correctos; 48 pruebas automatizadas aprobadas, incluidas seis de reservas que cubren zona horaria, medianoche, fechas inválidas/bisiestas, horas pasadas, los siete días, apertura/cierre y revisión tras el cierre. Segunda tarea completada: 48 comprobaciones correctas en escritorio y las mismas 48 a 320 × 568 en HeadlessChrome 156. Se comprobaron apertura/cierre, los siete días, fechas y horas pasadas, revalidación al cambiar de fecha, medianoche de Perú y recuperación de foco con reloj simulado, errores accesibles y revisión local. Sin desbordamiento horizontal ni errores de consola observados. [Informe, script y evidencia](qa/dia-24/resultado.md). No se modificó código de producción en esta segunda tarea.
- **Tercera tarea y cierre:** README, informe de QA y bitácora consolidados con el horario provisional, validación de fechas y horas, 48 pruebas automatizadas y 48 comprobaciones de navegador por pantalla. Se conservan los resultados anteriores de lint y build; este cierre modifica solo documentación. Las tres tareas del lunes están completadas. Aforo, guardado y envío permanecen en sus tareas correspondientes; horas efectivas pendientes de registrar.
- **Commits / evidencia:** Implementación en `src/data/reservationValidation.ts` y `src/pages/ReservationPage.tsx`; pruebas en `tests/reservation-validation.test.mjs`. `1422266` implementa el bloqueo de fechas y horas pasadas; `f9413cc` incorpora el horario provisional. Segunda tarea: `docs/qa/dia-24/` conserva script, resultados JSON e imagen. `eab8d70` registra la segunda tarea. Mensaje sugerido para este cierre: `docs: close day 24 reservation progress and validation`.
- **Pendientes y siguiente paso:** Día 25, primera tarea: selección del número de personas y validación de aforo máximo. Confirmar el límite por reserva y las reglas de aforo de cada sede antes de restringir personas. Las tres tareas del día 24 están completadas; confirmar posteriormente horarios definitivos y excepciones de feriados. Horas efectivas pendientes.

### Día 25 — Martes 27/10/2026 — Reservas

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 19 (Martes 20/10/2026), conservados en su orden original.
- **Estado:** Las tres tareas completadas con reglas provisionales autorizadas; cierre horario pendiente.
- **Horas previstas:** 5 h. **Acumulado previsto:** 95/320 h.
- [x] Lógica de selección de número de personas y validación de aforo máximo. *(Hasta 10 personas por reserva; aforo estático de referencia de 120, sin cálculo de ocupación simultánea.)*
- [x] Verificar límites de personas con reglas confirmadas por el restaurante. *(Se verificaron los valores provisionales autorizados por el usuario; confirmación definitiva con la empresa pendiente.)*
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Campo obligatorio de personas, mínimo 1 y máximo 10, errores accesibles y foco en el primer campo inválido. Rechaza cero, negativos, decimales, exponentes, enteros inseguros y cantidades superiores a 10. Acepta 1 y 10; rechaza 11, 120 y 121. La revisión muestra la cantidad y se retira al editar. La política conserva aforo de referencia de 120; un grupo válido de hasta 10 no lo supera. No calcula plazas ocupadas ni disponibles: no hay aún almacenamiento compartido ni franjas de ocupación. Los valores son provisionales autorizados por el usuario. El formulario no muestra el aforo ni pendientes internos de confirmación; muestra el error de máximo cuando corresponde. Lint y build correctos; 52 pruebas automatizadas aprobadas. Verificación final en HeadlessChrome 156: 33 comprobaciones correctas en escritorio 1440 × 900 y las mismas 33 a 320 × 568, incluidas aceptación de 10, rechazo de 11/120, ausencia de datos internos y regresiones de fecha/hora. Sin desbordamiento ni errores de consola observados. [Informe y evidencia](qa/dia-25/resultado.md).
- **Tercera tarea y cierre:** README, informe y bitácora actualizados con los valores provisionales, su alcance, pruebas y recordatorio interno para futuras consultas sobre información pendiente. Las tres tareas del martes quedan completadas dentro del alcance de revisión local, sin guardar, enviar ni confirmar reservas.
- **Commits / evidencia:** Política y validaciones en `src/data/reservationValidation.ts`; formulario en `src/pages/ReservationPage.tsx`; pruebas en `tests/reservation-people.test.mjs`. Script, JSON y capturas en `docs/qa/dia-25/`. Mensaje sugerido: `feat: enforce ten-person reservation limit and record capacity policy`.
- **Pendientes y siguiente paso:** Día 26, primera tarea: guardar reserva en LocalStorage y mostrar su resumen. Confirmar posteriormente los valores definitivos y el alcance de 120 por sede o conjunto, además de las reglas de ocupación simultánea. Mantener esos pendientes internos fuera del formulario. Horas efectivas pendientes.

### Día 26 — Miércoles 28/10/2026 — Reservas

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 20 (Miércoles 21/10/2026), conservados en su orden original.
- **Estado:** Las tres tareas planificadas y las dos tareas extra completadas; revisión local sin envío al restaurante.
- **Horas previstas:** 5 h. **Acumulado previsto:** 100/320 h.
- [x] Guardado de reserva en LocalStorage y vista de confirmación al usuario. *(Confirmación local que aclara que aún no se envió al restaurante.)*
- [x] Comprobar identificador y resumen de la reserva de prueba. *(UUID, campos guardados, edición, nuevo ID, recuperación tras recargar y error de escritura verificados en navegador.)*
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Nuevo reservationDraft.ts crea borradores versionados con UUID, fecha, hora y número de personas; persiste en el almacenamiento local de este navegador. La página muestra el resumen y lo recupera al recargar. Editar datos retira el resumen; un guardado nuevo reemplaza el borrador previo con otro UUID. Errores de lectura, escritura y datos corruptos se anuncian sin afirmar éxito. Se validan forma, campos, horario, máximo de 10 personas e identificador; las reservas históricas válidas se pueden recuperar después de su fecha. Lint y build correctos; 59 pruebas automatizadas aprobadas, incluidas siete nuevas de borradores. HeadlessChrome 156: 14 comprobaciones en escritorio (1440 × 900) y seis de guardado en móvil (320 × 568); el mismo UUID y resumen se recuperaron tras recargar. También se verificaron edición, nuevo UUID, rechazo de 11 personas y fallo simulado de almacenamiento. Sin desbordamiento ni errores de consola. [Informe y evidencia](qa/dia-26/resultado.md). El guardado es local al navegador; no sincroniza ni envía reservas al restaurante.
- **Tareas extra del miércoles:**
- [x] Corregir el enlace roto a `guardado-movil.json` del informe QA y añadir el archivo con los resultados comprobados.
- [x] Revisar que existan las evidencias locales enlazadas desde el informe del día 26.
- **Registro horario de las tareas extra:** no se añaden horas efectivas al plan sin confirmación del usuario.
- **Commits / evidencia:** src/data/reservationDraft.ts, src/pages/ReservationPage.tsx, src/pages/ReservationPage.css y tests/reservation-draft.test.mjs; scripts y resultados JSON en docs/qa/dia-26/. Mensaje sugerido: feat: save reservation drafts locally and show confirmation summary.
- **Pendientes y siguiente paso:** Día 27 — jueves 29/10, primera tarea de Backoffice: implementar layout administrativo con navegación lateral y barra superior, y protección de rutas. El borrador del día 26 permanece local a este navegador, sin sincronización, envío ni confirmación del restaurante. Horas efectivas pendientes.
### Día 27 — Jueves 29/10/2026 — Backoffice

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 21 (Jueves 22/10/2026), conservados en su orden original.
- **Estado:** Completado; revisión visual del panel y las rutas confirmada por el usuario el 30/10/2026.
- **Horas previstas:** 5 h. **Acumulado previsto:** 105/320 h.
- [x] Crear el layout administrativo con navegación lateral y barra superior, y proteger las rutas.
- [x] Verificar las rutas y la navegación configurada para el layout administrativo. *(Router: `/admin`, `/admin/pedidos`, `/admin/reservas`, `/admin/carta` y `/admin/login` resuelven; las cuatro rutas internas pasan por `RequireAdmin`. Tres casos de sesión comprobados: ausente, activa y almacenamiento bloqueado.)*
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Se añadió un panel independiente del encabezado y pie públicos, con sidebar que pasa a navegación horizontal en móvil, topbar contextual, accesos a Resumen/Pedidos/Reservas/Carta, estados activos, foco visible y enlace para saltar al contenido. Las rutas administrativas redirigen a `/admin/login` si no hay sesión de demostración; se reserva `el-arrecife:admin-session:v1` para el login simulado del día 28. `npm run build` y `npm run lint` correctos; `npm test`: 59 pruebas aprobadas. Se comprobó la resolución de rutas con `matchRoutes` sobre la configuración real de `App` y el guard en tres casos. El usuario confirmó visualmente el panel, el login y las rutas protegidas el 30/10/2026. La marca de sesión del cliente es solo para el prototipo y no constituye seguridad de producción.
- **Commits / evidencia:** `src/pages/admin/AdminLayout.tsx`, `AdminLayout.css`, `AdminSection.tsx`, `AdminLoginPage.tsx`, `RequireAdmin.tsx`, `adminSession.ts` e integración de rutas en `src/App.tsx`. Mensaje sugerido: `feat: add protected backoffice layout and navigation`.
- **Pendientes y siguiente paso:** Día 28 — login simulado con credenciales estáticas y AuthContext; enlazarlo con la clave de sesión reservada. Horas efectivas pendientes de registrar.

### Día 28 — Viernes 30/10/2026 — Backoffice

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 22 (Viernes 23/10/2026), conservados en su orden original.
- **Estado:** Completado.
- **Horas previstas:** 5 h. **Acumulado previsto:** 110/320 h.
- [x] Pantalla de Login simulada con credenciales estáticas y AuthContext.
- [x] Probar inicio y cierre de sesión del prototipo sin tratarlo como seguridad real. *(Recorrido visual confirmado por el usuario: acceso, cierre y rutas protegidas.)*
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Se añadió AuthContext y credenciales estáticas de demostración (`admin` / `arrecife2026`), con sesión en `sessionStorage`, error para credenciales incorrectas, redirección al área solicitada y cierre de sesión desde el panel. `npm run lint` y `npm run build` correctos; `npm test`: 62 pruebas aprobadas, incluidas validación de credenciales, inicio, persistencia, cierre y almacenamiento bloqueado. El usuario confirmó que el flujo visual funciona correctamente.
- **Commits / evidencia:** `src/context/AuthContext.ts`, `src/context/AuthProvider.tsx`, `src/pages/admin/AdminLoginPage.tsx`, `RequireAdmin.tsx`, `AdminLayout.tsx`, `AdminLayout.css`, `adminSession.ts`; pruebas en `tests/admin-session.test.mjs`.
- **Pendientes y siguiente paso:** el sábado 31/10 el usuario trabajó presencialmente en el local; las tareas concretas y horas efectivas están pendientes de confirmar. La siguiente tarea técnica queda para el lunes 02/11 (día 30). Horas efectivas del día 28 pendientes de registrar.

### Día 29 — Sábado 31/10/2026 — Trabajo presencial en el local

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 23 (Sábado 24/10/2026), conservados en su orden original.
- **Estado:** Completado según confirmación del usuario.
- **Horas previstas:** 5 h. **Acumulado previsto:** 115/320 h.
- [x] Panel de inicio (Dashboard) con estadísticas simuladas.
- [x] Contrastar los indicadores con los datos de prueba.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** El usuario confirmó que completó las tareas del sábado: dashboard con estadísticas simuladas, contraste de indicadores con datos de prueba y documentación. Acudió al local para trabajar presencialmente. No se comunicaron indicadores específicos ni horas efectivas.
- **Commits / evidencia:** —
- **Pendientes y siguiente paso:** Registrar las horas efectivas cuando se conozcan. Continuación del trabajo técnico en el día 30.

### Día 30 — Lunes 02/11/2026 — Backoffice

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 24 (Lunes 26/10/2026), conservados en su orden original.
- **Estado:** Completado.
- **Horas previstas:** 5 h. **Acumulado previsto:** 120/320 h.
- [x] Componentes reutilizables para el backoffice (Tablas, Botones, Modales).
- [x] Probar estados vacíos y navegación por teclado de los componentes.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Se añadieron `AdminButton` con variantes primary/secondary/danger, `AdminTable` tipada con estado vacío y región enfocada para desplazamiento, y `AdminModal` controlado con `<dialog>`, cierre por Escape y clic fuera. `npm run lint` y `npm run build` correctos; `npm test`: 67 pruebas aprobadas. Las nuevas pruebas comprueban el estado vacío, el punto de tabulación de la tabla, el botón nativo, el nombre del diálogo, el ciclo de apertura y la solicitud de cierre por Escape. No se simuló manualmente el recorrido de teclas en el navegador.
- **Commits / evidencia:** `src/pages/admin/components/AdminButton.tsx`, `AdminTable.tsx`, `AdminModal.tsx`, `adminModalState.ts`, `AdminComponents.css` y `tests/admin-components.test.mjs`.
- **Pendientes y siguiente paso:** continuar con la gestión de platos del día 31. Horas efectivas pendientes de registrar.

### Día 31 — Martes 03/11/2026 — Backoffice

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 25 (Martes 27/10/2026), conservados en su orden original.
- **Estado:** Completado según confirmación del usuario.
- **Horas previstas:** 5 h. **Acumulado previsto:** 125/320 h.
- [x] Pantalla de gestión de platos: Tabla interactiva con datos simulados.
- [x] Verificar columnas, precios y platos desactivados.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** El usuario confirmó que completó las tareas del martes: tabla interactiva con datos simulados, revisión de columnas/precios/platos desactivados y documentación. También informó que trabajó presencialmente en la empresa. Horas efectivas pendientes de registrar.
- **Commits / evidencia:** —
- **Pendientes y siguiente paso:** iniciar el día 32: formulario modal para crear platos con validación.

### Día 32 — Miércoles 04/11/2026 — Backoffice

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 26 (Miércoles 28/10/2026), conservados en su orden original.
- **Estado:** Completado.
- **Horas previstas:** 5 h. **Acumulado previsto:** 130/320 h.
- [x] Formulario modal para creación de nuevos platos con validación.
- [x] Probar campos requeridos y precios inválidos.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Se integró en `/admin/carta` un formulario modal con nombre, categoría, precio y descripción opcional. La validación exige nombre, categoría existente y precio positivo de hasta dos decimales; admite coma decimal y convierte el importe a céntimos. El alta se muestra solo en el estado local de demostración y no cambia la carta pública ni persiste. `npm run lint` y `npm run build` correctos; `npm test`: 72 pruebas aprobadas, incluidas cuatro nuevas para campos requeridos y precios inválidos y una de integración del formulario en Carta.
- **Commits / evidencia:** `src/pages/admin/AdminDishManagementPage.tsx`, `.css`, `adminDishForm.ts`, integración en `AdminSection.tsx` y `tests/admin-dish-form.test.mjs`.
- **Pendientes y siguiente paso:** día 33 — editar platos existentes conservando su identificador. Horas efectivas pendientes de registrar.

### Día 33 — Jueves 05/11/2026 — Backoffice

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 27 (Jueves 29/10/2026), conservados en su orden original.
- **Estado:** Completado.
- **Horas previstas:** 5 h. **Acumulado previsto:** 135/320 h.
- [x] Lógica para editar platos existentes y reflejar cambios en estado global.
- [x] Comprobar que la edición conserva el identificador del plato.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Se añadió edición de los platos de ejemplo en la tabla. El formulario reutiliza las validaciones de alta, conserva el ID del plato y los IDs y valores de sus presentaciones adicionales; solo actualiza los datos editados y el precio de la primera presentación. La lógica de actualización y la integración de la vista quedaron cubiertas por pruebas. `npm run lint`, `npm run build` y `npm test` correctos (74 pruebas aprobadas junto con el día 34). No se hizo una comprobación manual en navegador.
- **Commits / evidencia:** `src/pages/admin/AdminDishManagementPage.tsx`, `src/pages/admin/adminDishState.ts`, `src/pages/admin/AdminDishManagementPage.css`, `tests/admin-dish-state.test.mjs` y `tests/admin-components.test.mjs`.
- **Pendientes y siguiente paso:** día 34 — desactivación lógica de platos y recuperación mediante reactivación. Horas efectivas pendientes de registrar.

### Día 34 — Viernes 06/11/2026 — Backoffice

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 28 (Viernes 30/10/2026), conservados en su orden original.
- **Estado:** Completado.
- **Horas previstas:** 5 h. **Acumulado previsto:** 140/320 h.
- [x] Lógica de eliminación lógica de platos (desactivar vs borrar).
- [x] Probar cancelación de la acción y recuperación de platos desactivados.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** La acción Desactivar solicita confirmación; Cancelar cierra el diálogo sin cambiar el plato y confirmar cambia su disponibilidad a desactivado, conservando el registro y su ID. La tabla ofrece Reactivar para recuperar el plato. Se probaron las transiciones de disponibilidad y la conservación del registro/identificador; la vista renderiza las acciones y el diálogo de confirmación. `npm run lint`, `npm run build` y `npm test` correctos (74 pruebas aprobadas). No se hizo una comprobación manual en navegador.
- **Commits / evidencia:** `src/pages/admin/AdminDishManagementPage.tsx`, `src/pages/admin/adminDishState.ts`, `src/pages/admin/AdminDishManagementPage.css`, `tests/admin-dish-state.test.mjs` y `tests/admin-components.test.mjs`.
- **Pendientes y siguiente paso:** día 35 — sincronizar la gestión administrativa con la carta pública mediante LocalStorage. Horas efectivas pendientes de registrar.

### Día 35 — Sábado 07/11/2026 — Backoffice

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 29 (Sábado 31/10/2026), conservados en su orden original.
- **Estado:** Completado.
- **Horas previstas:** 5 h. **Acumulado previsto:** 145/320 h.
- [x] Sincronización de gestión administrativa con carta pública (LocalStorage).
- [x] Comprobar que los cambios se reflejan en la carta del mismo navegador.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** La gestión de platos usa un estado compartido persistido en LocalStorage. Altas, ediciones, disponibilidad y reactivación se conservan al navegar entre administración y carta en el mismo navegador; los platos desactivados no se muestran en la carta pública. La lectura recupera el catálogo inicial si el dato guardado es inválido. `npm run lint`, `npm run build` y `npm test` correctos (78 pruebas aprobadas).
- **Commits / evidencia:** `src/data/menuStore.ts`, `src/data/menu.ts`, `src/pages/MenuPage.tsx`, `src/pages/admin/AdminDishManagementPage.tsx`, `tests/menu-store.test.mjs`.
- **Pendientes y siguiente paso:** continuar con filtros y paginación en el día 36. Horas efectivas pendientes de registrar.

### Día 36 — Lunes 09/11/2026 — Backoffice

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 30 (Lunes 02/11/2026), conservados en su orden original.
- **Estado:** Completado.
- **Horas previstas:** 5 h. **Acumulado previsto:** 150/320 h.
- [x] Filtros y paginación en la tabla de gestión de platos.
- [x] Probar filtros combinados y páginas sin resultados.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** La tabla administrativa incorpora búsqueda por nombre o descripción, filtro por categoría y disponibilidad, combinables entre sí, con paginación de 20 filas y estado vacío claro. Al cambiar filtros se vuelve a la primera página y los controles anterior/siguiente respetan los límites. `npm run lint`, `npm run build` y `npm test` correctos; las 78 pruebas incluyen búsqueda combinada, cero resultados y paginación.
- **Commits / evidencia:** `src/pages/admin/AdminDishManagementPage.tsx`, `src/pages/admin/AdminDishManagementPage.css`, `src/pages/admin/adminDishFilters.ts`, `tests/admin-dish-filters.test.mjs`.
- **Pendientes y siguiente paso:** día 37 — tabla de órdenes entrantes. Horas efectivas pendientes de registrar.

### Día 37 — Martes 10/11/2026 — Pedidos

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 31 (Martes 03/11/2026), conservados en su orden original.
- **Estado:** Completado.
- **Horas previstas:** 5 h. **Acumulado previsto:** 155/320 h.
- [x] Pantalla de gestión de pedidos: tabla de órdenes entrantes.
- [x] Verificar listado vacío, orden de fechas e identificadores.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** `/admin/pedidos` muestra una tabla accesible con código, fecha de recepción, cliente, tipo de entrega y total, además del contador y estado vacío. Se comprobó que las filas se ordenan por fecha descendente, que los identificadores se conservan y que los empates tienen un orden determinista. La interfaz indica que los borradores públicos aún no son órdenes recibidas; por eso el listado real permanece vacío hasta conectar la recepción de pedidos. `npm run lint`, `npm run build` y `npm test` correctos (81 pruebas aprobadas).
- **Commits / evidencia:** `src/pages/admin/AdminSection.tsx`, `src/pages/admin/AdminOrderManagementPage.tsx`, `src/pages/admin/AdminOrderManagementPage.css`, `src/pages/admin/adminOrders.ts`, `tests/admin-orders.test.mjs` y `tests/admin-components.test.mjs`.
- **Pendientes y siguiente paso:** día 38 — interfaz Kanban para estados de pedidos. La conexión con una fuente real de órdenes sigue pendiente; horas efectivas por registrar.

### Día 38 — Miércoles 11/11/2026 — Pedidos

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 32 (Miércoles 04/11/2026), conservados en su orden original.
- **Estado:** Completado.
- **Horas previstas:** 5 h. **Acumulado previsto:** 160/320 h.
- [x] Creación de interfaz tipo Kanban para estados (Pendiente, En Preparación).
- [x] Comprobar columnas Pendiente, En preparación y Entregado.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** `/admin/pedidos` abre directamente el tablero Kanban y conserva la tabla del día anterior como vista alternativa. El tablero tiene columnas Pendiente, En preparación y Entregado, contadores y estados vacíos; las tarjetas muestran identificador, cliente, fecha e importe cuando haya órdenes. Se comprobó que el tablero es la vista inicial y la agrupación de pedidos en las tres columnas; las transiciones quedan para el día 39. La lista sigue vacía hasta que exista una fuente de órdenes recibidas. `npm run lint`, `npm run build` y `npm test` correctos (82 pruebas aprobadas). Se corrigió el falso positivo TODO de WebStorm cambiando “método de entrega” por “forma de entrega”.
- **Commits / evidencia:** `src/pages/admin/AdminOrderManagementPage.tsx`, `src/pages/admin/AdminOrderManagementPage.css`, `src/pages/admin/adminOrders.ts`, `tests/admin-orders.test.mjs` y `tests/admin-components.test.mjs`.
- **Pendientes y siguiente paso:** día 39 — implementar controles para mover pedidos entre estados y probar transiciones válidas y duplicadas. Horas efectivas pendientes de registrar.

### Día 39 — Jueves 12/11/2026 — Pedidos

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 33 (Jueves 05/11/2026), conservados en su orden original.
- **Estado:** Completado.
- **Horas previstas:** 5 h. **Acumulado previsto:** 165/320 h.
- [x] Controles para mover pedidos de estado mediante botones.
- [x] Probar transiciones permitidas y evitar cambios duplicados o fuera de orden.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Las tarjetas de pedidos pendientes ofrecen «Iniciar preparación» y las que están en preparación ofrecen «Marcar entregado». La transición solo permite avanzar un estado: no admite saltos, retrocesos, repetición del estado actual ni identificadores inexistentes. Los pedidos entregados quedan sin acción. Los cambios son locales a la vista de demostración y no se guardan al recargar; el listado real sigue vacío mientras no exista una fuente de órdenes recibidas. `npm run lint`, `npm run build` y `npm test` correctos (84 pruebas aprobadas), con casos de transiciones válidas, duplicadas, omitidas y reversas.
- **Commits / evidencia:** `src/pages/admin/AdminOrderManagementPage.tsx`, `src/pages/admin/adminOrders.ts`, `tests/admin-orders.test.mjs` y `tests/admin-components.test.mjs`.
- **Pendientes y siguiente paso:** día 40 — crear el detalle del pedido y verificar productos, cantidades e información de entrega. Persistencia y fuente real de órdenes siguen pendientes; horas efectivas por registrar.

### Día 40 — Viernes 13/11/2026 — Pedidos

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 34 (Viernes 06/11/2026), conservados en su orden original.
- **Estado:** Completado.
- **Horas previstas:** 5 h. **Acumulado previsto:** 170/320 h.
- [x] Vista de detalle de pedido administrativo con productos e información del cliente.
- [x] Verificar cantidades, importes y datos de entrega del pedido.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Se puede abrir el detalle desde la tabla o una tarjeta Kanban. La vista muestra cliente, teléfono, forma de entrega, dirección solo para delivery, productos, presentaciones, cantidades, precios unitarios, subtotales y total. Se validan cantidades y precios antes de calcular el subtotal. `npm run lint`, `npm run build` y `npm test` correctos (87 pruebas aprobadas), con revisión de datos de contacto, dirección, cantidades e importes usando una orden de prueba. No se agregaron datos de clientes al listado.
- **Commits / evidencia:** `src/pages/admin/AdminOrderDetail.tsx`, `src/pages/admin/AdminOrderManagementPage.tsx`, `src/pages/admin/adminOrders.ts`, `tests/admin-components.test.mjs` y `tests/admin-orders.test.mjs`.
- **Pendientes y siguiente paso:** continuar con filtros por fecha y estado en el día 41. La recepción y persistencia real de pedidos siguen pendientes; horas efectivas por registrar.

### Día 41 — Sábado 14/11/2026 — Pedidos

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 35 (Sábado 07/11/2026), conservados en su orden original.
- **Estado:** Completado.
- **Horas previstas:** 5 h. **Acumulado previsto:** 175/320 h.
- [x] Filtros por fecha y estado en el historial de pedidos.
- [x] Probar límites de fechas y combinación de estados.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** La vista de tabla permite filtrar por fecha inicial y final, con límites inclusivos según el día calendario de Lima, y combinar el intervalo con uno de los tres estados. Los controles limitan fechas incompatibles y el listado indica cuando no hay coincidencias. Pruebas cubren ambos extremos del intervalo, cruce de medianoche UTC/Lima, intervalo invertido y combinación de estado; `npm run lint`, `npm run build` y `npm test` correctos (87 pruebas aprobadas).
- **Commits / evidencia:** `src/pages/admin/AdminOrderManagementPage.tsx`, `src/pages/admin/AdminOrderManagementPage.css`, `src/pages/admin/adminOrders.ts` y `tests/admin-orders.test.mjs`.
- **Pendientes y siguiente paso:** día 42 — pantalla de gestión administrativa de reservas. Los pedidos aún dependen de una fuente real para aparecer en el historial; horas efectivas pendientes de registrar.

### Día 42 — Lunes 16/11/2026 — Reservas Admin

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 36 (Lunes 09/11/2026), conservados en su orden original.
- **Estado:** Completado.
- **Horas previstas:** 5 h. **Acumulado previsto:** 180/320 h.
- [x] Pantalla de gestión de reservas para personal administrativo.
- [x] Verificar listado vacío, fechas y número de personas.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** `/admin/reservas` muestra una tabla accesible con código, fecha y hora de visita, cliente, cantidad de personas y estado; el listado vacío indica que los borradores públicos aún no se envían al restaurante. Se verificó el estado vacío y una fila con fecha, hora, cliente y seis personas, además del orden cronológico estable y el formato de fecha sin cambio de día por zona horaria. `npm run lint`, `npm run build` y `npm test` correctos (90 pruebas aprobadas).
- **Commits / evidencia:** `src/pages/admin/AdminSection.tsx`, `src/pages/admin/AdminReservationManagementPage.tsx`, `src/pages/admin/AdminReservationManagementPage.css`, `src/pages/admin/adminReservations.ts`, `tests/admin-reservations.test.mjs` y `tests/admin-components.test.mjs`.
- **Pendientes y siguiente paso:** día 43 — agregar acciones para confirmar o cancelar reservas recibidas. La conexión con una fuente real de reservas sigue pendiente; horas efectivas por registrar.

### Día 43 — Martes 17/11/2026 — Reservas Admin

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 37 (Martes 10/11/2026), conservados en su orden original.
- **Estado:** Completado.
- **Horas previstas:** 5 h. **Acumulado previsto:** 185/320 h.
- [x] Acciones para confirmar o cancelar reservas con actualización de estado.
- [x] Probar confirmación y cancelación sin duplicar acciones.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** La tabla administrativa permite confirmar o cancelar reservas pendientes; las reservas con estado final ya no muestran acciones. La transición ignora acciones repetidas y no altera reservas desconocidas. `npm test`: 91 pruebas aprobadas; `npm run lint` y `npm run build` correctos.
- **Commits / evidencia:** `src/pages/admin/AdminReservationManagementPage.tsx`, `src/pages/admin/AdminReservationManagementPage.css`, `src/pages/admin/adminReservations.ts`, `tests/admin-reservations.test.mjs`.
- **Pendientes y siguiente paso:** La lista sigue siendo de demostración porque el sitio todavía no recibe reservas reales. Los filtros del día 44 quedaron implementados en el commit `9ed2169`. Horas efectivas pendientes de registrar.

### Día 44 — Miércoles 18/11/2026 — Reservas Admin

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 38 (Miércoles 11/11/2026), conservados en su orden original.
- **Estado:** Completado en Git; estado anterior corregido al revisar el historial de commits.
- **Horas previstas:** 5 h. **Acumulado previsto:** 190/320 h.
- [x] Filtro de reservas por día de la semana y estado.
- [x] Verificar filtros combinados y reservas sin coincidencias.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** El código contiene los filtros por día y estado, combinación de criterios y estado sin coincidencias; las pruebas correspondientes están en `tests/admin-reservations.test.mjs`.
- **Commits / evidencia:** `9ed2169 feat: add admin reservation filters and shared data design`.
- **Pendientes y siguiente paso:** Día 45 completado según confirmación del usuario; continuar con la configuración real del servicio de datos.

### Día 45 — Jueves 19/11/2026 — Datos compartidos: diseño

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 39 (Jueves 12/11/2026), conservados en su orden original.
- **Estado:** Completado; diseño confirmado por el usuario y migración SQL preparada el 23/11.
- **Horas previstas:** 5 h. **Acumulado previsto:** 195/320 h.
- [x] Definir tablas de platos, pedidos, detalles y reservas y sus relaciones.
- [x] Documentar reglas de acceso, validaciones y tecnología de almacenamiento elegida.
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** El usuario confirmó el diseño del jueves. El esquema se materializó en una migración SQL con tablas, relaciones, restricciones e índices.
- **Commits / evidencia:** [migración compartida y RLS](../supabase/migrations/202611230001_shared_data_and_rls.sql); [diseño de datos](diseno-datos-compartidos.md). Horas efectivas pendientes de registrar.
- **Pendientes y siguiente paso:** Aplicar la migración en un proyecto Supabase de desarrollo y verificar políticas contra roles anónimo y administrador.

### Día 46 — Viernes 20/11/2026 — Datos compartidos: entorno

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 40 (Viernes 13/11/2026), conservados en su orden original.
- **Estado:** En progreso; configuración local de Supabase preparada, conexión y migración reales pendientes.
- **Horas previstas:** 5 h. **Acumulado previsto:** 200/320 h.
- [x] Preparar la configuración del servicio y las variables de entorno para desarrollo.
- [ ] Probar conexión real, migraciones y datos de ejemplo sin guardar secretos en Git.
- [x] Documentar la configuración, comprobaciones locales y el siguiente paso.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Como el proveedor del día 45 no está especificado en los archivos, se tomó Supabase como base provisional. Se añadió lectura y validación de `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`, además de una comprobación REST de solo lectura. Las pruebas locales con respuesta simulada y TypeScript pasaron; ESLint pasó. No se configuró una URL ni una clave reales, así que no se aplicaron migraciones ni datos de ejemplo.
- **Commits / evidencia:** `.env.example`, `.gitignore`, `src/config/supabase.ts`, `tests/supabase-config.test.mjs`, [guía de configuración](supabase.md).
- **Pendientes y siguiente paso:** Copiar `.env.example` a `.env.local`, introducir las credenciales públicas del proyecto elegido y completar la migración y el seed del esquema del día 45. No usar una clave `service_role` en el cliente.

### Día 47 — Sábado 21/11/2026 — Autenticación administrativa

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 41 (Sábado 14/11/2026), conservados en su orden original.
- **Estado:** En progreso; integración implementada, validación con cuentas reales pendiente de configurar el proyecto.
- **Horas previstas:** 5 h. **Acumulado previsto:** 205/320 h.
- [x] Sustituir el login simulado por autenticación real del personal.
- [ ] Probar acceso autorizado y sesión vencida con Supabase; comprobar rechazo de usuarios sin permiso.
- [x] Documentar los cambios y el siguiente paso.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** El panel usa Supabase Auth con correo/contraseña, persiste la sesión durante la pestaña, renueva tokens, valida el usuario al restaurar una sesión y exige `app_metadata.role=admin`. Prueba unitaria: 94 aprobadas; `npm run lint` y `npm run build` correctos. La prueba unitaria cubre la regla de rol, no una sesión de proveedor real. Sin credenciales del proyecto faltan las verificaciones reales de inicio y expiración. La compilación advierte que el paquete JavaScript supera 500 kB.
- **Commits / evidencia:** `src/config/supabaseClient.ts`, `src/context/AuthProvider.tsx`, `src/context/adminAccess.ts`, formulario en `src/pages/admin/AdminLoginPage.tsx` y [guía de configuración](supabase.md).
- **Pendientes y siguiente paso:** Configurar `.env.local`, crear/invitar cuentas en Supabase y asignar el rol desde un proceso confiable. El día 48 contiene las políticas RLS que deben aplicarse para autorizar datos en servidor.

### Día 48 — Lunes 23/11/2026 — Permisos de datos

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 42 (Lunes 16/11/2026), conservados en su orden original.
- **Estado:** En progreso; políticas y creación segura de pedidos implementadas y verificadas localmente con PGlite; pendiente aplicarlas y verificarlas en Supabase.
- **Horas previstas:** 5 h. **Acumulado previsto:** 210/320 h.
- [x] Definir permisos RLS de lectura y escritura en el servicio.
- [ ] Aplicar la migración y verificar que un visitante no pueda editar platos ni consultar pedidos ajenos.
- [x] Documentar los cambios y el siguiente paso.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** La migración activa RLS, limita lectura pública a carta/sedes activas, restringe inserciones públicas a solicitudes pendientes y reserva la lectura/administración a administradores autenticados. No se pudo verificar en un servicio real: no hay credenciales de proyecto configuradas. La escritura pública de pedidos sigue necesitando validación transaccional del lado servidor antes de producción.
- **Continuación del 23/11 (traspaso a Claude Code):** auditoría de la migración. Hallazgos: sin forma de enlazar los ids de texto de la carta con los UUID; inserción pública directa de pedidos con precios/totales del cliente y sin transacción ni idempotencia; administradores con permiso para editar importes, datos del cliente y líneas históricas; política de reservas con `current_date` en UTC (cambia a las 19:00 de Lima) y `created_at` fijado por el cliente; transiciones de estado solo controladas en React. Se añadió `supabase/migrations/202611230002_catalog_codes_and_order_rpc.sql`: códigos de catálogo, función `public.create_order` (valida datos, toma precios y disponibilidad del catálogo, calcula importes, inserta pedido y líneas en una transacción e ignora reintentos con el mismo `request_id`), retiro de inserciones públicas directas, actualización administrativa limitada a `status` con transiciones válidas, líneas inmutables, fecha de Lima y `created_at` del servidor. El costo de delivery queda `null` mientras no se confirme. Se añadió `tests/supabase-rls.test.mjs`, que aplica ambas migraciones en PostgreSQL embebido (PGlite, nueva dependencia de desarrollo) con roles `anon`/`authenticated`: 13 pruebas aprobadas; contra la migración original fallan 9, lo que confirma que detectan los problemas. Favicon: 404 confirmado; `index.html` declara un icono vacío hasta recibir el logo. `npm test`: 107 aprobadas; `npm run lint` y `npm run build` correctos (persiste el aviso de chunk > 500 kB). `npm audit` informa 12 avisos preexistentes en dependencias de desarrollo, sin cambios aplicados.
- **Commits / evidencia:** [migración SQL](../supabase/migrations/202611230001_shared_data_and_rls.sql); [migración correctiva](../supabase/migrations/202611230002_catalog_codes_and_order_rpc.sql); `tests/supabase-rls.test.mjs`; `index.html`; [diseño y límites de seguridad](diseno-datos-compartidos.md); [pasos para aplicar en desarrollo](supabase.md). Cambios sin commit. Horas efectivas pendientes de registrar.
- **Continuación del 23/11 (rama `feature/full-design`, diseño desde Figma):** se adaptó la web a un diseño de referencia en Figma (estilo parecido, no idéntico) sin usar logo, fotos ni textos de la referencia. Variables globales de color, fuente (Inter, Google Fonts), espaciado y tracking en `src/index.css`; paleta verde salvia sustituida por azules en todo el sitio, incluido el panel admin; esquinas rectas y títulos en mayúsculas. Nueva portada `src/pages/HomePage.tsx` (carrusel con espacios para fotos, presentación, carta y local) y nuevos cabecera (botón «Reservar») y footer (dirección, enlaces, Instagram y Facebook). Datos confirmados por el usuario en `src/data/restaurant.ts`: **una sola sede**, Av. El Maestro Peruano 570, Comas 15311 (se retiró «Retablo» de la web). Íconos genéricos en `src/assets/icons/`. Sin sección de eventos, equipo ni suscripción, por decisión del usuario. `npm test` 107 aprobadas; `npm run lint` y `npm run build` correctos (el aviso de chunk > 500 kB ya existía). Revisión visual con playwright-cli a 1920, 1440, 820 y 375 px.
- **Continuación del 30/11:** seed de la carta generado desde `src/data/menu.ts` (`npm run seed:generate` → `supabase/seed.sql`: 35 categorías, 173 productos, 270 presentaciones, idempotente) y verificado con PGlite: la carta leída como visitante coincide con la de la web. La tercera migración retira también la inserción pública directa de reservas (`tests/supabase-rls.test.mjs` actualizado).
- **Pendientes y siguiente paso:** Configurar el proyecto Supabase, asignar `app_metadata.role=admin` desde un proceso confiable, aplicar las tres migraciones y el seed, y repetir las comprobaciones en desarrollo.

### Día 49 — Martes 24/11/2026 — Carta conectada

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 43 (Martes 17/11/2026), conservados en su orden original.
- **Estado:** Implementado y verificado localmente (30/11); falta la prueba con dos navegadores contra un proyecto Supabase real.
- **Horas previstas:** 5 h. **Acumulado previsto:** 215/320 h.
- [x] Conectar carta y gestión de platos con el almacenamiento compartido.
- [ ] Comprobar cambios de disponibilidad y precios desde dos navegadores. *(Simulado con dos sesiones en PGlite; pendiente con el servicio real.)*
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Con credenciales, `menuStore` lee la carta de Supabase al iniciar, al volver a la pestaña y cada 60 s; si falla conserva la última carta válida y muestra «Reintentar». Carrito, totales y borrador usan la carta vigente en lugar de la copia estática. El panel guarda platos con `admin_save_dish` (transacción; primera presentación y categoría principal) y la disponibilidad con un `update` que exige filas afectadas. Sin credenciales se mantiene el modo local. PGlite: un cambio de precio y disponibilidad del administrador se ve en la sesión del visitante y `create_order` rechaza el plato desactivado; visitantes y personal sin rol no pueden guardar platos.
- **Commits / evidencia:** `supabase/migrations/202611300001_connected_operations.sql`, `supabase/seed.sql`, `scripts/generate-menu-seed.ts`, `src/data/menuStore.ts`, `src/data/remote/menuRemote.ts`, `src/pages/admin/AdminDishManagementPage.tsx`, `src/pages/MenuPage.tsx`; pruebas en `tests/supabase-connected.test.mjs` y `tests/remote-data.test.mjs`. Cambios sin commit (sesión del 30/11 con Claude Code).
- **Pendientes y siguiente paso:** Con el proyecto configurado, abrir la carta en dos navegadores, cambiar precio y disponibilidad desde el panel y confirmar que el otro navegador lo refleja.

### Día 50 — Miércoles 25/11/2026 — Pedidos conectados

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 44 (Miércoles 18/11/2026), conservados en su orden original.
- **Estado:** Implementado y verificado localmente (30/11); falta el envío real contra Supabase.
- **Horas previstas:** 5 h. **Acumulado previsto:** 220/320 h.
- [x] Guardar pedidos y sus detalles en el servicio compartido.
- [x] Validar precios y cantidades en el servidor y prevenir envíos duplicados. *(Función `create_order` del 23/11, ahora conectada en `/pedidos`.)*
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** En modo conectado, `/pedidos` genera el resumen y el botón «Enviar pedido al restaurante» llama a `create_order` con códigos y cantidades (nunca precios). Solo con la respuesta del servidor se muestra «Pedido recibido» con código, hora y total del servidor; después se vacía el carrito y se borra el borrador. El `request_id` se guarda ligado al borrador, de modo que reintentar (incluso tras recargar) no duplica el pedido. Pruebas con cliente simulado: argumentos enviados, respuesta válida, corte de red y respuesta inesperada no se presentan como pedido enviado; reutilización del `request_id`.
- **Commits / evidencia:** `src/data/remote/orderRemote.ts`, `src/pages/OrderPage.tsx`, `src/context/CartProvider.tsx` (`clear`), `tests/remote-data.test.mjs`. Cambios sin commit (sesión del 30/11 con Claude Code).
- **Pendientes y siguiente paso:** Enviar un pedido de prueba contra el proyecto de desarrollo y verlo en el panel. El costo de delivery sigue sin calcularse hasta que el restaurante lo confirme.

### Día 51 — Jueves 26/11/2026 — Reservas conectadas

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 45 (Jueves 19/11/2026), conservados en su orden original.
- **Estado:** Implementado y verificado localmente (30/11); control de capacidad preparado pero desactivado hasta confirmar reglas con el restaurante.
- **Horas previstas:** 5 h. **Acumulado previsto:** 225/320 h.
- [x] Guardar reservas con validación de fechas, horarios y capacidad en el servidor.
- [ ] Probar solicitudes simultáneas y rechazar reservas que excedan la disponibilidad. *(Rechazo por capacidad probado en PGlite con valores de prueba; la serialización simultánea con advisory lock solo puede comprobarse en PostgreSQL real con varias conexiones.)*
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Nueva función `create_reservation`: valida nombre, teléfono, 1–10 personas, fecha desde hoy (Lima) hasta 365 días, horario 11:00–16:59 al minuto (horario confirmado el 30/11; antes 10:00–18:00 provisional) y hora futura si es hoy; idempotente por `request_id`; serializa por fecha y, si `reservation_policy` tiene `capacity_people` y `visit_minutes`, rechaza `capacity_exceeded` (suma conservadora de visitas que se solapan; las canceladas liberan plazas). Se retira la inserción pública directa. Valores provisionales del 27/10; capacidad y duración vacías (sin control) porque el aforo por sede y la duración no están confirmados. El formulario conectado pide nombre y teléfono y muestra «Solicitud enviada — pendiente de confirmación» solo con respuesta del servidor.
- **Commits / evidencia:** `supabase/migrations/202611300001_connected_operations.sql`, `src/data/remote/reservationRemote.ts`, `src/pages/ReservationPage.tsx`, `tests/supabase-connected.test.mjs`, `tests/supabase-rls.test.mjs`. Cambios sin commit (sesión del 30/11 con Claude Code).
- **Pendientes y siguiente paso:** Confirmar con el restaurante aforo (por sede o total), duración de visita y feriados; configurar `reservation_policy` y probar envíos simultáneos contra el proyecto real.

### Día 52 — Viernes 27/11/2026 — Estados administrativos conectados

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 46 (Viernes 20/11/2026), conservados en su orden original.
- **Estado:** Implementado y verificado localmente (30/11); falta verificar entre sesiones reales.
- **Horas previstas:** 5 h. **Acumulado previsto:** 230/320 h.
- [x] Persistir cambios de estado de pedidos y reservas con control de permisos.
- [ ] Verificar actualización entre sesiones y manejo de cambios concurrentes. *(Control optimista verificado en PGlite y con cliente simulado; pendiente con dos sesiones del panel reales.)*
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** El panel lee pedidos (con líneas, teléfono y dirección) y reservas (con teléfono) del servicio; recarga cada 30 s y al volver a la pestaña. Los cambios de estado se envían con `update … where id = ? and status = <estado visto>`: si otra sesión lo cambió antes no se aplica, se informa el conflicto y se recarga; el servidor sigue bloqueando transiciones inválidas y RLS limita el acceso a administradores. El estado en pantalla cambia solo tras la confirmación del servicio; el botón queda deshabilitado mientras se guarda.
- **Commits / evidencia:** `src/data/remote/adminRemote.ts`, `src/pages/admin/useRemoteCollection.ts`, `src/pages/admin/components/AdminSyncStatus.tsx`, `AdminOrderManagementPage.tsx`, `AdminReservationManagementPage.tsx`; pruebas en `tests/supabase-connected.test.mjs` y `tests/remote-data.test.mjs`. Cambios sin commit (sesión del 30/11 con Claude Code).
- **Pendientes y siguiente paso:** Abrir el panel en dos navegadores con cuentas administradoras y cambiar el mismo pedido desde ambos.

### Día 53 — Sábado 28/11/2026 — Errores y recuperación

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 47 (Sábado 21/11/2026), conservados en su orden original.
- **Estado:** Implementado y verificado con cortes simulados (30/11); falta la pasada manual con conexión interrumpida en el navegador.
- **Horas previstas:** 5 h. **Acumulado previsto:** 235/320 h.
- [x] Agregar estados de carga, error y reintento a las operaciones conectadas.
- [x] Probar cortes de conexión sin mostrar confirmaciones de operaciones fallidas. *(Con cliente simulado; pendiente repetir en el navegador con el modo sin conexión de DevTools.)*
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** `remoteError.ts` clasifica errores en red, validación, permisos, conflicto y desconocido, con mensajes en español y si conviene reintentar. Pedido y reserva: «Enviando…», botón deshabilitado, y ante fallo de red «no está confirmado; puedes reintentar, no se duplicará». Carta: conserva la última versión válida y ofrece «Reintentar». Panel: estado de sincronización con hora de la última carga y «Reintentar», sin vaciar la lista por un fallo. Pruebas: excepciones de red, `{ error }` de supabase-js, respuestas con formato inesperado y actualizaciones sin filas afectadas nunca se presentan como éxito; recargas simultáneas de la carta comparten una petición. `npm test`: 137 aprobadas; `npm run lint` y `npm run build` correctos (persiste el aviso de chunk > 500 kB).
- **Commits / evidencia:** `src/data/remote/remoteError.ts`, `src/data/menuStore.ts`, `src/pages/OrderPage.tsx`, `src/pages/ReservationPage.tsx`, `src/pages/admin/components/AdminSyncStatus.tsx`, `tests/remote-data.test.mjs`. Cambios sin commit (sesión del 30/11 con Claude Code).
- **Pendientes y siguiente paso:** Pasada manual con el proyecto conectado: cortar la red al enviar pedido/reserva y al cambiar estados, recargar y reintentar.

### Día 54 — Lunes 30/11/2026 — Respaldo y operación

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 48 (Lunes 23/11/2026), conservados en su orden original.
- **Estado:** Documentado y ensayado localmente (30/11); falta repetir el respaldo con el proyecto real y decidir con el restaurante la conservación de datos.
- **Horas previstas:** 5 h. **Acumulado previsto:** 240/320 h.
- [x] Documentar respaldo, restauración y configuración del entorno publicado.
- [x] Ensayar recuperación con datos de prueba y revisar el uso de datos de clientes. *(Ensayo en PGlite; revisión documentada, plazo de conservación pendiente del restaurante.)*
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** [Respaldo y operación](respaldo-y-operacion.md): qué se respalda, comandos `supabase db dump --data-only`, custodia cifrada, restauración en proyecto de prueba sin triggers y orden de tablas, variables y ajustes del hosting/Auth, y revisión de datos personales (nombre, teléfono, dirección; acceso solo de administradores). `tests/supabase-backup.test.mjs` exporta datos ficticios, restaura en una base creada solo con migraciones y verifica filas, importes, estados, fechas, disponibilidad, idempotencia y transiciones: 4 pruebas aprobadas. `.gitignore` excluye `backups/` y `*.dump`.
- **Commits / evidencia:** `docs/respaldo-y-operacion.md`, `tests/supabase-backup.test.mjs`, `.gitignore`, `docs/supabase.md`. Cambios sin commit (sesión del 30/11 con Claude Code).
- **Pendientes y siguiente paso:** Confirmar el plan de respaldos del proveedor y repetir el ensayo con el proyecto real; acordar plazo de conservación, aviso de privacidad y responsable de datos. Día 55: integración.

### Día 55 — Martes 01/12/2026 — Integración

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 49 (Martes 24/11/2026), conservados en su orden original.
- **Estado:** Objetivos realizados el 02/12 en modo local (sin Supabase real); falta la prueba con el proyecto conectado.
- **Actividad del 01/12:** visita a la empresa, según lo comunicado por el usuario; sin commits ese día. Horas dedicadas al proyecto pendientes de confirmar. Los objetivos del bloque se trabajaron el miércoles 02/12, junto con los del día 56, sin desplazar el resto del calendario.
- **Horas previstas:** 5 h. **Acumulado previsto:** 245/320 h.
- [x] Pruebas de flujo completo: Cliente hace pedido -> Admin lo recibe y procesa. *(02/12, local con PGlite.)*
- [x] Probar desde dos sesiones distintas y verificar que el pedido llega al personal. *(Una sesión anónima de cliente y dos sesiones administradoras simuladas; pendiente repetir en dos navegadores con Supabase real.)*
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** `tests/integration-flows.test.mjs` recorre el flujo con los mismos módulos que usa la web (`createOrderDraft`, `getOrderRequestId`, `submitOrder`, `fetchAdminOrders`, `updateRemoteOrderStatus`) sobre PostgreSQL embebido con las migraciones, RLS y seed reales, mediante un adaptador mínimo con la interfaz de supabase-js. Comprueba: el cliente envía un pedido de delivery (2 productos) y el servidor recalcula el mismo total; un reintento con el mismo `request_id` no lo duplica; el cliente no puede leer pedidos (error de permisos); el pedido llega una sola vez a dos sesiones del panel con nombre, teléfono, dirección, líneas e importes; la sesión A lo pasa a «en preparación» y la B, con la lista vieja, recibe conflicto (`stale_status`), recarga y ve el estado actual; A lo marca entregado y ya no puede volver atrás (`invalid_status_transition`). Un pedido de recojo no guarda dirección y se puede cancelar desde pendiente, tras lo cual sale de la lista. Comprobación de que la prueba detecta fallos: al quitar temporalmente el control optimista de `adminRemote.ts`, fallan los flujos de pedido y reserva (archivo restaurado). `npm test`: 141 aprobadas; `npm run lint` y `npm run build` correctos (persiste el aviso de chunk > 500 kB).
- **Commits / evidencia:** `tests/integration-flows.test.mjs`. Cambios sin commit (sesión del 02/12 con Claude Code).
- **Pendientes y siguiente paso:** Con Supabase real (migraciones, seed y cuenta admin): enviar un pedido desde `/pedidos` en un navegador y procesarlo desde el panel en otro. Sigue abierta la decisión entre Supabase y el backend ASP.NET.

### Día 56 — Miércoles 02/12/2026 — Integración

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 50 (Miércoles 25/11/2026), conservados en su orden original.
- **Estado:** Integración de ramas hecha y objetivos realizados en modo local (02/12); falta la prueba con el proyecto conectado.
- **Horas previstas:** 5 h. **Acumulado previsto:** 250/320 h.
- **Integración de ramas (02/12):** se unió `origin/main` (conexión a Supabase del 30/11, trabajada en otra PC) con `feature/full-design` (diseño, backend ASP.NET y skills). Conflictos resueltos conservando ambos lados: `.gitignore`, `src/pages/OrderPage.css` (colores del diseño + estilos de envío) y esta documentación. Se añadió `.gitattributes` (`*.sql` siempre LF) porque la prueba del seed fallaba con CRLF en Windows. Corregidos dos fallos previos que solo aparecían con `.env.local` configurado: `supabaseClient.ts` accedía a `window` al importarse y `tests/admin-components.test.mjs` leía las credenciales locales (ahora usa `envDir` en `tests/`). `npm test` 137 aprobadas; lint y build correctos. Pendiente decidir si se mantiene Supabase o se continúa con el backend ASP.NET.
- **Corrección visual (02/12):** se restauró el espacio que faltaba en la nota «Recargos de bebidas» de la carta (`src/pages/MenuPage.css`, commit `a396f54`).
- [x] Pruebas de flujo completo: Cliente reserva -> Admin confirma. *(02/12, local con PGlite.)*
- [x] Probar desde dos sesiones distintas y comprobar el estado de la reserva. *(Dos sesiones administradoras simuladas; pendiente repetir en dos navegadores con Supabase real.)*
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** En `tests/integration-flows.test.mjs` (ver día 55): el cliente envía una reserva para mañana (4 personas, 13:30) con `submitReservation`; el reintento no la duplica; el cliente no puede leer reservas; las dos sesiones del panel la ven con nombre y teléfono sin espacios sobrantes; A la confirma, B (lista vieja) intenta cancelarla y recibe conflicto, recarga y ve «confirmada»; una reserva confirmada ya no cambia de estado. Solicitudes a las 17:00 o con 11 personas se rechazan (`invalid_visit_time`, `invalid_people`) y nunca llegan al panel. `npm test`: 141 aprobadas; lint y build correctos.
- **Commits / evidencia:** merge `89f9810`, `a396f54`; `tests/integration-flows.test.mjs` sin commit (sesión del 02/12 con Claude Code).
- **Pendientes y siguiente paso:** Con Supabase real: enviar una reserva desde `/reservas` y confirmarla desde el panel en otro navegador. Decidir si se mantiene Supabase o se continúa con el backend ASP.NET. Día 57: QA responsive de la carta y el checkout.

### Día 57 — Jueves 03/12/2026 — QA

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 51 (Jueves 26/11/2026), conservados en su orden original.
- **Estado:** Completado (03/12) en emulación; falta la prueba en teléfono físico.
- **Horas previstas:** 5 h. **Acumulado previsto:** 255/320 h.
- [x] Revisión de responsive design en móviles para la carta pública y checkout. *(Chrome 158 emulado, siete tamaños de 320 a 768 px, incluido horizontal.)*
- [x] Revisar anchuras pequeñas y ausencia de desplazamiento horizontal. *(70/70 comprobaciones sin desbordamiento; un solape corregido en la cabecera a 320 px.)*
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Script `docs/qa/dia-57/revisar-responsive.mjs` (Playwright + Google Chrome 158) en 320 × 568, 360 × 800, 375 × 812, 390 × 844, 414 × 896, 667 × 375 y 768 × 1024, con diez estados cada uno: carta (inicio, mitad, opciones abiertas, final), checkout vacío, con errores, con carrito en delivery, resumen, recojo y panel del carrito. El carrito de prueba se preparó como borrador local (nombres de plato más largos, cantidad 12, datos ficticios largos); no se envió ningún pedido. 70/70 sin desplazamiento horizontal ni elementos fuera de pantalla. Al revisar las capturas apareció un defecto que la medición no detecta: a 320 px «Reservar» tapaba el final de la marca. Corregido en `src/App.css` con una regla para ≤ 374 px (marca 21 px, menos espaciado y relleno en «Reservar»); tras el cambio, 30 px de separación a 320 y ningún solape entre 320 y 700 px. Los 37 errores de consola son `ERR_NAME_NOT_RESOLVED` hacia Supabase (la URL de `.env.local` no se resuelve; la web usa el modo local). Lint y build correctos; `npm test` 141 aprobadas. [Informe y capturas](qa/dia-57/resultado.md).
- **Hallazgo importante:** la carta no tiene botón para añadir productos y el panel del carrito no tiene controles de cantidad ni eliminar. La lógica (`addItem`, `setQuantity`, `removeItem`) existe y está probada, pero ningún componente la usa, y el historial de Git no muestra que la haya usado nunca. Un cliente no puede llenar el carrito desde la web. Se corrige la nota de pendientes que daba estos controles por hechos.
- **Commits / evidencia:** `src/App.css`, `docs/qa/dia-57/` (script, `resultados.json`, capturas, informe). Cambios sin commit (sesión del 03/12 con Claude Code).
- **Pendientes y siguiente paso:** Día 58 (ajustes de UI en pantallas pequeñas): conectar los botones de añadir a la carta y los controles de cantidad/eliminar en el carrito, si el usuario lo aprueba; mover u ocultar la línea decorativa que cruza el texto del encabezado de la carta en horizontal; revisar el texto del buscador a 320 px. Sigue pendiente la prueba en teléfono físico y con Supabase real.

### Día 58 — Viernes 04/12/2026 — QA

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 52 (Viernes 27/11/2026), conservados en su orden original.
- **Estado:** Completado el domingo 06/12 (no el 04/12), en emulación; falta la prueba en teléfono físico.
- **Horas previstas:** 5 h. **Acumulado previsto:** 260/320 h.
- [x] Ajustes de UI/UX en dispositivos de pantalla pequeña. *(Botón «Añadir» en la carta, controles −/+/eliminar en el carrito y enlace «Continuar con el pedido»; línea decorativa, buscador y títulos de categoría corregidos.)*
- [x] Comprobar tamaños de controles y legibilidad en pantallas pequeñas. *(35/35: ningún control menor de 44 × 44 px ni texto menor de 12 px, en siete tamaños de 320 a 768 px.)*
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Se resolvió el hallazgo del día 57: ya se pueden añadir productos desde la carta. Cada presentación disponible tiene «Añadir» (solo «+» a ≤ 374 px) y la tarjeta muestra «N en tu carrito». El panel del carrito tiene −/+ de 44 px («−» desactivado en 1), «Eliminar» con el foco gestionado y «Continuar con el pedido». También se corrigió lo anotado el día 57: la línea decorativa del encabezado se oculta hasta 900 px, el texto del buscador cabe a 320 px («Plato, bebida o ingrediente») y «CEBICHES TRADICIONALES» ya no se parte a mitad de palabra. Los textos de 10–11 px pasan a 12 px. Script `docs/qa/dia-58/revisar-ui.mjs` (Playwright + Chrome) en 7 tamaños: 35/35 correctas y el flujo añadir → +/− → eliminar funciona en todos. En la primera pasada, 21 comprobaciones fallaban por los textos pequeños. `npm test` 153, lint y build correctos. [Informe y capturas](qa/dia-58/resultado.md).
- **Commits / evidencia:** `src/components/DishCard.tsx`, `CartDrawer.tsx/.css`, `MenuIcon.tsx`, `src/pages/MenuPage.tsx/.css`, `docs/qa/dia-58/`. Commit `cc9e819` (sesión del 06/12 con Claude Code).
- **Pendientes y siguiente paso:** Prueba en teléfono físico. Si molesta, compactar el pie del carrito a 320 × 568 (hoy solo se ven 1–2 líneas a la vez).

### Día 59 — Sábado 05/12/2026 — QA

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 53 (Sábado 28/11/2026), conservados en su orden original.
- **Estado:** Completado el domingo 06/12 (no el 05/12) con red simulada; falta repetirlo con Supabase real.
- **Horas previstas:** 5 h. **Acumulado previsto:** 265/320 h.
- [x] Solución de bugs de estado global al recargar la página (Persistencia). *(Dos bugs: el carrito se perdía al recargar, y la reserva sin respuesta se perdía y podía duplicarse al reintentar.)*
- [x] Probar recargas y errores de conexión sin perder información confirmada. *(13/13 con todas las peticiones a Supabase cortadas.)*
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** (1) El carrito solo se recuperaba del borrador del pedido, así que lo añadido desde la carta se perdía al recargar. Ahora se guarda en LocalStorage (`src/data/cartStorage.ts`): se descartan solo las líneas inválidas, funciona aunque el almacenamiento esté bloqueado y se sincroniza entre pestañas. (2) En modo conectado, una reserva cuyo envío fallaba se perdía al recargar, y el reintento usaba un `request_id` nuevo, con riesgo de duplicarla. Ahora se guarda antes de enviar (`src/data/reservationPending.ts`): al recargar se rellena el formulario, se avisa de que no está confirmada y se reintenta con el mismo `request_id`; se borra al confirmarse la recepción. Los pedidos ya se recuperaban bien. 12 pruebas unitarias nuevas (153 en total). Script `docs/qa/dia-59/revisar-persistencia.mjs` con todas las peticiones a Supabase cortadas (no se envió nada real): 13/13. Cubre el carrito tras recargar, sin conexión y en dos pestañas, el pedido y la reserva con la red caída y tras recargar, y datos locales dañados. Lint y build correctos. [Informe y capturas](qa/dia-59/resultado.md).
- **Commits / evidencia:** `src/data/cartStorage.ts`, `src/context/CartProvider.tsx`, `src/data/reservationPending.ts`, `src/pages/ReservationPage.tsx`, `tests/cart-storage.test.mjs`, `tests/reservation-pending.test.mjs`, `docs/qa/dia-59/`. Commit `cc9e819` (sesión del 06/12 con Claude Code).
- **Pendientes y siguiente paso:** Con Supabase real, comprobar que el reintento devuelve el mismo pedido o reserva (`duplicate: true`). Añadir a la decisión de privacidad que la reserva pendiente guarda nombre y teléfono en el navegador hasta confirmarse. Siguiente: día 60 (optimización de imágenes y lazy loading).

### Día 60 — Lunes 07/12/2026 — QA

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 54 (Lunes 30/11/2026), conservados en su orden original.
- **Estado:** Completado con fotos y red simuladas; falta repetirlo con fotos reales.
- **Horas previstas:** 5 h. **Acumulado previsto:** 270/320 h.
- [x] Optimización de carga de imágenes (simuladas) y lazy loading. *(Fotos adaptables de Cloudinary con `srcset`/`sizes`, espacio reservado y páginas descargadas aparte.)*
- [x] Comparar carga antes y después de optimizar las imágenes. *(Al recorrer la carta: 133 MB → 8 MB de fotos en móvil y → 2,6 MB en escritorio.)*
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Como aún no hay fotos, se simularon: los 173 platos con una URL de Cloudinary ficticia, a la que el script de QA responde como Cloudinary (original JPEG de 2400 px, ≈ 770 kB, o una WebP del ancho pedido). (1) `src/data/imageSources.ts`: para fotos de Cloudinary, la tarjeta ofrece versiones de 320 a 1280 px con `f_auto,q_auto,c_limit`, y `sizes` según el diseño. Además, `width`/`height`, `decoding="async"` y un fondo mientras llega. (2) La descarga inicial solo incluye la portada. La carta, el pedido, la reserva y el panel se descargan aparte, y las tres primeras se adelantan cuando el navegador queda libre. Si se entra directamente en una de ellas, se pide antes del primer render. (3) Aviso «Cargando…» y aviso recuperable si una página no se puede descargar. Medición con Playwright (`docs/qa/dia-60/medir-carga.mjs`, red de 1,6 Mbit/s, mediana de 3): portada con 181 → 154 kB de JS y 11 → 4 kB de CSS, y unos 190 ms más rápida. Abrir la carta pide 3,1 MB → 185 kB de fotos en móvil y 4,6 MB → 90 kB en escritorio; recorrerla entera, 133 MB → 8 MB y → 2,6 MB. Entrar directamente en la carta tarda lo mismo (+8 a +28 ms) y el CLS es 0. En la primera medición aparecieron dos problemas que se corrigieron antes de cerrar: CLS de 0,32, porque el pie saltaba tras «Cargando…», y 540 ms más en escritorio, por la espera mínima de React 19 tras mostrar un aviso. `revisar-fallo-de-carga.mjs`: 5/5. 5 pruebas unitarias nuevas (158 en total), lint y build correctos. [Informe](qa/dia-60/resultado.md).
- **Commits / evidencia:** `src/data/imageSources.ts`, `src/components/DishCard.tsx`, `src/pages/lazyPages.ts`, `src/lazyPage.ts`, `src/components/PageLoader.tsx`, `src/App.tsx`, `src/main.tsx`, `tests/image-sources.test.mjs`, `docs/qa/dia-60/`. Cambios sin commit (sesión del 07/12 con Claude Code).
- **Pendientes y siguiente paso:** Repetir con fotos reales en Cloudinary, cuando haya campo de foto en la base de datos. Cargar la primera foto del carrusel de la portada con prioridad alta cuando lleguen las fotos. Opcional: diferir el cliente de Supabase, porque la descarga inicial sigue pasando de 500 kB sin comprimir. Siguiente: día 61.
- **Actividad complementaria (07/12) — Proyecto Supabase real:** La carta mostraba «No se pudo actualizar la carta», que aparecía y desaparecía: `.env.local` tenía la URL de ejemplo (`your-project.supabase.co`, el host no existe) y la carta reintenta cada 60 s y al volver el foco a la ventana, pasando de error a «cargando». Se creó el proyecto `el-arrecife-web` (plan Free, East US) en la organización «El Arrecife de Mamafé», se configuraron la URL y la clave publishable en `.env.local` y se aplicaron las tres migraciones y `supabase/seed.sql` desde el SQL Editor. Verificación por REST con la clave pública: 35 categorías, 173 platos y 270 presentaciones; la consulta de la carta devuelve platos con categoría y precio; `orders` y `reservations` quedan bloqueados para usuarios anónimos. Se creó la cuenta administradora y el usuario confirma que la carta carga sin aviso y que el login a `/admin` funciona. Pendiente: probar pedidos, reservas y cambios de estado contra el proyecto real, y transferir la organización al restaurante antes del cierre. Primera reserva real (RES-438D2917) recibida y confirmada desde el panel; el panel mostraba el UUID completo en lugar del código que ve el cliente. Corregido con `src/data/publicCodes.ts`, que usan la confirmación al cliente y el panel (pedidos `PED-XXXXXXXX` y reservas `RES-XXXXXXXX`; el UUID completo queda en el `title` de la reserva). 1 prueba nueva (159 en total), lint y tipos correctos. Límites contra reservas de broma en `supabase/migrations/202612070001_reservation_abuse_limits.sql`: una sola reserva pendiente por teléfono y fecha, y como máximo 5 por IP en 24 h (IP guardada como hash con sal y borrada a las 48 h); mensajes en `remoteError.ts`. Se descartó «una reserva por IP al día» porque en Perú muchas personas comparten IP (CGNAT móvil, WiFi compartido). 2 pruebas nuevas con PGlite y ajuste de las existentes para usar teléfonos distintos (161 en total).

### ~~Martes 08/12/2026~~ — Feriado sin jornada

- **Estado:** ~~Día 61 — QA (auditoría de accesibilidad)~~. Feriado (Inmaculada Concepción); jornada excluida por indicación del usuario.
- **Horas previstas:** 0 h; no suma al acumulado previsto (se mantiene en 270/320 h).
- **Reprogramación:** los objetivos del día 61 pasan al jueves 10/12/2026 y los posteriores se desplazan dos jornadas.

### ~~Miércoles 09/12/2026~~ — Feriado sin jornada

- **Estado:** ~~Día 62 — QA (usabilidad del Backoffice)~~. Feriado (Batalla de Ayacucho); jornada excluida por indicación del usuario.
- **Horas previstas:** 0 h; no suma al acumulado previsto (se mantiene en 270/320 h).
- **Reprogramación:** los objetivos del día 62 pasan al viernes 11/12/2026.

### Día 61 — Jueves 10/12/2026 — QA

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 55 (Martes 01/12/2026), conservados en su orden original.
- **Reprogramación del 11/12:** desplazado dos jornadas por los feriados del martes 08 y miércoles 09/12; antes previsto para el martes 08/12/2026.
- **Estado:** Completado el viernes 11/12 (no el 10/12) con pruebas automáticas y de teclado; falta probar con un lector de pantalla real y en un teléfono físico.
- **Horas previstas:** 5 h. **Acumulado previsto:** 275/320 h.
- [x] Auditoría de accesibilidad (Lighthouse) y corrección de contrastes/etiquetas. *(Portada de 96 a 100; carta, pedido, reserva y login ya estaban en 100.)*
- [x] Comprobar foco, nombres accesibles y contraste tras las correcciones. *(axe: 0 violaciones en 34 estados; teclado 5/5.)*
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Lighthouse 13.8 (Accesibilidad) en móvil y escritorio sobre la compilación de producción. La portada tenía 96 por los puntos del carrusel (14 × 14 px con áreas táctiles solapadas); ahora los botones miden 44 × 44 px y todas las páginas dan 100. Script `docs/qa/dia-61/auditar-accesibilidad.mjs` con axe-core 4.14 (el motor de Lighthouse), en 17 estados por tamaño que Lighthouse no alcanza: carrito con producto, formularios con errores y el panel completo. Para el panel se simula Supabase con datos ficticios, sin tocar el proyecto real. Corregido: (1) nombre del logo distinto del texto visible en la cabecera, el pie y el panel (WCAG 2.5.3); (2) contraste de las etiquetas superiores del panel (4,30 → 4,91:1) y de «(opcional)» (4,33 → 5,83:1); (3) contorno del buscador de la carta, casi invisible (10 % de opacidad); (4) «Saltar al contenido» del panel, que no movía el foco por ser un `Link` del router. Resultado: 0 violaciones; foco dentro de los modales y de vuelta al botón al cerrar. `npm test` 162, lint y build correctos. [Informe](qa/dia-61/resultado.md).
- **Commits / evidencia:** `src/pages/HomePage.css`, `src/pages/MenuPage.css`, `src/components/Header.tsx`, `src/components/Footer.tsx`, `src/pages/admin/AdminLayout.tsx/.css`, `src/pages/admin/AdminDishManagementPage.css`, `docs/qa/dia-61/`. Cambios sin commit (sesión del 11/12 con Claude Code).
- **Pendientes y siguiente paso:** Probar con NVDA o TalkBack y en un teléfono físico; repetir Lighthouse en la URL publicada (días 68–69). Siguiente: día 62.

### Día 62 — Viernes 11/12/2026 — QA

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 56 (Miércoles 02/12/2026), conservados en su orden original.
- **Reprogramación del 11/12:** desplazado dos jornadas por los feriados del martes 08 y miércoles 09/12; antes previsto para el miércoles 09/12/2026.
- **Estado:** Completado el 11/12 con una revisión guiada por tareas y datos simulados; falta probarlo con el personal del restaurante.
- **Horas previstas:** 5 h. **Acumulado previsto:** 280/320 h.
- [x] Pruebas de usabilidad en el Backoffice (formularios y tablas). *(13 tareas en escritorio y móvil, todas completadas.)*
- [x] Registrar problemas observados al crear platos y procesar pedidos. *(8 corregidos y 4 observaciones para decidir con el restaurante.)*
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Script `docs/qa/dia-62/revisar-usabilidad-panel.mjs` (Playwright + Chrome, 1280 × 800 y 390 × 844, Supabase simulado). Tareas: login, pedido pendiente → en preparación → entregado, detalle y filtros, confirmar y cancelar reservas, paginación, crear un plato con precio inválido y corregirlo, editarlo, desactivarlo y reactivarlo, y cerrar sesión. Corregido: (1) la última página de platos decía «161–180 de 173» (`formatPageRange`, con prueba); (2) «Cancelar» anulaba una reserva al primer toque sin poder deshacerlo; ahora pide confirmación con nombre, fecha y hora; (3) en móvil, la tabla de pedidos desbordaba la página; (4) tras un error de validación, el foco va al primer campo con error; (5) «p. m..» con doble punto; (6) la barra lateral decía «Entorno de demostración» estando conectada; (7) los botones repetidos ahora dicen a qué pedido, plato o cliente se refieren (lector de pantalla); (8) los controles del panel pasan a 44 px de alto como mínimo. Sin cambiar, para decidir con el restaurante: los pedidos no se pueden revertir de estado; el resumen no muestra cifras; un plato nuevo solo tiene una presentación; en móvil, las tablas de reservas y platos se desplazan en horizontal. Tras los cambios: 13/13 tareas, ningún control de menos de 44 px, axe sin violaciones, `npm test` 162, lint y build correctos. [Informe y capturas](qa/dia-62/resultado.md).
- **Commits / evidencia:** `src/pages/admin/adminDishFilters.ts`, `AdminDishManagementPage.tsx/.css`, `AdminOrderManagementPage.tsx/.css`, `AdminReservationManagementPage.tsx/.css`, `AdminLayout.tsx/.css`, `components/AdminSyncStatus.tsx`, `components/AdminComponents.css`, `tests/admin-dish-filters.test.mjs`, `docs/qa/dia-62/`. Cambios sin commit (sesión del 11/12 con Claude Code).
- **Pendientes y siguiente paso:** Probar el panel con el personal del restaurante, en su teléfono y con el proyecto real. Preguntar si quieren confirmación o «Deshacer» al cambiar el estado de un pedido, y si gestionarán desde el móvil (en ese caso, vista en tarjetas). Siguiente: día 63 (refactorización), sábado 12/12.

### Día 63 — Sábado 12/12/2026 — Refactor

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 57 (Jueves 03/12/2026), conservados en su orden original.
- **Reprogramación del 11/12:** desplazado dos jornadas por los feriados del martes 08 y miércoles 09/12; antes previsto para el jueves 10/12/2026.
- **Estado:** Completado el 12/12; las rutas y funciones mantienen su comportamiento.
- **Horas previstas:** 5 h. **Acumulado previsto:** 285/320 h.
- [x] Refactorización de código: extracción de componentes complejos. *(7 componentes y módulos nuevos en platos, pedidos y reservas.)*
- [x] Comprobar que las rutas y funciones mantienen su comportamiento. *(HTML idéntico antes y después, 162 pruebas, recorridos de los días 59 y 62, y envío con éxito.)*
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Se separaron en componentes las partes más largas de tres páginas, sin cambiar textos, estilos ni lógica. **Gestión de platos** (308 → 270 líneas): `AdminDishFormFields` (formulario del plato), `AdminDishFilterBar` (búsqueda y filtros) y `AdminPagination` (reutilizable en el panel); los ids de los campos pasan a `adminDishForm.ts`. **Pedido** (247 → 187): `order/OrderReceived` (pantalla «Pedido recibido»), `order/OrderReview` (resumen y botón de envío) y `order/orderFormat.ts` (formatos de precio y fecha). **Reserva**: los dos resúmenes casi iguales («Solicitud enviada» y «Resumen de la reserva») pasan a un solo `reservation/ReservationSummary`. Comprobación: (1) el HTML generado de las tres páginas (modo demostración) es idéntico antes y después; (2) `npm test` 162/162, lint, `tsc` y build correctos; (3) con la build y Supabase simulado, el recorrido del día 62 completa 26/26 tareas del panel sin controles de menos de 44 px, y el del día 59 13/13 (persistencia y errores de conexión); (4) prueba adicional de envío con éxito: resumen, «Pedido recibido» con código PED y foco en el título, y «Solicitud enviada» con código RES; 0 errores de página. Los scripts se ejecutaron en una copia temporal para no sobrescribir las capturas de los días 59 y 62.
- **Commits / evidencia:** `src/pages/admin/AdminDishFormFields.tsx`, `AdminDishFilterBar.tsx`, `components/AdminPagination.tsx`, `adminDishForm.ts`, `AdminDishManagementPage.tsx`, `src/pages/order/`, `src/pages/reservation/`, `OrderPage.tsx`, `ReservationPage.tsx`. Cambios sin commit (sesión del 12/12 con Claude Code).
- **Pendientes y siguiente paso:** Quedan como candidatas, si hiciera falta, los campos del formulario de reserva y del de datos de contacto (dependen de `react-hook-form` y conviene no tocarlos sin pruebas de interfaz). Siguiente: día 64 (limpieza de `console.log` y comentarios residuales), lunes 14/12.

### Día 64 — Lunes 14/12/2026 — Refactor

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 58 (Viernes 04/12/2026), conservados en su orden original.
- **Reprogramación del 11/12:** desplazado dos jornadas por los feriados del martes 08 y miércoles 09/12; antes previsto para el viernes 11/12/2026.
- **Estado:** Completado el domingo 13/12 (adelantado); sin cambios de comportamiento.
- **Horas previstas:** 5 h. **Acumulado previsto:** 290/320 h.
- [x] Limpieza de console.logs y comentarios residuales en el código. *(`src` ya no tenía ningún `console.*` ni `debugger`; 10 comentarios corregidos.)*
- [x] Conservar los mensajes de error útiles y retirar datos de depuración. *(Los errores se siguen mostrando en pantalla; nueva regla de lint que impide volver a dejar `console.*` en `src`.)*
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Búsqueda en `src`, `scripts`, `tests` y `supabase`: ningún `console.*` ni `debugger` en el código de la web. Los dos `console.log` de `scripts/` (`export-menu-seed.mjs` y `generate-menu-seed.ts`) se conservan: son la salida de herramientas de línea de comandos. No había código comentado ni marcas TODO/FIXME. Comentarios corregidos: (1) `reservationValidation.ts` decía «las dos sedes» y «confirmar alcance por sede»; hay una sola sede; (2) `restaurant.ts` daba el horario como pendiente, confirmado el 30/11; (3) siete comentarios en inglés pasados al español (`menuStore.ts`, `adminOrders.ts`, `adminReservations.ts` y `CartDrawer.css`). No se modificó el comentario de la migración `202611300001` porque ya está aplicada en el proyecto real. `eslint.config.js`: reglas `no-console` y `no-debugger` como error en `src/**` (comprobado con un archivo de prueba temporal que la regla lo detecta). Los `console.*` que quedan en la build vienen de React y Supabase (avisos de librería; sus `console.log` solo se activan en modo depuración). `npm run lint`, `npm test` 162/162 y `npm run build` correctos.
- **Commits / evidencia:** `eslint.config.js`, `src/data/reservationValidation.ts`, `src/data/restaurant.ts`, `src/data/menuStore.ts`, `src/pages/admin/adminOrders.ts`, `src/pages/admin/adminReservations.ts`, `src/components/CartDrawer.css`. Cambios sin commit (sesión del 13/12 con Claude Code).
- **Pendientes y siguiente paso:** Siguiente: día 65 (README técnico con arquitectura y tecnologías, y verificar la instalación desde una copia limpia), martes 15/12.
- **Trabajo adicional del 14/12 — Eventos (alcance nuevo, decidido por el usuario):** ventana con el afiche del evento vigente al abrir la portada (como en otras webs de restaurantes), gestionada desde la nueva sección del panel `/admin/eventos` (crear, editar, ocultar/mostrar, eliminar; afiche reducido a WebP antes de subir). Se muestra una vez por visita. Migración `202612140001_events.sql` (tabla `events` con RLS y bucket `event-images`). Pruebas: `tests/events.test.mjs` (10) y 3 nuevas de RLS en `tests/supabase-rls.test.mjs`; `npm test` 175/175, lint y build correctos. QA en navegador con Supabase simulado (`docs/qa/dia-64/revisar-eventos.mjs`): en escritorio y móvil la ventana sale con el afiche, el foco va a «Cerrar», Esc la cierra y no vuelve a salir en la misma pestaña; sin errores en consola. Pendiente: aplicar la migración en el proyecto real. Cambios sin commit (sesión con Claude Code).

### Día 65 — Martes 15/12/2026 — Documentación

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 59 (Sábado 05/12/2026), conservados en su orden original.
- **Reprogramación del 11/12:** desplazado dos jornadas por los feriados del martes 08 y miércoles 09/12; antes previsto para el sábado 12/12/2026.
- **Estado:** Pendiente.
- **Horas previstas:** 5 h. **Acumulado previsto:** 295/320 h.
- [ ] Redacción de README.md técnico detallando arquitectura y tecnologías.
- [ ] Verificar las instrucciones de instalación desde una copia limpia.
- [ ] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** —
- **Commits / evidencia:** —
- **Pendientes y siguiente paso:** —
- **Trabajo adicional del 15/12 — Eventos (pedido por el usuario):** migración `202612140001_events.sql` aplicada en el proyecto real (el panel mostraba «El servicio no respondió como se esperaba» porque faltaba la tabla `events`). Ventana de la portada: más grande (62 % del ancho, máx. 1100 px), fondo desenfocado (8 px), botón a la derecha de la información y cierre automático a los 7 s con barra de tiempo. Nueva página pública `/eventos` (eventos vigentes con afiche completo) enlazada en el menú principal y el pie; en móvil el menú pasa a 4 columnas. QA con Supabase simulado (`docs/qa/dia-65/revisar-pagina-eventos.mjs`): la ventana se cierra sola, el enlace «Eventos» queda activo y el menú no se desborda en 1280 px ni 390 px; sin errores en consola. Lint, `npm test` 175/175 y build correctos. Cambios sin commit (sesión con Claude Code).

- **Trabajo adicional del 15/12 — Promociones, fotos y logo (pedido por el usuario):** nueva sección del panel `/admin/promociones` (imagen, título, texto, precio opcional en soles, fechas, mostrar/ocultar, eliminar), página pública `/promociones` enlazada en el menú y el pie, y franja «Promociones» en la portada (hasta 3; se oculta si no hay vigentes). Migración `202612150001_promotions.sql` (tabla `promotions` con RLS, precio `numeric(8,2)` entre 0 y 10 000, bucket `promotion-images`). Fotos entregadas por el restaurante: optimizadas con `scripts/optimize-photos.mjs` (Chrome vía Playwright, 115–200 KB) en `src/assets/images/portada/`; reemplazan los tres espacios reservados de la portada con galerías que se alternan solas (comensales cada 10 s, platos cada 5 s) (comensales, platos y fachada; cada foto entera y en su proporción dentro de un marco invisible del color de la sección, con los puntos justo debajo; QA en `docs/qa/dia-65/revisar-galerias.mjs`; sin avance automático con «reducir movimiento»). `platos (1).jpeg` no se usó: es la misma foto que `comensales_3.jpeg` en menor calidad. Logo: reemplaza el texto de la marca en el encabezado (76 px; 56 px en móvil) y es el icono de la pestaña y del acceso directo (`public/favicon.png`, `public/apple-touch-icon.png`). Con cinco opciones, el encabezado pasa a dos filas por debajo de 860 px. Pruebas: `tests/promotions.test.mjs` (8) y 3 de RLS; `npm test` 186/186, lint y build correctos. QA con Supabase simulado (`docs/qa/dia-65/revisar-promociones.mjs`): crear promoción desde el panel (rechaza precio 0; guarda 35,90 como 35.9), franja y página en escritorio y móvil sin imágenes rotas, encabezado sin desbordes de 320 a 1440 px; sin errores en consola. Pendiente: aplicar la migración en el proyecto real.
- **Ajustes del 15/12 — Ubicación:** el enlace de la dirección abría una búsqueda que mostraba también otra sede con el mismo nombre; ahora abre la ficha del local en Google Maps (`cid` en `src/data/restaurant.ts`). «Nuestro local» muestra un mapa de Google insertado (sin clave de API, centrado en las coordenadas de la ficha, carga diferida) con el enlace «Abrir en Google Maps» debajo. La foto de comensales es más grande (marco 6:5, ~554 px de ancho a 1280 px; antes 440). QA en `docs/qa/dia-65/revisar-mapa.mjs` (el mapa se sustituye por una página local; sin desbordes en 1280, 900 y 390 px). Pendiente: confirmar en el navegador que el enlace y el mapa muestran el local correcto.

### Día 66 — Miércoles 16/12/2026 — Documentación

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 60 (Lunes 07/12/2026), conservados en su orden original.
- **Reprogramación del 11/12:** desplazado dos jornadas por los feriados del martes 08 y miércoles 09/12; antes previsto para el lunes 14/12/2026.
- **Estado:** Completado el jueves 17/12, junto con el día 67 (en la sesión con Claude Code).
- **Horas previstas:** 5 h. **Acumulado previsto:** 300/320 h.
- [x] Generación de diagramas de componentes y flujo de datos para el informe. *(`docs/diagramas/diagramas.md`: 11 diagramas Mermaid.)*
- [x] Contrastar los diagramas con los módulos y servicios implementados. *(Comprobación automática `docs/qa/dia-66/contrastar-diagramas.mjs` y lectura de migraciones; 2 correcciones.)*
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Diagramas: (1) vista general (web, almacenamiento del navegador, Supabase Auth/REST/Storage, Google Maps y redes); (2) capas del frontend; (3) árbol de componentes y rutas, públicas y del panel; (4) flujo de la carta (`menuStore`, modo local o remoto, refresco cada 60 s); (5) secuencia de un pedido con `create_order` y `request_id`; (6) secuencia de una reserva con `create_reservation`; (7) panel: login con rol, RLS, recarga cada 30 s, conflicto entre sesiones y estados de pedidos y reservas; (8) eventos y promociones (afiche a WebP, buckets, ventana de la portada); (9) modelo de datos (11 tablas). Incluye una tabla de correspondencia diagrama → archivos. Contraste: las 95 rutas citadas existen, los 85 módulos `.ts/.tsx` de `src/` aparecen citados, los 36 componentes nombrados existen y las 3 funciones RPC, 11 tablas y 3 funciones de control están en las migraciones. Correcciones al contrastar: una reserva confirmada **no** puede cancelarse (el disparador solo permite `pending → confirmed/cancelled`), y los códigos públicos son `PED-XXXXXXXX` y `RES-XXXXXXXX`. Diferencias que se dejan anotadas: `restaurant_locations` existe pero no se usa (una sola sede), Cloudinary está preparado en `imageSources.ts` pero ningún plato tiene foto, y `backend/` (ASP.NET) no está conectado. No se generaron imágenes PNG/SVG: el intento de dibujarlas con Mermaid descargado de internet fue bloqueado en la sesión; GitHub y la vista previa de VS Code los dibujan, y se pueden exportar desde mermaid.live. `npm run lint` y `npm test` 186/186 correctos.
- **Commits / evidencia:** `docs/diagramas/diagramas.md`, `docs/qa/dia-66/contrastar-diagramas.mjs`. Cambios sin commit (sesión del 17/12 con Claude Code).
- **Pendientes y siguiente paso:** Exportar como imagen los diagramas que se usen en el informe. Si cambia la arquitectura (por ejemplo, si se retoma el backend ASP.NET), actualizar los diagramas y repetir `contrastar-diagramas.mjs`. Siguiente: día 67 (capturas).

### Día 67 — Jueves 17/12/2026 — Documentación

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 61 (Martes 08/12/2026), conservados en su orden original.
- **Reprogramación del 11/12:** desplazado dos jornadas por los feriados del martes 08 y miércoles 09/12; antes previsto para el martes 15/12/2026.
- **Estado:** Completado el jueves 17/12 (en la sesión con Claude Code).
- **Horas previstas:** 5 h. **Acumulado previsto:** 305/320 h.
- [x] Toma de capturas de pantalla de la plataforma en funcionamiento (Mobile/Desktop). *(38 capturas en `docs/capturas/`.)*
- [x] Capturar vistas con datos de prueba sin exponer información de clientes. *(Supabase simulado con datos ficticios; nada llega al proyecto real.)*
- [x] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** Script `docs/qa/dia-67/tomar-capturas.mjs` sobre la versión compilada (`npm run build` + `vite preview`): 19 vistas en escritorio (1440 × 900) y móvil (390 × 844, densidad 2): portada con la ventana del evento y completa, carta, carrito, pedido (formulario, resumen y recibido), reserva (formulario y enviada), eventos, promociones y las siete pantallas del panel (login, resumen, pedidos, detalle, reservas, carta, eventos, promociones). Todas las peticiones a Supabase se responden con datos ficticios (`docs/qa/dia-61/supabase-simulado.mjs` más eventos, promociones, Storage, `create_order` y `create_reservation`); 21 peticiones simuladas por tamaño, ninguna fuera de lo previsto, y 0 errores de consola. El mapa de Google se sustituye por un recuadro. El afiche del evento de prueba usaba primero una foto de comensales; se cambió por la fachada porque falta el permiso de las personas que aparecen. Se guardan en JPG (calidad 85): en PNG ocupaban 17 MB y en JPG 5,7 MB. Índice en `docs/capturas/README.md`. `npm run lint` y `npm test` 186/186 correctos.
- **Commits / evidencia:** `docs/capturas/` (38 JPG, `README.md`, `capturas.json`), `docs/qa/dia-67/tomar-capturas.mjs`. Cambios sin commit (sesión del 17/12 con Claude Code).
- **Pendientes y siguiente paso:** La portada (`02-portada-*`) muestra las fotos de comensales del restaurante: no usarlas fuera del informe hasta confirmar el permiso. Cuando se publique la web, se pueden repetir capturas reales del proyecto conectado con datos de prueba. Siguiente: día 68 (entorno de producción simulado), viernes 18/12.

- **Trabajo adicional del 17/12 — Cuentas del equipo (alcance nuevo, pedido por el usuario):** «Crear cuenta» en el panel (`/admin/registro`: nombre y apellido, teléfono, correo, contraseña de al menos 8 caracteres con letras y números, repetirla, mostrar contraseñas y tipo de cuenta) con dos tipos: **gerente** (carta y precios, y aprueba cuentas) y **trabajador** (pedidos, reservas, eventos y promociones; en la carta solo marca platos agotados). Toda cuenta nueva queda **pendiente** y no entra hasta que un gerente la aprueba en la nueva sección «Equipo» (solo visible para el gerente), donde elige el tipo real (el que pidió la persona es solo una propuesta), rechaza o desactiva cuentas; un gerente no puede cambiar su propia cuenta. También «¿Olvidaste tu contraseña?» (`/admin/recuperar` y `/admin/nueva-contrasena`) y avisos claros al iniciar sesión (pendiente, rechazada, desactivada, correo sin confirmar). Si el gerente cambia el acceso de alguien, su panel lo nota al volver a la pestaña. Los permisos se aplican en la base de datos, no solo en la pantalla: migración `202612170001_staff_accounts.sql` (tabla `staff_members` con RLS, disparador de alta en `auth.users`, `current_staff_access`, `set_staff_access`; la carta solo la edita el gerente y el trabajador solo puede cambiar la disponibilidad; la cuenta admin actual pasa a gerente aprobado). Pruebas: `tests/staff-accounts.test.mjs` (8, PGlite: una cuenta pendiente no lee pedidos, un trabajador no cambia precios ni llamando directo al servidor, nadie se da permisos con los datos del registro), `tests/staff-signup.test.mjs` (7) y una de componente; `npm test` 202/202, lint y build correctos. QA con Supabase simulado (`docs/qa/dia-67/revisar-cuentas.mjs`): 31/31 en escritorio y móvil, sin errores en consola; las 26 tareas del panel del día 62 siguen pasando. Diagramas actualizados (`docs/diagramas/diagramas.md`, contraste sin diferencias) y pasos en `docs/supabase.md`. El usuario aplicó la migración y activó el registro en el proyecto real el mismo día. **Añadido después (pedido por el usuario):** botón «Eliminar» en «Equipo» para cuentas ya rechazadas o desactivadas, con confirmación (migración `202612180001_staff_delete.sql`; borra la cuenta de Authentication; 3 pruebas más en PGlite y 4 comprobaciones más en el navegador, 35/35). **Pendiente (usuario):** aplicar esa segunda migración y, al publicar la web, poner su dirección en «Site URL» y «Redirect URLs». Cambios sin commit (sesión con Claude Code).

### Día 68 — Viernes 18/12/2026 — Despliegue

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 62 (Miércoles 09/12/2026), conservados en su orden original.
- **Reprogramación del 11/12:** desplazado dos jornadas por los feriados del martes 08 y miércoles 09/12; antes previsto para el miércoles 16/12/2026.
- **Estado:** Pendiente.
- **Horas previstas:** 5 h. **Acumulado previsto:** 310/320 h.
- [ ] Configuración de entorno de producción simulado (Vercel/Netlify).
- [ ] Verificar variables de entorno, rutas directas y compilación de producción.
- [ ] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** —
- **Commits / evidencia:** —
- **Pendientes y siguiente paso:** —

### Día 69 — Sábado 19/12/2026 — Despliegue

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 63 (Jueves 10/12/2026), conservados en su orden original.
- **Reprogramación del 11/12:** desplazado dos jornadas por los feriados del martes 08 y miércoles 09/12; antes previsto para el jueves 17/12/2026.
- **Estado:** Pendiente.
- **Horas previstas:** 5 h. **Acumulado previsto:** 315/320 h.
- [ ] Despliegue de la versión 1.0 y pruebas en ambiente en vivo.
- [ ] Probar carta, pedido, reserva y acceso administrativo en la URL publicada.
- [ ] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** —
- **Commits / evidencia:** —
- **Pendientes y siguiente paso:** —

### Día 70 — Lunes 21/12/2026 — Cierre

- **Reprogramación del 26/10:** bloque desplazado una jornada; objetivos del antiguo día 64 (Viernes 11/12/2026), conservados en su orden original.
- **Reprogramación del 11/12:** desplazado dos jornadas por los feriados del martes 08 y miércoles 09/12; antes previsto para el viernes 18/12/2026.
- **Estado:** Pendiente.
- **Horas previstas:** 5 h. **Acumulado previsto:** 320/320 h.
- [ ] Revisión final de métricas de horas y consolidación del repositorio.
- [ ] Sumar las horas efectivas registradas y documentar cualquier diferencia con el objetivo.
- [ ] Documentar los cambios, resultados de las pruebas y el punto para continuar.
- **Horas efectivas:** pendientes de registrar.
- **Resultado y pruebas:** —
- **Commits / evidencia:** —
- **Pendientes y siguiente paso:** —

## Alcance y cierre

El plan empieza con datos de ejemplo, LocalStorage y acceso simulado para construir las interfaces; después incorpora almacenamiento compartido, autenticación y permisos reales antes de probar pedidos y reservas entre dispositivos. Los pagos en línea quedan fuera del alcance.

La entrega incluye carta pública, carrito, registro de pedidos, reservas, administración, pruebas, documentación y despliegue. Las reglas y contenidos del restaurante se confirmarán durante el desarrollo.

Tras las reprogramaciones del 26/10 y del 11/12, los 64 bloques de objetivos conservan 320 horas de referencia y terminan provisionalmente el 21/12/2026. Se excluyen los feriados del 08/10, 08/12 y 09/12, y los permisos del 15 y 16/10; las actividades del 17, 19, 21 y 24/10 se conservan como registros complementarios sin asignarles horas no confirmadas. El cierre horario se calculará con las horas efectivas, incluidas esas actividades cuando se confirmen. La fecha prevista no acredita por sí misma haber trabajado 320 horas.
