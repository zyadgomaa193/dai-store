// الأنيميشن: شرر الهيرو، ظهور متدرج، مؤشر متوهج. GSAP/ScrollTrigger تحسين اختياري يُحمَّل من /vendor محلياً.
import { basePath } from './router.js';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- تحميل GSAP بدون حجب الصفحة ----------
let gsapReady = null;
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.async = true; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
}
export function loadGsap() {
  if (reduced) return Promise.resolve(false);
  gsapReady ??= loadScript(basePath() + '/vendor/gsap.min.js')
    .then(() => loadScript(basePath() + '/vendor/ScrollTrigger.min.js'))
    .then(() => { window.gsap.registerPlugin(window.ScrollTrigger); document.documentElement.classList.add('gsap-on'); return true; })
    .catch(() => false);   // فشل التحميل لا يكسر شيئاً: يبقى IntersectionObserver
  return gsapReady;
}

// ---------- شرر متطاير على Canvas داخل الهيرو ----------
export function startEmbers(canvas) {
  if (!canvas || reduced) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  let w = 0, h = 0, sparks = [], running = true, visible = true;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const resize = () => {
    w = canvas.offsetWidth; h = canvas.offsetHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  const onResize = () => resize();
  addEventListener('resize', onResize);
  const spawn = () => ({
    x: Math.random() * w, y: h + 10, r: Math.random() * 2.2 + .6,
    vy: -(Math.random() * .9 + .35), vx: (Math.random() - .5) * .35,
    life: 1, decay: Math.random() * .004 + .002
  });
  sparks = Array.from({ length: matchMedia('(max-width:760px)').matches ? 36 : 70 }, () => { const s = spawn(); s.y = Math.random() * h; return s; });
  // لا نرسم إذا خرج الهيرو من الشاشة أو كانت التبويبة مخفية: يوفر البطارية
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) tick(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && visible) tick(); });
  let raf = 0;
  function tick() {
    cancelAnimationFrame(raf);
    if (!running || !visible || document.hidden) return;
    if (!document.body.contains(canvas)) { running = false; removeEventListener('resize', onResize); return; }
    ctx.clearRect(0, 0, w, h);
    for (const s of sparks) {
      s.x += s.vx + Math.sin(s.y / 40) * .25; s.y += s.vy; s.life -= s.decay;
      if (s.life <= 0 || s.y < -10) Object.assign(s, spawn());
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(232,169,78,${Math.max(0, s.life) * .85})`;
      ctx.shadowColor = '#E8A94E'; ctx.shadowBlur = 12;
      ctx.fill();
    }
    raf = requestAnimationFrame(tick);
  }
  tick();
}

// ---------- ظهور العناصر عند التمرير ----------
let io;
export function initReveal(root = document) {
  const els = [...root.querySelectorAll('.reveal:not(.in)')];
  if (!els.length) return;
  if (reduced || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }

  // IntersectionObserver دائماً يعمل، وGSAP يرتقي بالحركة إذا حُمّل
  io ??= new IntersectionObserver(entries => {
    let i = 0;
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const el = e.target;
      io.unobserve(el);
      if (document.documentElement.classList.contains('gsap-on') && window.gsap) {
        window.gsap.to(el, { opacity: 1, y: 0, duration: .8, delay: (i++ % 4) * .08, ease: 'power3.out',
          onComplete: () => { el.classList.add('in'); el.style.removeProperty('opacity'); el.style.removeProperty('transform'); } });
      } else setTimeout(() => el.classList.add('in'), (i++ % 4) * 90);
    }
  }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
  els.forEach(e => io.observe(e));
  loadGsap();   // يرتقي بالحركة لاحقاً دون انتظاره
}

// حركة بسيطة للوجو الهيرو مع التمرير عبر ScrollTrigger عند توفره
export async function heroParallax(el) {
  if (!el || !(await loadGsap()) || !window.gsap) return;
  window.gsap.to(el, { yPercent: 18, ease: 'none', scrollTrigger: { trigger: el.closest('.hero'), start: 'top top', end: 'bottom top', scrub: true } });
}
export function killScrollTriggers() { window.ScrollTrigger?.getAll().forEach(t => t.kill()); }

// ---------- مؤشر ماوس متوهج على الديسكتوب فقط ----------
export function initCursorGlow() {
  const glow = document.getElementById('cursor-glow');
  if (!glow || reduced || matchMedia('(pointer:coarse)').matches) return;
  let x = -400, y = -400, tx = x, ty = y, active = false;
  addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; if (!active) { active = true; loop(); } });
  function loop() {
    x += (tx - x) * .08; y += (ty - y) * .08;
    glow.style.left = x + 'px'; glow.style.top = y + 'px';
    if (Math.abs(tx - x) < .5 && Math.abs(ty - y) < .5) { active = false; return; }   // يتوقف عند السكون
    requestAnimationFrame(loop);
  }
}
