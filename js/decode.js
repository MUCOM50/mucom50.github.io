// 📘 DECODE × MUCOM 50 — ملازم DECODE v4.2 داخل المنصة (محادثة «DECODE»؛ الصيغة والقواعد: .github/DECODE.md)
//  • ملف المحاضرة (Lecture File): كل صفحة = المصدر الإنگليزي معاد ترتيبه بنفس تسلسله (LTR)، والصور تنرسم من الـ PDF الأصلي
//    على التلفون (قصّة من صفحتها — ما تنخزن صور بالمستودع، م6)، وتحته الشرح العراقي (RTL). «📄 الأصل» يفتح الصفحة الأصلية للمقارنة.
//  • ملف المراجعة والتدريب (Practice & Review): ملف مستقل بتبويبه — ما يندمج ويا ملف المحاضرة (v4.2 §9).
//  • المنشور: __/c/dc/<id>.enc بمفتاح المحتوى (نفس __/c/ مال المحاضرات) — صفر قراءات Firebase.
//    المسودة: __/dcd/<id>.enc بمفتاح خاص بيها، تنفتح بس برابط المراجعة (#decode=<id>.<مفتاح>) للكادر والمشرفين الأكاديميين.
//  • «✓ فهمتها» و«🤔» وملاحظات المراجعة بالتلفون بس (localStorage). الملزمة تنزل مرة وحدة من درايف بنفس مخزن «دفتري».
//  • الشرح بالذكاء الاصطناعي ومراجَع بشرياً (المرحلة 8) — م16: الصفحة تبيّن هذا، و«إذا يختلف ويا الملزمة، الملزمة أصح».
import { S, canLectures, vcDrop } from "./state.js";
import { NOW } from "./data.js";
import { esc, toast } from "./ui.js";
import { overlay, back, swap } from "./overlay.js";
import { isOff } from "./net.js";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const LSg = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const LSs = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const DAY = 864e5;
const PUB = "__/c/dc/", DRAFT = "__/dcd/", CACHE = "mucom50-dc-v1";
const CSS = new URL("../decode.css", import.meta.url).href;
export function css() {
  if (document.querySelector("link[data-dc]")) return Promise.resolve();
  const l = document.createElement("link"); l.rel = "stylesheet"; l.href = CSS; l.dataset.dc = "1"; document.head.appendChild(l);
  return new Promise((r) => { l.onload = r; l.onerror = r; setTimeout(r, 2500); });
}

/* ---------- التشفير: نفس صيغة __/c/ (base64 لـ iv 12 بايت + AES-GCM) ---------- */
const b64 = (s) => { s = String(s || "").trim().replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
async function unseal(text, raw) {
  const k = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  const b = b64(text);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, k, b.slice(12));
  return JSON.parse(new TextDecoder().decode(pt));
}
// مفتاح المحتوى: نفس static.js (محفوظ بالتلفون، وإذا ماكو قراءة وحدة من config/ckey) — ما يضيف قراءة جديدة
async function ckey(fresh = false) {
  let k = fresh ? null : LSg("mucom50.ck");
  if (!k) {
    if (isOff() || !S.api) return null;
    const d = await S.api.get("config/ckey").catch(() => null); k = d && d.k; if (!k) return null;
    LSs("mucom50.ck", k);
  }
  return b64(k);
}

/* ---------- الملفات: من الموقع، وبدون نت من مخزن التلفون (Cache Storage) ---------- */
async function cget(k) { try { const c = await caches.open(CACHE); const r = await c.match(new Request(location.origin + "/" + k)); return r ? r.text() : null; } catch { return null; } }
async function cput(k, t) { try { const c = await caches.open(CACHE); await c.put(new Request(location.origin + "/" + k), new Response(t)); } catch {} }
async function getText(url, keep, fresh = false) {
  if (!isOff()) {
    try { const r = await fetch(url, { cache: fresh ? "no-store" : "default" }); if (r.ok) { const t = await r.text(); if (keep) cput(keep, t); return t; } }
    catch {}
  }
  return keep ? cget(keep) : null;
}
// مستويين (قرار حسن 13/12): ✓ «مراجَعة» (__/c/dc/ — المرحلة 8) و⚡ «تلقائية» (__/c/dca/ — تتجهّز بالليل للدفعة، م9)
//  • التلقائية تطلع للطلاب بس لما meta.open (لحد ما حسن يشوف العيّنة: للكادر بس). المراجَعة تغطّي التلقائية لنفس الملزمة.
const TIER = { ok: PUB, auto: "__/c/dca/" };
let METAS = {}, metaT = 0, IDX = null;
async function meta1(tier) {
  const base = TIER[tier];
  const t = await getText(`${base}meta.json?v=${Math.floor(Date.now() / 6e4)}`, base + "meta.json", true);
  try { return t ? JSON.parse(t) : null; } catch { return null; }
}
async function metas() {
  if (metaT && Date.now() - metaT < 10 * 6e4) return METAS;
  metaT = Date.now(); IDX = null;
  const [ok, auto] = await Promise.all([meta1("ok"), meta1("auto")]);
  METAS = { ok, auto };
  return METAS;
}
const meta = async () => (await metas()).ok;
async function pubGet(name, ver, tier = "ok") {
  const base = TIER[tier] || PUB;
  const t = await getText(`${base}${name}.enc?v=${ver || 0}`, `${base}${name}.enc`);
  if (!t) return null;
  for (const fresh of [false, true]) {   // يمكن مفتاح المحتوى تبدّل
    const k = await ckey(fresh); if (!k) return null;
    try { return await unseal(t, k); } catch {}
  }
  return null;
}
const demo = () => !!(S.guest || (S.api && S.api.demo));
const autoOpen = (M) => !!(M && M.auto && M.auto.open);
// للتجربة (trial.py) بس: قائمة وأرقام مخترعة بدل الملفات المنشورة
let TRIAL = null;
export function _trial(t) { TRIAL = t; IDX = null; }
// قائمة الملازم المنشورة: [{id, lec, fid, subj, title, pages, ver, tier}] — المراجَعة أول، والتلقائية لملزمة ما إلها مراجَعة
export async function list() {
  if (TRIAL) return TRIAL.list;
  if (demo()) return [];
  if (IDX) return IDX;
  const M = await metas(), out = [];
  for (const tier of ["ok", "auto"]) {
    const m = M[tier]; if (!m || !m.index) continue;
    if (tier === "auto" && !autoOpen(M) && !canLectures()) continue;
    const L = (await pubGet("index", m.index, tier)) || [];
    for (const x of L) if (!out.some((y) => (x.fid && y.fid === x.fid) || (x.lec && y.lec === x.lec))) out.push({ ...x, tier });
  }
  return (IDX = out);
}
// هل DECODE «انطلق» للطلاب؟ (التلقائية مفتوحة) — قبلها الزر يطلع للكادر بس، إلا الملزمة المراجَعة
async function launched() { if (TRIAL) return !!TRIAL.open; return autoOpen(await metas()); }
const DRV = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([\w-]{20,})/;
const fidOf = (u) => (String(u || "").match(DRV) || [])[1] || "";
const fidsOf = (l) => (l && l.links || []).map((x) => fidOf(x && x.url)).filter(Boolean);
// ملزمة هالمحاضرة (بالـ id، أو بملف درايف نفسه — DECODE مربوط بالنسخة المعتمدة من المصدر، v4.2 المرحلة 1)
export async function forLecture(l) {
  if (!l) return null;
  const L = await list(); if (!L.length) return null;
  const fids = new Set(fidsOf(l));
  return L.find((x) => (x.lec && x.lec === l.id) || (x.fid && fids.has(x.fid))) || null;
}
export async function forFid(fid) { const L = await list(); return L.find((x) => x.fid && x.fid === fid) || null; }
// حالة زر DECODE لملزمة: {st: "ok"|"auto"|"wait", it} أو null (ما يطلع)
async function stateOf(it) {
  if (it) return { st: it.tier === "auto" ? "auto" : "ok", it };
  if (canLectures() || (await launched())) return { st: "wait", it: null };
  return null;
}
const BTN = {
  ok: (it) => ({ i: "📘", b: "الملزمة المشروحة", e: `✓ مراجَعة · ملف المحاضرة + المراجعة والتدريب${+it.pages ? ` · ${+it.pages} صفحة` : ""}` }),
  auto: (it) => ({ i: "📘", b: "الملزمة المشروحة", e: `⚡ شرح تلقائي (ما مراجَع بعد)${+it.pages ? ` · ${+it.pages} صفحة` : ""}` }),
  wait: () => ({ i: "⏳", b: "بالطريق", e: "تتجهّز بالليل حسب قرب الامتحان — ترجع تلگاها هنا" }),
};
const waitMsg = () => toast("⏳ DECODE لهالملزمة بعده يتجهّز — يتجهّز بالليل حسب قرب الامتحان، وأول ما يجهز يطلع هنا");
// زر «📘 DECODE» بصفحة المحاضرة (lecture.js) — لكل محاضرة إلها ملزمة درايف
export async function mountLecture(el, l) {
  if (!el || (demo() && !TRIAL)) return;
  const it = await forLecture(l).catch(() => null);
  if (!it && !fidsOf(l).length) return;
  const s = await stateOf(it); if (!s || !el.isConnected) return;
  await css();
  const t = BTN[s.st](it || {});
  el.innerHTML = `<button class="lp-dc ${s.st}" type="button" data-st="${s.st}"><i>${t.i}</i><span><small>DECODE × MUCOM 50</small><b>${t.b}</b><em>${t.e}</em></span></button>`;
  el.hidden = false;
  $("button", el).onclick = () => (it ? openId(it.id, { tier: it.tier }) : waitMsg());
}
// 📖 «دفتري»: زر بالشريط الفوكاني يقلب نفس الصفحة لـ DECODE (reader.js)
export async function readerBtn(fid, btn) {
  if (!btn || !fid || (demo() && !TRIAL)) return;
  const it = await forFid(fid).catch(() => null), s = await stateOf(it);
  if (!s || !btn.isConnected) return;
  await css();
  btn.dataset.st = s.st; btn.hidden = false;
  btn.setAttribute("aria-label", s.st === "wait" ? "DECODE — بالطريق" : "DECODE — الملزمة المشروحة");
}
export async function fromReader(fid, page) {
  const it = await forFid(fid).catch(() => null);
  if (!it) return waitMsg();
  return openId(it.id, { tier: it.tier, page });
}
export async function openId(id, o = {}) {
  const tier = o.tier || "ok", M = await metas(), m = M[tier];
  const ver = TRIAL ? (TRIAL.vers || {})[id] : m && m.items && m.items[id];
  if (!ver) { toast("هالملزمة مو منشورة هسه", "err"); return; }
  const pkg = TRIAL && TRIAL.pkgs ? TRIAL.pkgs[id] : await pubGet(id, ver, tier);
  if (!pkg) { toast(isOff() ? "افتحها مرة وحدة وانت بالنت، وبعدها تشتغل بدون نت" : "ما گدرت أفتح الملزمة — جرّب بعد شوية", "err"); return; }
  return openPkg(pkg, { id, tier, page: o.page });
}
// 🧪 رابط المراجعة: #decode=<id>.<مفتاح المسودة> — للكادر والمشرفين الأكاديميين بس (app.js routeHash)
export async function routeLink(hash) {
  const m = String(hash || "").match(/^#decode=([a-z0-9][a-z0-9-]{1,58})\.([A-Za-z0-9_-]{40,46})$/);
  if (!m) { toast("رابط المراجعة مو كامل", "err"); return; }
  if (S.guest) { toast("هاي للكادر بس 🔒 — سجّل دخول بحسابك", "err"); return; }
  if (!canLectures()) { toast("رابط المراجعة للكادر والمشرفين الأكاديميين بس 🔒", "err"); return; }
  const t = await getText(`${DRAFT}${m[1]}.enc?v=${Date.now()}`, `${DRAFT}${m[1]}.enc`, true);
  if (!t) { toast("المسودة مو موجودة — يمكن انشالت أو انتشرت", "err"); return; }
  let pkg; try { pkg = await unseal(t, b64(m[2])); } catch { toast("المفتاح ما يطابق المسودة — تأكد من الرابط", "err"); return; }
  return openPkg(pkg, { id: m[1], draft: true });
}

/* ---------- حالة الطالب بالتلفون: «✓ فهمتها» / «🤔» + موعد الاسترجاع + ملاحظات المراجعة ---------- */
const stKey = (id) => "mucom50.dc." + id;
const getSt = (id) => { try { const o = JSON.parse(LSg(stKey(id)) || "{}"); return { g: o.g || {}, n: o.n || {}, last: o.last || 0 }; } catch { return { g: {}, n: {}, last: 0 }; } };
const putSt = (id, st) => LSs(stKey(id), JSON.stringify(st));
// مواعيد الاسترجاع (للزون ودراستي لاحقاً): كم صفحة حان وقت استرجاعها بكل الملازم
export function dueCount() {
  let n = 0; const now = Date.now();
  try { for (const k of Object.keys(localStorage)) if (k.startsWith("mucom50.dc.")) { const g = (JSON.parse(localStorage.getItem(k)) || {}).g || {}; for (const v of Object.values(g)) if (v && v.s === "ok" && v.due && v.due <= now) n++; } } catch {}
  return n;
}

/* ---------- الكتابة: نص آمن + **غامق** ---------- */
const AR = /[\u0600-\u06FF]/;
// الشرح العربي فيه مصطلحات إنگليزية: كل مقطع إنگليزي (كلمات + أرقام + ↑↓ + أقواس إنگليزية + «→» بيناتها) يصير <bdi dir="ltr"> مستقل،
// فالسطر يبقى يتقرا من اليمين: الأسهم برّا المقاطع «←» (ويّا القراءة)، وجوّاها «→»، و«≥ 36» ما تنقلب «≤».
const LT = "A-Za-z\\u00C0-\\u024F\\u0370-\\u03FF\\u1D00-\\u1DBF", SUPS = "⁺⁻⁰¹²³⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉½";
const W_ = `[${LT}][${LT}0-9${SUPS}'’\\-/]*(?:\\.(?=[0-9${LT}])[${LT}0-9${SUPS}'’\\-/]*)*:?`;
const N_ = `[<>≥≤~±]?\\s?\\d+(?:[.,:–\\-/]\\d+)*(?:\\s?%)?`;
const NX = `(?:[<>≥≤~±]\\s?\\d+(?:[.,:–\\-/]\\d+)*|\\d+(?:[.,:–\\-/]\\d+)+)(?:\\s?%)?|\\d+\\s?%`;   // رقم «يحتاج» عزل: مقارنة، مدى، كسر، نسبة
const PA = `\\([^()\\u0600-\\u06FF]*\\)`;
const T_ = `(?:[↑↓]\\s?)?(?:${W_}|${N_}|${PA})`, T0 = `(?:[↑↓]\\s?)?(?:${W_}|${NX}|${PA})`;
const RUN = new RegExp(`${T0}(?:(?:\\s*[+×=&/→←]\\s*|\\s+)${T_})*`, "g");
function bidiAr(t) {
  let out = "", i = 0;
  for (const m of t.matchAll(RUN)) {
    const r = m[0].replace(/←/g, "→").replace(/([↑↓<>≥≤~±])\s/g, "$1\u00A0");   // «↑ HR» و«≥ 36» ما تنكسر بين سطرين
    out += esc(t.slice(i, m.index).replace(/→/g, "←")) + `<bdi dir="ltr"${r.length <= 18 ? ' class="dc-nw"' : ""}>${esc(r)}</bdi>`;
    i = m.index + m[0].length;
  }
  return out + esc(t.slice(i).replace(/→/g, "←"));
}
let RTLX = false;   // داخل الشرح العربي وجداول المراجعة: حتى السطر الإنگليزي الصافي يتعزل (مثلاً «0.5–0.9 ng/mL» ما تصير «0.9–0.5»)
const fmt = (s) => { const t = String(s == null ? "" : s); return (RTLX || AR.test(t) ? bidiAr(t) : esc(t)).replace(/\*\*([^*]+?)\*\*/g, "<b>$1</b>"); };
const rtl = (f) => { const o = RTLX; RTLX = true; try { return f(); } finally { RTLX = o; } };
const dirOf = (s) => (AR.test(String(s || "")) ? "rtl" : "ltr");
let AUTO = false;   // ملف المراجعة: كل سطر باتجاه كلامه (الصفحة: الإنگليزي LTR والشرح RTL دائماً)
const da = (s) => (AUTO ? ` dir="${dirOf(s)}"` : "");
const li = (x) => (typeof x === "string" ? `<li${da(x)}>${fmt(x)}</li>` : `<li${da(x && x.t)}>${fmt(x && x.t)}${x && x.sub ? `<ul>${x.sub.map(li).join("")}</ul>` : ""}</li>`);
function table(b, cls = "dc-tbl") {
  if (AUTO && !RTLX) return rtl(() => table(b, cls));   // جداول المراجعة RTL
  const rows = (b.tbl || []).filter(Array.isArray); if (!rows.length) return "";
  const head = b.head !== false, body = head ? rows.slice(1) : rows;
  return `<div class="dc-tw"><table class="${cls}">${head ? `<thead><tr>${rows[0].map((c) => `<th>${fmt(c)}</th>`).join("")}</tr></thead>` : ""}<tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${fmt(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
const figAttr = (b) => (Array.isArray(b.fig) && b.fig.length === 4 && b.fig.every((v) => typeof v === "number") ? b.fig.map((v) => Math.max(0, Math.min(1, v))).join(",") : "");
function blocks(B, pn) {
  return (B || []).map((b) => {
    if (!b || typeof b !== "object") return "";
    if (b.h) return `<h3${da(b.h)}>${fmt(b.h)}</h3>`;
    if (b.h4) return `<h4${da(b.h4)}>${fmt(b.h4)}</h4>`;
    if (b.p) return `<p${da(b.p)}>${fmt(b.p)}</p>`;
    if (b.ul) return `<ul>${b.ul.map(li).join("")}</ul>`;
    if (b.ol) return `<ol>${b.ol.map(li).join("")}</ol>`;
    if (b.tbl) return table(b);
    if (b.fig) { const f = figAttr(b); return f ? `<figure class="dc-fig" data-fig="${f}" data-pg="${+b.pg || pn || 1}"><canvas role="img" aria-label="${esc(b.alt || "صورة من الملزمة")}"></canvas>${b.cap ? `<figcaption>${fmt(b.cap)}</figcaption>` : ""}</figure>` : ""; }
    if (b.key) return `<div class="dc-key"><b>💡 الفكرة</b>${fmt(b.key)}</div>`;
    if (b.mech) return `<div class="dc-mech"><b>⚙️ الآلية</b><ol>${(Array.isArray(b.mech) ? b.mech : [b.mech]).map((s) => `<li>${fmt(s)}</li>`).join("")}</ol></div>`;
    if (b.trap) return `<div class="dc-trap"><b>🪤 فخ الامتحان</b>${fmt(b.trap)}</div>`;
    if (b.clin) return `<div class="dc-clin"><b>🩺 الربط السريري</b>${fmt(b.clin)}</div>`;
    if (b.ext) return `<aside class="dc-ext"><b>${b.kind === "update" ? "External Update" : "Clarification"}</b><small>إضافة من برّا الملزمة — مو من كلام المحاضرة</small>${fmt(b.ext)}</aside>`;
    if (b.note) return `<p class="dc-sn">${fmt(b.note)}</p>`;
    return "";
  }).join("");
}
// نص الصفحة الإنگليزي (لـ 🧒 والبحث): بدون الصور
const plain = (B) => (B || []).map((b) => (b.h || b.h4 || b.p || b.note || (b.ul || b.ol || []).map((x) => (typeof x === "string" ? x : [x.t].concat(x.sub || []).join(" "))).join(" • ") || (b.tbl || []).map((r) => (r || []).join(" | ")).join("\n") || "")).filter(Boolean).join("\n").replace(/\*\*/g, "");
// عنوان الصفحة برأسها وبالفهرس: pg.t (عنوان تنقّل، لصفحات المصدر اللي بلا عنوان) وإلا أول عنوان بالمصدر
const firstH = (pg) => !pg.t && !!(pg.en && pg.en[0] && pg.en[0].h);   // أول عنوان يطلع برأس الصفحة بس (ما يتكرر)
const titleOf = (pg) => { if (pg.t) return String(pg.t); const h = (pg.en || []).find((b) => b && (b.h || b.h4)); return h ? String(h.h || h.h4).replace(/\*\*/g, "") : ""; };

/* ---------- الملزمة الأصلية (نفس مخزن «دفتري») ---------- */
async function pdfOf(me) {
  if (me.pdfP) return me.pdfP;
  me.pdfP = (async () => {
    const src = me.pkg.src || {};
    if (!src.fid) throw new Error("nofid");
    const R = await import("./reader.js"), X = await import("./inkpdf.js");
    const bytes = await R.handoutBytes(src.fid, me.pkg.title || "", canLectures());
    if (src.sha) {
      try { const h = [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((x) => x.toString(16).padStart(2, "0")).join(""); if (h !== src.sha) mismatch(me); } catch {}
    }
    const { doc } = await X.open(bytes);
    return doc;
  })();
  me.pdfP.catch(() => { me.pdfP = null; });
  return me.pdfP;
}
function mismatch(me) {
  if ($(".dc-ban.warn", me.el)) return;
  const w = $(".dc-lec .dc-wrap", me.el); if (!w) return;
  w.insertAdjacentHTML("afterbegin", `<div class="dc-ban warn">⚠️ <b>ملزمة درايف تبدّلت بعد ما انكتب الشرح.</b> الصور تنرسم من النسخة الجديدة، فقارن ويا «📄 الأصل»، والشرح يرجع للمراجعة.</div>`);
}
async function drawFig(me, fig) {
  const cv = $("canvas", fig); if (!cv || cv.dataset.on) return; cv.dataset.on = "1";
  const [x0, y0, x1, y1] = fig.dataset.fig.split(",").map(Number);
  try {
    const doc = await pdfOf(me); const page = await doc.getPage(Math.min(+fig.dataset.pg || 1, doc.numPages));
    const v1 = page.getViewport({ scale: 1 }), w = Math.max(0.02, x1 - x0), h = Math.max(0.02, y1 - y0);
    const cssW = Math.min(fig.clientWidth || 340, 900), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const scale = Math.min(6, (cssW * dpr) / (w * v1.width));
    const vp = page.getViewport({ scale, offsetX: -x0 * v1.width * scale, offsetY: -y0 * v1.height * scale });
    cv.width = Math.max(1, Math.round(w * v1.width * scale)); cv.height = Math.max(1, Math.round(h * v1.height * scale));
    await page.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise;
    fig.classList.add("ok");
  } catch (e) {
    console.warn("decode fig", e); fig.classList.add("err"); delete cv.dataset.on;
    if (!$(".dc-ferr", fig)) fig.insertAdjacentHTML("beforeend", `<p class="dc-ferr">📄 الصورة تنرسم من الملزمة نفسها — ${isOff() ? "افتحها مرة وحدة وانت بالنت، وبعدها تبقى بتلفونك" : "الملزمة ما انفتحت هسه، جرّب «📄 الأصل» بعد شوية"}</p>`);
  }
}
async function showOrig(me, pn) {
  const sh = document.createElement("div"); sh.className = "dc-orig"; sh.setAttribute("role", "dialog");
  sh.innerHTML = `<header><b>📄 الصفحة الأصلية ${pn}</b><button class="dc-i" data-z aria-label="كبّر">🔍</button><button class="dc-i" data-x aria-label="سد">✕</button></header><div class="dc-os"><p class="dc-ol">⏳ دا أرسم الصفحة من الملزمة…</p><canvas hidden></canvas></div>`;
  me.el.appendChild(sh);
  const fn = () => sh.remove(); overlay(fn);
  $("[data-x]", sh).onclick = () => back(fn);
  $("[data-z]", sh).onclick = () => $(".dc-os", sh).classList.toggle("z");
  try {
    const doc = await pdfOf(me), page = await doc.getPage(Math.min(pn, doc.numPages)), v1 = page.getViewport({ scale: 1 });
    const scale = Math.min(4, (Math.min(innerWidth, 900) * 2 * Math.min(window.devicePixelRatio || 1, 2)) / v1.width), vp = page.getViewport({ scale });
    const cv = $("canvas", sh); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
    await page.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise;
    cv.hidden = false; $(".dc-ol", sh).remove();
  } catch (e) { const p = $(".dc-ol", sh); if (p) p.textContent = isOff() ? "📴 الملزمة الأصلية تحتاج نت أول مرة — بعدها تبقى بتلفونك" : "ما گدرت أفتح الملزمة الأصلية هسه"; }
}

/* ---------- الواجهة ---------- */
let CUR = null;
export async function openPkg(pkg, opt = {}) {
  if (!pkg || !Array.isArray(pkg.lecture)) { toast("الملزمة ناقصة", "err"); return; }
  await css();
  const prev = CUR;
  const id = opt.id || pkg.id || "x", st = getSt(id);
  const el = document.createElement("div"); el.className = "dc"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "DECODE — " + (pkg.title || ""));
  const me = { pkg, id, el, st, draft: !!opt.draft, tier: opt.draft ? "draft" : opt.tier || "ok", pdfP: null, io: null };
  const qByPage = {}; (((pkg.review || {}).sections || []).filter((s) => s && s.t === "mcq")).forEach((s) => (s.items || []).forEach((q, i) => { if (q && q.p) (qByPage[q.p] = qByPage[q.p] || []).push(q); }));
  me.qByPage = qByPage;
  const subj = pkg.subj || "";
  const aiNote = me.draft
    ? `<div class="dc-ban draft">🧪 <b>مسودة للمراجعة (المرحلة ${+pkg.stage || 7} من 8)</b> — ما منشورة للطلاب. اكتب ملاحظتك على أي صفحة بـ«✏️»، وبالآخر «📋 انسخ ملاحظاتي» من «⋯» ودزها بالمحادثة.</div>`
    : "";
  const qcBox = me.draft && pkg.qc ? qcHtml(pkg.qc) : "";
  const src = pkg.src && pkg.src.name ? `<br><small dir="auto">المصدر: ${esc(pkg.src.name)}${pkg.src.pages ? ` · ${+pkg.src.pages} صفحة` : ""}</small>` : "";
  const ai = me.tier === "auto"
    ? `<div class="dc-ban auto">⚡ <b>DECODE تلقائي — ما مراجَع بعد.</b> فوك كل شرح صفحة الملزمة الأصلية نفسها، والشرح كتبه الذكاء الاصطناعي بالليل حسب DECODE v4.2 من نص الصفحة بس. <b>إذا يختلف ويا الملزمة، الملزمة أصح.</b> شفت غلط؟ «⚑ غلط؟» تحت الصفحة يوصّله للممثلية.${src}</div>`
    : `<div class="dc-ban">✍️ <b>الشرح العراقي مكتوب بالذكاء الاصطناعي</b> حسب DECODE v4.2${pkg.ok ? "، وراجعه الكادر قبل النشر" : ""}. <b>إذا يختلف ويا الملزمة، الملزمة أصح.</b>${src}</div>`;
  el.innerHTML = `<header class="dc-top">
      <button class="dc-i" data-a="x" aria-label="سد">✕</button>
      <div class="dc-tt"><small>DECODE × MUCOM 50</small><b dir="auto">${esc(pkg.title || "الملزمة")}</b></div>
      <button class="dc-i" data-a="idx" aria-label="الفهرس">☰</button>
      <button class="dc-i" data-a="more" aria-label="المزيد">⋯</button></header>
    <nav class="dc-tabs"><button data-tab="lec" class="on">ملف المحاضرة</button><button data-tab="rev">المراجعة والتدريب</button></nav>
    <div class="dc-sc">
      <section class="dc-lec"><div class="dc-wrap">${aiNote}${qcBox}${ai}<div class="dc-duew"></div>
        ${pkg.lecture.map((pg, i) => page(me, pg, i, subj)).join("")}</div></section>
      <section class="dc-rv" hidden><div class="dc-wrap">${aiNote}${review(pkg)}</div></section>
    </div>`;
  document.body.appendChild(el); document.body.classList.add("locked");
  me.cleanup = () => { if (me.io) me.io.disconnect(); el.remove(); if (!document.querySelector(".rdr, .dc")) document.body.classList.remove("locked"); if (CUR === me) CUR = null; };
  me.closeFn = () => me.cleanup();
  CUR = me;
  if (prev) { prev.cleanup(); swap(prev.closeFn, me.closeFn); } else overlay(me.closeFn);
  paintState(me); dueStrip(me);
  bind(me);
  // الصور: ترسم لما توصلها (تحمّل الملزمة مرة وحدة)
  me.io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { me.io.unobserve(e.target); drawFig(me, e.target); } }, { root: $(".dc-sc", el), rootMargin: "700px 0px" });
  $$(".dc-fig", el).forEach((f) => me.io.observe(f));
  const want = +opt.page > 0 ? +opt.page : st.last;   // من «دفتري»: نفس الصفحة؛ وإلا آخر صفحة وصلها
  if (want > 1) { const P = $$(".dc-lec .dc-pg", el).filter((a) => +a.dataset.p <= want).pop(); if (P) setTimeout(() => P.scrollIntoView({ block: "start" }), 60); }
  return me;
}
// 🔎 المرحلة 7 (للمراجع بالمسودة): نتيجة مطابقة الإنگليزي ويا نص الـ PDF نفسه (decode_pack.py qc)
function qcHtml(q) {
  const F = Array.isArray(q.flags) ? q.flags : [], ok = !q.missing && !F.length;
  const list = (a) => (a || []).map((x) => `<code dir="ltr">${esc(x)}</code>`).join(" ");
  return `<details class="dc-qc"${ok ? "" : " open"}><summary>🔎 <b>فحص المطابقة (المرحلة 7):</b> ${+q.src_words || 0} كلمة بالمصدر — ${ok ? "كلها مطابقة ✓" : `ناقص ${+q.missing || 0} · ${F.length} صفحة بيها فرق`}</summary>
    ${F.length ? `<ul>${F.map((f) => `<li><a href="#" data-a="goto" data-p="${+f.p}">ص ${+f.p}</a>${f.miss && f.miss.length ? ` — بالمصدر بس: ${list(f.miss)}` : ""}${f.extra && f.extra.length ? ` — بالمكتوب بس: ${list(f.extra)}` : ""}</li>`).join("")}</ul><p>كل فرق لازم يكون موثّق بملاحظة 📝 بصفحته (تصحيح خطأ طباعي أو اتجاه كتابة)، وإلا صلّحه.</p>` : ""}</details>`;
}
function page(me, pg, i, subj) {
  const pn = +pg.p || i + 1, t = titleOf(pg), en = plain(pg.en), qs = me.qByPage[pn] || [];
  return `<article class="dc-pg" id="dc-p${pn}" data-p="${pn}">
    <header class="dc-ph"><span class="dc-pn">${pn}</span><b dir="ltr">${fmt(t || "Page " + pn)}</b><em class="dc-pst" aria-hidden="true"></em></header>
    ${pg.orig ? `<div class="dc-en"${pg.tx ? ` lang="en" data-eli data-eli-text="${esc(String(pg.tx).slice(0, 2400))}" data-eli-ctx="${esc(subj)}"` : ""}><figure class="dc-fig" data-fig="0,0,1,1" data-pg="${pn}"><canvas role="img" aria-label="الصفحة الأصلية ${pn}"></canvas></figure></div>`
      : `<div class="dc-en" lang="en" data-eli data-eli-text="${esc(en.slice(0, 2400))}" data-eli-ctx="${esc(subj)}">${blocks(firstH(pg) ? pg.en.slice(1) : pg.en, pn)}</div>`}
    ${(pg.ar || []).length ? `<div class="dc-div">الشرح</div><div class="dc-ar">${rtl(() => blocks(pg.ar, pn))}</div>` : ""}
    <footer class="dc-pf">
      <button type="button" data-a="got">✓ فهمتها</button><button type="button" class="huh" data-a="huh">🤔 مو واضحة</button>
      ${qs.length ? `<button type="button" data-a="q">❓ أسئلة (${qs.length})</button>` : ""}
      ${pg.orig ? "" : `<button type="button" data-a="orig">📄 الأصل</button>`}
      ${me.draft ? "" : `<button type="button" class="rep" data-a="rep">⚑ غلط؟</button>`}
    </footer>
    <div class="dc-pq" hidden></div>
    ${me.draft ? `<details class="dc-note"${me.st.n[pn] ? " open" : ""}><summary>✏️ ملاحظة على الصفحة ${pn}</summary><textarea dir="auto" data-n="${pn}" placeholder="شنو الغلط أو الناقص؟">${esc(me.st.n[pn] || "")}</textarea></details>` : ""}
  </article>`;
}
function review(pkg) {
  const S2 = ((pkg.review || {}).sections || []).filter(Boolean);
  if (!S2.length) return `<div class="dc-ban">ملف المراجعة والتدريب بعده يتجهّز (المرحلة 5).</div>`;
  const icon = { integ: "🧩", hy: "⭐", cmp: "⚖️", mem: "🧠", trap: "🪤", recall: "🔁", mcq: "❓" };
  AUTO = true;
  try { return S2.map((s, si) => {
    const h = `<h3 dir="${dirOf(s.title)}">${icon[s.t] || "📌"} ${fmt(s.title || "")}</h3>`;
    let body = "";
    if (s.t === "recall") body = (s.items || []).map((x) => `<details class="dc-rc" dir="${dirOf(x.q)}"><summary>${fmt(x.q)}</summary><p dir="${dirOf(x.a)}">${fmt(x.a)}</p></details>`).join("");
    else if (s.t === "mcq") body = (s.items || []).map((q, qi) => mcq(q, `${si}.${qi}`)).join("");
    else if (s.t === "cmp") body = (s.tables || [s]).map((t) => `${t.title && t !== s ? `<h4>${fmt(t.title)}</h4>` : ""}${table(t)}`).join("");
    else body = blocks(s.blocks || (s.items ? [{ ul: s.items }] : []));
    return `<div class="dc-sec" data-t="${esc(s.t || "")}">${h}${body}</div>`;
  }).join(""); } finally { AUTO = false; }
}
function mcq(q, k) {
  if (!q || !Array.isArray(q.o)) return "";
  return `<div class="dc-q" data-k="${k}" data-ans="${+q.a}"><p class="dc-qq" lang="en" data-eli data-eli-wait data-eli-kind="q" data-eli-text="${esc([q.q].concat(q.o).join("\n"))}">${fmt(q.q)}</p>
    <div class="dc-qo">${q.o.map((o, i) => `<button type="button" data-o="${i}">${String.fromCharCode(65 + i)}. ${fmt(o)}</button>`).join("")}</div>
    <div class="dc-qx" hidden><b>${"✓ الجواب: " + String.fromCharCode(65 + (+q.a || 0))}</b><div dir="auto">${fmt(q.x || "")}</div>${q.p ? `<small class="dc-sn">من صفحة ${+q.p}</small>` : ""}</div></div>`;
}
function paintState(me) {
  for (const a of $$(".dc-pg", me.el)) {
    const g = me.st.g[a.dataset.p] || {};
    $('[data-a="got"]', a).classList.toggle("on", g.s === "ok");
    $('[data-a="huh"]', a).classList.toggle("on", g.s === "huh");
    $(".dc-pst", a).textContent = g.s === "ok" ? "✓" : g.s === "huh" ? "🤔" : "";
  }
}
function save(me) { putSt(me.id, me.st); }
// 🔁 «✓ فهمتها» تنفحص: بعد 3 أيام يرجعلك سؤال استرجاع من نفس الصفحة، وإذا غلطت ترجع 🤔 (وبعدها 7 أيام)
function dueStrip(me) {
  const now = Date.now(), pages = me.pkg.lecture.filter((pg) => pg.recall && (me.st.g[pg.p] || {}).s === "ok" && (me.st.g[pg.p] || {}).due <= now);
  const w = $(".dc-duew", me.el); if (!w) return;
  w.innerHTML = pages.length ? `<button type="button" class="dc-due" data-a="due"><b>🔁 حان وقت استرجاع ${pages.length} ${pages.length === 1 ? "صفحة" : "صفحات"} فهمتها</b><span>ابدي</span></button>` : "";
}
function recallSheet(me) {
  const now = Date.now(), pages = me.pkg.lecture.filter((pg) => pg.recall && (me.st.g[pg.p] || {}).s === "ok" && (me.st.g[pg.p] || {}).due <= now);
  if (!pages.length) return dueStrip(me);
  sheet(me, `<h4>🔁 استرجاع: جاوب براسك أول، بعدين اكشف</h4>${pages.map((pg) => `<div class="dc-rc" data-p="${pg.p}"><b>صفحة ${pg.p}</b><p dir="auto">${fmt(pg.recall.q)}</p>
    <details><summary>اكشف الجواب</summary><p dir="auto">${fmt(pg.recall.a)}</p><div class="dc-pf" style="border:0;padding:6px 0 0"><button type="button" data-r="1">✓ عرفتها</button><button type="button" class="huh" data-r="0">ما عرفتها</button></div></details></div>`).join("")}`, (box) => {
    box.addEventListener("click", (e) => {
      const b = e.target.closest("[data-r]"); if (!b) return;
      const card = b.closest("[data-p]"), p = card.dataset.p, ok = b.dataset.r === "1";
      me.st.g[p] = ok ? { s: "ok", at: Date.now(), due: Date.now() + 7 * DAY } : { s: "huh", at: Date.now() };
      save(me); paintState(me); dueStrip(me);
      card.innerHTML = `<p>${ok ? "✓ ممتاز — يرجعلك بعد أسبوع" : "🤔 رجعت «مو واضحة» — اقرا شرح الصفحة مرة ثانية"} (صفحة ${p})</p>`;
    });
  });
}
function sheet(me, html, onMount) {
  const sh = document.createElement("div"); sh.className = "dc-sheet"; sh.innerHTML = `<div role="dialog">${html}</div>`;
  me.el.appendChild(sh);
  const fn = () => sh.remove(); overlay(fn);
  sh.addEventListener("click", (e) => { if (e.target === sh) back(fn); });
  sh.close = () => back(fn);
  if (onMount) onMount(sh.firstElementChild, sh);
  return sh;
}
// ⚑ «غلط؟»: يوصل للممثلية كطلب بـ«📨 طلباتي» (نفس شكل tickets.js بالضبط — بدون قواعد جديدة)
function report(me, pn) {
  if (S.guest || !S.user) { toast("سجّل دخول حتى تبلّغ", "err"); return; }
  const tl = me.tier === "auto" ? "⚡ تلقائي" : "✓ مراجَع";
  sheet(me, `<h4>⚑ شنو الغلط بصفحة ${pn}؟</h4><p class="dc-sn">يوصل للممثلية بـ«📨 طلباتي» ويا اسم الملزمة ورقم الصفحة — والرد يجيك هناك.</p>
    <textarea dir="auto" rows="4" maxlength="1500" placeholder="مثلاً: الشرح يكول كذا والملزمة تكول كذا…"></textarea>
    <label class="dc-anon"><input type="checkbox"> اخفي اسمي (يطلع «مجهول»)</label>
    <button class="it pri" type="button" data-send>إرسال</button>`, (box, sh) => {
    const ta = $("textarea", box); setTimeout(() => ta.focus(), 80);
    $("[data-send]", box).onclick = async () => {
      const body = ta.value.trim(); if (body.length < 4) { toast("اكتب شنو الغلط", "err"); return; }
      const anon = $("input", box).checked, p = S.profile || {};
      try {
        await S.api.add("tickets", { uid: S.user.uid, name: anon ? "" : p.officialName || p.name, code: anon ? "" : p.code || "", subgroup: p.subgroup, type: "other",
          subject: `⚑ DECODE · ${String(me.pkg.title || me.id).slice(0, 70)} · ص ${pn}`, body: `${body}\n\n— ${tl} · صفحة ${pn} · ${me.id}`, anonymous: anon, status: "open", reply: "", createdAt: NOW });
        vcDrop("tk." + S.user.uid); sh.close(); toast("✓ وصل للممثلية — شكراً، الرد يجيك بـ«📨 طلباتي»", "ok");
      } catch (e) { console.error(e); toast("ما انرسل — جرّب بعد شوية", "err"); }
    };
  });
}
function bind(me) {
  const el = me.el, sc = $(".dc-sc", el);
  el.addEventListener("click", (e) => {
    const t = e.target.closest("[data-a], [data-tab], [data-o]"); if (!t || !el.contains(t)) return;
    if (t.dataset.tab) {
      $$(".dc-tabs button", el).forEach((b) => b.classList.toggle("on", b === t));
      $(".dc-lec", el).hidden = t.dataset.tab !== "lec"; $(".dc-rv", el).hidden = t.dataset.tab !== "rev"; sc.scrollTop = 0; return;
    }
    if (t.dataset.o != null) return answer(t);
    const a = t.dataset.a, pg = t.closest(".dc-pg"), pn = pg ? +pg.dataset.p : 0;
    if (a === "x") return back(me.closeFn);
    if (a === "idx") return index(me);
    if (a === "more") return more(me);
    if (a === "due") return recallSheet(me);
    if (a === "orig") return showOrig(me, pn);
    if (a === "rep") return report(me, pn);
    if (a === "goto") { e.preventDefault(); const tg = $(`#dc-p${+t.dataset.p}`, el); if (tg) tg.scrollIntoView({ block: "start" }); return; }
    if (a === "got" || a === "huh") {
      const cur = (me.st.g[pn] || {}).s, want = a === "got" ? "ok" : "huh";
      const pgd = me.pkg.lecture.find((x) => +x.p === pn) || {};
      me.st.g[pn] = cur === want ? {} : want === "ok" ? { s: "ok", at: Date.now(), due: pgd.recall ? Date.now() + 3 * DAY : 0 } : { s: "huh", at: Date.now() };
      save(me); paintState(me);
      if (want === "huh" && cur !== "huh") toast("🧒 تحت النص الإنگليزي يشرحها أبسط، و«📄 الأصل» يبيّن الصفحة نفسها");
      return;
    }
    if (a === "q") {
      const box = $(".dc-pq", pg); if (!box.hidden) { box.hidden = true; return; }
      box.innerHTML = (me.qByPage[pn] || []).map((q, i) => mcq(q, `p${pn}.${i}`)).join(""); box.hidden = false; return;
    }
  });
  // آخر صفحة وصلها (يرجع إلها المرة الجاية)
  let rt = 0;
  sc.addEventListener("scroll", () => {
    clearTimeout(rt); rt = setTimeout(() => {
      const top = sc.getBoundingClientRect().top + 40;
      const cur = $$(".dc-lec .dc-pg", el).find((a) => a.getBoundingClientRect().bottom > top);
      if (cur && +cur.dataset.p !== me.st.last) { me.st.last = +cur.dataset.p; save(me); }
    }, 400);
  }, { passive: true });
  // ملاحظات المراجعة (المسودة): تنحفظ بالتلفون وانت تكتب
  el.addEventListener("input", (e) => {
    const ta = e.target.closest("textarea[data-n]"); if (!ta) return;
    const v = ta.value.trim(); if (v) me.st.n[ta.dataset.n] = ta.value; else delete me.st.n[ta.dataset.n];
    save(me);
  });
}
function answer(btn) {
  const box = btn.closest(".dc-q"); if (!box || box.dataset.done) return;
  box.dataset.done = "1"; const a = +box.dataset.ans, o = +btn.dataset.o;
  $$("[data-o]", box).forEach((b) => { const i = +b.dataset.o; b.disabled = true; if (i === a) b.classList.add("ok"); else if (i === o) b.classList.add("no"); });
  $(".dc-qx", box).hidden = false;
  const qq = $(".dc-qq", box); if (qq) qq.removeAttribute("data-eli-wait");
}
function index(me) {
  const L = me.pkg.lecture.map((pg, i) => { const pn = +pg.p || i + 1, g = me.st.g[pn] || {}; return `<a href="#" data-go="${pn}"><i>${pn}</i><span>${fmt(titleOf(pg) || "Page " + pn)}</span><em>${g.s === "ok" ? "✓" : g.s === "huh" ? "🤔" : ""}</em></a>`; }).join("");
  const done = Object.values(me.st.g).filter((g) => g && g.s === "ok").length;
  sheet(me, `<h4>☰ الفهرس · فهمت ${done} من ${me.pkg.lecture.length}</h4>${L}`, (box, sh) => {
    box.addEventListener("click", (e) => {
      const a = e.target.closest("[data-go]"); if (!a) return; e.preventDefault();
      const go = a.dataset.go; sh.close();
      $$(".dc-tabs button", me.el).forEach((b) => b.classList.toggle("on", b.dataset.tab === "lec"));
      $(".dc-lec", me.el).hidden = false; $(".dc-rv", me.el).hidden = true;
      setTimeout(() => { const t = $(`#dc-p${go}`, me.el); if (t) t.scrollIntoView({ block: "start" }); }, 80);
    });
  });
}
function more(me) {
  const nN = Object.keys(me.st.n).length;
  sheet(me, `<h4>⋯ الملزمة</h4>
    <button class="it" type="button" data-m="off">📥 جهّزها للدراسة بدون نت</button>
    <button class="it" type="button" data-m="pl">🖨️ ملف المحاضرة PDF (A4 · 50/50)</button>
    <button class="it" type="button" data-m="pr">🖨️ ملف المراجعة والتدريب PDF</button>
    ${me.draft ? `<button class="it" type="button" data-m="notes">📋 انسخ ملاحظاتي (${nN})</button>` : ""}
    <button class="it" type="button" data-m="reset">↺ صفّر «فهمتها» بهالملزمة</button>`, (box, sh) => {
    box.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-m]"); if (!b) return; const m = b.dataset.m; sh.close();
      if (m === "off") return offline(me);
      if (m === "pl" || m === "pr") return printFile(me, m === "pl" ? "lec" : "rev");
      if (m === "notes") return copyNotes(me);
      if (m === "reset") { me.st.g = {}; save(me); paintState(me); dueStrip(me); toast("انصفّرت"); }
    });
  });
}
async function offline(me) {
  if (isOff()) { toast("📴 ماكو نت هسه — اللي فتحته قبل محفوظ بتلفونك", "err"); return; }
  toast("📥 دا أنزّل الملزمة…");
  try { await pdfOf(me); toast("✓ جاهزة بدون نت: الشرح والصور بتلفونك", "ok"); }
  catch { toast("الملزمة الأصلية ما نزلت هسه — الشرح محفوظ، والصور تحتاج نت مرة وحدة", "err"); }
}
async function copyNotes(me) {
  const N = Object.entries(me.st.n).filter(([, v]) => String(v).trim()).sort((a, b) => +a[0] - +b[0]);
  if (!N.length) { toast("ماكو ملاحظات بعد — اكتبها بـ«✏️» تحت أي صفحة", "err"); return; }
  const txt = `DECODE · ${me.pkg.title || me.id} — ملاحظات المراجعة (${N.length})\n` + N.map(([p, v]) => `ص ${p}: ${String(v).trim()}`).join("\n");
  try { await navigator.clipboard.writeText(txt); toast("✓ انسخت — الصقها بالمحادثة", "ok"); }
  catch { sheet(me, `<h4>📋 انسخها من هنا</h4><textarea dir="auto" style="width:100%;min-height:220px">${esc(txt)}</textarea>`); }
}

/* ---------- 🖨️ التصدير: ملفين PDF منفصلين بتصميم DECODE (طباعة ← حفظ PDF، والعربي يطلع مضبوط) ---------- */
async function figImg(me, b, pn) {
  const f = figAttr(b); if (!f) return "";
  const [x0, y0, x1, y1] = f.split(",").map(Number);
  try {
    const doc = await pdfOf(me), page = await doc.getPage(Math.min(+b.pg || pn, doc.numPages)), v1 = page.getViewport({ scale: 1 });
    const scale = Math.min(5, 1400 / ((x1 - x0) * v1.width)), vp = page.getViewport({ scale, offsetX: -x0 * v1.width * scale, offsetY: -y0 * v1.height * scale });
    const cv = document.createElement("canvas"); cv.width = Math.round((x1 - x0) * v1.width * scale); cv.height = Math.round((y1 - y0) * v1.height * scale);
    const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height);
    await page.render({ canvasContext: g, viewport: vp }).promise;
    return `<img src="${cv.toDataURL("image/jpeg", 0.9)}" alt="${esc(b.alt || "")}">`;
  } catch { return `<p class="dc-sn">[صورة من الملزمة الأصلية — صفحة ${+b.pg || pn}]</p>`; }
}
async function printBlocks(me, B, pn) {
  const out = [];
  for (const b of B || []) {
    if (b && b.fig) out.push(await figImg(me, b, pn));
    else if (b && b.tbl) out.push(table(b, "dcp-tbl"));
    else out.push(blocks([b], pn));
  }
  return out.join("");
}
async function printBlocksR(me, B, pn) { const o = RTLX; RTLX = true; try { return await printBlocks(me, B, pn); } finally { RTLX = o; } }
async function printFile(me, which) {
  const P = me.pkg, title = esc(P.title || ""), note = "الشرح بالذكاء الاصطناعي حسب DECODE v4.2 · إذا يختلف ويا الملزمة، الملزمة أصح";
  toast("⏳ دا أجهّز الملف…");
  const hd = (n) => `<div class="dcp-hd"><b>DECODE × MUCOM 50</b><span>${title}${n ? ` · Page ${n}` : ""}</span></div>`;
  const ft = (n) => `<div class="dcp-ft"><span>${note}</span><span>DECODE v4.2 · ${n}</span></div>`;
  let html = `<section class="dcp-cover"><h1>DECODE</h1><h2>${title}</h2><p>${which === "lec" ? "Lecture File — ملف المحاضرة" : "Practice &amp; Review File — ملف المراجعة والتدريب"}</p>${P.subj ? `<p>${esc(P.subj)}</p>` : ""}<p>LEARN • UNDERSTAND • RECALL</p><p>${note}</p></section>`;
  if (which === "lec") {
    let i = 0;
    for (const pg of P.lecture) {
      const pn = +pg.p || ++i; i = pn;
      const en = pg.orig ? await figImg(me, { fig: [0, 0, 1, 1] }, pn) : await printBlocks(me, pg.en, pn);
      html += `<section class="dcp-page">${hd(pn)}<div class="dcp-en"><p class="dcp-lbl">ENGLISH SOURCE</p>${en}</div>${(pg.ar || []).length ? `<div class="dcp-ar"><p class="dcp-lbl">الشرح العراقي</p>${await printBlocksR(me, pg.ar, pn)}</div>` : ""}${ft(pn)}</section>`;
    }
  } else {
    const secs = ((P.review || {}).sections || []).filter(Boolean);
    const body = rtl(() => secs.map((s) => {
      let b = "";
      if (s.t === "recall") b = (s.items || []).map((x) => `<div class="dc-rc"><b dir="auto">${fmt(x.q)}</b><p dir="auto">${fmt(x.a)}</p></div>`).join("");
      else if (s.t === "mcq") b = (s.items || []).map((q, i) => `<div class="dc-q"><p class="dc-en"><b>${i + 1}.</b> ${fmt(q.q)}</p><div class="dc-en">${(q.o || []).map((o, k) => `${String.fromCharCode(65 + k)}. ${fmt(o)}`).join("<br>")}</div><p dir="auto"><b>✓ ${String.fromCharCode(65 + (+q.a || 0))}</b> — ${fmt(q.x || "")}</p></div>`).join("");
      else if (s.t === "cmp") b = (s.tables || [s]).map((t) => `${t.title && t !== s ? `<h4>${fmt(t.title)}</h4>` : ""}${table(t, "dcp-tbl")}`).join("");
      else b = blocks(s.blocks || (s.items ? [{ ul: s.items }] : []));
      return `<h3>${fmt(s.title || "")}</h3>${b}`;
    }).join(""));
    html += `<section class="dcp-page">${hd(0)}<div class="dcp-rv">${body}</div>${ft("Review")}</section>`;
  }
  let box = document.getElementById("dc-print"); if (box) box.remove();
  box = document.createElement("div"); box.id = "dc-print"; box.innerHTML = html; document.body.appendChild(box);
  document.body.classList.add("dc-printing");
  const done = () => { document.body.classList.remove("dc-printing"); const b = document.getElementById("dc-print"); if (b) b.remove(); removeEventListener("afterprint", done); };
  addEventListener("afterprint", done);
  await new Promise((r) => setTimeout(r, 120));
  try { window.print(); } catch { done(); toast("الطباعة ما اشتغلت بهالمتصفح", "err"); }
  setTimeout(() => { if (!matchMedia("print").matches) done(); }, 60000);
}
