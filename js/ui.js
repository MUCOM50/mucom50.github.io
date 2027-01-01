// أدوات الواجهة المشتركة
export const $ = (s, r = document) => (r ? r.querySelector(s) : null); // r فارغ = الشاشة انسدت قبل ما يكمل الشغل اللي وراها (أخطاء التلفونات 1/1)
export const $$ = (s, r = document) => (r ? [...r.querySelectorAll(s)] : []);
export const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const linkify = (t) => esc(t).replace(/https:\/\/[^\s<]+/g, (u) => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`).replace(/\n/g, "<br>");

// 📐 بلا نط (23/12): قسم يتعبّى بعد الرسم يحجز مكانه بآخر ارتفاع شافه هالتلفون (لنفس عرض الشاشة)، ويتركه من يوصل محتواه —
//   حتى اللي جوّاه ما ينزل تحت إصبع الطالب وهو يدوس. قسم جديد يتعبّى متأخر = hold(el, "اسمه") بالرسم وunhold(el, "اسمه") من يوصل.
const HK = "mucom50.hold", hkey = (k) => `${k}@${innerWidth}`;
const holds = () => { try { return JSON.parse(localStorage.getItem(HK) || "{}") || {}; } catch { return {}; } };
export function hold(el, k) { const h = el ? +holds()[hkey(k)] || 0 : 0; if (h) { el.style.minHeight = h + "px"; el.classList.add("held"); el.hidden = false; } return h; }
export function unhold(el, k) {
  if (!el || !el.isConnected) return; el.style.minHeight = ""; el.classList.remove("held");
  requestAnimationFrame(() => { if (!el.isConnected) return; const H = holds(), h = Math.round(el.getBoundingClientRect().height); if ((H[hkey(k)] || 0) === h) return; if (Object.keys(H).length > 80) for (const x in H) delete H[x]; H[hkey(k)] = h; try { localStorage.setItem(HK, JSON.stringify(H)); } catch {} });
}

const rtf = new Intl.RelativeTimeFormat("ar-u-nu-latn", { numeric: "auto" });
export function ago(ms) {
  const s = (ms - Date.now()) / 1000, a = Math.abs(s);
  if (a < 60) return "الآن";
  if (a < 3600) return rtf.format(Math.round(s / 60), "minute");
  if (a < 86400) return rtf.format(Math.round(s / 3600), "hour");
  if (a < 86400 * 14) return rtf.format(Math.round(s / 86400), "day");
  return fmtDate(ms);
}
export const fmtDate = (ms) => new Date(ms).toLocaleDateString("ar-IQ-u-nu-latn", { year: "numeric", month: "long", day: "numeric" });
export const fmtDay = (ms) => new Date(ms).toLocaleDateString("ar-IQ-u-nu-latn", { weekday: "long", month: "long", day: "numeric" });
export const fmtDateTime = (ms) => new Date(ms).toLocaleString("ar-IQ-u-nu-latn", { month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
export const toLocalInput = (ms, withTime) => { if (!ms) return ""; const s = new Date(ms - new Date().getTimezoneOffset() * 60000).toISOString(); return withTime ? s.slice(0, 16) : s.slice(0, 10); };
// رقم المحاضرة: «2» أو محاضرتين بملف وحد «2+3» (نخزن number=2 و numTo=3)
export function parseNum(v) {
  const n = String(v ?? "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).match(/\d{1,3}/g);
  if (!n) return { number: null, numTo: null };
  const a = +n[0], b = +n[n.length - 1];
  return { number: a || null, numTo: b > a ? b : null };
}
export const numLabel = (l) => (!l || !l.number ? "" : l.numTo && l.numTo > l.number ? (l.numTo - l.number === 1 ? `${l.number}+${l.numTo}` : `${l.number}–${l.numTo}`) : String(l.number));
export const targetLabel = (t) => (t === "D" ? "🧪 تجربة (الكادر بس)" : t === "all" ? "كل الدفعة" : t.length === 1 ? `مجموعة ${t}` : `كروب ${t}`);

export function toast(msg, kind = "") {
  const t = $("#toast"); t.textContent = msg; t.className = "show " + kind;
  clearTimeout(toast._t); toast._t = setTimeout(() => (t.className = ""), 3000);
}

// زر يحتاج ضغطتين للتأكيد
export function confirmClick(btn, fn, label = "متأكد؟ اضغط مرة ثانية") {
  if (!btn) return;
  btn.onclick = async () => {
    if (btn.dataset.c !== "1") { btn.dataset.c = "1"; btn.dataset.l = btn.textContent; btn.textContent = label; setTimeout(() => { btn.dataset.c = ""; btn.textContent = btn.dataset.l; }, 4000); return; }
    btn.disabled = true; try { await fn(); } finally { btn.disabled = false; }
  };
}

/* ---------- سحب مضمون ----------
   بعض متصفحات التلفون (خصوصاً سامسونگ/بعد أنيميشن الفتح) توجّه السحبة للصفحة اللي وره بدل النافذة المفتوحة.
   إذا السحب ما حرّك العنصر من نفسه خلال أول ~30px، نحرّكه احنا (ويا انزلاق طبيعي بالأخير). إذا المتصفح شغّال صح ما نتدخل. */
export function touchScroll(el) {
  if (!el || el.__ts) return; el.__ts = 1;
  let on = false, man = false, x0 = 0, y0 = 0, s0 = 0, ly = 0, lt = 0, v = 0, raf = 0;
  const inner = (t) => { for (let x = t; x && x !== el; x = x.parentElement) { if (x.matches("textarea,input,select,[contenteditable],[data-touch]")) return true; const o = getComputedStyle(x).overflowY; if ((o === "auto" || o === "scroll") && x.scrollHeight > x.clientHeight + 1) return true; } return false; };
  el.addEventListener("touchstart", (e) => {
    cancelAnimationFrame(raf); on = man = false;
    if (e.touches.length !== 1 || el.scrollHeight <= el.clientHeight + 1 || inner(e.target)) return;
    on = true; x0 = e.touches[0].clientX; y0 = ly = e.touches[0].clientY; s0 = el.scrollTop; lt = performance.now(); v = 0;
  }, { passive: true });
  el.addEventListener("touchmove", (e) => {
    if (!on || e.touches.length !== 1) return;
    const y = e.touches[0].clientY, dy = y - y0;
    if (!man) {
      if (Math.abs(e.touches[0].clientX - x0) > Math.abs(dy)) { on = false; return; }
      if (Math.abs(dy) < 30) return;
      if (Math.abs(el.scrollTop - s0) > 1) { on = false; return; } // المتصفح دا يحرّكها بنفسه
      man = true; y0 = y; s0 = el.scrollTop;
    }
    if (e.cancelable) e.preventDefault();
    const now = performance.now(); if (now > lt) { v = 0.8 * ((ly - y) / (now - lt)) + 0.2 * v; } ly = y; lt = now;
    el.scrollTop = s0 - (y - y0);
  }, { passive: false });
  const end = () => {
    if (!man) { on = false; return; } on = man = false;
    let vel = Math.max(-4, Math.min(4, v)) * 16, prev = performance.now();
    if (performance.now() - lt > 80) return;
    const step = (t) => { const k = Math.min(3, (t - prev) / 16); prev = t; el.scrollTop += vel * k; vel *= Math.pow(0.95, k); if (Math.abs(vel) > 0.4) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  };
  el.addEventListener("touchend", end, { passive: true }); el.addEventListener("touchcancel", end, { passive: true });
}

/* ---------- الورقة المنبثقة ---------- */
// رقم كل فتحة/سدّة: تنظيف السدّة القديمة (بعد 220ms) ما يمسح ورقة جديدة انفتحت بعدها — بالتلفون البطيء (أو مدينة بابل 3D)
//   الإطار يتأخر، فالمؤقت چان يسبق requestAnimationFrame ويمسح الورقة الجديدة: تبقى «مفتوحة» فارغة والصفحة مقفولة.
let SHEET_SEQ = 0;
export function openSheet(html, cls = "") {
  SHEET_SEQ++;
  const r = $("#sheet-root");
  r.innerHTML = `<div class="scrim"></div><div class="sheet ${cls}" role="dialog" aria-modal="true"><button class="sheet-x" aria-label="إغلاق">${icon.close}</button><div class="sheet-body">${html}</div></div>`;
  document.body.classList.add("locked"); document.documentElement.classList.add("locked");
  // زر الرجوع بالتلفون يسد الورقة بدل ما يطلع من الموقع
  if (!r.dataset.hist) { try { history.pushState({ sheet: 1 }, ""); r.dataset.hist = "1"; } catch {} }
  requestAnimationFrame(() => { r.classList.add("open"); dispatchEvent(new Event("navchange")); });   // بالإطار الجاي حتى تبين حركة الطلعة
  r.querySelector(".scrim").onclick = () => closeSheet(); r.querySelector(".sheet-x").onclick = () => closeSheet();
  touchScroll(r.querySelector(".sheet"));
  return r.querySelector(".sheet-body");
}
export function closeSheet(fromPop = false) {
  const my = ++SHEET_SEQ;
  const r = $("#sheet-root"); r.classList.remove("open"); document.body.classList.remove("locked"); if (!document.body.classList.contains("study-on")) document.documentElement.classList.remove("locked");
  if (r.dataset.hist) { delete r.dataset.hist; if (!fromPop && history.state && history.state.sheet) try { window.__navHandled = true; history.back(); } catch {} }
  setTimeout(() => dispatchEvent(new Event("navchange")), 0);
  setTimeout(() => { if (my === SHEET_SEQ && !r.classList.contains("open")) r.innerHTML = ""; }, 220);
}
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !window.__rdOpen && document.querySelector("#sheet-root.open")) closeSheet(); }); // «دفتري» فوق الورقة: Escape يسده هو بس
addEventListener("popstate", () => { if (window.__rdOpen) return; const r = $("#sheet-root"); if (r && r.classList.contains("open")) { closeSheet(true); window.__navHandled = true; } }); // __rdOpen: قارئ الملزمة فوق الورقة — هو يتعامل ويا الرجوع

/* ---------- الأسماء ---------- */
// توحيد الكتابة للمقارنة: الهمزات، التاء المربوطة، الياء، التشكيل، المسافات
export function normName(s) {
  return String(s || "").replace(/[ً-ٰٟـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/\s+/g, "").trim();
}
export const cleanName = (s) => String(s || "").replace(/\s+/g, " ").trim();
// كلمات الاسم بالترتيب، و«عبد الله» = «عبدالله»، و«أبو بكر» = «ابوبكر»
export function nameTokens(s) {
  const t = String(s || "").trim().split(/\s+/).map(normName).filter(Boolean), out = [];
  for (let i = 0; i < t.length; i++) {
    if ((t[i] === "عبد" || t[i] === "ابو") && t[i + 1]) { out.push(t[i] + t[i + 1]); i++; } else out.push(t[i]);
  }
  return out;
}
// 🛡️ مصدر صورة آمن: صورة data: (jpeg/png/webp/gif) أو ملف ثابت من المنصة نفسها — غيرها يرجع فارغ
// (حقول الصور يكتبها الطلاب؛ أي نص ثاني داخل src="" ممكن يكسر الصفحة)
export const imgSrc = (d) => { const s = String(d || ""); return /^data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(s) || /^(?:__|data)\/[\w./-]+\.(?:jpe?g|png|webp)$/.test(s) ? s : ""; };
// 🛡️ رابط خارجي آمن: https بس (غيره يصير # حتى ما يشتغل javascript: أو data:)
export const safeHref = (u) => { const s = String(u || "").trim(); return /^https:\/\/[^\s"'<>]+$/.test(s) ? s : "#"; };
// مفتاح البحث التلقائي عن الكود: أول ثلاث كلمات من الاسم بعد التوحيد
export const nameKey = (s) => nameTokens(s).slice(0, 3).join(" ");
// التشابه = عدد الكلمات المتطابقة من البداية بالترتيب ÷ طول الاسم الأطول
// (الاسم الثلاثي مقابل الرباعي الرسمي = 0.75)
export function nameScore(a, b) {
  const A = nameTokens(a), B = nameTokens(b);
  if (!A.length || !B.length) return 0;
  let k = 0; while (k < A.length && k < B.length && A[k] === B[k]) k++;
  return k === A.length && k === B.length ? 1 : k / Math.max(A.length, B.length);
}

/* ---------- CSV / Excel ---------- */
export function parseCSV(text) {
  text = text.replace(/^﻿/, "");
  const first = text.split(/\r?\n/)[0] || "";
  const delim = [",", ";", "\t"].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === delim) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some((x) => x !== ""));
}
// يقرأ ملف CSV (UTF-8 أو Windows-1256 من Excel العربي) أو xlsx
export async function readTable(file) {
  const name = file.name.toLowerCase();
  if (/\.xlsx?$/.test(name)) {
    // 🛡️ SRI: نفس ملف SheetJS 0.18.5 الرسمي بالضبط (مطابق لنسخة GitHub v0.18.5) — إذا الـ CDN تغيّر ما يشتغل
    if (!window.XLSX) await loadScript("https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js", "sha384-vtjasyidUo0kW94K5MXDXntzOJpQgBKXmE7e2Ga4LG0skTTLeBi97eFAXsqewJjw");
    const wb = window.XLSX.read(await file.arrayBuffer(), { type: "array" });
    const ws = wb.Sheets[wb.SheetNames[0]];
    return window.XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: "" }).map((r) => r.map((x) => String(x).trim())).filter((r) => r.some((x) => x));
  }
  const buf = await file.arrayBuffer();
  let text;
  try { text = new TextDecoder("utf-8", { fatal: true }).decode(buf); }
  catch { text = new TextDecoder("windows-1256").decode(buf); }
  return parseCSV(text);
}
function loadScript(src, integrity) {
  return new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; if (integrity) { s.integrity = integrity; s.crossOrigin = "anonymous"; } s.onload = res; s.onerror = () => rej(new Error("load")); document.head.appendChild(s); });
}
// يخمّن العمود حسب كلمات العنوان
export function guessCol(headers, words) {
  const h = headers.map((x) => normName(x).toLowerCase());
  for (const w of words) { const i = h.findIndex((x) => x.includes(normName(w).toLowerCase())); if (i >= 0) return i; }
  return -1;
}
export function downloadCSV(filename, rows) {
  const cell = (v) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; }; // 🛡️ خانة تبدي بـ = + - @ ما تشتغل كمعادلة بـ Excel/Sheets
  const blob = new Blob(["﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
export const today = () => new Date().toISOString().slice(0, 10);

/* ---------- أيقونات ---------- */
const sv = (d, w = 22) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const icon = {
  google: `<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>`,
  feed: sv(`<path d="M4 5h16M4 12h16M4 19h10"/>`),
  lec: sv(`<path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5v13c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z"/><path d="M12 6v13.5"/>`),
  info: sv(`<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h8M8 17h5"/>`),
  ticket: sv(`<path d="M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4z"/><path d="M14 6v12" stroke-dasharray="2 2"/>`),
  admin: sv(`<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.8-3 3-4.6 5.5-4.6s4.7 1.6 5.5 4.6"/><path d="M16 5.5a3 3 0 0 1 0 5.6M18 14.6c1.3.6 2.2 2 2.6 3.9"/>`),
  me: sv(`<circle cx="12" cy="8.5" r="3.6"/><path d="M5 20c1-3.6 3.8-5.4 7-5.4s6 1.8 7 5.4"/>`),
  plus: sv(`<path d="M12 5v14M5 12h14"/>`, 24),
  pin: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M15 3l6 6-3 1-4 4 .5 4.5L13 20l-4-4-5 5-1-1 5-5-4-4 1.5-1.5L10 10l4-4z"/></svg>`,
  search: sv(`<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>`, 18),
  close: sv(`<path d="M6 6l12 12M18 6L6 18"/>`),
  link: sv(`<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>`, 16),
  check: sv(`<path d="M5 12.5l4.5 4.5L19 7.5"/>`, 18),
  cal: sv(`<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/>`, 18),
  spark: `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 2.5l1.9 5.6 5.6 1.9-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.9z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z" opacity=".7"/></svg>`,
  chat: sv(`<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>`),
  study: sv(`<circle cx="12" cy="12" r="9" stroke-dasharray="3.2 2.6"/><circle cx="12" cy="12" r="5"/><path d="M12.8 9.2l-2 3.1h2.4l-2 3.1"/>`), // ⚡ الزون
  qbank: sv(`<rect x="4" y="3.5" width="16" height="17" rx="3"/><path d="M9.5 9.2a2.5 2.5 0 1 1 3.6 2.3c-.7.3-1.1.9-1.1 1.6v.4"/><circle cx="12" cy="16.6" r=".6" fill="currentColor"/>`),
  clock: sv(`<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>`, 16),
  home: sv(`<path d="M4 11.2 12 4.5l8 6.7"/><path d="M6.2 9.6V19.5h4.3v-5h3v5h4.3V9.6"/>`, 26),
  panel: sv(`<rect x="3.5" y="3.5" width="7" height="9" rx="2"/><rect x="13.5" y="3.5" width="7" height="5" rx="2"/><rect x="13.5" y="11.5" width="7" height="9" rx="2"/><rect x="3.5" y="15.5" width="7" height="5" rx="2"/>`, 18),
  shield: sv(`<path d="M12 3.5 5 6v5.5c0 4.3 3 7.6 7 9 4-1.4 7-4.7 7-9V6z"/><path d="M9 12l2.2 2.2L15.5 10"/>`, 18)
};

/* ---------- أزرار الروابط بالتبليغات: «النص | الرابط» ---------- */
// تنخزن كنص واحد حتى تبقى متوافقة ويا التبليغات القديمة
export function parseLink(x) {
  const t = String(x || "").trim(), i = t.lastIndexOf("|");
  const url = (i >= 0 ? t.slice(i + 1) : t).trim(), label = i >= 0 ? t.slice(0, i).trim() : "";
  return /^https:\/\/\S+$/.test(url) || (url.startsWith(location.origin + "/") && !/\s/.test(url)) ? { label, url } : null;
}
export const isInternal = (url) => { try { const u = new URL(url); return u.origin === location.origin && /^#(lec\/|lecture\/|fihris\b|santa\b|fw\b)/.test(u.hash); } catch { return false; } };
export function linkButtons(links) {
  const L = (links || []).map(parseLink).filter(Boolean);
  if (!L.length) return "";
  return `<div class="lbtns">${L.map((x) => {
    const inn = isInternal(x.url);
    return `<a class="lbtn ${inn ? "inner" : ""}" href="${esc(inn ? new URL(x.url).hash : x.url)}" ${inn ? "" : `target="_blank" rel="noopener"`}>${inn ? ({ santa: "🎁", fw: "🎆" }[(new URL(x.url).hash.match(/^#(santa|fw)\b/) || [])[1]] || "📚") : icon.link}<span>${esc(x.label || x.url.replace(/^https:\/\//, "").slice(0, 48))}</span></a>`;
  }).join("")}</div>`;
}

// جمع عربي صحيح للعدد: 1–2 و11+ مفرد، 3–10 جمع (3 محاضرات، 12 محاضرة)
const PLURALS = { "جواب": "أجوبة", "موضوع": "مواضيع", "مادة": "مواد", "محاضرة": "محاضرات", "سؤال": "أسئلة", "امتحان": "امتحانات", "ملزمة": "ملازم", "قسم": "أقسام", "طلب": "طلبات", "يوم": "أيام", "جهاز": "أجهزة", "صورة": "صور", "تبليغ": "تبليغات", "ساعة": "ساعات", "دقيقة": "دقايق", "غلطة": "غلطات", "نقطة": "نقاط", "بطاقة": "بطاقات", "محطة": "محطات", "مختبر": "مختبرات", "تمرين": "تمارين", "فيديو": "فيديوهات", "مشارك": "مشاركين", "بوست": "بوستات", "حالة": "حالات", "جدول": "جداول", "زوج": "أزواج", "صورة/حالة": "صور/حالات", "مرة": "مرات", "شريحة": "شرائح", "كرة": "كرات", "ملف": "ملفات", "طفيلي": "طفيليات", "سلايد": "سلايدات", "نتيجة": "نتائج", "مراجعة": "مراجعات", "محاولة": "محاولات", "كروب": "كروبات", "غلط": "أغلاط", "طالب": "طلاب", "سمنار": "سمنارات", "خطوة": "خطوات", "جلسة": "جلسات" };
export const pl = (n, w) => { const v = Number.isFinite(+n) ? +n : 0, k = Math.abs(v) % 100; return `${v} ${k >= 3 && k <= 10 && PLURALS[w] ? PLURALS[w] : w}`; }; // 🛡️ رقم بس (حتى لو القيمة نص من البيانات)
window.pl = pl;
