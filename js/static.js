// 📦 المحتوى الثابت المشفّر (__/c/) — يبنيه GitHub Action من Firestore، والطالب يقراه بدون ما يصرف قراءات
// نستخدمه بس إذا رقم نسخته يطابق config/public (يعني ما تغيّر شي بعد آخر بناء)، وإلا نرجع لـ Firestore مثل قبل
import { S } from "./state.js";

let META = null, metaT = 0, metaP = null, KEY = null;
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const off = () => S.guest || (S.api && S.api.demo && !/[?&]static/.test(location.search));
export async function smeta() {
  if (off()) return null;
  if (META && Date.now() - metaT < 5 * 6e4) return META;
  if (metaP) return metaP;
  metaP = fetch(`__/c/meta.json?v=${Math.floor(Date.now() / 6e4)}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
    .then((m) => { META = m; metaT = Date.now(); metaP = null; return m; });
  return metaP;
}
async function key(retry) {
  if (KEY && !retry) return KEY;
  let k = null; try { k = retry ? null : localStorage.getItem("mucom50.ck"); } catch {}
  if (!k) { const d = await S.api.get("config/ckey").catch(() => null); k = d && d.k; if (!k) return null; try { localStorage.setItem("mucom50.ck", k); } catch {} }
  KEY = await crypto.subtle.importKey("raw", b64(k), "AES-GCM", false, ["decrypt"]);
  return KEY;
}
const mem = new Map();
async function sget(path, retry = false) {
  const m = await smeta(); if (!m) return null;
  const fvv = (m.fv && m.fv[path]) || m.at, ck = path + "@" + fvv; if (mem.has(ck)) return mem.get(ck);
  try {
    const k = await key(retry); if (!k) return null;
    const r = await fetch(`__/c/${path}.enc?v=${fvv}`); if (!r.ok) return null;
    const raw = b64((await r.text()).trim());
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: raw.slice(0, 12) }, k, raw.slice(12));
    const v = JSON.parse(new TextDecoder().decode(pt)); mem.set(ck, v); return v;
  } catch (e) {
    if (!retry) return sget(path, true); // يمكن المفتاح تبدّل
    console.warn("static", path, e); return null;
  }
}
const pv = () => S.pub || {};
const fid = (id) => String(id).replace(/[^A-Za-z0-9_-]/g, "_");
// تبليغات الكروبات: لازم تكون من نفس البناء مال __/anns.json (at) حتى ما يضيع شي بالنص
export async function staticGroupAnns(targets, at, again = false) {
  const m = await smeta(); if (!m || !m.agAt) return null;
  if (m.agAt !== at) { if (again) return null; META = null; return staticGroupAnns(targets, at, true); } // ⚡ نسخة meta بالذاكرة أقدم: نجيبها مرة ثانية قبل 80 قراءة
  const out = [];
  for (const t of targets) { if (!(m.ag || []).includes(t)) continue; const L = await sget("ag/" + fid(t)); if (!L) return null; out.push(...L); }
  return out;
}
export async function staticRx() { const m = await smeta(); return m && m.fv && m.fv.rx ? sget("rx") : null; }
export async function staticSubjects() { const m = await smeta(); return m && m.cver === (+pv().contentVer || 0) ? sget("subs") : null; }
export async function staticLectures(subj) { const m = await smeta(); return m && m.lv && m.lv[subj] === (+((pv().lv || {})[subj]) || 0) ? sget("lec/" + fid(subj)) : null; }
// ⚡ النسخة الثابتة السابقة للمادة (حتى لو رقمها قديم) ووقت البناء — للقراءة الجزئية بـ state.js
export async function staticLecturesBase(subj) { const m = await smeta(); if (!m || !m.at || !m.lv || !(subj in m.lv)) return null; const list = await sget("lec/" + fid(subj)); return list ? { list, at: m.at } : null; }
export async function staticQIndex() { const m = await smeta(); return m && m.qVer === (+pv().qVer || 0) ? sget("qidx") : null; }
export async function staticQDoc(id) { const m = await smeta(); return m && m.qv && id in m.qv && m.qv[id] === (+((pv().qv || {})[id]) || 0) ? sget("qb/" + fid(id)) : null; }
