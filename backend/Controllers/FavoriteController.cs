using System.Security.Claims;
using backend.Data;
using backend.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class FavoriteController : ControllerBase
{
    private readonly AppDbContext _context;

    public FavoriteController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var places = await _context.Favorites
            .Include(f => f.Place).ThenInclude(p => p!.Category)
            .Where(f => f.UserId == userId)
            .Select(f => f.Place)
            .ToListAsync();

        return Ok(places);
    }

    [HttpPost("{placeId}")]
    public async Task<IActionResult> Toggle(int placeId)
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var existing = await _context.Favorites
            .FirstOrDefaultAsync(f => f.UserId == userId && f.PlaceId == placeId);

        if (existing != null)
        {
            _context.Favorites.Remove(existing);
            await _context.SaveChangesAsync();
            return Ok(new { isFavorite = false });
        }

        _context.Favorites.Add(new Favorite { UserId = userId, PlaceId = placeId });
        await _context.SaveChangesAsync();
        return Ok(new { isFavorite = true });
    }

    [HttpGet("check/{placeId}")]
    public async Task<IActionResult> Check(int placeId)
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var isFavorite = await _context.Favorites
            .AnyAsync(f => f.UserId == userId && f.PlaceId == placeId);
        return Ok(new { isFavorite });
    }
}
