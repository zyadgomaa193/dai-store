// التوجيه بروابط نظيفة (History API) مع بادئة /en للإنجليزية، وتحويل روابط #/ القديمة
import { getLang } from './i18n.js?v=31';

const KNOWN_ROUTES = new Set(['shop','product','collections','story','contact','checkout','order','policy','policies','en']);
/** قاعدة النشر: فارغة على خادم C#، واسم الريبو على GitHub Pages مثل /dai-store */
export const basePath = () => {
  const parts = location.pathname.split('/').filter(Boolean);
  const i = parts.findIndex(x => KNOWN_ROUTES.has(x));
  const base = i === -1 ? parts : parts.slice(0, i);
  return base.length ? '/' + base.join('/') : '';
};
const prefix = () => basePath() + (getLang() === 'en' ? '/en' : '');

/** يبني رابطاً داخلياً حسب اللغة الحالية: href('shop') → /shop أو /en/shop */
export function href(route = '') {
  const r = String(route).replace(/^\/+/, '');
  return (prefix() + (r ? '/' + r : '')) || '/';
}

/** يحلل المسار: { route, param } مع تجاهل بادئة اللغة */
export function parse(pathname = location.pathname) {
  let p = pathname;
  const base = basePath(); if (base && (p === base || p.startsWith(base + '/'))) p = p.slice(base.length) || '/';
  if (p === '/en' || p.startsWith('/en/')) p = p.slice(3) || '/';
  const parts = p.split('/').filter(Boolean).map(decodeURIComponent);
  const [route = '', a, b] = parts;
  if (route === 'policies') return { route: 'policy', param: a };
  return { route, param: a, extra: b };
}

/** رابط نفس الصفحة بلغة أخرى */
export function otherLangPath() {
  const p = location.pathname;
  const base = basePath(); const rel = base && p.startsWith(base) ? (p.slice(base.length) || '/') : p;
  const bare = rel === '/en' || rel.startsWith('/en/') ? (rel.slice(3) || '/') : rel;
  return base + (getLang() === 'en' ? bare : '/en' + (bare === '/' ? '' : bare)) + location.search;
}

const KNOWN = new Set(['', 'shop', 'product', 'collections', 'story', 'contact', 'checkout', 'order', 'policy', 'policies']);
let handler = () => {};

export function navigate(path, { replace = false } = {}) {
  if (path === location.pathname + location.search) { handler(); return; }
  history[replace ? 'replaceState' : 'pushState']({}, '', path);
  handler();
}

export function startRouter(onRoute) {
  handler = onRoute;
  // روابط النسخة القديمة: /#/product/oud-amber ← /product/oud-amber
  if (location.hash.startsWith('#/')) {
    const legacy = location.hash.slice(1);
    history.replaceState({}, '', prefix() + (legacy === '/' ? '' : legacy));
  }
  addEventListener('popstate', () => handler());
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download') || a.origin !== location.origin) return;
    const rel = a.pathname.slice(basePath().length) || '/';
    const inLang = getLang() === 'en' ? (rel === '/en' || rel.startsWith('/en/')) : !(rel === '/en' || rel.startsWith('/en/'));
    if (!inLang || !KNOWN.has(parse(a.pathname).route)) return;   // تبديل اللغة والروابط الخارجية: تحميل كامل عادي
    e.preventDefault();
    navigate(a.pathname + a.search);
  });
  handler();
}
