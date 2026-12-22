// إعدادات المتجر والأسواق: كلها من appsettings.json أو متغيرات البيئة (Store__Markets__SA__ShippingFee)
namespace DaiStore.Api;

public sealed class StoreOptions
{
    public string Name { get; set; } = "ضي DAI";
    public string NameEn { get; set; } = "DAI Home Candles";
    /// الرابط العام للموقع بدون / في النهاية، يُستخدم في sitemap وcanonical
    public string SiteUrl { get; set; } = "http://localhost:5000";
    public string DefaultMarket { get; set; } = "SA";
    /// true = الأسعار تجريبية: تظهر تنبيهاً في الواجهة ولا تُنشر كبيانات منظمة لمحركات البحث
    public bool PricesAreExperimental { get; set; } = true;
    /// true بعد اعتماد صفحات السياسات من المالك، وإلا يظهر عليها تنبيه مسودة
    public bool PoliciesApproved { get; set; }
    /// false = robots.txt يمنع الفهرسة وmeta robots noindex. اجعلها true يوم الإطلاق فقط
    public bool AllowIndexing { get; set; }
    public string? CatalogPath { get; set; }
    public string? DataDir { get; set; }
    public string ContactEmail { get; set; } = "";
    public string ContactPhone { get; set; } = "";
    public string WhatsApp { get; set; } = "";
    public Dictionary<string, MarketOptions> Markets { get; set; } = new();
}

public sealed class MarketOptions
{
    public bool Enabled { get; set; } = true;
    public string Currency { get; set; } = "SAR";
    public string Locale { get; set; } = "ar-SA";
    public string CountryName { get; set; } = "";
    public string CountryNameEn { get; set; } = "";
    /// نسبة الضريبة، والأسعار المعروضة شاملة لها
    public decimal VatRate { get; set; }
    public decimal ShippingFee { get; set; }
    public decimal FreeShippingFrom { get; set; }
    /// رمز الدولة للجوال بدون +، مثل 966 أو 20
    public string PhoneCountryCode { get; set; } = "966";
    public List<string> PaymentMethods { get; set; } = new() { "cod" };
    /// معامل تحويل تجريبي من سعر الريال لمنتج بلا سعر خاص بالسوق. null = غير متاح للبيع في هذا السوق
    public decimal? ExperimentalPriceFactor { get; set; }
}
