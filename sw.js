// Service worker: يخزن واجهة التطبيق، ويستقبل الإشعارات (FCM) إذا مفعّلة
const CACHE = "mucom50-v87";
const SHELL = ["./", "index.html", "styles.css", "js/app.js", "js/data.js", "js/config.js", "js/state.js", "js/ui.js", "js/compose.js", "js/info.js", "js/tickets.js", "js/admin.js", "js/lectures.js", "js/site.js", "js/lecture.js", "js/ai.js", "js/timetable.js", "js/qbank.js", "js/examscope.js", "js/absence.js", "js/fun.js", "js/grades.js", "js/study.js", "js/upload.js", "js/focus.js", "js/games.js", "js/papers.js", "js/youtube.js", "js/lecai.js", "js/annimg.js", "js/help.js", "js/react.js", "js/static.js", "data/games.json", "data/facts.json", "data/absence.json", "data/timetable.json", "data/exams.json", "manifest.webmanifest", "icons/icon-192.png", "icons/logo-160.webp", "icons/logo-320.webp", "icons/favicon.png"];

// إعدادات Firebase تجي من رابط التسجيل (sw.js?apiKey=...)
const P = new URL(self.location).searchParams;
if (P.get("apiKey")) {
  try {
    importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js", "https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");
    firebase.initializeApp({ apiKey: P.get("apiKey"), projectId: P.get("projectId"), messagingSenderId: P.get("messagingSenderId"), appId: P.get("appId") });
    firebase.messaging(); // يعرض الإشعار تلقائياً لما يكون التطبيق مسدود
  } catch (e) { /* بدون إنترنت أول مرة — عادي */ }
}

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// الشبكة أولاً لملفات التطبيق، والمخزن احتياطاً بدون إنترنت
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/__/")) return;
  // no-cache: يتأكد من السيرفر كل مرة حتى التحديثات توصل فوراً
  e.respondWith(
    fetch(u.href, { cache: "no-cache", credentials: "same-origin" }).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html")))
  );
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const link = (e.notification.data && (e.notification.data.FCM_MSG?.notification?.click_action || e.notification.data.link)) || "./";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((cs) => {
    for (const c of cs) if ("focus" in c) return c.focus();
    return self.clients.openWindow(link);
  }));
});
