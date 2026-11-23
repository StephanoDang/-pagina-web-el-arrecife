using ElArrecife.Api.Data;
using ElArrecife.Api.Features.Menu;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// Render indica el puerto en la variable PORT; detrás de su proxy el HTTPS lo pone Render.
var port = Environment.GetEnvironmentVariable("PORT");
if (!string.IsNullOrWhiteSpace(port)) builder.WebHost.UseUrls($"http://0.0.0.0:{port}");

builder.Services.AddOpenApi();

// Las pruebas registran su propia base (SQLite en memoria).
if (!builder.Environment.IsEnvironment("Testing"))
{
    builder.Services.AddDbContext<ArrecifeDbContext>(options =>
    {
        var connectionString = builder.Configuration.GetConnectionString("Default");
        if (string.IsNullOrWhiteSpace(connectionString))
            throw new InvalidOperationException(
                "Falta ConnectionStrings:Default. En desarrollo usa dotnet user-secrets; en Render, la variable ConnectionStrings__Default.");
        options.UseNpgsql(connectionString).UseSnakeCaseNamingConvention();
    });
}

var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

if (app.Environment.IsDevelopment()) app.MapOpenApi();

app.UseCors();

// Respuesta rápida sin base de datos: la usan Render (health check) y la web para «despertar» el servicio.
app.MapGet("/api/health", () => Results.Ok(new { status = "ok" })).WithName("Health");
app.MapMenuEndpoints();

await using (var scope = app.Services.CreateAsyncScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ArrecifeDbContext>();
    if (db.Database.IsNpgsql()) await db.Database.MigrateAsync();
    else await db.Database.EnsureCreatedAsync();
    if (app.Configuration.GetValue("Database:SeedMenu", true))
        await MenuSeeder.SeedIfEmptyAsync(db, MenuSeeder.DefaultSeedPath);
}

app.Run();

public partial class Program;
