// 🛟 حارس التشغيل: إذا ملفات التطبيق ما اشتغلت (ملف قديم بالكاش، أو النت انقطع بنص التحميل، أو صفحة بدل ملف)
//    → نمسح كاش التطبيق ونعيد التحميل وحدنا مرة وحدة. وإذا بعد 20 ثانية ما اشتغل: زر «تحديث التطبيق» للطالب.
//    (app.js يكتب window.__mucomBoot أول ما كل ملفاته تنحمل — يعني إذا موجود، التطبيق شغال وما نتدخل)
(function () {
  var KEY = "mucom50.heal", failed = false;
  // 🔄 نسخة جديدة نازلة من قبل وتنتظر: تشتغل هسة قبل ما تنرسم الصفحة (كلها بالتلفون، فالتحميل سريع)
  try { if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.getRegistration().then(function (r) {
    if (!r || !r.waiting) return; navigator.serviceWorker.addEventListener("controllerchange", function () { location.reload(); }, { once: true }); r.waiting.postMessage("skip");
  }).catch(function () {}); } catch (e) {}
  function booted() { return !!window.__mucomBoot; }
  function showBtn() {
    if (booted() || document.getElementById("boot-heal")) return;
    var b = document.createElement("button");
    b.id = "boot-heal"; b.type = "button"; b.textContent = "التطبيق ما اشتغل؟ اضغط هنا للتحديث";
    b.setAttribute("style", "position:fixed;left:50%;bottom:32px;transform:translateX(-50%);z-index:2147483647;padding:13px 20px;border:0;border-radius:14px;background:#2b2418;color:#f5ead2;font:600 15px system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.28)");
    b.onclick = function () { heal(false); };
    (document.body || document.documentElement).appendChild(b);
  }
  function heal(auto) {
    if (booted()) return;
    try { if (auto) { if (sessionStorage.getItem(KEY)) { showBtn(); return; } sessionStorage.setItem(KEY, String(Date.now())); } } catch (e) {}
    var jobs = [];
    try { if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); })); } catch (e) {}
    try { if (window.caches) jobs.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); })); } catch (e) {}
    Promise.all(jobs).catch(function () {}).then(function () { location.reload(); });
  }
  // فشل تحميل ملف JS، أو خطأ ربط بين الملفات (import/export)، أو صفحة HTML بدل ملف JS — قبل ما التطبيق يشتغل
  window.addEventListener("error", function (e) {
    if (booted()) return;
    // أي خطأ برمجي قبل ما التطبيق يشتغل (مثل SyntaxError بملف) أو فشل تحميل سكربت = التشغيل فشل. أخطاء الصور نتجاهلها
    var t = e && e.target, scriptEl = !!(t && t.tagName === "SCRIPT"), codeErr = !!(e && typeof e.message === "string" && e.message);
    if (scriptEl || codeErr) { failed = true; heal(true); }
  }, true);
  setTimeout(function () { if (!booted()) { if (failed) heal(true); else showBtn(); } }, 20000);
})();
