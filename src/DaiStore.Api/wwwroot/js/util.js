// أدوات صغيرة مشتركة: تهريب HTML، توحيد النص العربي للبحث، debounce، معرّف فريد
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/** حذف التشكيل وتوحيد الألف والياء والتاء المربوطة، بنفس قاعدة الخادم */
export function norm(s) {
  return String(s ?? '').trim().toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
}

export function debounce(fn, ms = 200) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

export function uuid() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

/** تخزين آمن: يعمل حتى لو كان localStorage معطلاً (وضع التصفح الخاص أو سياسات المتصفح) */
const mem = new Map();
export const store = {
  get(key, fallback = null) {
    try { const v = localStorage.getItem(key); return v === null ? (mem.has(key) ? mem.get(key) : fallback) : JSON.parse(v); }
    catch { return mem.has(key) ? mem.get(key) : fallback; }
  },
  set(key, value) {
    mem.set(key, value);
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* التخزين ممتلئ أو معطل: نكتفي بالذاكرة */ }
  }
};
