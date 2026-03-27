namespace backend.DTOs.Review;

public record CreateReviewDto(int PlaceId, int Rating, string Comment);
