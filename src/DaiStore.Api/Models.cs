// نماذج البيانات: الكتالوج، السلة، الطلب، وردود الـ API
namespace DaiStore.Api;

// ---------- الكتالوج (كما في Data/products.json) ----------
public sealed record NotesText(string Top = "", string Heart = "", string Base = "");
public sealed record LocaleText(string Name, string Description, NotesText Notes, string? Type = null, string? Scent = null,
    string? SalesDescription = null, string? DetailedDescription = null, List<string>? Keywords = null);

public sealed record CatalogProduct(
    int Id, string Slug, string Type, string Scent, decimal Price,
    Dictionary<string, decimal>? Prices, int BurnHours, string Image,
    bool Featured, bool Published, int? Stock, LocaleText Ar, LocaleText En);

// ---------- ما يراه العميل ----------
public sealed record ProductDto(
    int Id, string Slug, string Name, string Type, string TypeKey, string Scent, string ScentKey,
    decimal Price, string Currency, int BurnHours, string Image, string Description,
    NotesText Notes, bool Featured, bool InStock, int? Available,
    string? SalesDescription = null, string? DetailedDescription = null, List<string>? Keywords = null);

public sealed record CartItemRequest(int ProductId, int Quantity);
public sealed record QuoteRequest(string? Market, List<CartItemRequest>? Items);

public sealed record OrderRequest(
    string? CustomerName, string? Phone, string? Email, string? City, string? Address,
    string? Notes, string? PaymentMethod, string? Market, string? Locale, List<CartItemRequest>? Items);

public sealed record OrderLine(int ProductId, string Slug, string Name, decimal UnitPrice, int Quantity, decimal LineTotal);

public sealed record QuoteResponse(
    string Market, string Currency, List<OrderLine> Lines, decimal Subtotal, decimal Shipping, decimal Total,
    decimal VatIncluded, decimal VatRate, decimal FreeShippingFrom, decimal RemainingForFreeShipping);

// ---------- الطلب المحفوظ: Snapshot كامل لحظة الشراء ----------
public sealed record StatusEvent(string Status, string? Note, DateTimeOffset At);

public sealed record Order(
    string OrderNumber, string TokenHash, string? IdempotencyKey,
    string Market, string Currency, string Locale,
    string CustomerName, string Phone, string? Email, string City, string Address, string? Notes,
    List<OrderLine> Lines, decimal Subtotal, decimal Shipping, decimal Total, decimal VatIncluded, decimal VatRate,
    string PaymentMethod, string PaymentStatus, string Status,
    List<StatusEvent> History, DateTimeOffset CreatedAt, DateTimeOffset UpdatedAt);

/// عرض الطلب للعميل: بدون جوال أو عنوان
public sealed record PublicOrder(
    string OrderNumber, string Status, string PaymentMethod, string PaymentStatus, string Market, string Currency,
    List<OrderLine> Lines, decimal Subtotal, decimal Shipping, decimal Total, decimal VatIncluded,
    DateTimeOffset CreatedAt,
    [property: System.Text.Json.Serialization.JsonIgnore(Condition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull)] string? TrackingToken = null)
{
    public static PublicOrder From(Order o, string? token = null) => new(
        o.OrderNumber, o.Status, o.PaymentMethod, o.PaymentStatus, o.Market, o.Currency,
        o.Lines, o.Subtotal, o.Shipping, o.Total, o.VatIncluded, o.CreatedAt, token);
}

// ---------- الأخطاء ----------
public sealed record ApiIssue(string Code, string? Field, string Message);

public sealed record ApiError(string Error, string Code, List<string> Details, List<ApiIssue>? Issues = null)
{
    public static ApiError From(string error, string code, IEnumerable<ApiIssue> issues)
    {
        var list = issues.ToList();
        return new ApiError(error, code, list.Select(i => i.Message).ToList(), list);
    }
}

public static class OrderStatus
{
    public const string New = "new", Confirmed = "confirmed", Shipped = "shipped", Delivered = "delivered", Cancelled = "cancelled";
    public static readonly string[] All = { New, Confirmed, Shipped, Delivered, Cancelled };

    static readonly Dictionary<string, string[]> Next = new()
    {
        [New] = new[] { Confirmed, Cancelled },
        [Confirmed] = new[] { Shipped, Cancelled },
        [Shipped] = new[] { Delivered, Cancelled },
        [Delivered] = Array.Empty<string>(),
        [Cancelled] = Array.Empty<string>(),
    };
    public static bool CanMove(string from, string to) => Next.TryGetValue(from, out var n) && n.Contains(to);
}

public sealed record StatusChange(string Status, string? Note);

