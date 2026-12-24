// المكونات المشتركة: الهيدر، الفوتر، بطاقة المنتج، ودرج السلة (مع إمكانية الوصول)
import { cart, toast } from './cart.js?v=31';
import { getProducts, quoteCart } from './api.js?v=32';
import { t, te, isEn } from './i18n.js?v=31';
import { boot, market, money, switchMarket } from './settings.js?v=31';
import { esc, $, $$ } from './util.js?v=31';
import { href, otherLangPath, parse, basePath } from './router.js?v=31';
import { logoMark } from './logo.js?v=31';


// روابط التواصل: غيّر القيم المؤقتة هنا فقط عند اعتماد الحسابات والرقم الحقيقي
export const STORE_LINKS = {
  whatsappNumber: '201005494775', // رقم واتساب ضي بصيغة دولية من غير +
  social: { tiktok: '#', instagram: '#', snapchat: '#' } // placeholder: ضع روابط حسابات ضي الرسمية
};
const WA_MESSAGE = 'السلام عليكم.. ابغي أحد يختار لي أنسب شمعة مميزه من ضي✨';
const socialIcon = {
  tiktok: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.6 3c.4 2.2 1.8 3.6 4 3.9v3c-1.5 0-2.9-.5-4-1.3v6.6c0 3.4-2.4 5.8-5.7 5.8A5.6 5.6 0 0 1 5.2 15c0-3.2 2.6-5.7 6-5.5v3.1c-1.6-.3-3 .8-3 2.4 0 1.4 1.1 2.5 2.6 2.5 1.6 0 2.7-1.2 2.7-3V3h3.1Z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none"/></svg>',
  snapchat: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5c3 0 5 2.2 5 5.4 0 1 .1 2 .3 2.9.5.2 1.1.1 1.6-.2.4-.2 1 0 1 .5 0 .8-1.1 1.4-1.9 1.9.2.6.7 1 1.4 1.2.4.1.5.6.2.9-.7.6-1.9.7-2.8.6-.5.8-1.4 1.3-2.4 1.2-.7-.1-1.4-.4-2.4-.4s-1.7.3-2.4.4c-1 .1-1.9-.4-2.4-1.2-.9.1-2.1 0-2.8-.6-.3-.3-.2-.8.2-.9.7-.2 1.2-.6 1.4-1.2-.8-.5-1.9-1.1-1.9-1.9 0-.5.6-.7 1-.5.5.3 1.1.4 1.6.2.2-.9.3-1.9.3-2.9 0-3.2 2-5.4 5-5.4Z"/></svg>'
};
const waIcon = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.6-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.2Z"/></svg>';

const navLinks = () => [['', 'nav.home'], ['shop', 'nav.shop'], ['collections', 'nav.collections'], ['story', 'nav.story'], ['contact', 'nav.contact']];
export const imgSrc = src => (/^(https?:|data:)/.test(src) || /^\/\//.test(src) ? src : basePath() + '/' + src.replace(/^\/+/, ''));

export function renderHeader() {
  const nav = navLinks().map(([r, k]) => `<a href="${href(r)}" data-route="${r}">${te(k)}</a>`).join('');
  const markets = boot.markets.map(m =>
    `<option value="${esc(m.code)}" ${m.code === boot.market ? 'selected' : ''}>${esc(isEn() ? m.nameEn : m.name)}</option>`).join('');
  document.getElementById('site-header').innerHTML = `
  <div class="wrap header-in">
    <a class="brand" href="${href()}">${logoMark()}
      <span><span class="name">${isEn() ? 'DAI' : 'ضي'}</span><br><span class="sub">${te('brand.sub')}</span></span></a>
    <nav class="main" aria-label="${te('common.menu')}">${nav}</nav>
    <div class="tools">
      ${boot.markets.length > 1 ? `<label class="sr-only" for="market-select">${te('market.label')}</label>
        <select id="market-select" class="market-select">${markets}</select>` : ''}
      <a class="lang-link" id="lang-link" href="${esc(otherLangPath())}" lang="${isEn() ? 'ar' : 'en'}" hreflang="${isEn() ? 'ar' : 'en'}">${te('lang.other')}</a>
      <button type="button" class="icon-btn cart-btn" id="open-cart" aria-label="${te('cart.open')}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 8h14l-1.2 12.2a1.8 1.8 0 0 1-1.8 1.6H8a1.8 1.8 0 0 1-1.8-1.6L5 8Z"/><path d="M8.5 10V6.5a3.5 3.5 0 0 1 7 0V10"/></svg>
        <span class="cart-count" id="cart-count" aria-hidden="true">0</span></button>
      <button type="button" class="icon-btn burger" id="burger" aria-label="${te('cart.menu')}" aria-expanded="false" aria-controls="mobile-menu"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10"/></svg></button>
    </div>
  </div>
  <nav class="wrap mobile-menu" id="mobile-menu" aria-label="${te('common.menu')}">${nav}</nav>`;

  const burger = document.getElementById('burger');
  burger.onclick = () => {
    const open = document.getElementById('mobile-menu').classList.toggle('open');
    burger.setAttribute('aria-expanded', String(open));
  };
  document.getElementById('open-cart').onclick = openCart;
  $('#market-select')?.addEventListener('change', e => switchMarket(e.target.value));
  cart.onChange(() => {
    const n = cart.count();
    document.getElementById('cart-count').textContent = n.toLocaleString(isEn() ? 'en-US' : market().locale);
    document.getElementById('open-cart').setAttribute('aria-label', `${t('cart.open')} (${n})`);
  });
}

/** بعد كل تنقل: الرابط النشط وعنوان رابط تبديل اللغة */
export function refreshHeader() {
  const { route } = parse();
  $$('#site-header [data-route]').forEach(a => {
    const on = a.dataset.route === route;
    a.classList.toggle('active', on);
    on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  });
  const lang = document.getElementById('lang-link');
  if (lang) lang.href = otherLangPath();
  document.getElementById('mobile-menu')?.classList.remove('open');
  document.getElementById('burger')?.setAttribute('aria-expanded', 'false');
}

export function renderFooter() {
  const c = boot.contact || {};
  const contactLines = [
    c.email && `<p><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></p>`,
    c.phone && `<p><a href="tel:${esc(c.phone)}" dir="ltr">${esc(c.phone)}</a></p>`
  ].filter(Boolean).join('');
  const pol = ['shipping', 'returns', 'privacy', 'terms'].map(p => `<p><a href="${href('policies/' + p)}">${te('pol.' + p)}</a></p>`).join('');
  document.getElementById('site-footer').innerHTML = `
  <div class="wrap">
    <div class="cols">
      <div>${logoMark('float-slow')}<h3>${isEn() ? 'DAI' : 'ضي DAI'}</h3><p>${te('footer.about')}</p></div>
      <div><h3>${te('footer.browse')}</h3>${navLinks().map(([r, k]) => `<p><a href="${href(r)}">${te(k)}</a></p>`).join('')}</div>
      <div><h3>${te('footer.policies')}</h3>${pol}</div>
      <div><h3>${te('footer.care')}</h3><p>${te('footer.careText')}</p>
        ${contactLines ? `<h3 style="margin-top:14px">${te('footer.contact')}</h3>${contactLines}` : ''}</div>
      <div><h3>${te('footer.follow')}</h3>
        <div class="social-row">${Object.entries(STORE_LINKS.social).map(([name, url]) =>
          `<a class="social-btn" href="${esc(url)}" ${url === '#' ? 'data-placeholder="true"' : 'target="_blank" rel="noopener"'} aria-label="${name}">${socialIcon[name]}</a>`).join('')}</div>
        <p class="pay-soon">${te('footer.paySoon')}</p>
        <div class="pay-row" aria-label="Visa, Mastercard">
          <span class="pay-badge visa" dir="ltr">VISA</span>
          <span class="pay-badge mc" dir="ltr"><svg viewBox="0 0 36 22" aria-hidden="true"><circle cx="14" cy="11" r="8" fill="#EB001B"/><circle cx="22" cy="11" r="8" fill="#F79E1B" fill-opacity=".85"/></svg>Mastercard</span>
        </div></div>
    </div>
    <p class="fine">${isEn() ? 'DAI, HOME CANDLES • LUXURY' : 'ضي DAI، HOME CANDLES • LUXURY'}</p>
  </div>`;
  document.querySelectorAll('#site-footer [data-placeholder]').forEach(a =>
    a.addEventListener('click', e => e.preventDefault()));
  if (!document.getElementById('wa-float')) {
    const waNumber = (boot.contact?.whatsapp || '').replace(/\D/g, '') || STORE_LINKS.whatsappNumber;
    const a = document.createElement('a');
    a.id = 'wa-float'; a.className = 'wa-float';
    a.href = `https://wa.me/${waNumber}?text=${encodeURIComponent(WA_MESSAGE)}`;
    a.target = '_blank'; a.rel = 'noopener';
    a.setAttribute('aria-label', te('wa.label'));
    a.innerHTML = waIcon;
    document.body.appendChild(a);
  }
}

// بطاقة منتج واحدة، تستخدم في الرئيسية والمتجر والمجموعات والمنتجات المقترحة
export const productCard = p => `
<article class="card reveal">
  <a class="thumb${p.image?.startsWith('data:image/webp') ? ' cutout' : ''}" href="${href('product/' + p.slug)}"><img src="${esc(imgSrc(p.image))}" alt="${esc(p.name)}" width="400" height="500" loading="lazy" decoding="async">
    ${p.inStock ? '' : `<span class="badge">${te('common.soldOut')}</span>`}</a>
  <div class="body">
    <p class="meta">${esc(p.type)} · ${esc(p.scent)}${p.burnHours ? ` · ${te('common.burn', { h: p.burnHours })}` : ''}</p>
    <h3><a href="${href('product/' + p.slug)}">${esc(p.name)}</a></h3>
    <p class="meta clamp">${esc(p.description)}</p>
    <div class="row">
      <span class="price">${money(p.price, p.currency)}</span>
      <button type="button" class="btn small" data-add="${p.id}" ${p.inStock ? '' : 'disabled'}>${te('common.add')}</button>
    </div>
  </div>
</article>`;

export function bindAddButtons(root, products) {
  const byId = new Map(products.map(p => [p.id, p]));
  $$('[data-add]', root).forEach(btn => {
    btn.onclick = () => {
      const p = byId.get(Number(btn.dataset.add));
      if (!p) return;
      cart.add(p.id, 1, p.available ?? 50);
      toast(t('common.added'));
      openCart();
    };
  });
}

// ---------- درج السلة ----------
let renderSeq = 0, scrim, lastFocus;
const drawerEl = () => document.getElementById('cart-drawer');

export function initCart() {
  const d = drawerEl();
  d.setAttribute('role', 'dialog');
  d.setAttribute('aria-modal', 'true');
  d.setAttribute('aria-label', t('cart.title'));
  d.inert = true;
  cart.onChange(() => { if (d.classList.contains('open')) renderCartDrawer(); });
}

export async function renderCartDrawer() {
  const my = ++renderSeq;
  const drawer = drawerEl();
  const head = `<div class="drawer-head"><h2>${te('cart.title')}</h2>
    <button type="button" class="icon-btn" id="close-cart" aria-label="${te('cart.close')}">✕</button></div>`;
  const bindClose = () => { drawer.querySelector('#close-cart').onclick = closeCart; };

  let products;
  try { products = await getProducts(); }
  catch { if (my === renderSeq) { drawer.innerHTML = `${head}<div class="drawer-items"><p role="alert">${te('cart.error')}</p></div>`; bindClose(); } return; }
  cart.reconcile(products);   // يحذف ما اختفى من الكتالوج أو نفد ويخفض الكميات الزائدة
  const items = cart.items();

  let quote = null, issues = [], failed = false;
  if (items.length) {
    try { quote = await quoteCart(items); }
    catch (e) { if (e.issues?.length) issues = e.issues.map(i => i.message); else failed = true; }
  }
  if (my !== renderSeq) return;   // وصل طلب أحدث أثناء الانتظار

  const m = market();
  const freeFrom = quote?.freeShippingFrom ?? m.freeShippingFrom;
  const subtotal = quote?.subtotal ?? 0;
  const byId = new Map(products.map(p => [p.id, p]));
  const body = items.length === 0 ? `<p>${te('cart.empty')}</p>` : items.map(i => {
    const p = byId.get(i.productId);
    const max = Math.min(50, p.available ?? 50);
    return `<div class="drawer-item">
      <img src="${esc(imgSrc(p.image))}" alt="" width="64" height="80">
      <div class="grow"><b>${esc(p.name)}</b><br><span class="price">${money(p.price * i.quantity, p.currency)}</span></div>
      <span class="qty"><button type="button" data-dec="${p.id}" aria-label="${te('cart.dec')}">−</button>
        <span aria-live="polite">${i.quantity}</span>
        <button type="button" data-inc="${p.id}" aria-label="${te('cart.inc')}" ${i.quantity >= max ? 'disabled' : ''}>+</button></span>
      <button type="button" class="icon-btn remove" data-remove="${p.id}" aria-label="${te('cart.remove')}">✕</button>
    </div>`;
  }).join('');

  const remaining = Math.max(0, freeFrom - subtotal);
  const foot = items.length === 0 ? '' : `<div class="drawer-foot">
      ${issues.length ? `<p class="drawer-issue" role="alert">${issues.map(esc).join('<br>')}</p>` : ''}
      ${failed ? `<p class="drawer-issue" role="alert">${te('cart.error')}</p>` : ''}
      <p>${remaining > 0 ? te('cart.addMore', { amount: money(remaining) }) : te('cart.freeShip')}</p>
      <div class="ship-bar" aria-hidden="true"><i style="width:${freeFrom ? Math.min(100, subtotal / freeFrom * 100) : 100}%"></i></div>
      ${quote ? `<p>${te('cart.subtotal')}: <b>${money(quote.subtotal)}</b> · ${te('cart.shipping')}: <b>${quote.shipping ? money(quote.shipping) : te('cart.free')}</b></p>
      <a class="btn" href="${href('checkout')}" id="go-checkout" style="justify-content:center">${te('cart.checkout')} · ${money(quote.total)}</a>` : ''}
    </div>`;

  drawer.innerHTML = `${head}<div class="drawer-items">${body}</div>${foot}`;
  bindClose();
  drawer.querySelector('#go-checkout')?.addEventListener('click', closeCart);
  const change = (id, delta) => {
    const p = byId.get(id), cur = cart.qty(id);
    cart.setQty(id, cur + delta, Math.min(50, p?.available ?? 50));
  };
  drawer.querySelectorAll('[data-inc]').forEach(b => b.onclick = () => change(Number(b.dataset.inc), 1));
  drawer.querySelectorAll('[data-dec]').forEach(b => b.onclick = () => change(Number(b.dataset.dec), -1));
  drawer.querySelectorAll('[data-remove]').forEach(b => b.onclick = () => cart.remove(Number(b.dataset.remove)));
}

function onKey(e) {
  const d = drawerEl();
  if (e.key === 'Escape') { closeCart(); return; }
  if (e.key !== 'Tab') return;
  // حبس التركيز داخل الدرج أثناء فتحه
  const f = $$('button:not([disabled]), a[href], input, select', d).filter(x => x.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

export function openCart() {
  const d = drawerEl();
  if (!scrim) {
    scrim = document.createElement('div');
    scrim.className = 'scrim';
    scrim.onclick = closeCart;
    document.body.appendChild(scrim);
  }
  if (!d.classList.contains('open')) lastFocus = document.activeElement;
  d.inert = false;
  d.classList.add('open');
  if(!d.querySelector('#close-cart')){d.innerHTML=`<div class="drawer-head"><h2>${te('cart.title')}</h2><button type="button" class="icon-btn" id="close-cart" aria-label="${te('cart.close')}">✕</button></div><div class="drawer-items"><p>…</p></div>`;d.querySelector('#close-cart').onclick=closeCart;}
  scrim.classList.add('on');
  document.body.classList.add('no-scroll');
  document.addEventListener('keydown', onKey);
  renderCartDrawer().then(() => d.querySelector('#close-cart')?.focus());
}

export function closeCart() {
  const d = drawerEl();
  d.classList.remove('open');
  d.inert = true;
  scrim?.classList.remove('on');
  document.body.classList.remove('no-scroll');
  document.removeEventListener('keydown', onKey);
  lastFocus?.focus?.();
}
