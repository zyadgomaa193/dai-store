// SEO من الخادم: مسارات نظيفة، عنوان ووصف وcanonical وhreflang وبيانات منظمة لكل صفحة، وsitemap وrobots
using System.Net;
using System.Text;
using System.Text.Json;

namespace DaiStore.Api.Services;

public sealed record PageInfo(int Status, string Lang, string Route, string? Param, string Title, string Description,
                              string Path, bool Indexable, string? Prerender, object? JsonLd, string OgType, string? OgImage);

public sealed class SeoService
{
    public static readonly string[] Policies = { "shipping", "returns", "privacy", "terms" };
    static readonly string[] StaticRoutes = { "", "shop", "collections", "story", "contact", "policies/shipping", "policies/returns", "policies/privacy", "policies/terms" };

    readonly StoreOptions _opt;
    readonly CatalogService _catalog;
    readonly IWebHostEnvironment _env;
    string? _template;

    public SeoService(StoreOptions opt, CatalogService catalog, IWebHostEnvironment env) { _opt = opt; _catalog = catalog; _env = env; }

    string Site => _opt.SiteUrl.TrimEnd('/');

    static readonly Dictionary<string, (string Ar, string En, string DescAr, string DescEn)> Pages = new()
    {
        [""] = ("شموع منزلية فاخرة", "Luxury Home Candles", "شموع منزلية فاخرة بروائح العود والمسك والياسمين، قوالب وهدايا وتوزيعات.", "Luxury home candles in oud, musk and jasmine, plus molds, gifts and favors."),
        ["shop"] = ("متجر الشموع", "Shop Candles", "تسوق شموع ضي العطرية والقوالب والهدايا والزيوت، وفلتر حسب الرائحة والنوع.", "Shop DAI scented candles, molds, gifts and oils. Filter by scent and type."),
        ["collections"] = ("المجموعات", "Collections", "مجموعات ضي حسب المناسبة والمزاج: عطرية، قوالب وديكور، هدايا، وزيوت.", "DAI collections by occasion and mood: scented, molds and decor, gifts and oils."),
        ["story"] = ("حكاية ضي", "Our Story", "قصة ضي: شموع تصنع على دفعات صغيرة بشمع نظيف وفتيل قطني وروائح مدروسة.", "The story of DAI: small-batch candles with clean wax, cotton wicks and thoughtful scents."),
        ["contact"] = ("تواصل معنا", "Contact Us", "تواصل مع فريق ضي للاستفسار عن الطلبات والهدايا والتوزيعات.", "Contact the DAI team about orders, gifts and favors."),
        ["policies/shipping"] = ("سياسة الشحن والتوصيل", "Shipping & Delivery", "رسوم الشحن وحد الشحن المجاني ومدة التوصيل في السعودية ومصر.", "Shipping fees, free-shipping threshold and delivery times for Saudi Arabia and Egypt."),
        ["policies/returns"] = ("سياسة الاستبدال والاسترجاع", "Returns & Exchanges", "شروط الاستبدال والاسترجاع في متجر ضي.", "Returns and exchange terms at DAI."),
        ["policies/privacy"] = ("سياسة الخصوصية", "Privacy Policy", "كيف نجمع بيانات العملاء ونحميها في متجر ضي.", "How DAI collects and protects customer data."),
        ["policies/terms"] = ("الشروط والأحكام", "Terms & Conditions", "شروط استخدام متجر ضي وإتمام الطلبات.", "Terms of using the DAI store and placing orders."),
    };

    public PageInfo Resolve(string rawPath, string marketCode)
    {
        var path = "/" + rawPath.Trim('/');
        var lang = "ar";
        if (path == "/en" || path.StartsWith("/en/")) { lang = "en"; path = path.Length > 3 ? path[3..] : "/"; }
        var route = path.Trim('/');
        var en = lang == "en";
        string site = en ? _opt.NameEn : _opt.Name;

        if (Pages.TryGetValue(route, out var pg))
        {
            var title = route == "" ? $"{site} | {(en ? pg.En : pg.Ar)}" : $"{(en ? pg.En : pg.Ar)} | {site}";
            string? pre = route switch
            {
                "" or "shop" => ProductLinks(lang, marketCode),
                _ => $"<h1>{H(en ? pg.En : pg.Ar)}</h1><p>{H(en ? pg.DescEn : pg.DescAr)}</p>"
            };
            return new(200, lang, route, null, title, en ? pg.DescEn : pg.DescAr, RoutePath(lang, route), true, pre, null, "website", null);
        }
        if (route.StartsWith("product/"))
        {
            var slug = route["product/".Length..];
            var p = _catalog.FindByKey(slug);
            var d = p is null ? null : _catalog.Project(p, marketCode, lang);
            if (p is not null && d is not null)
            {
                var img = $"{Site}/{d.Image}";
                var showPrice = !_opt.PricesAreExperimental;
                object? ld = new Dictionary<string, object?>
                {
                    ["@context"] = "https://schema.org", ["@type"] = "Product", ["name"] = d.Name, ["description"] = d.Description,
                    ["sku"] = d.Slug, ["image"] = img, ["brand"] = new Dictionary<string, string> { ["@type"] = "Brand", ["name"] = site }
                };
                // عرض السعر في البيانات المنظمة فقط بعد اعتماد الأسعار (PricesAreExperimental=false)
                if (showPrice)
                    ((Dictionary<string, object?>)ld)["offers"] = new Dictionary<string, object?>
                    {
                        ["@type"] = "Offer", ["priceCurrency"] = d.Currency, ["price"] = d.Price.ToString("0.##", System.Globalization.CultureInfo.InvariantCulture),
                        ["availability"] = d.InStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
                        ["url"] = $"{Site}{RoutePath(lang, route)}"
                    };
                var pre = $"<article><h1>{H(d.Name)}</h1><p>{H(d.Description)}</p><p>{H(d.Type)} · {H(d.Scent)}</p></article>";
                return new(200, lang, "product", p.Slug, $"{d.Name} | {site}", d.Description, RoutePath(lang, route), true, pre, ld, "product", img);
            }
        }
        if (route.StartsWith("order/") || route == "checkout")
        {
            var t = en ? (route == "checkout" ? "Checkout" : "Order") : (route == "checkout" ? "إتمام الطلب" : "طلبك");
            return new(200, lang, route.StartsWith("order/") ? "order" : "checkout", route.StartsWith("order/") ? route[6..] : null,
                       $"{t} | {site}", "", RoutePath(lang, route), false, null, null, "website", null);
        }
        var nf = en ? "Page not found" : "الصفحة غير موجودة";
        return new(404, lang, "notfound", null, $"{nf} | {site}", "", RoutePath(lang, route), false,
                   $"<h1>{H(nf)}</h1>", null, "website", null);
    }

    string ProductLinks(string lang, string market)
    {
        var sb = new StringBuilder("<nav><ul>");
        foreach (var d in _catalog.List(market, lang))
            sb.Append($"<li><a href=\"{RoutePath(lang, "product/" + d.Slug)}\">{H(d.Name)}</a></li>");
        return sb.Append("</ul></nav>").ToString();
    }

    public static string RoutePath(string lang, string route)
    {
        var r = route.Trim('/');
        return lang == "en" ? (r == "" ? "/en" : "/en/" + r) : (r == "" ? "/" : "/" + r);
    }

    static string H(string? s) => WebUtility.HtmlEncode(s ?? "");

    public string Render(PageInfo p, string marketCode)
    {
        _template ??= File.ReadAllText(Path.Combine(_env.WebRootPath, "index.html"));
        var tpl = _env.IsDevelopment() ? File.ReadAllText(Path.Combine(_env.WebRootPath, "index.html")) : _template;
        var en = p.Lang == "en";
        var index = _opt.AllowIndexing && p.Indexable;
        var canonical = Site + p.Path;
        var head = new StringBuilder();
        head.Append($"<title>{H(p.Title)}</title>\n");
        if (p.Description.Length > 0) head.Append($"<meta name=\"description\" content=\"{H(p.Description)}\">\n");
        head.Append($"<meta name=\"robots\" content=\"{(index ? "index,follow,max-image-preview:large" : "noindex,nofollow")}\">\n");
        head.Append($"<link rel=\"canonical\" href=\"{H(canonical)}\">\n");
        if (p.Indexable && p.Status == 200)
        {
            var route = p.Route == "product" ? "product/" + p.Param : p.Route;
            head.Append($"<link rel=\"alternate\" hreflang=\"ar\" href=\"{H(Site + RoutePath("ar", route))}\">\n");
            head.Append($"<link rel=\"alternate\" hreflang=\"en\" href=\"{H(Site + RoutePath("en", route))}\">\n");
            head.Append($"<link rel=\"alternate\" hreflang=\"x-default\" href=\"{H(Site + RoutePath("ar", route))}\">\n");
        }
        head.Append($"<meta property=\"og:site_name\" content=\"{H(en ? _opt.NameEn : _opt.Name)}\">\n");
        head.Append($"<meta property=\"og:type\" content=\"{p.OgType}\">\n<meta property=\"og:title\" content=\"{H(p.Title)}\">\n");
        if (p.Description.Length > 0) head.Append($"<meta property=\"og:description\" content=\"{H(p.Description)}\">\n");
        head.Append($"<meta property=\"og:url\" content=\"{H(canonical)}\">\n<meta property=\"og:locale\" content=\"{(en ? "en_US" : "ar_AR")}\">\n");
        // مشاركة الصور لا تدعم SVG، فلا نذكر og:image إلا إذا استُبدلت الصورة بـ jpg/png/webp حقيقية
        if (p.OgImage is { } img && (img.EndsWith(".jpg") || img.EndsWith(".png") || img.EndsWith(".webp")))
            head.Append($"<meta property=\"og:image\" content=\"{H(img)}\">\n<meta name=\"twitter:card\" content=\"summary_large_image\">\n");
        if (p.JsonLd is not null)
        {
            var json = JsonSerializer.Serialize(p.JsonLd, new JsonSerializerOptions { DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull });
            head.Append($"<script type=\"application/ld+json\">{json}</script>\n");
        }
        head.Append($"<script type=\"application/json\" id=\"boot\">{BootJson(p, marketCode)}</script>");

        var noscript = en ? "Please enable JavaScript to use the store." : "فضلاً فعّل JavaScript لاستخدام المتجر.";
        var pre = (p.Prerender ?? "") + $"<noscript><p>{noscript}</p></noscript>";
        return tpl.Replace("{{SKIP}}", en ? "Skip to content" : "تخطَّ إلى المحتوى").Replace("{{LANG}}", p.Lang).Replace("{{DIR}}", en ? "ltr" : "rtl")
                  .Replace("<!--SEO_HEAD-->", head.ToString()).Replace("<!--PRERENDER-->", pre);
    }

    /// إعدادات تُحقن في الصفحة لتتجنب رحلة طلب إضافية قبل أول رسم
    string BootJson(PageInfo p, string marketCode)
    {
        var markets = _opt.Markets.Where(m => m.Value.Enabled).Select(m => new
        {
            code = m.Key, currency = m.Value.Currency, locale = m.Value.Locale, name = m.Value.CountryName, nameEn = m.Value.CountryNameEn,
            vatRate = m.Value.VatRate, shippingFee = m.Value.ShippingFee, freeShippingFrom = m.Value.FreeShippingFrom,
            paymentMethods = m.Value.PaymentMethods
        });
        return JsonSerializer.Serialize(new
        {
            lang = p.Lang, market = marketCode, markets,
            store = new { name = _opt.Name, nameEn = _opt.NameEn },
            pricesAreExperimental = _opt.PricesAreExperimental, policiesApproved = _opt.PoliciesApproved,
            contact = new { email = _opt.ContactEmail, phone = _opt.ContactPhone, whatsapp = _opt.WhatsApp }
        }, new JsonSerializerOptions(JsonSerializerDefaults.Web));
    }

    public string Sitemap()
    {
        var sb = new StringBuilder("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\" xmlns:xhtml=\"http://www.w3.org/1999/xhtml\">\n");
        void Add(string route)
        {
            foreach (var l in new[] { "ar", "en" })
            {
                sb.Append($"<url><loc>{H(Site + RoutePath(l, route))}</loc>");
                foreach (var a in new[] { "ar", "en" }) sb.Append($"<xhtml:link rel=\"alternate\" hreflang=\"{a}\" href=\"{H(Site + RoutePath(a, route))}\"/>");
                sb.Append("</url>\n");
            }
        }
        foreach (var r in StaticRoutes) Add(r);
        foreach (var p in _catalog.Published()) Add("product/" + p.Slug);
        return sb.Append("</urlset>").ToString();
    }

    public string Robots() => _opt.AllowIndexing
        ? $"User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\nDisallow: /checkout\nDisallow: /order/\nSitemap: {Site}/sitemap.xml\n"
        : "User-agent: *\nDisallow: /\n";
}
