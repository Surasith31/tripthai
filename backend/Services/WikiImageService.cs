using System.Text.Json;
using System.Text.RegularExpressions;

namespace backend.Services;

public class WikiImageService
{
    private readonly HttpClient _httpClient;

    public WikiImageService(IHttpClientFactory httpClientFactory)
    {
        _httpClient = httpClientFactory.CreateClient();
        _httpClient.DefaultRequestHeaders.UserAgent.ParseAdd("TripThaiBot/1.0");
        _httpClient.Timeout = TimeSpan.FromSeconds(8);
    }

    public async Task<string?> GetImageAsync(string name, string province = "", string categoryName = "")
    {
        // 1. Direct title match (Thai)
        var result = await GetDirectImage("th", name);
        if (result != null) return result;

        // 2. Direct title match (English)
        result = await GetDirectImage("en", name);
        if (result != null) return result;

        // 3. Search fallback (Thai) — only accept if result title shares a keyword with the name
        result = await GetSearchImage("th", name);
        if (result != null) return result;

        return null;
    }

    private async Task<string?> GetDirectImage(string lang, string title)
    {
        try
        {
            var encoded = Uri.EscapeDataString(title);
            var url = $"https://{lang}.wikipedia.org/api/rest_v1/page/summary/{encoded}";
            var json = await _httpClient.GetStringAsync(url);
            using var doc = JsonDocument.Parse(json);

            if (doc.RootElement.TryGetProperty("type", out var t) &&
                t.GetString() == "disambiguation") return null;

            if (doc.RootElement.TryGetProperty("thumbnail", out var thumb) &&
                thumb.TryGetProperty("source", out var src))
            {
                var imgUrl = src.GetString();
                return imgUrl != null ? ScaleThumbnailTo800(imgUrl) : null;
            }
        }
        catch { }
        return null;
    }

    private async Task<string?> GetSearchImage(string lang, string query)
    {
        try
        {
            var encoded = Uri.EscapeDataString(query);
            var searchUrl = $"https://{lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch={encoded}&srlimit=3&format=json";
            var searchJson = await _httpClient.GetStringAsync(searchUrl);
            using var searchDoc = JsonDocument.Parse(searchJson);

            var hits = searchDoc.RootElement
                .GetProperty("query").GetProperty("search");

            foreach (var hit in hits.EnumerateArray())
            {
                var hitTitle = hit.GetProperty("title").GetString() ?? "";

                // Only use result if it shares a meaningful keyword with the original name
                if (!SharesKeyword(query, hitTitle)) continue;

                var img = await GetDirectImage(lang, hitTitle);
                if (img != null) return img;
            }
        }
        catch { }
        return null;
    }

    // Check if two strings share at least one word of length >= 3
    private static bool SharesKeyword(string a, string b)
    {
        var wordsA = ExtractWords(a);
        var wordsB = ExtractWords(b);
        return wordsA.Any(w => wordsB.Contains(w));
    }

    private static HashSet<string> ExtractWords(string s)
    {
        // Split on spaces and common separators, keep words >= 3 chars
        // Also handle Thai (no spaces) by using substrings
        var result = new HashSet<string>();

        // Space-separated words
        foreach (var w in s.Split(' ', StringSplitOptions.RemoveEmptyEntries))
        {
            var clean = w.Trim('(', ')', '[', ']', ',', '.').ToLower();
            if (clean.Length >= 3) result.Add(clean);
        }

        // For Thai text: extract 3-char substrings as keywords
        if (result.Count == 0 || s.Any(c => c > 0x0E00))
        {
            for (int i = 0; i <= s.Length - 3; i++)
                result.Add(s.Substring(i, 3));
        }

        return result;
    }

    private static string ScaleThumbnailTo800(string url)
    {
        var match = Regex.Match(url, @"/(\d+)px-");
        if (match.Success)
            return url.Replace(match.Value, "/800px-");
        return url;
    }
}
