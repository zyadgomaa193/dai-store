// صفحات الموقع: الرئيسية، المتجر، المنتج، المجموعات، الحكاية، التواصل، السياسات، الدفع، الطلب، 404
import { getProducts, quoteCart, createOrder, trackOrder, ApiError } from './api.js?v=32';
import { cart, toast } from './cart.js?v=31';
import { productCard, bindAddButtons, imgSrc } from './components.js?v=32';
import { logoMark } from './logo.js?v=31';
import { startEmbers, initReveal, heroParallax, initParallax, initCounters } from './animations.js?v=32';
import { t, te, isEn } from './i18n.js?v=31';
import { boot, market, money } from './settings.js?v=31';
import { esc, $, $$, norm, debounce, uuid, store } from './util.js?v=31';
import { href, navigate, parse } from './router.js?v=31';
import { REAL } from './real-images.js?v=1';

const app = () => document.getElementById('app');
let navId = 0;
/** يزيد عند كل تنقل: أي صفحة بطيئة تتحقق منه قبل الكتابة حتى لا تطغى على صفحة أحدث */
export const beginNav = () => ++navId;
const alive = id => id === navId;
const storeName = () => (isEn() ? boot.store.nameEn : boot.store.name) || 'DAI';

/** يحدّث عنوان الصفحة ووصفها وcanonical عند التنقل داخل التطبيق (الخادم يرسمها أصلاً عند التحميل المباشر) */
export function setMeta(title, description = '') {
  document.title = title ? `${title} | ${storeName()}` : storeName();
  let d = document.head.querySelector('meta[name="description"]');
  if (description) {
    if (!d) { d = document.createElement('meta'); d.name = 'description'; document.head.appendChild(d); }
    d.content = description;
  } else d?.remove();
  let c = document.head.querySelector('link[rel="canonical"]');
  if (!c) { c = document.createElement('link'); c.rel = 'canonical'; document.head.appendChild(c); }
  c.href = location.origin + location.pathname;
}

const section = (inner, cls = '') => `<section class="section ${cls}"><div class="wrap">${inner}</div></section>`;

function errorView(id, retry) {
  if (!alive(id)) return;
  app().innerHTML = section(`<div class="center"><p role="alert">${te('common.loadError')}</p>
    <p style="margin-top:14px"><button type="button" class="btn" id="retry">${te('common.retry')}</button></p></div>`);
  $('#retry').onclick = retry;
}

// ---------- الرئيسية ----------
export async function homePage() {
  const id = navId;
  const { BANNERS } = await import('./banners.js?v=31');
  let products;
  try { products = await getProducts(); } catch { return errorView(id, homePage); }
  if (!alive(id)) return;
  setMeta('', t('hero.text'));
  const featured = products.filter(p => p.featured);
  const byType = k => products.filter(p => p.typeKey === k);
  const mainTypes = ['عطرية', 'زيوت', 'قوالب', 'هدايا'];
  const rest = products.filter(p => !mainTypes.includes(p.typeKey));
  const HOME_SECTIONS = [
    ['عطرية', 'col.scented', 'home.scentedD', 'scented'],
    ['زيوت', 'col.oils', 'home.oilsD', 'oils'],
    ['قوالب', 'col.molds', 'home.moldsD', 'molds'],
    ['هدايا', 'col.gifts', 'home.giftsD', 'gifts']
  ];
  const bannerSection = (title, desc, img, list, shopHref, cta = 'home.shopSection') => section(`
    <a class="cat-banner reveal" href="${shopHref}">
      <img src="${esc(imgSrc(img))}" alt="" loading="lazy">
      <span class="cat-banner-text"><h2>${esc(title)}</h2><p>${esc(desc)}</p>
      <span class="cat-banner-cta">${te(cta)}</span></span></a>
    <div class="grid cat-grid">${list.map(productCard).join('')}</div>`, 'cat-section');
  const sectionsHtml = HOME_SECTIONS.map(([k, tk, dk, slug]) => {
    const list = byType(k); if (!list.length) return '';
    return bannerSection(t(tk), t(dk), BANNERS[slug], list, `${href('shop')}?type=${encodeURIComponent(k)}`);
  }).join('') + (rest.length ? bannerSection(t('home.more'), t('home.moreD'),
    BANNERS.more, rest, href('shop'), 'home.shopAll') : '');
  const pick = (slug, i) => products.find(p => p.slug === slug) || products[i % products.length];
  const sandal = pick('sandalwood', 5), musk = pick('musk', 1);
  const gift = pick('gift-set', 3), amberMusk = pick('amber-musk', 4);
  const en = isEn();
  app().innerHTML = `
  <section class="hero hero-v2">
    <div class="breath"></div><canvas id="embers" aria-hidden="true"></canvas>
    <div class="wrap hero-v2-grid">
      <a class="hero-arch cutout-arch" href="${href('product/' + sandal.slug)}" data-speed="-0.06">
        <img src="${REAL.candle}" alt="${esc(sandal.name)}" fetchpriority="high">
        <span class="hero-badge"><b><span class="num" data-to="${products.length}">0</span></b><small>${en ? 'chosen products' : 'منتجاً مختاراً'}</small></span>
      </a>
      <div class="hero-center">
        ${logoMark('logo-big float-slow')}
        <p class="kicker">${en ? 'Where light resides' : 'حيث يسكن الضي'}</p>
        <h1><span class="v2-line"><span>${en ? 'Celebrate with' : 'احتفل مع كل'}</span></span><span class="v2-line d1"><span>${en ? 'every glow' : 'وهج'}</span></span></h1>
        <p class="latin">DAI · HOME CANDLES • LUXURY</p>
        <p>${te('hero.text')}</p>
        <div class="cta"><a class="cta-round" href="${href('shop')}">${en ? 'Discover<br>the scent' : 'اكتشف<br>العطر'}</a></div>
        <p class="hero-alt"><a href="${href('collections')}">${te('hero.collections')}</a></p>
      </div>
      <div class="hero-side">
        <div class="count-wrap"><div class="count"><span dir="ltr"><span class="num" data-to="${products.length}">0</span></span></div><small>${en ? 'scents and products' : 'رائحة ومنتج'}</small></div>
        <a class="hero-pill float-slow" href="${href('product/' + sandal.slug)}">
          <span class="ph cutout-ph"><img src="${REAL.box}" alt="${en ? 'DAI candle box' : 'علبة شمعة ضي'}"></span>
          <h3>${en ? 'Candles made for your home' : 'شموع صديقة لبيتك'}</h3><small>${en ? 'Our chosen collection' : 'مجموعتنا المختارة'}</small>
        </a>
      </div>
    </div>
  </section>
  <div class="marquee" aria-hidden="true"><span class="track">${esc(t('marquee')).repeat(8)}</span></div>
  <section class="section mood-v2"><div class="wrap mood-grid">
    <div><h2 class="reveal"><span class="v2-line"><span>${en ? 'Set your mood' : 'اصنع مزاجك'}</span></span><span class="v2-line d1"><span>${en ? 'with one glow' : 'بوهجٍ واحد'}</span></span></h2>
    <p class="mini reveal">${en ? 'Light your favourite corner with a scent that suits your moment.' : 'نوّر ركنك المفضل برائحة تليق بلحظتك، واجعل البيت يحكي عنك قبل ما تتكلم.'}</p></div>
    <a class="candle-wrap cutout-wrap reveal" href="${href('product/' + sandal.slug)}" data-speed="0.05"><span class="flame-glow" aria-hidden="true"></span><img src="${REAL.candle}" alt="${esc(sandal.name)}" loading="lazy"></a>
    <div><a class="circle-img cutout-circle reveal" href="${href('product/' + gift.slug)}" data-speed="-0.04"><img src="${REAL.bag}" alt="${en ? 'DAI gift bag' : 'شنطة هدايا ضي'}" loading="lazy"></a>
    <p class="mini reveal">${en ? 'Ready to gift, wrapped for the occasion and the one you love.' : 'هدايا جاهزة للإهداء، بتغليف يليق بالمناسبة وبمن تحب.'}</p></div>
  </div></section>
  <section class="section elegance-v2"><div class="wrap center">
    <p class="kicker reveal">${en ? 'From the DAI collection' : 'من مجموعة ضي'}</p>
    <h2 class="reveal"><span class="v2-line"><span>${en ? 'Elegance in' : 'أناقة في'}</span></span><span class="v2-line d1"><span>${en ? 'every' : 'كل'} <span class="chip-img cutout-chip"><img src="${REAL.box}" alt="" loading="lazy"></span> ${en ? 'glow' : 'وهج'}</span></span></h2>
  </div></section>
  ${section(`<div class="section-head reveal"><h2>${te('home.featured')}</h2><p>${te('home.featuredSub')}</p></div>
    <div class="grid">${featured.map(productCard).join('')}</div>`)}
  ${sectionsHtml}
  ${section(`<div class="section-head reveal"><h2>${te('home.why')}</h2></div>
    <div class="usp-grid">${[1, 2, 3].map(n => `<article class="usp-card reveal"><span class="usp-icon">${['<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M12 3c1.8 2.2 3 3.9 3 5.6a3 3 0 1 1-6 0C9 6.9 10.2 5.2 12 3Z"/><path d="M5 21h14M7 21v-4.5A1.5 1.5 0 0 1 8.5 15h7A1.5 1.5 0 0 1 17 16.5V21"/></svg>','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M7 20c-2-2.5 2-4 0-6.5S5 9 7 6.5M12 20c-2-2.5 2-4 0-6.5S10 9 12 6.5M17 20c-2-2.5 2-4 0-6.5S15 9 17 6.5"/></svg>','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="10" rx="1.5"/><path d="M12 10v10M3 10h18M12 10c-4 0-5-1.6-5-3.2C7 5 8.6 4 10 4.6c1.7.7 2 3 2 5.4Zm0 0c4 0 5-1.6 5-3.2C17 5 15.4 4 14 4.6c-1.7.7-2 3-2 5.4Z"/></svg>'][n - 1]}</span><h3>${te('home.why' + n + 't')}</h3><p>${te('home.why' + n + 'd')}</p></article>`).join('')}</div>`, 'dark why-dai')}`;
  startEmbers($('#embers'));
  requestAnimationFrame(() => $('.hero-v2')?.classList.add('in'));
  initParallax(app());
  initCounters(app());
  bindAddButtons(app(), products);
  initReveal(app());
}

// ---------- المتجر مع فلاتر محفوظة في الرابط ----------
export async function shopPage() {
  const id = navId;
  let products;
  try { products = await getProducts(); } catch { return errorView(id, shopPage); }
  if (!alive(id)) return;
  setMeta(t('shop.title'), '');
  const types = [...new Map(products.map(p => [p.typeKey, p.type]))];
  const scents = [...new Map(products.map(p => [p.scentKey, p.scent]))];
  const params = new URLSearchParams(location.search);
  const state = {
    type: types.some(([k]) => k === params.get('type')) ? params.get('type') : '',
    scent: scents.some(([k]) => k === params.get('scent')) ? params.get('scent') : '',
    sort: ['price-asc', 'price-desc', 'name'].includes(params.get('sort')) ? params.get('sort') : '',
    search: (params.get('q') || '').slice(0, 60)
  };
  app().innerHTML = section(`
    <div class="section-head"><h1 class="h2">${te('shop.title')}</h1><p id="count" role="status" aria-live="polite"></p></div>
    <div class="filters">
      <div class="chips" role="group" aria-label="${te('shop.typeLabel')}">
        <button type="button" class="chip" data-type="" aria-pressed="false">${te('shop.all')}</button>
        ${types.map(([k, label]) => `<button type="button" class="chip" data-type="${esc(k)}" aria-pressed="false">${esc(label)}</button>`).join('')}
      </div>
      <label class="sr-only" for="scent">${te('shop.scentLabel')}</label>
      <select id="scent"><option value="">${te('shop.allScents')}</option>${scents.map(([k, l]) => `<option value="${esc(k)}">${esc(l)}</option>`).join('')}</select>
      <label class="sr-only" for="sort">${te('shop.sortLabel')}</label>
      <select id="sort"><option value="">${te('shop.sortDefault')}</option>
        <option value="price-asc">${te('shop.sortAsc')}</option><option value="price-desc">${te('shop.sortDesc')}</option>
        <option value="name">${te('shop.sortName')}</option></select>
      <label class="sr-only" for="search">${te('shop.search')}</label>
      <input id="search" type="search" placeholder="${te('shop.search')}" autocomplete="off" maxlength="60">
    </div>
    <div class="grid" id="results"></div>`);
  $('#scent').value = state.scent; $('#sort').value = state.sort; $('#search').value = state.search;

  const draw = () => {
    const needle = norm(state.search);
    const list = products.filter(p =>
      (!state.type || p.typeKey === state.type) && (!state.scent || p.scentKey === state.scent) &&
      (!needle || norm(`${p.name} ${p.description} ${p.salesDescription||''} ${(p.keywords||[]).join(' ')} ${p.scent} ${p.type}`).includes(needle)));
    if (state.sort === 'price-asc') list.sort((a, b) => a.price - b.price);
    if (state.sort === 'price-desc') list.sort((a, b) => b.price - a.price);
    if (state.sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, isEn() ? 'en' : 'ar'));
    $$('[data-type]').forEach(c => { const on = c.dataset.type === state.type; c.classList.toggle('on', on); c.setAttribute('aria-pressed', String(on)); });
    $('#count').textContent = t('shop.count', { n: list.length.toLocaleString(isEn() ? 'en-US' : market().locale) });
    $('#results').innerHTML = list.length ? list.map(productCard).join('')
      : `<div class="center" style="grid-column:1/-1"><p>${te('shop.none')}</p><p style="margin-top:12px"><button type="button" class="btn ghost" id="clear">${te('shop.clear')}</button></p></div>`;
    $('#clear')?.addEventListener('click', () => { Object.assign(state, { type: '', scent: '', sort: '', search: '' }); $('#scent').value = ''; $('#sort').value = ''; $('#search').value = ''; draw(); });
    bindAddButtons(app(), products);
    initReveal(app());
    const next = new URLSearchParams();
    if (state.type) next.set('type', state.type);
    if (state.scent) next.set('scent', state.scent);
    if (state.sort) next.set('sort', state.sort);
    if (state.search) next.set('q', state.search);
    const qs = next.toString();
    history.replaceState({}, '', location.pathname + (qs ? '?' + qs : ''));
  };
  $$('[data-type]').forEach(chip => chip.onclick = () => { state.type = chip.dataset.type; draw(); });
  $('#scent').onchange = e => { state.scent = e.target.value; draw(); };
  $('#sort').onchange = e => { state.sort = e.target.value; draw(); };
  $('#search').oninput = debounce(e => { state.search = e.target.value.trim(); draw(); }, 180);
  draw();
}

// ---------- صفحة المنتج ----------
export async function productPage(slug) {
  const id = navId;
  let products;
  try { products = await getProducts(); } catch { return errorView(id, () => productPage(slug)); }
  if (!alive(id)) return;
  const p = products.find(x => x.slug === slug);
  if (!p) return notFoundPage();
  setMeta(p.name, p.salesDescription||p.description); let mk=document.head.querySelector('meta[name="keywords"]'); if(!mk){mk=document.createElement('meta');mk.name='keywords';document.head.appendChild(mk);} mk.content=(p.keywords||[]).join(', ');
  const max = Math.min(50, p.available ?? 50);
  let qty = 1;
  const related = [...products.filter(x => x.id !== p.id && x.typeKey === p.typeKey),
                   ...products.filter(x => x.id !== p.id && x.typeKey !== p.typeKey && x.scentKey === p.scentKey)].slice(0, 4);
  const notes = [['top', p.notes.top], ['heart', p.notes.heart], ['base', p.notes.base]].filter(([, v]) => v);
  app().innerHTML = section(`
    <nav class="breadcrumb" aria-label="breadcrumb"><a href="${href()}">${te('common.home')}</a> / <a href="${href('shop')}">${te('nav.shop')}</a> / <span>${esc(p.name)}</span></nav>
    <div class="product-page">
      <div class="gallery reveal${p.image?.startsWith('data:image/webp') ? ' cutout-gallery' : '' }"><img src="${esc(imgSrc(p.image))}" alt="${esc(p.name)}" width="400" height="500"></div>
      <div class="reveal">
        <p class="meta">${esc(p.type)} · ${esc(p.scent)}</p>
        <h1 class="ptitle">${esc(p.name)}</h1>
        <p class="sales-desc">${esc(p.salesDescription||p.description)}</p>
        ${notes.length ? `<div class="notes" style="grid-template-columns:repeat(${notes.length},1fr)">${notes.map(([k, v]) => `<div><b>${te('product.' + k)}</b>${esc(v)}</div>`).join('')}</div>` : ''}
        ${p.burnHours ? `<p>${te('product.burn', { h: p.burnHours })}</p>` : ''}
        ${p.detailedDescription ? `<div class="detail-desc"><h2>${te('product.details')}</h2><p>${esc(p.detailedDescription)}</p></div>` : ''}
        <p class="price big">${money(p.price, p.currency)} <span class="price-note">${te('common.vatIncluded')}</span></p>
        <p class="stock ${p.inStock ? 'ok' : 'out'}" role="status">${p.inStock ? (p.available != null && p.available <= 5 ? te('product.low', { n: p.available }) : te('product.inStock')) : te('common.soldOut')}</p>
        <div class="buy">
          <span class="qty" role="group" aria-label="${te('product.qty')}"><button type="button" id="dec" aria-label="${te('product.dec')}">−</button><b id="qty" aria-live="polite">1</b><button type="button" id="inc" aria-label="${te('product.inc')}">+</button></span>
          <button type="button" class="btn" id="add" ${p.inStock ? '' : 'disabled'}>${te('common.add')}</button>
          <a class="btn ghost" href="${href('shop')}">${te('common.backToShop')}</a>
        </div>
        <p class="perks">${te('product.perks')}</p>
      </div>
    </div>
    ${related.length ? `<div class="section-head reveal" style="margin-top:56px"><h2>${te('product.related')}</h2></div>
      <div class="grid">${related.map(productCard).join('')}</div>` : ''}`);
  const qtyEl = $('#qty');
  const setQty = n => { qty = Math.max(1, Math.min(max, n)); qtyEl.textContent = qty; };
  $('#inc').onclick = () => setQty(qty + 1);
  $('#dec').onclick = () => setQty(qty - 1);
  $('#add').onclick = () => { cart.add(p.id, qty, max); toast(t('common.added')); };
  bindAddButtons(app(), products);
  initReveal(app());
}

// ---------- المجموعات ----------
const COLLECTIONS = [
  ['عطرية', 'scented', 'oud-amber'], ['قوالب', 'molds', 'rose-mold'], ['هدايا', 'gifts', 'black-box'], ['زيوت', 'oils', 'massage-oil']
];
function collectionList(products) {
  return COLLECTIONS.map(([typeKey, k, slug]) => {
    const p = products.find(x => x.slug === slug);
    return p ? { typeKey, title: t('col.' + k), desc: t('col.' + k + 'D'), image: p.image } : null;
  }).filter(Boolean);
}
const collectionTile = c => `
  <a class="collection reveal" href="${href('shop')}?type=${encodeURIComponent(c.typeKey)}"><img src="${esc(imgSrc(c.image))}" alt="" width="400" height="500" loading="lazy">
    <span class="label"><h3>${esc(c.title)}</h3><p>${esc(c.desc)}</p></span></a>`;

export async function collectionsPage() {
  const id = navId;
  let products;
  try { products = await getProducts(); } catch { return errorView(id, collectionsPage); }
  if (!alive(id)) return;
  setMeta(t('col.title'), t('col.sub'));
  app().innerHTML = section(`<div class="section-head reveal"><h1 class="h2">${te('col.title')}</h1><p>${te('col.sub')}</p></div>
    <div class="grid">${collectionList(products).map(collectionTile).join('')}</div>`);
  initReveal(app());
}

// ---------- حكاية ضي والتواصل ----------
export function storyPage() {
  setMeta(t('story.title'), t('story.p2'));
  app().innerHTML = section(`<div class="prose center">
    ${logoMark('float-slow story-mark')}
    <h1 class="h2">${te('story.title')}</h1>
    <p>${te('story.p1')}</p><p style="margin-top:16px">${te('story.p2')}</p>
    <p style="margin-top:26px"><a class="btn" href="${href('shop')}">${te('story.cta')}</a></p></div>`);
  initReveal(app());
}

export function contactPage() {
  setMeta(t('contact.title'), t('contact.intro'));
  const c = boot.contact || {};
  const wa = (c.whatsapp || '').replace(/\D/g, '');
  const rows = [
    c.email && `<p><b>${te('contact.email')}</b><br><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></p>`,
    c.phone && `<p><b>${te('contact.phone')}</b><br><a href="tel:${esc(c.phone)}" dir="ltr">${esc(c.phone)}</a></p>`,
    wa && `<p><b>${te('contact.whatsapp')}</b><br><a href="https://wa.me/${wa}" rel="noopener" dir="ltr">+${wa}</a></p>`
  ].filter(Boolean);
  app().innerHTML = section(`<div class="prose center"><h1 class="h2">${te('contact.title')}</h1><p>${te('contact.intro')}</p>
    <div class="contact-rows">${rows.join('') || `<p class="meta">${te('contact.soon')}</p>`}</div></div>`);
}

// ---------- السياسات: تُبنى من إعدادات الأسواق الحقيقية، وتحمل تنبيه مسودة حتى تُعتمد ----------
export function policyPage(kind) {
  const valid = ['shipping', 'returns', 'privacy', 'terms'];
  if (!valid.includes(kind)) return notFoundPage();
  setMeta(t('pol.' + kind), '');
  const draft = boot.policiesApproved ? '' : `<p class="draft" role="note">${te('banner.draft')}</p>`;
  let body;
  if (kind === 'shipping') {
    body = `<h2>${te('pol.shipH')}</h2>` + boot.markets.map(m => `
      <div class="policy-card"><h3>${esc(isEn() ? m.nameEn : m.name)}</h3>
        <p>${te('pol.shipFee')}: <b>${money(m.shippingFee, m.currency)}</b></p>
        <p>${te('pol.shipFree')}: <b>${money(m.freeShippingFrom, m.currency)}</b></p>
        <p>${te('pol.shipPay')}: <b>${m.paymentMethods.map(x => te('pay.' + x)).join('، ')}</b></p></div>`).join('')
      + `<p>${te('pol.shipNote')}</p>`;
  } else {
    const keys = { returns: ['pol.retH', 'pol.ret', 3], privacy: ['pol.privH', 'pol.priv', 3], terms: ['pol.termsH', 'pol.terms', 3] }[kind];
    body = `<h2>${te(keys[0])}</h2><ul>${[1, 2, 3].map(n => `<li>${te(keys[1] + n)}</li>`).join('')}</ul>`;
  }
  app().innerHTML = section(`<div class="prose"><h1 class="h2">${te('pol.' + kind)}</h1>${draft}${body}</div>`);
}

// ---------- الدفع ----------
const CHECKOUT_KEY = 'dai-checkout';
const phoneOk = raw => {
  const ascii = String(raw).replace(/[\u0660-\u0669]/g, c => c.charCodeAt(0) - 0x660).replace(/[\u06F0-\u06F9]/g, c => c.charCodeAt(0) - 0x6F0);
  let d = ascii.replace(/\D/g, '');
  const cc = { SA: '966', EG: '20' }[boot.market] || '';
  if (d.startsWith('00')) d = d.slice(2);
  if (cc && d.startsWith(cc)) d = d.slice(cc.length);
  if (d.startsWith('0')) d = d.slice(1);
  return boot.market === 'EG' ? /^1[0125]\d{8}$/.test(d) : boot.market === 'SA' ? /^5\d{8}$/.test(d) : /^\d{8,12}$/.test(d);
};
export const _phoneOk = phoneOk;

export async function checkoutPage() {
  const id = navId;
  setMeta(t('co.title'));
  let products;
  try { products = await getProducts(); } catch { return errorView(id, checkoutPage); }
  if (!alive(id)) return;
  cart.reconcile(products);
  const items = cart.items();
  if (!items.length) {
    app().innerHTML = section(`<div class="center"><h1 class="h2">${te('co.empty')}</h1><p style="margin:14px 0">${te('co.emptyText')}</p>
      <a class="btn" href="${href('shop')}">${te('co.toShop')}</a></div>`);
    return;
  }
  let quote;
  try { quote = await quoteCart(items); }
  catch (e) {
    if (!alive(id)) return;
    if (e.issues?.length) {
      app().innerHTML = section(`<div class="center"><h1 class="h2">${te('co.issues')}</h1>${e.issues.map(i => `<p role="alert">${esc(i.message)}</p>`).join('')}
        <p style="margin-top:14px"><a class="btn" href="${href('shop')}">${te('co.toShop')}</a></p></div>`);
      return;
    }
    return errorView(id, checkoutPage);
  }
  if (!alive(id)) return;

  // مفتاح Idempotency ثابت لنفس السلة: الضغط المزدوج أو إعادة الإرسال بعد انقطاع لا ينشئ طلباً مكرراً
  const sig = JSON.stringify(items);
  let saved = store.get(CHECKOUT_KEY, null);
  if (!saved || saved.sig !== sig) { saved = { sig, key: uuid() }; store.set(CHECKOUT_KEY, saved); }

  const m = market();
  const phonePh = boot.market === 'EG' ? '01XXXXXXXXX' : '05XXXXXXXX';
  const methods = m.paymentMethods.filter(x => x === 'cod');   // الإلكتروني يُضاف عند ربط بوابة دفع حقيقية
  const field = (fid, label, type, auto, errKey, extra = '') => `
    <div class="field"><label for="${fid}">${te(label)}</label>
    <input id="${fid}" name="${fid}" type="${type}" autocomplete="${auto}" aria-describedby="${fid}-err" ${extra}>
    <span class="err" id="${fid}-err">${errKey ? te(errKey) : ''}</span></div>`;
  app().innerHTML = section(`
    <div class="section-head"><h1 class="h2">${te('co.title')}</h1><p>${te('co.sub')}</p></div>
    <form class="checkout" id="checkout-form" novalidate>
      <div>
        ${field('customerName', 'co.name', 'text', 'name', 'err.name', 'maxlength="80"')}
        ${field('phone', 'co.phone', 'tel', 'tel', boot.market === 'EG' ? 'err.phoneEG' : 'err.phoneSA', `inputmode="tel" dir="ltr" placeholder="${phonePh}"`)}
        ${field('email', 'co.email', 'email', 'email', 'err.email', 'dir="ltr"')}
        ${field('city', 'co.city', 'text', 'address-level2', 'err.city', 'maxlength="60"')}
        ${field('address', 'co.address', 'text', 'street-address', 'err.address', 'maxlength="300"')}
        <div class="field"><label for="notes">${te('co.notes')}</label>
          <textarea id="notes" rows="3" maxlength="300" placeholder="${te('co.notesPh')}"></textarea></div>
        <fieldset class="pay"><legend>${te('co.payment')}</legend>
          ${methods.map((x, i) => `<label class="pay-opt"><input type="radio" name="paymentMethod" value="${x}" ${i === 0 ? 'checked' : ''}>
            <span><b>${te('pay.' + x)}</b><br><small>${te('pay.' + x + 'D')}</small></span></label>`).join('')}
        </fieldset>
        <p id="form-error" class="form-error" role="alert"></p>
        <button class="btn" type="submit" id="submit">${te('co.submit')} · ${money(quote.total, quote.currency)}</button>
      </div>
      <aside class="summary"><h2 class="h3">${te('co.summary')}</h2>
        ${quote.lines.map(l => `<div class="line"><span>${esc(l.name)} × ${l.quantity}</span><b>${money(l.lineTotal, quote.currency)}</b></div>`).join('')}
        <div class="line"><span>${te('cart.shipping')}</span><b>${quote.shipping ? money(quote.shipping, quote.currency) : te('cart.free')}</b></div>
        <div class="line total"><span>${te('co.total')}</span><span>${money(quote.total, quote.currency)}</span></div>
        <p class="vat-note">${te('common.vatIncluded')} · ${te('co.vat')} ${money(quote.vatIncluded, quote.currency)}</p>
      </aside>
    </form>`);

  const val = fid => ($('#' + fid)?.value ?? '').trim();
  const setInvalid = (fid, bad) => {
    const input = $('#' + fid);
    input.closest('.field').classList.toggle('invalid', bad);
    input.setAttribute('aria-invalid', String(bad));
  };
  $('#checkout-form').onsubmit = async e => {
    e.preventDefault();
    const checks = [
      ['customerName', val('customerName').length >= 3], ['phone', phoneOk(val('phone'))],
      ['email', !val('email') || /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(val('email'))],
      ['city', val('city').length >= 2], ['address', val('address').length >= 8]
    ];
    checks.forEach(([fid, ok]) => setInvalid(fid, !ok));
    const firstBad = checks.find(([, ok]) => !ok);
    $('#form-error').textContent = firstBad ? t('co.fixErrors') : '';
    if (firstBad) { $('#' + firstBad[0]).focus(); return; }

    const btn = $('#submit');
    btn.disabled = true; btn.textContent = t('co.sending');
    try {
      const order = await createOrder({
        customerName: val('customerName'), phone: val('phone'), email: val('email') || null, city: val('city'),
        address: val('address'), notes: val('notes') || null,
        paymentMethod: $('input[name="paymentMethod"]:checked')?.value || 'cod', items
      }, saved.key);
      rememberOrder(order.orderNumber, order.trackingToken);
      cart.clear(); store.set(CHECKOUT_KEY, null);
      navigate(href('order/' + order.orderNumber));
    } catch (err) {
      const fieldIssues = (err instanceof ApiError ? err.issues : []).filter(i => i.field && $('#' + i.field));
      fieldIssues.forEach(i => { setInvalid(i.field, true); $('#' + i.field + '-err').textContent = i.message; });
      $('#form-error').textContent = fieldIssues.length ? t('co.fixErrors')
        : `${t('co.failed')} ${err instanceof ApiError && err.code !== 'network' && err.code !== 'timeout' ? err.message : t('common.loadError')}`;
      btn.disabled = false; btn.textContent = `${t('co.submit')} · ${money(quote.total, quote.currency)}`;
    }
  };
}

// رمز التتبع يُحفظ في هذا الجهاز فقط، فلا يكفي رقم الطلب لرؤية تفاصيله
function rememberOrder(number, token) {
  const all = store.get('dai-orders', {});
  all[number] = token;
  const keep = Object.fromEntries(Object.entries(all).slice(-10));
  store.set('dai-orders', keep);
}

export async function orderPage(number) {
  const id = navId;
  setMeta(t('ok.title'));
  const token = store.get('dai-orders', {})[number];
  let order = null, failed = false;
  if (token) {
    try { order = await trackOrder(number, token); }
    catch (e) { failed = !(e instanceof ApiError && e.status === 404); }
  }
  if (!alive(id)) return;
  const lines = order ? `<div class="summary center-sum">${order.lines.map(l => `<div class="line"><span>${esc(l.name)} × ${l.quantity}</span><b>${money(l.lineTotal, order.currency)}</b></div>`).join('')}
      <div class="line"><span>${te('cart.shipping')}</span><b>${order.shipping ? money(order.shipping, order.currency) : te('cart.free')}</b></div>
      <div class="line total"><span>${te('co.total')}</span><span>${money(order.total, order.currency)}</span></div></div>` : '';
  app().innerHTML = `<section class="success"><div class="wrap">
    ${logoMark('mark float-slow')}
    <h1>${te('ok.title')}</h1>
    <p>${te('ok.number')}: <b dir="ltr">${esc(number)}</b></p>
    ${order ? `<p>${te('ok.status')}: <b>${te('status.' + order.status)}</b> · ${te('ok.payment')}: <b>${te('paystatus.' + order.paymentStatus)}</b></p>` : ''}
    ${!token ? `<p class="meta">${te('ok.noToken')}</p>` : ''}
    ${failed ? `<p class="meta" role="alert">${te('common.loadError')}</p>` : ''}
    <p>${te('ok.text')}</p><p class="meta">${te('ok.keep')}</p>
    ${lines}
    <p style="margin-top:24px"><a class="btn" href="${href('shop')}">${te('ok.more')}</a></p>
  </div></section>`;
}

export function notFoundPage() {
  setMeta(t('nf.title'));
  app().innerHTML = section(`<div class="center"><h1 class="h2">${te('nf.title')}</h1><p style="margin:14px 0">${te('nf.text')}</p>
    <a class="btn" href="${href()}">${te('common.home')}</a></div>`);
}
