// 🛡️ منع تضمين المنصة داخل موقع ثاني (clickjacking): إذا الصفحة بإطار من موقع غريب ما تنعرض، وتحاول تطلع للأعلى.
// (GitHub Pages ما يسمح بهيدر X-Frame-Options، و frame-ancestors ما يشتغل بالـ meta — فهذا البديل. إطارات المنصة نفسها عادي.)
(function () {
  var ok = false;
  try { ok = window.top === window.self || window.top.location.origin === window.location.origin; } catch (e) { ok = false; }
  if (ok) return;
  document.documentElement.style.setProperty("display", "none", "important");
  try { window.top.location = window.location.href; } catch (e) {}
})();
