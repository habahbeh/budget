/* شريط "نسخة تجريبية" للنشر على GitHub Pages.
   لإزالته عند النشر الرسمي: احذف سطر هذا الملف وسطر robots noindex من index.html */
(function () {
  var css = '.pv-bar{background:#fff4d6;color:#5c4400;border-bottom:1px solid #e8d49a;' +
    'font-size:14px;line-height:1.6;text-align:center;padding:7px 14px;font-weight:600}' +
    '@media(max-width:600px){.pv-bar{font-size:13px;padding:6px 10px}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var bar = document.createElement('div');
  bar.className = 'pv-bar'; bar.setAttribute('role', 'note');
  bar.textContent = 'نسخة تجريبية للمراجعة، وليست الموقع الرسمي لدائرة الموازنة العامة';
  var h = document.querySelector('header'); h.parentNode.insertBefore(bar, h);
})();
