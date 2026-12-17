// 🎛️ «المتحكم» — لحسن بس (دور ممثل + كود V1): يتحكم بالمنصة من داخلها بدون ما يرجع لـ Claude (طلبه 15/12).
//   ⚡ مفاتيح (الطوارئ + بطاقات الرئيسية) · 📌 شريط تنبيه · 🤖 أتمتة (.github/scripts/auto.py كل نص ساعة من GitHub)
//   ⏰ أوامر مجدولة · 📅 تعديل جدول الامتحانات (config/public.exo فوك data/exams.json — applyExo بـ timetable.js)
//   وأوامر بالكلام بـ«🤖 مساعد الإدارة» (opsai.js): كل أمر كارت، وما يتنفذ إلا بدوسة، وينكتب بسجل العمليات.
//   🔒 م3: الأسماء والأكواد تتبدّل بالتلفون بـ @P1… قبل ما توصل الذكاء الاصطناعي، وترجع أسماء بالتلفون بس.
//   الكتابة على config/public (القواعد الحالية تسمح للكادر) و users/{uid} (الأدوار: القواعد تسمح للممثل بس).
//   صفر قراءات للطلاب: config/public محمّلة من بداية المنصة. حسن يقرا نسخة جديدة منها قبل كل تغيير (قراءة وحدة) حتى ما يكتب فوك شي قديم.
import { S, isOwner, audit, isGone } from "./state.js";
import { NOW, ROLES, GROUPS, TARGETS } from "./data.js";
import { $, $$, esc, toast, openSheet, closeSheet, confirmClick, normName, nameTokens, targetLabel } from "./ui.js";

/* ---------- المفاتيح: on = الخاصية شغّالة ---------- */
// emg = مفاتيح الطوارئ نفسها (health.js، true = موقوفة) · off = بطاقات الرئيسية (ctl.off)
const SW = [
  ["reg", "📝 التسجيل الجديد", "طلبات التسجيل الجديدة (الحسابات الموجودة ما تتأثر)", "emg"],
  ["ai", "✨ الذكاء الاصطناعي للطلاب", "المساعد والشرح الجديد (الشرح الجاهز يبقى يفتح)", "emg"],
  ["up", "📤 رفع الطلاب", "صور وملاحظات وأسئلة من الطلاب (الكادر يرفع عادي)", "emg"],
  ["league", "🏆 الدوري والجزيرة", "كتابات الدوري وتحدي الجزيرة", "emg"],
  ["council", "🧑‍⚕️ مراجعة النماذج لبعضها", "النموذج الثاني اللي يراجع أجوبة المساعد", "emg"],
  ["gemma", "🧠 نموذج Gemma", "النموذج الاحتياطي على نفس مفتاح Gemini", "emg"],
  ["fun", "☕ «استراحة قصيرة»", "الألعاب الصغيرة بآخر الرئيسية", "off"],
  ["xmas", "🎄 بطاقة الأعياد", "كارت الأعياد بالرئيسية (يفتح صفحة الأعياد)", "off"],
  ["santa", "🎅 Secret Santa", "شارة Secret Santa بالرئيسية", "off"],
  ["fw", "🎆 ألعاب رأس السنة", "شارة الألعاب النارية (31/12 و1/1)", "off"]
];
const SWK = Object.fromEntries(SW.map((x) => [x[0], x]));
const pub = () => S.pub || (S.pub = {});
const offL = (p = pub()) => (p.ctl && Array.isArray(p.ctl.off) ? p.ctl.off : []);
export const swOn = (k, p = pub()) => (SWK[k][3] === "emg" ? !(p.emg && p.emg[k]) : !offL(p).includes(k));
// ctl ينكتب دايماً كامل (الدمج ما يمسح المفاتيح — والشريط المشال ينكتب null صريح)
const ctlFull = (p = pub(), x = {}) => ({ note: (p.ctl && p.ctl.note) || null, off: offL(p), ...x });
const swPatch = (k, on, p = pub()) => SWK[k][3] === "emg"
  ? { emg: { ...(p.emg || {}), [k]: !on } }
  : { ctl: ctlFull(p, { off: on ? offL(p).filter((x) => x !== k) : [...new Set([...offL(p), k])] }) };

/* ---------- الوقت ---------- */
const DAYN = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const p2 = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const today = () => ymd(new Date());
const isDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || "")) && !isNaN(Date.parse(s + "T12:00:00"));
const dayTs = (s) => new Date(s + "T12:00:00").getTime();
const plusDay = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return ymd(d); };
const defDay = () => (isGone(dayTs(today())) ? plusDay(today(), 1) : today()); // بعد 2 الظهر ← باچر (م11)
const dm = (s) => { const d = new Date(s + "T12:00:00"); return `${DAYN[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`; };
const per = (h) => (h < 5 ? "بالليل" : h < 12 ? "الصبح" : h < 14 ? "الظهر" : h < 17 ? "العصر" : "المسا");
const hName = (h) => `${h % 12 || 12} ${per(h)}`;
const clock = (ms) => { const d = new Date(ms); return `${DAYN[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1} · ${d.getHours() % 12 || 12}:${p2(d.getMinutes())} ${per(d.getHours())}`; };
const isoLocal = (ms) => { const d = new Date(ms); return `${ymd(d)}T${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const HOURS = Array.from({ length: 18 }, (_, i) => i + 6); // 6 الصبح ← 11 بالليل

/* ---------- القراءة والكتابة ---------- */
async function fresh() { try { const p = await S.api.get("config/public"); if (p) S.pub = { ...pub(), ...p }; } catch {} return pub(); }
async function put(patch, act, detail) {
  await S.api.set("config/public", patch, true);
  Object.assign(pub(), patch);
  try { localStorage.setItem("mucom50.pub", JSON.stringify(S.pub)); } catch {}
  audit(act, "config/public", `${detail} (🎛️ المتحكم)`);
  refresh();
}

/* ---------- شريط التنبيه (ctl.note = {t, d, at}) — يختفي 2 الظهر من يوم d ---------- */
const noteNow = (p = pub()) => { const n = p.ctl && p.ctl.note; return n && n.t && isDay(n.d) && !isGone(dayTs(n.d)) ? n : null; };
async function setNote(t, d) {
  t = String(t || "").replace(/\s+/g, " ").trim().slice(0, 200);
  if (t && (!isDay(d) || isGone(dayTs(d)))) throw new Error("اختار يوم ما خلص — الشريط يختفي 2 الظهر من آخر يوم");
  const p = await fresh();
  await put({ ctl: ctlFull(p, { note: t ? { t, d, at: Date.now() } : null }) }, "ctl_note", t ? `«${t.slice(0, 60)}» لحد ${d}` : "شيل الشريط");
}

/* ---------- الأتمتة (auto = {exam: {on, h}, sum: {on, h}}) — تشتغل من .github/scripts/auto.py ---------- */
const AU = [
  ["exam", "⏰ تذكير الامتحانات", "إشعار لكل الدفعة مساء اليوم اللي قبل أي امتحان (من الجدول ويا تعديلاتك)", 20],
  ["sum", "📋 ملخصك اليومي", "إشعار لتلفونك بس: كم حساب ينتظر موافقة، كم طلب مفتوح، وكم تسجيل جديد", 21]
];
const AUK = Object.fromEntries(AU.map((x) => [x[0], x]));
const auOf = (k, p = pub()) => { const a = (p.auto && p.auto[k]) || {}; return { on: !!a.on, h: Number.isInteger(a.h) && a.h >= 0 && a.h < 24 ? a.h : AUK[k][3] }; };
async function setAuto(k, v) {
  const p = await fresh(), cur = auOf(k, p), nx = { on: v.on == null ? cur.on : !!v.on, h: Number.isInteger(+v.h) && +v.h >= 0 && +v.h < 24 && v.h !== "" && v.h != null ? +v.h : cur.h };
  await put({ auto: { ...Object.fromEntries(AU.map(([x]) => [x, auOf(x, p)])), [k]: nx } }, "ctl_auto", `${AUK[k][1]}: ${nx.on ? `تشغيل ${hName(nx.h)}` : "إطفاء"}`);
  return nx;
}

/* ---------- الأوامر المجدولة (jobs = [{id, at, k, on, t?, d?}]) — auto.py ينفذها بحدود نص ساعة ---------- */
const JK = [...SW.map((x) => x[0]), "note"];
const doneOf = (p = pub()) => (p.autoRun && Array.isArray(p.autoRun.done) ? p.autoRun.done : []);
const pendingJobs = (p = pub()) => (Array.isArray(p.jobs) ? p.jobs : []).filter((j) => j && j.id && +j.at && !doneOf(p).includes(j.id)).sort((a, b) => a.at - b.at);
const jobTxt = (j) => (j.k === "note" ? (j.on && j.t ? `📌 شريط: «${j.t}»` : "📌 شيل شريط التنبيه") : `${SWK[j.k] ? SWK[j.k][1] : j.k}: ${j.on ? "يشتغل" : "يتطفّى"}`);
async function addJob(j) {
  if (!JK.includes(j.k)) throw new Error("الأمر مو معروف");
  if (!(+j.at > Date.now() + 60e3)) throw new Error("الوقت لازم يكون بالمستقبل");
  if (+j.at > Date.now() + 60 * 864e5) throw new Error("الأمر المجدول لحد شهرين بالكثير");
  if (j.k === "note" && j.on && !(j.t && isDay(j.d))) throw new Error("شريط التنبيه يحتاج نص ويوم");
  const p = await fresh(), L = pendingJobs(p);
  if (L.length >= 20) throw new Error("20 أمر مجدول بالكثير — ألغي واحد أول");
  const x = { id: "j" + Date.now().toString(36), at: +j.at, k: j.k, on: !!j.on, ...(j.k === "note" && j.on ? { t: String(j.t).slice(0, 200), d: j.d } : {}) };
  await put({ jobs: [...L, x] }, "ctl_job", `${jobTxt(x)} ← ${clock(x.at)}`);
  return x;
}
async function delJob(id) {
  const p = await fresh(), L = pendingJobs(p), j = L.find((x) => x.id === id);
  await put({ jobs: L.filter((x) => x.id !== id) }, "ctl_job", `إلغاء: ${j ? jobTxt(j) : id}`);
}

/* ---------- تعديلات جدول الامتحانات (exo = [{op, k, start?, end?, title?, at}]) ---------- */
const exoOf = (p = pub()) => (Array.isArray(p.exo) ? p.exo : []);
const origOf = (k) => { const i = String(k || "").lastIndexOf("~"); return i > 0 ? { title: k.slice(0, i), start: k.slice(i + 1) } : null; };
async function exams() { const T = await import("./timetable.js"); const X = await T.loadExams(); return X ? X.exams : []; }
async function addExo(o, txt) {
  const p = await fresh(), L = exoOf(p);
  if (L.length >= 60) throw new Error("التعديلات كثيرة (60) — رجّع شي قديم أول");
  await put({ exo: [...L, { ...o, at: Date.now() }] }, "ctl_exam", txt);
}
async function restoreExam(k) {
  const p = await fresh();
  await put({ exo: exoOf(p).filter((o) => o.k !== k) }, "ctl_exam", `رجوع للجدول الرسمي: ${(origOf(k) || {}).title || k}`);
}
const near = (s) => isDay(s) && Math.abs(dayTs(s) - Date.now()) < 200 * 864e5; // حماية من سنة غلط
async function examOp(a) {
  const L = await exams();
  if (a.op === "add") {
    const title = String(a.title || "").trim().slice(0, 80);
    if (!title || !near(a.start)) throw new Error("الامتحان الجديد يحتاج عنوان ويوم صحيح");
    const end = isDay(a.end) && a.end >= a.start ? a.end : a.start;
    await addExo({ op: "add", k: "x" + Date.now().toString(36), title, start: a.start, end }, `امتحان جديد: ${title} ${a.start}${end !== a.start ? "–" + end : ""}`);
    return `انضاف ${title} — ${dm(a.start)}`;
  }
  if (a.op === "restore") { if (!exoOf().some((o) => o.k === a.k)) throw new Error("هذا الامتحان ما بيه تعديل"); await restoreExam(a.k); return "رجع للجدول الرسمي"; }
  const e = L.find((x) => x.k === a.k); if (!e) throw new Error("ما لگيت هالامتحان بالجدول");
  if (a.op === "cancel") { await addExo({ op: "off", k: e.k }, `إلغاء: ${e.title} ${e.start}`); return `انلغى ${e.title}`; }
  if (a.op === "move") {
    if (!near(a.start)) throw new Error("اليوم الجديد مو صحيح");
    const end = isDay(a.end) && a.end >= a.start ? a.end : "";
    await addExo({ op: "mod", k: e.k, start: a.start, ...(end ? { end } : {}), ...(a.title ? { title: String(a.title).slice(0, 80) } : {}) }, `${e.title}: ${e.start} ← ${a.start}${end ? "–" + end : ""}`);
    return `${e.title} صار ${dm(a.start)}`;
  }
  throw new Error("أمر امتحان مو معروف");
}

/* ---------- 🔒 الأسماء ← @P1 (بالتلفون بس) ---------- */
let IDX = null; const PT = new Map(), PK = new Map();
function idx() {
  const U = S.users || [];
  if (IDX && IDX.n === U.length) return IDX;
  const m = new Map(), codes = new Map();
  U.forEach((u) => {
    const t = nameTokens(u.name); if (t.length >= 2) { const a = m.get(t[0]) || []; a.push({ uid: u.uid, t }); m.set(t[0], a); }
    const c = String(u.code || "").toUpperCase(); if (c && !GROUPS.includes(c)) codes.set(c, u.uid);
  });
  return (IDX = { m, codes, n: U.length });
}
function tokFor(uids) {
  const key = [...uids].sort().join(","); if (PK.has(key)) return PK.get(key);
  const t = "@P" + (PT.size + 1); PT.set(t, { uids: [...uids] }); PK.set(key, t); return t;
}
// كلمات الرسالة ويا مواقعها؛ «عبد الله»/«أبو بكر» = كلمة وحدة مثل nameTokens
function words(text) {
  const W = [], re = /[^\s،؛,.!?؟:()«»"'\/\\\-–—]+/g; let x;
  while ((x = re.exec(text))) W.push({ s: x.index, e: x.index + x[0].length, raw: x[0], n: normName(x[0]) });
  for (let i = 0; i < W.length - 1; i++) if (W[i].n === "عبد" || W[i].n === "ابو") { W[i] = { ...W[i], e: W[i + 1].e, n: W[i].n + W[i + 1].n }; W.splice(i + 1, 1); }
  return W;
}
// اسم ثنائي على الأقل (أو كود حساب) ← @Pn — نفس الشخص نفس الرمز طول المحادثة
export function redact(text) {
  text = String(text || ""); if (!text || !(S.users || []).length) return text;
  const { m, codes } = idx(), W = words(text); let out = "", last = 0;
  for (let i = 0; i < W.length; i++) {
    const code = codes.get(W[i].raw.toUpperCase());
    if (code && /\d/.test(W[i].raw)) { out += text.slice(last, W[i].s) + tokFor([code]); last = W[i].e; continue; }
    let n = W[i].n, off = 0;
    if (!m.has(n) && /^[ولب]/.test(n) && m.has(n.slice(1))) { n = n.slice(1); off = 1; } // «واحمد» / «لزينب»
    const C = m.get(n); if (!C) continue;
    let best = 0, who = [];
    for (const c of C) {
      let k = 1; while (k < c.t.length && i + k < W.length && W[i + k].n === c.t[k]) k++;
      if (k >= 2) { if (k > best) { best = k; who = [c.uid]; } else if (k === best) who.push(c.uid); }
    }
    if (!best) continue;
    out += text.slice(last, W[i].s + off) + tokFor(who); last = W[i + best - 1].e; i += best - 1;
  }
  return out + text.slice(last);
}
const uOf = (uid) => (S.users || []).find((u) => u.uid === uid);
const who = (p) => { const t = PT.get(String(p || "").trim()); return t ? t.uids.map(uOf).filter(Boolean) : []; };
const short = (u) => nameTokens(u.name).length ? String(u.name).trim().split(/\s+/).slice(0, 2).join(" ") : "";
export const unredact = (text) => String(text || "").replace(/@P\d+/g, (t) => { const L = who(t); return L.length === 1 ? L[0].name : L.length ? `${short(L[0])} (؟)` : t; });

/* ---------- لقطة الحالة للمساعد (حسن بس) — بدون أسماء ---------- */
export async function snap() {
  const p = pub(), n = noteNow(p), X = await exams().catch(() => []), t0 = today();
  return {
    switches: Object.fromEntries(SW.map(([k, t]) => [k, { name: t, on: swOn(k, p) }])),
    note: n ? { text: n.t, until: n.d } : null,
    automation: Object.fromEntries(AU.map(([k, t]) => [k, { name: t, ...auOf(k, p) }])),
    scheduled: pendingJobs(p).map((j) => ({ id: j.id, at: isoLocal(j.at), k: j.k, on: !!j.on })),
    exams: X.filter((e) => e.end >= t0).map((e) => ({ k: e.k, title: e.title, start: e.start, end: e.end, changed: !!e.ctl })),
    cancelledExams: exoOf(p).filter((o) => o.op === "off").map((o) => ({ k: o.k })),
    announcements: (S.anns || []).slice(0, 15).map((a) => ({ id: a.id, title: redact(a.title || ""), pinned: !!a.pinned }))
  };
}
export const sys = () => { const d = new Date(); return `

🎛️ «المتحكم» (CTL-v1): اللي يحجي وياك هسة حسن، مالك المنصة. يكدر يتحكم بالمنصة بأوامر إضافية — كل أمر يطلع كارت وما يتنفذ إلا بدوسته:
- {"type":"role","p":"@P1","role":"admin|assistant|leader|student","group":"A1"} — تغيير دور حساب (group ويا leader بس). admin = ممثل بكل الصلاحيات، assistant = مساعد (كل شي إلا تغيير الأدوار).
- {"type":"perm","p":"@P1","on":true} — صلاحية «🎓 مشرف» (يضيف ويعدّل المحتوى الأكاديمي) لطالب أو قائد.
- {"type":"status","p":"@P1","status":"approved|rejected"} — قبول (إذا اسمه مطابق للقائمة الرسمية) أو رفض حساب.
- {"type":"switch","k":"${SW.map((x) => x[0]).join("|")}","on":true} — on=true الخاصية تشتغل، false تتطفّى. (fun/xmas/santa/fw بطاقات بالرئيسية)
- {"type":"note","text":"...","until":"YYYY-MM-DD"} — شريط تنبيه فوك الرئيسية لكل الطلاب، يختفي 2 الظهر من يوم until. text فارغ = شيل الشريط.
- {"type":"auto","k":"exam|sum","on":true,"h":20} — أتمتة: exam = إشعار لكل الدفعة مساء اليوم اللي قبل أي امتحان، sum = ملخص يومي لحسن. h ساعة بغداد (6–23).
- {"type":"job","at":"YYYY-MM-DDTHH:MM","k":"<مفتاح من switch أو note>","on":false,"text":"...","until":"YYYY-MM-DD"} — أمر مجدول يتنفذ وحده بحدود نص ساعة من وقته (text/until ويا note بس).
- {"type":"exam","op":"move|cancel|restore|add","k":"<k من exams>","start":"YYYY-MM-DD","end":"YYYY-MM-DD","title":"..."} — تعديل جدول الامتحانات (add يحتاج title و start بدون k؛ restore يرجّع الجدول الرسمي).
- {"type":"pin","id":"<id تبليغ>","on":true} و {"type":"del_ann","id":"<id تبليغ>"} — تثبيت/إلغاء تثبيت أو حذف تبليغ.
- {"type":"poll","question":"...","options":["...","..."],"target":"all","closes":"YYYY-MM-DD"} — مسودة استبيان تنفتح للمراجعة.
- announce يقبل كمان "publishAt":"YYYY-MM-DDTHH:MM" (بغداد) للنشر بموعد.
الأسماء والأكواد محجوبة: كل شخص يذكره حسن يوصلك رمز @P1، @P2… استعمل نفس الرمز بالأمر وبالرد. إذا ذكر شخص بدون رمز، قله يكتب الاسم الثنائي على الأقل.
ما تكدر تغيّر كود المنصة أو تصميمها أو قواعد Firebase — إذا طلبها قل «هذا يحتاج Claude».
التواريخ: اليوم ${today()} (${DAYN[d.getDay()]})، الساعة ${p2(d.getHours())}:${p2(d.getMinutes())} بغداد. لا تخمّن تاريخ مو واضح — اسأل.`; };

/* ---------- كارتات الأوامر ---------- */
export const TYPES = new Set(["role", "perm", "status", "switch", "note", "auto", "job", "exam", "pin", "del_ann", "poll"]);
const box = (i, head, body, go = "نفّذ") => `<div class="oact ctl-a" data-i="${i}" data-ctl><b>${head}</b>${body}<div class="row-actions tight"><button class="btn sm primary" data-go>${go}</button><button class="btn sm ghost" data-skip>تجاهل</button></div></div>`;
const bad = (i, head, why) => `<div class="oact ctl-a" data-i="${i}" data-ctl><b>${head}</b><p class="muted">${esc(why)}</p><div class="row-actions tight"><button class="btn sm ghost" data-skip>تمام</button></div></div>`;
const uLine = (u) => `${esc(u.name)} <small>· ${esc(u.subgroup || "")}${u.code ? " · " + esc(u.code) : ""} · ${esc(ROLES[u.role] || u.role || "")}</small>`;
function pick(a, i, head) {
  const L = who(a.p).filter((u) => !(u.uid === (S.user && S.user.uid) || String(u.code || "").toUpperCase() === "V1"));
  if (!L.length) return { err: bad(i, head, who(a.p).length ? "هذا حسابك أو حساب المالك — ما يتغيّر من هنا." : "ما عرفت منو المقصود — اكتب الاسم الثنائي على الأقل (أو الكود).") };
  return { html: L.length === 1 ? `<strong class="ctl-who">${uLine(L[0])}</strong>` : `<label class="field"><span>أكو ${L.length} بهالاسم — اختار:</span><select data-who>${L.map((u) => `<option value="${esc(u.uid)}">${esc(u.name)} · ${esc(u.subgroup || "")}${u.code ? " · " + esc(u.code) : ""}</option>`).join("")}</select></label>`, L };
}
const annOf = (id) => (S.anns || []).find((x) => x.id === id);
export function card(a, i) {
  try {
    if (a.type === "role") {
      const r = pick(a, i, "👤 تغيير دور"); if (r.err) return r.err;
      if (!ROLES[a.role]) return bad(i, "👤 تغيير دور", "دور مو معروف");
      const g = a.role === "leader" ? (GROUPS.includes(a.group) ? a.group : r.L.length === 1 ? r.L[0].subgroup : "") : "";
      return box(i, "👤 تغيير دور", `${r.html}<p>يصير <b>${esc(ROLES[a.role])}</b>${g ? ` على كروب ${esc(g)}` : ""}</p>${a.role === "admin" ? `<p class="ctl-warn">⚠️ الممثل ياخذ كل الصلاحيات، حتى تغيير أدوار الكل وتنبيهات الإدارة.</p>` : ""}`, a.role === "admin" ? "نفّذ (دوستين)" : "نفّذ");
    }
    if (a.type === "perm") { const r = pick(a, i, "🎓 صلاحية مشرف"); return r.err || box(i, "🎓 صلاحية مشرف", `${r.html}<p>${a.on === false ? "تنشال منه صلاحية إضافة وتعديل المحتوى" : "ياخذ صلاحية إضافة وتعديل المحتوى الأكاديمي"}</p>`); }
    if (a.type === "status") {
      const r = pick(a, i, a.status === "rejected" ? "⛔ رفض حساب" : "✅ قبول حساب"); if (r.err) return r.err;
      return a.status === "rejected" ? box(i, "⛔ رفض حساب", `${r.html}<p class="ctl-warn">الحساب المرفوض ينقطع عن المنصة.</p>`, "رفض (دوستين)") : box(i, "✅ قبول حساب", `${r.html}<p>ينقبل إذا اسمه وكروبه مطابقين للقائمة الرسمية.</p>`);
    }
    if (a.type === "switch") { if (!SWK[a.k]) return bad(i, "⚡ مفتاح", "مفتاح مو معروف"); const on = a.on !== false; return box(i, `⚡ ${esc(SWK[a.k][1])}`, `<p>${on ? "يشتغل ✅" : "يتطفّى ⏸️"} <small>(هسة ${swOn(a.k) ? "شغّال" : "مطفي"})</small></p><small>${esc(SWK[a.k][2])}</small>`); }
    if (a.type === "note") {
      const t = String(a.text || "").trim(); if (!t) return box(i, "📌 شريط التنبيه", `<p>ينشال الشريط من الرئيسية</p>`);
      const d = isDay(a.until) ? a.until : defDay();
      return box(i, "📌 شريط تنبيه للكل", `<p dir="auto" class="ctl-q">${esc(unredact(t).slice(0, 200))}</p><small>لحد ${esc(dm(d))} (يختفي 2 الظهر)</small>`);
    }
    if (a.type === "auto") { if (!AUK[a.k]) return bad(i, "🤖 أتمتة", "أتمتة مو معروفة"); const h = Number.isInteger(+a.h) && a.h !== "" && a.h != null ? +a.h : auOf(a.k).h; return box(i, `🤖 ${esc(AUK[a.k][1])}`, `<p>${a.on === false ? "تتطفّى" : `تشتغل كل يوم ${esc(hName(h))}`}</p><small>${esc(AUK[a.k][2])}</small>`); }
    if (a.type === "job") {
      const at = new Date(a.at).getTime(), on = a.on !== false;
      if (!JK.includes(a.k) || !(at > Date.now())) return bad(i, "⏰ أمر مجدول", "الوقت أو الأمر مو واضح");
      return box(i, "⏰ أمر مجدول", `<p>${esc(jobTxt({ k: a.k, on, t: unredact(a.text || "") }))}</p><small>${esc(clock(at))} · يتنفذ وحده بحدود نص ساعة</small>`, "جدوِل");
    }
    if (a.type === "exam") {
      const o = origOf(a.k);
      if (a.op === "add") return near(a.start) && a.title ? box(i, "📅 امتحان جديد", `<strong dir="ltr">${esc(a.title)}</strong><p>${esc(dm(a.start))}${isDay(a.end) && a.end > a.start ? " ← " + esc(dm(a.end)) : ""} · كل الدفعة</p>`) : bad(i, "📅 امتحان جديد", "يحتاج عنوان ويوم صحيح");
      if (!o && a.op !== "restore") return bad(i, "📅 جدول الامتحانات", "ما عرفت أي امتحان");
      if (a.op === "cancel") return box(i, "📅 إلغاء امتحان", `<strong dir="ltr">${esc(o.title)}</strong><p>${esc(dm(o.start))} — يختفي من الجدول والعد التنازلي (وتكدر ترجّعه)</p>`);
      if (a.op === "restore") return box(i, "📅 رجوع للجدول الرسمي", `<strong dir="ltr">${esc(o ? o.title : a.k)}</strong>`);
      if (a.op === "move") return near(a.start) ? box(i, "📅 موعد جديد لامتحان", `<strong dir="ltr">${esc(o.title)}</strong><p>${esc(dm(o.start))} ← <b>${esc(dm(a.start))}</b>${isDay(a.end) && a.end > a.start ? " – " + esc(dm(a.end)) : ""}</p><small>مواعيد الكروبات تنزاح بنفس الفرق، ويطلع جنبه «🔁 موعد جديد»</small>`) : bad(i, "📅 موعد جديد", "اليوم الجديد مو واضح");
      return bad(i, "📅 جدول الامتحانات", "أمر مو معروف");
    }
    if (a.type === "pin" || a.type === "del_ann") {
      const x = annOf(a.id); if (!x) return bad(i, "📢 تبليغ", "ما لگيت التبليغ");
      return a.type === "pin" ? box(i, a.on === false ? "📌 إلغاء تثبيت" : "📌 تثبيت تبليغ", `<strong dir="auto">${esc(x.title)}</strong>`) : box(i, "🗑️ حذف تبليغ", `<strong dir="auto">${esc(x.title)}</strong><p class="ctl-warn">ينحذف نهائياً.</p>`, "حذف (دوستين)");
    }
    if (a.type === "poll") {
      const ops = (Array.isArray(a.options) ? a.options : []).map((x) => unredact(String(x)).trim()).filter(Boolean).slice(0, 8);
      if (!a.question || ops.length < 2) return bad(i, "🗳️ استبيان", "يحتاج سؤال وخيارين على الأقل");
      return box(i, "🗳️ مسودة استبيان", `<strong dir="auto">${esc(unredact(a.question))}</strong><ul>${ops.map((x) => `<li dir="auto">${esc(x)}</li>`).join("")}</ul><small>${esc(targetLabel(TARGETS.includes(a.target) ? a.target : "all"))}${isDay(a.closes) ? " · يسد " + esc(dm(a.closes)) : ""}</small>`, "افتح للمراجعة");
    }
  } catch (e) { console.warn("ctl card", e); }
  return "";
}
// after: ينادى بعد ما يخلص (opsai يعيد الرسم إذا الكارت انشال من الصفحة بالنص)
export function bind(c, a, after = () => {}) {
  const go = $("[data-go]", c), sk = $("[data-skip]", c);
  if (sk) sk.onclick = () => { a._skip = true; c.remove(); };
  if (!go) return;
  const exec = async () => {
    go.disabled = true; a._busy = true;
    try { const msg = await run(a, c); if (msg) { a._done = msg; c.innerHTML = `<p class="ok">✓ ${esc(msg)}</p>`; } else go.disabled = false; } // _done: الكارت يبقى ✓ حتى لو الصفحة انرسمت من جديد
    catch (e) { toast(e.message || "تعذر", "err"); go.disabled = false; }
    finally { a._busy = false; after(); }
  };
  const two = a.type === "del_ann" || (a.type === "role" && a.role === "admin") || (a.type === "status" && a.status === "rejected");
  if (two) confirmClick(go, exec, "متأكد؟ دوس مرة ثانية"); else go.onclick = exec;
}
const chosen = (a, c) => { const s = $("[data-who]", c), L = who(a.p); const u = s ? uOf(s.value) : L.length === 1 ? L[0] : null; if (!u) throw new Error("اختار الحساب"); if (u.uid === (S.user && S.user.uid) || String(u.code || "").toUpperCase() === "V1") throw new Error("حسابك ما يتغيّر من هنا"); return u; };
const hasAcad = (u) => (u.perms || []).some((x) => x === "academic" || x === "lectures");
// التنفيذ (بعد الدوسة) ← رسالة قصيرة
export async function run(a, c) {
  if (!isOwner()) throw new Error("المتحكم لحساب حسن بس");
  if (a.type === "role") {
    const u = chosen(a, c), g = a.role === "leader" ? (GROUPS.includes(a.group) ? a.group : u.subgroup) : "";
    if (!ROLES[a.role]) throw new Error("دور مو معروف");
    const patch = { role: a.role, leaderOf: g };
    await S.api.update(`users/${u.uid}`, patch);
    audit("user_edit", u.uid, `${u.name}: role=${a.role}${g ? ", leaderOf=" + g : ""} (🎛️ المتحكم)`); Object.assign(u, patch);
    return `${short(u)} صار ${ROLES[a.role]}${g ? " على " + g : ""}`;
  }
  if (a.type === "perm") {
    const u = chosen(a, c); if (["admin", "assistant"].includes(u.role)) throw new Error("الممثل والمساعد عندهم كل الصلاحيات أصلاً");
    const on = a.on !== false, perms = on ? [...new Set([...(u.perms || []).filter((x) => x !== "lectures"), "academic"])] : (u.perms || []).filter((x) => x !== "academic" && x !== "lectures");
    if (on === hasAcad(u)) return `${short(u)} ${on ? "عنده" : "ما عنده"} الصلاحية أصلاً`;
    await S.api.update(`users/${u.uid}`, { perms }); audit("user_edit", u.uid, `${u.name}: perms=${perms.join("+") || "—"} (🎛️ المتحكم)`); u.perms = perms;
    return `${short(u)}: ${on ? "صار مشرف 🎓" : "انشالت الصلاحية"}`;
  }
  if (a.type === "status") {
    const u = chosen(a, c);
    if (a.status === "rejected") { await S.api.update(`users/${u.uid}`, { status: "rejected" }); u.status = "rejected"; audit("reject", u.uid, `${u.name} (🎛️ المتحكم)`); return `انرفض ${short(u)}`; }
    if (u.status === "approved") return `${short(u)} مقبول أصلاً`;
    const A = await import("./admin.js"); await A.ensure(); // الحسابات والقائمة محمّلة من اللقطة (بدون قراءة ~900 وثيقة من جديد)
    const m = A.matchFor(u); if (!m || m.kind !== "exact") throw new Error("اسمه أو كروبه مو مطابق للقائمة الرسمية — اقبله من «طلبات الانضمام»");
    await A.approveWith(u, m.r, "exact"); return `انقبل ${short(u)}`;
  }
  if (a.type === "switch") { const on = a.on !== false; const p = await fresh(); await put(swPatch(a.k, on, p), "ctl_switch", `${SWK[a.k][1]}: ${on ? "تشغيل" : "إطفاء"}`); return `${SWK[a.k][1]}: ${on ? "يشتغل" : "انطفى"}`; }
  if (a.type === "note") { const t = unredact(a.text || "").trim(); await setNote(t, isDay(a.until) ? a.until : defDay()); return t ? "الشريط طالع بالرئيسية" : "انشال الشريط"; }
  if (a.type === "auto") { const v = await setAuto(a.k, { on: a.on !== false, h: a.h }); return `${AUK[a.k][1]}: ${v.on ? `تشتغل ${hName(v.h)}` : "انطفت"}`; }
  if (a.type === "job") { const j = await addJob({ k: a.k, on: a.on !== false, at: new Date(a.at).getTime(), t: unredact(a.text || ""), d: a.until }); return `انجدول: ${clock(j.at)}`; }
  if (a.type === "exam") return examOp(a);
  if (a.type === "pin") {
    const x = annOf(a.id); if (!x) throw new Error("ما لگيت التبليغ"); const on = a.on !== false;
    await S.api.update(`announcements/${x.id}`, { pinned: on, updatedAt: NOW }); audit("ann_pin", x.id, `${x.title} (🎛️ المتحكم)`); x.pinned = on;
    return on ? "انثبّت" : "انشال التثبيت";
  }
  if (a.type === "del_ann") { const x = annOf(a.id); if (!x) throw new Error("ما لگيت التبليغ"); await S.api.del(`announcements/${x.id}`); audit("ann_delete", x.id, `${x.title} (🎛️ المتحكم)`); S.anns = (S.anns || []).filter((y) => y !== x); return "انحذف التبليغ"; }
  if (a.type === "poll") {
    (await import("./info.js")).openPollEditor({ question: unredact(a.question).slice(0, 160), options: a.options.map((x) => unredact(String(x)).trim()).filter(Boolean).slice(0, 8), target: TARGETS.includes(a.target) ? a.target : "all", closesAt: isDay(a.closes) ? goneTs(a.closes) : 0 });
    return "";
  }
  throw new Error("أمر مو معروف");
}
const goneTs = (d) => new Date(d + "T14:00:00").getTime(); // الاستبيان يسد 2 الظهر من يومه

/* ---------- اللوحة (فوك مساعد الإدارة) ---------- */
let PANEL = null;
function status() {
  const p = pub(), offs = SW.filter(([k]) => !swOn(k, p)), n = noteNow(p), au = AU.filter(([k]) => auOf(k, p).on), J = pendingJobs(p), ex = exoOf(p).length;
  return {
    sw: offs.length ? `مطفي: ${offs.map((x) => x[1].replace(/^\S+\s/, "")).slice(0, 2).join("، ")}${offs.length > 2 ? ` +${offs.length - 2}` : ""}` : "كلشي شغّال",
    note: n ? `طالع لحد ${dm(n.d)}` : "ماكو",
    auto: au.length ? `شغّال: ${au.map((x) => x[1].replace(/^\S+\s/, "")).join("، ")}` : "مطفية",
    jobs: J.length ? `${J.length} · الجاي ${clock(J[0].at)}` : "ماكو",
    exams: ex ? `${ex} تعديل` : "الجدول الرسمي"
  };
}
const CHIPS = [["sw", "⚡ المفاتيح"], ["note", "📌 شريط تنبيه"], ["auto", "🤖 الأتمتة"], ["jobs", "⏰ المجدول"], ["exams", "📅 الامتحانات"]];
function refresh() {
  if (!PANEL || !PANEL.isConnected) return;
  const st = status();
  CHIPS.forEach(([k]) => { const s = $(`[data-ctl="${k}"] small`, PANEL); if (s) s.textContent = st[k]; });
}
export async function panel(el) {
  if (!isOwner()) { el.innerHTML = ""; return; }
  PANEL = el; const st = status();
  el.innerHTML = `<section class="ctl" aria-label="المتحكم"><div class="ctl-top"><b>🎛️ المتحكم</b><small>لحسابك بس · كل تغيير ينكتب بسجل العمليات</small></div>
    <div class="ctl-chips">${CHIPS.map(([k, t]) => `<button type="button" class="ctl-c" data-ctl="${k}"><b>${t}</b><small>${esc(st[k])}</small></button>`).join("")}</div>
    <p class="muted tiny">أو اكتبله تحت: «سوّي فلان الفلاني مساعد»، «سكّر التسجيل يوم الخميس 8 الصبح»، «امتحان الفارما تأجل للأحد».</p></section>`;
  $$("[data-ctl]", el).forEach((b) => (b.onclick = () => ({ sw: shSw, note: shNote, auto: shAuto, jobs: shJobs, exams: shExams })[b.dataset.ctl]()));
  await fresh(); refresh();
}
const swRow = ([k, t, d]) => `<label class="switch ctl-sw"><input type="checkbox" data-sw="${k}" ${swOn(k) ? "checked" : ""}><i></i><span><b>${t}</b><small>${d}</small></span></label>`;
function shSw() {
  const b = openSheet(`<div class="form ctl-sh"><h2>⚡ المفاتيح</h2><p class="muted small">دوسة وحدة تشغّل أو تطفّي، والتغيير يوصل للطلاب أول ما يفتحون المنصة.</p>
    <h3 class="ctl-h">خصائص المنصة</h3>${SW.filter((x) => x[3] === "emg").map(swRow).join("")}
    <h3 class="ctl-h">بطاقات الرئيسية</h3>${SW.filter((x) => x[3] === "off").map(swRow).join("")}</div>`);
  $$("[data-sw]", b).forEach((cb) => (cb.onchange = async () => {
    const k = cb.dataset.sw, on = cb.checked; cb.disabled = true;
    try { const p = await fresh(); await put(swPatch(k, on, p), "ctl_switch", `${SWK[k][1]}: ${on ? "تشغيل" : "إطفاء"}`); toast(`${SWK[k][1]}: ${on ? "يشتغل" : "انطفى"}`); }
    catch (e) { console.error(e); cb.checked = !on; toast("تعذر — جرّب مرة ثانية", "err"); }
    finally { cb.disabled = false; }
  }));
}
function shNote() {
  const n = noteNow();
  const b = openSheet(`<form class="form ctl-sh" id="ctl-nf"><h2>📌 شريط تنبيه</h2><p class="muted small">يطلع فوك الرئيسية لكل الطلاب، ويختفي وحده 2 الظهر من آخر يوم.</p>
    <label class="field"><span>النص</span><textarea name="t" rows="3" maxlength="200" dir="auto" required placeholder="مثلاً: المنصة بصيانة قصيرة الليلة 10–11">${esc(n ? n.t : "")}</textarea></label>
    <label class="field"><span>آخر يوم</span><input type="date" name="d" value="${n ? n.d : defDay()}" min="${today()}"></label>
    <button class="btn primary block" type="submit">حفظ</button>${n ? `<button class="btn ghost block" type="button" id="ctl-nx">شيل الشريط</button>` : ""}</form>`);
  const f = $("#ctl-nf", b);
  f.onsubmit = async (e) => { e.preventDefault(); try { await setNote(f.t.value, f.d.value); closeSheet(); toast("الشريط طالع بالرئيسية ✓"); } catch (er) { toast(er.message || "تعذر", "err"); } };
  const x = $("#ctl-nx", b); if (x) x.onclick = async () => { try { await setNote("", ""); closeSheet(); toast("انشال الشريط"); } catch (er) { toast(er.message || "تعذر", "err"); } };
}
function shAuto() {
  const r = pub().autoRun || {}, log = (Array.isArray(r.log) ? r.log : []).slice(-6).reverse();
  const b = openSheet(`<div class="form ctl-sh"><h2>🤖 الأتمتة</h2><p class="muted small">تشتغل وحدها من GitHub كل نص ساعة، حتى لو المنصة مسدودة. كل مرة تقرا وثيقة وحدة (الإعدادات) بس.</p>
    ${AU.map(([k, t, d]) => { const a = auOf(k); return `<div class="ctl-au"><label class="switch ctl-sw"><input type="checkbox" data-au="${k}" ${a.on ? "checked" : ""}><i></i><span><b>${t}</b><small>${d}</small></span></label>
      <label class="ctl-hr"><span>الساعة</span><select data-auh="${k}">${HOURS.map((h) => `<option value="${h}" ${h === a.h ? "selected" : ""}>${hName(h)}</option>`).join("")}</select></label></div>`; }).join("")}
    <p class="muted tiny">⏰ تذكير الامتحانات يرسل إشعار لكل الدفعة — تشغيله يعني موافقتك (م19).</p>
    <h3 class="ctl-h">آخر شغل</h3>${log.length ? `<ul class="ctl-log">${log.map((x) => `<li>${esc(String(x))}</li>`).join("")}</ul>` : `<p class="muted small">بعد ما اشتغلت.</p>`}</div>`);
  const save = async (k, el, v) => { el.disabled = true; try { const nx = await setAuto(k, v); toast(`${AUK[k][1]}: ${nx.on ? `تشتغل ${hName(nx.h)}` : "انطفت"}`); } catch (e) { console.error(e); toast("تعذر — جرّب مرة ثانية", "err"); } finally { el.disabled = false; } };
  $$("[data-au]", b).forEach((cb) => (cb.onchange = () => save(cb.dataset.au, cb, { on: cb.checked })));
  $$("[data-auh]", b).forEach((s) => (s.onchange = () => save(s.dataset.auh, s, { h: +s.value })));
}
function shJobs() {
  const b = openSheet(`<div class="form ctl-sh"><h2>⏰ الأوامر المجدولة</h2><p class="muted small">تتنفذ وحدها بوقتها (بحدود نص ساعة) حتى لو تلفونك مسدود.</p>
    <ul class="ctl-jobs" id="ctl-jl"></ul>
    <form id="ctl-jf" class="ctl-jf"><h3 class="ctl-h">➕ أمر جديد</h3>
      <label class="field"><span>شنو</span><select name="k">${SW.map(([k, t]) => `<option value="${k}">${t}</option>`).join("")}<option value="note">📌 شيل شريط التنبيه</option></select></label>
      <div class="two"><label class="field"><span>يصير</span><select name="on"><option value="0">يتطفّى ⏸️</option><option value="1">يشتغل ✅</option></select></label>
      <label class="field"><span>الوقت</span><input type="datetime-local" name="at" required value="${isoLocal(Date.now() + 864e5).slice(0, 11)}08:00"></label></div>
      <button class="btn primary block" type="submit">جدوِل</button></form></div>`);
  const draw = () => {
    const L = pendingJobs();
    $("#ctl-jl", b).innerHTML = L.length ? L.map((j) => `<li><div><b>${esc(jobTxt(j))}</b><small>${esc(clock(j.at))}</small></div><button type="button" class="btn sm ghost" data-jx="${esc(j.id)}">إلغاء</button></li>`).join("") : `<li class="muted small">ماكو أوامر بالانتظار.</li>`;
    $$("[data-jx]", b).forEach((x) => (x.onclick = async () => { x.disabled = true; try { await delJob(x.dataset.jx); draw(); toast("انلغى ✓"); } catch (e) { toast(e.message || "تعذر", "err"); x.disabled = false; } }));
  };
  draw();
  const f = $("#ctl-jf", b);
  f.k.onchange = () => { f.on.disabled = f.k.value === "note"; if (f.k.value === "note") f.on.value = "0"; };
  f.onsubmit = async (e) => { e.preventDefault(); const bt = $("button[type=submit]", f); bt.disabled = true; try { await addJob({ k: f.k.value, on: f.k.value !== "note" && f.on.value === "1", at: new Date(f.at.value).getTime() }); draw(); toast("انجدول ✓"); } catch (er) { toast(er.message || "تعذر", "err"); } finally { bt.disabled = false; } };
}
async function shExams() {
  const b = openSheet(`<div class="form ctl-sh"><h2>📅 جدول الامتحانات</h2><p class="muted small">التعديل يوصل لكل مكان: الجدول، العد التنازلي، «دراستي» والتذكير. الجدول الرسمي يبقى مثل ما هو، وتكدر ترجّعه بدوسة.</p>
    <ul class="ctl-exl" id="ctl-exl"><li><div class="skel sm"></div></li></ul>
    <details class="ctl-add"><summary>➕ امتحان جديد (لكل الدفعة بيوم واحد)</summary><form id="ctl-xa" class="form">
      <label class="field"><span>العنوان</span><input name="title" maxlength="80" dir="ltr" required placeholder="Pharmacology 3"></label>
      <div class="two"><label class="field"><span>اليوم</span><input type="date" name="start" required min="${today()}"></label><label class="field"><span>لحد <em>(اختياري)</em></span><input type="date" name="end" min="${today()}"></label></div>
      <button class="btn primary block" type="submit">أضف</button></form></details></div>`);
  const draw = async () => {
    const t0 = today(), L = (await exams().catch(() => [])).filter((e) => e.end >= t0).sort((x, y) => (x.start < y.start ? -1 : 1));
    const off = exoOf().filter((o) => o.op === "off").map((o) => origOf(o.k)).filter(Boolean).filter((o) => o.start >= plusDay(t0, -30));
    $("#ctl-exl", b).innerHTML = (L.length ? L.map((e, i) => `<li class="${e.ctl ? "chg" : ""}" data-x="${i}"><div><b dir="ltr">${esc(e.title)}</b><small>${esc(dm(e.start))}${e.end !== e.start ? " ← " + esc(dm(e.end)) : ""}${e.ctl === "mod" ? ` · 🔁 كان ${esc(dm(origOf(e.k).start))}` : e.ctl === "add" ? " · ➕ مضاف" : ""}</small></div>
      <span class="ctl-xb"><button type="button" class="btn sm ghost" data-xm aria-label="غيّر الموعد">📅</button>${e.ctl ? `<button type="button" class="btn sm ghost" data-xr aria-label="رجّع الأصل">↩</button>` : `<button type="button" class="btn sm ghost" data-xo aria-label="ألغي">✖</button>`}</span>
      <form class="ctl-xm" hidden><input type="date" name="start" value="${e.start}" required><input type="date" name="end" value="${e.end}"><button class="btn sm primary" type="submit">حفظ</button></form></li>`).join("") : `<li class="muted small">ماكو امتحانات جاية بالجدول.</li>`)
      + off.map((o) => `<li class="gone"><div><b dir="ltr">${esc(o.title)}</b><small>${esc(dm(o.start))} · ✖ ملغي</small></div><span class="ctl-xb"><button type="button" class="btn sm ghost" data-xk="${esc(o.title + "~" + o.start)}" aria-label="رجّعه">↩</button></span></li>`).join("");
    const act = async (el, a) => { el.disabled = true; try { toast((await examOp(a)) + " ✓"); await draw(); } catch (e) { toast(e.message || "تعذر", "err"); el.disabled = false; } };
    $$("[data-x]", b).forEach((li) => {
      const e = L[+li.dataset.x], fm = $(".ctl-xm", li);
      $("[data-xm]", li).onclick = () => { fm.hidden = !fm.hidden; };
      const xo = $("[data-xo]", li); if (xo) confirmClick(xo, () => act(xo, { op: "cancel", k: e.k }), "ألغيه؟");
      const xr = $("[data-xr]", li); if (xr) xr.onclick = () => act(xr, { op: "restore", k: e.k }); // المضاف ينشال، والمعدّل يرجع للرسمي
      fm.onsubmit = (ev) => { ev.preventDefault(); act($("button", fm), { op: "move", k: e.k, start: fm.start.value, end: fm.end.value && fm.end.value >= fm.start.value ? fm.end.value : "" }); };
    });
    $$("[data-xk]", b).forEach((x) => (x.onclick = () => act(x, { op: "restore", k: x.dataset.xk })));
  };
  await draw();
  const f = $("#ctl-xa", b);
  f.onsubmit = async (e) => { e.preventDefault(); const bt = $("button", f); bt.disabled = true; try { toast((await examOp({ op: "add", title: f.title.value, start: f.start.value, end: f.end.value })) + " ✓"); f.reset(); await draw(); } catch (er) { toast(er.message || "تعذر", "err"); } finally { bt.disabled = false; } };
}
