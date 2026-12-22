// إعدادات الصفحة القادمة من الخادم (اللغة والسوق)، وتنسيق المال، وتبديل السوق
import { setLang, t, getLang } from './i18n.js?v=31';

function readBoot() {
  try { const b = JSON.parse(document.getElementById('boot').textContent); const c = document.cookie.match(/dai-market=([^;]+)/); if (c && b.markets?.some(m => m.code === decodeURIComponent(c[1]))) b.market = decodeURIComponent(c[1]); if (location.pathname.includes('/en/') || location.pathname.endsWith('/en')) b.lang = 'en'; return b; }
  catch { return { lang: 'ar', market: 'SA', markets: [], store: {}, contact: {} }; }
}
export const boot = readBoot();
setLang(boot.lang);

export const market = () => boot.markets.find(m => m.code === boot.market) || boot.markets[0] || { code: 'SA', currency: 'SAR', locale: 'ar-SA', freeShippingFrom: 0, shippingFee: 0, vatRate: 0, paymentMethods: ['cod'] };

/** السعر مع اسم العملة: ١٢٩ ريال | SAR 129 */
export function money(n, currency = market().currency) {
  const loc = getLang() === 'en' ? 'en-US' : market().locale || 'ar-SA';
  const num = Number(n).toLocaleString(loc, { maximumFractionDigits: 2 });
  const cur = t('unit.currency.' + currency);
  return getLang() === 'en' ? `${cur} ${num}` : `${num} ${cur}`;
}

/** يحفظ السوق في كوكي ليقرأه الخادم عند رسم الصفحة، ثم يعيد التحميل ليتطابق كل شيء */
export function switchMarket(code) {
  document.cookie = `dai-market=${encodeURIComponent(code)}; path=/; max-age=31536000; SameSite=Lax`;
  location.reload();
}
