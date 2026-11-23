using Microsoft.EntityFrameworkCore;

namespace ElArrecife.Api.Data;

public class ArrecifeDbContext(DbContextOptions<ArrecifeDbContext> options) : DbContext(options)
{
    public DbSet<MenuCategory> MenuCategories => Set<MenuCategory>();
    public DbSet<Dish> Dishes => Set<Dish>();
    public DbSet<DishPresentation> DishPresentations => Set<DishPresentation>();
    public DbSet<DishCategoryLink> DishCategoryLinks => Set<DishCategoryLink>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<MenuCategory>(entity =>
        {
            entity.Property(category => category.Code).HasMaxLength(80);
            entity.Property(category => category.Name).HasMaxLength(100);
            entity.HasIndex(category => category.Code).IsUnique();
        });

        modelBuilder.Entity<Dish>(entity =>
        {
            entity.Property(dish => dish.Code).HasMaxLength(80);
            entity.Property(dish => dish.Name).HasMaxLength(160);
            entity.Property(dish => dish.Description).HasMaxLength(500);
            entity.Property(dish => dish.ImageUrl).HasMaxLength(500);
            entity.HasIndex(dish => dish.Code).IsUnique();
        });

        modelBuilder.Entity<DishPresentation>(entity =>
        {
            entity.Property(presentation => presentation.Code).HasMaxLength(80);
            entity.Property(presentation => presentation.Name).HasMaxLength(100);
            entity.HasIndex(presentation => new { presentation.DishId, presentation.Code }).IsUnique();
            entity.ToTable(table => table.HasCheckConstraint("ck_dish_presentations_price", "price_cents >= 0"));
            entity.HasOne(presentation => presentation.Dish)
                .WithMany(dish => dish.Presentations)
                .HasForeignKey(presentation => presentation.DishId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<DishCategoryLink>(entity =>
        {
            entity.HasKey(link => new { link.DishId, link.CategoryId });
            entity.HasIndex(link => link.DishId).IsUnique().HasFilter("is_primary");
            entity.HasOne(link => link.Dish).WithMany(dish => dish.CategoryLinks)
                .HasForeignKey(link => link.DishId).OnDelete(DeleteBehavior.Cascade);
            entity.HasOne(link => link.Category).WithMany(category => category.DishLinks)
                .HasForeignKey(link => link.CategoryId).OnDelete(DeleteBehavior.Restrict);
        });
    }
}
