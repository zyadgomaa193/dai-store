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

// ---------- مؤشر اللوجو على الديسكتوب فقط: اللوجو مصغر، الشعلة المولعة رأس المؤشر ----------
export function initCursorGlow() {
  const glow = document.getElementById('cursor-glow');
  if (!glow || reduced || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  glow.innerHTML = `
  <svg viewBox="0 0 150 150" aria-hidden="true">
    <defs>
      <radialGradient id="cursor-flame" cx="50%" cy="72%" r="65%">
        <stop offset="0%" stop-color="#FFF3C4"/><stop offset="45%" stop-color="#E8A94E"/><stop offset="100%" stop-color="#C96A1B"/>
      </radialGradient>
    </defs>
    <circle cx="75" cy="75" r="63" fill="rgba(42,26,18,.28)" stroke="#C98A2D" stroke-width="5"/>
    <g fill="none" stroke="#7A4A12" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M75 63 V57"/>
      <path d="M43 63 H107 V95 Q107 121 80 124.5 Q43 121 43 95 Z"/>
      <path d="M43 72 Q64 79 83 71.5 Q98 65.5 107 71" stroke-width="4.5"/>
      <path d="M43 76 Q72 72 88.5 89 Q101 103 89 121" stroke-width="4.5"/>
    </g>
    <path class="flame" fill="url(#cursor-flame)" stroke="#C96A1B" stroke-width="2.5"
      d="M75 32 C81.5 42.5 84.5 47.5 84.5 53.5 a9.5 9.5 0 1 1 -19 0 C65.5 47.5 68.5 42.5 75 32Z"/>
  </svg>`;
  document.documentElement.classList.add('cursor-logo-on');
  addEventListener('pointermove', e => {
    // فوق حقول الكتابة يرجع المؤشر الطبيعي ويختفي اللوجو
    const typing = e.target.closest?.('input,textarea,select');
    glow.classList.toggle('on', !typing);
    glow.style.left = e.clientX + 'px'; glow.style.top = e.clientY + 'px';
  }, { passive: true });
  document.addEventListener('mouseleave', () => glow.classList.remove('on'));
}


// ---------- انتقال الشمعة الولعة: شمعة تطلع، شعلة تفرقع شرر في الهوا، تكبر وتتلاشى على الصفحة الجديدة ----------
// إبداعي وواضح لكن ناعم: وهج دافئ شفاف لا ستارة معتمة، وكل الحركة أقل من ثانية
let transitionGen = 0;
function flameOverlay() {
  let el = document.getElementById('dai-flame-transition');
  if (el) return el;
  el = document.createElement('div');
  el.id = 'dai-flame-transition'; el.setAttribute('aria-hidden', 'true');
  const sparks = Array.from({ length: 26 }, (_, i) => {
    const a = (i / 26) * Math.PI * 2 + (i % 5) * .12;
    const d = 90 + (i % 7) * 34;
    return `<i style="--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d - 70}px;--s:${3 + (i % 4)}px;--dl:${(i % 6) * 28}ms"></i>`;
  }).join('');
  el.innerHTML = `<div class="dft-glow"></div><div class="dft-candle">
    <svg viewBox="0 0 120 170"><defs><radialGradient id="dft-flame" cx="50%" cy="70%" r="65%">
      <stop offset="0%" stop-color="#FFF6D8"/><stop offset="45%" stop-color="#E8A94E"/><stop offset="100%" stop-color="#C96A1B"/>
    </radialGradient></defs>
    <path class="dft-flame-path" fill="url(#dft-flame)" d="M60 6 C72 30 80 42 80 56 a20 20 0 1 1 -40 0 C40 42 48 30 60 6Z"/>
    <rect x="57" y="72" width="6" height="14" rx="3" fill="#5A3410"/>
    <path d="M28 86 H92 V132 Q92 158 60 160 Q28 158 28 132 Z" fill="rgba(42,26,18,.92)" stroke="#C98A2D" stroke-width="3"/>
    <path d="M28 100 Q48 108 68 100 Q82 94 92 100" fill="none" stroke="#E8A94E" stroke-width="3" stroke-linecap="round"/>
    </svg><div class="dft-sparks">${sparks}</div></div>`;
  document.body.appendChild(el);
  return el;
}
export async function playPageTransition(swap) {
  const app = document.getElementById('app');
  if (reduced || !app) { await swap(); return; }
  const gen = ++transitionGen;
  const overlay = flameOverlay();
  overlay.classList.remove('play'); void overlay.offsetWidth; overlay.classList.add('play');
  app.classList.add('page-leave');
  await new Promise(r => setTimeout(r, 430));          // ذروة الولعة: الشمعة كبرت والشرر فرقع
  if (gen !== transitionGen) { await swap(); return; } // تنقل سريع: الأحدث يكسب
  const cap = setTimeout(() => { if (gen === transitionGen) app.classList.remove('page-leave'); }, 500);
  try { await swap(); } finally {
    clearTimeout(cap);
    if (gen === transitionGen) {
      app.classList.remove('page-leave'); app.classList.add('page-enter');
      setTimeout(() => { if (gen === transitionGen) { app.classList.remove('page-enter'); overlay.classList.remove('play'); } }, 520);
    }
  }
}
