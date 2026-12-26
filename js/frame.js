// 🛡️ منع تضمين المنصة داخل موقع ثاني (clickjacking): إذا الصفحة بإطار من موقع غريب ما تنعرض، وتحاول تطلع للأعلى.
// (GitHub Pages ما يسمح بهيدر X-Frame-Options، و frame-ancestors ما يشتغل بالـ meta — فهذا البديل. إطارات المنصة نفسها عادي.)
(function () {
  var ok = false;
  try { ok = window.top === window.self || window.top.location.origin === window.location.origin; } catch (e) { ok = false; }
  if (ok) return;
  document.documentElement.style.setProperty("display", "none", "important");
  try { window.top.location = window.location.href; } catch (e) {}
})();
// 🎞️🏛️ شكل المنصة («ذهبي» الأصلي أو «NORVIXO» أو «بابِلِم»): نطبّقه هنا قبل ما الصفحة تنرسم حتى ما ترمش — بالمنصة الرئيسية بس
// («البنفسجي» انشال 15/12 بطلب حسن: اللي چان مختاره ينتقل لـ NORVIXO)
(function () {
  try {
    var v = localStorage.getItem("mucom50.skin");
    if (v === "plum") { v = "norvixo"; localStorage.setItem("mucom50.skin", v); }
    if (!(v === "glass" ? /^\/(write\/)?(index\.html)?$/ : /^\/(index\.html)?$/).test(location.pathname) || (v !== "norvixo" && v !== "babylon" && v !== "glass")) return;
    document.documentElement.setAttribute("data-skin", v);
    if (v === "glass") return;   // 🫧 بلا خط زايد
    var l = document.createElement("link"); l.rel = "stylesheet"; l.id = "f-skin";
    l.href = v === "norvixo" ? "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&display=swap"
      : "https://fonts.googleapis.com/css2?family=Reem+Kufi:wght@500;600;700&display=swap";
    document.head.appendChild(l);
  } catch (e) {}
})();
