// واجهات الإدارة: محمية بمفتاح DAI_ADMIN_KEY (16 حرفاً على الأقل). بدون مفتاح تكون الإدارة معطلة تماماً (404).
using System.Security.Cryptography;
using System.Text;
using DaiStore.Api.Services;

namespace DaiStore.Api.Endpoints;

public static class AdminApi
{
    sealed class AdminKeyFilter(IConfiguration cfg) : IEndpointFilter
    {
        public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext ctx, EndpointFilterDelegate next)
        {
            var key = cfg["DAI_ADMIN_KEY"];
            if (string.IsNullOrEmpty(key) || key.Length < 16) return Results.NotFound();
            var given = ctx.HttpContext.Request.Headers["X-Admin-Key"].FirstOrDefault() ?? "";
            var ok = CryptographicOperations.FixedTimeEquals(
                SHA256.HashData(Encoding.UTF8.GetBytes(given)), SHA256.HashData(Encoding.UTF8.GetBytes(key)));
            return ok ? await next(ctx) : Results.Json(new ApiError(Msg.Get("unauthorized", "ar"), "unauthorized", new()), statusCode: 401);
        }
    }

    static object View(Order o) => new
    {
        o.OrderNumber, o.Status, o.PaymentMethod, o.PaymentStatus, o.Market, o.Currency, o.Locale,
        o.CustomerName, o.Phone, o.Email, o.City, o.Address, o.Notes,
        o.Lines, o.Subtotal, o.Shipping, o.Total, o.VatIncluded, o.VatRate, o.History, o.CreatedAt, o.UpdatedAt
    };

    public static void Map(WebApplication app)
    {
        var g = app.MapGroup("/api/v1/admin").AddEndpointFilter(new AdminKeyFilter(app.Configuration)).RequireRateLimiting("admin");

        g.MapGet("/orders", (IOrderStore store, string? status, string? q, int? page, int? pageSize) =>
        {
            var size = Math.Clamp(pageSize ?? 25, 1, 100);
            var pg = Math.Max(1, page ?? 1);
            IEnumerable<Order> list = store.All().OrderByDescending(o => o.CreatedAt);
            if (!string.IsNullOrWhiteSpace(status)) list = list.Where(o => o.Status == status);
            if (!string.IsNullOrWhiteSpace(q))
                list = list.Where(o => o.OrderNumber.Contains(q, StringComparison.OrdinalIgnoreCase)
                                    || o.CustomerName.Contains(q, StringComparison.OrdinalIgnoreCase)
                                    || o.Phone.Contains(q));
            var all = list.ToList();
            return Results.Ok(new { total = all.Count, page = pg, pageSize = size, items = all.Skip((pg - 1) * size).Take(size).Select(View) });
        });

        g.MapGet("/orders/{n}", (IOrderStore store, string n) =>
            store.Find(n) is { } o ? Results.Ok(View(o)) : Results.NotFound(new ApiError(Msg.Get("order_not_found", "ar"), "order_not_found", new())));

        g.MapPatch("/orders/{n}/status", async (OrderService svc, string n, StatusChange change) =>
        {
            if (!OrderStatus.All.Contains(change.Status)) return Results.BadRequest(new ApiError(Msg.Get("bad_request", "ar"), "bad_request", new() { change.Status }));
            var (order, issue) = await svc.ChangeStatusAsync(n, change);
            if (order is not null) return Results.Ok(View(order));
            return issue!.Code == "order_not_found"
                ? Results.NotFound(new ApiError(issue.Message, issue.Code, new()))
                : Results.Conflict(new ApiError(issue.Message, issue.Code, new()));
        });

        g.MapGet("/inventory", (CatalogService c, IOrderStore store) => Results.Ok(c.AllIncludingDraft().Select(p => new
        {
            p.Id, p.Slug, name = p.Ar.Name, p.Published, p.Stock, sold = store.Sold(p.Id), available = c.Available(p)
        })));

        g.MapPost("/catalog/reload", (CatalogService c) => { c.Reload(); return Results.Ok(new { products = c.Count }); });
    }
}
