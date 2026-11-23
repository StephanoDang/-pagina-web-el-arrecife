using ElArrecife.Api.Data;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace ElArrecife.Api.Tests;

/// <summary>Levanta la API con SQLite en memoria; la carta inicial se carga al arrancar.</summary>
public sealed class ArrecifeApiFactory : WebApplicationFactory<Program>
{
    private readonly SqliteConnection _connection = new("DataSource=:memory:");

    public ArrecifeApiFactory() => _connection.Open();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.ConfigureServices(services => services.AddDbContext<ArrecifeDbContext>(options =>
            options.UseSqlite(_connection).UseSnakeCaseNamingConvention()));
    }

    public async Task<T> WithDbAsync<T>(Func<ArrecifeDbContext, Task<T>> action)
    {
        await using var scope = Services.CreateAsyncScope();
        return await action(scope.ServiceProvider.GetRequiredService<ArrecifeDbContext>());
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (disposing) _connection.Dispose();
    }
}
