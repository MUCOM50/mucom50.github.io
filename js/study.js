// «يومي»: شنو أسوي هسه؟ — المحاضرة الجاية + خطة مذاكرة الامتحان الجاي + مراجعات اليوم (spaced repetition)
// كل شي محسوب بالتلفون من بيانات موجودة — ما يستهلك قراءات إضافية
import { S, getDone, setDone, getSubjects, getLecturesIn, currentStage, isStaff, targetsMe } from "./state.js";
import { $, $$, esc, toast } from "./ui.js";
import { nextSlot, examsFor, fmtExamWhen } from "./timetable.js";
import { scopeStatus, openExamScope } from "./examscope.js";
import * as Z from "./zonecore.js";

const DAY = 864e5;
const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
const sod = (t = Date.now()) => new Date(t).setHours(0, 0, 0, 0);

/* ---------- المراجعة المتباعدة: نظام الزون الموحّد (zonecore) — نفس المواعيد بالزون وبـ«يومي» ---------- */
export function dueReviews(doneMap) { Z.enroll(doneMap); return Z.dueList(); }
const markReviewed = (id) => Z.reviewed(id);
const snooze = (id) => Z.snooze(id);

/* ---------- خطة الامتحان الجاي ---------- */
async function examPlan() {
  const now = Date.now();
  const ex = (await examsFor().catch(() => [])).filter((x) => x.at > now && x.at - now < 21 * DAY);
  for (const x of ex) {
    const st = await scopeStatus(x).catch(() => null);
    if (!st) continue;
    const done = (await getDone()).m;
    const left = st.groups.flatMap((g) => g.lecs.map((l) => ({ l, g }))).filter(({ l }) => !done[l.id]);
    const daysTo = Math.max(0, Math.round((sod(x.at) - sod()) / DAY)); // كم يوم بيني وبين يوم الامتحان
    // آخر يوم قبل الامتحان نخليه للمراجعة الشاملة إذا الوقت يسمح
    const studyDays = daysTo >= 3 ? daysTo - 1 : Math.max(1, daysTo);
    const per = left.length ? Math.ceil(left.length / studyDays) : 0;
    const doneToday = Object.values(done).filter((t) => +t >= sod()).length;
    return { x, st, left, daysTo, studyDays, per, today: left.slice(0, Math.max(0, per - Math.min(per, doneToday))), doneToday, review: daysTo === 1 || (daysTo >= 3 && !left.length) };
  }
  return ex[0] ? { x: ex[0], noScope: true } : null;
}

/* ---------- الرسم ---------- */
export async function renderMyDay(el) {
  if (!el || !S.profile || !S.profile.subgroup) return;
  el.innerHTML = `<div class="md"><div class="skel sm"></div></div>`;
  const [slot, D] = await Promise.all([nextSlot().catch(() => null), getDone().catch(() => ({ m: {} }))]);
  const due = dueReviews(D.m).length;
  const h = new Date().getHours(), hi = h < 12 ? "صباحك دراسة ☀️" : h < 18 ? "يومك" : "ليلتك 🌙";
  const parts = [];
  if (slot) parts.push(`<div class="md-row"><i>${slot.now ? "🟢" : "⏰"}</i><div><small>${slot.now ? "هسه" : `الجاية · ${slot.when}`}</small><strong>${esc(slot.name)} <em dir="ltr">${esc(slot.en)}</em></strong><span>${esc(slot.kind)} · ${slot.time}</span></div></div>`);
  // خطة الامتحان والمراجعات ودفتر الأغلاط صارت كلها بالزون — هنا بس تذكير
  if (due) parts.push(`<button class="md-row md-btn" id="md-zone"><i>⚡</i><div><small>الزون</small><strong>عندك ${pl(due, "مراجعة")} مستحقة</strong><span>المهمة الجاية جاهزة — زر واحد وتبدي</span></div><b>←</b></button>`);
  if (!parts.length) { el.innerHTML = ""; return; }
  el.innerHTML = `<div class="md"><div class="md-h"><strong>${hi}</strong><small>شنو أسوي هسه؟</small></div>${parts.join("")}</div>`;
  const z = $("#md-zone", el); if (z) z.onclick = () => (window.__enterZone ? window.__enterZone(z) : window.__goTab && window.__goTab("study"));
}

// للمساعد الذكي
export async function studyContext() {
  const zs = (() => { try { return Z.zoneSummary() + "\n"; } catch { return ""; } })();
  const p = await examPlan().catch(() => null); if (!p || p.noScope) return zs;
  return zs + `[خطة مذاكرة الطالب] الامتحان الجاي ${p.x.title} بعد ${p.daysTo} يوم · خلص ${p.st.fin}/${pl(p.st.total, "محاضرة")} · باقي ${p.left.length}: ${p.left.slice(0, 15).map(({ l }) => l.title).join("، ")}`;
}
