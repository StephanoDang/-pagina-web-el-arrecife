# Respaldo, restauración y operación — El Arrecife

Preparado el 30/11/2026 (día 54). Describe cómo respaldar y restaurar los datos compartidos en Supabase, cómo configurar el entorno publicado y qué datos de clientes se guardan. **Todavía no existe un proyecto Supabase conectado ni un hosting contratado**; los pasos están verificados localmente con un ensayo sobre PGlite (`tests/supabase-backup.test.mjs`) y deben repetirse en el proyecto real.

## Qué se respalda

| Tabla | Contenido | Datos personales |
| --- | --- | --- |
| `menu_categories`, `dishes`, `dish_category_links`, `dish_presentations` | Carta, precios y disponibilidad | No |
| `restaurant_locations` | Sedes | No |
| `reservation_policy` | Horario, máximo por reserva, capacidad y duración de visita | No |
| `orders`, `order_items` | Pedidos recibidos y sus líneas | **Sí**: nombre, teléfono y dirección de delivery |
| `reservations` | Solicitudes de reserva | **Sí**: nombre y teléfono |

El esquema (tablas, funciones, RLS) **no** se respalda como datos: vive en `supabase/migrations/` dentro de Git. La carta inicial puede regenerarse con `npm run seed:generate`, pero los cambios hechos desde el panel solo están en la base de datos.

Las cuentas del personal (`auth.users`) las administra Supabase; si se pierde el proyecto se vuelven a invitar y a asignar `app_metadata.role = "admin"` (ver [configuración de Supabase](supabase.md)).

## Respaldo

1. **Respaldos del proveedor.** En el Dashboard, **Database → Backups**, comprobar qué ofrece el plan contratado (frecuencia, días conservados, restauración a un punto en el tiempo). No asumir que existen respaldos automáticos descargables: depende del plan y debe confirmarse antes de publicar.
2. **Respaldo propio de datos** (recomendado además del proveedor, por ejemplo cada semana y antes de aplicar una migración):

   ```bash
   supabase link --project-ref <ref>          # pide la contraseña de la base; no se guarda en el repositorio
   supabase db dump --linked --data-only --use-copy -f backups/arrecife-AAAA-MM-DD.sql
   ```

   Alternativa sin la CLI: `pg_dump --data-only --schema=public "<cadena de conexión>" -f backups/...sql`, con la cadena de **Connect** del Dashboard.
3. **Custodia.** El archivo contiene datos personales. Guardarlo cifrado y con acceso limitado a las personas responsables; nunca en Git (`backups/` y `*.dump` están en `.gitignore`) ni en carpetas compartidas públicamente. Eliminar los respaldos que superen el plazo de conservación que defina el restaurante.

## Restauración

Restaurar primero en un proyecto **de prueba**, nunca directamente sobre producción.

1. Crear un proyecto vacío y aplicar las migraciones en orden (`supabase db push` o SQL Editor). **No** ejecutar `seed.sql`: los datos vienen del respaldo.
2. Vaciar la fila por defecto de `reservation_policy` (la migración la crea) y cargar los datos con los triggers desactivados, para conservar `created_at`, estados e historial:

   ```bash
   psql "<cadena de conexión>" --single-transaction \
     -c "set session_replication_role = replica" \
     -c "delete from public.reservation_policy" \
     -f backups/arrecife-AAAA-MM-DD.sql
   ```

   Si se restaura tabla por tabla, respetar el orden: `menu_categories`, `dishes`, `dish_category_links`, `dish_presentations`, `restaurant_locations`, `reservation_policy`, `orders`, `order_items`, `reservations`.
3. Comprobar: número de filas por tabla, que el total de cada pedido coincide con la suma de sus líneas, que los platos desactivados siguen desactivados, que un reintento con un `request_id` existente devuelve el mismo pedido y que el panel muestra pedidos y reservas con una cuenta administradora.
4. Volver a crear/invitar las cuentas del personal si el proyecto es nuevo y actualizar las variables del hosting si cambió la URL.

### Ensayo realizado (30/11/2026)

`tests/supabase-backup.test.mjs` ejecuta el procedimiento anterior con datos ficticios: crea una base con migraciones y seed, registra pedidos (uno en preparación), una reserva, un plato desactivado y un cambio de política; exporta los datos, crea una base nueva solo con migraciones, restaura sin triggers y verifica filas, importes, estados, `created_at`, disponibilidad, idempotencia de `create_order`, creación de pedidos nuevos y que las transiciones inválidas siguen bloqueadas. También comprueba que los datos personales solo aparecen en `orders` y `reservations`. Pendiente: repetir el ensayo con `supabase db dump` en el proyecto real.

## Configuración del entorno publicado

- **Variables del hosting** (proveedor pendiente de definir): `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (clave pública). Se incorporan al JavaScript en `npm run build`, así que deben estar definidas en el entorno de compilación. **Nunca** `service_role` ni la contraseña de la base.
- **Rutas del SPA:** el hosting debe responder `index.html` para rutas como `/carta`, `/pedidos` o `/admin/pedidos` (regla de *rewrite*/*fallback*).
- **Supabase Auth:** en **Authentication → URL Configuration**, poner la URL publicada como Site URL. Desactivar el registro público de usuarios si solo el personal debe tener cuentas (**Authentication → Sign In / Providers**).
- **Migraciones:** aplicar en orden los archivos de `supabase/migrations/`; después `supabase/seed.sql` solo en la carga inicial (volver a ejecutarlo restablece nombres y precios de la carta original).
- **Política de reservas:** el horario de `reservation_policy` (11:00–17:00, todos los días) está confirmado; el máximo de 10 personas es provisional; `capacity_people` y `visit_minutes` quedan vacíos (sin control de capacidad) hasta que el restaurante confirme aforo por sede y duración. Se cambian desde el SQL Editor con una cuenta de confianza.
- **Abuso de formularios:** sin limitación de frecuencia todavía; decidir al elegir hosting (por ejemplo, CAPTCHA o Edge Function).

## Uso de datos de clientes

Revisión del 30/11/2026:

- **Qué se guarda:** nombre, teléfono y, solo para delivery, dirección. No se piden correo, documento ni pagos. Los borradores locales (modo sin servicio) quedan en el navegador del cliente.
- **Quién accede:** solo cuentas con `app_metadata.role = "admin"` (RLS); el público no puede leer pedidos ni reservas, ni siquiera los propios.
- **Para qué:** preparar y entregar el pedido o atender la reserva.
- **Pendiente de decidir con el restaurante:** plazo de conservación de pedidos y reservas y su eliminación o anonimización; texto de aviso de privacidad en los formularios; responsable de atender solicitudes de acceso o borrado; registro del banco de datos si corresponde según la Ley N.º 29733 de Protección de Datos Personales del Perú. No se ha implementado borrado automático porque el plazo no está definido.
