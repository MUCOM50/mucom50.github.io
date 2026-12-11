// 🛡️ منع تضمين المنصة داخل موقع ثاني (clickjacking): إذا الصفحة بإطار من موقع غريب ما تنعرض، وتحاول تطلع للأعلى.
// (GitHub Pages ما يسمح بهيدر X-Frame-Options، و frame-ancestors ما يشتغل بالـ meta — فهذا البديل. إطارات المنصة نفسها عادي.)
(function () {
  var ok = false;
  try { ok = window.top === window.self || window.top.location.origin === window.location.origin; } catch (e) { ok = false; }
  if (ok) return;
  document.documentElement.style.setProperty("display", "none", "important");
  try { window.top.location = window.location.href; } catch (e) {}
})();
// 💜 شكل المنصة («ذهبي» الأصلي أو «بنفسجي»): نطبّقه هنا قبل ما الصفحة تنرسم حتى ما ترمش — بالمنصة الرئيسية بس
(function () {
  try {
    if (!/^\/(index\.html)?$/.test(location.pathname) || localStorage.getItem("mucom50.skin") !== "plum") return;
    document.documentElement.setAttribute("data-skin", "plum");
    var l = document.createElement("link"); l.rel = "stylesheet"; l.id = "f-skin";
    l.href = "https://fonts.googleapis.com/css2?family=Cairo:wght@600;700;800;900&display=swap";
    document.head.appendChild(l);
  } catch (e) {}
})();
