/* ألوان القطاعات: ملف منفصل بالكامل.
   لإلغائها: احذف السطر <script src="assets/colors.js"></script> من index.html، فيعود الموقع للفيروزي.

   كل قطاع له لون ثابت يتبعه أينما ظهر: توزيع النفقات، جدول الوزارات، المشاريع، المحافظات.
   الألوان الستة مرتبة بترتيب حجم القطاعات وفُحصت آلياً (وضوح، وتمييز عند ضعف تمييز الألوان
   بين كل قطاعين متجاورين)، وكل عمود أو صف يحمل اسمه ورقمه فلا يعتمد المعنى على اللون وحده.
   الإدارة العامة والقطاعات الصغيرة رمادية عن قصد، لتبرز القطاعات التي تمسّ المواطن مباشرة. */
(function () {
  const C = {
    social: ['#d9567a', 'الحماية الاجتماعية'],
    order: ['#257de0', 'النظام العام والقضاء'],
    defense: ['#008a17', 'الدفاع'],
    education: ['#e08a00', 'التعليم'],
    health: ['#00a88a', 'الصحة'],
    economic: ['#6a4ce2', 'الشؤون الاقتصادية'],
    general: ['#8d989e', 'الإدارة العامة'],
    other: ['#b3bcc1', 'قطاعات أخرى'],
  };

  // قطاعات التصنيف الوظيفي (جدول 13)
  const FUNCTIONAL = [
    [/الحماية الاجتماعية/, 'social'], [/النظام العام/, 'order'], [/الدفاع/, 'defense'],
    [/التعليم/, 'education'], [/الصحة/, 'health'], [/الشؤون الاقتصادية/, 'economic'],
    [/الخدمات العمومية العامة/, 'general'],
  ];

  // كل جهة (رقم الفصل في جدول 3) ← القطاع الأقرب لعملها الرئيسي.
  // هذا الربط اجتهاد للعرض فقط، ويُستحسن أن تراجعه المديرية الفنية.
  const BY_CODE = {
    social: '2801 2802 2803',
    order: '1001 1003 1101 1110 1201 3210',
    defense: '0801',
    education: '2503 2804 2902 2905 3802',
    health: '0802 2701 2702 2703 2704',
    economic: '1601 1602 1604 1605 1606 1801 2001 2003 2004 2101 2201 2202 2901 3101 3104 3105 3106 3201 3203 3901',
    general: '0101 0201 0301 0302 0304 0401 0602 0702 0901 1002 1301 1401 1501 1502 1503 1504 1506 1507 1701 1702 2102 3501 3505 3601 3701',
    other: '1802 1803 1901 2301 2302 2401 2502 3001 3003 3050 3302 3402',
  };
  const codeSec = {};
  Object.entries(BY_CODE).forEach(([s, list]) => list.split(' ').forEach((c) => { codeSec[c] = s; }));

  const norm = (t) => (t || '').replace(/[ً-ٟـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي').replace(/\s*\/\s*/g, '/').replace(/\s+/g, ' ').trim();
  const nameSec = {};
  const addNames = (list) => list.forEach(([code, name]) => { if (codeSec[code]) nameSec[norm(name)] = codeSec[code]; });
  const D = window.BUDGET_DATA && window.BUDGET_DATA[2027];
  if (D) addNames(D.entities.entities.map((e) => [e.code, e.name]));
  if (window.BUDGET_PROJECTS) addNames(window.BUDGET_PROJECTS.chapters.map((c) => [c.code, c.name]));
  const secOfName = (name) => {
    const n = norm(name);
    if (nameSec[n]) return nameSec[n];
    const k = Object.keys(nameSec).find((x) => x.startsWith(n) || n.startsWith(x)); // أسماء مختصرة
    return k && nameSec[k];
  };

  const css = document.createElement('style');
  css.textContent = `
    #functional > li > .bar-row .bar-fill, #gov-sector .bar-fill.sec { background: var(--sec); }
    #functional > li .sub .bar-fill { background: var(--sec); opacity: .45; }
    #functional > li .sub .hl .bar-fill { opacity: 1; }
    #functional > li > .bar-row .bar-name::after { content: ''; order: -1; width: 10px; height: 10px; border-radius: 50%; background: var(--sec); flex: none; }
    #hundred span { background: var(--sec); }
    #hundred.has-on span:not(.on) { opacity: .3; }
    .sec-dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; background: var(--sec); margin-inline-end: 7px; vertical-align: middle; flex: none; }
    .sec-legend { display: flex; flex-wrap: wrap; gap: 6px 16px; list-style: none; margin: 0 0 14px; padding: 0; font-size: .8rem; color: var(--muted); }
    .sec-legend li { display: flex; align-items: center; }`;
  document.head.append(css);

  const dot = (s) => { const i = document.createElement('i'); i.className = 'sec-dot'; i.style.setProperty('--sec', C[s][0]); i.title = C[s][1]; return i; };
  const legend = () => {
    const ul = document.createElement('ul');
    ul.className = 'sec-legend';
    ul.setAttribute('aria-label', 'ألوان القطاعات');
    ul.innerHTML = Object.values(C).map(([c, n]) => `<li><i class="sec-dot" style="--sec:${c}"></i>${n}</li>`).join('');
    return ul;
  };

  // ---------------------------------------------------------- توزيع النفقات
  function paintFunctional() {
    const rows = [...document.querySelectorAll('#functional > li')];
    const segs = [...document.querySelectorAll('#hundred span')];
    rows.forEach((li, i) => {
      const name = (li.querySelector('.bar-name') || li).textContent.replace('◀', '').trim();
      const s = (FUNCTIONAL.find(([re]) => re.test(name)) || [0, 'other'])[1];
      li.style.setProperty('--sec', C[s][0]);
      const seg = segs[i];
      if (!seg) return;
      seg.style.setProperty('--sec', C[s][0]);
      seg.title = name;
      const btn = li.querySelector('.bar-row');
      btn.addEventListener('mouseenter', () => seg.parentElement.classList.add('has-on'));
      btn.addEventListener('mouseleave', () => seg.parentElement.classList.remove('has-on'));
    });
  }

  // ---------------------------------------------------------- الجداول والقوائم (يُعاد عند كل إعادة رسم)
  function paintEntities() {
    document.querySelectorAll('#ent-table tbody tr').forEach((tr) => {
      const td = tr.children[1];
      const s = codeSec[(tr.children[0] || {}).textContent];
      if (td && s && !td.querySelector('.sec-dot')) td.prepend(dot(s));
    });
  }
  function paintProjects() {
    document.querySelectorAll('#pj-table tbody tr').forEach((tr) => {
      const td = tr.children[2];
      const s = td && secOfName(td.textContent);
      if (s && !td.querySelector('.sec-dot')) td.prepend(dot(s));
    });
    document.querySelectorAll('#pj-top li').forEach((li) => {
      const sm = li.querySelector('small');
      const s = sm && secOfName(sm.textContent);
      if (s && !sm.querySelector('.sec-dot')) sm.prepend(dot(s));
    });
  }
  function paintGov() {
    document.querySelectorAll('#gov-sector .bar-row').forEach((r) => {
      const s = secOfName((r.querySelector('.bar-name') || r).textContent);
      const f = r.querySelector('.bar-fill');
      if (s && f) { f.classList.add('sec'); f.style.setProperty('--sec', C[s][0]); }
    });
  }
  const watch = (sel, fn) => {
    const el = document.querySelector(sel);
    if (!el) return;
    fn();
    new MutationObserver(fn).observe(el, { childList: true });
  };

  function start() {
    paintFunctional();
    watch('#ent-table tbody', paintEntities);
    watch('#pj-table tbody', paintProjects);
    watch('#pj-top', paintProjects);
    watch('#gov-sector', paintGov);
    // دليل الألوان فوق الجداول التي تحمل نقاط القطاعات
    ['#entities .card', '#pj-table'].forEach((sel) => {
      const el = document.querySelector(sel);
      if (!el) return;
      if (el.tagName === 'TABLE') (el.closest('.table-wrap') || el).before(legend()); else el.prepend(legend());
    });
  }
  const t0 = Date.now();
  (function wait() {
    if (document.querySelector('#functional > li')) return start();
    if (Date.now() - t0 < 5000) requestAnimationFrame(wait);
  })();
})();
