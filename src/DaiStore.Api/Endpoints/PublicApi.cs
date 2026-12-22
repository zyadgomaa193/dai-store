// واجهات العميل: v1 هي العقد الجديد، ومسارات /api القديمة تعمل كطبقة توافق على نفس الخدمات
using DaiStore.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace DaiStore.Api.Endpoints;

public static class PublicApi
{
    public static void Map(WebApplication app)
    {
        MapShared(app.MapGroup("/api/v1"), legacy: false);
        MapShared(app.MapGroup("/api"), legacy: true);
    }

    static string Loc(string? l) => Msg.IsEn(l) ? "en" : "ar";

    static void MapShared(RouteGroupBuilder g, bool legacy)
    {
        g.MapGet("/health", (CatalogService c) => Results.Ok(new { status = "ok", store = "ضي DAI", products = c.Count }));

        g.MapGet("/markets", (StoreOptions o) => Results.Ok(o.Markets.Where(m => m.Value.Enabled).Select(m => new
        {
            code = m.Key, currency = m.Value.Currency, locale = m.Value.Locale, name = m.Value.CountryName, nameEn = m.Value.CountryNameEn,
            vatRate = m.Value.VatRate, shippingFee = m.Value.ShippingFee, freeShippingFrom = m.Value.FreeShippingFrom,
            paymentMethods = m.Value.PaymentMethods
        })));

        g.MapGet("/store-config", (StoreOptions o, CatalogService c, string? market) =>
        {
            var code = c.NormalizeMarket(market);
            var m = c.Market(code)!;
            return Results.Ok(new
            {
                name = o.Name, nameEn = o.NameEn, market = code, currency = m.Currency, vatRate = m.VatRate,
                shippingFee = m.ShippingFee, freeShippingFrom = m.FreeShippingFrom, paymentMethods = m.PaymentMethods,
                pricesAreExperimental = o.PricesAreExperimental, policiesApproved = o.PoliciesApproved,
                contact = new { email = o.ContactEmail, phone = o.ContactPhone, whatsapp = o.WhatsApp }
            });
        });

        g.MapGet("/products", (CatalogService c, string? market, string? locale, string? type, string? scent, string? search, string? sort) =>
            Results.Ok(c.List(c.NormalizeMarket(market), Loc(locale), type, scent, search, sort)));

        g.MapGet("/products/{key}", (CatalogService c, string key, string? market, string? locale) =>
        {
            var p = c.FindByKey(key);
            var dto = p is null ? null : c.Project(p, c.NormalizeMarket(market), Loc(locale));
            return dto is null
                ? Results.NotFound(new ApiError(Msg.Get("product_not_found", locale), "product_not_found", new() { key }))
                : Results.Ok(dto);
        });

        g.MapGet("/facets", (CatalogService c, string? market, string? locale) =>
        {
            var list = c.List(c.NormalizeMarket(market), Loc(locale));
            if (legacy)
                return Results.Ok(new { types = list.Select(p => p.TypeKey).Distinct(), scents = list.Select(p => p.ScentKey).Distinct() });
            return Results.Ok(new
            {
                types = list.GroupBy(p => p.TypeKey).Select(x => new { key = x.Key, label = x.First().Type, count = x.Count() }),
                scents = list.GroupBy(p => p.ScentKey).Select(x => new { key = x.Key, label = x.First().Scent, count = x.Count() })
            });
        });

        // السلة: v1 يستقبل {market, items}، والمسار القديم يستقبل مصفوفة العناصر مباشرة
        if (legacy)
            g.MapPost("/cart/quote", (PricingService p, List<CartItemRequest> items, string? market, string? locale) => Quote(p, market, items, locale))
             .RequireRateLimiting("quote");
        else
            g.MapPost("/cart/quote", (PricingService p, QuoteRequest req, string? market, string? locale) => Quote(p, req.Market ?? market, req.Items, locale))
             .RequireRateLimiting("quote");

        g.MapPost("/orders", async (OrderService svc, OrderRequest req, string? market, HttpRequest http, CancellationToken ct) =>
        {
            var key = http.Headers["Idempotency-Key"].FirstOrDefault();
            var res = await svc.CreateAsync(req, market, key, ct);
            if (res.Order is null)
                return Results.BadRequest(ApiError.From(Msg.Get("invalid_order", req.Locale), "invalid_order", res.Issues));
            return res.Replayed
                ? Results.Ok(res.Order)
                : Results.Created($"/api/v1/orders/{res.Order.OrderNumber}", res.Order);
        }).RequireRateLimiting("orders");

        // لا يكفي رقم الطلب: يلزم رمز التتبع الذي أعطاه الخادم لصاحب الطلب لحظة إنشائه
        g.MapGet("/orders/{orderNumber}", (OrderService svc, string orderNumber, string? token, string? locale) =>
        {
            var o = svc.Track(orderNumber, token);
            return o is null
                ? Results.NotFound(new ApiError(Msg.Get("order_not_found", locale), "order_not_found", new() { orderNumber }))
                : Results.Ok(o);
        }).RequireRateLimiting("quote");
    }

    static IResult Quote(PricingService pricing, string? market, List<CartItemRequest>? items, string? locale)
    {
        var (quote, issues) = pricing.Quote(market, items, Loc(locale));
        return quote is null
            ? Results.BadRequest(ApiError.From(Msg.Get("invalid_cart", locale), "invalid_cart", issues))
            : Results.Ok(quote);
    }
}
