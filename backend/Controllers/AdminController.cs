using backend.Data;
using backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "admin")]
public class AdminController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly WikiImageService _wikiImageService;

    public AdminController(AppDbContext context, WikiImageService wikiImageService)
    {
        _context = context;
        _wikiImageService = wikiImageService;
    }

    [HttpGet("stats")]
    public async Task<IActionResult> GetStats()
    {
        var places = await _context.Places.CountAsync();
        var users = await _context.Users.CountAsync();
        var reviews = await _context.Reviews.CountAsync();
        var favorites = await _context.Favorites.CountAsync();

        return Ok(new { places, users, reviews, favorites });
    }

    // GET /api/admin/test-image?name=สามเหลี่ยมทองคำ&province=เชียงราย&category=วัฒนธรรม
    [HttpGet("test-image")]
    public async Task<IActionResult> TestImage([FromQuery] string name, [FromQuery] string province = "", [FromQuery] string category = "")
    {
        var url = await _wikiImageService.GetImageAsync(name, province, category);
        return Ok(new { name, province, category, imageUrl = url, found = url != null });
    }

    // POST /api/admin/sync-images?batchSize=50
    // (1) ตรวจรูปที่มีอยู่ — ถ้าไม่ match Wikipedia → ลบทิ้ง
    // (2) หารูปใหม่ให้สถานที่ที่ไม่มีรูป (รวมที่เพิ่งถูกลบ)
    [HttpPost("sync-images")]
    public async Task<IActionResult> SyncImages([FromQuery] int batchSize = 50)
    {
        // Step 1: ตรวจรูปเก่า
        var withImage = await _context.Places
            .Include(p => p.Category)
            .Where(p => !string.IsNullOrEmpty(p.CoverImage))
            .OrderBy(p => p.Id)
            .Take(batchSize)
            .ToListAsync();

        int cleared = 0, kept = 0;
        foreach (var place in withImage)
        {
            var url = await _wikiImageService.GetImageAsync(place.Name, place.Province, place.Category?.Name ?? "");
            if (url != null) { kept++; }
            else { place.CoverImage = null; cleared++; }
            await Task.Delay(300);
        }
        await _context.SaveChangesAsync();

        // Step 2: หารูปใหม่ให้สถานที่ที่ไม่มีรูป
        var withoutImage = await _context.Places
            .Include(p => p.Category)
            .Where(p => string.IsNullOrEmpty(p.CoverImage))
            .OrderBy(p => p.Id)
            .Take(batchSize)
            .ToListAsync();

        int filled = 0, notFound = 0;
        foreach (var place in withoutImage)
        {
            var url = await _wikiImageService.GetImageAsync(place.Name, place.Province, place.Category?.Name ?? "");
            if (url != null) { place.CoverImage = url; filled++; }
            else { notFound++; }
            await Task.Delay(300);
        }
        await _context.SaveChangesAsync();

        var remainingEmpty = await _context.Places.CountAsync(p => string.IsNullOrEmpty(p.CoverImage));
        return Ok(new { cleared, kept, filled, notFound, remainingEmpty });
    }
}
