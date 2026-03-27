namespace backend.Models;

public class Place
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int CategoryId { get; set; }
    public Category? Category { get; set; }
    public double Lat { get; set; }
    public double Lng { get; set; }
    public string Address { get; set; } = string.Empty;
    public string Province { get; set; } = string.Empty;
    public string? CoverImage { get; set; }
    public double Rating { get; set; } = 0;
    public int ReviewCount { get; set; } = 0;
    public string? OpenTime { get; set; }
    public string? CloseTime { get; set; }
    public string? PriceRange { get; set; }
    public ICollection<Review> Reviews { get; set; } = [];
    public ICollection<Favorite> Favorites { get; set; } = [];
}
