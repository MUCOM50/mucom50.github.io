// «يومي»: شنو أسوي هسه؟ — المحاضرة الجاية + خطة مذاكرة الامتحان الجاي + مراجعات اليوم (spaced repetition)
// كل شي محسوب بالتلفون من بيانات موجودة — ما يستهلك قراءات إضافية
import { S, getDone, setDone, getSubjects, getLecturesIn, currentStage, isStaff, targetsMe } from "./state.js";
import { $, $$, esc, toast } from "./ui.js";
import { nextSlot, examsFor, fmtExamWhen } from "./timetable.js";
import { scopeStatus, openExamScope } from "./examscope.js";

const DAY = 864e5;
const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
const sod = (t = Date.now()) => new Date(t).setHours(0, 0, 0, 0);

/* ---------- المراجعة المتباعدة: بعد 1، 3، 7، 21 يوم من آخر مرة ---------- */
const STEPS = [1, 3, 7, 21];
const revKey = () => `mucom50.rev.${S.user && S.user.uid}`;
const revs = () => LS(revKey()) || {};
export function dueReviews(doneMap) {
  const R = revs(), now = Date.now(), out = [];
  // المحاضرات اللي خلصها قبل تشغيل الميزة ما تتكدّس عليه مرة وحدة: نحسبها من يوم التشغيل
  let start = LS(revKey() + ".s"); if (!start) { start = now; LS(revKey() + ".s", start); }
  for (const [id, at] of Object.entries(doneMap || {})) {
    const r = R[id] || { n: 0, t: Math.max(+at || now, start) };
    if (r.n >= STEPS.length) continue;
    const due = sod(r.t) + STEPS[r.n] * DAY;
    if (due <= now) out.push({ id, n: r.n, late: Math.floor((now - due) / DAY) });
  }
  return out.sort((a, b) => b.late - a.late);
}
function markReviewed(id, at) { const R = revs(), r = R[id] || { n: 0, t: at }; R[id] = { n: r.n + 1, t: Date.now() }; LS(revKey(), R); }
function snooze(id, at) { const R = revs(), r = R[id] || { n: 0, t: at }; R[id] = { n: r.n, t: r.t + DAY }; LS(revKey(), R); }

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
  const [slot, plan, D] = await Promise.all([nextSlot().catch(() => null), examPlan().catch((e) => (console.error(e), null)), getDone().catch(() => ({ m: {} }))]);
  // نجيب عناوين المحاضرات المستحقة للمراجعة من الكاش
  const due = dueReviews(D.m);
  let lecs = new Map();
  if (due.length || (plan && plan.today)) {
    const subs = (await getSubjects().catch(() => [])).filter((x) => x.stage === currentStage());
    (await getLecturesIn(subs.map((x) => x.id)).catch(() => [])).forEach((l) => lecs.set(l.id, { ...l, subjName: (subs.find((s) => s.id === l.subject) || {}).name || "" }));
  }
  const dueL = due.filter((d) => lecs.has(d.id)).slice(0, 4);
  const wrong = await import("./qbank.js").then((m) => m.wrongCount()).catch(() => 0);
  const h = new Date().getHours(), hi = h < 12 ? "صباحك دراسة ☀️" : h < 18 ? "يومك" : "ليلتك 🌙";

  const parts = [];
  if (slot) parts.push(`<div class="md-row"><i>${slot.now ? "🟢" : "⏰"}</i><div><small>${slot.now ? "هسه" : `الجاية · ${slot.when}`}</small><strong>${esc(slot.name)} <em dir="ltr">${esc(slot.en)}</em></strong><span>${esc(slot.kind)} · ${slot.time}</span></div></div>`);
  if (plan && plan.noScope) parts.push(`<div class="md-row"><i>📝</i><div><small>الامتحان الجاي</small><strong dir="ltr">${esc(plan.x.title)}</strong><span>${esc(fmtExamWhen(plan.x))} · مادته بعدها ما تحددت</span></div></div>`);
  else if (plan) {
    const p = plan, pct = p.st.total ? Math.round((p.st.fin / p.st.total) * 100) : 0;
    const msg = !p.left.length ? (p.daysTo <= 1 ? "خلصت المادة 👏 باجر الامتحان — سوّي امتحان تجريبي وراجع أغلاطك" : "خلصت المادة كلها 👏 هسه وقت المراجعة والأسئلة")
      : p.today.length ? `خطتك اليوم: ${pl(p.today.length, "محاضرة")} (${p.left.length} باقية على ${p.studyDays} ${p.studyDays === 1 ? "يوم" : "أيام"})`
      : `خلصت حصة اليوم ✓ (${p.doneToday}) — اذا عندك وقت كمّل الجاية`;
    parts.push(`<div class="md-plan"><button class="md-ex" id="md-ex"><span><small>خطة امتحان · باقي ${p.daysTo === 0 ? "اليوم!" : p.daysTo === 1 ? "يوم واحد" : p.daysTo + " أيام"}</small><strong dir="ltr">${esc(p.x.title)}</strong></span><b class="ring sm" style="--p:${pct}"><em>${pct}%</em></b></button>
      <p class="md-msg">${msg}</p>
      ${(p.today.length ? p.today : p.left.slice(0, 1)).map(({ l, g }) => `<div class="md-task"><button class="md-chk" data-done="${esc(l.id)}" aria-label="خلصتها"></button><button class="md-t" data-open="${esc(l.id)}"><strong dir="auto">${esc(l.title)}</strong><small dir="auto">${esc(g.c)} · ${esc(g.name)}</small></button></div>`).join("")}
      ${!p.left.length || p.daysTo <= 2 ? `<button class="btn sm primary-soft block" id="md-mock">⏱️ امتحان تجريبي على المادة</button>` : ""}</div>`);
  }
  if (dueL.length) parts.push(`<div class="md-rev"><h4>🔁 مراجعات اليوم <small>حتى ما تنسى اللي درسته</small></h4>
    ${dueL.map((d) => { const l = lecs.get(d.id); return `<div class="md-task"><button class="md-t" data-open="${esc(d.id)}"><strong dir="auto">${esc(l.title)}</strong><small>${esc(l.subjName)} · المراجعة ${d.n + 1} من ${STEPS.length}${d.late > 1 ? ` · متأخرة ${d.late} أيام` : ""}</small></button>
      <button class="btn sm" data-rev="${esc(d.id)}">راجعتها ✓</button><button class="lnk" data-snz="${esc(d.id)}">باجر</button></div>`; }).join("")}
    ${due.length > dueL.length ? `<p class="muted small">+${due.length - dueL.length} مراجعات ثانية</p>` : ""}</div>`);
  if (wrong) parts.push(`<button class="md-row md-btn" id="md-wrong"><i>🎯</i><div><small>بنك الأسئلة</small><strong>عندك ${pl(wrong, "سؤال")} غلطت بيه</strong><span>راجعهن هسه — هذا أسرع شي يرفع درجتك</span></div><b>←</b></button>`);
  if (!parts.length) { el.innerHTML = ""; return; }
  el.innerHTML = `<div class="md"><div class="md-h"><strong>${hi}</strong><small>شنو أسوي هسه؟</small></div>${parts.join("")}</div>`;

  const rerender = () => renderMyDay(el);
  const ex = $("#md-ex", el); if (ex) ex.onclick = () => openExamScope(plan.x, fmtExamWhen);
  const mk = $("#md-mock", el); if (mk) mk.onclick = async () => (await import("./qbank.js")).mockFor(plan.st.groups, plan.x.title);
  const wr = $("#md-wrong", el); if (wr) wr.onclick = async () => { const t = document.querySelector('[data-tab="qbank"]'); if (t) t.click(); setTimeout(async () => (await import("./qbank.js")).reviewWrong(), 300); };
  $$("[data-open]", el).forEach((b) => (b.onclick = async () => (await import("./lectures.js")).openLectureById(b.dataset.open)));
  $$("[data-done]", el).forEach((b) => (b.onclick = async () => {
    b.classList.add("on"); b.disabled = true;
    try { await setDone(b.dataset.done, true); toast("عاشت ايدك ✓ راح ترجعلك للمراجعة باجر"); setTimeout(rerender, 500); }
    catch { b.classList.remove("on"); b.disabled = false; toast("تعذر الحفظ", "err"); }
  }));
  $$("[data-rev]", el).forEach((b) => (b.onclick = () => { markReviewed(b.dataset.rev, +D.m[b.dataset.rev]); toast("تمام ✓ المراجعة الجاية بعد فترة أطول"); rerender(); }));
  $$("[data-snz]", el).forEach((b) => (b.onclick = () => { snooze(b.dataset.snz, +D.m[b.dataset.snz]); rerender(); }));
}

// للمساعد الذكي
export async function studyContext() {
  const p = await examPlan().catch(() => null); if (!p || p.noScope) return "";
  return `[خطة مذاكرة الطالب] الامتحان الجاي ${p.x.title} بعد ${p.daysTo} يوم · خلص ${p.st.fin}/${pl(p.st.total, "محاضرة")} · باقي ${p.left.length}: ${p.left.slice(0, 15).map(({ l }) => l.title).join("، ")}`;
}
