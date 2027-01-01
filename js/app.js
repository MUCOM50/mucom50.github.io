import { createApi, pressureKind, DEMO, CONFIG, GROUPS, MAIN_GROUPS, CATEGORIES, ROLES, PAGE, NOW, STAGE_NAMES } from "./data.js";
import { initNet, isOff, needNet, orLocal } from "./net.js";
import { funShell, renderFun } from "./fun.js";
import { APP, vapidKey, STAGES } from "./config.js";
import { S, isGuest, needMember, watchContentWrites, isStaff, isAcademic, isAdmin, canPost, canManage, isExpired, expAt, visibleAnn, audienceOf, audit, getUsers, currentStage, isGone } from "./state.js";
import { $, $$, esc, linkify, ago, fmtDate, toast, icon, openSheet, closeSheet, confirmClick, targetLabel, cleanName, nameKey, linkButtons, hold, unhold } from "./ui.js";
// كود الإدارة (النشر + لوحة الإدارة) ينزل بس لما يحتاجه الكادر — الطالب ما يحمّله بأول فتحة
const openCompose = (...a) => import("./compose.js").then((m) => m.openCompose(...a));
const kickPush = (...a) => import("./compose.js").then((m) => m.kickPush(...a));
import { renderInfo } from "./info.js";
import { renderTickets, openNew as openTicketForm } from "./tickets.js";
const renderAdmin = (...a) => import("./admin.js").then((m) => m.renderAdmin(...a));
import { renderLectures, openPath, openLectureById, lecLevel, lecBack, openIndex } from "./lectures.js";
import { renderLanding } from "./site.js";
import { initSkin, skinToggle, bindSkinToggle, fillArt, skinNow, maybeGate } from "./skin.js"; // 💜🏛️ شكل المنصة (ذهبي / بنفسجي / بابِلِم)
import { openSearch, openAssistant } from "./ai.js";
// 🔷 شعار Gemini الرسمي من سيرفرات Google نفسها (مو مرسوم هنا) — وإذا ما حمّل (بدون نت): يرجع رمز البريق
const GEMINI_LOGOS = ["https://www.gstatic.com/images/branding/productlogos/gemini_2025/v1/web-24dp/logo_gemini_2025_color_2x_web_24dp.png", "https://www.gstatic.com/lamda/images/gemini_sparkle_v002_d4735304ff6292a690345.svg"], GEMINI_LOGO = GEMINI_LOGOS[0];
// 🧠 «عقل المنصة» بصف الأدوات (حسن 17/12: «ضيف زر العقل بالشاشة الرئيسية بصف دفتري… بدون نشره للطلاب او ابلاغهم») — الرئيسية بس (مكان «رجوع»)،
//    وبلا «شنو الجديد» ولا تبليغ. يفتح /brain/: الطالب «مشاهدة بس»، وحسن وأحمد النسخة الكاملة (المفتاح بحسابهم).
const BRAIN_IC = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5.2a3 3 0 0 0-5.5-1.4A3 3 0 0 0 4 7.5a3.3 3.3 0 0 0 .6 5.7A3.2 3.2 0 0 0 7.9 18a2.9 2.9 0 0 0 4.1 1.3"/><path d="M12 5.2a3 3 0 0 1 5.5-1.4A3 3 0 0 1 20 7.5a3.3 3.3 0 0 1-.6 5.7A3.2 3.2 0 0 1 16.1 18a2.9 2.9 0 0 1-4.1 1.3"/><path d="M12 5.2v14.1"/><path d="M8.4 9.3c1.1.2 1.9 1 2.1 2.1M15.6 9.3c-1.1.2-1.9 1-2.1 2.1M7.6 14.2c.9-.4 1.9-.3 2.7.3M16.4 14.2c-.9-.4-1.9-.3-2.7.3"/></svg>`;
// ✍️ شعار «دفتري»: دفتر بحلقات + قلم حبر يكتب — على زر ذهبي
const INK_LOGO = `<svg class="ink-ic" viewBox="0 0 26 26" width="24" height="24" aria-hidden="true"><rect x="5" y="3" width="13.5" height="19.5" rx="2.6" fill="#FFF9EC" stroke="#3A2D20" stroke-width="1.5"/><path d="M3.3 7.8h3.4M3.3 12.7h3.4M3.3 17.6h3.4" stroke="#3A2D20" stroke-width="1.8" stroke-linecap="round"/><path d="M9 8.7h6M9 11.8h4.3" stroke="#C9A35C" stroke-width="1.35" stroke-linecap="round"/><path d="M8.7 18.4c1.5-1.7 2.6.8 4-.6" fill="none" stroke="#9B2C3B" stroke-width="1.6" stroke-linecap="round"/><path d="M21.5 6.8l2.5 2.5-8.8 8.8-3.4.9.9-3.4z" fill="#2E2822"/><path d="M20 8.3l2.5 2.5" stroke="#E9C46A" stroke-width="1.3"/><path d="M12.9 16.2l1.7 1.7" stroke="#FFF9EC" stroke-width=".9" stroke-linecap="round"/></svg>`;
import { renderBank, bankHome } from "./qbank.js";
window.__mucomBoot = 1; // 🛟 كل ملفات التطبيق انحملت واشتغلت (js/boot-guard.js يراقب هذا)

/* ---------- الإقلاع ---------- */
// فتح من تطبيق الأندرويد (?src=apk&v=رقم النسخة): نحفظها وننظّف الرابط
try { const q = new URLSearchParams(location.search); if (q.get("src") === "apk") { localStorage.setItem("mucom50.apk", q.get("v") || "1"); q.delete("src"); q.delete("v"); history.replaceState(null, "", location.pathname + (q.toString() ? "?" + q : "") + location.hash); } } catch {}
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); S.installEvt = e; });
// 🔄 النسخة الجديدة تنزل بالخلفية، وتشتغل إذا الطالب بعده ما دوس شي، أو من يطلع من المنصة وماكو شي مفتوح (امتحان، دراسة، دفتر، نافذة) — وإلا بالفتحة الجاية (boot-guard.js)
let touched = false; for (const t of ["pointerdown", "keydown"]) addEventListener(t, () => { touched = true; }, { capture: true, once: true });
const calm = () => !touched || (document.hidden && S.tab !== "study" && !document.querySelector("#pxapp, #study, #nf-page, .rdl:not([hidden]), #sheet-root.open, .pxh") && !/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || ""));
function watchUpdate(r) {
  const go = () => { if (r.waiting && navigator.serviceWorker.controller && calm()) r.waiting.postMessage("skip"); };
  const on = (w) => w && w.addEventListener("statechange", () => { if (w.state === "installed") go(); });
  on(r.installing); r.addEventListener("updatefound", () => on(r.installing)); document.addEventListener("visibilitychange", go); go();
}
// زر التحديث: ننتظر النسخة الجديدة إذا موجودة (لحد 15 ثانية) ونشغّلها
async function takeUpdate() {
  const r = S.swReg || (await navigator.serviceWorker.getRegistration()); if (!r) return; await r.update();
  const w = r.installing || r.waiting; if (!w) return;
  if (w.state === "installing") await Promise.race([new Promise((ok) => w.addEventListener("statechange", ok, { once: true })), new Promise((ok) => setTimeout(ok, 15e3))]);
  if (r.waiting) { r.waiting.postMessage("skip"); await new Promise((ok) => setTimeout(ok, 1500)); }
}
function registerSW() {
  if (!("serviceWorker" in navigator) || DEMO) return;
  // نمرر إعدادات Firebase للـ service worker حتى يستقبل الإشعارات والتطبيق مسدود
  const q = new URLSearchParams({ apiKey: CONFIG.apiKey, projectId: CONFIG.projectId, messagingSenderId: CONFIG.messagingSenderId || "", appId: CONFIG.appId });
  navigator.serviceWorker.register("sw.js?" + q.toString(), { updateViaCache: "none" }).then((r) => { S.swReg = r; watchUpdate(r); r.update().catch(() => {}); }).catch(() => {});
  // من تنزل نسخة جديدة: الصفحة تتحدث وحدها مرة وحدة
  const had = !!navigator.serviceWorker.controller; let done = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (had && !done) { done = true; location.reload(); } });
}

// رجوع من صفحة Google (ربط حساب رفع الملازم): نحفظ الإذن ونرجع لشاشة الرفع
(function catchGoogleToken() {
  const h = location.hash || ""; if (!/(access_token|error)=/.test(h)) return;
  const p = new URLSearchParams(h.slice(1)), st = p.get("state") || "";
  if (!st.startsWith("up:")) return;
  try {
    // 🛡️ لازم الرقم العشوائي اللي حفظه connectDrive بنفس الجهاز — غيره = رابط مزوّر، ينشال وما ينحفظ شي
    let o = {}; try { o = JSON.parse(st.slice(3) || "{}") || {}; } catch {}
    const want = sessionStorage.getItem("mucom50.gnonce"); sessionStorage.removeItem("mucom50.gnonce");
    if (!want || o._n !== want) { history.replaceState(null, "", location.pathname + location.search); return; }
    delete o._n;
    if (p.get("access_token")) sessionStorage.setItem("mucom50.gtok", JSON.stringify({ t: p.get("access_token"), exp: Date.now() + (+p.get("expires_in") || 3600) * 1000 }));
    sessionStorage.setItem("mucom50.upresume", JSON.stringify({ ...o, err: p.get("error") || "" }));
  } catch {}
  history.replaceState(null, "", location.pathname + location.search);
})();
/* ---------- شريط «ضغط على المنصة» ----------
   يطلع بس إذا السيرفر ما رد فعلاً، ويختفي وحده لما يرجع. الطالب يكمل بالنسخة المحفوظة بتلفونه */
function pressBar() {
  let el = document.getElementById("press");
  const k = pressureKind();
  if (!k || !S.user || S.guest || isOff()) { if (el) el.remove(); return; }   // 📴 بدون نت: شريط net.js بداله
  if (!el) { el = document.createElement("div"); el.id = "press"; el.className = "press"; el.setAttribute("role", "status"); document.body.appendChild(el); el.onclick = () => el.classList.toggle("open"); }
  const staff = isStaff();
  el.innerHTML = k === "quota"
    ? `<b>⚡ ضغط على المنصة</b><span>تشوف آخر نسخة محفوظة بتلفونك، والتحديثات ترجع وحدها.</span>${staff ? `<small>للكادر: حصة القراءة اليومية مال Firestore خلصت — تتجدد الساعة 11:00 صباحاً بتوقيت بغداد. التبليغات العامة شغالة من النسخة الثابتة.</small>` : ""}`
    : `<b>📶 الاتصال ضعيف</b><span>نعرض المحفوظ بتلفونك لحد ما يرجع الاتصال.</span>`;
}
addEventListener("mucom:pressure", pressBar);
// التطبيق مفتوح من زمان (PWA بالخلفية)؟ لما يرجع للواجهة بعد 15 دقيقة نحدّث أرقام النسخ (قراءة وحدة)
// حتى الدرجات/المواعيد/الاستبيانات الجديدة تبيّن بدون ما الطالب يسد ويفتح
let pubAt = Date.now();
document.addEventListener("visibilitychange", async () => {
  if (document.hidden || !S.user || S.guest || !S.api || isOff() || Date.now() - pubAt < 15 * 6e4) return;
  pubAt = Date.now();
  try { const p = await S.api.get("config/public"); if (p) { S.pub = p; localStorage.setItem("mucom50.pub", JSON.stringify(p)); } } catch {}
});
setInterval(pressBar, 30e3);
(async function boot() {
  initNet(); // 📴 حالة النت + شريط «بدون نت» (وضع الدراسة)
  import("./eli.js").then((m) => m.init()).catch(() => {}); // 🧒 «اشرحلي ببساطة» تحت الكلام الإنگليزي + تحديد أي كلام
  import("./diag.js").then((m) => m.initDiag()).catch(() => {});
  try { S.api = await createApi(); }
  catch (e) { console.error(e); hideSplash(); $("#app").innerHTML = `<div class="center-msg"><h2>تعذر تحميل التطبيق</h2><p>${isOff() ? "📴 ماكو نت، والمنصة ما انحفظت بتلفونك بعد. افتحها مرة وحدة بالنت، وبعدها تشتغل بدون نت." : "تأكد من الاتصال بالإنترنت ثم أعد المحاولة."}</p></div>`; return; }
  registerSW();
  watchContentWrites(S.api);
  let firstAuth = true;
  S.api.onAuth(async (u) => {
    const atBoot = firstAuth; firstAuth = false;
    S.unsubs.forEach((f) => f()); S.unsubs = [];
    Object.assign(S, { bootErr: false, user: u, profile: undefined, anns: [], live: [], older: [], annsLoaded: false, known: null, users: null, roster: null, reads: new Map(), checked: new Set() });
    if (!u) {
      // 🔐 الجلسة ضاعت بدون ما يطلع بنفسه؟ نوضّحله بصفحة الدخول (session.js)
      if (!S.api.demo) { try { S.lostSession = await (await import("./session.js")).onSignedOut(atBoot); } catch { S.lostSession = null; } }
      let g = false; try { g = sessionStorage.getItem("mucom50.guest") === "1"; } catch {} if (g) return enterGuest(); render(); return relogin();
    }
    S.guest = false; S.lostSession = null; try { sessionStorage.removeItem("mucom50.guest"); } catch {}
    if (!S.api.demo) import("./session.js").then((m) => m.onSignedIn()).catch(() => {});
    render();
    // الإعدادات العامة + الملف الشخصي: نحفظ آخر نسخة بالتلفون. إذا السيرفر ما رد (ضغط/نت)
    // نكمل بالمحفوظ بدل ما الطالب يطلعله «سجّل من جديد» بالغلط
    const pk = "mucom50.prof." + u.uid;
    const lsGet = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
    const lsSet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
    // ⚡ الدخول أسرع (16/12): قبل كنا ننطر الإعدادات العامة من السيرفر (لحد 15 ثانية) قبل ما نبدي بملف الطالب.
    // هسة: المحفوظ بالتلفون فوراً، والإعدادات والملف ينطلبون سوا من السيرفر
    const myUid = u.uid; let tries = 0;
    const pub0 = lsGet("mucom50.pub");
    S.pub = pub0 || {};
    (async () => {
      let pub = null; try { pub = await orLocal(S.api.get("config/public"), pub0 ? 8000 : 20000, null); } catch (e) { console.warn("config/public", e); }
      if (!pub || !S.user || S.user.uid !== myUid) return;
      lsSet("mucom50.pub", pub);
      const was = canon(S.pub); S.pub = pub;
      if (S.profile !== undefined && was !== canon(pub)) render();
    })();
    const p0 = lsGet(pk);
    if (p0 && p0.status) { S.profile = p0; startFeed(); render(); } // آخر نسخة من ملفه: المنصة تنفتح فوراً والسيرفر يحدّثها بعد ثواني
    const listen = () => {
      const un = S.api.watchDoc(`users/${myUid}`, (p, meta) => {
        if (!p && (isOff() || (meta && meta.fromCache))) { const c = lsGet(pk); if (c) p = c; } // 📴 النسخة المحفوظة بدل ما يطلعله التسجيل
        tries = 0; S.bootErr = false;
        const prev = S.profile;
        // ⚡ ملفه نفس المحفوظ والشاشة مرسومة ← ما نعيد رسم المنصة كلها (23/12: چانت تنرسم مرتين بكل فتحة، والبطاقات تنط)
        const same = !!(prev && p && canon(prev) === canon(p) && $(".shell"));
        S.profile = p; lsSet(pk, p); brainKey(p); if (same) return;
        if (p && (!prev || prev.role !== p.role || prev.status !== p.status || prev.code !== p.code)) startFeed();
        render();
        if (p && !prev) import("./diag.js").then((m) => m.flush()).catch(() => {}); // مشاكل الدخول المحفوظة ← صفحة الصحة
      }, (e) => {
        console.warn("profile", e);
        if (!S.user || S.user.uid !== myUid) return;
        if (S.profile === undefined) {
          const c = lsGet(pk);
          if (c) { S.profile = c; startFeed(); render(); }
          else { S.bootErr = true; render(); }
        }
        // نرجع نتصل وحدنا: 15 ثانية، دقيقة، 4 دقايق… لحد 10 دقايق
        setTimeout(() => { if (S.user && S.user.uid === myUid) listen(); }, Math.min(10 * 6e4, 15e3 * 4 ** tries++));
      });
      S.unsubs.push(un);
    };
    listen();
  });
})();

// نسخة ثابتة من تبليغات «كل الدفعة» على GitHub (تتحدث كل ~5 دقايق) — ما تنحسب قراءات Firestore
export async function loadStaticAnns() {
  try {
    const r = await fetch(`__/anns.json?v=${Math.floor(Date.now() / 60000)}`, { cache: "no-store" });
    if (!r.ok) return null;
    const j = await r.json();
    if (!j || !Array.isArray(j.list) || !j.at) return null;
    S.staticImg = new Set(j.list.filter((a) => a.img).flatMap((a) => Array.from({ length: a.imgs || 1 }, (_, k) => (k ? `${a.id}__${k}` : a.id))));
    return j;
  } catch { return null; }
}
function startFeed() {
  import("./vault.js").then((m) => m.boot(S)).catch(() => {}); // 🔐 حفظ تلقائي بالتلفون + نسخة احتياطية يومية
  if (S._feedUnsub) S._feedUnsub();
  S.reads = new Map(); S.checked = new Set(); S.older = []; S.moreOlder = true; S.known = null;
  if (!isStaff()) return startFeedLight();
  startFeedFull();
}
// الطالب: الثابت + اللي انضاف بعده (مباشر، عادة 0–2 تبليغ) + تبليغات كروبه — بدل 15–30 قراءة بكل فتحة
async function startFeedLight() {
  const st = await loadStaticAnns();
  if (!st) return startFeedFull();
  const p = S.profile || {};
  let live = [], grp = [], fixed = st.list;
  const combine = () => {
    const seen = new Set(), out = [];
    [...live, ...grp, ...fixed].forEach((a) => { if (!seen.has(a.id)) { seen.add(a.id); out.push(a); } });
    S.live = out.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  };
  const done = async () => { combine(); mergeAnns(); await checkReads(); S.annsLoaded = true; if (S.tab === "feed") renderFeedList(); else updateBadge(); };
  // 🛡️ __/anns.json صار «العامة» بس؛ باقي تبليغات كل الدفعة مشفّرة (ag/all) مثل تبليغات الكروبات
  const tg = ["all", p.mainGroup, p.subgroup].filter(Boolean);
  grp = await import("./static.js").then((m) => m.staticGroupAnns(tg, st.at)).catch(() => null);
  if (!grp) { grp = []; try { grp = await S.api.query("announcements", { where: [["target", "in", tg]], limit: 80 }); } catch (e) { console.warn("grp", e); } }
  S._feedUnsub = S.api.watch("announcements", { where: [["createdAt", ">", { __ts: st.at }]], orderBy: [["createdAt", "desc"]], limit: PAGE }, async (list) => {
    if (S.known) list.filter((a) => !S.known.has(a.id) && a.createdBy !== S.user.uid && visibleAnn(a)).forEach(notifyNew);
    S.known = new Set(list.map((a) => a.id));
    live = list; await done();
  }, (e) => { console.error(e); done(); feedRetry(); });
  S.unsubs.push(() => S._feedUnsub && S._feedUnsub());
  // كل 10 دقايق نجيب النسخة الثابتة الجديدة (تعديلات/حذف التبليغات القديمة)
  const iv = setInterval(async () => {
    const n = await loadStaticAnns(); if (!n || n.at === st.at) return;
    fixed = n.list; const g = await import("./static.js").then((m) => m.staticGroupAnns(tg, n.at)).catch(() => null); if (g) grp = g; // تعديل/حذف تبليغات «كل الدفعة» المشفّرة هم يوصل
    st.at = n.at; done();
  }, 10 * 6e4);
  S.unsubs.push(() => clearInterval(iv));
}
function startFeedFull() {
  S._feedUnsub = S.api.watch("announcements", { orderBy: [["createdAt", "desc"]], limit: PAGE }, async (list) => {
    if (S.known) list.filter((a) => !S.known.has(a.id) && a.createdBy !== S.user.uid && visibleAnn(a)).forEach(notifyNew);
    S.known = new Set(list.map((a) => a.id));
    S.live = list; if (list.length < PAGE) S.moreOlder = false;
    mergeAnns(); await checkReads(); S.annsLoaded = true;
    if (S.tab === "feed") renderFeedList(); else updateBadge();
  }, (e) => { console.error(e); S.annsLoaded = true; renderFeedList(); feedRetry(); });
  S.unsubs.push(() => S._feedUnsub && S._feedUnsub());
}
// إذا انقطع البث المباشر للتبليغات (ضغط/نت) نرجع نشغله وحدنا بعد 3 دقايق
let feedRT = null;
function feedRetry() { clearTimeout(feedRT); const uid = S.user && S.user.uid; feedRT = setTimeout(() => { if (S.user && S.user.uid === uid && S.profile) startFeed(); }, 3 * 6e4); }
function mergeAnns() {
  const seen = new Set(S.live.map((a) => a.id));
  S.anns = S.live.concat(S.older.filter((a) => !seen.has(a.id)));
}
// اللي قريته ينحفظ بالتلفون، فما نسأل السيرفر عنه مرة ثانية
const rk = () => "mucom50.rd." + (S.user && S.user.uid);
function readsLocal() { try { return JSON.parse(localStorage.getItem(rk()) || "{}"); } catch { return {}; } }
function saveReadsLocal() { try { const o = {}; S.reads.forEach((v, k) => (o[k] = { ack: !!v.ack })); const ks = Object.keys(o); if (ks.length > 300) ks.slice(0, ks.length - 300).forEach((k) => delete o[k]); localStorage.setItem(rk(), JSON.stringify(o)); } catch {} }
async function checkReads() {
  if (S.guest) return;
  const loc = readsLocal();
  S.anns.forEach((a) => { if (loc[a.id] && !S.reads.has(a.id)) { S.reads.set(a.id, loc[a.id]); S.checked.add(a.id); } });
  const ids = S.anns.map((a) => a.id).filter((id) => !S.checked.has(id));
  for (let i = 0; i < ids.length; i += 30) {
    const chunk = ids.slice(i, i + 30);
    try {
      (await S.api.query(`users/${S.user.uid}/reads`, { where: [["__id__", "in", chunk]] })).forEach((r) => S.reads.set(r.id, r));
      chunk.forEach((id) => S.checked.add(id));
    } catch (e) { console.warn(e); }
  }
  saveReadsLocal();
}
async function loadOlder(btn) {
  const last = S.anns[S.anns.length - 1]; if (!last) return;
  btn.disabled = true; btn.textContent = "جاري التحميل…";
  try {
    const more = await S.api.query("announcements", { where: [["createdAt", "<", { __ts: last.createdAt }]], orderBy: [["createdAt", "desc"]], limit: PAGE });
    if (more.length < PAGE) S.moreOlder = false;
    S.older = S.older.concat(more); mergeAnns(); await checkReads(); renderFeedList();
  } catch { toast("تعذر التحميل", "err"); btn.disabled = false; btn.textContent = "عرض الأقدم"; }
}
function notifyNew(a) {
  toast(`تبليغ جديد: ${a.title}`);
  // إذا الإشعارات الفورية مفعّلة، الإشعار يجي من السيرفر — ما نكرره محلياً
  let pushOn = false; try { pushOn = !!(S.user && localStorage.getItem(`mucom50.push.${S.user.uid}`)); } catch {}
  if (!pushOn && document.hidden && "Notification" in window && Notification.permission === "granted") {
    const opts = { body: a.body.slice(0, 140), icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag: a.id, dir: "rtl", lang: "ar" };
    if (S.swReg) S.swReg.showNotification(a.title, opts); else try { new Notification(a.title, opts); } catch {}
  }
}

/* ---------- التوجيه ---------- */
// شاشة التحميل: تختفي بنعومة أول ما تجهز أول شاشة حقيقية
export function hideSplash() {
  const sp = document.getElementById("splash"); if (!sp || sp.classList.contains("out")) return;
  sp.classList.add("out"); setTimeout(() => sp.remove(), 700);
}
setTimeout(hideSplash, 15000); // أمان: ما تبقى عالقة إذا صار خطأ
initSkin(); // 💜 لون شريط التلفون + خط الوضع (إذا مختار)
maybeGate(); // 🏛️ «بابِلِم»: دخول قصير من بوابة عشتار — أول فتحة باليوم بس
export function render() {
  const app = $("#app");
  if (!(S.user && !S.guest && S.profile === undefined)) requestAnimationFrame(hideSplash);
  if (!S.user) return renderLanding(app, doLogin, enterGuest);
  if (S.guest) { app.innerHTML = viewShell(); bindShell(); renderTab(); return; }
  if (S.profile === undefined && S.bootErr) { requestAnimationFrame(hideSplash); app.innerHTML = `<div class="center-msg"><img src="icons/logo-320.webp" alt="" width="84" height="84"><h2>المنصة عليها ضغط هسة</h2><p>ما گدرنا نوصل للسيرفر. نحاول نتصل وحدنا كل شوية — أو اضغط «جرّب هسة».</p><button class="btn primary" id="boot-retry">جرّب هسة</button></div>`; $("#boot-retry").onclick = () => location.reload(); return; }
  if (S.profile === undefined) return (app.innerHTML = `<div class="boot"><img class="boot-logo" src="icons/logo-320.webp" alt="" width="120" height="120"></div>`);
  if (S.profile === null) { app.innerHTML = `<main class="page narrow" id="wzroot"></main>`; return renderWizard($("#wzroot")); }
  if (S.profile.status === "rejected") return (app.innerHTML = viewGate("تم رفض طلب التسجيل", "إذا تعتقد إن هذا خطأ، قدّم طلب عن طريق ممثل المرحلة أو راجعه مباشرة."), bindGate());
  if (S.pub.requireApproval !== false && S.profile.status !== "approved" && !isStaff())
    return (app.innerHTML = viewGate("طلبك قيد المراجعة", "سجّلت بنجاح. المنصة خاصة بطلبة الدفعة، فحسابك ما يتفعّل إلا بعد ما الممثل أو المساعدين يتحققون من معلوماتك ويوافقون عليها.", true), bindGate());
  const keepScroll = $(".shell") ? scrollY : 0;
  app.innerHTML = viewShell(); bindShell(); renderTab();
  try { if (S.user && !S.guest && (S.profile.status === "approved" || isStaff())) localStorage.setItem("mucom50.hxok", JSON.stringify({ uid: S.user.uid, t: Date.now(), staff: ["admin", "assistant"].includes(S.profile.role), name: S.user.displayName || "" })); } catch {}
  if (/^#(lec|lecture|ann|hub|duel)\/|^#sem|^#grimport|^#decode=|^#fihris|^#santa|^#pix\b|^#fw\b/.test(location.hash)) setTimeout(routeHash, 50);
  if (keepScroll) scrollTo(0, keepScroll);
  resumeUpload();
  resumeMyFile();
}

/* ---------- الدخول ---------- */
export async function enterGuest() {
  try { sessionStorage.setItem("mucom50.guest", "1"); } catch {}
  S.guest = true; S.user = { uid: "guest", email: "", guest: true };
  const st0 = await loadStaticAnns();
  S.pub = st0 ? { currentStage: st0.stage } : (await S.api.get("config/public").catch(() => null)) || {};
  S.profile = { name: "زائر", role: "guest", status: "guest", stage: +S.pub.currentStage || 3, subgroup: "", mainGroup: "", code: "" };
  S.tab = "feed"; S.anns = []; S.annsLoaded = false; S.reads = new Map(); S.checked = new Set(); S.moreOlder = false;
  render();
  // الزائر يقرا التبليغات «العامة» بس (يظهر بالصفحة العامة) — قراءة وحدة، بدون متابعة مباشرة
  const st = st0;
  if (st) S.anns = st.list.slice();
  else try {
    const list = await S.api.query("announcements", { where: [["public", "==", true]] });
    S.anns = list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 60);
  } catch (e) { console.error(e); S.anns = []; }
  S.annsLoaded = true; if (S.tab === "feed") renderFeedList();
}
function exitGuest() {
  try { sessionStorage.removeItem("mucom50.guest"); } catch {}
  Object.assign(S, { guest: false, user: null, profile: undefined, tab: "feed" }); render();
}
// رجع من صفحة دخول Google اللي علگت (__/auth/rescue.js ← ?relogin=1): نكمّل الدخول مرة وحدة بنفس الصفحة
function relogin() {
  if (!/[?&]relogin=/.test(location.search)) return;
  const q = location.search.replace(/([?&])relogin=[^&]*&?/, "$1").replace(/[?&]$/, "");
  try { history.replaceState(history.state, "", location.pathname + q + location.hash); } catch {}
  let again = false; try { again = sessionStorage.getItem("mucom50.relogin") === "1"; sessionStorage.setItem("mucom50.relogin", "1"); } catch {}
  if (again) return toast("اضغط «الدخول بحساب Google» مرة ثانية");
  toast("نكمّل تسجيل الدخول…");
  setTimeout(() => S.api.signIn().catch((err) => { console.error(err); toast("فشل تسجيل الدخول، حاول مرة ثانية", "err"); }), 700);
}
async function doLogin(e) {
  if (!(S.api && S.api.demo) && needNet("تسجيل الدخول أول مرة")) return; // 📴 بعد الدخول المنصة تشتغل بدون نت (التجريبي ما يحتاج نت)
  const b = e.currentTarget; if (b.disabled) return; b.disabled = true;
  const sp = b.querySelector("span"), was = sp ? sp.textContent : ""; if (sp && !(S.api && S.api.demo)) sp.textContent = "⏳ نفتح حساب Google…"; // ما يضغط مرتين
  try { await S.api.signIn(b.dataset.mode); } catch (err) { toast(/network/.test((err && err.code) || "") ? "النت ضعيف — جرّب مرة ثانية" : "فشل تسجيل الدخول، حاول مرة ثانية", "err"); console.error(err); }
  finally { b.disabled = false; if (sp) sp.textContent = was; }
}

/* ---------- التسجيل: معالج بخطوات ---------- */
const STEPS = [["name", "الاسم"], ["group", "المجموعة"], ["sub", "المجموعة الفرعية"], ["review", "التأكيد"]];
function renderWizard(root, inSheet = false) {
  const p = S.profile || {};
  const st = { step: 0, name: p.name || "", uniId: p.uniId || "", stage: currentStage(), main: p.mainGroup || "", sub: p.subgroup || "" };
  const draw = () => {
    const [key] = STEPS[st.step];
    root.innerHTML = `${inSheet ? "" : `<header class="page-head"><p class="eyebrow">${esc(APP.name)} · التسجيل</p><h1>${STEPS[st.step][1]}</h1><p class="muted" dir="ltr">${esc(S.user.email || "")}</p></header>`}
    ${inSheet ? `<h2>${STEPS[st.step][1]}</h2>` : ""}
    <ol class="wsteps" aria-label="خطوات التسجيل">${STEPS.map(([, t], i) => `<li class="${i < st.step ? "done" : i === st.step ? "on" : ""}"><i>${i < st.step ? icon.check : i + 1}</i><span>${t}</span></li>`).join("")}</ol>
    <form id="wz" class="form" novalidate>
      ${key === "name" ? `
        <label class="field"><span>الاسم الرباعي</span><input name="name" required minlength="6" maxlength="80" autocomplete="name" value="${esc(st.name)}" placeholder="مثل ما مكتوب بالقوائم الرسمية"></label>
        <p class="muted small">نقارن اسمك ويا قائمة الدفعة الرسمية حتى ينضافلك كودك تلقائياً، فاكتب اسمك كامل وبدون اختصار.</p>` : ""}
      ${key === "group" ? `<div class="seg big">${MAIN_GROUPS.map((g) => `<button type="button" class="seg-b ${g === st.main ? "on" : ""}" data-v="${g}">${g}</button>`).join("")}</div>` : ""}
      ${key === "sub" ? `<div class="chips big">${GROUPS.filter((g) => g[0] === st.main).map((g) => `<button type="button" class="chip ${g === st.sub ? "on" : ""}" data-v="${g}">${g}</button>`).join("")}</div>` : ""}
      ${key === "review" ? `<dl class="facts">
          <div class="wide"><dt>الاسم</dt><dd>${esc(st.name)}</dd></div>
          <div><dt>المجموعة</dt><dd dir="ltr">${esc(st.main)}</dd></div>
          <div><dt>المجموعة الفرعية</dt><dd dir="ltr">${esc(st.sub)}</dd></div>
        </dl>
        <label class="check-row"><input type="checkbox" name="agree" ${inSheet ? "checked" : ""}><span>أتعهد إن المعلومات صحيحة، وقرأت <a href="privacy.html" target="_blank" rel="noopener">سياسة الخصوصية</a>.</span></label>` : ""}
      <div class="wnav">
        ${st.step ? `<button type="button" class="btn" id="back">رجوع</button>` : inSheet ? "" : `<button type="button" class="btn ghost" id="out">خروج</button>`}
        <button type="submit" class="btn primary">${key === "review" ? (inSheet ? "حفظ" : "تسجيل") : "التالي"}</button>
      </div>
    </form>`;
    const f = $("#wz", root);
    $$("[data-v]", f).forEach((x) => (x.onclick = () => {
      if (key === "group") { if (st.main !== x.dataset.v) st.sub = ""; st.main = x.dataset.v; }
      if (key === "sub") st.sub = x.dataset.v;
      st.step++; draw();
    }));
    const back = $("#back", f); if (back) back.onclick = () => { st.step--; draw(); };
    const out = $("#out", f); if (out) out.onclick = () => S.api.signOut();
    const first = f.querySelector("input:not([type=checkbox])"); if (first) first.focus();
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (key === "name") {
        const name = cleanName(f.name.value);
        if (name.split(" ").length < 3) return toast("اكتب الاسم الثلاثي على الأقل", "err");
        if (/[0-9a-z<>{}]/i.test(name)) return toast("الاسم بالحروف العربية فقط", "err");
        Object.assign(st, { name }); st.step++; return draw();
      }
      if (key === "group" && !st.main) return toast("اختر المجموعة", "err");
      if (key === "sub" && !st.sub) return toast("اختر المجموعة الفرعية", "err");
      if (key !== "review") { st.step++; return draw(); }
      if (!f.agree.checked) return toast("أكّد صحة المعلومات أولاً", "err");
      const btn = f.querySelector("[type=submit]"); btn.disabled = true;
      const data = { name: st.name, stage: st.stage, mainGroup: st.sub[0], subgroup: st.sub, uniId: st.uniId, k3: nameKey(st.name) };
      try {
        if (inSheet) { await S.api.update(`users/${S.user.uid}`, { ...data, code: "", officialName: "", match: "", updatedAt: NOW }); closeSheet(); toast("تم الحفظ"); autoCode(); }
        else {
          if (S.pub && S.pub.emg && S.pub.emg.reg && !/^(admin|assistant)$/.test((S.profile && S.profile.role) || "")) { btn.disabled = false; return toast("التسجيل الجديد موقوف مؤقتاً — جرّب بعد شوية أو راجع ممثل المرحلة 🙏", "err"); } // 🚨 زر الطوارئ
          const base = { ...data, email: S.user.email || "", leaderOf: "", officialName: "", match: "", createdAt: NOW };
          // بريد الممثل (المكتوب بقواعد الأمان) ينشئ حساب ممثل مباشرة؛ غيره يرفضه السيرفر فيصير طالب
          try { await S.api.set(`users/${S.user.uid}`, { ...base, role: "admin", status: "approved", code: "V1", officialName: data.name }, false, true); }
          catch { await S.api.set(`users/${S.user.uid}`, { ...base, role: "student", status: "pending", code: "" }); autoCode(); }
        }
      } catch (err) { console.error(err); toast("تعذر الحفظ — تأكد من الاتصال", "err"); btn.disabled = false; }
    };
  };
  draw();
}
function viewGate(title, msg, pending) {
  return `<main class="center-msg">
    <div class="gate-mark ${pending ? "pending" : "rej"}">${pending ? "…" : "!"}</div>
    <h2>${esc(title)}</h2><p>${esc(msg)}</p>
    <div class="who"><strong>${esc(S.profile.name)}</strong><span>${esc(S.profile.subgroup)}</span>${S.profile.code ? `<span dir="ltr">${esc(S.profile.code)}</span>` : ""}</div>
    ${pending ? (S.profile.code ? `<p class="muted small">انطابق اسمك ويا القائمة الرسمية وانضافلك كودك تلقائياً ✓ باقي بس موافقة الكادر.</p>` : `<p class="muted small">ما لگينا اسمك بالضبط بالقائمة الرسمية، فالكادر راح يطابقه يدوياً ويعطيك كودك.</p>`) : ""}
    ${pending ? `<button class="btn" id="edit">تعديل بياناتي</button><button class="btn ghost" id="ask">عندك مشكلة؟ راسل الممثلية</button>` : ""}
    ${pending && DEMO ? `<button class="btn primary" id="demo-approve">(تجريبي) محاكاة قبول الممثل</button>` : ""}
    <button class="btn ghost" id="out">تسجيل الخروج</button></main>`;
}
// الكود التلقائي: يدوّر على اسم الطالب (أول ثلاث كلمات) بنفس كروبه بالقائمة الرسمية
let autoTried = "";
async function autoCode() {
  try {
    const p = await S.api.get(`users/${S.user.uid}`);
    if (!p || p.status !== "pending") return;
    const k3 = nameKey(p.name);
    if (autoTried === k3 + p.subgroup + (p.code || "")) return;
    autoTried = k3 + p.subgroup + (p.code || "");
    if (p.k3 !== k3) { await S.api.update(`users/${S.user.uid}`, { k3, code: "", officialName: "", match: "", updatedAt: NOW }); p.code = ""; }
    const hits = await S.api.query("roster", { where: [["k3", "==", k3], ["subgroup", "==", p.subgroup]], limit: 2 });
    const r = hits.length === 1 && hits[0].code && hits[0].role !== "admin" ? hits[0] : null;
    const code = r ? r.code : "";
    if (code !== (p.code || "")) await S.api.update(`users/${S.user.uid}`, { k3, code, officialName: r ? r.name : "", match: r ? "auto" : "", updatedAt: NOW });
  } catch (e) { console.warn("autoCode", e); }
}
function bindGate() {
  if (S.profile && S.profile.status === "pending" && !S.profile.code) autoCode();
  $("#out").onclick = () => S.api.signOut();
  const ed = $("#edit"); if (ed) ed.onclick = openEditProfile;
  const ask = $("#ask"); if (ask) ask.onclick = openTicketForm;
  const da = $("#demo-approve"); if (da) da.onclick = () => S.api.demoApproveMe();
}
function openEditProfile() { const b = openSheet(`<div id="wzroot"></div>`); renderWizard($("#wzroot", b), true); }

/* ---------- الهيكل ---------- */
// الشريط السفلي: الرئيسية بالنص، ويمينها ويسارها زرّين. الإدارة صارت زر بالأعلى (للكادر والليدرية)
// 🔎 بحث كوكل: يفتح نتائج Google بصفحة جديدة، ويا اختصارات لمصادر طبية موثوقة
const GSITES = [["", "كل الويب"], ["site:medscape.com OR site:emedicine.medscape.com", "Medscape"], ["site:ncbi.nlm.nih.gov", "PubMed / NCBI"], ["site:radiopaedia.org", "Radiopaedia"], ["site:pathologyoutlines.com", "PathologyOutlines"], ["site:who.int", "WHO"], ["images", "🖼 صور"]];
function openGoogle() {
  let site = "";
  const b = openSheet(`<form class="form gsr" id="gf"><h2 class="gs-h"><svg class="ic-g" viewBox="0 0 48 48" width="26" height="26" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.2C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.3 5.6c4.3-4 7-9.9 7-17.1z"/><path fill="#FBBC05" d="M10.5 28.5c-.5-1.4-.8-2.9-.8-4.5s.3-3.1.8-4.5l-7.9-6.2C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.3-5.6c-2 1.4-4.8 2.4-8.6 2.4-6.3 0-11.6-4.2-13.5-10l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg> بحث كوكل</h2>
    <p class="muted small">النتائج تنفتح بصفحة جديدة. اختار مصدر طبي حتى تطلع نتائج موثوقة بس.</p>
    <div class="gs-in"><input name="q" dir="auto" autocomplete="off" placeholder="مثلاً: mechanism of action of digoxin" required><button class="btn primary" type="submit">بحث</button></div>
    <div class="gs-chips">${GSITES.map(([v, t], i) => `<button type="button" class="chip ${i ? "" : "on"}" data-gs="${esc(v)}">${t}</button>`).join("")}</div></form>`);
  const f = $("#gf", b);
  $$("[data-gs]", f).forEach((x) => (x.onclick = () => { site = x.dataset.gs; $$("[data-gs]", f).forEach((y) => y.classList.toggle("on", y === x)); f.q.focus(); }));
  f.onsubmit = (e) => {
    e.preventDefault(); const q = f.q.value.trim(); if (!q) return;
    const url = site === "images" ? `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(q)}` : `https://www.google.com/search?q=${encodeURIComponent(site ? `${q} (${site})` : q)}`;
    window.open(url, "_blank", "noopener");
  };
  setTimeout(() => f.q.focus(), 250);
}

// الشارات: 👑 الممثل (صاحب حساب الممثل بس) · 🛡 الممثلية (المساعدين وقادة الكروبات) · 🎓 مشرف أكاديمي (صلاحية إضافية)
const isRep = (p) => !!p && p.role === "admin" && p.code === "V1";
function badges(p) {
  if (!p || p.status !== "approved") return "";
  const out = [];
  if (isRep(p)) out.push(`<span class="tbadge rep" title="ممثل الدفعة">👑 <b>ممثل الدفعة</b><i>الممثل</i></span>`);
  else if (["admin", "assistant", "leader"].includes(p.role)) out.push(`<span class="tbadge mum" title="الممثلية">🛡 الممثلية</span>`);
  if (isAcademic() && !isStaff()) out.push(`<span class="tbadge acad" title="مشرف أكاديمي">🎓 مشرف<b> أكاديمي</b></span>`);
  return out.length ? `<div class="tbadges">${out.join("")}</div>` : "";
}
const TABS = () => S.guest ? [["feed", "التبليغات", icon.home]] : [["lectures", "المحاضرات", icon.lec], ["qbank", "بنك الأسئلة", icon.qbank], ["feed", "الرئيسية", icon.home], ["info", "دراستي", icon.info], ["study", "الزون", icon.study], ...(canManage() ? [["admin", "الإدارة", icon.admin]] : [])];
function viewShell() {
  const p = S.profile;
  return `<div class="shell">
    <header class="top top2">
      <div class="top-side">${S.guest ? `<button class="code top-code guest-in" id="t-login"><span>🔑 دخول</span></button>` : `<button class="top-me ${S.tab === "me" ? "on" : ""}" id="t-me" aria-label="حسابي ومعلوماتي"><span class="tm-av">${esc((p.officialName || p.name || "?").trim()[0])}</span><span class="tm-t"><b>حسابي</b><small dir="ltr">${esc(p.code || p.subgroup || "")}</small></span></button>${badges(p)}`}
</div>
      <div class="top-start">${canManage() ? `<button class="top-admin ${S.tab === "admin" ? "on" : ""}" data-tab="admin" aria-label="الإدارة">${icon.panel}<span>الإدارة</span></button>` : ""}
        ${S.guest ? "" : `<div class="top-q"><button class="tq" id="t-yt" aria-label="شرح يوتيوب" title="شرح يوتيوب"><svg class="ic-yt" viewBox="0 0 28 20" width="22" height="16" aria-hidden="true"><rect width="28" height="20" rx="5.5" fill="#FF0033"/><path d="M11.2 6.1v7.8l6.7-3.9z" fill="#fff"/></svg><b>يوتيوب</b></button><button class="tq tq-mu" id="t-mu" aria-label="موسيقى هادئة" title="موسيقى هادئة"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg><b>موسيقى</b></button><button class="tq" id="t-g" aria-label="بحث كوكل" title="بحث كوكل"><svg class="ic-g" viewBox="0 0 48 48" width="19" height="19" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.2C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.3 5.6c4.3-4 7-9.9 7-17.1z"/><path fill="#FBBC05" d="M10.5 28.5c-.5-1.4-.8-2.9-.8-4.5s.3-3.1.8-4.5l-7.9-6.2C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.3-5.6c-2 1.4-4.8 2.4-8.6 2.4-6.3 0-11.6-4.2-13.5-10l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg><b>كوكل</b></button></div>`}</div>
      <div class="top-center"><img class="logo-img" src="icons/logo-160.webp" alt="" width="62" height="62"><div><strong>${esc(APP.name)}</strong><small>${esc(APP.subtitle)}</small></div></div>
      <div class="top-tools">
        <button class="tool top-back" id="t-back" aria-label="رجوع" hidden><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg><span>رجوع</span></button>
        ${S.guest ? "" : `<button class="tool" id="t-search" aria-label="البحث">${icon.search}<span>البحث</span></button>
        <button class="tool ai-tool gem" id="t-ai" aria-label="المساعد الذكي — Gemini" title="المساعد الذكي (Gemini)"><img class="gem-logo" src="${GEMINI_LOGO}" alt="Gemini" width="24" height="24" decoding="async" referrerpolicy="no-referrer"></button>${p.status === "approved" || isStaff() ? `<a class="tool hx-tool" id="t-hx" href="hx/" aria-label="Hx50 — تدريب الهستري"><img src="hx/logo.png" alt="Hx50" height="15"></a>` : ""}<button class="tool ink-tool" id="t-ink" aria-label="دفتري — الكتابة على الملازم والدفاتر" title="دفتري">${INK_LOGO}<span>دفتري</span></button>${p.status === "approved" || isStaff() ? `<a class="tool brain-tool" id="t-brain" href="brain/" aria-label="عقل المنصة" title="عقل المنصة">${BRAIN_IC}</a>` : ""}`}
        <button class="tool top-help" id="t-help" aria-label="تعليمات">؟</button>
        <button class="tool top-ref" id="t-ref" aria-label="تحديث"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/></svg></button>
      </div>
    </header>
    <div class="net-bar" role="status"><b>📴 بدون نت</b><span>وضع الدراسة شغّال — اللي تسويه يتزامن من يرجع النت</span><button type="button" data-off-what>شنو المتاح؟</button></div>
    ${DEMO && !S.guest ? `<div class="demo-bar">وضع تجريبي · <button id="demo-role">الدور: ${ROLES[p.role]} (اضغط للتبديل)</button></div>` : ""}
    ${!isStaff() && p.status === "pending" ? `<div class="notice">حسابك بانتظار موافقة الكادر — بعدها يتفعّل كودك وتطلعلك المعلومات الخاصة بيك.</div>` : ""}
    <main id="view"></main>
    ${canPost() ? `<button class="fab" id="fab" aria-label="تبليغ جديد">${icon.plus}</button>` : ""}
    <nav class="tabs tabs5">${TABS().filter(([k]) => k !== "admin").map(([k, t, ic]) => `<button data-tab="${k}" class="${S.tab === k || (k === "info" && S.tab === "tickets") ? "on" : ""} ${k === "feed" ? "home" : ""}">${k === "feed" ? `<b class="home-o">${ic}</b>` : ic}<span>${t}</span>${k === "feed" ? `<i class="badge" id="badge"></i>` : ""}</button>`).join("")}</nav>
  </div>`;
}
function bindShell() {
  import("./xmas.js").then((m) => m.shell()).catch(() => {}); // 🎄 زينة الأعياد (1/12 → 6/1)
  $$("[data-tab]").forEach((b) => (b.onclick = () => {
    if (b.dataset.tab === "admin" && needNet("الإدارة")) return; // 📴
    if (S.tab === b.dataset.tab && b.dataset.tab === "qbank") bankHome(); // ضغطة ثانية على التبويب ترجع لأوله
    if (b.dataset.tab === "study" && S.tab !== "study") zonePortal(b); // ⚡ الزون: دخول عالم ثاني
    if (S.tab !== b.dataset.tab) { NAV.push(S.tab); if (NAV.length > 20) NAV.shift(); try { history.pushState({ tab: b.dataset.tab }, ""); } catch {} }
    S.tab = b.dataset.tab; $$("[data-tab]").forEach((x) => x.classList.toggle("on", x === b));
    renderTab(); scrollTo(0, 0);
  }));
  $("#t-back").onclick = () => goBack();
  $("#t-help").onclick = () => import("./help.js").then((m) => m.openHelp(S.tab));
  $("#t-ref").onclick = async () => {
    const b = $("#t-ref"); b.classList.add("spin");
    // نمسح كاش المحتوى ونتأكد من آخر نسخة للمنصة، بعدين نعيد التحميل
    try { Object.keys(localStorage).filter((k) => /^mucom50\.(c|uc|rc|my)\./.test(k)).forEach((k) => localStorage.removeItem(k)); } catch {}
    try { await takeUpdate(); } catch {}
    setTimeout(() => location.reload(), 250);
  };
  const fab = $("#fab"); if (fab) fab.onclick = () => openCompose();
  if (S.guest) { $("#t-login").onclick = exitGuest; }
  else {
  $("#t-search").onclick = () => openSearch(openAnn);
  window.__search = (q) => openSearch(openAnn, q);   // بحث بكلمة جاهزة (بابل: «طب بابل اليومي»)
  const ty = $("#t-yt"); if (ty) ty.onclick = () => import("./youtube.js").then((m) => m.openYtSearch());
  const tg = $("#t-g"); if (tg) tg.onclick = openGoogle;
  const tm = $("#t-mu"); if (tm) tm.onclick = () => import("./ambient.js").then((m) => m.panel());
  const tk = $("#t-ink"); if (tk) tk.onclick = () => import("./reader.js").then((m) => m.openLibrary()); // ✍️ «دفتري» من أي صفحة
  const tb = $("#t-brain"); if (tb) tb.onclick = (e) => { if (needNet("عقل المنصة")) e.preventDefault(); }; // 🧠 صفحته من GitHub: تحتاج نت
  $("#t-me").onclick = () => { if (S.tab !== "me") { NAV.push(S.tab); try { history.pushState({ tab: "me" }, ""); } catch {} } S.tab = "me"; $$("[data-tab]").forEach((x) => x.classList.toggle("on", x.dataset.tab === "me")); renderTab(); scrollTo(0, 0); };
  $("#t-ai").onclick = () => openAssistant();
  const gl = $("#t-ai .gem-logo"); if (gl) { let k = 0; const fb = () => { if (!gl.isConnected) return; if (++k < GEMINI_LOGOS.length) gl.src = GEMINI_LOGOS[k]; else gl.outerHTML = icon.spark; }; gl.onerror = fb; if (gl.complete && !gl.naturalWidth) fb(); }
  }
  import("./focus.js").then((m) => m.initFocus()).catch(() => {});
  if (!window.__babL) { window.__babL = 1; document.addEventListener("mucom50:skin", (e) => { if (e.detail === "babylon" && $(".shell")) babSync(); if (e.detail === "norvixo" && $(".shell")) nvxSync(); }); } // 🏛️🎞️ تحوّل لبابل أو NORVIXO وانت بأي قسم
  if (!window.__amb) { window.__amb = 1; import("./ambient.js").then((m) => m.initAmbient()).catch(() => {}); } // 🎶 موسيقى المنصة
  setTimeout(() => registerPush(), 4000);
  // الأرقام بالإحصائيات تعدّ لفوق من تطلع
  const view = $("#view");
  if (view && "MutationObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    new MutationObserver(() => view.querySelectorAll(".kpi strong:not([data-c])").forEach((el) => {
      el.dataset.c = 1; const to = +el.textContent; if (!Number.isFinite(to) || to < 2) return;
      const t0 = performance.now(), d = Math.min(900, 300 + to * 3);
      const step = (t) => { const k = Math.min(1, (t - t0) / d); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    })).observe(view, { childList: true, subtree: true });
  }
  const dr = $("#demo-role");
  if (dr) dr.onclick = () => {
    const order = ["admin", "assistant", "leader", "student"];
    S.api.demoSetRole(order[(order.indexOf(S.profile.role) + 1) % order.length]);
  };
}
/* ---------- الرجوع: يسد الورقة، أو يرجع مستوى بالمحاضرات، أو للتبويب اللي قبله ---------- */
const NAV = [];
let QB = null; import("./qbank.js").then((m) => (QB = m)).catch(() => {});
function canBack() {
  if (document.querySelector("#sheet-root.open")) return true;
  if (S.tab === "lectures" && lecLevel()) return true;
  if (S.tab === "qbank" && QB && QB.qbLevel()) return true;
  return NAV.length > 0 || (S.tab && S.tab !== "feed");
}
function goBack() {
  if (document.querySelector("#sheet-root.open")) return closeSheet();
  if (history.state && (history.state.tab || history.state.lec || history.state.qb)) return history.back();
  backTab();
}
document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-gotk]"); if (b && window.__goTab) { e.preventDefault(); window.__goTab("tickets"); } });
/* ---------- ⚡ الزون: بوابة الدخول — الشاشة تظلم بدائرة من الزر، الاسم ينبض، وبعدين تنفتح الخانة بعالمها ---------- */
function zonePortal(from) {
  if (document.querySelector(".zp") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  // ⚡ (حسن 17/12: «ما اريد اي تأخير بأي زر») البوابة الكاملة (ثانيتين) أول دخول باليوم بس، وبعدها الزون ينفتح على طول
  const day = new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10);
  try { if (localStorage.getItem("mucom50.zpDay") === day) return; localStorage.setItem("mucom50.zpDay", day); } catch {}
  const r = from && from.getBoundingClientRect ? from.getBoundingClientRect() : null;
  const el = document.createElement("div"); el.className = "zp"; el.setAttribute("aria-hidden", "true");
  el.style.setProperty("--x", `${r ? r.left + r.width / 2 : innerWidth / 2}px`);
  el.style.setProperty("--y", `${r ? r.top + r.height / 2 : innerHeight / 2}px`);
  el.innerHTML = `<div class="zp-stage">
    <svg class="zp-seal" viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="zpg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4E2B0"/><stop offset=".5" stop-color="#C9A35C"/><stop offset="1" stop-color="#7E5F2A"/></linearGradient></defs>
      <circle class="d1" cx="100" cy="100" r="96" pathLength="1"/>
      <circle class="d2" cx="100" cy="100" r="90" pathLength="1"/>
      <g class="zp-star"><rect class="d3" x="38" y="38" width="124" height="124" pathLength="1"/><rect class="d3 b" x="38" y="38" width="124" height="124" pathLength="1" transform="rotate(45 100 100)"/></g>
      <circle class="d4" cx="100" cy="100" r="58" pathLength="1"/>
      <g class="zp-ticks">${Array.from({ length: 8 }, (_, i) => `<path d="M100 2.5v7" transform="rotate(${i * 45} 100 100)"/>`).join("")}</g></svg>
    <div class="zp-mark"><b>الزون</b><span class="zp-rule"><i></i><em>✦</em><i></i></span><small>THE ZONE</small></div>
  </div><p class="zp-foot">DEEP FOCUS · MUCOM 50</p>`;
  document.body.appendChild(el); document.body.classList.add("zone-arrive");
  import("./ambient.js").then((m) => m.zoneFx()).catch(() => {}); // 🔊 صوت البوابة
  try { navigator.vibrate && navigator.vibrate(15); } catch {}
  // تختفي وحدها، أو بلمسة إذا الطالب مستعجل
  let gone = false; const end = () => { if (gone) return; gone = true; el.classList.add("out"); setTimeout(() => { el.remove(); document.body.classList.remove("zone-arrive"); }, 500); };
  el.addEventListener("click", end); setTimeout(end, 1550);
}
window.__enterZone = (from) => { if (S.tab !== "study") zonePortal(from); window.__goTab("study"); };
function zoneTheme(on) {
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => { if (!m.dataset.c) m.dataset.c = m.content; m.content = on ? "#09110E" : m.dataset.c; });
}
window.__goTab = (t) => { if (S.tab !== t) { NAV.push(S.tab); try { history.pushState({ tab: t }, ""); } catch {} } S.tab = t; $$("[data-tab]").forEach((x) => x.classList.toggle("on", x.dataset.tab === t || (x.dataset.tab === "info" && t === "tickets"))); renderTab(); scrollTo(0, 0); };
function backTab() {
  if (S.tab === "lectures" && lecLevel()) return lecBack();
  if (S.tab === "qbank" && QB && QB.qbLevel()) return QB.qbBack();
  const t = NAV.pop() || "feed";
  S.tab = t; $$("[data-tab]").forEach((x) => x.classList.toggle("on", x.dataset.tab === t));
  renderTab(); scrollTo(0, 0);
}
addEventListener("popstate", () => {
  if (!$(".shell")) return;
  const hashNav = (location.hash || "").length > 1; // رابط داخلي (#lec/… #lecture/… #hub/…): routeHash يتعامل وياه — مو زر رجوع
  setTimeout(() => {
    if (window.__navHandled) { window.__navHandled = false; return updBack(); } // الورقة أو المحاضرات تعاملت وياها
    if (NAV.length && !hashNav) backTab();
    updBack();
  }, 0);
});
function updBack() { const b = $("#t-back"); if (b) b.hidden = !canBack(); const br = $("#t-brain"); if (br) br.hidden = !!(b && !b.hidden); inkFit(); }   // 🧠 بالرئيسية بس (مكان «رجوع»)
// ✍️ كلمة «دفتري» تطلع بس إذا تنلزم بزرها الذهبي (الصف يتغيّر ويا «رجوع» وزر العقل وعرض التلفون) — وإلا الشعار بس (تلفون حسن 411px، 17/12)
function inkFit() {
  const t = $("#t-ink"), s = t && t.querySelector("span"); if (!s) return;
  t.classList.remove("tight"); if (getComputedStyle(s).display === "none") return;
  const r = t.getBoundingClientRect(), q = s.getBoundingClientRect();
  if (q.left < r.left + 2 || q.right > r.right - 2) t.classList.add("tight");
}
addEventListener("resize", inkFit); if (document.fonts) document.fonts.ready.then(inkFit).catch(() => {});
addEventListener("navchange", updBack);

// ⚡ الملفات الثقيلة (الزون، دفتري، دراستي، المساعد) تتحمّل وتتجهّز وقت ما التلفون فاضي — modulepreload: تحميل وتجهيز بلا تشغيل،
//    من كاش التلفون (sw.js) بلا نت ولا قراءات Firebase — فأول ضغطة ما تنطرها (حسن 17/12: «ما اريد اي تأخير بأي زر»).
//    ملف ورا ملف (كل واحد بلحظة فراغ): ضغطة بنص التجهيز تنطر ملف واحد بالكثير. ملف هنا يتبدل اسمه = حدّث القائمة (sitecheck يفحصها)
const WARM_JS = ["zicons", "zlab", "zeve", "mine", "studylab", "zgame", "studio", "inkdb", "inkgeo", "inkpdf", "inklib", "reader", "mysubjects", "lecai"];
let WARM = false;
function warm() {
  if (WARM || !S.user || S.guest) return; WARM = true;
  const L = WARM_JS.slice(), idle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
  let last = performance.now();   // آخر لمسة — التجهيز يوگف وقت الطالب يدوس، ويكمل بعد ثانية ونص هدوء (ما يزاحم الزر)
  const touch = () => (last = performance.now()), EV = ["pointerdown", "click", "keydown"];
  EV.forEach((e) => addEventListener(e, touch, true));
  const next = () => {
    const w = last + 1500 - performance.now(); if (w > 0) return void setTimeout(next, w);
    idle(() => {
      if (performance.now() - last < 1500) return next();
      const f = L.shift(), l = document.createElement("link");
      if (f) { l.rel = "modulepreload"; l.href = `js/${f}.js`; l.onload = l.onerror = next; }
      else { l.rel = "preload"; l.as = "style"; l.href = "ink.css"; EV.forEach((e) => removeEventListener(e, touch, true)); }
      document.head.appendChild(l);
    }, { timeout: 3000 });
  };
  next();
}
// 🚚 النقل للعنوان الجديد (js/move.js، .github/MOVE.md): بالقديم نايم لحد config/public.move.on (بعد 23/1، بموافقة حسن)؛ بالجديد كارت «رجّع بياناتي»
function moveHook() {
  const h = location.hostname, m = S.pub && S.pub.move;
  if (h === "mucom50.github.io" || h === "127.0.0.1" ? !(m && m.on) : !/(^|\.)whitecoatclub\.org$|^localhost$/.test(h)) return;
  import("./move.js").then((M) => M.hook(m)).catch(() => {});
}
// 🎆 31/12 لحد 2 الظهر 1/1: عدّاد رأس السنة (بأول الرئيسية ليلتها بس — طلب حسن 31/12 — وكبسولة بباقي الصفحات)
const nyNight = () => { const d = new Date(); return !S.guest && !!S.user && !ctlOff("fw") && ((d.getMonth() === 11 && d.getDate() === 31) || (d.getMonth() === 0 && d.getDate() === 1 && d.getHours() < 14)); };
function nyCount() { if (nyNight()) import("./fireworks.js").then((m) => { m.countdown(); return m.homeCard($("#view")); }).catch(() => { const s = $("#nf-slot"); if (s) s.remove(); }); }
function renderTab() {
  setTimeout(nyCount, 0);
  if (S.tab === "feed") { warm(); setTimeout(moveHook, 0); }
  document.body.className = document.body.className.replace(/\btab-\w+/g, "").trim() + " tab-" + S.tab;
  { const tm = document.getElementById("t-me"); if (tm) tm.classList.toggle("on", S.tab === "me"); }
  zoneTheme(S.tab === "study");
  setTimeout(updBack, 0);
  if (!TABS().some((t) => t[0] === S.tab) && S.tab !== "me" && !(S.tab === "tickets" && !S.guest)) S.tab = "feed"; // الطلبات: من زر بالرئيسية ودراستي
  const v = $("#view");
  if (skinNow() === "norvixo") nvxSync(); // 🎞️ NORVIXO: اسم القسم الأرشيفي تحت اسم المنصة + قطع من الأسود
  if (skinNow() === "babylon") babSync(); // 🏛️ نظام بابل: المدينة والأماكن بدل الهيدر والشريط — قبل رسم القسم، حتى اسم المكان يطلع فوراً حتى لو التلفون بطيء
  enter(v);
  if (S.tab === "feed") renderFeed();
  else if (S.tab === "lectures") renderLectures(v);
  else if (S.tab === "info") renderInfo(v);
  else if (S.tab === "tickets") renderTickets(v);
  else if (S.tab === "qbank") renderBank(v);
  else if (S.tab === "study") import("./studio.js").then((m) => m.renderStudyTab(v));
  else if (S.tab === "admin") renderAdmin(v);
  else renderMe();
  updateBadge();
  import("./help.js").then((m) => m.firstTip(S.tab)).catch(() => {}); // (بالمدينة تنخفي، وتطلع لمن تدخل المكان)
}
// 🏛️ «بابِلِم» نظام ثاني للمنصة (babshell.js): يتحمّل بس بوضع بابل
let BABM = null;   // babshell بعد أول تحميل: نناديه على طول (مو بعد ما يخلص رسم القسم)
function babSync() {
  const p = S.profile || {}, name = (p.officialName || p.name || "").trim().split(/\s+/)[0] || "";
  const ctx = { tab: S.tab, name, full: (p.officialName || p.name || "").trim(), uid: S.user && S.user.uid, staff: !S.guest && canManage(), hx: !S.guest && (p.status === "approved" || isStaff()), guest: !!S.guest };
  const run = (m) => { try { const r = m.sync(ctx); if (r && r.catch) r.catch((e) => console.warn("[بابل]", e)); } catch (e) { console.warn("[بابل]", e); } };
  if (BABM) return run(BABM);   // على طول (نفس اللحظة): اسم المكان بالشريط يتبدّل قبل ما يترسم القسم
  import("./babshell.js").then((m) => { BABM = m; run(m); }).catch((e) => console.warn("[بابل]", e));
}
// 🎞️ «NORVIXO» (nvx.js): يتحمّل بس بهالوضع
let NVXM = null;
function nvxSync() {
  const ctx = { tab: S.tab, guest: !!S.guest, staff: !S.guest && canManage(), hx: !S.guest && ((S.profile || {}).status === "approved" || isStaff()) };
  const run = (m) => { try { m.sync(ctx); } catch (e) { console.warn("[NORVIXO]", e); } };
  if (NVXM) return run(NVXM);
  import("./nvx.js").then((m) => { NVXM = m; run(m); }).catch((e) => console.warn("[NORVIXO]", e));
}
// حركة دخول للمحتوى الجديد (تنطفي بعد شوية حتى التحديثات الحية ما ترمش)
export function enter(el) {
  if (!el) return;
  el.classList.remove("enter"); void el.offsetWidth; el.classList.add("enter");
  clearTimeout(el._enterT); el._enterT = setTimeout(() => el.classList.remove("enter"), 1600);
}
// الروابط الداخلية: #lec/مادة/نظري/قسم  أو  #lecture/رقم-المحاضرة
// 📎 رجعنا من إذن Google (رفع ملف بملاحظات الدفعة): نرجّع الطالب لنفس المحاضرة ويا اللي كتبه
async function resumeMyFile() {
  if (S.guest || !sessionStorage.getItem("mucom50.mfresume")) return;
  const r = await (await import("./myfiles.js")).takeResume().catch(() => null); if (!r) return;
  const why = /user-mismatch/.test(r.err) ? "اختار نفس حساب Google اللي داخل بيه للمنصة" : "ما كمل إذن Google — جرّب مرة ثانية";
  setTimeout(async () => {
    await (await import("./lectures.js")).openLectureById(r.lec, { focus: "notes", draft: r.d, fileHint: r.ok });
    toast(r.ok ? "انربط درايفك ✓ هسة دوس «📎 ملف» واختار الملف" : why, r.ok ? "" : "err");
  }, 500);
}
async function resumeUpload() {
  let r; try { r = JSON.parse(sessionStorage.getItem("mucom50.upresume") || "null"); sessionStorage.removeItem("mucom50.upresume"); } catch {}
  if (!r || !isStaff()) return;
  if (r.err) toast(r.err === "access_denied" ? "ما انطيت الإذن لحساب الرفع" : "Google رفض: " + r.err, "err");
  if (r.cmp) {   // رجعنا من ربط Drive أثناء كتابة تبليغ — نرجّع المسودة
    let d = null; try { d = JSON.parse(sessionStorage.getItem("mucom50.cmpsave") || "null"); sessionStorage.removeItem("mucom50.cmpsave"); } catch {}
    S.tab = "feed"; $$("[data-tab]").forEach((x) => x.classList.toggle("on", x.dataset.tab === "feed")); renderTab();
    setTimeout(async () => { (await import("./compose.js")).openCompose({ draft: { ...(d || {}), isTemplate: true } }); if (!r.err) toast("انربط حساب الرفع ✓ هسة دوس «📎 إرفاق ملف»"); }, 500);
    return;
  }
  if (r.apr && r.apr.l) { // ✓ اعتماد ملزمة طالب: رجعنا من ربط حساب الرفع ← نفس المحاضرة ويكمل الاعتماد
    setTimeout(async () => { await (await import("./lectures.js")).openLectureById(r.apr.l, { focus: "notes", approve: r.err ? "" : r.apr.n }); if (!r.err) toast("انربط حساب الرفع ✓ يكمل الاعتماد…"); }, 600);
    return;
  }
  S.tab = "lectures"; $$("[data-tab]").forEach((x) => x.classList.toggle("on", x.dataset.tab === "lectures"));
  if (r.s) openPath(r.s, r.k || "theory", ""); renderTab();
  if (!r.err) setTimeout(async () => { (await import("./lectures.js")).openUploadAt(r.s, r.k, r.c); toast("انربط حساب الرفع ✓ هسه اختار الملفات"); }, 600);
}
async function routeHash() {
  const h = decodeURIComponent(location.hash || "");
  if (!S.profile || !$(".tabs")) return;
  if (S.guest && /^#(lec\/|lecture\/|fihris\b|santa\b|pix\b|fw\b)/.test(location.hash)) { history.replaceState(null, "", location.pathname + location.search); return needMember(); }
  let m;
  if ((m = h.match(/^#ann\/([\w-]+)/))) {
    history.replaceState(null, "", location.pathname + location.search);
    if (S.tab !== "feed") { $$("[data-tab]").forEach((x) => x.classList.toggle("on", x.dataset.tab === "feed")); S.tab = "feed"; renderTab(); }
    for (let i = 0; i < 20 && !S.anns.some((x) => x.id === m[1]); i++) await new Promise((r) => setTimeout(r, 250));
    if (S.anns.some((x) => x.id === m[1])) openAnn(m[1]);
    return;
  }
  if (/^#decode=/.test(location.hash)) { const raw = location.hash; history.replaceState(null, "", location.pathname + location.search); return (await import("./decode.js")).routeLink(raw); } // 📘 مسودة DECODE للمراجعة
  if ((m = h.match(/^#grimport=([\w-]+)/))) { history.replaceState(null, "", location.pathname + location.search); return (await import("./grades.js")).importGradesLink(m[1]); }
  if ((m = h.match(/^#semimport=([\w-]+)/))) { history.replaceState(null, "", location.pathname + location.search); return (await import("./seminars.js")).importFromLink(m[1]); }
  if (/^#sem\b/.test(h)) { history.replaceState(null, "", location.pathname + location.search); return (await import("./seminars.js")).openSeminars(); }
  if (/^#santa\b/.test(h)) { history.replaceState(null, "", location.pathname + location.search); return (await import("./santa.js")).openSanta(); } // 🎅 Secret Santa (التبليغات والإشعارات)
  if (/^#pix\b/.test(h)) { history.replaceState(null, "", location.pathname + location.search); return toast("🧱 لوحة الدفعة انشالت من المنصة"); } // انشالت بطلب حسن (2026-12-11) — الروابط القديمة بس
  if (/^#fw\b/.test(h)) { history.replaceState(null, "", location.pathname + location.search); return (await import("./fireworks.js")).openFw(); } // 🎆 ألعاب نارية رأس السنة
  if ((m = (location.hash || "").match(/^#duel\/([\w-]+)/))) { history.replaceState(null, "", location.pathname + location.search); return (await import("./zgame.js")).duelOpen(m[1]); } // ⚔️ مبارزة الزون
  if ((m = h.match(/^#hub\/([\w-]+)(?:\/(\w+))?/))) { history.replaceState(null, "", location.pathname + location.search); return (await import("./examhub.js")).openHub(m[2] || "info"); }
  // 🧫 خانة الامتحان العملي: #spot/mp1 أو #spot/mp1/<وين> (info · plan · mock · imp · lab:5 …) — للتبليغ والإشعار
  if ((m = h.match(/^#spot\/([\w-]+)(?:\/([\w:]+))?/))) { history.replaceState(null, "", location.pathname + location.search); return (await import("./spot.js")).openSpot(m[1], m[2] ? { to: m[2] } : {}); }
  if ((m = h.match(/^#lecture\/([\w-]+)/))) { history.replaceState(null, "", location.pathname + location.search); return openLectureById(m[1]); }
  // 📂 الفهرس: #fihris أو #fihris/مادة/theory|practical
  if ((m = h.match(/^#fihris(?:\/([\w-]+))?(?:\/(theory|practical))?/))) {
    history.replaceState(null, "", location.pathname + location.search);
    closeSheet(true);
    if (S.tab !== "lectures") NAV.push(S.tab);
    S.tab = "lectures"; $$("[data-tab]").forEach((x) => x.classList.toggle("on", x.dataset.tab === "lectures"));
    openIndex(m[1] || null, m[2] || null); renderTab(); scrollTo(0, 0);
    return;
  }
  if ((m = h.match(/^#lec\/([\w-]+)(?:\/(theory|practical))?(?:\/(.+))?/))) {
    history.replaceState(null, "", location.pathname + location.search);
    closeSheet(true); // بدون history.back حتى ما يلغي التنقّل
    if (S.tab !== "lectures") NAV.push(S.tab);
    S.tab = "lectures"; $$("[data-tab]").forEach((x) => x.classList.toggle("on", x.dataset.tab === "lectures"));
    openPath(m[1], m[2] || null, m[3] || ""); renderTab(); scrollTo(0, 0);
  }
}
addEventListener("hashchange", routeHash);
// رسالة من الـ service worker لما ينضغط إشعار والتطبيق مفتوح
navigator.serviceWorker && navigator.serviceWorker.addEventListener("message", (e) => {
  const d = e.data || {}; if (d.type !== "open" || !d.link) return;
  try { const u = new URL(d.link, location.href);
    if (u.pathname.startsWith("/brain/")) { const m = u.hash.match(/k=([A-Za-z0-9_-]{43})/); if (m) brainKey({ pushTest: true, brainKey: m[1] }); location.href = "/brain/"; return; }   // 🧠 رابط العقل: صفحته المستقلة، مو داخل المنصة
    if (u.hash) { location.hash = u.hash; } } catch {}
});
// 🧠 مفتاح مجسم «العقل» (حسن وأحمد بس): العقل يكتبه بحسابهم (users/{uid}.brainKey — brain.py) ← ينحفظ بالتلفون، وصفحة /brain/ المستقلة تقراه
function brainKey(p) {
  const k = p && (p.pushTest === true || (p.role === "admin" && p.code === "V1")) && p.brainKey;
  if (typeof k === "string" && /^[A-Za-z0-9_-]{43}$/.test(k)) try { if (localStorage.getItem("mucom50.brainKey") !== k) localStorage.setItem("mucom50.brainKey", k); } catch {}
}
// نفس المحتوى بأي ترتيب حقول (autoRun يكتبه auto.py كل نص ساعة، وما يطلع للطالب)
function canon(o) { return JSON.stringify(o, (k, v) => (k === "autoRun" ? undefined : v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v)); }
function updateBadge() {
  const b = $("#badge"); if (!b) return;
  const n = S.anns.filter((a) => visibleAnn(a) && isCurrent(a) && !knownAnn(a)).length;
  b.textContent = n > 99 ? "99+" : n || "";
  const hb = $("#hb");
  const fh = $("#fh-n"); if (fh && S.annsLoaded) { fh.textContent = n ? `🔵 ${n > 99 ? "99+" : n} ما قريتها` : "كلشي مقروء ✓"; fh.className = n ? "on" : "ok";
    fh.onclick = () => { if (!n) return; S.cat = "unread"; $$("[data-cat]").forEach((x) => x.classList.toggle("on", x.dataset.cat === "unread")); renderFeedList(); }; }
  if (hb && S.annsLoaded) { hb.hidden = false; hb.className = "hello-badge" + (n ? "" : " ok"); hb.textContent = n ? `${n > 99 ? "99+" : n} جديد` : "كلشي مقروء ✓"; }
}

/* ---------- 🎛️ المتحكم (حسن): شريط تنبيه وإضافات الرئيسية — من config/public (محمّلة من البداية، صفر قراءات) ---------- */
const ctlOff = (k) => !!(S.pub && S.pub.ctl && Array.isArray(S.pub.ctl.off) && S.pub.ctl.off.includes(k));
// الشريط يختفي وحده 2 الظهر من يومه (م11)
function ctlNote() {
  const n = S.pub && S.pub.ctl && S.pub.ctl.note;
  if (!n || !n.t || !/^\d{4}-\d{2}-\d{2}$/.test(n.d || "") || isGone(new Date(n.d + "T12:00:00").getTime())) return "";
  return `<div class="ctl-note" role="status"><i aria-hidden="true">📌</i><p dir="auto">${esc(String(n.t).slice(0, 200))}</p></div>`;
}

/* ---------- التبليغات ---------- */
function renderFeed() {
  S.arch = false; S.cat = "all"; S.q = ""; // كل مرة ترجع للرئيسية: التبليغات الحالية بس
  $("#view").innerHTML = `<section class="feed">
    ${S.guest ? `<div class="gh-hero sm"><span>👀 وضع الزائر</span><h2>تبليغات الدفعة 50</h2><p>تكدر تقرا التبليغات العامة بس. المحاضرات، بنك الأسئلة، الدرجات، المساعد الذكي وباقي المنصة خاصة بطلبة الدفعة.</p><button class="btn primary" id="gh-login">${icon.google} دخول طلبة الدفعة</button></div>` : `${ctlNote()}${greeting()}
    ${nyNight() ? `<div id="nf-slot"></div>` : ""}${notifBanner()}<div class="now-strip" id="nowstrip" hidden><div class="ns-i" id="prcard"></div><div class="ns-i" id="pxcard"></div><div class="ns-i" id="hubcard"></div><div class="ns-i" id="semcard"></div><div class="ns-i" id="newcard"></div></div><div class="ns-dots" id="nsdots"></div>`}
    <div class="season" id="season"></div>
    <div id="annsec">
    <div class="feed-h"><h2 id="fh-t">📣 التبليغات</h2><span class="fh-r"><button class="fh-back" id="fh-back" type="button" hidden>› رجوع</button><button class="fh-q" id="fh-q" type="button" aria-label="ابحث بكل التبليغات">${icon.search}</button></span></div>
    <div class="search" id="fsearch" hidden>${icon.search}<input id="q" type="search" placeholder="ابحث بكل التبليغات"></div>
    <div class="cats" id="fcats" role="tablist" hidden>
      ${[["all", "الكل"], ...(S.guest ? [] : [["unread", "غير مقروءة"], ["ack", "تحتاج تأكيد"]]), ...Object.entries(CATEGORIES)].map(([k, v]) => `<button class="cat ${S.cat === k ? "on" : ""}" data-cat="${k}">${v}</button>`).join("")}
    </div>
    <div id="list"></div></div>
    ${S.guest ? "" : `<div id="cont"></div>${ctlOff("fun") ? "" : `<div class="fun-sep"><span>استراحة قصيرة ☕</span></div>
    ${funShell()}`}`}</section>`;
  if (S.guest) { const gl = $("#gh-login"); if (gl) gl.onclick = exitGuest; }
  else { bindNotifBanner(); const st = $("#nowstrip"); hold(st, "ns"); st.dataset.wait = 1; if (hold($("#nsdots"), "nsd")) st.dataset.many = 1; if (!ctlOff("fun")) renderFun();
    // البطاقات تطلع بترتيبها: اللي قبلها بعده يحمّل؟ تنطره — حتى ما تنط لصفحة تحت الإصبع
    const put = (id, p) => { const x = $(id); x.dataset.w = 1; x.hidden = true; return p.then((f) => f(x)).catch((e) => console.warn(id, e)).then(() => { delete x.dataset.w; nowStrip(); }); };
    Promise.allSettled([put("#prcard", import("./spot.js").then((m) => m.hubCard)), put("#pxcard", import("./pathx.js").then((m) => m.homeCard)), put("#hubcard", import("./examhub.js").then((m) => m.hubCard)), put("#semcard", import("./seminars.js").then((m) => m.semCard)), put("#newcard", import("./whatsnew.js").then((m) => m.card))]).then(() => setTimeout(() => nowStrip(true), 400)); } // 🧫 خانة الامتحان العملي (spot.js) أول البطاقات
  $("#q").oninput = (e) => { S.q = e.target.value; renderFeedList(); };
  // البحث يدوّر بكل التبليغات (الحالية والسابقة)
  $("#fh-q").onclick = () => { const f = $("#fsearch"); f.hidden = !f.hidden; if (!f.hidden) { S.arch = true; renderFeedList(); $("#q").focus(); } else if (S.q) { S.q = ""; $("#q").value = ""; renderFeedList(); } };
  $("#fh-back").onclick = () => { S.arch = false; S.cat = "all"; S.q = ""; $("#q").value = ""; $("#fsearch").hidden = true; $$("[data-cat]").forEach((x) => x.classList.toggle("on", x.dataset.cat === "all")); renderFeedList(); };
  $$("[data-cat]").forEach((b) => (b.onclick = () => { S.cat = b.dataset.cat; $$("[data-cat]").forEach((x) => x.classList.toggle("on", x === b)); renderFeedList(); }));
  if (!S.guest) contRow();
  bindSkinToggle($("#view")); fillArt($("#view"));
  if (!S.guest && skinNow() === "norvixo") import("./nvx.js").then((m) => m.home($("#view"))).catch(() => {}); // 🎞️ «اللحظة الأولى» و«ملفّك ينكشف»
  renderFeedList();
  season($("#view"));
}
/* ---------- 🎄 الموسم: تحت «مهم هسة» دائماً (حسن 17/12: «مال الكريسماس صايرة جبيرة حيل وضايعة بسببها خانة امتحان الامراض») ----------
   كارت الأعياد بسطر واحد ← صفحة كاملة بيها كلشي (xmas.js). 🎅 Secret Santa و🎆 ألعاب رأس السنة: شارة عليه وقت يحتاجون شي من الطالب،
   وإذا كارت الأعياد ماكو (مطفي بالمتحكم، أو الطالب طفّاه/خفّاه) كل وحدة تطلع ببطاقتها بنفس المكان. كل مفتاح بالمتحكم يشتغل وحده (xmas · santa · fw). */
let SEASON = 0;
async function season(view) {
  const box = view && $("#season", view); if (!box) return;
  const my = ++SEASON; hold(box, "season"); box.innerHTML = "";
  if (!ctlOff("xmas")) await import("./xmas.js").then((m) => m.feed(view)).catch(() => null); // كارت الأعياد أول، حتى الشارات تعرف وين تروح
  if (my === SEASON) unhold(box, "season");
  if (my !== SEASON || S.guest || !box.isConnected) return;
  if (!ctlOff("santa")) import("./santa.js").then((m) => m.homeCard(view)).catch(() => {}); // بس وقت الفعالية
}
addEventListener("season", () => { const v = $("#view"); if (S.tab === "feed" && v && $(".feed #season", v)) season(v); }); // نص الليل، إعدادات الزينة، باب/كرة/Santa تغيّرت ← نعيد رسمه (صفر قراءات)
// «مهم هسة»: البطاقات المؤقتة (امتحان، سمنار…) بشريط أفقي مدمج حتى التبليغات تطلع بالشاشة الأولى
addEventListener("nowstrip", () => nowStrip());   // بطاقة تبدّلت (مثلاً «🆕 شنو الجديد» انشافت) ← نعيد ترتيب الشريط
function nowStrip(done) {   // done = كل البطاقات خلصت تحميل ← المكان المحجوز (ui.js hold) ينترك
  const st = $("#nowstrip"), dots = $("#nsdots"); if (!st) return; if (done) delete st.dataset.wait;
  let go = true; const items = $$(".ns-i", st).filter((x) => { if (x.dataset.w) go = false; x.hidden = !go || !x.innerHTML.trim(); return !x.hidden; });
  st.hidden = !items.length && !(st.dataset.wait && st.classList.contains("held")); st.classList.toggle("one", items.length === 1 && !(st.dataset.wait && st.dataset.many)); if (!st.dataset.wait) unhold(st, "ns");
  if (!dots) return; dots.innerHTML = items.length > 1 ? items.map((_, i) => `<i class="${i ? "" : "on"}"></i>`).join("") : ""; if (!st.dataset.wait) unhold(dots, "nsd");
  st.onscroll = () => { const w = st.firstElementChild ? items[0].offsetWidth : 1, i = Math.round(Math.abs(st.scrollLeft) / (w + 10)); $$("i", dots).forEach((d, j) => d.classList.toggle("on", j === i)); };
}
// شريط تفعيل الإشعارات — يطلع بالصفحة الرئيسية لحد ما الطالب يفعّلها
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
// 📱 تطبيق الأندرويد (APK) — يتنزّل من المنصة نفسها
const apkVer = () => { try { return localStorage.getItem("mucom50.apk") || ""; } catch { return ""; } };
const isAndroid = () => /android/i.test(navigator.userAgent);
function apkRow() {
  if (apkVer()) { setTimeout(apkCheckRow, 0); return `<div class="me-row" id="apk-row"><i>📱</i><span><strong>تطبيق الأندرويد</strong><small class="ok" id="apk-st">شغّال من التطبيق ✓ · 1.0.${esc(apkVer())}</small></span></div>`; }
  if (!isAndroid()) return "";
  return `<div class="me-row"><i>📱</i><span><strong>تطبيق الأندرويد</strong><small>نزّله وثبّته مباشرة — بدون Google Play</small></span><button class="btn sm primary" id="apk">تحميل</button></div>`;
}
// تحديثات التطبيق: النسخة المثبّتة توصلنا من رابط الفتح (?v=)؛ إذا اكو أحدث نعرض «تحديث»
async function apkLatest() { try { return await (await fetch("app/version.json", { cache: "no-store" })).json(); } catch { return null; } }
async function apkCheckRow() {
  const v = await apkLatest(), mine = +apkVer() || 0, row = document.getElementById("apk-row");
  if (!v || !row || !(v.vc > mine)) return;
  const st = document.getElementById("apk-st"); if (st) { st.className = "warn"; st.textContent = `نسختك 1.0.${mine} · متوفر تحديث 1.0.${v.vc} (أمان أعلى)`; }
  if (!document.getElementById("apk")) { const b = document.createElement("button"); b.className = "btn sm primary"; b.id = "apk"; b.textContent = "تحديث"; b.onclick = apkSheet; row.appendChild(b); }
}
async function apkNudge() {
  const mine = +apkVer() || 0; if (!mine || !navigator.onLine) return;
  const v = await apkLatest(); if (!v || !(v.vc > mine)) return;
  try { if (localStorage.getItem("mucom50.apkNudge") === String(v.vc)) return; localStorage.setItem("mucom50.apkNudge", String(v.vc)); } catch {}
  toast("📱 متوفر تحديث أمان لتطبيق الأندرويد — من «حسابي» ← الإعدادات");
}
setTimeout(apkNudge, 6000);
async function apkSheet() {
  const v = await apkLatest(), mine = +apkVer() || 0;
  const mb = v ? (v.size / 1048576).toFixed(1) + " MB" : "";
  openSheet(`<div class="detail"><h2>📱 تطبيق MUCOM 50 للأندرويد</h2>
    ${mine && v && v.vc > mine ? `<p class="warn">عندك النسخة 1.0.${mine}. التحديث يتثبت فوقها مباشرة وكل بياناتك تبقى.</p>` : ""}
    <p>نفس المنصة بس كتطبيق حقيقي: أيقونة بقائمة التطبيقات، يفتح بملء الشاشة، والإشعارات توصلك باسم التطبيق. أي تحديث بالمنصة يوصله تلقائياً — ما تحتاج تنزّله مرة ثانية.</p>
    ${v ? `<a class="btn primary block" style="text-decoration:none" href="app/mucom50.apk" download="MUCOM50.apk">⬇️ تحميل التطبيق${mb ? ` <bdi dir="ltr">(${mb})</bdi>` : ""}</a><p class="fine" style="text-align:center">النسخة 1.0.${esc(String(v.vc))} · يحتاج أندرويد ${esc(String(v.minAndroid || 7))} أو أحدث</p>` : `<p class="warn">التطبيق ديتجهّز — جرّب بعد شوية.</p>`}
    <div class="apk-sec"><b>🔐 الأمان</b>
      <p>نزّله <b>بس من هنا</b> (mucom50.github.io). أي ملف APK يندزلك من مكان ثاني لا تثبّته.</p>
      <p>التطبيق الأصلي يفتح المنصة <b>بملء الشاشة بدون شريط رابط</b>. إذا شفت شريط رابط فوك، فالنسخة مو أصلية: احذفها ونزّل من هنا.</p>
      <p>ما يطلب غير إذن الإشعارات — ما يوصل لصورك ولا ملفاتك ولا جهات الاتصال ولا موقعك.</p>
      ${v && v.cert ? `<p class="fine">بصمة الشهادة: <bdi dir="ltr" class="mono">${esc(v.cert.slice(0, 11))}…${esc(v.cert.slice(-8))}</bdi> · بصمة الملف: <bdi dir="ltr" class="mono">${esc(String(v.sha256).slice(0, 12))}…</bdi></p>` : ""}</div>
    <h3>طريقة التثبيت</h3>
    <ol class="steps"><li>اضغط <b>تحميل</b> وانتظر يكمل.</li>
    <li>افتح الملف <b>MUCOM50.apk</b> من الإشعار أو من «التنزيلات».</li>
    <li>إذا طلب إذن <b>«تثبيت تطبيقات غير معروفة»</b> ← الإعدادات ← فعّل <b>السماح من هذا المصدر</b> ← ارجع واضغط <b>تثبيت</b>.</li>
    <li>إذا طلعت نافذة <b>Google Play Protect</b>: اضغط <b>Scan app</b> وانتظر الفحص يخلص ويثبّت (أو <b>Install without scanning</b> إذا مستعجل). إذا طلع «تفاصيل أكثر» ← <b>تثبيت على أي حال</b>. تطلع لأن التطبيق مو من المتجر، مو لأن بيه شي.</li>
    <li>افتحه. إذا عمرك ما فتحت Chrome بتلفونك، تطلع مرة وحدة شاشة <b>Welcome to Chrome</b> ← اضغط <b>Use without an account</b> وكمّل.</li><li>سجّل دخول وفعّل الإشعارات.</li></ol>
    <p class="fine">يحتاج Google Chrome مثبّت بالتلفون (موجود بأغلب الأجهزة).</p></div>`);
}
function notifBanner() {
  let snooze = 0; try { snooze = +localStorage.getItem("mucom50.nbSnooze") || 0; } catch {}
  const later = `<button class="btn sm ghost" id="nb-later">لاحقاً</button>`;
  if (isIOS() && !isStandalone()) {
    if (Date.now() < snooze) return "";
    return `<div class="nb ios" id="nb"><i>📲</i><div><strong>حتى توصلك الإشعارات بالآيفون</strong><small>لازم تضيف المنصة للشاشة الرئيسية أول (تاخذ 10 ثواني).</small></div>
      <div class="nb-act"><button class="btn sm primary" id="nb-ios">شلون؟</button>${later}</div></div>`;
  }
  if (!("Notification" in window)) return "";
  const perm = Notification.permission;
  if (perm === "granted") { // مسموحة بس الربط فشل: الطالب يحسبها شغالة وهي ما توصله — نطلّع زر إعادة الربط
    let bad = 0; try { bad = S.user ? +localStorage.getItem(`mucom50.pushErr.${S.user.uid}`) || 0 : 0; } catch {}
    return bad && Date.now() >= snooze ? `<div class="nb off" id="nb"><i>🔁</i><div><strong>الإشعارات ما انربطت بجهازك</strong><small>مسموحة بس الربط ما كمل، فالتبليغات ما توصلك. جرّب مرة ثانية.</small></div>
      <div class="nb-act"><button class="btn sm primary" id="nb-on">إعادة الربط</button>${later}</div></div>` : "";
  }
  if (perm === "denied") {
    if (Date.now() < snooze) return "";
    return `<div class="nb off" id="nb"><i>🔕</i><div><strong>الإشعارات مسدودة من المتصفح</strong><small>اضغط 🔒 يم الرابط ← الأذونات ← الإشعارات ← سماح.</small></div><div class="nb-act">${later}</div></div>`;
  }
  return `<div class="nb" id="nb"><i class="bell">🔔</i><div><strong>فعّل الإشعارات</strong><small>حتى يوصلك كل تبليغ وامتحان أول بأول وما يفوتك شي.</small></div>
    <div class="nb-act"><button class="btn sm primary" id="nb-on">تفعيل</button>${Date.now() < snooze ? "" : later}</div></div>`;
}
function bindNotifBanner() {
  const on = $("#nb-on"); if (on) on.onclick = enableNotifications;
  const lt = $("#nb-later"); if (lt) lt.onclick = () => { try { localStorage.setItem("mucom50.nbSnooze", Date.now() + 3 * 864e5); } catch {} const nb = $("#nb"); if (nb) nb.remove(); };
  const ios = $("#nb-ios"); if (ios) ios.onclick = () => openSheet(`<div class="detail"><h2>إضافة المنصة للشاشة الرئيسية</h2>
    <ol class="steps"><li>افتح <b>mucom50.github.io</b> من <b>Safari</b> (مو من التلگرام ولا Chrome).</li>
    <li>اضغط زر المشاركة <b>⬆︎</b> اللي جوّا الشاشة.</li><li>اختار <b>«إضافة إلى الشاشة الرئيسية»</b> ← <b>إضافة</b>.</li>
    <li>افتح المنصة من الأيقونة الجديدة، وراح يطلعلك زر <b>«تفعيل الإشعارات»</b>.</li></ol></div>`);
}
// ترحيب حسب الوقت — يخلي الصفحة حيّة
function greeting() {
  const h = new Date().getHours();
  const g = h < 5 ? "تصبح على خير" : h < 12 ? "صباح الخير" : h < 17 ? "نهارك سعيد" : "مساء الخير";
  const first = esc(String((S.profile && (S.profile.officialName || S.profile.name)) || "").trim().split(/\s+/)[0] || "");
  const day = new Date().toLocaleDateString("ar-IQ", { weekday: "long", day: "numeric", month: "long" });
  return `<div class="hello"><div class="hello-tx"><p class="hello-day">${esc(day)}</p><h2>${g}${first ? `، <span class="hn">${first} <span class="wave">👋</span></span>` : ` <span class="wave">👋</span>`}</h2>${skinToggle("in-hello")}<button type="button" class="hello-gate" data-gate>🏛️ ادخل مدينة بابل</button><button type="button" class="hello-nvx" data-nvx>ادخل الأرشيف</button></div>
    <div class="hello-art" data-art="hero" aria-hidden="true"></div>
    <div class="hello-act"><span class="hello-badge" id="hb" hidden></span><button class="hello-tk" data-gotk aria-label="طلباتي">📨 طلباتي<i class="tk-dot" id="tk-dot" ${(() => { try { return +localStorage.getItem("mucom50.newReplies") > 0 ? "" : "hidden"; } catch { return "hidden"; } })()}></i></button></div></div>`;
}
const needsAck = (a) => !S.guest && a.requireAck && !(S.reads.get(a.id) || {}).ack;
// 🧠 الرئيسية الذكية: التبليغ يبقى بالرئيسية لحد ما يصير «قديم» عليك، وبعدها ينتقل لـ«التبليغات السابقة» — ما ينحذف
// «شفته» = الكارت بقى قدّامك ثانية وشوية (ينحفظ بالتلفون بس، صفر قراءات). «قريته» = فتحته (وهذا اللي يحسب بإحصائيات الكادر مثل قبل)
const DAYMS = 864e5;
let SEEN = null, seenObs = null;
function seenMap() {
  const k = "mucom50.seen." + ((S.user && S.user.uid) || "g");
  if (!SEEN || SEEN.k !== k) { let m = {}; try { m = JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch {} SEEN = { k, m }; }
  return SEEN.m;
}
function markSeen(id) {
  const m = seenMap(); if (m[id]) return; m[id] = Date.now();
  const ks = Object.keys(m); if (ks.length > 300) ks.sort((a, b) => m[a] - m[b]).slice(0, ks.length - 300).forEach((x) => delete m[x]);
  try { localStorage.setItem(SEEN.k, JSON.stringify(m)); } catch {}
  updateBadge();
}
const knownAnn = (a) => S.reads.has(a.id) || !!seenMap()[a.id];
// «حالي» = مثبّت، أو بيه تاريخ انتهاء بعده ما وصل، أو ينتظر تأكيدك، أو جديد: 3 أيام بعد ما تشوفه، و14 يوم إذا بعدك ما شفته
function isCurrent(a) {
  if (isExpired(a)) return false;
  if (a.pinned || a.expiresAt || needsAck(a)) return true;
  return Date.now() - (a.createdAt || 0) <= (knownAnn(a) ? 3 : 14) * DAYMS;
}
function observeSeen(el) {
  if (!("IntersectionObserver" in window)) return;
  const cards = $$(".card[data-ann]", el).filter((c) => !seenMap()[c.dataset.ann]); if (!cards.length) return;
  const tm = new Map(), obs = new IntersectionObserver((es) => es.forEach((e) => {
    const id = e.target.dataset.ann, r = e.intersectionRect.height, need = Math.min(e.boundingClientRect.height * 0.55, innerHeight * 0.4);
    if (e.isIntersecting && r >= need) { if (!tm.has(id)) tm.set(id, setTimeout(() => { markSeen(id); obs.unobserve(e.target); }, 1200)); }
    else { clearTimeout(tm.get(id)); tm.delete(id); }
  }), { threshold: [0, 0.25, 0.4, 0.55, 0.8, 1] });
  cards.forEach((c) => obs.observe(c)); seenObs = { disconnect: () => { obs.disconnect(); tm.forEach(clearTimeout); } };
}
function renderFeedList() {
  updateBadge();
  const el = $("#list"); if (!el) return;
  if (seenObs) { seenObs.disconnect(); seenObs = null; }
  if (!S.annsLoaded) { el.innerHTML = `<div class="skel"></div><div class="skel"></div><div class="skel"></div>`; return; }
  const q = S.q.trim(), arch = !!(S.arch || q), sec = $("#annsec"), cont = $("#cont"), fh = sec && $(".feed-h", sec);
  const vis = S.anns.filter(visibleAnn);
  let shown = [];
  if (sec) {
    sec.classList.toggle("arch", arch);
    const t = $("#fh-t", sec); if (t) t.textContent = arch ? "📣 كل التبليغات" : "📣 التبليغات";
    const bk = $("#fh-back", sec); if (bk) bk.hidden = !arch;
    const cs = $("#fcats", sec); if (cs) cs.hidden = !arch;
  }
  if (!arch) {
    const cur = vis.filter(isCurrent).sort((a, b) => !!b.pinned - !!a.pinned || b.createdAt - a.createdAt), old = vis.length - cur.length;
    if (fh) fh.hidden = !cur.length;
    // ماكو جديد ← شغل اليوم أول، والتبليغات سطر صغير تحته
    if (cont && sec) { if (cur.length) sec.after(cont); else sec.before(cont); }
    shown = cur;
    if (!cur.length) {
      const last = vis.reduce((m, a) => (!m || (a.createdAt || 0) > (m.createdAt || 0) ? a : m), null);
      el.innerHTML = vis.length || S.moreOlder
        ? `<button class="ann-none" id="to-arch" type="button"><i>📣</i><span class="an-art" data-art="spot" aria-hidden="true"></span><span><b>ماكو تبليغات جديدة</b><small>${last ? `آخر تبليغ ${esc(ago(last.createdAt))} · ` : ""}القديمة كلها محفوظة</small></span><em>📜 السابقة ‹</em></button>`
        : `<div class="ann-none quiet"><i>📣</i><span><b>${S.guest ? "ماكو تبليغات عامة هسة" : "ماكو تبليغات بعد"}</b></span></div>`;
    } else {
      el.innerHTML = cur.map(cardHtml).join("") + (old > 0 || S.moreOlder ? `<button class="ann-prev" id="to-arch" type="button">📜 التبليغات السابقة${old > 0 ? ` <b>${old}</b>` : ""} ‹</button>` : "");
      const na = cur.filter(needsAck).length;
      if (na) el.insertAdjacentHTML("afterbegin", `<div class="unbar"><button data-go="ack" class="ak">✋ <b>${na}</b> يحتاج تأكيدك</button></div>`);
    }
    const ta = $("#to-arch", el); if (ta) ta.onclick = () => { S.arch = true; renderFeedList(); const s2 = $("#annsec"); if (s2) s2.scrollIntoView({ block: "start", behavior: "smooth" }); };
  } else {
    if (fh) fh.hidden = false;
    if (cont && sec) sec.after(cont);
    let list = vis;
    if (S.cat === "unread") list = list.filter((a) => !S.reads.has(a.id));
    else if (S.cat === "ack") list = list.filter(needsAck);
    else if (S.cat !== "all") list = list.filter((a) => a.category === S.cat);
    if (q) list = list.filter((a) => (a.title + " " + a.body).includes(q));
    list.sort((a, b) => isExpired(a) - isExpired(b) || (b.pinned && !isExpired(b)) - (a.pinned && !isExpired(a)) || b.createdAt - a.createdAt);
    const more = S.moreOlder && !q ? `<button class="btn ghost block" id="older">عرض الأقدم</button>` : "";
    shown = list;
    el.innerHTML = (list.length ? list.map(cardHtml).join("") : `<div class="empty"><p>${q || S.cat !== "all" ? "ماكو نتائج" : "ماكو تبليغات بعد"}</p></div>`) + more;
    if (!S.guest && S.cat === "all" && !q) {
      const na = vis.filter((a) => !isExpired(a) && needsAck(a)).length;
      if (na) el.insertAdjacentHTML("afterbegin", `<div class="unbar"><button data-go="ack" class="ak">✋ <b>${na}</b> يحتاج تأكيدك</button></div>`);
    }
  }
  $$("[data-go]", el).forEach((b) => (b.onclick = () => { S.arch = true; S.cat = b.dataset.go; $$("[data-cat]").forEach((x) => x.classList.toggle("on", x.dataset.cat === S.cat)); renderFeedList(); }));
  $$("[data-ann]", el).forEach((c) => (c.onclick = () => openAnn(c.dataset.ann)));
  $$(".clinks a", el).forEach((x) => x.addEventListener("click", (e) => e.stopPropagation()));
  if (shown.some((a) => a.img)) import("./annimg.js").then((m) => m.hydrateImgs(el));
  if (shown.length && !S.guest) import("./react.js").then((m) => m.hydrateRx(el));
  const ob = $("#older"); if (ob) ob.onclick = () => loadOlder(ob);
  observeSeen(el); fillArt(el);
}
// 📖 «كمّل من وين وكفت»: آخر محاضرة فتحتها (من التلفون نفسه، صفر قراءات) + الزون
function contRow() {
  const el = $("#cont"); if (!el) return;
  let r = null; try { const a = JSON.parse(localStorage.getItem("mucom50.lrec") || "[]"); r = Array.isArray(a) ? a.find((x) => x && x.i) : null; } catch {}
  const fresh = r && Date.now() - (r.t || 0) < 21 * DAYMS, sn = fresh && r.s ? ((S.subjects || []).find((x) => x.id === r.s) || {}).name : "";
  el.innerHTML = `<div class="cont">${fresh
    ? `<button class="ct-l" type="button" data-cl="${esc(r.i)}"><i>📖</i><span><small>كمّل من وين وكفت${sn ? ` · ${esc(sn)}` : ""}</small><b dir="auto">${esc(r.n || "آخر محاضرة فتحتها")}</b></span><em>‹</em></button>`
    : `<button class="ct-l" type="button" data-fx="1"><i>📂</i><span><small>المحاضرات</small><b>الفهرس — كل المواد مرتبة</b></span><em>‹</em></button>`}<button class="ct-z" type="button"><i>🎯</i><span>الزون</span></button></div>`;
  const l = $(".ct-l", el); l.onclick = () => { if (l.dataset.cl) import("./lectures.js").then((m) => m.openLectureById(l.dataset.cl)); else location.hash = "#fihris"; };
  $(".ct-z", el).onclick = () => { const t = $('[data-tab="study"]'); if (t) t.click(); };
}
// الساعة بالعربي: 2:00 الظهر، 9:30 الصبح، 7:00 المسا
const hm = (t) => { const d = new Date(t), h = d.getHours(), m = d.getMinutes(); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "الصبح" : h < 17 ? "الظهر" : "المسا"}`; };
// ⏳ كم باقي على الانتهاء (يطلع بس إذا قريب: أقل من 7 أيام)
function leftChip(a) {
  const ex = expAt(a);
  if (!ex || isExpired(a)) return "";
  const h = (ex - Date.now()) / 36e5; if (h > 24 * 7) return "";
  const t = h < 24 ? (new Date(ex).toDateString() === new Date().toDateString() ? `ينتهي اليوم ${hm(ex)}` : "ينتهي باچر") : `باقي ${pl(Math.ceil(h / 24), "يوم")}`;
  return `<span class="left ${h < 24 ? "hot" : ""}">⏳ ${t}</span>`;
}
const nImg = (a) => a.imgs || (a.img ? 1 : 0);
function cardHtml(a) {
  const unread = !S.guest && !S.reads.has(a.id), exp = isExpired(a), ack = needsAck(a), n = nImg(a);
  const mine = !S.guest && a.target !== "all" && !isStaff();
  const long = a.body.length > 220 || a.body.split("\n").length > 4;
  return `<article class="card ${a.category} ${unread ? "unread" : ""} ${exp ? "expired" : ""} ${ack ? "needs" : ""}" data-ann="${esc(a.id)}" tabindex="0">
    <div class="card-meta">
      ${unread ? `<span class="new-pill">جديد</span>` : ""}
      <span class="tag ${a.category}">${CATEGORIES[a.category] || "عام"}</span>
      <span class="tgt ${mine ? "mine" : ""}">${mine ? "🎯 " : ""}${esc(targetLabel(a.target))}</span>
      ${a.pinned && !exp ? `<span class="pinned">${icon.pin}مثبّت</span>` : ""}
      ${exp ? `<span class="exp">منتهي</span>` : leftChip(a)}
      <time>${ago(a.createdAt)}</time>
    </div>
    <h3>${unread ? `<i class="dot"></i>` : ""}${esc(a.title)}</h3>
    ${n ? `<div class="ann-img cover" data-aimg="${esc(a.id)}"><div class="skel"></div>${n > 1 ? `<b class="imgc">🖼️ ${pl(n, "صورة")}</b>` : ""}</div>` : ""}
    <p class="cbody ${long ? "clamp" : ""}">${esc(a.body)}</p>
    ${!exp && (a.links || []).length ? `<div class="clinks">${linkButtons(a.links)}</div>` : ""}
    ${ack ? `<div class="ackbar"><span>✋ هذا التبليغ يحتاج تأكيد اطّلاعك</span><b>اقرأ وأكّد ‹</b></div>` : ""}
    <p class="more-hint">${long || n > 1 ? `<span class="rd">${long ? "📖 النص كامل" : ""}${long && n > 1 ? " + " : ""}${n > 1 ? `كل الصور (${n})` : ""}</span>` : ""}<span>اضغط على التبليغ لعرض باقي التفاصيل ‹</span></p>
    ${S.guest ? "" : `<div class="rxb" data-rx="${esc(a.id)}"></div>`}
  </article>`;
}

async function openAnn(id) {
  const a = S.anns.find((x) => x.id === id); if (!a) return;
  const canEdit = isAdmin() || (canPost() && a.createdBy === S.user.uid);
  const r = S.reads.get(id) || {};
  const b = openSheet(`<article class="detail">
    <div class="card-meta"><span class="tag ${a.category}">${CATEGORIES[a.category] || "عام"}</span><span class="tgt">${esc(targetLabel(a.target))}</span>${a.pinned ? `<span class="pinned">${icon.pin}مثبّت</span>` : ""}</div>
    <h2>${esc(a.title)}</h2>
    <p class="byline">${esc(a.authorName || "")} · ${fmtDate(a.createdAt)}${a.updatedAt ? " · معدّل" : ""}${a.expiresAt ? ` · ينتهي ${fmtDate(expAt(a))} ${hm(expAt(a))}` : ""}</p>
    ${a.requireAck && !S.guest && !r.ack ? `<div class="ackbar top">✋ اقرأ التبليغ كامل وبعدين اضغط «تأكدت من الاطلاع» جوّا</div>` : ""}
    <div class="body">${linkify(a.body)}</div>
    ${a.img ? `<div id="gal"></div>` : ""}
    ${linkButtons(a.links)}
    ${S.guest ? "" : `<div class="rxb big" data-rx="${esc(a.id)}"></div>`}
    ${a.requireAck && !S.guest ? (r.ack ? `<p class="acked">${icon.check} أكدت الاطلاع</p>` : `<button class="btn primary block ack-btn" id="ack">${icon.check} تأكدت من الاطلاع</button>`) : ""}
    ${isStaff() ? `<div id="stats" class="stats"><div class="skel sm"></div></div>` : ""}
    ${canEdit ? `<div class="row-actions">
      <button class="btn" id="ed">تعديل</button>
      <button class="btn" id="pin">${a.pinned ? "إلغاء التثبيت" : "تثبيت"}</button>
      <button class="btn" id="end">${isExpired(a) ? "↩︎ إعادة تفعيل" : "⏹ انتهى التبليغ"}</button>
      <button class="btn danger" id="del">حذف</button></div>` : ""}
  </article>`);
  const mark = (ack) => {
    const data = ack ? { at: NOW, ack: true } : { at: NOW };
    S.reads.set(id, { ...(S.reads.get(id) || {}), ...data, ack: ack || (S.reads.get(id) || {}).ack }); saveReadsLocal();
    return S.api.batch([{ op: "set", path: `announcements/${id}/reads/${S.user.uid}`, data, merge: true }, { op: "set", path: `users/${S.user.uid}/reads/${id}`, data, merge: true }]);
  };
  if (a.img) import("./annimg.js").then((m) => { $("#gal", b).outerHTML = m.gallery(a); m.hydrateImgs(b); setTimeout(() => m.zoomable(b), 50); const t = setInterval(() => { if (b.querySelector(".ann-img img")) { m.zoomable(b); clearInterval(t); } }, 300); setTimeout(() => clearInterval(t), 8000); });
  if (S.guest) return;
  import("./react.js").then((m) => m.hydrateRx(b));
  if (!S.reads.has(id)) { mark(false).catch(() => {}); renderFeedList(); }
  const ak = $("#ack", b);
  if (ak) ak.onclick = async () => { ak.disabled = true; try { await mark(true); ak.outerHTML = `<p class="acked">${icon.check} أكدت الاطلاع</p>`; renderFeedList(); } catch { toast("تعذر التأكيد", "err"); ak.disabled = false; } };
  if (canEdit) {
    $("#ed", b).onclick = () => openCompose({ ann: a });
    $("#pin", b).onclick = async () => { await S.api.update(`announcements/${id}`, { pinned: !a.pinned, updatedAt: NOW }); audit("ann_pin", id, a.title); closeSheet(); toast(a.pinned ? "تم إلغاء التثبيت" : "تم التثبيت"); };
    const ended = isExpired(a);
    confirmClick($("#end", b), async () => {
      try { await S.api.update(`announcements/${id}`, { expiresAt: ended ? null : NOW, ...(ended ? {} : { pinned: false }), updatedAt: NOW }); audit(ended ? "ann_reopen" : "ann_end", id, a.title); closeSheet(); toast(ended ? "رجع التبليغ فعّال ✓" : "انتهى التبليغ ✓ — نزل لأسفل القائمة"); }
      catch (e) { console.error(e); toast("تعذر", "err"); }
    }, ended ? "يرجع فعّال — اضغط للتأكيد" : "ينتهي هسة — اضغط للتأكيد");
    confirmClick($("#del", b), async () => { await S.api.del(`announcements/${id}`); audit("ann_delete", id, a.title); closeSheet(); toast("تم الحذف"); });
  }
  if (isStaff()) loadStats(a, b);
}
async function loadStats(a, root) {
  const box = $("#stats", root); if (!box) return;
  try {
    await getUsers();
    const aud = audienceOf(a.target, S.users);
    const [read, acked] = await Promise.all([
      S.api.count(`announcements/${a.id}/reads`),
      a.requireAck ? S.api.count(`announcements/${a.id}/reads`, { where: [["ack", "==", true]] }) : 0
    ]);
    const pct = (n) => (aud.length ? Math.min(100, Math.round((n / aud.length) * 100)) : 0);
    box.innerHTML = `<div class="stat-head"><span>الاطلاع</span><strong>${read} / ${aud.length}</strong><em>${pct(read)}%</em></div>
      <div class="bar"><i style="width:${pct(read)}%"></i></div>
      ${a.requireAck ? `<div class="stat-head mt"><span>أكدوا</span><strong>${acked} / ${aud.length}</strong><em>${pct(acked)}%</em></div><div class="bar ack"><i style="width:${pct(acked)}%"></i></div>` : ""}
      <button class="btn sm ghost" id="who">عرض الأسماء</button><div id="whobox"></div>`;
    $("#who", box).onclick = async (e) => {
      e.target.disabled = true; e.target.textContent = "جاري التحميل…";
      const readers = await S.api.query(`announcements/${a.id}/reads`);
      const m = new Map(readers.map((r) => [r.id, r]));
      const by = (x, y) => (x.subgroup || "").localeCompare(y.subgroup || "") || (x.name || "").localeCompare(y.name || "", "ar");
      const L = {
        read: aud.filter((u) => m.has(u.uid)).sort((x, y) => (m.get(y.uid).at || 0) - (m.get(x.uid).at || 0)),
        unread: aud.filter((u) => !m.has(u.uid)).sort(by),
        ...(a.requireAck ? { unack: aud.filter((u) => m.has(u.uid) && !m.get(u.uid).ack).sort(by) } : {})
      };
      const T = { read: "👁️ شافوه", unread: "⏳ ما شافوه", unack: "⚠️ شافوه وما أكدوا" };
      let tab = "read", q = "";
      e.target.remove();
      const draw = () => {
        const list = L[tab].filter((u) => !q || (u.name || "").includes(q) || (u.code || "").toUpperCase().includes(q.toUpperCase()) || (u.subgroup || "").toUpperCase() === q.toUpperCase());
        let grp = "";
        $("#whobox", box).innerHTML = `<div class="who-tabs">${Object.keys(L).map((k) => `<button class="${k === tab ? "on" : ""}" data-wt="${k}">${T[k]} <b>${L[k].length}</b></button>`).join("")}</div>
          <div class="who-tools"><input id="who-q" placeholder="ابحث باسم أو كود أو كروب (A2)" value="${esc(q)}">${tab !== "read" && L[tab].length ? `<button class="btn sm ghost" id="who-cp">📋 نسخ الأسماء</button>` : ""}</div>
          <ol class="who-list">${list.map((u) => { const r = m.get(u.uid), g = u.subgroup || "—", h = tab !== "read" && g !== grp ? ((grp = g), `<li class="who-g">${esc(g)}</li>`) : "";
            return `${h}<li><span class="who-n" dir="auto">${esc(u.name)}</span><small dir="ltr">${esc(u.code || g)}</small>${tab === "read" && r && r.at ? `<time>${esc(ago(r.at))}${r.ack ? " · ✓" : ""}</time>` : ""}</li>`; }).join("") || `<li class="who-e">ماكو</li>`}</ol>`;
        $$("[data-wt]", box).forEach((x) => (x.onclick = () => { tab = x.dataset.wt; draw(); }));
        const qi = $("#who-q", box); qi.oninput = () => { q = qi.value.trim(); const pos = qi.selectionStart; draw(); const n = $("#who-q", box); n.focus(); n.setSelectionRange(pos, pos); };
        const cp = $("#who-cp", box); if (cp) cp.onclick = async () => {
          const txt = list.map((u) => `${u.name} (${u.code || u.subgroup || ""})`).join("\n");
          try { await navigator.clipboard.writeText(txt); toast(`انتسخت ${list.length} اسم ✓`); } catch { toast("تعذر النسخ", "err"); }
        };
      };
      draw();
    };
  } catch (e) { console.error(e); box.innerHTML = `<p class="muted small">تعذر تحميل الإحصائيات</p>`; }
}

/* ---------- حسابي ---------- */
function renderMe() {
  const p = S.profile;
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  const notif = "Notification" in window ? Notification.permission : "unsupported";
  const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const pushOn = (() => { try { return !!localStorage.getItem(`mucom50.push.${S.user.uid}`); } catch { return false; } })();
  const LSg = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
  // إحصائيات من التلفون نفسه (بدون أي قراءة من السيرفر)
  const qp = LSg("mucom50.qprog") || { q: {}, days: {} }, qs = Object.values(qp.q || {});
  const solved = qs.length, ok = qs.reduce((a, x) => a + (x.ok || 0), 0), tries = qs.reduce((a, x) => a + (x.n || 0), 0);
  let streak = 0; { const d = new Date(); if (!(qp.days || {})[d.toDateString()]) d.setDate(d.getDate() - 1); while ((qp.days || {})[d.toDateString()]) { streak++; d.setDate(d.getDate() - 1); } }
  const done = Object.keys((LSg("mucom50.done." + S.user.uid) || { m: {} }).m || {}).length;
  const aq = LSg("mucom50.aiq"), aiUsed = aq && aq.d === new Date().toDateString() ? aq.n : 0;
  const wrong = qs.filter((x) => x.wrong).length, aiSets = (LSg("mucom50.aiq." + S.user.uid) || []).length;
  const role = ROLES[p.role] + (p.role === "leader" && p.leaderOf ? " · " + p.leaderOf : "");
  const acad = (p.perms || []).some((x) => x === "academic" || x === "lectures") && !["admin", "assistant"].includes(p.role);
  const nState = notif === "unsupported" ? (iOS && !standalone ? ["warn", "ضيف المنصة للشاشة الرئيسية أول (iPhone)", "install"] : ["off", "هالمتصفح ما يدعم الإشعارات", ""])
    : notif === "granted" ? (pushOn ? ["ok", "مفعّلة — توصلك حتى والمنصة مسدودة", "test"] : ["warn", "مفعّلة بس الجهاز ما مسجّل بعد", "notif"])
    : notif === "denied" ? ["off", "مرفوضة — فعّلها من إعدادات المتصفح للموقع", "help"] : ["warn", "مو مفعّلة — راح تفوتك التبليغات", "notif"];
  $("#view").innerHTML = `<section class="me me2">
    <div class="me-hero">
      <div class="avatar lg">${esc((p.officialName || p.name || "?").trim()[0])}</div>
      <h2 dir="auto">${esc(p.officialName || p.name)}</h2>
      <div class="me-chips">${isRep(p) ? `<span class="chip-r rep">👑 ممثل الدفعة</span>` : ["admin", "assistant", "leader"].includes(p.role) ? `<span class="chip-r mum">🛡 الممثلية</span>` : ""}<span class="chip-r">${esc(role)}</span>${acad ? `<span class="chip-r acad">🎓 مشرف أكاديمي</span>` : ""}<span dir="ltr">👥 ${esc(p.subgroup || "—")}</span><button class="chip-c" id="me-code" dir="ltr" ${p.code ? "" : "disabled"}>🪪 ${esc(p.code || "بدون كود")}</button></div>
      <p class="muted small" dir="ltr">${esc(S.user.email || "")}</p>
      <span class="me-st ${p.status === "approved" ? "ok" : "wait"}">${p.status === "approved" ? "✓ حساب مقبول" : "⏳ بانتظار موافقة الكادر"}</span>
    </div>

    <h3 class="me-h">📈 إنجازي</h3>
    <div class="me-stats">
      <div><strong>${done}</strong><span>محاضرة خلصتها</span></div>
      <div><strong>${solved}</strong><span>سؤال حليته</span></div>
      <div><strong>${tries ? Math.round((ok / tries) * 100) + "%" : "—"}</strong><span>نسبة الصح</span></div>
      <div><strong>${streak ? streak + " 🔥" : "0"}</strong><span>أيام ورا بعض</span></div>
    </div>
    <p class="muted tiny">المساعد الذكي اليوم: ${isStaff() ? "بدون حد (كادر)" : `${Math.max(0, 40 - aiUsed)} طلب باقي من 40`}</p>

    <h3 class="me-h">⚡ وصول سريع</h3>
    <div class="me-quick">
      <button data-go="wrong" ${wrong ? "" : "disabled"}><i>🎯</i><span>أخطائي</span><small>${wrong ? wrong + " سؤال" : "ماكو"}</small></button>
      <button data-go="aiq"><i>🤖</i><span>أسئلتي المولّدة</span><small>${aiSets ? aiSets + " مجموعة" : "ولّد أسئلة"}</small></button>
      <button data-go="tickets"><i>🎫</i><span>طلباتي</span><small>طلب أو شكوى</small></button>
      <button data-go="info"><i>📚</i><span>دراستي</span><small>جدول ومحفوظات</small></button>
      <button data-go="share"><i>🔗</i><span>شارك المنصة</span><small>ويا زملائك</small></button>
      <button data-go="help"><i>❓</i><span>شلون أستخدمها</span><small>شرح الأقسام</small></button>
      ${p.status === "approved" || isStaff() ? `<button data-go="hx"><i><img src="hx/icon-96.png" alt="" width="26" height="26" style="border-radius:7px;display:block"></i><span>Hx50</span><small>تدريب الهستري</small></button>` : ""}
    </div>

    <h3 class="me-h">⚙️ الإعدادات</h3>
    <div class="me-set">
      <div class="me-row"><i>🔔</i><span><strong>الإشعارات</strong><small class="${nState[0]}">${nState[1]}</small></span>
        ${nState[2] === "notif" ? `<button class="btn sm primary" id="notif">تفعيل</button>` : nState[2] === "test" ? `<button class="btn sm ghost" id="ntest">تجربة</button>` : nState[2] === "install" ? `<button class="btn sm primary" id="install2">شلون؟</button>` : nState[2] === "help" ? `<button class="btn sm ghost" id="nhelp">شلون؟</button>` : ""}</div>
      ${!standalone ? `<div class="me-row"><i>📲</i><span><strong>التطبيق</strong><small class="warn">مو مضاف للشاشة الرئيسية</small></span><button class="btn sm primary" id="install">إضافة</button></div>` : `<div class="me-row"><i>📲</i><span><strong>التطبيق</strong><small class="ok">مضاف للشاشة الرئيسية ✓</small></span></div>`}
      ${apkRow()}
      <div class="me-row"><i>✏️</i><span><strong>بياناتي</strong><small>${p.status === "pending" ? "تكدر تعدّلها قبل القبول" : "لتعديل الاسم أو الكروب قدّم طلب"}</small></span>${p.status === "pending" ? `<button class="btn sm" id="edit">تعديل</button>` : `<button class="btn sm ghost" id="req">طلب تعديل</button>`}</div>
      <div class="me-row me-skin"><i>🎨</i><span><strong>شكل المنصة</strong><small>ذهبي (الأصلي) أو NORVIXO أو بابِلِم — يتغيّر فوراً</small></span>${skinToggle("in-me")}</div>
      <div class="me-row"><i>📴</i><span><strong>الدراسة بدون نت</strong><small id="off-st">جهّز بنك الأسئلة والمحاضرات وصور العملي مرة وحدة</small></span><button class="btn sm primary" id="off-go">📥 جهّز</button></div>
      <div class="me-row"><i>🔄</i><span><strong>تحديث المنصة</strong><small>إذا شي ما يطلع صح</small></span><button class="btn sm ghost" id="hard">تحديث</button></div>
    </div>

    <div class="me-foot">
      <button class="btn ghost block" id="out">تسجيل الخروج</button>
      ${isAdmin() ? "" : `<button class="btn ghost block danger-t" id="delme">حذف حسابي</button>`}
      <p class="fine about">${esc(APP.name)} · ${esc(APP.college)} · <a href="privacy.html" target="_blank" rel="noopener">سياسة الخصوصية</a></p>
    </div></section>`;
  const go = (t) => { NAV.push(S.tab); S.tab = t; $$("[data-tab]").forEach((x) => x.classList.toggle("on", x.dataset.tab === t)); renderTab(); scrollTo(0, 0); };
  const installHelp = async () => {
    if (S.installEvt) { S.installEvt.prompt(); S.installEvt = null; return; }
    openSheet(`<div class="detail"><h2>إضافة للشاشة الرئيسية</h2>
      <p><strong>آيفون (Safari):</strong> زر المشاركة ⬆︎ ← «إضافة إلى الشاشة الرئيسية». لازم Safari، مو Chrome. بعدها افتح المنصة من الأيقونة وفعّل الإشعارات.</p>
      <p><strong>أندرويد (Chrome):</strong> القائمة ⋮ ← «تثبيت التطبيق» أو «إضافة للشاشة الرئيسية».</p></div>`);
  };
  $$("[data-go]").forEach((b) => (b.onclick = async () => {
    const k = b.dataset.go;
    if (k === "tickets" || k === "info") return go(k);
    if (k === "wrong") return (await import("./qbank.js")).reviewWrong();
    if (k === "aiq") { const subs = await (await import("./state.js")).getSubjects().catch(() => []); return (await import("./aiq.js")).openAIQ(subs.filter((x) => x.stage === currentStage())); }
    if (k === "share") { const d = { title: "MUCOM 50", text: "المنصة الرسمية لدفعة MUCOM 50 — التبليغات، الملازم، بنك الأسئلة والمساعد الذكي", url: "https://mucom50.github.io/" };
      try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(d.url); toast("انتسخ رابط المنصة ✓"); } } catch {} return; }
    if (k === "help") return (await import("./help.js")).openHelp("feed");
    if (k === "hx") { if (needNet("Hx50 (المريض الذكي)")) return; location.href = "hx/"; return; }
  }));
  const cc = $("#me-code"); if (cc) cc.onclick = async () => { try { await navigator.clipboard.writeText(p.code); toast("انتسخ الكود ✓"); } catch {} };
  { const og = $("#off-go"); if (og) { og.onclick = () => import("./offline.js").then((m) => m.panel()); import("./offline.js").then((m) => m.summary()).then((t) => { const x = $("#off-st"); if (x && t) x.textContent = t; }).catch(() => {}); } }
  const ed = $("#edit"); if (ed) ed.onclick = openEditProfile;
  const rq = $("#req"); if (rq) rq.onclick = () => { go("tickets"); setTimeout(() => { try { openTicketForm(); } catch {} }, 300); };
  const n = $("#notif"); if (n) n.onclick = enableNotifications;
  const nt = $("#ntest"); if (nt) nt.onclick = async () => {
    try { const r = S.swReg || (await navigator.serviceWorker.ready); await r.showNotification("🔔 تجربة الإشعارات", { body: "إذا شايف هالرسالة، الإشعارات شغالة عندك ✓", icon: "icons/icon-192.png", badge: "icons/badge-96.png", tag: "test", dir: "rtl", lang: "ar" }); toast("انرسل إشعار تجربة"); }
    catch { toast("تعذر — جرّب تحديث المنصة", "err"); }
  };
  const nh = $("#nhelp"); if (nh) nh.onclick = () => openSheet(`<div class="detail"><h2>تفعيل الإشعارات</h2><p><strong>أندرويد (Chrome):</strong> اضغط 🔒 يم الرابط ← الأذونات ← الإشعارات ← سماح، وبعدها حدّث الصفحة.</p><p><strong>آيفون:</strong> الإعدادات ← الإشعارات ← MUCOM 50 ← سماح.</p></div>`);
  const i1 = $("#install"); if (i1) i1.onclick = installHelp;
  const ap = $("#apk"); if (ap) ap.onclick = apkSheet;
  const i2 = $("#install2"); if (i2) i2.onclick = installHelp;
  bindSkinToggle($("#view"));
  $("#hard").onclick = async () => {
    try { const ks = await caches.keys(); await Promise.all(ks.map((k) => caches.delete(k))); const r = await navigator.serviceWorker.getRegistration(); if (r) await r.update(); } catch {}
    try { Object.keys(localStorage).filter((k) => /^mucom50\.(c|uc|rc|my|qidx|qb)\b/.test(k)).forEach((k) => localStorage.removeItem(k)); } catch {}
    toast("جاري التحديث…"); setTimeout(() => location.reload(), 400);
  };
  $("#out").onclick = () => S.api.signOut();
  confirmClick($("#delme"), async () => {
    try { await S.api.del(`users/${S.user.uid}`); toast("انحذف حسابك"); await S.api.signOut(); }
    catch (e) { console.error(e); toast("تعذر الحذف", "err"); }
  }, "يحذف بياناتك نهائياً — اضغط للتأكيد");
}
async function enableNotifications() {
  if (!("Notification" in window)) return toast("هالمتصفح ما يدعم الإشعارات", "err");
  const r = await Notification.requestPermission();
  if (r !== "granted") { toast("ما تفعّلت الإشعارات"); return renderTab(); }
  // الإشعارات الكاملة (حتى والتطبيق مسدود) — إذا مفعّلة الإعدادات المتقدمة
  const ok = await registerPush(true);
  toast(ok ? "تم تفعيل الإشعارات 🔔 توصلك حتى والمنصة مسدودة" : "تفعّلت — بس الإشعارات الكاملة بعدها ما مضبوطة بالمنصة");
  renderTab();
}
// يسجّل الجهاز بـ FCM ويحفظ الرمز (مرة لكل جهاز، ويتجدد كل أسبوع)
async function registerPush(force = false) {
  const vk = (S.pub && S.pub.vapidKey) || vapidKey;
  if (S.guest || DEMO || !vk || !("Notification" in window) || Notification.permission !== "granted") return false;
  const k = `mucom50.push.${S.user.uid}`;
  const sig = `${S.profile.status}|${S.profile.mainGroup}|${S.profile.subgroup}${S.profile.role === "admin" ? "|ops" : ""}${S.profile.pushTest ? "|t" : ""}`; // إذا تغيّر الكروب أو القبول (أو صار أدمن: تنبيهات الإدارة) نعيد الاشتراك
  let o = null; try { o = JSON.parse(localStorage.getItem(k) || "null"); } catch {}
  // ما نرجع قبل ما نسأل Firebase عن الرمز: إذا اشتراك الجهاز انمسح (حارس التشغيل يمسح الـ service worker، أو مسح الكاش)
  // الرمز يتبدّل، وچان الجهاز يبقى 7 أيام بدون إشعارات بصمت (تجربة حسن 16/12). getToken محلي إذا الرمز نفسه — ولا قراءة Firestore
  try {
    const reg = S.swReg || (await navigator.serviceWorker.ready);
    const token = await S.api.enablePush(vk, reg);
    // الإشعارات صارت بـ «مواضيع» FCM: الجهاز يدخل طابور الاشتراك مرة وحدة، والمرسل يرسل للموضوع بدون ما يقرا كل الأجهزة
    if (S.profile.status !== "approved" && !isStaff()) return true; // يشترك بعد القبول (sig يتغيّر وقتها)
    const re = !o || o.v !== 3 || o.sig !== sig || o.t !== token.slice(-24) || Date.now() - o.at > 30 * 864e5;
    if (re)
      { await S.api.set(`subq/${token.slice(0, 1400)}`, { uid: S.user.uid, at: NOW, ua: navigator.userAgent.slice(0, 120) }); if (S.profile.role === "admin") kickPush(); } // الممثل: يشترك فوراً بتنبيهات الإدارة بدل انتظار الدورة
    localStorage.setItem(k, JSON.stringify({ at: re ? Date.now() : o.at, v: 3, sig, t: token.slice(-24) }));
    try { localStorage.removeItem(`mucom50.pushErr.${S.user.uid}`); } catch {}
    return true;
  } catch (e) { console.warn("push", e); try { localStorage.setItem(`mucom50.pushErr.${S.user.uid}`, String(Date.now())); } catch {} return false; }
}
