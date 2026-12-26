// Service worker: يخزن واجهة التطبيق (كل الملفات — المنصة تفتح بدون نت)، ويستقبل الإشعارات (FCM) إذا مفعّلة
// 📴 بدون نت: كل ملفات JS بـ SHELL (sitecheck يتأكد إن ماكو ملف ناقص)، وصور العملي (data/) تنحفظ بـ OFF وتتحدّث بالخلفية
const CACHE = "mucom50-v475";
const XCACHE = "mucom50-xo-v1"; // خطوط Google ومكتبة Firebase: نخزنها حتى Hx50 تنفتح بدون نت
const OFF = "mucom50-off-v1"; // 📴 محتوى الدراسة الثقيل (صور العملي وملفاته): يبقى بين التحديثات
const FB = "https://www.gstatic.com/firebasejs/10.12.2/"; // نفس FB_VER بـ data.js — نخزن المكتبة حتى المنصة تفتح بدون نت حتى لو المخزن انمسح
const SHELL = ["./", "index.html", "styles.css", "glass.css", "js/glassfx.js", "js/app.js", "js/move.js", "js/diag.js", "js/data.js", "js/config.js", "js/state.js", "js/ui.js", "js/compose.js", "js/info.js", "js/tickets.js", "js/admin.js", "js/ctl.js", "js/pathx.js", "js/pxhall.js", "js/lectures.js", "js/site.js", "js/skin.js", "js/skinart.js", "js/nvx.js", "js/nvxfx.js", "js/nvxdata.js", "js/nvxarch.js", "js/nvxfile.js", "js/evidence.js", "js/babylon.js", "js/babtex.js", "js/babdata.js", "js/babcal.js", "js/babcity.js", "js/babshell.js", "js/babplan.js", "js/bablife.js", "js/babfx.js", "js/babsky.js", "js/babui.js", "js/lecture.js", "js/myfiles.js", "js/ai.js", "js/timetable.js", "js/qbank.js", "js/qsnap.js", "js/whatsnew.js", "js/examscope.js", "js/spot.js", "js/bench.js", "js/absence.js", "js/fun.js", "js/grades.js", "js/mysubjects.js", "js/study.js", "js/upload.js", "js/focus.js", "js/zonecore.js", "js/games.js", "js/papers.js", "js/youtube.js", "js/lecai.js", "js/annimg.js", "js/help.js", "js/react.js", "js/static.js", "js/opsai.js", "js/aiq.js", "js/contrib.js", "ink.css", "js/reader.js", "js/overlay.js", "js/session.js", "js/inkdb.js", "js/inkgeo.js", "js/inkpdf.js", "js/inklib.js", "js/write.js", "write/", "write/index.html", "write/manifest.webmanifest", "write/icon-64.png", "write/icon-180.png", "write/icon-192.png", "write/icon-512.png", "write/icon-maskable-512.png", "js/tgimport.js", "js/aiproviders.js", "js/aibrain.js", "hx/", "hx/index.html", "hx/gate.js", "hx/app.js", "hx/cases.json", "hx/dict.json", "hx/logo.png", "hx/logo-light.png", "hx/icon-64.png", "hx/icon-180.png", "hx/icon-192.png", "hx/icon-512.png", "hx/icon-maskable-512.png", "hx/manifest.webmanifest", "data/games.json", "data/facts.json", "data/absence.json", "data/timetable.json", "data/exams.json", "manifest.webmanifest", "icons/icon-192.png", "icons/logo-160.webp", "icons/logo-320.webp", "icons/logo-512.webp", "icons/favicon.png", "icons/badge-96.png", "js/frame.js", "js/boot-guard.js", "js/ambient.js", "js/soundscape.js", "js/soundhq.js", "js/studio.js", "js/studymode.js", "js/studylab.js", "js/examhub.js", "js/hub-para2.js", "js/hub-para2-q18.js", "js/vault.js", "js/mistakes.js", "js/trap.js", "js/speak.js", "js/trl.js", "js/zbda.js", "js/trcheck.js", "js/notepad.js", "js/fullscreen.js", "js/pointx.js", "js/inkdraw.js", "js/slides.js", "js/seminars.js", "js/mine.js", "js/zcoach.js", "js/zeve.js", "js/zgame.js", "js/zicons.js", "js/zisland.js", "js/zlab.js", "js/scope3d.js", "js/scopeui.js", "js/pdfgrades.js", "js/health.js", "js/rt.js", "js/santa.js", "js/fireworks.js", "js/fwscene.js", "js/xmas.js", "js/xmas3d.js", "js/xmasfun.js", "js/xmasgames.js", "js/net.js", "js/offline.js", "js/eli.js", "js/eli3.js", "js/decode.js", "decode.css", "icons/apple-touch-icon.png", "icons/icon-512.png"];

self.addEventListener("install", (e) => {
  // no-cache: المتصفح يسأل السيرفر عن كل ملف (ETag) — الملف اللي ما تغيّر يرجع «304» بدون تنزيل، والمتغيّر بس ينزل.
  // (چانت reload: كل تحديث ينزّل كل الملفات من جديد). بكلتا الحالتين ما تنخزن نسخة قديمة بالإصدار الجديد.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: "no-cache" })))).then(() => self.skipWaiting()));
  e.waitUntil(caches.open(XCACHE).then((c) => Promise.all(["firebase-app.js", "firebase-auth.js", "firebase-firestore.js"].map(async (f) => { if (!(await c.match(FB + f))) { const r = await fetch(FB + f); if (r.ok) await c.put(FB + f, r); } }))).catch(() => {}));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== XCACHE && k !== OFF && k !== "mucom50-data").map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// الشبكة أولاً لملفات التطبيق، والمخزن احتياطاً بدون إنترنت
let slowUntil = 0;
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
  // 🧠 /brain/ = مجسم «العقل» (حسن وأحمد بس): صفحة مستقلة — الـ service worker ما يلمسها ولا يخزنها
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/__/") || u.pathname.startsWith("/brain/") || u.pathname.startsWith("/move/")) return;   // 🚚 /move/ = صفحة النقل (مستقلة، js/move.js)
  // مكتبات ثابتة بالمستودع (pdf.js لقارئ الملازم) وصور img/ وأصوات الدراسة snd/ (أسماؤها بنسخة: -v1، -v2…): من المخزن أولاً وتبقى بين التحديثات
  if (u.pathname.startsWith("/vendor/") || u.pathname.startsWith("/img/") || u.pathname.startsWith("/snd/")) {
    e.respondWith(caches.open(XCACHE).then(async (c) => {
      const hit = await c.match(e.request, { ignoreSearch: true }); if (hit) return hit;
      const r = await fetch(e.request); if (r && r.ok) c.put(e.request, r.clone()).catch(() => {});
      return r;
    }));
    return;
  }
  // 📴 صور العملي وملفاته (data/…): من المخزن فوراً إذا موجودة، وتتحدّث بالخلفية — فتشتغل بدون نت بعد أول مرة (أو بعد «📥 جهّز»)
  if (/^\/data\/.+\.(webp|png|jpe?g|gif|svg|pdf|mp3|m4a)$/i.test(u.pathname)) {
    e.respondWith(caches.open(OFF).then(async (c) => {
      const hit = await c.match(e.request, { ignoreSearch: true });
      const fresh = fetch(e.request).then((r) => { if (r && r.status === 200) c.put(e.request, r.clone()).catch(() => {}); return r; });
      if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; }
      return fresh;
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
  //    📶 نت ضعيف جداً (الملف ما رد خلال 7 ثواني) وعدنا نسخة: نكمل من المخزن دقيقة كاملة لكل الملفات (نسخة وحدة، بلا خلط)
  if (/\.m?js$/.test(u.pathname)) {
    e.respondWith((async () => {
      const c = await cached();
      if (c && Date.now() < slowUntil) { e.waitUntil(net.catch(() => {})); return c; }
      const r = c ? await Promise.race([net.catch(() => null), new Promise((res) => setTimeout(() => res("slow"), 7000))]) : await net.catch(() => null);
      if (r === "slow") { slowUntil = Date.now() + 6e4; e.waitUntil(net.catch(() => {})); return c; }
      if (r && r.ok) return r;
      return c || r || fallback();
    })());
    return;
  }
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
  const own = /\/brain\//.test(link);   // 🧠 رابط مجسم العقل (بيه المفتاح): ينفتح بنافذته، مو داخل المنصة
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((cs) => {
    if (ext || own) return self.clients.openWindow(ext || link);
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

