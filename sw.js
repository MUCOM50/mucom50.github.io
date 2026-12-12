// Service worker: يخزن واجهة التطبيق، ويستقبل الإشعارات (FCM) إذا مفعّلة
const CACHE = "mucom50-v352";
const XCACHE = "mucom50-xo-v1"; // خطوط Google ومكتبة Firebase: نخزنها حتى Hx50 تنفتح بدون نت
const SHELL = ["./", "index.html", "styles.css", "js/app.js", "js/diag.js", "js/data.js", "js/config.js", "js/state.js", "js/ui.js", "js/compose.js", "js/info.js", "js/tickets.js", "js/admin.js", "js/lectures.js", "js/site.js", "js/skin.js", "js/skinart.js", "js/lecture.js", "js/myfiles.js", "js/ai.js", "js/timetable.js", "js/qbank.js", "js/examscope.js", "js/spot.js", "js/bench.js", "js/absence.js", "js/fun.js", "js/grades.js", "js/mysubjects.js", "js/study.js", "js/upload.js", "js/focus.js", "js/zonecore.js", "js/games.js", "js/papers.js", "js/youtube.js", "js/lecai.js", "js/annimg.js", "js/help.js", "js/react.js", "js/static.js", "js/opsai.js", "js/aiq.js", "js/contrib.js", "ink.css", "js/reader.js", "js/overlay.js", "js/session.js", "js/inkdb.js", "js/inkgeo.js", "js/inkpdf.js", "js/inklib.js", "js/write.js", "write/", "write/index.html", "write/manifest.webmanifest", "write/icon-64.png", "write/icon-180.png", "write/icon-192.png", "write/icon-512.png", "write/icon-maskable-512.png", "js/tgimport.js", "js/aiproviders.js", "js/aibrain.js", "hx/", "hx/index.html", "hx/gate.js", "hx/app.js", "hx/cases.json", "hx/dict.json", "hx/logo.png", "hx/logo-light.png", "hx/icon-64.png", "hx/icon-180.png", "hx/icon-192.png", "hx/icon-512.png", "hx/icon-maskable-512.png", "hx/manifest.webmanifest", "data/games.json", "data/facts.json", "data/absence.json", "data/timetable.json", "data/exams.json", "manifest.webmanifest", "icons/icon-192.png", "icons/logo-160.webp", "icons/logo-320.webp", "icons/logo-512.webp", "icons/favicon.png", "icons/badge-96.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); // reload: مو من كاش المتصفح (حتى ما تنخزن نسخة قديمة بالإصدار الجديد)
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== XCACHE && k !== "mucom50-data").map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// الشبكة أولاً لملفات التطبيق، والمخزن احتياطاً بدون إنترنت
const XO = /^https:\/\/(fonts\.googleapis\.com\/|fonts\.gstatic\.com\/|www\.gstatic\.com\/firebasejs\/)/;
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  // ملفات خارجية ثابتة (خطوط، مكتبة Firebase بنسخة محددة): من المخزن أولاً، وإذا ما موجودة نجيبها ونخزنها
  if (e.request.method === "GET" && XO.test(e.request.url)) {
    e.respondWith(caches.open(XCACHE).then(async (c) => {
      const hit = await c.match(e.request); if (hit) return hit;
      const r = await fetch(e.request);
      if (r && (r.ok || r.type === "opaque")) c.put(e.request, r.clone()).catch(() => {});
      return r;
    }));
    return;
  }
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/__/")) return;
  // مكتبات ثابتة بالمستودع (pdf.js لقارئ الملازم) وصور img/ وأصوات الدراسة snd/ (أسماؤها بنسخة: -v1، -v2…): من المخزن أولاً وتبقى بين التحديثات
  if (u.pathname.startsWith("/vendor/") || u.pathname.startsWith("/img/") || u.pathname.startsWith("/snd/")) {
    e.respondWith(caches.open(XCACHE).then(async (c) => {
      const hit = await c.match(e.request, { ignoreSearch: true }); if (hit) return hit;
      const r = await fetch(e.request); if (r && r.ok) c.put(e.request, r.clone()).catch(() => {});
      return r;
    }));
    return;
  }
  // ملفات الاستيراد المشفّرة: دايماً من السيرفر، ولا تنخزن (حتى ما تطلع نسخة قديمة)
  if (/-import\.enc$/.test(u.pathname) || e.request.cache === "no-store") return;
  // ملف تطبيق الأندرويد وملفات التحقق (assetlinks): دايماً من السيرفر، حتى ما تنعطى نسخة قديمة
  if (/^\/(app|\.well-known|android)\//.test(u.pathname)) return;
  // no-cache: يتأكد من السيرفر كل مرة حتى التحديثات توصل فوراً
  const net = fetch(u.href, { cache: "no-cache", credentials: "same-origin" }).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; });
  const nav = e.request.mode === "navigate";
  const cached = () => caches.match(e.request, { ignoreSearch: true });
  // 🛡️ صفحة index.html بس للتنقّل — ملف JS أو CSS ما ينعطى HTML أبداً (چان يوكّف التطبيق كله: «text/html is not a valid JavaScript MIME type»)
  const fallback = () => cached().then((r) => r || (nav ? caches.match(u.pathname.startsWith("/hx/") ? "hx/index.html" : u.pathname.startsWith("/write") ? "write/index.html" : "index.html") : Response.error()));
  // 🛡️ ملفات JS: من الشبكة دائماً (كل الملفات من نفس النسخة)، والمخزن بس إذا ماكو نت — بدون «الأسرع يفوز» اللي يخلط نسخة قديمة ويا جديدة
  if (/\.m?js$/.test(u.pathname)) { e.respondWith(net.then((r) => (r.ok ? r : cached().then((c) => c || r))).catch(() => fallback())); return; }
  // باقي الملفات: نت الردهات ضعيف — إذا الشبكة تأخرت أكثر من 4 ثواني وعدنا نسخة مخزنة، نعرضها فوراً والتحديث يكمل بالخلفية
  const slow = new Promise((res) => setTimeout(() => cached().then((r) => r && res(r)), 4000));
  e.respondWith(Promise.race([net.catch(() => fallback()), slow]).then((r) => r || fallback()));
  e.waitUntil(net.catch(() => {}));
});
// الضغط على الإشعار: يفتح التبليغ نفسه؛ وأزرار الروابط (أندرويد) تفتح الرابط مباشرة
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.stopImmediatePropagation(); // حتى مكتبة Firebase ما تفتح نافذة ثانية
  const nd = e.notification.data || {}, fd = (nd.FCM_MSG && nd.FCM_MSG.data) || nd;
  const ext = e.action && fd[e.action];
  const link = ext || fd.link || (nd.FCM_MSG && nd.FCM_MSG.notification && nd.FCM_MSG.notification.click_action) || "./";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((cs) => {
    if (ext) return self.clients.openWindow(ext);
    const c = cs.find((x) => "focus" in x);
    if (c) { c.postMessage({ type: "open", link }); return c.focus(); }
    return self.clients.openWindow(link);
  }));
});

// إعدادات Firebase تجي من رابط التسجيل (sw.js?apiKey=...)
const P = new URL(self.location).searchParams;
if (P.get("apiKey")) {
  try {
    importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js", "https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");
    firebase.initializeApp({ apiKey: P.get("apiKey"), projectId: P.get("projectId"), messagingSenderId: P.get("messagingSenderId"), appId: P.get("appId") });
    firebase.messaging(); // يعرض الإشعار تلقائياً لما يكون التطبيق مسدود
  } catch (e) { /* بدون إنترنت أول مرة — عادي */ }
}

