// 📖 قارئ الملازم داخل المنصة + أقلام مثل Notability (قلم، هايلايتر، ممحاة، تراجع) — وكلشي بتلفون الطالب:
//  • الملزمة تنزل مرة وحدة من Google Drive مباشرة (مو من Firebase) وتنحفظ بالتلفون (IndexedDB) — بعدها تنفتح بدون نت.
//  • الكتابة تنحفظ بالتلفون بس. ولا شي ينكتب على Firebase.
//  • الشير: PDF الأصلي، أو PDF ويا الكتابة (تعليقات Ink حقيقية — تنفتح وتنعدّل بأي برنامج PDF، حتى Notability).
//  • Apple Pencil: أول ما يكتب، الإصبع يصير للتمرير والتكبير بس، وراحة اليد ما تخربط.
//  • «دفتري»: صفحات مسطّرة لكل محاضرة بنفس الأقلام.
import { isStaff } from "./state.js";
import { esc, toast } from "./ui.js";
import { firebaseConfig } from "./config.js";

const PDFJS = new URL("../vendor/pdfjs/pdf.min.mjs", import.meta.url).href;
const WORKER = new URL("../vendor/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
const CMAPS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/cmaps/";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const LSg = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const LSs = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
let LIB = null;
const lib = () => LIB || (LIB = import(PDFJS).then((m) => { m.GlobalWorkerOptions.workerSrc = WORKER; return m; }).catch((e) => { LIB = null; throw e; }));

/* ---------- التخزين بالتلفون (IndexedDB) ---------- */
let DBP = null;
const db = () => DBP || (DBP = new Promise((res, rej) => {
  const r = indexedDB.open("mucom50-reader", 1);
  r.onupgradeneeded = () => { r.result.createObjectStore("pdf"); r.result.createObjectStore("ink"); };
  r.onsuccess = () => res(r.result); r.onerror = () => { DBP = null; rej(r.error); };
}));
const tx = async (st, mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(st, mode), q = fn(t.objectStore(st)); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); };
const get = (st, k) => tx(st, "readonly", (s) => s.get(k));
const put = (st, k, v) => tx(st, "readwrite", (s) => s.put(v, k));
const del = (st, k) => tx(st, "readwrite", (s) => s.delete(k));
let askedPersist = false;
const persist = () => { if (askedPersist) return; askedPersist = true; try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch {} };
// للـ«دراستي» أو الإعدادات: شنو محفوظ بالتلفون، والمسح
export async function localList() {
  const out = [];
  await tx("pdf", "readonly", (s) => { const q = s.openCursor(); q.onsuccess = () => { const c = q.result; if (!c) return; out.push({ key: c.key, title: c.value.t || "", size: c.value.n || 0, at: c.value.at || 0 }); c.continue(); }; return q; });
  return out;
}
export const localRemove = (key) => del("pdf", key);

/* ---------- تنزيل الملزمة: من Drive للتلفون مباشرة ---------- */
const DRV = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([\w-]{20,})/;
export const driveId = (u) => (String(u || "").match(DRV) || [])[1] || "";
// رابط Drive لملف (مو فولدر) وتسميته مو PPT/Word ← ينفتح بالقارئ
export const readable = (url, label = "") => !!driveId(url) && !/ppt|power|word|docx?|excel|xls/i.test(String(label));
const isPdf = (b) => { const h = String.fromCharCode(...b.subarray(0, Math.min(b.length, 1024))); return h.includes("%PDF-"); };
async function viaKey(fid, onP) {
  const r = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fid)}?alt=media&key=${encodeURIComponent(firebaseConfig.apiKey)}`);
  if (!r.ok) {
    let m = ""; try { m = ((await r.json()).error || {}).message || ""; } catch {}
    const e = new Error(m || "http " + r.status); e.status = r.status; e.blocked = /blocked|API key|not been used|disabled/i.test(m); throw e;
  }
  const total = +r.headers.get("Content-Length") || 0;
  if (!r.body || !total) return new Uint8Array(await r.arrayBuffer());
  const rd = r.body.getReader(), parts = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onP(Math.min(1, got / total)); }
  const out = new Uint8Array(got); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
async function handoutBytes(key, fid, title, onP) {
  const c = await get("pdf", key).catch(() => null);
  if (c && c.b) return new Uint8Array(await c.b.arrayBuffer());
  let bytes = null, err = null;
  try { bytes = await viaKey(fid, onP); } catch (e) { err = e; }
  if (!bytes && isStaff()) { // الكادر: ربط Drive مالتهم (إذا موجود) يكفي
    try { const up = await import("./upload.js"); if (up.driveReady()) bytes = new Uint8Array(await (await up.driveFetch(fid)).arrayBuffer()); } catch {}
  }
  if (!bytes) throw err || new Error("dl");
  if (!isPdf(bytes)) throw Object.assign(new Error("notpdf"), { notpdf: true });
  await keep(key, bytes, title);
  return bytes;
}
const keep = (key, bytes, title) => put("pdf", key, { b: new Blob([bytes], { type: "application/pdf" }), n: bytes.length, t: String(title || "").slice(0, 140), at: Date.now() }).then(persist).catch((e) => console.warn("keep", e));

/* ---------- «دفتري»: PDF صفحات A4 مسطّرة (نكتبه بإيدنا — بدون مكتبة) ---------- */
function blankPdf(n) {
  const W = 595.28, H = 841.89;
  let c = "0.80 0.85 0.91 RG 0.6 w\n";
  for (let y = H - 96; y > 48; y -= 26) c += `48 ${y.toFixed(2)} m ${(W - 40).toFixed(2)} ${y.toFixed(2)} l S\n`;
  c += `0.93 0.64 0.64 RG 0.8 w 80 40 m 80 ${(H - 56).toFixed(2)} l S\n`;
  const obj = ["<< /Type /Catalog /Pages 2 0 R >>", "", `<< /Length ${c.length} >>\nstream\n${c}endstream`];
  const kids = [];
  for (let i = 0; i < n; i++) { kids.push(`${4 + i} 0 R`); obj.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Contents 3 0 R /Resources << >> >>`); }
  obj[1] = `<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${n} >>`;
  let s = "%PDF-1.4\n%MUCOM50\n"; const off = [];
  obj.forEach((o, i) => { off.push(s.length); s += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = s.length;
  s += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n` + off.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  s += `trailer\n<< /Size ${obj.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  return new TextEncoder().encode(s);
}

/* ---------- الأقلام ---------- */
const PAL = { pen: ["#111827", "#1d4ed8", "#dc2626", "#15803d"], hl: ["#facc15", "#4ade80", "#f472b6", "#60a5fa"] };
const SIZE = { pen: [1, 1.8, 3.2], hl: [8, 13, 20], er: [6, 11, 18] };
const ICON = {
  hand: '<path d="M18 11V6a2 2 0 0 0-4 0v4"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.3l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/>',
  pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  hl: '<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>',
  er: '<path d="m7 21-4.3-4.3a2.4 2.4 0 0 1 0-3.4l9.6-9.6a2.4 2.4 0 0 1 3.4 0l5.6 5.6a2.4 2.4 0 0 1 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>',
  undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>',
  redo: '<path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 15-6.7L21 13"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'
};
const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const TOOL_NAME = { hand: "قراءة وتمرير", pen: "قلم", hl: "هايلايتر", er: "ممحاة" };
const ST = { tool: "hand", c: { pen: 0, hl: 0 }, s: { pen: 1, hl: 1, er: 1 }, pen: LSg("mucom50.rd.pen") === "1" };
try { Object.assign(ST, JSON.parse(LSg("mucom50.rd.st") || "{}"), { tool: "hand", pen: LSg("mucom50.rd.pen") === "1" }); } catch {}
const saveST = () => LSs("mucom50.rd.st", JSON.stringify({ c: ST.c, s: ST.s }));

function strokeTo(g, s, k) { // k = بكسل لكل وحدة صفحة
  const d = s.d, n = d.length / 3; if (!n) return;
  g.strokeStyle = s.c; g.lineCap = "round"; g.lineJoin = "round";
  if (n === 1) { g.fillStyle = s.c; g.beginPath(); g.arc(d[0] * k, d[1] * k, (s.w * k) / 2, 0, 7); g.fill(); return; }
  if (s.k === "hl") { // عرض ثابت
    g.lineWidth = s.w * k; g.beginPath(); g.moveTo(d[0] * k, d[1] * k);
    for (let i = 1; i < n - 1; i++) g.quadraticCurveTo(d[i * 3] * k, d[i * 3 + 1] * k, ((d[i * 3] + d[i * 3 + 3]) / 2) * k, ((d[i * 3 + 1] + d[i * 3 + 4]) / 2) * k);
    g.lineTo(d[(n - 1) * 3] * k, d[(n - 1) * 3 + 1] * k); g.stroke(); return;
  }
  // القلم: العرض يتغيّر ويا ضغط القلم (الإصبع والماوس = 0.5 ← نفس العرض)
  let x0 = d[0], y0 = d[1];
  for (let i = 1; i < n; i++) {
    const cx = d[i * 3], cy = d[i * 3 + 1], last = i === n - 1;
    const nx = last ? cx : (cx + d[i * 3 + 3]) / 2, ny = last ? cy : (cy + d[i * 3 + 4]) / 2;
    g.lineWidth = Math.max(0.6, s.w * k * (0.55 + 0.9 * Math.min(1, d[i * 3 + 2] || 0.5)));
    g.beginPath(); g.moveTo(x0 * k, y0 * k); g.quadraticCurveTo(cx * k, cy * k, nx * k, ny * k); g.stroke();
    x0 = nx; y0 = ny;
  }
}
const BB = new WeakMap();
function bbox(s) {
  let b = BB.get(s); if (b) return b;
  b = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < s.d.length; i += 3) { b[0] = Math.min(b[0], s.d[i]); b[1] = Math.min(b[1], s.d[i + 1]); b[2] = Math.max(b[2], s.d[i]); b[3] = Math.max(b[3], s.d[i + 1]); }
  BB.set(s, b); return b;
}
function hits(s, x, y, r) {
  const rr = r + s.w / 2, b = bbox(s);
  if (x < b[0] - rr || x > b[2] + rr || y < b[1] - rr || y > b[3] + rr) return false;
  const d = s.d;
  if (d.length === 3) return Math.hypot(x - d[0], y - d[1]) <= rr;
  for (let i = 0; i + 3 < d.length; i += 3) {
    const ax = d[i], ay = d[i + 1], bx = d[i + 3], by = d[i + 4], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
    const t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)) : 0;
    if (Math.hypot(x - (ax + t * dx), y - (ay + t * dy)) <= rr) return true;
  }
  return false;
}

/* ---------- القارئ ---------- */
let R = null;
addEventListener("popstate", () => { if (R && !R.closing) { R.popped = true; close(); window.__navHandled = true; } });

// من صفحة المحاضرة: ملف Drive
export function openHandout(l, url, label = "", ctx = {}) {
  const fid = driveId(url); if (!fid) { window.open(url, "_blank", "noopener"); return; }
  const key = "d:" + fid, title = l.title || label || "الملزمة";
  return open({ key, title, sub: [ctx.subjName, label].filter(Boolean).join(" · "), url, file: title,
    load: (onP) => handoutBytes(key, fid, title, onP) });
}
// «دفتري»: صفحات كتابة لكل محاضرة (بالتلفون بس)
export function openNotebook(l, ctx = {}) {
  const key = "nb:" + l.id, title = l.title || "دفتري";
  return open({ key, title: "✍️ " + title, sub: ["دفتري", ctx.subjName].filter(Boolean).join(" · "), file: "دفتري — " + title, notebook: true,
    load: async () => blankPdf(Math.max(1, (R && R.ink.np) || 2)) });
}
// أي PDF من التلفون
export function openFile(file, meta = {}) {
  const key = meta.key || `f:${file.name}:${file.size}`, title = meta.title || file.name.replace(/\.pdf$/i, "");
  return open({ key, title, sub: meta.sub || "من تلفونك", file: title, load: async () => { const b = new Uint8Array(await file.arrayBuffer()); if (!isPdf(b)) throw Object.assign(new Error("notpdf"), { notpdf: true }); await keep(key, b, title); return b; } });
}

async function open(src) {
  if (R) close(true);
  const el = document.createElement("div"); el.className = "rdr"; // «rdr» مو «rd»: «rd» محجوزة لشارة «📖 النص كامل» بالتبليغات el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "قارئ الملزمة");
  el.innerHTML = `<header class="rd-top"><button class="rd-i" data-a="x" aria-label="سد">${svg("x")}</button>
      <div class="rd-tt"><b dir="auto">${esc(src.title)}</b><small dir="auto">${esc(src.sub || "")}</small></div>
      <button class="rd-i" data-a="undo" aria-label="تراجع" disabled>${svg("undo")}</button><button class="rd-i" data-a="redo" aria-label="إعادة" disabled>${svg("redo")}</button>
      <button class="rd-i" data-a="share" aria-label="شارك" disabled>${svg("share")}</button></header>
    <div class="rd-tools">${["hand", "pen", "hl", "er"].map((t) => `<button class="rd-t" data-t="${t}" aria-label="${TOOL_NAME[t]}" title="${TOOL_NAME[t]}">${svg(t)}</button>`).join("")}
      <span class="rd-sep"></span><span class="rd-cs"></span><span class="rd-sep"></span><span class="rd-ws"></span></div>
    <div class="rd-sc"><div class="rd-pp"></div></div>
    <button class="rd-pg" hidden></button>
    <div class="rd-msg"><div class="rd-load"><i></i><span>⏳ دا أفتح الملزمة…</span></div></div>
    <div class="rd-pop" hidden></div>`;
  document.body.appendChild(el); document.body.classList.add("locked");
  window.__rdOpen = true;
  try { history.pushState({ rd: 1 }, ""); } catch {}
  R = { src, el, sc: $(".rd-sc", el), pp: $(".rd-pp", el), pages: [], zoom: 1, undo: [], redo: [], ink: { v: 1, p: {} }, cur: 0, vis: new Set() };
  bindUI();
  const rec = await get("ink", src.key).catch(() => null);
  if (R && R.src === src && rec && rec.p) R.ink = rec;
  await load(src);
}

async function load(src, keepScroll = false) {
  const me = R; if (!me || me.src !== src) return;
  let bytes;
  try { bytes = await src.load((p) => { const i = $(".rd-load i", me.el); if (i) i.style.width = Math.round(p * 100) + "%"; }); }
  catch (e) { console.warn("reader", e); if (R === me) fallback(e); return; }
  if (R !== me) return;
  try {
    const pdfjs = await lib();
    if (me.task) me.task.destroy().catch(() => {});
    me.task = pdfjs.getDocument({ data: bytes.slice(0), cMapUrl: CMAPS, cMapPacked: true, isEvalSupported: false });
    me.pdf = await me.task.promise;
    const sizes = await Promise.all(Array.from({ length: me.pdf.numPages }, (_, i) => me.pdf.getPage(i + 1).then((p) => { const v = p.getViewport({ scale: 1 }); return [v.width, v.height]; })));
    if (R !== me) return;
    const old = me.pages; me.pages = [];
    me.pp.innerHTML = "";
    sizes.forEach(([w, h], i) => {
      const pe = document.createElement("div"); pe.className = "rd-p"; pe.dataset.i = i;
      pe.innerHTML = `<canvas class="rd-c"></canvas><canvas class="rd-k"></canvas>`;
      me.pp.appendChild(pe);
      me.pages.push({ i, w, h, el: pe, c: pe.firstChild, k: pe.lastChild, rs: 0 });
    });
    if (src.notebook) { const a = document.createElement("button"); a.className = "rd-add"; a.textContent = "➕ صفحة جديدة"; a.onclick = addPage; me.pp.appendChild(a); }
    $(".rd-msg", me.el).innerHTML = ""; $("[data-a=share]", me.el).disabled = false;
    layout(); observe();
    const pg = $(".rd-pg", me.el); pg.hidden = false;
    if (keepScroll) { me.sc.scrollTop = keepScroll; } else if (me.ink.last && me.pages[me.ink.last]) me.sc.scrollTop = me.pages[me.ink.last].el.offsetTop - 8 * me.zoom;
    onScroll();
    void old;
    hint();
  } catch (e) { console.error(e); if (R === me) fallback(e); }
}

function fallback(e) {
  const s = R.src, m = $(".rd-msg", R.el);
  const why = e.notpdf ? "هذا الملف مو PDF — افتحه بدرايف." : e.status === 404 ? "الملف مو موجود بدرايف (يمكن انحذف أو تبدّل)." : e.blocked ? "التنزيل داخل المنصة دا يتفعّل من الإدارة." : e.status ? "Drive ما سمح هسه — جرّب بعد شوية." : "تأكد من النت وجرّب مرة ثانية.";
  m.innerHTML = `<div class="rd-fb"><b>📄 ما كدرت أفتح الملزمة هنا</b><p>${why}</p>
    ${s.url ? `<a class="btn primary block" href="${esc(s.url)}" target="_blank" rel="noopener">افتحها بدرايف ↗</a>` : ""}
    ${s.notebook ? "" : `<label class="btn block">📎 عندك الملف بتلفونك؟ اختاره وينفتح هنا ويا الأقلام<input type="file" accept="application/pdf,.pdf" hidden></label>`}
    ${!e.notpdf ? `<button class="btn ghost block" data-retry>جرّب مرة ثانية</button>` : ""}
    ${e.blocked && isStaff() ? `<p class="fine">للإدارة (مرة وحدة): Google Cloud ← APIs &amp; Services ← Credentials ← مفتاح المتصفح (Browser key) ← API restrictions ← ضيف «Google Drive API» واحفظ.</p>` : ""}</div>`;
  const f = $("input[type=file]", m);
  if (f) f.onchange = async () => {
    const file = f.files[0]; if (!file) return;
    const b = new Uint8Array(await file.arrayBuffer());
    if (!isPdf(b)) return toast("هذا الملف مو PDF", "err");
    await keep(s.key, b, s.title);
    m.innerHTML = `<div class="rd-load"><i></i><span>⏳ دا أفتحها…</span></div>`;
    const ns = { ...s, load: async () => b }; R.src = ns; load(ns); // المرة الجاية تنفتح من التلفون مباشرة
  };
  const rt = $("[data-retry]", m);
  if (rt) rt.onclick = () => { m.innerHTML = `<div class="rd-load"><i></i><span>⏳ دا أفتح الملزمة…</span></div>`; load(s); };
}

/* ---------- الترتيب والتكبير ---------- */
function layout() {
  const vw = R.sc.clientWidth; R.base = Math.max(240, Math.min(vw - 16, 920));
  const z = R.zoom, W = R.base * z;
  R.pp.style.width = W + 16 * z + "px"; R.pp.style.padding = `${8 * z}px ${8 * z}px 96px`;
  for (const p of R.pages) { p.el.style.width = W + "px"; p.el.style.height = (W * p.h) / p.w + "px"; p.el.style.marginBottom = 10 * z + "px"; }
}
function setZoom(z, sx, sy) {
  z = Math.max(1, Math.min(4, z));
  if (sx == null) { sx = R.sc.clientWidth / 2; sy = R.sc.clientHeight / 2; }
  const p = { x: (R.sc.scrollLeft + sx - R.pp.offsetLeft) / R.zoom, y: (R.sc.scrollTop + sy - R.pp.offsetTop) / R.zoom };
  if (Math.abs(z - R.zoom) < 0.002) return;
  R.zoom = z; layout();
  R.sc.scrollLeft = p.x * z + R.pp.offsetLeft - sx; R.sc.scrollTop = p.y * z + R.pp.offsetTop - sy;
  clearTimeout(R.zt); R.zt = setTimeout(() => R && R.vis.forEach((i) => render(R.pages[i])), 220);
}
function observe() {
  R.io && R.io.disconnect();
  R.io = new IntersectionObserver((es) => {
    for (const e of es) {
      const p = R.pages[+e.target.dataset.i]; if (!p) continue;
      if (e.isIntersecting) { R.vis.add(p.i); render(p); } else { R.vis.delete(p.i); unrender(p); }
    }
  }, { root: R.sc, rootMargin: "120% 0px" });
  R.pages.forEach((p) => R.io.observe(p.el));
}
async function render(p) {
  if (!R || !R.pdf) return;
  const css = p.el.clientWidth, dpr = Math.min(window.devicePixelRatio || 1, 2);
  const px = Math.min(Math.round(css * dpr), R.zoom > 1.2 ? 2600 : 1700), sc = px / p.w;
  if (p.rs && Math.abs(p.rs - sc) / sc < 0.04) return;
  if (p.task) { try { p.task.cancel(); } catch {} }
  const me = R, page = await me.pdf.getPage(p.i + 1); if (R !== me) return;
  const vp = page.getViewport({ scale: sc }), c = document.createElement("canvas");
  c.width = Math.round(vp.width); c.height = Math.round(vp.height);
  const g = c.getContext("2d", { alpha: false }); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
  p.task = page.render({ canvasContext: g, viewport: vp });
  try { await p.task.promise; } catch (e) { if (!/cancel/i.test(String(e && e.name))) console.warn(e); return; } finally { p.task = null; }
  if (R !== me || !R.vis.has(p.i)) { c.width = c.height = 0; return; }
  c.className = "rd-c"; p.el.replaceChild(c, p.c); p.c.width = p.c.height = 0; p.c = c; p.rs = sc;
  p.k.width = c.width; p.k.height = c.height; ink(p);
}
function unrender(p) {
  if (p.task) { try { p.task.cancel(); } catch {} p.task = null; }
  if (!p.rs) return;
  p.c.width = p.c.height = 0; p.k.width = p.k.height = 0; p.rs = 0; // نرجّع ذاكرة الآيباد
}
let OFF = null;
function ink(p) {
  const c = p.k; if (!c.width) return;
  const g = c.getContext("2d"), k = c.width / p.w, L = R.ink.p[p.i] || [];
  g.clearRect(0, 0, c.width, c.height);
  const hl = L.filter((s) => s.k === "hl");
  if (hl.length) { // الهايلايتر: طبقة وحدة شفافة (ما يغمق لما يتكرر على نفس المكان)
    OFF = OFF || document.createElement("canvas"); OFF.width = c.width; OFF.height = c.height;
    const o = OFF.getContext("2d"); o.clearRect(0, 0, c.width, c.height); hl.forEach((s) => strokeTo(o, s, k));
    g.globalAlpha = 0.38; g.drawImage(OFF, 0, 0); g.globalAlpha = 1;
  }
  L.forEach((s) => s.k !== "hl" && strokeTo(g, s, k));
}
function onScroll() {
  if (!R || !R.pages.length) return;
  const mid = R.sc.scrollTop + R.sc.clientHeight * 0.4; let i = 0;
  for (let lo = 0, hi = R.pages.length - 1; lo <= hi;) { const m = (lo + hi) >> 1; if (R.pages[m].el.offsetTop <= mid) { i = m; lo = m + 1; } else hi = m - 1; }
  if (i !== R.cur || !$(".rd-pg", R.el).textContent) { R.cur = i; $(".rd-pg", R.el).textContent = `${i + 1} / ${R.pages.length}`; dirty(true); }
}

/* ---------- الكتابة واللمس ---------- */
const PTS = new Map(); // الأصابع الموجودة على الشاشة
let act = null, gest = null, penOn = false, penUp = 0, inert = 0;
function pageAt(e) { const el = e.target.closest && e.target.closest(".rd-p"); return el && R.pages[+el.dataset.i]; }
function unit(p, x, y) { const r = p.el.getBoundingClientRect(); return [Math.round(((x - r.left) / r.width) * p.w * 100) / 100, Math.round(((y - r.top) / r.height) * p.h * 100) / 100]; }
function down(e) {
  if (!R || !R.pdf) return;
  if (e.target.closest(".rd-add")) return;
  if (e.pointerType === "touch") {
    if (penOn || performance.now() - penUp < 350) return; // راحة اليد وقت الكتابة بالقلم
    PTS.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { R.sc.setPointerCapture(e.pointerId); } catch {} // التمرير يكمل حتى لو الإصبع طلع برا الصفحة
    cancelAnimationFrame(inert);
    if (PTS.size === 2) { if (act && act.touch) dropTouchStroke(); return pinchStart(); }
    if (PTS.size > 2) return;
    if (ST.tool !== "hand" && !ST.pen) return begin(e, true); // بدون قلم: إصبع وحد يكتب، وإصبعين يمرّرون
    return panStart(e);
  }
  if (e.pointerType === "pen") {
    penOn = true;
    if (!ST.pen) { ST.pen = true; LSs("mucom50.rd.pen", "1"); toast("✏️ القلم يكتب، والإصبع يمرّر ويكبّر"); }
    if (ST.tool === "hand") setTool("pen"); // القلم دايماً يكتب (مثل Notability)
  }
  if (e.pointerType === "mouse" && (e.button !== 0 || ST.tool === "hand")) return;
  begin(e, false);
}
function begin(e, touch) {
  const p = pageAt(e); if (!p || !p.rs) return;
  e.preventDefault(); try { p.el.setPointerCapture(e.pointerId); } catch {}
  if (ST.tool === "er") { act = { er: true, id: e.pointerId, p, gone: [] }; erase(e); return; }
  const k = ST.tool, s = { k, c: PAL[k][ST.c[k]] || PAL[k][0], w: SIZE[k][ST.s[k]] || SIZE[k][1], d: [] };
  act = { id: e.pointerId, p, s, touch, t0: performance.now() };
  const lv = R.live || (R.live = document.createElement("canvas")); lv.className = "rd-live" + (k === "hl" ? " hl" : "");
  lv.width = p.k.width; lv.height = p.k.height; p.el.appendChild(lv);
  add(e);
}
function add(e) {
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : null, list = evs && evs.length ? evs : [e];
  for (const v of list) { const [x, y] = unit(act.p, v.clientX, v.clientY); act.s.d.push(x, y, e.pointerType === "pen" ? Math.round((v.pressure || 0.5) * 100) / 100 : 0.5); }
  if (!act.raf) act.raf = requestAnimationFrame(() => { if (!act || !act.s) return; act.raf = 0; const g = R.live.getContext("2d"); g.clearRect(0, 0, R.live.width, R.live.height); strokeTo(g, act.s, R.live.width / act.p.w); });
}
function erase(e) {
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : null, list = evs && evs.length ? evs : [e];
  const L = R.ink.p[act.p.i] || [], r = SIZE.er[ST.s.er] || 11; let hit = false;
  for (const v of list) { const [x, y] = unit(act.p, v.clientX, v.clientY); for (let j = L.length - 1; j >= 0; j--) if (hits(L[j], x, y, r)) { act.gone.push(L[j]); L.splice(j, 1); hit = true; } }
  if (hit) ink(act.p);
}
function finish() {
  const a = act; act = null; if (!a) return;
  if (a.raf) cancelAnimationFrame(a.raf);
  if (a.er) { if (a.gone.length) { R.undo.push({ t: "er", i: a.p.i, ss: a.gone }); R.redo = []; dirty(); } return tools(); }
  if (R.live) { R.live.getContext("2d").clearRect(0, 0, R.live.width, R.live.height); R.live.remove(); }
  if (!a.s.d.length) return;
  (R.ink.p[a.p.i] = R.ink.p[a.p.i] || []).push(a.s);
  R.undo.push({ t: "add", i: a.p.i, s: a.s }); R.redo = [];
  ink(a.p); dirty(); tools();
}
function dropTouchStroke() { // إصبع ثاني نزل: الخط القصير كان بداية تمرير، مو كتابة
  const a = act; if (a.s && (performance.now() - a.t0 < 260 || a.s.d.length < 30)) { act = null; if (a.raf) cancelAnimationFrame(a.raf); if (R.live) R.live.remove(); } else finish();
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
  if (act.er) erase(e); else add(e);
}
function up(e) {
  if (e.pointerType === "pen") { penOn = false; penUp = performance.now(); }
  if (e.pointerType === "touch") {
    PTS.delete(e.pointerId);
    if (gest && gest.pinch) { if (PTS.size < 2) { gest = null; const [rest] = PTS.keys(); if (rest != null && (ST.tool === "hand" || ST.pen)) { const q = PTS.get(rest); panStart({ pointerId: rest, clientX: q.x, clientY: q.y }); } } }
    else if (gest && gest.id === e.pointerId) panEnd();
  }
  if (act && act.id === e.pointerId) finish();
}
function panStart(e) { gest = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: R.sc.scrollLeft, sy: R.sc.scrollTop, vx: 0, vy: 0, t: performance.now(), lx: e.clientX, ly: e.clientY }; }
function panMove(e) {
  const g = gest, now = performance.now(), dt = Math.max(8, now - g.t);
  R.sc.scrollLeft = g.sx - (e.clientX - g.x); R.sc.scrollTop = g.sy - (e.clientY - g.y);
  g.vx = 0.8 * ((g.lx - e.clientX) / dt) + 0.2 * g.vx; g.vy = 0.8 * ((g.ly - e.clientY) / dt) + 0.2 * g.vy; g.lx = e.clientX; g.ly = e.clientY; g.t = now;
}
function panEnd() { // زخم بسيط مثل التمرير العادي
  let { vx, vy } = gest; gest = null;
  const sp = Math.hypot(vx, vy); if (sp < 0.05) return;
  if (sp > 3.5) { vx *= 3.5 / sp; vy *= 3.5 / sp; } // سقف للسرعة
  let last = performance.now();
  const step = (t) => { const dt = Math.min(32, t - last); last = t; R.sc.scrollLeft += vx * dt; R.sc.scrollTop += vy * dt; vx *= Math.pow(0.94, dt / 16); vy *= Math.pow(0.94, dt / 16); if (Math.hypot(vx, vy) > 0.02 && R) inert = requestAnimationFrame(step); };
  inert = requestAnimationFrame(step);
}
function pinchStart() {
  const [a, b] = [...PTS.values()], r = R.sc.getBoundingClientRect(), mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
  gest = { pinch: true, d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: R.zoom, cx: (R.sc.scrollLeft + mx - R.pp.offsetLeft) / R.zoom, cy: (R.sc.scrollTop + my - R.pp.offsetTop) / R.zoom };
}
function pinchMove() {
  const [a, b] = [...PTS.values()], r = R.sc.getBoundingClientRect(), g = gest;
  const z = Math.max(1, Math.min(4, (g.z0 * Math.hypot(a.x - b.x, a.y - b.y)) / g.d0)), mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
  if (Math.abs(z - R.zoom) > 0.002) { R.zoom = z; layout(); clearTimeout(R.zt); R.zt = setTimeout(() => R && R.vis.forEach((i) => render(R.pages[i])), 220); }
  R.sc.scrollLeft = g.cx * R.zoom + R.pp.offsetLeft - mx; R.sc.scrollTop = g.cy * R.zoom + R.pp.offsetTop - my; // نفس النقطة تبقى بين الإصبعين
}

/* ---------- الأدوات ---------- */
function setTool(t) { ST.tool = t; tools(); }
function tools() {
  if (!R) return;
  const el = R.el, t = ST.tool;
  $$(".rd-t", el).forEach((b) => b.classList.toggle("on", b.dataset.t === t));
  el.classList.toggle("draw", t !== "hand");
  const cs = $(".rd-cs", el), ws = $(".rd-ws", el);
  cs.innerHTML = t === "pen" || t === "hl" ? PAL[t].map((c, i) => `<button class="rd-cl ${ST.c[t] === i ? "on" : ""}" data-c="${i}" style="--c:${c}" aria-label="لون"></button>`).join("") : "";
  ws.innerHTML = t === "hand" ? "" : SIZE[t].map((w, i) => `<button class="rd-w ${ST.s[t] === i ? "on" : ""}" data-w="${i}" aria-label="حجم"><i style="--d:${[5, 9, 14][i]}px"></i></button>`).join("");
  $$(".rd-sep", el).forEach((s) => (s.hidden = t === "hand"));
  $$("[data-c]", cs).forEach((b) => (b.onclick = () => { ST.c[t] = +b.dataset.c; saveST(); tools(); }));
  $$("[data-w]", ws).forEach((b) => (b.onclick = () => { ST.s[t] = +b.dataset.w; saveST(); tools(); }));
  $("[data-a=undo]", el).disabled = !R.undo.length; $("[data-a=redo]", el).disabled = !R.redo.length;
}
function undo(redo = false) {
  const from = redo ? R.redo : R.undo, to = redo ? R.undo : R.redo, a = from.pop(); if (!a) return;
  const L = (R.ink.p[a.i] = R.ink.p[a.i] || []);
  const removeIt = (a.t === "add") !== redo; // تراجع عن إضافة = شيل، وإعادة مسح = شيل
  const list = a.t === "add" ? [a.s] : a.ss;
  if (removeIt) list.forEach((s) => { const j = L.indexOf(s); if (j >= 0) L.splice(j, 1); }); else L.push(...list);
  to.push(a); const p = R.pages[a.i]; if (p) ink(p); dirty(); tools();
  if (p && !R.vis.has(a.i)) R.sc.scrollTop = p.el.offsetTop - 8 * R.zoom;
}
let saveT = 0, saveDue = 0;
function dirty(posOnly = false) { // الكتابة تنحفظ بعد 0.6 ث، ومكان القراءة بعد 1.5 ث (التمرير ما يأخّر حفظ الكتابة)
  if (!R) return; const me = R, at = performance.now() + (posOnly ? 1500 : 600);
  if (saveT && saveDue <= at) return;
  clearTimeout(saveT); saveDue = at; saveT = setTimeout(() => { saveT = 0; save(me); }, at - performance.now());
}
function save(me = R) {
  if (!me) return Promise.resolve();
  me.ink.last = me.cur; me.ink.at = Date.now();
  if (Object.values(me.ink.p).some((L) => L && L.length)) homeTip();
  return put("ink", me.src.key, me.ink).then(persist).catch((e) => console.warn("ink save", e));
}
// آيفون/آيباد بسفاري (مو مثبّتة): سفاري يمسح بيانات المواقع اللي ما تنفتح 7 أيام — فننبّه مرة وحدة
function homeTip() {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const installed = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone;
  if (!ios || installed || LSg("mucom50.rd.home")) return; LSs("mucom50.rd.home", "1");
  setTimeout(() => toast("📌 حتى كتابتك ما تنمسح: ضيف المنصة للشاشة الرئيسية (مشاركة ← إضافة إلى الشاشة الرئيسية)"), 400);
}
async function addPage() {
  R.ink.np = Math.max(R.pages.length, R.ink.np || 2) + 1; await save();
  const keep = R.sc.scrollTop; await load(R.src, keep || 1);
  const last = R.pages[R.pages.length - 1]; if (last) R.sc.scrollTo({ top: last.el.offsetTop - 8 * R.zoom, behavior: "smooth" });
}

/* ---------- الشير والتصدير ---------- */
const fname = (t) => String(t || "ملزمة").replace(/[\\/:*?"<>|#%]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) + ".pdf";
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
async function sourceBytes() {
  if (R.src.notebook) return blankPdf(Math.max(1, R.pages.length));
  const c = await get("pdf", R.src.key).catch(() => null);
  if (c && c.b) return new Uint8Array(await c.b.arrayBuffer());
  return R.src.load(() => {});
}
// الكتابة ← تعليقات Ink حقيقية فوق الـ PDF الأصلي (النص والجودة نفسها، والحجم تقريباً نفسه)
async function withInk() {
  const pdfjs = await lib(), task = pdfjs.getDocument({ data: await sourceBytes(), isEvalSupported: false }), doc = await task.promise;
  try {
    let n = 0;
    for (const [pi, L] of Object.entries(R.ink.p)) {
      if (!L || !L.length || +pi >= doc.numPages) continue;
      const vp = (await doc.getPage(+pi + 1)).getViewport({ scale: 1 }), groups = new Map();
      for (const s of L) { const g = s.k + s.c + s.w; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(s); }
      for (const list of groups.values()) {
        const s0 = list[0], lines = [], points = []; let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
        for (const s of list) {
          const ln = [NaN, NaN, NaN, NaN], pt = [];
          for (let j = 0; j < s.d.length; j += 3) {
            const [x, y] = vp.convertToPdfPoint(s.d[j], s.d[j + 1]);
            if (j) ln.push(NaN, NaN, NaN, NaN);
            ln.push(x, y); pt.push(x, y); x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x); y2 = Math.max(y2, y);
          }
          lines.push(ln); points.push(pt);
        }
        const m = s0.w;
        doc.annotationStorage.setValue(`pdfjs_internal_editor_${n++}`, { annotationType: 15, pageIndex: +pi, color: rgb(s0.c), thickness: s0.w, opacity: s0.k === "hl" ? 0.38 : 1,
          paths: { lines, points }, rect: [x1 - m, y1 - m, x2 + m, y2 + m], rotation: 0, user: "MUCOM 50" });
      }
    }
    return await doc.saveDocument();
  } finally { task.destroy().catch(() => {}); }
}
function hand(file) { // تنزيل عادي (كمبيوتر، أو متصفح ما يدعم الشير)
  const u = URL.createObjectURL(file), a = document.createElement("a"); a.href = u; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}
async function shareFile(file) {
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: file.name.replace(/\.pdf$/, "") }); return; }
    catch (e) { if (e && e.name === "AbortError") return; if (!(e && e.name === "NotAllowedError")) { hand(file); return; } }
    return pop(`<p class="rd-ph">الملف جاهز ✓</p><button class="btn primary block" data-now>📤 شارك هسه</button>`, (P) => ($("[data-now]", P).onclick = () => { closePop(); navigator.share({ files: [file] }).catch(() => hand(file)); }));
  }
  hand(file);
}
function pop(html, bind) {
  const P = $(".rd-pop", R.el); P.innerHTML = html; P.hidden = false; bind && bind(P);
  setTimeout(() => R && addEventListener("pointerdown", R.popOff = (e) => { if (!P.contains(e.target)) closePop(); }, true), 0);
}
function closePop() { if (!R) return; const P = $(".rd-pop", R.el); P.hidden = true; if (R.popOff) removeEventListener("pointerdown", R.popOff, true); R.popOff = null; }
function shareMenu() {
  const any = Object.values(R.ink.p).some((L) => L && L.length), nb = R.src.notebook, saved = !nb && R.src.key.startsWith("d:");
  pop(`${any ? `<button class="rd-mi" data-x="ink"><b>✍️ ${nb ? "شارك الدفتر" : "شارك ويا كتابتي"}</b><small>PDF — الكتابة تبقى تتعدّل بأي برنامج PDF</small></button>` : ""}
    ${nb ? (any ? "" : `<p class="rd-ph">اكتب شي أول بالدفتر.</p>`) : `<button class="rd-mi" data-x="org"><b>📄 شارك الملزمة${any ? " بدون كتابة" : ""}</b><small>للواتساب، Files، Notability…</small></button>`}
    ${nb ? `<button class="rd-mi" data-x="add"><b>➕ صفحة جديدة</b></button>` : ""}
    ${saved ? `<button class="rd-mi sub" data-x="rm"><b>🗑 شيل نسخة الملزمة من التلفون</b><small>كتابتك تبقى — والملزمة تنزل مرة ثانية لما تفتحها</small></button>` : ""}`, (P) => {
    $$("[data-x]", P).forEach((b) => (b.onclick = async () => {
      const x = b.dataset.x; closePop();
      if (x === "add") return addPage();
      if (x === "rm") { await del("pdf", R.src.key).catch(() => {}); return toast("انشالت من التلفون ✓"); }
      const busy = $("[data-a=share]", R.el); busy.disabled = true; busy.classList.add("busy");
      try {
        const bytes = x === "ink" ? await withInk() : await sourceBytes();
        await shareFile(new File([bytes], fname(x === "ink" ? `${R.src.file} — كتابتي` : R.src.file), { type: "application/pdf" }));
      } catch (e) { console.error(e); toast("ما كدرت أجهّز الملف — جرّب مرة ثانية", "err"); }
      finally { if (R) { busy.disabled = false; busy.classList.remove("busy"); } }
    }));
  });
}

/* ---------- الربط والسد ---------- */
function bindUI() {
  const el = R.el;
  $$(".rd-t", el).forEach((b) => (b.onclick = () => setTool(b.dataset.t)));
  $("[data-a=x]", el).onclick = () => { if (history.state && history.state.rd) history.back(); else close(); };
  $("[data-a=undo]", el).onclick = () => undo(false);
  $("[data-a=redo]", el).onclick = () => undo(true);
  $("[data-a=share]", el).onclick = shareMenu;
  $(".rd-pg", el).onclick = () => pop(`<label class="rd-ph">روح لصفحة<input type="number" min="1" max="${R.pages.length}" value="${R.cur + 1}" inputmode="numeric"></label><button class="btn primary block" data-go>روح</button>`, (P) => {
    const go = () => { const n = Math.max(1, Math.min(R.pages.length, +$("input", P).value || 1)); closePop(); R.sc.scrollTop = R.pages[n - 1].el.offsetTop - 8 * R.zoom; };
    $("[data-go]", P).onclick = go; $("input", P).onkeydown = (e) => e.key === "Enter" && go(); setTimeout(() => $("input", P).select(), 50);
  });
  const sc = R.sc; // كل اللمس عدنا (touch-action: none) — حتى القلم يكتب والإصبع يمرّر ويكبّر بدون ما المتصفح يتدخل
  sc.addEventListener("pointerdown", down); sc.addEventListener("pointermove", move);
  sc.addEventListener("pointerup", up); sc.addEventListener("pointercancel", up);
  R.sc.addEventListener("scroll", () => { if (!R.st) R.st = requestAnimationFrame(() => { R.st = 0; onScroll(); }); }, { passive: true });
  R.sc.addEventListener("wheel", (e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); const r = R.sc.getBoundingClientRect(); setZoom(R.zoom * Math.exp(-e.deltaY / 300), e.clientX - r.left, e.clientY - r.top); } }, { passive: false });
  el.addEventListener("gesturestart", (e) => e.preventDefault()); // سفاري: لا يكبّر الصفحة كلها
  R.key = (e) => {
    if (e.key === "Escape") { if (!$(".rd-pop", el).hidden) return closePop(); $("[data-a=x]", el).click(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(e.shiftKey); }
  };
  addEventListener("keydown", R.key);
  R.vis2 = () => document.visibilityState === "hidden" && save();
  document.addEventListener("visibilitychange", R.vis2);
  R.rs = () => { if (!R || !R.pages.length) return; const keep = R.sc.scrollTop / Math.max(1, R.sc.scrollHeight); layout(); R.sc.scrollTop = keep * R.sc.scrollHeight; R.pages.forEach((p) => (p.rs = 0)); R.vis.forEach((i) => render(R.pages[i])); };
  addEventListener("resize", R.rsT = () => { clearTimeout(R.rt); R.rt = setTimeout(R.rs, 200); });
  tools();
}
function close(silent = false) {
  const me = R; if (!me) return; me.closing = true;
  clearTimeout(saveT); saveT = 0; save(me);
  if (me.io) me.io.disconnect();
  if (me.task) me.task.destroy().catch(() => {});
  me.pages.forEach((p) => { p.c.width = p.c.height = 0; p.k.width = p.k.height = 0; });
  removeEventListener("keydown", me.key); removeEventListener("resize", me.rsT); document.removeEventListener("visibilitychange", me.vis2);
  if (me.popOff) removeEventListener("pointerdown", me.popOff, true);
  cancelAnimationFrame(inert); PTS.clear(); act = null; gest = null;
  me.el.remove(); R = null; window.__rdOpen = false;
  if (!document.querySelector("#sheet-root.open")) document.body.classList.remove("locked");
  if (!silent && !me.popped && history.state && history.state.rd) try { history.back(); } catch {}
}
function hint() {
  if (LSg("mucom50.rd.hint")) return; LSs("mucom50.rd.hint", "1");
  setTimeout(() => R && toast(ST.pen ? "✏️ اكتب بالقلم، والإصبع يمرّر ويكبّر" : "🖊️ اختار القلم وتكدر تكتب على الملزمة — وإصبعين يمرّرون ويكبّرون"), 700);
}
