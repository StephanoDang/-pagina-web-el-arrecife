using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace ElArrecife.Api.Data;

/// <summary>
/// Solo para «dotnet ef migrations add»: genera el SQL de PostgreSQL sin conectarse a ninguna base.
/// La conexión real se configura con user-secrets (desarrollo) o variables de entorno (Render).
/// </summary>
public sealed class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<ArrecifeDbContext>
{
    public ArrecifeDbContext CreateDbContext(string[] args)
    {
        var options = new DbContextOptionsBuilder<ArrecifeDbContext>()
            .UseNpgsql("Host=localhost;Database=design_time_only")
            .UseSnakeCaseNamingConvention()
            .Options;
        return new ArrecifeDbContext(options);
    }
}
