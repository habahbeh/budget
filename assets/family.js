/* قسم "لو كانت الموازنة عائلة": نفس أرقام الموازنة مصغّرة بحيث يكون الدخل 1,000 دينار. ملف منفصل بالكامل.
   لإلغائه: احذف السطر <script src="assets/family.js"></script> من index.html.

   المقياس: كل 1,000 دينار هنا = إجمالي الإيرادات مع المنح. التقريب بطريقة "أكبر باقٍ" حتى تتطابق المجاميع تماماً.
   لا يُرسم القسم إذا لم تتطابق الأرقام مع المجاميع الرسمية. */
(function () {
  const D = window.BUDGET_DATA && window.BUDGET_DATA[2027];
  if (!D) return;
  const Y = '2027_est';
  const R = D.summary.rows;
  const rev = R['الإيرادات العامة'][Y];
  const exp = R['النفقات العامة'][Y];
  const cat = {};
  D.economic_current.categories.forEach((c) => { cat[c.code] = c.items.reduce((s, i) => s + (i.values[Y] || 0), 0); });
  const cap = R['النفقات الرأسمالية'][Y];

  const spendRaw = [
    ['رواتب الموظفين', cat['21'], 'المدنيون والعسكريون'],
    ['التقاعد والمعونة والعلاج', cat['27'], 'رواتب المتقاعدين، المعونة النقدية، المعالجات'],
    ['فوائد قروض سابقة', cat['24'], 'تُدفع قبل أي شيء آخر', 'int'],
    ['البناء والتطوير', cap, 'المشاريع: طرق، مدارس، مستشفيات', 'cap'],
    ['فواتير التشغيل', cat['22'], 'كهرباء، محروقات، لوازم، صيانة'],
    ['دعم وإعانات وأخرى', (cat['25'] || 0) + (cat['26'] || 0) + (cat['28'] || 0) + (cat['31'] || 0), 'دعم السلع والجامعات والوحدات الحكومية'],
  ];
  if (Math.abs(spendRaw.reduce((s, x) => s + x[1], 0) - exp) > 1000) { console.warn('family: النفقات لا تطابق المجموع'); return; }

  const k = 1000 / rev;
  // أكبر باقٍ: الأرقام المصغّرة مجموعها = النفقات المصغّرة بالضبط
  const scaleTo = (vals, total) => {
    const raw = vals.map((v) => v * k);
    const out = raw.map(Math.floor);
    let left = total - out.reduce((a, b) => a + b, 0);
    raw.map((r, i) => [r - out[i], i]).sort((a, b) => b[0] - a[0]).slice(0, left).forEach(([, i]) => { out[i] += 1; });
    return out;
  };
  const expK = Math.round(exp * k);
  const spend = scaleTo(spendRaw.map((x) => x[1]), expK).map((v, i) => ({ name: spendRaw[i][0], note: spendRaw[i][2], v, cls: spendRaw[i][3] || '' }));
  const [ownK, giftK] = scaleTo([R['الإيرادات المحلية'][Y], R['المنح الخارجية'][Y]], 1000);
  const borrowK = expK - 1000;
  const intK = spend.find((s) => s.cls === 'int').v;
  const capK = spend.find((s) => s.cls === 'cap').v;
  const f = (n) => n.toLocaleString('en-US');

  const css = document.createElement('style');
  css.textContent = `
    .fam-bars { display: grid; gap: 14px; margin: 6px 0 22px; position: relative; }
    .fam-row { display: grid; grid-template-columns: 7.5em 1fr; gap: 12px; align-items: center; }
    .fam-row > b { font-size: .9rem; }
    .fam-row > b small { display: block; font-family: 'DM Sans', 'Cairo', sans-serif; font-size: 1.15rem; color: var(--primary-d); }
    .fam-track { position: relative; height: 34px; display: flex; gap: 2px; }
    .fam-track span { height: 100%; border-radius: 3px; min-width: 2px; }
    .fam-limit { position: absolute; top: -8px; bottom: -8px; inset-inline-start: var(--lim); border-inline-start: 2px dashed var(--text); }
    .fam-limit em { position: absolute; top: -20px; inset-inline-start: 6px; font-style: normal; font-size: .72rem; white-space: nowrap; color: var(--text); }
    .fam-over { background: repeating-linear-gradient(135deg, var(--up) 0 4px, #e9a19c 4px 8px); }
    .fam-list { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 8px 22px; }
    .fam-list li { display: grid; grid-template-columns: 12px 1fr auto; gap: 8px; align-items: baseline; padding: 6px 0; border-bottom: 1px solid var(--sep-l); font-size: .88rem; }
    .fam-list li i { width: 12px; height: 12px; border-radius: 3px; align-self: center; }
    .fam-list li small { display: block; color: var(--muted); font-size: .74rem; }
    .fam-list li b { font-family: 'DM Sans', 'Cairo', sans-serif; font-variant-numeric: tabular-nums; }
    .fam-key { font-size: 1.05rem; line-height: 1.9; margin: 0 0 18px; max-width: 46em; }
    .fam-key b { font-family: 'DM Sans', 'Cairo', sans-serif; }
    .fam-key .red { color: var(--up); }
    .fam-insight { background: var(--accent-bg); border-radius: var(--radius); padding: 12px 16px; margin: 18px 0 0; font-size: .92rem; }
    .fam-sub { grid-column: 2; display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 13px; color: var(--muted); margin-top: -6px; }
    .fam-sub i { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-inline-end: 5px; vertical-align: -1px; }
    .fam-gap { display: flex; align-items: center; justify-content: flex-end; padding-inline-end: 8px;
      font-size: 13px; font-weight: 600; color: var(--up); white-space: nowrap; }
    .fam-limit-all { display: none; }
    @media (max-width: 560px) {
      .fam-bars { gap: 10px; padding-top: 20px; }
      .fam-row { grid-template-columns: 1fr; gap: 4px; }
      .fam-row > b { display: flex; gap: 10px; align-items: baseline; font-size: 15px; }
      .fam-sub span { position: relative; z-index: 1; background: var(--card, #fff); padding-inline-end: 4px; }
      .fam-row > b small { display: inline; font-size: 1.25rem; }
      .fam-track { height: 30px; }
      .fam-sub { grid-column: 1; margin-top: 0; }
      .fam-track .fam-limit { display: none; }
      .fam-limit-all { display: block; position: absolute; top: 0; bottom: -6px; inset-inline-start: var(--lim);
        border-inline-start: 2px dashed var(--text); pointer-events: none; }
      .fam-limit-all em { position: absolute; top: 0; inset-inline-start: 6px; font-style: normal; font-size: 12.5px; white-space: nowrap; }
    }`;
  document.head.append(css);

  // ألوان النفقات: رمادي-فيروزي هادئ، والفوائد بالأحمر، والمشاريع بالفيروزي الفاتح
  const SPC = { '': ['#55696e', '#7d9196', '#a5b5b9', '#c3cfd2'], int: 'var(--up)', cap: 'var(--accent)' };
  let g = 0;
  spend.forEach((s) => { s.c = s.cls ? SPC[s.cls] : SPC[''][g++]; });
  const max = expK;
  const w = (v) => `${(v / max) * 100}%`;

  const section = document.createElement('section');
  section.className = 'block';
  section.id = 'family';
  section.innerHTML = `
    <div class="wrap">
      <div class="sec-head">
        <p class="eyebrow">الموازنة بمثال بسيط</p>
        <h2>لو كانت الموازنة عائلة دخلها ${f(1000)} دينار، لصرفت ${f(expK)}</h2>
        <p>نفس أرقام موازنة 2027 بعد تصغيرها: كل ${(rev / 1e10).toFixed(2)} مليار دينار في الموازنة أصبحت 100 دينار هنا.</p>
      </div>
      <div class="card">
        <p class="fam-key">تدخل العائلة <b>${f(1000)}</b> دينار: <b>${f(ownK)}</b> من عملها (الضرائب والرسوم) و<b>${f(giftK)}</b> هدية من الأقارب (المنح).
          لكنها تصرف <b>${f(expK)}</b>، فتستدين الفرق: <b class="red">${f(borrowK)}</b> دينار. هذا هو <b>العجز</b>.
          وكل دين جديد يُضاف إلى القروض القديمة التي تدفع العائلة فوائدها كل سنة.</p>
        <div class="fam-bars" style="--lim:${w(1000)}">
          <div class="fam-row"><b>ما يدخل<small>${f(1000)}</small></b>
            <div class="fam-track" role="img" aria-label="الدخل ${f(1000)}: ${f(ownK)} من العمل و${f(giftK)} هدايا">
              <span style="width:${w(ownK)};background:var(--bar)" title="من عمل العائلة (ضرائب ورسوم): ${ownK}"></span>
              <span style="width:${w(giftK)};background:var(--accent-l)" title="هدايا الأقارب (منح): ${giftK}"></span>
            </div>
            <div class="fam-sub"><span><i style="background:var(--bar)"></i>${f(ownK)} من عملها (ضرائب ورسوم)</span><span><i style="background:var(--accent-l)"></i>${f(giftK)} هدايا (منح)</span></div></div>
          <div class="fam-row"><b>ما يُصرف<small>${f(expK)}</small></b>
            <div class="fam-track" role="img" aria-label="المصروف ${f(expK)}، منها ${f(borrowK)} بالدين">
              ${spend.map((s) => `<span style="width:${w(s.v)};background:${s.c}" title="${s.name}: ${s.v}"></span>`).join('')}
              <i class="fam-limit"><em>حدّ الدخل</em></i>
            </div></div>
          <div class="fam-row"><b>بالدين<small class="red" style="color:var(--up)">${f(borrowK)}</small></b>
            <div class="fam-track"><span class="fam-gap" style="width:${w(1000)};background:transparent">الفرق يُغطّى بالاقتراض ←</span><span class="fam-over" style="width:${w(borrowK)}" title="يُغطّى بالاقتراض: ${borrowK}"></span></div></div>
          <i class="fam-limit-all" aria-hidden="true"><em>حدّ الدخل</em></i>
        </div>
        <ul class="fam-list" aria-label="أين تذهب ${f(expK)} دينار">
          ${spend.map((s) => `<li><i style="background:${s.c}"></i><span>${s.name}<small>${s.note}</small></span><b>${f(s.v)}</b></li>`).join('')}
        </ul>
        <p class="fam-insight">لاحظ: فوائد القروض القديمة (<b>${f(intK)}</b> دينار) أكبر مما تصرفه العائلة على البناء والتطوير (<b>${f(capK)}</b> دينار).</p>
        <p class="src">الحساب: كل رقم = رقم الموازنة 2027 × (${f(1000)} ÷ إجمالي الإيرادات ${(rev / 1e9).toFixed(2)} مليار). المصدر: جدول الخلاصة والتصنيف الاقتصادي للنفقات الجارية. التشبيه للتبسيط فقط: الدولة تقترض أيضاً لتمويل مشاريع تعود بالنفع لسنوات.</p>
      </div>
    </div>`;
  const after = document.querySelector('#revenue');
  if (after) after.after(section);
})();
