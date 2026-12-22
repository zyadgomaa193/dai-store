// إنشاء الطلبات وتحديث حالتها: تحقق، تسعير، مخزون، Idempotency، وسجل حالات
using System.Security.Cryptography;
using System.Text;

namespace DaiStore.Api.Services;

public sealed class OrderService
{
    readonly IOrderStore _store;
    readonly CatalogService _catalog;
    readonly PricingService _pricing;
    readonly IEnumerable<IPaymentGateway> _gateways;
    readonly SemaphoreSlim _gate = new(1, 1);   // يمنع بيع نفس المخزون مرتين عند الطلبات المتزامنة
    const string Alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    public OrderService(IOrderStore store, CatalogService catalog, PricingService pricing, IEnumerable<IPaymentGateway> gateways)
    { _store = store; _catalog = catalog; _pricing = pricing; _gateways = gateways; }

    public sealed record CreateResult(PublicOrder? Order, List<ApiIssue> Issues, bool Replayed = false);

    public async Task<CreateResult> CreateAsync(OrderRequest r, string? marketFromQuery, string? idempotencyKey, CancellationToken ct)
    {
        var locale = Msg.IsEn(r.Locale) ? "en" : "ar";
        var marketCode = _catalog.NormalizeMarket(r.Market ?? marketFromQuery);
        var market = _catalog.Market(marketCode);
        if (market is null) return new(null, new() { Msg.Issue("market_unsupported", locale) });

        var issues = Validation.ValidateCustomer(r, marketCode, market, locale, out var phone);
        if (r.Items is null || r.Items.Count == 0) issues.Add(Msg.Issue("cart_empty", locale, "items"));
        var method = (r.PaymentMethod ?? "cod").ToLowerInvariant();
        var gateway = _gateways.FirstOrDefault(g => g.Method == method);
        if (gateway is null || !market.PaymentMethods.Contains(method)) issues.Add(Msg.Issue("payment_method_unavailable", locale, "paymentMethod"));
        if (idempotencyKey is { Length: > 100 }) idempotencyKey = idempotencyKey[..100];

        await _gate.WaitAsync(ct);
        try
        {
            // نفس مفتاح Idempotency يرجع نفس الطلب بدل إنشاء طلب مكرر عند الضغط المزدوج أو إعادة المحاولة
            if (!string.IsNullOrWhiteSpace(idempotencyKey) && _store.FindByIdempotencyKey(idempotencyKey) is { } existing)
                return new(PublicOrder.From(existing), new(), Replayed: true);

            var (quote, quoteIssues) = _pricing.Quote(marketCode, r.Items, locale);
            issues.AddRange(quoteIssues);
            if (issues.Count > 0 || quote is null || gateway is null) return new(null, issues);

            var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(16)).ToLowerInvariant();
            var now = DateTimeOffset.UtcNow;
            var order = new Order(
                NewNumber(now), Hash(token), string.IsNullOrWhiteSpace(idempotencyKey) ? null : idempotencyKey,
                quote.Market, quote.Currency, locale,
                r.CustomerName!.Trim(), phone!, string.IsNullOrWhiteSpace(r.Email) ? null : r.Email.Trim(),
                r.City!.Trim(), r.Address!.Trim(), string.IsNullOrWhiteSpace(r.Notes) ? null : r.Notes.Trim(),
                quote.Lines, quote.Subtotal, quote.Shipping, quote.Total, quote.VatIncluded, quote.VatRate,
                method, "pending", OrderStatus.New,
                new() { new StatusEvent(OrderStatus.New, null, now) }, now, now);

            var init = await gateway.StartAsync(order, ct);
            order = order with { PaymentStatus = init.PaymentStatus };
            await _store.AddAsync(order);
            return new(PublicOrder.From(order, token), new());
        }
        finally { _gate.Release(); }
    }

    public PublicOrder? Track(string orderNumber, string? token)
    {
        var o = _store.Find(orderNumber);
        if (o is null || string.IsNullOrEmpty(token) || !FixedEq(Hash(token), o.TokenHash)) return null;
        return PublicOrder.From(o);
    }

    public async Task<(Order? Order, ApiIssue? Issue)> ChangeStatusAsync(string orderNumber, StatusChange change)
    {
        await _gate.WaitAsync();
        try
        {
            var o = _store.Find(orderNumber);
            if (o is null) return (null, Msg.Issue("order_not_found", "ar"));
            if (!OrderStatus.CanMove(o.Status, change.Status)) return (null, Msg.Issue("invalid_transition", "ar", null, $"{o.Status} → {change.Status}"));
            var now = DateTimeOffset.UtcNow;
            var payment = change.Status switch
            {
                OrderStatus.Delivered when o.PaymentMethod == "cod" => "paid",   // تم تحصيل النقد عند التسليم
                OrderStatus.Cancelled => o.PaymentStatus == "paid" ? "refund_due" : "void",
                _ => o.PaymentStatus
            };
            var updated = o with
            {
                Status = change.Status, PaymentStatus = payment, UpdatedAt = now,
                History = o.History.Append(new StatusEvent(change.Status, change.Note, now)).ToList()
            };
            await _store.UpdateAsync(updated);
            return (updated, null);
        }
        finally { _gate.Release(); }
    }

    string NewNumber(DateTimeOffset now)
    {
        // DAI-yyMMdd-XXXXXX بحروف يصعب تخمينها، مع فحص التفرد
        while (true)
        {
            var sb = new StringBuilder();
            foreach (var b in RandomNumberGenerator.GetBytes(6)) sb.Append(Alphabet[b % Alphabet.Length]);
            var n = $"DAI-{now:yyMMdd}-{sb}";
            if (_store.Find(n) is null) return n;
        }
    }

    static string Hash(string token) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
    static bool FixedEq(string a, string b) =>
        CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(a), Encoding.UTF8.GetBytes(b));
}
