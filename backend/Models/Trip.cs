namespace backend.Models;

public class Trip
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public User? User { get; set; }
    public string Title { get; set; } = string.Empty;
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public bool IsPublic { get; set; } = false;
    public ICollection<TripItem> Items { get; set; } = [];
}
