namespace backend.DTOs.Trip;

public class AddTripItemDto
{
    public int PlaceId { get; set; }
    public int DayNumber { get; set; }
    public string? Note { get; set; }
}
