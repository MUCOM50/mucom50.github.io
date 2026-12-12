// 📄 «دفتري» ويا الـ PDF: تحميل pdf.js، أوراق الصفحات المضافة (فارغة/مسطّرة/مربعات/نقاط)، تنزيل الملزمة من Drive،
//    والتصدير: نفس الـ PDF الأصلي + الصفحات المضافة بمكانها + الكتابة كتعليقات Ink حقيقية + النصوص كصور (حتى العربي يطلع صح)
import { firebaseConfig } from "./config.js";

const PDFJS = new URL("../vendor/pdfjs/pdf.min.mjs", import.meta.url).href;
const WORKER = new URL("../vendor/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
export const CMAPS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/cmaps/";
let LIB = null;
export const lib = () => LIB || (LIB = import(PDFJS).then((m) => { m.GlobalWorkerOptions.workerSrc = WORKER; return m; }).catch((e) => { LIB = null; throw e; }));
export const open = async (bytes) => { const m = await lib(), task = m.getDocument({ data: bytes.slice(0), cMapUrl: CMAPS, cMapPacked: true, isEvalSupported: false }); return { task, doc: await task.promise }; };
export const isPdf = (b) => String.fromCharCode(...b.subarray(0, Math.min(b.length, 1024))).includes("%PDF-");

/* ---------- أوراق الصفحات ---------- */
export const PAPERS = { blank: "فارغة", lined: "مسطّرة", grid: "مربعات", dots: "نقاط", cornell: "Cornell" };
// Cornell: عمود الكلمات المفتاحية (يسار)، الملاحظات (يمين، مسطّرة)، والخلاصة (تحت)
const CORNELL = (w, h) => ({ top: 92, cue: Math.round(w * 0.3), sum: Math.round(h * 0.8) });
export function paper(g, t, w, h, k) { // نرسم الورقة على canvas (k = بكسل لكل وحدة)
  g.fillStyle = "#fff"; g.fillRect(0, 0, w * k, h * k);
  if (t === "lined") {
    g.strokeStyle = "rgba(170,190,215,.9)"; g.lineWidth = Math.max(1, 0.6 * k); g.beginPath();
    for (let y = 96; y < h - 40; y += 26) { g.moveTo(48 * k, y * k); g.lineTo((w - 40) * k, y * k); }
    g.stroke(); g.strokeStyle = "rgba(225,140,140,.85)"; g.beginPath(); g.moveTo(80 * k, 40 * k); g.lineTo(80 * k, (h - 56) * k); g.stroke();
  } else if (t === "grid") {
    g.strokeStyle = "rgba(180,198,220,.7)"; g.lineWidth = Math.max(1, 0.45 * k); g.beginPath();
    for (let x = 20; x <= w - 20; x += 20) { g.moveTo(x * k, 20 * k); g.lineTo(x * k, (h - 20) * k); }
    for (let y = 20; y <= h - 20; y += 20) { g.moveTo(20 * k, y * k); g.lineTo((w - 20) * k, y * k); }
    g.stroke();
  } else if (t === "dots") {
    g.fillStyle = "rgba(150,165,185,.9)"; const r = Math.max(0.8, 0.9 * k);
    for (let x = 20; x <= w - 20; x += 20) for (let y = 20; y <= h - 20; y += 20) { g.beginPath(); g.arc(x * k, y * k, r, 0, 7); g.fill(); }
  } else if (t === "cornell") {
    const C = CORNELL(w, h); g.lineWidth = Math.max(1, 0.6 * k); g.strokeStyle = "rgba(170,190,215,.85)"; g.beginPath();
    for (let y = C.top + 26; y < C.sum - 6; y += 26) { g.moveTo((C.cue + 8) * k, y * k); g.lineTo((w - 36) * k, y * k); }
    g.stroke(); g.lineWidth = Math.max(1.2, 1 * k); g.strokeStyle = "rgba(140,106,46,.55)"; g.beginPath();
    g.moveTo(36 * k, C.top * k); g.lineTo((w - 36) * k, C.top * k); g.moveTo(C.cue * k, C.top * k); g.lineTo(C.cue * k, C.sum * k); g.moveTo(36 * k, C.sum * k); g.lineTo((w - 36) * k, C.sum * k); g.stroke();
  }
}
function paperOps(t, w, h) { // نفس الورقة بأوامر PDF (الأصل تحت-يسار)
  const f = (v) => v.toFixed(2); let s = "";
  if (t === "lined") {
    s += "0.67 0.75 0.84 RG 0.6 w\n";
    for (let y = 96; y < h - 40; y += 26) s += `48 ${f(h - y)} m ${f(w - 40)} ${f(h - y)} l S\n`;
    s += `0.88 0.55 0.55 RG 0.8 w 80 ${f(h - 40)} m 80 56 l S\n`;
  } else if (t === "grid") {
    s += "0.71 0.78 0.86 RG 0.45 w\n";
    for (let x = 20; x <= w - 20; x += 20) s += `${f(x)} 20 m ${f(x)} ${f(h - 20)} l S\n`;
    for (let y = 20; y <= h - 20; y += 20) s += `20 ${f(h - y)} m ${f(w - 20)} ${f(h - y)} l S\n`;
  } else if (t === "dots") {
    s += "0.59 0.65 0.73 RG 1.8 w 1 J\n";
    for (let x = 20; x <= w - 20; x += 20) for (let y = 20; y <= h - 20; y += 20) s += `${f(x)} ${f(h - y)} m ${f(x)} ${f(h - y)} l S\n`;
  } else if (t === "cornell") {
    const C = CORNELL(w, h); s += "0.67 0.75 0.84 RG 0.6 w\n";
    for (let y = C.top + 26; y < C.sum - 6; y += 26) s += `${f(C.cue + 8)} ${f(h - y)} m ${f(w - 36)} ${f(h - y)} l S\n`;
    s += `0.70 0.58 0.38 RG 1 w 36 ${f(h - C.top)} m ${f(w - 36)} ${f(h - C.top)} l S ${f(C.cue)} ${f(h - C.top)} m ${f(C.cue)} ${f(h - C.sum)} l S 36 ${f(h - C.sum)} m ${f(w - 36)} ${f(h - C.sum)} l S\n`;
  }
  return s;
}
// PDF صفحاته أوراق (نكتبه بإيدنا — بدون مكتبة): pages = [{t, w, h}]
export function papersPdf(pages) {
  const obj = ["<< /Type /Catalog /Pages 2 0 R >>", ""], streams = new Map(), kids = [];
  const stream = (t, w, h) => { const k = `${t}|${w}|${h}`; if (!streams.has(k)) { const c = paperOps(t, w, h); obj.push(`<< /Length ${c.length} >>\nstream\n${c}endstream`); streams.set(k, obj.length); } return streams.get(k); };
  for (const p of pages) { const sid = stream(p.t || "blank", p.w, p.h); obj.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p.w} ${p.h}] /Contents ${sid} 0 R /Resources << >> >>`); kids.push(`${obj.length} 0 R`); }
  obj[1] = `<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${kids.length} >>`;
  let s = "%PDF-1.4\n%MUCOM50\n"; const off = [];
  obj.forEach((o, i) => { off.push(s.length); s += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = s.length;
  s += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n` + off.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  s += `trailer\n<< /Size ${obj.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  return new TextEncoder().encode(s);
}

/* ---------- تنزيل الملزمة من Drive للتلفون مباشرة (مو من Firebase) ---------- */
export async function drive(fid, onP = () => {}) {
  const r = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fid)}?alt=media&key=${encodeURIComponent(firebaseConfig.apiKey)}`);
  if (!r.ok) {
    let m = ""; try { m = ((await r.json()).error || {}).message || ""; } catch {}
    throw Object.assign(new Error(m || "http " + r.status), { status: r.status, blocked: /blocked|API key|not been used|disabled/i.test(m) });
  }
  const total = +r.headers.get("Content-Length") || 0;
  if (!r.body || !total) return new Uint8Array(await r.arrayBuffer());
  const rd = r.body.getReader(), parts = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onP(Math.min(1, got / total)); }
  const out = new Uint8Array(got); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

/* ---------- النص كصورة (للتصدير) ---------- */
export const FONT = 'system-ui, -apple-system, "Segoe UI", Tahoma, "Noto Naskh Arabic", sans-serif';
const RTL = /[֐-ࣿ]/;
// نفس لف الأسطر اللي بالصفحة (pre-wrap): كلمة كلمة، والكلمة الطويلة حرف حرف
export function wrap(g, text, maxW) {
  const out = [];
  for (const para of String(text || "").split("\n")) {
    let line = "";
    for (const w of para.split(/(\s+)/)) {
      if (!w) continue;
      const t = line + w;
      if (!line || g.measureText(t).width <= maxW) { line = t; continue; }
      if (/^\s+$/.test(w)) { out.push(line); line = ""; continue; }
      out.push(line.replace(/\s+$/, "")); line = w;
      while (g.measureText(line).width > maxW && line.length > 1) { let n = line.length - 1; while (n > 1 && g.measureText(line.slice(0, n)).width > maxW) n--; out.push(line.slice(0, n)); line = line.slice(n); }
    }
    out.push(line);
  }
  return out;
}
export function textCanvas(it, k = 3) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), lh = it.s * 1.35, font = `${it.s * k}px ${FONT}`;
  g.font = font; const lines = wrap(g, it.v, it.w * k);
  const h = Math.max(it.h || 0, lh * lines.length);
  c.width = Math.max(1, Math.ceil(it.w * k)); c.height = Math.max(1, Math.ceil(h * k)); c.h = h;
  if (it.bg) { g.fillStyle = it.bg; g.fillRect(0, 0, c.width, c.height); } // 📌 ملاحظة «🧒 الشرح المبسّط» بخلفيتها
  g.font = font; g.fillStyle = it.c; g.textBaseline = "middle"; // الحجم انمسح لما تغيّر المقاس
  lines.forEach((ln, i) => { const r = RTL.test(ln); g.direction = r ? "rtl" : "ltr"; g.textAlign = r ? "right" : "left"; g.fillText(ln, r ? c.width - 1 : 1, (i + 0.5) * lh * k); });
  return c;
}

/* ---------- التصدير ---------- */
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const stampRect = (vp, x, y, w, h) => { const [x1, y1] = vp.convertToPdfPoint(x, y + h), [x2, y2] = vp.convertToPdfPoint(x + w, y); return [Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)]; };
async function annotate(doc, ids, idxOf, rec, seq, opt = {}) {
  let n = 0;
  for (const id of ids) {
    const L = rec.p[id]; if (!L || !L.length) continue;
    const pi = idxOf(id), vp = (await doc.getPage(pi + 1)).getViewport({ scale: 1 }), groups = new Map();
    for (const it of L) {
      if (it.t === "tp") continue; // شريط الإخفاء للمراجعة بس — ما يطلع بالملف
      if (it.t === "im") { // الصورة ← Stamp
        const bitmap = opt.img ? await opt.img(it.src).catch(() => null) : null; if (!bitmap) continue;
        doc.annotationStorage.setValue(`pdfjs_internal_editor_${seq.n++}`, { annotationType: 13, pageIndex: pi, rect: stampRect(vp, it.x, it.y, it.w, it.h), rotation: 0, bitmap, bitmapId: `mucom_${seq.n}`, isSvg: false, structTreeParentId: null });
        n++; continue;
      }
      if (it.t === "x") { // النص ← صورة
        if (!String(it.v || "").trim() || typeof createImageBitmap !== "function") continue;
        const tc = textCanvas(it), bitmap = await createImageBitmap(tc);
        doc.annotationStorage.setValue(`pdfjs_internal_editor_${seq.n++}`, { annotationType: 13, pageIndex: pi, rect: stampRect(vp, it.x, it.y, it.w, tc.h), rotation: 0, bitmap, bitmapId: `mucom_${seq.n}`, isSvg: false, structTreeParentId: null });
        n++; continue;
      }
      const g = `${it.k}|${it.c}|${it.w}`; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(it);
    }
    for (const list of groups.values()) {
      const s0 = list[0], lines = [], points = []; let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
      for (const s of list) {
        const ln = [NaN, NaN, NaN, NaN], pt = [];
        for (let j = 0; j < s.d.length; j += 3) {
          const [x, y] = vp.convertToPdfPoint(s.d[j], s.d[j + 1]);
          if (j) ln.push(NaN, NaN, NaN, NaN);
          ln.push(x, y); pt.push(x, y); x1 = Math.min(x1, x); y1 = Math.min(y1, y); x2 = Math.max(x2, x); y2 = Math.max(y2, y);
        }
        if (s.d.length === 3) { ln.push(NaN, NaN, NaN, NaN, ln[4] + 0.01, ln[5]); pt.push(pt[0] + 0.01, pt[1]); } // نقطة وحدة
        lines.push(ln); points.push(pt);
      }
      const m = s0.w;
      doc.annotationStorage.setValue(`pdfjs_internal_editor_${seq.n++}`, { annotationType: 15, pageIndex: pi, color: rgb(s0.c), thickness: s0.w, opacity: s0.k === "hl" ? 0.38 : 1,
        paths: { lines, points }, rect: [x1 - m, y1 - m, x2 + m, y2 + m], rotation: 0, user: "MUCOM 50" });
      n++;
    }
  }
  return n;
}
// base: بايتات الملزمة (أو null للدفتر) · rec: سجل الكتابة · size(id) ← [w, h] للصفحات المضافة · opt.img(src) ← ImageBitmap للصور
export async function exportPdf(base, rec, size, opt = {}) {
  const order = rec.order, xs = order.filter((id) => id[0] === "x"), ps = order.filter((id) => id[0] === "p"), seq = { n: 0 }, kill = [];
  const pagesOf = (ids) => ids.map((id) => { const [w, h] = size(id); return { t: (rec.xp[id] || {}).t || "blank", w, h }; });
  try {
    let bytesB = null;
    if (xs.length) {
      const tpl = papersPdf(pagesOf(xs)), B = await open(tpl); kill.push(B.task);
      bytesB = (await annotate(B.doc, xs, (id) => xs.indexOf(id), rec, seq, opt)) ? await B.doc.saveDocument() : tpl;
      if (!base) return bytesB;
    }
    if (!base) return papersPdf([{ t: "blank", w: 595.28, h: 841.89 }]);
    const A = await open(base); kill.push(A.task);
    const nA = await annotate(A.doc, ps, (id) => +id.slice(1), rec, seq, opt);
    const same = !xs.length && ps.length === A.doc.numPages && ps.every((id, i) => +id.slice(1) === i);
    if (same) return nA ? await A.doc.saveDocument() : base;
    const infos = [{ document: null, includePages: ps.map((id) => +id.slice(1)), pageIndices: ps.map((id) => order.indexOf(id)) }];
    if (xs.length) infos.push({ document: bytesB.slice(0), includePages: xs.map((_, i) => i), pageIndices: xs.map((id) => order.indexOf(id)) });
    return await A.doc.extractPages(infos);
  } finally { kill.forEach((t) => t.destroy().catch(() => {})); }
}
