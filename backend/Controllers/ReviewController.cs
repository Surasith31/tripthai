using System.Security.Claims;
using backend.Data;
using backend.DTOs.Review;
using backend.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ReviewController : ControllerBase
{
    private readonly AppDbContext _context;

    public ReviewController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet("place/{placeId}")]
    public async Task<IActionResult> GetByPlace(int placeId)
    {
        var reviews = await _context.Reviews
            .Include(r => r.User)
            .Where(r => r.PlaceId == placeId)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        return Ok(reviews);
    }

    [HttpPost]
    [Authorize]
    public async Task<IActionResult> Create([FromBody] CreateReviewDto dto)
    {
        if (dto.Rating < 1 || dto.Rating > 5)
            return BadRequest(new { message = "คะแนนต้องอยู่ระหว่าง 1-5" });

        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        var alreadyReviewed = await _context.Reviews
            .AnyAsync(r => r.UserId == userId && r.PlaceId == dto.PlaceId);
        if (alreadyReviewed)
            return BadRequest(new { message = "คุณรีวิวสถานที่นี้ไปแล้ว" });

        var review = new Review
        {
            UserId = userId,
            PlaceId = dto.PlaceId,
            Rating = dto.Rating,
            Comment = dto.Comment,
        };

        _context.Reviews.Add(review);
        await _context.SaveChangesAsync();
        await RecalcRating(dto.PlaceId);

        var result = await _context.Reviews
            .Include(r => r.User)
            .FirstAsync(r => r.Id == review.Id);

        return Ok(result);
    }

    [HttpDelete("{id}")]
    [Authorize]
    public async Task<IActionResult> Delete(int id)
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var review = await _context.Reviews.FindAsync(id);
        if (review == null) return NotFound();
        if (review.UserId != userId) return Forbid();

        _context.Reviews.Remove(review);
        await _context.SaveChangesAsync();
        await RecalcRating(review.PlaceId);

        return Ok(new { message = "ลบรีวิวสำเร็จ" });
    }

    private async Task RecalcRating(int placeId)
    {
        var place = await _context.Places.FindAsync(placeId);
        if (place == null) return;

        var reviews = await _context.Reviews.Where(r => r.PlaceId == placeId).ToListAsync();
        place.ReviewCount = reviews.Count;
        place.Rating = reviews.Count > 0 ? reviews.Average(r => r.Rating) : 0;
        await _context.SaveChangesAsync();
    }
}
