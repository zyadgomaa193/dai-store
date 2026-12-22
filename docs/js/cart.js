// حالة السلة: حفظ في المتصفح بنفس صيغة النسخة السابقة (مفتاح dai-cart-v1) حتى لا تضيع سلال الزوار
import { store } from './util.js?v=30';

const KEY = 'dai-cart-v1';
const MAX = 50;
const listeners = new Set();

function clean(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Map();
  for (const i of raw) {
    const id = Number(i?.productId), q = Math.floor(Number(i?.quantity));
    if (!Number.isInteger(id) || id < 1 || !Number.isFinite(q) || q < 1) continue;   // يتجاهل أي عنصر تالف
    seen.set(id, Math.min(MAX, (seen.get(id) || 0) + q));
  }
  return [...seen].map(([productId, quantity]) => ({ productId, quantity }));
}

let items = clean(store.get(KEY, []));

function save() {
  store.set(KEY, items);
  listeners.forEach(fn => fn(items));
}

export const cart = {
  items: () => items.map(i => ({ ...i })),
  count: () => items.reduce((s, i) => s + i.quantity, 0),
  qty: id => items.find(i => i.productId === id)?.quantity || 0,
  onChange(fn) { listeners.add(fn); fn(items); },
  add(productId, quantity = 1, max = MAX) {
    const found = items.find(i => i.productId === productId);
    if (found) found.quantity = Math.min(max, MAX, found.quantity + quantity);
    else items.push({ productId, quantity: Math.min(max, MAX, quantity) });
    save();
  },
  setQty(productId, quantity, max = MAX) {
    const found = items.find(i => i.productId === productId);
    if (!found) return;
    if (quantity < 1) items = items.filter(i => i.productId !== productId);
    else found.quantity = Math.min(max, MAX, quantity);
    save();
  },
  remove(productId) { items = items.filter(i => i.productId !== productId); save(); },
  /** يحذف ما لم يعد في الكتالوج، ويخفض الكميات التي تجاوزت المخزون المتاح */
  reconcile(products) {
    const byId = new Map(products.map(p => [p.id, p]));
    const before = JSON.stringify(items);
    items = items.filter(i => byId.has(i.productId) && byId.get(i.productId).inStock !== false)
      .map(i => {
        const a = byId.get(i.productId).available;
        return a == null ? i : { ...i, quantity: Math.max(1, Math.min(i.quantity, a)) };
      });
    if (JSON.stringify(items) !== before) save();
  },
  clear() { items = []; save(); }
};

export function toast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 2400);
}
