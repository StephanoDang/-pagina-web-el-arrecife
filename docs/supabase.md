# Configuración de Supabase

La aplicación puede leer el URL del proyecto y su clave pública desde variables Vite. No se debe colocar una clave `service_role` en variables `VITE_*`: Vite las incorpora al JavaScript que recibe el navegador.

1. Copiar `.env.example` a `.env.local`.
2. Reemplazar `VITE_SUPABASE_URL` por el Project URL y `VITE_SUPABASE_ANON_KEY` por la clave pública/publishable del proyecto.
3. Reiniciar `npm run dev` para que Vite vuelva a cargar las variables.
4. Desde el código o la consola del navegador, llamar `checkSupabaseConnection()` desde `src/config/supabase.ts`. La comprobación consulta el endpoint REST sin escribir datos.

No se guardan credenciales reales en Git. La conexión real, las migraciones y los datos de ejemplo quedan pendientes de las credenciales del proyecto y del esquema definido para el día 45; las comprobaciones locales solo validan la configuración y simulan la respuesta REST.

## Autenticación administrativa

El panel usa Supabase Auth con correo y contraseña. En Supabase, crea/invita las cuentas del personal y asigna `app_metadata.role = "admin"` a cada administrador desde un entorno confiable (por ejemplo, Dashboard o servidor con `service_role`). Nunca asignes el rol desde el navegador ni guardes `service_role` en variables `VITE_*`. El panel valida el rol y expulsa sesiones de usuarios autenticados que no lo tengan; Supabase renueva los tokens y elimina la sesión de esta pestaña al cerrar sesión.

Sin URL y clave pública válidas el formulario no inicia sesión. La protección real de datos requiere además aplicar la migración RLS de `../supabase/migrations/202611230001_shared_data_and_rls.sql`; las rutas de React solo controlan la interfaz y no sustituyen RLS.

## Migraciones y verificación local (23/11/2026)

Las migraciones de `supabase/migrations/` se aplican en orden de nombre (lista completa en las secciones de abajo, hasta la 5.ª del 14/12):

1. `202611230001_shared_data_and_rls.sql`: tablas, restricciones, índices y RLS iniciales.
2. `202611230002_catalog_codes_and_order_rpc.sql`: correcciones de la auditoría:
   - columnas `code` en categorías, platos y presentaciones para enlazar los ids de texto de `src/data/menu.ts` (`leche-tigre`, `unica`) con las filas UUID;
   - elimina las inserciones públicas directas en `orders` y `order_items`; los pedidos solo se crean con `public.create_order(...)`;
   - `create_order` valida cliente, método, dirección y líneas; toma precios y disponibilidad del catálogo, calcula subtotales y total, inserta pedido y líneas en una sola transacción y devuelve el pedido existente si se repite `request_id`;
   - el costo de delivery queda `null` (no calculado) mientras no se confirme; el total corresponde solo a productos;
   - los administradores solo pueden cambiar `status`, siguiendo las transiciones de la interfaz (pedidos: pendiente → en preparación → entregado, con cancelación antes de entregar; reservas: pendiente → confirmada o cancelada); las líneas de pedido no se editan ni borran;
   - las reservas públicas usan la fecha de Lima (Supabase trabaja en UTC) y `created_at` lo fija el servidor.

`npm test` incluye `tests/supabase-rls.test.mjs`, que aplica ambas migraciones sobre PostgreSQL embebido (PGlite) con roles `anon` y `authenticated` equivalentes a Supabase y comprueba RLS, permisos y `create_order` con datos ficticios. Es una verificación local: no sustituye la prueba en un proyecto Supabase real.

### Aplicar en un proyecto de desarrollo

Usar un proyecto sin datos reales de clientes.

1. Crear el proyecto en Supabase y copiar Project URL y clave pública a `.env.local` (pasos de arriba).
2. En el Dashboard, abrir **SQL Editor** y ejecutar el contenido de cada migración, en orden, y después `supabase/seed.sql` (carga inicial de la carta). Alternativa con Supabase CLI: `supabase link --project-ref <ref>` y `supabase db push`; la contraseña de la base de datos se introduce localmente y no se guarda en el repositorio.
3. Crear o invitar la cuenta del personal en **Authentication → Users**. Asignar el rol desde **SQL Editor** (proceso de confianza, no desde la web):

   ```sql
   update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'
   where email = 'correo-del-personal@ejemplo.com';
   ```

   La persona debe cerrar sesión y volver a entrar para que el token incluya el rol.
4. Comprobaciones manuales en el proyecto conectado:
   - `checkSupabaseConnection()` responde «Conexión con Supabase disponible».
   - Login con la cuenta administradora entra a `/admin`; una cuenta sin rol recibe el rechazo y se cierra su sesión.
   - Con la clave pública y sin sesión: leer `dishes` devuelve solo disponibles; leer `orders` o `reservations` devuelve error de permisos; insertar en `orders` falla.
   - Expiración: en **Authentication → Settings** se puede reducir temporalmente el JWT expiry para observar la renovación automática; al cerrar sesión la pestaña pierde el acceso.

## Operaciones conectadas (30/11/2026)

3. `202611300001_connected_operations.sql`:
   - `dishes.sort_order` (orden de la carta) y `updated_at` automático;
   - `public.admin_save_dish(code, create, name, description, category_code, price_cents)`: crea o edita un plato en una transacción (primera presentación, categoría principal); solo administradores (`security invoker` + RLS);
   - reservas solo mediante `public.create_reservation(request_id, name, phone, date, time, people)`: valida nombre, teléfono, personas, fecha (hoy en Lima hasta 365 días) y horario; ignora reintentos con el mismo `request_id`; serializa las solicitudes de un mismo día con un *advisory lock* y, si hay capacidad configurada, rechaza con `capacity_exceeded` la suma de personas de visitas que se solapan (cálculo conservador). Se retira la inserción pública directa;
   - `public.reservation_policy` (una fila, solo administradores): `opens_at`, `closes_at`, `max_people` y, vacíos por ahora, `capacity_people` y `visit_minutes`.

## Límites contra reservas repetidas (07/12/2026)

4. `202612070001_reservation_abuse_limits.sql` (redefine `public.create_reservation`):
   - **Teléfono:** una sola reserva *pendiente* por teléfono y fecha de visita (se comparan los últimos 9 dígitos). Error `reservation_already_pending`. Una reserva confirmada o cancelada ya no bloquea.
   - **IP:** como máximo 5 solicitudes por IP en 24 h (error `too_many_reservations`). Límite suave porque en Perú muchas personas comparten IP (CGNAT en datos móviles, WiFi compartido). La IP se toma de `cf-connecting-ip`, `x-forwarded-for` o `x-real-ip` en `request.headers`; se guarda solo como hash SHA-256 con sal secreta (`private.app_secrets`, no expuesto por la API) en `reservations.client_ip_hash` y se borra a las 48 h. Sin cabecera de IP no se aplica.
   - Un reintento con el mismo `request_id` no cuenta como solicitud nueva.
   - Verificado con PGlite en `tests/supabase-connected.test.mjs`. Pendiente comprobar en el proyecto real que Supabase entrega la IP del visitante en esas cabeceras.

## Eventos con afiche (14/12/2026)

5. `202612140001_events.sql`:
   - tabla `public.events` (nombre, texto corto, ruta del afiche, botón opcional `/reservas`, `/carta` o `/pedidos`, fechas `starts_on`–`ends_on` incluidas, `active`); la base de datos rechaza fechas invertidas, eventos de más de un año y rutas de afiche con otro formato;
   - el público solo lee eventos activos dentro de sus fechas, según el día de Lima; solo el administrador crea, edita y borra;
   - bucket público `event-images` de Storage (máximo 5 MB; JPG, PNG o WebP): cualquiera ve los afiches, solo el administrador sube y borra. Este bloque se salta en PGlite, que no tiene el esquema `storage`.
   - Al abrir la portada, la web muestra el evento vigente que empezó más tarde en una ventana con su afiche, una vez por visita (`sessionStorage`). Antes de subirlo, el panel reduce el afiche a 1600 px y lo convierte a WebP.
   - Verificado con PGlite (`tests/supabase-rls.test.mjs`) y en el navegador con Supabase simulado (`docs/qa/dia-64/`). **Pendiente:** aplicar la migración en el proyecto real y comprobar la subida de un afiche.

### Carta inicial (seed)

`supabase/seed.sql` se genera desde `src/data/menu.ts` con `npm run seed:generate` (35 categorías, 173 productos, 270 presentaciones). Es idempotente y no reactiva platos desactivados, pero **restablece nombres, descripciones y precios** de la carta original: ejecutarlo solo en la carga inicial o para un restablecimiento intencional. La prueba `tests/supabase-connected.test.mjs` falla si el archivo no está al día.

### Modo conectado de la web

Con `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` configuradas, la web cambia de modo automáticamente:

- **Carta:** se lee del servicio al abrir la página, al volver a la pestaña y cada 60 s. Mientras carga o si falla, muestra la última carta válida y un aviso con «Reintentar»; el servidor revalida precios y disponibilidad al recibir el pedido.
- **Pedidos:** tras revisar el resumen, «Enviar pedido al restaurante» llama a `create_order`. Solo se muestra «Pedido recibido» con la respuesta del servidor (código, hora y total calculado por el servidor). Ante un corte de red se muestra que el pedido no está confirmado y se permite reintentar con el mismo `request_id`, guardado junto al borrador para que tampoco se duplique tras recargar.
- **Reservas:** el formulario pide además nombre y teléfono y envía la solicitud con `create_reservation`; mismo tratamiento de errores y reintentos.
- **Panel:** pedidos y reservas se leen del servicio, se recargan cada 30 s y al volver a la pestaña, y muestran «Reintentar» si falla la conexión. Los cambios de estado se aplican solo si el registro sigue en el estado visto (control optimista); si otra sesión lo cambió, se informa el conflicto y se recarga. La gestión de platos guarda en el servicio y la carta pública de otros dispositivos lo refleja en su siguiente actualización.

Sin credenciales todo sigue funcionando en el modo local de demostración anterior.

### Uso desde el cliente

- Pedidos: `supabase.rpc('create_order', { p_request_id, p_customer_name, p_phone, p_delivery_method, p_delivery_address, p_items })`, con `p_items = [{ dish, presentation, quantity }]` usando los códigos de la carta. Generar `p_request_id` una sola vez por envío y reutilizarlo en los reintentos. Los errores llegan como mensajes `invalid_*`, `unavailable_items` u `order_total_too_large`.
- Reservas: `supabase.rpc('create_reservation', { p_request_id, p_customer_name, p_phone, p_visit_date, p_visit_time, p_people })`. La inserción directa ya no está permitida.
- Implementación: `src/data/remote/` (carta, pedidos, reservas, panel y clasificación de errores).
- Pendiente: repetir todas las comprobaciones contra un proyecto Supabase real; definir capacidad y duración de visitas con el restaurante antes de activar el control de capacidad.
Respaldo y restauración: ver [respaldo y operación](respaldo-y-operacion.md).
