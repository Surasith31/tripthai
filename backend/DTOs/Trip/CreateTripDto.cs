namespace backend.DTOs.Trip;

public class CreateTripDto
{
    public string Title { get; set; } = string.Empty;
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public bool IsPublic { get; set; } = false;
}
