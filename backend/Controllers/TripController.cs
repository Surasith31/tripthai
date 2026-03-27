using System.Security.Claims;
using backend.Data;
using backend.DTOs.Trip;
using backend.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class TripController : ControllerBase
{
    private readonly AppDbContext _context;

    public TripController(AppDbContext context)
    {
        _context = context;
    }

    private int GetUserId() =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<IActionResult> GetMyTrips()
    {
        var userId = GetUserId();
        var trips = await _context.Trips
            .Where(t => t.UserId == userId)
            .Include(t => t.Items).ThenInclude(i => i.Place)
            .OrderByDescending(t => t.StartDate)
            .ToListAsync();
        return Ok(trips);
    }

    [HttpPost]
    public async Task<IActionResult> Create(CreateTripDto dto)
    {
        var trip = new Trip
        {
            UserId = GetUserId(),
            Title = dto.Title,
            StartDate = DateTime.SpecifyKind(dto.StartDate, DateTimeKind.Utc),
            EndDate = DateTime.SpecifyKind(dto.EndDate, DateTimeKind.Utc),
            IsPublic = dto.IsPublic
        };
        _context.Trips.Add(trip);
        await _context.SaveChangesAsync();
        return Ok(trip);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var trip = await _context.Trips.FirstOrDefaultAsync(t => t.Id == id && t.UserId == GetUserId());
        if (trip == null) return NotFound();
        _context.Trips.Remove(trip);
        await _context.SaveChangesAsync();
        return NoContent();
    }

    [HttpPost("{id}/items")]
    public async Task<IActionResult> AddItem(int id, AddTripItemDto dto)
    {
        var trip = await _context.Trips.FirstOrDefaultAsync(t => t.Id == id && t.UserId == GetUserId());
        if (trip == null) return NotFound();

        var orderIndex = await _context.TripItems
            .Where(i => i.TripId == id && i.DayNumber == dto.DayNumber)
            .CountAsync();

        var item = new TripItem
        {
            TripId = id,
            PlaceId = dto.PlaceId,
            DayNumber = dto.DayNumber,
            OrderIndex = orderIndex,
            Note = dto.Note
        };
        _context.TripItems.Add(item);
        await _context.SaveChangesAsync();

        await _context.Entry(item).Reference(i => i.Place).LoadAsync();
        return Ok(item);
    }

    [HttpDelete("{id}/items/{itemId}")]
    public async Task<IActionResult> RemoveItem(int id, int itemId)
    {
        var item = await _context.TripItems
            .FirstOrDefaultAsync(i => i.Id == itemId && i.TripId == id);
        if (item == null) return NotFound();
        _context.TripItems.Remove(item);
        await _context.SaveChangesAsync();
        return NoContent();
    }
}
