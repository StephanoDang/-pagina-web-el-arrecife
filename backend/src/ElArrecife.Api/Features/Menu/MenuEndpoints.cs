using ElArrecife.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace ElArrecife.Api.Features.Menu;

public static class MenuEndpoints
{
    public static IEndpointRouteBuilder MapMenuEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/menu", GetPublicMenuAsync).WithName("GetPublicMenu");
        return app;
    }

    /// <summary>Carta pública: categorías activas y platos disponibles con sus presentaciones.</summary>
    private static async Task<PublicMenuResponse> GetPublicMenuAsync(ArrecifeDbContext db, CancellationToken cancellationToken)
    {
        var categories = await db.MenuCategories.AsNoTracking()
            .Where(category => category.Active)
            .OrderBy(category => category.SortOrder)
            .Select(category => new PublicCategory(category.Code, category.Name))
            .ToListAsync(cancellationToken);

        var dishes = await db.Dishes.AsNoTracking()
            .Where(dish => dish.Available && dish.CategoryLinks.Any(link => link.IsPrimary && link.Category!.Active))
            .OrderBy(dish => dish.SortOrder)
            .Select(dish => new PublicDish(
                dish.Code,
                dish.CategoryLinks.Where(link => link.IsPrimary).Select(link => link.Category!.Code).First(),
                dish.CategoryLinks.Where(link => !link.IsPrimary && link.Category!.Active)
                    .OrderBy(link => link.Category!.SortOrder).Select(link => link.Category!.Code).ToList(),
                dish.Name,
                dish.Description,
                dish.Available,
                dish.ImageUrl,
                dish.Presentations.OrderBy(presentation => presentation.SortOrder)
                    .Select(presentation => new PublicPresentation(presentation.Code, presentation.Name, presentation.PriceCents))
                    .ToList()))
            .ToListAsync(cancellationToken);

        return new PublicMenuResponse(categories, dishes);
    }
}

public sealed record PublicMenuResponse(List<PublicCategory> Categories, List<PublicDish> Dishes);
public sealed record PublicCategory(string Code, string Name);
public sealed record PublicDish(
    string Code, string CategoryCode, List<string> AdditionalCategoryCodes, string Name, string Description,
    bool Available, string? ImageUrl, List<PublicPresentation> Presentations);
public sealed record PublicPresentation(string Code, string Name, int PriceInCents);
