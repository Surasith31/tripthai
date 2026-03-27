using backend.Data;
using backend.DTOs.Place;
using backend.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PlaceController : ControllerBase
{
    private readonly AppDbContext _context;

    public PlaceController(AppDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? search,
        [FromQuery] int? categoryId,
        [FromQuery] string? province,
        [FromQuery] string? provinces,
        [FromQuery] int page = 0,
        [FromQuery] int pageSize = 50)
    {
        var query = _context.Places.Include(p => p.Category).AsQueryable();

        if (!string.IsNullOrEmpty(search))
            query = query.Where(p =>
                EF.Functions.ILike(p.Name, $"%{search}%") ||
                EF.Functions.ILike(p.Province, $"%{search}%") ||
                EF.Functions.ILike(p.Address, $"%{search}%"));

        if (categoryId.HasValue)
            query = query.Where(p => p.CategoryId == categoryId.Value);

        if (!string.IsNullOrEmpty(province))
            query = query.Where(p => p.Province.ToLower() == province.ToLower());

        if (!string.IsNullOrEmpty(provinces))
        {
            var provList = provinces.Split(',', StringSplitOptions.RemoveEmptyEntries)
                                    .Select(x => x.Trim().ToLower()).ToList();
            query = query.Where(p => provList.Contains(p.Province.ToLower()));
        }

        query = query.OrderByDescending(p => p.Rating);

        // ถ้าไม่ส่ง page มา → คืนทั้งหมด (backward compat สำหรับ Home / TripPlanner)
        if (page <= 0)
            return Ok(await query.ToListAsync());

        var total = await query.CountAsync();
        var items = await query.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync();

        return Ok(new { items, total, page, pageSize });
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var place = await _context.Places
            .Include(p => p.Category)
            .Include(p => p.Reviews).ThenInclude(r => r.User)
            .FirstOrDefaultAsync(p => p.Id == id);

        if (place == null) return NotFound();
        return Ok(place);
    }

    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories()
    {
        return Ok(await _context.Categories.ToListAsync());
    }

    [HttpGet("provinces")]
    public async Task<IActionResult> GetProvinces()
    {
        var provinces = await _context.Places
            .Where(p => !string.IsNullOrEmpty(p.Province))
            .Select(p => p.Province)
            .Distinct()
            .OrderBy(p => p)
            .ToListAsync();
        return Ok(provinces);
    }

    [HttpPost]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> Create([FromBody] CreatePlaceDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Name))
            return BadRequest(new { message = "กรุณากรอกชื่อสถานที่" });

        var place = new Place
        {
            Name = dto.Name.Trim(),
            Description = dto.Description,
            CategoryId = dto.CategoryId,
            Province = dto.Province,
            Address = dto.Address,
            Lat = dto.Lat,
            Lng = dto.Lng,
            OpenTime = dto.OpenTime,
            CloseTime = dto.CloseTime,
            PriceRange = dto.PriceRange,
            CoverImage = dto.CoverImage,
        };

        _context.Places.Add(place);
        await _context.SaveChangesAsync();

        await _context.Entry(place).Reference(p => p.Category).LoadAsync();
        return Ok(place);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> Update(int id, [FromBody] CreatePlaceDto dto)
    {
        var place = await _context.Places.FindAsync(id);
        if (place == null) return NotFound();

        place.Name = dto.Name.Trim();
        place.Description = dto.Description;
        place.CategoryId = dto.CategoryId;
        place.Province = dto.Province;
        place.Address = dto.Address;
        place.Lat = dto.Lat;
        place.Lng = dto.Lng;
        place.OpenTime = dto.OpenTime;
        place.CloseTime = dto.CloseTime;
        place.PriceRange = dto.PriceRange;
        place.CoverImage = dto.CoverImage;

        await _context.SaveChangesAsync();
        await _context.Entry(place).Reference(p => p.Category).LoadAsync();
        return Ok(place);
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var place = await _context.Places.FindAsync(id);
        if (place == null) return NotFound();

        _context.Places.Remove(place);
        await _context.SaveChangesAsync();
        return Ok(new { message = "ลบสถานที่สำเร็จ" });
    }
}
