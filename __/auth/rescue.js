// 🔐 إذا صفحة دخول Google علگت بـ «missing initial state» (مثلاً رجعت بنافذة غير اللي بدت بيها بالتلفون):
// بدل الصفحة البيضة بالإنكليزي، نطلّع رسالة واضحة وزر يرجّع للمنصة ويكمّل الدخول بنفس الصفحة.
// ينحقن بـ handler.html (workflow: auth-helpers). ما يسوي شي إذا الدخول ماشي طبيعي.
(function () {
  var tries = 0;
  function check() {
    var t = (document.body && document.body.innerText) || "";
    if (/missing initial state|sessionStorage is inaccessible/i.test(t)) return show();
    if (++tries < 30) setTimeout(check, 250);
  }
  function show() {
    var home = location.origin + "/?relogin=1";
    document.documentElement.setAttribute("dir", "rtl");
    document.documentElement.setAttribute("lang", "ar");
    document.body.style.cssText = "margin:0;background:#F6F2EA;min-height:100vh";
    document.body.innerHTML =
      '<div style="font-family:system-ui,-apple-system,Segoe UI,Tahoma,sans-serif;max-width:420px;margin:0 auto;padding:22vh 24px 24px;text-align:center;color:#2a2620">' +
      '<div style="font-size:44px;line-height:1">🔐</div>' +
      '<h2 style="margin:14px 0 8px;font-size:1.25rem">ما كمل تسجيل الدخول</h2>' +
      '<p style="line-height:1.8;color:#6b6255;margin:0 0 20px">صفحة Google رجعت بنافذة ثانية. اضغط الزر ونكمّل الدخول بنفس صفحة المنصة.</p>' +
      '<a href="' + home + '" style="display:inline-block;padding:13px 26px;border-radius:14px;background:#1f3b34;color:#fff;text-decoration:none;font-weight:700">كمّل تسجيل الدخول</a>' +
      '<p style="font-size:.8rem;color:#9a917f;margin-top:18px">إذا تكرر: سكّر التطبيق وافتحه من جديد.</p></div>';
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", check); else check();
})();
