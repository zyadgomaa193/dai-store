// اختبار الواجهة داخل DOM حقيقي (jsdom) فوق خادم C# الحقيقي: يشغّل app.js نفسه ويتنقل ويشتري.
// الاستخدام: BASE=http://127.0.0.1:5055 SCENARIO=ar|en|legacy|notfound node frontend_test.mjs
import { JSDOM, VirtualConsole } from 'jsdom';

const BASE = process.env.BASE, SCENARIO = process.env.SCENARIO || 'ar';
let passed = 0, failed = 0;
const check = (name, cond, extra = '') => { cond ? (passed++, console.log('  ok  ', name)) : (failed++, console.log('  FAIL', name, extra)); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function waitFor(fn, ms = 5000, label = '') {
  const t = Date.now();
  while (Date.now() - t < ms) { try { const v = fn(); if (v) return v; } catch { /* انتظر */ } await sleep(40); }
  throw new Error('timeout waiting for ' + label);
}

const start = { ar: '/', en: '/en/shop', legacy: '/#/product/musk', notfound: '/zzz-nope' }[SCENARIO];
const cookie = SCENARIO === 'en' ? 'dai-market=EG' : '';
const pageErrors = [];
const html = await (await fetch(BASE + start.split('#')[0], { headers: cookie ? { Cookie: cookie } : {} })).text();
const vc = new VirtualConsole();
vc.on('jsdomError', e => { if (!/Not implemented/.test(e.message)) pageErrors.push(e.message); });
vc.on('error', m => pageErrors.push(String(m)));
const dom = new JSDOM(html, { url: BASE + start, pretendToBeVisual: true, virtualConsole: vc });
const w = dom.window;

// ---- مرافق المتصفح التي لا يوفرها jsdom ----
w.scrollTo = () => {};
w.matchMedia = q => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} });
w.IntersectionObserver = class { constructor(cb) { this.cb = cb; } observe(el) { this.cb([{ isIntersecting: true, target: el }]); } unobserve() {} disconnect() {} };
w.HTMLElement.prototype.focus = function () { w.__focused = this; };
w.addEventListener('error', e => pageErrors.push(e.message));
w.addEventListener('unhandledrejection', e => pageErrors.push('rejection: ' + e.reason));
if (cookie) w.document.cookie = cookie;
for (const k of ['window', 'document', 'location', 'history', 'localStorage', 'sessionStorage', 'navigator', 'matchMedia', 'IntersectionObserver',
  'requestAnimationFrame', 'cancelAnimationFrame', 'addEventListener', 'removeEventListener', 'HTMLElement', 'URLSearchParams', 'getComputedStyle'])
  Object.defineProperty(globalThis, k, { value: typeof w[k] === 'function' && !/^[A-Z]/.test(k) ? w[k].bind(w) : w[k], configurable: true, writable: true });
globalThis.devicePixelRatio = 1;
const nodeFetch = globalThis.fetch;
globalThis.fetch = (u, o) => nodeFetch(new URL(u, BASE), o);

await import('../src/DaiStore.Api/wwwroot/js/app.js');
const $ = s => w.document.querySelector(s), $$ = s => [...w.document.querySelectorAll(s)];
const text = s => ($(s)?.textContent || '').replace(/\s+/g, ' ').trim();
const go = async (path, ready) => { w.document.querySelector(`a[href="${path}"]`)?.click() ?? (w.history.pushState({}, '', path), w.dispatchEvent(new w.PopStateEvent('popstate'))); await waitFor(ready, 5000, path); };

if (SCENARIO === 'ar') {
  console.log('== الرئيسية (عربي، السعودية)');
  await waitFor(() => $$('.card').length >= 6, 5000, 'home cards');
  check('dir=rtl و lang=ar', w.document.documentElement.dir === 'rtl' && w.document.documentElement.lang === 'ar');
  check('h1 الهيرو', text('.hero h1') === 'ضي');
  check('6 منتجات مميزة + تنبيه الأسعار التجريبية', $$('.card[data-x], article.card').length >= 6 && !!$('.banner'));
  check('فئة js مفعّلة', w.document.documentElement.classList.contains('js'));
  check('قائمة الأسواق في الهيدر', $$('#market-select option').length === 2);
  check('رابط اللغة يشير لـ /en', $('#lang-link').getAttribute('href') === '/en');
  check('الصور بمسار مطلق', $('.card img').getAttribute('src').startsWith('/assets/'));

  console.log('== السلة');
  $('[data-add]').click();
  await waitFor(() => $('#cart-drawer.open .drawer-item'), 5000, 'drawer item');
  check('عدّاد السلة = 1', text('#cart-count') === '١' || text('#cart-count') === '1');
  check('الدرج يعرض الشحن 25 من الخادم', /٢٥|25/.test(text('.drawer-foot')) , text('.drawer-foot'));
  check('الدرج dialog وغير inert', $('#cart-drawer').getAttribute('role') === 'dialog' && !$('#cart-drawer').inert);
  $('[data-inc]').click(); await waitFor(() => /٢|2/.test(text('.drawer-item .qty span')), 4000, 'qty 2');
  check('زيادة الكمية', true);
  w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }));
  check('Escape يغلق الدرج ويعطّله', !$('#cart-drawer').classList.contains('open') && $('#cart-drawer').inert === true);

  console.log('== المتجر والفلاتر');
  await go('/shop', () => $$('#results .card').length === 22);
  check('22 منتجاً في المتجر', $$('#results .card').length === 22);
  $$('[data-type]').find(c => c.dataset.type === 'هدايا').click();
  check('فلتر النوع هدايا (منتجان)', $$('#results .card').length === 2 && w.location.search.includes('type='), w.location.search);
  $$('[data-type]')[0].click();
  const s = $('#search'); s.value = 'عُود'; s.dispatchEvent(new w.Event('input'));
  await waitFor(() => $$('#results .card').length < 22 && $$('#results .card').length >= 3, 3000, 'search');
  check('بحث عربي يتجاهل التشكيل', true, $$('#results .card').length);
  check('الرابط يحفظ البحث', w.location.search.includes('q='));
  s.value = 'xyzzy'; s.dispatchEvent(new w.Event('input'));
  await waitFor(() => $('#clear'), 3000, 'empty state');
  check('حالة عدم وجود نتائج + زر مسح', !!$('#clear'));

  console.log('== صفحة المنتج');
  await go('/product/oud-amber', () => $('h1.ptitle'));
  check('عنوان المنتج', text('h1.ptitle') === 'شمعة عود وعنبر');
  check('document.title محدّث', w.document.title.startsWith('شمعة عود وعنبر'));
  check('منتجات مقترحة', $$('.grid .card').length === 4);
  check('ملاحظات الرائحة الثلاث', $$('.notes div').length === 3);
  $('#inc').click(); $('#inc').click(); $('#add').click();
  await waitFor(() => cart().length, 2000, 'cart');
  function cart() { return JSON.parse(w.localStorage.getItem('dai-cart-v1') || '[]'); }
  const q = cart().find(i => i.productId === 1)?.quantity;
  check('الإضافة بالكمية 3 فوق الموجود (2 + 3 = 5)', q === 5, q);
  w.document.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape' }));

  console.log('== إتمام الطلب');
  await go('/checkout', () => $('#checkout-form'));
  check('ملخص الطلب بإجمالي من الخادم', $$('.summary .line').length >= 3 && !!$('.vat-note'));
  $('#checkout-form').dispatchEvent(new w.Event('submit', { cancelable: true }));
  check('التحقق يعلّم الحقول الخمسة', $$('.field.invalid').length === 4 && $('#phone').getAttribute('aria-invalid') === 'true', $$('.field.invalid').length);
  check('رسالة الخطأ العامة + نقل التركيز للأول', text('#form-error').length > 5 && w.__focused === $('#customerName'));
  const fill = (id, v) => { $('#' + id).value = v; };
  fill('customerName', 'زياد محمد'); fill('phone', '٠٥٠١٢٣٤٥٦٧'); fill('city', 'الرياض'); fill('address', 'حي الملقا شارع 5 مبنى 12');
  $('#checkout-form').dispatchEvent(new w.Event('submit', { cancelable: true }));
  await waitFor(() => w.location.pathname.startsWith('/order/DAI-'), 6000, 'order redirect');
  check('انتقل لصفحة الطلب', /^\/order\/DAI-\d{6}-[A-Z2-9]{6}$/.test(w.location.pathname), w.location.pathname);
  await waitFor(() => $('.success .summary'), 5000, 'order details');
  check('عرض الطلب بالتتبع: الحالة والدفع', text('.success').includes('تم استلام الطلب') && text('.success').includes('الدفع عند'), text('.success'));
  check('السلة فرغت بعد الطلب', cart().length === 0);
  check('رمز التتبع محفوظ محلياً فقط', Object.keys(JSON.parse(w.localStorage.getItem('dai-orders'))).length === 1);
  check('لا بيانات شخصية في صفحة الطلب', !text('.success').includes('0501234567') && !text('.success').includes('الملقا'));

  console.log('== السياسات والمجموعات والصفحات الأخرى');
  await go('/policies/shipping', () => $('.prose .policy-card'));
  check('الشحن يعرض السوقين من الإعدادات', $$('.policy-card').length === 2 && text('.prose').includes('مسودة'));
  await go('/collections', () => $$('.collection').length === 4);
  check('4 مجموعات تربط بفلتر المتجر', $('.collection').getAttribute('href').includes('/shop?type='));
  await go('/story', () => $('.prose'));
  await go('/contact', () => $('.contact-rows'));
  check('التواصل بلا بيانات مختلقة', text('.contact-rows').includes('قريباً'));
  await go('/nope-page', () => text('#app').includes('غير موجودة'));
  check('صفحة 404 داخل التطبيق', true);
  w.history.back(); await sleep(200);
}

if (SCENARIO === 'en') {
  console.log('== الإنجليزية + سوق مصر');
  await waitFor(() => $$('#results .card').length === 22, 5000, 'shop');
  check('dir=ltr و lang=en', w.document.documentElement.dir === 'ltr' && w.document.documentElement.lang === 'en');
  check('الواجهة إنجليزية', text('.section-head h1').includes('DAI shop') && /Add to cart/.test(text('.card .btn')));
  check('الأسعار بالجنيه', /EGP/.test(text('.card .price')), text('.card .price'));
  check('رابط اللغة يشير للعربية', $('#lang-link').getAttribute('href') === '/shop');
  check('أسماء المنتجات إنجليزية', text('.card h3') === 'Oud & Amber Candle', text('.card h3'));
  $('[data-add]').click();
  await waitFor(() => $('#cart-drawer.open .drawer-foot a#go-checkout'), 5000, 'drawer');
  check('مصر: 1,615 EGP يتجاوز حد الشحن المجاني 1,500', /Free/.test(text('.drawer-foot')) && /1,615/.test(text('.drawer-foot')), text('.drawer-foot'));
  $('#go-checkout').click();
  await waitFor(() => $('#checkout-form'), 5000, 'checkout');
  check('مسار الدفع بالإنجليزية /en/checkout', w.location.pathname === '/en/checkout');
  const fill = (id, v) => { $('#' + id).value = v; };
  fill('customerName', 'Ziad Mohamed'); fill('phone', '01012345678'); fill('city', 'Giza'); fill('address', 'Mohandeseen, 10 Street'); fill('email', 'z@example.com');
  $('#checkout-form').dispatchEvent(new w.Event('submit', { cancelable: true }));
  await waitFor(() => w.location.pathname.startsWith('/en/order/DAI-'), 6000, 'order');
  await waitFor(() => $('.success .summary'), 5000, 'details');
  check('صفحة الطلب بالإنجليزية وبالجنيه', /Order received/.test(text('.success')) && /EGP/.test(text('.success')), text('.success'));
  $$('a').find(a => a.getAttribute('href') === '/en/policies/shipping');
}

if (SCENARIO === 'legacy') {
  console.log('== رابط قديم #/product/musk');
  await waitFor(() => $('h1.ptitle'), 5000, 'product');
  check('تحويل الـ hash إلى مسار نظيف', w.location.pathname === '/product/musk' && w.location.hash === '', w.location.href);
  check('عرض المنتج الصحيح', text('h1.ptitle') === 'شمعة المسك الأبيض');
}

if (SCENARIO === 'notfound') {
  await waitFor(() => text('#app').includes('غير موجودة'), 5000, '404');
  check('404 من الخادم ثم من الواجهة', text('#app').includes('غير موجودة'));
}

check('لا أخطاء JavaScript أثناء التشغيل', pageErrors.length === 0, pageErrors.join(' | '));
console.log(`\n${SCENARIO}: نجح ${passed} · فشل ${failed}`);
process.exit(failed ? 1 : 0);
