/* مربعات الإيرادات: "من كل 100 دينار تدخل الخزينة". ملف منفصل بالكامل.
   لإلغائه: احذف السطر <script src="assets/waffle.js"></script> من index.html، فيعود الشريط السابق.

   100 مربع، كل مربع = دينار من كل 100 دينار إيرادات (مع المنح).
   ثلاث عائلات ألوان فُحصت آلياً للتمييز: الضرائب (درجات الفيروزي)، الإيرادات غير الضريبية (درجات الرملي)، المنح (بنفسجي).
   التقريب لأقرب مربع بطريقة "أكبر باقٍ" حتى يكون المجموع 100 تماماً. */
(function () {
  const D = window.BUDGET_DATA && window.BUDGET_DATA[2027];
  if (!D) return;
  const amt = {};
  D.revenue.items.forEach((i) => { amt[i.code] = i.amount; });
  const sum = (...codes) => codes.reduce((s, c) => s + (amt[c] || 0), 0);

  const CATS = [
    { fam: 'الضرائب', name: 'ضريبة المبيعات (السلع والخدمات)', v: sum('114'), c: '#005f75' },
    { fam: 'الضرائب', name: 'ضريبة الدخل والأرباح', v: sum('111'), c: '#0089a8' },
    { fam: 'الضرائب', name: 'الجمارك (التجارة الدولية)', v: sum('115'), c: '#4fb3cc' },
    { fam: 'الضرائب', name: 'ضرائب أخرى (الملكية وغيرها)', v: sum('113', '117'), c: '#9ed6e4' },
    { fam: 'غير ضريبية', name: 'رسوم وبيع خدمات حكومية', v: sum('142'), c: '#8f5f22' },
    { fam: 'غير ضريبية', name: 'إيرادات مختلفة وغرامات', v: sum('145', '143', '121'), c: '#c4863a' },
    { fam: 'غير ضريبية', name: 'دخل أملاك الدولة', v: sum('141'), c: '#e2b47a' },
    { fam: 'المنح', name: 'منح خارجية', v: sum('131'), c: '#6a4ce2' },
  ];
  const total = CATS.reduce((s, x) => s + x.v, 0);
  if (Math.abs(total - D.revenue.total) > 1000) { console.warn('waffle: مجموع الفئات لا يطابق الإيرادات'); return; }

  // أكبر باقٍ: مجموع المربعات = 100
  CATS.forEach((x) => { x.raw = (x.v / total) * 100; x.n = Math.floor(x.raw); });
  let left = 100 - CATS.reduce((s, x) => s + x.n, 0);
  [...CATS].sort((a, b) => (b.raw - b.n) - (a.raw - a.n)).slice(0, left).forEach((x) => { x.n += 1; });

  const css = document.createElement('style');
  css.textContent = `
    .waffle-wrap { display: grid; grid-template-columns: minmax(180px, 260px) 1fr; gap: 22px; align-items: start; margin: 4px 0 14px; }
    .waffle { display: grid; grid-template-columns: repeat(10, 1fr); gap: 3px; aspect-ratio: 1; }
    .waffle i { background: var(--c); border-radius: 3px; transition: opacity .2s; }
    .waffle.dim i:not(.on) { opacity: .18; }
    .wl { list-style: none; margin: 0; padding: 0; font-size: .84rem; }
    .wl .fam { font-weight: 700; color: var(--muted); font-size: .74rem; margin: 10px 0 3px; }
    .wl .fam:first-child { margin-top: 0; }
    .wl button { all: unset; box-sizing: border-box; cursor: default; display: grid; grid-template-columns: 12px 1fr auto; gap: 8px; align-items: center; width: 100%; padding: 3px 6px; border-radius: 6px; }
    .wl button:hover, .wl button:focus-visible { background: var(--accent-bg); }
    .wl button:focus-visible { outline: 2px solid var(--primary); }
    .wl i { width: 12px; height: 12px; border-radius: 3px; background: var(--c); }
    .wl b { font-family: 'DM Sans', 'Cairo', sans-serif; font-variant-numeric: tabular-nums; }
    @media (max-width: 560px) { .waffle-wrap { grid-template-columns: 1fr; } .waffle { max-width: 260px; margin: 0 auto; width: 100%; } }
    @media (prefers-reduced-motion: no-preference) {
      .waffle.go i { animation: wf-pop .3s ease-out backwards; animation-delay: calc(var(--k) * 9ms); }
      @keyframes wf-pop { from { opacity: 0; transform: scale(.4); } }
    }`;
  document.head.append(css);

  const stack = document.querySelector('#rev-stack');
  const legend = document.querySelector('#rev-legend');
  if (!stack) return;

  let k = 0;
  const squares = CATS.map((x, ci) => Array.from({ length: x.n }, () =>
    `<i data-c="${ci}" style="--c:${x.c};--k:${k++}" title="${x.name}: ${x.n} من كل 100 دينار"></i>`).join('')).join('');
  let fam = '';
  const items = CATS.map((x, ci) => {
    const head = x.fam !== fam ? `<li class="fam">${(fam = x.fam)}</li>` : '';
    return `${head}<li><button type="button" data-c="${ci}" aria-label="${x.name}: ${x.n} دينار من كل 100، ${(x.v / 1e9).toFixed(2)} مليار">
      <i style="--c:${x.c}"></i><span>${x.name}</span><b>${x.n}</b></button></li>`;
  }).join('');

  const wrap = document.createElement('div');
  wrap.className = 'waffle-wrap';
  wrap.innerHTML = `
    <div class="waffle" role="img" aria-label="من كل 100 دينار إيرادات: ${CATS.map((x) => `${x.name} ${x.n}`).join('، ')}">${squares}</div>
    <div><p class="muted" style="margin:0 0 8px;font-size:.8rem">كل مربع = دينار من كل 100 دينار تدخل الخزينة</p><ul class="wl">${items}</ul></div>`;
  stack.style.display = 'none';
  if (legend) legend.style.display = 'none';
  stack.before(wrap);

  const grid = wrap.querySelector('.waffle');
  const sq = [...grid.children];
  const show = (ci) => { grid.classList.toggle('dim', ci != null); sq.forEach((s) => s.classList.toggle('on', s.dataset.c === ci)); };
  wrap.querySelectorAll('[data-c]').forEach((e) => {
    e.addEventListener('mouseenter', () => show(e.dataset.c));
    e.addEventListener('mouseleave', () => show(null));
    e.addEventListener('focus', () => show(e.dataset.c));
    e.addEventListener('blur', () => show(null));
  });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { grid.classList.add('go'); io.disconnect(); } }, { rootMargin: '0px 0px -15% 0px' });
    io.observe(grid);
  }
})();
