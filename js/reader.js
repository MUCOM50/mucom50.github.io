// ✍️ «دفتري» — الكتابة على الملازم والدفاتر مثل GoodNotes و Notability، وكلشي بتلفون الطالب (IndexedDB) — ولا شي على Firebase.
//  • السلاسة (v3): التمرير بالإصبع طبيعي من النظام (القلم ممنوع يمرّر)، التكبير بالـ GPU وبعدين ترتيب وحد، الحبر يترسم مقطع مقطع
//    على طبقة بحجم الشاشة، الرسم بالدور (الأقرب للعين أول)، وطبقات الحبر تنخلق بس للصفحات اللي بيها كتابة.
//  • الأدوات: قلم حبر بالضغط، جاف، هايلايتر (ويا مستقيم)، ممحاة (كامل/جزء/هايلايتر بس)، شريط إخفاء للمراجعة (Tape)، لاسو، نص، صور،
//    «ارسم وانطر» = شكل مضبوط، وألوان وأحجام مفضّلة بالشريط (ضغطة طويلة تبدّلها) — مثل GoodNotes.
//  • الإيماءات: إصبعين = تراجع، ثلاث = إعادة، ضغطتين = تكبير، وإصبعين يكبّرون. Apple Pencil يكتب والإصبع يمرّر، وراحة اليد ما تنحسب.
//  • تسجيل صوت المحاضرة ويا الكتابة (مثل Notability): وقت التشغيل الكتابة تنعاد ويا الصوت، واضغط على أي خط ترجع لوقته.
//  • الصفحات: مصغّرات، فهرس الـ PDF، صفحات (فارغة/مسطّرة/مربعات/نقاط/Cornell) بأي مكان، تكرار، ترتيب، حذف، إشارات ★، وبحث بالنص.
//  • التصدير: نفس الـ PDF + الصفحات المضافة + الكتابة Ink حقيقية + النصوص والصور (Stamp). شريط الإخفاء ما يطلع بالملف.
import { esc, toast } from "./ui.js";
import * as DB from "./inkdb.js";
import * as G from "./inkgeo.js";
import * as X from "./inkpdf.js";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const LSg = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const LSs = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const DPR = () => Math.min(window.devicePixelRatio || 1, 2);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ZMAX = 4;
const CSS = new URL("../ink.css", import.meta.url).href;
export function css() {
  if (document.querySelector("link[data-ink]") || document.documentElement.classList.contains("ink-app")) return Promise.resolve();
  const l = document.createElement("link"); l.rel = "stylesheet"; l.href = CSS; l.dataset.ink = "1"; document.head.appendChild(l);
  return new Promise((r) => { l.onload = r; l.onerror = r; setTimeout(r, 2500); });
}

/* ---------- الطبقات فوق الصفحة وزر الرجوع: js/overlay.js (مشتركة ويا معرض الصور) ---------- */
import { overlay, swap, back, dropOverlay, overlays } from "./overlay.js";
export { overlay, swap, back, dropOverlay, overlays };

/* ---------- الإعدادات (بالتلفون) ---------- */
const PAL = { pen: ["#111827", "#1d4ed8", "#dc2626", "#15803d", "#7c3aed", "#ea580c", "#0e7490", "#be185d"], hl: ["#facc15", "#4ade80", "#f472b6", "#60a5fa", "#fb923c", "#c084fc"], tp: ["#F2B84B", "#7FB7E6", "#9AD3A8", "#F29C9C", "#C3B1E1", "#B9B3A8"] };
const RANGE = { fp: [0.5, 6], pen: [0.4, 5], hl: [5, 30], er: [3, 40], text: [8, 28], tp: [8, 40] };
const FAV0 = { fp: { c: ["#111827", "#1d4ed8", "#dc2626"], w: [1.2, 1.8, 3] }, pen: { c: ["#1d4ed8", "#111827", "#15803d"], w: [0.9, 1.4, 2.4] }, hl: { c: ["#facc15", "#4ade80", "#f472b6"], w: [10, 14, 22] },
  text: { c: ["#111827", "#dc2626", "#1d4ed8"], w: [10, 13, 18] }, tp: { c: ["#F2B84B", "#7FB7E6", "#9AD3A8"], w: [12, 18, 28] }, er: { c: [], w: [5, 10, 22] } };
const DEF = { col: { fp: "#111827", pen: "#1d4ed8", hl: "#facc15", text: "#111827", tp: "#F2B84B" }, w: { fp: 1.8, pen: 1.4, hl: 14, er: 10, text: 13, tp: 18 }, shapes: true, hlLine: false, erPart: false, erHl: false, recent: [], last: "fp" };
const ST = (() => {
  let o = {}; try { o = JSON.parse(LSg("mucom50.ink.st") || "{}"); } catch {}
  const fav = {}; for (const k of Object.keys(FAV0)) fav[k] = { c: (o.fav && o.fav[k] && o.fav[k].c) || FAV0[k].c.slice(), w: (o.fav && o.fav[k] && o.fav[k].w) || FAV0[k].w.slice() };
  return { ...DEF, ...o, col: { ...DEF.col, ...(o.col || {}) }, w: { ...DEF.w, ...(o.w || {}) }, fav, tool: "hand", pen: !!o.pen || LSg("mucom50.rd.pen") === "1" };
})();
const saveST = () => { const { tool, ...keep } = ST; LSs("mucom50.ink.st", JSON.stringify(keep)); };
const SOLO = document.documentElement.classList.contains("ink-app"); // «دفتري» المستقل (/write/): بدون حساب المنصة
const TOOLS = ["hand", ...(SOLO ? [] : ["eli"]), "fp", "pen", "hl", "er", "tp", "lasso", "text", "img"];
const KEYT = ["hand", "fp", "pen", "hl", "er", "tp", "lasso", "text"]; // اختصارات الكيبورد 1–8
const NAMES = { hand: "قراءة وتمرير", eli: "🧒 اشرحلي ببساطة — اسحب على جزء من الملزمة", fp: "قلم حبر (يحس بالضغط)", pen: "قلم جاف", hl: "هايلايتر", er: "ممحاة", tp: "شريط إخفاء — للمراجعة", lasso: "لاسو — حدد وحرّك", text: "نص", img: "صورة" };
const I = {
  hand: '<path d="M18 11V6a2 2 0 0 0-4 0v4"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.3l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/>',
  fp: '<path d="M15.7 21.3a1 1 0 0 1-1.4 0l-1.6-1.6a1 1 0 0 1 0-1.4l5.6-5.6a1 1 0 0 1 1.4 0l1.6 1.6a1 1 0 0 1 0 1.4z"/><path d="m18 13-1.4-6.9a1 1 0 0 0-.7-.8L3.2 2a1 1 0 0 0-1.2 1.2l3.3 12.7a1 1 0 0 0 .8.7L13 18"/><path d="m2.3 2.3 7.3 7.3"/><circle cx="11" cy="11" r="2"/>',
  pen: '<path d="M21.2 6.8a1 1 0 0 0-4-4L3.8 16.2a2 2 0 0 0-.5.8L2 21.4a.5.5 0 0 0 .6.6l4.4-1.3a2 2 0 0 0 .8-.5z"/>',
  hl: '<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
  er: '<path d="m7 21-4.3-4.3a2.4 2.4 0 0 1 0-3.4l9.6-9.6a2.4 2.4 0 0 1 3.4 0l5.6 5.6a2.4 2.4 0 0 1 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
  tp: '<path d="M2.5 10.2 20.3 5.4l1.2 4.4-17.8 4.8z"/><path d="m7.3 9 1.2 4.3M11.6 7.8l1.2 4.3M16 6.7l1.1 4.3"/><path d="M5 18h14" opacity=".5"/>',
  lasso: '<path d="M7 22a5 5 0 0 1-2-4"/><path d="M3.3 14A6.8 6.8 0 0 1 2 10c0-4.4 4.5-8 10-8s10 3.6 10 8-4.5 8-10 8a12 12 0 0 1-5-1"/><circle cx="5" cy="16" r="2"/>',
  text: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
  img: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>', redo: '<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 15-6.7L21 13"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', search: '<circle cx="11" cy="11" r="7.5"/><path d="m21 21-4.3-4.3"/>',
  pages: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
  more: '<circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/><circle cx="5" cy="12" r="1.2"/>',
  paste: '<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  dup: '<rect width="12" height="12" x="9" y="9" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/><path d="M15 12v6M12 15h6"/>',
  up: '<path d="m18 15-6-6-6 6"/>', down: '<path d="m6 9 6 6 6-6"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1"/><path d="M12 18v4"/>',
  play: '<path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/>', pause: '<rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>'
};
const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;

/* ---------- الرسم ---------- */
// خط كامل (للصفحة، المصغّرات، والإعادة). ox/oy = إزاحة (للطبقة الحية بإحداثيات الشاشة)
function strokeTo(g, s, k, ox = 0, oy = 0) {
  const d = s.d, n = d.length / 3; if (!n) return;
  const X_ = (i) => d[i * 3] * k + ox, Y_ = (i) => d[i * 3 + 1] * k + oy;
  g.strokeStyle = s.c; g.fillStyle = s.c; g.lineCap = "round"; g.lineJoin = "round";
  if (n === 1) { g.beginPath(); g.arc(X_(0), Y_(0), Math.max(0.6, (s.w * k) / 2), 0, 7); g.fill(); return; }
  if (s.k !== "fp" || s.shape) { // عرض ثابت (الجاف والهايلايتر والأشكال)
    g.lineWidth = Math.max(0.6, s.w * k); g.beginPath(); g.moveTo(X_(0), Y_(0));
    if (s.shape) for (let i = 1; i < n; i++) g.lineTo(X_(i), Y_(i));
    else { for (let i = 1; i < n - 1; i++) g.quadraticCurveTo(X_(i), Y_(i), (X_(i) + X_(i + 1)) / 2, (Y_(i) + Y_(i + 1)) / 2); g.lineTo(X_(n - 1), Y_(n - 1)); }
    g.stroke(); return;
  }
  segs(g, s, k, ox, oy, 1); tail(g, s, k, ox, oy);
}
const segW = (s, k, i) => (s.k === "fp" && !s.shape ? Math.max(0.6, s.w * k * (0.5 + Math.min(1.2, s.d[i * 3 + 2] || 0.5))) : Math.max(0.6, s.w * k));
// الرسم الحي مقطع مقطع: كل إطار يرسم بس المقاطع الجديدة (مو الخط كله من جديد)
function segs(g, s, k, ox, oy, from) {
  const d = s.d, n = d.length / 3; let i = Math.max(1, from);
  g.strokeStyle = s.c; g.lineCap = "round"; g.lineJoin = "round";
  for (; i < n - 1; i++) {
    const px = d[(i - 1) * 3] * k + ox, py = d[(i - 1) * 3 + 1] * k + oy, cx = d[i * 3] * k + ox, cy = d[i * 3 + 1] * k + oy, nx = d[(i + 1) * 3] * k + ox, ny = d[(i + 1) * 3 + 1] * k + oy;
    g.lineWidth = segW(s, k, i); g.beginPath(); g.moveTo(i === 1 ? px : (px + cx) / 2, i === 1 ? py : (py + cy) / 2); g.quadraticCurveTo(cx, cy, (cx + nx) / 2, (cy + ny) / 2); g.stroke();
  }
  return i;
}
function tail(g, s, k, ox, oy) { // من آخر نص لآخر نقطة
  const d = s.d, n = d.length / 3; if (n < 2) return;
  const a = n - 2, b = n - 1, ax = d[a * 3] * k + ox, ay = d[a * 3 + 1] * k + oy, bx = d[b * 3] * k + ox, by = d[b * 3 + 1] * k + oy;
  g.strokeStyle = s.c; g.lineCap = "round"; g.lineWidth = segW(s, k, b); g.beginPath(); g.moveTo(n === 2 ? ax : (ax + bx) / 2, n === 2 ? ay : (ay + by) / 2); g.lineTo(bx, by); g.stroke();
}
function tapeTo(g, it, k, ox = 0, oy = 0) {
  const x = it.x * k + ox, y = it.y * k + oy, w = it.w * k, h = it.h * k, r = Math.min(6 * k, h / 3);
  g.save(); g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h);
  if (it.open) { g.globalAlpha = 0.14; g.fillStyle = it.c; g.fill(); g.globalAlpha = 1; g.setLineDash([5 * k, 4 * k]); g.lineWidth = Math.max(1, 1.2 * k); g.strokeStyle = it.c; g.stroke(); }
  else {
    g.shadowColor = "rgba(0,0,0,.18)"; g.shadowBlur = 3 * k; g.shadowOffsetY = 1 * k; g.fillStyle = it.c; g.fill(); g.shadowColor = "transparent";
    g.clip(); g.globalAlpha = 0.16; g.strokeStyle = "#fff"; g.lineWidth = 3 * k; // خطوط مائلة خفيفة مثل الشريط
    for (let t = -h; t < w + h; t += 9 * k) { g.beginPath(); g.moveTo(x + t, y + h); g.lineTo(x + t + h, y); g.stroke(); }
  }
  g.restore();
}
let OFF = null;
// o.fade(it) ← true = الخط بعده ما انكتب بوقت التشغيل (يطلع باهت)
function drawInk(g, L, k, w, h, o = {}) {
  const hl = L.filter((s) => s.t === "s" && s.k === "hl");
  if (hl.length) { // طبقة هايلايتر وحدة شفافة — ما يغمق لما يتكرر على نفس المكان، ويبقى تحت الحبر
    OFF = OFF || document.createElement("canvas"); if (OFF.width !== w || OFF.height !== h) { OFF.width = w; OFF.height = h; }
    const og = OFF.getContext("2d"); og.clearRect(0, 0, w, h); hl.forEach((s) => strokeTo(og, s, k));
    g.globalAlpha = 0.38; g.drawImage(OFF, 0, 0); g.globalAlpha = 1;
    if (o.fade) { og.clearRect(0, 0, w, h); hl.filter(o.fade).forEach((s) => strokeTo(og, s, k)); g.globalCompositeOperation = "destination-out"; g.globalAlpha = 0.3; g.drawImage(OFF, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; }
  }
  for (const s of L) if (s.t === "s" && s.k !== "hl") { if (o.fade && o.fade(s)) { g.globalAlpha = 0.2; strokeTo(g, s, k); g.globalAlpha = 1; } else strokeTo(g, s, k); }
}
function drawImgs(g, L, k, imgs) {
  for (const it of L) if (it.t === "im") {
    const b = imgs && imgs.get(it.src);
    if (b) g.drawImage(b, it.x * k, it.y * k, it.w * k, it.h * k);
    else { g.fillStyle = "rgba(0,0,0,.06)"; g.fillRect(it.x * k, it.y * k, it.w * k, it.h * k); }
  }
}
// كلشي بصورة وحدة (للمصغّرات وغلاف المكتبة)
function drawAll(g, L, k, w, h, imgs) {
  drawImgs(g, L, k, imgs);
  const o = document.createElement("canvas"); o.width = w; o.height = h; drawInk(o.getContext("2d"), L, k, w, h);
  g.globalCompositeOperation = "multiply"; g.drawImage(o, 0, 0); g.globalCompositeOperation = "source-over";
  for (const it of L) if (it.t === "x" && String(it.v || "").trim()) g.drawImage(X.textCanvas(it, k), it.x * k, it.y * k);
  for (const it of L) if (it.t === "tp") tapeTo(g, it, k);
}

/* ---------- فتح الملفات ---------- */
const DRV = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([\w-]{20,})/;
export const driveId = (u) => (String(u || "").match(DRV) || [])[1] || "";
export const readable = (url, label = "") => !!driveId(url) && !/ppt|power|word|docx?|excel|xls/i.test(String(label));
const keepPdf = (key, bytes, title) => DB.put("pdf", key, { b: new Blob([bytes], { type: "application/pdf" }), n: bytes.length, t: String(title || "").slice(0, 140), at: Date.now() }).then(DB.persist).catch((e) => console.warn("keep", e));
export async function cached(key) { const c = await DB.get("pdf", key).catch(() => null); return c && c.b ? new Uint8Array(await c.b.arrayBuffer()) : null; }
function handoutLoader(key, fid, title, staff) {
  return async (onP) => {
    const c = await cached(key); if (c) return c;
    let bytes = null, err = null;
    try { bytes = await X.drive(fid, onP); } catch (e) { err = e; }
    if (!bytes && staff) { try { const up = await import("./upload.js"); if (up.driveReady()) bytes = new Uint8Array(await (await up.driveFetch(fid)).arrayBuffer()); } catch {} }
    if (!bytes) throw err || new Error("dl");
    if (!X.isPdf(bytes)) throw Object.assign(new Error("notpdf"), { notpdf: true });
    await keepPdf(key, bytes, title); DB.setMeta(key, { local: true, size: bytes.length });
    return bytes;
  };
}
// 📘 DECODE (js/decode.js): بايتات ملزمة درايف من نفس مخزن «دفتري» (تنزل مرة وحدة وتبقى بالتلفون)
export const handoutBytes = (fid, title = "", staff = false, onP = () => {}) => handoutLoader("d:" + fid, fid, title, staff)(onP);
export function openHandout(l, url, label = "", ctx = {}) {
  const fid = driveId(url); if (!fid) { window.open(url, "_blank", "noopener"); return; }
  const key = "d:" + fid, title = l.title || label || "الملزمة";
  return open({ key, kind: "handout", title, sub: [ctx.subjName, label].filter(Boolean).join(" · "), url, lecId: l.id, subj: ctx.subjName || "", page: +ctx.page || 0, load: handoutLoader(key, fid, title, ctx.staff) });   // page: «📄 ص N» من المساعد (ai.js)
}
export function openNotebook(l, ctx = {}) {
  return open({ key: "nb:" + l.id, kind: "notebook", title: l.title || "دفتري", sub: ["دفتر المحاضرة", ctx.subjName].filter(Boolean).join(" · "), lecId: l.id, subj: ctx.subjName || "", paper: "lined" });
}
export async function newNotebook(title, paper = "lined", subj = "") {
  const key = "nb:f" + DB.newId(), t = String(title || "").trim().slice(0, 80) || "دفتر جديد";
  await DB.touch(key, { kind: "notebook", title: t, sub: subj ? `دفتر · ${subj}` : "دفتر", paper, subj });
  return open({ key, kind: "notebook", title: t, sub: subj ? `دفتر · ${subj}` : "دفتر", paper, subj });
}
export async function openFile(file, meta = {}) {
  const b = new Uint8Array(await file.arrayBuffer());
  if (!X.isPdf(b)) return toast("هذا الملف مو PDF", "err");
  const key = meta.key || `f:${file.name}:${file.size}`, title = meta.title || file.name.replace(/\.pdf$/i, "");
  await keepPdf(key, b, title); await DB.touch(key, { kind: "file", title, sub: meta.sub || "من تلفوني", local: true, size: b.length });
  return open({ key, kind: "file", title, sub: meta.sub || "من تلفوني", load: async () => b });
}
export async function openDoc(key) {
  const d = (await DB.get("docs", key).catch(() => null)) || { key, kind: DB.kindOf(key), title: "ملزمة" };
  if (d.kind === "notebook") return open({ key, kind: "notebook", title: d.title || "دفتر", sub: d.sub || "دفتر", paper: d.paper || "lined", lecId: d.lecId, subj: d.subj });
  if (d.kind === "handout") { const fid = key.slice(2); return open({ key, kind: "handout", title: d.title, sub: d.sub || "", url: d.url || `https://drive.google.com/file/d/${fid}/view`, lecId: d.lecId, subj: d.subj, load: handoutLoader(key, fid, d.title, false) }); }
  return open({ key, kind: "file", title: d.title, sub: d.sub || "من تلفوني", load: async () => { const c = await cached(key); if (!c) throw new Error("gone"); return c; } });
}
export const localList = DB.list;
export const localRemove = (key) => DB.remove(key, false);
export function openLibrary(opts = {}) {
  return import("./inklib.js").then((m) => {
    if (R && m.isOpen()) return back(R.closeFn);
    if (R) { const old = R; close(true, old, true); return m.openLibrary({ ...opts, replace: old.closeFn }); }
    return m.openLibrary(opts);
  });
}
// الصور: مخزونة بـ img «key|src»، ونحمّلها مرة لكل ملف
async function bitmapOf(me, src) {
  if (me.imgs.has(src)) return me.imgs.get(src);
  const r = await DB.get("img", me.src.key + "|" + src).catch(() => null); if (!r || !r.b) return null;
  const b = await createImageBitmap(r.b).catch(() => null); if (b) me.imgs.set(src, b); return b;
}
export const imgResolver = (key) => async (src) => { const r = await DB.get("img", key + "|" + src).catch(() => null); return r && r.b ? createImageBitmap(r.b) : null; };

/* ---------- المحرّر ---------- */
let R = null, CLIP = null;
async function open(src) {
  await css();
  if (R && R.src.key === src.key && !R.closing) { const p = src.page && R.ready && R.pages.find((x) => x.id === "p" + (src.page - 1)); if (p) R.sc.scrollTop = p.el.offsetTop - 8 * R.zoom; return; }
  const prev = R;
  if (prev) close(true, prev, true);
  const el = document.createElement("div"); el.className = "rdr"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "دفتري — " + src.title);
  el.innerHTML = `<header class="rd-top">
      <button class="rd-i" data-a="x" aria-label="سد">${svg("x")}</button>
      <div class="rd-tt"><b dir="auto">${esc(src.title)}</b><small dir="auto">${esc(src.sub || "")}</small></div>
      <div class="rd-sx" hidden><input type="search" dir="auto" placeholder="دوّر بالملزمة…" enterkeyhint="search" aria-label="بحث بالملزمة"><small></small><button class="rd-i" data-a="sp" aria-label="السابق">${svg("up")}</button><button class="rd-i" data-a="sn" aria-label="التالي">${svg("down")}</button></div>
      <button class="rd-rec" data-a="mic" aria-label="سجّل صوت المحاضرة">${svg("mic")}<span></span></button>
      <button class="rd-i rd-play" data-a="play" aria-label="التسجيلات" hidden>${svg("play")}</button>
      ${src.kind !== "notebook" ? `<button class="rd-i" data-a="find" aria-label="بحث بالملزمة">${svg("search")}</button>` : ""}
      ${src.kind === "handout" ? `<button class="rd-i rd-dc" data-a="dc" aria-label="DECODE" hidden>📘</button>` : ""}
      <button class="rd-i" data-a="pages" aria-label="الصفحات">${svg("pages")}</button>
      <button class="rd-i" data-a="undo" aria-label="تراجع" disabled>${svg("undo")}</button><button class="rd-i" data-a="redo" aria-label="إعادة" disabled>${svg("redo")}</button>
      <button class="rd-i" data-a="more" aria-label="المزيد">${svg("more")}</button></header>
    <div class="rd-tw"><div class="rd-tools">${TOOLS.map((t) => `<button class="rd-t" data-t="${t}" aria-label="${NAMES[t]}" title="${NAMES[t]}">${t === "eli" ? `<span class="rd-eic" aria-hidden="true">🧒</span>` : svg(t)}</button>`).join("")}
      <button class="rd-i rd-paste" data-a="paste" aria-label="لصق" hidden>${svg("paste")}</button></div><div class="rd-opts"></div></div>
    <input type="file" class="rd-imgf" accept="image/*" hidden>
    <div class="rd-sc"><div class="rd-pp"></div></div>
    <canvas class="rd-ov" aria-hidden="true"></canvas>
    <button class="rd-pg" hidden></button>
    <div class="rd-msg"><div class="rd-load"><i></i><span>⏳ دا أفتح…</span></div></div>
    <div class="rd-player" hidden></div>
    <div class="rd-pop" hidden></div>`;
  document.body.appendChild(el); document.body.classList.add("locked");
  const me = { src, el, sc: $(".rd-sc", el), pp: $(".rd-pp", el), ov: $(".rd-ov", el), pages: [], zoom: 1, undo: [], redo: [], rec: DB.blank(), cur: 0, vis: new Set(), want: new Set(), sel: null, txt: {}, hits: [], hi: -1, imgs: new Map() };
  me.closeFn = (popped) => close(popped, me);
  R = me;
  if (prev) swap(prev.closeFn, me.closeFn); else overlay(me.closeFn);
  bindUI();
  const rec = await DB.get("ink", src.key).catch(() => null);
  if (R !== me) return;
  me.rec = DB.migrate(rec, src.kind);
  DB.touch(src.key, { kind: src.kind, title: src.title, sub: src.sub, url: src.url, lecId: src.lecId, subj: src.subj, paper: src.paper });
  await load(me);
}

async function load(me) {
  if (R !== me) return;
  const s = me.src;
  if (s.kind !== "notebook") {
    if (!me.pdf) {
      let bytes;
      try { bytes = await s.load((p) => { const i = $(".rd-load i", me.el); if (i) i.style.width = Math.round(p * 100) + "%"; }); }
      catch (e) { console.warn("reader", e); if (R === me) fallback(e); return; }
      if (R !== me) return;
      try { const o = await X.open(bytes); me.task = o.task; me.pdf = o.doc; }
      catch (e) { console.error(e); if (R === me) fallback(Object.assign(e, { notpdf: true })); return; }
      me.sizes = await Promise.all(Array.from({ length: me.pdf.numPages }, (_, i) => me.pdf.getPage(i + 1).then((p) => { const v = p.getViewport({ scale: 1 }); return [v.width, v.height]; })));
      if (R !== me) return;
    }
    DB.fixOrder(me.rec, me.pdf.numPages);
  } else if (!me.rec.order.length) {
    for (let i = 0; i < 2; i++) { const id = "x" + DB.newId(); me.rec.order.push(id); me.rec.xp[id] = { t: s.paper || "lined", w: DB.A4[0], h: DB.A4[1] }; }
  }
  // الصور قبل أول رسم
  const srcs = new Set(); for (const L of Object.values(me.rec.p)) for (const it of L || []) if (it.t === "im") srcs.add(it.src);
  await Promise.all([...srcs].map((x) => bitmapOf(me, x)));
  if (R !== me) return;
  build(me);
  $(".rd-msg", me.el).innerHTML = "";
  const pg = (me.src.page && me.pages.find((p) => p.id === "p" + (me.src.page - 1))) || (me.rec.last && me.pages.find((p) => p.id === me.rec.last));   // «📄 ص N» أول، وإلا آخر صفحة وگفت بيها
  if (pg) me.sc.scrollTop = pg.el.offsetTop - 8 * me.zoom;
  me.ready = true; onScroll(); tools(); playerBtn(); hint();
}
function sizeOf(me, id) { if (id[0] === "p") return (me.sizes && me.sizes[+id.slice(1)]) || DB.A4; const x = me.rec.xp[id] || {}; return [x.w || DB.A4[0], x.h || DB.A4[1]]; }
function build(me) {
  me.sel = null; me.pp.innerHTML = ""; me.pages = []; me.vis.clear(); me.want.clear();
  me.rec.order.forEach((id, pos) => {
    const [w, h] = sizeOf(me, id), el = document.createElement("div");
    el.className = "rd-p"; el.dataset.pos = pos; el.dataset.id = id;
    el.innerHTML = `<canvas class="rd-c"></canvas><canvas class="rd-m" hidden></canvas><canvas class="rd-k" hidden></canvas><div class="rd-tl"></div><canvas class="rd-t2" hidden></canvas>${me.rec.bm[id] ? '<i class="rd-bm" aria-label="إشارة">★</i>' : ""}`;
    me.pp.appendChild(el);
    const [c, m, k, tl, t2] = el.children;
    me.pages.push({ id, pos, w, h, el, c, m, k, tl, t2, rs: 0 });
  });
  const add = document.createElement("button"); add.className = "rd-add"; add.textContent = "➕ صفحة بالآخر"; add.onclick = (e) => addPageMenu(me.pages.length, e.currentTarget); me.pp.appendChild(add);
  layout(); observe(); me.pages.forEach((p) => texts(p));
}
function rebuild(pos) { const top = R.sc.scrollTop; build(R); R.sc.scrollTop = top; if (pos != null) go(clamp(pos, 0, R.pages.length - 1)); R.cur = -1; onScroll(); }
function fallback(e) {
  const s = R.src, m = $(".rd-msg", R.el), me = R;
  const why = e.notpdf ? "هذا الملف مو PDF — افتحه بدرايف." : e.status === 404 ? "الملف مو موجود بدرايف (يمكن انحذف أو تبدّل)." : e.blocked ? "التنزيل داخل المنصة متوقف هسه من الإعدادات." : e.message === "gone" ? "الملف انشال من التلفون." : e.status ? "Drive ما سمح هسه — جرّب بعد شوية." : "تأكد من النت وجرّب مرة ثانية.";
  m.innerHTML = `<div class="rd-fb"><b>📄 ما كدرت أفتح الملف هنا</b><p>${why}</p>
    ${s.url ? `<a class="btn primary block" href="${esc(s.url)}" target="_blank" rel="noopener">افتحها بدرايف ↗</a>` : ""}
    <label class="btn block">📎 عندك الملف بتلفونك؟ اختاره وينفتح هنا ويا الأقلام<input type="file" accept="application/pdf,.pdf" hidden></label>
    ${!e.notpdf ? `<button class="btn ghost block" data-retry>جرّب مرة ثانية</button>` : ""}</div>`;
  const f = $("input[type=file]", m);
  f.onchange = async () => {
    const file = f.files[0]; if (!file) return;
    const b = new Uint8Array(await file.arrayBuffer());
    if (!X.isPdf(b)) return toast("هذا الملف مو PDF", "err");
    await keepPdf(s.key, b, s.title); DB.setMeta(s.key, { local: true, size: b.length });
    m.innerHTML = `<div class="rd-load"><i></i><span>⏳ دا أفتحها…</span></div>`;
    s.load = async () => b; load(me);
  };
  const rt = $("[data-retry]", m);
  if (rt) rt.onclick = () => { m.innerHTML = `<div class="rd-load"><i></i><span>⏳ دا أفتح…</span></div>`; load(me); };
}

/* ---------- الترتيب والتكبير ---------- */
function layout() {
  const vw = R.sc.clientWidth; R.base = Math.max(240, Math.min(vw - 16, 920));
  const z = R.zoom, W = R.base * z;
  R.pp.style.width = W + 16 * z + "px"; R.pp.style.padding = `${8 * z}px ${8 * z}px 110px`;
  for (const p of R.pages) { p.el.style.width = W + "px"; p.el.style.height = (W * p.h) / p.w + "px"; p.el.style.marginBottom = 10 * z + "px"; p.el.style.setProperty("--k", W / p.w); }
  ovFit();
}
// التكبير: وقت الإصبعين الصفحات تتكبّر بالـ GPU (transform)، ولما تشيل إيدك ترتيب وحد ورسم أوضح
function zoomBegin(mx, my) {
  const P = { z0: R.zoom, z: R.zoom, mx, my, cx: (R.sc.scrollLeft + mx - R.pp.offsetLeft) / R.zoom, cy: (R.sc.scrollTop + my - R.pp.offsetTop) / R.zoom, ox: R.pp.offsetLeft, oy: R.pp.offsetTop };
  R.pp.style.transformOrigin = "0 0"; R.pp.style.willChange = "transform"; return P;
}
function zoomShow(P) {
  const s = P.z / P.z0, tx = P.mx - (P.ox - R.sc.scrollLeft) - s * P.cx * P.z0, ty = P.my - (P.oy - R.sc.scrollTop) - s * P.cy * P.z0;
  R.pp.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${s.toFixed(4)})`;
}
function zoomEnd(P) {
  R.pp.style.transform = ""; R.pp.style.willChange = "";
  if (Math.abs(P.z - P.z0) > 0.002) { R.zoom = P.z; layout(); }
  R.sc.scrollLeft = P.cx * R.zoom + R.pp.offsetLeft - P.mx; R.sc.scrollTop = P.cy * R.zoom + R.pp.offsetTop - P.my;
  reRender();
}
function zoomTo(z, mx = R.sc.clientWidth / 2, my = R.sc.clientHeight / 2, ms = 170) {
  const P = zoomBegin(mx, my), z1 = clamp(z, 1, ZMAX), t0 = performance.now(), me = R;
  if (!ms) { P.z = z1; return zoomEnd(P); }
  const step = (t) => { if (R !== me) return; const u = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - u, 3); P.z = P.z0 + (z1 - P.z0) * e; zoomShow(P); if (u < 1) requestAnimationFrame(step); else zoomEnd(P); };
  requestAnimationFrame(step);
}
function reRender() { clearTimeout(R.zt); const me = R; R.zt = setTimeout(() => R === me && me.vis.forEach((i) => want(me.pages[i])), 120); }
function observe() {
  R.io && R.io.disconnect(); const me = R;
  R.io = new IntersectionObserver((es) => { for (const e of es) { const p = me.pages[+e.target.dataset.pos]; if (!p || p.el !== e.target) continue; if (e.isIntersecting) { me.vis.add(p.pos); want(p); } else { me.vis.delete(p.pos); me.want.delete(p); unrender(p); } } }, { root: R.sc, rootMargin: "100% 0px" });
  R.pages.forEach((p) => R.io.observe(p.el));
}

/* ---------- الرسم بالدور: صفحة وحدة بالمرة، والأقرب لنص الشاشة أول ---------- */
function want(p) { if (!R || !p || !R.vis.has(p.pos)) return; R.want.add(p); pump(R); }
async function pump(me) {
  if (me.busy) return; me.busy = true;
  try {
    while (R === me && me.want.size) {
      if (me.pin) { await new Promise((r) => setTimeout(r, 100)); continue; } // وقت التكبير ما نرسم
      const mid = me.sc.scrollTop + me.sc.clientHeight / 2; let best = null, bd = Infinity;
      for (const p of me.want) { const d = Math.abs(p.el.offsetTop + p.el.offsetHeight / 2 - mid); if (d < bd) { bd = d; best = p; } }
      me.want.delete(best);
      if (me.vis.has(best.pos) && me.pages.includes(best)) await render(best).catch((e) => console.warn("render", e));
    }
  } finally { me.busy = false; }
}
// الدقة: بقدر الشاشة، بس لا تعدّي ~8 مليون بكسل للصفحة (حد ذاكرة الآيباد)
function kFor(p) { const css = p.el.clientWidth || R.base; return Math.min((css * DPR()) / p.w, Math.sqrt(8.2e6 / (p.w * p.h)), 3000 / p.w); }
async function render(p) {
  const me = R, k = kFor(p);
  if (p.rs && Math.abs(p.rs - k) / k < 0.05) return layers(p, false);
  const c = document.createElement("canvas"); c.width = Math.round(p.w * k); c.height = Math.round(p.h * k);
  const g = c.getContext("2d", { alpha: false });
  if (p.id[0] === "x") X.paper(g, (me.rec.xp[p.id] || {}).t, p.w, p.h, k);
  else {
    const page = await me.pdf.getPage(+p.id.slice(1) + 1); if (R !== me) return;
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    p.task = page.render({ canvasContext: g, viewport: page.getViewport({ scale: k }) });
    try { await p.task.promise; } catch (e) { if (!/cancel/i.test(String(e && e.name))) console.warn(e); c.width = c.height = 0; return; } finally { p.task = null; }
  }
  if (R !== me || !me.vis.has(p.pos) || !me.pages.includes(p)) { c.width = c.height = 0; return; }
  c.className = "rd-c"; p.el.replaceChild(c, p.c); p.c.width = p.c.height = 0; p.c = c; p.rs = k;
  layers(p, true);
}
function unrender(p) {
  if (p.task) { try { p.task.cancel(); } catch {} p.task = null; }
  if (!p.rs) return; p.rs = 0; // نرجّع ذاكرة الآيباد
  for (const c of [p.c, p.m, p.k, p.t2]) { c.width = c.height = 0; }
  p.m.hidden = p.k.hidden = p.t2.hidden = true;
}
const list = (p) => (R.rec.p[p.id] = R.rec.p[p.id] || []);
const fadeFn = () => { const P = R && R.play; if (!P || !P.on) return null; const t = P.a.currentTime * 1000; return (s) => s.rid === P.id && s.ts > t; };
// الطبقات: m = الصور (عادي) · k = الحبر والهايلايتر (multiply حتى النص يبقى أسود) · t2 = شريط الإخفاء (فوق الكل). تنخلق بس إذا اكو عناصرها
function layers(p, force = true, L = list(p)) {
  if (!p.rs) return;
  const W = p.c.width, H = p.c.height, k = p.rs, has = { m: false, k: false, t2: false };
  for (const it of L) { if (it.t === "im") has.m = true; else if (it.t === "s") has.k = true; else if (it.t === "tp") has.t2 = true; }
  for (const n of ["m", "k", "t2"]) {
    const c = p[n];
    if (!has[n]) { if (c.width) c.width = c.height = 0; c.hidden = true; continue; }
    const fresh = c.width !== W || c.height !== H;
    if (fresh) { c.width = W; c.height = H; } else if (!force) { c.hidden = false; continue; }
    c.hidden = false;
    const g = c.getContext("2d"); g.clearRect(0, 0, W, H);
    if (n === "m") drawImgs(g, L, k, R.imgs); else if (n === "k") drawInk(g, L, k, W, H, { fade: fadeFn() }); else for (const it of L) if (it.t === "tp") tapeTo(g, it, k);
  }
}
function texts(p, L = list(p), editing = null) {
  p.tl.innerHTML = L.filter((it) => it.t === "x" && it.id !== editing).map((it) => `<div class="rd-tb${it.bg ? " bg" : ""}" dir="auto" style="left:${(it.x / p.w) * 100}%;top:${(it.y / p.h) * 100}%;width:${(it.w / p.w) * 100}%;--s:${it.s};color:${esc(it.c)}${it.bg ? `;--bg:${esc(it.bg)}` : ""}">${esc(it.v)}</div>`).join("");
}
function onScroll() {
  if (!R || !R.pages.length) return;
  const mid = R.sc.scrollTop + R.sc.clientHeight * 0.4; let i = 0;
  for (let lo = 0, hi = R.pages.length - 1; lo <= hi;) { const m = (lo + hi) >> 1; if (R.pages[m].el.offsetTop <= mid) { i = m; lo = m + 1; } else hi = m - 1; }
  const pg = $(".rd-pg", R.el);
  if (i !== R.cur || pg.hidden) { R.cur = i; pg.hidden = false; pg.textContent = `${i + 1} / ${R.pages.length}`; if (R.ready) { R.rec.last = R.pages[i].id; dirty(true); } }
}
function go(pos) { const p = R.pages[pos]; if (p) R.sc.scrollTop = p.el.offsetTop - 8 * R.zoom; }

/* ---------- الطبقة الحية (بحجم الشاشة، فوق الصفحات) ---------- */
function ovFit() {
  const o = R.ov, d = DPR(), w = R.sc.clientWidth, h = R.sc.clientHeight;
  o.style.top = R.sc.offsetTop + "px"; o.style.width = w + "px"; o.style.height = h + "px";
  if (o.width !== Math.round(w * d) || o.height !== Math.round(h * d)) { o.width = Math.round(w * d); o.height = Math.round(h * d); }
  R.ovD = null;
}
function ovMap(p) { const r = p.el.getBoundingClientRect(), o = R.sc.getBoundingClientRect(), d = DPR(); return { ox: (r.left - o.left) * d, oy: (r.top - o.top) * d, ks: (r.width / p.w) * d }; }
function ovClear() {
  const g = R.ov.getContext("2d"), D = R.ovD;
  if (D) g.clearRect(D[0] - 4, D[1] - 4, D[2] - D[0] + 8, D[3] - D[1] + 8); else g.clearRect(0, 0, R.ov.width, R.ov.height);
  R.ovD = null; R.ov.className = "rd-ov";
}
function ovGrow(x, y, r) { const D = R.ovD || (R.ovD = [Infinity, Infinity, -Infinity, -Infinity]); D[0] = Math.min(D[0], x - r); D[1] = Math.min(D[1], y - r); D[2] = Math.max(D[2], x + r); D[3] = Math.max(D[3], y + r); }

/* ---------- التراجع (كل تغيير = لقطة لعناصر الصفحة قبل وبعد) ---------- */
function commit(p, after, before = list(p).slice()) { R.rec.p[p.id] = after; R.undo.push({ t: "set", id: p.id, before, after: after.slice() }); if (R.undo.length > 200) R.undo.shift(); R.redo = []; redraw(p); dirty(); tools(); }
// خط جديد: نرسمه فوق الموجود بس (بدون إعادة الصفحة كلها)
function commitStroke(p, s) {
  const before = list(p).slice(), L = list(p); L.push(s);
  R.undo.push({ t: "set", id: p.id, before, after: L.slice() }); if (R.undo.length > 200) R.undo.shift(); R.redo = [];
  if (p.rs && s.k !== "hl" && !p.k.hidden && p.k.width && !fadeFn()) strokeTo(p.k.getContext("2d"), s, p.rs); else layers(p, true);
  dirty(); tools();
}
function redraw(p) { if (p) { layers(p, true); texts(p); } }
const pageById = (id) => R.pages.find((p) => p.id === id);
function undo(redo = false) {
  const from = redo ? R.redo : R.undo, to = redo ? R.undo : R.redo, a = from.pop(); if (!a) return toast(redo ? "ماكو شي ترجّعه" : "ماكو شي تتراجع عنه");
  clearSel(); $$(".rd-te", R.el).forEach((t) => t.remove());
  if (a.t === "set") { R.rec.p[a.id] = (redo ? a.after : a.before).slice(); const p = pageById(a.id); redraw(p); if (p && !R.vis.has(p.pos)) go(p.pos); }
  else if (a.t === "pg+" || a.t === "pg-") {
    const add = (a.t === "pg+") === redo;
    if (add) { R.rec.order.splice(a.pos, 0, a.id); if (a.xp) R.rec.xp[a.id] = a.xp; if (a.items) R.rec.p[a.id] = a.items.slice(); R.rec.gone = (R.rec.gone || []).filter((x) => x !== a.id); }
    else { R.rec.order.splice(R.rec.order.indexOf(a.id), 1); if (a.id[0] === "p") R.rec.gone = [...(R.rec.gone || []), a.id]; }
    rebuild(a.pos);
  } else if (a.t === "mv") { const [f, t] = redo ? [a.from, a.to] : [a.to, a.from]; const [id] = R.rec.order.splice(f, 1); R.rec.order.splice(t, 0, id); rebuild(t); }
  to.push(a); dirty(); tools();
}
let saveT = 0, saveDue = 0;
function dirty(posOnly = false) { // الكتابة تنحفظ بعد 0.6 ث، ومكان القراءة بعد 1.5 ث
  if (!R) return; const me = R, at = performance.now() + (posOnly ? 1500 : 600);
  if (saveT && saveDue <= at) return;
  clearTimeout(saveT); saveDue = at; saveT = setTimeout(() => { saveT = 0; save(me); }, at - performance.now());
}
function save(me = R) {
  if (!me || !me.ready) return Promise.resolve();
  me.rec.at = Date.now();
  if (!me.tipped && Object.values(me.rec.p).some((L) => L && L.length)) { me.tipped = true; homeTip(); }
  return DB.put("ink", me.src.key, me.rec).then(DB.persist).catch((e) => { console.warn("ink save", e); if (!me.warned) { me.warned = true; toast("ما كدرت أحفظ — يمكن ذاكرة التلفون مليانة", "err"); } });
}
function homeTip() {
  const installed = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone;
  if (!IOS || installed || LSg("mucom50.rd.home")) return; LSs("mucom50.rd.home", "1");
  setTimeout(() => toast("📌 حتى كتابتك ما تنمسح: ضيف المنصة للشاشة الرئيسية (مشاركة ← إضافة إلى الشاشة الرئيسية)"), 400);
}

/* ---------- اللمس والقلم ---------- */
// الإصبع: «nat» = التمرير طبيعي من النظام · «fd» = الإصبع يكتب (بدون قلم)، أو أندرويد ويا قلم (نحن نمرّر)
const mode = () => (ST.tool === "hand" || ST.tool === "img" ? "nat" : ST.pen ? (IOS ? "nat" : "fd") : "fd");
function applyMode() { if (R) R.sc.classList.toggle("fd", mode() === "fd"); }
const PTS = new Map(); let act = null, gest = null, penOn = false, penUp = 0, inert = 0, mpan = null;
function pageAt(e) { const el = e.target.closest && e.target.closest(".rd-p"); if (el) return R.pages[+el.dataset.pos]; const h = document.elementFromPoint(e.clientX, e.clientY); const pe = h && h.closest && h.closest(".rdr .rd-p"); return pe && R.pages[+pe.dataset.pos]; }
function pageFromPoint(x, y) { for (const p of R.pages) { if (!R.vis.has(p.pos)) continue; const r = p.el.getBoundingClientRect(); if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return p; } return null; }
function unit(p, x, y) { const r = p.el.getBoundingClientRect(); return [Math.round(((x - r.left) / r.width) * p.w * 100) / 100, Math.round(((y - r.top) / r.height) * p.h * 100) / 100]; }
const evs = (e) => { const a = e.getCoalescedEvents ? e.getCoalescedEvents() : null; return a && a.length ? a : [e]; };
const perPx = (p) => p.w / p.el.clientWidth;
function down(e) {
  if (!R || !R.ready || e.target.closest(".rd-add, .rd-sb, .rd-te, .rd-fb")) return;
  if (e.pointerType === "touch") {
    if (mode() !== "fd") return; // التمرير والضغطات من النظام (touch events)
    if (penOn || performance.now() - penUp < 400 || R.palm) return; // راحة اليد
    PTS.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { R.sc.setPointerCapture(e.pointerId); } catch {}
    cancelAnimationFrame(inert);
    if (PTS.size >= 2) { if (act && act.touch) dropTouch(); return; } // إصبعين: تكبير وتمرير (touch events)
    if (!ST.pen) return begin(e, true);
    return panStart(e);
  }
  if (e.pointerType === "pen") {
    penOn = true;
    if (!ST.pen) { ST.pen = true; saveST(); applyMode(); toast("✏️ القلم يكتب، والإصبع يمرّر ويكبّر"); }
    if (ST.tool === "hand" || ST.tool === "img") setTool(ST.last || "fp"); // القلم دايماً يكتب
    if (e.buttons & 32) { R.erOnce = ST.tool; setTool("er"); } // زر الممحاة بالقلم (Surface…)
  }
  if (e.pointerType === "mouse") {
    if (e.button !== 0) return;
    if (ST.tool === "hand" || ST.tool === "img") { mpan = { x: e.clientX, y: e.clientY, sx: R.sc.scrollLeft, sy: R.sc.scrollTop, id: e.pointerId, t: performance.now() }; try { R.sc.setPointerCapture(e.pointerId); } catch {} return; }
  }
  begin(e, false);
}
function begin(e, touch) {
  const p = pageAt(e); if (!p || !p.rs) return;
  e.preventDefault(); try { p.el.setPointerCapture(e.pointerId); } catch {}
  const t = ST.tool, [x, y] = unit(p, e.clientX, e.clientY);
  if (t === "text") { if (tapeAt(p, x, y)) return; return textAt(p, x, y); }
  if (t === "lasso") return lassoDown(e, p, x, y, touch);
  if (t === "eli") { act = { eli: true, id: e.pointerId, p, x0: x, y0: y, x1: x, y1: y, touch, map: ovMap(p), t0: performance.now() }; return; }
  if (R.sel) clearSel();
  if (t === "er") { act = { er: true, id: e.pointerId, p, before: list(p).slice(), touch, map: ovMap(p) }; erase(e); return; }
  if (t === "tp") { act = { tape: true, id: e.pointerId, p, x0: x, y0: y, x1: x, y1: y, touch, map: ovMap(p), t0: performance.now() }; return; }
  const s = { id: DB.newId(), t: "s", k: t, c: ST.col[t], w: ST.w[t], d: [] };
  if (R.au && R.au.mr) { s.rid = R.au.id; s.ts = Math.round(performance.now() - R.au.t0); } // ويا التسجيل
  act = { id: e.pointerId, p, s, touch, t0: performance.now(), hx: x, hy: y, x0: x, y0: y, tol: 3 * perPx(p), map: ovMap(p), di: 1 };
  R.ov.className = "rd-ov" + (t === "hl" ? " hl" : "");
  add(e);
}
function add(e) {
  const a = act, s = a.s;
  if (a.snapped) return;
  for (const v of evs(e)) {
    const [x, y] = unit(a.p, v.clientX, v.clientY), pr = e.pointerType === "pen" ? Math.round((v.pressure || 0.5) * 100) / 100 : 0.5;
    if (s.k === "hl" && ST.hlLine && s.d.length >= 3) { s.d = [s.d[0], s.d[1], s.d[2], x, y, pr]; a.full = true; } // هايلايتر مستقيم
    else s.d.push(x, y, pr);
    if (ST.shapes && s.k !== "hl" && Math.hypot(x - a.hx, y - a.hy) > a.tol) { a.hx = x; a.hy = y; clearTimeout(a.hold); a.hold = setTimeout(() => snap(a), 550); } // ارسم وانطر
  }
  if (!a.raf) a.raf = requestAnimationFrame(() => liveFrame(a));
}
function liveFrame(a) {
  a.raf = 0; if (act !== a || !R) return;
  const g = R.ov.getContext("2d"), { ox, oy, ks } = a.map, s = a.s, n = s.d.length / 3, wpx = s.w * ks * 1.8 + 4;
  if (a.full) { ovClear(); R.ov.className = "rd-ov" + (s.k === "hl" ? " hl" : ""); strokeTo(g, s, ks, ox, oy); for (let i = 0; i < n; i++) ovGrow(s.d[i * 3] * ks + ox, s.d[i * 3 + 1] * ks + oy, wpx); a.full = false; a.di = n; return; }
  if (n === 1) { strokeTo(g, s, ks, ox, oy); ovGrow(s.d[0] * ks + ox, s.d[1] * ks + oy, wpx); return; }
  for (let i = Math.max(0, a.di - 1); i < n; i++) ovGrow(s.d[i * 3] * ks + ox, s.d[i * 3 + 1] * ks + oy, wpx);
  a.di = segs(g, s, ks, ox, oy, a.di); tail(g, s, ks, ox, oy);
}
function snap(a) {
  if (act !== a || a.snapped || a.s.d.length < 12) return;
  const r = G.recognize(a.s.d); if (!r) return;
  a.s.d = r.d; a.s.shape = r.kind; a.snapped = true;
  try { navigator.vibrate && navigator.vibrate(8); } catch {}
  ovClear(); R.ov.className = "rd-ov"; const g = R.ov.getContext("2d"), { ox, oy, ks } = a.map; strokeTo(g, a.s, ks, ox, oy);
  const b = G.bbox(a.s.d); ovGrow(b[0] * ks + ox, b[1] * ks + oy, a.s.w * ks + 4); ovGrow(b[2] * ks + ox, b[3] * ks + oy, a.s.w * ks + 4);
}
function erase(e) {
  const a = act, L = list(a.p), r = ST.w.er; let hit = false, last = null;
  for (const v of evs(e)) {
    const [x, y] = unit(a.p, v.clientX, v.clientY); last = [x, y];
    for (let j = L.length - 1; j >= 0; j--) {
      const it = L[j]; if (it.t === "im" || it.t === "x" || (ST.erHl && !(it.t === "s" && it.k === "hl"))) continue; // الممحاة ما تمسح الصور والنصوص
      if (ST.erPart && it.t === "s") { const parts = G.cut(it, x, y, r); if (!parts) continue; parts.forEach((q) => (q.id = DB.newId())); L.splice(j, 1, ...parts); hit = true; }
      else if (G.touches(it, x, y, r)) { L.splice(j, 1); hit = true; }
    }
  }
  if (hit) { a.hit = true; if (!a.raf) a.raf = requestAnimationFrame(() => { a.raf = 0; if (R) layers(a.p, true); }); }
  if (last) { // دائرة الممحاة
    ovClear(); const g = R.ov.getContext("2d"), { ox, oy, ks } = a.map, cx = last[0] * ks + ox, cy = last[1] * ks + oy, rr = r * ks;
    g.lineWidth = 1.5; g.strokeStyle = "rgba(90,90,90,.75)"; g.fillStyle = "rgba(255,255,255,.4)"; g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.fill(); g.stroke(); ovGrow(cx, cy, rr + 3);
  }
}
const tapeRect = (a) => { const mh = ST.w.tp, x = Math.min(a.x0, a.x1), w = Math.abs(a.x1 - a.x0); let y = Math.min(a.y0, a.y1), h = Math.abs(a.y1 - a.y0); if (h < mh) { y = (a.y0 + a.y1) / 2 - mh / 2; h = mh; } return { x, y, w, h }; };
function finish() {
  const a = act; act = null; if (!a) return;
  if (a.raf) cancelAnimationFrame(a.raf); clearTimeout(a.hold);
  if (a.er) { ovClear(); if (a.hit) { const after = list(a.p).slice(); R.rec.p[a.p.id] = a.before; commit(a.p, after, a.before); } if (R.erOnce) { setTool(R.erOnce); R.erOnce = null; } return; }
  if (a.lasso || a.move || a.scale) return lassoUp(a);
  if (a.eli) { ovClear(); return eliUp(a); }
  if (a.tape) {
    ovClear(); const r = tapeRect(a);
    if (r.w < 6 && performance.now() - a.t0 < 300) { if (!tapeAt(a.p, a.x0, a.y0)) toast("اسحب على الكلام حتى تغطيه بشريط"); return; }
    if (r.w < 6) return;
    return commit(a.p, [...list(a.p), { id: DB.newId(), t: "tp", ...Object.fromEntries(Object.entries(r).map(([k, v]) => [k, Math.round(v * 100) / 100])), c: ST.col.tp, open: false }]);
  }
  const s = a.s; liveFinal(a);
  if (!s.d.length) return ovClear();
  const quick = performance.now() - a.t0 < 280 && s.d.length <= 9 && Math.hypot(s.d[s.d.length - 3] - a.x0, s.d[s.d.length - 2] - a.y0) < 3 * a.tol;
  if (quick && (tapeAt(a.p, a.x0, a.y0) || seekAt(a.p, a.x0, a.y0))) return ovClear(); // ضغطة على شريط = يكشف/يخفي، وعلى خط وقت التشغيل = يرجع لوقته
  commitStroke(a.p, s); ovClear();
}
function liveFinal(a) { if (!R || !a.s || !a.s.d.length) return; const g = R.ov.getContext("2d"), { ox, oy, ks } = a.map; if (a.s.d.length / 3 > 1 && !a.snapped && !a.full) { segs(g, a.s, ks, ox, oy, a.di); tail(g, a.s, ks, ox, oy); } }
function dropTouch() { // إصبع ثاني نزل: الخط القصير چان بداية تكبير، مو كتابة
  const a = act; if (!a) return;
  if (a.s && (performance.now() - a.t0 < 260 || a.s.d.length < 30)) { act = null; if (a.raf) cancelAnimationFrame(a.raf); clearTimeout(a.hold); ovClear(); }
  else if ((a.er && !a.hit) || a.tape || a.lasso || a.eli) { act = null; ovClear(); } else finish();
}
function move(e) {
  if (!R) return;
  if (mpan && e.pointerId === mpan.id) { R.sc.scrollLeft = mpan.sx - (e.clientX - mpan.x); R.sc.scrollTop = mpan.sy - (e.clientY - mpan.y); return; }
  if (e.pointerType === "touch" && PTS.has(e.pointerId)) {
    PTS.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (gest && gest.id === e.pointerId && PTS.size === 1) return panMove(e);
  }
  if (!act || act.id !== e.pointerId) return;
  e.preventDefault();
  if (act.er) erase(e);
  else if (act.tape) { const [x, y] = unit(act.p, e.clientX, e.clientY); act.x1 = x; act.y1 = y; tapePreview(act); }
  else if (act.eli) { const [x, y] = unit(act.p, e.clientX, e.clientY); act.x1 = x; act.y1 = y; eliPreview(act); }
  else if (act.lasso || act.move || act.scale) lassoMove(e); else add(e);
}
function tapePreview(a) {
  ovClear(); const r = tapeRect(a), { ox, oy, ks } = a.map, g = R.ov.getContext("2d");
  tapeTo(g, { ...r, c: ST.col.tp, open: false }, ks, ox, oy); ovGrow(r.x * ks + ox, r.y * ks + oy, 8); ovGrow((r.x + r.w) * ks + ox, (r.y + r.h) * ks + oy, 8);
}
function up(e) {
  if (e.pointerType === "pen") { penOn = false; penUp = performance.now(); }
  if (mpan && e.pointerId === mpan.id) { const m = mpan; mpan = null; if (performance.now() - m.t < 250 && Math.hypot(e.clientX - m.x, e.clientY - m.y) < 5) tapAction(e.clientX, e.clientY); return; }
  if (e.pointerType === "touch") { PTS.delete(e.pointerId); if (gest && gest.id === e.pointerId) panEnd(); }
  if (act && act.id === e.pointerId) finish();
  if (R && R.focusMe) { const t = R.focusMe; R.focusMe = null; try { t.focus({ preventScroll: true }); } catch { t.focus(); } } // آيفون: الكيبورد يطلع بس من ضغطة حقيقية
}
function panStart(e) { gest = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: R.sc.scrollLeft, sy: R.sc.scrollTop, vx: 0, vy: 0, t: performance.now(), lx: e.clientX, ly: e.clientY }; }
function panMove(e) {
  const g = gest, now = performance.now(), dt = Math.max(8, now - g.t);
  R.sc.scrollLeft = g.sx - (e.clientX - g.x); R.sc.scrollTop = g.sy - (e.clientY - g.y);
  g.vx = 0.8 * ((g.lx - e.clientX) / dt) + 0.2 * g.vx; g.vy = 0.8 * ((g.ly - e.clientY) / dt) + 0.2 * g.vy; g.lx = e.clientX; g.ly = e.clientY; g.t = now;
}
function panEnd() {
  let { vx, vy } = gest; gest = null;
  const sp = Math.hypot(vx, vy); if (sp < 0.05) return;
  if (sp > 3.5) { vx *= 3.5 / sp; vy *= 3.5 / sp; }
  let last = performance.now();
  const step = (t) => { if (!R) return; const dt = Math.min(32, t - last); last = t; R.sc.scrollLeft += vx * dt; R.sc.scrollTop += vy * dt; vx *= Math.pow(0.94, dt / 16); vy *= Math.pow(0.94, dt / 16); if (Math.hypot(vx, vy) > 0.02) inert = requestAnimationFrame(step); };
  inert = requestAnimationFrame(step);
}
// Touch events: القلم بالآيباد ما يمرّر، راحة اليد ما تنحسب، إصبعين = تكبير (+ ضغطة = تراجع)، ثلاث = إعادة، ضغطتين = تكبير
function tstart(e) {
  if (!R || !R.ready) return;
  const now = performance.now(), ch = [...e.changedTouches];
  if (ch.some((t) => t.touchType === "stylus")) { e.preventDefault(); return; }
  if (e.target.closest && e.target.closest(".rd-te, .rd-sb, .rd-add, .rd-fb")) return;
  if (penOn || now - penUp < 450 || ch.some((t) => (t.radiusX || 0) > 28)) { if (e.cancelable) e.preventDefault(); R.palm = true; return; }
  const n = e.touches.length;
  if (!R.tap || n === 1) R.tap = { t: now, max: n, moved: false, x: e.touches[0].clientX, y: e.touches[0].clientY, pts: new Map([...e.touches].map((t) => [t.identifier, [t.clientX, t.clientY]])) };
  else { R.tap.max = Math.max(R.tap.max, n); for (const t of ch) R.tap.pts.set(t.identifier, [t.clientX, t.clientY]); }
  if (n === 2) {
    if (e.cancelable) e.preventDefault();
    const [a, b] = e.touches, r = R.sc.getBoundingClientRect();
    if (act && act.touch) dropTouch(); if (gest) gest = null;
    R.pin = { ...zoomBegin((a.clientX + b.clientX) / 2 - r.left, (a.clientY + b.clientY) / 2 - r.top), d0: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1, on: false };
  }
}
function tmove(e) {
  if (!R) return;
  if (R.palm && e.cancelable) { e.preventDefault(); return; }
  const T = R.tap;
  if (T) for (const t of e.touches) { const s = T.pts.get(t.identifier); if (s && Math.hypot(t.clientX - s[0], t.clientY - s[1]) > 10) T.moved = true; }
  const P = R.pin;
  if (P && e.touches.length >= 2) {
    if (e.cancelable) e.preventDefault();
    const [a, b] = e.touches, r = R.sc.getBoundingClientRect(), d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    P.mx = (a.clientX + b.clientX) / 2 - r.left; P.my = (a.clientY + b.clientY) / 2 - r.top; P.z = clamp((P.z0 * d) / P.d0, 1, ZMAX);
    if (!P.on && (Math.abs(d - P.d0) > 8 || (T && T.moved))) P.on = true;
    if (P.on) zoomShow(P);
  }
}
function tend(e) {
  if (!R) return;
  const P = R.pin;
  if (P && e.touches.length < 2) { R.pin = null; if (P.on) zoomEnd(P); else { R.pp.style.transform = ""; R.pp.style.willChange = ""; } }
  if (e.touches.length) return;
  const T = R.tap, palm = R.palm; R.tap = null; R.palm = false;
  if (!T || palm || T.moved || performance.now() - T.t > 320) return;
  if (T.max === 2) { undo(false); return; }
  if (T.max === 3) { undo(true); return; }
  if (T.max === 1 && mode() === "nat") {
    const now = performance.now(), L = R.lastTap;
    if (L && now - L.t < 300 && Math.hypot(T.x - L.x, T.y - L.y) < 30) { R.lastTap = null; const r = R.sc.getBoundingClientRect(); zoomTo(R.zoom > 1.3 ? 1 : 2.2, T.x - r.left, T.y - r.top); return; }
    R.lastTap = { t: now, x: T.x, y: T.y };
    tapAction(T.x, T.y);
  }
}
// ضغطة إصبع (التمرير طبيعي): شريط ← يكشف/يخفي · وقت التشغيل ← خط يرجع لوقته · أداة النص ← مربع نص
function tapAction(cx, cy) {
  const p = pageFromPoint(cx, cy); if (!p || !p.rs) return;
  const [x, y] = unit(p, cx, cy);
  if (tapeAt(p, x, y) || seekAt(p, x, y)) return;
  if (ST.tool === "text") textAt(p, x, y, true);
}

/* ---------- شريط الإخفاء ---------- */
function tapeAt(p, x, y) {
  const it = list(p).slice().reverse().find((q) => q.t === "tp" && G.hitRect(q, x, y, 2)); if (!it) return false;
  it.open = !it.open; layers(p, true); dirty(); // مو بالتراجع — كشف وإخفاء للمراجعة بس
  try { navigator.vibrate && navigator.vibrate(5); } catch {}
  return true;
}
function tapesAll(open) {
  let n = 0; for (const L of Object.values(R.rec.p)) for (const it of L || []) if (it.t === "tp" && it.open !== open) { it.open = open; n++; }
  R.pages.forEach((p) => layers(p, true)); dirty(); toast(n ? (open ? "👁 انكشفت كل الأشرطة" : "🙈 انخفت كل الأشرطة") : "ماكو أشرطة");
}

/* ---------- اللاسو: حدد، حرّك، كبّر، لوّن، كرّر، انسخ، احذف ---------- */
function lassoDown(e, p, x, y, touch) {
  if (R.sel && R.sel.p === p) {
    const b = R.sel.b, hs = 22 * perPx(p);
    if (Math.abs(x - b[2]) < hs && Math.abs(y - b[3]) < hs) { act = { scale: true, id: e.pointerId, p, ox: b[0], oy: b[1], d0: Math.max(10, Math.hypot(b[2] - b[0], b[3] - b[1])), touch }; return; }
    if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) { act = { move: true, id: e.pointerId, p, x0: x, y0: y, touch }; return; }
  }
  clearSel();
  act = { lasso: true, id: e.pointerId, p, poly: [[x, y]], touch, map: ovMap(p) };
}
function lassoMove(e) {
  const a = act, [x, y] = unit(a.p, e.clientX, e.clientY);
  if (a.lasso) {
    a.poly.push([x, y]);
    if (!a.raf) a.raf = requestAnimationFrame(() => {
      a.raf = 0; if (act !== a || !R) return; ovClear(); const g = R.ov.getContext("2d"), { ox, oy, ks } = a.map;
      g.setLineDash([6, 5]); g.lineWidth = 1.5 * DPR(); g.strokeStyle = "#2563eb"; g.fillStyle = "rgba(37,99,235,.06)";
      g.beginPath(); a.poly.forEach(([px, py], i) => { const X0 = px * ks + ox, Y0 = py * ks + oy; i ? g.lineTo(X0, Y0) : g.moveTo(X0, Y0); ovGrow(X0, Y0, 4); }); g.closePath(); g.fill(); g.stroke(); g.setLineDash([]);
    });
    return;
  }
  const sel = R.sel; if (!sel) return;
  const s = a.scale ? clamp(Math.hypot(x - a.ox, y - a.oy) / a.d0, 0.2, 6) : 1;
  const fn = a.move ? (it) => G.moved(it, x - a.x0, y - a.y0) : (it) => G.scaled(it, a.ox, a.oy, s);
  a.preview = list(a.p).map((it) => (sel.ids.has(it.id) ? fn(it) : it));
  if (!a.raf) a.raf = requestAnimationFrame(() => { a.raf = 0; if (act !== a) return; layers(a.p, true, a.preview); texts(a.p, a.preview); selBox(G.boxes(a.preview.filter((it) => sel.ids.has(it.id)))); });
}
function lassoUp(a) {
  if (a.raf) cancelAnimationFrame(a.raf);
  if (a.lasso) {
    ovClear(); if (a.poly.length < 3) return;
    const ids = new Set(list(a.p).filter((it) => G.picked(it, a.poly)).map((it) => it.id));
    if (ids.size) select(a.p, ids);
    return;
  }
  if (a.preview) commit(a.p, a.preview);
  if (R.sel) select(a.p, R.sel.ids);
}
function select(p, ids) { $$(".rd-sel", R.el).forEach((x) => x.remove()); R.sel = { p, ids, b: G.boxes(list(p).filter((it) => ids.has(it.id))) }; selBox(); }
function selBox(b = R.sel && R.sel.b) {
  const sel = R.sel; if (!sel) return;
  const p = sel.p; let el = $(".rd-sel", p.el);
  if (!el) {
    el = document.createElement("div"); el.className = "rd-sel"; el.innerHTML = `<i class="rd-sh" aria-hidden="true"></i><div class="rd-sb">
      <button data-s="del" aria-label="حذف">${svg("trash")}</button><button data-s="dup" aria-label="تكرار">${svg("dup")}</button><button data-s="copy" aria-label="نسخ">${svg("copy")}</button>
      ${PAL.pen.slice(0, 5).map((c) => `<button class="rd-sc2" data-c="${c}" style="--c:${c}" aria-label="لون"></button>`).join("")}<button data-s="x" aria-label="إلغاء التحديد">${svg("x")}</button></div>`;
    p.el.appendChild(el);
    $$("[data-s]", el).forEach((x) => (x.onpointerdown = (e) => { e.stopPropagation(); e.preventDefault(); selAct(x.dataset.s); }));
    $$("[data-c]", el).forEach((x) => (x.onpointerdown = (e) => { e.stopPropagation(); e.preventDefault(); selAct("col", x.dataset.c); }));
  }
  const m = 4; el.style.left = ((b[0] - m) / p.w) * 100 + "%"; el.style.top = ((b[1] - m) / p.h) * 100 + "%";
  el.style.width = ((b[2] - b[0] + 2 * m) / p.w) * 100 + "%"; el.style.height = ((b[3] - b[1] + 2 * m) / p.h) * 100 + "%";
  el.classList.toggle("low", b[1] / p.h < 0.1);
}
function clearSel() { if (!R || !R.sel) return; $$(".rd-sel", R.el).forEach((x) => x.remove()); R.sel = null; }
function selAct(k, c) {
  const sel = R.sel; if (!sel) return; const p = sel.p, L = list(p), picked = L.filter((it) => sel.ids.has(it.id));
  if (k === "x") return clearSel();
  if (k === "del") { clearSel(); return commit(p, L.filter((it) => !sel.ids.has(it.id)), L.slice()); }
  if (k === "copy") { CLIP = { key: R.src.key, items: picked.map((it) => JSON.parse(JSON.stringify(it))), imgs: new Map(picked.filter((it) => it.t === "im").map((it) => [it.src, R.imgs.get(it.src)])) }; tools(); return toast("انتسخ — بأي صفحة أو ملف اضغط «لصق» 📋"); }
  if (k === "dup") { const cp = picked.map((it) => ({ ...G.moved(it, 14, 14), id: DB.newId() })); commit(p, [...L, ...cp], L.slice()); return select(p, new Set(cp.map((it) => it.id))); }
  if (k === "col") { commit(p, L.map((it) => (sel.ids.has(it.id) && it.t !== "im" && !(it.t === "s" && it.k === "hl") ? { ...it, c } : it)), L.slice()); return select(p, sel.ids); }
}
async function paste() {
  if (!CLIP || !CLIP.items.length || !R.pages[R.cur]) return;
  const p = R.pages[R.cur], L = list(p), same = L.some((it) => CLIP.items.some((c) => c.id === it.id));
  let cp = CLIP.items.map((it) => ({ ...G.moved(it, same ? 14 : 0, same ? 14 : 0), id: DB.newId() }));
  if (CLIP.key !== R.src.key) for (const it of cp) if (it.t === "im") { // صورة من ملف ثاني: ننسخها لهالملف
    const r = await DB.get("img", CLIP.key + "|" + it.src).catch(() => null); if (!r) continue;
    const src = DB.newId(); await DB.put("img", R.src.key + "|" + src, r); const bm = CLIP.imgs.get(it.src) || (await createImageBitmap(r.b).catch(() => null)); if (bm) R.imgs.set(src, bm); it.src = src;
  }
  const b = G.boxes(cp), dx = Math.min(0, p.w - 4 - b[2]) + Math.max(0, 4 - b[0]), dy = Math.min(0, p.h - 4 - b[3]) + Math.max(0, 4 - b[1]);
  if (dx || dy) cp = cp.map((it) => ({ ...G.moved(it, dx, dy), id: it.id }));
  setTool("lasso"); commit(p, [...L, ...cp], L.slice()); select(p, new Set(cp.map((it) => it.id)));
}

/* ---------- النص ---------- */
function textAt(p, x, y, focusNow = false) {
  const hit = list(p).find((it) => { if (it.t !== "x") return false; const b = G.box(it); return x > b[0] - 4 && x < b[2] + 4 && y > b[1] - 4 && y < b[3] + 4; });
  if (hit) return editText(p, hit, false, focusNow);
  const s = ST.w.text, w = Math.max(60, Math.min(p.w * 0.6, p.w - x - 12));
  editText(p, { id: DB.newId(), t: "x", x: Math.max(4, Math.min(x, p.w - 64)), y: Math.max(4, y - s * 0.7), w, s, c: ST.col.text, v: "" }, true, focusNow);
}
function editText(p, it, isNew = false, focusNow = false) {
  clearSel(); $$(".rd-te", R.el).forEach((t) => t.blur());
  texts(p, list(p), it.id);
  const te = document.createElement("textarea"); te.className = "rd-te"; te.dir = "auto"; te.value = it.v || ""; te.rows = 1; te.spellcheck = false;
  te.style.cssText = `left:${(it.x / p.w) * 100}%;top:${(it.y / p.h) * 100}%;--w:${(it.w / p.w) * 100}%;--s:${it.s};color:${it.c}`;
  te.placeholder = "اكتب هنا…"; p.el.appendChild(te);
  const fit = () => { te.style.height = "auto"; te.style.height = te.scrollHeight + "px"; };
  te.oninput = fit; fit();
  try { te.focus({ preventScroll: true }); } catch {} if (!focusNow) R.focusMe = te;
  te.onkeydown = (e) => { if (e.key === "Escape") te.blur(); e.stopPropagation(); };
  te.onblur = () => {
    if (!te.isConnected || !R) return;
    const v = te.value.replace(/\s+$/, ""), h = Math.round(((te.scrollHeight * it.s) / 16) * 100) / 100; te.remove(); // الكتابة بخط 16px (شوف ink.css)
    const L = list(p);
    if (!v) { if (!isNew) commit(p, L.filter((x) => x.id !== it.id), L.slice()); else texts(p); return; }
    if (!isNew && v === it.v) return texts(p);
    commit(p, isNew ? [...L, { ...it, v, h }] : L.map((x) => (x.id === it.id ? { ...x, v, h } : x)), L.slice());
  };
}

/* ---------- 🧒 اشرحلي ببساطة: اسحب على جزء من الصفحة ← شرح بالعراقي كأنك بالخامس (js/eli.js — طلب حسن 2026-12-12) ---------- */
// الجزء ينقص صورة (الـ PDF بدقة عالية + الكتابة فوقه) ويا نصه من الـ PDF، ويروح للذكاء الاصطناعي. «📌» يحط الشرح ملاحظة تحت الجزء بالملزمة.
const eliRect = (a) => ({ x: Math.min(a.x0, a.x1), y: Math.min(a.y0, a.y1), w: Math.abs(a.x1 - a.x0), h: Math.abs(a.y1 - a.y0) });
function eliPreview(a) {
  ovClear(); const r = eliRect(a), { ox, oy, ks } = a.map, g = R.ov.getContext("2d"), d = DPR();
  const X0 = r.x * ks + ox, Y0 = r.y * ks + oy, W = r.w * ks, H = r.h * ks;
  g.save(); g.fillStyle = "rgba(124,58,237,.10)"; g.strokeStyle = "#7c3aed"; g.lineWidth = 2 * d; g.setLineDash([7 * d, 5 * d]);
  g.fillRect(X0, Y0, W, H); g.strokeRect(X0, Y0, W, H); g.restore(); ovGrow(X0, Y0, 6); ovGrow(X0 + W, Y0 + H, 6);
}
function eliUp(a) {
  const r = eliRect(a), k = perPx(a.p);
  if (r.w < 16 * k || r.h < 10 * k) return toast("🧒 اسحب إصبعك على الجزء اللي تريد شرحه — أو «📄 الصفحة كلها»");
  eliRun(a.p, r);
}
async function eliRun(p, r, whole = false) {
  const me = R; eliClose(true);
  const box = whole ? null : document.createElement("div");
  if (box) { box.className = "rd-elibox"; box.style.cssText = `left:${(r.x / p.w) * 100}%;top:${(r.y / p.h) * 100}%;width:${(r.w / p.w) * 100}%;height:${(r.h / p.h) * 100}%`; p.el.appendChild(box); }
  const pan = document.createElement("div"); pan.className = "rd-eli"; me.el.appendChild(pan);
  const E_ = (me.eli = { p, r, box, pan, text: "" });
  let E; try { E = await import("./eli.js"); } catch { eliClose(); return toast("ما كدرت أفتح الشرح — تأكد من النت", "err"); }
  if (R !== me || me.eli !== E_) return;
  pan.innerHTML = E.shell({ own: true, pin: !whole, cards: true });
  requestAnimationFrame(() => { pan.classList.add("open"); eliKeep(me); });
  const card = $(".eli-card", pan), got = (t) => { if (t && me.eli === E_) E_.text = t; };
  $(".eli-x", card).onclick = () => eliClose();
  $(".eli-re", card).onclick = () => E.fill(card, card._req, { force: true }).then(got);
  const pin = $(".eli-pin", card); if (pin) pin.onclick = () => eliPin(me);
  const cb = $(".eli-cards", card); if (cb) cb.onclick = () => eliCards(me);
  $(".eli-b", card).innerHTML = `<p class="eli-wait"><i></i><i></i><i></i><span>دا أقرا الجزء…</span></p>`;
  const [text, img] = await Promise.all([eliText(me, p, r), eliCrop(me, p, r)]);
  if (R !== me || me.eli !== E_) return;
  // السياق: عنوان الملزمة الرسمية بس (اسم دفتر أو ملف الطالب ممكن بيه اسمه — ما ينرسل)
  const ctx = me.src.kind === "handout" ? [me.src.title, me.src.sub].filter(Boolean).join(" · ") : "";
  got(await E.fill(card, { kind: "handout", text, ctx, img: img ? { mime: "image/jpeg", data: img, k: `${me.src.key}|${p.id}|${[r.x, r.y, r.w, r.h].map(Math.round).join(",")}` } : null }));
}
// 🃏 الجزء نفسه ← 3–5 بطاقات (سؤال/جواب) ← تختار وتضيفها لـ«📕 دفتر أغلاطي» (مراجعة متباعدة، بالتلفون بس)
async function eliCards(me) {
  const E_ = me.eli, card = E_ && $(".eli-card", E_.pan), req = card && card._req; if (!req) return;
  let box = $(".rd-cards", E_.pan); if (!box) { box = document.createElement("div"); box.className = "rd-cards"; E_.pan.appendChild(box); }
  box.innerHTML = `<p class="eli-wait"><i></i><i></i><i></i><span>دا أسوّي البطاقات…</span></p>`; box.scrollIntoView({ block: "nearest" });
  const E = await import("./eli.js");
  let L; try { L = await E.cards(req); } catch (e) { if (me.eli === E_) box.innerHTML = `<p class="rd-cmsg">${esc(E.errText(e))}</p>`; return; }
  if (R !== me || me.eli !== E_) return;
  if (!L.length) { box.innerHTML = `<p class="rd-cmsg">ما لگيت معلومات تصير بطاقات بهالجزء — جرّب جزء ثاني</p>`; return; }
  box.innerHTML = `<b class="rd-ch">🃏 ${L.length} بطاقات من هالجزء</b>${L.map((c, i) => `<label class="rd-card"><input type="checkbox" checked data-i="${i}"><span><b dir="auto">${esc(c.q)}</b><small dir="auto">${esc(c.a)}</small></span></label>`).join("")}
    <button class="btn primary block" type="button" data-add>➕ ضيفها لـ«📕 دفتر أغلاطي»</button><small class="rd-cft">ترجعلك بالمراجعة المتباعدة · ✨ ذكاء اصطناعي من الملزمة — إذا يختلف وياها، الملزمة أصح</small>`;
  $("[data-add]", box).onclick = async () => {
    const pick = $$("input[data-i]", box).filter((x) => x.checked).map((x) => L[+x.dataset.i]);
    if (!pick.length) return toast("اختار بطاقة وحدة على الأقل");
    const MB = await import("./mistakes.js"), sj = String(me.src.subj || "").toLowerCase().trim();
    const sk = ["pharmacology", "pathology", "microbiology", "parasitology", "community medicine", "internal medicine", "surgery"].includes(sj) ? sj : "";
    pick.forEach((c) => MB.add({ id: "card:rd:" + MB.hid(c.q), src: "card", sk, tag: me.src.kind === "handout" ? me.src.title || "" : "🃏 من ملفي", q: c.q, a: c.a }));
    box.innerHTML = `<p class="rd-cmsg ok">✓ انضافت ${pick.length} بطاقة لـ«📕 دفتر أغلاطي» — تطلعلك بالمراجعة</p>`;
  };
}
// الجزء المحدد يبقى ظاهر فوق اللوحة
function eliKeep(me) {
  const E_ = me.eli; if (!E_ || !E_.box) return;
  const b = E_.box.getBoundingClientRect(), top = me.sc.getBoundingClientRect().top, pt = me.el.getBoundingClientRect().top + E_.pan.offsetTop;
  let dy = 0; if (b.bottom > pt - 10) dy = Math.min(b.bottom - (pt - 10), b.top - top - 10); else if (b.top < top + 4) dy = b.top - top - 10;
  if (Math.abs(dy) > 2) me.sc.scrollBy({ top: dy, behavior: "smooth" });
}
function eliClose(now = false) {
  const me = R, E_ = me && me.eli; if (!E_) return; me.eli = null;
  if (E_.box) E_.box.remove();
  if (now) return E_.pan.remove();
  E_.pan.classList.remove("open"); setTimeout(() => E_.pan.remove(), 230);
}
async function eliCrop(me, p, r) {
  try {
    const s = clamp(1400 / Math.max(r.w, r.h), 1, 4), W = Math.max(8, Math.round(r.w * s)), H = Math.max(8, Math.round(r.h * s));
    const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
    if (p.id[0] === "x") { g.save(); g.translate(-r.x * s, -r.y * s); X.paper(g, (me.rec.xp[p.id] || {}).t, p.w, p.h, s); g.restore(); }
    else if (me.pdf) { const page = await me.pdf.getPage(+p.id.slice(1) + 1); await page.render({ canvasContext: g, viewport: page.getViewport({ scale: s }), transform: [1, 0, 0, 1, -r.x * s, -r.y * s] }).promise; }
    if (p.rs) for (const n of ["m", "k"]) { const L = p[n]; if (L && !L.hidden && L.width) { g.globalCompositeOperation = n === "k" ? "multiply" : "source-over"; g.drawImage(L, r.x * p.rs, r.y * p.rs, r.w * p.rs, r.h * p.rs, 0, 0, W, H); } }
    g.globalCompositeOperation = "source-over";
    const u = c.toDataURL("image/jpeg", 0.85); c.width = c.height = 0; return u.split(",")[1] || null;
  } catch (e) { console.warn("eli crop", e); return null; }
}
// مربعات الكلام بالصفحة (من الـ PDF، مرة وحدة لكل صفحة): نطلع منها نص الجزء، ومكان فاضي للملاحظة
async function pageBoxes(me, p) {
  me.tb = me.tb || {}; if (me.tb[p.id]) return me.tb[p.id];
  const out = [];
  if (p.id[0] === "p" && me.pdf) try {
    const page = await me.pdf.getPage(+p.id.slice(1) + 1), vp = page.getViewport({ scale: 1 }), tc = await page.getTextContent(), m = await X.lib();
    for (const it of tc.items) {
      if (!it.str || !it.str.trim()) continue;
      const t = m.Util.transform(vp.transform, it.transform), h = Math.hypot(t[2], t[3]) || 10;
      out.push({ x: t[4], y: t[5] - h, w: Math.max(1, it.width * vp.scale), h, s: it.str });
    }
  } catch (e) { console.warn("eli boxes", e); }
  return (me.tb[p.id] = out);
}
async function eliText(me, p, r) {
  const L = (await pageBoxes(me, p)).filter((b) => { // أغلب الكلمة جوّه التحديد
    const ox = Math.min(b.x + b.w, r.x + r.w) - Math.max(b.x, r.x), oy = Math.min(b.y + b.h, r.y + r.h) - Math.max(b.y, r.y);
    return ox > 0 && oy > 0 && (ox * oy) / (b.w * b.h) >= 0.35;
  }).sort((a, b) => (Math.abs(a.y - b.y) < Math.min(a.h, b.h) * 0.6 ? a.x - b.x : a.y - b.y));
  let out = "", py = null, ph = 0;
  for (const t of L) { out += py == null ? t.s : Math.abs(t.y - py) < Math.min(t.h, ph) * 0.6 ? (/\s$/.test(out) || /^\s/.test(t.s) ? "" : " ") + t.s : "\n" + t.s; py = t.y; ph = t.h; }
  return out.replace(/[ \t]+/g, " ").trim().slice(0, 3000);
}
// أقرب مكان فاضي (بالطول) يساع الملاحظة: تحت الجزء أول، وإلا فوگه — حتى ما تغطي كلام الملزمة
function freeY(p, boxes, r, h) {
  const occ = [...boxes, ...list(p).filter((it) => it.t === "x" || it.t === "im").map((it) => ({ y: it.y, h: it.h || 0 }))].map((b) => [b.y - 2, b.y + b.h + 2]).sort((a, b) => a[0] - b[0]);
  const M = []; for (const iv of occ) { const L = M[M.length - 1]; if (L && iv[0] <= L[1]) L[1] = Math.max(L[1], iv[1]); else M.push(iv.slice()); }
  const gaps = []; let prev = 10; for (const [a, b] of M) { if (a > prev) gaps.push([prev, a]); prev = Math.max(prev, b); } if (p.h - 10 > prev) gaps.push([prev, p.h - 10]);
  const fit = gaps.filter(([a, b]) => b - a >= h + 6);
  const below = fit.find(([a]) => a >= r.y + r.h - 2); if (below) return below[0] + 3;
  const above = fit.filter(([, b]) => b <= r.y + 2).pop(); return above ? above[1] - h - 3 : null;
}
// 📌 الشرح يصير ملاحظة (نص بخلفية بنفسجية فاتحة) تحت الجزء نفسه — تتحرك وتنمسح باللاسو، وتطلع بالتصدير
function eliPin(me) {
  const E_ = me.eli; if (!E_ || !E_.text || R !== me) return;
  const { p, r } = E_, v = E_.text.replace(/\n{2,}/g, "\n").trim(), s = 9.5, B = (me.tb && me.tb[p.id]) || [];
  // العرض: عرض كلام الصفحة (أقل أسطر = أسهل تلگالها مكان)، وإلا أعرض من الجزء
  const cl = B.length ? Math.min(...B.map((b) => b.x)) : r.x, cr = B.length ? Math.max(...B.map((b) => b.x + b.w)) : r.x + r.w;
  const w = clamp(Math.max(cr - cl, r.w, p.w * 0.55), 60, p.w - 16), x = clamp(B.length ? cl : r.x, 8, p.w - w - 8);
  const te = document.createElement("textarea"); te.className = "rd-te"; te.dir = "auto"; te.rows = 1; te.value = v; te.tabIndex = -1;
  te.style.cssText = `left:0;top:0;--w:${(w / p.w) * 100}%;--s:${s};visibility:hidden`; p.el.appendChild(te); te.style.height = "auto";
  const h = Math.round(((te.scrollHeight * s) / 16) * 100) / 100; te.remove();
  const fy = freeY(p, B, r, h), y = fy != null ? fy : clamp(r.y + r.h + 3, 4, Math.max(4, p.h - h - 4));
  const r2 = (n) => Math.round(n * 100) / 100, it = { id: DB.newId(), t: "x", x: r2(x), y: r2(y), w: r2(w), s, c: "#4c1d95", bg: "#f3eeff", v, h };
  const L = list(p); commit(p, [...L, it], L.slice());
  eliClose(); setTool("lasso"); select(p, new Set([it.id]));
  // نوصل للملاحظة إذا انحطت بعيد عن الشاشة
  const pr = p.el.getBoundingClientRect(), o = me.sc.getBoundingClientRect(), ny = pr.top + (y / p.h) * pr.height;
  if (ny < o.top + 40 || ny > o.bottom - 120) me.sc.scrollBy({ top: ny - (o.top + 140), behavior: "smooth" });
  toast(fy != null && y > r.y + r.h + 20 ? "📌 انحطت بأقرب مكان فاضي تحت الجزء — اسحبها وين ما تريد" : "📌 انحطت يم الجزء — اسحبها وين ما تريد، أو امسحها من اللاسو");
}

/* ---------- الصور ---------- */
async function insertImage(file) {
  const me = R, p = R.pages[R.cur]; if (!file || !p) return;
  try {
    const bm0 = await createImageBitmap(file), sc = Math.min(1, 1600 / Math.max(bm0.width, bm0.height)), w = Math.round(bm0.width * sc), h = Math.round(bm0.height * sc);
    const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.drawImage(bm0, 0, 0, w, h); bm0.close && bm0.close();
    const b = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.86)); if (!b || R !== me) return;
    const src = DB.newId(); await DB.put("img", me.src.key + "|" + src, { b, w, h }); DB.persist();
    me.imgs.set(src, await createImageBitmap(b));
    const r = p.el.getBoundingClientRect(), o = me.sc.getBoundingClientRect(), k = r.width / p.w; // بنص الجزء الظاهر من الصفحة
    const vy0 = Math.max(0, (o.top - r.top) / k), vy1 = Math.min(p.h, (o.bottom - r.top) / k), iw = Math.min(p.w * 0.7, w * 0.6), ih = (iw * h) / w;
    const it = { id: DB.newId(), t: "im", x: Math.round((p.w - iw) / 2), y: Math.round(clamp((vy0 + vy1) / 2 - ih / 2, 8, p.h - ih - 8)), w: Math.round(iw), h: Math.round(ih), src };
    setTool("lasso"); commit(p, [...list(p), it]); select(p, new Set([it.id]));
    toast("🖼 انضافت — اسحبها أو كبّرها من الزاوية");
  } catch (e) { console.error(e); toast("ما كدرت أفتح الصورة", "err"); }
}

/* ---------- 🎙 تسجيل صوت المحاضرة ويا الكتابة ---------- */
const MIME = () => ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg"].find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || "";
const mmss = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
async function recToggle() {
  if (R.au && R.au.mr) return recStop();
  if (!navigator.mediaDevices || !window.MediaRecorder) return toast("التسجيل ما يشتغل بهالمتصفح", "err");
  const me = R;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } });
    if (R !== me) { stream.getTracks().forEach((t) => t.stop()); return; }
    const mime = MIME(), mr = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 64000 } : undefined), chunks = [];
    me.au = { id: DB.newId(), t0: performance.now(), at: Date.now(), mr, stream, chunks, mime: mr.mimeType || mime || "audio/webm" };
    mr.ondataavailable = (e) => e.data && e.data.size && chunks.push(e.data);
    mr.start(1000);
    try { me.au.wake = navigator.wakeLock ? await navigator.wakeLock.request("screen") : null; } catch {} // الشاشة تبقى شاعلة
    me.au.tick = setInterval(() => recUI(me), 500); recUI(me);
    toast("🎙 دا يسجّل — اللي تكتبه يترتبط بالصوت. خلي الشاشة مفتوحة");
  } catch (e) { console.warn(e); toast(e && e.name === "NotAllowedError" ? "ما سمحت بالمايك — من إعدادات المتصفح تكدر تسمح" : "ما كدرت أشغّل المايك", "err"); }
}
function recUI(me) { const b = $("[data-a=mic]", me.el); if (!b) return; const on = !!(me.au && me.au.mr); b.classList.toggle("on", on); $("span", b).textContent = on ? mmss(performance.now() - me.au.t0) : ""; }
function recStop(me = R) {
  const A = me && me.au; if (!A || !A.mr) return Promise.resolve();
  return new Promise((res) => {
    A.mr.onstop = async () => {
      clearInterval(A.tick); A.stream.getTracks().forEach((t) => t.stop()); try { A.wake && A.wake.release(); } catch {}
      const dur = Math.round(performance.now() - A.t0), b = new Blob(A.chunks, { type: A.mime });
      me.au = null; recUI(me);
      if (b.size > 0) {
        await DB.put("aud", me.src.key + "|" + A.id, { b, mime: A.mime, dur }).catch((e) => console.warn(e));
        me.rec.au = [...(me.rec.au || []), { id: A.id, at: A.at, dur, mime: A.mime }]; dirty(); playerBtn();
        toast(`🎙 انحفظ التسجيل (${mmss(dur)}) — ▶ حتى تسمعه ويا كتابتك`);
      }
      res();
    };
    try { A.mr.stop(); } catch { res(); }
  });
}
function playerBtn() { if (!R) return; const b = $("[data-a=play]", R.el); if (b) b.hidden = !(R.rec.au && R.rec.au.length); }
async function playerOpen(id) {
  const me = R, list0 = me.rec.au || []; if (!list0.length) return;
  const cur = list0.find((x) => x.id === id) || list0[list0.length - 1];
  const r = await DB.get("aud", me.src.key + "|" + cur.id).catch(() => null); if (!r || !r.b) return toast("التسجيل مو موجود", "err");
  playerClose(me);
  const a = new Audio(); a.src = URL.createObjectURL(r.b); a.preload = "auto";
  me.play = { id: cur.id, a, on: true, dur: cur.dur };
  const box = $(".rd-player", me.el); box.hidden = false;
  box.innerHTML = `<button class="rd-i" data-p="pp" aria-label="تشغيل">${svg("play")}</button><input type="range" min="0" max="${cur.dur}" value="0" step="100" aria-label="الوقت"><small>00:00 / ${mmss(cur.dur)}</small>
    ${list0.length > 1 ? `<select aria-label="التسجيل">${list0.map((x, i) => `<option value="${x.id}" ${x.id === cur.id ? "selected" : ""}>${i + 1} · ${new Date(x.at).toLocaleDateString("ar-u-nu-latn", { day: "numeric", month: "short" })} · ${mmss(x.dur)}</option>`).join("")}</select>` : ""}
    <button class="rd-i" data-p="sh" aria-label="شارك التسجيل">📤</button><button class="rd-i" data-p="rm" aria-label="احذف التسجيل">${svg("trash")}</button><button class="rd-i" data-p="x" aria-label="سد">${svg("x")}</button>`;
  const rg = $("input", box), tm = $("small", box), pp = $("[data-p=pp]", box);
  let last = -1;
  const sync = () => { const t = a.currentTime * 1000; rg.value = t; tm.textContent = `${mmss(t)} / ${mmss(cur.dur)}`; const q = Math.round(t / 250); if (q !== last) { last = q; me.pages.forEach((p) => p.rs && (me.rec.p[p.id] || []).some((s) => s.rid === cur.id) && layers(p, true)); } };
  a.ontimeupdate = sync; a.onplay = () => (pp.innerHTML = svg("pause")); a.onpause = () => (pp.innerHTML = svg("play")); a.onended = () => { pp.innerHTML = svg("play"); };
  pp.onclick = () => (a.paused ? a.play().catch(() => {}) : a.pause());
  rg.oninput = () => { a.currentTime = rg.value / 1000; sync(); };
  const sel = $("select", box); if (sel) sel.onchange = () => playerOpen(sel.value);
  $("[data-p=x]", box).onclick = () => playerClose(me);
  $("[data-p=sh]", box).onclick = () => shareFile(new File([r.b], `${fname(me.src.title).replace(/\.pdf$/, "")} — تسجيل.${/mp4/.test(cur.mime) ? "m4a" : /ogg/.test(cur.mime) ? "ogg" : "webm"}`, { type: cur.mime }));
  $("[data-p=rm]", box).onclick = async (e) => {
    const b = e.currentTarget; if (b.dataset.sure !== "1") { b.dataset.sure = "1"; toast("اضغط مرة ثانية حتى ينحذف التسجيل"); return; }
    await DB.del("aud", me.src.key + "|" + cur.id).catch(() => {}); me.rec.au = me.rec.au.filter((x) => x.id !== cur.id);
    for (const L of Object.values(me.rec.p)) for (const s of L || []) if (s.rid === cur.id) { delete s.rid; delete s.ts; }
    dirty(); playerClose(me); playerBtn(); toast("انحذف التسجيل (الكتابة بقت)");
  };
  sync(); toast("▶ الكتابة تنعاد ويا الصوت — اضغط على أي خط حتى ترجع لوقته");
}
function playerClose(me = R) { const P = me && me.play; if (!P) return; me.play = null; try { P.a.pause(); URL.revokeObjectURL(P.a.src); } catch {} const box = $(".rd-player", me.el); if (box) { box.hidden = true; box.innerHTML = ""; } if (R === me) me.pages.forEach((p) => p.rs && layers(p, true)); }
function seekAt(p, x, y) {
  const P = R.play; if (!P) return false;
  const s = list(p).slice().reverse().find((q) => q.t === "s" && q.rid === P.id && G.touches(q, x, y, 6)); if (!s) return false;
  P.a.currentTime = Math.max(0, (s.ts - 1500) / 1000); P.a.play().catch(() => {}); return true;
}

/* ---------- الأدوات والقوائم ---------- */
function setTool(t) {
  if (!R) return;
  if (t === "img") { $(".rd-imgf", R.el).click(); return; } // الصورة: زر مو أداة
  if (R.sel && t !== "lasso") clearSel();
  if (t !== "text") $$(".rd-te", R.el).forEach((x) => x.blur());
  ST.tool = t; if (["fp", "pen", "hl"].includes(t)) ST.last = t; saveST(); applyMode(); tools();
}
function tools() {
  if (!R) return; const el = R.el, t = ST.tool;
  $$(".rd-t", el).forEach((b) => { b.classList.toggle("on", b.dataset.t === t); const c = ST.col[b.dataset.t]; if (c) b.style.setProperty("--c", c); });
  el.classList.toggle("draw", t !== "hand");
  $("[data-a=undo]", el).disabled = !R.undo.length; $("[data-a=redo]", el).disabled = !R.redo.length;
  $(".rd-paste", el).hidden = !(CLIP && CLIP.items.length);
  opts();
}
// شريط الخيارات: 3 ألوان مفضّلة + 3 أحجام (ضغطة = تختار، ضغطة طويلة = تبدّلها) — مثل GoodNotes
function opts() {
  const box = $(".rd-opts", R.el), t = ST.tool, F = ST.fav[t];
  if (t === "hand" || t === "img") { box.innerHTML = `<small class="rd-hint">${ST.pen ? "✏️ القلم يكتب مباشرة · إصبعين: تكبير · ضغطتين: تكبير سريع" : "اختار قلم واكتب · إصبعين: تمرير وتكبير · ضغطة بإصبعين: تراجع"}</small>`; return; }
  if (t === "lasso") { box.innerHTML = `<small class="rd-hint">دوّر على الكتابة أو الصورة حتى تحددها — بعدها اسحب، كبّر من الزاوية، أو لوّن</small>`; return; }
  if (t === "eli") { box.innerHTML = `<small class="rd-hint">🧒 اسحب على الجزء اللي ما فهمته — ينشرح بالعراقي ببساطة</small><button class="rd-chip" data-a="eliPg">📄 الصفحة كلها</button>`; $("[data-a=eliPg]", box).onclick = () => { const p = R.pages[R.cur]; if (p && p.rs) eliRun(p, { x: 0, y: 0, w: p.w, h: p.h }, true); }; return; }
  const cols = F && F.c.length ? F.c.map((c, i) => `<button class="rd-fc ${ST.col[t] === c ? "on" : ""}" data-fc="${i}" style="--c:${c}" aria-label="لون مفضّل ${i + 1}"></button>`).join("") + `<button class="rd-fm" data-a="col" aria-label="ألوان ثانية">🎨</button>` : "";
  const [a, b] = RANGE[t];
  const ws = F.w.map((w, i) => `<button class="rd-fw ${Math.abs(ST.w[t] - w) < 0.01 ? "on" : ""}" data-fw="${i}" aria-label="حجم ${i + 1}"><i style="--d:${Math.round(4 + ((w - a) / (b - a)) * 16)}px"></i></button>`).join("");
  const extra = t === "er" ? `<button class="rd-chip ${ST.erPart ? "on" : ""}" data-x="erPart">✂️ جزء</button><button class="rd-chip ${ST.erHl ? "on" : ""}" data-x="erHl">هايلايتر بس</button>`
    : t === "hl" ? `<button class="rd-chip ${ST.hlLine ? "on" : ""}" data-x="hlLine">📏 مستقيم</button>`
    : t === "fp" || t === "pen" ? `<button class="rd-chip ${ST.shapes ? "on" : ""}" data-x="shapes" title="ارسم وانطر = شكل مضبوط">✨ أشكال</button>`
    : t === "tp" ? `<button class="rd-chip" data-x="tpAll">🙈/👁 الكل</button>` : "";
  box.innerHTML = `${cols}${cols ? '<span class="rd-sep"></span>' : ""}${ws}<button class="rd-fm" data-a="w" aria-label="حجم دقيق">${svg("gear")}</button>${extra ? '<span class="rd-sep"></span>' + extra : ""}`;
  const hold = (b, fn, long) => { let tm = 0, fired = false; b.onpointerdown = () => { fired = false; tm = setTimeout(() => { fired = true; long(); }, 480); }; b.onpointerup = b.onpointerleave = () => clearTimeout(tm); b.onclick = () => { if (!fired) fn(); }; b.oncontextmenu = (e) => e.preventDefault(); };
  $$("[data-fc]", box).forEach((b) => hold(b, () => { ST.col[t] = F.c[+b.dataset.fc]; saveST(); tools(); }, () => colorPop(b, +b.dataset.fc)));
  $$("[data-fw]", box).forEach((b) => hold(b, () => { ST.w[t] = F.w[+b.dataset.fw]; saveST(); tools(); }, () => widthPop(b, +b.dataset.fw)));
  const cb = $("[data-a=col]", box); if (cb) cb.onclick = (e) => colorPop(e.currentTarget);
  $("[data-a=w]", box).onclick = (e) => widthPop(e.currentTarget);
  $$("[data-x]", box).forEach((b) => (b.onclick = () => { const k = b.dataset.x; if (k === "tpAll") { const any = Object.values(R.rec.p).some((L) => (L || []).some((it) => it.t === "tp" && !it.open)); return tapesAll(any); } ST[k] = !ST[k]; saveST(); opts(); }));
}
function pop(html, bind, anchor) {
  const P = $(".rd-pop", R.el); P.innerHTML = html; P.hidden = false;
  const W = R.el.clientWidth, pw = Math.min(330, W - 16);
  if (anchor) { const r = anchor.getBoundingClientRect(), H = R.el.clientHeight; P.style.left = clamp(r.left + r.width / 2 - pw / 2, 8, W - pw - 8) + "px"; P.style.top = Math.min(r.bottom + 8, Math.max(8, H - P.offsetHeight - 12)) + "px"; }
  else { P.style.left = (W - pw) / 2 + "px"; P.style.top = ""; }
  bind && bind(P);
  if (R.popOff) removeEventListener("pointerdown", R.popOff, true);
  const me = R; setTimeout(() => R === me && addEventListener("pointerdown", (me.popOff = (e) => { if (!P.contains(e.target)) closePop(); }), true), 0);
}
function closePop() { if (!R) return; const P = $(".rd-pop", R.el); P.hidden = true; P.innerHTML = ""; if (R.popOff) removeEventListener("pointerdown", R.popOff, true); R.popOff = null; }
const sw = (c, on) => `<button class="rd-cl ${on ? "on" : ""}" data-c="${c}" style="--c:${c}" aria-label="لون ${c}"></button>`;
// slot = رقم اللون المفضّل اللي نبدّله (ضغطة طويلة)، وبدونه نختار لون بس
function colorPop(anchor, slot = -1) {
  const t = ST.tool, pal = PAL[t === "hl" ? "hl" : t === "tp" ? "tp" : "pen"], cur = slot >= 0 ? ST.fav[t].c[slot] : ST.col[t];
  const rec = (ST.recent || []).filter((c) => !pal.includes(c)).slice(0, 7);
  const pick = (c) => { if (slot >= 0) ST.fav[t].c[slot] = c; ST.col[t] = c; ST.recent = [c, ...(ST.recent || []).filter((x) => x !== c)].slice(0, 8); saveST(); tools(); };
  pop(`<b class="rd-ph">${slot >= 0 ? "بدّل اللون المفضّل" : "اللون"}</b><div class="rd-cls">${pal.map((c) => sw(c, c === cur)).join("")}</div>
    ${rec.length ? `<small class="rd-ph">ألوانك</small><div class="rd-cls">${rec.map((c) => sw(c, c === cur)).join("")}</div>` : ""}
    <label class="rd-mi rd-cc"><b>🎨 لون خاص</b><input type="color" value="${cur}"></label>`, (P) => {
    $$("[data-c]", P).forEach((b) => (b.onclick = () => { pick(b.dataset.c); closePop(); }));
    const inp = $("input[type=color]", P); inp.oninput = () => { ST.col[t] = inp.value; tools(); };
    inp.onchange = () => { pick(inp.value); closePop(); };
  }, anchor);
}
function widthPop(anchor, slot = -1) {
  const t = ST.tool, [a, b] = RANGE[t], v = slot >= 0 ? ST.fav[t].w[slot] : ST.w[t];
  pop(`<b class="rd-ph">${t === "er" ? "حجم الممحاة" : t === "text" ? "حجم الخط" : t === "tp" ? "عرض الشريط" : "السُمك"}${slot >= 0 ? " — المفضّل" : ""}</b>
    <canvas class="rd-prev" width="600" height="90"></canvas><input class="rd-rng" type="range" min="${a}" max="${b}" step="0.1" value="${v}" aria-label="السُمك">`, (P) => {
    const c = $("canvas", P), r = $("input", P);
    const draw = () => {
      const g = c.getContext("2d"); g.clearRect(0, 0, c.width, c.height); const w = +r.value;
      if (t === "er") { g.strokeStyle = "#999"; g.lineWidth = 2; g.beginPath(); g.arc(300, 45, Math.min(42, w * 2), 0, 7); g.stroke(); return; }
      if (t === "text") { g.fillStyle = ST.col.text; g.font = `${w * 2.6}px ${X.FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Neutrophil نص", 300, 45); return; }
      if (t === "tp") { tapeTo(g, { x: 60, y: 45 - w, w: 480, h: w * 2, c: ST.col.tp, open: false }, 1); return; }
      const d = []; for (let i = 0; i <= 40; i++) d.push(40 + i * 13, 45 + Math.sin(i / 5) * 18, 0.5);
      if (t === "hl") g.globalAlpha = 0.38; strokeTo(g, { k: t, c: ST.col[t], w, d }, 2); g.globalAlpha = 1;
    };
    r.oninput = () => { if (slot >= 0) ST.fav[t].w[slot] = +r.value; ST.w[t] = +r.value; draw(); tools(); }; r.onchange = saveST; draw();
  }, anchor);
}

/* ---------- الصفحات ---------- */
function addPageMenu(pos, anchor) {
  pop(`<b class="rd-ph">صفحة جديدة ${pos >= R.pages.length ? "بالآخر" : `بعد صفحة ${pos}`}</b><div class="rd-papers">${Object.entries(X.PAPERS).map(([k, n]) => `<button data-p="${k}"><canvas width="66" height="92"></canvas><span>${n}</span></button>`).join("")}</div>`, (P) => {
    $$("[data-p]", P).forEach((b) => { X.paper(b.firstChild.getContext("2d"), b.dataset.p, 595.28, 841.89, 66 / 595.28); b.onclick = () => { closePop(); addPage(pos, b.dataset.p); }; });
  }, anchor);
}
function addPage(pos, t, items = null) {
  const prev = R.pages[clamp(pos - 1, 0, R.pages.length - 1)], [w, h] = prev ? [prev.w, prev.h] : DB.A4;
  const id = "x" + DB.newId(), xp = { t, w, h }; R.rec.xp[id] = xp; R.rec.order.splice(pos, 0, id);
  if (items) R.rec.p[id] = items.map((it) => ({ ...JSON.parse(JSON.stringify(it)), id: DB.newId() }));
  R.undo.push({ t: "pg+", id, pos, xp, items: R.rec.p[id] }); R.redo = [];
  rebuild(pos); dirty(); tools(); toast(items ? "انكررت الصفحة ✓" : "انضافت صفحة ✓");
}
function delPage(pos) {
  if (R.pages.length <= 1) return toast("لازم تبقى صفحة وحدة على الأقل", "err");
  const id = R.rec.order[pos]; R.rec.order.splice(pos, 1); if (id[0] === "p") R.rec.gone = [...(R.rec.gone || []), id];
  R.undo.push({ t: "pg-", id, pos, xp: R.rec.xp[id] }); R.redo = [];
  rebuild(pos); dirty(); tools(); toast("انحذفت الصفحة — تكدر ترجعها بالتراجع ↶");
}
function movePage(from, to) {
  if (to < 0 || to >= R.pages.length || to === from) return;
  const [id] = R.rec.order.splice(from, 1); R.rec.order.splice(to, 0, id);
  R.undo.push({ t: "mv", from, to }); R.redo = []; rebuild(to); dirty(); tools();
}
function toggleBm(pos) { const id = R.rec.order[pos]; if (R.rec.bm[id]) delete R.rec.bm[id]; else R.rec.bm[id] = 1; const el = R.pages[pos] && R.pages[pos].el; if (el) { const b = $(".rd-bm", el); if (b) b.remove(); else el.insertAdjacentHTML("beforeend", '<i class="rd-bm" aria-label="إشارة">★</i>'); } dirty(); toast(R.rec.bm[id] ? "★ انحطت إشارة — تلكاها بالصفحات" : "انشالت الإشارة"); }
async function thumb(me, p, c) {
  const k = c.width / p.w, g = c.getContext("2d");
  if (p.id[0] === "x") X.paper(g, (me.rec.xp[p.id] || {}).t, p.w, p.h, k);
  else { const page = await me.pdf.getPage(+p.id.slice(1) + 1); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); await page.render({ canvasContext: g, viewport: page.getViewport({ scale: k }) }).promise; }
  const L = me.rec.p[p.id] || []; if (L.length) drawAll(g, L, k, c.width, c.height, me.imgs);
}
async function pagesPanel() {
  closePop(); if ($(".rd-pgs", R.el)) return;
  const me = R, P = document.createElement("div"); P.className = "rd-pgs";
  const dpr = DPR(), outline = me.pdf ? await me.pdf.getOutline().catch(() => null) : null;
  if (R !== me) return;
  P.innerHTML = `<header><b>الصفحات (${me.pages.length})</b>${Object.keys(me.rec.bm).some((id) => me.rec.order.includes(id)) ? `<button class="rd-chip" data-f="bm">★ الإشارات بس</button>` : ""}${outline && outline.length ? `<button class="rd-chip" data-f="toc">☰ الفهرس</button>` : ""}<button class="rd-i" data-a="cl" aria-label="سد">${svg("x")}</button></header>
    <div class="rd-grid">${me.pages.map((p, i) => `<div class="rd-th ${i === me.cur ? "on" : ""}" data-pos="${i}"><button class="rd-tp" data-go="${i}" aria-label="صفحة ${i + 1}"><canvas width="${Math.round(108 * dpr)}" height="${Math.round((108 * dpr * p.h) / p.w)}"></canvas></button><b>${i + 1}${me.rec.bm[p.id] ? " ★" : ""}${p.id[0] === "x" ? ` <small>${X.PAPERS[(me.rec.xp[p.id] || {}).t] || ""}</small>` : ""}</b><button class="rd-tm" data-m="${i}" aria-label="خيارات الصفحة ${i + 1}">${svg("more")}</button></div>`).join("")}</div>
    <div class="rd-toc" hidden></div>
    <button class="btn block rd-addb" data-add>➕ صفحة جديدة بالآخر</button>`;
  me.el.appendChild(P);
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting || e.target.dataset.done) return; e.target.dataset.done = 1; thumb(me, me.pages[+e.target.closest(".rd-th").dataset.pos], e.target).catch(() => {}); }), { root: $(".rd-grid", P), rootMargin: "200px" });
  $$("canvas", P).forEach((c) => io.observe(c));
  const shut = () => { io.disconnect(); P.remove(); me.pgShut = null; };
  me.pgShut = shut;
  $("[data-a=cl]", P).onclick = shut;
  $("[data-add]", P).onclick = () => { shut(); addPageMenu(me.pages.length); };
  const fb = $("[data-f=bm]", P); if (fb) fb.onclick = () => { fb.classList.toggle("on"); $$(".rd-th", P).forEach((t) => (t.hidden = fb.classList.contains("on") && !me.rec.bm[me.pages[+t.dataset.pos].id])); };
  const ft = $("[data-f=toc]", P);
  if (ft) ft.onclick = () => { // فهرس الـ PDF نفسه
    const on = ft.classList.toggle("on"), toc = $(".rd-toc", P); $(".rd-grid", P).hidden = on; toc.hidden = !on; if (!on || toc.dataset.done) return; toc.dataset.done = 1;
    const flat = []; const walk = (L, d) => L.forEach((x) => { flat.push([x, d]); if (x.items && x.items.length && d < 2) walk(x.items, d + 1); }); walk(outline, 0);
    toc.innerHTML = flat.map(([x, d], i) => `<button class="rd-mi" data-toc="${i}" style="padding-inline-start:${12 + d * 16}px"><b dir="auto">${esc(x.title || "—")}</b></button>`).join("");
    $$("[data-toc]", toc).forEach((b) => (b.onclick = async () => {
      try { const x = flat[+b.dataset.toc][0]; let dest = x.dest; if (typeof dest === "string") dest = await me.pdf.getDestination(dest); if (!dest) return; const idx = await me.pdf.getPageIndex(dest[0]); const pos = me.rec.order.indexOf("p" + idx); shut(); if (pos >= 0) go(pos); else toast("هالصفحة انحذفت", "err"); } catch (e) { console.warn(e); }
    }));
  };
  $$("[data-go]", P).forEach((b) => (b.onclick = () => { shut(); go(+b.dataset.go); }));
  const cur = $(".rd-th.on", P); if (cur) setTimeout(() => cur.scrollIntoView({ block: "center" }), 0);
  $$("[data-m]", P).forEach((b) => (b.onclick = () => {
    const i = +b.dataset.m, id = me.rec.order[i], has = (me.rec.p[id] || []).length;
    pop(`<b class="rd-ph">صفحة ${i + 1}</b><button class="rd-mi" data-x="add"><b>➕ صفحة بعدها</b></button>${id[0] === "x" ? `<button class="rd-mi" data-x="dup"><b>⧉ كرّر الصفحة</b></button>` : ""}<button class="rd-mi" data-x="bm"><b>${me.rec.bm[id] ? "☆ شيل الإشارة" : "★ إشارة"}</b></button>
      <div class="rd-row"><button class="rd-mi" data-x="up" ${i ? "" : "disabled"}><b>⬆️ قدّمها</b></button><button class="rd-mi" data-x="dn" ${i < me.pages.length - 1 ? "" : "disabled"}><b>⬇️ أخّرها</b></button></div>
      <button class="rd-mi sub" data-x="del"><b>🗑 احذف الصفحة</b><small>${has ? "عليها كتابة — " : ""}تكدر ترجعها بالتراجع ↶</small></button>`, (Q) => {
      $$("[data-x]", Q).forEach((x) => (x.onclick = () => { const k = x.dataset.x; closePop(); shut(); if (k === "add") addPageMenu(i + 1); if (k === "dup") addPage(i + 1, (me.rec.xp[id] || {}).t || "blank", me.rec.p[id] || []); if (k === "bm") toggleBm(i); if (k === "del") delPage(i); if (k === "up") movePage(i, i - 1); if (k === "dn") movePage(i, i + 1); }));
    }, b);
  }));
}

/* ---------- البحث بنص الملزمة ---------- */
const NORM = { "أ": "ا", "إ": "ا", "آ": "ا", "ة": "ه", "ى": "ي" };
const norm = (s) => s.toLowerCase().replace(/[أإآةى]/g, (c) => NORM[c]).replace(/[ً-ْـ]/g, "").replace(/\s+/g, " "); // بدون حركات وتطويل
async function pageText(me, n) {
  if (me.txt[n]) return me.txt[n];
  const page = await me.pdf.getPage(n + 1), vp = page.getViewport({ scale: 1 }), tc = await page.getTextContent(), m = await X.lib();
  let str = ""; const items = [];
  for (const it of tc.items) {
    if (!it.str) continue;
    const t = m.Util.transform(vp.transform, it.transform), h = Math.hypot(t[2], t[3]) || 10, s = norm(it.str);
    items.push({ a: str.length, b: str.length + s.length, x: t[4], y: t[5] - h, w: it.width * vp.scale, h: h * 1.2 });
    str += s + " ";
  }
  return (me.txt[n] = { s: str, items });
}
async function find(q) {
  const me = R; q = norm(q.trim()).replace(/\s+/g, " "); me.hits = []; me.hi = -1; $$(".rd-hit", me.el).forEach((x) => x.remove());
  const info = $(".rd-sx small", me.el);
  if (q.length < 2) { info.textContent = ""; return; }
  info.textContent = "…"; const token = (me.findT = Symbol());
  for (const p of me.pages) {
    if (p.id[0] !== "p") continue;
    const T = await pageText(me, +p.id.slice(1)); if (R !== me || me.findT !== token) return;
    const S = T.s;
    for (let i = S.indexOf(q); i >= 0; i = S.indexOf(q, i + q.length)) {
      const rects = T.items.filter((it) => it.a < i + q.length && it.b > i).map((it) => { const L = it.b - it.a || 1, s0 = Math.max(0, i - it.a) / L, s1 = Math.min(L, i + q.length - it.a) / L; return [it.x + it.w * s0, it.y, Math.max(2, it.w * (s1 - s0)), it.h]; });
      if (rects.length) me.hits.push({ p, rects });
    }
    if (me.hits.length && me.hi < 0) hit(0);
    if (me.hits.length) info.textContent = `${me.hi + 1} من ${me.hits.length}…`;
  }
  info.textContent = me.hits.length ? `${me.hi + 1} من ${me.hits.length}` : "ماكو";
}
function hit(i) {
  if (!R.hits.length) return; R.hi = (i + R.hits.length) % R.hits.length; const h = R.hits[R.hi];
  $$(".rd-hit", R.el).forEach((x) => x.remove());
  for (const r of h.rects) { const d = document.createElement("i"); d.className = "rd-hit"; d.style.cssText = `left:${(r[0] / h.p.w) * 100}%;top:${(r[1] / h.p.h) * 100}%;width:${(r[2] / h.p.w) * 100}%;height:${(r[3] / h.p.h) * 100}%`; h.p.el.appendChild(d); }
  $(".rd-sx small", R.el).textContent = `${R.hi + 1} من ${R.hits.length}`;
  R.sc.scrollTop = h.p.el.offsetTop + (h.rects[0][1] / h.p.h) * h.p.el.clientHeight - R.sc.clientHeight * 0.35;
}
function searchMode(on) {
  const el = R.el; $(".rd-sx", el).hidden = !on; $(".rd-tt", el).hidden = on;
  $$("[data-a=pages],[data-a=undo],[data-a=redo],[data-a=more],[data-a=find],[data-a=mic]", el).forEach((b) => (b.hidden = on));
  if (on) { $("[data-a=play]", el).hidden = true; const i = $(".rd-sx input", el); i.value = ""; $(".rd-sx small", el).textContent = ""; setTimeout(() => i.focus(), 50); }
  else { playerBtn(); R.findT = null; R.hits = []; $$(".rd-hit", el).forEach((x) => x.remove()); }
}

/* ---------- الشير والتصدير ---------- */
const fname = (t) => String(t || "ملزمة").replace(/[\\/:*?"<>|#%]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) + ".pdf";
const changed = () => R.rec.order.some((id, i) => id[0] === "x" || id !== "p" + i) || R.rec.order.some((id) => (R.rec.p[id] || []).some((it) => it.t !== "tp")) || (R.pdf && R.rec.order.length !== R.pdf.numPages);
async function exportBytes(withInk) {
  const base = R.src.kind === "notebook" ? null : (await cached(R.src.key)) || (await R.src.load(() => {}));
  if (!withInk) return base;
  const me = R; return X.exportPdf(base, me.rec, (id) => sizeOf(me, id), { img: (src) => bitmapOf(me, src) });
}
export function download(file) {
  const u = URL.createObjectURL(file), a = document.createElement("a"); a.href = u; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}
export async function shareFile(file, again) {
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: file.name.replace(/\.\w+$/, "") }); return; }
    catch (e) { if (e && e.name === "AbortError") return; if (!(e && e.name === "NotAllowedError")) { download(file); return; } }
    if (again) return again(() => navigator.share({ files: [file] }).catch((e) => e && e.name !== "AbortError" && download(file)));
  }
  download(file);
}
async function doShare(withInk) {
  const b = $("[data-a=more]", R.el), me = R; b.disabled = true; b.classList.add("busy");
  toast(withInk ? "⏳ دا أجهّز الملف ويا كتابتك…" : "⏳ دا أجهّز الملف…");
  try {
    const bytes = await exportBytes(withInk);
    await shareFile(new File([bytes], fname(withInk && me.src.kind !== "notebook" ? `${me.src.title} — كتابتي` : me.src.title), { type: "application/pdf" }),
      (go) => R === me && pop(`<p class="rd-ph">الملف جاهز ✓</p><button class="btn primary block" data-now>📤 شارك هسه</button>`, (P) => ($("[data-now]", P).onclick = () => { closePop(); go(); })));
  } catch (e) { console.error(e); toast("ما كدرت أجهّز الملف — جرّب مرة ثانية", "err"); }
  finally { b.disabled = false; b.classList.remove("busy"); }
}
// صفحة من الدفتر أو الملزمة كصورة (canvas) — لملاحظات الطلبة
// صفحة من ملف كصورة (canvas) — للمشاركة ويا الدفعة. الملف لازم يكون بالتلفون (الدفتر دايماً)
async function withDoc(key, fn) {
  const kind = DB.kindOf(key), rec = DB.migrate(await DB.get("ink", key).catch(() => null), kind);
  const base = kind === "notebook" ? null : await cached(key); let doc = null, task = null;
  if (kind !== "notebook" && !base) return null;
  try {
    if (base) { const o = await X.open(base); doc = o.doc; task = o.task; DB.fixOrder(rec, doc.numPages); }
    if (!rec.order.length) return null;
    return await fn(rec, doc);
  } finally { if (task) task.destroy().catch(() => {}); }
}
async function renderId(key, rec, doc, id, width, imgs) {
  let w, h, page = null; if (id[0] === "p") { page = await doc.getPage(+id.slice(1) + 1); const vp = page.getViewport({ scale: 1 }); w = vp.width; h = vp.height; } else { const x = rec.xp[id] || {}; w = x.w || DB.A4[0]; h = x.h || DB.A4[1]; }
  const k = width / w, c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext("2d");
  if (!page) X.paper(g, (rec.xp[id] || {}).t, w, h, k); else { g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); await page.render({ canvasContext: g, viewport: page.getViewport({ scale: k }) }).promise; }
  const res = imgResolver(key); for (const it of rec.p[id] || []) if (it.t === "im" && !imgs.has(it.src)) { const bm = await res(it.src).catch(() => null); if (bm) imgs.set(it.src, bm); }
  drawAll(g, (rec.p[id] || []).filter((it) => it.t !== "tp"), k, c.width, c.height, imgs);
  return c;
}
export const pageImage = (key, pos = 0, width = 1400) => withDoc(key, (rec, doc) => renderId(key, rec, doc, rec.order[clamp(pos, 0, rec.order.length - 1)], width, new Map()));
// مصغّرات الصفحات: اللي بيها كتابة أول (لحد max) — وإذا ماكو كتابة، أول الصفحات. الملف ينفتح مرة وحدة
export const pageThumbs = (key, width = 240, max = 12) => withDoc(key, async (rec, doc) => {
  const all = rec.order.map((id, pos) => ({ id, pos })), inked = all.filter((x) => (rec.p[x.id] || []).some((it) => it.t !== "tp"));
  const out = [], imgs = new Map();
  for (const x of (inked.length ? inked : all).slice(0, max)) out.push({ pos: x.pos, n: rec.order.length, inked: inked.length > 0, c: await renderId(key, rec, doc, x.id, width, imgs) });
  return out;
});
function moreMenu(anchor) {
  const nb = R.src.kind === "notebook", any = changed(), id = R.rec.order[R.cur], tapes = Object.values(R.rec.p).some((L) => (L || []).some((it) => it.t === "tp"));
  pop(`${any || nb ? `<button class="rd-mi" data-x="ink"><b>📤 ${nb ? "شارك الدفتر (PDF)" : "شارك ويا كتابتي (PDF)"}</b><small>الكتابة تبقى تتعدّل بأي برنامج PDF</small></button>` : ""}
    ${nb ? "" : `<button class="rd-mi" data-x="org"><b>📄 شارك الملزمة${any ? " بدون كتابة" : ""}</b><small>واتساب، Files، Notability…</small></button>`}
    ${tapes ? `<div class="rd-row"><button class="rd-mi" data-x="hide"><b>🙈 خبّي الأشرطة</b></button><button class="rd-mi" data-x="show"><b>👁 اكشفها</b></button></div>` : ""}
    <button class="rd-mi" data-x="add"><b>➕ صفحة بعد هاي</b><small>فارغة، مسطّرة، مربعات، نقاط، Cornell</small></button>
    <button class="rd-mi" data-x="bm"><b>${R.rec.bm[id] ? "☆ شيل الإشارة من هالصفحة" : "★ إشارة على هالصفحة"}</b></button>
    ${R.rec.au && R.rec.au.length ? `<button class="rd-mi" data-x="au"><b>🎧 التسجيلات (${R.rec.au.length})</b><small>اسمعها والكتابة تنعاد وياها</small></button>` : ""}
    <button class="rd-mi" data-x="lib"><b>📚 مكتبتي</b><small>كل الملازم والدفاتر اللي بتلفونك</small></button>
    <button class="rd-mi" data-x="help"><b>💡 الإيماءات</b><small>إصبعين = تراجع · ثلاث = إعادة · ضغطتين = تكبير</small></button>
    ${R.src.kind === "handout" ? `<button class="rd-mi sub" data-x="rm"><b>🗑 شيل نسخة الملزمة من التلفون</b><small>كتابتك تبقى، والملزمة تنزل مرة ثانية لما تفتحها</small></button>` : ""}`, (P) => {
    $$("[data-x]", P).forEach((x) => (x.onclick = async () => {
      const k = x.dataset.x; closePop();
      if (k === "ink") return doShare(true);
      if (k === "org") return doShare(false);
      if (k === "hide" || k === "show") return tapesAll(k === "show");
      if (k === "add") return addPageMenu(R.cur + 1, anchor);
      if (k === "bm") return toggleBm(R.cur);
      if (k === "au") return playerOpen();
      if (k === "lib") return openLibrary();
      if (k === "help") return pop(`<b class="rd-ph">💡 الإيماءات</b><p class="rd-ph rd-tip">✏️ القلم يكتب دايماً، والإصبع يمرّر.<br>🤏 إصبعين: تكبير وتصغير.<br>👆👆 ضغطتين بإصبع: تكبير سريع.<br>✌️ ضغطة بإصبعين: تراجع.<br>🤟 ضغطة بثلاث أصابع: إعادة.<br>🎨 ضغطة طويلة على لون أو حجم مفضّل: تبدّله.<br>✨ ارسم شكل وانطر: يصير مضبوط.<br>🙈 شريط الإخفاء: غطّي الجواب، واضغط عليه حتى يبين.</p>`, null, anchor);
      if (k === "rm") { await DB.remove(R.src.key, false); return toast("انشالت من التلفون ✓"); }
    }));
  }, anchor);
}

/* ---------- الربط والسد ---------- */
function bindUI() {
  const el = R.el, me = R;
  $$(".rd-t", el).forEach((b) => (b.onclick = () => setTool(b.dataset.t)));
  $("[data-a=x]", el).onclick = () => back(me.closeFn);
  $("[data-a=undo]", el).onclick = () => undo(false);
  $("[data-a=redo]", el).onclick = () => undo(true);
  $("[data-a=more]", el).onclick = (e) => moreMenu(e.currentTarget);
  $("[data-a=pages]", el).onclick = () => me.ready && pagesPanel();
  // 📘 DECODE (js/decode.js، محادثة «DECODE»): نفس الصفحة بالملزمة المشروحة — الزر يطلع بس إذا إلها DECODE (أو بالطريق)
  const dc = $("[data-a=dc]", el);
  if (dc && me.src.key.startsWith("d:")) {
    const fid = me.src.key.slice(2), pdfPg = () => { for (let i = Math.max(0, me.cur); i >= 0; i--) { const id = me.pages[i] && me.pages[i].id; if (id && id[0] === "p") return +id.slice(1) + 1; } return 1; };
    dc.onclick = () => import("./decode.js").then((D) => D.fromReader(fid, pdfPg())).catch(() => {});
    import("./decode.js").then((D) => D.readerBtn(fid, dc)).catch(() => {});
  }
  $("[data-a=paste]", el).onclick = paste;
  $("[data-a=mic]", el).onclick = () => me.ready && recToggle();
  $("[data-a=play]", el).onclick = () => (me.play ? playerClose(me) : playerOpen());
  const imf = $(".rd-imgf", el); imf.onchange = () => { const f = imf.files[0]; imf.value = ""; if (f) insertImage(f); };
  const f = $("[data-a=find]", el);
  if (f) {
    f.onclick = () => me.ready && searchMode(true);
    const i = $(".rd-sx input", el); let t = 0;
    i.oninput = () => { clearTimeout(t); t = setTimeout(() => find(i.value).catch((e) => console.warn(e)), 280); };
    i.onkeydown = (e) => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); hit(me.hi + (e.shiftKey ? -1 : 1)); } if (e.key === "Escape") searchMode(false); };
    i.onblur = () => { if (!i.value.trim()) setTimeout(() => R === me && searchMode(false), 150); };
    $("[data-a=sp]", el).onclick = () => hit(me.hi - 1); $("[data-a=sn]", el).onclick = () => hit(me.hi + 1);
  }
  $(".rd-pg", el).onclick = (e) => pop(`<label class="rd-ph">روح لصفحة<input type="number" min="1" max="${me.pages.length}" value="${me.cur + 1}" inputmode="numeric"></label><button class="btn primary block" data-go>روح</button>`, (P) => {
    const goTo = () => { const n = clamp(+$("input", P).value || 1, 1, me.pages.length); closePop(); go(n - 1); };
    $("[data-go]", P).onclick = goTo; $("input", P).onkeydown = (ev) => ev.key === "Enter" && goTo(); setTimeout(() => $("input", P).select(), 50);
  }, e.currentTarget);
  const sc = me.sc;
  sc.addEventListener("pointerdown", down); sc.addEventListener("pointermove", move);
  sc.addEventListener("pointerup", up); sc.addEventListener("pointercancel", up);
  sc.addEventListener("touchstart", tstart, { passive: false }); sc.addEventListener("touchmove", tmove, { passive: false });
  sc.addEventListener("touchend", tend); sc.addEventListener("touchcancel", tend);
  sc.addEventListener("contextmenu", (e) => e.preventDefault());
  sc.addEventListener("scroll", () => { if (!me.st) me.st = requestAnimationFrame(() => { me.st = 0; if (R === me) onScroll(); }); }, { passive: true });
  sc.addEventListener("wheel", (e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); const r = sc.getBoundingClientRect(); zoomTo(me.zoom * Math.exp(-e.deltaY / 300), e.clientX - r.left, e.clientY - r.top, 0); } }, { passive: false });
  el.addEventListener("gesturestart", (e) => e.preventDefault()); // سفاري: لا يكبّر الصفحة كلها
  me.key = (e) => {
    if (R !== me || (e.target.matches && e.target.matches("input, textarea, select"))) return;
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (e.key === "Escape") { if (!$(".rd-pop", el).hidden) return closePop(); if (me.sel) return clearSel(); if (me.pgShut) return me.pgShut(); if (!$(".rd-sx", el).hidden) return searchMode(false); if (me.play) return playerClose(me); return back(me.closeFn); }
    if (mod && k === "z") { e.preventDefault(); undo(e.shiftKey); }
    else if (mod && k === "y") { e.preventDefault(); undo(true); }
    else if (mod && k === "c" && me.sel) { e.preventDefault(); selAct("copy"); }
    else if (mod && k === "v" && CLIP) { e.preventDefault(); paste(); }
    else if (mod && k === "f" && f) { e.preventDefault(); searchMode(true); }
    else if ((e.key === "Delete" || e.key === "Backspace") && me.sel) { e.preventDefault(); selAct("del"); }
    else if (!mod && /^[1-8]$/.test(e.key)) setTool(KEYT[+e.key - 1]);
  };
  addEventListener("keydown", me.key);
  me.vis2 = () => { if (document.visibilityState === "hidden") { if (me.au && me.au.mr) recStop(me); save(me); if (me.cur >= 0) DB.setMeta(me.src.key, { pg: me.cur + 1, pages: me.pages.length }); } }; // pg: «كمّل من وين وقفت» بالمحاضرات حتى لو التطبيق انسد
  document.addEventListener("visibilitychange", me.vis2); addEventListener("pagehide", me.vis2);
  me.rs = () => { if (R !== me || !me.pages.length) return; const keep = me.sc.scrollTop / Math.max(1, me.sc.scrollHeight); layout(); me.sc.scrollTop = keep * me.sc.scrollHeight; me.vis.forEach((i) => want(me.pages[i])); };
  addEventListener("resize", (me.rsT = () => { clearTimeout(me.rt); me.rt = setTimeout(me.rs, 200); }));
  applyMode(); tools(); ovFit();
}
async function cover(me) {
  try {
    const p = me.pages[0]; if (!p || !me.ready) return;
    const c = document.createElement("canvas"); c.width = 160; c.height = Math.round((160 * p.h) / p.w);
    await thumb(me, p, c);
    await DB.setMeta(me.src.key, { th: c.toDataURL("image/jpeg", 0.72), pages: me.pages.length, pg: me.cur >= 0 ? me.cur + 1 : 1, ink: Object.values(me.rec.p).reduce((n, L) => n + (L ? L.length : 0), 0), au: (me.rec.au || []).length });
  } catch (e) { console.warn("cover", e); }
}
function close(popped = false, me = R, swapping = false) {
  if (!me || me.closing) return; me.closing = true;
  $$(".rd-te", me.el).forEach((t) => t.blur());
  if (me.pgShut) me.pgShut();
  clearTimeout(saveT); saveT = 0;
  const stopped = recStop(me); playerClose(me);
  if (me.ready) { const keep = new Set(me.rec.order); for (const id of Object.keys(me.rec.p)) if (!keep.has(id)) delete me.rec.p[id]; for (const id of Object.keys(me.rec.xp)) if (!keep.has(id)) delete me.rec.xp[id]; for (const id of Object.keys(me.rec.bm)) if (!keep.has(id)) delete me.rec.bm[id]; }
  const done = stopped.then(() => save(me)).then(() => cover(me));
  if (me.io) me.io.disconnect();
  clearTimeout(me.zt); clearTimeout(me.rt); me.want.clear();
  removeEventListener("keydown", me.key); removeEventListener("resize", me.rsT); document.removeEventListener("visibilitychange", me.vis2); removeEventListener("pagehide", me.vis2);
  if (me.popOff) removeEventListener("pointerdown", me.popOff, true);
  cancelAnimationFrame(inert); PTS.clear(); act = null; gest = null; mpan = null;
  me.el.remove(); if (R === me) R = null;
  done.finally(() => { me.pages.forEach((p) => { for (const c of [p.c, p.m, p.k, p.t2]) c.width = c.height = 0; }); me.imgs.forEach((b) => b.close && b.close()); if (me.task) me.task.destroy().catch(() => {}); dispatchEvent(new CustomEvent("ink:closed", { detail: me.src.key })); });
  if (!popped && !swapping) dropOverlay(me.closeFn);
  if (!swapping && !overlays() && !document.querySelector("#sheet-root.open")) document.body.classList.remove("locked");
}
function hint() {
  if (LSg("mucom50.ink.hint3")) return; LSs("mucom50.ink.hint3", "1");
  setTimeout(() => R && toast(ST.pen ? "✏️ القلم يكتب والإصبع يمرّر · ضغطة بإصبعين = تراجع · ضغطة طويلة على لون = تبدّله" : "🖊️ اختار قلم واكتب · إصبعين يكبّرون · ضغطة بإصبعين = تراجع"), 700);
}
