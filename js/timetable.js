// جدول الدروس الأسبوعي: المجموعة النظرية (A1/A2/B1/B2) + الكروب العملي (A1–B6) + تناوب الأسابيع الفردية والزوجية
import { S } from "./state.js";
import { $, $$, esc, openSheet } from "./ui.js";
import { GROUPS } from "./data.js";

const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس"];
const KIND = { lec: "محاضرة نظري", lab: "مختبر", clin: "تدريب سريري" };
const LAB_NAME = { ادوية: "مختبر الأدوية", امراض: "مختبر الأمراض", جراثيم: "مختبر الجراثيم", طفيليات: "مختبر الطفيليات", مجتمع: "مختبر طب المجتمع", سريري: "تدريب سريري — طب باطني" };
const LEC_NAME = { ادوية: "أدوية", امراض: "أمراض", طفيليات: "طفيليات", "احياء مجهرية": "أحياء مجهرية", "طب مجتمع": "طب مجتمع", الجراحة: "الجراحة", "الطب الباطني": "الطب الباطني", "اللغة العربية": "اللغة العربية" };
const DAY = 864e5;

let T = null;
// طلب واحد بس حتى لو 13 بطاقة بالرئيسية تريده بنفس اللحظة (1/1/2027: چان كل وحدة تنزّله لحالها)
const FLY = {};
const one = (f) => FLY[f] || (FLY[f] = fetch(f, { cache: "no-cache" }).then((r) => r.json()).catch(() => null).finally(() => { delete FLY[f]; }));
export async function loadTT() { return T || (T = await one("data/timetable.json")); }
// المجموعة النظرية من الكروب العملي: A1–A3 ← A1 نظري، A4–A6 ← A2 نظري (ونفسها لـ B)
export const theoryOf = (sub) => (sub ? sub[0] + (+sub.slice(1) <= 3 ? "1" : "2") : "");
const theoryMembers = (th) => { const n = th[1] === "1" ? [1, 2, 3] : [4, 5, 6]; return n.map((x) => th[0] + x).join("+"); };
const ymd = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const fmt = (d) => `${d.getDate()}/${d.getMonth() + 1}`;
const hh = (h) => { const H = Math.floor(h), m = Math.round((h - H) * 60); return `${H > 12 ? H - 12 : H}:${String(m).padStart(2, "0")}`; };

// الأسبوع اللي يشمل التاريخ (الأحد–الخميس). الجمعة والسبت يحسبون على الأسبوع الجاي
export function weekOf(date = new Date()) {
  if (!T) return null;
  const d = ymd(date);
  for (const w of T.weeks) {
    const st = parse(w.start), en = new Date(st.getTime() + 4 * DAY);
    // من الجمعة اللي قبله لحد الخميس
    if (d >= new Date(st.getTime() - 2 * DAY) && d < new Date(st.getTime() + 5 * DAY)) return { ...w, st, en, inWeek: d >= st && d <= en };
  }
  return null;
}
// العطل الرسمية: data/timetable.json → holidays {"YYYY-MM-DD": "السبب"}
const dkey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const holidayOf = (d) => (T && T.holidays && T.holidays[dkey(d)]) || "";
const holHtml = (h) => `<div class="tt-hol">🏖️ <b>${esc(h)}</b><small>ماكو دوام بهاليوم</small></div>`;
function slotsFor(sub, wk, day, other = false) {
  const g = sub[0], th = theoryOf(sub), oth = th[0] + (th[1] === "1" ? "2" : "1");
  return T.slots.filter((x) => x.g === g && x.day === day && (x.wk === wk || x.wk === "both")
    && ((x.k === "lec" && (x.tgt === th || (other && x.tgt === oth))) || (x.k !== "lec" && x.tgt === sub)))
    .map((x) => ({ ...x, optional: x.k === "lec" && x.tgt !== th }))
    .sort((a, b) => a.s - b.s);
}
const nameOf = (x) => (x.k === "lec" ? LEC_NAME[x.subj] || x.subj : LAB_NAME[x.subj] || x.subj);
const enOf = (x) => (T.names || {})[x.subj] || "";

function item(x, state = "") {
  return `<li class="tt-it ${x.k} ${x.optional ? "opt" : ""} ${state}">
    <div class="tt-time"><b>${hh(x.s)}</b><small>${hh(x.e)}</small></div>
    <div class="tt-body"><strong>${esc(nameOf(x))}</strong><small dir="ltr">${esc(enOf(x))}</small>
      <span class="tt-tags"><i>${KIND[x.k]}</i><i>${x.k === "lec" ? `نظري ${esc(x.tgt)}` : `كروب ${esc(x.tgt)}`}</i>${x.k !== "lec" ? "<i>ساعتين</i>" : ""}${x.optional ? `<i class="o">اختياري — ما ينحسب حضور</i>` : ""}${state === "now" ? `<i class="n">هسه</i>` : state === "next" ? `<i class="n">الجاية</i>` : ""}</span></div>${x.k !== "lec" && (state === "now" || state === "past") ? `<button class="lnk ab-q" data-abs="${esc(x.subj)}">غبت؟</button>` : ""}</li>`;
}

/* ---------- بطاقة «جدولك اليوم» بـ«دراستي» ---------- */
export async function renderToday(el) {
  if (!el) return;
  await loadTT();
  const sub = S.profile && S.profile.subgroup;
  if (!T || !sub) { el.innerHTML = ""; return; }
  const now = new Date();
  // بعد الساعة 2 الظهر، أو بالجمعة والسبت: نعرض أول يوم دوام جاي
  let d = ymd(now), dow = d.getDay();
  if (dow > 4 || now.getHours() >= 14) { do { d = new Date(d.getTime() + DAY); } while (d.getDay() > 4); }
  const w = weekOf(d);
  if (!w) { el.innerHTML = `<div class="attn-ok">انتهت أسابيع الجدول الحالي (العشرة). الجدول الجديد ينضاف هنا أول ما ينزل.</div>`; return; }
  const day = d.getDay(), hol = holidayOf(d), list = hol ? [] : slotsFor(sub, w.type, day);
  const isToday = ymd(now).getTime() === d.getTime();
  const label = isToday ? "اليوم" : ymd(new Date(now.getTime() + DAY)).getTime() === d.getTime() ? "باجر" : DAYS[day];
  const h = now.getHours() + now.getMinutes() / 60;
  let nextMarked = false;
  const items = list.map((x) => {
    let st = "";
    if (isToday) { if (h >= x.s && h < x.e) st = "now"; else if (h >= x.e) st = "past"; else if (!nextMarked) { st = "next"; nextMarked = true; } }
    return item(x, st);
  }).join("");
  el.innerHTML = `<div class="tt-card">
    <header><div><strong>جدولك ${label}</strong><small>${DAYS[day]} ${fmt(d)} · الأسبوع ${semWeek(w)} (${w.type === "odd" ? "فردي" : "زوجي"})</small></div>
      <span class="tt-me">نظري ${esc(theoryOf(sub))} · كروب ${esc(sub)}</span></header>
    ${hol ? holHtml(hol) : list.length ? `<ol class="tt-list">${items}</ol>` : `<p class="muted small pad">ماكو دوام إلك ${label} 🎉</p>`}
    <button class="btn block" id="tt-open">📅 الجدول الأسبوعي الكامل</button></div>`;
  $("#tt-open", el).onclick = () => openWeek();
  $$("[data-abs]", el).forEach((b) => (b.onclick = async () => (await import("./absence.js")).quickAbsent(b.dataset.abs)));
}

// المحاضرة الجاية (أو الحالية) للطالب — لبطاقة «يومي»
export async function nextSlot() {
  await loadTT(); const sub = S.profile && S.profile.subgroup; if (!T || !sub) return null;
  const now = new Date(), h = now.getHours() + now.getMinutes() / 60;
  for (let i = 0; i < 8; i++) {
    const d = new Date(ymd(now).getTime() + i * DAY); if (d.getDay() > 4) continue;
    const w = weekOf(d); if (!w || !w.inWeek || holidayOf(d)) continue;
    const x = slotsFor(sub, w.type, d.getDay()).filter((y) => !y.optional).find((y) => i > 0 || h < y.e);
    if (x) return { name: nameOf(x), en: enOf(x), kind: KIND[x.k], tgt: x.tgt, time: `${hh(x.s)}–${hh(x.e)}`, now: i === 0 && h >= x.s, when: i === 0 ? "اليوم" : i === 1 ? "باجر" : DAYS[d.getDay()] };
  }
  return null;
}

// كل محاضرات الطالب من اليوم لآخر الكورس — لتصديرها لتقويم التلفون
export async function classEvents(sub = S.profile && S.profile.subgroup) {
  await loadTT(); if (!T || !sub) return [];
  const out = [], last = parse(T.weeks[T.weeks.length - 1].start).getTime() + 5 * DAY;
  const at = (d, h) => { const x = new Date(d); x.setHours(Math.floor(h), Math.round((h % 1) * 60), 0, 0); return x; };
  for (let t = ymd(new Date()).getTime(); t <= last; t += DAY) {
    const d = new Date(t); if (d.getDay() > 4) continue;
    const w = weekOf(d); if (!w || !w.inWeek || holidayOf(d)) continue;
    slotsFor(sub, w.type, d.getDay()).filter((x) => !x.optional).forEach((x) => out.push({ title: `${nameOf(x)} — ${KIND[x.k]}`, desc: enOf(x), start: at(d, x.s), end: at(d, x.e) }));
  }
  return out;
}

/* ---------- الجدول الأسبوعي الكامل ---------- */
export async function openWeek(start = null) {
  await loadTT(); if (!T) return;
  let sub = (S.profile && S.profile.subgroup) || "A1", other = false;
  const cur = weekOf(new Date()) || { n: 1 };
  let wi = Math.max(0, T.weeks.findIndex((w) => w.n === (start || cur.n)));
  let day = new Date().getDay(); if (day > 4) day = 0;
  const b = openSheet(`<div class="tt-week"><h2>الجدول الأسبوعي</h2><div id="ttw"></div></div>`, "full");
  const draw = () => {
    const w = T.weeks[wi], st = parse(w.start), en = new Date(st.getTime() + 4 * DAY);
    const hol = holidayOf(new Date(st.getTime() + day * DAY)), list = hol ? [] : slotsFor(sub, w.type, day, other);
    $("#ttw", b).innerHTML = `
      <div class="tt-nav"><button class="btn sm" id="wp" ${wi ? "" : "disabled"}>→ السابق</button>
        <div><strong>الأسبوع ${semWeek(w)} · ${w.type === "odd" ? "فردي" : "زوجي"}</strong><small>${fmt(st)} – ${fmt(en)}${w.n === cur.n ? " · هذا الأسبوع" : ""}</small></div>
        <button class="btn sm" id="wn" ${wi < T.weeks.length - 1 ? "" : "disabled"}>اللاحق ←</button></div>
      <div class="two"><label class="field"><span>الكروب العملي</span><select id="tsub">${GROUPS.map((g) => `<option ${g === sub ? "selected" : ""}>${g}</option>`).join("")}</select></label>
        <div class="tt-gr"><small>مجموعتك النظرية</small><b>${esc(theoryOf(sub))}</b><small>(${esc(theoryMembers(theoryOf(sub)))} عملي)</small></div></div>
      <div class="seg tt-days">${DAYS.map((n, i) => `<button class="seg-b ${i === day ? "on" : ""} ${holidayOf(new Date(st.getTime() + i * DAY)) ? "hol" : ""}" data-d="${i}">${n}<small>${holidayOf(new Date(st.getTime() + i * DAY)) ? "عطلة" : fmt(new Date(st.getTime() + i * DAY))}</small></button>`).join("")}</div>
      ${hol ? holHtml(hol) : list.length ? `<ol class="tt-list">${list.map((x) => item(x)).join("")}</ol>` : `<p class="muted small pad">ماكو دوام بهاليوم.</p>`}
      <label class="switch mt"><input type="checkbox" id="toth" ${other ? "checked" : ""}><i></i><span>اعرض محاضرات المجموعة النظرية الثانية (حضورها اختياري)</span></label>
      <p class="muted small mt">${esc(T.place)}. المحاضرة ساعة، والمختبر والتدريب السريري ساعتين. الحضور والغياب والكوزات تنحسب على المجموعة المعنية بالمحاضرة بس.</p>`;
    $("#wp", b).onclick = () => { wi--; draw(); }; $("#wn", b).onclick = () => { wi++; draw(); };
    $("#tsub", b).onchange = (e) => { sub = e.target.value; draw(); };
    $("#toth", b).onchange = (e) => { other = e.target.checked; draw(); };
    $$("[data-d]", b).forEach((x) => (x.onclick = () => { day = +x.dataset.d; draw(); }));
  };
  draw();
}

/* ---------- للمساعد الذكي: جدول الطالب كنص ---------- */
export async function ttContext() {
  await loadTT();
  const sub = S.profile && S.profile.subgroup; if (!T || !sub) return "";
  const w = weekOf(new Date()); if (!w) return "";
  const idx = T.weeks.findIndex((x) => x.n === w.n), nxt = T.weeks[idx + 1];
  const wk = (ww) => DAYS.map((n, i) => holidayOf(new Date(parse(ww.start).getTime() + i * DAY)) ? `${n}: ${holidayOf(new Date(parse(ww.start).getTime() + i * DAY))} — ماكو دوام` : `${n}: ${slotsFor(sub, ww.type, i).map((x) => `${hh(x.s)}-${hh(x.e)} ${nameOf(x)}`).join("، ") || "ماكو"}`).join("\n");
  return `[جدول الطالب — نظري ${theoryOf(sub)}، كروب ${sub}]\nالأسبوع ${semWeek(w)} (${w.type === "odd" ? "فردي" : "زوجي"}) يبدأ ${w.start}:\n${wk(w)}${nxt ? `\nالأسبوع ${semWeek(nxt)} (${nxt.type === "odd" ? "فردي" : "زوجي"}) يبدأ ${nxt.start}:\n${wk(nxt)}` : ""}`;
}

/* ---------- الامتحانات الفصلية ---------- */
// امتحانات الأسبوع الكامل تصير بوقت مختبر الطالب: نحسب يومه وساعته من الجدول
let X = null, X0 = null, XS = "";
export async function loadExams() {
  if (!X0) X0 = await one("data/exams.json");
  if (!X0) return (X = null);
  // 🎛️ تعديلات «المتحكم» (config/public.exo) فوك الجدول الرسمي — صفر قراءات (config/public محمّلة من البداية)
  const exo = (S.pub && Array.isArray(S.pub.exo) && S.pub.exo) || [], sig = JSON.stringify(exo);
  if (!X || sig !== XS) { XS = sig; X = { ...X0, exams: applyExo(X0.exams || [], exo) }; }
  return X;
}
// مفتاح ثابت لكل امتحان من الجدول الرسمي (العنوان + يوم البداية الأصلي)
export const exKey = (e) => `${e.title}~${e.start}`;
const dPlus = (s, n) => { const d = new Date(s + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dDiff = (a, b) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);
const okDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));
// exo = [{op: "mod"|"off"|"add", k, start?, end?, title?, s?, e?}] بالترتيب (نفس المنطق بـ .github/scripts/auto.py)
//   mod: يوم جديد (مواعيد الكروبات ovr تنزاح بنفس الفرق) أو عنوان · off: ينلغي · add: امتحان جديد لكل الدفعة بيوم
export function applyExo(exams, exo) {
  const L = exams.map((e) => ({ ...e, k: exKey(e) }));
  for (const o of exo || []) {
    if (!o || typeof o !== "object") continue;
    if (o.op === "add") { if (o.title && okDay(o.start)) L.push({ title: String(o.title).slice(0, 80), start: o.start, end: okDay(o.end) && o.end >= o.start ? o.end : o.start, all: true, ...(o.s != null && o.e != null ? { s: +o.s, e: +o.e } : {}), k: String(o.k || ""), ctl: "add" }); continue; }
    const e = L.find((x) => x.k === o.k); if (!e) continue;
    if (o.op === "off") { e.off = 1; continue; }
    if (o.op !== "mod") continue;
    if (okDay(o.start) && o.start !== e.start) {
      const n = dDiff(e.start, o.start);
      if (e.ovr) e.ovr = Object.fromEntries(Object.entries(e.ovr).map(([g, v]) => [g, v && okDay(v.date) ? { ...v, date: dPlus(v.date, n) } : v]));
      e.end = okDay(o.end) && o.end >= o.start ? o.end : dPlus(e.end, n); e.start = o.start; e.ctl = "mod";
    } else if (okDay(o.end) && o.end >= e.start && o.end !== e.end) { e.end = o.end; e.ctl = "mod"; }
    if (o.title) e.title = String(o.title).slice(0, 80);
  }
  return L.filter((e) => !e.off);
}
export const semWeek = (w) => (w ? w.n + ((T && T.semWeekOffset) || 0) : 0);
export async function examsFor(sub = S.profile && S.profile.subgroup) {
  await Promise.all([loadTT(), loadExams()]);
  if (!X) return [];
  return X.exams.map((e) => {
    const st = parse(e.start), en = parse(e.end), x = { ...e, st, en, multi: e.start !== e.end };
    // e.all = كل الدفعة تمتحن بيوم واحد (مو كل كروب بيوم مختبره — حسن 2026-12-11: الأمراض العملي 21/12).
    //   الساعة اختيارية (e.s/e.e)؛ بدونها يبين اليوم بس، وينتهي 2 الظهر.
    //   e.t (اختياري): الوقت كنص بدل «9:00–2:00» — مثلاً «9:00 الصبح (مبدئي) · كل الدفعة بالمجاميع» (الأمراض العملي 21/12، حسن 15/12)
    if (e.all) { if (e.s != null && e.e != null) x.my = { date: st, s: e.s, e: e.e, lab: LAB_NAME[e.lab] || "", all: true, ...slotLbl(e, e) }; }
    else if (T && sub) {
      // امتحان بوقت المختبر: يوم الطالب وساعته من الجدول — بس إذا يطيح ضمن أيام الامتحان.
      //   (امتحان «الاثنين–الأربعاء» ومختبرك الأحد أو الخميس = ما نخمّن؛ يبين المدى لحد ما ينكتب موعد كروبك بـ ovr)
      const sl = e.lab && T.slots.find((s) => s.k !== "lec" && s.subj === e.lab && s.tgt === sub && s.g === sub[0]);
      if (sl) { const sun = new Date(st.getTime() - st.getDay() * DAY), d = new Date(sun.getTime() + sl.day * DAY); if (d >= st && d <= en) x.my = { date: d, s: sl.s, e: sl.e, lab: LAB_NAME[sl.subj] }; }
      // موعد كروب معيّن من الفرع (معدّل، أو توزيع الكروبات على أيام الامتحان) — يمشي حتى بدون مختبر
      //   e.dist = توزيع الفرع الرسمي (مو تعديل): moved يبقى false حتى ما ينكتب «موعد معدّل»، و room = المختبر اللي يمتحن بيه الكروب
      const o = (e.ovr || {})[sub]; if (o) x.my = { date: parse(o.date), s: o.s, e: o.e, lab: LAB_NAME[e.lab] || "", room: String(o.room || ""), moved: !e.dist, dist: !!e.dist, ...slotLbl(e, o) };
    }
    // وقت العد التنازلي: موعد الطالب بالمختبر إذا معروف، وإلا بداية يوم الامتحان
    x.at = x.my ? new Date(x.my.date).setHours(Math.floor(x.my.s), Math.round((x.my.s % 1) * 60), 0, 0) : st.getTime();
    // انتهاؤه: نهاية موعد الطالب إذا معروف، وإلا 2 الظهر من آخر يوم (اليوم الدراسي يخلص 2 الظهر — طلب حسن 2026-12-09)
    x.endAt = (x.my ? new Date(x.my.date).setHours(Math.floor(x.my.e), Math.round((x.my.e % 1) * 60), 0, 0) : new Date(en).setHours(14, 0, 0, 0));
    return x;
  }).sort((a, b) => a.at - b.at);
}
// 🕗 وجبة الكروب من تبليغ الفرع (e.batch[o.b]) أو نص خاص بالكروب (o.t): يبين بدل «8:00–10:00».
//   بالتبليغ وقت البداية بس (الوجبة الثانية «فور انتهاء الأولى — 9:00 تقريباً»)، فالنهاية ما تنعرض:
//   s = البداية (للعد التنازلي والترتيب)، e = نهاية النافذة (للحالة «هسة/خلص» واختفاء 2 الظهر) — ما تنكتب للطالب.
//   bn = اسم الوجبة، t = الوقت كنص، ts = نسخة قصيرة للشارات («⏳ باچر 9:00 تقريباً»)
function slotLbl(e, o) {
  const b = (e.batch || {})[o.b] || {}, t = String(o.t || b.t || "");
  return t ? { b: +o.b || 0, bn: String(b.n || ""), t, ts: String(o.ts || b.ts || b.t || "") } : {};
}
export const slotTxt = (my) => (my.t ? `${my.bn ? my.bn + " · " : ""}${my.t}` : `${hh(my.s)}–${hh(my.e)}`);
const fmtBase = (x) => x.my && x.my.t
  ? `${DAYS[x.my.date.getDay()]} ${fmt(x.my.date)} · ${slotTxt(x.my)}${x.my.room ? ` · ${x.my.room}` : ""}`
  : x.my
  ? `${DAYS[x.my.date.getDay()]} ${fmt(x.my.date)} · ${hh(x.my.s)}–${hh(x.my.e)} ${x.my.all ? "· كل الدفعة" : x.my.moved || x.my.dist ? "موعد كروبك" : `بوقت ${x.my.lab} مالتك`}${x.my.room ? ` · ${x.my.room}` : ""}`
  : x.multi ? `${DAYS[x.st.getDay()] && DAYS[x.en.getDay()] ? `${DAYS[x.st.getDay()]}–${DAYS[x.en.getDay()]} · ` : ""}${fmt(x.st)} – ${fmt(x.en)}` : `${DAYS[x.st.getDay()] || ""} ${fmt(x.st)}${x.all ? " · كل الدفعة" : ""}`;
// 🔁 موعد تغيّر من «المتحكم» يطلع جنب الموعد بكل مكان
export const fmtExamWhen = (x) => fmtBase(x) + (x.ctl === "mod" ? " · 🔁 موعد جديد" : "");
export async function examsContext() {
  const L = await examsFor().catch(() => []);
  return L.length ? `[جدول الامتحانات الفصلية (موحّد لـ A وB؛ امتحان المختبر يصير بوقت مختبر الطالب إذا يطيح ضمن أيامه، وإلا حسب توزيع الفرع — إذا ماكو موعد طالب، يومه مو معروف بعد)]\n${L.map((x) => `Week ${x.week} | ${x.title} | ${x.start}${x.multi ? " → " + x.end : ""}${x.all ? " | كل الدفعة بيوم واحد" : ""}${x.my ? " | موعد الطالب: " + fmtExamWhen(x) : ""}${x.endAt < Date.now() ? " | خلص" : x.notice ? ` | تبليغ الفرع ${x.notice.date}: ${x.notice.head} ${(x.notice.items || []).join(" ")}` : ""}`).join("\n")}` : "";
}
