// 🔐 خزنة الطالب — ملاحظاتي، محفوظاتي، «خلصتها»، غياباتي، وتقدّم الزون والمختبر: كلها تنحفظ بتلفونه تلقائياً
//  • الاستعمال اليومي = صفر قراءة وصفر كتابة على Firebase
//    (قبل: كل فتحة محاضرة = قراءتين، والملاحظة تنكتب بالسيرفر كل ما توكف عن الكتابة، و«خلصتها» كتابة بكل ضغطة)
//  • نسخة احتياطية مضغوطة مرة باليوم بالكثير (عادة 1–3 كتابات) — ترجع لحالها إذا بدّل تلفونه أو مسح المتصفح
//  • النسخة = قطع نصية بـ users/{uid}/notes/_vault0.._vaultN (قواعد الملاحظات الحالية تسمحها — بدون أي تعديل قواعد،
//    وخاصة بالطالب نفسه: محد غيره يكدر يقراها)
//  • أول مرة بكل تلفون: ننقل اللي چان محفوظ بالسيرفر (ملاحظات/محفوظات/خلصتها/غيابات) لهنا مرة وحدة، وبعدها ما نرجعله
import { NOW } from "./data.js";

const K = (u) => `mucom50.vault.${u}`;
const CH = 4800, EVERY = 20 * 36e5, MAXCH = 40;
let V = null, VU = null, READY = null, BOOTED = "", BUSY = false;

const empty = () => ({ v: 1, notes: {}, saved: {}, done: {}, abs: null, init: 0, bk: 0, bn: 0, bh: "" });
function load(u) {
  if (V && VU === u) return V;
  let v = null; try { v = JSON.parse(localStorage.getItem(K(u)) || "null"); } catch {}
  VU = u; V = v ? { ...empty(), ...v } : null; return V;
}
function store() { if (!V || !VU) return; try { localStorage.setItem(K(VU), JSON.stringify(V)); } catch (e) { console.warn("vault", e); } }
const mine = (u) => load(u) || (V = { ...empty() }, VU = u, V);
const changed = (u) => { mine(u).ch = Date.now(); store(); };
const lsj = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };

// تبديل حساب / تجربة: ننسى اللي بالذاكرة (المحفوظ بالتلفون يبقى)
export function reset() { V = null; VU = null; READY = null; }

/* ---------- الاستعمال (كله محلي) ---------- */
export const doneMap = (u) => mine(u).done;
export function setDone(u, id, on) { const v = mine(u); if (on) v.done[id] = Date.now(); else delete v.done[id]; changed(u); }
export function list(u, kind) { const o = mine(u)[kind] || {}; return Object.entries(o).map(([id, x]) => ({ id, ...x })); }
export const note = (u, id) => { const n = mine(u).notes[id]; return n ? { id, ...n } : null; };
export function setNote(u, id, d) {
  const v = mine(u);
  if (!d || !String(d.text || "").trim()) delete v.notes[id];
  else v.notes[id] = { text: String(d.text).slice(0, 5000), lecId: d.lecId || "", lecTitle: String(d.lecTitle || "").slice(0, 140), subject: String(d.subject || "").slice(0, 80), updatedAt: Date.now() };
  changed(u);
}
export const isSaved = (u, id) => !!mine(u).saved[id];
export function setSaved(u, id, d) { const v = mine(u); if (d) v.saved[id] = { at: Date.now(), title: String(d.title || "").slice(0, 140), subject: String(d.subject || "").slice(0, 80) }; else delete v.saved[id]; changed(u); }
export const absGet = (u) => mine(u).abs || {};
export function absSet(u, a) { mine(u).abs = a || {}; changed(u); }
export const newNoteId = () => "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export function status(u) { const v = load(u); return v ? { at: v.bk || 0, init: !!v.init, n: Object.keys(v.notes).length, s: Object.keys(v.saved).length, d: Object.keys(v.done).length } : null; }

/* ---------- أول مرة بالتلفون: نقل اللي بالسيرفر + استرجاع آخر نسخة ---------- */
export function ready(S) {
  const u = S && S.user && S.user.uid; if (!u) return Promise.resolve();
  const v0 = load(u); if (v0 && v0.init) return Promise.resolve();
  if (READY && READY.u === u) return READY.p;
  const p = (async () => {
    const v = load(u) || { ...empty() }; V = v; VU = u;
    absorbLocal(u, v);
    if (S.guest || !S.api || !S.api.query) { v.init = 1; store(); return; }
    try {
      const dc = lsj("mucom50.done." + u);
      const [notes, saved, done, abs] = await Promise.all([
        S.api.query(`users/${u}/notes`),
        S.api.query(`users/${u}/saved`),
        S.api.query(`users/${u}/done`, dc && dc.t ? { where: [["at", ">", { __ts: dc.t }]] } : {}),
        S.api.get(`users/${u}/meta/absences`).catch(() => undefined)
      ]);
      const chunks = notes.filter((d) => d.id.startsWith("_vault"));
      const pay = await decode(chunks).catch((e) => (console.warn("vault decode", e), null));
      if (pay) apply(u, v, pay);
      notes.filter((d) => !d.id.startsWith("_vault")).forEach((d) => { const cur = v.notes[d.id]; if (!cur || (d.updatedAt || 0) > (cur.updatedAt || 0)) v.notes[d.id] = { text: d.text || "", lecId: d.lecId || "", lecTitle: d.lecTitle || "", subject: d.subject || "", updatedAt: d.updatedAt || Date.now() }; });
      saved.forEach((d) => { if (!v.saved[d.id]) v.saved[d.id] = { at: d.at || Date.now(), title: d.title || "", subject: d.subject || "" }; });
      done.forEach((d) => { if (!v.done[d.id]) v.done[d.id] = d.at || Date.now(); });
      if (v.abs == null && abs !== undefined) v.abs = (abs && abs.subj) || {};
      v.bn = Math.max(v.bn || 0, chunks.length); v.init = 1; store();
      ["mucom50.done.", "mucom50.my.notes.", "mucom50.my.saved.", "mucom50.abs."].forEach((k) => { try { localStorage.removeItem(k + u); } catch {} });
    } catch (e) { console.warn("vault migrate", e); store(); READY = null; } // بدون نت: نكمل بالمحلي ونعيد المحاولة بعدين
  })();
  READY = { u, p }; return p;
}
// الكاش القديم بالتلفون (من قبل الخزنة) — حتى بدون نت ما يضيع شي
function absorbLocal(u, v) {
  const dc = lsj("mucom50.done." + u); if (dc && dc.m) Object.entries(dc.m).forEach(([id, at]) => { if (!v.done[id]) v.done[id] = at; });
  const nc = lsj("mucom50.my.notes." + u); if (nc && Array.isArray(nc.d)) nc.d.forEach((d) => { if (d.id && !d.id.startsWith("_vault") && !v.notes[d.id]) v.notes[d.id] = { text: d.text || "", lecId: d.lecId || "", lecTitle: d.lecTitle || "", subject: d.subject || "", updatedAt: d.updatedAt || Date.now() }; });
  const sc = lsj("mucom50.my.saved." + u); if (sc && Array.isArray(sc.d)) sc.d.forEach((d) => { if (d.id && !v.saved[d.id]) v.saved[d.id] = { at: d.at || Date.now(), title: d.title || "", subject: d.subject || "" }; });
  const ac = lsj("mucom50.abs." + u); if (ac && ac.d && v.abs == null) v.abs = ac.d;
}
// النسخة: دمج (الأحدث يغلب)، وتقدّم الزون/المختبر يرجع بس إذا هالتلفون فارغ منه
function apply(u, v, pay) {
  Object.entries(pay.notes || {}).forEach(([id, n]) => { const cur = v.notes[id]; if (!cur || (n.updatedAt || 0) > (cur.updatedAt || 0)) v.notes[id] = n; });
  Object.entries(pay.saved || {}).forEach(([id, s]) => { if (!v.saved[id]) v.saved[id] = s; });
  Object.entries(pay.done || {}).forEach(([id, at]) => { if (!v.done[id]) v.done[id] = at; });
  if (v.abs == null && pay.abs) v.abs = pay.abs;
  Object.entries(pay.ls || {}).forEach(([k, s]) => {
    if (!k.endsWith("." + u) || !/^mucom50\.(zone|mist|hub\.[\w-]+|study\.[\w-]+|lab\.[\w-]+)\./.test(k)) return;
    let cur = null; try { cur = localStorage.getItem(k); } catch {}
    if (cur && !(k.startsWith("mucom50.zone.") && zoneEmpty(cur))) return;
    try { localStorage.setItem(k, s); } catch {}
    if (k.startsWith("mucom50.zone.")) import("./zonecore.js").then((m) => m.reload && m.reload()).catch(() => {});
    if (k.startsWith("mucom50.mist.")) import("./mistakes.js").then((m) => m.reload && m.reload()).catch(() => {});
  });
}
const zoneEmpty = (s) => { try { const z = JSON.parse(s); return !z.secs && !Object.keys(z.rec || {}).length && !Object.keys(z.days || {}).length; } catch { return true; } };

/* ---------- النسخة الاحتياطية (مرة باليوم بالكثير) ---------- */
// lvl: 0 كامل · 1 دفتر الأغلاط بدون الشروح والخيارات (أحدث 150) · 2 بدون الدفتر — حتى النسخة ما تفشل إذا كبرت
function collect(u, v, lvl = 0) {
  const ls = {};
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.endsWith("." + u) && /^mucom50\.(zone|mist|hub\.[\w-]+|study\.[\w-]+|lab\.[\w-]+)\./.test(k)) {
    let s = localStorage.getItem(k);
    if (k.startsWith("mucom50.zone.")) { try { const z = JSON.parse(s); delete z.mine; s = JSON.stringify(z); } catch {} } // ملازمي: ملفاتها بالتلفون القديم بس
    if (k.startsWith("mucom50.mist.")) { // دفتر أغلاطي: اللي أتقنها ما تنحفظ
      if (lvl >= 2) continue;
      try { const m = JSON.parse(s), L = Object.values(m.items || {}).filter((x) => (x.box || 0) < 5).sort((a, b) => (b.last || 0) - (a.last || 0)).slice(0, lvl ? 150 : 400);
        m.items = Object.fromEntries(L.map((x) => { if (lvl) { x = { ...x }; delete x.x; delete x.o; delete x.ai; } return [x.id, x]; })); s = JSON.stringify(m); } catch {}
    }
    ls[k] = s; } } } catch {}
  return { v: 1, notes: v.notes, saved: v.saved, done: v.done, abs: v.abs || {}, ls };
}
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + s.length.toString(36); }
const b64 = (bytes) => { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function encode(json) {
  const raw = new TextEncoder().encode(json);
  if (typeof CompressionStream === "function") {
    try { const buf = await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer(); return { enc: "gz", s: b64(new Uint8Array(buf)) }; } catch {}
  }
  return { enc: "raw", s: b64(raw) };
}
async function decode(chunks) {
  if (!chunks.length) return null;
  const meta = chunks.map((d) => { const [st, i, n, enc] = String(d.lecTitle || "").split("|"); return { st, i: +i, n: +n, enc, t: d.text || "" }; });
  // آخر نسخة كاملة (نفس الختم، كل القطع موجودة)
  const by = {}; meta.forEach((m) => (by[m.st] = by[m.st] || []).push(m));
  const st = Object.keys(by).filter((k) => by[k].length === by[k][0].n).sort().pop(); if (!st) return null;
  const parts = by[st].sort((a, b) => a.i - b.i), s = parts.map((p) => p.t).join(""), bytes = unb64(s);
  let txt;
  if (parts[0].enc === "gz") txt = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
  else txt = new TextDecoder().decode(bytes);
  return JSON.parse(txt);
}
export async function backup(S, force = false) {
  const u = S && S.user && S.user.uid; if (!u || S.guest || !S.api || BUSY) return false;
  await ready(S); const v = load(u); if (!v || !v.init) return false;
  if (!force && Date.now() - (v.bk || 0) < EVERY) return false;
  BUSY = true;
  try {
    let enc = "", s = "", h = "", parts = [];
    for (let lvl = 0; lvl < 3; lvl++) { // إذا كبرت عن 40 قطعة: نخفف دفتر الأغلاط بدل ما تفشل النسخة كلها
      const json = JSON.stringify(collect(u, v, lvl)); h = hash(json);
      if (!force && h === v.bh) { v.bk = Date.now(); store(); return false; } // ما تغيّر شي من آخر نسخة — ما نكتب ولا شي
      ({ enc, s } = await encode(json)); parts = [];
      for (let i = 0; i < s.length; i += CH) parts.push(s.slice(i, i + CH));
      if (parts.length <= MAXCH) break;
    }
    if (parts.length > MAXCH) { console.warn("vault too big", s.length); return false; }
    const stamp = Date.now().toString(36);
    const ops = parts.map((t, i) => ({ op: "set", path: `users/${u}/notes/_vault${i}`, data: { text: t, lecId: "", lecTitle: `${stamp}|${i}|${parts.length}|${enc}`, subject: "__vault", updatedAt: NOW } }));
    for (let i = parts.length; i < (v.bn || 0); i++) ops.push({ op: "delete", path: `users/${u}/notes/_vault${i}` });
    await S.api.batch(ops);
    v.bk = Date.now(); v.bh = h; v.bn = parts.length; store();
    return true;
  } catch (e) { console.warn("vault backup", e); return false; } finally { BUSY = false; }
}
// يشتغل وحده: بعد ما يفتح بشوية، ولما يطلع من التطبيق (إذا صار يوم من آخر نسخة وتغيّر شي)
export function boot(S) {
  const u = S && S.user && S.user.uid; if (!u || S.guest || BOOTED === u) return; BOOTED = u;
  ready(S).catch(() => {});
  setTimeout(() => { if (S.user && S.user.uid === u) backup(S); }, 25000);
  addEventListener("visibilitychange", () => { if (document.hidden && S.user && S.user.uid === u) backup(S); });
}
