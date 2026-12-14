/* قائمة الموبايل والتابلت (أقل من 980px)، حيث تختفي القائمة العلوية:
   زر ☰ في الشريط العلوي يفتح لوحة بكل الأقسام، ويُلوَّن فيها القسم الحالي.
   الروابط منسوخة من القائمة العلوية نفسها.
   للإلغاء: احذف سطر <script src="assets/mobile-nav.js"></script> من index.html. */
(function () {
  'use strict';
  var nav = document.querySelector('.topnav');
  var header = document.querySelector('.topbar');
  var row = header && header.querySelector('.topbar-in');
  if (!nav || !row) return;

  var css = document.createElement('style');
  css.textContent = [
    '.mbtn, .mmenu { display: none; }',
    '@media (max-width: 980px) {',
    '  .mbtn { display: grid; place-items: center; width: 44px; height: 44px; flex: none; cursor: pointer;',
    '    background: rgba(255,255,255,.06); border: 1px solid rgba(168,219,231,.35); border-radius: 10px; color: #fff; }',
    '  .mbtn:focus-visible { outline: 2px solid var(--accent-l); outline-offset: 2px; }',
    '  .mbtn svg { width: 22px; height: 22px; }',
    '  .mbtn .x { display: none; }',
    '  .mbtn[aria-expanded="true"] .x { display: block; }',
    '  .mbtn[aria-expanded="true"] .bars { display: none; }',
    '  .mmenu[data-open] { display: block; border-top: 1px solid rgba(168,219,231,.18);',
    '    max-height: calc(100vh - 64px); overflow-y: auto; padding: 12px 16px 18px; }',
    '  .mmenu h4 { margin: 6px 4px 8px; font-size: 12.5px; font-weight: 600; color: var(--accent-l); opacity: .9; }',
    '  .mmenu ul { list-style: none; margin: 0 0 8px; padding: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }',
    '  .mmenu a { display: block; color: #e6f2f5; text-decoration: none; font-size: 15px; padding: 12px 14px;',
    '    border-radius: 10px; background: rgba(255,255,255,.06); }',
    '  .mmenu a.on { background: var(--accent); color: var(--primary-d); font-weight: 700; }',
    '  .mmenu a:focus-visible { outline: 2px solid var(--accent-l); outline-offset: 2px; }',
    '}'
  ].join('\n');
  document.head.appendChild(css);

  // الزر
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'mbtn';
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-controls', 'mmenu');
  btn.setAttribute('aria-label', 'قائمة الأقسام');
  btn.innerHTML =
    '<svg class="bars" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>' +
    '<svg class="x" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  row.appendChild(btn);

  // اللوحة: مجموعتان كما في الصفحة (ببساطة / التفاصيل)
  var menu = document.createElement('nav');
  menu.className = 'mmenu';
  menu.id = 'mmenu';
  menu.setAttribute('aria-label', 'أقسام الصفحة');
  var groups = [[]];
  Array.prototype.forEach.call(nav.children, function (el) {
    if (el.tagName === 'A') groups[groups.length - 1].push([el.getAttribute('href'), el.textContent.trim()]);
    else if (el.classList.contains('nav-sep')) groups.push([]);
  });
  var titles = ['الموازنة ببساطة', 'التفاصيل الكاملة'];
  var links = [];
  function build() {
    menu.innerHTML = '';
    links = [];
    groups.forEach(function (g, i) {
      if (!g.length) return;
      var h = document.createElement('h4'); h.textContent = titles[i] || '';
      var ul = document.createElement('ul');
      g.forEach(function (it) {
        var li = document.createElement('li'), a = document.createElement('a');
        a.href = it[0]; a.textContent = it[1];
        li.appendChild(a); ul.appendChild(li); links.push(a);
      });
      menu.appendChild(h); menu.appendChild(ul);
    });
  }
  build();
  header.appendChild(menu);

  // قسم "لو كانت الموازنة عائلة" يُضاف لاحقاً من family.js
  var tries = 0;
  (function addFamily() {
    if (document.getElementById('family')) {
      var g = groups[0], at = 0;
      g.forEach(function (it, i) { if (it[0] === '#revenue') at = i + 1; });
      g.splice(at || g.length, 0, ['#family', 'مثال العائلة']);
      build(); mark();
      return;
    }
    if (++tries < 40) setTimeout(addFamily, 150);
  })();

  function open() {
    menu.setAttribute('data-open', '');
    btn.setAttribute('aria-expanded', 'true');
    mark();
  }
  function close(focusBtn) {
    if (!menu.hasAttribute('data-open')) return;
    menu.removeAttribute('data-open');
    btn.setAttribute('aria-expanded', 'false');
    if (focusBtn) btn.focus();
  }
  btn.addEventListener('click', function () {
    if (menu.hasAttribute('data-open')) close(); else open();
  });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(true); });
  document.addEventListener('click', function (e) { if (!header.contains(e.target)) close(); });
  window.addEventListener('resize', function () { if (innerWidth > 980) close(); });

  // تلوين القسم الحالي داخل اللوحة
  function mark() {
    var line = row.getBoundingClientRect().bottom + 24, best = null;
    links.forEach(function (a) {
      var sec = document.querySelector(a.getAttribute('href'));
      if (sec && sec.getBoundingClientRect().top <= line) best = a;
      a.classList.remove('on'); a.removeAttribute('aria-current');
    });
    if (best) { best.classList.add('on'); best.setAttribute('aria-current', 'true'); }
  }
})();
