#!/usr/bin/env python3
"""يبني نسخة ثابتة في docs/ للنشر على GitHub Pages من نفس wwwroot."""
import json, pathlib, shutil
root = pathlib.Path(__file__).resolve().parent.parent
src = root / 'src/DaiStore.Api/wwwroot'
docs = root / 'docs'
if docs.exists(): shutil.rmtree(docs)
shutil.copytree(src, docs, ignore=shutil.ignore_patterns('fonts', 'admin.html'))
(docs / 'js/admin.js').unlink(missing_ok=True)
boot = {
  "lang": "ar", "market": "SA",
  "markets": [
    {"code":"SA","currency":"SAR","locale":"ar-SA","name":"السعودية","nameEn":"Saudi Arabia","vatRate":0.15,"shippingFee":25,"freeShippingFrom":200,"paymentMethods":["cod"]},
    {"code":"EG","currency":"EGP","locale":"ar-EG","name":"مصر","nameEn":"Egypt","vatRate":0.14,"shippingFee":60,"freeShippingFrom":1500,"paymentMethods":["cod"]}
  ],
  "store": {"name":"ضي DAI","nameEn":"DAI Home Candles"},
  "pricesAreExperimental": True, "policiesApproved": False,
  "contact": {"email":"","phone":"","whatsapp":""}
}
html = (docs / 'index.html').read_text()
html = html.replace('{{LANG}}','ar').replace('{{DIR}}','rtl').replace('{{SKIP}}','تخطَّ إلى المحتوى')
html = html.replace('<!--SEO_HEAD-->', '<title>ضي DAI | شموع منزلية فاخرة</title><meta name="description" content="شموع ضي المنزلية الفاخرة للسعودية ومصر. الأسعار تجريبية للتصور."><meta name="robots" content="noindex,nofollow">'
  f'<script type="application/json" id="boot">{json.dumps(boot, ensure_ascii=False)}</script>')
html = html.replace('<!--PRERENDER-->', '<noscript><p>فضلاً فعّل JavaScript لاستخدام المتجر.</p></noscript>')
# مسارات نسبية حتى تعمل تحت /اسم-الريبو/ على GitHub Pages، وخطوط النظام بدل ملفات الخط الثنائية
html = html.replace('href="/','href="/dai-store/').replace('src="/','src="/dai-store/')
html = '\n'.join(l for l in html.splitlines() if 'fonts.css' not in l and 'preload' not in l)
(docs / 'index.html').write_text(html)
shutil.copy(docs / 'index.html', docs / '404.html')
(docs / '.nojekyll').write_text('')
print('docs built:', sum(1 for _ in docs.rglob('*') if _.is_file()), 'files')
