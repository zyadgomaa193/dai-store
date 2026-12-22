// لوحة طلبات بسيطة: المفتاح يبقى في ذاكرة الصفحة فقط ولا يُحفظ في المتصفح
import { esc } from './util.js';

const LABEL = { new: 'جديد', confirmed: 'مؤكد', shipped: 'خرج للتوصيل', delivered: 'تم التسليم', cancelled: 'ملغي' };
const NEXT = { new: ['confirmed', 'cancelled'], confirmed: ['shipped', 'cancelled'], shipped: ['delivered', 'cancelled'], delivered: [], cancelled: [] };
let key = '';
const $ = s => document.querySelector(s);

async function call(path, opts = {}) {
  const res = await fetch('/api/v1/admin' + path, { ...opts, headers: { 'X-Admin-Key': key, 'Content-Type': 'application/json' } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(res.status === 404 ? 'الإدارة غير مفعّلة على الخادم (DAI_ADMIN_KEY)' : data.error || res.status);
  return data;
}

async function load() {
  const qs = new URLSearchParams({ pageSize: '100' });
  if ($('#filter').value) qs.set('status', $('#filter').value);
  if ($('#q').value.trim()) qs.set('q', $('#q').value.trim());
  const data = await call('/orders?' + qs);
  $('#total').textContent = `${data.total} طلب`;
  $('#rows').innerHTML = data.items.map(o => `<tr>
    <td dir="ltr"><b>${esc(o.orderNumber)}</b><br>${new Date(o.createdAt).toLocaleString('ar-EG')}<br><span class="tag">${esc(o.market)} · ${esc(o.paymentMethod)}/${esc(o.paymentStatus)}</span></td>
    <td>${esc(o.customerName)}<br><span dir="ltr">${esc(o.phone)}</span><br>${esc(o.city)}، ${esc(o.address)}${o.notes ? `<br><i>${esc(o.notes)}</i>` : ''}</td>
    <td>${o.lines.map(l => `${esc(l.name)} × ${l.quantity}`).join('<br>')}</td>
    <td>${o.total} ${esc(o.currency)}</td>
    <td><span class="tag">${LABEL[o.status] || esc(o.status)}</span></td>
    <td>${(NEXT[o.status] || []).map(s => `<button type="button" class="sec" data-n="${esc(o.orderNumber)}" data-s="${s}">${LABEL[s]}</button>`).join(' ')}</td></tr>`).join('')
    || '<tr><td colspan="6">لا توجد طلبات</td></tr>';
  document.querySelectorAll('[data-s]').forEach(b => b.onclick = async () => {
    if (b.dataset.s === 'cancelled' && !confirm('تأكيد إلغاء الطلب؟')) return;
    try { await call(`/orders/${encodeURIComponent(b.dataset.n)}/status`, { method: 'PATCH', body: JSON.stringify({ status: b.dataset.s }) }); load(); }
    catch (e) { $('#msg').textContent = e.message; }
  });
}

$('#enter').onclick = async () => {
  key = $('#key').value.trim();
  try { await load(); $('#login').hidden = true; $('#panel').hidden = false; $('#msg').textContent = ''; }
  catch (e) { $('#msg').textContent = e.message; }
};
$('#refresh').onclick = () => load().catch(e => $('#msg').textContent = e.message);
$('#filter').onchange = () => load();
