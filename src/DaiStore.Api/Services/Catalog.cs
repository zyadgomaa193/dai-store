// الكتالوج: تحميل المنتجات والتحقق منها وإسقاطها حسب السوق واللغة مع المخزون المتاح
using System.Text.Json;

namespace DaiStore.Api.Services;

public sealed class CatalogService
{
    static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);
    readonly StoreOptions _opt;
    readonly IOrderStore _orders;
    readonly string _path;
    volatile List<CatalogProduct> _products = new();

    public CatalogService(StoreOptions opt, IOrderStore orders, IHostEnvironment env)
    {
        _opt = opt; _orders = orders;
        _path = opt.CatalogPath ?? Path.Combine(env.ContentRootPath, "Data", "products.json");
        Reload();
    }

    public int Count => _products.Count;

    public void Reload()
    {
        var list = JsonSerializer.Deserialize<List<CatalogProduct>>(File.ReadAllText(_path), Json)
                   ?? throw new InvalidOperationException($"تعذر قراءة {_path}");
        // تحقق صارم عند الإقلاع حتى لا يصل منتج معطوب للعميل
        var errors = new List<string>();
        foreach (var g in list.GroupBy(p => p.Id).Where(g => g.Count() > 1)) errors.Add($"id مكرر: {g.Key}");
        foreach (var g in list.GroupBy(p => p.Slug).Where(g => g.Count() > 1)) errors.Add($"slug مكرر: {g.Key}");
        foreach (var p in list)
        {
            if (p.Price <= 0) errors.Add($"سعر غير صالح للمنتج {p.Id}");
            if (string.IsNullOrWhiteSpace(p.Ar?.Name) || string.IsNullOrWhiteSpace(p.En?.Name)) errors.Add($"اسم ناقص للمنتج {p.Id}");
            if (p.Stock is < 0) errors.Add($"مخزون سالب للمنتج {p.Id}");
            if (p.Prices is not null && p.Prices.Values.Any(v => v <= 0)) errors.Add($"سعر سوق غير صالح للمنتج {p.Id}");
        }
        if (errors.Count > 0) throw new InvalidOperationException("بيانات المنتجات غير صالحة: " + string.Join("، ", errors));
        _products = list;
    }

    public MarketOptions? Market(string? code) =>
        _opt.Markets.TryGetValue((code ?? _opt.DefaultMarket).ToUpperInvariant(), out var m) && m.Enabled ? m : null;

    public string NormalizeMarket(string? code) =>
        _opt.Markets.Keys.FirstOrDefault(k => string.Equals(k, code, StringComparison.OrdinalIgnoreCase) && _opt.Markets[k].Enabled)
        ?? _opt.DefaultMarket;

    public decimal? PriceFor(CatalogProduct p, string marketCode)
    {
        marketCode = marketCode.ToUpperInvariant();
        if (p.Prices is not null && p.Prices.TryGetValue(marketCode, out var own)) return own;
        if (marketCode == "SA") return p.Price;
        var m = Market(marketCode);
        if (m?.ExperimentalPriceFactor is { } f) return Math.Round(p.Price * f / 5m, MidpointRounding.AwayFromZero) * 5m;
        return null;
    }

    public CatalogProduct? Find(int id) => _products.FirstOrDefault(p => p.Id == id && p.Published);
    public CatalogProduct? FindByKey(string key) =>
        _products.FirstOrDefault(p => p.Published && (p.Slug == key || p.Id.ToString() == key));
    public IReadOnlyList<CatalogProduct> Published() => _products.Where(p => p.Published).ToList();
    public IReadOnlyList<CatalogProduct> AllIncludingDraft() => _products;

    public int? Available(CatalogProduct p) => p.Stock is null ? null : Math.Max(0, p.Stock.Value - _orders.Sold(p.Id));

    public ProductDto? Project(CatalogProduct p, string marketCode, string? locale)
    {
        var price = PriceFor(p, marketCode);
        var m = Market(marketCode);
        if (price is null || m is null) return null;
        var t = Msg.IsEn(locale) ? p.En : p.Ar;
        var avail = Available(p);
        return new ProductDto(p.Id, p.Slug, t.Name, t.Type ?? p.Type, p.Type, t.Scent ?? p.Scent, p.Scent,
            price.Value, m.Currency, p.BurnHours, p.Image, t.Description, t.Notes, p.Featured,
            avail is null || avail > 0, avail, t.SalesDescription ?? t.Description, t.DetailedDescription, t.Keywords);
    }

    public List<ProductDto> List(string marketCode, string? locale, string? type = null, string? scent = null,
                                 string? search = null, string? sort = null)
    {
        IEnumerable<ProductDto> q = Published().Select(p => Project(p, marketCode, locale)).Where(d => d is not null)!;
        if (!string.IsNullOrWhiteSpace(type)) q = q.Where(p => p.TypeKey == type || p.Type == type);
        if (!string.IsNullOrWhiteSpace(scent)) q = q.Where(p => p.ScentKey == scent || p.Scent == scent);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = Normalize(search);
            q = q.Where(p => Normalize(p.Name).Contains(s) || Normalize(p.Description).Contains(s) || Normalize(p.Scent).Contains(s));
        }
        q = sort switch
        {
            "price-asc" => q.OrderBy(p => p.Price),
            "price-desc" => q.OrderByDescending(p => p.Price),
            "name" => q.OrderBy(p => p.Name, StringComparer.Create(new System.Globalization.CultureInfo("ar"), true)),
            _ => q.OrderBy(p => p.Id)
        };
        return q.ToList();
    }

    /// توحيد النص العربي للبحث: حذف التشكيل وتوحيد الألف والياء والتاء المربوطة
    public static string Normalize(string s)
    {
        var sb = new System.Text.StringBuilder(s.Length);
        foreach (var ch in s.Trim().ToLowerInvariant())
        {
            if (ch is >= '\u064B' and <= '\u0652' or '\u0640') continue;
            sb.Append(ch switch { 'أ' or 'إ' or 'آ' => 'ا', 'ى' => 'ي', 'ة' => 'ه', _ => ch });
        }
        return sb.ToString();
    }
}
