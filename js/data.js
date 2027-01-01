// طبقة البيانات: Firebase الحقيقي أو الوضع التجريبي — نفس الواجهة للاثنين
import { firebaseConfig, GROUP_LAYOUT } from "./config.js";

export const MAIN_GROUPS = Object.keys(GROUP_LAYOUT);
export const GROUPS = MAIN_GROUPS.flatMap((m) => Array.from({ length: GROUP_LAYOUT[m] }, (_, i) => m + (i + 1)));
export const SERIES = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".slice(0, GROUPS.length); // A1=A ... B6=L
export const TARGETS = ["all", ...MAIN_GROUPS, ...GROUPS];
export const STAGE_NAMES = { 1: "الأولى", 2: "الثانية", 3: "الثالثة", 4: "الرابعة", 5: "الخامسة", 6: "السادسة" };
export const CATEGORIES = { urgent: "عاجل", absence: "إنذارات الغياب", exams: "امتحانات", results: "النتائج", lectures: "محاضرات", reg: "التسجيل", general: "عام" };
export const ROLES = { admin: "ممثل", assistant: "مساعد", leader: "قائد كروب", student: "طالب" };
export const TICKET_TYPES = { question: "سؤال", grade: "اعتراض درجة", complaint: "شكوى", suggestion: "اقتراح", other: "أخرى" };
export const TICKET_STATUS = { open: "جديد", progress: "قيد المتابعة", closed: "منتهي" };
export const EVENT_TYPES = { exam: "امتحان", deadline: "موعد تسليم", event: "فعالية", holiday: "عطلة" };
export const PAGE = 15; // تبليغات أقل بكل فتحة = قراءات أقل (والباقي بزر «عرض الأقدم»)

const FB_VER = "10.12.2";
/* ---------- وضع الضغط ----------
   إذا Firestore رجّع «الحصة خلصت» (resource-exhausted) أو ما يرد: نقرا من النسخة المحفوظة بالتلفون أول
   لمدة 10 دقايق، ونبلّغ الواجهة (شريط هادئ). بعدها نرجع نجرب السيرفر وحدنا. */
let PRESS = 0, PRESS_KIND = "";
const BAD = { "resource-exhausted": "quota", unavailable: "net", "deadline-exceeded": "net" };
export const pressured = () => Date.now() - PRESS < 10 * 6e4;
export const pressureKind = () => (pressured() ? PRESS_KIND : "");
export const notePressure = (e) => pressure(e);
function pressure(e) {
  const k = e && BAD[e.code]; if (!k) return;
  const was = pressured(); PRESS = Date.now();
  if (k === "quota" || !was) PRESS_KIND = k; // «الحصة خلصت» تبقى هي السبب لحد ما تنتهي المدة
  try { window.dispatchEvent(new CustomEvent("mucom:pressure", { detail: { kind: PRESS_KIND, code: e.code } })); } catch {}
}
// الدخول بنفس الصفحة (بدل نافذة منبثقة): بالتلفون والآيباد والتطبيق المثبّت — بشرط ملفات الدخول على نفس النطاق
export function redirectFirst(cfg, env = globalThis) {
  try {
    if (!cfg || cfg.authDomain !== env.location.hostname) return false;
    const n = env.navigator || {}, ua = n.userAgent || "";
    const touchMac = /Macintosh/.test(ua) && n.maxTouchPoints > 1; // آيباد يعرّف نفسه Mac
    const app = (env.matchMedia && (env.matchMedia("(display-mode: standalone)").matches || env.matchMedia("(display-mode: fullscreen)").matches)) || n.standalone === true || String(env.document && env.document.referrer).startsWith("android-app://");
    return /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || touchMac || !!app;
  } catch { return false; }
}
// يتحدد عند الإقلاع: إعدادات config.js، أو تلقائياً من Firebase Hosting، وإلا وضع تجريبي
const AUTH_HOSTS = ["mucom50.github.io", "mucom50.whitecoatclub.org", "test.whitecoatclub.org"];
export let DEMO = true;
export let CONFIG = null;

async function resolveConfig() {
  if (new URLSearchParams(location.search).has("demo")) return null;
  let cfg = firebaseConfig.apiKey && firebaseConfig.projectId ? { ...firebaseConfig } : null;
  if (!cfg) {
    // Firebase Hosting يوفّر الإعدادات تلقائياً بهذا الرابط
    try { const r = await fetch("/__/firebase/init.json", { cache: "no-store" }); if (r.ok) { const j = await r.json(); if (j.apiKey) cfg = j; } } catch {}
  }
  // على نطاق Firebase نفسه نخلي الدخول من نفس النطاق (يحل مشاكل Safari/iPhone)
  if (cfg && /\.(web\.app|firebaseapp\.com)$/.test(location.hostname)) cfg.authDomain = location.hostname;
  // 🚚 العنوان الجديد (mucom50.whitecoatclub.org والتجربة test.): ملفات الدخول __/auth/ تنشر وياه، فالدخول من نفس العنوان مثل القديم (.github/MOVE.md)
  if (cfg && AUTH_HOSTS.includes(location.hostname)) cfg.authDomain = location.hostname;
  return cfg;
}

// قيم خاصة تُحوَّل عند الكتابة
export const NOW = Object.freeze({ __now: true });
export const INC = (n) => ({ __inc: n });     // زيادة/نقصان ذرّي (increment)          // وقت السيرفر
export const UNION = (...xs) => ({ __union: xs }); // إضافة لقائمة بدون تكرار (arrayUnion) — ذرّية، وما تضيع إضافة أحد
export const REMOVE = (...xs) => ({ __remove: xs }); // شيل عناصر من قائمة (arrayRemove) — ذرّي
export const ts = (ms) => (ms == null ? null : { __ts: ms }); // وقت محدد
export const DEL = Object.freeze({ __del: true }); // مسح حقل (deleteField) — ويا update و«a.b» يمسح حقل جوّا خريطة

// علامة «هالجهاز چان داخل» (cookie ما ينمسح بضيق الذاكرة + localStorage). تنشال بس لما الطالب يطلع بنفسه — session.js
export function sessMark(on) {
  try { document.cookie = on ? "m50s=1; Max-Age=34560000; Path=/; SameSite=Lax; Secure" : "m50s=; Max-Age=0; Path=/; SameSite=Lax; Secure"; } catch {}
  try { on ? localStorage.setItem("mucom50.was", String(Date.now())) : localStorage.removeItem("mucom50.was"); } catch {}
}
// 🩺 مشاكل الدخول تصير قبل ما يتحمّل ملف الطالب (diag.js يحتاجه للإرسال): نخزنها بالتلفون وتنرسل أول ما يدخل
export function diagNote(msg, src = "js/data.js") {
  try { const q = JSON.parse(localStorage.getItem("mucom50.diagq") || "[]"); q.push({ t: Date.now(), msg: String(msg).slice(0, 300), src }); localStorage.setItem("mucom50.diagq", JSON.stringify(q.slice(-6))); } catch {}
  try { dispatchEvent(new Event("mucom:diagq")); } catch {}
}
// 🌐 متصفح داخل تطبيق (تلگرام، انستا، فيسبوك، تيك توك…): Google يمنع الدخول بيه، وتخزينه منفصل فالطالب يطلع وحده
export function inAppBrowser(ua = (typeof navigator !== "undefined" && navigator.userAgent) || "") {
  if (/FBAN|FBAV|FB_IAB|Instagram|Line\/|Snapchat|musical_ly|TikTok|Bytedance|Twitter|Telegram|MicroMessenger/.test(ua)) return true;
  return /Android/.test(ua) && /; wv\)/.test(ua);
}
const LIN = "mucom50.lin"; // «بدا يسجل دخول»: وقت الضغطة + الطريقة، حتى نعرف إذا الدخول بطيء أو ضاع بالطريق
const linGet = () => { try { return JSON.parse(localStorage.getItem(LIN) || "null"); } catch { return null; } };
const linSet = (v) => { try { v ? localStorage.setItem(LIN, JSON.stringify(v)) : localStorage.removeItem(LIN); } catch {} };
export async function createApi(opts = {}) {
  CONFIG = await resolveConfig();
  DEMO = !CONFIG;
  return DEMO ? demoApi() : firebaseApi(CONFIG, opts);
}

/* =================================================================
   Firebase
   ================================================================= */
async function firebaseApi(firebaseConfig, opts = {}) {
  const base = `https://www.gstatic.com/firebasejs/${FB_VER}`;
  const [{ initializeApp }, A, F] = await Promise.all([
    import(`${base}/firebase-app.js`), import(`${base}/firebase-auth.js`), import(`${base}/firebase-firestore.js`)
  ]);
  const app = initializeApp(firebaseConfig);
  // 🔐 الجلسة بـ localStorage أولاً، وبعدها IndexedDB: لما ذاكرة التلفون تضيق المتصفح يمسح IndexedDB (وتطلع الجلسة وياه)
  // بس localStorage ما ينمسح. Firebase ينقل الجلسة الموجودة وحده من IndexedDB أول مرة — محد يطلع من حسابه.
  let auth = null;
  // ⚡ الفتح السريع (1/1/2027): الطالب داخل من قبل وماكو رجعة من Google بالنص ← بلا RES بالبداية. وياه المكتبة بالتلفونات تنزّل ملفات Google
  //    (apis.google.com + __/auth/iframe) وتنتظرها بكل فتحة قبل ما تكول «هذا الطالب داخل». ينعطى بس لمن يدخل أو يطلب إذن.
  const RES = A.browserPopupRedirectResolver, AK = `${firebaseConfig.apiKey}:[DEFAULT]`;
  const saved = (() => { try { const x = JSON.parse(localStorage.getItem("firebase:authUser:" + AK) || "null"); return x && x.uid && x.stsTokenManager && x.stsTokenManager.refreshToken ? x : null; } catch { return null; } })();
  const back = (() => { try { return !!(sessionStorage.getItem("firebase:pendingRedirect:" + AK) || sessionStorage.getItem("firebase:redirectUser:" + AK) || sessionStorage.getItem("mucom50.gwant")); } catch { return true; } })();
  const quick = !!(saved && !saved._redirectEventId && !back && !linGet());
  const per = [A.browserLocalPersistence, A.indexedDBLocalPersistence, A.browserSessionPersistence];
  if (A.initializeAuth && A.browserPopupRedirectResolver && per.every(Boolean)) {
    try { auth = A.initializeAuth(app, { persistence: per, ...(quick ? {} : { popupRedirectResolver: RES }) }); } catch (e) { console.warn("auth init", e); }
  }
  if (!auth) auth = A.getAuth(app); // الافتراضي (IndexedDB أولاً) — نفس السابق
  // Hx50 يستعمل ذاكرة مؤقتة بس، حتى ما يتزاحم ويا المنصة على قاعدة بيانات المتصفح (IndexedDB) ويعلّگها
  let S_lostRedirect = false; // رجع من Google بدون ما يكمل الدخول (صفحة الدخول تشرحله)
  const db = F.initializeFirestore(app, { localCache: opts.memory ? F.memoryLocalCache() : F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
  const provider = new A.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  // إذا الدخول بنفس الصفحة رجع بخطأ: نبيّنه للطالب بدل ما يرجع للصفحة الأولى بصمت
  // 📎 رجعنا من Google بعد إذن إضافي (مثل Drive للملفات): نحفظ التوكن بالجلسة (ساعة) — بدون ما نلمس الدخول نفسه
  const gWant = () => { try { const w = JSON.parse(sessionStorage.getItem("mucom50.gwant") || "null"); sessionStorage.removeItem("mucom50.gwant"); return w; } catch { return null; } };
  if (!quick) A.getRedirectResult(auth).then((r) => {
    const w = gWant(); if (!w || !r || r.operationType !== "reauthenticate" || Date.now() - (w.at || 0) > 10 * 6e4) return; // بس رجعة إذن Drive (مو دخول عادي)
    const c = A.GoogleAuthProvider.credentialFromResult(r);
    if (c && c.accessToken) try { sessionStorage.setItem("mucom50.gtok.me", JSON.stringify({ t: c.accessToken, exp: Date.now() + 55 * 6e4, uid: r.user.uid, scope: w.scope })); } catch {}
  }).catch((e) => {
    if (gWant()) { try { sessionStorage.setItem("mucom50.gerr", String((e && e.code) || "x")); } catch {} return; } // إذن Drive ما كمل: صفحة المحاضرة تبيّنه
    const c = (e && e.code) || ""; console.warn("redirect", e);
    if (!c || /no-auth-event|redirect-cancelled|popup-closed/.test(c)) return;
    if (!(/network/.test(c) && navigator.onLine === false)) diagNote(`login:redirect ${c}`.slice(0, 120));
    if (/network/.test(c) && typeof navigator !== "undefined" && navigator.onLine === false) return; // 📴 بدون نت: مو خطأ دخول (الجلسة محفوظة)
    const msg = /network/.test(c) ? "النت ضعيف وما كمل الدخول — جرّب مرة ثانية" : /unauthorized-domain/.test(c) ? "الدخول من هذا الرابط مو مفعّل — افتح mucom50.github.io" : "ما كمل تسجيل الدخول — جرّب مرة ثانية";
    setTimeout(() => import("./ui.js").then((m) => m.toast(msg, "err")).catch(() => {}), 1200);
  });

  const isDoc = (p) => p.split("/").length % 2 === 0;
  const ref = (p) => (isDoc(p) ? F.doc(db, p) : F.collection(db, p));
  const out = (v) => {
    if (v == null) return v;
    if (typeof v.toMillis === "function") return v.toMillis();
    if (Array.isArray(v)) return v.map(out);
    if (typeof v === "object") { const o = {}; for (const k in v) o[k] = out(v[k]); return o; }
    return v;
  };
  const inn = (v) => {
    if (v == null) return v;
    if (v === NOW || v.__now) return F.serverTimestamp();
    if (typeof v === "object" && "__inc" in v) return F.increment(v.__inc);
    if (typeof v === "object" && "__union" in v) return F.arrayUnion(...v.__union.map(inn));
    if (typeof v === "object" && "__remove" in v) return F.arrayRemove(...v.__remove.map(inn));
    if (typeof v === "object" && "__ts" in v) return F.Timestamp.fromMillis(v.__ts);
    if (typeof v === "object" && v.__del) return F.deleteField();
    if (Array.isArray(v)) return v.map(inn);
    if (typeof v === "object") { const o = {}; for (const k in v) o[k] = inn(v[k]); return o; }
    return v;
  };
  const snapDoc = (d) => ({ id: d.id, ...out(d.data({ serverTimestamps: "estimate" })) });
  const buildQ = (p, spec = {}) => {
    const parts = [];
    (spec.where || []).forEach(([f, op, v]) => parts.push(F.where(f === "__id__" ? F.documentId() : f, op, inn(v))));
    (spec.orderBy || []).forEach(([f, dir]) => parts.push(F.orderBy(f, dir || "asc")));
    if (spec.limit) parts.push(F.limit(spec.limit));
    return F.query(F.collection(db, p), ...parts);
  };

  return {
    demo: false,
    onAuth(cb) {
      let first = true;
      // ⚡ الحساب المحفوظ بالتلفون ينفتح فوراً (إذا ملفه محفوظ هم)، والمكتبة تتأكد منه من السيرفر بالخلفية:
      //    نفسه ← ما يصير شي · الجلسة ملغية ← صفحة الدخول. القراءات تنتظر التأكيد وحدها (Firestore ينطر أول رمز)
      let early = null;
      try { if (quick && localStorage.getItem("mucom50.prof." + saved.uid)) early = saved.uid; } catch {}
      if (early) queueMicrotask(() => cb({ uid: saved.uid, email: saved.email || null, displayName: saved.displayName || null }));
      return A.onAuthStateChanged(auth, (u) => {
        const l = linGet();
        if (l) {
          const s = Math.round((Date.now() - l.t) / 1000);
          if (u) { linSet(null); if (s > 12 && s < 600) diagNote(`login:slow ${s >= 60 ? "60+" : Math.round(s / 5) * 5}s ${l.m}`); }
          else if (first && l.m === "redirect" && s < 300) { linSet(null); diagNote(`login:redirect-lost${inAppBrowser() ? " inapp" : ""}`); S_lostRedirect = true; }
          else if (s > 600) linSet(null);
        }
        first = false;
        const same = !!(u && early === u.uid); early = null; if (same) return;
        cb(u ? { uid: u.uid, email: u.email, displayName: u.displayName } : null);
      });
    },
    lostRedirect() { return S_lostRedirect; },
    async signIn() {
      linSet({ t: Date.now(), m: redirectFirst(firebaseConfig) ? "redirect" : "popup" });
      // بالتلفون وبالتطبيق المثبّت: الدخول بنفس الصفحة (redirect). النافذة المنبثقة تفتح Google بتبويب ثاني،
      // ولمّا Google يرجّع لـ mucom50.github.io/__/auth/handler أندرويد يفتحه داخل التطبيق المثبّت (نافذة غير النافذة اللي بدت)
      // فتطلع «missing initial state». ملفات الدخول على نفس نطاقنا، فالـ redirect يشتغل بكل المتصفحات (آيفون وأندرويد).
      if (redirectFirst(firebaseConfig)) return A.signInWithRedirect(auth, provider, RES);
      try { await A.signInWithPopup(auth, provider, RES); }
      catch (e) {
        const c = (e && e.code) || "";
        if (/popup-blocked|operation-not-supported|web-storage/.test(c)) { linSet({ t: Date.now(), m: "redirect" }); await A.signInWithRedirect(auth, provider, RES); }
        else if (!/popup-closed|cancelled-popup/.test(c)) { linSet(null); diagNote(`login:popup ${c || (e && e.message) || "x"}`.slice(0, 120)); throw e; }
        else linSet(null);
      }
    },
    signOut() { sessMark(false); return A.signOut(auth); },
    async idToken() { if (!auth.currentUser && auth.authStateReady) await auth.authStateReady(); return auth.currentUser ? auth.currentUser.getIdToken() : Promise.reject(new Error("auth")); },
    // صلاحية إضافية (مثل رفع الملفات على Drive) بنفس حساب الدخول — ترجّع access token لساعة.
    // بالتلفون والتطبيق المثبّت: نفس الصفحة تروح لـ Google وترجع (نفس سبب الدخول)، فترجع null والتوكن يوصل بـ getRedirectResult فوك
    async googleToken(scope) {
      if (!auth.currentUser && auth.authStateReady) await auth.authStateReady();
      const p = new A.GoogleAuthProvider(); p.addScope(scope);
      p.setCustomParameters({ login_hint: auth.currentUser && auth.currentUser.email || "" });
      if (redirectFirst(firebaseConfig)) {
        try { sessionStorage.setItem("mucom50.gwant", JSON.stringify({ scope, at: Date.now() })); } catch {}
        await A.reauthenticateWithRedirect(auth.currentUser, p, RES);
        return null;
      }
      const r = await A.reauthenticateWithPopup(auth.currentUser, p, RES);
      const c = A.GoogleAuthProvider.credentialFromResult(r); return c && c.accessToken;
    },
    // إذا السيرفر ما رد (ضغط/حصة يومية خلصت/نت ضعيف) نرجع آخر نسخة محفوظة بالتلفون بدل ما الصفحة تطيح
    async get(p) {
      if (pressured()) { try { const c = await F.getDocFromCache(F.doc(db, p)); if (c.exists()) return snapDoc(c); } catch {} }
      try { const d = await F.getDoc(F.doc(db, p)); return d.exists() ? snapDoc(d) : null; }
      catch (e) {
        if (e.code === "permission-denied") return null;
        pressure(e);
        try { const c = await F.getDocFromCache(F.doc(db, p)); if (c.exists()) return snapDoc(c); } catch {}
        throw e;
      }
    },
    async query(p, spec) {
      if (pressured()) { try { const c = await F.getDocsFromCache(buildQ(p, spec)); if (c.size) return c.docs.map(snapDoc); } catch {} }
      try { const s = await F.getDocs(buildQ(p, spec)); return s.docs.map(snapDoc); }
      catch (e) {
        if (e.code !== "permission-denied") { pressure(e); try { const c = await F.getDocsFromCache(buildQ(p, spec)); if (c.size) return c.docs.map(snapDoc); } catch {} }
        throw e;
      }
    },
    // عدّ بدون تحميل الوثائق (قراءة وحدة لكل 1000)
    async count(p, spec) { const s = await F.getCountFromServer(buildQ(p, spec)); return s.data().count; },
    // مجموع حقل + العدد بقراءة وحدة (لكل 1000 وثيقة) — {n, c}. إذا المكتبة ما بيها sum: العدد بس (n = null)
    async sum(p, f, spec) {
      if (!F.getAggregateFromServer || !F.sum) return { n: null, c: await this.count(p, spec) };
      const s = await F.getAggregateFromServer(buildQ(p, spec), { n: F.sum(f), c: F.count() }), d = s.data(); return { n: +d.n || 0, c: +d.c || 0 };
    },
    watch(p, spec, cb, err) { return F.onSnapshot(buildQ(p, spec), (s) => cb(s.docs.map(snapDoc)), (e) => { pressure(e); err && err(e); }); },
    watchDoc(p, cb, err) { return F.onSnapshot(F.doc(db, p), (d) => cb(d.exists() ? snapDoc(d) : null, d.metadata), (e) => { pressure(e); err ? err(e) : cb(null); }); }, // metadata.fromCache: بدون نت
    set(p, data, merge = false) { return F.setDoc(F.doc(db, p), inn(data), { merge }); },
    async add(p, data) { const r = await F.addDoc(F.collection(db, p), inn(data)); return r.id; },
    update(p, data) { return F.updateDoc(F.doc(db, p), inn(data)); },
    del(p) { return F.deleteDoc(F.doc(db, p)); },
    newId(p) { return F.doc(F.collection(db, p)).id; },
    // ops: [{op:'set'|'update'|'delete', path, data, merge}] — تتقسم تلقائياً كل 450 عملية
    async batch(ops) {
      for (let i = 0; i < ops.length; i += 450) {
        const b = F.writeBatch(db);
        ops.slice(i, i + 450).forEach((o) => {
          const r = F.doc(db, o.path);
          if (o.op === "delete") b.delete(r);
          else if (o.op === "update") b.update(r, inn(o.data));
          else b.set(r, inn(o.data), { merge: !!o.merge });
        });
        await b.commit();
      }
    },
    // الإشعارات الحقيقية (تحتاج vapidKey + Cloud Functions)
    async enablePush(vapidKey, swReg) {
      const M = await import(`${base}/firebase-messaging.js`);
      if (!(await M.isSupported())) throw new Error("unsupported");
      const messaging = M.getMessaging(app);
      const token = await M.getToken(messaging, { vapidKey, serviceWorkerRegistration: swReg });
      // 🔔 المنصة مفتوحة قدامه؟ Firebase يسلّم الإشعار للصفحة وما يعرضه — نعرضه احنا (چان يضيع بصمت)
      if (!self.__mucomFg) {
        self.__mucomFg = true;
        M.onMessage(messaging, (p) => {
          const n = (p && p.notification) || {}, d = (p && p.data) || {};
          if (!n.title && !d.title) return;
          swReg.showNotification(n.title || d.title, { body: n.body || d.body || "", icon: n.icon || "icons/icon-192.png", badge: "icons/badge-96.png",
            dir: "rtl", lang: "ar", tag: "fg-" + ((p && p.messageId) || Date.now()), data: { FCM_MSG: { data: d, notification: { click_action: (p && p.fcmOptions && p.fcmOptions.link) || "./" } } } }).catch(() => {});
        });
      }
      return token;
    }
  };
}

/* =================================================================
   الوضع التجريبي — مخزن بالذاكرة يحاكي Firestore
   ================================================================= */
function demoApi() {
  const store = new Map(); // path -> data
  const watchers = new Set();
  let authCb = null, signedIn = false, seq = 0;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const conv = (v) => {
    if (v == null) return v;
    if (v === NOW || v.__now) return Date.now();
    if (typeof v === "object" && "__ts" in v) return v.__ts;
    if (Array.isArray(v)) return v.map(conv);
    if (typeof v === "object") { const o = {}; for (const k in v) o[k] = conv(v[k]); return o; }
    return v;
  };
  const docsOf = (p) => {
    const pre = p + "/", out = [];
    for (const [k, v] of store) if (k.startsWith(pre) && !k.slice(pre.length).includes("/")) out.push({ id: k.slice(pre.length), ...clone(v) });
    return out;
  };
  const cmp = { "==": (a, b) => a === b, "!=": (a, b) => a !== b, "<": (a, b) => a < b, "<=": (a, b) => a <= b, ">": (a, b) => a > b, ">=": (a, b) => a >= b, in: (a, b) => b.includes(a), "array-contains": (a, b) => Array.isArray(a) && a.includes(b) };
  const runQ = (p, spec = {}) => {
    let r = docsOf(p);
    (spec.where || []).forEach(([f, op, v]) => { const val = conv(v); r = r.filter((d) => cmp[op](f === "__id__" ? d.id : d[f], val)); });
    const gv = (d, f) => (f.includes(".") ? f.split(".").reduce((o, k) => (o == null ? undefined : o[k]), d) : d[f]); // «p.5_5» = حقل جوّا خريطة
    (spec.orderBy || []).forEach(([f]) => { if (f.includes(".")) r = r.filter((d) => gv(d, f) !== undefined); }); // مثل Firestore: الوثيقة اللي ما بيها الحقل ما تطلع
    (spec.orderBy || []).slice().reverse().forEach(([f, dir]) => r.sort((a, b) => ((gv(a, f) ?? 0) > (gv(b, f) ?? 0) ? 1 : (gv(a, f) ?? 0) < (gv(b, f) ?? 0) ? -1 : 0) * (dir === "desc" ? -1 : 1)));
    if (spec.limit) r = r.slice(0, spec.limit);
    return r;
  };
  let pending = false;
  const notify = () => { if (pending) return; pending = true; setTimeout(() => { pending = false; watchers.forEach((w) => w()); }, 30); };
  // update بيه «a.b» أو DEL: مثل Firestore — الحقل جوّا الخريطة يتغيّر بس والباقي يبقى
  const deep = (d) => Object.keys(d).some((k) => k.includes(".") || (d[k] && d[k].__del));
  const writePaths = (p, data) => {
    const cur = clone(store.get(p) || {});
    for (const k in data) {
      const v = data[k], parts = k.split("."), last = parts.pop(); let o = cur;
      for (const q of parts) { if (!o[q] || typeof o[q] !== "object" || Array.isArray(o[q])) o[q] = {}; o = o[q]; }
      if (v && v.__del) delete o[last]; else if (v && typeof v === "object" && "__inc" in v) o[last] = (+o[last] || 0) + v.__inc; else o[last] = conv(v);
    }
    store.set(p, cur);
  };
  const write = (p, data, merge) => {
    const prev = merge ? store.get(p) || {} : {}, nd = conv(data);
    for (const k in data) { const v = data[k]; if (!v || typeof v !== "object" || Array.isArray(v)) continue; // مثل Firestore: INC و UNION على القيمة القديمة
      if ("__inc" in v) nd[k] = (+(store.get(p) || {})[k] || 0) + v.__inc;
      else if ("__remove" in v) { const old = Array.isArray((store.get(p) || {})[k]) ? (store.get(p) || {})[k] : [], J = (x) => JSON.stringify(x), rm = conv(v.__remove).map(J); nd[k] = old.filter((y) => !rm.includes(J(y))); }
      else if ("__union" in v) { const old = Array.isArray((store.get(p) || {})[k]) ? (store.get(p) || {})[k] : [], J = (x) => JSON.stringify(x); nd[k] = old.concat(conv(v.__union).filter((x) => !old.some((y) => J(y) === J(x)))); } }
    store.set(p, { ...prev, ...nd });
  };

  seed(store);

  let UID = "me", EMAIL = "me@example.com", newN = 0;
  const me = () => store.get(`users/${UID}`);
  return {
    demo: true,
    async googleToken() { return "demo"; },
    onAuth(cb) { authCb = cb; setTimeout(() => cb(signedIn ? { uid: UID, email: EMAIL } : null), 100); return () => {}; },
    // mode "new" = تجربة التسجيل كطالب جديد
    async signIn(mode) {
      if (mode === "new") { newN++; UID = "new" + newN; EMAIL = `student${newN}@example.com`; } else { UID = "me"; EMAIL = "me@example.com"; }
      signedIn = true; setTimeout(() => authCb && authCb({ uid: UID, email: EMAIL }), 100);
    },
    async signOut() { signedIn = false; setTimeout(() => authCb && authCb(null), 100); },
    async idToken() { return "demo"; },
    async get(p) { const v = store.get(p); return v ? { id: p.split("/").pop(), ...clone(v) } : null; },
    async query(p, spec) { return runQ(p, spec); },
    async count(p, spec) { return runQ(p, spec).length; },
    async sum(p, f, spec) { const r = runQ(p, spec); return { n: r.reduce((a, d) => a + (+d[f] || 0), 0), c: r.length }; },
    watch(p, spec, cb) { const w = () => cb(runQ(p, spec)); watchers.add(w); setTimeout(w, 80); return () => watchers.delete(w); },
    watchDoc(p, cb) { const w = () => { const v = store.get(p); cb(v ? { id: p.split("/").pop(), ...clone(v) } : null); }; watchers.add(w); setTimeout(w, 80); return () => watchers.delete(w); },
    async set(p, d, merge, ownerTry) { if (ownerTry) throw new Error("permission-denied"); write(p, d, merge); notify(); },
    async add(p, d) { const id = "d" + Date.now().toString(36) + (seq++); write(`${p}/${id}`, d); notify(); return id; },
    async update(p, d) { if (!store.has(p)) throw new Error("not-found"); deep(d) ? writePaths(p, d) : write(p, d, true); notify(); },
    async del(p) { store.delete(p); for (const k of [...store.keys()]) if (k.startsWith(p + "/")) store.delete(k); notify(); },
    newId() { return "d" + Date.now().toString(36) + (seq++); },
    async batch(ops) {
      ops.forEach((o) => (o.op === "delete" ? store.delete(o.path) : o.op === "update" && deep(o.data) ? writePaths(o.path, o.data) : write(o.path, o.data, o.op === "update" || o.merge))); notify();
    },
    async enablePush() { throw new Error("demo"); },
    // خاص بالتجربة: تبديل دورك لمعاينة الواجهات
    // خاص بالتجربة: محاكاة قبول الممثل (مطابقة بالاسم والكروب)
    async demoApproveMe() {
      const u = me(); if (!u) return;
      const norm = (x) => String(x || "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").split(/\s+/).filter(Boolean);
      const A = norm(u.name);
      const hit = [...store.entries()].filter(([k, r]) => k.startsWith("roster/") && !k.slice(7).includes("/") && r.subgroup === u.subgroup && !r.claimedBy)
        .find(([, r]) => { const B = norm(r.name); return A.slice(0, 3).every((w, i) => B[i] === w); });
      if (hit) { const [k, r] = hit; Object.assign(u, { status: "approved", code: r.code, officialName: r.name, name: r.name, match: "demo" }); if (r.role === "assistant" || r.role === "leader") { u.role = r.role; u.leaderOf = r.role === "leader" ? r.subgroup : ""; } r.claimedBy = UID; }
      else Object.assign(u, { status: "approved", code: "C99", officialName: u.name, match: "demo" });
      notify();
    },
    async demoSetRole(role) {
      const u = me(); u.role = role; u.leaderOf = role === "leader" ? u.subgroup : "";
      u.code = role === "admin" ? "V1" : "C05"; notify();
    }
  };
}

function seed(store) {
  const now = Date.now(), H = 3600e3, D = 24 * H;
  const put = (p, d) => store.set(p, d);
  const people = [
    ["حسن رائد سعدون جمعة", "A3", "admin", "V1", "approved", ""],
    ["احمد جاسم محمد مهنا", "A2", "assistant", "V1A", "approved", ""],
    ["زينب علي حسين", "A1", "student", "A01", "approved", "20230101"],
    ["مصطفى كريم جواد", "A2", "student", "B01", "approved", "20230102"],
    ["نور الهدى سامي", "A3", "leader", "LC01", "approved", "20230103"],
    ["علي حيدر عباس", "A3", "student", "C02", "approved", "20230104"],
    ["مريم فاضل محمد", "A5", "student", "", "pending", "20230105"],
    ["حسين أحمد ناصر", "A6", "student", "F01", "approved", "20230106"],
    ["سارة عادل كاظم", "B1", "student", "G01", "approved", "20230107"],
    ["يوسف رعد مهدي", "B2", "student", "H01", "approved", "20230108"],
    ["فاطمة جاسم حمزة", "B3", "student", "", "pending", "20230109"],
    ["عبدالله محمود سلمان", "B4", "student", "", "pending", "99999999"],
    ["رقية صباح هادي", "B5", "student", "K01", "approved", "20230111"],
    ["محمد باقر عدنان", "B6", "student", "L01", "approved", "20230112"]
  ];
  people.forEach(([name, sg, role, code, status, uniId], i) => {
    const uid = i === 0 ? "me" : "u" + i;
    put(`users/${uid}`, { name, stage: 3, mainGroup: sg[0], subgroup: sg, uniId, email: `${uid}@example.com`, role, leaderOf: role === "leader" ? sg : "", status, code, officialName: status === "approved" ? name : "", match: status === "approved" ? "exact" : "", createdAt: now - (20 - i) * D });
  });
  // القائمة الرسمية (فيها طلاب ما سجلوا بعد، وواحد كروبه مختلف)
  const roster = [
    ["", "حسن رائد سعدون جمعة", "A3", "V1", "admin"], ["", "احمد جاسم محمد مهنا", "A2", "V1A", "assistant"], ["", "عبد الله داود سامي سجاد", "B6", "V1B", "assistant"], ["", "روان محمد باسل ياسين", "A3", "LC01", "leader"],
    ["20230101", "زينب علي حسين", "A1", "A01"], ["20230102", "مصطفى كريم جواد", "A2", "B01"], ["20230103", "نور الهدى سامي", "A3", "LC01"],
    ["20230104", "علي حيدر عباس", "A3", "C02"], ["20230105", "مريم فاضل محمد", "A5", "E01"], ["20230106", "حسين أحمد ناصر", "A6", "F01"],
    ["20230107", "سارة عادل كاظم", "B1", "G01"], ["20230108", "يوسف رعد مهدي", "B2", "H01"], ["20230109", "فاطمة جاسم حمزة", "B4", "J01"],
    ["20230110", "عبد الله محمود سلمان", "B4", "J02"], ["20230111", "رقية صباح هادي", "B5", "K01"], ["20230112", "محمد باقر عدنان", "B6", "L01"],
    ["20230113", "حوراء نبيل قاسم", "A2", "B02"], ["20230114", "كرار حسن فليح", "B3", "I01"], ["20230115", "آيات منذر عزيز", "A4", "D01"], ["20230116", "", "A3", "C05"]
  ];
  roster.forEach(([uniId, name, sg, code, role]) => {
    const claimed = people.findIndex((p) => ((uniId && p[5] === uniId) || p[3] === code) && p[4] === "approved");
    put(`roster/${uniId || code}`, { uniId, name: name || "علي سعد كاظم", subgroup: sg, code, role: role || "student", claimedBy: claimed >= 0 ? (claimed === 0 ? "me" : "u" + claimed) : "" });
  });
  const anns = [
    ["a1", "تأجيل امتحان الباثولوجي العملي", "تقرر تأجيل امتحان الباثولوجي العملي إلى يوم الأحد القادم بنفس القاعات والتوقيت.\nيرجى مراجعة توزيع القاعات من تبويب «دراستي».", "urgent", "all", true, true, 2 * H, 5 * D],
    ["a2", "جدول امتحانات نصف السنة", "تم إصدار جدول امتحانات نصف السنة للمرحلة الثالثة. الامتحانات تبدأ الساعة التاسعة صباحاً.\nالحضور قبل الموعد بـ 20 دقيقة.", "exams", "all", false, false, 1 * D, null],
    ["a3", "محاضرة تعويضية — Pharmacology", "محاضرة تعويضية لمادة الأدوية يوم الثلاثاء الساعة 12 ظهراً في القاعة الكبرى.", "lectures", "A", false, false, 1.5 * D, null],
    ["a4", "تبديل دوام Skill Lab لكروب A3", "كروب A3: دوام Skill Lab هذا الأسبوع يكون يوم الأربعاء بدل الخميس.", "general", "A3", false, false, 3 * D, null],
    ["a6", "فتح التسجيل على السكن الداخلي", "التسجيل مفتوح لحد يوم الخميس عن طريق الرابط المرفق.", "reg", "all", false, false, 6 * D, null],
    ["a5", "توزيع مجاميع السمنار", "تم نشر توزيع مجاميع سمنار الباثولوجي مع عناوين المواضيع — تجده بتبويب «دراستي».", "general", "B", false, false, 5 * D, null]
  ];
  anns.forEach(([id, title, body, category, target, pinned, requireAck, age, exp]) =>
    put(`announcements/${id}`, { title, body, category, target, pinned, requireAck, links: id === "a2" ? ["https://example.com/exam-schedule.pdf"] : [], expiresAt: exp ? now + exp : null, createdBy: id === "a4" ? "u4" : "me", authorName: id === "a4" ? "نور الهدى سامي" : "حسن رائد سعدون", createdAt: now - age }));
  const reads = { a1: ["u2", "u3", "u5", "u7"], a2: ["me", "u2", "u3", "u4", "u5", "u8", "u9", "u12"], a3: ["u3", "u4"], a4: ["u4", "u5"], a5: ["u8", "u9"] };
  Object.entries(reads).forEach(([a, us]) => us.forEach((u, i) => {
    put(`announcements/${a}/reads/${u}`, { at: now - H, ack: a === "a1" && i < 2 });
    put(`users/${u}/reads/${a}`, { at: now - H, ack: a === "a1" && i < 2 });
  }));
  // دراستي: قاعات الامتحان
  put("personalInfo/halls", { title: "قاعات امتحان نصف السنة", columns: ["القاعة", "رقم المقعد", "الطابق"], active: true, createdAt: now - D, note: "احضر قبل الموعد بـ 20 دقيقة ومعك الهوية." });
  ["V1", "A01", "B01", "C02", "C05", "F01", "G01", "H01", "K01", "L01", "LC01"].forEach((c, i) =>
    put(`personalInfo/halls/rows/${c}`, { values: { "القاعة": i % 2 ? "قاعة ابن سينا" : "القاعة الكبرى", "رقم المقعد": String(10 + i * 7), "الطابق": i % 2 ? "الثاني" : "الأرضي" } }));
  put("personalInfo/g1", { kind: "grade", url: "https://example.com/patho.pdf", title: "Midterm — نظري", subject: "Pathology", max: 100, pass: 50, note: "الاعتراضات لحد يوم الخميس.", active: true, showRank: true, rowCount: 540, createdAt: now - 6 * H,
    stats: { n: 540, avg: 64.3, med: 66, hi: 97, lo: 12, passN: 431, hist: [2, 6, 14, 31, 56, 98, 121, 112, 74, 26] } });
  put("personalInfo/g3", { kind: "grade", url: "https://example.com/micro.pdf", title: "Midterm — عملي", subject: "Microbiology", max: 50, pass: 25, note: "", active: true, rowCount: 0, stats: null, createdAt: now - 2 * D });
  put("personalInfo/g2", { kind: "grade", part: "pq", title: "Quiz 2 — عملي", subject: "Pharmacology", max: 10, pass: 10, note: "", active: true, showRank: false, rowCount: 538, createdAt: now - 4 * D,
    stats: { n: 538, avg: 13.1, med: 13.5, hi: 20, lo: 2, passN: 470, hist: [1, 4, 9, 20, 34, 70, 110, 150, 98, 42] } });
  put("personalInfo/g4", { kind: "grade", part: "pq", title: "Quiz 1 — عملي", subject: "Pharmacology", max: 10, pass: 5, active: true, rowCount: 4, stats: null, createdAt: now - 20 * D });
  put("personalInfo/g5", { kind: "grade", part: "mid1", title: "Midterm 1", subject: "Pharmacology", max: 100, pass: 50, active: true, rowCount: 4, stats: null, createdAt: now - 10 * D });
  ["V1", "C02", "C05", "A01"].forEach((c, i) => { put(`personalInfo/g4/rows/${c}`, { mark: [5, 10, 0, 7][i], markText: "", values: {} }); put(`personalInfo/g5/rows/${c}`, { mark: [72, 55, 80, 91][i], markText: "", values: {} }); });
  ["V1", "C02", "C05", "A01"].forEach((c, i) => { put(`personalInfo/g1/rows/${c}`, { mark: [82, 47, 71, 90][i], markText: "", values: { "السعي": String([18, 11, 15, 19][i]) }, rank: [61, 420, 190, 20][i], of: 540, ties: 3 });
    put(`personalInfo/g2/rows/${c}`, { mark: [8, 9, 4, null][i], markText: i === 3 ? "غائب" : "", values: {} }); });
  put("personalInfo/seminar", { title: "سمنار الباثولوجي", columns: ["المجموعة", "الموضوع", "الموعد"], active: true, createdAt: now - 3 * D, note: "" });
  ["C02", "C05", "A01", "V1"].forEach((c, i) => put(`personalInfo/seminar/rows/${c}`, { values: { "المجموعة": "S" + (40 + i), "الموضوع": ["Acute inflammation", "Neoplasia — grading & staging", "Thrombosis", "Amyloidosis"][i], "الموعد": "الأسبوع " + (i + 3) } }));
  // التقويم
  [["امتحان Pathology النظري", 4, "exam"], ["تسليم تقرير Community Medicine", 9, "deadline"], ["امتحان Pharmacology", 12, "exam"], ["مهرجان جرعة وعي", 2, "event"]].forEach(([t, d, type], i) =>
    put(`events/e${i}`, { title: t, date: now + d * D, type, target: "all", note: "", createdBy: "me", createdAt: now - D }));
  // استبيان
  put("polls/p1", { question: "شنو أنسب موعد لمحاضرة التعويض؟", options: ["الأحد 12 ظهراً", "الثلاثاء 2 الظهر", "الخميس 10 صباحاً"], target: "all", closesAt: now + 2 * D, showResults: true, createdBy: "me", createdAt: now - 6 * H });
  [["u2", 0, "A1"], ["u3", 1, "A2"], ["u5", 0, "A3"], ["u7", 0, "A6"], ["u8", 2, "B1"], ["u9", 1, "B2"]].forEach(([u, c, g]) => put(`polls/p1/votes/${u}`, { choice: c, subgroup: g, at: now - H }));
  // الطلبات
  put("tickets/t1", { uid: "u3", name: "مصطفى كريم جواد", subgroup: "A2", code: "B01", type: "grade", subject: "اعتراض على درجة Microbiology العملي", body: "درجتي بالقائمة 12 بينما ورقتي مصححة 16.", anonymous: false, status: "open", reply: "", createdAt: now - 5 * H });
  put("tickets/t2", { uid: "u8", name: "", subgroup: "B1", code: "", type: "complaint", subject: "ازدحام القاعة بمحاضرة الأدوية", body: "القاعة ما تكفي والطلاب واكفين.", anonymous: true, status: "progress", reply: "تم إبلاغ القسم، وننتظر الرد.", createdAt: now - 2 * D });
  // مسودة
  put("drafts/dr1", { title: "تذكير: آخر موعد لتسليم استمارة التدريب", body: "آخر موعد لتسليم استمارة التدريب السريري يوم الخميس.", category: "general", target: "all", pinned: false, requireAck: false, links: [], expiresAt: null, publishAt: now + 20 * H, isTemplate: false, createdBy: "me", authorName: "حسن رائد سعدون", createdAt: now - H });
  put("drafts/tp1", { title: "توزيع قاعات امتحان …", body: "تم نشر توزيع القاعات لامتحان … .\nتشوف قاعتك ومقعدك من تبويب «دراستي».\nالحضور قبل الموعد بـ 20 دقيقة.", category: "exams", target: "all", pinned: true, requireAck: true, links: [], expiresAt: null, publishAt: null, isTemplate: true, createdBy: "me", authorName: "حسن رائد سعدون", createdAt: now - 4 * D });
  // المواد: المرحلة الثالثة (الحالية) + أرشيف الثانية
  ["Pathology", "Pharmacology", "Microbiology", "Parasitology", "Community Medicine", "Internal Medicine", "Surgery", "Clinical Skills", "اللغة العربية"].forEach((n, i) =>
    put(`subjects/${["patho", "pharma", "micro", "para", "community", "medicine", "surgery", "clinical", "arabic"][i]}`, { name: n, stage: 3, order: i, createdAt: now,
      ...(n === "Clinical Skills" ? { note: "تنويه: مو مادة بمنهج المرحلة الثالثة — خليناها مرجع إضافي للمهارات السريرية (الفحص، الهستري، OSCE)." } : {}) }));
  ["Anatomy", "Physiology", "Biochemistry"].forEach((n, i) => put(`subjects/s2-${i}`, { name: n, stage: 2, order: i, createdAt: now }));
  put("lectures/old1", { subject: "s2-1", number: 1, title: "Cardiac cycle", lecturer: "د. ليث", kind: "theory", date: now - 300 * D, links: [], target: "all", createdBy: "me", createdAt: now - 300 * D });
  // المحاضرات
  const L = (id, subject, number, title, lecturer, kind, daysAgo, links, target = "all") =>
    put(`lectures/${id}`, { subject, number, title, lecturer, kind, date: now - daysAgo * D, links, target, createdBy: "me", createdAt: now - daysAgo * D });
  L("l1", "patho", 1, "Cell injury & adaptation", "د. سارة", "theory", 40, [{ label: "PDF", url: "https://example.com/patho1.pdf" }, { label: "تسجيل", url: "https://example.com/rec1" }]);
  L("l2", "patho", 2, "Acute inflammation", "د. سارة", "theory", 33, [{ label: "PDF", url: "https://example.com/patho2.pdf" }]);
  L("l3", "patho", 3, "Chronic inflammation & repair", "د. سارة", "theory", 26, [{ label: "PDF", url: "https://example.com/patho3.pdf" }]);
  L("l4", "patho", 4, "Hemodynamic disorders — thrombosis", "د. علي", "theory", 19, [{ label: "PDF", url: "https://example.com/patho4.pdf" }]);
  L("l5", "patho", 1, "Lab 1: Cell injury slides", "د. مها", "practical", 38, [{ label: "سلايدات", url: "https://example.com/lab1" }]);
  L("l6", "patho", 2, "Lab 2: Inflammation slides", "د. مها", "practical", 31, []);
  L("l7", "pharma", 1, "Pharmacokinetics", "د. حيدر", "theory", 35, [{ label: "PDF", url: "https://example.com/ph1.pdf" }]);
  L("l8", "pharma", 2, "Cardiac glycosides — Digoxin", "د. حيدر", "theory", 12, [{ label: "PDF", url: "https://example.com/ph2.pdf" }]);
  L("l9", "micro", 1, "Staphylococci", "د. نور", "theory", 20, [{ label: "PDF", url: "https://example.com/mi1.pdf" }]);
  L("l10", "para", 6, "Lab 6: Trematodes", "د. زينب", "practical", 14, []);
  L("l11", "para", 7, "Lab 7: Schistosoma", "د. زينب", "practical", 7, []);
  put("users/me/done/l1", { at: now - 30 * D }); put("users/me/done/l2", { at: now - 20 * D }); put("users/me/done/l5", { at: now - 20 * D });
  put("site/home", { tagline: "المنصة الرسمية لطلبة كلية الطب — الجامعة المستنصرية، الدفعة 50", about: "منصة تديرها ممثلية الدفعة لإيصال التبليغات والمحاضرات والمعلومات الشخصية لكل طالب بمكان واحد.", notice: "التسجيل مفتوح — سجّل باسمك الرباعي ومجموعتك", team: [{ name: "حسن رائد سعدون جمعة", role: "ممثل الدفعة · V1" }, { name: "احمد جاسم محمد مهنا", role: "مساعد الممثل A · V1A" }, { name: "عبد الله داود سامي سجاد", role: "مساعد الممثل B · V1B" }], contacts: [{ label: "بوت الدفعة", url: "https://t.me/mucom50_bot" }] });
  ["a2", "a1"].forEach((id) => { store.get(`announcements/${id}`).public = true; });
  put("config/public", { requireApproval: true, currentStage: 3 });
  put("config/ai", { key: new URLSearchParams(location.search).get("aikey") || "", model: "gemini-flash-latest", enabled: true }); // بالتجريبي: يشتغل إذا ?aikey= بالرابط
  put("config/private", { webhookUrl: "" });
  put("audit/x1", { actor: "me", actorName: "حسن رائد سعدون", action: "approve", target: "u2", detail: "قبول + كود A01", at: now - 6 * D });
}
