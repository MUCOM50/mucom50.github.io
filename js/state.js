// الحالة المشتركة والصلاحيات
import * as VA from "./vault.js";
import { NOW, ts } from "./data.js";
import { isOff } from "./net.js";

export const S = {
  api: null, user: null, profile: undefined, pub: {},
  anns: [], live: [], older: [], moreOlder: true, annsLoaded: false,
  reads: new Map(), checked: new Set(), known: null,
  tab: "feed", cat: "all", q: "", adminSec: "match",
  users: null, roster: null, userFilter: "pending", userQ: "",
  unsubs: [], installEvt: null, swReg: null
};

export const role = () => (S.profile ? S.profile.role : "");
// المساعدين صلاحياتهم كاملة مثل الممثل
// 👀 وضع الزائر: يتصفح المحاضرات وبنك الأسئلة بس، وأي ميزة تحتاج حساب تطلب منه يسجل
export const isGuest = () => !!S.guest;
export function needMember() {
  if (!S.guest) return false;
  import("./ui.js").then((m) => m.toast("هاي الميزة لطلاب الدفعة بس 🔒 — سجّل دخول بحسابك", "err"));
  return true;
}
export const isStaff = () => role() === "admin" || role() === "assistant";
export const isAdmin = isStaff;
export const isOwner = () => !!S.profile && S.profile.role === "admin" && S.profile.code === "V1";
// الليدر: إدارة جزئية — يقبل ويطابق طلاب كروبه فقط، وما ينشر تبليغات
export const isLeader = () => role() === "leader" && !!(S.profile && S.profile.leaderOf) && S.profile.status === "approved";
export const canManage = () => isStaff() || isLeader();
export const canPost = () => isStaff();
// 🎓 المشرف الأكاديمي (perms: ["academic"] — «lectures» القديمة نفسها): يدير المحتوى الدراسي بس
// (محاضرات، ملاحظات، بنك أسئلة) فوك دوره الأساسي — الليدر يبقى ليدر، والطالب يبقى طالب بكل شي ثاني
export const isAcademic = () => !!(S.profile && S.profile.status === "approved" && (S.profile.perms || []).some((x) => x === "academic" || x === "lectures"));
export const canLectures = () => isStaff() || isAcademic();
// ⏰ اليوم الدراسي يخلص 2 الظهر (طلب حسن 2026-12-09): أي شي مربوط بيوم (تبليغ ينتهي بتاريخ، امتحان) يروح 2 الظهر من ذاك اليوم
export const SCHOOL_END = 14;
export const dayEnd = (t) => { const d = new Date(t); d.setHours(SCHOOL_END, 0, 0, 0); return d.getTime(); };
// أي بطاقة/موعد مربوط بيوم: يختفي 2 الظهر من ذاك اليوم، أو بعد ما يخلص إذا وقته بعد 2 (امتحان، سمنار، موعد، تبليغ…)
export const goneAt = (day, end = 0) => Math.max(dayEnd(day), +end || 0);
export const isGone = (day, end = 0) => Date.now() >= goneAt(day, end);
// تاريخ انتهاء بدون ساعة (الصيغة القديمة 23:59:59) = 2 الظهر من نفس اليوم. الساعة اللي يختارها الكادر تبقى مثل ما هي
export const expAt = (a) => { const t = a && a.expiresAt; if (!t) return 0; const d = new Date(t); return d.getHours() === 23 && d.getMinutes() === 59 && d.getSeconds() === 59 ? dayEnd(t) : t; };
export const isExpired = (a) => { const t = expAt(a); return !!(t && t < Date.now()); };

// هل الهدف (all / A / A3) يشمل الطالب؟
export const targetsMe = (t, p = S.profile) => !!p && (t === "all" || t === p.mainGroup || t === p.subgroup);
export function visibleAnn(a) {
  if (isStaff()) return true;
  if (isExpired(a)) return false;
  return targetsMe(a.target);
}
export const audienceOf = (target, users) =>
  users.filter((u) => u.status !== "rejected" && (target === "all" || u.mainGroup === target || u.subgroup === target));

// سجل التدقيق — منو سوّى شنو
export async function audit(action, target, detail = "") {
  if (!canManage()) return;
  try { await S.api.add("audit", { actor: S.user.uid, actorName: S.profile.name, action, target: String(target || ""), detail: String(detail).slice(0, 300), at: NOW }); }
  catch (e) { console.warn("audit", e); }
}

// قائمة الحسابات (للكادر) — id الوثيقة = uid
export async function getUsers(force = false) {
  // قائمة الحسابات تنحفظ بتلفون الكادر 20 دقيقة (كل قراءة كاملة ≈ عدد الطلاب كله)
  const uk = "mucom50.uc." + (S.user && S.user.uid);
  if (!S.users && !force) { try { const c = JSON.parse(localStorage.getItem(uk) || "null"); if (c && Date.now() - c.t < 60 * 6e4) S.users = c.d; } catch {} } // كل الحسابات (~550 قراءة): ساعة، والطلبات الجديدة تنجاب طازة
  if (!S.users || force) {
    S.users = (await S.api.query("users", isLeader() && !isStaff() ? { where: [["subgroup", "==", S.profile.leaderOf]] } : {})).map((u) => ({ ...u, uid: u.id }));
    try { localStorage.setItem(uk, JSON.stringify({ t: Date.now(), d: S.users })); } catch {}
  }
  return S.users;
}

// المرحلة الحالية للدفعة (من الإعدادات)، وإلا مرحلة الطالب
export const currentStage = () => +(S.pub && S.pub.currentStage) || +(S.profile && S.profile.stage) || 1;
/* ---------- كاش المحتوى على تلفون الطالب ----------
   المواد والمحاضرات تنقرا من السيرفر مرة وحدة، وتنحفظ بالتلفون.
   بعدها ما تنعاد قراءتها إلا إذا الكادر غيّر شي (رقم contentVer بالإعدادات العامة يتغيّر وحده). */
const cver = () => +(S.pub && S.pub.contentVer) || 0;
const CK = "mucom50.c.";
// المحاضرات إلها رقم نسخة لكل مادة (lv.{مادة})، فتعديل محاضرة بالأدوية ما يخلي كل التلفونات تعيد تحميل كل المواد
const lver = (subj) => +(S.pub && S.pub.lv && S.pub.lv[subj]) || 0;
const verOf = (k) => (k.startsWith("lec.") ? "L" + lver(k.slice(4)) : cver());
function cacheGet(k) { try { const x = JSON.parse(localStorage.getItem(CK + k) || "null"); return x && x.v === verOf(k) ? x.d : null; } catch { return null; } }
function cacheSet(k, d) { try { localStorage.setItem(CK + k, JSON.stringify({ v: verOf(k), d })); } catch {} }
// 📴 بدون نت (أو السيرفر ما رد): آخر نسخة بالتلفون حتى لو رقم نسختها قديم — أحسن من شاشة فارغة
const cacheAny = (k) => { try { const x = JSON.parse(localStorage.getItem(CK + k) || "null"); return (x && x.d) || null; } catch { return null; } };
export async function getSubjects(force = false) {
  if (!S.subjects || force) {
    let list = !force && cacheGet("subs");
    if (!list && isOff()) list = cacheAny("subs");
    if (!list) {
      try { list = (await import("./static.js").then((m) => m.staticSubjects()).catch(() => null)) || (await S.api.query("subjects")); }
      catch (e) { list = cacheAny("subs"); if (!list) throw e; }
      if (list.length || !cacheAny("subs")) cacheSet("subs", list); else list = cacheAny("subs");
    }
    S.subjects = list.sort((a, b) => a.stage - b.stage || (a.order ?? 99) - (b.order ?? 99) || a.name.localeCompare(b.name));
  }
  return S.subjects;
}
export const cachedLectures = (subj) => cacheGet("lec." + subj);
// لملخص صفحة «المحاضرات» الرئيسية: الكاش ← النسخة الثابتة ← نسخة التلفون الأقدم — بدون قراءات Firestore (null إذا ماكو شي)
export async function peekLectures(subj) {
  const c = cacheGet("lec." + subj); if (c) return c;
  const st = await import("./static.js").then((m) => m.staticLectures(subj)).catch(() => null);
  if (st) { cacheSet("lec." + subj, st); return st; }
  try { const x = JSON.parse(localStorage.getItem(CK + "lec." + subj) || "null"); return (x && x.d) || null; } catch { return null; }
}
export async function getLecturesOf(subj, force = false) {
  let list = !force && cacheGet("lec." + subj);
  if (!list && isOff()) list = cacheAny("lec." + subj);
  if (!list) {
    try { list = (!force && ((await import("./static.js").then((m) => m.staticLectures(subj)).catch(() => null)) || (await lecDelta(subj)))) || (await S.api.query("lectures", { where: [["subject", "==", subj]] })); }
    catch (e) { list = cacheAny("lec." + subj); if (!list) throw e; return list; }
    if (!list.length && cacheAny("lec." + subj)) return cacheAny("lec." + subj);   // ماكو نت والمخزن المؤقت فارغ: لا نمسح المحفوظ
cacheSet("lec." + subj, list); }
  return list;
}
// ⚡ بعد ما الكادر يعدّل محاضرة، النسخة الثابتة تتأخر كم دقيقة: بدل ما كل طالب يقرا كل محاضرات المادة (20-80 قراءة)
//    ناخذ النسخة الثابتة السابقة ونقرا بس المحاضرات اللي تغيّرت بعدها (mt = وقت آخر تعديل، يحطه التغليف تحت). أي شك = القراءة الكاملة مثل قبل
let LD = null, LDT = 0;
async function lecDelta(subj) {
  try {
    const b = await import("./static.js").then((m) => m.staticLecturesBase(subj)); if (!b || !b.at || Date.now() - b.at > 6 * 36e5) return null;
    if (!LD || Date.now() - LDT > 60e3) { LDT = Date.now(); LD = S.api.query("lectures", { where: [["mt", ">", ts(b.at - 15 * 6e4)]], limit: 60 }); }
    const ch = await LD; if (!ch || ch.length >= 60) return null;
    const ids = new Set(ch.map((x) => x.id)), mine = ch.filter((x) => x.subject === subj);
    if (!mine.length && !b.list.some((l) => ids.has(l.id))) return null; // التغيير مو تعديل/إضافة (مثلاً حذف) = نقرا كلشي
    return [...b.list.filter((l) => !ids.has(l.id)), ...mine].sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0)); // نفس ترتيب Firestore (بالـ id)
  } catch { LD = null; return null; }
}
export async function getLecturesIn(ids) { return (await Promise.all(ids.map((id) => getLecturesOf(id).catch(() => [])))).flat(); }
// أي كتابة على المحاضرات أو المواد (من الكادر) تغيّر رقم النسخة، فكل التلفونات تحدّث كاشها
let bumpT = null;
export function watchContentWrites(api) {
  const hit = (p) => /^(lectures\/[^/]+|subjects\/[^/]+|lectures|subjects|site\/examScope|site\/assess)$/.test(p);
  // الأصلية (بدون التغليف) — حتى تحديث رقم النسخة ما يرجع يشغّل نفسه
  const raw = { set: api.set.bind(api), update: api.update.bind(api) };
  /* الدرجات والسمنارات (personalInfo): كل مجموعة إلها رقم نسخة v بوثيقتها، و piVer عام بالإعدادات.
     نشر نتيجة جديدة = الطالب يقرا المجموعات اللي تغيّرت بس، مو كل شي من جديد */
  let piT = null, piSets = new Set(), piDel = new Set();
  const piHit = (p) => /^personalInfo\/[^/]+(\/rows\/[^/]+)?$/.test(p);
  const piBump = (p, op) => {
    const [, id, , rows] = p.split("/"); if (!id) return;
    if (!rows && (op === "del" || op === "delete")) { piDel.add(id); piSets.delete(id); } else if (!piDel.has(id)) piSets.add(id);
    clearTimeout(piT); piT = setTimeout(async () => {
      const v = Date.now(), sets = [...piSets], dels = [...piDel]; piSets = new Set(); piDel = new Set();
      await Promise.all(sets.map((id) => raw.update(`personalInfo/${id}`, { v: NOW }).catch(() => {}))); // وقت السيرفر (مو ساعة التلفون)
      const data = { piVer: v }; if (dels.length) data.piDel = [...new Set([...(S.pub.piDel || []), ...dels])].slice(-80);
      try { await raw.set("config/public", data, true); Object.assign(S.pub, data); } catch (e) { console.warn("piVer", e); }
    }, 600);
  };
  // المواعيد والاستبيانات: رقم نسخة لكل وحدة (تصويت الطلبة ما يغيّره)
  const evHit = (p) => /^(events|polls)(\/[^/]+)?$/.test(p);
  let evT = null, evPend = new Set();
  const evBump = (p) => { evPend.add(p.startsWith("events") ? "evVer" : "pollVer"); clearTimeout(evT); evT = setTimeout(() => {
    const v = Date.now(), data = {}; evPend.forEach((k) => (data[k] = v)); evPend = new Set();
    raw.set("config/public", data, true).then(() => Object.assign(S.pub, data)).catch((e) => console.warn("evVer", e)); }, 500); };
  // مادة المحاضرة: من البيانات، أو من الكاش إذا التعديل ما بيه المادة
  const subjOf = (p, d) => {
    if (d && d.subject) return d.subject;
    const id = p.split("/")[1];
    try { for (const k of Object.keys(localStorage)) if (k.startsWith(CK + "lec.")) { const x = JSON.parse(localStorage.getItem(k)); if ((x.d || []).some((l) => l.id === id)) return k.slice((CK + "lec.").length); } } catch {}
    return "";
  };
  let pend = { all: false, subs: new Set() };
  const bump = (p, d) => {
    const lec = /^lectures(\/[^/]+)?$/.test(p) && (p === "lectures" ? (d && d.subject) || "" : subjOf(p, d));
    if (lec) { pend.subs.add(lec); try { localStorage.removeItem(CK + "lec." + lec); } catch {} }
    else { pend.all = true; try { Object.keys(localStorage).filter((k) => k.startsWith(CK)).forEach((k) => localStorage.removeItem(k)); } catch {} S.subjects = null; }
    clearTimeout(bumpT); bumpT = setTimeout(async () => {
      const v = Date.now(), data = {};
      if (pend.all) data.contentVer = v;
      if (pend.subs.size) { data.lv = {}; pend.subs.forEach((s) => (data.lv[s] = v)); }
      pend = { all: false, subs: new Set() };
      try {
        await api.set("config/public", data, true);
        if (data.contentVer) S.pub.contentVer = v;
        if (data.lv) S.pub.lv = { ...(S.pub.lv || {}), ...data.lv };
      } catch (e) { console.warn("contentVer", e); }
    }, 400);
  };
  // أي نشر/تعديل/حذف تبليغ: نغيّر annVer حتى نسخة التبليغات الثابتة (__/anns.json) تتحدث
  let annT = null;
  const annHit = (p) => /^(announcements(\/[^/]+)?|annimg\/[^/]+|site\/home)$/.test(p);
  // بنك الأسئلة: رقم نسخة لكل حزمة (qv) + رقم عام (qVer) — حتى النسخة الثابتة تعرف شنو تغيّر
  let qT = null, qPend = new Set();
  const qHit = (p) => /^qbank\/[^/]+$/.test(p) && !/^qbank\/lx__/.test(p);
  const qBump = (p) => {
    const id = p.split("/")[1]; if (id !== "_index") qPend.add(id);
    clearTimeout(qT); qT = setTimeout(() => {
      const v = Date.now(), ids = [...qPend]; qPend = new Set();
      const done = (data) => { S.pub.qVer = v; if (data.qv) S.pub.qv = { ...(S.pub.qv || {}), ...data.qv }; };
      // الكادر: كتابة وحدة لكل الحزم. الطالب/الليدر: حزمة وحدة بكل كتابة ويا اسمها (qb) — القواعد ترفض غير هيچ
      const writes = isStaff() || !ids.length ? [ids.length ? { qVer: v, qv: Object.fromEntries(ids.map((x) => [x, v])) } : { qVer: v }] : ids.map((x) => ({ qVer: v, qb: x, qv: { [x]: v } }));
      writes.reduce((p, data) => p.then(() => api.set("config/public", data, true)).then(() => done(data)), Promise.resolve()).catch((e) => console.warn("qVer", e));
    }, 400);
  };
  const annBump = () => { clearTimeout(annT); annT = setTimeout(() => api.set("config/public", { annVer: Date.now() }, true).catch((e) => console.warn("annVer", e)), 600); };
  // كتابة على الحسابات/القائمة الرسمية أو محفوظاتي/ملاحظاتي: نمسح النسخ المحفوظة بالتلفون حتى ما تطلع قديمة
  const dropLocal = (p) => {
    if (/^(users\/[^/]+|roster(\/[^/]+)?)$/.test(p)) { try { Object.keys(localStorage).filter((k) => k.startsWith("mucom50.uc.") || k.startsWith("mucom50.rc.")).forEach((k) => localStorage.removeItem(k)); } catch {} }
    const m2 = p.match(/^users\/([^/]+)\/(saved|notes)(\/|$)/); if (m2) try { localStorage.removeItem(`mucom50.my.${m2[2]}.${m2[1]}`); } catch {}
  };
  const mtw = (p, d) => (/^lectures(\/[^/]+)?$/.test(p) && d && typeof d === "object" ? { ...d, mt: NOW } : d); // ⚡ وقت آخر تعديل للمحاضرة (للقراءة الجزئية فوك)
  ["set", "add", "update", "del"].forEach((m) => { const f = api[m].bind(api); api[m] = async (p, ...a) => { if (m !== "del") a[0] = mtw(p, a[0]); dropLocal(p); if (piHit(p) || evHit(p)) { const r = await f(p, ...a); if (isStaff() || isAcademic()) { if (piHit(p)) piBump(p, m); else evBump(p); } return r; } if (annHit(p)) { const r = await f(p, ...a); annBump(); return r; } if (qHit(p)) { const r = await f(p, ...a); qBump(p); return r; } const d = typeof a[0] === "object" ? a[0] : null; const sub = hit(p) && /^lectures\/[^/]+$/.test(p) && m === "del" ? subjOf(p, null) : null; const r = await f(p, ...a); if (hit(p)) bump(p, sub ? { subject: sub } : d); return r; }; });
  const fb0 = api.batch.bind(api);
  const fb = async (ops) => { const r = await fb0(ops); if (isStaff() || isAcademic()) ops.forEach((o) => { if (piHit(o.path)) piBump(o.path, o.op); else if (evHit(o.path)) evBump(o.path); }); return r; };
  api.batch = async (ops) => { ops = ops.map((o) => (o.op === "delete" ? o : { ...o, data: mtw(o.path, o.data) })); ops.forEach((o) => dropLocal(o.path)); if (ops.some((o) => annHit(o.path))) annBump(); const qo = ops.filter((o) => qHit(o.path)); if (qo.length) { const r = await fb(ops); if (!ops.some((o) => o.path === "config/public")) qo.forEach((o) => qBump(o.path)); return r; } /* رقم النسخة انكتب بنفس الدفعة (qbank.js) — لا نكرره */ const pre = ops.map((o) => (hit(o.path) && o.op === "delete" ? subjOf(o.path, null) : null)); const r = await fb(ops); ops.forEach((o, i) => hit(o.path) && bump(o.path, pre[i] ? { subject: pre[i] } : o.data)); return r; };
}

/* ---------- كاش عام بالتلفون (مربوط برقم نسخة + مدة أقصى) ----------
   ver: رقم من config/public يتغيّر وحده لما الكادر يعدّل (evVer / pollVer / piVer…)
   ttl: حتى لو الطالب فاتح التطبيق من ساعات، بعد هالمدة نتأكد من السيرفر مرة وحدة
   وطلبين بنفس اللحظة لنفس الشي = قراءة وحدة */
const VC = "mucom50.vc.", INFL = new Map();
export function vcGet(key, ver, ttl) {
  try { const x = JSON.parse(localStorage.getItem(VC + key) || "null"); if (x && x.v === (ver || 0) && Date.now() - x.t < ttl) return x.d; } catch {}
  return undefined;
}
export function vcSet(key, ver, d) { try { localStorage.setItem(VC + key, JSON.stringify({ v: ver || 0, t: Date.now(), d })); } catch {} }
export const vcDrop = (key) => { try { localStorage.removeItem(VC + key); } catch {} };
// 📴 آخر نسخة محفوظة حتى لو رقمها أقدم أو عتگت — للقراءة بدون نت بس (أحسن من لا شي؛ اللي ينعرض لازم يتأكد إنه يطابق المحتوى)
export function vcAny(key) { try { const x = JSON.parse(localStorage.getItem(VC + key) || "null"); return x ? x.d : undefined; } catch { return undefined; } }
export async function vcached(key, ver, ttl, fetcher) {
  const c = vcGet(key, ver, ttl); if (c !== undefined) return c;
  if (INFL.has(key)) return INFL.get(key);
  const p = (async () => { try { const d = await fetcher(); vcSet(key, ver, d); return d; } finally { INFL.delete(key); } })();
  INFL.set(key, p); return p;
}
// رقم نسخة من الإعدادات العامة
export const pv = (k) => +(S.pub && S.pub[k]) || 0;

/* ---------- المحاضرات اللي خلصها الطالب: بالتلفون (الخزنة — vault.js) ----------
   صفر قراءة وصفر كتابة بالاستعمال؛ النسخة الاحتياطية مرة باليوم بالكثير */
export async function getDone() {
  if (!S.user) return { m: {} };
  await VA.ready(S).catch(() => {});
  return { m: VA.doneMap(S.user.uid), _fresh: true };
}
export const doneSet = async () => new Set(Object.keys((await getDone()).m));
export async function setDone(id, on) {
  if (!S.user) return;
  await VA.ready(S).catch(() => {});
  VA.setDone(S.user.uid, id, on);
  try { dispatchEvent(new CustomEvent("mucom:done", { detail: { id, on: !!on } })); } catch {}   // 🎞️ ختم RECOVERED (nvx.js)
}
// ملاحظاتي ومحفوظاتي: بالتلفون (تنحفظ تلقائياً وانت تكتب — بدون السيرفر)
const vu = async () => { await VA.ready(S).catch(() => {}); return S.user.uid; };
export async function noteGet(id) { return VA.note(await vu(), id); }
export async function noteSet(id, d) { VA.setNote(await vu(), id, d); }
export async function noteDel(id) { VA.setNote(await vu(), id, null); }
export async function savedHas(id) { return S.user ? VA.isSaved(await vu(), id) : false; }
export async function savedSet(id, d) { VA.setSaved(await vu(), id, d); }
export const newNoteId = () => VA.newNoteId();

// وثيقة صغيرة تنحفظ بالتلفون لحد ما الكادر يغيّر المحتوى
export const cGet = cacheGet, cSet = cacheSet;
export async function cachedDoc(path) {
  const k = "doc." + path.replace(/\//g, "_");
  let d = cacheGet(k);
  if (!d) { d = (await S.api.get(path).catch(() => null)) || {}; cacheSet(k, d); }
  return d;
}

// محفوظاتي وملاحظاتي: من الخزنة بالتلفون
export async function myList(kind) { return VA.list(await vu(), kind); }
