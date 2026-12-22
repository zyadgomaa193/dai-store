#!/usr/bin/env python3
"""ترحيل بيانات المنتجات الأصلية (22 منتجاً) إلى الصيغة الجديدة ثنائية اللغة.
يحافظ على id وslug والأسماء كما هي، ويضيف: ar/en وأسعار الأسواق وحقل stock.
التشغيل: python3 tools/migrate_products.py <products.json.orig> <out.json>"""
import json, sys

TYPE_EN = {"عطرية": "Scented", "زيوت": "Oils", "قوالب": "Molded", "سفر": "Travel", "موسمية": "Seasonal",
           "خارجية": "Outdoor", "توزيعات": "Favors", "أطفال": "Kids", "هدايا": "Gifts", "كلاسيك": "Classic", "اشتراك": "Subscription"}
SCENT_EN = {"عود": "Oud", "مسك": "Musk", "فانيليا": "Vanilla", "لافندر": "Lavender", "ياسمين": "Jasmine", "خشب": "Woody",
            "قهوة": "Coffee", "عنبر": "Amber", "ورد": "Rose", "حمضيات": "Citrus", "متنوع": "Assorted", "بدون رائحة": "Unscented"}
NOTE_EN = {"عود": "Oud", "عنبر": "Amber", "مسك": "Musk", "مسك أبيض": "White musk", "زنبق": "Lily", "خشب ناعم": "Soft woods",
           "فانيليا": "Vanilla", "كراميل": "Caramel", "تونكا": "Tonka bean", "لافندر": "Lavender", "مريمية": "Sage",
           "مسك خفيف": "Light musk", "ياسمين": "Jasmine", "زهر البرتقال": "Orange blossom", "صندل": "Sandalwood", "أرز": "Cedar",
           "قهوة": "Coffee", "هيل": "Cardamom", "فانيليا خفيفة": "Light vanilla", "باتشولي": "Patchouli", "لوز حلو": "Sweet almond",
           "ورد": "Rose", "ليتشي": "Lychee", "قطن": "Cotton", "حمضيات": "Citrus", "تمر": "Dates", "سترونيلا": "Citronella",
           "ليمون": "Lemon", "نعناع": "Mint", "حليب": "Milk", "شمع نقي": "Pure wax", "موسمي": "Seasonal", "متجدد": "Rotating",
           "": ""}
EN = {  # name, description
 1: ("Oud & Amber Candle", "Warm oud opens the scene while amber settles into the room. Made for the majlis and winter evenings."),
 2: ("White Musk Candle", "Pure, calm musk that fills the room with clean warmth, never overpowering."),
 3: ("Vanilla & Caramel Candle", "Sweet vanilla with a touch of caramel, the scent of a warm home late at night."),
 4: ("Lavender Candle", "Soothing lavender for the bedroom and for reading before sleep."),
 5: ("Jasmine Candle", "Fresh morning jasmine that opens the space gently."),
 6: ("Sandalwood Candle", "Deep, creamy sandalwood for your desk and quiet corners."),
 7: ("Coffee & Cardamom Candle", "Arabic coffee with cardamom, the scent of hospitality from the first moment."),
 8: ("Amber & Musk Candle", "Golden amber and warm musk that linger in the room for hours."),
 9: ("Massage Oil Candle", "A candle that melts into a warm oil for massage and unwinding after a long day."),
 10: ("Fragrance Oil for Diffusers", "Concentrated oil for electric diffusers. A few drops are enough."),
 11: ("Rose Mold Candle", "A rose sculpted in wax, a decor piece before it is a candle."),
 12: ("Geometric Pastel Molds", "Geometric shapes in pastel tones for your shelf and coffee table."),
 13: ("Bubble Candle", "A playful bubble cube for girls' rooms and light gifts."),
 14: ("Travel Candle", "A small metal tin to keep you company on trips and in hotels."),
 15: ("Ramadan Nights Lantern", "A wax lantern for Ramadan atmosphere and family evenings."),
 16: ("Outdoor Citronella", "For outdoor seating, with a fresh citrus scent."),
 17: ("Mini Favors", "Small candles for favors and events, sold individually."),
 18: ("Kids Safe Candles", "Cute shapes and gentle wax for children's rooms, with adult supervision."),
 19: ("DAI Black Box, Luxury Gift", "An oud and amber candle in a premium black box, ready to gift."),
 20: ("Three Scents Gift Set", "Three small candles in one box: oud, musk and jasmine."),
 21: ("Classic Pillar Candle", "An elegant pillar for dining tables and occasions."),
 22: ("Scent of the Month Subscription", "A new seasonally scented candle delivered to your door every month."),
}
EN_NAME_OVERRIDE = {}

src = json.load(open(sys.argv[1], encoding="utf-8"))
out = []
for p in src:
    n = lambda k: p["notes"].get(k, "")
    name_en, desc_en = EN[p["id"]]
    out.append({
        "id": p["id"], "slug": p["slug"], "type": p["type"], "scent": p["scent"],
        "price": p["price"],            # سعر السعودية بالريال، تجريبي
        "prices": {},                   # سعر مستقل لمصر بالجنيه عند توفره: {"EG": 1500}
        "burnHours": p["burnHours"], "image": p["image"], "featured": p["featured"],
        "published": True, "stock": None,   # None = بلا حد للمخزون
        "ar": {"name": p["name"], "description": p["description"], "notes": p["notes"]},
        "en": {"name": name_en, "description": desc_en,
               "type": TYPE_EN[p["type"]], "scent": SCENT_EN[p["scent"]],
               "notes": {k: NOTE_EN[n(k)] for k in ("top", "heart", "base")}},
    })
json.dump(out, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print("migrated", len(out))
