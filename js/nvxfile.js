// 🗂️ «NORVIXO» — ملفاتك (طلب حسن 15/12): ملف اليوم، ملف الأسبوع (ظرف مختوم كل جمعة)، إنجازاتك (المختوم)، كارت الدرج بقاعة الأرشيف، والختم الأحمر.
//   • كلها من التلفون: الكاش/النسخة الثابتة للمحاضرات (lectures.brief)، دفتر الأغلاط، الزون (الوقت)، تقدّم البنك، وملف الامتحانات الثابت — صفر قراءات من Firebase.
//   • الأسبوع يبدي الجمعة بتوقيت بغداد (نفس الدوري والجزيرة). الامتحان بـ«ملف اليوم» يختفي وحده بنهاية وقته (endAt من timetable.js — 2 الظهر).
//   • الختم صامت (الدراسة تبقى صامتة)، و«تقليل الحركة» = بلا حركة.
import { S } from "./state.js";
import * as FX from "./nvxfx.js";
import { TERMS, momentToday } from "./nvxdata.js";

const DAY = 864e5, BG = 3 * 36e5;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const on = () => document.documentElement.getAttribute("data-skin") === "norvixo";
const pad = (n) => String(n).padStart(2, "0");
const sod = (t = Date.now()) => new Date(t).setHours(0, 0, 0, 0);
const dm = (t) => { const d = new Date(t); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`; };
const mins = (secs) => Math.round((secs || 0) / 60);
const hm = (secs) => { const m = mins(secs); return m >= 60 ? `${Math.floor(m / 60)}س${m % 60 ? ` ${m % 60}د` : ""}` : `${m}د`; };
const pl = (n, w) => (window.pl ? window.pl(n, w) : `${n} ${w}`);
const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"], DSH = ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];
const LSg = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
const LSs = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const tab = (t) => { const b = document.querySelector(`.tabs [data-tab="${t}"]`); if (b) b.click(); else if (window.__goTab) window.__goTab(t); };
const zone = () => import("./zonecore.js");
// المحاضرات (lectures.brief) مرة وحدة لكل كم ثانية — ملف اليوم والأسبوع والكارت يشاركوها
let LB = null, LBT = 0;
const lecBrief = () => { if (LB && Date.now() - LBT < 4000) return LB; LBT = Date.now(); return (LB = import("./lectures.js").then((m) => m.brief()).catch(() => ({ news: [], all: [], done: [], subs: [], last: "" }))); };

/* ---------- 🗓️ الأسبوع (يبدي الجمعة، بغداد) ---------- */
export function weekStart(t = Date.now()) {
  const d = new Date(t + BG), back = (d.getUTCDay() - 5 + 7) % 7;
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - back * DAY - BG;
}
// رقم الأسبوع بالسنة (حسب جمعة بدايته) — للعنوان بس: WEEK 51
export const weekNo = (ws) => { const d = new Date(ws + BG + DAY / 2), y0 = Date.UTC(d.getUTCFullYear(), 0, 1); return Math.floor((d - y0) / (7 * DAY)) + 1; };

/* ---------- 📋 ملف اليوم ---------- */
/** opts.exams: قائمة امتحانات بدل ملف الامتحانات (للتجربة — رحلة clock) */
export async function briefData(opts = {}) {
  const now = Date.now();
  const [lec, ex, mb, z] = await Promise.all([
    lecBrief(),
    opts.exams ? Promise.resolve(opts.exams) : import("./timetable.js").then((m) => m.examsFor()).catch(() => []),
    import("./mistakes.js").then((m) => m.counts()).catch(() => ({ due: 0, all: 0 })),
    zone().catch(() => null),
  ]);
  const x = (ex || []).filter((e) => e && e.endAt > now).sort((a, b) => a.at - b.at)[0] || null;
  let exam = null;
  if (x) {
    let when = ""; try { when = (await import("./timetable.js")).fmtExamWhen(x); } catch {}
    exam = { title: x.title, when, days: Math.max(0, Math.round((sod(x.at) - sod(now)) / DAY)), at: x.at };
  }
  const secs = z ? z.daySecs() : 0, goal = (z && z.zone().goal) || 120, streak = z ? z.streak() : 0;
  const step = exam && exam.days <= 3 ? { t: `جهّز لـ ${exam.title}`, go: "zone" }
    : mb.due ? { t: `راجع ${pl(mb.due, "غلطة")} مستحقة`, go: "board" }
    : lec.news[0] ? { t: `افتح: ${lec.news[0].t}`, go: "lec", id: lec.news[0].id }
    : { t: "تحدي اليوم — 5 أسئلة", go: "bank" };
  return { exam, news: lec.news, due: mb.due || 0, open: mb.all || 0, secs, goal, streak, step };
}
const examTxt = (e) => (e ? `${e.days === 0 ? "اليوم" : e.days === 1 ? "باچر" : `بعد ${e.days} أيام`}: <bdi>${esc(e.title)}</bdi>${e.when ? ` <small>${esc(e.when)}</small>` : ""}` : "ماكو امتحان قريب بالجدول");
function lines(d) {
  return [
    ["الامتحان", examTxt(d.exam)],
    ["الجديد", d.news.length ? `${pl(d.news.length, "محاضرة")} جديدة: <bdi>${esc(d.news[0].t)}</bdi>${d.news.length > 1 ? " و…" : ""}` : "ماكو محاضرات جديدة"],
    ["الأغلاط", d.due ? `${pl(d.due, "غلطة")} مستحقة للمراجعة هسه` : d.open ? `ماكو شي مستحق هسه (${pl(d.open, "غلطة")} بالدفتر)` : "دفتر الأغلاط فارغ"],
    ["الوقت", `درست اليوم ${mins(d.secs)} من ${d.goal} دقيقة${d.streak > 1 ? ` · سلسلة ${d.streak} أيام` : ""}`],
  ];
}
async function act(st) {
  if (!st) return;
  if (st.go === "zone") return window.__enterZone ? window.__enterZone() : tab("study");
  if (st.go === "board") return import("./evidence.js").then((m) => m.open());
  if (st.go === "lec") return import("./lectures.js").then((m) => m.openLectureById(st.id));
  tab("qbank");
}
export async function briefCard(sec) {
  if (!on() || !sec || sec.querySelector(".nvb")) return;
  const el = document.createElement("div"); el.className = "nvb"; el.setAttribute("role", "group"); el.setAttribute("aria-label", "ملف اليوم");
  el.innerHTML = `<div class="nvx-k" dir="ltr"><span>TODAY'S BRIEF · ${dm(Date.now())}</span><b>ملف اليوم</b></div><ol class="nvb-l"><li class="nvx-wait">…</li></ol>`;
  sec.querySelector(".nvx-frag")?.after(el);
  const d = await briefData(); if (!el.isConnected) return;
  el.querySelector(".nvb-l").innerHTML = lines(d).map(([k, v], i) => `<li><i dir="ltr">${pad(i + 1)}</i><span><em>${k}</em>${v}</span></li>`).join("");
  el.insertAdjacentHTML("beforeend", `<div class="nvb-a"><button type="button" class="nvb-go">ابدي: <bdi>${esc(d.step.t)}</bdi></button><button type="button" class="nvb-more">الملف كامل</button></div>`);
  el.querySelector(".nvb-go").onclick = () => act(d.step);
  el.querySelector(".nvb-more").onclick = () => openBrief();
}
export async function openBrief() {
  const { openSheet, closeSheet } = await import("./ui.js");
  const b = openSheet(`<div class="nvx-sh nvb-sh" dir="rtl"><div class="nvx-k" dir="ltr"><span>TODAY'S BRIEF · ${dm(Date.now())}</span><b>CLASSIFIED · YOU</b></div><h2>ملف اليوم</h2><div class="nvb-full"><p class="nvx-wait">…</p></div></div>`, "full nvx-sheet");
  const d = await briefData(), el = b.querySelector(".nvb-full"); if (!el || !el.isConnected) return;
  el.innerHTML = `<ol class="nvb-l">${lines(d).map(([k, v], i) => `<li><i dir="ltr">${pad(i + 1)}</i><span><em>${k}</em>${v}</span></li>`).join("")}</ol>
    ${d.news.length > 1 ? `<h3>المحاضرات الجديدة</h3><div class="nvb-news">${d.news.slice(0, 6).map((l) => `<button type="button" data-l="${esc(l.id)}"><span dir="ltr">${esc(l.arc)}</span><b dir="auto">${esc(l.t)}</b><small dir="auto">${esc(l.s)}</small></button>`).join("")}</div>` : ""}
    <div class="nvb-a"><button type="button" class="nvb-go" data-st="1">ابدي: <bdi>${esc(d.step.t)}</bdi></button></div>
    <div class="nvb-x"><button type="button" data-x="board">🧵 لوحة الأدلة</button><button type="button" data-x="week">✉️ ملف الأسبوع</button><button type="button" data-x="rec">🗄️ إنجازاتك</button></div>`;
  el.onclick = (e) => {
    const l = e.target.closest("[data-l]"), x = e.target.closest("[data-x]");
    if (e.target.closest("[data-st]")) { closeSheet(); setTimeout(() => act(d.step), 240); }
    else if (l) { closeSheet(); setTimeout(() => import("./lectures.js").then((m) => m.openLectureById(l.dataset.l)), 240); }
    else if (x) { const k = x.dataset.x; closeSheet(); setTimeout(() => (k === "board" ? import("./evidence.js").then((m) => m.open()) : k === "week" ? openWeek() : openRecovered()), 240); }
  };
}

/* ---------- ✉️ ملف الأسبوع (الجمعة: ظرف مختوم للأسبوع اللي فات) ---------- */
const WK = "mucom50.nvx.week";
export async function weekData(ws) {
  const [z, qb, lec] = await Promise.all([zone().catch(() => null), import("./qbank.js").then((m) => m.dayStats()).catch(() => ({ days: {}, okd: {}, okSince: 0 })), lecBrief()]);
  const days = Array.from({ length: 7 }, (_, i) => {
    const t = ws + i * DAY + DAY / 2, k = new Date(t).toDateString();
    return { t, d: DAYS[new Date(t + BG).getUTCDay()], ds: DSH[new Date(t + BG).getUTCDay()], secs: z ? z.daySecs(t) : 0, q: +(qb.days || {})[k] || 0, ok: +(qb.okd || {})[k] || 0 };
  });
  const secs = days.reduce((a, x) => a + x.secs, 0), q = days.reduce((a, x) => a + x.q, 0), ok = days.reduce((a, x) => a + x.ok, 0);
  const acc = qb.okSince && qb.okSince <= ws && q ? Math.round((ok / q) * 100) : null;
  const done = (lec.done || []).filter((l) => l.at >= ws && l.at < ws + 7 * DAY);
  const best = days.reduce((a, x) => (x.secs > a.secs ? x : a), days[0]);
  return { ws, no: weekNo(ws), days, secs, q, acc, done, best, any: secs > 0 || q > 0 || done.length > 0, partial: !!(qb.okSince && qb.okSince > ws && qb.okSince < ws + 7 * DAY) };
}
export const lastWeek = (t = Date.now()) => weekStart(t) - 7 * DAY;
export const weekOpened = (ws) => +(LSg(WK) || 0) >= ws;
/** الرئيسية: ظرف مختوم للأسبوع اللي فات — يبين من الجمعة لحد ما ينفتح (وبس إذا بالأسبوع شي) */
export async function weekCard(sec) {
  if (!on() || !sec || sec.querySelector(".nvw")) return;
  const ws = lastWeek(); if (weekOpened(ws)) return;
  const d = await weekData(ws); if (!d.any || !sec.isConnected || sec.querySelector(".nvw")) return;
  const el = document.createElement("button"); el.type = "button"; el.className = "nvw"; el.setAttribute("aria-label", `ملف الأسبوع ${d.no} وصل — افتحه`);
  el.innerHTML = `<span class="nvx-k" dir="ltr"><span>WEEK ${d.no} · ${dm(ws)}–${dm(ws + 6 * DAY)} · SEALED</span><b>ملف الأسبوع</b></span>
    <span class="nvw-env" aria-hidden="true"><i class="nvw-seal">N</i></span>
    <span class="nvw-t">ظرف الأسبوع اللي فات وصل مختوم — افتحه وشوف شسوّيت</span>`;
  (sec.querySelector(".nvb") || sec.querySelector(".nvx-frag"))?.after(el);
  el.onclick = () => openWeek(ws);
}
export async function openWeek(ws = lastWeek()) {
  const { openSheet } = await import("./ui.js");
  LSs(WK, Math.max(+(LSg(WK) || 0), ws)); document.querySelectorAll(".nvw").forEach((x) => x.remove());
  const b = openSheet(`<div class="nvx-sh nvw-sh" dir="rtl"><p class="nvx-wait">…</p></div>`, "full nvx-sheet");
  const [d, cur] = await Promise.all([weekData(ws), weekData(weekStart())]);
  const el = b.querySelector(".nvw-sh"); if (!el || !el.isConnected) return;
  const max = Math.max(1, ...d.days.map((x) => x.secs));
  el.innerHTML = `<div class="nvx-k" dir="ltr"><span>WEEK ${d.no} · ${dm(ws)}–${dm(ws + 6 * DAY)}</span><b>FILE OPENED</b></div>
    <h2>ملف الأسبوع</h2>
    <div class="nvw-strip" dir="rtl" aria-label="الأيام">${d.days.map((x) => `<span class="${x.secs >= 20 * 60 ? "lit" : x.secs ? "dim" : ""}" title="${esc(x.d)}: ${hm(x.secs)}"><i style="height:${Math.round((x.secs / max) * 100)}%"></i><b>${esc(x.ds)}</b></span>`).join("")}</div>
    <div class="nvw-g">
      <div><b>${hm(d.secs)}</b><small>وقت الدراسة</small></div>
      <div><b>${d.q}</b><small>سؤال حليته</small></div>
      <div><b>${d.acc == null ? "—" : `${d.acc}٪`}</b><small>${d.acc == null ? (d.partial ? "نسبة الصح تبدي تنحسب من هالأسبوع" : "نسبة الصح") : "نسبة الصح"}</small></div>
      <div><b>${d.done.length}</b><small>محاضرة خلصتها</small></div>
    </div>
    <p class="nvw-note">${!d.any ? "هالأسبوع ما انسجّل بيه شي بالمنصة. الأسبوع الجديد ملف جديد." : `أقوى يوم: <b>${esc(d.best.d)}</b> — ${hm(d.best.secs)}.${d.done.length ? ` ختمت: ${d.done.slice(0, 3).map((l) => `<bdi>${esc(l.t)}</bdi>`).join("، ")}${d.done.length > 3 ? "…" : ""}.` : ""}`}</p>
    <div class="nvw-now"><span dir="ltr">THIS WEEK · SO FAR</span><b>${hm(cur.secs)}</b> دراسة · <b>${cur.q}</b> سؤال · <b>${cur.done.length}</b> محاضرة</div>`;
}

/* ---------- 🗄️ إنجازاتك (درج المختوم) ---------- */
export async function openRecovered() {
  const { openSheet, closeSheet } = await import("./ui.js");
  const b = openSheet(`<div class="nvx-sh nvr-sh" dir="rtl"><p class="nvx-wait">…</p></div>`, "full nvx-sheet");
  const L = await lecBrief();
  const el = b.querySelector(".nvr-sh"); if (!el || !el.isConnected) return;
  const G = (L.subs || []).map((s) => ({ s, d: L.done.filter((x) => x.sid === s.id), n: L.all.filter((x) => x.sid === s.id).length })).filter((g) => g.d.length);
  el.innerHTML = `<div class="nvx-k" dir="ltr"><span>THE ARCHIVE · RECOVERED</span><b>${L.done.length} FILES</b></div>
    <h2>إنجازاتك</h2><p class="nvx-p">كل محاضرة تأشّرها «خلصتها» تنحفظ هنا مختومة، برقم أرشيفها ووقت ما خلصتها.</p>
    ${G.length ? G.map((g) => `<section class="nvr-g"><h3><bdi>${esc(g.s.name)}</bdi><small dir="ltr">${g.d.length} / ${g.n}</small></h3>
      ${g.d.map((x) => `<button type="button" class="nvr-f" data-l="${esc(x.id)}"><span class="nvr-arc" dir="ltr">${esc(x.arc)}</span><b dir="auto">${esc(x.t)}</b><em dir="ltr">RECOVERED</em><small>${x.at ? `${dm(x.at)} · ${esc(DAYS[new Date(x.at).getDay()])}` : "مختومة"}</small></button>`).join("")}</section>`).join("")
      : `<p class="nvx-empty">بعدك ما ختمت ولا محاضرة. افتح «المحاضرات» وأشّر «خلصتها» على اللي خلصتها — تنختم وتنحفظ هنا.</p>`}`;
  el.onclick = (e) => { const x = e.target.closest("[data-l]"); if (x) { closeSheet(); setTimeout(() => import("./lectures.js").then((m) => m.openLectureById(x.dataset.l)), 240); } };
}

/* ---------- 🗂️ كارت الدرج (قاعة الأرشيف): ملخص القسم قبل ما ينفتح ---------- */
export async function peek(k) {
  const L = [], Z = await zone().catch(() => null);
  try {
    if (k === "feed") { const a = (S.anns || []).filter((x) => x && x.title); if (a[0]) L.push(`آخر تبليغ: ${a[0].title}`); L.push(a.length ? `${pl(a.length, "تبليغ")} بالسجل هسه` : "ماكو تبليغات فعّالة هسه"); }
    else if (k === "lectures" || k === "rec") {
      const b = await lecBrief();
      if (k === "lectures") { L.push(b.news.length ? `${pl(b.news.length, "محاضرة")} جديدة` : "ماكو محاضرات جديدة"); const last = b.all.find((x) => x.id === b.last); if (last) L.push(`آخر وحدة فتحتها: ${last.t}`); L.push(`ختمت ${b.done.length} من ${b.all.length}`); }
      else { L.push(b.done.length ? `${pl(b.done.length, "محاضرة")} مختومة RECOVERED` : "الدرج فارغ — بعدك ما ختمت محاضرة"); if (b.done[0]) L.push(`آخر وحدة: ${b.done[0].t}`); }
    }
    else if (k === "qbank") { const c = await import("./mistakes.js").then((m) => m.counts()).catch(() => ({ due: 0 })); L.push(c.due ? `${pl(c.due, "غلطة")} مستحقة للمراجعة` : "ماكو أغلاط مستحقة هسه"); L.push("تحدي اليوم: 5 أسئلة جديدة"); }
    else if (k === "study") { if (Z) { L.push(`درست اليوم ${mins(Z.daySecs())} من ${Z.zone().goal || 120} دقيقة`); const s = Z.streak(); if (s) L.push(`السلسلة: ${pl(s, "يوم")}`); } L.push("الزون: تركيز، مراجعة، وامتحاناتك"); }
    else if (k === "info") { const d = await briefData(); L.push(d.exam ? `امتحانك الجاي: ${d.exam.title}` : "ماكو امتحان قريب بالجدول"); L.push("جدولك، درجاتك، ومواعيدك"); }
    else if (k === "tickets") L.push("طلباتك ومراسلاتك ويّا الممثلية");
    else if (k === "music") L.push("أصوات هادئة للتركيز (المنصة تبقى صامتة إلا إذا شغّلتها)");
    else if (k === "hx") L.push("تمرّن على أخذ الهستري خطوة خطوة ويّا Hx50");
    else if (k === "admin") L.push("أدوات الكادر والإدارة");
  } catch {}
  const t = TERMS[k] || ["", ""];
  return { lines: L.slice(0, 3), term: t };
}

/* ---------- 🔴 الختم ---------- */
export function stamp(word = "RECOVERED", sub = "") {
  if (!on() || document.querySelector(".nvx-stamp")) return;
  const el = document.createElement("div"); el.className = "nvx-stamp" + (FX.calm() ? " still" : ""); el.setAttribute("aria-hidden", "true");
  el.innerHTML = `<div class="ns-in"><b dir="ltr">${esc(word)}</b><small dir="ltr">${esc(sub || `MUCOM 50 · ${dm(Date.now())}`)}</small></div>`;
  document.body.appendChild(el); setTimeout(() => el.remove(), FX.calm() ? 1100 : 1550);
}
// للتجربة: لحظة اليوم (نفس اللي بالشاشة)
export const today = () => momentToday();
