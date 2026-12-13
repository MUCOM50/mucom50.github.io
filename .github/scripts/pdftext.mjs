// ⚡ DECODE: نص كل صفحة من ملزمة PDF بـ pdf.js نفسه اللي بالمنصة (vendor/pdfjs) — بدون npm (م5)، للـ night factory (decode_auto.py)
//   node .github/scripts/pdftext.mjs <جذر المستودع> <ملف.pdf>  ←  {"pages": N, "text": ["…", …]}
import { readFileSync } from "node:fs";
// pdf.js (نسخة المتصفح) يطلب DOMMatrix وقت التحميل — للنص بس ما نحتاج رسم، فبديل بسيط يكفي
if (!globalThis.DOMMatrix) globalThis.DOMMatrix = class DOMMatrix { constructor(m) { const a = Array.isArray(m) ? m : [1, 0, 0, 1, 0, 0]; [this.a, this.b, this.c, this.d, this.e, this.f] = a; } multiplySelf() { return this; } preMultiplySelf() { return this; } translate() { return this; } scale() { return this; } invertSelf() { return this; } };
if (!globalThis.Path2D) globalThis.Path2D = class Path2D {};
if (!Promise.try) Promise.try = (fn, ...a) => new Promise((r) => r(fn(...a)));
if (!Promise.withResolvers) Promise.withResolvers = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; };
const U8 = Uint8Array.prototype;
if (!U8.toHex) U8.toHex = function () { return Array.from(this, (b) => b.toString(16).padStart(2, "0")).join(""); };
if (!U8.toBase64) U8.toBase64 = function () { return Buffer.from(this).toString("base64"); };
if (!Uint8Array.fromHex) Uint8Array.fromHex = (h) => new Uint8Array(Buffer.from(h, "hex"));
if (!Uint8Array.fromBase64) Uint8Array.fromBase64 = (b) => new Uint8Array(Buffer.from(b, "base64"));
if (!Map.groupBy) Map.groupBy = (it, f) => { const m = new Map(); let i = 0; for (const x of it) { const k = f(x, i++); (m.get(k) || m.set(k, []).get(k)).push(x); } return m; };
if (!Math.sumPrecise) Math.sumPrecise = (a) => { let t = 0; for (const x of a) t += x; return t; };
if (!URL.parse) URL.parse = (u, b) => { try { return new URL(u, b); } catch { return null; } };
import { pathToFileURL } from "node:url";
const root = process.argv[2], file = process.argv[3];
const pdfjs = await import(pathToFileURL(root + "/vendor/pdfjs/pdf.min.mjs").href);
pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(root + "/vendor/pdfjs/pdf.worker.min.mjs").href;
const data = new Uint8Array(readFileSync(file));
const doc = await pdfjs.getDocument({ data, verbosity: 0, isEvalSupported: false, useSystemFonts: false, disableFontFace: true }).promise;
const out = [];
for (let i = 1; i <= doc.numPages; i++) {
  const p = await doc.getPage(i); const tc = await p.getTextContent();
  let s = "", lastY = null;
  for (const it of tc.items) { if (!("str" in it)) continue; const y = it.transform[5]; if (lastY !== null && Math.abs(y - lastY) > 2) s += "\n"; else if (s && !s.endsWith(" ") && !it.str.startsWith(" ")) s += " "; s += it.str; lastY = y; if (it.hasEOL) { s += "\n"; lastY = null; } }
  out.push(s.replace(/[ \t]+\n/g, "\n").replace(/\n{2,}/g, "\n").trim());
}
console.log(JSON.stringify({ pages: doc.numPages, text: out }));
