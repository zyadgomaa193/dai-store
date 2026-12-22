// متجر ضي DAI: نقطة التشغيل. التشغيل: dotnet run --project src/DaiStore.Api
using System.Threading.RateLimiting;
using DaiStore.Api;
using DaiStore.Api.Endpoints;
using DaiStore.Api.Services;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Http.Features;

// مجلد المحتوى: بجانب الملف التنفيذي عند النشر (systemd/IIS/Docker يشغلونه من مجلد عمل مختلف)، ومجلد المشروع عند dotnet run
var cwd = Directory.GetCurrentDirectory();
var contentRoot = File.Exists(Path.Combine(cwd, "appsettings.json")) ? cwd : AppContext.BaseDirectory;
var builder = WebApplication.CreateBuilder(new WebApplicationOptions { Args = args, ContentRootPath = contentRoot });

var store = builder.Configuration.GetSection("Store").Get<StoreOptions>() ?? new StoreOptions();
if (store.Markets.Count == 0) throw new InvalidOperationException("لا توجد أسواق معرّفة في Store:Markets");
if (!store.Markets.ContainsKey(store.DefaultMarket)) throw new InvalidOperationException("DefaultMarket غير معرّف ضمن Markets");

builder.Services.AddSingleton(store);
builder.Services.AddSingleton<IOrderStore, FileOrderStore>();
builder.Services.AddSingleton<CatalogService>();
builder.Services.AddSingleton<PricingService>();
builder.Services.AddSingleton<IPaymentGateway, CashOnDeliveryGateway>();
builder.Services.AddSingleton<OrderService>();
builder.Services.AddSingleton<SeoService>();
// JSON تالف أو ربط فاشل يمر بمعالج الأخطاء الموحد بدل رد فارغ
builder.Services.Configure<Microsoft.AspNetCore.Http.Json.JsonOptions>(_ => { });
builder.Services.Configure<Microsoft.AspNetCore.Routing.RouteHandlerOptions>(o => o.ThrowOnBadRequest = true);
builder.Services.AddResponseCompression(o => o.EnableForHttps = true);
builder.Services.Configure<ForwardedHeadersOptions>(o =>
    o.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto);
builder.WebHost.ConfigureKestrel(k => { k.AddServerHeader = false; k.Limits.MaxRequestBodySize = 64 * 1024; });

// حدود المعدل لكل عنوان IP: تحمي الطلبات والإدارة من الإغراق والتخمين
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    static RateLimitPartition<string> Limit(HttpContext c, int permits, string policy) =>
        RateLimitPartition.GetFixedWindowLimiter($"{policy}:{c.Connection.RemoteIpAddress}",
            _ => new FixedWindowRateLimiterOptions { PermitLimit = permits, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 });
    var limits = builder.Configuration.GetSection("RateLimits");
    o.AddPolicy("orders", c => Limit(c, limits.GetValue("OrdersPerMinute", 10), "orders"));
    o.AddPolicy("quote", c => Limit(c, limits.GetValue("QuotePerMinute", 120), "quote"));
    o.AddPolicy("admin", c => Limit(c, limits.GetValue("AdminPerMinute", 30), "admin"));
    o.OnRejected = async (ctx, ct) =>
    {
        ctx.HttpContext.Response.ContentType = "application/json; charset=utf-8";
        await ctx.HttpContext.Response.WriteAsJsonAsync(new ApiError(Msg.Get("too_many_requests", "ar"), "too_many_requests", new()), ct);
    };
});

var app = builder.Build();

app.UseForwardedHeaders();
app.UseExceptionHandler(h => h.Run(async ctx =>
{
    var ex = ctx.Features.Get<Microsoft.AspNetCore.Diagnostics.IExceptionHandlerFeature>()?.Error;
    var bad = ex is BadHttpRequestException;
    ctx.Response.StatusCode = ex is BadHttpRequestException b ? b.StatusCode : 500;
    if (!bad) ctx.RequestServices.GetRequiredService<ILogger<Program>>().LogError(ex, "خطأ غير متوقع");
    var code = bad ? "bad_request" : "server_error";
    await ctx.Response.WriteAsJsonAsync(new ApiError(Msg.Get(code, "ar"), code, new()));
}));

// رؤوس الأمان لكل الاستجابات
app.Use(async (ctx, next) =>
{
    var h = ctx.Response.Headers;
    h["X-Content-Type-Options"] = "nosniff";
    h["X-Frame-Options"] = "DENY";
    h["Referrer-Policy"] = "strict-origin-when-cross-origin";
    h["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(), payment=()";
    h["Content-Security-Policy"] = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; " +
                                  "font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
    if (ctx.Request.IsHttps) h["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
    if (ctx.Request.Path.StartsWithSegments("/api")) h["Cache-Control"] = "no-store";
    await next();
});
app.UseResponseCompression();
app.UseRateLimiter();

// index.html الخام لا يُقدَّم مباشرة: كل الصفحات تمر عبر SeoService
app.Use(async (ctx, next) =>
{
    if (ctx.Request.Path.Equals("/index.html", StringComparison.OrdinalIgnoreCase)) { ctx.Response.Redirect("/", permanent: true); return; }
    await next();
});

app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = ctx =>
    {
        var ext = Path.GetExtension(ctx.File.Name).ToLowerInvariant();
        ctx.Context.Response.Headers.CacheControl = ext switch
        {
            ".woff2" => "public, max-age=31536000, immutable",
            ".svg" or ".png" or ".jpg" or ".webp" => "public, max-age=86400",
            _ when ctx.Context.Request.Path.StartsWithSegments("/vendor") => "public, max-age=2592000",
            _ => "no-cache"   // css وjs: يعاد التحقق بـ ETag في كل مرة فتصل التعديلات فوراً
        };
    }
});

PublicApi.Map(app);
AdminApi.Map(app);
app.MapGet("/api/{**rest}", () => Results.NotFound(new ApiError(Msg.Get("not_found", "ar"), "not_found", new())));

var seo = app.Services.GetRequiredService<SeoService>();
var catalog = app.Services.GetRequiredService<CatalogService>();
app.MapGet("/sitemap.xml", () => Results.Content(seo.Sitemap(), "application/xml; charset=utf-8"));
app.MapGet("/robots.txt", () => Results.Content(seo.Robots(), "text/plain; charset=utf-8"));
app.MapGet("/admin", (IWebHostEnvironment env) => Results.File(Path.Combine(env.WebRootPath, "admin.html"), "text/html; charset=utf-8"));

// كل مسار آخر: صفحة المتجر مع SEO من الخادم. المسار المجهول يرجع 404 حقيقي.
app.MapFallback(async (HttpContext ctx) =>
{
    if (!HttpMethods.IsGet(ctx.Request.Method) && !HttpMethods.IsHead(ctx.Request.Method)) { ctx.Response.StatusCode = 405; return; }
    var market = catalog.NormalizeMarket(ctx.Request.Cookies["dai-market"]);
    var page = seo.Resolve(ctx.Request.Path.Value ?? "/", market);
    ctx.Response.StatusCode = page.Status;
    ctx.Response.ContentType = "text/html; charset=utf-8";
    ctx.Response.Headers.CacheControl = "no-cache";
    await ctx.Response.WriteAsync(seo.Render(page, market));
});

app.Run();

public partial class Program { }
