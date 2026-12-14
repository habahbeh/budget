/* تصميم أوضح لبطاقات الأرقام الرئيسية الأربع أعلى الصفحة:
   عنوان غامق، سطر شرح بسيط، رقم أكبر بجانبه "مليار دينار"، خط ملوّن لكل بطاقة، وشارة ملوّنة للمقارنة بـ 2026.
   لا تتغير الأرقام نفسها: يُعاد ترتيب ما رسمه app.js فقط.
   للإلغاء: احذف سطر <script src="assets/kpi-cards.js"></script> من index.html. */
(function () {
  'use strict';

  // بالترتيب الذي يرسمه app.js: النفقات، الإيرادات، العجز، الفوائد
  var CARDS = [
    { cls: 'k-spend', desc: 'كل ما تصرفه الدولة خلال السنة', up: 'neutral', down: 'neutral' },
    { cls: 'k-rev',   desc: 'ضرائب ورسوم ومنح تدخل الخزينة', up: 'good', down: 'bad' },
    { cls: 'k-def',   desc: 'الفرق الذي تقترضه الدولة لتغطية نفقاتها', up: 'bad', down: 'good' },
    { cls: 'k-int',   desc: 'ثمن القروض السابقة، يُدفع كل سنة', up: 'bad', down: 'good' }
  ];

  var css = document.createElement('style');
  css.textContent = [
    '#kpis .kpi { position: relative; padding: 18px 20px 16px; border-inline-start: 5px solid var(--kc); display: flex; flex-direction: column; }',
    '#kpis .k-spend { --kc: var(--bar); --kn: var(--primary-d); }',
    '#kpis .k-rev   { --kc: #1f7a45; --kn: #1a6a3b; }',
    '#kpis .k-def   { --kc: #b3261e; --kn: #9f2019; }',
    '#kpis .k-int   { --kc: #c46a12; --kn: #9a4f06; }',
    '#kpis .kpi-label { font-size: 17px; font-weight: 700; color: var(--text); line-height: 1.4; }',
    '#kpis .kpi-desc { font-size: 13.5px; color: var(--muted); line-height: 1.55; margin-top: 2px; min-height: 2.9em; }',
    '#kpis .kpi-num { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 8px; margin-top: 8px; }',
    '#kpis .kpi-num .kpi-val { font-size: 40px; line-height: 1.1; margin: 0; color: var(--kn); }',
    '#kpis .kpi-num .kpi-unit { font-size: 14.5px; font-weight: 600; color: var(--text); }',
    '#kpis .kpi-delta { margin-top: auto; padding-top: 10px; border-top: 1px solid var(--sep-l); font-size: 13px; line-height: 1.7; }',
    '#kpis .kpi > .split + .kpi-delta, #kpis .kpi-num + .kpi-delta { margin-top: 12px; }',
    '#kpis .kpi-delta .pill { display: inline-block; font-weight: 700; font-size: 13.5px; padding: 1px 10px; border-radius: 99px; margin-inline-end: 6px; }',
    '#kpis .kpi-delta .pill b { font-family: "DM Sans", sans-serif; }',
    '#kpis .pill.good { background: #e3f2e8; color: #17603a; }',
    '#kpis .pill.bad { background: #fbe6e4; color: #9f2019; }',
    '#kpis .pill.neutral { background: var(--accent-bg); color: var(--primary-d); }',
    '@media (max-width: 980px) { #kpis .kpi-desc { min-height: 0; } }',
    '@media (max-width: 600px) {',
    // الموبايل: كل بطاقة صف واحد بعرض الشاشة. العنوان والشرح يميناً، والرقم الكبير يساراً
    '  #kpis.kpis { grid-template-columns: 1fr; gap: 10px; }',
    '  #kpis.kpis > .kpi { grid-column: auto; }',
    '  #kpis .kpi { display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 12px; align-items: center; padding: 14px 14px 12px; }',
    '  #kpis .kpi-label { grid-column: 1; grid-row: 1; font-size: 16px; }',
    '  #kpis .kpi-desc { grid-column: 1; grid-row: 2; min-height: 0; font-size: 13px; }',
    '  #kpis .kpi-num { grid-column: 2; grid-row: 1 / 3; flex-direction: column; align-items: flex-end; gap: 0; margin: 0; }',
    '  #kpis .kpi-num .kpi-val, #kpis .k-rev .kpi-num .kpi-val, #kpis .k-def .kpi-num .kpi-val { font-size: 32px; }',
    '  #kpis .kpi-num .kpi-unit { font-size: 12.5px; font-weight: 400; color: var(--muted); }',
    '  #kpis .kpi > .split { grid-column: 1 / -1; margin-top: 8px; }',
    '  #kpis .kpi-delta { grid-column: 1 / -1; margin-top: 10px; padding-top: 8px; font-size: 12.5px; }',
    '}'
  ].join('\n');

  function apply() {
    var box = document.getElementById('kpis');
    var cards = box ? box.querySelectorAll(':scope > .kpi') : [];
    if (cards.length !== CARDS.length) return false;
    document.head.appendChild(css);
    Array.prototype.forEach.call(cards, function (card, i) {
      var c = CARDS[i];
      if (card.classList.contains(c.cls)) return;
      card.classList.add(c.cls);
      var label = card.querySelector('.kpi-label');
      var val = card.querySelector('.kpi-val');
      var unit = card.querySelector('.kpi-unit');
      if (label) {
        var d = document.createElement('div');
        d.className = 'kpi-desc';
        d.textContent = c.desc;
        label.after(d);
      }
      if (val && unit) {
        var row = document.createElement('div');
        row.className = 'kpi-num';
        val.before(row);
        row.appendChild(val);
        row.appendChild(unit);
      }
      // شارة المقارنة: أول span في سطر المقارنة هو "▲ ارتفاع 5.1%" أو "▼ انخفاض 5.6%"
      var s = card.querySelector('.kpi-delta > span');
      if (s) {
        var up = s.textContent.indexOf('▲') >= 0;
        s.classList.add('pill', up ? c.up : c.down);
        var after = s.nextSibling;
        if (after && after.nodeType === 3) after.textContent = after.textContent.replace('مقارنة بقانون', 'عن قانون');
      }
    });
    return true;
  }

  // ننتظر رسم البطاقات، ثم دائري النفقات (split.js يضيفه بعد "مليار دينار")، أو مهلة قصيرة إن لم يُرسم
  var t0 = Date.now();
  (function wait() {
    var first = document.querySelector('#kpis .kpi');
    var ready = first && first.querySelector('.kpi-unit') && (first.querySelector('.split') || Date.now() - t0 > 2500);
    if (ready && apply()) return;
    if (Date.now() - t0 < 8000) setTimeout(wait, 100);
  })();
})();
