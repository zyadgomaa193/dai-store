// التسعير من الخادم فقط: لا يقبل المتصفح سعراً ولا إجمالياً، والأسعار شاملة الضريبة
namespace DaiStore.Api.Services;

public sealed class PricingService
{
    public const int MaxLines = 40, MaxQty = 50;
    readonly CatalogService _catalog;
    public PricingService(CatalogService catalog) => _catalog = catalog;

    public (QuoteResponse? Quote, List<ApiIssue> Issues) Quote(string? marketCode, List<CartItemRequest>? items, string? locale, bool checkStock = true)
    {
        var issues = new List<ApiIssue>();
        var market = _catalog.Market(marketCode);
        if (market is null) { issues.Add(Msg.Issue("market_unsupported", locale)); return (null, issues); }
        var code = _catalog.NormalizeMarket(marketCode);
        items ??= new();
        if (items.Count > MaxLines) { issues.Add(Msg.Issue("too_many_lines", locale)); return (null, issues); }

        // دمج السطور المكررة لنفس المنتج قبل الحساب
        var merged = items.GroupBy(i => i.ProductId).Select(g => new CartItemRequest(g.Key, g.Sum(x => x.Quantity)));
        var lines = new List<OrderLine>();
        foreach (var item in merged)
        {
            var p = _catalog.Find(item.ProductId);
            if (p is null) { issues.Add(Msg.Issue("product_unknown", locale, "items", item.ProductId.ToString())); continue; }
            var name = Msg.IsEn(locale) ? p.En.Name : p.Ar.Name;
            if (item.Quantity is < 1 or > MaxQty) { issues.Add(Msg.Issue("quantity_invalid", locale, "items", name)); continue; }
            var price = _catalog.PriceFor(p, code);
            if (price is null) { issues.Add(Msg.Issue("product_unavailable_market", locale, "items", name)); continue; }
            if (checkStock && _catalog.Available(p) is { } left && item.Quantity > left)
            { issues.Add(Msg.Issue("out_of_stock", locale, "items", name)); continue; }
            lines.Add(new OrderLine(p.Id, p.Slug, name, price.Value, item.Quantity, price.Value * item.Quantity));
        }
        if (issues.Count > 0) return (null, issues);

        var subtotal = lines.Sum(l => l.LineTotal);
        var shipping = lines.Count == 0 || subtotal >= market.FreeShippingFrom ? 0m : market.ShippingFee;
        var total = subtotal + shipping;
        // الأسعار شاملة الضريبة: الضريبة المتضمنة = الإجمالي × r ÷ (1 + r)
        var vat = Math.Round(total * market.VatRate / (1 + market.VatRate), 2, MidpointRounding.AwayFromZero);
        var remaining = Math.Max(0m, market.FreeShippingFrom - subtotal);
        return (new QuoteResponse(code, market.Currency, lines, subtotal, shipping, total, vat, market.VatRate,
                                  market.FreeShippingFrom, lines.Count == 0 ? market.FreeShippingFrom : remaining), issues);
    }
}
