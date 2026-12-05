// ⚡ محرّك الزون — مخزن واحد لكل بيانات الدراسة الشخصية (بتلفون الطالب: صفر قراءات)
// يجمع اللي كان متفرّق بين: الزون (studio) · «مذاكرتي» (focus) · «يومي» (study) · وضع دراسة الامتحان (studymode)
//  • الوقت: days[يوم] بالثواني + sd[يوم][مادة] + secs المجموع — اليوم دائماً بالتوقيت المحلي YYYY-MM-DD
//  • المراجعة المتباعدة: rec[محاضرة] = { p: نسبة التذكّر | null, s: تقييم الأقسام, n: عدد المراجعات, due: موعد الجاية }
//  • الإعدادات: theme, pom, sound, vol, goal, recall, plans, last, seenHow
// النقل من المفاتيح القديمة يصير مرة وحدة (mig)، والمفاتيح القديمة ما تنمسح حتى نكدر نرجع إذا صار شي.
import { S } from "./state.js";

export const DAY = 864e5;
export const STREAK_SECS = 20 * 60;          // يوم دراسة = 20 دقيقة تركيز
const STEPS = [1, 3, 7, 21];                  // المراجعة بدون تقييم (من «يومي»): بعد 1، 3، 7، 21 يوم
const uid = () => (S.user && S.user.uid) || "x";
const KEY = (u) => `mucom50.zone.${u}`;
const pad = (n) => String(n).padStart(2, "0");
export const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
export const sod = (t = Date.now()) => new Date(t).setHours(0, 0, 0, 0);
export const subjKey = (s) => String(s || "").trim().toLowerCase();
const BASE = () => ({ v: 1, theme: "dark", pom: 25, sound: false, goal: 120, plans: {}, rec: {}, secs: 0, days: {}, sd: {} });

let Z = null, ZU = null, DIRTY = false;
export function zone() {
  const u = uid();
  if (Z && ZU === u) return Z;
  let z = null; try { z = JSON.parse(localStorage.getItem(KEY(u)) || "null"); } catch {}
  ZU = u; Z = { ...BASE(), ...(z || {}) };
  if (!Z.mig && u !== "x") { migrate(Z, u); save(); }
  return Z;
}
// الخزنة رجّعت نسخة احتياطية بهالتلفون → نقرا من جديد
export function reload() { Z = null; ZU = null; }
export function save() {
  if (!Z) return; DIRTY = false;
  try { prune(Z); localStorage.setItem(KEY(ZU), JSON.stringify(Z)); } catch {}
}
// للكتابات المتكررة (كل ثانية): نحفظ كل 30 ثانية أو لما تختفي الصفحة
export function touch() { DIRTY = true; }
setInterval(() => { if (DIRTY) save(); }, 30000);
addEventListener("visibilitychange", () => { if (document.hidden && DIRTY) save(); });
addEventListener("pagehide", () => { if (DIRTY) save(); });

/* ---------- الوقت ---------- */
export function addTime(secs, subj, at = Date.now()) {
  if (!(secs > 0)) return;
  const z = zone(), k = dayKey(at);
  z.secs += secs; z.days[k] = (z.days[k] || 0) + secs;
  const s = subjKey(subj);
  if (s) { const m = (z.sd[k] = z.sd[k] || {}); m[s] = (m[s] || 0) + secs; }
  DIRTY = true;
}
export const daySecs = (t = Date.now()) => zone().days[dayKey(t)] || 0;
// يوم دراسة = 20 دقيقة، أو يوم «مجمّد» ببطاقة التجميد الأسبوعية
const studyDay = (t) => daySecs(t) >= STREAK_SECS || !!(zone().frozen || {})[dayKey(t)];
export function streak() {
  let t = sod(), n = 0;
  if (!studyDay(t)) t -= DAY;           // اليوم بعده ما خلص: ما يكسر السلسلة
  while (studyDay(t) && n < 400) { n++; t -= DAY; }
  return n;
}
export function week() {
  return Array.from({ length: 7 }, (_, i) => { const t = sod() - (6 - i) * DAY; return { k: dayKey(t), t, s: daySecs(t), d: ["ح", "ن", "ث", "ر", "خ", "ج", "س"][new Date(t).getDay()] }; });
}
// الوقت لكل مادة خلال آخر n يوم (ثواني)
export function bySubject(n = 7) {
  const z = zone(), out = {};
  for (let i = 0; i < n; i++) Object.entries(z.sd[dayKey(sod() - i * DAY)] || {}).forEach(([s, v]) => (out[s] = (out[s] || 0) + v));
  return out;
}

/* ---------- المراجعة المتباعدة (نظام واحد للمنصة كلها) ---------- */
// الفترة للجاية حسب نسبة التذكّر: نسيت كثير = باچر · متوسط = 3 أيام · ممتاز = أسبوع (يكبر لحد 3 أسابيع)
export const gapOf = (p, n) => (p == null ? STEPS[Math.min(Math.max(n, 0), STEPS.length - 1)] : p < 0.5 ? 1 : p < 0.8 ? 3 : 7 * Math.min(3, Math.max(1, n)));
const rec = (id) => { const z = zone(); return (z.rec[id] = z.rec[id] || { s: {}, p: null, n: 0 }); };
// بعد ما الطالب يقيّم كل أقسام المحاضرة بالاستذكار
export function graded(id, p) {
  const r = rec(id); r.p = p; r.n = (r.n || 0) + 1; r.at = Date.now();
  const g = gapOf(p, r.n); r.due = sod() + g * DAY; save(); return g;
}
// «راجعتها ✓» بدون تقييم
export function reviewed(id) {
  const r = rec(id); r.n = (r.n || 0) + 1; r.at = Date.now();
  r.due = r.p == null && r.n >= STEPS.length ? null : sod() + gapOf(r.p == null ? null : Math.max(r.p, 0.8), r.n) * DAY;
  save();
}
export function snooze(id) { const r = rec(id); r.due = Math.max(r.due || 0, sod()) + DAY; save(); }
// كل محاضرة «خلصتها» تدخل المراجعة وحدها. القديمة (قبل تشغيل النظام) تتوزع على أسبوع حتى ما تتكدّس بيوم واحد
export function enroll(doneMap) {
  const z = zone(); let ch = false;
  if (!z.srStart) { z.srStart = Date.now(); ch = true; }
  let spread = 0;
  for (const [id, at0] of Object.entries(doneMap || {})) {
    if (z.rec[id] && (z.rec[id].due || z.rec[id].n)) continue;
    const at = +at0 || Date.now(), old = at < z.srStart;
    const r = rec(id); r.t = at; r.due = old ? sod(z.srStart) + (1 + (spread++ % 7)) * DAY : sod(at) + STEPS[0] * DAY; ch = true;
  }
  if (ch) save();
}
export function dueList(now = Date.now()) {
  return Object.entries(zone().rec).filter(([, r]) => r && r.due && r.due <= now)
    .map(([id, r]) => ({ id, n: r.n || 0, p: r.p, late: Math.floor((now - r.due) / DAY) }))
    .sort((a, b) => b.late - a.late || (a.p ?? 1) - (b.p ?? 1));
}
export const weakList = (n = 2) => Object.entries(zone().rec).filter(([, r]) => r && r.p != null).sort((a, b) => a[1].p - b[1].p).slice(0, n).map(([id]) => id);

/* ---------- النقل من المفاتيح القديمة (مرة وحدة) ---------- */
function migrate(z, u) {
  const J = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
  const addDay = (k, secs, subj) => { if (!(secs > 0)) return; z.days[k] = (z.days[k] || 0) + secs; const s = subjKey(subj); if (s) { const m = (z.sd[k] = z.sd[k] || {}); m[s] = (m[s] || 0) + secs; } };
  // 1) الزون القديم: الإعدادات + الخطط + التقييمات + الوقت
  const st = J(`mucom50.studio.${u}`);
  if (st) {
    ["theme", "pom", "sound", "vol", "plans", "last", "seenHow", "recall"].forEach((f) => { if (st[f] !== undefined) z[f] = st[f]; });
    Object.entries(st.rec || {}).forEach(([id, r]) => { if (r) z.rec[id] = { s: {}, p: null, n: 0, ...r }; });
    Object.entries(st.days || {}).forEach(([k, s]) => addDay(k, +s || 0));
    z.secs += +st.secs || 0;
  }
  // 2) «مذاكرتي»: دقايق لكل مادة لكل يوم + الهدف اليومي
  const fo = J(`mucom50.focus.${u}`);
  if (fo) {
    if (fo.goal) z.goal = fo.goal;
    Object.entries(fo.log || {}).forEach(([k, m]) => Object.entries(m || {}).forEach(([s, min]) => { addDay(k, (+min || 0) * 60, s); z.secs += (+min || 0) * 60; }));
  }
  // 3) «يومي»: مراجعات المحاضرات اللي خلصها
  const rv = J(`mucom50.rev.${u}`), rs = J(`mucom50.rev.${u}.s`);
  z.srStart = z.srStart || rs || Date.now();
  Object.entries(rv || {}).forEach(([id, r]) => {
    if (!r) return; const cur = z.rec[id];
    if (cur && cur.due) { cur.n = Math.max(cur.n || 0, r.n || 0); return; }
    z.rec[id] = { s: {}, p: null, ...(cur || {}), n: Math.max(r.n || 0, (cur && cur.n) || 0), t: r.t, due: (r.n || 0) >= STEPS.length ? null : sod(r.t) + STEPS[r.n || 0] * DAY };
  });
  // 4) وضع دراسة الامتحان: الوقت بس (تقدّم الطفيليات يبقى بمكانه لأنه خاص بالامتحان)
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || !k.startsWith("mucom50.study.") || !k.endsWith("." + u)) continue;
    const sm = J(k); if (!sm) continue;
    Object.entries(sm.days || {}).forEach(([d, s]) => { const [y, m, dd] = d.split("-"); if (y && m && dd) addDay(`${y}-${pad(m)}-${pad(dd)}`, +s || 0, "parasitology"); });
    z.secs += +sm.secs || 0;
  }
  z.mig = 1;
}
// نخلي الملف صغير: الأيام أكثر من سنة تنشال (المجموع يبقى)
function prune(z) {
  const cut = dayKey(Date.now() - 400 * DAY);
  for (const k of Object.keys(z.days)) if (k < cut) delete z.days[k];
  for (const k of Object.keys(z.sd)) if (k < dayKey(Date.now() - 120 * DAY)) delete z.sd[k];
}

// للمساعد الذكي ولخطط المدرّب: ملخص قصير
export function zoneSummary() {
  const w = week();
  return `[الزون] درس اليوم ${Math.round(daySecs() / 60)} دقيقة · هالأسبوع ${Math.round(w.reduce((a, x) => a + x.s, 0) / 60)} دقيقة · سلسلة ${streak()} يوم · مراجعات مستحقة ${dueList().length}`;
}
