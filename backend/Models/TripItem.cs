namespace backend.Models;

public class TripItem
{
    public int Id { get; set; }
    public int TripId { get; set; }
    public Trip? Trip { get; set; }
    public int PlaceId { get; set; }
    public Place? Place { get; set; }
    public int DayNumber { get; set; }
    public int OrderIndex { get; set; }
    public string? Note { get; set; }
}
