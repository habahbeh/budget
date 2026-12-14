/* دائري بقسمين داخل بطاقة "إجمالي النفقات": من كل 100 دينار، كم جاري وكم مشاريع. ملف منفصل بالكامل.
   لإلغائه: احذف السطر <script src="assets/split.js"></script> من index.html. */
(function () {
  const D = window.BUDGET_DATA && window.BUDGET_DATA[2027];
  if (!D) return;
  const R = D.summary.rows;
  const cur = R['النفقات الجارية']['2027_est'];
  const cap = R['النفقات الرأسمالية']['2027_est'];
  const tot = R['النفقات العامة']['2027_est'];
  if (Math.abs(cur + cap - tot) > 1000) return; // يجب أن يطابق المجموع الرسمي

  const capN = Math.round((cap / tot) * 100);
  const curN = 100 - capN;

  const css = document.createElement('style');
  css.textContent = `
    .split { display: flex; align-items: center; gap: 12px; margin-top: 10px; }
    .split svg { width: 58px; height: 58px; flex: none; transform: rotate(-90deg) scaleY(-1); }
    .split circle { fill: none; stroke-width: 7; }
    .split .s-cur { stroke: var(--primary); }
    .split .s-cap { stroke: var(--accent); }
    .split ul { list-style: none; margin: 0; padding: 0; font-size: .78rem; line-height: 1.6; color: var(--muted); }
    .split li { display: flex; align-items: center; gap: 6px; }
    .split li i { width: 9px; height: 9px; border-radius: 50%; flex: none; }
    .split li { white-space: nowrap; }
    @media (max-width: 560px) { .split svg { width: 44px; height: 44px; } .split { gap: 8px; } }
    .split li b { font-family: 'DM Sans', 'Cairo', sans-serif; color: var(--text); font-size: .9rem; }
    @media (prefers-reduced-motion: no-preference) {
      .split .s-cap { animation: split-in .9s cubic-bezier(.2,.7,.2,1) .3s backwards; }
      @keyframes split-in { from { stroke-dasharray: 0 100; } }
    }`;
  document.head.append(css);

  // دائرة محيطها 100 تقريباً (r = 15.915) حتى يكون الطول = النسبة مباشرة
  const html = `
    <div class="split" role="img" aria-label="من كل 100 دينار نفقات: ${curN} نفقات جارية و${capN} مشاريع رأسمالية">
      <svg viewBox="0 0 40 40" aria-hidden="true"><title>النفقات الجارية: رواتب وتشغيل وفوائد ودعم</title>
        <circle class="s-cur" cx="20" cy="20" r="15.915"></circle>
        <circle class="s-cap" cx="20" cy="20" r="15.915" stroke-dasharray="${capN} ${100 - capN}"></circle>
      </svg>
      <ul aria-hidden="true">
        <li><i style="background:var(--primary)"></i><b>${curN}</b> نفقات جارية</li>
        <li><i style="background:var(--accent)"></i><b>${capN}</b> مشاريع</li>
        <li style="font-size:.7rem">من كل 100 دينار</li>
      </ul>
    </div>`;

  const t0 = Date.now();
  (function wait() {
    const card = document.querySelector('#kpis .kpi');
    if (card && card.querySelector('.kpi-unit')) {
      card.querySelector('.kpi-unit').insertAdjacentHTML('afterend', html);
      return;
    }
    if (Date.now() - t0 < 5000) requestAnimationFrame(wait);
  })();
})();
