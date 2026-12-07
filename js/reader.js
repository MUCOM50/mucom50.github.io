// ✍️ «دفتري» — الكتابة على الملازم والدفاتر مثل تطبيقات الكتابة (Notability / GoodNotes)، وكلشي بتلفون الطالب:
//  • الأدوات: قلم حبر (يحس بالضغط)، قلم جاف، هايلايتر (ويا مستقيم)، ممحاة (الخط كامل أو جزء)، لاسو (تحريك، تكبير، لون، تكرار،
//    نسخ ولصق حتى بين الملفات، حذف)، نص، و«ارسم وانطر» = خط/مربع/مثلث/دائرة مضبوطة. ألوان كاملة ويا لون خاص، وسُمك بسلايدر.
//  • الصفحات: مصغّرات، صفحة مضافة (فارغة/مسطّرة/مربعات/نقاط) حتى بنص الملزمة، ترتيب، حذف، إشارات ★، وبحث بنص الملزمة.
//  • مستقل: ولا قراءة ولا كتابة على Firebase — الملزمة تنزل مرة وحدة من Drive للتلفون، والكتابة بالتلفون بس (IndexedDB).
//    نفس الملف يشتغل داخل المنصة، وبصفحة «دفتري» المستقلة (/write/) اللي ما تحمّل المنصة أصلاً.
//  • Apple Pencil: أول ما يكتب، الإصبع يصير للتمرير والتكبير بس، وراحة اليد ما تتحسب.
//  • التصدير: نفس الـ PDF + الصفحات المضافة بمكانها + الكتابة كتعليقات Ink حقيقية (تتعدّل بأي برنامج PDF) + النص كصورة (العربي يطلع صح).
import { esc, toast } from "./ui.js";
import * as DB from "./inkdb.js";
import * as G from "./inkgeo.js";
import * as X from "./inkpdf.js";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const LSg = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const LSs = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const CSS = new URL("../ink.css", import.meta.url).href;
export function css() {
  if (document.querySelector("link[data-ink]") || document.documentElement.classList.contains("ink-app")) return Promise.resolve();
  const l = document.createElement("link"); l.rel = "stylesheet"; l.href = CSS; l.dataset.ink = "1"; document.head.appendChild(l);
  return new Promise((r) => { l.onload = r; l.onerror = r; setTimeout(r, 2500); });
}

/* ---------- الطبقات فوق الصفحة وزر الرجوع ----------
   كل طبقة (المكتبة، الملزمة) إلها خطوة بسجل المتصفح: زر الرجوع يسد اللي فوق بس. الاستبدال (ملف بمكان ملف) بدون خطوة جديدة. */
const STACK = [];
const setOpen = () => { window.__rdOpen = STACK.length > 0; };
addEventListener("popstate", () => {
  if (!STACK.length) return;
  window.__navHandled = true; // المحاضرات والورقة والدراسة ما يتحركون
  const top = STACK.pop();
  try { top(true); } catch (e) { console.error(e); }
  setTimeout(setOpen, 0); // ui.js يشيك __rdOpen بنفس الحدث — يبقى true لحد ما يخلص
}, true);
export function overlay(fn) { STACK.push(fn); window.__rdOpen = true; try { history.pushState({ rd: STACK.length }, ""); } catch {} }
export function swap(oldFn, fn) { const i = STACK.lastIndexOf(oldFn); if (i < 0) return overlay(fn); STACK[i] = fn; }
export function back(fn) {
  if (STACK[STACK.length - 1] === fn && history.state && history.state.rd) { try { history.back(); return; } catch {} }
  const i = STACK.lastIndexOf(fn); if (i >= 0) STACK.splice(i, 1); fn(true); setOpen();
}
export function dropOverlay(fn) { const i = STACK.lastIndexOf(fn); if (i >= 0) STACK.splice(i, 1); setOpen(); }
export const overlays = () => STACK.length;

/* ---------- الإعدادات (بالتلفون) ---------- */
const PAL = { pen: ["#111827", "#1d4ed8", "#dc2626", "#15803d", "#7c3aed", "#ea580c", "#0e7490", "#be185d"], hl: ["#facc15", "#4ade80", "#f472b6", "#60a5fa", "#fb923c", "#c084fc"] };
const RANGE = { fp: [0.5, 6], pen: [0.4, 5], hl: [5, 30], er: [3, 40], text: [8, 28] };
const DEF = { col: { fp: "#111827", pen: "#1d4ed8", hl: "#facc15", text: "#111827" }, w: { fp: 1.8, pen: 1.4, hl: 14, er: 10, text: 13 }, shapes: true, hlLine: false, erPart: false, erHl: false, recent: [], last: "fp" };
const ST = (() => { let o = {}; try { o = JSON.parse(LSg("mucom50.ink.st") || "{}"); } catch {} return { ...DEF, ...o, col: { ...DEF.col, ...(o.col || {}) }, w: { ...DEF.w, ...(o.w || {}) }, tool: "hand", pen: !!o.pen || LSg("mucom50.rd.pen") === "1" }; })();
const saveST = () => { const { tool, ...keep } = ST; LSs("mucom50.ink.st", JSON.stringify(keep)); };
const NAMES = { hand: "قراءة وتمرير", fp: "قلم حبر (يحس بالضغط)", pen: "قلم جاف", hl: "هايلايتر", er: "ممحاة", lasso: "لاسو — حدد وحرّك", text: "نص" };
const I = {
  hand: '<path d="M18 11V6a2 2 0 0 0-4 0v4"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.3l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/>',
  fp: '<path d="M15.7 21.3a1 1 0 0 1-1.4 0l-1.6-1.6a1 1 0 0 1 0-1.4l5.6-5.6a1 1 0 0 1 1.4 0l1.6 1.6a1 1 0 0 1 0 1.4z"/><path d="m18 13-1.4-6.9a1 1 0 0 0-.7-.8L3.2 2a1 1 0 0 0-1.2 1.2l3.3 12.7a1 1 0 0 0 .8.7L13 18"/><path d="m2.3 2.3 7.3 7.3"/><circle cx="11" cy="11" r="2"/>',
  pen: '<path d="M21.2 6.8a1 1 0 0 0-4-4L3.8 16.2a2 2 0 0 0-.5.8L2 21.4a.5.5 0 0 0 .6.6l4.4-1.3a2 2 0 0 0 .8-.5z"/>',
  hl: '<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
  er: '<path d="m7 21-4.3-4.3a2.4 2.4 0 0 1 0-3.4l9.6-9.6a2.4 2.4 0 0 1 3.4 0l5.6 5.6a2.4 2.4 0 0 1 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
  lasso: '<path d="M7 22a5 5 0 0 1-2-4"/><path d="M3.3 14A6.8 6.8 0 0 1 2 10c0-4.4 4.5-8 10-8s10 3.6 10 8-4.5 8-10 8a12 12 0 0 1-5-1"/><circle cx="5" cy="16" r="2"/>',
  text: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
  undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>', redo: '<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 15-6.7L21 13"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', search: '<circle cx="11" cy="11" r="7.5"/><path d="m21 21-4.3-4.3"/>',
  pages: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
  more: '<circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/><circle cx="5" cy="12" r="1.2"/>',
  paste: '<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  dup: '<rect width="12" height="12" x="9" y="9" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/><path d="M15 12v6M12 15h6"/>',
  up: '<path d="m18 15-6-6-6 6"/>', down: '<path d="m6 9 6 6 6-6"/>'
};
const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;

/* ---------- الرسم ---------- */
function strokeTo(g, s, k) {
  const d = s.d, n = d.length / 3; if (!n) return;
  g.strokeStyle = s.c; g.fillStyle = s.c; g.lineCap = "round"; g.lineJoin = "round";
  if (n === 1) { g.beginPath(); g.arc(d[0] * k, d[1] * k, Math.max(0.6, (s.w * k) / 2), 0, 7); g.fill(); return; }
  if (s.k !== "fp" || s.shape) { // عرض ثابت (الجاف والهايلايتر والأشكال)
    g.lineWidth = Math.max(0.6, s.w * k); g.beginPath(); g.moveTo(d[0] * k, d[1] * k);
    if (s.shape) for (let i = 1; i < n; i++) g.lineTo(d[i * 3] * k, d[i * 3 + 1] * k);
    else { for (let i = 1; i < n - 1; i++) g.quadraticCurveTo(d[i * 3] * k, d[i * 3 + 1] * k, ((d[i * 3] + d[i * 3 + 3]) / 2) * k, ((d[i * 3 + 1] + d[i * 3 + 4]) / 2) * k); g.lineTo(d[(n - 1) * 3] * k, d[(n - 1) * 3 + 1] * k); }
    g.stroke(); return;
  }
  let x0 = d[0], y0 = d[1]; // الحبر: العرض ويا ضغط القلم (الإصبع والماوس = نص الضغط ← نفس العرض)
  for (let i = 1; i < n; i++) {
    const cx = d[i * 3], cy = d[i * 3 + 1], last = i === n - 1, nx = last ? cx : (cx + d[i * 3 + 3]) / 2, ny = last ? cy : (cy + d[i * 3 + 4]) / 2;
    g.lineWidth = Math.max(0.6, s.w * k * (0.5 + Math.min(1.2, d[i * 3 + 2] || 0.5)));
    g.beginPath(); g.moveTo(x0 * k, y0 * k); g.quadraticCurveTo(cx * k, cy * k, nx * k, ny * k); g.stroke(); x0 = nx; y0 = ny;
  }
}
let OFF = null;
function drawItems(g, L, k, w, h) {
  const hl = L.filter((s) => s.t === "s" && s.k === "hl");
  if (hl.length) { // طبقة هايلايتر وحدة شفافة — ما يغمق لما يتكرر على نفس المكان، ويبقى تحت الحبر
    OFF = OFF || document.createElement("canvas"); if (OFF.width !== w || OFF.height !== h) { OFF.width = w; OFF.height = h; }
    const o = OFF.getContext("2d"); o.clearRect(0, 0, w, h); hl.forEach((s) => strokeTo(o, s, k));
    g.globalAlpha = 0.38; g.drawImage(OFF, 0, 0); g.globalAlpha = 1;
  }
  L.forEach((s) => s.t === "s" && s.k !== "hl" && strokeTo(g, s, k));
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
// من صفحة المحاضرة: ملف Drive
export function openHandout(l, url, label = "", ctx = {}) {
  const fid = driveId(url); if (!fid) { window.open(url, "_blank", "noopener"); return; }
  const key = "d:" + fid, title = l.title || label || "الملزمة";
  return open({ key, kind: "handout", title, sub: [ctx.subjName, label].filter(Boolean).join(" · "), url, lecId: l.id, subj: ctx.subjName || "", load: handoutLoader(key, fid, title, ctx.staff) });
}
// «دفتري» لكل محاضرة
export function openNotebook(l, ctx = {}) {
  return open({ key: "nb:" + l.id, kind: "notebook", title: l.title || "دفتري", sub: ["دفتر المحاضرة", ctx.subjName].filter(Boolean).join(" · "), lecId: l.id, subj: ctx.subjName || "", paper: "lined" });
}
// دفتر جديد (من المكتبة)
export async function newNotebook(title, paper = "lined") {
  const key = "nb:f" + DB.newId(), t = String(title || "").trim().slice(0, 80) || "دفتر جديد";
  await DB.touch(key, { kind: "notebook", title: t, sub: "دفتر", paper });
  return open({ key, kind: "notebook", title: t, sub: "دفتر", paper });
}
// أي PDF من التلفون
export async function openFile(file, meta = {}) {
  const b = new Uint8Array(await file.arrayBuffer());
  if (!X.isPdf(b)) return toast("هذا الملف مو PDF", "err");
  const key = meta.key || `f:${file.name}:${file.size}`, title = meta.title || file.name.replace(/\.pdf$/i, "");
  await keepPdf(key, b, title); await DB.touch(key, { kind: "file", title, sub: meta.sub || "من تلفوني", local: true, size: b.length });
  return open({ key, kind: "file", title, sub: meta.sub || "من تلفوني", load: async () => b });
}
// من المكتبة: أي شي محفوظ
export async function openDoc(key) {
  const d = (await DB.get("docs", key).catch(() => null)) || { key, kind: DB.kindOf(key), title: "ملزمة" };
  if (d.kind === "notebook") return open({ key, kind: "notebook", title: d.title || "دفتر", sub: d.sub || "دفتر", paper: d.paper || "lined", lecId: d.lecId, subj: d.subj });
  if (d.kind === "handout") { const fid = key.slice(2); return open({ key, kind: "handout", title: d.title, sub: d.sub || "", url: d.url || `https://drive.google.com/file/d/${fid}/view`, lecId: d.lecId, subj: d.subj, load: handoutLoader(key, fid, d.title, false) }); }
  return open({ key, kind: "file", title: d.title, sub: d.sub || "من تلفوني", load: async () => { const c = await cached(key); if (!c) throw new Error("gone"); return c; } });
}
export const localList = DB.list;
export const localRemove = (key) => DB.remove(key, false);
// المكتبة: إذا الملف انفتح منها نرجع إلها، وإلا تاخذ مكانه
export function openLibrary(opts = {}) {
  return import("./inklib.js").then((m) => {
    if (R && m.isOpen()) return back(R.closeFn);
    if (R) { const old = R; close(true, old, true); return m.openLibrary({ ...opts, replace: old.closeFn }); }
    return m.openLibrary(opts);
  });
}

/* ---------- المحرّر ---------- */
let R = null, CLIP = null;
async function open(src) {
  await css();
  if (R && R.src.key === src.key && !R.closing) return;
  const prev = R;
  if (prev) close(true, prev, true);
  const el = document.createElement("div"); el.className = "rdr"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "دفتري — " + src.title);
  el.innerHTML = `<header class="rd-top">
      <button class="rd-i" data-a="x" aria-label="سد">${svg("x")}</button>
      <div class="rd-tt"><b dir="auto">${esc(src.title)}</b><small dir="auto">${esc(src.sub || "")}</small></div>
      <div class="rd-sx" hidden><input type="search" dir="auto" placeholder="دوّر بالملزمة…" enterkeyhint="search" aria-label="بحث بالملزمة"><small></small><button class="rd-i" data-a="sp" aria-label="السابق">${svg("up")}</button><button class="rd-i" data-a="sn" aria-label="التالي">${svg("down")}</button></div>
      ${src.kind !== "notebook" ? `<button class="rd-i" data-a="find" aria-label="بحث بالملزمة">${svg("search")}</button>` : ""}
      <button class="rd-i" data-a="pages" aria-label="الصفحات">${svg("pages")}</button>
      <button class="rd-i" data-a="undo" aria-label="تراجع" disabled>${svg("undo")}</button><button class="rd-i" data-a="redo" aria-label="إعادة" disabled>${svg("redo")}</button>
      <button class="rd-i" data-a="more" aria-label="المزيد">${svg("more")}</button></header>
    <div class="rd-tools">${["hand", "fp", "pen", "hl", "er", "lasso", "text"].map((t) => `<button class="rd-t" data-t="${t}" aria-label="${NAMES[t]}" title="${NAMES[t]}">${svg(t)}</button>`).join("")}
      <span class="rd-sep"></span><button class="rd-cb" data-a="col" aria-label="اللون"><i></i></button><button class="rd-wb" data-a="w" aria-label="السُمك"><i></i></button>
      <button class="rd-i rd-paste" data-a="paste" aria-label="لصق" hidden>${svg("paste")}</button></div>
    <div class="rd-sc"><div class="rd-pp"></div></div>
    <button class="rd-pg" hidden></button>
    <div class="rd-msg"><div class="rd-load"><i></i><span>⏳ دا أفتح…</span></div></div>
    <div class="rd-pop" hidden></div>`;
  document.body.appendChild(el); document.body.classList.add("locked");
  const me = { src, el, sc: $(".rd-sc", el), pp: $(".rd-pp", el), pages: [], zoom: 1, undo: [], redo: [], rec: DB.blank(), cur: 0, vis: new Set(), sel: null, txt: {}, hits: [], hi: -1 };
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
  build(me);
  $(".rd-msg", me.el).innerHTML = "";
  const pg = me.rec.last && me.pages.find((p) => p.id === me.rec.last);
  if (pg) me.sc.scrollTop = pg.el.offsetTop - 8 * me.zoom;
  me.ready = true; onScroll(); tools(); hint();
}
function sizeOf(me, id) { if (id[0] === "p") return (me.sizes && me.sizes[+id.slice(1)]) || DB.A4; const x = me.rec.xp[id] || {}; return [x.w || DB.A4[0], x.h || DB.A4[1]]; }
function build(me) {
  me.sel = null; me.pp.innerHTML = ""; me.pages = []; me.vis.clear();
  me.rec.order.forEach((id, pos) => {
    const [w, h] = sizeOf(me, id), el = document.createElement("div");
    el.className = "rd-p"; el.dataset.pos = pos; el.dataset.id = id;
    el.innerHTML = `<canvas class="rd-c"></canvas><canvas class="rd-k"></canvas><div class="rd-tl"></div>${me.rec.bm[id] ? '<i class="rd-bm" aria-label="إشارة">★</i>' : ""}`;
    me.pp.appendChild(el);
    me.pages.push({ id, pos, w, h, el, c: el.children[0], k: el.children[1], tl: el.children[2], rs: 0 });
  });
  const add = document.createElement("button"); add.className = "rd-add"; add.textContent = "➕ صفحة بالآخر"; add.onclick = (e) => addPageMenu(me.pages.length, e.currentTarget); me.pp.appendChild(add);
  layout(); observe(); me.pages.forEach((p) => texts(p));
}
function rebuild(pos) { const top = R.sc.scrollTop; build(R); R.sc.scrollTop = top; if (pos != null) go(Math.max(0, Math.min(pos, R.pages.length - 1))); R.cur = -1; onScroll(); }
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
    s.load = async () => b; load(me); // المرة الجاية تنفتح من التلفون مباشرة
  };
  const rt = $("[data-retry]", m);
  if (rt) rt.onclick = () => { m.innerHTML = `<div class="rd-load"><i></i><span>⏳ دا أفتح…</span></div>`; load(me); };
}

/* ---------- الترتيب، التكبير، والرسم ---------- */
function layout() {
  const vw = R.sc.clientWidth; R.base = Math.max(240, Math.min(vw - 16, 920));
  const z = R.zoom, W = R.base * z;
  R.pp.style.width = W + 16 * z + "px"; R.pp.style.padding = `${8 * z}px ${8 * z}px 110px`;
  for (const p of R.pages) { p.el.style.width = W + "px"; p.el.style.height = (W * p.h) / p.w + "px"; p.el.style.marginBottom = 10 * z + "px"; p.el.style.setProperty("--k", W / p.w); }
  if (R.sel) selBox();
}
function setZoom(z, sx, sy) {
  z = Math.max(1, Math.min(5, z));
  if (sx == null) { sx = R.sc.clientWidth / 2; sy = R.sc.clientHeight / 2; }
  const p = { x: (R.sc.scrollLeft + sx - R.pp.offsetLeft) / R.zoom, y: (R.sc.scrollTop + sy - R.pp.offsetTop) / R.zoom };
  if (Math.abs(z - R.zoom) < 0.002) return;
  R.zoom = z; layout();
  R.sc.scrollLeft = p.x * z + R.pp.offsetLeft - sx; R.sc.scrollTop = p.y * z + R.pp.offsetTop - sy;
  reRender();
}
function reRender() { clearTimeout(R.zt); const me = R; R.zt = setTimeout(() => R === me && me.vis.forEach((i) => render(me.pages[i])), 220); }
function observe() {
  R.io && R.io.disconnect(); const me = R;
  R.io = new IntersectionObserver((es) => { for (const e of es) { const p = me.pages[+e.target.dataset.pos]; if (!p || p.el !== e.target) continue; if (e.isIntersecting) { me.vis.add(p.pos); render(p); } else { me.vis.delete(p.pos); unrender(p); } } }, { root: R.sc, rootMargin: "120% 0px" });
  R.pages.forEach((p) => R.io.observe(p.el));
}
async function render(p) {
  if (!R || !R.pages.includes(p)) return;
  const me = R, css = p.el.clientWidth, dpr = Math.min(window.devicePixelRatio || 1, 2);
  const px = Math.min(Math.round(css * dpr), me.zoom > 1.2 ? 2600 : 1700), k = px / p.w;
  if (p.rs && Math.abs(p.rs - k) / k < 0.04) return;
  if (p.task) { try { p.task.cancel(); } catch {} }
  const c = document.createElement("canvas"); c.width = Math.round(p.w * k); c.height = Math.round(p.h * k);
  const g = c.getContext("2d", { alpha: false });
  if (p.id[0] === "x") X.paper(g, (me.rec.xp[p.id] || {}).t, p.w, p.h, k);
  else {
    const page = await me.pdf.getPage(+p.id.slice(1) + 1); if (R !== me) return;
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    p.task = page.render({ canvasContext: g, viewport: page.getViewport({ scale: k }) });
    try { await p.task.promise; } catch (e) { if (!/cancel/i.test(String(e && e.name))) console.warn(e); return; } finally { p.task = null; }
  }
  if (R !== me || !me.vis.has(p.pos) || !me.pages.includes(p)) { c.width = c.height = 0; return; }
  c.className = "rd-c"; p.el.replaceChild(c, p.c); p.c.width = p.c.height = 0; p.c = c; p.rs = k;
  p.k.width = c.width; p.k.height = c.height; ink(p);
}
function unrender(p) {
  if (p.task) { try { p.task.cancel(); } catch {} p.task = null; }
  if (!p.rs) return; p.c.width = p.c.height = 0; p.k.width = p.k.height = 0; p.rs = 0; // نرجّع ذاكرة الآيباد
}
const list = (p) => (R.rec.p[p.id] = R.rec.p[p.id] || []);
function ink(p, L = list(p)) {
  const c = p.k; if (!c.width) return;
  const g = c.getContext("2d"); g.clearRect(0, 0, c.width, c.height); drawItems(g, L, c.width / p.w, c.width, c.height);
}
function texts(p, L = list(p), editing = null) {
  p.tl.innerHTML = L.filter((it) => it.t === "x" && it.id !== editing).map((it) => `<div class="rd-tb" dir="auto" style="left:${(it.x / p.w) * 100}%;top:${(it.y / p.h) * 100}%;width:${(it.w / p.w) * 100}%;--s:${it.s};color:${esc(it.c)}">${esc(it.v)}</div>`).join("");
}
function onScroll() {
  if (!R || !R.pages.length) return;
  const mid = R.sc.scrollTop + R.sc.clientHeight * 0.4; let i = 0;
  for (let lo = 0, hi = R.pages.length - 1; lo <= hi;) { const m = (lo + hi) >> 1; if (R.pages[m].el.offsetTop <= mid) { i = m; lo = m + 1; } else hi = m - 1; }
  const pg = $(".rd-pg", R.el);
  if (i !== R.cur || pg.hidden) { R.cur = i; pg.hidden = false; pg.textContent = `${i + 1} / ${R.pages.length}`; if (R.ready) { R.rec.last = R.pages[i].id; dirty(true); } }
}
function go(pos) { const p = R.pages[pos]; if (p) R.sc.scrollTop = p.el.offsetTop - 8 * R.zoom; }

/* ---------- التراجع (كل تغيير = لقطة لعناصر الصفحة قبل وبعد) ---------- */
function commit(p, after, before = list(p).slice()) { R.rec.p[p.id] = after; R.undo.push({ t: "set", id: p.id, before, after: after.slice() }); if (R.undo.length > 200) R.undo.shift(); R.redo = []; redraw(p); dirty(); tools(); }
function redraw(p) { if (p) { ink(p); texts(p); } }
const pageById = (id) => R.pages.find((p) => p.id === id);
function undo(redo = false) {
  const from = redo ? R.redo : R.undo, to = redo ? R.undo : R.redo, a = from.pop(); if (!a) return;
  clearSel(); $$(".rd-te", R.el).forEach((t) => t.remove());
  if (a.t === "set") { R.rec.p[a.id] = (redo ? a.after : a.before).slice(); const p = pageById(a.id); redraw(p); if (p && !R.vis.has(p.pos)) go(p.pos); }
  else if (a.t === "pg+" || a.t === "pg-") {
    const add = (a.t === "pg+") === redo;
    if (add) { R.rec.order.splice(a.pos, 0, a.id); if (a.xp) R.rec.xp[a.id] = a.xp; R.rec.gone = (R.rec.gone || []).filter((x) => x !== a.id); }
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
function homeTip() { // آيفون/آيباد بسفاري (مو مثبّتة): سفاري يمسح بيانات المواقع اللي ما تنفتح 7 أيام
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const installed = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone;
  if (!ios || installed || LSg("mucom50.rd.home")) return; LSs("mucom50.rd.home", "1");
  setTimeout(() => toast("📌 حتى كتابتك ما تنمسح: ضيف المنصة للشاشة الرئيسية (مشاركة ← إضافة إلى الشاشة الرئيسية)"), 400);
}

/* ---------- اللمس والقلم ---------- */
const PTS = new Map(); let act = null, gest = null, penOn = false, penUp = 0, inert = 0;
function pageAt(e) { const el = e.target.closest && e.target.closest(".rd-p"); return el && R.pages[+el.dataset.pos]; }
function unit(p, x, y) { const r = p.el.getBoundingClientRect(); return [Math.round(((x - r.left) / r.width) * p.w * 100) / 100, Math.round(((y - r.top) / r.height) * p.h * 100) / 100]; }
const evs = (e) => { const a = e.getCoalescedEvents ? e.getCoalescedEvents() : null; return a && a.length ? a : [e]; };
const perPx = (p) => p.w / p.el.clientWidth; // وحدات الصفحة لكل بكسل شاشة
function down(e) {
  if (!R || !R.ready || e.target.closest(".rd-add, .rd-sb, .rd-te, .rd-fb")) return;
  if (e.pointerType === "touch") {
    if (penOn || performance.now() - penUp < 350) return; // راحة اليد وقت الكتابة بالقلم
    PTS.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { R.sc.setPointerCapture(e.pointerId); } catch {}
    cancelAnimationFrame(inert);
    if (PTS.size === 2) { if (act && act.touch) dropTouch(); return pinchStart(); }
    if (PTS.size > 2) return;
    if (ST.tool !== "hand" && !ST.pen) return begin(e, true); // بدون قلم: إصبع وحد يكتب، وإصبعين يمرّرون ويكبّرون
    return panStart(e);
  }
  if (e.pointerType === "pen") {
    penOn = true;
    if (!ST.pen) { ST.pen = true; saveST(); toast("✏️ القلم يكتب، والإصبع يمرّر ويكبّر"); }
    if (ST.tool === "hand") setTool(ST.last || "fp"); // القلم دايماً يكتب (مثل Notability)
  }
  if (e.pointerType === "mouse" && (e.button !== 0 || ST.tool === "hand")) return;
  begin(e, false);
}
function begin(e, touch) {
  const p = pageAt(e); if (!p || !p.rs) return;
  e.preventDefault(); try { p.el.setPointerCapture(e.pointerId); } catch {}
  const t = ST.tool, [x, y] = unit(p, e.clientX, e.clientY);
  if (t === "text") return textAt(p, x, y);
  if (t === "lasso") return lassoDown(e, p, x, y, touch);
  if (R.sel) clearSel();
  if (t === "er") { act = { er: true, id: e.pointerId, p, before: list(p).slice(), touch }; liveOn(p, false); erase(e); return; }
  const s = { id: DB.newId(), t: "s", k: t, c: ST.col[t], w: ST.w[t], d: [] };
  act = { id: e.pointerId, p, s, touch, t0: performance.now(), hx: x, hy: y, tol: 3 * perPx(p) };
  liveOn(p, t === "hl"); add(e);
}
function liveOn(p, hl) {
  const lv = R.live || (R.live = document.createElement("canvas")); lv.className = "rd-live" + (hl ? " hl" : "");
  lv.width = p.k.width; lv.height = p.k.height; lv.getContext("2d").clearRect(0, 0, lv.width, lv.height); p.el.appendChild(lv); return lv;
}
function liveOff() { if (R && R.live) { R.live.getContext("2d").clearRect(0, 0, R.live.width, R.live.height); R.live.remove(); } }
function add(e) {
  const a = act, s = a.s;
  if (a.snapped) return;
  for (const v of evs(e)) {
    const [x, y] = unit(a.p, v.clientX, v.clientY), pr = e.pointerType === "pen" ? Math.round((v.pressure || 0.5) * 100) / 100 : 0.5;
    if (s.k === "hl" && ST.hlLine && s.d.length >= 3) s.d = [s.d[0], s.d[1], s.d[2], x, y, pr]; // هايلايتر مستقيم
    else s.d.push(x, y, pr);
    if (ST.shapes && s.k !== "hl" && Math.hypot(x - a.hx, y - a.hy) > a.tol) { a.hx = x; a.hy = y; clearTimeout(a.hold); a.hold = setTimeout(() => snap(a), 550); } // ارسم وانطر
  }
  if (!a.raf) a.raf = requestAnimationFrame(() => { a.raf = 0; if (act !== a || !R.live) return; const g = R.live.getContext("2d"); g.clearRect(0, 0, R.live.width, R.live.height); strokeTo(g, s, R.live.width / a.p.w); });
}
function snap(a) {
  if (act !== a || a.snapped || a.s.d.length < 12) return;
  const r = G.recognize(a.s.d); if (!r) return;
  a.s.d = r.d; a.s.shape = r.kind; a.snapped = true;
  try { navigator.vibrate && navigator.vibrate(8); } catch {}
  const g = R.live.getContext("2d"); g.clearRect(0, 0, R.live.width, R.live.height); strokeTo(g, a.s, R.live.width / a.p.w);
}
function erase(e) {
  const a = act, L = list(a.p), r = ST.w.er; let hit = false, last = null;
  for (const v of evs(e)) {
    const [x, y] = unit(a.p, v.clientX, v.clientY); last = [x, y];
    for (let j = L.length - 1; j >= 0; j--) {
      const it = L[j]; if (it.t !== "s" || (ST.erHl && it.k !== "hl")) continue;
      if (ST.erPart) { const parts = G.cut(it, x, y, r); if (!parts) continue; parts.forEach((q) => (q.id = DB.newId())); L.splice(j, 1, ...parts); hit = true; }
      else if (G.touches(it, x, y, r)) { L.splice(j, 1); hit = true; }
    }
  }
  if (hit) { a.hit = true; ink(a.p); }
  if (last && R.live) { // دائرة الممحاة
    const g = R.live.getContext("2d"), k = R.live.width / a.p.w; g.clearRect(0, 0, R.live.width, R.live.height);
    g.lineWidth = 1.5; g.strokeStyle = "rgba(90,90,90,.7)"; g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.arc(last[0] * k, last[1] * k, r * k, 0, 7); g.fill(); g.stroke();
  }
}
function finish() {
  const a = act; act = null; if (!a) return;
  if (a.raf) cancelAnimationFrame(a.raf); clearTimeout(a.hold);
  if (a.er) { liveOff(); if (a.hit) { const after = list(a.p).slice(); R.rec.p[a.p.id] = a.before; commit(a.p, after, a.before); } return; }
  if (a.lasso || a.move || a.scale) return lassoUp(a);
  liveOff(); if (!a.s.d.length) return;
  commit(a.p, [...list(a.p), a.s]);
}
function dropTouch() { // إصبع ثاني نزل: الخط القصير چان بداية تمرير، مو كتابة
  const a = act; if (a.s && (performance.now() - a.t0 < 260 || a.s.d.length < 30)) { act = null; if (a.raf) cancelAnimationFrame(a.raf); clearTimeout(a.hold); liveOff(); }
  else if (a.er && !a.hit) { act = null; liveOff(); } else finish();
}
function move(e) {
  if (!R) return;
  if (e.pointerType === "touch" && PTS.has(e.pointerId)) {
    PTS.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (gest && gest.pinch && PTS.size >= 2) return pinchMove();
    if (gest && gest.id === e.pointerId) return panMove(e);
  }
  if (!act || act.id !== e.pointerId) return;
  e.preventDefault();
  if (act.er) erase(e); else if (act.lasso || act.move || act.scale) lassoMove(e); else add(e);
}
function up(e) {
  if (e.pointerType === "pen") { penOn = false; penUp = performance.now(); }
  if (e.pointerType === "touch") {
    PTS.delete(e.pointerId);
    if (gest && gest.pinch) { if (PTS.size < 2) { gest = null; const [rest] = PTS.keys(); if (rest != null && (ST.tool === "hand" || ST.pen)) { const q = PTS.get(rest); panStart({ pointerId: rest, clientX: q.x, clientY: q.y }); } } }
    else if (gest && gest.id === e.pointerId) panEnd();
  }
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
function pinchStart() {
  const [a, b] = [...PTS.values()], r = R.sc.getBoundingClientRect(), mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
  gest = { pinch: true, d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: R.zoom, cx: (R.sc.scrollLeft + mx - R.pp.offsetLeft) / R.zoom, cy: (R.sc.scrollTop + my - R.pp.offsetTop) / R.zoom };
}
function pinchMove() {
  const [a, b] = [...PTS.values()], r = R.sc.getBoundingClientRect(), g = gest;
  const z = Math.max(1, Math.min(5, (g.z0 * Math.hypot(a.x - b.x, a.y - b.y)) / g.d0)), mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
  if (Math.abs(z - R.zoom) > 0.002) { R.zoom = z; layout(); reRender(); }
  R.sc.scrollLeft = g.cx * R.zoom + R.pp.offsetLeft - mx; R.sc.scrollTop = g.cy * R.zoom + R.pp.offsetTop - my; // نفس النقطة تبقى بين الإصبعين
}

/* ---------- اللاسو: حدد، حرّك، كبّر، لوّن، كرّر، انسخ، احذف ---------- */
function lassoDown(e, p, x, y, touch) {
  if (R.sel && R.sel.p === p) {
    const b = R.sel.b, hs = 22 * perPx(p);
    if (Math.abs(x - b[2]) < hs && Math.abs(y - b[3]) < hs) { act = { scale: true, id: e.pointerId, p, ox: b[0], oy: b[1], d0: Math.max(10, Math.hypot(b[2] - b[0], b[3] - b[1])), touch }; return; }
    if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) { act = { move: true, id: e.pointerId, p, x0: x, y0: y, touch }; return; }
  }
  clearSel();
  act = { lasso: true, id: e.pointerId, p, poly: [[x, y]], touch }; liveOn(p, false);
}
function lassoMove(e) {
  const a = act, [x, y] = unit(a.p, e.clientX, e.clientY);
  if (a.lasso) {
    a.poly.push([x, y]);
    if (!a.raf) a.raf = requestAnimationFrame(() => {
      a.raf = 0; if (act !== a || !R.live) return; const g = R.live.getContext("2d"), k = R.live.width / a.p.w;
      g.clearRect(0, 0, R.live.width, R.live.height); g.setLineDash([6, 5]); g.lineWidth = 1.5; g.strokeStyle = "#2563eb"; g.fillStyle = "rgba(37,99,235,.06)";
      g.beginPath(); a.poly.forEach(([px, py], i) => (i ? g.lineTo(px * k, py * k) : g.moveTo(px * k, py * k))); g.closePath(); g.fill(); g.stroke(); g.setLineDash([]);
    });
    return;
  }
  const sel = R.sel; if (!sel) return;
  const s = a.scale ? Math.max(0.2, Math.min(6, Math.hypot(x - a.ox, y - a.oy) / a.d0)) : 1;
  const fn = a.move ? (it) => G.moved(it, x - a.x0, y - a.y0) : (it) => G.scaled(it, a.ox, a.oy, s);
  a.preview = list(a.p).map((it) => (sel.ids.has(it.id) ? fn(it) : it));
  if (!a.raf) a.raf = requestAnimationFrame(() => { a.raf = 0; if (act !== a) return; ink(a.p, a.preview); texts(a.p, a.preview); selBox(G.boxes(a.preview.filter((it) => sel.ids.has(it.id)))); });
}
function lassoUp(a) {
  if (a.raf) cancelAnimationFrame(a.raf);
  if (a.lasso) {
    liveOff(); if (a.poly.length < 3) return;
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
  if (k === "copy") { CLIP = picked.map((it) => JSON.parse(JSON.stringify(it))); tools(); return toast("انتسخ — بأي صفحة أو ملف اضغط «لصق» 📋"); }
  if (k === "dup") { const cp = picked.map((it) => ({ ...G.moved(it, 14, 14), id: DB.newId() })); commit(p, [...L, ...cp], L.slice()); return select(p, new Set(cp.map((it) => it.id))); }
  if (k === "col") { commit(p, L.map((it) => (sel.ids.has(it.id) && !(it.t === "s" && it.k === "hl") ? { ...it, c } : it)), L.slice()); return select(p, sel.ids); }
}
function paste() {
  if (!CLIP || !CLIP.length || !R.pages[R.cur]) return;
  const p = R.pages[R.cur], L = list(p), same = L.some((it) => CLIP.some((c) => c.id === it.id));
  let cp = CLIP.map((it) => ({ ...G.moved(it, same ? 14 : 0, same ? 14 : 0), id: DB.newId() }));
  const b = G.boxes(cp), dx = Math.min(0, p.w - 4 - b[2]) + Math.max(0, 4 - b[0]), dy = Math.min(0, p.h - 4 - b[3]) + Math.max(0, 4 - b[1]); // يبقى داخل الصفحة
  if (dx || dy) cp = cp.map((it) => ({ ...G.moved(it, dx, dy), id: it.id }));
  setTool("lasso"); commit(p, [...L, ...cp], L.slice()); select(p, new Set(cp.map((it) => it.id)));
}

/* ---------- النص ---------- */
function textAt(p, x, y) {
  const hit = list(p).find((it) => { if (it.t !== "x") return false; const b = G.box(it); return x > b[0] - 4 && x < b[2] + 4 && y > b[1] - 4 && y < b[3] + 4; });
  if (hit) return editText(p, hit);
  const s = ST.w.text, w = Math.max(60, Math.min(p.w * 0.6, p.w - x - 12));
  editText(p, { id: DB.newId(), t: "x", x: Math.max(4, Math.min(x, p.w - 64)), y: Math.max(4, y - s * 0.7), w, s, c: ST.col.text, v: "" }, true);
}
function editText(p, it, isNew = false) {
  clearSel(); $$(".rd-te", R.el).forEach((t) => t.blur());
  texts(p, list(p), it.id);
  const te = document.createElement("textarea"); te.className = "rd-te"; te.dir = "auto"; te.value = it.v || ""; te.rows = 1; te.spellcheck = false;
  te.style.cssText = `left:${(it.x / p.w) * 100}%;top:${(it.y / p.h) * 100}%;--w:${(it.w / p.w) * 100}%;--s:${it.s};color:${it.c}`;
  te.placeholder = "اكتب هنا…"; p.el.appendChild(te);
  const fit = () => { te.style.height = "auto"; te.style.height = te.scrollHeight + "px"; };
  te.oninput = fit; fit();
  try { te.focus({ preventScroll: true }); } catch {} R.focusMe = te;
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

/* ---------- الأدوات والقوائم ---------- */
function setTool(t) {
  if (!R) return;
  if (R.sel && t !== "lasso") clearSel();
  if (t !== "text") $$(".rd-te", R.el).forEach((x) => x.blur());
  ST.tool = t; if (["fp", "pen", "hl"].includes(t)) ST.last = t; saveST(); tools();
}
function tools() {
  if (!R) return; const el = R.el, t = ST.tool;
  $$(".rd-t", el).forEach((b) => b.classList.toggle("on", b.dataset.t === t));
  el.classList.toggle("draw", t !== "hand");
  const cb = $(".rd-cb", el), wb = $(".rd-wb", el), hasCol = ["fp", "pen", "hl", "text"].includes(t), hasW = t in RANGE;
  cb.hidden = !hasCol; wb.hidden = !hasW; $(".rd-sep", el).hidden = !hasCol && !hasW;
  if (hasCol) cb.style.setProperty("--c", ST.col[t]);
  if (hasW) { const [a, b] = RANGE[t]; wb.style.setProperty("--d", Math.round(4 + ((ST.w[t] - a) / (b - a)) * 14) + "px"); }
  $("[data-a=undo]", el).disabled = !R.undo.length; $("[data-a=redo]", el).disabled = !R.redo.length;
  $(".rd-paste", el).hidden = !(CLIP && CLIP.length);
}
function pop(html, bind, anchor) {
  const P = $(".rd-pop", R.el); P.innerHTML = html; P.hidden = false;
  const W = R.el.clientWidth, pw = Math.min(330, W - 16);
  if (anchor) { const r = anchor.getBoundingClientRect(), H = R.el.clientHeight; P.style.left = Math.max(8, Math.min(W - pw - 8, r.left + r.width / 2 - pw / 2)) + "px"; P.style.top = Math.min(r.bottom + 8, Math.max(8, H - P.offsetHeight - 12)) + "px"; }
  else { P.style.left = (W - pw) / 2 + "px"; P.style.top = ""; }
  bind && bind(P);
  if (R.popOff) removeEventListener("pointerdown", R.popOff, true);
  const me = R; setTimeout(() => R === me && addEventListener("pointerdown", (me.popOff = (e) => { if (!P.contains(e.target)) closePop(); }), true), 0);
}
function closePop() { if (!R) return; const P = $(".rd-pop", R.el); P.hidden = true; P.innerHTML = ""; if (R.popOff) removeEventListener("pointerdown", R.popOff, true); R.popOff = null; }
const sw = (c, on) => `<button class="rd-cl ${on ? "on" : ""}" data-c="${c}" style="--c:${c}" aria-label="لون ${c}"></button>`;
function colorPop(anchor) {
  const t = ST.tool, pal = t === "hl" ? PAL.hl : PAL.pen, cur = ST.col[t];
  const rec = (ST.recent || []).filter((c) => !pal.includes(c)).slice(0, 7);
  pop(`<b class="rd-ph">اللون</b><div class="rd-cls">${pal.map((c) => sw(c, c === cur)).join("")}</div>
    ${rec.length ? `<small class="rd-ph">ألوانك</small><div class="rd-cls">${rec.map((c) => sw(c, c === cur)).join("")}</div>` : ""}
    <label class="rd-mi rd-cc"><b>🎨 لون خاص</b><input type="color" value="${cur}"></label>`, (P) => {
    $$("[data-c]", P).forEach((b) => (b.onclick = () => { ST.col[t] = b.dataset.c; saveST(); tools(); closePop(); }));
    const inp = $("input[type=color]", P); inp.oninput = () => { ST.col[t] = inp.value; tools(); };
    inp.onchange = () => { ST.col[t] = inp.value; ST.recent = [inp.value, ...(ST.recent || []).filter((c) => c !== inp.value)].slice(0, 8); saveST(); tools(); closePop(); };
  }, anchor);
}
function widthPop(anchor) {
  const t = ST.tool, [a, b] = RANGE[t];
  pop(`<b class="rd-ph">${t === "er" ? "حجم الممحاة" : t === "text" ? "حجم الخط" : "السُمك"}</b>
    <canvas class="rd-prev" width="600" height="90"></canvas><input class="rd-rng" type="range" min="${a}" max="${b}" step="0.1" value="${ST.w[t]}" aria-label="السُمك">`, (P) => {
    const c = $("canvas", P), r = $("input", P);
    const draw = () => {
      const g = c.getContext("2d"); g.clearRect(0, 0, c.width, c.height); const w = +r.value;
      if (t === "er") { g.strokeStyle = "#999"; g.lineWidth = 2; g.beginPath(); g.arc(300, 45, Math.min(42, w * 2), 0, 7); g.stroke(); return; }
      if (t === "text") { g.fillStyle = ST.col.text; g.font = `${w * 2.6}px ${X.FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("Neutrophil نص", 300, 45); return; }
      const d = []; for (let i = 0; i <= 40; i++) d.push(40 + i * 13, 45 + Math.sin(i / 5) * 18, 0.5);
      if (t === "hl") g.globalAlpha = 0.38; strokeTo(g, { k: t, c: ST.col[t], w, d }, 2); g.globalAlpha = 1;
    };
    r.oninput = () => { ST.w[t] = +r.value; draw(); tools(); }; r.onchange = saveST; draw();
  }, anchor);
}
function toolOpts(t, anchor) {
  const tg = (k, label) => `<label class="rd-tg"><input type="checkbox" data-k="${k}" ${ST[k] ? "checked" : ""}><span>${label}</span></label>`;
  const body = t === "er" ? `<b class="rd-ph">الممحاة</b><div class="rd-seg"><button data-m="0" class="${ST.erPart ? "" : "on"}">تمسح الخط كامل</button><button data-m="1" class="${ST.erPart ? "on" : ""}">تمسح جزء بس</button></div>${tg("erHl", "تمسح الهايلايتر بس (الكتابة تبقى)")}`
    : t === "hl" ? `<b class="rd-ph">الهايلايتر</b>${tg("hlLine", "📏 خط مستقيم")}`
    : t === "fp" || t === "pen" ? `<b class="rd-ph">${NAMES[t]}</b>${tg("shapes", "✨ ارسم وانطر شوية = شكل مضبوط (خط، مربع، مثلث، دائرة)")}`
    : t === "lasso" ? `<p class="rd-ph rd-tip">دوّر على الكتابة حتى تحددها، بعدين اسحبها، أو كبّرها من الزاوية، أو غيّر لونها، أو انسخها لصفحة ثانية.</p>`
    : t === "text" ? `<p class="rd-ph rd-tip">اضغط بأي مكان بالصفحة واكتب. حتى تعدّل نص، اضغط عليه وأداة النص مختارة. حتى تحركه، استخدم اللاسو.</p>` : "";
  if (!body) return;
  pop(body, (P) => {
    $$("[data-k]", P).forEach((x) => (x.onchange = () => { ST[x.dataset.k] = x.checked; saveST(); }));
    $$("[data-m]", P).forEach((x) => (x.onclick = () => { ST.erPart = x.dataset.m === "1"; saveST(); $$("[data-m]", P).forEach((y) => y.classList.toggle("on", y === x)); }));
  }, anchor);
}

/* ---------- الصفحات ---------- */
function addPageMenu(pos, anchor) {
  pop(`<b class="rd-ph">صفحة جديدة ${pos >= R.pages.length ? "بالآخر" : `بعد صفحة ${pos}`}</b><div class="rd-papers">${Object.entries(X.PAPERS).map(([k, n]) => `<button data-p="${k}"><canvas width="66" height="92"></canvas><span>${n}</span></button>`).join("")}</div>`, (P) => {
    $$("[data-p]", P).forEach((b) => { X.paper(b.firstChild.getContext("2d"), b.dataset.p, 595.28, 841.89, 66 / 595.28); b.onclick = () => { closePop(); addPage(pos, b.dataset.p); }; });
  }, anchor);
}
function addPage(pos, t) {
  const prev = R.pages[Math.max(0, Math.min(pos - 1, R.pages.length - 1))], [w, h] = prev ? [prev.w, prev.h] : DB.A4;
  const id = "x" + DB.newId(), xp = { t, w, h }; R.rec.xp[id] = xp; R.rec.order.splice(pos, 0, id);
  R.undo.push({ t: "pg+", id, pos, xp }); R.redo = [];
  rebuild(pos); dirty(); tools(); toast("انضافت صفحة ✓");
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
// صورة صغيرة لصفحة (للصفحات والمكتبة) — me صريح حتى تشتغل حتى بعد السد
async function thumb(me, p, c) {
  const k = c.width / p.w, g = c.getContext("2d");
  if (p.id[0] === "x") X.paper(g, (me.rec.xp[p.id] || {}).t, p.w, p.h, k);
  else { const page = await me.pdf.getPage(+p.id.slice(1) + 1); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); await page.render({ canvasContext: g, viewport: page.getViewport({ scale: k }) }).promise; }
  const L = me.rec.p[p.id] || []; if (!L.length) return;
  const o = document.createElement("canvas"); o.width = c.width; o.height = c.height; drawItems(o.getContext("2d"), L, k, c.width, c.height);
  for (const it of L) if (it.t === "x" && String(it.v || "").trim()) { const tc = X.textCanvas(it, k); o.getContext("2d").drawImage(tc, it.x * k, it.y * k); }
  g.globalCompositeOperation = "multiply"; g.drawImage(o, 0, 0); g.globalCompositeOperation = "source-over";
}
function pagesPanel() {
  closePop(); if ($(".rd-pgs", R.el)) return;
  const me = R, P = document.createElement("div"); P.className = "rd-pgs";
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  P.innerHTML = `<header><b>الصفحات (${me.pages.length})</b>${Object.keys(me.rec.bm).some((id) => me.rec.order.includes(id)) ? `<button class="rd-chip" data-f="bm">★ الإشارات بس</button>` : ""}<button class="rd-i" data-a="cl" aria-label="سد">${svg("x")}</button></header>
    <div class="rd-grid">${me.pages.map((p, i) => `<div class="rd-th ${i === me.cur ? "on" : ""}" data-pos="${i}"><button class="rd-tp" data-go="${i}" aria-label="صفحة ${i + 1}"><canvas width="${Math.round(108 * dpr)}" height="${Math.round((108 * dpr * p.h) / p.w)}"></canvas></button><b>${i + 1}${me.rec.bm[p.id] ? " ★" : ""}${p.id[0] === "x" ? ` <small>${X.PAPERS[(me.rec.xp[p.id] || {}).t] || ""}</small>` : ""}</b><button class="rd-tm" data-m="${i}" aria-label="خيارات الصفحة ${i + 1}">${svg("more")}</button></div>`).join("")}</div>
    <button class="btn block rd-addb" data-add>➕ صفحة جديدة بالآخر</button>`;
  me.el.appendChild(P);
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting || e.target.dataset.done) return; e.target.dataset.done = 1; thumb(me, me.pages[+e.target.closest(".rd-th").dataset.pos], e.target).catch(() => {}); }), { root: $(".rd-grid", P), rootMargin: "200px" });
  $$("canvas", P).forEach((c) => io.observe(c));
  const shut = () => { io.disconnect(); P.remove(); };
  me.pgShut = shut;
  $("[data-a=cl]", P).onclick = shut;
  $("[data-add]", P).onclick = (e) => { shut(); addPageMenu(me.pages.length); };
  const f = $("[data-f]", P); if (f) f.onclick = () => { f.classList.toggle("on"); $$(".rd-th", P).forEach((t) => (t.hidden = f.classList.contains("on") && !me.rec.bm[me.pages[+t.dataset.pos].id])); };
  $$("[data-go]", P).forEach((b) => (b.onclick = () => { shut(); go(+b.dataset.go); }));
  const cur = $(".rd-th.on", P); if (cur) setTimeout(() => cur.scrollIntoView({ block: "center" }), 0);
  $$("[data-m]", P).forEach((b) => (b.onclick = () => {
    const i = +b.dataset.m, id = me.rec.order[i], has = (me.rec.p[id] || []).length;
    pop(`<b class="rd-ph">صفحة ${i + 1}</b><button class="rd-mi" data-x="add"><b>➕ صفحة بعدها</b></button><button class="rd-mi" data-x="bm"><b>${me.rec.bm[id] ? "☆ شيل الإشارة" : "★ إشارة"}</b></button>
      <div class="rd-row"><button class="rd-mi" data-x="up" ${i ? "" : "disabled"}><b>⬆️ قدّمها</b></button><button class="rd-mi" data-x="dn" ${i < me.pages.length - 1 ? "" : "disabled"}><b>⬇️ أخّرها</b></button></div>
      <button class="rd-mi sub" data-x="del"><b>🗑 احذف الصفحة</b><small>${has ? "عليها كتابة — " : ""}تكدر ترجعها بالتراجع ↶</small></button>`, (Q) => {
      $$("[data-x]", Q).forEach((x) => (x.onclick = () => { const k = x.dataset.x; closePop(); shut(); if (k === "add") addPageMenu(i + 1); if (k === "bm") toggleBm(i); if (k === "del") delPage(i); if (k === "up") movePage(i, i - 1); if (k === "dn") movePage(i, i + 1); }));
    }, b);
  }));
}

/* ---------- البحث بنص الملزمة ---------- */
const NORM = { "أ": "ا", "إ": "ا", "آ": "ا", "ة": "ه", "ى": "ي" };
const norm = (s) => s.toLowerCase().replace(/[أإآةى]/g, (c) => NORM[c]).replace(/[\u064B-\u0652\u0640]/g, "").replace(/\s+/g, " "); // بدون حركات وتطويل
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
    if (me.hits.length && me.hi < 0) hit(0); // أول نتيجة تطلع فوراً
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
  $$("[data-a=pages],[data-a=undo],[data-a=redo],[data-a=more],[data-a=find]", el).forEach((b) => (b.hidden = on));
  if (on) { const i = $(".rd-sx input", el); i.value = ""; $(".rd-sx small", el).textContent = ""; setTimeout(() => i.focus(), 50); }
  else { R.findT = null; R.hits = []; $$(".rd-hit", el).forEach((x) => x.remove()); }
}

/* ---------- الشير والتصدير ---------- */
const fname = (t) => String(t || "ملزمة").replace(/[\\/:*?"<>|#%]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) + ".pdf";
const changed = () => R.rec.order.some((id, i) => id[0] === "x" || id !== "p" + i) || R.rec.order.some((id) => (R.rec.p[id] || []).length) || (R.pdf && R.rec.order.length !== R.pdf.numPages);
async function exportBytes(withInk) {
  const base = R.src.kind === "notebook" ? null : (await cached(R.src.key)) || (await R.src.load(() => {}));
  if (!withInk) return base;
  const me = R; return X.exportPdf(base, me.rec, (id) => sizeOf(me, id));
}
export function download(file) {
  const u = URL.createObjectURL(file), a = document.createElement("a"); a.href = u; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}
// الشير (واتساب، Files، Notability…) — وإذا المتصفح ما يدعم: تنزيل
export async function shareFile(file, again) {
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: file.name.replace(/\.pdf$/, "") }); return; }
    catch (e) { if (e && e.name === "AbortError") return; if (!(e && e.name === "NotAllowedError")) { download(file); return; } }
    if (again) return again(() => navigator.share({ files: [file] }).catch((e) => e && e.name !== "AbortError" && download(file))); // انتهت مهلة الضغطة: زر جديد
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
function moreMenu(anchor) {
  const nb = R.src.kind === "notebook", any = changed(), id = R.rec.order[R.cur];
  pop(`${any || nb ? `<button class="rd-mi" data-x="ink"><b>📤 ${nb ? "شارك الدفتر (PDF)" : "شارك ويا كتابتي (PDF)"}</b><small>الكتابة تبقى تتعدّل بأي برنامج PDF</small></button>` : ""}
    ${nb ? "" : `<button class="rd-mi" data-x="org"><b>📄 شارك الملزمة${any ? " بدون كتابة" : ""}</b><small>واتساب، Files، Notability…</small></button>`}
    <button class="rd-mi" data-x="add"><b>➕ صفحة بعد هاي</b><small>فارغة، مسطّرة، مربعات، نقاط</small></button>
    <button class="rd-mi" data-x="bm"><b>${R.rec.bm[id] ? "☆ شيل الإشارة من هالصفحة" : "★ إشارة على هالصفحة"}</b></button>
    <button class="rd-mi" data-x="lib"><b>📚 مكتبتي</b><small>كل الملازم والدفاتر اللي بتلفونك</small></button>
    ${R.src.kind === "handout" ? `<button class="rd-mi sub" data-x="rm"><b>🗑 شيل نسخة الملزمة من التلفون</b><small>كتابتك تبقى، والملزمة تنزل مرة ثانية لما تفتحها</small></button>` : ""}`, (P) => {
    $$("[data-x]", P).forEach((x) => (x.onclick = async () => {
      const k = x.dataset.x; closePop();
      if (k === "ink") return doShare(true);
      if (k === "org") return doShare(false);
      if (k === "add") return addPageMenu(R.cur + 1, anchor);
      if (k === "bm") return toggleBm(R.cur);
      if (k === "lib") return openLibrary();
      if (k === "rm") { await DB.remove(R.src.key, false); return toast("انشالت من التلفون ✓"); }
    }));
  }, anchor);
}

/* ---------- الربط والسد ---------- */
function bindUI() {
  const el = R.el, me = R;
  $$(".rd-t", el).forEach((b) => (b.onclick = () => { if (ST.tool === b.dataset.t && b.dataset.t !== "hand") return toolOpts(b.dataset.t, b); setTool(b.dataset.t); }));
  $("[data-a=x]", el).onclick = () => back(me.closeFn);
  $("[data-a=undo]", el).onclick = () => undo(false);
  $("[data-a=redo]", el).onclick = () => undo(true);
  $("[data-a=more]", el).onclick = (e) => moreMenu(e.currentTarget);
  $("[data-a=pages]", el).onclick = () => me.ready && pagesPanel();
  $("[data-a=col]", el).onclick = (e) => colorPop(e.currentTarget);
  $("[data-a=w]", el).onclick = (e) => widthPop(e.currentTarget);
  $("[data-a=paste]", el).onclick = paste;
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
    const goTo = () => { const n = Math.max(1, Math.min(me.pages.length, +$("input", P).value || 1)); closePop(); go(n - 1); };
    $("[data-go]", P).onclick = goTo; $("input", P).onkeydown = (ev) => ev.key === "Enter" && goTo(); setTimeout(() => $("input", P).select(), 50);
  }, e.currentTarget);
  const sc = me.sc; // كل اللمس عدنا (touch-action: none) — القلم يكتب والإصبع يمرّر ويكبّر بدون ما المتصفح يتدخل
  sc.addEventListener("pointerdown", down); sc.addEventListener("pointermove", move);
  sc.addEventListener("pointerup", up); sc.addEventListener("pointercancel", up);
  sc.addEventListener("contextmenu", (e) => e.preventDefault());
  sc.addEventListener("scroll", () => { if (!me.st) me.st = requestAnimationFrame(() => { me.st = 0; if (R === me) onScroll(); }); }, { passive: true });
  sc.addEventListener("wheel", (e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); const r = sc.getBoundingClientRect(); setZoom(me.zoom * Math.exp(-e.deltaY / 300), e.clientX - r.left, e.clientY - r.top); } }, { passive: false });
  el.addEventListener("gesturestart", (e) => e.preventDefault()); // سفاري: لا يكبّر الصفحة كلها
  me.key = (e) => {
    if (R !== me || (e.target.matches && e.target.matches("input, textarea"))) return;
    const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (e.key === "Escape") { if (!$(".rd-pop", el).hidden) return closePop(); if (me.sel) return clearSel(); if ($(".rd-pgs", el)) return me.pgShut(); if (!$(".rd-sx", el).hidden) return searchMode(false); return back(me.closeFn); }
    if (mod && k === "z") { e.preventDefault(); undo(e.shiftKey); }
    else if (mod && k === "y") { e.preventDefault(); undo(true); }
    else if (mod && k === "c" && me.sel) { e.preventDefault(); selAct("copy"); }
    else if (mod && k === "v" && CLIP) { e.preventDefault(); paste(); }
    else if (mod && k === "f" && f) { e.preventDefault(); searchMode(true); }
    else if ((e.key === "Delete" || e.key === "Backspace") && me.sel) { e.preventDefault(); selAct("del"); }
  };
  addEventListener("keydown", me.key);
  me.vis2 = () => document.visibilityState === "hidden" && save(me);
  document.addEventListener("visibilitychange", me.vis2); addEventListener("pagehide", me.vis2);
  me.rs = () => { if (R !== me || !me.pages.length) return; const keep = me.sc.scrollTop / Math.max(1, me.sc.scrollHeight); layout(); me.sc.scrollTop = keep * me.sc.scrollHeight; me.pages.forEach((p) => (p.rs = 0)); me.vis.forEach((i) => render(me.pages[i])); };
  addEventListener("resize", (me.rsT = () => { clearTimeout(me.rt); me.rt = setTimeout(me.rs, 200); }));
  tools();
}
async function cover(me) { // صورة صغيرة للمكتبة + عدد الصفحات
  try {
    const p = me.pages[0]; if (!p || !me.ready) return;
    const c = document.createElement("canvas"); c.width = 160; c.height = Math.round((160 * p.h) / p.w);
    await thumb(me, p, c);
    await DB.setMeta(me.src.key, { th: c.toDataURL("image/jpeg", 0.72), pages: me.pages.length, ink: Object.values(me.rec.p).reduce((n, L) => n + (L ? L.length : 0), 0) });
  } catch (e) { console.warn("cover", e); }
}
function close(popped = false, me = R, swapping = false) {
  if (!me || me.closing) return; me.closing = true;
  $$(".rd-te", me.el).forEach((t) => t.blur());
  if (me.pgShut) me.pgShut();
  clearTimeout(saveT); saveT = 0;
  if (me.ready) { const keep = new Set(me.rec.order); for (const id of Object.keys(me.rec.p)) if (!keep.has(id)) delete me.rec.p[id]; for (const id of Object.keys(me.rec.xp)) if (!keep.has(id)) delete me.rec.xp[id]; for (const id of Object.keys(me.rec.bm)) if (!keep.has(id)) delete me.rec.bm[id]; }
  const done = save(me).then(() => cover(me));
  if (me.io) me.io.disconnect();
  clearTimeout(me.zt); clearTimeout(me.rt);
  removeEventListener("keydown", me.key); removeEventListener("resize", me.rsT); document.removeEventListener("visibilitychange", me.vis2); removeEventListener("pagehide", me.vis2);
  if (me.popOff) removeEventListener("pointerdown", me.popOff, true);
  cancelAnimationFrame(inert); PTS.clear(); act = null; gest = null;
  me.el.remove(); if (R === me) R = null;
  done.finally(() => { me.pages.forEach((p) => { p.c.width = p.c.height = 0; p.k.width = p.k.height = 0; }); if (me.task) me.task.destroy().catch(() => {}); dispatchEvent(new CustomEvent("ink:closed", { detail: me.src.key })); });
  if (!popped && !swapping) dropOverlay(me.closeFn);
  if (!swapping && !STACK.length && !document.querySelector("#sheet-root.open")) document.body.classList.remove("locked");
}
function hint() {
  if (LSg("mucom50.ink.hint")) return; LSs("mucom50.ink.hint", "1");
  setTimeout(() => R && toast(ST.pen ? "✏️ اكتب بالقلم، والإصبع يمرّر ويكبّر. اضغط الأداة مرتين لخياراتها" : "🖊️ اختار قلم واكتب — وإصبعين يمرّرون ويكبّرون. اضغط الأداة مرتين لخياراتها"), 700);
}
