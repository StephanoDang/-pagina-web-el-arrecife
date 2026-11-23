using System.Text.Json;
using Microsoft.EntityFrameworkCore;

namespace ElArrecife.Api.Data;

/// <summary>
/// Carga la carta inicial (exportada desde src/data/menu.ts) solo si la base está vacía.
/// Después, los cambios se hacen desde el panel administrativo y no se sobrescriben.
/// </summary>
public static class MenuSeeder
{
    public static string DefaultSeedPath => Path.Combine(AppContext.BaseDirectory, "Data", "Seed", "menu.json");

    public static async Task<bool> SeedIfEmptyAsync(ArrecifeDbContext db, string seedPath, CancellationToken cancellationToken = default)
    {
        if (await db.Dishes.AnyAsync(cancellationToken) || await db.MenuCategories.AnyAsync(cancellationToken)) return false;

        await using var stream = File.OpenRead(seedPath);
        var seed = await JsonSerializer.DeserializeAsync<MenuSeed>(stream, JsonSerializerOptions.Web, cancellationToken)
            ?? throw new InvalidDataException("El archivo de carta inicial está vacío.");

        var categories = seed.Categories.ToDictionary(
            category => category.Code,
            category => new MenuCategory { Code = category.Code, Name = category.Name, SortOrder = category.SortOrder });

        foreach (var item in seed.Dishes)
        {
            var dish = new Dish
            {
                Code = item.Code,
                Name = item.Name,
                Description = item.Description,
                Available = item.Available,
                SortOrder = item.SortOrder,
                Presentations = item.Presentations.Select(presentation => new DishPresentation
                {
                    Code = presentation.Code,
                    Name = presentation.Name,
                    PriceCents = presentation.PriceInCents,
                    SortOrder = presentation.SortOrder,
                }).ToList(),
            };
            dish.CategoryLinks.Add(new DishCategoryLink { Category = categories[item.CategoryCode], IsPrimary = true });
            foreach (var code in item.AdditionalCategoryCodes)
                dish.CategoryLinks.Add(new DishCategoryLink { Category = categories[code], IsPrimary = false });
            db.Dishes.Add(dish);
        }

        db.MenuCategories.AddRange(categories.Values);
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }

    private sealed record MenuSeed(List<CategorySeed> Categories, List<DishSeed> Dishes);
    private sealed record CategorySeed(string Code, string Name, int SortOrder);
    private sealed record DishSeed(
        string Code, string CategoryCode, List<string> AdditionalCategoryCodes, string Name,
        string Description, bool Available, int SortOrder, List<PresentationSeed> Presentations);
    private sealed record PresentationSeed(string Code, string Name, int PriceInCents, int SortOrder);
}
