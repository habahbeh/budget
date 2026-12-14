/* إصلاحات العرض على الموبايل (أقل من 600px). على الكمبيوتر لا يتغير شيء.
   1. بطاقات الأرقام الرئيسية: النفقات وفوائد الدين بعرض كامل، والإيرادات والعجز جنباً إلى جنب.
   2. قائمة مشاريع المحافظة: الاسم بسطر كامل والمبلغ تحته (كان الاسم مضغوطاً كلمة بكل سطر والمبلغ مقصوصاً).
   3. الرسم التاريخي: يبدأ عند آخر السنوات (2027) مع تلميح "اسحب لرؤية السنوات السابقة".
   4. روابط عدد المشاريع في جدول الوحدات: مساحة لمس أكبر.
   5. "الصورة الكاملة" للوحدات: معادلة على شكل جمع على الورق بدل مربعات متفاوتة.
   6. بطاقات أرقام الوحدات: صفوف مدمجة، الاسم يميناً والرقم يساراً.
   للإلغاء: احذف سطر <script src="assets/mobile-fixes.js"></script> من index.html. */
(function () {
  'use strict';
  var css = document.createElement('style');
  css.textContent = [
    '.trend-hint { display: none; }',
    '@media (max-width: 600px) {',
    // 1
    '  .kpis:not(.kpis-light) > .kpi:first-child, .kpis:not(.kpis-light) > .kpi:nth-child(4) { grid-column: 1 / -1; }',
    '  .kpis { gap: 10px; }',
    '  .kpi { padding: 14px 16px; }',
    // 2
    '  .proj summary { flex-wrap: wrap; gap: 4px 10px; padding: 12px 12px; align-items: flex-start; }',
    '  .proj summary::before { margin-top: 6px; }',
    '  .pname { flex: 1 1 0; min-width: 0; }',
    '  .proj summary .yrs { flex: 1 1 100%; text-align: start; white-space: normal; padding-inline-start: 18px; }',
    '  .yrs b { display: block; font-size: 15px; }',
    '  .yrs small { display: block; unicode-bidi: plaintext; text-align: right; }',
    '  .subs { padding-inline-start: 16px; }',
    '  .subs li { flex-direction: column; gap: 2px; }',
    '  .subs li .yrs { text-align: start; white-space: normal; }',
    // 3
    '  .trend-hint { display: block; font-size: 12.5px; color: var(--muted); margin: 0 0 6px; }',
    // 4
    '  #u-table .u-pj { display: inline-block; padding: 6px 10px; margin: -6px -10px; }',
    // 5: "الصورة الكاملة" كجمع على الورق: كل سطر اسم يميناً ورقم يساراً، والإشارة قبل السطر، ثم خط والمجموع
    '  .cons-eq { display: grid; grid-template-columns: 22px minmax(0, 1fr); gap: 8px 6px; align-items: center; }',
    '  .cons-eq > div { grid-column: 2; min-width: 0; flex-direction: row; justify-content: space-between; align-items: baseline;',
    '    gap: 10px; padding: 12px 14px; }',
    '  .cons-eq > i { grid-column: 1; text-align: center; font-size: 22px; line-height: 1; }',
    '  .cons-eq span { font-size: 14px; color: rgba(255,255,255,.85); }',
    '  .cons-eq b { font-size: 22px; white-space: nowrap; }',
    '  .cons-eq > .tot { margin-top: 6px; position: relative; }',
    '  .cons-eq > .tot::before { content: ""; position: absolute; inset-inline: 0; top: -9px; border-top: 2px solid rgba(255,255,255,.45); }',
    '  .cons-eq > .tot span { font-size: 15px; font-weight: 700; }',
    '  .cons-eq > .tot b { font-size: 26px; }',
    // 6: بطاقات أرقام الوحدات: صف مدمج بعرض الشاشة، الاسم يميناً والرقم يساراً
    '  #u-kpis.kpis { grid-template-columns: 1fr; gap: 8px; }',
    '  #u-kpis .kpi { display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 12px; align-items: center; padding: 12px 14px; }',
    '  #u-kpis .kpi-label { grid-column: 1; grid-row: 1 / 3; font-size: 15.5px; font-weight: 700; color: var(--text); }',
    '  #u-kpis .kpi-val { grid-column: 2; grid-row: 1; font-size: 28px; margin: 0; text-align: end; }',
    '  #u-kpis .kpi-unit { grid-column: 2; grid-row: 2; font-size: 12.5px; text-align: end; }',
    '}'
  ].join('\n');
  document.head.appendChild(css);

  // 3: الرسم التاريخي يبدأ عند 2027 على الموبايل
  var sc = document.querySelector('#trend .chart-scroll');
  if (!sc) return;
  var hint = document.createElement('p');
  hint.className = 'trend-hint';
  hint.textContent = '→ اسحب لرؤية السنوات السابقة';
  sc.parentNode.insertBefore(hint, sc);

  var tries = 0;
  (function toLatest() {
    if (!window.matchMedia('(max-width: 600px)').matches) return;
    var max = sc.scrollWidth - sc.clientWidth;
    if (max <= 0) { if (++tries < 40) setTimeout(toLatest, 150); return; }
    // الاتجاه من اليمين لليسار: آخر السنوات على اليسار، أي أقصى قيمة سالبة
    sc.scrollLeft = getComputedStyle(sc).direction === 'rtl' ? -max : max;
  })();
})();
