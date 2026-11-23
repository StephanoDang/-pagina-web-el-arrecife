# Backend — El Arrecife API

API en ASP.NET Core (.NET 10 LTS) para carta, reservas, pedidos y administración. Se desarrolla en Rider y se despliega en Render (Docker, plan gratuito). La base de datos es PostgreSQL en Neon y las fotos irán a Cloudinary.

## Estructura

```text
backend/
  ElArrecife.slnx                 Solución (abrir en Rider)
  Dockerfile                      Imagen para Render
  dotnet-tools.json               Herramienta local dotnet-ef
  src/ElArrecife.Api/
    Program.cs                    Configuración, CORS, health y arranque
    Data/                         Entidades, DbContext, migraciones y carga inicial
    Data/Seed/menu.json           Carta inicial exportada desde src/data/menu.ts
    Features/Menu/                Endpoints de la carta
  tests/ElArrecife.Api.Tests/     Pruebas xUnit con SQLite en memoria
```

## Endpoints actuales

| Método | Ruta | Acceso | Descripción |
| --- | --- | --- | --- |
| GET | `/api/health` | Público | Responde sin consultar la base; lo usan Render y la web para despertar el servicio. |
| GET | `/api/menu` | Público | Categorías activas y platos disponibles con presentaciones y precios en céntimos. |

## Desarrollo local

1. Crear una base en Neon (ver abajo) y copiar su cadena de conexión en formato .NET.
2. Guardarla con user-secrets, fuera del repositorio:

   ```bash
   cd backend/src/ElArrecife.Api
   dotnet user-secrets set "ConnectionStrings:Default" "Host=...;Database=...;Username=...;Password=...;SSL Mode=Require"
   ```

3. Ejecutar desde Rider (perfil `http`) o con `dotnet run --project backend/src/ElArrecife.Api`. Al arrancar aplica las migraciones y, si la base está vacía, carga la carta inicial.
4. Probar `backend/src/ElArrecife.Api/ElArrecife.Api.http` desde Rider.

Pruebas: `dotnet test backend/ElArrecife.slnx` (no requieren Neon).

Si cambia la carta en `src/data/menu.ts` antes del lanzamiento, regenerar el JSON con `node --experimental-strip-types scripts/export-menu-seed.mjs`. La carga inicial solo actúa con la base vacía; después, la carta se edita desde el panel.

Nueva migración tras cambiar entidades:

```bash
cd backend
dotnet tool restore
dotnet ef migrations add NombreDelCambio --project src/ElArrecife.Api --output-dir Data/Migrations
```

## Neon (base de datos)

1. Crear cuenta en neon.com (idealmente a nombre de la empresa) y un proyecto `el-arrecife`, región **AWS US East (N. Virginia)**, la misma región que Render.
2. En **Connect**, elegir el formato **.NET** y copiar la cadena. No guardarla en Git ni enviarla por chat.
3. Usar una rama/base de desarrollo distinta de la de producción.

## Render (API)

1. En Render, **New → Blueprint** y seleccionar este repositorio; usa `render.yaml` de la raíz. También se puede crear un **Web Service** con runtime Docker, *Root Directory* `backend` y *Health Check Path* `/api/health`.
2. Variables de entorno en el panel de Render:
   - `ConnectionStrings__Default`: cadena de Neon de producción.
   - `Cors__AllowedOrigins__0`: dirección pública de la web, por ejemplo `https://elarrecifedemamafe.com`. Para más orígenes, `Cors__AllowedOrigins__1`, etc.
3. Plan gratuito: el servicio se duerme tras unos 15 minutos sin tráfico y tarda en despertar. Mitigación prevista: la web llama a `/api/health` al abrirse y un monitor externo gratuito lo consulta periódicamente. Confirmar límites vigentes en la página de precios de Render.

## Pendiente

- Login del personal (contraseñas cifradas, token con rol administrador) y edición de la carta.
- Reservas y pedidos con validación en servidor (reutilizando las reglas de `supabase/migrations/202611230002_catalog_codes_and_order_rpc.sql`).
- Subida de fotos a Cloudinary.
- Conectar la web React a esta API.
