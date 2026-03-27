namespace backend.DTOs.Place;

public record CreatePlaceDto(
    string Name,
    string Description,
    int CategoryId,
    string Province,
    string Address,
    double Lat,
    double Lng,
    string? OpenTime,
    string? CloseTime,
    string? PriceRange,
    string? CoverImage
);
