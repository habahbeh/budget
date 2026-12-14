/* حركات الموقع: ملف منفصل بالكامل.
   لإلغاء كل الحركات: احذف السطر <script src="assets/motion.js"></script> من index.html. لا شيء آخر يعتمد عليه.

   1) الرسم التاريخي يرتفع سنة بعد سنة من 2010.
   2) الأعمدة الأفقية تكبر عند الوصول إليها.
   3) الأرقام الرئيسية تعدّ من الصفر مرة واحدة.
   4) عند تبديل المحافظة تنتقل الأعمدة من قيمها القديمة إلى الجديدة.
   5) فتح التفاصيل بنعومة.
   كل الحركات تتوقف إذا فعّل المستخدم "تقليل الحركة" في جهازه. */
(function () {
  if (!window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;

  const EASE = 'cubic-bezier(.2,.7,.2,1)';
  const css = document.createElement('style');
  css.textContent = `
    @keyframes mt-open { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
    .sub:not([hidden]), details[open] > :not(summary), .explain { animation: mt-open .28s ${EASE}; }
    .mt-fade { opacity: 0; }
    .mt-show { opacity: 1; transition: opacity .35s ease-out; }`;
  document.head.append(css);

  const prep = (el, prop) => {
    if (el.dataset.mt != null) return;
    el.dataset.mt = el.style[prop];
    el.style.transition = 'none';
    el.style[prop] = '0';
  };
  const play = (el, prop, delay, dur) => {
    if (el.dataset.mt == null) return;
    void el.offsetWidth; // يثبّت القيمة صفر قبل بدء الانتقال
    el.style.transition = `${prop} ${dur}ms ${EASE} ${delay}ms`;
    el.style[prop] = el.dataset.mt;
    delete el.dataset.mt;
  };
  // يبدأ حين يدخل أعلى العنصر منطقة الرؤية بقليل، مهما كان طوله
  const once = (el, fn) => {
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); }
    }, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
    io.observe(el);
  };

  // ---------------------------------------------------------------- 3) عدّ الأرقام
  function countUp(el, dur = 900) {
    const txt = el.textContent.trim();
    const target = parseFloat(txt.replace(/,/g, ''));
    if (!isFinite(target)) return;
    const dec = (txt.split('.')[1] || '').length;
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      const v = target * (1 - Math.pow(1 - k, 3));
      el.textContent = v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
      if (k < 1) requestAnimationFrame(step); else el.textContent = txt;
    };
    requestAnimationFrame(step);
    setTimeout(() => { el.textContent = txt; }, dur + 150); // ضمان: الرقم الصحيح يظهر حتى لو توقف الرسم في الخلفية
  }

  // ---------------------------------------------------------------- 1) الرسم التاريخي
  function riseTrend(chart, stagger) {
    const cols = [...chart.querySelectorAll('.col')]
      .map((c) => ({ c, y: +((c.getAttribute('title') || '').match(/\d{4}/) || [0])[0] }))
      .sort((a, b) => a.y - b.y);
    cols.forEach(({ c }) => {
      const bar = c.querySelector('.col-bar');
      if (bar) prep(bar, 'height');
      c.querySelectorAll('.col-val, .col-law').forEach((e) => e.classList.add('mt-fade'));
    });
    cols.forEach(({ c }, i) => {
      const d = i * stagger;
      const bar = c.querySelector('.col-bar');
      if (bar) play(bar, 'height', d, 520);
      setTimeout(() => c.querySelectorAll('.mt-fade').forEach((e) => { e.classList.add('mt-show'); e.classList.remove('mt-fade'); }), d + 380);
    });
  }

  // ---------------------------------------------------------------- 2) الأعمدة الأفقية
  function growList(list) {
    const fills = [...list.querySelectorAll('.bar-fill, .uh-bar')];
    fills.forEach((f) => prep(f, f.classList.contains('uh-bar') ? 'height' : 'width'));
    once(list, () => fills.forEach((f, i) =>
      play(f, f.classList.contains('uh-bar') ? 'height' : 'width', Math.min(i * 45, 500), 700)));
  }

  // ---------------------------------------------------------------- 4) انتقال أعمدة المحافظة
  function morphOnChange(list) {
    const key = (row) => (row.querySelector('.bar-name') || row).textContent.trim();
    new MutationObserver((recs) => {
      // القيم القديمة من الصفوف التي أزالها app.js للتو
      const prev = {};
      recs.forEach((rec) => rec.removedNodes.forEach((n) => {
        if (!n.querySelectorAll) return;
        n.querySelectorAll('.bar-row').forEach((r) => {
          const f = r.querySelector('.bar-fill');
          if (f) prev[key(r)] = f.dataset.mt != null ? f.dataset.mt : getComputedStyle(f).width;
        });
      }));
      const rows = [...list.querySelectorAll('.bar-row')];
      rows.forEach((r, i) => {
        const f = r.querySelector('.bar-fill');
        if (!f || f.dataset.mtDone) return;
        const to = f.style.width;
        f.style.transition = 'none';
        f.style.width = prev[key(r)] || '0';
        void f.offsetWidth;
        f.style.transition = `width 600ms ${EASE} ${Math.min(i * 30, 300)}ms`;
        f.style.width = to;
        f.dataset.mtDone = '1';
      });
    }).observe(list, { childList: true });
  }

  // ---------------------------------------------------------------- تشغيل بعد أن يرسم app.js الصفحة
  function start() {
    // الأرقام الرئيسية في أعلى الصفحة: فوراً
    document.querySelectorAll('#kpis .kpi-val').forEach((e) => countUp(e));
    // أرقام الوحدات: عند الوصول
    const uk = document.querySelector('#u-kpis');
    if (uk) once(uk, () => uk.querySelectorAll('.kpi-val').forEach((e) => countUp(e)));

    // الرسم التاريخي: أول مرة بتتابع السنوات، وعند تغيير المؤشر بسرعة أكبر
    const chart = document.querySelector('#trend-chart');
    if (chart) {
      once(chart, () => {
        riseTrend(chart, 45);
        new MutationObserver(() => riseTrend(chart, 15)).observe(chart, { childList: true });
      });
    }

    // الأعمدة الأفقية في كل الأقسام
    document.querySelectorAll('#functional, #economic, #revenue .bars, #gov-sector, #gov-liwa, #u-balance, #u-hist')
      .forEach(growList);
    // المحافظات: انتقال من القيم السابقة
    ['#gov-sector', '#gov-liwa'].forEach((s) => { const l = document.querySelector(s); if (l) morphOnChange(l); });
  }

  // ننتظر حتى تظهر الأرقام (app.js يرسم بعد تحميل البيانات)
  const t0 = Date.now();
  (function wait() {
    if (document.querySelector('#kpis .kpi-val')) return requestAnimationFrame(start);
    if (Date.now() - t0 < 5000) requestAnimationFrame(wait);
  })();
})();
