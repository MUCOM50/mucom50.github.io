// بوابة Hx50: نفس دخول منصة MUCOM 50 (حساب Google) + لازم الحساب مقبول من الممثلية.
// بيانات المرضى ما تنرسل لـ Firestore أبداً: تنحفظ على الجهاز بس (لكل حساب لحاله).
import { createApi, CONFIG, DEMO, NOW } from "../js/data.js";
import { providersOf, callChain } from "../js/aiproviders.js";
const hesc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const $ = (s) => document.querySelector(s);
// تثبيت Hx50 كتطبيق: نمسك حدث التثبيت مبكراً حتى زر «Install» يشتغل (Android / Chrome / Edge)
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); window.HX_INSTALL = e; document.dispatchEvent(new Event("hx-installable")); });
window.addEventListener("appinstalled", () => { window.HX_INSTALL = null; document.dispatchEvent(new Event("hx-installed")); });
// الـ service worker تسجّله المنصة الرئيسية؛ إذا ما موجود (أول فتحة لـ Hx50 مباشرة) نسجّله بنفس الرابط بالضبط حتى ما يتغير
async function ensureSW() {
  try {
    if (!("serviceWorker" in navigator) || DEMO || !CONFIG) return;
    if (await navigator.serviceWorker.getRegistration("../")) return;
    const q = new URLSearchParams({ apiKey: CONFIG.apiKey, projectId: CONFIG.projectId, messagingSenderId: CONFIG.messagingSenderId || "", appId: CONFIG.appId });
    await navigator.serviceWorker.register("../sw.js?" + q.toString(), { scope: "../", updateViaCache: "none" });
  } catch (e) { console.warn("sw", e); }
}
const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
const msg = (html) => { $("#gmsg").innerHTML = html; document.querySelectorAll("#gmsg [data-reload]").forEach((b) => (b.onclick = () => location.reload())); };
const OK_TTL = 12 * 36e5;   // نتذكر القبول 12 ساعة حتى ما نصرف قراءات Firestore بكل فتحة
const CFG_TTL = 6 * 36e5;   // نفس كاش المنصة الرئيسية لإعدادات الـ AI
const DAILY = 60;           // حد يومي لكل جهاز (المفتاح مجاني ومشترك ويا كل الدفعة)

const withTimeout = (pr, ms) => Promise.race([pr, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
let api, authed = false, started = false, fastOk = null;
// فتح سريع: إذا الحساب متحقق منه خلال 12 ساعة، المنصة تفتح فوراً (حتى بنت ضعيف)، والتحقق يكمل بالخلفية
// prevOk: آخر تحقق ناجح على هذا الجهاز (بأي وقت). يخلّي Hx50 تنفتح بدون نت، والتحقق يرجع أول ما يرجع النت
let prevOk = null, staleStart = false;
try { const c = JSON.parse(LS("mucom50.hxok") || "null"); if (c && c.uid) { prevOk = c; if (Date.now() - c.t < OK_TTL) fastOk = c; } } catch {}
let apiResolve; const apiReady = new Promise((r) => (apiResolve = r));
let authResolve; const authP = new Promise((r) => (authResolve = r));
// إذا علگت الصفحة (اتصال بطيء أو مشكلة بالمتصفح) نطلع زر إعادة بدل ما تبقى معلّقة
const watchdog = setTimeout(() => { if (!started && !authed) msg(`<p>الاتصال بطيء أو صار خلل.</p><button class="btn pri" data-reload>إعادة المحاولة</button><div><button class="btn sm" id="greset" style="margin-top:12px">مسح الكاش وإعادة الدخول</button></div>`), bindReset(); }, 15000);
function bindReset() { const b = $("#greset"); if (b) b.onclick = () => { LS("mucom50.hxok", ""); location.reload(); }; }
function outBtn() { return `<div><button class="btn sm" id="gout" style="margin-top:14px">تسجيل الخروج</button></div>`; }
function bindOut() { const b = $("#gout"); if (b) b.onclick = async () => { LS("mucom50.hxok", ""); await api.signOut(); location.reload(); }; }

function showLogin() {
  msg(`<p>منصة تدريب على أخذ الهستري وكتابته، لطلبة MUCOM 50 بس.</p>
    <p>ادخل بنفس حساب Google اللي تدخل بيه منصة الدفعة. الدخول للحسابات المقبولة من الممثلية بس.</p>
    <button class="btn pri" id="gin">الدخول بحساب Google</button>
    <p style="font-size:14px;margin-top:14px">ما عندك حساب؟ <a href="../">سجّل بمنصة الدفعة أول</a></p>`);
  $("#gin").onclick = async () => { try { await api.signIn(); } catch (e) { console.error(e); msg(`<p>فشل تسجيل الدخول. حاول مرة ثانية.</p><button class="btn pri" data-reload>رجوع</button>`); } };
}

/* ---------- إعدادات الـ AI (نفس مفتاح Gemini مال المنصة) ---------- */
let CFG = null;
async function aiCfg() {
  if (CFG) return CFG;
  try { const c = JSON.parse(LS("mucom50.aicfg") || "null"); if (c && Date.now() - c.t < CFG_TTL && c.d) { CFG = c.d; return CFG; } } catch {}
  const a = await getApi();
  CFG = (a && (await a.get("config/ai").catch(() => null))) || {};
  try { if (CFG.key) LS("mucom50.aicfg", JSON.stringify({ t: Date.now(), d: CFG })); } catch {}
  const out = CFG; if (!a) CFG = null;   // بدون نت: لا نحفظ إعدادات فارغة، نعيد المحاولة من يرجع النت
  return out;
}

function quota(staff) {
  const d = new Date().toDateString(), k = "mucom50.hxq";
  let q = {}; try { q = JSON.parse(LS(k) || "{}"); } catch {}
  if (q.d !== d) q = { d, n: 0 };
  return { left: () => (staff ? "بدون حد (كادر)" : Math.max(0, DAILY - q.n)), ok: () => staff || q.n < DAILY, use: () => { q.n++; LS(k, JSON.stringify(q)); } };
}

const b64 = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(blob); });
const PKEY = "mucom50.hxprov";
const pref = () => LS(PKEY) || "auto";
// Hx50 عندها مفاتيح منفصلة (config/ai → hx) حتى ما تضغط على مساعد المنصة
async function hxProviders() {
  const c = await aiCfg(), h = c.hx || {};
  const own = providersOf({ key: h.key, model: h.model, extra: h.extra }).map((p) => ({ ...p, id: "hx-" + p.id }));
  return h.useMain ? [...own, ...providersOf(c)] : own;
}
async function chain() {
  const all = await hxProviders();
  const p = pref(); if (p === "auto") return all;
  const sel = all.find((x) => x.id === p);
  return sel ? [sel, ...all.filter((x) => x !== sel)] : all;   // المختار أول، والباقي احتياط
}
async function fillProviders() {
  const el = document.getElementById("hxProv"); if (!el) return;
  const all = await hxProviders();
  el.innerHTML = `<option value="auto">Auto (best available)</option>` + all.map((p) => `<option value="${hesc(p.id)}">${hesc(p.name)}${p.vision ? "" : " (text only)"}</option>`).join("");
  el.value = all.some((x) => x.id === pref()) ? pref() : "auto";
  el.onchange = () => LS(PKEY, el.value);
}

function makeSample(staff) {
  const Q = quota(staff);
  window.HX_LEFT = Q.left;
  const fn = async (input, opts = {}) => {
    const c = await aiCfg();
    if ((c.hx || {}).enabled === false) throw { code: "not_granted", message: "AI off" };
    if (!Q.ok()) throw { code: "rate_limited", message: "daily" };
    const text = typeof input === "string" ? input : (input || []).map((m) => m.content).join("\n\n");
    const json = /Return ONLY JSON/i.test(text);
    const images = [];
    for (const im of opts.images || []) images.push({ mime: im.type || "image/png", data: await b64(im) });
    const list = await chain();
    if (!list.length) throw { code: "not_granted", message: "no provider" };
    if (!opts.free) Q.use();   // إعادة الجواب من «حارس الشخصية» ما تنحسب على الطالب
    let out;
    const req = { text, images, json, max: json ? 8192 : 1024, temperature: json ? 0.4 : 0.7, fast: !!opts.fast, onText: opts.onText ? (t) => { try { opts.onText({ text: t, delta: t }); } catch {} } : null };
    // وقت الزحمة (كل النماذج خلص حدها بالدقيقة): ننتظر 20 ثانية ونعيد مرة وحدة، بدل ما نطلّع خطأ للطالب
    const run = () => callChain(list, req, (p) => { window.HX_VIA = p.name; });
    try { out = await run(); }
    catch (e) {
      const busy = e.code === "rate_limited" && !/per ?day|perday|daily/i.test(e.message || "");
      if (!busy) throw { code: e.code || "error", message: e.message || "error" };
      document.dispatchEvent(new CustomEvent("hx-busy", { detail: 20 }));
      await new Promise((r) => setTimeout(r, 20000));
      try { out = await run(); } catch (e2) { throw { code: e2.code || "error", message: e2.message || "error" }; }
    }
    if (opts.onText) try { opts.onText({ text: out, delta: out }); } catch {}
    return { text: out, truncated: false };
  };
  fn.limits = async () => ({ images: true });
  return fn;
}

// المايك: تحچي بالعراقي ويتحول لكتابة (Web Speech API). إذا المتصفح ما يدعمه، الزر ما يطلع
function dictation() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  let rec = null, fin = () => {}, st = () => {}, part = () => {};
  const set = (state) => { try { st({ state }); } catch {} };
  return {
    onFinal: (f) => { fin = f; }, onState: (f) => { st = f; }, onPartial: (f) => { part = f; },
    start: () => new Promise((res, rej) => {
      try {
        // جملة وحدة بكل ضغطة: كروم الأندرويد يرجّع نفس الكلام أكثر من مرة إذا continuous، فناخذ آخر نص بس ونكتبه مرة وحدة بالنهاية
        rec = new SR(); rec.lang = "ar-IQ"; rec.interimResults = true; rec.continuous = false; rec.maxAlternatives = 1;
        let last = "";
        rec.onstart = () => { set("listening"); res(); };
        rec.onresult = (e) => { const r = e.results[e.results.length - 1]; const t = (r && r[0] && r[0].transcript || "").trim(); if (t) last = t; try { part({ text: last }); } catch {} };
        rec.onerror = (e) => { if (e.error === "no-speech" || e.error === "aborted") return; set("idle"); rej({ code: e.error === "not-allowed" || e.error === "service-not-allowed" ? "not_granted" : "error", message: e.error }); };
        rec.onend = () => { set("idle"); try { part({ text: "" }); } catch {} if (last) { try { fin({ text: last }); } catch {} last = ""; } };
        rec.start();
      } catch (e) { set("idle"); rej({ code: "error", message: String(e) }); }
    }),
    stop: async () => { try { rec && rec.stop(); } catch {} }
  };
}

const downloads = {
  async save({ filename, data }) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: "text/plain;charset=utf-8" }));
    a.download = filename || "download.txt"; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
};

function start(u, ok) {
  if (started) return; started = true; clearTimeout(watchdog);
  window.HX_NS = u.uid;
  window.HX_WEB = true;
  window.HX_NAME = String(u.displayName || "").trim().split(/\s+/)[0] || "";
  const sample = makeSample(ok.staff);
  window.claude = { use: async (n) => (n === "sample" ? sample : n === "downloads" ? downloads : n === "dictation" ? dictation() : null) };
  $("#gate").hidden = true;
  document.querySelector(".app").hidden = false;
  window.HX_FILLPROV = () => fillProviders().catch(() => {});
  fillProviders().catch(() => {});
  // البلاغات والملاحظات تروح لصندوق «الطلبات» بمنصة الدفعة؛ والإحصائيات بدون أسماء لـ hxstats
  window.HX_FS = {
    staff: !!ok.staff,
    async ticket({ type, subject, body }) {
      const a = await getApi(); if (!a) throw new Error("offline");
      await withTimeout(authP, 12000);
      const p = (await a.get(`users/${u.uid}`)) || {};
      await a.add("tickets", { uid: u.uid, name: p.officialName || p.name || String(u.displayName || ""), code: p.code || "", subgroup: p.subgroup || "", type, subject: String(subject).slice(0, 100), body: String(body).slice(0, 2000), anonymous: false, status: "open", reply: "", createdAt: NOW });
    },
    async stat(d) { const a = await getApi(); if (!a) return; await withTimeout(authP, 12000); await a.add("hxstats", { ...d, at: NOW }); },
    // إحصائيات الصف تنقرا مرة بالساعة بس (كل فتحة كانت تكلف لحد 2000 قراءة من حد Firestore المجاني)
    async stats() { try { const c = JSON.parse(LS("mucom50.hxst") || "null"); if (c && Date.now() - c.t < 36e5) return c.d; } catch {}
      const a = await getApi(); if (!a) throw new Error("offline"); await withTimeout(authP, 12000); const d = await a.query("hxstats", { orderBy: [["at", "desc"]], limit: 800 });
      try { LS("mucom50.hxst", JSON.stringify({ t: Date.now(), d })); } catch {} return d; }
  };
  const s = document.createElement("script"); s.src = "app.js?v=35"; document.body.appendChild(s);
}

/* ---------- التشغيل: بعد ما كل التعريفات فوق تجهز ---------- */
// بدون نت: إذا الحساب انقبل قبل على هذا الجهاز، تنفتح الورقة والقاموس والبطاقات؛ والـ AI يرجع من يرجع النت
function startOffline() {
  if (started || !prevOk) return false;
  staleStart = true; window.HX_OFFLINE = true;
  start({ uid: prevOk.uid, displayName: prevOk.name || "" }, prevOk);
  return true;
}
// التحقق بالخلفية بعد فتح بدون نت: إذا القبول انشال، نرجع للبوابة
async function reverify(u) {
  if (!staleStart) return;
  if (navigator.onLine === false) { window.addEventListener("online", () => reverify(u), { once: true }); return; }
  try {
    const a = await getApi(); if (!a) throw new Error("offline");
    const p = await withTimeout(a.get(`users/${u.uid}`), 12000);
    const staff = p && (p.role === "admin" || p.role === "assistant");
    if (p && (p.status === "approved" || staff)) {
      LS("mucom50.hxok", JSON.stringify({ uid: u.uid, t: Date.now(), staff: !!staff, name: String(u.displayName || "") }));
      staleStart = false; window.HX_OFFLINE = false; document.dispatchEvent(new Event("hx-netok")); return;
    }
    LS("mucom50.hxok", ""); location.reload();
  } catch (e) { window.addEventListener("online", () => reverify(u), { once: true }); }
}
function bindAuth(a) {
  a.onAuth(async (u) => {
    authed = true; if (u) authResolve(u);
    if (started) {
      const sid = (fastOk || prevOk || {}).uid;
      if (!u) { if (navigator.onLine === false) return; LS("mucom50.hxok", ""); location.reload(); return; }
      if (u.uid !== sid) { LS("mucom50.hxok", ""); location.reload(); return; }
      if (staleStart) reverify(u);
      return;
    }
    if (!u) return showLogin();
    let ok = null;
    try { const c = JSON.parse(LS("mucom50.hxok") || "null"); if (c && c.uid === u.uid && Date.now() - c.t < OK_TTL) ok = c; } catch {}
    if (!ok) {
      msg(`<p>جاري التحقق من حسابك…</p>`);
      let p = null;
      const known = prevOk && prevOk.uid === u.uid;
      try { p = await withTimeout(a.get(`users/${u.uid}`), known ? 8000 : 12000); } catch (e) { console.error(e); if (known && startOffline()) { reverify(u); return; } return msg(`<p>تعذر التحقق من حسابك (${hesc(String(e && e.message || e).slice(0, 60))}). أعد المحاولة بعد شوية.</p><button class="btn pri" data-reload>إعادة المحاولة</button><div><button class="btn sm" id="greset" style="margin-top:12px">مسح الكاش وإعادة الدخول</button></div>`), bindReset(); }
      const staff = p && (p.role === "admin" || p.role === "assistant");
      if (!p) return msg(`<p>ما عندك حساب بمنصة الدفعة بعد. سجّل بمنصة MUCOM 50 أول، وبعد موافقة الممثلية تكدر تدخل هنا.</p><a class="btn pri" href="../">روح لمنصة الدفعة</a>${outBtn()}`), bindOut();
      if (p.status === "rejected") return msg(`<p>طلب تسجيلك بمنصة الدفعة مرفوض. راجع ممثل المرحلة.</p>${outBtn()}`), bindOut();
      if (p.status !== "approved" && !staff) return msg(`<p>حسابك بانتظار موافقة الممثلية. من يتقبل، تكدر تدخل لـ Hx50 بنفس الحساب.</p><a class="btn" href="../">رجوع لمنصة الدفعة</a>${outBtn()}`), bindOut();
      ok = { uid: u.uid, t: Date.now(), staff: !!staff, name: String(u.displayName || "") };
      LS("mucom50.hxok", JSON.stringify(ok));
    }
    start(u, ok);
  });
}
let apiTry = null;
// يحاول يتصل من جديد (مثلاً بعد ما يرجع النت) بدون ما نعيد تحميل الصفحة
async function getApi() {
  if (api) return api;
  const first = await apiReady; if (first) return first;
  if (navigator.onLine === false) return null;
  if (!apiTry) apiTry = withTimeout(createApi({ memory: true }), 15000).then((a) => { api = a; bindAuth(a); ensureSW(); return a; }).catch(() => null).finally(() => { setTimeout(() => (apiTry = null), 0); });
  return apiTry;
}

if (fastOk) start({ uid: fastOk.uid, displayName: fastOk.name || "" }, fastOk);
else if (prevOk && navigator.onLine === false) startOffline();
try { api = await withTimeout(createApi({ memory: true }), prevOk ? 8000 : 15000); apiResolve(api); ensureSW(); }
catch (e) { console.error(e); apiResolve(null); if (!started && !startOffline()) { clearTimeout(watchdog); msg(`<p>تعذر الاتصال. تأكد من الإنترنت وأعد المحاولة.</p><button class="btn pri" data-reload>إعادة المحاولة</button>`); } }
if (api) bindAuth(api);
window.HX_RECONNECT = getApi;
window.addEventListener("online", () => { if (!api) getApi(); });
// نت الردهة: الجهاز يگول متصل بس الإنترنت ما يوصل. نعيد المحاولة كل دقيقة بهدوء
setInterval(() => { if (staleStart && navigator.onLine !== false && !api) getApi(); }, 60000);

