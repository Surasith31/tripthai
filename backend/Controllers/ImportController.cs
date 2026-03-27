using System.Text;
using System.Text.Json;
using backend.Data;
using backend.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "admin")]
public class ImportController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IHttpClientFactory _httpClientFactory;

    public ImportController(AppDbContext context, IHttpClientFactory httpClientFactory)
    {
        _context = context;
        _httpClientFactory = httpClientFactory;
    }

    // region bounding boxes: south lat, west lng, north lat, east lng
    private static readonly Dictionary<string, string> RegionBbox = new()
    {
        ["all"]       = "5.5,97.5,20.5,105.7",
        ["north"]     = "16.5,97.5,20.5,101.5",
        ["northeast"] = "14.0,101.0,18.5,105.5",
        ["central"]   = "12.5,99.0,16.5,102.5",
        ["east"]      = "12.0,100.5,13.5,103.5",
        ["south"]     = "5.5,98.0,10.0,103.0",
    };

    [HttpPost("fill-provinces")]
    public async Task<IActionResult> FillMissingProvinces([FromQuery] int batch = 100)
    {
        var places = await _context.Places
            .Where(p => string.IsNullOrEmpty(p.Province) && p.Lat != 0 && p.Lng != 0)
            .Take(batch)
            .ToListAsync();

        if (places.Count == 0)
        {
            var noCoordCount = await _context.Places.CountAsync(p => string.IsNullOrEmpty(p.Province) && (p.Lat == 0 || p.Lng == 0));
            return Ok(new { updated = 0, remaining = 0, message = noCoordCount > 0
                ? $"ไม่มีสถานที่ที่หาจังหวัดได้ (มี {noCoordCount} แห่งที่ไม่มีพิกัด)"
                : "ทุกสถานที่มีจังหวัดแล้ว" });
        }

        var client = _httpClientFactory.CreateClient();
        client.DefaultRequestHeaders.Add("User-Agent", "TripThaiApp/1.0 (educational project)");

        // cache: round lat/lng to 1 decimal (~11km grid) to reduce API calls
        var cache = new Dictionary<string, string>();
        int updated = 0;

        foreach (var place in places)
        {
            try
            {
                var cacheKey = $"{Math.Round(place.Lat, 1)},{Math.Round(place.Lng, 1)}";
                if (!cache.TryGetValue(cacheKey, out var province))
                {
                    // Try Nominatim first
                    province = "";
                    try
                    {
                        var url = $"https://nominatim.openstreetmap.org/reverse?format=json&lat={place.Lat}&lon={place.Lng}&addressdetails=1&accept-language=th";
                        using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(10));
                        var res = await client.GetAsync(url, cts.Token);
                        if (res.IsSuccessStatusCode)
                        {
                            var json = await res.Content.ReadAsStringAsync(cts.Token);
                            var doc = JsonDocument.Parse(json);
                            if (doc.RootElement.TryGetProperty("address", out var addr))
                            {
                                province = GetTag(addr, "province")
                                    ?? GetTag(addr, "state")
                                    ?? GetTag(addr, "county")
                                    ?? "";
                                if (province.StartsWith("จังหวัด"))
                                    province = province[7..].Trim();
                            }
                        }
                        await Task.Delay(600);
                    }
                    catch { }

                    // Fallback: nearest province centroid
                    if (string.IsNullOrEmpty(province))
                        province = GetThaiProvinceFromCoords(place.Lat, place.Lng);

                    cache[cacheKey] = province;
                }

                if (!string.IsNullOrEmpty(province))
                {
                    place.Province = province;
                    updated++;
                }
            }
            catch { /* skip this place */ }
        }

        await _context.SaveChangesAsync();
        var remaining = await _context.Places.CountAsync(p => string.IsNullOrEmpty(p.Province) && p.Lat != 0 && p.Lng != 0);
        var noCoord = await _context.Places.CountAsync(p => string.IsNullOrEmpty(p.Province) && (p.Lat == 0 || p.Lng == 0));

        return Ok(new
        {
            updated,
            remaining,
            message = remaining > 0
                ? $"เติมจังหวัดสำเร็จ {updated}/{places.Count} แห่ง (เหลืออีก {remaining} แห่ง{(noCoord > 0 ? $" | ไม่มีพิกัด {noCoord} แห่ง" : "")})"
                : $"เสร็จสิ้น! เติมจังหวัดสำเร็จ {updated}/{places.Count} แห่ง{(noCoord > 0 ? $" | ไม่มีพิกัด {noCoord} แห่ง" : "")}"
        });
    }

    [HttpDelete("places")]
    public async Task<IActionResult> DeleteAllPlaces()
    {
        var count = await _context.Places.CountAsync();
        _context.Places.RemoveRange(_context.Places);
        await _context.SaveChangesAsync();
        return Ok(new { message = $"ลบสถานที่ทั้งหมด {count} แห่งเรียบร้อย" });
    }

    [HttpPost("places")]
    public async Task<IActionResult> ImportFromOSM([FromQuery] int limit = 200, [FromQuery] string region = "all")
    {
        if (!RegionBbox.TryGetValue(region, out var bbox))
            bbox = RegionBbox["all"];

        var overpassQuery = $@"[out:json][timeout:90][maxsize:536870912];
(
  node[""tourism""][""name""]({bbox});
  node[""historic""][""name""]({bbox});
  node[""natural""~""beach|waterfall|peak|cave_entrance|hot_spring""][""name""]({bbox});
  node[""leisure""~""nature_reserve|garden|park|water_park|sports_centre|marina""][""name""]({bbox});
);
out {limit};";
        
        var overpassEndpoints = new[]
        {
            "https://overpass-api.de/api/interpreter",
            "https://overpass.kumi.systems/api/interpreter",
            "https://overpass.openstreetmap.ru/api/interpreter",
            "https://overpass.private.coffee/api/interpreter",
        };

        try
        {
            var client = _httpClientFactory.CreateClient();
            client.DefaultRequestHeaders.Add("User-Agent", "TripThaiApp/1.0");
            client.Timeout = TimeSpan.FromSeconds(400); // backstop only

            var encodedData = $"data={Uri.EscapeDataString(overpassQuery)}";

            HttpResponseMessage? response = null;
            string json = "";
            string usedEndpoint = "";
            string? lastError = null;

            foreach (var endpoint in overpassEndpoints)
            {
                var content = new StringContent(encodedData, Encoding.UTF8, "application/x-www-form-urlencoded");
                try
                {
                    using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(100));
                    response = await client.PostAsync(endpoint, content, cts.Token);
                    json = await response.Content.ReadAsStringAsync(cts.Token);
                    if (!response.IsSuccessStatusCode || !json.TrimStart().StartsWith("{"))
                    {
                        var preview = json.Length > 120 ? json[..120].Replace("\n", " ") : json;
                        lastError = $"[{endpoint}] HTTP {(int)response.StatusCode} — body: {preview}";
                        continue;
                    }
                    try
                    {
                        var testDoc = JsonDocument.Parse(json);
                        if (!testDoc.RootElement.TryGetProperty("elements", out var testEl))
                        { lastError = $"[{endpoint}] no elements key"; continue; }

                        if (testEl.GetArrayLength() == 0)
                        {
                            // check for timeout remark — if present, try next endpoint
                            var hasRemark = testDoc.RootElement.TryGetProperty("remark", out _);
                            if (hasRemark)
                            { lastError = $"[{endpoint}] timed out (remark)"; continue; }
                            // genuine 0 results — accept
                        }
                        usedEndpoint = endpoint;
                        break;
                    }
                    catch { lastError = $"[{endpoint}] invalid JSON"; }
                }
                catch (Exception ex)
                {
                    lastError = $"[{endpoint}] {ex.Message}";
                }
            }

            if (string.IsNullOrEmpty(usedEndpoint))
                return StatusCode(502, new { message = $"Overpass API ไม่สามารถดึงข้อมูลได้: {lastError}" });

            var doc = JsonDocument.Parse(json);
            if (!doc.RootElement.TryGetProperty("elements", out var elements))
                return StatusCode(502, new { message = $"รูปแบบข้อมูลจาก Overpass ไม่ถูกต้อง (json preview: {json[..Math.Min(300, json.Length)]})" });

            var totalElements = elements.GetArrayLength();
            var existingNames = (await _context.Places.Select(p => p.Name).ToListAsync()).ToHashSet();

            // Step 1: parse elements into intermediate list
            var placeDataList = new List<PlaceImportData>();
            int skippedNoName = 0, skippedDuplicate = 0, skippedNoCoord = 0;

            foreach (var el in elements.EnumerateArray())
            {
                if (!el.TryGetProperty("tags", out var tags)) continue;

                var name = GetTag(tags, "name:th") ?? GetTag(tags, "name");
                if (string.IsNullOrWhiteSpace(name)) { skippedNoName++; continue; }
                if (existingNames.Contains(name)) { skippedDuplicate++; continue; }

                double lat, lng;
                if (el.TryGetProperty("lat", out var latEl) && el.TryGetProperty("lon", out var lonEl))
                {
                    lat = latEl.GetDouble();
                    lng = lonEl.GetDouble();
                }
                else if (el.TryGetProperty("center", out var center))
                {
                    lat = center.GetProperty("lat").GetDouble();
                    lng = center.GetProperty("lon").GetDouble();
                }
                else { skippedNoCoord++; continue; }

                var categoryId = GetCategoryId(tags);

                placeDataList.Add(new PlaceImportData
                {
                    Name = name,
                    Description = GetTag(tags, "description:th")
                        ?? GetTag(tags, "description")
                        ?? $"{name} สถานที่ท่องเที่ยวในประเทศไทย",
                    CategoryId = categoryId,
                    Province = GetProvince(tags),
                    Address = GetTag(tags, "addr:full") ?? GetTag(tags, "addr:street") ?? "",
                    Lat = lat,
                    Lng = lng,
                    OpenTime = GetTag(tags, "opening_hours"),
                    WikipediaTag = GetTag(tags, "wikipedia"),
                });

                existingNames.Add(name);
            }

            // Step 2: fetch Wikipedia images in parallel (max 10 concurrent)
            var semaphore = new SemaphoreSlim(10, 10);
            var imageTasks = placeDataList.Select(async p =>
            {
                if (string.IsNullOrEmpty(p.WikipediaTag)) return null;
                await semaphore.WaitAsync();
                try { return await FetchWikipediaImageAsync(client, p.WikipediaTag); }
                finally { semaphore.Release(); }
            });
            var images = await Task.WhenAll(imageTasks);

            // Step 3: fill missing provinces via Nominatim (sequential, 1 req/sec with cache)
            var provinceCache = new Dictionary<string, string>();
            for (int i = 0; i < placeDataList.Count; i++)
            {
                var p = placeDataList[i];
                if (!string.IsNullOrEmpty(p.Province)) continue;

                var cacheKey = $"{Math.Round(p.Lat, 1)},{Math.Round(p.Lng, 1)}";
                if (!provinceCache.TryGetValue(cacheKey, out var prov))
                {
                    try
                    {
                        var url = $"https://nominatim.openstreetmap.org/reverse?format=json&lat={p.Lat}&lon={p.Lng}&zoom=10&addressdetails=1&accept-language=th";
                        using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(8));
                        var res = await client.GetAsync(url, cts.Token);
                        if (res.IsSuccessStatusCode)
                        {
                            var jstr = await res.Content.ReadAsStringAsync(cts.Token);
                            var jdoc = JsonDocument.Parse(jstr);
                            if (jdoc.RootElement.TryGetProperty("address", out var addr))
                            {
                                prov = GetTag(addr, "province") ?? GetTag(addr, "state") ?? GetTag(addr, "county") ?? "";
                                if (prov.StartsWith("จังหวัด")) prov = prov[7..].Trim();
                            }
                            else prov = "";
                        }
                        else prov = "";
                        await Task.Delay(600); // Nominatim rate limit ~1 req/sec
                    }
                    catch { prov = ""; }
                    provinceCache[cacheKey] = prov;
                }
                placeDataList[i] = p with { Province = prov };
            }

            // Step 4: save to DB
            for (int i = 0; i < placeDataList.Count; i++)
            {
                var p = placeDataList[i];
                _context.Places.Add(new Place
                {
                    Name = p.Name,
                    Description = p.Description,
                    CategoryId = p.CategoryId,
                    Province = p.Province,
                    Address = p.Address,
                    Lat = p.Lat,
                    Lng = p.Lng,
                    Rating = 0,
                    ReviewCount = 0,
                    OpenTime = p.OpenTime,
                    CoverImage = images[i],
                });
            }

            await _context.SaveChangesAsync();
            var imported = placeDataList.Count;
            var withImages = images.Count(img => img != null);
            var withProvince = placeDataList.Count(p => !string.IsNullOrEmpty(p.Province));
            return Ok(new
            {
                imported,
                withImages,
                withProvince,
                totalFromApi = totalElements,
                skippedNoName,
                skippedDuplicate,
                skippedNoCoord,
                message = imported > 0
                    ? $"นำเข้าสถานที่สำเร็จ {imported} แห่ง (รูปภาพ {withImages}, มีจังหวัด {withProvince}/{imported})"
                    : $"นำเข้า 0 แห่ง — Overpass ({usedEndpoint.Split('/')[2]}) ส่งมา {totalElements} elements: ไม่มีชื่อ {skippedNoName}, ซ้ำ {skippedDuplicate}, ไม่มีพิกัด {skippedNoCoord}"
            });
        }
        catch (TaskCanceledException)
        {
            return StatusCode(504, new { message = "Overpass API ตอบสนองช้าเกินไป ลองใหม่อีกครั้ง" });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { message = $"เกิดข้อผิดพลาด: {ex.Message}" });
        }
    }

    private static async Task<string?> FetchWikipediaImageAsync(HttpClient client, string wikipediaTag)
    {
        try
        {
            // Tag format: "th:ชื่อ" or "en:Name" or just "Name"
            string lang = "th";
            string title = wikipediaTag;

            if (wikipediaTag.Contains(':') && wikipediaTag.IndexOf(':') <= 3)
            {
                var idx = wikipediaTag.IndexOf(':');
                lang = wikipediaTag[..idx];
                title = wikipediaTag[(idx + 1)..];
            }

            var url = $"https://{lang}.wikipedia.org/w/api.php" +
                      $"?action=query&prop=pageimages&format=json" +
                      $"&pithumbsize=600&titles={Uri.EscapeDataString(title)}";

            using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(8));
            var res = await client.GetAsync(url, cts.Token);
            if (!res.IsSuccessStatusCode) return null;

            var json = await res.Content.ReadAsStringAsync(cts.Token);
            var doc = JsonDocument.Parse(json);
            var pages = doc.RootElement.GetProperty("query").GetProperty("pages");

            foreach (var page in pages.EnumerateObject())
            {
                if (page.Value.TryGetProperty("thumbnail", out var thumb))
                    return thumb.GetProperty("source").GetString();
            }
        }
        catch { }
        return null;
    }
    // ดึงชื่อจังหวัดจากพิกัด
    private static string GetThaiProvinceFromCoords(double lat, double lng)
    {
        // Approximate centroids for all 77 Thai provinces
        var provinces = new (double Lat, double Lng, string Name)[]
        {
            (13.7563, 100.5018, "กรุงเทพมหานคร"),
            (13.5991, 100.5998, "สมุทรปราการ"),
            (13.8621, 100.5144, "นนทบุรี"),
            (14.0208, 100.5253, "ปทุมธานี"),
            (13.8199, 100.0643, "นครปฐม"),
            (13.5475, 100.2741, "สมุทรสาคร"),
            (13.4098, 99.9966, "สมุทรสงคราม"),
            (14.3532, 100.5641, "พระนครศรีอยุธยา"),
            (14.5896, 100.4549, "อ่างทอง"),
            (14.4745, 100.1177, "สุพรรณบุรี"),
            (14.8936, 100.3975, "สิงห์บุรี"),
            (14.7995, 100.6534, "ลพบุรี"),
            (14.5289, 100.9107, "สระบุรี"),
            (14.2057, 101.2131, "นครนายก"),
            (13.6902, 101.0777, "ฉะเชิงเทรา"),
            (15.1851, 100.1299, "ชัยนาท"),
            (13.5282, 99.8134, "ราชบุรี"),
            (13.1119, 99.9390, "เพชรบุรี"),
            (11.8126, 99.7975, "ประจวบคีรีขันธ์"),
            (14.0023, 99.5328, "กาญจนบุรี"),
            (15.7030, 100.1373, "นครสวรรค์"),
            (15.3835, 100.0246, "อุทัยธานี"),
            (16.4827, 99.5227, "กำแพงเพชร"),
            (16.8212, 100.2659, "พิษณุโลก"),
            (16.4427, 100.3488, "พิจิตร"),
            (16.4190, 101.1591, "เพชรบูรณ์"),
            (18.7883, 98.9853, "เชียงใหม่"),
            (19.9105, 99.8406, "เชียงราย"),
            (19.3020, 97.9654, "แม่ฮ่องสอน"),
            (18.2888, 99.4909, "ลำปาง"),
            (18.5744, 99.0087, "ลำพูน"),
            (19.1665, 99.9009, "พะเยา"),
            (18.1445, 100.1403, "แพร่"),
            (18.7756, 100.7730, "น่าน"),
            (17.6200, 100.0993, "อุตรดิตถ์"),
            (17.0057, 99.8265, "สุโขทัย"),
            (16.8840, 99.1258, "ตาก"),
            (14.9799, 102.0978, "นครราชสีมา"),
            (15.8068, 102.0316, "ชัยภูมิ"),
            (14.9953, 103.1028, "บุรีรัมย์"),
            (14.8822, 103.4936, "สุรินทร์"),
            (15.1186, 104.3229, "ศรีสะเกษ"),
            (15.2448, 104.8473, "อุบลราชธานี"),
            (15.7927, 104.1452, "ยโสธร"),
            (15.8656, 104.6257, "อำนาจเจริญ"),
            (16.0538, 103.6520, "ร้อยเอ็ด"),
            (16.1851, 103.3025, "มหาสารคาม"),
            (16.4314, 103.5060, "กาฬสินธุ์"),
            (16.4322, 102.8236, "ขอนแก่น"),
            (17.4138, 102.7872, "อุดรธานี"),
            (17.2044, 102.4407, "หนองบัวลำภู"),
            (17.4860, 101.7223, "เลย"),
            (17.1664, 104.1486, "สกลนคร"),
            (17.3967, 104.7819, "นครพนม"),
            (16.5436, 104.7230, "มุกดาหาร"),
            (17.8783, 102.7418, "หนองคาย"),
            (18.3609, 103.6465, "บึงกาฬ"),
            (13.8235, 102.0644, "สระแก้ว"),
            (14.0516, 101.3686, "ปราจีนบุรี"),
            (13.3611, 100.9847, "ชลบุรี"),
            (12.6814, 101.2816, "ระยอง"),
            (12.6113, 102.1038, "จันทบุรี"),
            (12.2427, 102.5173, "ตราด"),
            (10.4930, 99.1800, "ชุมพร"),
            (9.9528, 98.6084, "ระนอง"),
            (9.1382, 99.3217, "สุราษฎร์ธานี"),
            (8.4510, 98.5347, "พังงา"),
            (7.8804, 98.3923, "ภูเก็ต"),
            (8.0863, 98.9063, "กระบี่"),
            (8.4304, 100.0047, "นครศรีธรรมราช"),
            (7.5591, 99.6113, "ตรัง"),
            (7.6166, 100.0742, "พัทลุง"),
            (7.1897, 100.5951, "สงขลา"),
            (6.6238, 100.0674, "สตูล"),
            (6.8649, 101.2500, "ปัตตานี"),
            (6.5446, 101.2800, "ยะลา"),
            (6.4255, 101.8253, "นราธิวาส"),
        };

        string best = "";
        double bestDist = double.MaxValue;
        foreach (var (pLat, pLng, name) in provinces)
        {
            var dist = (pLat - lat) * (pLat - lat) + (pLng - lng) * (pLng - lng);
            if (dist < bestDist) { bestDist = dist; best = name; }
        }
        return best;
    }

    private static string? GetTag(JsonElement tags, string key) =>
        tags.TryGetProperty(key, out var val) ? val.GetString() : null;

    private static int GetCategoryId(JsonElement tags)
    {
        var tourism = GetTag(tags, "tourism") ?? "";
        var historic = GetTag(tags, "historic") ?? "";
        var natural = GetTag(tags, "natural") ?? "";
        var leisure = GetTag(tags, "leisure") ?? "";
        var religion = GetTag(tags, "religion") ?? "";
        var amenity = GetTag(tags, "amenity") ?? "";

        // อาหาร (Id 5)
        if (amenity is "restaurant" or "cafe" or "food_court" or "fast_food")
            return 5;

        // วัด / ศาสนสถาน (Id 2)
        if (historic is "temple" or "monastery" or "shrine" or "wayside_shrine"
                     or "mosque" or "church" or "cathedral"
            || religion is "buddhist" or "hindu" or "muslim" or "christian"
            || amenity == "place_of_worship")
            return 2;

        // ชายหาด (Id 3)
        if (natural == "beach")
            return 3;

        // ผจญภัย (Id 4)
        if (tourism is "theme_park" or "water_park"
            || leisure is "water_park" or "sports_centre" or "marina")
            return 4;

        // วัฒนธรรม (Id 6) — museum, ruins, monument, gallery
        if (tourism is "museum" or "gallery" or "artwork"
            || historic is "monument" or "ruins" or "archaeological_site" or "memorial"
                        or "castle" or "fort" or "city_gate" or "building")
            return 6;

        // tourism=attraction → ดู sub-tag ประกอบ
        if (tourism == "attraction")
        {
            if (!string.IsNullOrEmpty(historic)) return 6; // วัฒนธรรม
            if (!string.IsNullOrEmpty(natural))  return 1; // ธรรมชาติ
            if (leisure is "nature_reserve" or "garden" or "park") return 1;
            return 6; // attraction ทั่วไป → วัฒนธรรม
        }

        // ธรรมชาติ (Id 1)
        if (natural is "waterfall" or "peak" or "cave_entrance" or "hot_spring"
                     or "spring" or "volcano" or "cliff" or "bay" or "strait"
            || leisure is "nature_reserve" or "garden" or "park" or "bird_hide"
            || tourism is "zoo" or "aquarium" or "viewpoint" or "picnic_site" or "camp_site")
            return 1;

        return 1; // fallback ธรรมชาติ
    }

    private static string GetProvince(JsonElement tags)
    {
        var raw = GetTag(tags, "addr:province")
            ?? GetTag(tags, "addr:state")
            ?? GetTag(tags, "is_in:province")
            ?? "";
        if (raw.StartsWith("จังหวัด")) raw = raw[7..].Trim();
        return raw;
    }

    private record PlaceImportData
    {
        public string Name { get; init; } = "";
        public string Description { get; init; } = "";
        public int CategoryId { get; init; }
        public string Province { get; init; } = "";
        public string Address { get; init; } = "";
        public double Lat { get; init; }
        public double Lng { get; init; }
        public string? OpenTime { get; init; }
        public string? WikipediaTag { get; init; }
    }
}
