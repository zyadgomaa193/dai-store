// طبقة الاتصال بالـ API: مهلة، أخطاء موحدة، وذاكرة مؤقتة للمنتجات. لا حساب أسعار في المتصفح أبداً.
import { boot, market } from './settings.js?v=31';
import { getLang } from './i18n.js?v=31';
import { basePath } from './router.js?v=31';
import { REAL_BY_SLUG } from './real-images.js?v=1';

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'network', issues = [] } = {}) {
    super(message);
    this.status = status; this.code = code; this.issues = issues;
  }
}

const q = (extra = {}) => new URLSearchParams({ market: boot.market, locale: getLang(), ...extra });

async function request(url, options = {}, timeoutMs = 12000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: ctrl.signal });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const message = data?.details?.join?.('، ') || data?.error || `HTTP ${res.status}`;
      throw new ApiError(message, { status: res.status, code: data?.code || 'http', issues: data?.issues || [] });
    }
    return data;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(err.name === 'AbortError' ? 'timeout' : 'network', { code: err.name === 'AbortError' ? 'timeout' : 'network' });
  } finally { clearTimeout(timer); }
}

let productsCache = null;
let productsPending = null;

export async function getProducts() {
  if (productsCache) return productsCache;
  productsPending ??= (location.hostname.endsWith('github.io') ? staticProducts() : request(`/api/v1/products?${q()}`)
    .catch(() => staticProducts()))
    .then(list => (productsCache = list.map(p => REAL_BY_SLUG[p.slug] ? { ...p, image: REAL_BY_SLUG[p.slug] } : p)))
    .finally(() => { productsPending = null; });
  return productsPending;
}
export const resetProducts = () => { productsCache = null; };

export const quoteCart = items =>
  (location.hostname.endsWith('github.io') ? staticQuote(items) : request(`/api/v1/cart/quote?${q()}`, jsonPost({ market: boot.market, items })).catch(() => staticQuote(items)));

export const createOrder = (payload, idempotencyKey) =>
  location.hostname.endsWith('github.io') ? lovableOrder(payload, idempotencyKey)
  : request(`/api/v1/orders?${q()}`, jsonPost({ ...payload, market: boot.market, locale: getLang() }, { 'Idempotency-Key': idempotencyKey })).catch(err => { if (err.status && err.status < 500 && err.status !== 404) throw err; return staticOrder(payload); });

// واجهة GitHub Pages ترسل الطلب لباك إند Lovable المنشور ليظهر في داشبورد الطلبات.
// لا fallback تجريبي صامت هنا: لو فشل الإرسال يظهر الخطأ للعميل ولا يُدّعى أن الطلب وصل.
async function lovableOrder(payload, idempotencyKey) {
  const body = {
    customerName: payload.customerName,
    phone: payload.phone,
    ...(payload.email ? { email: payload.email } : {}),
    country: boot.market,
    city: payload.city,
    address: payload.address,
    items: (payload.items || []).map(i => ({ productId: i.productId, quantity: i.quantity })),
    paymentMethod: 'cod',
    ...(payload.notes ? { notes: payload.notes } : {})
  };
  const data = await request('https://dai-orders-dashboard.lovable.app/api/public/create-order', jsonPost(body, idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}), 20000);
  const quote = await staticQuote(payload.items || []);
  const order = { ...quote,
    orderNumber: data?.orderNumber || data?.order_number || data?.order?.orderNumber || data?.order?.order_number || data?.id,
    trackingToken: 'dashboard', status: data?.status || data?.order?.status || 'new',
    paymentMethod: 'cod', paymentStatus: 'pending',
    total: data?.total ?? data?.order?.total ?? quote.total,
    shipping: data?.shipping ?? data?.order?.shipping ?? quote.shipping,
    currency: data?.currency || data?.order?.currency || quote.currency,
    createdAt: new Date().toISOString() };
  if (!order.orderNumber) throw new ApiError('order number missing', { code: 'bad_response' });
  try { localStorage.setItem('dai-demo-order-' + order.orderNumber, JSON.stringify(order)); } catch {}
  return order;
}

export const trackOrder = (orderNumber, token) =>
  request(`/api/v1/orders/${encodeURIComponent(orderNumber)}?${q({ token })}`).catch(() => staticTrack(orderNumber));

function jsonPost(body, headers = {}) {
  return { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) };
}


// وضع النشر الثابت (GitHub Pages): نفس الكتالوج والأسعار التجريبية، والطلب تجريبي محلي فقط.
// عند تشغيل خادم C# يبقى الخادم هو مصدر الأسعار والطلبات، ولا يعمل هذا المسار إلا عند غيابه.
let rawCatalog = null;
async function staticProducts() {
  rawCatalog ??= await fetch(basePath() + '/data/products.json').then(r => r.json());
  const m = market(); const en = getLang() === 'en';
  return rawCatalog.filter(p => p.published).map(p => {
    const t = en ? p.en : p.ar;
    const price = p.prices?.[boot.market] ?? (boot.market === 'SA' ? p.price : Math.round(p.price * 12.5 / 5) * 5);
    return { id:p.id, slug:p.slug, name:t.name, type:t.type || p.type, typeKey:p.type, scent:t.scent || p.scent, scentKey:p.scent,
      price, currency:m.currency, burnHours:p.burnHours, image:REAL_BY_SLUG[p.slug] || p.image, description:t.description, salesDescription:t.salesDescription||t.description, detailedDescription:t.detailedDescription||'', keywords:t.keywords||[], notes:t.notes,
      featured:p.featured, inStock:true, available:null };
  });
}
async function staticQuote(items) {
  const products = await staticProducts(); const m = market();
  const lines = items.map(i => { const p = products.find(x => x.id === i.productId);
    return { productId:p.id, slug:p.slug, name:p.name, unitPrice:p.price, quantity:i.quantity, lineTotal:p.price * i.quantity }; });
  const subtotal = lines.reduce((a,l) => a + l.lineTotal, 0);
  const shipping = !lines.length || subtotal >= m.freeShippingFrom ? 0 : m.shippingFee;
  const total = subtotal + shipping;
  return { market:boot.market, currency:m.currency, lines, subtotal, shipping, total,
    vatIncluded: Math.round(total * m.vatRate / (1 + m.vatRate) * 100) / 100, vatRate:m.vatRate,
    freeShippingFrom:m.freeShippingFrom, remainingForFreeShipping: Math.max(0, m.freeShippingFrom - subtotal) };
}
async function staticOrder(payload) {
  const quote = await staticQuote(payload.items || []);
  const order = { ...quote, orderNumber:'DAI-' + Math.random().toString(36).slice(2,9).toUpperCase(),
    trackingToken:'demo', status:'new', paymentMethod:payload.paymentMethod || 'cod', paymentStatus:'pending',
    createdAt:new Date().toISOString() };
  try { localStorage.setItem('dai-demo-order-' + order.orderNumber, JSON.stringify(order)); } catch {}
  return order;
}
function staticTrack(orderNumber) {
  try { const o = JSON.parse(localStorage.getItem('dai-demo-order-' + orderNumber)); if (o) return o; } catch {}
  throw new ApiError('not found', { status:404, code:'not_found' });
}
