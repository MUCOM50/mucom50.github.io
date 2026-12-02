// بوابة Hx Assist: نفس دخول منصة MUCOM 50 (حساب Google) + لازم الحساب مقبول من الممثلية.
// بيانات المرضى ما تنرسل لـ Firestore أبداً: تنحفظ على الجهاز بس (لكل حساب لحاله).
import { createApi } from "../js/data.js";

const $ = (s) => document.querySelector(s);
const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
const msg = (html) => { $("#gmsg").innerHTML = html; document.querySelectorAll("#gmsg [data-reload]").forEach((b) => (b.onclick = () => location.reload())); };
const OK_TTL = 12 * 36e5;   // نتذكر القبول 12 ساعة حتى ما نصرف قراءات Firestore بكل فتحة
const CFG_TTL = 6 * 36e5;   // نفس كاش المنصة الرئيسية لإعدادات الـ AI
const DAILY = 60;           // حد يومي لكل جهاز (المفتاح مجاني ومشترك ويا كل الدفعة)

let api;
try { api = await createApi(); }
catch (e) { console.error(e); msg(`<p>تعذر الاتصال. تأكد من الإنترنت وأعد المحاولة.</p><button class="btn pri" data-reload>إعادة المحاولة</button>`); }

if (api) api.onAuth(async (u) => {
  if (!u) return showLogin();
  let ok = null;
  try { const c = JSON.parse(LS("mucom50.hxok") || "null"); if (c && c.uid === u.uid && Date.now() - c.t < OK_TTL) ok = c; } catch {}
  if (!ok) {
    msg(`<p>جاري التحقق من حسابك…</p>`);
    let p = null;
    try { p = await api.get(`users/${u.uid}`); } catch (e) { console.error(e); return msg(`<p>تعذر التحقق من حسابك. أعد المحاولة بعد شوية.</p><button class="btn pri" data-reload>إعادة المحاولة</button>`); }
    const staff = p && (p.role === "admin" || p.role === "assistant");
    if (!p) return msg(`<p>ما عندك حساب بمنصة الدفعة بعد. سجّل بمنصة MUCOM 50 أول، وبعد موافقة الممثلية تكدر تدخل هنا.</p><a class="btn pri" href="../">روح لمنصة الدفعة</a>${outBtn()}`), bindOut();
    if (p.status === "rejected") return msg(`<p>طلب تسجيلك بمنصة الدفعة مرفوض. راجع ممثل المرحلة.</p>${outBtn()}`), bindOut();
    if (p.status !== "approved" && !staff) return msg(`<p>حسابك بانتظار موافقة الممثلية. من يتقبل، تكدر تدخل لـ Hx Assist بنفس الحساب.</p><a class="btn" href="../">رجوع لمنصة الدفعة</a>${outBtn()}`), bindOut();
    ok = { uid: u.uid, t: Date.now(), staff: !!staff };
    LS("mucom50.hxok", JSON.stringify(ok));
  }
  start(u, ok);
});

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
  CFG = (await api.get("config/ai").catch(() => null)) || {};
  try { if (CFG.key) LS("mucom50.aicfg", JSON.stringify({ t: Date.now(), d: CFG })); } catch {}
  return CFG;
}

function quota(staff) {
  const d = new Date().toDateString(), k = "mucom50.hxq";
  let q = {}; try { q = JSON.parse(LS(k) || "{}"); } catch {}
  if (q.d !== d) q = { d, n: 0 };
  return { left: () => (staff ? "بدون حد (كادر)" : Math.max(0, DAILY - q.n)), ok: () => staff || q.n < DAILY, use: () => { q.n++; LS(k, JSON.stringify(q)); } };
}

const b64 = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(blob); });
const FALLBACK = ["gemini-flash-latest", "gemini-flash-lite-latest", "gemini-2.5-flash"];

async function callGemini(key, model, body) {
  const list = [model, ...FALLBACK.filter((m) => m !== model)];
  let first;
  for (const m of list) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(key)}`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) return ((j.candidates || [])[0]?.content?.parts || []).map((p) => p.text || "").join("").trim();
    const e = { code: r.status === 429 ? "rate_limited" : "error", status: r.status, message: String((j.error && j.error.message) || r.status) };
    if (!first) first = e;
    if (!(r.status === 503 || r.status === 429 || r.status === 404 || /demand|overload|unavailable|not found|quota/i.test(e.message))) throw e;
  }
  throw first;
}

function makeSample(staff) {
  const Q = quota(staff);
  window.HX_LEFT = Q.left;
  const fn = async (input, opts = {}) => {
    const c = await aiCfg();
    if (!c.key || c.enabled === false) throw { code: "not_granted", message: "AI off" };
    if (!Q.ok()) throw { code: "rate_limited", message: "daily" };
    const text = typeof input === "string" ? input : (input || []).map((m) => m.content).join("\n\n");
    const parts = [{ text }];
    for (const im of opts.images || []) parts.push({ inlineData: { mimeType: im.type || "image/png", data: await b64(im) } });
    const json = /Return ONLY JSON/i.test(text);
    const model = opts.modelTier === "quick" ? "gemini-flash-lite-latest" : (c.model || "gemini-flash-latest");
    Q.use();
    const out = await callGemini(c.key, model, {
      contents: [{ role: "user", parts }],
      generationConfig: { temperature: json ? 0.4 : 0.7, maxOutputTokens: json ? 8192 : 1024, ...(json ? { responseMimeType: "application/json" } : {}) }
    });
    if (opts.onText) try { opts.onText({ text: out, delta: out }); } catch {}
    return { text: out, truncated: false };
  };
  fn.limits = async () => ({ images: true });
  return fn;
}

const downloads = {
  async save({ filename, data }) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: "text/plain;charset=utf-8" }));
    a.download = filename || "download.txt"; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
};

let started = false;
function start(u, ok) {
  if (started) return; started = true;
  window.HX_NS = u.uid;
  window.HX_WEB = true;
  const sample = makeSample(ok.staff);
  window.claude = { use: async (n) => (n === "sample" ? sample : n === "downloads" ? downloads : null) };
  $("#gate").hidden = true;
  document.querySelector(".app").hidden = false;
  const s = document.createElement("script"); s.src = "app.js?v=1"; document.body.appendChild(s);
}
