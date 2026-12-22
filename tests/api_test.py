#!/usr/bin/env python3
"""اختبارات تكامل حقيقية ضد خادم C# يعمل. بلا مكتبات خارجية.
الاستخدام: api_test.py <base_url> phase1|phase2   (يشغّلهما tests/run_tests.sh حول إعادة تشغيل الخادم)"""
import json, sys, urllib.request, urllib.error, urllib.parse, re, os

BASE = sys.argv[1].rstrip("/"); PHASE = sys.argv[2]
ADMIN = os.environ.get("DAI_ADMIN_KEY", "")
passed = failed = 0


def call(method, path, body=None, headers=None, raw=False):
    req = urllib.request.Request(BASE + path, method=method, headers=headers or {})
    if body is not None:
        req.data = body if isinstance(body, bytes) else json.dumps(body).encode()
        req.add_header("Content-Type", "application/json")
    try:
        r = urllib.request.urlopen(req); code, hdr, data = r.status, r.headers, r.read()
    except urllib.error.HTTPError as e:
        code, hdr, data = e.code, e.headers, e.read()
    if raw: return code, hdr, data.decode("utf-8", "replace")
    try: return code, hdr, json.loads(data)
    except Exception: return code, hdr, data.decode("utf-8", "replace")


def check(name, cond, extra=""):
    global passed, failed
    if cond: passed += 1; print("  ok  ", name)
    else: failed += 1; print("  FAIL", name, extra)


GOOD = dict(customerName="زياد محمد", phone="0501234567", city="الرياض", address="حي الملقا شارع 5 مبنى 12",
            items=[{"productId": 1, "quantity": 2}])
tok_file = "/tmp/dai_test_order.json"


def phase1():
    print("== الصحة والكتالوج")
    c, h, d = call("GET", "/api/health"); check("health (22 + منتجا اختبار)", c == 200 and d["products"] == 24, d)
    c, h, d = call("GET", "/api/products"); check("قائمة المنتجات", c == 200 and len(d) == 24)
    p1 = next(p for p in d if p["id"] == 1); check("سعر السعودية 129 بالريال", p1["price"] == 129 and p1["currency"] == "SAR")
    check("slug وid محفوظان", p1["slug"] == "oud-amber")
    c, h, d = call("GET", "/api/v1/products?market=EG&locale=en")
    check("سوق مصر بالجنيه وإنجليزي", d[0]["currency"] == "EGP" and d[0]["name"] == "Oud & Amber Candle", d[0])
    check("سعر مخصص لمصر يتقدم على المعامل", next(p for p in d if p["id"] == 99)["price"] == 777)
    c, h, d = call("GET", "/api/products/oud-amber"); check("منتج بالـ slug", c == 200 and d["id"] == 1)
    c, h, d = call("GET", "/api/products/1"); check("منتج بالـ id", c == 200 and d["slug"] == "oud-amber")
    c, h, d = call("GET", "/api/products/nope"); check("منتج مجهول 404", c == 404 and d["code"] == "product_not_found")
    c, h, d = call("GET", "/api/products?type=" + urllib.parse.quote("هدايا")); check("فلتر النوع", c == 200 and {p["typeKey"] for p in d} == {"هدايا"})
    c, h, d = call("GET", "/api/products?search=" + urllib.parse.quote("عُود")); check("بحث بدون تشكيل", len(d) >= 3, len(d))
    c, h, d = call("GET", "/api/products?sort=price-desc"); check("ترتيب السعر", d == sorted(d, key=lambda p: -p["price"]))
    c, h, d = call("GET", "/api/v1/facets"); check("facets v1", c == 200 and d["types"][0]["label"])
    c, h, d = call("GET", "/api/facets"); check("facets legacy", isinstance(d["types"][0], str))
    c, h, d = call("GET", "/api/v1/markets"); check("markets", {m["code"] for m in d} == {"SA", "EG"})

    print("== التسعير")
    c, h, d = call("POST", "/api/cart/quote", [{"productId": 1, "quantity": 1}])
    check("quote legacy: شحن 25 تحت 200", c == 200 and d["subtotal"] == 129 and d["shipping"] == 25 and d["total"] == 154, d)
    check("ضريبة 15% متضمنة", d["vatIncluded"] == 20.09, d["vatIncluded"])
    c, h, d = call("POST", "/api/v1/cart/quote", {"market": "SA", "items": [{"productId": 1, "quantity": 2}]})
    check("شحن مجاني من 200", d["shipping"] == 0 and d["total"] == 258 and d["remainingForFreeShipping"] == 0, d)
    c, h, d = call("POST", "/api/v1/cart/quote", {"market": "EG", "items": [{"productId": 99, "quantity": 1}]})
    check("مصر: شحن 60 وضريبة 14%", d["currency"] == "EGP" and d["shipping"] == 60 and d["total"] == 837 and d["vatIncluded"] == 102.79, d)
    c, h, d = call("POST", "/api/v1/cart/quote", {"market": "SA", "items": [{"productId": 1, "quantity": 1}, {"productId": 1, "quantity": 2}]})
    check("دمج السطور المكررة", d["lines"][0]["quantity"] == 3 and len(d["lines"]) == 1)
    for body, name in [([{"productId": 999, "quantity": 1}], "منتج مجهول"), ([{"productId": 1, "quantity": 0}], "كمية صفر"),
                       ([{"productId": 1, "quantity": 51}], "كمية 51"), ([{"productId": 1, "quantity": -3}], "كمية سالبة")]:
        c, h, d = call("POST", "/api/cart/quote", body); check("رفض: " + name, c == 400 and d["code"] == "invalid_cart", (c, d))
    c, h, d = call("POST", "/api/v1/cart/quote", {"market": "XX", "items": [{"productId": 1, "quantity": 1}]})
    check("سوق غير مدعوم في التسعير يُرفض (لا تسعير بعملة خاطئة)", c == 400 and d["issues"][0]["code"] == "market_unsupported", d)
    c, h, d = call("POST", "/api/cart/quote", b"{bad json"); check("JSON تالف 400 بصيغتنا", c == 400 and d["code"] == "bad_request", (c, d))

    print("== المخزون (منتج 98 مخزونه 3)")
    c, h, d = call("POST", "/api/v1/cart/quote", {"items": [{"productId": 98, "quantity": 4}]})
    check("رفض كمية فوق المخزون", c == 400 and d["issues"][0]["code"] == "out_of_stock", d)
    c, h, d = call("GET", "/api/v1/products/stock-limited"); check("available=3", d["available"] == 3 and d["inStock"])

    print("== الطلبات")
    c, h, d = call("POST", "/api/orders", {**GOOD, "customerName": "ab", "phone": "123", "city": "", "address": "x", "items": []})
    check("أخطاء متعددة بحقولها", c == 400 and {i["field"] for i in d["issues"] if i["field"]} >= {"customerName", "phone", "city", "address", "items"}, d)
    c, h, d = call("POST", "/api/orders", {**GOOD, "phone": "01012345678"}); check("جوال مصري مرفوض في السعودية", c == 400)
    c, h, d = call("POST", "/api/v1/orders?market=EG", {**GOOD, "phone": "01012345678", "items": [{"productId": 99, "quantity": 1}], "locale": "en"})
    check("طلب مصري بجوال مصري", c == 201 and d["currency"] == "EGP" and d["market"] == "EG", d)
    c, h, d = call("POST", "/api/v1/orders", {**GOOD, "paymentMethod": "card"})
    check("وسيلة دفع غير مفعلة", c == 400 and any(i["code"] == "payment_method_unavailable" for i in d["issues"]))
    c, h, d = call("POST", "/api/v1/orders", {**GOOD, "phone": "٠٥٠١٢٣٤٥٦٧"}); check("أرقام عربية هندية للجوال", c == 201, d)
    c, h, d = call("POST", "/api/v1/orders", {**GOOD, "email": "bad"}); check("بريد خاطئ", c == 400 and any(i["field"] == "email" for i in d["issues"]))
    c, h, d = call("POST", "/api/v1/orders", {**GOOD, "notes": "x" * 301}); check("ملاحظات طويلة", c == 400)
    c, h, d = call("POST", "/api/orders", {**GOOD, "total": 1, "items": [{"productId": 1, "quantity": 1, "price": 1}]})
    check("السعر المرسل من العميل يُتجاهل", c == 201 and d["total"] == 154 and d["lines"][0]["unitPrice"] == 129, d)
    check("الرد بلا جوال ولا عنوان", "phone" not in d and "address" not in d and "customerName" not in d)
    check("رقم طلب DAI-yyMMdd-XXXXXX", re.fullmatch(r"DAI-\d{6}-[A-Z2-9]{6}", d["orderNumber"]), d["orderNumber"])
    order, token = d["orderNumber"], d["trackingToken"]
    c, h, d2 = call("GET", f"/api/orders/{order}"); check("بلا token: 404", c == 404)
    c, h, d2 = call("GET", f"/api/orders/{order}?token=wrong"); check("token خاطئ: 404", c == 404)
    c, h, d2 = call("GET", f"/api/orders/{order}?token={token}")
    check("token صحيح: بلا بيانات شخصية", c == 200 and d2["orderNumber"] == order and "phone" not in d2 and "trackingToken" not in d2 and d2["paymentStatus"] == "pending", d2)

    key = {"Idempotency-Key": "test-key-1"}
    c1, h, a = call("POST", "/api/v1/orders", GOOD, key); c2, h, b = call("POST", "/api/v1/orders", GOOD, key)
    check("Idempotency: نفس الطلب", c1 == 201 and c2 == 200 and a["orderNumber"] == b["orderNumber"], (c1, c2))

    print("== المخزون عند الطلب")
    s = {"productId": 98, "quantity": 2}
    c, h, d = call("POST", "/api/v1/orders", {**GOOD, "items": [s]}); check("طلب 2 من 3", c == 201, d); stock_order = d.get("orderNumber")
    c, h, d = call("POST", "/api/v1/orders", {**GOOD, "items": [s]}); check("طلب 2 آخر مرفوض (متبقي 1)", c == 400 and d["issues"][0]["code"] == "out_of_stock", d)
    c, h, d = call("GET", "/api/v1/products/stock-limited"); check("available=1", d["available"] == 1, d)

    print("== الإدارة")
    c, h, d = call("GET", "/api/v1/admin/orders"); check("بلا مفتاح: 401", c == 401)
    c, h, d = call("GET", "/api/v1/admin/orders", headers={"X-Admin-Key": "wrong-key-wrong-key"}); check("مفتاح خاطئ: 401", c == 401)
    A = {"X-Admin-Key": ADMIN}
    c, h, d = call("GET", "/api/v1/admin/orders", headers=A)
    check("قائمة الطلبات كاملة وبلا hash", c == 200 and d["total"] >= 5 and "phone" in d["items"][0] and "tokenhash" not in json.dumps(d).lower())
    adm = next(o for o in d["items"] if o["orderNumber"] == order)
    check("الطلب المحفوظ يحوي الاسم والجوال E.164 والعنوان", adm["customerName"] == "زياد محمد" and adm["phone"] == "+966501234567" and adm["address"].startswith("حي"), adm)
    c, h, d = call("PATCH", f"/api/v1/admin/orders/{order}/status", {"status": "delivered"}, A); check("قفزة حالة غير مسموحة 409", c == 409, d)
    for st in ["confirmed", "shipped", "delivered"]:
        c, h, d = call("PATCH", f"/api/v1/admin/orders/{order}/status", {"status": st}, A); check("→ " + st, c == 200 and d["status"] == st)
    check("COD مدفوع بعد التسليم + سجل 4 حالات", d["paymentStatus"] == "paid" and len(d["history"]) == 4, d)
    c, h, d = call("PATCH", f"/api/v1/admin/orders/{order}/status", {"status": "cancelled"}, A); check("لا إلغاء بعد التسليم", c == 409)
    c, h, d = call("PATCH", f"/api/v1/admin/orders/{stock_order}/status", {"status": "cancelled"}, A); check("إلغاء طلب جديد", c == 200 and d["paymentStatus"] == "void", d)
    c, h, d = call("GET", "/api/v1/products/stock-limited"); check("الإلغاء يعيد المخزون: available=3", d["available"] == 3, d)
    c, h, d = call("PATCH", f"/api/v1/admin/orders/{order}/status", {"status": "bogus"}, A); check("حالة مجهولة 400", c == 400)
    c, h, d = call("GET", "/api/v1/admin/inventory", headers=A); check("المخزون", c == 200 and any(x["id"] == 98 and x["available"] == 3 for x in d))
    json.dump({"order": order, "token": token}, open(tok_file, "w"))

    print("== SEO والصفحات")
    c, h, t = call("GET", "/product/oud-amber", raw=True)
    check("صفحة منتج SSR: عنوان + canonical + h1", c == 200 and "<title>شمعة عود وعنبر | ضي DAI</title>" in t and 'rel="canonical" href="http://localhost:5000/product/oud-amber"' in t and "<h1>شمعة عود وعنبر</h1>" in t)
    check("hreflang للغتين", 'hreflang="en" href="http://localhost:5000/en/product/oud-amber"' in t)
    check("noindex أثناء المعاينة", 'content="noindex,nofollow"' in t)
    check("JSON-LD بلا عروض أسعار تجريبية", "application/ld+json" in t and '"offers"' not in t)
    check("boot JSON موجود", 'id="boot"' in t and '"market":"SA"' in t)
    c, h, t = call("GET", "/en/product/oud-amber", raw=True)
    check("نسخة إنجليزية ltr", 'lang="en" dir="ltr"' in t and "<title>Oud &amp; Amber Candle | DAI Home Candles</title>" in t)
    c, h, t = call("GET", "/product/ghost", raw=True); check("منتج مجهول: 404 حقيقي", c == 404 and "noindex" in t)
    c, h, t = call("GET", "/blah/blah", raw=True); check("مسار مجهول: 404", c == 404)
    for path in ["/", "/shop", "/collections", "/story", "/contact", "/policies/shipping", "/policies/returns", "/policies/privacy",
                 "/policies/terms", "/checkout", "/order/DAI-1", "/en", "/en/shop"]:
        c, h, t = call("GET", path, raw=True); check("GET " + path, c == 200 and "<main" in t and "{{" not in t, c)
    c, h, t = call("GET", "/robots.txt", raw=True); check("robots يمنع الفهرسة افتراضياً", "Disallow: /\n" in t)
    c, h, t = call("GET", "/sitemap.xml", raw=True)
    check("sitemap يحوي المنتجات بلغتين", c == 200 and t.count("<url>") == (9 + 24) * 2 and "/en/product/oud-amber" in t, t.count("<url>"))
    c, h, t = call("GET", "/admin", raw=True); check("صفحة الإدارة noindex", c == 200 and "noindex" in t)
    c, h, t = call("POST", "/shop", b"x", raw=True); check("POST على صفحة: 405", c == 405, c)

    print("== الأمان والأصول")
    c, h, t = call("GET", "/", raw=True)
    for k in ["Content-Security-Policy", "X-Content-Type-Options", "X-Frame-Options", "Referrer-Policy"]: check("رأس " + k, h.get(k))
    check("CSP بلا unsafe-eval ولا مصادر خارجية", "unsafe-eval" not in h["Content-Security-Policy"] and "http" not in h["Content-Security-Policy"])
    check("لا رأس Server", not h.get("Server"))
    c, h, t = call("GET", "/api/health", raw=True); check("API بلا كاش", h.get("Cache-Control") == "no-store")
    c, h, t = call("GET", "/api/nope", raw=True); check("API مجهول: 404 JSON", c == 404 and '"code":"not_found"' in t)
    for a in ["/css/tokens.css", "/css/fonts.css", "/js/app.js", "/fonts/amiri-arabic-400-normal.woff2", "/vendor/gsap.min.js",
              "/assets/logo.svg", "/assets/products/oud-amber.svg"]:
        c, h, t = call("GET", a, raw=True); check("أصل " + a, c == 200, c)
    c, h, t = call("GET", "/Data/products.json", raw=True); check("ملف البيانات الداخلي غير مكشوف", "oud-amber" not in t or "<main" in t)
    c, h, t = call("GET", "/appsettings.json", raw=True); check("appsettings غير مكشوف", "AllowedHosts" not in t)
    c, h, t = call("POST", "/api/v1/orders", b"x" * 70000, raw=True); check("جسم أكبر من 64KB مرفوض", c in (400, 413), c)


def phase2():
    print("== الاستمرارية بعد إعادة تشغيل الخادم")
    saved = json.load(open(tok_file))
    c, h, d = call("GET", f"/api/orders/{saved['order']}?token={saved['token']}")
    check("الطلب موجود بعد Restart بحالته delivered", c == 200 and d["status"] == "delivered" and d["paymentStatus"] == "paid", d)
    c, h, d = call("GET", "/api/v1/admin/orders", headers={"X-Admin-Key": ADMIN})
    check("كل الطلبات محفوظة", c == 200 and d["total"] >= 5, d.get("total") if isinstance(d, dict) else d)
    c, h, d = call("GET", "/api/v1/products/stock-limited"); check("المخزون المحسوب محفوظ", d["available"] == 3, d)
    c, h, d = call("POST", "/api/v1/orders", GOOD, {"Idempotency-Key": "test-key-1"}); check("Idempotency يصمد بعد Restart", c == 200, c)
    print("== التزامن: 6 طلبات متوازية × 2 قطعة على مخزون 3")
    from concurrent.futures import ThreadPoolExecutor
    body = {**GOOD, "items": [{"productId": 98, "quantity": 2}]}
    with ThreadPoolExecutor(6) as ex: codes = [r[0] for r in ex.map(lambda _: call("POST", "/api/v1/orders", body), range(6))]
    check("طلب واحد فقط ينجح (لا بيع زائد)", codes.count(201) == 1 and codes.count(400) == 5, codes)
    c, h, d = call("GET", "/api/v1/products/stock-limited"); check("المتاح = 1", d["available"] == 1, d)


def phase3():
    print("== حد المعدل (3 طلبات/دقيقة)")
    codes = [call("POST", "/api/v1/orders", {**GOOD, "customerName": "x"})[0] for _ in range(5)]
    check("أول 3 تصل للتحقق (400) والبقية 429", codes[:3] == [400] * 3 and codes[3:] == [429] * 2, codes)


{"phase1": phase1, "phase2": phase2, "phase3": phase3}[PHASE]()
print(f"\n{PHASE}: نجح {passed} · فشل {failed}")
sys.exit(1 if failed else 0)
