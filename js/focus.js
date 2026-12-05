// «مذاكرتي»: مؤقت مذاكرة (Pomodoro) يسجّل وقتك لكل مادة + ملخص أسبوعي + تصدير الجدول والامتحانات لتقويم التلفون
// كلشي محفوظ بتلفون الطالب — صفر قراءات
import { S, getSubjects, currentStage, getDone } from "./state.js";
import { $, $$, esc, toast, openSheet, closeSheet } from "./ui.js";
import * as Z from "./zonecore.js"; // الوقت والهدف والسلسلة كلها بمحرّك الزون (مكان واحد للمنصة كلها)

const DAY = 864e5;
const K = () => `mucom50.focus.${S.user && S.user.uid}`;
const load = () => { try { return JSON.parse(localStorage.getItem(K()) || "null") || { log: {}, run: null, goal: 120 }; } catch { return { log: {}, run: null, goal: 120 }; } };
const save = (x) => { try { localStorage.setItem(K(), JSON.stringify(x)); } catch {} };
const dkey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const sod = (t = Date.now()) => new Date(t).setHours(0, 0, 0, 0);
const mm = (m) => (m >= 60 ? `${Math.floor(m / 60)}س${m % 60 ? ` ${m % 60}د` : ""}` : `${m}د`);
const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };

function logMin(st, subj, min, at = Date.now()) {
  if (min < 1) return; Z.addTime(Math.round(min) * 60, subj, at); Z.save();
}
const dayTotal = (st, t) => Math.round(Z.daySecs(t) / 60);
const streak = () => Z.streak();
const goalOf = () => Z.zone().goal || 120;
const subjLabel = (k) => String(k).replace(/(^|\s)\S/g, (c) => c.toUpperCase());

/* ---------- محرّك المؤقت (يكمل حتى لو سديت التطبيق ورجعت) ---------- */
let tick = null, onChange = [];
function settle() {
  const st = load(), r = st.run; if (!r || r.paused) return st;
  const end = r.start + r.dur * 60e3;
  if (Date.now() >= end) {
    if (r.mode === "focus") { logMin(st, r.subj, r.dur, end); st.run = { mode: "break", subj: r.subj, start: end, dur: r.brk || 5 }; save(st); done("focus", r); }
    else { st.run = null; save(st); done("break", r); }
  }
  return load();
}
function done(kind, r) {
  try { dispatchEvent(new CustomEvent("focus:done", { detail: { kind, r } })); } catch {} // الزون يطلّع بطاقة نهاية الجلسة
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch {}
  try { const a = new (window.AudioContext || window.webkitAudioContext)(), o = a.createOscillator(), g = a.createGain(); o.connect(g); g.connect(a.destination); o.frequency.value = kind === "focus" ? 880 : 660; g.gain.setValueAtTime(0.15, a.currentTime); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.8); o.start(); o.stop(a.currentTime + 0.8); } catch {}
  if (!document.body.classList.contains("study-on")) toast(kind === "focus" ? `عاشت ايدك 👏 خلصت ${r.dur} دقيقة ${r.subj} — هسه استراحة ${r.brk || 5} دقايق` : "خلصت الاستراحة — يلا نرجع؟ ⏱️");
  try { if (Notification.permission === "granted" && document.hidden) navigator.serviceWorker.ready.then((s) => s.showNotification(kind === "focus" ? "خلصت جلسة المذاكرة 👏" : "خلصت الاستراحة", { body: kind === "focus" ? "خذلك استراحة قصيرة" : "يلا نرجع للمذاكرة", icon: "icons/icon-192.png", tag: "focus" })); } catch {}
}
function loop() {
  clearInterval(tick);
  tick = setInterval(() => { const st = settle(); onChange.forEach((f) => f(st)); if (!st.run) { clearInterval(tick); tick = null; } }, 1000);
}
export function start(subj, dur, brk = 5) { const st = load(); st.run = { mode: "focus", subj, start: Date.now(), dur, brk }; st.last = { subj, dur, brk }; save(st); loop(); pill(); onChange.forEach((f) => f(st)); }
export function stop(keep = true) {
  const st = load(), r = st.run; if (!r) return;
  if (keep && r.mode === "focus") logMin(st, r.subj, Math.min(r.dur, Math.floor((r.paused ? r.elapsed : Date.now() - r.start) / 60e3)));
  st.run = null; save(st); onChange.forEach((f) => f(st)); pill();
}
export function pauseToggle() {
  const st = load(), r = st.run; if (!r) return;
  if (r.paused) { r.start = Date.now() - r.elapsed; r.paused = false; delete r.elapsed; } else { r.elapsed = Date.now() - r.start; r.paused = true; }
  save(st); loop(); onChange.forEach((f) => f(st));
}
const left = (r) => (r.paused ? r.dur * 60e3 - r.elapsed : r.start + r.dur * 60e3 - Date.now());
// للزون: الجلسة الحالية (إذا اكو) والوقت الباقي — نفس المؤقت بكل مكان
export const current = () => settle().run;
export const leftOf = left;

/* ---------- الشريط العائم (يبين بكل التبويبات وانت تذاكر) ---------- */
export function pill() {
  let el = document.getElementById("focus-pill");
  const st = settle(), r = st.run;
  if (!r) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement("button"); el.id = "focus-pill"; el.className = "fpill"; document.body.appendChild(el); el.onclick = () => openTimer(); }
  const draw = (s) => { const x = s.run; if (!x) { el.remove(); return; } el.className = "fpill " + x.mode + (x.paused ? " paused" : ""); el.innerHTML = `<i>${x.mode === "focus" ? "⏱️" : "☕"}</i><b>${clock(left(x))}</b><span dir="auto">${x.mode === "focus" ? esc(x.subj) : "استراحة"}</span>`; };
  draw(st); onChange = onChange.filter((f) => f.pillFn !== true); const f = (s) => draw(s); f.pillFn = true; onChange.push(f);
  if (!tick && !r.paused) loop();
}
export function initFocus() { document.addEventListener("visibilitychange", () => { if (!document.hidden) pill(); }); pill(); }

/* ---------- ورقة المؤقت ---------- */
async function subjects() {
  const L = (await getSubjects().catch(() => [])).filter((x) => x.stage === currentStage()).map((x) => x.name);
  return L.length ? L : ["Pathology", "Pharmacology", "Microbiology", "Parasitology", "Community Medicine", "Internal Medicine"];
}
export async function openTimer() {
  const subs = await subjects(), st0 = load(), last = st0.last || { subj: subs[0], dur: 25, brk: 5 };
  const b = openSheet(`<div class="ft"></div>`);
  const draw = (st) => {
    const r = st.run, box = $(".ft", b); if (!box) return;
    if (r) {
      const total = r.dur * 60e3, p = Math.min(100, Math.max(0, (1 - left(r) / total) * 100));
      box.innerHTML = `<p class="muted small" style="text-align:center">${r.mode === "focus" ? "جلسة مذاكرة" : "استراحة"} · <span dir="auto">${esc(r.subj)}</span></p>
        <div class="ft-ring ${r.mode}" style="--p:${p}"><div><b>${clock(left(r))}</b><small>${r.paused ? "متوقف" : r.mode === "focus" ? "ركّز 🎯" : "ارتاح ☕"}</small></div></div>
        <div class="two"><button class="btn" id="ft-p">${r.paused ? "▶︎ كمّل" : "⏸ إيقاف مؤقت"}</button><button class="btn" id="ft-x">${r.mode === "focus" ? "■ إنهاء وحفظ" : "تخطّي الاستراحة"}</button></div>
        ${r.mode === "focus" ? `<button class="lnk danger-t block" id="ft-c" style="margin-top:10px">إلغاء بدون حفظ</button>` : ""}
        <p class="muted small" style="text-align:center;margin-top:10px">تكدر تسد هاي الورقة وتتنقل بالمنصة — المؤقت يكمل، ويطلعلك فوق.</p>`;
      $("#ft-p", b).onclick = pauseToggle;
      $("#ft-x", b).onclick = () => { stop(true); if (r.mode === "focus") toast("انحفظت الجلسة ✓"); };
      const c = $("#ft-c", b); if (c) c.onclick = () => stop(false);
    } else {
      box.innerHTML = `<h2>⏱️ جلسة مذاكرة</h2>
        <label class="field"><span>شنو راح تذاكر؟</span><div class="chips" id="ft-s">${subs.map((s) => `<button class="chip ${s === last.subj ? "on" : ""}" data-s="${esc(s)}" dir="auto">${esc(s)}</button>`).join("")}</div></label>
        <label class="field"><span>المدة</span><div class="chips" id="ft-d">${[[25, 5], [45, 10], [60, 10], [90, 15]].map(([d, k]) => `<button class="chip ${d === last.dur ? "on" : ""}" data-d="${d}" data-k="${k}">${d} د <small>+${k} استراحة</small></button>`).join("")}</div></label>
        <button class="btn primary block" id="ft-go">▶︎ ابدأ</button>
        <p class="muted small mt">طريقة Pomodoro: تركيز كامل على مادة وحدة، بعدها استراحة قصيرة. الموبايل بعيد 📵</p>`;
      let sel = { ...last };
      $$("#ft-s [data-s]", b).forEach((x) => (x.onclick = () => { sel.subj = x.dataset.s; $$("#ft-s .chip", b).forEach((y) => y.classList.toggle("on", y === x)); }));
      $$("#ft-d [data-d]", b).forEach((x) => (x.onclick = () => { sel.dur = +x.dataset.d; sel.brk = +x.dataset.k; $$("#ft-d .chip", b).forEach((y) => y.classList.toggle("on", y === x)); }));
      $("#ft-go", b).onclick = () => { start(sel.subj || subs[0], sel.dur || 25, sel.brk || 5); };
    }
  };
  const f = (st) => { if (!document.body.contains(b)) { onChange = onChange.filter((y) => y !== f); return; } draw(st); };
  onChange.push(f); draw(settle());
}

/* ---------- قسم «مذاكرتي» بدراستي ---------- */
export async function renderFocus(el, opt = {}) {
  if (!el) return;
  const st = settle();
  const days = [...Array(7)].map((_, i) => sod() - (6 - i) * DAY);
  const vals = days.map((t) => dayTotal(st, t)), max = Math.max(goalOf(), ...vals, 1);
  const week = vals.reduce((a, b) => a + b, 0), today = vals[6];
  const bySub = {}; Object.entries(Z.bySubject(7)).forEach(([k, v]) => { const m = Math.round(v / 60); if (m) bySub[subjLabel(k)] = m; });
  const subsSorted = Object.entries(bySub).sort((a, b) => b[1] - a[1]);
  // ملخص الأسبوع من بقية المنصة
  const wk0 = sod() - 6 * DAY;
  const D = await getDone().catch(() => ({ m: {} }));
  const lecs = Object.values(D.m || {}).filter((t) => +t >= wk0).length;
  let qs = 0, ok = 0; try { const q = JSON.parse(localStorage.getItem("mucom50.qprog") || "{}").q || {}; Object.values(q).forEach((x) => { if (x.t >= wk0) { qs++; if (!x.wrong) ok++; } }); } catch {}
  const DN = ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];
  const sk = streak(), goal = goalOf(), gp = Math.min(100, (today / goal) * 100);
  el.innerHTML = `<div class="fo">
    <div class="fo-top"><div class="fo-today"><div class="fo-ring" style="--p:${gp}"><b>${mm(today)}</b></div><div><strong>اليوم</strong><small>هدفك ${mm(goal)} · <button class="lnk" id="fo-goal">غيّره</button></small>${sk ? `<small>🔥 ${sk} ${sk === 1 ? "يوم" : "أيام"} ورا بعض</small>` : ""}</div></div>
      <button class="btn primary" id="fo-start">${st.run ? "⏱️ الجلسة الحالية" : "▶︎ ابدأ جلسة"}</button></div>
    <div class="fo-week">${days.map((t, i) => `<div class="${i === 6 ? "today" : ""}"><i style="height:${Math.max(3, (vals[i] / max) * 100)}%" title="${mm(vals[i])}"></i><small>${DN[new Date(t).getDay()]}</small></div>`).join("")}</div>
    <div class="fo-sum"><div><b>${mm(week)}</b><span>مذاكرة بالأسبوع</span></div><div><b>${lecs}</b><span>محاضرة خلصتها</span></div><div><b>${qs}</b><span>سؤال حليته${qs ? ` (${Math.round((ok / qs) * 100)}% صح)` : ""}</span></div></div>
    ${subsSorted.length ? `<div class="fo-subs">${subsSorted.map(([k, v]) => `<div><span dir="auto">${esc(k)}</span><i><u style="width:${(v / subsSorted[0][1]) * 100}%"></u></i><b>${mm(v)}</b></div>`).join("")}</div>` : `<p class="muted small">ما سجّلت أي جلسة هالأسبوع. ابدأ بـ 25 دقيقة بس 💪</p>`}
    ${opt.zone ? "" : `<div class="fo-cal"><span>📅 أضف للتقويم مالتك:</span><button class="btn sm" id="ics-ex">الامتحانات</button><button class="btn sm" id="ics-tt">محاضراتي</button></div>`}
  </div>`;
  $("#fo-start", el).onclick = () => openTimer();
  $("#fo-goal", el).onclick = () => {
    const bb = openSheet(`<div class="form"><h2>هدفك اليومي</h2><div class="chips">${[60, 90, 120, 180, 240, 300].map((g) => `<button class="chip ${g === goal ? "on" : ""}" data-g="${g}">${mm(g)}</button>`).join("")}</div></div>`);
    $$("[data-g]", bb).forEach((x) => (x.onclick = () => { Z.zone().goal = +x.dataset.g; Z.save(); closeSheet(); renderFocus(el, opt); }));
  };
  const ie = $("#ics-ex", el); if (ie) ie.onclick = () => exportICS("exams");
  const it = $("#ics-tt", el); if (it) it.onclick = () => exportICS("classes");
  const f = (s) => { if (!document.body.contains(el)) { onChange = onChange.filter((y) => y !== f); return; } if (!s.run) { onChange = onChange.filter((y) => y !== f); renderFocus(el, opt); } };
  if (st.run) onChange.push(f);
}

/* ---------- تصدير ICS ---------- */
const icsDate = (d) => new Date(d).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsEsc = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
export async function exportICS(kind) {
  const T = await import("./timetable.js");
  let ev = [];
  if (kind === "exams") ev = (await T.examsFor()).filter((x) => x.endAt > Date.now()).map((x) => ({ title: `📝 ${x.title}`, desc: T.fmtExamWhen(x), start: x.at, end: x.endAt, allDay: !x.my, en: x.en, alarm: true }));
  else ev = (await T.classEvents()).map((x) => ({ title: x.title, desc: x.desc, start: x.start, end: x.end }));
  if (!ev.length) return toast("ماكو مواعيد جاية للتصدير", "err");
  const stamp = icsDate(Date.now());
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MUCOM 50//AR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", `X-WR-CALNAME:MUCOM 50 — ${kind === "exams" ? "الامتحانات" : "محاضراتي"}`];
  ev.forEach((e, i) => {
    lines.push("BEGIN:VEVENT", `UID:mucom50-${kind}-${i}-${+new Date(e.start)}@mucom50.github.io`, `DTSTAMP:${stamp}`);
    if (e.allDay) { const d = new Date(e.start), y = (x) => `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, "0")}${String(x.getDate()).padStart(2, "0")}`; const en = new Date((e.en || d).getTime() + DAY); lines.push(`DTSTART;VALUE=DATE:${y(d)}`, `DTEND;VALUE=DATE:${y(en)}`); }
    else lines.push(`DTSTART:${icsDate(e.start)}`, `DTEND:${icsDate(e.end)}`);
    lines.push(`SUMMARY:${icsEsc(e.title)}`, `DESCRIPTION:${icsEsc(e.desc)}`);
    if (e.alarm) lines.push("BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", `DESCRIPTION:${icsEsc("باجر: " + e.title)}`, "END:VALARM");
    lines.push("END:VEVENT");
  });
  lines.push("END:VCALENDAR");
  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const name = kind === "exams" ? "MUCOM50-exams.ics" : "MUCOM50-classes.ics";
  const file = new File([blob], name, { type: "text/calendar" });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  toast(`انحمّل ${ev.length} موعد — افتح الملف ويضيفهن للتقويم`);
}
