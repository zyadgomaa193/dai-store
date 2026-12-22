#!/usr/bin/env python3
"""يولّد مشاهد SVG للمنتجات الـ22 كصور مؤقتة أنيقة (زجاج، شمع، لهب متوهج) بشكل مناسب لكل نوع منتج.
هذه صور توضيحية وليست تصوير منتج حقيقي: استبدل كل ملف بصورة حقيقية (jpg/webp/png) بنفس الاسم
ثم غيّر الامتداد في حقل image داخل Data/products.json.
التشغيل: python3 tools/gen_product_art.py [مجلد الإخراج]"""
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "src/DaiStore.Api/wwwroot/assets/products")
CAT = json.load(open(os.path.join(ROOT, "src/DaiStore.Api/Data/products.json"), encoding="utf-8"))

# لوحات الألوان حسب الرائحة: خلفية داكنة/فاتحة، لون الشمع، لون الوهج
P = {
    "عود":      dict(bg=("#2B1810", "#5C3A22"), wax="#E8D2AE", glow="#E8A94E", acc="#C98A2D"),
    "مسك":      dict(bg=("#3A3029", "#7A6A58"), wax="#F4EEE4", glow="#F3C987", acc="#C9B79C"),
    "فانيليا":  dict(bg=("#4A3220", "#9A6B3F"), wax="#F6E3BC", glow="#F5BE6A", acc="#D79A4B"),
    "لافندر":   dict(bg=("#2E2A45", "#6B5E96"), wax="#D9CCF0", glow="#F1C27D", acc="#A593D6"),
    "ياسمين":   dict(bg=("#4A3B2C", "#B49A72"), wax="#FFF6E2", glow="#F7D08A", acc="#E2C58F"),
    "خشب":      dict(bg=("#33241A", "#7B5638"), wax="#D8BD96", glow="#E8A94E", acc="#A0703F"),
    "قهوة":     dict(bg=("#241812", "#56372A"), wax="#C9A27C", glow="#E8A94E", acc="#8A5A3B"),
    "عنبر":     dict(bg=("#3A2210", "#8A5A18"), wax="#EBC47A", glow="#FFC561", acc="#C98A2D"),
    "ورد":      dict(bg=("#4A2530", "#A8586B"), wax="#F5C9D2", glow="#F4C27A", acc="#D78A9B"),
    "حمضيات":   dict(bg=("#2B3A22", "#6E8F3C"), wax="#F3E7A4", glow="#F7D26E", acc="#B7C65A"),
    "متنوع":    dict(bg=("#2A1A12", "#6B4A2E"), wax="#EADBC0", glow="#E8A94E", acc="#C98A2D"),
    "بدون رائحة": dict(bg=("#30302E", "#8A8780"), wax="#F2EFE8", glow="#F3C987", acc="#BDB8AC"),
}


def defs(p):
    return f"""<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{p['bg'][0]}"/><stop offset="1" stop-color="{p['bg'][1]}"/></linearGradient>
<radialGradient id="halo" cx=".5" cy=".42" r=".55"><stop offset="0" stop-color="{p['glow']}" stop-opacity=".55"/><stop offset="1" stop-color="{p['glow']}" stop-opacity="0"/></radialGradient>
<linearGradient id="glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".30"/><stop offset=".25" stop-color="#fff" stop-opacity=".06"/><stop offset=".75" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-color="#fff" stop-opacity=".22"/></linearGradient>
<linearGradient id="wax" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="{p['wax']}"/><stop offset=".45" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="{p['wax']}"/></linearGradient>
<linearGradient id="flame" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FFF3D6"/><stop offset=".35" stop-color="{p['glow']}"/><stop offset="1" stop-color="{p['acc']}"/></linearGradient>
<linearGradient id="metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d8579"/><stop offset=".3" stop-color="#e9e2d4"/><stop offset=".7" stop-color="#b3aa9a"/><stop offset="1" stop-color="#6f685c"/></linearGradient>
<filter id="blur"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="soft"><feGaussianBlur stdDeviation="2"/></filter>
</defs>"""


def scene(p, body, title, dots=True):
    bokeh = "".join(
        f'<circle cx="{x}" cy="{y}" r="{r}" fill="{p["glow"]}" opacity="{o}" filter="url(#soft)"/>'
        for x, y, r, o in [(60, 90, 9, .18), (340, 130, 14, .12), (310, 60, 6, .2), (90, 200, 5, .16), (365, 260, 8, .12), (40, 300, 12, .1)]
    ) if dots else ""
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" role="img" aria-label="{title}">
{defs(p)}
<rect width="400" height="500" fill="url(#bg)"/><rect width="400" height="500" fill="url(#halo)"/>{bokeh}
<rect y="395" width="400" height="105" fill="#000" opacity=".22"/>
{body}
</svg>"""


def flame(cx, y, p, s=1.0):
    w, h = 15 * s, 40 * s
    return f"""<g>
<ellipse cx="{cx}" cy="{y - h * .35}" rx="{w * 3.2}" ry="{h * 1.25}" fill="{p['glow']}" opacity=".30" filter="url(#blur)"/>
<path d="M{cx} {y - h} C{cx + w * .9} {y - h * .55} {cx + w} {y - h * .3} {cx + w * .85} {y - h * .12} a{w * .85} {w * .85} 0 1 1 {-w * 1.7} 0 C{cx - w} {y - h * .3} {cx - w * .9} {y - h * .55} {cx} {y - h}Z" fill="url(#flame)"/>
<ellipse cx="{cx}" cy="{y - h * .1}" rx="{w * .32}" ry="{h * .22}" fill="#fff" opacity=".85"/>
<rect x="{cx - 1.3}" y="{y - 2}" width="2.6" height="{14 * s}" rx="1.2" fill="#2A1A12"/></g>"""


def shadow(cx, y, rx):
    return f'<ellipse cx="{cx}" cy="{y}" rx="{rx}" ry="{rx * .16}" fill="#000" opacity=".35" filter="url(#blur)"/>'


def jar(p, cx=200, top=215, w=150, h=170, label=True, lid=False):
    x = cx - w / 2
    inner = f"""{shadow(cx, top + h + 8, w * .75)}
{flame(cx, top + 4, p)}
<rect x="{x}" y="{top + 6}" width="{w}" height="{h}" rx="22" fill="#1d1109" opacity=".55"/>
<rect x="{x + 6}" y="{top + 38}" width="{w - 12}" height="{h - 38}" rx="16" fill="url(#wax)"/>
<ellipse cx="{cx}" cy="{top + 38}" rx="{(w - 12) / 2}" ry="8" fill="{p['wax']}"/>
<ellipse cx="{cx}" cy="{top + 38}" rx="{(w - 12) / 2 - 10}" ry="5" fill="#000" opacity=".12"/>
<rect x="{x}" y="{top + 6}" width="{w}" height="{h}" rx="22" fill="url(#glass)" stroke="#fff" stroke-opacity=".28"/>
<path d="M{x + 14} {top + 30} V{top + h - 26}" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round"/>"""
    if label:
        inner += f"""<g transform="translate({cx} {top + 105})"><circle r="30" fill="none" stroke="{p['acc']}" stroke-width="2.6"/>
<path d="M0 -17 c4.5 7 6.5 10 6.5 13.5 a6.5 6.5 0 1 1 -13 0 c0 -3.5 2 -6.5 6.5 -13.5Z" fill="none" stroke="{p['acc']}" stroke-width="2.4"/></g>"""
    return inner


def pillar(p, cx=200, top=170, w=96, h=215):
    x = cx - w / 2
    return f"""{shadow(cx, top + h + 8, w * 1.1)}{flame(cx, top, p)}
<rect x="{x}" y="{top}" width="{w}" height="{h}" rx="10" fill="url(#wax)"/>
<ellipse cx="{cx}" cy="{top}" rx="{w / 2}" ry="9" fill="{p['wax']}"/><ellipse cx="{cx}" cy="{top}" rx="{w / 2 - 12}" ry="5" fill="#000" opacity=".1"/>
<path d="M{x + 14} {top + 14} V{top + h - 16}" stroke="#fff" stroke-opacity=".45" stroke-width="5" stroke-linecap="round"/>"""


def rose(p, cx=200, cy=290):
    petals = ""
    for i, (r, n) in enumerate([(84, 8), (62, 7), (42, 6), (24, 5)]):
        for k in range(n):
            a = 360 / n * k + i * 17
            petals += f'<ellipse cx="{cx}" cy="{cy - r * .52}" rx="{r * .42}" ry="{r * .62}" fill="{p["wax"]}" stroke="{p["acc"]}" stroke-opacity=".55" stroke-width="1.6" transform="rotate({a} {cx} {cy})" opacity="{.82 + i * .06}"/>'
    return f"{shadow(cx, 392, 110)}{petals}<circle cx='{cx}' cy='{cy}' r='9' fill='{p['acc']}'/>{flame(cx, cy - 4, p, .8)}"


def geo(p):
    return f"""{shadow(200, 392, 150)}
<polygon points="110,390 190,390 150,250" fill="{p['wax']}"/><polygon points="150,250 190,390 205,360" fill="#000" opacity=".12"/>
<rect x="205" y="290" width="100" height="100" rx="6" fill="{p['acc']}"/><rect x="205" y="290" width="100" height="22" rx="6" fill="#fff" opacity=".25"/>
<circle cx="265" cy="260" r="52" fill="{p['wax']}"/><ellipse cx="248" cy="242" rx="16" ry="22" fill="#fff" opacity=".35"/>
{flame(150, 248, p, .7)}{flame(255, 206, p, .7)}"""


def bubble(p):
    bubs = ""
    for r in range(3):
        for c in range(3):
            bubs += f'<circle cx="{140 + c * 60}" cy="{270 + r * 56}" r="29" fill="{p["wax"]}" stroke="{p["acc"]}" stroke-opacity=".6" stroke-width="1.6"/><ellipse cx="{131 + c * 60}" cy="{260 + r * 56}" rx="8" ry="11" fill="#fff" opacity=".45"/>'
    return f"{shadow(200, 394, 130)}<rect x='106' y='238' width='188' height='168' rx='18' fill='{p['acc']}' opacity='.4'/>{bubs}{flame(200, 240, p, .8)}"


def tin(p):
    return f"""{shadow(190, 392, 120)}{flame(190, 300, p, .9)}
<rect x="105" y="305" width="170" height="86" rx="14" fill="url(#metal)"/><ellipse cx="190" cy="305" rx="85" ry="14" fill="{p['wax']}"/><ellipse cx="190" cy="305" rx="72" ry="9" fill="#000" opacity=".12"/>
<rect x="105" y="340" width="170" height="14" fill="{p['acc']}" opacity=".7"/>
<ellipse cx="318" cy="378" rx="58" ry="12" fill="url(#metal)"/><rect x="260" y="360" width="116" height="18" fill="url(#metal)"/><ellipse cx="318" cy="360" rx="58" ry="12" fill="#e9e2d4"/>"""


def lantern(p):
    return f"""{shadow(200, 394, 110)}
<path d="M200 90 v38" stroke="{p['acc']}" stroke-width="4"/><circle cx="200" cy="86" r="9" fill="none" stroke="{p['acc']}" stroke-width="4"/>
<path d="M150 150 Q200 118 250 150 L262 170 H138Z" fill="{p['acc']}"/><rect x="132" y="170" width="136" height="12" rx="6" fill="{p['acc']}"/>
<rect x="144" y="182" width="112" height="190" fill="{p['glow']}" opacity=".18"/>
<rect x="144" y="182" width="112" height="190" fill="url(#glass)" stroke="{p['acc']}" stroke-width="3"/>
<path d="M200 182 V372 M172 182 V372 M228 182 V372" stroke="{p['acc']}" stroke-width="2" opacity=".7"/>
<rect x="150" y="318" width="100" height="54" rx="6" fill="url(#wax)"/>{flame(200, 318, p, 1.1)}
<rect x="126" y="372" width="148" height="16" rx="8" fill="{p['acc']}"/>"""


def outdoor(p):
    return f"""{shadow(200, 394, 120)}{flame(200, 258, p)}
<path d="M120 272 H280 L262 392 H138Z" fill="#B5683A"/><path d="M120 272 H280 L276 300 H124Z" fill="#CF8454"/>
<ellipse cx="200" cy="272" rx="80" ry="12" fill="{p['wax']}"/><ellipse cx="200" cy="272" rx="66" ry="8" fill="#000" opacity=".12"/>
<path d="M150 345 q50 20 100 0" stroke="#8d4a24" stroke-width="3" fill="none" opacity=".6"/>
<g fill="{p['acc']}" opacity=".85"><path d="M78 380 q-6 -50 14 -78 q14 40 -14 78Z"/><path d="M322 380 q8 -56 -12 -90 q-16 44 12 90Z"/></g>"""


def favors(p):
    cs = ""
    for i, x in enumerate([90, 145, 200, 255, 310]):
        h = 62 + (i % 2) * 14
        cs += f'{flame(x, 395 - h, p, .45)}<rect x="{x - 20}" y="{395 - h}" width="40" height="{h}" rx="9" fill="url(#wax)"/><ellipse cx="{x}" cy="{395 - h}" rx="20" ry="4" fill="{p["wax"]}"/><rect x="{x - 20}" y="{395 - h * .5}" width="40" height="8" fill="{p["acc"]}" opacity=".7"/>'
    return f"{shadow(200, 398, 150)}{cs}"


def kids(p):
    def bear(cx, cy, c):
        return f"""<circle cx="{cx - 34}" cy="{cy - 36}" r="16" fill="{c}"/><circle cx="{cx + 34}" cy="{cy - 36}" r="16" fill="{c}"/>
<circle cx="{cx}" cy="{cy}" r="52" fill="{c}"/><ellipse cx="{cx - 14}" cy="{cy - 20}" rx="9" ry="13" fill="#fff" opacity=".35"/>
<circle cx="{cx - 17}" cy="{cy - 4}" r="4.5" fill="#2A1A12"/><circle cx="{cx + 17}" cy="{cy - 4}" r="4.5" fill="#2A1A12"/>
<ellipse cx="{cx}" cy="{cy + 14}" rx="12" ry="9" fill="#fff" opacity=".6"/><circle cx="{cx}" cy="{cy + 10}" r="4" fill="#2A1A12"/>"""
    return f"{shadow(200, 394, 140)}{bear(130, 330, '#F7C6D0')}{bear(272, 340, '#BFE3D0')}{flame(130, 286, p, .6)}{flame(272, 296, p, .6)}"


def blackbox(p):
    return f"""{shadow(200, 398, 150)}
<rect x="80" y="320" width="240" height="78" rx="8" fill="#0f0a07"/><rect x="80" y="320" width="240" height="78" rx="8" fill="url(#glass)" opacity=".4"/>
<rect x="74" y="300" width="252" height="30" rx="6" fill="#1a110c"/><rect x="74" y="300" width="252" height="5" fill="{p['acc']}"/>
{jar(p, 200, 180, 110, 125, label=False)}
<circle cx="200" cy="360" r="18" fill="none" stroke="{p['acc']}" stroke-width="2.4"/>
<path d="M200 349 c3 5 4.5 7 4.5 9.5 a4.5 4.5 0 1 1 -9 0 c0 -2.5 1.5 -4.5 4.5 -9.5Z" fill="none" stroke="{p['acc']}" stroke-width="2"/>"""


def gift_set(p):
    cols = ["#C98A2D", "#E8D9BE", "#B7A3DB"]
    out = f"{shadow(200, 394, 160)}"
    for i, x in enumerate([100, 200, 300]):
        pp = dict(p, wax=["#E8D2AE", "#F4EEE4", "#FFF6E2"][i], acc=cols[i])
        out += jar(pp, x, 255 + (i == 1) * -20, 92, 110, label=False)
    return out + f'<rect x="60" y="360" width="280" height="14" rx="7" fill="{p["acc"]}"/>'


def subscription(p):
    return f"""{shadow(200, 398, 150)}
<rect x="90" y="270" width="220" height="125" rx="10" fill="#E8D9BE"/><rect x="90" y="270" width="220" height="30" rx="8" fill="{p['acc']}"/>
<rect x="190" y="270" width="20" height="125" fill="#2A1A12" opacity=".85"/>
<path d="M200 270 c-34 -40 -66 -10 -40 6 M200 270 c34 -40 66 -10 40 6" fill="none" stroke="#2A1A12" stroke-width="9" stroke-linecap="round" opacity=".85"/>
{jar(p, 150, 120, 80, 92, label=False)}
<g transform="translate(300 150)"><rect x="-40" y="-40" width="80" height="80" rx="14" fill="#FBF7EE"/><rect x="-40" y="-40" width="80" height="22" rx="14" fill="{p['acc']}"/>
<text x="0" y="22" font-family="serif" font-size="34" font-weight="700" fill="#2A1A12" text-anchor="middle">12</text></g>"""


def oil_dish(p):  # شمعة زيت التدليك: وعاء واسع مع قطرة
    return f"""{shadow(200, 392, 130)}{flame(200, 318, p, .9)}
<path d="M95 330 H305 L288 392 H112Z" fill="#3a2a20"/><ellipse cx="200" cy="330" rx="105" ry="16" fill="{p['wax']}"/><ellipse cx="200" cy="330" rx="90" ry="11" fill="{p['acc']}" opacity=".45"/>
<path d="M312 232 c16 26 24 38 24 52 a24 24 0 1 1 -48 0 c0 -14 8 -26 24 -52Z" fill="{p['glow']}" opacity=".9"/><ellipse cx="303" cy="282" rx="6" ry="10" fill="#fff" opacity=".5"/>"""


def dropper(p):  # زيت عطري
    return f"""{shadow(200, 392, 90)}
<rect x="145" y="262" width="110" height="130" rx="22" fill="{p['acc']}" opacity=".85"/><rect x="145" y="262" width="110" height="130" rx="22" fill="url(#glass)"/>
<rect x="158" y="318" width="84" height="66" rx="12" fill="{p['glow']}" opacity=".55"/>
<rect x="178" y="236" width="44" height="30" rx="6" fill="#2A1A12"/><path d="M188 236 V196 q12 -22 24 0 V236Z" fill="#1d1109"/>
<circle cx="200" cy="196" r="22" fill="#2A1A12"/><path d="M168 292 V372" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round"/>
<g transform="translate(200 345)"><circle r="20" fill="none" stroke="#FBF7EE" stroke-width="2.2"/><path d="M0 -11 c3 5 4.5 7 4.5 9.5 a4.5 4.5 0 1 1 -9 0 c0 -2.5 1.5 -4.5 4.5 -9.5Z" fill="none" stroke="#FBF7EE" stroke-width="2"/></g>"""


BUILDERS = {
    9: oil_dish, 10: dropper, 11: rose, 12: geo, 13: bubble, 14: tin, 15: lantern, 16: outdoor, 17: favors,
    18: kids, 19: blackbox, 20: gift_set, 21: pillar, 22: subscription,
}

os.makedirs(OUT, exist_ok=True)
for prod in CAT:
    p = P[prod["scent"]]
    fn = BUILDERS.get(prod["id"])
    body = fn(p) if fn else jar(p)
    name = prod["ar"]["name"]
    # اسم الملف مأخوذ من حقل image كما هو، فلا تنكسر الروابط
    path = os.path.join(OUT, os.path.basename(prod["image"]))
    open(path, "w", encoding="utf-8").write(scene(p, body, name))
print(f"تم توليد {len(CAT)} صورة في {OUT}")
