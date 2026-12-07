// 🗄️ تخزين «دفتري» بالتلفون (IndexedDB) — الملازم (PDF)، الكتابة، وفهرس المكتبة. ولا شي يطلع للنت.
//  pdf:  key ← { b: Blob, n: الحجم, t: العنوان, at }
//  ink:  key ← { v: 2, order: [ids], xp: {id: {t, w, h}}, p: {id: [عناصر]}, bm: {id: 1}, last: id, at }
//        ids: «pN» صفحة N من الـ PDF، «x…» صفحة مضافة (فارغة/مسطّرة/مربعات/نقاط)
//        العناصر: خط { id, t: "s", k: "fp"|"pen"|"hl", c, w, d: [x,y,ضغط…] } · نص { id, t: "x", x, y, w, s, c, v }
//  docs: key ← { key, kind: "handout"|"notebook"|"file", title, sub, url?, lecId?, pages, size, th (صورة صغيرة), at, op }
//  img:  «key|id» ← { b: Blob, w, h }   صور ملصوقة على الصفحات (عنصر { id, t: "im", x, y, w, h, src })
//  aud:  «key|id» ← { b: Blob, mime, dur } تسجيلات صوت المحاضرة (rec.au)، والخطوط اللي انكتبت وياها بيها { rid, ts }
const NAME = "mucom50-reader", VER = 3;
export const A4 = [595.28, 841.89];
let P = null;
export const db = () => P || (P = new Promise((res, rej) => {
  const r = indexedDB.open(NAME, VER);
  r.onupgradeneeded = () => { const d = r.result; for (const s of ["pdf", "ink", "docs", "img", "aud"]) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s); };
  r.onsuccess = () => { const d = r.result; d.onversionchange = () => { d.close(); P = null; }; res(d); };
  r.onerror = () => { P = null; rej(r.error); };
}));
const tx = async (st, mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(st, mode), q = fn(t.objectStore(st)); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); };
export const get = (st, k) => tx(st, "readonly", (s) => s.get(k));
export const put = (st, k, v) => tx(st, "readwrite", (s) => s.put(v, k));
export const del = (st, k) => tx(st, "readwrite", (s) => s.delete(k));
export const keys = (st) => tx(st, "readonly", (s) => s.getAllKeys());
// كل مفاتيح «key|…» (صور وتسجيلات ملف واحد)
export const range = (key) => IDBKeyRange.bound(key + "|", key + "|\uffff");
export const keysOf = (st, key) => tx(st, "readonly", (s) => s.getAllKeys(range(key)));
export const delOf = (st, key) => tx(st, "readwrite", (s) => s.delete(range(key)));
async function entries(st) {
  const out = [];
  await tx(st, "readonly", (s) => { const q = s.openCursor(); q.onsuccess = () => { const c = q.result; if (!c) return; out.push([c.key, c.value]); c.continue(); }; return q; });
  return out;
}
let asked = false;
export const persist = () => { if (asked) return; asked = true; try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch {} };

/* ---------- المكتبة ---------- */
export const kindOf = (key) => (key.startsWith("nb:") ? "notebook" : key.startsWith("d:") ? "handout" : "file");
export async function touch(key, meta = {}) {
  const d = (await get("docs", key).catch(() => null)) || { key, kind: kindOf(key), at: Date.now() };
  for (const [k, v] of Object.entries(meta)) if (v !== undefined && v !== null && v !== "") d[k] = v;
  d.op = Date.now(); await put("docs", key, d).catch((e) => console.warn("docs", e));
  return d;
}
export async function setMeta(key, meta) { const d = await get("docs", key).catch(() => null); if (!d) return; Object.assign(d, meta); await put("docs", key, d).catch(() => {}); }
// كل اللي بالتلفون — حتى اللي انحفظ قبل الفهرس (نسخة القارئ الأولى)
export async function list() {
  const [docs, pdfs, inks] = await Promise.all([entries("docs"), entries("pdf"), keys("ink")]);
  const map = new Map(docs.map(([k, v]) => [k, v]));
  for (const [k, v] of pdfs) {
    const d = map.get(k) || { key: k, kind: kindOf(k), title: v.t || "ملزمة", at: v.at || 0, op: v.at || 0 };
    d.size = v.n || 0; d.local = true; map.set(k, d);
  }
  for (const k of inks) if (!map.has(k)) map.set(k, { key: k, kind: kindOf(k), title: kindOf(k) === "notebook" ? "دفتر" : "ملزمة", at: 0, op: 0 });
  return [...map.values()].sort((a, b) => (b.op || 0) - (a.op || 0));
}
export async function remove(key, all = true) {
  await del("pdf", key).catch(() => {});
  if (all) { await del("ink", key).catch(() => {}); await del("docs", key).catch(() => {}); await delOf("img", key).catch(() => {}); await delOf("aud", key).catch(() => {}); }
  else await setMeta(key, { local: false });
}
export async function usage() { try { const e = await navigator.storage.estimate(); return e.usage || 0; } catch { return 0; } }

/* ---------- سجل الكتابة: النسخة 2 + نقل النسخة الأولى ---------- */
const rid = () => Math.random().toString(36).slice(2, 9);
export const newId = rid;
export const blank = () => ({ v: 2, order: [], xp: {}, p: {}, bm: {}, au: [], last: null });
export function migrate(rec, kind) {
  if (!rec) return blank();
  if (rec.v === 2) { rec.xp = rec.xp || {}; rec.p = rec.p || {}; rec.bm = rec.bm || {}; rec.order = rec.order || []; rec.au = rec.au || []; return rec; }
  const out = blank(), one = (s) => ({ id: rid(), t: "s", k: s.k === "hl" ? "hl" : "fp", c: s.c, w: s.w, d: s.d });
  if (kind === "notebook") { // النسخة الأولى: الدفتر چان PDF مسطّر مولّد، صفحاته 0..np-1
    const n = Math.max(1, rec.np || 2, ...Object.keys(rec.p || {}).map((i) => +i + 1));
    for (let i = 0; i < n; i++) { const id = "x" + rid(); out.order.push(id); out.xp[id] = { t: "lined", w: A4[0], h: A4[1] }; if (rec.p && rec.p[i]) out.p[id] = rec.p[i].map(one); if (rec.last === i) out.last = id; }
  } else {
    for (const [i, L] of Object.entries(rec.p || {})) out.p["p" + i] = (L || []).map(one);
    if (rec.last != null) out.last = "p" + rec.last;
  }
  return out;
}
// صفحات الـ PDF كلها لازم تكون بالترتيب (الجديدة بمكانها)، والمحذوفة تبقى محذوفة
export function fixOrder(rec, n) {
  if (!rec.order.length) { for (let i = 0; i < n; i++) rec.order.push("p" + i); return rec; }
  const gone = new Set(rec.gone || []), have = new Set(rec.order);
  rec.order = rec.order.filter((id) => id[0] === "x" || +id.slice(1) < n);
  for (let i = 0; i < n; i++) {
    const id = "p" + i; if (have.has(id) || gone.has(id)) continue;
    const prev = rec.order.indexOf("p" + (i - 1)); rec.order.splice(prev + 1, 0, id);
  }
  return rec;
}
