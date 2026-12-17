# Pendientes por hacer — El Arrecife

Lista consolidada de asuntos que siguen abiertos en la bitácora al **07/12/2026**, preparada como traspaso de trabajo a Claude Code. Incluye pendientes vigentes de días ya transcurridos, tareas técnicas que aún se pueden resolver en el repositorio y decisiones/materiales que dependen de ti o del restaurante. Los objetivos con fecha futura siguen en el [calendario de la bitácora](bitacora-diaria.md).

## Decisión del 23/11: backend propio

Supabase se reemplaza por una API en ASP.NET Core (.NET 10) en Render, con PostgreSQL en Neon y fotos en Cloudinary. Ver [backend/README.md](../backend/README.md). Las tareas de Supabase de abajo quedan sustituidas por las equivalentes del backend; las reglas de `supabase/migrations/` se trasladan a la API.

- [x] Esqueleto de la API: `/api/health`, `/api/menu`, carga inicial de la carta, migración EF Core, Dockerfile, `render.yaml` y 4 pruebas.
- [ ] **Usuario:** crear cuentas en Neon y Render (idealmente a nombre de la empresa), guardar la cadena de Neon con `dotnet user-secrets` y desplegar con `render.yaml`.
- [ ] Login del personal en la API (contraseñas cifradas, token con rol administrador) y reemplazo del login de Supabase en la web.
- [ ] Edición de carta y disponibilidad desde el panel contra la API.
- [ ] Reservas y pedidos con validación en servidor (precios desde el catálogo, idempotencia, transiciones de estado, fecha de Lima).
- [ ] Subida de fotos a Cloudinary.
- [ ] Conectar la web a la API, con estados de carga, error y reintento, y «despertar» la API al abrir la página.
- [ ] Retirar `@supabase/supabase-js`, la configuración y las migraciones de Supabase cuando la API las reemplace.
- [ ] Confirmar la aprobación del jefe del plan de costos (dominio, Cloudflare Pages, Zoho). *(«Eventos» se agregó al alcance el 14/12 por decisión del usuario: ventana con afiche en la portada gestionada desde el panel.)*

### Propiedad de las cuentas (23/11)

Las cuentas de producción deben pertenecer al jefe/empresa; el desarrollador participa como colaborador invitado y se le retira el acceso al terminar. Así la empresa conserva dominio, web y datos sin depender de una cuenta personal.

| Servicio | Dueño | Acceso del desarrollador |
| --- | --- | --- |
| Correo `gerencia@elarrecifedemamafe.com` (Zoho) | Jefe | Configuración inicial; el jefe guarda la contraseña |
| Dominio (Cloudflare) | Jefe | Miembro invitado |
| Base de datos (Neon) | Jefe | Miembro de la organización |
| API (Render) | Jefe | Miembro del espacio de trabajo |
| Fotos (Cloudinary) | Jefe | Usuario invitado |
| Código (GitHub) | Organización de la empresa (pendiente) | Colaborador |
| Panel administrativo de la web | Usuario propio del jefe | Usuario propio, separado |

- [ ] Crear primero el correo corporativo del jefe y registrar con él las demás cuentas. Si aún no existe, usar un correo del jefe y cambiarlo después; no usar el correo personal del desarrollador.
- [ ] Activar la verificación en dos pasos con el celular del jefe.
- [ ] Revisar en cada plan gratuito si permite invitar miembros; si no, usar la cuenta del jefe con su autorización y credenciales bajo su control.
- [ ] Crear una organización gratuita de GitHub de la empresa (jefe como dueño) y transferir el repositorio; Render despliega desde él.
- [ ] Una base Neon **solo de desarrollo**, sin datos reales, puede crearse en la cuenta del desarrollador; la de producción va en la cuenta del jefe.
- [ ] Al cerrar las prácticas: documento de traspaso con servicios, uso, renovaciones y costos, y retiro de accesos del desarrollador.

## Acciones que dependen de mí o del restaurante

### Supabase y cuentas administrativas *(sustituido por el backend propio el 23/11)*

- [ ] Crear o elegir el proyecto Supabase de desarrollo.
- [ ] Configurar localmente `VITE_SUPABASE_URL` y la clave pública (`VITE_SUPABASE_ANON_KEY`) en `.env.local`. No enviar ni publicar claves `service_role`.
- [ ] Crear o invitar la cuenta del personal y asignar `app_metadata.role = "admin"` desde Supabase o un proceso de confianza; este rol no se debe asignar desde la web pública.
- [ ] Confirmar que existe un entorno de pruebas separado de datos reales antes de aplicar migraciones.

### Confirmaciones y material del restaurante

- [x] Entregar el logo y las fotografías de platos/locales en calidad utilizable. *(15/12: logo, 3 de comensales, fachada y 5 de platos; ya publicados en la portada.)*
- [ ] Confirmar que las personas que aparecen en las fotos de comensales autorizaron su publicación en la web.
- [ ] Confirmar la regla para recargos de bebidas cuando coinciden fechas o promociones. La nota informativa está registrada, pero el cálculo automático sigue desactivado.
- [ ] Confirmar la tasa de IGV solo si se necesita mostrar un desglose numérico. Ya está confirmado que los precios publicados incluyen IGV.
- [ ] Confirmar costo, zonas/cobertura y condiciones del delivery. El formulario no suma un costo de entrega que todavía no se ha confirmado.
- [ ] Validar con el restaurante el máximo definitivo de 10 personas por reserva (ya aplicado en servidor con `reservation_policy`), el aforo de referencia de 120, si aplica por sede o al total, la duración de cada visita y cómo se controla la ocupación simultánea.
- [x] Confirmar horarios definitivos. *(30/11: todos los días, de 11:00 a 17:00; aplicado en `/reservas` y en `reservation_policy`.)*
- [ ] Confirmar si la última hora de inicio de reserva debe adelantarse según la duración de la visita (hoy se acepta hasta las 16:59).
- [ ] Aclarar proveedor, cotización y acuerdos para el hosting/despliegue; la bitácora no registra contratación.
- [ ] **Diseño (23/11):** enviar el RUC para el pie de página y confirmar teléfono y correo para la sección «Nuestro local». *(Fotos de la portada y logo: hechos el 15/12. Google Maps muestra el teléfono (01) 525 3571; falta que el restaurante confirme si se publica.)*
- [ ] Indicar el enlace del Libro de Reclamaciones virtual (obligatorio en Perú) para añadirlo al pie de página.
- [ ] Sede confirmada (23/11): solo existe la de Av. El Maestro Peruano 570, Comas 15311 (la web ya está corregida). Falta corregir `docs/menu_arrecife_mamafe.md` y `docs/datos-carta.md`, que aún mencionan «Retablo».
- [ ] Decidir plazo de conservación de pedidos/reservas, aviso de privacidad en formularios y responsable de los datos personales (ver [respaldo y operación](respaldo-y-operacion.md)). Tener en cuenta que el navegador del cliente guarda nombre, teléfono y dirección en el borrador del pedido, y nombre y teléfono en la reserva pendiente (06/12) hasta que se confirma la recepción.
- [ ] Confirmar qué respaldos incluye el plan de Supabase que se contrate.
- [ ] **Panel (11/12, día 62):** preguntar si «Iniciar preparación» y «Marcar entregado» deben pedir confirmación u ofrecer «Deshacer» (hoy no se pueden revertir); si el personal gestionará desde el teléfono (convendría una vista en tarjetas para reservas y platos); si el resumen debe mostrar cifras (pedidos pendientes, reservas de hoy), y si necesitan crear platos con varias presentaciones desde el panel (hoy se crean con una sola).

### Eventos (14/12)

- [x] **Usuario:** aplicar `supabase/migrations/202612140001_events.sql` en el SQL Editor del proyecto real y comprobar en **Storage** que existe el bucket `event-images`. *(Hecho el 15/12.)*
- [x] Crear un evento de prueba desde `/admin/eventos` con un afiche real, abrir la portada en una ventana privada y verificar que sale la ventana. *(Hecho el 15/12 con el evento «CVICHE NUEVO».)*
- [ ] Eliminar desde el panel el evento y la promoción de prueba antes de publicar la web.
- [x] **Usuario:** aplicar `supabase/migrations/202612150001_promotions.sql` en el SQL Editor del proyecto real, comprobar en **Storage** que existe el bucket `promotion-images` y crear una promoción de prueba desde `/admin/promociones`. *(Hecho el 15/12.)*
- [ ] Preguntar al restaurante si quiere afiches verticales (4:5, como Instagram) y quién los diseñará; la ventana los muestra completos en cualquier proporción.

### Cuentas del equipo (17/12)

- [ ] **Usuario:** pegar `supabase/migrations/202612170001_staff_accounts.sql` en el SQL Editor del proyecto real. Después, en **Table Editor → staff_members**, comprobar que la cuenta actual del panel aparece como `manager` / `approved`.
- [ ] **Usuario:** en Supabase → Authentication: activar «Allow new users to sign up» (dejar «Confirm email» activado) y en **URL Configuration** añadir `http://localhost:5173/admin/**` en «Redirect URLs» (y la dirección pública cuando se publique la web). Ver [Supabase](supabase.md#cuentas-del-equipo-17122026).
- [ ] **Usuario:** pegar `supabase/migrations/202612180001_staff_delete.sql` en el SQL Editor (botón «Eliminar» de «Equipo»).
- [ ] **Usuario:** cuando la web esté publicada, poner su dirección en «Site URL» y añadir `https://<dirección>/admin/**` en «Redirect URLs» (sin quitar la de localhost mientras se desarrolle). Comprobar que el hosting envía `/admin/...` a `index.html` (si no, los enlaces de los correos darían 404).
- [ ] Prueba real: crear una cuenta de trabajador con otro correo, confirmar el correo, aprobarla desde «Equipo» y comprobar que puede marcar un plato agotado pero no editar precios; luego desactivarla, comprobar que ya no entra y eliminarla desde «Equipo» (debe desaparecer también de Authentication → Users).
- [ ] Configurar un SMTP propio (por ejemplo, Zoho del restaurante) antes de usarlo de verdad: el correo integrado de Supabase envía muy pocos mensajes por hora.
- [ ] Confirmar con el restaurante si un trabajador debe poder marcar platos como agotados (hoy sí puede; los precios y datos de los platos solo los cambia el gerente).

### Documentación del informe (16–17/12)

- [ ] Exportar como imagen (GitHub, vista previa de VS Code o mermaid.live) los diagramas de `docs/diagramas/diagramas.md` que se usen en el informe. No se generaron PNG/SVG en la sesión del 17/12.
- [ ] Mantener los diagramas al día si cambia la arquitectura y repetir `node docs/qa/dia-66/contrastar-diagramas.mjs`.
- [ ] No usar fuera del informe las capturas de la portada (`docs/capturas/02-portada-*`) hasta confirmar el permiso de las personas de las fotos de comensales.

### Horas reales

- [ ] Informar las horas efectivamente trabajadas de los días 1–14 y 17–56 (incluida la visita a la empresa del 01/12), que la bitácora aún marca como pendientes de registrar. No usar automáticamente las 5 horas previstas como horas reales.
- [ ] Mantener el 15 y 16/10 en 0 horas de proyecto, tal como se registró por el permiso universitario.
- [ ] Confirmar si las visitas, reuniones y jornadas presenciales tuvieron horas dedicadas al proyecto; no sumarlas como bloques técnicos sin confirmación.

## Trabajo técnico pendiente de días pasados

### Día 46 — Entorno de datos (20/11)

- [x] Con las credenciales locales, probar la conexión real a Supabase. *(07/12: proyecto `el-arrecife-web`, plan Free, East US, en la organización «El Arrecife de Mamafé»; URL y clave publishable en `.env.local`.)*
- [x] Aplicar las tres migraciones de `supabase/migrations/` en desarrollo, en orden. *(07/12: desde el SQL Editor, las tres con «Success».)*
- [x] Ejecutar `supabase/seed.sql` (carta). Las sedes aún no se cargan: no hacen falta para pedidos/reservas actuales. *(07/12: REST con la clave pública devuelve 35 categorías, 173 platos y 270 presentaciones.)*
- [ ] Transferir la organización de Supabase al correo del restaurante (invitarlo como Owner y salir) antes de terminar las prácticas; el nuevo dueño cambia la contraseña de la base de datos.

### Día 47 — Autenticación administrativa (21/11)

- [x] Probar el inicio de sesión de una cuenta con rol `admin`. *(07/12: cuenta creada en Authentication con `app_metadata.role = "admin"`; el usuario confirma que entra a `/admin`.)*
- [ ] Confirmar que una cuenta autenticada sin el rol administrativo es rechazada y su sesión se cierra.
- [ ] Confirmar renovación y expiración de sesión contra el proyecto Supabase real.

### Día 48 — Permisos de datos (23/11)

- [ ] Aplicar RLS y verificar como usuario anónimo que no se pueden editar platos ni leer pedidos, líneas de pedido o reservas. *(23/11: verificado localmente sobre PGlite en `tests/supabase-rls.test.mjs`; falta aplicarlo y repetirlo en el proyecto Supabase.)*
- [ ] Verificar que una cuenta administradora sí puede leer/gestionar los datos permitidos. *(23/11: verificado localmente con claims simulados de `app_metadata.role=admin`; falta con una cuenta real.)*
- [x] Implementar una operación de servidor/función para crear pedidos atómicamente, revalidar disponibilidad, precios, cantidades y totales, y evitar envíos duplicados. *(23/11: `public.create_order` en `supabase/migrations/202611230002_catalog_codes_and_order_rpc.sql`; elimina las inserciones públicas directas. Verificada con PGlite: 13 pruebas SQL. Pendiente aplicarla en Supabase y conectarla en `/pedidos`.)*

### Auditoría de la migración (23/11)

- [x] Añadir códigos de catálogo (`code`) para enlazar los ids de texto de `src/data/menu.ts` con las filas UUID.
- [x] Limitar a los administradores a cambiar solo `status`, con transiciones válidas, y dejar las líneas de pedido como historial inmutable.
- [x] Usar la fecha de Lima en la política de reservas y fijar `created_at` en el servidor.
- [x] Generar el seed de la carta (173 productos, 270 presentaciones, 35 categorías) desde `src/data/menu.ts` y verificarlo con PGlite antes de aplicarlo. *(30/11: `npm run seed:generate` → `supabase/seed.sql`; `tests/supabase-connected.test.mjs`.)*
- [x] `npm audit` informaba 12 avisos (3 altos) en dependencias de desarrollo (vite, eslint, zod vía eslint-plugin-react-hooks). *(30/11: `npm audit fix` con aprobación del usuario; vite 8.4.0, 0 vulnerabilidades; 137 pruebas, lint y build correctos.)*
- [ ] Limitación de frecuencia/abuso de envíos públicos (pedidos y reservas): definir al elegir hosting/Edge Functions.

## Pendientes técnicos heredados de otros días

Estos asuntos aparecen en los resultados o siguientes pasos de días anteriores. Siguen vigentes al revisar el código actual; no repetir las tareas ya resueltas que se anotan más abajo.

### Prioridad alta — verificar los flujos conectados (implementados el 30/11)

El código ya usa Supabase cuando hay credenciales y conserva el modo local sin ellas. Todo está verificado con PGlite y cliente simulado; falta la comprobación real:

- [ ] **Carta (día 49):** cambiar precio y disponibilidad desde el panel y verlo en otro navegador.
- [ ] **Pedidos (día 50):** enviar un pedido de prueba desde `/pedidos` y verlo en el panel; reintentar tras cortar la red y confirmar que no se duplica.
- [ ] **Reservas (días 51):** enviar una solicitud y verla en el panel. Configurar `capacity_people` y `visit_minutes` en `reservation_policy` cuando el restaurante confirme aforo y duración; probar envíos simultáneos contra PostgreSQL real.
- [ ] **Estados (día 52):** cambiar el mismo pedido/reserva desde dos sesiones del panel y comprobar el aviso de conflicto.
- [ ] **Errores (día 53):** pasada manual con DevTools sin conexión en carta, pedido, reserva y panel.
- [ ] **Respaldo (día 54):** repetir el ensayo con `supabase db dump` en el proyecto de desarrollo.
- [ ] **Integración (días 55–56):** con dos navegadores (cliente y panel), enviar un pedido y una reserva y procesarlos/confirmarlos desde el panel. *(02/12: verificado localmente en `tests/integration-flows.test.mjs` con PGlite, una sesión de cliente y dos administradoras.)*

### Prioridad media — experiencia y controles de calidad heredados

- [x] **Añadir productos desde la carta (hallazgo del 03/12):** botón de añadir en cada plato/presentación y controles de cantidad y eliminar en el panel del carrito. *(06/12, día 58: `DishCard.tsx` y `CartDrawer.tsx`; ver `docs/qa/dia-58/`.)*
- [x] Encabezado de la carta en horizontal (500–900 px): la línea decorativa cruza el texto. *(06/12: oculta hasta 900 px.)*
- [x] **Carrito perdido al recargar (06/12, día 59):** se guarda en LocalStorage y se sincroniza entre pestañas. Reserva conectada con red caída: ahora se recupera al recargar y se reintenta con el mismo `request_id`.
- [ ] Con Supabase real: comprobar que reintentar un pedido o una reserva que sí llegó devuelve `duplicate: true` y no crea otra fila.
- [ ] **Límites de reservas (07/12):** aplicar `supabase/migrations/202612070001_reservation_abuse_limits.sql` en el proyecto real; comprobar que una segunda reserva pendiente con el mismo teléfono y fecha se rechaza y que `client_ip_hash` se llena (si queda vacío, Supabase no entrega la IP en esas cabeceras y solo funciona el límite por teléfono). Decidir con el restaurante si los pedidos necesitan un límite parecido.
- [x] **Imágenes y carga diferida (07/12, día 60):** fotos adaptables de Cloudinary (`srcset`/`sizes`, `f_auto,q_auto`) y páginas descargadas aparte. Medido con fotos simuladas en `docs/qa/dia-60/`.
- [ ] Fotos reales de platos: añadir el campo de foto a `dishes` (hoy no existe) junto con la subida a Cloudinary, y repetir `docs/qa/dia-60/medir-carga.mjs` con ellas. En la portada, la primera foto del carrusel con `fetchpriority="high"` y el resto con `loading="lazy"`.
- [ ] Opcional: diferir el cliente de Supabase para que la descarga inicial baje de 500 kB (hoy 542 kB sin comprimir, 159 kB con gzip).
- [ ] Pie del panel del carrito a 320 × 568: solo deja ver 1–2 líneas; compactarlo si molesta en un teléfono real.
- [x] **Accesibilidad (11/12, día 61):** Lighthouse 100 en las cinco páginas (portada de 96 a 100) y axe sin violaciones en 34 estados, incluido el panel. Ver `docs/qa/dia-61/`.
- [x] **Usabilidad del panel (11/12, día 62):** 8 problemas corregidos (paginación, confirmación al cancelar reservas, desbordamiento en móvil, foco tras errores, controles de 44 px y otros). Ver `docs/qa/dia-62/`.
- [ ] Probar el panel con el personal del restaurante en su teléfono y con el proyecto real (el día 62 fue una revisión guiada por tareas con datos simulados).

- [ ] Revisar el carrito, formularios de pedido/reserva y panel administrativo en anchuras pequeñas, incluidos 320 px, teclado virtual y áreas seguras. Ya hubo pruebas en emulación, pero queda la validación en teléfono físico.
- [ ] Verificar zoom real al 200 %, navegación completa por teclado y lector de pantalla en páginas públicas y administración. Las comprobaciones automatizadas no sustituyen una pasada con lector de pantalla real.
- [ ] Probar selectores nativos de fecha/hora y todos los controles táctiles en un teléfono físico.
- [x] Revisar el favicon. *(15/12: el logo es el icono de la pestaña y del acceso directo: `public/favicon.png` y `public/apple-touch-icon.png`.)*
- [ ] Hacer una pasada integral de errores al recargar y con conexión interrumpida en carta, carrito, pedido, reserva y backoffice con el proyecto conectado (la lógica ya existe; ver día 53).

### Dependencias para cerrar esos pendientes

- Los flujos conectados dependen de credenciales locales, migración, seed y rol administrativo descritos arriba.
- El envío de delivery y el cálculo de tarifas dependen de la cobertura, condiciones y costo confirmados por el restaurante.
- La validación de capacidad de reservas depende de la duración de turnos, aforo aplicable por sede y reglas de ocupación simultánea.
- La publicación de fotografías y marca depende de recibir los archivos y confirmar permisos.
- Los recargos de bebidas y desglose numérico del IGV requieren las reglas/tasa aún no confirmadas.

## Guía de continuidad para Claude Code

- Usar este archivo junto con [la bitácora](bitacora-diaria.md), [el diseño de datos](diseno-datos-compartidos.md), [la configuración de Supabase](supabase.md) y los resultados de QA en `docs/qa/`.
- Antes de implementar, revisar el código actual y confirmar que la casilla no haya quedado resuelta por un commit posterior. La bitácora tiene notas antiguas que pueden estar desactualizadas.
- No inventar reglas de negocio ni datos. Mantener como borradores locales los pedidos/reservas hasta conectar un backend confiable; no presentar una solicitud como enviada o confirmada si el servicio no la aceptó.
- No poner credenciales reales ni `service_role` en Git o variables `VITE_*`. La autenticación administrativa exige `app_metadata.role = "admin"`; ocultar rutas en React no sustituye RLS.
- Al hacer cambios, registrar en la bitácora el resultado, la evidencia y lo que quede pendiente. Los comandos disponibles son `npm test`, `npm run lint` y `npm run build`.
- Crear y publicar commits desde la cuenta del usuario, con mensajes de una oración en inglés, según la rutina registrada en la bitácora.

## Aclaraciones de estado

- **Día 44 (18/11):** los filtros por día y estado sí aparecen en el código y en el commit `9ed2169` (`feat: add admin reservation filters and shared data design`). El estado “pendiente de commit” de la bitácora quedó desactualizado; las pruebas de filtros están en `tests/admin-reservations.test.mjs`.
- **Menú completo:** la carga inicial y categorías vacías que aparecen como pendientes antiguos quedaron resueltas al completar el menú en el día 6. No se repiten aquí.
- **Carrito:** el 03/12 se vio que `addItem`, `setQuantity` y `removeItem` existían, pero ningún componente los usaba. El 06/12 (día 58) se conectaron a la carta y al panel del carrito, y desde el día 59 el carrito se conserva al recargar.
- **Interfaz administrativa:** layout, gestión local de platos, tablas, filtros, estados de ejemplo y gestión de reservas ya están implementados. El pendiente es sustituir los datos/estados locales por operaciones conectadas, no rehacer las pantallas.
- **Autenticación:** el login real ya está integrado localmente y el rol se valida desde `app_metadata`; lo pendiente es probarlo con credenciales y proyecto reales.
- **RLS:** las políticas están definidas en tres migraciones y verificadas localmente con PGlite (23 y 30/11), pero no aplicadas ni verificadas contra un proyecto Supabase conectado.
- **Días 49–54 (30/11):** implementados y verificados localmente; las casillas abiertas corresponden a pruebas con el servicio real.
- **Días 55–56 (01–02/12):** el 01 fue visita a la empresa; los objetivos de integración se hicieron el 02 en modo local. La prueba con el servicio real queda en «Prioridad alta».
- **Día 57 (03/12):** QA responsive de carta y checkout hecho en emulación (`docs/qa/dia-57/`); falta la prueba en teléfono físico, ya listada arriba.
- **Días 58–59 (previstos para el 04 y el 05/12):** hechos el domingo 06/12 en emulación y con la red simulada (`docs/qa/dia-58/`, `docs/qa/dia-59/`).
- **Día 60 (07/12):** optimización de imágenes y lazy loading con fotos y red simuladas (`docs/qa/dia-60/`); falta repetirlo con fotos reales.
- **No se incluyen los objetivos de los días 61 en adelante:** siguen en la sección futura del calendario.
