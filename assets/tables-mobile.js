/* الجداول على الموبايل (أقل من 600px): كل صف يصير بطاقة صغيرة بدل جدول عريض يحتاج تمرير جانبي.
   أعلى البطاقة: الاسم والمجموع. تحته: باقي الأرقام، كل رقم مع اسم عموده.
   على الكمبيوتر لا يتغير شيء.
   للإلغاء: احذف سطر <script src="assets/tables-mobile.js"></script> من index.html. */
(function () {
  'use strict';

  // لكل جدول: رقم عمود الاسم، والمجموع، والرمز، والأعمدة التي تأخذ سطراً كاملاً
  var CFG = {
    'ent-table': { name: 1, total: 4, code: 0, wide: [] },
    'pj-table':  { name: 1, total: 6, code: 0, wide: [2], wideTotal: true },
    'u-table':   { name: 0, total: 4, code: -1, wide: [] }
  };

  var css = document.createElement('style');
  css.textContent = [
    '@media (max-width: 600px) {',
    '  .mcards thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }',
    '  .mcards, .mcards tbody, .mcards tfoot { display: block; min-width: 0 !important; width: 100% !important; }',
    '  .mcards tr { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px 10px;',
    '    padding: 14px 14px; border-bottom: 1px solid var(--sep-l); }',
    '  .mcards tfoot tr { background: var(--sub-bg); }',
    '  .mcards td { display: block; padding: 0 !important; border: 0 !important; text-align: start !important;',
    '    white-space: normal !important; min-width: 0; }',
    '  .mcards td.m-name { order: 1; grid-column: 1 / 3; font-weight: 700; font-size: 15.5px; color: var(--text); line-height: 1.5; }',
    '  .mcards td.m-total { order: 2; grid-column: 3; text-align: end !important; font-size: 16px; color: var(--primary-d); }',
    '  .mcards td.m-total::before { content: attr(data-label); display: block; font-size: 12.5px; font-weight: 400; color: var(--muted); }',
    '  .mcards td.m-code { order: 3; grid-column: 1 / -1; font-size: 12.5px; color: var(--muted); margin-top: -6px; }',
    '  .mcards td.m-code::before { content: attr(data-label) " "; }',
    '  .mcards td.m-kv { order: 4; font-size: 14px; }',
    '  .mcards td.m-kv::before { content: attr(data-label); display: block; font-size: 12.5px; color: var(--muted); }',
    '  .mcards td.m-wide { grid-column: 1 / -1; }',
    '  .mcards td.m-empty { display: none; }',
    '  .mcards .share { display: inline-flex; align-items: center; gap: 6px; max-width: 100%; }',
    '  .mcards .share i { max-width: 32px; flex: none; }',
    '  .mcards.m-wide-total tr { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) max-content; }',
    '  .mcards.m-wide-total td.m-total { font-size: 15px; }',
    '}'
  ].join('\n');
  document.head.appendChild(css);

  function labelRows(table, cfg) {
    var heads = Array.prototype.map.call(table.tHead.rows[0].cells, function (c) { return c.textContent.trim(); });
    var rows = Array.prototype.slice.call(table.tBodies[0].rows);
    if (table.tFoot) rows = rows.concat(Array.prototype.slice.call(table.tFoot.rows));
    rows.forEach(function (tr) {
      if (tr.cells.length !== heads.length) return; // صف رسالة أو صف مدمج
      Array.prototype.forEach.call(tr.cells, function (td, i) {
        td.setAttribute('data-label', heads[i]);
        var cls = i === cfg.name ? 'm-name' : i === cfg.total ? 'm-total' : i === cfg.code ? 'm-code' : 'm-kv';
        td.classList.add(cls);
        if (cfg.wide.indexOf(i) >= 0) td.classList.add('m-wide');
        var t = td.textContent.trim();
        if (cls === 'm-kv' && (t === '' || t === '—')) td.classList.add('m-empty');
      });
    });
  }

  var tries = 0;
  (function init() {
    var done = 0;
    Object.keys(CFG).forEach(function (id) {
      var t = document.getElementById(id);
      if (!t || !t.tHead || !t.tBodies[0] || !t.tBodies[0].rows.length) return;
      done++;
      if (t.classList.contains('mcards')) return;
      t.classList.add('mcards');
      if (CFG[id].wideTotal) t.classList.add('m-wide-total');
      labelRows(t, CFG[id]);
      // الجداول تُعاد كتابتها عند البحث والتصفية و"عرض المزيد"
      new MutationObserver(function () { labelRows(t, CFG[id]); })
        .observe(t, { childList: true, subtree: true });
    });
    if (done < Object.keys(CFG).length && ++tries < 60) setTimeout(init, 150);
  })();
})();
