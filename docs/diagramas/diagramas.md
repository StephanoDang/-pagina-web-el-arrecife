# Diagramas de componentes y flujo de datos — El Arrecife

Diagramas para el informe de prácticas (día 66, 16/12/2026). Están escritos en Mermaid, así que GitHub y VS Code (vista previa de Markdown) los dibujan directamente. Para pegarlos en el informe como imagen: abrir este archivo en GitHub o en la vista previa de VS Code y exportar/capturar cada diagrama, o pegar el bloque en [mermaid.live](https://mermaid.live) y descargar PNG o SVG.

Se contrastaron con el código del commit `fb127e6` más los cambios de esta sesión: cada archivo nombrado aquí existe y cada módulo de `src/` aparece en algún diagrama o en la tabla final (comprobación automática: `node docs/qa/dia-66/contrastar-diagramas.mjs`).

1. [Vista general del sistema](#1-vista-general-del-sistema)
2. [Capas del frontend](#2-capas-del-frontend)
3. [Árbol de componentes y rutas](#3-árbol-de-componentes-y-rutas)
4. [Flujo de la carta](#4-flujo-de-la-carta)
5. [Flujo de un pedido](#5-flujo-de-un-pedido)
6. [Flujo de una reserva](#6-flujo-de-una-reserva)
7. [Panel administrativo](#7-panel-administrativo)
8. [Eventos y promociones](#8-eventos-y-promociones)
9. [Modelo de datos](#9-modelo-de-datos)
10. [Correspondencia con el código](#10-correspondencia-con-el-código)

## 1. Vista general del sistema

La web es una aplicación de una sola página (React + Vite). No hay servidor propio: el navegador habla directamente con Supabase, y las reglas que importan (precios, horarios, permisos, estados) se aplican en la base de datos con RLS, funciones y disparadores. Sin credenciales de Supabase la web funciona en **modo local** (carta guardada en el navegador y pedidos/reservas como borradores que no se envían).

```mermaid
flowchart LR
  cliente(["Cliente<br/>(navegador o teléfono)"])
  personal(["Personal del restaurante<br/>(panel /admin)"])

  subgraph web["Aplicación web — React 19 + Vite"]
    publico["Sitio público<br/>portada, carta, pedidos,<br/>reservas, eventos, promociones"]
    panel["Panel administrativo<br/>pedidos, reservas, carta,<br/>eventos, promociones"]
  end

  subgraph navegador["Almacenamiento del navegador"]
    ls[("LocalStorage<br/>carrito, borradores,<br/>envíos pendientes")]
    ss[("SessionStorage<br/>evento ya visto")]
  end

  subgraph supabase["Supabase (proyecto el-arrecife-web)"]
    auth["Auth<br/>login con rol admin"]
    rest["API REST (PostgREST)<br/>+ funciones RPC"]
    db[("PostgreSQL<br/>tablas con RLS,<br/>disparadores")]
    storage[("Storage<br/>event-images,<br/>promotion-images")]
  end

  maps["Google Maps<br/>(mapa insertado y enlace)"]
  redes["Facebook / Instagram"]

  cliente --> publico
  personal --> panel
  publico <--> ls
  publico <--> ss
  publico -- "lee carta, eventos,<br/>promociones; envía<br/>pedidos y reservas" --> rest
  publico -- "afiches públicos" --> storage
  panel -- "inicia sesión" --> auth
  panel -- "gestiona datos<br/>(token con rol admin)" --> rest
  panel -- "sube y borra afiches" --> storage
  rest --> db
  auth -. "app_metadata.role" .-> db
  publico --> maps
  publico --> redes
```

## 2. Capas del frontend

Cada capa solo usa las de abajo. La lógica de negocio del navegador (totales, validaciones, filtros, estados) está en funciones puras de `src/data/` y `src/pages/admin/*.ts`, que son las que cubren las pruebas de `tests/`.

```mermaid
flowchart TB
  entrada["Entrada<br/>main.tsx · App.tsx · lazyPage.ts · pages/lazyPages.ts"]
  paginas["Páginas<br/>pages/*.tsx · pages/order · pages/reservation · pages/admin/*.tsx"]
  componentes["Componentes compartidos<br/>components/* · pages/admin/components/*"]
  estado["Estado global y hooks<br/>context/CartProvider · context/AuthProvider · hooks/useCart ·<br/>hooks/usePublicPromotions · data/menuStore · pages/admin/useRemoteCollection"]
  logica["Lógica pura (sin red)<br/>data/cartTotals · cartItems · cartStorage · orderDraft · reservationDraft ·<br/>reservationValidation · events · promotions · filterMenu · menu …"]
  remoto["Acceso remoto<br/>data/remote/*Remote.ts · remoteError.ts (RemoteResult)"]
  config["Configuración<br/>config/supabase.ts · config/supabaseClient.ts (.env.local)"]
  servicio[("Supabase")]

  entrada --> paginas --> componentes
  paginas --> estado
  componentes --> estado
  estado --> logica
  paginas --> logica
  estado --> remoto
  paginas --> remoto
  remoto --> config --> servicio
```

## 3. Árbol de componentes y rutas

Solo la portada va en la descarga inicial; las demás páginas se descargan aparte (`lazyPage`) y se adelantan cuando el navegador queda libre. El panel nunca se descarga para el público.

```mermaid
flowchart TB
  main["main.tsx<br/>configura la carta remota si hay credenciales"]
  main --> router["BrowserRouter"] --> cart["CartProvider<br/>(carrito + LocalStorage)"] --> authp["AuthProvider<br/>(sesión y rol admin)"] --> app["App<br/>PageLoader + Routes"]

  app --> login["/admin/login<br/>AdminLoginPage"]
  app --> signup["/admin/registro<br/>AdminSignupPage"]
  app --> pwd["/admin/recuperar y /admin/nueva-contrasena<br/>AdminPasswordPages"]
  app --> guard["RequireAdmin"]
  guard --> layout["AdminLayout<br/>menú lateral y barra superior"]
  layout --> section["AdminSection"]
  section --> sInicio["inicio"]
  section --> sPedidos["pedidos → AdminOrderManagementPage<br/>└ AdminOrderDetail"]
  section --> sReservas["reservas → AdminReservationManagementPage"]
  section --> sCarta["carta → AdminDishManagementPage<br/>└ AdminDishFilterBar, AdminDishFormFields"]
  section --> sEventos["eventos → AdminEventManagementPage"]
  section --> sPromos["promociones → AdminPromotionManagementPage"]
  section --> sEquipo["equipo → AdminTeamPage<br/>(solo gerente)"]
  sPedidos & sReservas & sCarta & sEventos & sPromos & sEquipo -.-> adminUi["components/: AdminTable, AdminModal,<br/>AdminButton, AdminPagination, AdminSyncStatus"]

  app --> site["PublicSite"]
  site --> header["Header (logo, menú, botón carrito)"]
  site --> footer["Footer"]
  site --> drawer["CartDrawer"]
  site --> rutas["Routes públicas"]
  rutas --> home["/ HomePage"]
  home --> popup["EventPopup"]
  home --> rotator["PhotoRotator"]
  home --> homePromos["HomePromotions → PromotionCard"]
  rutas --> menu["/carta MenuPage"]
  menu --> cats["MenuCategories"]
  menu --> dish["DishCard"]
  rutas --> order["/pedidos OrderPage"]
  order --> review["OrderReview"]
  order --> received["OrderReceived"]
  rutas --> res["/reservas ReservationPage"]
  res --> resSum["ReservationSummary"]
  rutas --> events["/eventos EventsPage"]
  rutas --> promos["/promociones PromotionsPage → PromotionCard"]
  rutas --> nf["* PlaceholderPage (no encontrada)"]
```

## 4. Flujo de la carta

`menuStore` es la única fuente de la carta para la web pública y el panel. En modo conectado parte de la carta incluida en la web (`data/menu.ts`) mientras llega la de Supabase, la vuelve a pedir cada 60 s mientras hay una vista abierta y, si falla, conserva la última válida con un aviso.

```mermaid
flowchart LR
  ref["data/menu.ts<br/>carta de referencia<br/>(35 categorías, 173 platos)"]
  env{"¿Hay credenciales<br/>VITE_SUPABASE_*?"}
  store["data/menuStore.ts<br/>useMenuDishes()"]
  local[("LocalStorage<br/>el-arrecife.menu.v1")]
  remote["data/remote/menuRemote.ts<br/>fetchRemoteMenu()"]
  db[("dishes + dish_presentations<br/>+ dish_category_links")]
  vistas["MenuPage · CartDrawer ·<br/>OrderPage · AdminDishManagementPage"]
  admin["AdminDishManagementPage"]

  ref --> env
  env -- "no: modo local" --> local --> store
  env -- "sí: modo remoto" --> remote
  remote -- "GET /rest/v1/dishes<br/>al iniciar y cada 60 s" --> db
  remote --> store
  store --> vistas
  admin -- "rpc admin_save_dish<br/>PATCH dishes.available" --> db
  admin -- "refreshMenu()" --> store
```

## 5. Flujo de un pedido

El precio que vale es el del servidor: `create_order` vuelve a leer precios y disponibilidad del catálogo, calcula los totales y guarda el pedido y sus líneas en una sola transacción. El `request_id` se genera una vez por borrador y se guarda, así que reintentar (por un corte de red o tras recargar) devuelve el mismo pedido con `duplicate: true` en lugar de crear otro.

```mermaid
sequenceDiagram
  autonumber
  actor C as Cliente
  participant Carta as MenuPage / DishCard
  participant Carrito as CartProvider
  participant LS as LocalStorage
  participant Pedido as OrderPage
  participant Remoto as orderRemote.ts
  participant SB as Supabase (create_order)

  C->>Carta: Añade platos
  Carta->>Carrito: addItem(plato, presentación)
  Carrito->>LS: guarda el-arrecife:cart:v1 (y sincroniza pestañas)
  C->>Pedido: Datos de contacto y entrega
  Pedido->>Pedido: createOrderDraft() valida y calcula totales
  Pedido->>LS: guarda borrador y request_id
  C->>Pedido: Confirma (OrderReview)
  Pedido->>Remoto: submitOrder(borrador, request_id)
  Remoto->>SB: POST /rpc/create_order
  SB->>SB: revalida disponibilidad, precios,<br/>cantidades y totales (una transacción)
  alt aceptado
    SB-->>Remoto: order_id, total, duplicate
    Remoto-->>Pedido: ok
    Pedido->>LS: borra carrito, borrador y request_id
    Pedido-->>C: OrderReceived (código PED-XXXXXXXX)
  else sin red o error reintentable
    SB--xRemoto: error
    Remoto-->>Pedido: RemoteError (network / validation / …)
    Pedido-->>C: mensaje y botón Reintentar (mismo request_id)
  end
```

## 6. Flujo de una reserva

`create_reservation` aplica las reglas de `reservation_policy` (horario de 11:00 a 17:00 en fecha de Lima, máximo de personas) y los límites contra abuso (una reserva pendiente por teléfono y fecha, y por IP cifrada si Supabase la entrega). La solicitud queda guardada como «pendiente de envío» hasta que el servidor confirma la recepción.

```mermaid
sequenceDiagram
  autonumber
  actor C as Cliente
  participant R as ReservationPage
  participant V as reservationValidation.ts
  participant LS as LocalStorage
  participant Remoto as reservationRemote.ts
  participant SB as Supabase (create_reservation)

  C->>R: Fecha, hora, personas, nombre, teléfono
  R->>V: valida fecha (no pasada), hora (11:00–16:59) y personas (1–10)
  V-->>R: errores por campo o válido
  R->>LS: guarda reserva pendiente con request_id
  R->>Remoto: submitReservation()
  Remoto->>SB: POST /rpc/create_reservation
  SB->>SB: política de horario y personas,<br/>límite por teléfono/fecha e IP
  alt aceptada
    SB-->>Remoto: reservation_id, status = pending, duplicate
    R->>LS: borra la reserva pendiente
    R-->>C: ReservationSummary con código (RES-XXXXXXXX)
  else rechazada o sin red
    SB--xRemoto: error
    R-->>C: mensaje, y al recargar se recupera y se reintenta con el mismo request_id
  end
  Note over SB: El personal confirma o cancela<br/>la reserva desde el panel (sección 7)
```

## 7. Panel administrativo

Ocultar las rutas en React no protege los datos: la protección real son las políticas RLS. Desde el 17/12 hay dos tipos de cuenta, guardados en la tabla `staff_members`: **gerente** (todo, incluida la carta con sus precios y la sección «Equipo») y **trabajador** (pedidos, reservas, eventos y promociones; en la carta solo cambia la disponibilidad). Toda cuenta nueva queda pendiente hasta que un gerente la aprueba. Los disparadores solo permiten cambiar el estado siguiendo las transiciones válidas.

```mermaid
flowchart TB
  nuevo(["Persona nueva"]) --> signupP["AdminSignupPage<br/>nombre, teléfono, correo,<br/>contraseña y tipo pedido"]
  signupP -- "auth.signUp" --> trgNew["disparador handle_new_staff_signup<br/>staff_members: status = pending"]
  trgNew --> equipo["AdminTeamPage (gerente)<br/>set_staff_access: aprobar como<br/>gerente o trabajador, rechazar, desactivar;<br/>delete_staff_member: eliminar"]
  user(["Personal"]) --> loginP["AdminLoginPage<br/>correo y contraseña"]
  loginP --> authp["AuthProvider<br/>signInWithPassword +<br/>rpc current_staff_access"]
  authp --> role{"¿cuenta aprobada?"}
  role -- "no: pendiente,<br/>rechazada o desactivada" --> out["cierra la sesión<br/>y explica el motivo"]
  role -- "sí: gerente o trabajador" --> guard["RequireAdmin → AdminLayout<br/>(menú según el tipo de cuenta)"]
  guard --> lista["Página de la sección<br/>(pedidos, reservas, eventos, promociones)"]
  lista --> hook["useRemoteCollection<br/>carga inicial, cada 30 s y al volver a la pestaña;<br/>conserva la lista si falla"]
  hook --> rem["adminRemote.ts · eventRemote.ts · promotionRemote.ts"]
  rem -- "GET con token" --> rls{"RLS<br/>is_restaurant_admin() / is_restaurant_manager()<br/>(current_staff_role)"}
  rls --> tablas[("orders, order_items,<br/>reservations, events, promotions")]
  lista -- "cambiar estado" --> patch["PATCH ... where id = x and status = actual"]
  patch --> trg["disparadores<br/>enforce_order_status_transition<br/>enforce_reservation_status_transition"]
  trg --> tablas
  patch -. "0 filas: otra sesión lo cambió antes" .-> conflicto["aviso de conflicto<br/>y recarga de la lista"]
```

Transiciones que acepta la base de datos (cualquier otra la rechaza el disparador con `invalid_status_transition`; una reserva confirmada ya no cambia):

```mermaid
stateDiagram-v2
  direction LR
  state Pedido {
    [*] --> pending
    pending --> preparing: Iniciar preparación
    pending --> cancelled: Cancelar
    preparing --> delivered: Marcar entregado
    preparing --> cancelled: Cancelar
    delivered --> [*]
    cancelled --> [*]
  }
  state Reserva {
    [*] --> r_pending
    r_pending --> confirmed: Confirmar
    r_pending --> r_cancelled: Cancelar
    confirmed --> [*]
    r_cancelled --> [*]
    state "pending" as r_pending
    state "cancelled" as r_cancelled
  }
```

## 8. Eventos y promociones

Funcionan igual: el personal sube el afiche (se reduce a WebP en el navegador antes de enviarlo), se guarda en un bucket público de Storage y la fila en su tabla. El público solo puede leer las filas activas y vigentes según la fecha de Lima. El evento vigente sale como ventana en la portada una vez por pestaña.

```mermaid
flowchart LR
  subgraph panel["Panel"]
    form["AdminEventManagementPage /<br/>AdminPromotionManagementPage"]
    prep["data/eventImage.ts<br/>prepareEventImage(): WebP reducido"]
    val["data/events.ts · data/promotions.ts<br/>validación del formulario"]
  end
  subgraph sb["Supabase"]
    bucket[("Storage<br/>event-images / promotion-images")]
    tabla[("events / promotions<br/>RLS: público ve activos y vigentes")]
  end
  subgraph publico["Sitio público"]
    popup["EventPopup (portada)<br/>una vez por pestaña, se cierra a los 7 s"]
    evp["EventsPage /eventos"]
    hp["HomePromotions (hasta 3)"]
    pp["PromotionsPage /promociones"]
  end
  ss[("SessionStorage<br/>arrecife:evento-visto")]

  form --> val --> prep -- "upload" --> bucket
  form -- "insert / update / delete" --> tabla
  tabla -- "fetchPublicEvents" --> popup & evp
  tabla -- "fetchPublicPromotions<br/>(usePublicPromotions)" --> hp & pp
  bucket -- "URL pública del afiche" --> popup & evp & hp & pp
  popup <--> ss
```

## 9. Modelo de datos

Tablas de `supabase/migrations/` (12, incluida `staff_members`, cuyo `user_id` es el de Authentication). Los importes se guardan en céntimos (enteros) salvo el precio opcional de las promociones. `restaurant_locations` existe pero no se usa: hay una sola sede.

```mermaid
erDiagram
  menu_categories ||--o{ dish_category_links : agrupa
  dishes ||--o{ dish_category_links : "aparece en"
  dishes ||--|{ dish_presentations : "se vende como"
  orders ||--|{ order_items : contiene
  dishes |o--o{ order_items : "referencia (opcional)"
  dish_presentations |o--o{ order_items : "referencia (opcional)"
  restaurant_locations |o--o{ orders : "sin uso"
  restaurant_locations |o--o{ reservations : "sin uso"
  staff_members |o--o{ staff_members : "revisada por"

  menu_categories {
    uuid id PK
    text code UK
    text name
    int sort_order
    bool active
  }
  dishes {
    uuid id PK
    text code UK
    text name
    text description
    bool available
    int sort_order
  }
  dish_category_links {
    uuid dish_id PK
    uuid category_id PK
    bool is_primary
    int sort_order
  }
  dish_presentations {
    uuid id PK
    uuid dish_id FK
    text code
    text name
    int price_cents
    int sort_order
  }
  orders {
    uuid id PK
    uuid request_id UK
    text customer_name
    text phone
    text delivery_method
    text delivery_address
    text status
    int subtotal_cents
    int total_cents
    timestamptz received_at
  }
  order_items {
    uuid id PK
    uuid order_id FK
    text dish_name
    text presentation_name
    int quantity
    int unit_price_cents
    int line_total_cents
  }
  reservations {
    uuid id PK
    uuid request_id UK
    date visit_date
    time visit_time
    text customer_name
    text phone
    int people
    text status
    text client_ip_hash
  }
  reservation_policy {
    bool id PK
    time opens_at
    time closes_at
    int max_people
    int capacity_people
    int visit_minutes
  }
  events {
    uuid id PK
    text title
    text description
    text image_path
    text link_path
    date starts_on
    date ends_on
    bool active
  }
  promotions {
    uuid id PK
    text title
    text description
    numeric price
    text image_path
    date starts_on
    date ends_on
    bool active
  }
  staff_members {
    uuid user_id PK
    text email
    text full_name
    text phone
    text requested_role
    text role
    text status
    uuid reviewed_by FK
  }
  restaurant_locations {
    uuid id PK
    text address
    bool active
  }
```

## 10. Correspondencia con el código

| Elemento de los diagramas | Archivos |
| --- | --- |
| Entrada y rutas | `src/main.tsx`, `src/App.tsx`, `src/lazyPage.ts`, `src/pages/lazyPages.ts` |
| Configuración de Supabase | `src/config/supabase.ts`, `src/config/supabaseClient.ts` |
| Carrito | `src/context/CartContext.ts`, `src/context/CartProvider.tsx`, `src/hooks/useCart.ts`, `src/data/addCartItem.ts`, `src/data/cartItems.ts`, `src/data/cartStorage.ts`, `src/data/cartTotals.ts`, `src/types/cart.ts`, `src/components/CartDrawer.tsx` |
| Sesión del panel y cuentas del equipo | `src/context/AuthContext.ts`, `src/context/AuthProvider.tsx`, `src/context/adminAccess.ts`, `src/context/authRedirect.ts`, `src/data/staff.ts`, `src/data/remote/staffRemote.ts`, `src/pages/admin/AdminSignupPage.tsx`, `src/pages/admin/AdminPasswordPages.tsx`, `src/pages/admin/AdminTeamPage.tsx`, `src/pages/admin/RequireAdmin.tsx`, `src/pages/admin/AdminLoginPage.tsx`, `src/pages/admin/AdminLayout.tsx`, `src/pages/admin/AdminSection.tsx` |
| Carta | `src/data/menu.ts`, `src/data/menuStore.ts`, `src/data/validateMenu.ts`, `src/data/filterMenu.ts`, `src/data/imageSources.ts`, `src/data/remote/menuRemote.ts`, `src/types/menu.ts`, `src/pages/MenuPage.tsx`, `src/components/MenuCategories.tsx`, `src/components/DishCard.tsx`, `src/components/MenuIcon.tsx` |
| Pedidos | `src/data/orderDraft.ts`, `src/data/publicCodes.ts`, `src/data/remote/orderRemote.ts`, `src/pages/OrderPage.tsx`, `src/pages/order/OrderReview.tsx`, `src/pages/order/OrderReceived.tsx`, `src/pages/order/orderFormat.ts` |
| Reservas | `src/data/reservationDraft.ts`, `src/data/reservationPending.ts`, `src/data/reservationValidation.ts`, `src/data/remote/reservationRemote.ts`, `src/pages/ReservationPage.tsx`, `src/pages/reservation/ReservationSummary.tsx` |
| Errores remotos | `src/data/remote/remoteError.ts` |
| Panel: pedidos y reservas | `src/data/remote/adminRemote.ts`, `src/pages/admin/AdminOrderManagementPage.tsx`, `src/pages/admin/AdminOrderDetail.tsx`, `src/pages/admin/adminOrders.ts`, `src/pages/admin/AdminReservationManagementPage.tsx`, `src/pages/admin/adminReservations.ts`, `src/pages/admin/useRemoteCollection.ts` |
| Panel: carta | `src/pages/admin/AdminDishManagementPage.tsx`, `src/pages/admin/AdminDishFilterBar.tsx`, `src/pages/admin/AdminDishFormFields.tsx`, `src/pages/admin/adminDishFilters.ts`, `src/pages/admin/adminDishForm.ts`, `src/pages/admin/adminDishState.ts` |
| Panel: componentes comunes | `src/pages/admin/components/AdminTable.tsx`, `src/pages/admin/components/AdminModal.tsx`, `src/pages/admin/components/adminModalState.ts`, `src/pages/admin/components/AdminButton.tsx`, `src/pages/admin/components/AdminPagination.tsx`, `src/pages/admin/components/AdminSyncStatus.tsx` |
| Eventos | `src/data/events.ts`, `src/data/eventImage.ts`, `src/data/remote/eventRemote.ts`, `src/components/EventPopup.tsx`, `src/pages/EventsPage.tsx`, `src/pages/admin/AdminEventManagementPage.tsx` |
| Promociones | `src/data/promotions.ts`, `src/data/remote/promotionRemote.ts`, `src/hooks/usePublicPromotions.ts`, `src/components/HomePromotions.tsx`, `src/components/PromotionCard.tsx`, `src/pages/PromotionsPage.tsx`, `src/pages/admin/AdminPromotionManagementPage.tsx` |
| Portada y marco del sitio | `src/pages/HomePage.tsx`, `src/components/PhotoRotator.tsx`, `src/components/Header.tsx`, `src/components/Footer.tsx`, `src/components/PageLoader.tsx`, `src/data/restaurant.ts` |
| Base de datos | `supabase/migrations/202611230001_shared_data_and_rls.sql`, `supabase/migrations/202611230002_catalog_codes_and_order_rpc.sql`, `supabase/migrations/202611300001_connected_operations.sql`, `supabase/migrations/202612070001_reservation_abuse_limits.sql`, `supabase/migrations/202612140001_events.sql`, `supabase/migrations/202612150001_promotions.sql`, `supabase/migrations/202612170001_staff_accounts.sql`, `supabase/migrations/202612180001_staff_delete.sql`, `supabase/seed.sql` |

### Diferencias encontradas al contrastar

- `restaurant_locations` y las columnas `location_id` existen en la base de datos pero la web no las usa (una sola sede). Se dejan; no estorban.
- `data/imageSources.ts` prepara fotos adaptables de Cloudinary para `DishCard`, pero ningún plato tiene foto todavía (la tabla `dishes` no tiene ese campo). Por eso Cloudinary no aparece como servicio en la vista general.
- La carpeta `backend/` (API en ASP.NET Core del plan del 23/11) no está conectada a la web: la web usa Supabase. Tampoco aparece en los diagramas.
