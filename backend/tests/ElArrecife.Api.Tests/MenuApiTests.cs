using System.Net;
using System.Net.Http.Json;
using System.Text.RegularExpressions;
using ElArrecife.Api.Data;
using ElArrecife.Api.Features.Menu;
using Microsoft.EntityFrameworkCore;

namespace ElArrecife.Api.Tests;

public sealed partial class MenuApiTests
{
    [GeneratedRegex("^[a-z0-9]+(-[a-z0-9]+)*$")]
    private static partial Regex CodeFormat();

    [Fact]
    public async Task Health_responde_sin_consultar_datos()
    {
        await using var factory = new ArrecifeApiFactory();
        var response = await factory.CreateClient().GetAsync("/api/health");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains("ok", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task La_carta_inicial_coincide_con_la_web()
    {
        await using var factory = new ArrecifeApiFactory();
        var menu = await factory.CreateClient().GetFromJsonAsync<PublicMenuResponse>("/api/menu");

        Assert.NotNull(menu);
        Assert.Equal(35, menu.Categories.Count);
        Assert.Equal(173, menu.Dishes.Count);
        Assert.Equal(270, menu.Dishes.Sum(dish => dish.Presentations.Count));
        Assert.Equal("leches", menu.Categories[0].Code);

        var leche = Assert.Single(menu.Dishes, dish => dish.Code == "leche-tigre");
        Assert.Equal("leches", leche.CategoryCode);
        var unica = Assert.Single(leche.Presentations);
        Assert.Equal(("unica", "Única", 1750), (unica.Code, unica.Name, unica.PriceInCents));

        var categoryCodes = menu.Categories.Select(category => category.Code).ToHashSet();
        Assert.All(menu.Dishes, dish =>
        {
            Assert.Matches(CodeFormat(), dish.Code);
            Assert.Contains(dish.CategoryCode, categoryCodes);
            Assert.All(dish.AdditionalCategoryCodes, code => Assert.Contains(code, categoryCodes));
            Assert.All(dish.Presentations, presentation => Assert.Matches(CodeFormat(), presentation.Code));
        });
        Assert.Equal(menu.Dishes.Count, menu.Dishes.Select(dish => dish.Code).Distinct().Count());
        Assert.Contains(menu.Dishes, dish => dish.AdditionalCategoryCodes.Count > 0);
    }

    [Fact]
    public async Task La_carta_publica_oculta_platos_no_disponibles_y_categorias_inactivas()
    {
        await using var factory = new ArrecifeApiFactory();
        await factory.WithDbAsync(async db =>
        {
            var dish = await db.Dishes.SingleAsync(item => item.Code == "leche-tigre");
            dish.Available = false;
            var category = await db.MenuCategories.SingleAsync(item => item.Code == "vinos");
            category.Active = false;
            return await db.SaveChangesAsync();
        });

        var menu = await factory.CreateClient().GetFromJsonAsync<PublicMenuResponse>("/api/menu");

        Assert.NotNull(menu);
        Assert.DoesNotContain(menu.Dishes, dish => dish.Code == "leche-tigre");
        Assert.DoesNotContain(menu.Categories, category => category.Code == "vinos");
        Assert.DoesNotContain(menu.Dishes, dish => dish.CategoryCode == "vinos" || dish.AdditionalCategoryCodes.Contains("vinos"));
    }

    [Fact]
    public async Task La_carga_inicial_no_duplica_ni_sobrescribe_cambios()
    {
        await using var factory = new ArrecifeApiFactory();
        var (seededAgain, dishes, price) = await factory.WithDbAsync(async db =>
        {
            var presentation = await db.DishPresentations.Include(item => item.Dish)
                .SingleAsync(item => item.Dish!.Code == "leche-tigre" && item.Code == "unica");
            presentation.PriceCents = 1900;
            await db.SaveChangesAsync();

            var seeded = await MenuSeeder.SeedIfEmptyAsync(db, MenuSeeder.DefaultSeedPath);
            var count = await db.Dishes.CountAsync();
            var current = (await db.DishPresentations.SingleAsync(item => item.Id == presentation.Id)).PriceCents;
            return (seeded, count, current);
        });

        Assert.False(seededAgain);
        Assert.Equal(173, dishes);
        Assert.Equal(1900, price);
    }
}
