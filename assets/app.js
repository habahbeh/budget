/* الموازنة العامة — دائرة الموازنة العامة
   كل الأرقام تُقرأ من data/budget-<year>.json الناتج عن tools/extract_budget.py */
(() => {
  'use strict';

  const YEAR = 2027;
  const $ = (s) => document.querySelector(s);
  const el = (tag, cls, html) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };
  const f = (n, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const bn = (v) => f(v / 1e9, 2);                       // 13.74
  const mn = (v) => f(v / 1e6, Math.abs(v) < 1e7 ? 1 : 0); // 3,109 أو 8.9
  const pct = (a, b, d = 1) => f((a / b) * 100, d);
  const delta = (now, before) => {
    const p = ((now - before) / Math.abs(before)) * 100;
    const arrow = p > 0 ? '▲' : p < 0 ? '▼' : '●';
    const word = p > 0 ? 'ارتفاع' : p < 0 ? 'انخفاض' : 'دون تغيير';
    return `<span>${arrow} ${word} <b>${f(Math.abs(p), 1)}%</b></span>`;
  };
  // بحث عربي مبسّط: الجذر التقريبي وصيغ الجمع الشائعة (مدرسة ↔ مدارس، طريق ↔ طرق…)
  const PLURALS = { مدرسه: 'مدارس', طريق: 'طرق', مركز: 'مراكز', مسجد: 'مساجد', مستشفي: 'مستشفيات',
    حديقه: 'حدائق', ملعب: 'ملاعب', شارع: 'شوارع', بئر: 'ابار', بير: 'ابار', مبني: 'مباني', قاعه: 'قاعات', ساحه: 'ساحات' };
  const stems = (w) => {
    let b = w.replace(/^(ال|وال|بال)/, '');
    const alts = [b];
    const st = b.replace(/(يه|ات|ين|ه)$/, '');
    if (st.length >= 3) alts.push(st);
    if (PLURALS[b]) alts.push(PLURALS[b]);
    Object.entries(PLURALS).forEach(([sg, pl]) => { if (b === pl) alts.push(sg.replace(/ه$/, '')); });
    return alts;
  };
  const normAr = (s) => s.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();

  // البيانات تأتي من data/budget-<year>.js (يعمل مع file:// ومع أي خادم)،
  // وإن لم يوجد نرجع إلى ملف JSON.
  const preloaded = window.BUDGET_DATA && window.BUDGET_DATA[YEAR];
  (preloaded ? Promise.resolve(preloaded)
    : fetch(`data/budget-${YEAR}.json`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }))
    .then(render)
    .catch((err) => {
      $('#kpis').innerHTML = `<div class="kpi">تعذّر تحميل البيانات (${err.message}).</div>`;
    });

  function render(D) {
    const S = D.summary.rows;
    const E = 'النفقات العامة', R = 'الإيرادات العامة', I = 'فوائد الدين العام';
    const exp = S[E]['2027_est'], rev = S[R]['2027_est'];
    const def = D.summary.deficit_after_grants;
    const interest = S[I]['2027_est'];

    // ---------------------------------------------------------------- KPIs
    const kpis = [
      { label: 'إجمالي النفقات', v: exp, prev: S[E]['2026_law'] },
      { label: 'إجمالي الإيرادات', v: rev, prev: S[R]['2026_law'] },
      { label: 'العجز بعد المنح', v: -def['2027_est'], prev: -def['2026_law'],
        extra: `يعادل <b>${f(Math.abs(D.summary.deficit_after_grants_gdp_pct['2027_est']), 1)}%</b> من الناتج المحلي الإجمالي` },
      { label: 'فوائد الدين العام', v: interest, prev: S[I]['2026_law'], gold: true,
        extra: `<b>${pct(interest, rev)}</b> دينار من كل 100 دينار إيرادات` },
    ];
    $('#kpis').innerHTML = kpis.map((k) => `
      <div class="kpi${k.gold ? ' gold' : ''}">
        <div class="kpi-label">${k.label}</div>
        <div class="kpi-val" title="${f(k.v)} دينار">${bn(k.v)}</div>
        <div class="kpi-unit">مليار دينار</div>
        <div class="kpi-delta">${delta(k.v, k.prev)} مقارنة بقانون 2026${k.extra ? `<br>${k.extra}` : ''}</div>
      </div>`).join('');

    renderFunctional(D, exp);
    renderEconomic(D, exp);
    renderDebt(D, { exp, rev, interest });
    renderRevenue(D);
    renderTrend();
    renderGov(D);
    renderProjects();
    renderUnits();
    renderEntities(D);
    factHeads(D, { exp, rev, interest });
  }

  // ------------------------------------------------------------ bar row helper
  function barRow({ name, value, max, total, tag = 'div', cls = '', per100 = false, fillCls = '' }) {
    const r = el(tag, `bar-row ${cls}`);
    if (tag === 'button') r.type = 'button';
    const share = (value / total) * 100;
    r.innerHTML = `
      <span class="bar-name">${tag === 'button' ? '<span class="chev">◀</span>' : ''}${name}</span>
      <span class="bar-track"><span class="bar-fill ${fillCls}" style="width:${(value / max) * 100}%"></span></span>
      <span class="bar-val">${per100
        ? `<span class="per100">${f(share, 1)}</span> دينار<small>${mn(value)} مليون</small>`
        : `${mn(value)}<small>${f(share, 1)}%</small>`}</span>`;
    r.title = `${name}: ${f(value)} دينار`;
    return r;
  }

  // ------------------------------------------------------------ functional
  const EXPLAIN = {
    '701': (s) => {
      const debt = s.groups.find((g) => g.code === '7017');
      return debt ? `أغلب هذا القطاع هو <b>فوائد الدين العام</b> (${bn(debt.total)} مليار دينار، أي ${pct(debt.total, s.total, 0)}% منه). الباقي لأجهزة الحكومة التنفيذية والتشريعية والشؤون المالية والخارجية.` : '';
    },
    '710': (s) => {
      const old = s.groups.find((g) => g.code === '7102');
      return old ? `بند «الشيخوخة» (${bn(old.total)} مليار دينار) هو <b>رواتب التقاعد</b> المدنية والعسكرية. ويشمل القطاع أيضاً المعونات النقدية لصندوق المعونة الوطنية.` : '';
    },
    '702': () => 'يشمل القوات المسلحة الأردنية – الجيش العربي والخدمات المرتبطة بالدفاع.',
    '703': () => 'يشمل الأمن العام والدفاع المدني والمحاكم وجهاز السلامة العامة.',
    '707': () => 'يشمل المستشفيات والمراكز الصحية والخدمات الطبية الملكية والتأمين الصحي.',
    '709': () => 'يشمل المدارس الحكومية بمراحلها ودعم التعليم العالي.',
  };

  function renderFunctional(D, exp) {
    const secs = [...D.functional.sections].sort((a, b) => b.total - a.total);
    const max = secs[0].total;
    const ul = $('#functional');
    const strip = $('#hundred');
    secs.forEach((s, i) => {
      const seg = el('span');
      seg.style.flex = s.total;
      strip.append(seg);

      const li = el('li');
      const btn = barRow({ name: s.name, value: s.total, max, total: exp, tag: 'button', per100: true });
      btn.setAttribute('aria-expanded', 'false');
      const sub = el('ul', 'sub');
      sub.hidden = true;
      const ex = EXPLAIN[s.code] && EXPLAIN[s.code](s);
      if (ex) sub.append(el('li', 'explain', ex));
      const gmax = Math.max(...s.groups.map((g) => g.total));
      [...s.groups].sort((a, b) => b.total - a.total).forEach((g) => {
        const hl = (g.code === '7017' || g.code === '7102') ? 'hl' : '';
        const gli = el('li');
        gli.append(barRow({ name: g.name, value: g.total, max: gmax, total: s.total, cls: hl }));
        sub.append(gli);
      });
      btn.addEventListener('click', () => {
        const open = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', String(!open));
        sub.hidden = open;
      });
      btn.addEventListener('mouseenter', () => seg.classList.add('on'));
      btn.addEventListener('mouseleave', () => seg.classList.remove('on'));
      li.append(btn, sub);
      ul.append(li);
    });
  }

  // ------------------------------------------------------------ economic
  function renderEconomic(D, exp) {
    const LABELS = {
      'تعويضات العاملين': 'رواتب وأجور العاملين',
      'المنافع الاجتماعية': 'التقاعد والمساعدات الاجتماعية',
      'الفوائد': 'فوائد الدين',
      'استخدام السلع والخدمات': 'تشغيل الدوائر (سلع وخدمات)',
      'الإعانات': 'إعانات ودعم السلع',
      'نفقات أخرى': 'نفقات أخرى',
      'الدعم': 'دعم الوحدات الحكومية',
      'اصول غير مالية': 'أصول ثابتة',
    };
    const rows = D.economic_current.categories.map((c) => ({
      name: LABELS[c.name] || c.name,
      value: c.items.reduce((a, i) => a + i.values['2027_est'], 0),
    }));
    rows.push({ name: 'مشاريع رأسمالية', value: D.summary.rows['النفقات الرأسمالية']['2027_est'], gold: true });
    rows.sort((a, b) => b.value - a.value);
    const max = rows[0].value;
    const ul = $('#economic');
    rows.forEach((r) => {
      const li = el('li');
      li.append(barRow({ name: r.name, value: r.value, max, total: exp, fillCls: r.gold ? 'gold' : '' }));
      ul.append(li);
    });
  }

  // ------------------------------------------------------------ debt card
  function renderDebt(D, { exp, rev, interest }) {
    const secs = Object.fromEntries(D.functional.sections.map((s) => [s.code, s]));
    const cap = D.summary.rows['النفقات الرأسمالية']['2027_est'];
    const edu = secs['709'], health = secs['707'];
    const cmp = [
      ['موازنة التعليم', edu.total],
      ['موازنة الصحة', health.total],
      ['كل النفقات الرأسمالية (المشاريع)', cap],
    ];
    $('#debt').innerHTML = `
      <h3>فوائد الدين العام</h3>
      <p class="muted" style="color:#bcdbe2;margin:0">ما تدفعه الخزينة كفوائد على القروض فقط، دون أقساط سداد أصل الدين.</p>
      <div class="debt-big">${bn(interest)} <small>مليار دينار في 2027</small></div>
      <ul class="debt-list">
        <li><span>نسبتها من إجمالي النفقات</span><b>${pct(interest, exp)}%</b></li>
        <li><span>من كل 100 دينار إيرادات</span><b>${pct(interest, rev)} دينار</b></li>
        ${cmp.map(([n, v]) => `<li><span>مقارنة بـ${n} (${bn(v)} مليار)</span><b>${f(interest / v, 1)} ضعف</b></li>`).join('')}
      </ul>
      <p class="src">المصدر: جدول (6) وجدول (13). أقساط أصل الدين تظهر في موازنة التمويل وليس في النفقات.</p>`;
  }

  // ------------------------------------------------------------ revenue
  function renderRevenue(D) {
    const total = D.revenue.total;
    const COLORS = { 'الإيرادات الضريبية': '#104d56', 'الإيرادات غير الضريبية': '#4f9bb2', 'المنح الخارجية': '#a8d3de' };
    const groups = Object.entries(D.revenue.groups);
    $('#rev-stack').innerHTML = groups.map(([n, v]) =>
      `<div style="flex:${v};background:${COLORS[n] || '#888'}" title="${n}: ${f(v)} دينار">${f((v / total) * 100, 0)}%</div>`).join('');
    $('#rev-legend').innerHTML = groups.map(([n, v]) =>
      `<li><i class="sw" style="background:${COLORS[n] || '#888'}"></i>${n}<span class="v">${bn(v)} مليار</span></li>`).join('');
    const grants = D.revenue.groups['المنح الخارجية'] || 0;
    $('#rev-local').innerHTML = `من كل 100 دينار إيرادات، يأتي <b>${pct(total - grants, total)}</b> دينار من مصادر محلية، والباقي منح خارجية.`;

    const items = [...D.revenue.items].sort((a, b) => b.amount - a.amount);
    const max = items[0].amount;
    const ul = $('#rev-items');
    items.forEach((i) => {
      const li = el('li');
      li.append(barRow({ name: i.name, value: i.amount, max, total, fillCls: i.group === 'المنح الخارجية' ? 'gold' : '' }));
      ul.append(li);
    });
  }

  // ------------------------------------------------------------ history (2010–2029)
  // من data/history.js: الفعلي من جداول السنة +2، والقانون من جداول السنة +1
  const STAGE = {
    actual: { t: 'فعلي', c: 'actual' },
    reest: { t: 'إعادة تقدير', c: 'law' },
    draft: { t: 'مشروع', c: 'est' },
    indicative: { t: 'تأشيري', c: 'ind' },
  };
  function renderTrend() {
    const H = window.BUDGET_HISTORY;
    if (!H) { $('#trend').hidden = true; return; }
    const years = Object.keys(H.years).map(Number).sort((a, b) => a - b);
    // القيمة المعروضة لكل سنة: الفعلي، وإلا إعادة التقدير، وإلا المشروع، وإلا التأشيري
    const pickStage = (y) => ['actual', 'reest', 'draft', 'indicative'].find((st) => H.years[y][st]);
    const metrics = [
      ['النفقات العامة', 'expenditure'],
      ['الإيرادات العامة', 'revenue'],
      ['العجز بعد المنح', 'deficit_after'],
      ['العجز % من الناتج', 'deficit_after', 'gdp'],
      ['الإيرادات الضريبية', 'tax'],
      ['المنح الخارجية', 'grants'],
      ['النفقات الجارية', 'current'],
      ['النفقات الرأسمالية', 'capital'],
      ['فوائد الدين العام', 'interest'],
      ['التقاعد والتعويضات', 'pensions'],
    ];
    const get = (y, st, key, gdp) => {
      const s = H.years[y] && H.years[y][st];
      if (!s) return null;
      const v = gdp ? s.gdp_pct[key] : s.values[key];
      return v == null ? null : Math.abs(v);
    };
    const fmt = (v, gdp) => (gdp ? `${f(v, 1)}%` : mn(v));

    const pick = $('#trend-pick');
    const chart = $('#trend-chart');
    chart.style.gridTemplateColumns = `repeat(${years.length}, 1fr)`;
    const lastActualY = Math.max(...years.filter((y) => H.years[y].actual));
    const labels = el('div', 'col-labels', years.map((y) => {
      const st = pickStage(y);
      const t = H.years[y].actual ? '' : y < lastActualY ? 'غير متوفر' : STAGE[st].t;
      return `<div><b>${y}</b><span>${t}</span></div>`;
    }).join(''));
    labels.style.gridTemplateColumns = chart.style.gridTemplateColumns;
    chart.after(labels);

    function draw(i) {
      const [name, key, gdp] = metrics[i];
      const shown = years.map((y) => {
        const st = pickStage(y);
        const v = st ? get(y, st, key, gdp) : null;
        return { y, st, v, law: get(y, 'law', key, gdp) };
      });
      // سنة سابقة بلا فعلي (2012: أرشيف 2014 ناقص) تظهر فارغة بدل إعادة التقدير
      const lastActual = Math.max(...years.filter((y) => H.years[y].actual));
      shown.forEach((r) => { if (r.st !== 'actual' && r.y < lastActual) r.v = null; });
      const max = Math.max(...shown.map((r) => Math.max(r.v || 0, r.law || 0)));
      chart.innerHTML = shown.map((r) => {
        if (r.v == null) {
          return `<div class="col gap" title="${r.y}: لا تتوفر أرقام فعلية في الأرشيف"><span class="col-val">—</span></div>`;
        }
        const S = STAGE[r.st];
        const law = r.law != null && r.st === 'actual'
          ? `<i class="col-law" style="bottom:${(r.law / max) * 86}%"></i>` : '';
        const tip = `${name} ${r.y} (${S.t}): ${gdp ? f(r.v, 1) + '%' : f(r.v) + ' دينار'}` +
          (law ? ` · القانون: ${gdp ? f(r.law, 1) + '%' : f(r.law) + ' دينار'}` : '');
        const top = Math.max(r.v, law ? r.law : 0) / max * 86;
        return `<div class="col" title="${tip}">
          <span class="col-val" style="bottom:calc(${top}% + 4px)">${fmt(r.v, gdp)}</span>
          <span class="col-bar ${S.c}" style="height:${(r.v / max) * 86}%"></span>${law}
        </div>`;
      }).join('');
      [...pick.children].forEach((c, j) => c.setAttribute('aria-selected', String(j === i)));

      const act = shown.filter((r) => r.st === 'actual' && r.v != null);
      const first = act[0], last = act[act.length - 1];
      const d27 = shown.find((r) => r.st === 'draft');
      let note = `${name}: ${fmt(first.v, gdp)} فعلياً في ${first.y}، و<b>${fmt(last.v, gdp)}</b> في ${last.y}`;
      if (!gdp) {
        const n = last.y - first.y;
        note += ` (${f(last.v / first.v, 1)} ضعف، بمعدل نمو سنوي ${f((Math.pow(last.v / first.v, 1 / n) - 1) * 100, 1)}%)`;
      }
      if (d27 && d27.v != null) note += `. وفي مشروع ${d27.y}: <b>${fmt(d27.v, gdp)}</b>${gdp ? '' : ' مليون دينار'}.`;
      $('#trend-note').innerHTML = note + (gdp ? '' : ' الأرقام بالمليون دينار.');
    }
    metrics.forEach(([name], i) => {
      const b = el('button', 'chip', name);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.addEventListener('click', () => draw(i));
      pick.append(b);
    });
    draw(0);
    renderCredibility(H, years);
  }

  // ------------------------------------------------------------ credibility
  // هل تحققت الموازنة؟ الفعلي مقابل القانون المُقرّ لكل سنة
  function renderCredibility(H, years) {
    const box = $('#cred');
    const make = (key, title) => {
      const rows = years
        .filter((y) => H.years[y].actual && H.years[y].law)
        .map((y) => {
          const a = H.years[y].actual.values[key], l = H.years[y].law.values[key];
          return { y, a, l, d: ((a - l) / l) * 100 };
        });
      const avg = rows.reduce((s, r) => s + Math.abs(r.d), 0) / rows.length;
      const maxd = Math.max(...rows.map((r) => Math.abs(r.d)));
      const within5 = rows.filter((r) => Math.abs(r.d) <= 5).length;
      return `<div class="card">
        <h3>${title}</h3>
        <p class="muted">متوسط الفرق عن القانون: <b>${f(avg, 1)}%</b> · ضمن ±5% في ${within5} من ${rows.length} سنة</p>
        <ul class="cred-list">${rows.map((r) => `
          <li title="${r.y}: القانون ${f(r.l)} · الفعلي ${f(r.a)} دينار">
            <span class="cy">${r.y}</span>
            <span class="ctrack"><i class="${r.d < 0 ? 'under' : 'over'}" style="width:${(Math.abs(r.d) / maxd) * 100}%"></i></span>
            <span class="cv ${r.d < 0 ? 'under' : 'over'}">${r.d > 0 ? '+' : r.d < 0 ? '−' : ''}${f(Math.abs(r.d), 1)}%</span>
          </li>`).join('')}</ul>
      </div>`;
    };
    box.innerHTML = make('expenditure', 'النفقات: الفعلي مقابل القانون') + make('revenue', 'الإيرادات: الفعلي مقابل القانون');
  }

  // ------------------------------------------------------------ governorates
  function renderGov(D) {
    const G = window.BUDGET_GOVS;
    if (!G) return;
    const govs = [...G.governorates].sort((a, b) => b.capital['2027'] - a.capital['2027']);
    const nationalCap = D.summary.rows['النفقات الرأسمالية']['2027_est'];
    const govCap = govs.reduce((s, g) => s + g.capital['2027'], 0);
    const govAll = govs.reduce((s, g) => s + g.total['2027'], 0);
    $('#gov-context').innerHTML = `موازنات المحافظات مجتمعة <b>${mn(govAll)}</b> مليون دينار في 2027، منها <b>${mn(govCap)}</b> مليون للمشاريع الرأسمالية، ` +
      `أي ${pct(govCap, nationalCap)}% من النفقات الرأسمالية للدولة (${bn(nationalCap)} مليار). ` +
      `المشاريع الوطنية الكبرى (طرق رئيسية، مستشفيات، مياه…) تُدار مركزياً عبر الوزارات ولا تظهر هنا.`;

    const list = $('#gov-list');
    const maxCap = govs[0].capital['2027'];
    govs.forEach((g) => {
      const li = el('li');
      const b = el('button', 'gov-item');
      b.type = 'button';
      b.setAttribute('role', 'option');
      b.dataset.name = g.name;
      b.innerHTML = `<span>${g.name}</span><span class="gv">${mn(g.capital['2027'])}</span>
        <i style="width:${(g.capital['2027'] / maxCap) * 100}%"></i>`;
      b.addEventListener('click', () => select(g, true));
      li.append(b);
      list.append(li);
    });

    const OTHER = 'على مستوى المحافظة';
    let cur = null;
    const leaf = (g) => g.projects.flatMap((p) => (p.items.length ? p.items : [p]).map((i) => ({ ...i, p })));

    function select(g, push) {
      cur = g;
      list.querySelectorAll('.gov-item').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.name === g.name)));
      if (push) history.replaceState(null, '', `#gov-${encodeURIComponent(g.name)}`);
      const c = g.capital, n = g.projects.length;
      const items = leaf(g);
      $('#gov-head').innerHTML = `
        <div class="gh-title"><h3>محافظة ${g.name}</h3><span class="muted">${n} مشروعاً · ${items.length} بنداً تفصيلياً</span></div>
        <div class="gh-stats">
          <div><span>المشاريع الرأسمالية 2027</span><b>${f(c['2027'] / 1e6, 2)}</b><small>مليون دينار</small></div>
          <div><span>إدامة عمل مجلس المحافظة</span><b>${f(g.council['2027'] / 1e3, 0)}</b><small>ألف دينار</small></div>
          <div><span>تأشيري 2028</span><b>${f(c['2028'] / 1e6, 2)}</b><small>مليون دينار</small></div>
          <div><span>تأشيري 2029</span><b>${f(c['2029'] / 1e6, 2)}</b><small>مليون دينار</small></div>
        </div>`;

      // حسب القطاع
      const bySec = {};
      g.projects.forEach((p) => { bySec[p.ministry] = (bySec[p.ministry] || 0) + p.values['2027']; });
      fillBars('#gov-sector', Object.entries(bySec), c['2027']);
      // حسب اللواء
      const byL = {};
      items.forEach((i) => { const k = i.liwa || OTHER; byL[k] = (byL[k] || 0) + i.values['2027']; });
      fillBars('#gov-liwa', Object.entries(byL), c['2027'], OTHER);
      // فلتر اللواء
      const liwas = Object.keys(byL).filter((k) => k !== OTHER).sort((a, b) => a.localeCompare(b, 'ar'));
      $('#gov-liwa-f').innerHTML = `<option value="">كل الألوية</option>` +
        liwas.map((l) => `<option>${l}</option>`).join('') + (byL[OTHER] != null ? `<option>${OTHER}</option>` : '');
      $('#gov-q').value = '';
      drawProjects();
    }

    function fillBars(sel, entries, total, last) {
      const ul = $(sel);
      ul.innerHTML = '';
      entries.sort((a, b) => (a[0] === last) - (b[0] === last) || b[1] - a[1]);
      const max = Math.max(...entries.map((e) => e[1]));
      entries.forEach(([name, v]) => {
        const li = el('li');
        const r = barRow({ name: short(name), value: v, max, total, fillCls: name === last ? 'soft' : '' });
        r.querySelector('.bar-val').innerHTML = `${f(v / 1e3, 0)}<small>ألف · ${f((v / total) * 100, 1)}%</small>`;
        r.title = `${name}: ${f(v)} دينار`;
        li.append(r);
        ul.append(li);
      });
    }
    const short = (m) => m.replace('وزارة التربية والتعليم وتنمية الموارد البشرية', 'وزارة التربية والتعليم')
      .replace('وزارة الأوقاف والشؤون والمقدسات الاسلامية', 'وزارة الأوقاف');

    function drawProjects() {
      const g = cur;
      const q = normAr($('#gov-q').value);
      const lf = $('#gov-liwa-f').value;
      const terms = q ? q.split(' ').map(stems) : [];
      const match = (t) => { const n = normAr(t); return terms.every((alts) => alts.some((a) => n.includes(a))); };
      const inL = (i) => !lf || (i.liwa || OTHER) === lf;
      const ul = $('#gov-projects');
      let shownN = 0;
      const html = [...g.projects].sort((a, b) => b.values['2027'] - a.values['2027']).map((p) => {
        const subs = p.items.filter((i) => inL(i) && (match(i.name) || match(p.name) || match(p.ministry)));
        const selfOk = !p.items.length && inL(p) && (match(p.name) || match(p.ministry));
        if (!subs.length && !selfOk) return '';
        shownN++;
        const yrs = (v) => `<span class="yrs"><b>${f(v['2027'])}</b><small>2028: ${f(v['2028'])} · 2029: ${f(v['2029'])}</small></span>`;
        return `<li class="proj">
          <details${q || lf ? ' open' : ''}>
            <summary>
              <span class="pname">${p.name}<small>${short(p.ministry)} · رقم المشروع ${p.code}${p.liwa ? ` · <em class="lw">${p.liwa}</em>` : ''}</small></span>
              ${yrs(p.values)}
            </summary>
            ${subs.length ? `<ol class="subs">${subs.map((i) => `<li>
              <span>${i.name}${i.liwa ? ` <em class="lw">${i.liwa}</em>` : ''}</span>${yrs(i.values)}</li>`).join('')}</ol>` : ''}
          </details>
        </li>`;
      }).join('');
      ul.innerHTML = html || '<li class="muted" style="padding:16px;text-align:center">لا توجد مشاريع مطابقة</li>';
      $('#gov-count').textContent = `${shownN} من ${g.projects.length} مشروع`;
    }
    $('#gov-q').addEventListener('input', drawProjects);
    $('#gov-liwa-f').addEventListener('change', drawProjects);

    // رابط مباشر لمحافظة: #gov-اربد
    const fromHash = () => {
      const m = decodeURIComponent(location.hash).match(/^#gov-(.+)$/);
      return m && govs.find((g) => g.name === m[1]);
    };
    const initial = fromHash();
    select(initial || govs[0], false);
    if (initial) setTimeout(() => $('#governorates').scrollIntoView(), 50);
    window.addEventListener('hashchange', () => { const g = fromHash(); if (g) select(g, false); });
  }

  // ------------------------------------------------------------ all projects
  function renderProjects() {
    const P = window.BUDGET_PROJECTS;
    if (!P) { $('#projects').hidden = true; return; }
    const govOf = {};
    (window.BUDGET_GOVS ? window.BUDGET_GOVS.governorates : []).forEach((g) =>
      g.projects.forEach((p) => { govOf[p.code] = g.name; }));
    const all = P.chapters.flatMap((c) => c.projects.map((p) => ({ ...p, ent: c.name, entCode: c.code, part: c.part, gov: govOf[p.code] })));
    let part = 'ministries';
    const ents = [...new Map(all.map((p) => [p.entCode, p])).values()];
    const entSel = $('#pj-ent');
    const amt = (v) => (v >= 1e9 ? `${bn(v)} مليار` : `${mn(v)} مليون`);

    function header() {
      const T = P.meta.parts[part];
      const mine = all.filter((p) => p.part === part);
      const segs = [['قيد التنفيذ', T.in_progress, '#104d56'], ['مستمر', T.continuing, '#4f9bb2'], ['جديد', T.new, '#a8d3de']];
      const govL = mine.filter((p) => p.gov);
      const other = part === 'ministries' ? 'units' : 'ministries';
      const O = P.meta.parts[other];
      const nO = all.length - mine.length;
      $('#pj-summary').innerHTML = `
        <h3>${part === 'ministries' ? 'مشاريع الوزارات والدوائر' : 'مشاريع الوحدات الحكومية المستقلة'}</h3>
        <div class="pj-big"><b>${f(mine.length)}</b> مشروعاً بقيمة <b>${amt(T.total)}</b> دينار</div>
        <div class="stack">${segs.map(([n, v, c]) => `<div style="flex:${v};background:${c}" title="${n}: ${f(v)} دينار">${f((v / T.total) * 100, 0)}%</div>`).join('')}</div>
        <ul class="legend">${segs.map(([n, v, c]) => `<li><i class="sw" style="background:${c}"></i>${n}<span class="v">${mn(v)} مليون</span></li>`).join('')}</ul>
        <p class="note">${part === 'ministries'
          ? `منها <b>${f(govL.length)}</b> مشروعاً لا مركزياً تحدده مجالس المحافظات (${mn(govL.reduce((s, p) => s + p.total, 0))} مليون دينار). المجموع يطابق النفقات الرأسمالية في الموازنة العامة.`
          : `تُموَّل من موازنات الوحدات نفسها بقانون منفصل، ولا تدخل ضمن الـ ${amt(O.total)} دينار مشاريع الموازنة العامة.`}
        <br><a href="#projects" class="pj-switch">${other === 'units' ? 'مشاريع الوحدات المستقلة' : 'مشاريع الوزارات والدوائر'}: ${f(nO)} مشروعاً · ${amt(O.total)} ←</a></p>`;
      $('#pj-summary .pj-switch').addEventListener('click', (e) => { e.preventDefault(); setPart(other); });
      $('#pj-top').innerHTML = [...mine].sort((a, b) => b.total - a.total).slice(0, 10).map((p) => `
        <li><span>${p.name}<small>${p.ent}</small></span><b>${mn(p.total)}<small>مليون</small></b></li>`).join('');
      entSel.innerHTML = '<option value="">كل الجهات</option>' + ents.filter((e) => e.part === part)
        .sort((a, b) => a.ent.localeCompare(b.ent, 'ar')).map((e) => `<option value="${e.entCode}">${e.ent}</option>`).join('');
      const gchip = document.querySelector('#pj-status [data-k="gov"]');
      if (gchip) gchip.hidden = part !== 'ministries';
    }
    function setPart(pt) {
      part = pt; limit = 100;
      if (status === 'gov' && pt !== 'ministries') {
        status = '';
        [...document.querySelectorAll('#pj-status .chip')].forEach((c) => c.setAttribute('aria-selected', String(c.dataset.k === '')));
      }
      document.querySelectorAll('#pj-part .tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.part === pt)));
      header();
      draw();
    }
    document.querySelectorAll('#pj-part .tab').forEach((t) => t.addEventListener('click', () => setPart(t.dataset.part)));

    const STATUS = [['', 'الكل'], ['new', 'جديد'], ['continuing', 'مستمر'], ['in_progress', 'قيد التنفيذ'], ['gov', 'لامركزي (المحافظات)']];
    let status = '', limit = 100;
    STATUS.forEach(([k, n]) => {
      const b = el('button', 'chip', n);
      b.type = 'button';
      b.dataset.k = k;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(k === status));
      b.addEventListener('click', () => {
        status = k; limit = 100;
        [...$('#pj-status').children].forEach((c) => c.setAttribute('aria-selected', String(c === b)));
        draw();
      });
      $('#pj-status').append(b);
    });

    const cell = (v) => (v ? f(v) : '<span class="muted">—</span>');
    function draw() {
      const q = normAr($('#pj-q').value);
      const terms = q ? q.split(' ').map(stems) : [];
      const ent = entSel.value;
      const list = all.filter((p) =>
        p.part === part &&
        (!ent || p.entCode === ent) &&
        (!status || (status === 'gov' ? p.gov : p[status] > 0)) &&
        (!terms.length || terms.every((alts) => { const n = normAr(`${p.name} ${p.ent} ${p.code}`); return alts.some((a) => n.includes(a)); })))
        .sort((a, b) => b.total - a.total);
      const sum = list.reduce((s, p) => s + p.total, 0);
      $('#pj-table tbody').innerHTML = list.slice(0, limit).map((p) => `<tr>
        <td class="code">${p.code}</td>
        <td>${p.name}${p.gov ? ` <a class="lw" href="#gov-${encodeURIComponent(p.gov)}" title="مشروع لا مركزي ضمن موازنة محافظة ${p.gov}">محافظة ${p.gov}</a>` : ''}${p.part === 'units' ? ' <span class="lw unit">وحدة مستقلة</span>' : ''}</td>
        <td class="muted">${p.ent}</td>
        <td class="n">${cell(p.new)}</td><td class="n">${cell(p.continuing)}</td><td class="n">${cell(p.in_progress)}</td>
        <td class="n"><b>${f(p.total)}</b></td></tr>`).join('') ||
        '<tr><td colspan="7" class="muted" style="text-align:center;padding:24px">لا توجد مشاريع مطابقة</td></tr>';
      $('#pj-count').innerHTML = `${f(list.length)} مشروعاً · <b>${mn(sum)}</b> مليون دينار`;
      const more = $('#pj-more');
      more.hidden = list.length <= limit;
      more.textContent = `عرض المزيد (${f(list.length - limit)} مشروعاً متبقياً)`;
    }
    $('#pj-q').addEventListener('input', () => { limit = 100; draw(); });
    entSel.addEventListener('change', () => { limit = 100; draw(); });
    $('#pj-more').addEventListener('click', () => { limit += 200; draw(); });
    header();
    draw();
  }

  // ------------------------------------------------------------ government units
  function renderUnits() {
    const U = window.BUDGET_UNITS;
    if (!U) { $('#units').hidden = true; return; }
    const T = U.totals, C = U.consolidated_2027;
    const M = (v) => (v < 0 ? `<span dir="ltr">−${f(-v / 1e6, 1)}</span>` : f(v / 1e6, 1));

    $('#u-consolidated').innerHTML = `
      <h3>الصورة الكاملة: إنفاق القطاع الحكومي في 2027</h3>
      <div class="cons-eq">
        <div><span>الموازنة العامة</span><b>${bn(C.general_budget_expenditure)}</b></div><i>+</i>
        <div><span>موازنات الوحدات</span><b>${bn(C.units_expenditure)}</b></div><i>−</i>
        <div><span>الدعم الحكومي للوحدات</span><b>${f(C.less_gov_support / 1e6, 1)}<small> مليون</small></b></div><i>=</i>
        <div class="tot"><span>المجموع</span><b>${bn(C.expenditure)}</b></div>
      </div>
      <p class="note">بالمليار دينار ما لم يُذكر غير ذلك. يُطرح الدعم الذي تحوّله الموازنة العامة للوحدات (${M(C.less_gov_support)} مليون) لأنه محسوب في الطرفين.</p>`;

    const kp = [
      ['إيرادات الوحدات', T.revenue], ['نفقات الوحدات', T.expenditure],
      ['صافي العجز قبل التمويل', -T.balance], ['فوائض محوّلة للخزينة', T.to_treasury],
    ];
    $('#u-kpis').innerHTML = kp.map(([l, v]) => `<div class="kpi"><div class="kpi-label">${l}</div>
      <div class="kpi-val" title="${f(v)} دينار">${v >= 1e9 ? bn(v) : mn(v)}</div><div class="kpi-unit">${v >= 1e9 ? 'مليار' : 'مليون'} دينار</div></div>`).join('');

    // العجز والوفر
    const nz = U.units.filter((u) => u.balance !== 0);
    const bal = [...nz.filter((u) => u.balance < 0).sort((a, b) => a.balance - b.balance),
      ...nz.filter((u) => u.balance >= 5e6).sort((a, b) => b.balance - a.balance)];
    const small = nz.filter((u) => u.balance > 0 && u.balance < 5e6);
    const maxAbs = Math.max(...bal.map((u) => Math.abs(u.balance)));
    $('#u-balance').innerHTML = bal.map((u) => `<li><div class="bar-row" title="${u.name}: ${f(u.balance)} دينار">
      <span class="bar-name">${u.name}</span>
      <span class="bar-track"><span class="bar-fill ${u.balance < 0 ? 'neg' : 'pos'}" style="width:${(Math.abs(u.balance) / maxAbs) * 100}%"></span></span>
      <span class="bar-val ${u.balance < 0 ? 'neg' : 'pos'}">${M(Math.abs(u.balance))}<small>${u.balance < 0 ? 'عجز' : 'وفر'}</small></span></div></li>`).join('');
    if (small.length) $('#u-balance').insertAdjacentHTML('beforeend', `<li class="muted" style="font-size:.8rem;padding:6px 4px">و${small.length} وحدات أخرى بوفر أقل من 5 ملايين لكل منها (${M(small.reduce((s, u) => s + u.balance, 0))} مليون مجتمعة).</li>`);
    const big = U.units.filter((u) => ['8102', '8155'].includes(u.code)).reduce((s, u) => s + u.balance, 0);
    $('#u-balance').insertAdjacentHTML('afterend', `<p class="note">سلطة المياه وشركة الكهرباء الوطنية وحدهما عجز ${M(-big)} مليون دينار، أكثر من صافي عجز الوحدات كلها (${M(-T.balance)} مليون) لأن وحدات أخرى تحقق وفراً.</p>`);

    // السلسلة
    const H = U.history;
    const ys = [['2025_actual', '2025', 'فعلي'], ['2026_reest', '2026', 'إعادة تقدير'], ['2027_est', '2027', 'مقدّر'], ['2028_ind', '2028', 'تأشيري'], ['2029_ind', '2029', 'تأشيري']];
    const mx = Math.max(...ys.map(([k]) => H.expenditure[k]));
    $('#u-hist').innerHTML = ys.map(([k, y, st]) => `<div class="uh ${k === '2027_est' ? 'cur' : ''} ${st === 'تأشيري' ? 'ind' : ''}">
      <span class="uh-v">${f(H.expenditure[k] / 1e6, 0)}</span>
      <span class="uh-bar" style="height:${(H.expenditure[k] / mx) * 150}px">
        <span class="uh-cap" style="height:${(H.capital[k] / H.expenditure[k]) * 100}%"></span></span>
      <span class="uh-y">${y}</span><small>${st}</small></div>`).join('') +
      `<ul class="legend uh-legend"><li><i class="sw" style="background:var(--primary)"></i>جارية</li><li><i class="sw" style="background:var(--accent)"></i>رأسمالية</li></ul>`;

    // الجدول
    $('#u-table tbody').innerHTML = U.units.map((u) => `<tr>
      <td><b>${u.name}</b> <span class="muted code">${u.code}</span></td>
      <td class="n">${M(u.revenue)}</td><td class="n">${M(u.current)}</td><td class="n">${M(u.capital)}</td>
      <td class="n"><b>${M(u.expenditure)}</b></td>
      <td class="n ${u.balance < 0 ? 'neg' : u.balance > 0 ? 'pos' : ''}">${u.balance ? M(u.balance) : '—'}</td>
      <td class="n">${u.projects ? `<a href="#projects" class="u-pj" data-code="${u.code}">${u.projects}</a>` : '—'}</td></tr>`).join('');
    $('#u-table tfoot').innerHTML = `<tr><td>المجموع (${U.units.length} وحدة)</td><td class="n">${M(T.revenue)}</td><td class="n">${M(T.current)}</td>
      <td class="n">${M(T.capital)}</td><td class="n">${M(T.expenditure)}</td><td class="n neg">${M(T.balance)}</td><td></td></tr>`;
    document.querySelectorAll('#u-table .u-pj').forEach((a) => a.addEventListener('click', () => {
      document.querySelector('#pj-part [data-part="units"]').click();
      const sel = $('#pj-ent');
      sel.value = a.dataset.code;
      sel.dispatchEvent(new Event('change'));
    }));
  }

  // ------------------------------------------------------------ fact headings
  // العنوان يقول المعلومة؛ اسم القسم يصبح سطراً صغيراً فوقه. إن فشل أي حساب يبقى العنوان الأصلي.
  function factHeads(D, { exp, rev, interest }) {
    const set = (sec, text, eyebrow) => {
      const h = document.querySelector(`#${sec} .sec-head h2`);
      if (!h || !text) return;
      h.innerHTML = `<span class="eyebrow">${eyebrow || h.textContent}</span>${text}`;
    };
    const per100 = (a, b) => Math.round((a / b) * 100);
    const R = D.summary.rows;
    try { set('spend', `من كل 100 دينار تنفقها الدولة، ${per100(interest, exp)} ديناراً فوائد على الدين العام`, 'أين تذهب النفقات؟'); } catch (e) { /* keep */ }
    try { set('revenue', `${per100(R['الإيرادات الضريبية']['2027_est'], rev)} ديناراً من كل 100 دينار إيرادات تأتي من الضرائب`); } catch (e) { /* keep */ }
    try {
      const H = window.BUDGET_HISTORY;
      const a = H.years[2010].actual.values.expenditure;
      const r = exp / a;
      set('trend', `نفقات 2027 المقدّرة ${f(r, 1)} ضعف النفقات الفعلية في 2010`);
    } catch (e) { /* keep */ }
    try {
      const G = window.BUDGET_GOVS;
      const cap = G.governorates.reduce((s, g) => s + g.capital['2027'], 0);
      const n = G.governorates.reduce((s, g) => s + g.projects.length, 0);
      set('governorates', `${mn(cap)} مليون دينار لـ${f(n)} مشروعاً تختارها مجالس المحافظات`);
    } catch (e) { /* keep */ }
    try {
      const P = window.BUDGET_PROJECTS;
      const m = P.chapters.filter((c) => c.part === 'ministries');
      const n = m.reduce((s, c) => s + c.projects.length, 0);
      set('projects', `${f(n)} مشروعاً رأسمالياً في الموازنة العامة بقيمة ${bn(P.meta.parts.ministries.total)} مليار دينار`);
    } catch (e) { /* keep */ }
    try {
      const U = window.BUDGET_UNITS;
      set('units', `${U.units.length} وحدة مستقلة تنفق ${bn(U.totals.expenditure)} مليار دينار من موازناتها الخاصة`);
    } catch (e) { /* keep */ }
  }

  // ------------------------------------------------------------ entities
  function renderEntities(D) {
    const rows = D.entities.entities;
    const total = D.entities.total.total;
    const maxShare = Math.max(...rows.map((r) => r.total)) / total;
    const tbody = $('#ent-table tbody');
    let key = 'total', dir = -1, q = '';

    function draw() {
      const nq = normAr(q);
      const list = rows
        .filter((r) => !nq || normAr(r.name).includes(nq) || r.code.includes(nq))
        .sort((a, b) => {
          const x = a[key], y = b[key];
          return (typeof x === 'string' ? x.localeCompare(y, 'ar') : x - y) * dir;
        });
      tbody.innerHTML = list.map((r) => {
        const s = r.total / total;
        return `<tr>
          <td class="code">${r.code}</td>
          <td>${r.name}</td>
          <td class="n">${mn(r.current)}</td>
          <td class="n">${mn(r.capital)}</td>
          <td class="n"><b>${mn(r.total)}</b></td>
          <td class="n"><span class="share">${s < 0.0005 ? '&lt;0.1' : f(s * 100, 1)}%<i style="width:${(s / maxShare) * 60}px"></i></span></td>
        </tr>`;
      }).join('') || '<tr><td colspan="6" class="muted" style="text-align:center;padding:24px">لا توجد جهة مطابقة</td></tr>';
      $('#ent-count').textContent = `${list.length} من ${rows.length} جهة`;
    }

    $('#ent-q').addEventListener('input', (e) => { q = e.target.value; draw(); });
    document.querySelectorAll('#ent-table th[data-k]').forEach((th) => {
      th.addEventListener('click', () => {
        const k = th.dataset.k;
        dir = key === k ? -dir : (k === 'name' || k === 'code' ? 1 : -1);
        key = k;
        document.querySelectorAll('#ent-table th').forEach((t) => t.removeAttribute('aria-sort'));
        th.setAttribute('aria-sort', dir === 1 ? 'ascending' : 'descending');
        draw();
      });
    });
    draw();
  }
})();
