namespace ElArrecife.Api.Data;

public class MenuCategory
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    /// <summary>Identificador estable usado por la web, por ejemplo «cebiches».</summary>
    public required string Code { get; set; }
    public required string Name { get; set; }
    public int SortOrder { get; set; }
    public bool Active { get; set; } = true;
    public List<DishCategoryLink> DishLinks { get; set; } = [];
}

public class Dish
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public required string Code { get; set; }
    public required string Name { get; set; }
    public string Description { get; set; } = "";
    public bool Available { get; set; } = true;
    public string? ImageUrl { get; set; }
    public int SortOrder { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
    public List<DishPresentation> Presentations { get; set; } = [];
    public List<DishCategoryLink> CategoryLinks { get; set; } = [];
}

public class DishPresentation
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid DishId { get; set; }
    public Dish? Dish { get; set; }
    /// <summary>Código único dentro del plato, por ejemplo «unica» o «familiar».</summary>
    public required string Code { get; set; }
    public required string Name { get; set; }
    /// <summary>Precio en céntimos de sol, IGV incluido.</summary>
    public int PriceCents { get; set; }
    public int SortOrder { get; set; }
}

/// <summary>Relaciona platos y secciones de la carta; un plato tiene una sola categoría principal.</summary>
public class DishCategoryLink
{
    public Guid DishId { get; set; }
    public Dish? Dish { get; set; }
    public Guid CategoryId { get; set; }
    public MenuCategory? Category { get; set; }
    public bool IsPrimary { get; set; }
    public int SortOrder { get; set; }
}
