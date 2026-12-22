// 🧫 خانة الامتحان العملي + محاكي المحطات (المحاكي 2026-12-09 · الخانة الشاملة 2026-12-10 — طلب حسن)
// كل شي يخص امتحان العملي بمكان واحد. تنفتح من: بطاقة الرئيسية (hubCard)، الزون («اليوم» و«المختبر»)، «مادة الامتحان»، والرابط #spot/<id>[/<وين>].
//   • الخانة: موعد الطالب ومختبره من توزيع الفرع (ovr + room بـ data/exams.json) وعد تنازلي، جاهزيته، والخطوة الجاية.
//     «شلون تدرس؟»: خطة لحد الامتحان · ادرس مختبر مختبر (اقرأ ← اختبر) · الملازم («دفتري») · Spot · Oral · Handling · المهم بس
//     · صور مختبرنا · فيديوهات · جولة سريعة · اللي ما عرفتها / دفتر أغلاطي · امتحان تجريبي. وصفحة لكل مختبر بكل طرق دراسته.
//     تفاصيل الامتحان: موعدك، توزيع المجاميع (نفس ألوان بوستر الممثلية)، شكل الامتحان (scope.fmt)، والمادة.
//     تختفي وحدها 2 الظهر من يوم امتحان الطالب (قاعدة اليوم الدراسي — isGone). وبـ«ليلة الامتحان» بالزون خطواتها من eveSteps.
//   • Spot: صور الملازم نفسها + سؤال أو سؤالين. تجاوب بذهنك، تشوف الجواب، وتقيّم نفسك.
//     📸 ph=1: صورة حقيقية من مختبرنا، n = اسمها بالمعرض. 📌 imp=1 (Spot وOral): مأشّر مهم (الدكتورة، أو صور تجي بالامتحان).
//     💡 D.hints {مختبر: نص}: «طبيعة الأسئلة» من محاضرة كل مختبر · 📌 D.focus {مختبر: نص عربي}: «أهم شي بالمختبر». D.hint: تلميح عام قديم.
//     🎬 D.vids: فيديو من المختبر (ملف Drive مشارك بالرابط) بقائمة مختبره، وزر «🎬» بأي محطة/سؤال بـ rel بعد ما ينكشف الجواب.
//   • امتحان تجريبي: 10 محطات (8 Spot + Oral + Handling). تبدي من محطة عشوائية وتدور ويّا السهم، وبيها محطتين استراحة.
//     بالنهاية «ورقة الإجابة» مرقّمة حسب المحطة، نفس قاعدة الامتحان الحقيقي (بديت بـ 4 ← تخلص بـ 3).
//   • Oral: أسئلة شفهية من العملي · Handling: رتّب خطوات العمل.
//   • 🧫 المحطة العملية (2026-12-10، js/bench.js): محاكي بنچ Lab 4 — الطالب يسوّي الشغلة بإيده (تدريب/امتحان)، وبالنهاية
//     ورقة الممتحن وشكل الوسط بعد 24 ساعة. نصوصه بـ D.bench. نتيجته بـ x.h["b:<مهمة>"] (عبرها = 1) فتنحسب ويّا Handling مختبرها،
//     وهي محطة الـ Handling بالامتحان التجريبي. الرابط: #spot/<id>/bench[:<مهمة>|rnd[:exam]].
// الأسئلة والأجوبة بـ qbank/_spot_<id> (تنقرا مرة وتبقى بالتلفون لحد ما يتغيّر config/public.spv) — مو بالمستودع العام.
// الصور بـ data/<id>/sNN.webp بأسماء محايدة (اسم الملف ما يكشف الجواب). التقدّم بالتلفون (صفر كتابات)، والغلط يروح لـ «📕 دفتر أغلاطي».
// 💾 الامتحان التجريبي والتمرين اللي بنصّهم ينحفظون وحدهم بالتلفون بس، ويرجعون من نفس المكان (runOf/runPut — شوف «الحفظ التلقائي» تحت).
// 📜 أسئلة السنوات السابقة (طلب حسن 2026-12-10، ملف دفعة 49): pq=1 إجا بامتحانات سابقة · y49=1 صورة/سؤال من الملف نفسه (الجواب مدقق على الملازم)
//    · fix = وين ملف الدفعة 49 غلط (يطلع ويا الجواب). خانة «📜 أسئلة السنوات السابقة»، علامة على المحطات، ووزن أكبر بالتجريبي.
import { S, vcached, vcGet, vcDrop, pv, isGone, needMember, isStaff, doneSet } from "./state.js";
import { $, $$, esc, openSheet, toast } from "./ui.js";
import { needNet } from "./net.js";
import * as MB from "./mistakes.js";
import { bidiHTML } from "./eli.js";

const pl = (n, w) => (window.pl ? window.pl(n, w) : `${n} ${w}`);
const BR = { bac: "Bacteriology", vir: "Virology", imm: "Immunology" };
const TIMES = [[45, "45 ثانية"], [60, "دقيقة"], [90, "دقيقة ونص"], [120, "دقيقتين"], [0, "بلا وقت"]];
const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const DAY = 864e5, TTL = 30 * 864e5, MASTER = 0.8, SK = "microbiology";
const AR = { microbiology: "الأحياء المجهرية", pathology: "الأمراض", parasitology: "الطفيليات", pharmacology: "الأدوية" };
// العدد بالعامية: «يومين» و«مختبرين» بدل «2 يوم»
const cnt = (n, one, two, many) => (n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? `${n} ${many}` : `${n} ${one}`);
const nDay = (n) => cnt(n, "يوم", "يومين", "أيام"), nLab = (n) => cnt(n, "مختبر", "مختبرين", "مختبرات"), nEx = (n) => (n === 1 ? "تمرين واحد" : cnt(n, "تمرين", "تمرينين", "تمارين"));
// «3 صور وسؤالين» — واللي صفر ما ينكتب
const impTxt = (a, b) => [a ? cnt(a, "صورة وحدة", "صورتين", "صور").replace(/^(\d+) صورة وحدة$/, "$1 صورة") : "", b ? cnt(b, "سؤال واحد", "سؤالين", "أسئلة").replace(/^(\d+) سؤال واحد$/, "$1 سؤال") : ""].filter(Boolean).join(" و");
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
let D = null, ID = "", R = null, TM = null, OFF = null, EX = null, LECS = null, VN = 0, CARDL = false;

/* ---------- البيانات والتقدّم ---------- */
const MEM = new Map(); // نسخة بالذاكرة (ليلة الامتحان بالزون تسأل كل دقيقة)
async function load(id) {
  const k = `${id}|${pv("spv")}`; if (MEM.has(k)) return MEM.get(k);
  const d = await vcached("spot." + id, pv("spv"), TTL, () => S.api.get("qbank/_spot_" + id).then((x) => (x && Array.isArray(x.spot) && x.spot.length ? x : null)));
  if (!d) vcDrop("spot." + id); // ما ننحفظ «ماكو» — حتى أول ما ينضاف يبين
  else MEM.set(k, d);
  return d;
}
// بدون أي قراءة: إذا المحاكي مو بالتلفون بعد، بطاقة الرئيسية تطلع بدون جاهزية
const peek = (id) => MEM.get(`${id}|${pv("spv")}`) || vcGet("spot." + id, pv("spv"), TTL) || null;
const LKo = (id) => `mucom50.spot.${id}.${(S.user && S.user.uid) || "x"}`;
const Z0 = () => ({ s: {}, o: {}, h: {}, m: [], rv: {} });
// 🧫 مهام البنچ تنحسب ويّا الـ Handling بمختبرها (عبرت المحطة = 1)
const bTasks = (d) => (d && d.bench && Array.isArray(d.bench.tasks) ? d.bench.tasks : []);
const hItems = (d) => [...d.steps, ...bTasks(d).map((t) => ({ k: `b:${t.id}`, lab: t.lab || 4, bench: 1 }))];
const BMODE = "mucom50.bench.mode";
const bsec = () => { try { return +localStorage.getItem("mucom50.bench.sec") || 150; } catch { return 150; } };   // دقيقتين ونص: تلهّب وتنتظر يبرد (وقت حقيقي) وتخطّط بإيدك   // وقت المحطة العملية (للفحص الآلي ينقص)
function stOf(id) { try { const v = JSON.parse(localStorage.getItem(LKo(id)) || "{}"); return { ...Z0(), ...(v && typeof v === "object" ? v : {}) }; } catch { return Z0(); } }
function putOf(id, f) { const x = stOf(id); f(x); try { localStorage.setItem(LKo(id), JSON.stringify(x)); } catch {} return x; }
const st = () => stOf(ID);
const put = (f) => putOf(ID, f);
const imgOf = (it) => `data/${ID}/${it.img}.webp`;
// 🧒 «اشرحلي ببساطة» (js/eli.js): نص المحطة/السؤال/الخطوات اللي ينرسل، وسياق المختبر، وصورة المحطة — ويا wait الزر يبين بس بعد الجواب
//    data-eli-id = <المحاكي>:<s محطة | o Oral | h خطوات>:<k> — نفس رقم الشرح الجاهز بـ qbank/_eli_<المحاكي> (aiprep.py يولّده بالليل)
const ELT = (it) => (it.s ? `${it.t}\n${it.s.map((t, n) => `${n + 1}. ${t}`).join("\n")}` : Array.isArray(it.q) ? it.q.map((q, j) => `Q${j + 1}: ${q}\nA: ${it.a[j] || ""}`).join("\n") + (it.t ? `\nNote: ${it.t}` : "") : `Q: ${it.q}\nA: ${it.a}`);
const ELI = (it, wait = false) => ` data-eli data-eli-id="${esc(`${ID}:${it.s ? "h" : Array.isArray(it.q) ? "s" : "o"}:${it.k}`)}" data-eli-kind="${it.s ? "steps" : Array.isArray(it.q) ? "station" : "oral"}" data-eli-text="${esc(ELT(it))}" data-eli-ctx="${esc(`${(D && D.title) || "Practical"}${it.lab ? ` · Lab ${it.lab}${D && D.labs && D.labs[it.lab] ? ": " + D.labs[it.lab] : ""}` : ""}`)}"${Array.isArray(it.q) && it.img ? ` data-eli-img="${esc(imgOf(it))}"` : ""}${wait ? " data-eli-wait" : ""}`;
const mid = (k) => `spot:${ID}:${k}`;
// 💾 الحفظ التلقائي — بالتلفون بس (طلب حسن 15:36: «اريد حفظ تلقائي لجهاز الطالب مو عالمنصة»)، صفر كتابات عالمنصة:
//    الامتحان التجريبي (OSPE والسريع) والتمرين (Spot/Oral) اللي بنصّهم ينحفظون أول بأول بـ localStorage.
//    إذا التطبيق انسد، أو التلفون طفى، أو طلع من الخانة: «⏸️ كمّل من وين وقفت» — نفس المحطة، نفس اللي كتبه، ونفس تصحيحه.
//    الـ OSPE يرجع بنفس الوقت الباقي، وساعته توكف إذا طلع من التطبيق وتكمل لما يرجع. المحطة العملية ترجع من أولها (البنچ ما ينحفظ بنصّه).
//    الطلعة المقصودة (‹ مرتين) تلغي الامتحان، والنتيجة تمسحه، ويبقى يومين بالكثير. المحطات تنحفظ بمفاتيحها بس وترجع من نفس البيانات.
const RKo = (kind, id = ID) => `mucom50.spot.${kind}.${id}.${(S.user && S.user.uid) || "x"}`;
function runOf(id, kind) { try { const r = JSON.parse(localStorage.getItem(RKo(kind, id)) || "null"); if (r && r.v === 1 && Date.now() - (r.at || 0) < 2 * DAY) return r; if (r) localStorage.removeItem(RKo(kind, id)); } catch {} return null; }
const runPut = (kind, r) => { try { localStorage.setItem(RKo(kind), JSON.stringify({ ...r, v: 1, at: Date.now() })); } catch {} };
const runDrop = (kind) => { try { localStorage.removeItem(RKo(kind)); } catch {} };
const pOut = (path) => path.map((q) => (q.rest ? { rest: 1 } : { no: q.no, t: q.t, k: q.t === "bench" ? q.it.id : q.it.k }));
function pIn(path) {
  const src = { spot: D.spot, oral: D.oral, steps: D.steps, bench: bTasks(D) }, out = [];
  for (const q of Array.isArray(path) ? path : []) {
    if (q.rest) { out.push({ rest: true }); continue; }
    const it = (src[q.t] || []).find((i) => (q.t === "bench" ? i.id : i.k) === q.k); if (!it) return null; // البيانات تغيّرت (نسخة جديدة)
    out.push({ no: q.no, t: q.t, it });
  }
  return out.length ? out : null;
}
const runTxt = (r) => { if (r.ph === "mark" || r.ph === "over") return "باقي تصحّح ورقتك"; const P = (r.M && r.M.path) || [], q = P[r.p] || {}, n = P.slice(0, (r.p || 0) + 1).filter((z) => !z.rest).length; return q.rest ? `محطة استراحة · خلصت ${n}/10` : `محطة ${q.no} · ${n}/10`; };
// 📕 الغلطة تروح للدفتر (ترجعلك بالمراجعة المتباعدة)، والصح يحسب مراجعة ناجحة
function toBook(it, ok, kind) {
  try {
    if (ok) return MB.right(mid(it.k));
    if (kind === "oral") MB.add({ id: mid(it.k), src: "spot", sk: SK, tag: `Oral · ${BR[it.br] || ""}`, q: it.q, a: it.a });
    else MB.add({ id: mid(it.k), src: "spot", sk: SK, tag: `Lab ${it.lab}`, q: it.q.join("\n"), a: it.a.map((x, i) => (it.a.length > 1 ? `${i + 1}) ` : "") + x).join("\n"), x: it.t || "", img: imgOf(it) });
  } catch {}
}
function grade(kind, it, ok) { put((x) => { x[kind === "oral" ? "o" : "s"][it.k] = ok ? 1 : 0; }); toBook(it, ok, kind); }

/* ---------- الموعد: جدول الامتحانات + توزيع الفرع ---------- */
const parseD = (s) => { const [y, m, d] = String(s || "").split("-").map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const hh = (h) => { const H = Math.floor(h), m = Math.round((h - H) * 60); return `${H > 12 ? H - 12 : H}:${String(m).padStart(2, "0")}`; };
const dm = (d) => `${d.getDate()}/${d.getMonth() + 1}`;
const atOf = (date, h) => { const d = new Date(date); d.setHours(Math.floor(h), Math.round((h % 1) * 60), 0, 0); return d.getTime(); };
const day0 = (t) => new Date(t).setHours(0, 0, 0, 0);
const dDiff = (a, b) => Math.round((day0(a) - day0(b)) / DAY);
const isPar = (room) => /طفيل/.test(room || "");
const goneOf = (x) => isGone(x.my ? x.my.date : x.en, x.endAt);
const arOf = (t) => AR[String(t || "").split(/\s+/)[0].toLowerCase()] || "";
const lil = (a) => "ل" + a.replace(/^ا/, "");   // الأحياء المجهرية ← للأحياء المجهرية («الامتحان العملي للأحياء المجهرية»)
const enOf = (t) => String(t || "").replace(/\s*practical\s*$/i, "").trim();
// امتحان المحاكي: الامتحان اللي مادته بيها هالمحاكي (scope.spot) + موعد الطالب (x.my) + توزيع كل الكروبات (x.ovr)
async function examCtx(id) {
  const [T, ES] = await Promise.all([import("./timetable.js"), import("./examscope.js")]);
  const [L, sc] = await Promise.all([T.examsFor().catch(() => []), ES.getScopes().catch(() => ({}))]);
  const mine = L.filter((x) => (sc[ES.examKey(x)] || {}).spot === id);
  if (!mine.length) return null;
  const x = mine.find((e) => !goneOf(e)) || mine[mine.length - 1];
  // b = الوجبة من تبليغ الفرع (x.batch)، t = نص خاص بالكروب (مثل «بعد انتهاء مختبر طب المجتمع»). نفس الوجبة: مختبر الأحياء أول مثل البوستر
  const slots = Object.entries(x.ovr || {}).map(([sub, o]) => ({ sub, date: parseD(o.date), s: +o.s, e: +o.e, room: String(o.room || ""), b: +o.b || 0, t: String(o.t || "") }))
    .filter((o) => !isNaN(o.date.getTime()) && o.e > o.s)
    .sort((a, b) => day0(a.date) - day0(b.date) || (a.b && b.b ? a.b - b.b : a.s - b.s) || isPar(a.room) - isPar(b.room) || a.sub.localeCompare(b.sub));
  return { x, sc: sc[ES.examKey(x)] || {}, slots };
}
// 🕗 الوقت: وجبة الكروب من تبليغ الفرع (my.t — timetable.js) بدل «8:00 – 10:00» — بالتبليغ وقت البداية بس، فالنهاية ما تنعرض
const slotH = (my) => (my.t ? `<span class="px-tl">${my.bn ? `${esc(my.bn)} · ` : ""}${esc(my.t)}</span>` : `<bdi class="px-nw" dir="ltr">${hh(my.s)} – ${hh(my.e)}</bdi>`);
const tsH = (my) => { const t = my.ts || hh(my.s); return /^[\d:]+$/.test(t) ? `<bdi dir="ltr">${t}</bdi>` : esc(t); };
const whenH = (my) => `${DAYS[my.date.getDay()]} <bdi dir="ltr">${dm(my.date)}</bdi> · ${slotH(my)}`;
function cdOf(my, now = Date.now()) {
  if (!my) return null;
  const a = atOf(my.date, my.s), b = atOf(my.date, my.e), d = dDiff(a, now);
  if (now >= b) return { t: "✓ خلص امتحانك", c: "done" };
  if (now >= a) return { t: "🔴 امتحانك هسة", c: "now" };
  if (d <= 0) return { t: `⏳ اليوم ${tsH(my)}`, c: "hot" };
  if (d === 1) return { t: `⏳ باچر ${tsH(my)}`, c: "hot" };
  return { t: `⏳ باقي ${nDay(d)}`, c: d <= 3 ? "warm" : "" };
}
const badgeOf = (my, now = Date.now()) => {
  if (!my) return "امتحان العملي";
  if (now >= atOf(my.date, my.e)) return "خلص امتحانك";
  const d = dDiff(atOf(my.date, my.s), now);
  return d <= 0 ? "امتحانك اليوم" : d === 1 ? "امتحانك باچر" : d < 7 ? "امتحانك هالأسبوع" : "امتحانك الجاي";
};

/* ---------- الجاهزية والخطة ---------- */
const labsOf = (d) => Object.keys(d.labs || {}).map(Number).filter(Boolean).sort((a, b) => a - b);
// إتقان المختبر: صوره 55% · الـ Oral 25% · الـ Handling 10% · قريته 10% (اللي ماكو بالمختبر ما ينحسب)
function labStat(d, l, x) {
  const Sp = d.spot.filter((i) => i.lab === l), O = d.oral.filter((i) => i.lab === l), H = hItems(d).filter((i) => i.lab === l);
  const ks = Sp.filter((i) => x.s[i.k] === 1).length, ko = O.filter((i) => x.o[i.k] === 1).length, kh = H.filter((i) => (x.h[i.k] || 0) >= 1).length, rv = !!(x.rv || {})[l];
  let w = 10, v = rv ? 10 : 0;
  const add = (wt, n, t) => { if (t) { w += wt; v += (wt * n) / t; } };
  add(55, ks, Sp.length); add(25, ko, O.length); add(10, kh, H.length);
  return { l, Sp, O, H, ks, ko, kh, rv, m: v / w, n: Sp.length + O.length + 2 * H.length };
}
// الجاهزية = إتقان المختبرات (حسب حجم كل واحد) 85% + أحسن تجريبي من آخر 3 بـ 15%
function ready(d, x) {
  const L = labsOf(d).map((l) => labStat(d, l, x)), tot = L.reduce((a, s) => a + s.n, 0);
  const lab = tot ? L.reduce((a, s) => a + s.m * s.n, 0) / tot : 0;
  const best = Math.max(0, ...(x.m || []).slice(0, 3).map((r) => +r.sc || 0)) / 10;
  return { pct: Math.round((lab * 0.85 + best * 0.15) * 100), L };
}
const wrongOf = (d, x) => d.spot.filter((i) => x.s[i.k] === 0).length + d.oral.filter((i) => x.o[i.k] === 0).length;
const impOf = (d) => d.spot.filter((i) => i.imp).length + d.oral.filter((i) => i.imp).length;
// 🗓️ الخطة: أيام الدراسة = من اليوم لحد اليوم اللي قبل الامتحان. آخر يوم منها مراجعة (تجريبي + المهم + اللي ما عرفتها)،
//   وقبله تتوزّع المختبرات اللي بعدك ما متقنها (أقل من 80%) بالترتيب وحسب حجمها. تنحسب أول مرة تفتح باليوم وتنحفظ،
//   حتى «خطة اليوم» ما تتغيّر وانت تخلصها — وباچر تتعدّل وحدها على اللي باقي.
function planOf(id, d, my, now = Date.now()) {
  if (!my) return null;
  if (now >= atOf(my.date, my.e)) return { over: true };
  const t0 = day0(now), ex = day0(my.date), n = Math.max(0, Math.round((ex - t0) / DAY)), key = `${t0}|${ex}`;
  let x = stOf(id);
  if (!x.plan || x.plan.k !== key) x = putOf(id, (y) => { y.plan = { k: key, left: ready(d, y).L.filter((s) => s.m < MASTER).map((s) => s.l) }; });
  const left = (x.plan.left || []).filter((l) => d.labs && d.labs[l]), b = new Date(t0);
  const dt = (i) => new Date(b.getFullYear(), b.getMonth(), b.getDate() + i).getTime();
  const days = [];
  if (n >= 1) {
    const review = n >= 2, nl = review ? n - 1 : 1, W = left.map((l) => labStat(d, l, x).n), tgt = W.reduce((a, c) => a + c, 0) / nl, ch = Array.from({ length: nl }, () => []);
    let k = 0, cur = 0;
    left.forEach((l, i) => { if (ch[k].length && cur + W[i] / 2 > tgt && k < nl - 1) { k++; cur = 0; } ch[k].push(l); cur += W[i]; });
    for (let i = 0; i < nl; i++) days.push({ t: dt(i), kind: ch[i].length ? "learn" : "review", labs: ch[i], both: !review });
    if (review) days.push({ t: dt(nl), kind: "review", labs: [] });
  }
  days.push({ t: ex, kind: "exam", labs: [] });
  return { days, left, n };
}
// شغلة المختبر الجاية: اقرأه ← صوره ← الـ Oral ← الخطوات (70% يكفي حتى تكمّل)
function labTask(d, l, x) {
  const s = labStat(d, l, x);
  if (!s.rv) return { t: `📖 اقرأ Lab ${l}`, go: `learn:${l}` };
  if (s.Sp.length && s.ks / s.Sp.length < 0.7) return { t: `🔬 اختبر نفسك بصور Lab ${l}`, go: `spot:${l}` };
  if (s.O.length && s.ko / s.O.length < 0.7) return { t: `🗣️ Oral Lab ${l}`, go: `oral:${l}` };
  if (s.H.length && s.kh < s.H.length) return s.H.some((i) => i.bench && (x.h[i.k] || 0) < 1) ? { t: `🧫 المحطة العملية — سوّيها بإيدك (Lab ${l})`, go: "bench" } : { t: `🧫 رتّب خطوات Lab ${l}`, go: `steps:${l}` };
  return null;
}
function reviewTasks(d, x, t) {
  const w = wrongOf(d, x), nI = impOf(d);
  return [
    { t: "🎯 امتحان تجريبي كامل", s: "10 محطات بنفس الدوران — إذا تلحق سوّي اثنين", ok: (x.m || []).some((m) => day0(m.at) === t), go: "mock" },
    nI ? { t: "📌 المهم بس", s: `${impTxt(d.spot.filter((i) => i.imp).length, d.oral.filter((i) => i.imp).length)} مأشّرة مهم`, ok: day0(x.impAt || 0) === t, go: "imp" } : null,
    d.spot.some((i) => i.y49) ? { t: "📜 أسئلة السنوات السابقة", s: "صور وأسئلة إجت بامتحانات قبل — بنص الملف", ok: day0(x.pqAt || 0) === t, go: "past" } : null,
    { t: "🔁 اللي ما عرفتها", s: w ? `${pl(w, "سؤال")} ترجعلها` : "ماكو شي — كل اللي جربته عرفته 👌", ok: !w || day0(x.wAt || 0) === t, go: "wrong" },
    bTasks(d).length ? { t: "🧫 المحطة العملية", s: "مهمة عشوائية بوضع الامتحان — تسويها بإيدك", ok: day0(x.bAt || 0) === t, go: "bench:rnd:exam" } : null
  ].filter(Boolean);
}
function nextOf(id, d, x, my, now = Date.now()) {
  const rn = runOf(id, "run"); if (rn) return { t: `⏸️ كمّل ${rn.kind === "ospe" ? "امتحانك التجريبي" : "التجريبي السريع"} — ${runTxt(rn)}`, go: "resume" };
  if (!x.rd) return { t: "📋 اقرأ موعدك وشكل الامتحان", go: "info" };
  const P = planOf(id, d, my, now), y = stOf(id);
  if (P && !P.over) {
    const dd = P.days[0];
    if (dd.kind === "exam") return { t: "📌 المهم بس — مراجعة خفيفة", go: "imp" };
    if (dd.kind === "learn") for (const l of dd.labs) { const t = labTask(d, l, y); if (t) return t; }
    const rv = reviewTasks(d, y, dd.t).find((t) => !t.ok); if (rv && (dd.kind === "review" || dd.both)) return rv;
    const nx = P.days.find((q, i) => i > 0 && q.kind === "learn");
    if (nx) for (const l of nx.labs) { const t = labTask(d, l, y); if (t) return { ...t, t: `${t.t} (تقدّم من خطة باچر)` }; }
  }
  const s = ready(d, y).L.find((q) => q.m < MASTER);
  if (s) return labTask(d, s.l, y) || { t: `ادرس Lab ${s.l}`, go: `lab:${s.l}` };
  return { t: "🎯 امتحان تجريبي كامل", go: "mock" };
}

/* ---------- المحاكيات الفعّالة (الرئيسية، الزون، ليلة الامتحان) ---------- */
// امتحان جاي مادته بيها محاكي (scope.spot). تختفي وحدها 2 الظهر من يوم الامتحان أو بعد ما يخلص (قاعدة اليوم الدراسي)
export async function activeSpots() {
  const [T, ES] = await Promise.all([import("./timetable.js"), import("./examscope.js")]);
  const [L, sc] = await Promise.all([T.examsFor().catch(() => []), ES.getScopes().catch(() => ({}))]);
  const out = [];
  for (const x of L) {
    const s = sc[ES.examKey(x)];
    if (!s || !s.spot || goneOf(x) || out.some((o) => o.id === s.spot)) continue;
    const d = peek(s.spot), r = d ? ready(d, stOf(s.spot)) : null, my = x.my || null;
    out.push({ id: s.spot, title: x.title, at: x.at, x, my, name: `خانة امتحان ${enOf(x.title)} العملي`,
      sub: [my ? `موعدك ${DAYS[my.date.getDay()]} ${dm(my.date)} · ${my.ts || hh(my.s)}` : "طرق الدراسة · امتحان تجريبي", r ? `جاهزيتك ${r.pct}%` : ""].filter(Boolean).join(" · ") });
  }
  return out;
}
// 🏠 بطاقة الخانة بالرئيسية (شريط «مهم هسة»)
export async function hubCard(el) {
  if (!el) return;
  if (!CARDL) { CARDL = true; addEventListener("navchange", () => { const c = document.getElementById("prcard"); if (c && !document.querySelector("#sheet-root.open")) hubCard(c).catch(() => {}); }); }
  if (S.guest || !S.profile) { el.innerHTML = ""; return; }
  const sp = (await activeSpots().catch(() => []))[0];
  if (!sp) { el.innerHTML = ""; return; }
  const d = peek(sp.id), my = sp.my, cd = cdOf(my), r = d ? ready(d, stOf(sp.id)) : null, nx = d ? nextOf(sp.id, d, stOf(sp.id), my) : null, x = sp.x, ar = arOf(x.title), rs = !!(nx && nx.go === "resume");
  el.innerHTML = `<article class="px-card" id="px-card" tabindex="0" role="button">
    <div class="px-c-top"><span class="px-badge">🧫 ${badgeOf(my)}</span>${cd ? `<span class="px-cd ${cd.c}">${cd.t}</span>` : ""}</div>
    <h3>الامتحان العملي ${ar ? `<span>${esc(lil(ar))}</span>` : `<bdi dir="ltr">${esc(x.title)}</bdi>`}</h3>
    <div class="px-c-when">📍 ${my ? `موعدك <b>${whenH(my)}</b>${my.room ? `<small>${esc(my.room)}</small>` : ""}${my.t && x.notice ? `<small>📢 حسب تبليغ الفرع <bdi dir="ltr">${dm(parseD(x.notice.date))}</bdi></small>` : ""}` : `${DAYS[x.st.getDay()]}–${DAYS[x.en.getDay()]} <bdi dir="ltr">${dm(x.st)} – ${dm(x.en)}</bdi><small>كل كروب بموعده — شوف التوزيع بالخانة</small>`}</div>
    ${r ? `<div class="px-prog"><div class="px-pbar"><i style="width:${r.pct}%"></i></div><b>جاهزيتك <bdi dir="ltr">${r.pct}%</bdi></b></div>` : ""}
    ${nx ? `<p class="px-c-next">الخطوة الجاية: <b>${esc(nx.t)}</b></p>` : ""}
    <div class="px-c-act"><button class="btn primary" type="button">${rs ? "كمّل الامتحان ←" : r && r.pct ? "كمّل التحضير ←" : "افتح خانة الامتحان ←"}</button></div></article>`;
  const go = () => openSpot(sp.id, rs || (nx && r && r.pct) ? { to: nx.go } : {});
  $("#px-card", el).onclick = go;
  $("#px-card", el).onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
}
// 🌙 «ليلة الامتحان» بالزون (zeve.js): خطوات الامتحان العملي من الخانة بدل الخطوات العامة. null = هالامتحان ما إله محاكي
export async function eveSteps(x, ws = 0) {
  const ES = await import("./examscope.js"), s = (await ES.getScopes().catch(() => ({})))[ES.examKey(x)];
  if (!s || !s.spot) return null;
  const id = s.spot, d = await load(id).catch(() => null); if (!d) return null;
  const y = stOf(id), r = ready(d, y), left = r.L.filter((q) => q.m < MASTER), w = wrongOf(d, y), nI = impOf(d), mc = MB.counts(SK);
  const go = (to) => () => openSpot(id, { to });
  return {
    pct: r.pct,
    steps: [
      { k: "spl", t: left.length ? `📖 المختبرات اللي بعدك ما متقنها (${left.length})` : "📖 كل المختبرات متقنة", s: left.length ? left.slice(0, 5).map((q) => `Lab ${q.l}`).join(" · ") : `${nLab(r.L.length)} 👏`, ok: !left.length, go: go(left.length ? `lab:${left[0].l}` : "labs") },
      nI ? { k: "spi", t: "📌 المهم بس", s: `${impTxt(d.spot.filter((i) => i.imp).length, d.oral.filter((i) => i.imp).length)} مأشّرة مهم`, ok: (y.impAt || 0) >= ws, go: go("imp") } : null,
      d.spot.some((i) => i.y49) ? { k: "spq", t: "📜 أسئلة السنوات السابقة", s: "صور وأسئلة إجت بامتحانات قبل — بنص الملف", ok: (y.pqAt || 0) >= ws, go: go("past") } : null,
      { k: "spm", t: "🎯 امتحان تجريبي كامل", s: "10 محطات بنفس الدوران: 8 Spot + Oral + Handling", ok: (y.m || []).some((m) => m.at >= ws), go: go("mock") },
      bTasks(d).length ? { k: "spb", t: "🧫 المحطة العملية", s: "مهمة عشوائية بوضع الامتحان — مثل محطة الـ Handling", ok: (y.bAt || 0) >= ws, go: go("bench:rnd:exam") } : null,
      { k: "spw", t: w ? `🔁 اللي ما عرفتها (${w})` : "🔁 اللي ما عرفتها", s: w ? "ارجعلها قبل الامتحان" : "ماكو شي — كل اللي جربته عرفته", ok: !w, go: go("wrong") },
      mc.all ? { k: "mist", t: `📕 دفتر أغلاطي${mc.due ? ` (${mc.due})` : ""}`, s: mc.due ? "اللي غلطت بيه — راجعه هسه" : "ماكو شي مستحق", ok: !mc.due, go: () => MB.open({ sk: SK }) } : null
    ].filter(Boolean),
    weak: [], traps: []
  };
}

/* ---------- الهيكل ---------- */
export async function openSpot(id = "mp1", opt = {}) {
  if (needMember()) return;
  ID = id; LECS = null;
  const b = openSheet(`<div class="stn" id="stn"><div class="skel"></div><div class="skel"></div></div>`, "full pxs"); R = $("#stn", b);
  const [d, ex] = await Promise.all([load(id).catch(() => null), examCtx(id).catch(() => null)]);
  if (!R.isConnected) return;
  D = d; EX = ex;
  R.addEventListener("click", (e) => {
    const v = e.target.closest("[data-vid]"); if (v && D && D.vids) return openVid(D.vids[+v.dataset.vid]);
    const a = e.target.closest(".px-hide .px-ans"); if (a) a.classList.toggle("px-show"); // «خبّي الأجوبة»: تضغط الجواب يبين
  });
  if (!D) { R.innerHTML = `<div class="empty"><p>المحاكي ما وصل لتلفونك بعد. تأكد من النت وارجع جرّب.</p></div>`; return; }
  if (opt.to) goTo(opt.to); else home();
}
function stopT() { if (TM) clearInterval(TM); TM = null; if (OFF) { const f = OFF; OFF = null; f(); } }
function view(html, back = home, dark = false) {
  stopT(); VN++; R.innerHTML = html; R.scrollTop = 0;
  const sh = R.closest(".sheet"); if (sh) { sh.scrollTop = 0; sh.classList.toggle("px-dark", dark); }
  const bk = $(".stn-back", R); if (bk) bk.onclick = () => back();
}
const bar = (title, right = "") => `<div class="stn-bar"><button class="stn-back" aria-label="رجوع">‹</button><span>${title}</span>${right !== "" ? `<b>${right}</b>` : ""}</div>`;
// التنقّل داخل الخانة: data-go="info:dist" · "lab:5" · "learn:5" · "spot:5" · "mock"…  (here = الشاشة الحالية — الرجوع إلها)
function goTo(g, here = home) {
  const [k, a, a2] = String(g || "").split(":"), l = +a || 0, x = st();
  const unk = (L, m) => [...shuffle(L.filter((i) => m[i.k] !== 1)), ...shuffle(L.filter((i) => m[i.k] === 1))]; // اللي ما عرفتها أول
  switch (k) {
    case "info": return infoView(a || "", here);
    case "plan": return planView(here);
    case "labs": { home(); const el = $("#px-labs", R); if (el) setTimeout(() => el.scrollIntoView({ block: "start", behavior: "smooth" }), 60); return; }
    case "lab": return D.labs && D.labs[l] ? labPage(l) : home();
    case "learn": return D.labs && D.labs[l] ? learn(l) : home();
    case "spot": return practice(unk(D.spot.filter((i) => i.lab === l), x.s), "spot", here);
    case "oral": return practice(unk(D.oral.filter((i) => i.lab === l), x.o), "oral", here);
    case "steps": return stepsMenu(l, here);
    case "bench": return bTasks(D).length ? (a ? benchRun(a, a2 || "", here) : benchMenu(here)) : stepsMenu(0, here);
    case "imp": return impMenu(l, here);
    case "past": return pastMenu(here);
    case "pastl": { put((y) => { y.pqAt = Date.now(); }); return practice(shuffle([...D.spot.filter((i) => i.pq && i.lab === l).map((i) => ({ ...i, _k: "spot" })), ...D.oral.filter((i) => i.pq && i.lab === l).map((i) => ({ ...i, _k: "oral" }))]), "mix", here); }
    case "gal": return gallery(D.spot.filter((i) => i.ph && (!l || i.lab === l)), here);
    case "vids": return vidsMenu(here);
    case "hand": return handouts(here);
    case "quick": return quick(here);
    case "wrong": return redo(here);
    case "book": return MB.open({ sk: SK });
    case "mock": return mockSetup(here);
    case "resume": return a === "drill" ? resumeDrill(here) : resumeRun(here);
    case "spotm": return spotMenu("", here);
    case "oralm": return oralMenu("", here);
    default: return home();
  }
}
function bindGo(el, here) { $$("[data-go]", el).forEach((b) => (b.onclick = () => goTo(b.dataset.go, here))); }
function zoom(src) {
  const z = document.createElement("div"); z.className = "img-zoom"; z.innerHTML = `<img src="${esc(src)}" alt=""><button class="zx" aria-label="إغلاق">✕</button>`;
  z.onclick = () => z.remove(); document.body.appendChild(z);
}
function fig(it, lazy = false) {
  return `<figure class="stn-fig" style="aspect-ratio:${it.w || 4}/${it.h || 3}"><img src="${esc(imgOf(it))}" alt="" decoding="async"${lazy ? ` loading="lazy"` : ""}><figcaption class="stn-zoom">⤢</figcaption></figure>`;
}
function bindFig(el) { $$(".stn-fig", el).forEach((f) => { const im = $("img", f); f.onclick = () => zoom(im.src); im.onerror = () => { f.classList.add("bad"); f.innerHTML = `<p class="muted small">ما تحمّلت الصورة — تأكد من النت</p>`; }; }); }

/* ---------- 💡 طبيعة الأسئلة (D.hints) + 📌 «أهم شي» (D.focus) لكل مختبر — نص المحاضرة نفسه ---------- */
const HL = () => [...new Set([...Object.keys(D.hints || {}), ...Object.keys(D.focus || {})])].filter((l) => +l && ((D.hints || {})[l] || (D.focus || {})[l])).sort((a, b) => a - b);
const hq = (t) => { const a = String(t).split("» · «"); return `<ul dir="ltr">${a.map((q, i) => `<li>${esc((i ? "«" : "") + q + (i < a.length - 1 ? "»" : ""))}</li>`).join("")}</ul>`; };   // كل سؤال بسطر
const hf = (l) => { const f = D.focus && D.focus[l]; return f ? `<p class="stn-hf" dir="rtl">📌 ${esc(f)}</p>` : ""; };
function hintsBox(open) {
  const L = HL();
  if (!L.length) return D.hint ? `<p class="stn-hint" dir="rtl">${esc(D.hint)}</p>` : "";
  return `<details class="stn-hint stn-hints" dir="rtl"${open ? " open" : ""}><summary>💡 طبيعة الأسئلة من المحاضرات <small><bdi dir="ltr">(${L.map((l) => `Lab ${+l}`).join(" · ")})</bdi></small></summary>${L.map((l) => `<div class="stn-hl" dir="ltr"><b>Lab ${+l}</b>${D.hints && D.hints[l] ? hq(D.hints[l]) : ""}${hf(l)}</div>`).join("")}</details>`;
}
const labHint = (lab) => { const t = lab && D.hints && D.hints[lab], f = lab && D.focus && D.focus[lab]; return t || f ? `<div class="stn-hint stn-hints" dir="rtl"><b>💡 ${t ? "طبيعة أسئلة " : ""}<bdi dir="ltr">Lab ${+lab}</bdi>${t ? " بالمحاضرة" : ""}:</b>${t ? `<div class="stn-hl" dir="ltr">${hq(t)}</div>` : ""}${hf(lab)}</div>` : ""; };
const labRange = () => { const k = labsOf(D); return k.length ? `Lab ${k[0]}–${k[k.length - 1]}` : ""; };

/* ---------- 🏠 الخانة ---------- */
const WAY = (go, ic, b, sm, cls = "") => `<button class="px-w ${cls}" data-go="${go}"><i aria-hidden="true">${ic}</i><span><b>${b}</b><small>${sm}</small></span>${/wide/.test(cls) ? "<em>←</em>" : ""}</button>`;
function myBox(my, cd, sub) {
  if (my) return `<div class="px-me"><div><small>📍 موعدك</small><strong>${whenH(my)}</strong><em>${my.room ? `${esc(my.room)} · ` : ""}كروب <bdi dir="ltr">${esc(sub)}</bdi></em></div>${cd ? `<span class="px-cd ${cd.c}">${cd.t}</span>` : ""}</div>`;
  if (!EX) return "";
  if (EX.slots.length) return `<button class="px-me" data-go="info:dist"><div><small>📍 موعدك</small><strong>${sub ? `كروب <bdi dir="ltr">${esc(sub)}</bdi> مو بالتوزيع` : "كل كروب بموعده"}</strong><em>شوف توزيع المجاميع ←</em></div></button>`;
  const x = EX.x;
  return `<div class="px-me"><div><small>📅 الامتحان</small><strong>${DAYS[x.st.getDay()]}–${DAYS[x.en.getDay()]} <bdi dir="ltr">${dm(x.st)} – ${dm(x.en)}</bdi></strong><em>توزيع المجاميع بعده ما نزل</em></div></div>`;
}
function home() {
  const x = st(), r = ready(D, x), my = EX && EX.x.my, cd = cdOf(my), sub = (S.profile && S.profile.subgroup) || "";
  const sp = D.spot, ok = sp.filter((i) => x.s[i.k] === 1).length, oOk = D.oral.filter((i) => x.o[i.k] === 1).length, HI = hItems(D), hOk = HI.filter((i) => (x.h[i.k] || 0) >= 1).length, BT = bTasks(D), bOk = BT.filter((t) => (x.h[`b:${t.id}`] || 0) >= 1).length;
  const nY = sp.filter((i) => i.y49).length, wrong = wrongOf(D, x), last = (x.m || [])[0], nPh = sp.filter((i) => i.ph).length, nV = (D.vids || []).length, iS = sp.filter((i) => i.imp).length, iO = D.oral.filter((i) => i.imp).length;
  const mc = MB.counts(SK), P = planOf(ID, D, my), over = !!(P && P.over), nx = over ? null : nextOf(ID, D, x, my), td = P && !over ? P.days[0] : null, ar = arOf(D.title || (EX && EX.x.title));
  const dr = runOf(ID, "drill");
  const teaser = !td ? "" : td.kind === "exam" ? "اليوم امتحانك: مراجعة خفيفة بس" : td.kind === "review" ? "اليوم: مراجعة + امتحان تجريبي" : `اليوم: ${td.labs.map((l) => `Lab ${l}`).join(" · ")}${td.both ? " + تجريبي" : ""}`;
  view(`<header class="px-hero">
      <div class="px-h1"><span class="px-eb">خانة الامتحان</span><span class="px-brand" dir="ltr">MUCOM 50</span></div>
      <h2>الامتحان العملي${ar ? ` <span>${esc(lil(ar))}</span>` : ""}</h2>
      <p class="px-en" dir="ltr">${esc(enOf(D.title || (EX && EX.x.title) || ""))} Practical · ${esc(labRange())} · 10 Stations</p>
      ${myBox(my, cd, sub)}
      ${EX && EX.x.notice && !over ? `<button class="px-upd-b" data-go="info:upd"><span><b>📢 تبليغ الفرع <bdi dir="ltr">${dm(parseD(EX.x.notice.date))}</bdi></b><small>الوقت والملاحظات — اقراها قبل امتحانك</small></span><i aria-hidden="true">←</i></button>` : ""}
      <div class="px-rd"><div class="px-ring" style="--p:${r.pct}"><b>${r.pct}<small>%</small></b></div>
        <div><b>جاهزيتك</b><small>عرفت <bdi dir="ltr">${ok}/${sp.length}</bdi> صورة · <bdi dir="ltr">Oral ${oOk}/${D.oral.length}</bdi> · <bdi dir="ltr">Handling ${hOk}/${HI.length}</bdi>${last ? ` · آخر تجريبي <bdi dir="ltr">${last.pct != null ? `${last.pct}%` : `${last.sc}/10`}</bdi>` : ""}</small></div></div>
      ${over ? `<p class="px-over">✓ خلص امتحانك — بالتوفيق 🤍 الخانة تنشال وحدها الساعة 2 الظهر.</p>` : `<button class="px-next" data-go="${esc(nx.go)}"><span><small>الخطوة الجاية</small><b>${esc(nx.t)}</b></span><i aria-hidden="true">←</i></button>`}
    </header>
    ${dr ? `<div class="px-res"><button class="px-rs" data-go="resume:drill"><i aria-hidden="true">▶️</i><span><b>كمّل تمرينك من وين وقفت</b><small>${dr.kind === "oral" ? "🗣️ Oral" : dr.kind === "mix" ? "🔁 مراجعة" : "🔬 Spot"} · وصلت <bdi dir="ltr">${dr.i}/${(dr.L || []).length}</bdi> · محفوظ بتلفونك</small></span></button><button class="px-rx" data-rx="drill" aria-label="انسى هالتمرين">✕</button></div>` : ""}
    <div class="px-qk"><button data-go="info:fmt"><i aria-hidden="true">📝</i>شكل الامتحان</button><button data-go="info:dist"><i aria-hidden="true">🗓️</i>توزيع المجاميع</button><button data-go="info:mat"><i aria-hidden="true">📚</i>المادة</button></div>
    <h3 class="px-h">شلون تدرس؟ <small>كل الطرق على نفس مادة الامتحان — اختار اللي يناسبك</small></h3>
    <div class="px-ways">
      ${td ? WAY("plan", "🗓️", "خطتي لحد الامتحان", esc(teaser), "wide plan") : ""}
      ${WAY("labs", "📖", "ادرس مختبر مختبر", "اقرأ الصور والأجوبة ← اختبر نفسك")}
      ${EX ? WAY("hand", "📄", "الملازم", "ملزمة كل مختبر بـ«دفتري»") : ""}
      ${WAY("spotm", "🔬", "Spot", `${pl(sp.length, "صورة")} · عرفت ${ok}`)}
      ${WAY("oralm", "🗣️", "Oral", `${pl(D.oral.length, "سؤال")} · عرفت ${oOk}`)}
      ${BT.length ? WAY("bench", "🧫", "المحطة العملية", `تسويها بإيدك على البنچ · عبرت ${bOk} من ${BT.length}`, "bn-way") : WAY("steps", "🧫", "Handling", `${nEx(D.steps.length)} ترتيب خطوات`)}
      ${iS + iO ? WAY("imp", "📌", "المهم بس", `${impTxt(iS, iO)} مأشّرة مهم`) : ""}
      ${nY ? WAY("past", "📜", "أسئلة السنوات السابقة", `${pl(nY, "صورة")} من امتحانات قبل · بنص الملف`, "past") : ""}
      ${nPh ? WAY("gal", "📸", "صور مختبرنا", `${pl(nPh, "صورة")} حقيقية بأسمائها`) : ""}
      ${nV ? WAY("vids", "🎬", "فيديوهات", `${pl(nV, "فيديو")} من المختبر`) : ""}
      ${WAY("quick", "⚡", "جولة سريعة", "10 أسئلة بخمس دقايق")}
      ${wrong ? WAY("wrong", "🔁", "اللي ما عرفتها", `${pl(wrong, "سؤال")} ترجعلها`, "hot") : WAY("book", "📕", "دفتر أغلاطي", mc.due ? `${pl(mc.due, "غلطة")} مستحقة` : "مراجعة متباعدة لأغلاطك")}
      ${WAY("mock", "🎯", "امتحان تجريبي OSPE", `10 محطات بالجرس، ورقة إجابة وتصحيح — 8 Spot + Oral + Handling${BT.length ? " على البنچ" : ""}${last ? ` · آخر نتيجة ${last.pct != null ? `${last.pct}%` : `${last.sc}/10`}` : ""}`, "wide mock")}
    </div>
    <h3 class="px-h" id="px-labs">المختبرات <small>${nLab(r.L.length)} — اضغط أي واحد</small></h3>
    <div class="px-labs">${r.L.map(labRow).join("")}</div>
    ${hintsBox(false)}
    <p class="stn-note">ℹ️ = معلومة مو مكتوبة بالملزمة · ⚠️ = الملزمة نفسها مختلفة بهالنقطة · 📌 = مأشّر مهم (الدكتورة، أو صور تجي بالامتحان)</p>`, home, true);
  bindGo(R, home);
  $$("[data-rx]", R).forEach((b) => (b.onclick = () => { runDrop(b.dataset.rx); home(); }));
}
function labRow(s) {
  const nV = (D.vids || []).filter((v) => v.lab === s.l).length, m = Math.round(s.m * 100);
  return `<button class="px-lab ${s.m >= MASTER ? "ok" : ""}" data-go="lab:${s.l}"><span class="px-ln">${s.l}</span>
    <span class="px-lt"><b dir="ltr">${esc(D.labs[s.l] || "")}</b><small>${pl(s.Sp.length, "صورة")} · <bdi dir="ltr">${s.O.length} Oral</bdi>${s.H.length ? ` · <bdi dir="ltr">${s.H.length} Handling</bdi>` : ""}${nV ? ` · 🎬 ${nV}` : ""}${s.rv ? " · 📖 قريته" : ""}</small><i class="px-bar"><u style="width:${m}%"></u></i></span>
    <em><bdi dir="ltr">${s.m >= MASTER ? "✓" : `${m}%`}</bdi></em></button>`;
}

/* ---------- 🧪 صفحة المختبر: كل طرق دراسته ---------- */
const STEP = (attr, ic, b, sm, em = "", cls = "") => `<button class="px-st ${cls}" ${attr}><i aria-hidden="true">${ic}</i><span><b>${b}</b><small>${sm}</small></span><em>${em}</em></button>`;
function labPage(l) {
  const x = st(), s = labStat(D, l, x), L = labsOf(D), i = L.indexOf(l), here = () => labPage(l), m = Math.round(s.m * 100);
  const V = (D.vids || []).map((v, j) => [v, j]).filter(([v]) => v.lab === l), P = s.Sp.filter((it) => it.ph), iS = s.Sp.filter((it) => it.imp).length, iO = s.O.filter((it) => it.imp).length;
  const pS = s.Sp.filter((it) => it.pq).length, pO = s.O.filter((it) => it.pq).length;
  const bH = s.H.filter((i) => i.bench), sH = s.H.filter((i) => !i.bench);
  view(`${bar(`Lab ${l}`, `<bdi dir="ltr">${m}%</bdi>`)}
    <div class="px-lh"><h2 dir="ltr">${esc(D.labs[l] || "")}</h2>
      <div class="px-lst"><span><b>${s.ks}/${s.Sp.length}</b><small>Spot</small></span>${s.O.length ? `<span><b>${s.ko}/${s.O.length}</b><small>Oral</small></span>` : ""}${s.H.length ? `<span><b>${s.kh}/${s.H.length}</b><small>Handling</small></span>` : ""}<span class="${s.rv ? "ok" : ""}"><b>${s.rv ? "✓" : "—"}</b><small>قريته</small></span></div>
      <i class="px-bar"><u style="width:${m}%"></u></i></div>
    ${labHint(l)}
    <h3 class="px-h">ادرسه بهالطرق</h3>
    <div class="px-sts">
      ${STEP(`data-go="learn:${l}"`, "📖", "اقرأ المختبر", `${pl(s.Sp.length, "صورة")} وأجوبتها${s.O.length ? " · الـ Oral" : ""}${s.H.length ? " · الخطوات" : ""}`, s.rv ? "✓" : "", s.rv ? "" : "hot")}
      <div id="px-ho" hidden></div>
      ${STEP(`data-go="spot:${l}"`, "🔬", "اختبرني بالصور", `عرفت ${s.ks} من ${s.Sp.length} · اللي ما عرفتها تجي أول`, s.Sp.length && s.ks === s.Sp.length ? "✓" : "")}
      ${s.O.length ? STEP(`data-go="oral:${l}"`, "🗣️", "Oral المختبر", `عرفت ${s.ko} من ${s.O.length}`, s.ko === s.O.length ? "✓" : "") : ""}
      ${bH.length ? STEP(`data-go="bench"`, "🧫", "المحطة العملية — على البنچ", `تسويها بإيدك مثل الامتحان · عبرت ${bH.filter((i) => (x.h[i.k] || 0) >= 1).length} من ${bH.length}`, bH.every((i) => (x.h[i.k] || 0) >= 1) ? "✓" : "", "bn-way") : ""}
      ${sH.length ? STEP(`data-go="steps:${l}"`, "🧫", "رتّب الخطوات", nEx(sH.length), sH.every((i) => (x.h[i.k] || 0) >= 1) ? "✓" : "") : ""}
      ${iS + iO ? STEP(`data-go="imp:${l}"`, "📌", "المهم بس", `${impTxt(iS, iO)} مأشّرة مهم`) : ""}
      ${pS + pO ? STEP(`data-go="pastl:${l}"`, "📜", "إجا بالسنين السابقة", `${impTxt(pS, pO)} — من امتحانات قبل`) : ""}
      ${P.length ? STEP(`data-go="gal:${l}"`, "📸", "صور مختبرنا", `${pl(P.length, "صورة")} حقيقية بأسمائها`) : ""}
    </div>
    ${vlist(V)}
    <div class="stn-row px-nav">${i > 0 ? `<button class="btn" data-go="lab:${L[i - 1]}">→ Lab ${L[i - 1]}</button>` : ""}${i >= 0 && i < L.length - 1 ? `<button class="btn" data-go="lab:${L[i + 1]}">Lab ${L[i + 1]} ←</button>` : ""}</div>`);
  bindGo(R, here);
  const vn = VN;
  lecFor(l).then((h) => { const el = $("#px-ho", R); if (!h || !el || vn !== VN) return; el.outerHTML = STEP(`data-lec="${esc(h.l.id)}"`, "📄", "الملزمة", rdLink(h.l) ? "تنفتح بـ«دفتري» — تكدر تكتب وتأشّر عليها" : "صفحة المحاضرة", "←"); bindLec(R); }).catch(() => {});
}

/* ---------- 📖 اقرأ المختبر: كل صوره بأجوبتها + الـ Oral + الخطوات (وتكدر تخبّي الأجوبة) ---------- */
function learn(l, back = () => labPage(l)) {
  const x = st(), s = labStat(D, l, x), L = labsOf(D), nxt = L[L.indexOf(l) + 1], V = (D.vids || []).map((v, j) => [v, j]).filter(([v]) => v.lab === l), HS = s.H.filter((h) => !h.bench);
  view(`${bar(`📖 Lab ${l}`)}
    <div class="px-lrnh"><h2 dir="ltr">${esc(D.labs[l] || "")}</h2>
      <label class="switch"><input type="checkbox" id="px-hd"><i></i><span>خبّي الأجوبة — اضغط الجواب حتى يبين</span></label></div>
    ${labHint(l)}
    <div class="px-lrn" id="px-lrn">
      <h3 class="px-h">🔬 الصور <small>${s.Sp.length}</small></h3>
      ${s.Sp.map((it, n) => `<article class="px-li"${ELI(it)}>${fig(it, true)}<p class="stn-kind">${n + 1} · ${it.ph ? "📸 من مختبرنا" : it.y49 ? "📜 امتحان سابق" : "من الملزمة"}${it.imp ? IMPT : ""}${it.pq && !it.y49 ? PQT(it) : ""}</p>
        <ol class="stn-qs" dir="ltr">${it.q.map((q, j) => `<li><span>${esc(q)}</span><div class="stn-a px-ans">${esc(it.a[j] || "")}</div></li>`).join("")}</ol>
        ${it.t ? `<p class="stn-tip px-ans" dir="auto">💡 ${esc(it.t)}</p>` : ""}${FIXN(it, "px-ans")}</article>`).join("")}
      ${s.O.length ? `<h3 class="px-h">🗣️ Oral <small>${s.O.length}</small></h3>${s.O.map((o) => `<article class="px-li"${ELI(o)}><p class="stn-kind">${esc(BR[o.br] || "")}${o.imp ? IMPT : ""}${PQT(o)}</p><p class="stn-q" dir="ltr">${esc(o.q)}</p><div class="stn-a stn-oa px-ans" dir="ltr">${esc(o.a)}</div>${FIXN(o, "px-ans")}</article>`).join("")}` : ""}
      ${HS.length ? `<h3 class="px-h">🧫 الخطوات <small>${HS.length}</small></h3>${HS.map((h) => `<article class="px-li"${ELI(h)}><p class="stn-q" dir="ltr">${esc(h.t)}</p><ol class="stn-ord key px-ans" dir="ltr">${h.s.map((t, n) => `<li><b>${n + 1}</b><span>${esc(t)}</span></li>`).join("")}</ol></article>`).join("")}` : ""}
      ${s.H.some((i) => i.bench) ? `<button class="btn block bn-cta" data-go="bench">🧫 جرّبها بإيدك على البنچ — مثل محطة الامتحان</button>` : ""}
      ${vlist(V)}
    </div>
    <div class="px-lrnf" id="px-lrnf"></div>`, back);
  bindFig(R); bindGo($("#px-lrn", R), () => learn(l, back));
  $("#px-hd", R).onchange = (e) => $("#px-lrn", R).classList.toggle("px-hide", e.target.checked);
  const foot = () => {
    const f = $("#px-lrnf", R), rv = !!(st().rv || {})[l]; if (!f) return;
    f.innerHTML = rv ? `<p class="px-ok">✓ قريت Lab ${l} — هسه اختبر نفسك</p><div class="stn-row"><button class="btn primary" data-go="spot:${l}">🔬 اختبرني بصوره</button>${nxt ? `<button class="btn" data-go="learn:${nxt}">📖 Lab ${nxt} ←</button>` : ""}</div>`
      : `<button class="btn primary block" id="px-rv">✓ خلصت قراءة Lab ${l}</button>`;
    bindGo(f, () => labPage(l));
    const b = $("#px-rv", f); if (b) b.onclick = () => { put((y) => { y.rv = { ...(y.rv || {}), [l]: Date.now() }; }); foot(); };
  };
  foot();
}

/* ---------- 🗓️ خطتي لحد الامتحان ---------- */
function planLab(l, y) {
  const s = labStat(D, l, y), sOk = !s.Sp.length || s.ks / s.Sp.length >= 0.7, oOk = !s.O.length || s.ko / s.O.length >= 0.7, done = s.m >= MASTER;
  return `<button class="px-pl ${done ? "ok" : ""}" data-go="lab:${l}"><span class="px-ln">${done ? "✓" : l}</span><span><b dir="ltr">Lab ${l} · ${esc(D.labs[l] || "")}</b>
    <small><i class="${s.rv ? "y" : ""}">📖 ${s.rv ? "قريته" : "اقرأ"}</i><i class="${sOk ? "y" : ""}">🔬 ${s.ks}/${s.Sp.length}</i>${s.O.length ? `<i class="${oOk ? "y" : ""}">🗣️ ${s.ko}/${s.O.length}</i>` : ""}${s.H.length ? `<i class="${s.kh === s.H.length ? "y" : ""}">🧫 ${s.kh}/${s.H.length}</i>` : ""}</small></span><em>${done ? "✓" : "←"}</em></button>`;
}
const taskRow = (t) => `<button class="px-pl task ${t.ok ? "ok" : ""}" data-go="${esc(t.go)}"><span class="px-ln">${t.ok ? "✓" : "•"}</span><span><b>${esc(t.t)}</b>${t.s ? `<small>${esc(t.s)}</small>` : ""}</span><em>${t.ok ? "✓" : "←"}</em></button>`;
function planView(back = home) {
  const my = EX && EX.x.my, P = planOf(ID, D, my), now = Date.now(), here = () => planView(back);
  if (!P || P.over) {
    view(`${bar("🗓️ خطتي لحد الامتحان")}<div class="empty"><p>${P ? "✓ خلص امتحانك — بالتوفيق 🤍" : "الخطة تحتاج موعد امتحانك: كروبك مو بتوزيع المجاميع، أو التوزيع بعده ما نزل."}</p></div>`, back);
    return;
  }
  const y = st(), mastered = ready(D, y).L.filter((s) => s.m >= MASTER).map((s) => s.l);
  const card = (dd, i) => {
    const t = dd.t, dn = dDiff(t, now), lbl = dn === 0 ? "اليوم" : dn === 1 ? "باچر" : DAYS[new Date(t).getDay()];
    const tag = dd.kind === "exam" ? "يوم امتحانك" : dd.kind === "review" ? "مراجعة وتجريبي" : `${nLab(dd.labs.length)}${dd.both ? " + تجريبي" : ""}`;
    let body = "";
    if (dd.kind === "learn") body = dd.labs.map((l) => planLab(l, y)).join("") + (dd.both ? reviewTasks(D, y, t).map(taskRow).join("") : "");
    else if (dd.kind === "review") body = reviewTasks(D, y, t).map(taskRow).join("");
    else body = `<p class="px-exn">☀️ لا تبدي شي جديد يوم الامتحان: راجع المهم وأغلاطك بس، واطلع بوقتك.</p>${reviewTasks(D, y, t).filter((q) => q.go !== "mock").map(taskRow).join("")}<p class="px-exw">📍 ${slotH(my)}${my.room ? ` · ${esc(my.room)}` : ""}</p>`;
    return `<section class="px-day ${i === 0 ? "now" : ""} ${dd.kind}"><header><b>${lbl}</b><small>${dn <= 1 ? `${DAYS[new Date(t).getDay()]} ` : ""}<bdi dir="ltr">${dm(new Date(t))}</bdi></small><em>${tag}</em></header>${body}</section>`;
  };
  view(`${bar("🗓️ خطتي لحد الامتحان")}
    <div class="px-plh"><p>امتحانك <b>${whenH(my)}</b>${my.room ? ` · ${esc(my.room)}` : ""}</p>
      <small>${P.n ? `عندك ${P.n === 1 ? "يوم واحد" : nDay(P.n)} دراسة قبله` : "امتحانك اليوم"} · الخطة تتعدّل وحدها كل يوم على اللي باقي</small></div>
    ${P.days.map(card).join("")}
    ${mastered.length ? `<p class="px-mst">✓ متقن: ${mastered.map((l) => `Lab ${l}`).join(" · ")}</p>` : ""}
    <p class="stn-note">«متقن» = 80% وأكثر: قريته، وعرفت صوره والـ Oral مالته. المختبرات اللي باقية تتوزّع حسب حجمها، وآخر يوم قبل الامتحان للمراجعة والتجريبي.</p>`, back);
  bindGo(R, here);
}

/* ---------- 📋 تفاصيل الامتحان: موعدك · توزيع المجاميع · شكل الامتحان · المادة ---------- */
const FMT0 = [
  { i: "🔟", t: "10 محطات (Stations)، وورقة الإجابة من الفرع — بيها خانة لكل سؤال" },
  { i: "🔬", t: "8 محطات Spot من مادة العملي: أدوات وتستات وميديا (صورة أو الشي نفسه)، وبكتيريا (سلايد عالمجهر أو صورة). أغلب الأسئلة فرعين وبعضها فرع واحد" },
  { i: "🗣️", t: "محطة Oral من العملي مو النظري: Bacteriology أو Virology أو Immunology" },
  { i: "🧫", t: "محطة مهارة عملية: Handling of bacterial cultures" },
  { i: "🔁", t: "تبدي من المحطة اللي توكف عندها وتمشي ويه السهم لحد المحطة اللي قبلها (بديت بـ 4؟ تخلص بـ 3). كل جواب بخانة رقم محطته" },
  { i: "☕", t: "بيها 2–3 محطات استراحة تقريباً" }
];
// الأيام اللي بيها وجبات من تبليغ الفرع (o.b ← batch): عنوان الوجبة ووقتها مثل البوستر، والكروب اللي إله نص خاص (o.t) يبين تحت رمزه
function distH(L, me, BT = {}) {
  const days = new Map();
  L.forEach((o) => { const k = day0(o.date); if (!days.has(k)) days.set(k, new Map()); const T = days.get(k), kk = o.b && BT[o.b] ? `b${o.b}` : `${o.s}|${o.e}`; if (!T.has(kk)) T.set(kk, []); T.get(kk).push(o); });
  const head = (o) => { const b = o.b && BT[o.b]; return b ? `<p class="px-tb"><b>${esc(b.n || "")}</b>${b.t ? (/^[\d:]+$/.test(b.t) ? `<bdi dir="ltr">${esc(b.t)}</bdi>` : esc(b.t)) : ""}</p>` : `<p dir="ltr">${hh(o.s)} – ${hh(o.e)}</p>`; };
  return `<div class="px-dist">${[...days.entries()].map(([k, T]) => {
    const d = new Date(k), mine = [...T.values()].flat().some((o) => o.sub === me);
    return `<div class="px-dd ${mine ? "me" : ""}"><div class="px-dh"><b>${DAYS[d.getDay()]}</b><small dir="ltr">${dm(d)}</small></div>
      ${[...T.values()].map((G) => `<div class="px-ts">${head(G[0])}<div class="px-gs">${G.map((o) => `<span class="px-g ${isPar(o.room) ? "par" : "mic"} ${o.sub === me ? "me" : ""}"><b dir="ltr">${esc(o.sub)}</b><small>${esc(o.room.replace(/^مختبر\s+/, ""))}</small>${o.t ? `<em class="px-gt">${esc(o.t)}</em>` : ""}${o.sub === me ? "<i>انت</i>" : ""}</span>`).join("")}</div></div>`).join("")}</div>`;
  }).join("")}</div>`;
}
// 📢 تبليغ الفرع عن الامتحان (x.notice بـ data/exams.json): يبين بالخانة بس — مو تبليغ بالمنصة
const noticeH = (n) => `<section class="px-sec px-upd" id="px-s-upd"><h3>📢 تبليغ الفرع <small><bdi dir="ltr">${dm(parseD(n.date))}</bdi></small></h3>
  ${n.head ? `<p>${esc(n.head)}</p>` : ""}${(n.items || []).length ? `<ul>${n.items.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}</section>`;
function infoView(sec = "", back = home) {
  put((x) => { if (!x.rd) x.rd = Date.now(); });
  const my = EX && EX.x.my, sub = (S.profile && S.profile.subgroup) || "", cd = cdOf(my), sc = (EX && EX.sc) || {};
  const fmt = (Array.isArray(sc.fmt) && sc.fmt.length ? sc.fmt : FMT0).slice(0, 10), rooms = [...new Set(((EX && EX.slots) || []).map((o) => o.room).filter(Boolean))].sort((a, b) => isPar(a) - isPar(b));
  view(`${bar("📋 تفاصيل الامتحان")}
    ${my ? `<section class="px-sec" id="px-s-me"><h3>📍 موعدك</h3><div class="px-myc"><div><strong>${whenH(my)}</strong><span>${my.room ? `${esc(my.room)} · ` : ""}كروب <bdi dir="ltr">${esc(sub)}</bdi></span></div>${cd ? `<span class="px-cd ${cd.c}">${cd.t}</span>` : ""}</div>
      <button class="btn sm" id="px-ics">📅 ضيف موعدي لتقويم التلفون</button>${EX.x.notice ? `<p class="muted small">ضفته للتقويم قبل تبليغ <bdi dir="ltr">${dm(parseD(EX.x.notice.date))}</bdi>؟ احذفه وضيفه من جديد حتى يصير بالوقت الجديد.</p>` : ""}</section>` : ""}
    ${EX && EX.x.notice ? noticeH(EX.x.notice) : ""}
    <section class="px-sec" id="px-s-dist"><h3>🗓️ توزيع المجاميع على المختبرات</h3>${EX && EX.slots.length ? `${distH(EX.slots, sub, EX.x.batch || {})}<p class="px-leg">${rooms.map((rm) => `<span><i class="${isPar(rm) ? "par" : "mic"}"></i>${esc(rm)}</span>`).join("")}</p>` : `<p class="muted">توزيع المجاميع بعده ما نزل — أول ما ينزل يطلع هنا ويّا موعدك.</p>`}</section>
    <section class="px-sec" id="px-s-fmt"><h3>📝 شكل الامتحان</h3><ul class="px-fmt">${fmt.map((f) => `<li><span aria-hidden="true">${esc(f.i || "•")}</span><span dir="auto">${esc(f.t || "")}</span></li>`).join("")}</ul></section>
    <section class="px-sec" id="px-s-mat"><h3>📚 المادة <small>${nLab(labsOf(D).length)}</small></h3><div class="px-mat">${labsOf(D).map((l) => `<button data-go="lab:${l}"><b dir="ltr">Lab ${l}</b><span dir="ltr">${esc(D.labs[l] || "")}</span></button>`).join("")}</div>${sc.note ? `<p class="px-note" dir="auto">${esc(sc.note)}</p>` : ""}</section>
    ${hintsBox(true)}`, back);
  bindGo(R, () => infoView("", back));
  const ics = $("#px-ics", R); if (ics) ics.onclick = () => import("./focus.js").then((m) => m.exportICS("exams")).catch(() => {});
  if (sec) { const el = $(`#px-s-${sec}`, R); if (el) setTimeout(() => el.scrollIntoView({ block: "start", behavior: "smooth" }), 60); }
}

/* ---------- 📄 الملازم (محاضرات العملي اللي بمادة الامتحان) — تنفتح بـ«دفتري» فوق الخانة ---------- */
const RDX = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)[\w-]{20,}/;
const rdLink = (l) => (l.links || []).find((f) => f && RDX.test(f.url || "") && !/ppt|power|word|docx?|excel|xls/i.test(f.label || ""));
const tidy = (t) => String(t || "").replace(/\s*\(\d{2}-\d{2}\)[\s\d]*$/, "").replace(/\s+\d{6}\s+\d{6}$/, "").trim() || String(t || "");
async function lecsAll() {
  if (LECS) return LECS;
  if (!EX) return [];
  const ES = await import("./examscope.js"), s = await ES.scopeStatus(EX.x).catch(() => null);
  return (LECS = s ? s.groups.flatMap((g) => g.lecs.map((l) => ({ l, sn: g.name }))) : []);
}
const lecFor = async (lab) => (await lecsAll()).find((h) => +h.l.number === +lab) || null;
function openLec(l, sn = "") {
  const f = rdLink(l);
  if (f) return import("./reader.js").then((m) => m.openHandout(l, f.url, f.label || "", { subjName: sn, staff: isStaff() })).catch(() => window.open(f.url, "_blank", "noopener"));
  return import("./lectures.js").then((m) => m.openLectureById(l.id));
}
function bindLec(el) { $$("[data-lec]", el).forEach((b) => (b.onclick = async () => { const h = (await lecsAll()).find((o) => o.l.id === b.dataset.lec); if (h) openLec(h.l, h.sn); })); }
async function handouts(back = home) {
  view(`${bar("📄 الملازم")}<div class="skel"></div><div class="skel"></div>`, back);
  const vn = VN, [L, done] = await Promise.all([lecsAll().catch(() => []), doneSet().catch(() => new Set())]);
  if (vn !== VN || !R.isConnected) return;
  view(`${bar("📄 الملازم", L.length || "")}<p class="muted">ملزمة كل مختبر تنفتح بـ«دفتري»: تقرا، تكتب، وتأشّر عليها — وتبقى بتلفونك. وتكدر تحدد «خلصتها» من صفحة المحاضرة.</p>
    ${L.length ? `<div class="px-labs">${L.map(({ l }) => `<button class="px-lab ${done.has(l.id) ? "ok" : ""}" data-lec="${esc(l.id)}"><span class="px-ln">${esc(String(l.number || "•"))}</span><span class="px-lt"><b dir="auto">${esc(tidy(l.title))}</b><small>${done.has(l.id) ? "✓ خلصتها · " : ""}${rdLink(l) ? "📄 تنفتح بدفتري" : "صفحة المحاضرة"}</small></span><em>←</em></button>`).join("")}</div>` : `<div class="empty"><p>الملازم مو متوفرة هسه — تأكد من النت.</p></div>`}`, back);
  bindLec(R);
}

/* ---------- 📌 المهم بس · ⚡ جولة سريعة ---------- */
function impMenu(lab = 0, back = home) {
  const x = st(), labs = labsOf(D).filter((n) => D.spot.some((i) => i.imp && i.lab === n) || D.oral.some((i) => i.imp && i.lab === n));
  const A = D.spot.filter((i) => i.imp && (!lab || i.lab === lab)), B = D.oral.filter((i) => i.imp && (!lab || i.lab === lab)), here = () => impMenu(lab, back);
  const kn = A.filter((i) => x.s[i.k] === 1).length + B.filter((i) => x.o[i.k] === 1).length;
  view(`${bar("📌 المهم بس")}<p class="muted">اللي أشّرت عليه الدكتورة «مهم» بالمحاضرة، والصور اللي تجي بالامتحان.</p>
    <div class="chips stn-labs"><button class="chip ${lab ? "" : "on"}" data-il="0">الكل</button>${labs.map((n) => `<button class="chip ${lab === n ? "on" : ""}" data-il="${n}">Lab ${n}</button>`).join("")}</div>
    <div class="stn-sum"><b>${[A.length ? pl(A.length, "صورة") : "", B.length ? `${B.length} Oral` : ""].filter(Boolean).join(" · ") || "ماكو شي مأشّر"}</b><small class="muted">عرفت ${kn} من ${A.length + B.length}</small></div>
    <button class="btn primary block" data-im="all">ابدأ الكل (${A.length + B.length})</button>
    ${A.length && B.length ? `<div class="stn-row"><button class="btn" data-im="s">🔬 الصور بس (${A.length})</button><button class="btn" data-im="o">🗣️ الـ Oral بس (${B.length})</button></div>` : ""}`, back);
  $$("[data-il]", R).forEach((b) => (b.onclick = () => impMenu(+b.dataset.il, back)));
  $$("[data-im]", R).forEach((b) => (b.onclick = () => {
    const k = b.dataset.im, sp = A.map((i) => ({ ...i, _k: "spot" })), or = B.map((i) => ({ ...i, _k: "oral" }));
    put((y) => { y.impAt = Date.now(); });
    practice(shuffle(k === "s" ? sp : k === "o" ? or : [...sp, ...or]), "mix", here);
  }));
}
// 📜 أسئلة السنوات السابقة: صور الملف وأسئلته حرفياً (y49) + نفس المحطات بصور الخانة (pq)، ووين الملف يختلف عن الملزمة = نص الملزمة نفسه (fix)
// 🔒 قاعدة حسن (2026-12-16): ولا كلمة تتبدل بكلمة ثانية — السؤال والجواب مثل الملف، والفرق يطلع بنص الملزمة بين «»
function pastMenu(back = home) {
  const x = st(), Y = D.spot.filter((i) => i.y49), S0 = D.spot.filter((i) => i.pq && !i.y49), O = D.oral.filter((i) => i.y49), here = () => pastMenu(back);
  const F = [...new Map([...D.spot, ...D.oral].filter((i) => i.fix).map((i) => [i.fix, i])).values()].sort((a, b) => a.lab - b.lab);
  const kn = Y.filter((i) => x.s[i.k] === 1).length;
  view(`${bar("📜 أسئلة السنوات السابقة")}
    <p class="muted">صور وأسئلة إجت بامتحانات الدفعات السابقة — من الملف اللي ينتشر بين الطلبة (دفعة 49). السؤال والجواب منقولين من الملف حرفياً، ووين الملف يختلف عن الملزمة يطلعلك 📖 نص الملزمة ويا الجواب.</p>
    <div class="stn-sum"><b>${pl(Y.length, "صورة")}${O.length ? ` · ${O.length} Oral` : ""}</b><small class="muted">عرفت ${kn} من ${Y.length}</small></div>
    <button class="btn primary block" data-pq="y">📜 صور الامتحانات السابقة (${Y.length})</button>
    <div class="stn-row">${O.length ? `<button class="btn" data-pq="o">🗣️ الـ Oral اللي إجا (${O.length})</button>` : ""}${S0.length ? `<button class="btn" data-pq="s">🔁 نفس المحطات بصور الخانة (${S0.length})</button>` : ""}</div>
    <button class="btn ghost block" data-pq="g">🖼️ شوف الصور بأجوبتها</button>
    ${F.length ? `<h3 class="px-h">📖 وين الملف يختلف عن الملزمة <small>الملزمة هي المرجع — نصها بين «»</small></h3><div class="px-fixl">${F.map((i) => `<p><b dir="ltr">Lab ${i.lab}</b>${esc(i.fix)}</p>`).join("")}</div>` : ""}
    <p class="stn-note">ℹ️ ترقيم المختبرات بالملف قديم — هنا كل سؤال بمختبره بالخانة. المختبر الأول (Biosafety) مو من مادة امتحاننا.</p>`, back);
  $$("[data-pq]", R).forEach((b) => (b.onclick = () => {
    const k = b.dataset.pq; put((y) => { y.pqAt = Date.now(); });
    if (k === "g") return gallery(Y, here, "📜 صور الامتحانات السابقة");
    practice(shuffle(k === "o" ? O : k === "s" ? S0 : Y), k === "o" ? "oral" : "spot", here);
  }));
}
function quick(back = home) {
  const x = st(), lean = (L, m) => [...shuffle(L.filter((i) => m[i.k] !== 1)), ...shuffle(L.filter((i) => m[i.k] === 1))];
  put((y) => { y.qAt = Date.now(); });
  practice(shuffle([...lean(D.spot, x.s).slice(0, 7).map((i) => ({ ...i, _k: "spot" })), ...lean(D.oral, x.o).slice(0, 3).map((i) => ({ ...i, _k: "oral" }))]), "mix", back);
}

/* ---------- Spot حسب المختبر ---------- */
function spotMenu(lab = "", back = home) {
  const x = st(), labs = labsOf(D);
  const L = D.spot.filter((i) => !lab || i.lab === +lab), done = L.filter((i) => x.s[i.k] === 1).length, P = L.filter((i) => i.ph), IM = L.filter((i) => i.imp), here = () => spotMenu(lab, back);
  view(`${bar("🔬 Spot")}
    <div class="chips stn-labs"><button class="chip ${lab ? "" : "on"}" data-l="">الكل</button>${labs.map((n) => `<button class="chip ${+lab === n ? "on" : ""}" data-l="${n}">Lab ${n}</button>`).join("")}</div>
    <div class="stn-sum"><b dir="ltr">${lab ? esc(D.labs[lab] || "") : labRange()}</b><small class="muted">${pl(L.length, "صورة")} · عرفت ${done}</small></div>
    ${labHint(lab)}
    <button class="btn primary block" id="stn-go">ابدأ (${L.length})</button>
    ${L.some((i) => x.s[i.k] !== 1) && done ? `<button class="btn ghost block" id="stn-left">بس اللي ما عرفتها بعد (${L.length - done})</button>` : ""}
    ${IM.length ? `<button class="btn ghost block" id="stn-imp">📌 بس المأشّر مهم (${IM.length})</button>` : ""}
    ${vlist((D.vids || []).map((v, i) => [v, i]).filter(([v]) => !lab || v.lab === +lab))}
    ${P.length ? `<div class="stn-real"><div><b>📸 صور من مختبرنا</b><small class="muted">${pl(P.length, "صورة")} حقيقية من مختبرنا (أدوات وأجهزة وأطباق وفحوصات وصور مجهر)، مو من الملزمة</small></div>
      <div class="stn-row"><button class="btn" id="stn-gal">شوفها بأسمائها</button><button class="btn" id="stn-real">تدرّب عليها</button></div></div>` : ""}`, back);
  $$("[data-l]", R).forEach((b) => (b.onclick = () => spotMenu(b.dataset.l, back)));
  $("#stn-go", R).onclick = () => practice(shuffle(L), "spot", here);
  const lf = $("#stn-left", R); if (lf) lf.onclick = () => practice(shuffle(L.filter((i) => st().s[i.k] !== 1)), "spot", here);
  const im = $("#stn-imp", R); if (im) im.onclick = () => practice(shuffle(IM), "spot", here);
  const gl = $("#stn-gal", R); if (gl) gl.onclick = () => gallery(P, here);
  const rl = $("#stn-real", R); if (rl) rl.onclick = () => practice(shuffle(P), "spot", here);
}
// 📸 معرض صور مختبرنا: الصورة واسمها — تضغط الصورة تتكبّر، وتضغط الاسم يطلع شنو هي وشنو تستعمل
function gallery(list, back, title = "📸 صور مختبرنا") {
  view(`${bar(title, list.length)}<p class="muted small">اضغط الصورة تتكبّر، واضغط الاسم يطلع الجواب الكامل.</p>
    <div class="stn-gal">${list.map((it) => `<div class="stn-gi">${fig(it, true)}<details${ELI(it)}><summary dir="ltr">${it.imp ? "📌 " : ""}${esc(it.n || it.a[0])}</summary><div dir="ltr">${it.a.map((a) => `<p>${esc(a)}</p>`).join("")}</div>${it.t ? `<p class="stn-gt" dir="auto">💡 ${esc(it.t)}</p>` : ""}</details></div>`).join("")}</div>
    <button class="btn primary block" id="stn-real">تدرّب عليها (${list.length})</button>`, back);
  bindFig(R);
  $("#stn-real", R).onclick = () => practice(shuffle(list), "spot", back);
}
function redo(back = home) {
  const x = st();
  put((y) => { y.wAt = Date.now(); });
  practice(shuffle([...D.spot.filter((i) => x.s[i.k] === 0).map((i) => ({ ...i, _k: "spot" })), ...D.oral.filter((i) => x.o[i.k] === 0).map((i) => ({ ...i, _k: "oral" }))]), "mix", back);
}

// بطاقة وحدة: Spot (صورة + أسئلة) أو Oral (سؤال) — تجاوب بذهنك، «شوف الجواب»، وتقيّم نفسك
function card(it, kind) {
  if (kind === "oral") return `<div class="stn-card"${ELI(it, true)}><p class="stn-kind">🗣️ Oral · ${esc(BR[it.br] || "")}${it.lab ? ` · Lab ${it.lab}` : ""}${it.imp ? IMPT : ""}${PQT(it)}</p>
      <p class="stn-q" dir="ltr">${esc(it.q)}</p><div class="stn-a stn-oa" dir="ltr" hidden>${esc(it.a)}</div>${FIXN(it)}${vbtns(it.k)}</div>`;
  return `<div class="stn-card"${ELI(it, true)}>${fig(it)}<p class="stn-kind">🔬 Spot · Lab ${it.lab}${D.labs && D.labs[it.lab] ? ` · <span dir="ltr">${esc(D.labs[it.lab])}</span>` : ""}${it.ph ? `<span class="stn-tag">📸 من مختبرنا</span>` : ""}${it.imp ? IMPT : ""}${PQT(it)}</p>
    <ol class="stn-qs" dir="ltr">${it.q.map((q, i) => `<li><span>${esc(q)}</span><div class="stn-a" hidden>${esc(it.a[i] || "")}</div></li>`).join("")}</ol>
    ${it.t ? `<p class="stn-tip" dir="auto" hidden>💡 ${esc(it.t)}</p>` : ""}${FIXN(it)}${vbtns(it.k)}</div>`;
}
const IMPT = `<span class="stn-tag imp">📌 مهم</span>`;
const PQT = (it) => (it.pq ? `<span class="stn-tag pq">${it.y49 ? "📜 من امتحان سابق" : "🔁 إجا بالسنين السابقة"}</span>` : "");
const FIXN = (it, cls = "") => (it.fix ? `<p class="stn-fix ${cls}" dir="rtl" ${cls ? "" : "hidden"}>📖 ${esc(it.fix)}</p>` : "");
const reveal = (el) => { $$(".stn-a, .stn-tip, .stn-vbtn, .stn-fix", el).forEach((a) => (a.hidden = false)); $$("[data-eli-wait]", el).forEach((a) => a.removeAttribute("data-eli-wait")); };

/* ---------- 🎬 فيديو من المختبر ---------- */
const mmss = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
// أزرار الفيديو المرتبط بمحطة أو سؤال (مخفية لحد ما ينكشف الجواب — حتى ما تكشفه)
const vbtns = (k) => (D.vids || []).map((v, i) => ((v.rel || []).includes(k) ? `<button class="btn ghost stn-vbtn" data-vid="${i}" hidden>🎬 ${esc(v.t)}</button>` : "")).join("");
const vlist = (L) => (L.length ? `<div class="stn-vids"><b>🎬 فيديو من المختبر</b>${L.map(([v, i]) => `<button class="stn-vli" data-vid="${i}"><i>▶</i><span><b dir="auto">${esc(v.t)}</b><small class="muted">${esc(v.dur || "")}${v.n ? ` · ${esc(v.n)}` : ""}</small></span></button>`).join("")}</div>` : "");
function vidsMenu(back = home) {
  const labs = [...new Set((D.vids || []).map((v) => v.lab))].sort((a, b) => a - b);
  view(`${bar("🎬 فيديوهات من المختبر")}${labs.map((l) => `<p class="stn-kind" dir="ltr">Lab ${l}${D.labs && D.labs[l] ? ` · ${esc(D.labs[l])}` : ""}</p>${vlist(D.vids.map((v, i) => [v, i]).filter(([v]) => v.lab === l))}`).join("")}`, back);
}
// مشغّل فوق كلشي (مثل تكبير الصورة) حتى التدريب يبقى بمكانه. ملف Drive بـ /preview (frame-src يسمح بـ drive.google.com)
// الفيديو الطولي (تلفون): ارتفاعه ما يعدّي ثلثين الشاشة، حتى الفصول تبين تحته
function openVid(v) {
  if (!v || !/^[\w-]{20,80}$/.test(v.id || "")) return;
  const z = document.createElement("div"); z.className = "stn-vz";
  z.innerHTML = `<div class="stn-vbox"><div class="stn-vhead"><b dir="auto">🎬 ${esc(v.t)}</b><button class="zx" aria-label="إغلاق">✕</button></div>
    <div class="stn-vframe" style="aspect-ratio:${v.w && v.h ? `${v.w}/${v.h}` : "16/9"}${v.w && v.h > v.w ? `;width:min(100%,calc(64vh * ${v.w} / ${v.h}));margin-inline:auto` : ""}"><iframe src="https://drive.google.com/file/d/${v.id}/preview" title="فيديو" allow="autoplay; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
    ${v.n ? `<p class="stn-vnote" dir="auto">${esc(v.n)}</p>` : ""}
    ${(v.ch || []).length ? `<ol class="stn-vch">${v.ch.map((c) => `<li><time dir="ltr">${mmss(c.s)}</time><span dir="auto">${esc(c.t)}</span></li>`).join("")}</ol>` : ""}
    <a class="stn-vext" href="https://drive.google.com/file/d/${v.id}/view" target="_blank" rel="noopener">ما اشتغل؟ افتحه بـ Google Drive ↗</a></div>`;
  z.onclick = (e) => { if (e.target === z || e.target.closest(".zx")) z.remove(); };
  document.body.appendChild(z);
}

function practice(list, kind, back, R0 = null) {
  if (!list.length) return back();
  let i = R0 ? Math.min(R0.i || 0, list.length) : 0, right = R0 ? R0.right || 0 : 0;
  // 💾 مكانك بالتمرين ينحفظ بالتلفون (من أول سؤال تجاوبه) — إذا طلعت، الخانة تكلك «▶️ كمّل تمرينك»
  const snap = () => { if (i > 0) runPut("drill", { kind, i, right, L: list.map((it) => [it._k || (kind === "oral" ? "oral" : "spot"), it.k]) }); };
  const show = () => {
    if (i >= list.length) {
      runDrop("drill");
      view(`${bar(kind === "oral" ? "🗣️ Oral" : "🔬 Spot")}<div class="stn-end"><p class="stn-big">${right}/${list.length}</p><p>عرفت ${pl(right, "سؤال")} من ${list.length}</p>
        <div class="stn-row"><button class="btn primary" id="stn-again">مرة ثانية</button><button class="btn" id="stn-out">رجوع</button></div></div>`, back);
      $("#stn-again", R).onclick = () => practice(shuffle(list), kind, back); $("#stn-out", R).onclick = () => back(); return;
    }
    snap();
    const it = list[i], k = it._k || kind;
    const Q = k === "oral" ? [it.q] : it.q;   // ✍️/🎤 جاوب قبل ما تشوف (اختياري) — و«🤖 صحّحلي» يصحّح مثل الممتحن
    view(`${bar(k === "oral" ? "🗣️ Oral" : "🔬 Spot", `${i + 1}/${list.length}`)}<div class="stn-line"><i style="width:${(i / list.length) * 100}%"></i></div>
      ${card(it, k)}
      <div class="stn-ans"><p class="muted small">${k === "oral" ? "جاوب بصوتك 🎤 أو اكتب رؤوس أقلام — وصحّحها مثل الممتحن:" : "اكتب جوابك (اختياري) — وصحّحه مثل الممتحن:"}</p>
        ${Q.map((q, j) => `<div class="stn-ar">${Q.length > 1 ? `<b dir="ltr">${"abc"[j]})</b>` : ""}<textarea class="os-in stn-in" data-i="${j}" rows="${k === "oral" ? 3 : 1}" dir="ltr" placeholder="${k === "oral" ? "Your answer…" : "Your answer"}"></textarea>${MIC(j)}</div>`).join("")}
        <div class="stn-aib"><button class="btn" id="stn-ai" disabled>🤖 صحّحلي</button><small class="muted os-aiw" id="stn-aiw" hidden></small></div></div>
      <div class="stn-act" id="stn-act"><button class="btn primary block" id="stn-show">👀 شوف الجواب</button><button class="btn ghost block" id="stn-skip">التالي ⏭</button></div>`, back);
    bindFig(R); bindMic(R);
    const ins = $$(".stn-in", R), ab = $("#stn-ai", R);
    ins.forEach((t) => (t.oninput = () => { ab.disabled = !ins.some((x) => x.value.trim()); }));
    $("#stn-skip", R).onclick = () => { i++; show(); };
    const toGrade = () => { if (REC) { try { REC.stop(); } catch {} }
      reveal(R); $$(".stn-in", R).forEach((t) => (t.readOnly = true));   // بعد ما يبين الجواب ما يتعدّل (التصحيح يبقى عادل)
      $("#stn-act", R).innerHTML = `<div class="stn-grade"><button class="btn stn-ok" data-g="1">✓ عرفتها</button><button class="btn stn-no" data-g="0">✗ ما عرفتها</button></div>`;
      $$("[data-g]", R).forEach((b) => (b.onclick = () => { const ok = b.dataset.g === "1"; grade(k, it, ok); if (ok) right++; i++; show(); }));
    };
    $("#stn-show", R).onclick = toGrade;
    ab.onclick = async () => {
      if (needNet("التصحيح بالذكاء الاصطناعي") || needMember()) return;
      const L = Q.map((q, j) => ({ id: `0:${j}`, kind: k === "oral" ? "oral" : "spot", max: k === "oral" ? 2 : 1, q, key: k === "oral" ? it.a : it.a[j] || "", ans: (ins[j] && ins[j].value.trim()) || "", ctx: `Lab ${it.lab}${D.labs && D.labs[it.lab] ? ` — ${D.labs[it.lab]}` : ""}` })).filter((x) => x.ans);
      const Qd = oralQuota(); if (Qd.left <= 0) return toast(`خلص حد اليوم (${ORAL_DAY} تصحيح بالتمرين) — يرجع باچر`, "err");
      const w = $("#stn-aiw", R); ab.disabled = true; ab.textContent = "⏳ دا يصحّح…";
      try {
        const g = await aiGrade(L, ({ ms }) => { if (w) { w.hidden = false; w.textContent = `⏳ دورك بعد ~${Math.max(1, Math.round(ms / 1000))} ثانية…`; } });
        if (!Object.keys(g).length) throw new Error("empty");
        Qd.use(); if (w) w.hidden = true; ab.remove();
        let got = 0, mx = 0;
        Q.forEach((_, j) => { const r = g[`0:${j}`], m = k === "oral" ? 2 : 1; mx += m; if (!r) return; got += r.m;
          const box = ins[j] && ins[j].closest(".stn-ar"); if (box) box.insertAdjacentHTML("afterend", `<p class="os-ain ${r.m === 0 ? "no" : r.m >= m ? "ok" : "half"}" dir="rtl">🤖 <b>${r.m === 0 ? "✗" : r.m >= m ? "✓" : "½"} <bdi dir="ltr">${r.m}/${m}</bdi></b> ${bidiHTML(r.why)}</p>`); });
        toGrade();
        const good = got >= mx * 0.75, sug = $(`[data-g="${good ? 1 : 0}"]`, R); if (sug) sug.classList.add("sug");
        const h = $("#stn-act", R); if (h) h.insertAdjacentHTML("afterbegin", `<p class="muted small stn-sug">🤖 <bdi dir="ltr">${got}/${mx}</bdi> — ${good ? "يبين عرفتها 👏" : "بعدك تحتاجها"} (انت تقرر)</p>`);
      } catch (e) {
        console.warn("aiGrade", e); ab.disabled = false; ab.textContent = "🤖 صحّحلي";
        toast(e.code === "nokey" ? "الذكاء الاصطناعي مو مفعّل بعد" : e.code === "emg" ? "⏸️ الذكاء الاصطناعي موقوف مؤقتاً بسبب ضغط — صحّح بنفسك هسة" : e.offline ? "📶 يحتاج نت" : "ما كدرت أصحّح هسة — جرّب بعد شوية", "err");
      }
    };
  };
  show();
}

/* ---------- Oral ---------- */
function oralMenu(br = "", back = home) {
  const x = st(), L = D.oral.filter((i) => !br || i.br === br), IM = L.filter((i) => i.imp), here = () => oralMenu(br, back);
  view(`${bar("🗣️ Oral")}<p class="muted">محطة شفهية من العملي مو النظري: واحدة من الثلاث.</p>
    <div class="chips stn-labs"><button class="chip ${br ? "" : "on"}" data-b="">الكل</button>${Object.entries(BR).map(([k, n]) => `<button class="chip ${br === k ? "on" : ""}" data-b="${k}">${n}</button>`).join("")}</div>
    <div class="stn-sum"><b>${pl(L.length, "سؤال")}</b><small class="muted">عرفت ${L.filter((i) => x.o[i.k] === 1).length}</small></div>
    <button class="btn primary block" id="stn-go">ابدأ</button>
    ${IM.length ? `<button class="btn ghost block" id="stn-imp">📌 بس المأشّر مهم (${IM.length})</button>` : ""}`, back);
  $$("[data-b]", R).forEach((b) => (b.onclick = () => oralMenu(b.dataset.b, back)));
  $("#stn-go", R).onclick = () => practice(shuffle(L), "oral", here);
  const im = $("#stn-imp", R); if (im) im.onclick = () => practice(shuffle(IM), "oral", here);
}

/* ---------- Handling: رتّب الخطوات ---------- */
function stepsMenu(lab = 0, back = home) {
  const x = st(), L = D.steps.map((s, n) => [s, n]).filter(([s]) => !lab || s.lab === lab), here = () => stepsMenu(lab, back);
  view(`${bar(lab ? `🧫 Handling · <bdi dir="ltr">Lab ${lab}</bdi>` : "🧫 Handling")}<p class="muted">محطة المهارة العملية تقيّم <bdi dir="ltr">Handling of bacterial cultures</bdi> (Lab 4). رتّب خطوات كل شغلة بالتسلسل الصحيح.</p>
    <div class="stn-list">${L.map(([s, n]) => { const b = x.h[s.k]; return `<button class="stn-li" data-s="${n}"><span><b dir="ltr">${esc(s.t)}</b><small class="muted">Lab ${s.lab} · ${pl(s.s.length, "خطوة")}${s.h ? " · ⭐ محطة الـ handling" : ""}</small></span><em>${b == null ? "" : b >= 1 ? "✓" : `${Math.round(b * 100)}%`}</em></button>`; }).join("")}</div>`, back);
  $$("[data-s]", R).forEach((b) => (b.onclick = () => drill(D.steps[+b.dataset.s], here)));
}
// ترتيب بالضغط (أسهل من السحب بالتلفون): تضغط الخطوات بالتسلسل، وتگدر ترجّع أي وحدة بضغطة
function orderUI(el, s, onDone) {
  const pool = shuffle(s.s.map((t, i) => ({ t, i }))), got = [];
  const paint = () => {
    el.innerHTML = `<ol class="stn-ord" dir="ltr">${got.map((g, n) => `<li data-u="${n}"><b>${n + 1}</b><span>${esc(g.t)}</span></li>`).join("") || `<li class="stn-ph">اضغط أول خطوة من الجوة…</li>`}</ol>
      <div class="stn-pool" dir="ltr">${pool.filter((p) => !got.includes(p)).map((p) => `<button class="stn-st" data-p="${p.i}">${esc(p.t)}</button>`).join("")}</div>
      <button class="btn primary block" id="stn-chk" ${got.length === s.s.length ? "" : "disabled"}>تحقق</button>`;
    $$("[data-p]", el).forEach((b) => (b.onclick = () => { got.push(pool.find((p) => p.i === +b.dataset.p)); paint(); }));
    $$("[data-u]", el).forEach((b) => (b.onclick = () => { got.splice(+b.dataset.u, 1); paint(); }));
    $("#stn-chk", el).onclick = () => check();
  };
  const check = () => {
    const ok = got.map((g, n) => g.i === n), sc = ok.filter(Boolean).length / s.s.length;
    el.innerHTML = `<ol class="stn-ord done" dir="ltr">${got.map((g, n) => `<li class="${ok[n] ? "y" : "n"}"><b>${n + 1}</b><span>${esc(g.t)}</span><em>${ok[n] ? "✓" : "✗"}</em></li>`).join("")}</ol>
      ${sc < 1 ? `<p class="stn-kind">الترتيب الصحيح</p><ol class="stn-ord key" dir="ltr">${s.s.map((t, n) => `<li><b>${n + 1}</b><span>${esc(t)}</span></li>`).join("")}</ol>` : `<p class="stn-big">👏 ترتيب كامل</p>`}<div class="eli-only"${ELI(s)}></div>`;
    onDone(sc);
  };
  paint();
}
function drill(s, back) {
  view(`${bar("🧫 Handling")}<div class="stn-card"><p class="stn-kind">Lab ${s.lab}</p><h3 class="stn-q" dir="ltr">${esc(s.t)}</h3><p class="muted small">اضغط الخطوات بالترتيب الصحيح، وإذا غلطت اضغط الخطوة حتى ترجع.</p><div id="stn-o"></div></div><div class="stn-act" id="stn-act"></div>`, back);
  orderUI($("#stn-o", R), s, (sc) => {
    put((x) => { x.h[s.k] = Math.max(x.h[s.k] || 0, sc); });
    $("#stn-act", R).innerHTML = `<div class="stn-row"><button class="btn primary" id="stn-re">إعادة</button><button class="btn" id="stn-out">رجوع</button></div>${vbtns(s.k).replace(/ hidden>/g, ">")}`;
    $("#stn-re", R).onclick = () => drill(s, back); $("#stn-out", R).onclick = () => back();
  });
}

/* ---------- 🧫 المحطة العملية: محاكي البنچ (js/bench.js) ---------- */
const bMode = () => { try { return localStorage.getItem(BMODE) === "exam" ? "exam" : "train"; } catch { return "train"; } };
function benchMenu(back = home) {
  const x = st(), T = bTasks(D), here = () => benchMenu(back);
  let mode = bMode();
  const paint = () => {
    view(`${bar("🧫 المحطة العملية")}
      <div class="stn-card bn-intro"><p>بالامتحان اكو محطة مهارة من Lab 4: <bdi class="px-nw" dir="ltr">Handling of bacterial cultures</bdi> — قدامك أدوات المختبر وتسوّي الشغلة بإيدك، والممتحن يأشّر بورقته.</p>
        <p class="muted small">هنا نفس الشي: تضغط الأداة وتختار شنو تسوي بيها، والصح والغلط كله ممكن مثل الواقع. بالنهاية ورقة الممتحن وشكل الوسط بعد 24 ساعة.</p></div>
      <div class="bn-modes" role="radiogroup" aria-label="الوضع">
        <button class="bn-md ${mode === "train" ? "on" : ""}" data-m="train" role="radio" aria-checked="${mode === "train"}"><b>🎓 تدريب</b><small>ينبهك بكل غلطة، وبيه 💡 «شنو بعدين؟»</small></button>
        <button class="bn-md ${mode === "exam" ? "on" : ""}" data-m="exam" role="radio" aria-checked="${mode === "exam"}"><b>🎯 امتحان</b><small>ساكت لحد ما تسلّم · دقيقتين ونص</small></button>
      </div>
      <button class="btn primary block bn-rnd" data-t="rnd">🎲 مهمة عشوائية مثل الامتحان</button>
      <div class="stn-list">${T.map((t) => { const v = x.h[`b:${t.id}`]; return `<button class="stn-li" data-t="${esc(t.id)}"><span><b dir="ltr">${esc(t.t)}</b><small class="muted" dir="auto">${esc(t.pur || "")}</small></span><em>${v == null ? "" : v >= 1 ? "✓" : `<bdi dir="ltr">${Math.round(v * 100)}%</bdi>`}</em></button>`; }).join("")}</div>
      ${D.steps.length ? `<button class="btn block bn-more" data-go="steps">🧩 رتّب خطوات باقي الشغلات<small dir="ltr">smear · Gram · ZN · Kirby–Bauer…</small></button>` : ""}`, back);
    $$("[data-m]", R).forEach((b) => (b.onclick = () => { mode = b.dataset.m; try { localStorage.setItem(BMODE, mode); } catch {} paint(); }));
    $$("[data-t]", R).forEach((b) => (b.onclick = () => benchRun(b.dataset.t, mode, here)));
    bindGo(R, here);
  };
  paint();
}
function saveBench(res) { put((x) => { const k = `b:${res.task}`; x.h[k] = Math.max(x.h[k] || 0, res.pass ? 1 : Math.min(0.99, res.sc)); x.bAt = Date.now(); }); }
async function benchRun(id, mode, back = home) {
  const T = bTasks(D); if (!T.length) return home();
  const task = T.find((t) => t.id === id) || pick(T), md = mode === "exam" || mode === "train" ? mode : bMode();
  view(`${bar(`🧫 <bdi dir="ltr">${esc(task.t)}</bdi>`)}<div id="bn-host"><div class="skel"></div></div>`, back);
  const vn = VN, BN = await import("./bench.js").catch(() => null);
  if (vn !== VN) return;
  if (!BN) { $("#bn-host", R).innerHTML = `<p class="muted">ما انفتح المحاكي — تأكد من النت وارجع جرّب.</p>`; return; }
  BN.runBench($("#bn-host", R), D.bench, task, { mode: md, sec: md === "exam" ? bsec() : 0, onDone: (res) => { if (vn !== VN) return; saveBench(res); benchResult(BN, res, md, back); } });
}
function benchResult(BN, res, md, back) {
  view(`${bar("📋 ورقة الممتحن")}${BN.resultHTML(D.bench, res)}
    <div class="stn-row"><button class="btn primary" id="bn-again">إعادة نفس المهمة</button><button class="btn" id="bn-new">🎲 مهمة ثانية</button></div>
    ${md === "train" ? `<button class="btn block" id="bn-ex">🎯 جرّبها بوضع الامتحان</button>` : ""}<button class="btn block" id="bn-out">رجوع</button>`, back);
  BN.bindResult(R);
  $("#bn-again", R).onclick = () => benchRun(res.task, md, back);
  $("#bn-new", R).onclick = () => benchRun("rnd", md, back);
  const ex = $("#bn-ex", R); if (ex) ex.onclick = () => benchRun(res.task, "exam", back);
  $("#bn-out", R).onclick = () => back();
}

/* ---------- 🎯 امتحان تجريبي: 10 محطات بنفس الدوران ---------- */
// OSPE حقيقي (طلب حسن 2026-12-10 13:32: «اريده يصير كامتحان OSPE متكامل»): وقت ثابت لكل محطة، والجرس (صوت + اهتزاز) ينقلك
//   وحدك — ما ترجع ولا تتخطى. تكتب أجوبتك بخانة رقم المحطة (a/b)، بالـ Oral الممتحن «يقرا» السؤال بصوت وتجاوب بصوتك،
//   والمحطة العملية على البنچ. بعد الجرس الأخير «صحّح ورقتك» جنب الجواب النموذجي (✓ / ½ / ✗) ← المجموع والمحطات اللي عبرتها.
//   ⚡ تدريب سريع: مثل قبل — تشوف الجواب بعد كل محطة وتقيّم نفسك (mock).
const OSK = "mucom50.ospe";
const ocfg = () => { const d = { mode: "ospe", sec: 60, write: true, snd: true }; try { return { ...d, ...JSON.parse(localStorage.getItem(OSK) || "{}") }; } catch { return d; } };
const osave = (c) => { try { localStorage.setItem(OSK, JSON.stringify(c)); } catch {} };
let AC = null;
const actx = () => { try { return AC || (AC = new (window.AudioContext || window.webkitAudioContext)()); } catch { return null; } };
// 🔔 جرس المحطة: نغمتين تخفت + اهتزاز · تكة بآخر الثواني · صوت الممتحن (قراءة السؤال بالإنگليزي)
function bell(on) {
  const a = on && actx();
  if (a) { const t = a.currentTime; [880, 1318.5].forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(); o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22 / (i + 1), t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4); o.connect(g).connect(a.destination); o.start(t); o.stop(t + 1.5); }); }
  try { if (navigator.vibrate) navigator.vibrate([180, 90, 180]); } catch {}
}
function tick(on) { const a = on && actx(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.frequency.value = 1500; g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08); o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.1); }
const canSay = () => typeof window !== "undefined" && "speechSynthesis" in window;
// 🎤 جاوب بصوتك: الإملاء (Web Speech) يكتب بالخانة — بالإنگليزي مثل الامتحان. إذا المتصفح ما يدعمه، مايك الكيبورد يشتغل بأي خانة
const SRC_ = () => (typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition)) || null;
const MIC = (i) => (SRC_() ? `<button type="button" class="stn-mic" data-mic="${i}" aria-label="جاوب بصوتك">🎤</button>` : "");
let REC = null;
function bindMic(root) {
  $$("[data-mic]", root).forEach((b) => (b.onclick = () => {
    const ta = $(`textarea[data-i="${b.dataset.mic}"]`, b.closest(".stn-ans, li, .os-oral") || root); if (!ta) return;
    if (REC) { try { REC.stop(); } catch {} return; }
    const SR = SRC_(); if (!SR) return;
    const r = new SR(), base = ta.value.trim(); r.lang = "en-US"; r.interimResults = true; r.continuous = false;
    r.onresult = (e) => { let t = ""; for (const x of e.results) t += x[0].transcript; ta.value = (base ? base + " " : "") + t.trim(); ta.dispatchEvent(new Event("input", { bubbles: true })); };
    r.onerror = (e) => { if (e.error === "not-allowed" || e.error === "service-not-allowed") toast("🎤 الإملاء ما مسموح هنا — استعمل مايك الكيبورد بالخانة"); };
    r.onend = () => { REC = null; b.classList.remove("on"); };
    try { r.start(); REC = r; b.classList.add("on"); } catch { toast("🎤 ما كدرت أشغّل الإملاء — استعمل مايك الكيبورد"); }
  }));
}
const say = (t) => { try { const u = new SpeechSynthesisUtterance(t); u.lang = "en-GB"; u.rate = 0.95; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {} };
const hush = () => { try { if (canSay()) speechSynthesis.cancel(); } catch {} };
function mockSetup(back = home) {
  const c = ocfg();
  const paint = () => {
    const os = c.mode === "ospe", hb = bTasks(D).length, rn = runOf(ID, "run");
    if (os && !c.sec) c.sec = 60;
    view(`${bar("🎯 امتحان تجريبي")}
      ${rn ? `<div class="stn-card os-resume"><p class="stn-kind">⏸️ عندك امتحان ما خلص — محفوظ بتلفونك</p><p><b>${rn.kind === "ospe" ? "🎯 OSPE" : "⚡ تدريب سريع"}</b> · ${runTxt(rn)}</p>
        <div class="stn-row"><button class="btn primary" id="os-rs">▶️ كمّله</button><button class="btn" id="os-rx">الغيه</button></div><p class="muted small">إذا بديت امتحان جديد، هذا ينمسح.</p></div>` : ""}
      <div class="bn-modes" role="radiogroup" aria-label="نوع الامتحان">
        <button class="bn-md ${os ? "on" : ""}" data-md="ospe" role="radio" aria-checked="${os}"><b>🎯 OSPE حقيقي</b><small>الجرس ينقلك · تكتب بالورقة · تصحّح بالنهاية</small></button>
        <button class="bn-md ${os ? "" : "on"}" data-md="quick" role="radio" aria-checked="${!os}"><b>⚡ تدريب سريع</b><small>تشوف الجواب بعد كل محطة</small></button>
      </div>
      <div class="stn-card os-rules"><p class="stn-kind">قبل ما تبدي — مثل ورقة التعليمات</p><ul>
        <li>10 محطات: 8 Spot، ومحطة Oral، ومحطة Handling${hb ? " تسويها بإيدك على البنچ" : ""} — وبيها 2–3 محطات استراحة.</li>
        <li>تبدي من محطة عشوائية وتمشي ويّا السهم لحد المحطة اللي قبلها (بديت بـ 4؟ تخلص بـ 3). كل جواب بخانة رقم محطته.</li>
        ${os ? `<li>🔔 الجرس يرن بآخر كل محطة وتتحرك وحدك — ما ترجع لمحطة وما تتخطى.</li><li>${c.write ? "✍️ تكتب جوابك بخانة المحطة" : "🧠 تجاوب بذهنك"}، وبعد الجرس الأخير تصحّح ورقتك جنب الجواب النموذجي.</li><li>🗣️ بالـ Oral الممتحن يقرا السؤال بصوت، وانت تجاوب بصوتك.</li>` : `<li>بعد كل محطة تشوف الجواب وتقيّم نفسك.</li>`}
      </ul></div>
      <p class="stn-kind">وقت كل محطة <small class="muted">(تدريبي — الفرع ما حدد الوقت${hb ? " · المحطة العملية أقل شي دقيقتين ونص" : ""})</small></p>
      <div class="chips">${TIMES.filter(([t]) => !os || t).map(([t, n]) => `<button class="chip ${t === c.sec ? "on" : ""}" data-t="${t}">${n}</button>`).join("")}</div>
      ${os ? `<label class="switch"><input type="checkbox" id="os-w" ${c.write ? "checked" : ""}><i></i><span>✍️ أكتب أجوبتي بالورقة (مثل الامتحان)</span></label>
        <label class="switch"><input type="checkbox" id="os-s" ${c.snd ? "checked" : ""}><i></i><span>🔔 صوت الجرس والممتحن</span></label>` : hintsBox(true)}
      <button class="btn primary block stn-start" id="stn-go">ابدأ الامتحان</button>`, back);
    $$("[data-md]", R).forEach((b) => (b.onclick = () => { c.mode = b.dataset.md; osave(c); paint(); }));
    $$("[data-t]", R).forEach((b) => (b.onclick = () => { c.sec = +b.dataset.t; osave(c); try { localStorage.setItem("mucom50.spot.t", c.sec); } catch {} paint(); }));
    const w = $("#os-w", R), sn = $("#os-s", R);
    if (w) w.onchange = () => { c.write = w.checked; osave(c); paint(); };
    if (sn) sn.onchange = () => { c.snd = sn.checked; osave(c); };
    $("#stn-go", R).onclick = () => { if (c.snd) { const a = actx(); if (a && a.resume) a.resume().catch(() => {}); } if (c.mode === "ospe") ospe(c, back); else mock(c.sec, back); };
    const rs = $("#os-rs", R), rx = $("#os-rx", R);
    if (rs) rs.onclick = () => resumeRun(back);
    if (rx) rx.onclick = () => { runDrop("run"); paint(); };
  };
  paint();
}
// ⏸️ يرجّع الامتحان أو التمرين المحفوظ بالتلفون
function resumeRun(back = home) {
  const r = runOf(ID, "run"), path = r && D && pIn(r.M && r.M.path);
  if (!r || !path) { runDrop("run"); return home(); }
  const M = { start: r.M.start, end: r.M.end, path, res: r.M.res || {}, ans: r.M.ans || {}, br: r.M.br || {}, mk: r.M.mk || null, ai: r.M.ai && r.M.ai.g ? r.M.ai : null, t0: r.M.t0 || Date.now() };
  if (r.kind !== "ospe") return mock(+r.sec || 0, back, { M, p: +r.p || 0 });
  const c = { ...ocfg(), ...(r.c || {}) };
  if (c.snd) { const a = actx(); if (a && a.resume) a.resume().catch(() => {}); }
  return ospe(c, back, { M, p: +r.p || 0, ph: r.ph || "run", left: r.left });
}
function resumeDrill(back = home) {
  const r = runOf(ID, "drill"); if (!r || !D) return home();
  const src = { spot: D.spot, oral: D.oral }, L = []; let i = 0;
  (Array.isArray(r.L) ? r.L : []).forEach((e, n) => { const [k, key] = Array.isArray(e) ? e : []; const it = (src[k] || []).find((q) => q.k === key); if (!it) return; if (n < (r.i || 0)) i++; L.push({ ...it, _k: k }); });
  if (!L.length || i >= L.length) { runDrop("drill"); return home(); }
  practice(L, r.kind || "spot", back, { i, right: Math.min(r.right || 0, i) });
}
function buildMock() {
  const x = st(), labs = shuffle([...new Set(D.spot.map((i) => i.lab))]).slice(0, 8);
  // محطة من كل مختبر (8 مختبرات مختلفة)، ونفضّل الصور اللي بعدك ما عرفتها.
  // 📸 المختبر اللي بيه صور من مختبرنا: نص المرات محطته منها (أقرب لشي راح تشوفه بالامتحان)
  // 📜 صور ومحطات إجت بالسنين السابقة: تقريباً نص المرات منها (الأقرب للي راح يجي)
  const spots = labs.map((l) => { let L = D.spot.filter((i) => i.lab === l); const pq = L.filter((i) => i.pq), ph = L.filter((i) => i.ph), r = Math.random();
    if (pq.length && r < 0.45) L = pq; else if (ph.length && r < 0.75) L = ph; const w = L.filter((i) => x.s[i.k] !== 1); return pick(w.length ? w : L); });
  while (spots.length < 8) spots.push(pick(D.spot.filter((i) => !spots.includes(i))));
  const hs = D.steps.filter((s) => s.h), oi = D.oral.filter((o) => o.imp), op = D.oral.filter((o) => o.pq), ro = Math.random(); // 📌 الـ Oral: اللي إجا قبل، أو اللي قالت عليه الدكتورة مهم
  const st10 = shuffle([...spots.map((it) => ({ t: "spot", it })), { t: "oral", it: pick(op.length && ro < 0.4 ? op : oi.length && ro < 0.7 ? oi : D.oral) }, bTasks(D).length ? { t: "bench", it: pick(bTasks(D)) } : { t: "steps", it: pick(hs.length ? hs : D.steps) }]);
  const start = 1 + Math.floor(Math.random() * 10), order = Array.from({ length: 10 }, (_, n) => ((start - 1 + n) % 10) + 1);
  const rest = shuffle([2, 3, 4, 5, 6, 7, 8]).slice(0, Math.random() < 0.5 ? 2 : 3); // 2–3 استراحات بين المحطات (مو بالبداية) — مثل شكل الامتحان
  const path = []; order.forEach((no, n) => { if (rest.includes(n)) path.push({ rest: true }); path.push({ no, ...st10[no - 1] }); });
  return { start, end: order[9], path, res: {} };
}
function mock(sec, back = home, R0 = null) {
  const M = R0 ? R0.M : buildMock(); let p = R0 ? Math.max(0, R0.p) : 0;
  // 💾 كل محطة تبدي تنحفظ بالتلفون — إذا انقطع يرجع لنفس المحطة بوقتها الكامل
  const snap = () => runPut("run", { kind: "quick", sec, p, M: { start: M.start, end: M.end, path: pOut(M.path), res: M.res, br: M.br || {} } });
  const dots = (cur) => `<div class="stn-rot" dir="ltr">${Array.from({ length: 10 }, (_, n) => n + 1).map((n) => `<i class="${n === cur ? "cur" : M.res[n] != null ? "dn" : ""}">${n}</i>`).join("")}</div>`;
  const timer = (onEnd) => {
    if (!sec) return;
    const t0 = Date.now(), tick = () => {
      if (!R.isConnected) return stopT();
      const left = Math.max(0, sec - (Date.now() - t0) / 1000), b = $(".stn-tm i", R), s = $(".stn-tm span", R);
      const L = Math.ceil(left); if (b) b.style.width = `${(left / sec) * 100}%`; if (s) s.textContent = `${Math.floor(L / 60)}:${String(L % 60).padStart(2, "0")}`;
      if (left <= 0) { stopT(); onEnd(); }
    };
    TM = setInterval(tick, 250); tick();
  };
  const quit = () => { stopT(); back(); };
  const next = () => { p++; p < M.path.length ? station() : sheet(); };
  const station = () => {
    snap();
    const s = M.path[p], tm = sec ? `<div class="stn-tm"><i></i><span></span></div>` : "";
    if (s.rest) {
      view(`${bar("🎯 امتحان تجريبي")}${dots(0)}<div class="stn-rest"><p class="stn-big">☕</p><h3>محطة استراحة</h3><p class="muted">خذ نفس، وبعدها كمّل ويّا السهم.</p>${tm}</div><button class="btn primary block" id="stn-n">كمّل ←</button>`, quit);
      $("#stn-n", R).onclick = next; timer(next); return;
    }
    const head = `<div class="stn-sthead"><div class="stn-num"><small>محطة</small><b>${s.no}</b></div>${dots(s.no)}</div>${tm}`;
    if (s.t === "bench") {
      // 🧫 محطة المهارة: تسويها بإيدك على البنچ (بوضع الامتحان — ساكت لحد ما تسلّم)، والنتيجة بورقة الإجابة
      view(`${bar("🎯 امتحان تجريبي", `${Object.keys(M.res).length + 1}/10`)}${head.replace(tm, "")}<p class="stn-kind" dir="ltr">🧫 Practical skills · Handling of bacterial cultures</p><div id="bn-host"></div><div class="stn-act" id="stn-act"></div>`, quit);
      const vn = VN;
      import("./bench.js").then((BN) => { if (vn !== VN) return;
        BN.runBench($("#bn-host", R), D.bench, s.it, { mode: "exam", sec: sec ? Math.max(sec, bsec()) : 0, onDone: (res) => {
          if (vn !== VN) return;
          M.res[s.no] = res.pass ? 1 : 0; (M.br || (M.br = {}))[s.no] = res; saveBench(res);
          $("#bn-host", R).innerHTML = `<div class="stn-rest"><p class="stn-big">✋</p><h3>${res.timeout ? "⏰ خلص الوقت — الممتحن وكّفك" : "سلّمت للممتحن"}</h3><p class="muted">ورقته تطلع بورقة الإجابة بالنهاية.</p></div>`;
          $("#stn-act", R).innerHTML = `<button class="btn primary block" id="stn-n">المحطة الجاية ←</button>`; $("#stn-n", R).onclick = next;
        } });
      }).catch(() => { M.res[s.no] = 0; next(); });
      return;
    }
    if (s.t === "steps") {
      view(`${bar("🎯 امتحان تجريبي", `${Object.keys(M.res).length + 1}/10`)}${head}<div class="stn-card"><p class="stn-kind">🧫 Practical skills · Lab ${s.it.lab}</p><h3 class="stn-q" dir="ltr">${esc(s.it.t)}</h3><div id="stn-o"></div></div><div class="stn-act" id="stn-act"></div>`, quit);
      const done = (sc) => { stopT(); M.res[s.no] = sc >= 1 ? 1 : 0; put((x) => { x.h[s.it.k] = Math.max(x.h[s.it.k] || 0, sc); }); $("#stn-act", R).innerHTML = `<button class="btn primary block" id="stn-n">المحطة الجاية ←</button>`; $("#stn-n", R).onclick = next; };
      orderUI($("#stn-o", R), s.it, done);
      // خلص الوقت: إذا رتّب كلشي نصحّح، وإلا تنحسب غلط ويطلع الترتيب الصحيح (بدون أزرار تنضغط بعد)
      timer(() => { const c = $("#stn-chk", R); if (c && !c.disabled) return c.click(); M.res[s.no] = 0;
        $("#stn-o", R).innerHTML = `<p class="stn-tout">⏰ خلص الوقت</p><p class="stn-kind">الترتيب الصحيح</p><ol class="stn-ord key" dir="ltr">${s.it.s.map((t, n) => `<li><b>${n + 1}</b><span>${esc(t)}</span></li>`).join("")}</ol>`;
        $("#stn-act", R).innerHTML = `<button class="btn primary block" id="stn-n">المحطة الجاية ←</button>`; $("#stn-n", R).onclick = next; });
      return;
    }
    view(`${bar("🎯 امتحان تجريبي", `${Object.keys(M.res).length + 1}/10`)}${head}${card(s.it, s.t)}<div class="stn-act" id="stn-act"><button class="btn primary block" id="stn-show">خلصت — شوف الجواب</button></div>`, quit);
    bindFig(R);
    const show = (late) => {
      stopT(); reveal(R);
      $("#stn-act", R).innerHTML = `${late ? `<p class="stn-tout">⏰ خلص الوقت</p>` : ""}<div class="stn-grade"><button class="btn stn-ok" data-g="1">✓ جاوبت صح</button><button class="btn stn-no" data-g="0">✗ غلط أو ناقص</button></div>`;
      $$("[data-g]", R).forEach((b) => (b.onclick = () => { const ok = b.dataset.g === "1"; M.res[s.no] = ok ? 1 : 0; grade(s.t, s.it, ok); next(); }));
    };
    $("#stn-show", R).onclick = () => show(false);
    timer(() => show(true));
    // الصورة الجاية تتحمّل من هسه
    const nx = M.path.slice(p + 1).find((q) => q.t === "spot"); if (nx) { const im = new Image(); im.src = imgOf(nx.it); }
  };
  const sheet = () => {
    const sc = Object.values(M.res).filter((v) => v === 1).length, ic = { spot: "🔬", oral: "🗣️", steps: "🧫", bench: "🧫" }, byNo = {};
    M.path.forEach((q) => { if (!q.rest) byNo[q.no] = q; });
    if (!M.saved) { M.saved = 1; runDrop("run"); put((x) => { x.m = [{ at: Date.now(), sc }, ...(x.m || [])].slice(0, 10); }); }
    view(`${bar("🎯 ورقة الإجابة")}<div class="stn-end"><p class="stn-big">${sc}/10</p><p>بديت بمحطة <b>${M.start}</b> وخلصت بمحطة <b>${M.end}</b> — كل جواب بخانة رقم محطته.</p></div>
      <div class="stn-sheet" dir="ltr">${Array.from({ length: 10 }, (_, n) => n + 1).map((n) => { const q = byNo[n]; return `<button class="stn-box ${M.res[n] === 1 ? "y" : "n"} ${n === M.start ? "st" : ""}" data-no="${n}"><small>${n}</small><b>${M.res[n] === 1 ? "✓" : "✗"}</b><i>${ic[q.t]}</i></button>`; }).join("")}</div>
      <p class="muted small">اضغط أي خانة حتى تشوف محطتها وجوابها.</p>
      <div class="stn-row"><button class="btn primary" id="stn-new">امتحان جديد</button><button class="btn" id="stn-out">رجوع</button></div>`, back);
    $("#stn-new", R).onclick = () => mock(sec, back); $("#stn-out", R).onclick = () => back();
    $$("[data-no]", R).forEach((b) => (b.onclick = () => {
      const q = byNo[+b.dataset.no];
      if (q.t === "bench") return import("./bench.js").then((BN) => {
        const res = (M.br || {})[q.no];
        view(`${bar(`محطة ${q.no} · 🧫`)}<div class="stn-card"><p class="stn-kind">المطلوب</p><p dir="auto">${esc(q.it.q)}</p></div>${res ? BN.resultHTML(D.bench, res) : `<p class="muted">ما سلّمت هالمحطة.</p>`}<button class="btn block" id="stn-bk">رجوع لورقة الإجابة</button>`, sheet);
        BN.bindResult(R); $("#stn-bk", R).onclick = sheet;
      });
      const body = q.t === "steps" ? `<div class="stn-card"${ELI(q.it)}><h3 class="stn-q" dir="ltr">${esc(q.it.t)}</h3><ol class="stn-ord key" dir="ltr">${q.it.s.map((t, n) => `<li><b>${n + 1}</b><span>${esc(t)}</span></li>`).join("")}</ol></div>` : card(q.it, q.t);
      view(`${bar(`محطة ${q.no}`)}${body}<button class="btn block" id="stn-bk">رجوع لورقة الإجابة</button>`, sheet);
      reveal(R); bindFig(R); $("#stn-bk", R).onclick = sheet;
    }));
  };
  if (p >= M.path.length) sheet(); else station();
}

/* ---------- 🎯 OSPE حقيقي: الجرس · ورقة الإجابة · التصحيح ---------- */
function ospe(c, back = home, R0 = null) {
  const M = R0 ? R0.M : buildMock(); if (!R0) { M.ans = {}; M.br = {}; M.t0 = Date.now(); }
  let p = R0 ? R0.p : -1, armed = 0, cur = null, KT = 0;
  const secOf = (s) => (s.t === "bench" ? Math.max(c.sec, bsec()) : c.sec);
  const dots = (cur) => `<div class="stn-rot" dir="ltr">${Array.from({ length: 10 }, (_, n) => n + 1).map((n) => `<i class="${n === cur ? "cur" : M.path.slice(0, p).some((q) => q.no === n) ? "dn" : ""}">${n}</i>`).join("")}</div>`;
  const QN = `<p class="os-quit" hidden>اضغط ‹ مرة ثانية حتى تطلع — الامتحان ينلغي</p>`;
  // ⏩ تسريع الوقت (طلب حسن 13:59): يخلّص وقت المحطة هسه ويرن الجرس — للاستراحة، لانتظار الجرس، أو إذا خلصت قبل الوقت
  let FF = null;
  const TMH = (t) => `<div class="os-tmr"><div class="stn-tm"><i></i><span></span></div><button class="os-ff" id="os-ff">${t}</button></div>`;
  // 💾 كل شي ينحفظ بالتلفون أول بأول: المحطة، الوقت الباقي، اللي كتبته، ورقة البنچ، وتصحيحك
  const snap = (ph, left = 0) => runPut("run", { kind: "ospe", c, p, ph, left: Math.max(0, Math.round(left * 10) / 10), M: { start: M.start, end: M.end, path: pOut(M.path), ans: M.ans, br: M.br, mk: M.mk || null, ai: M.ai || null, t0: M.t0 } });
  M.sv = () => snap("mark");
  const soon = () => { clearTimeout(KT); KT = setTimeout(() => { if (cur) snap(cur.ph, cur.left()); }, 350); };
  // الرجوع بنص الامتحان: ضغطتين (مثل ما تطلع من القاعة) — وهالطلعة تلغيه (ينمسح من التلفون)
  const quit = () => { if (Date.now() - armed < 3000) { stopT(); hush(); runDrop("run"); return back(); } armed = Date.now(); const n = $(".os-quit", R); if (n) { n.hidden = false; setTimeout(() => { if (n.isConnected) n.hidden = true; }, 3000); } };
  // الساعة (total = وقت المحطة الكامل للشريط): توكف إذا التطبيق انخفى (مكالمة، قفل الشاشة…) وتكمل من نفس الثانية لما يرجع
  const clock = (secs, onEnd, ph = "run", total = secs) => {
    let t0 = Date.now(), hid = document.hidden ? Date.now() : 0, last = -1, sv = Date.now();
    const leftNow = () => Math.max(0, secs - ((hid || Date.now()) - t0) / 1000);
    cur = { ph, left: leftNow };
    FF = () => { FF = null; stopT(); onEnd(); };
    const fb = $("#os-ff", R); if (fb) fb.onclick = () => { fb.disabled = true; if (FF) FF(); };
    const vis = () => { if (document.hidden) { if (!hid) { hid = Date.now(); snap(ph, leftNow()); } } else if (hid) { t0 += Date.now() - hid; hid = 0; } };
    const bye = () => snap(ph, leftNow());
    document.addEventListener("visibilitychange", vis); addEventListener("pagehide", bye);
    OFF = () => { document.removeEventListener("visibilitychange", vis); removeEventListener("pagehide", bye); cur = null; };
    const run = () => {
      if (!R.isConnected) { snap(ph, leftNow()); return stopT(); }
      const left = leftNow(), L = Math.ceil(left), b = $(".stn-tm i", R), sp = $(".stn-tm span", R), box = $(".stn-tm", R);
      if (b) b.style.width = `${Math.min(100, (left / total) * 100)}%`; if (sp) sp.textContent = `${Math.floor(L / 60)}:${String(L % 60).padStart(2, "0")}`;
      if (box) box.classList.toggle("low", L <= 10);
      if (L !== last && [10, 3, 2, 1].includes(L) && !hid) { last = L; tick(c.snd); }
      if (Date.now() - sv > 2000) { sv = Date.now(); snap(ph, left); }
      if (left <= 0) { stopT(); onEnd(); }
    };
    snap(ph, secs); TM = setInterval(run, 200); run();
  };
  const ring = () => { bell(c.snd); hush(); next(); };
  const next = () => { p++; if (p < M.path.length) station(); else over(); };
  const keep = () => $$(".os-in", R).forEach((t) => (t.oninput = () => { (M.ans[t.dataset.no] || (M.ans[t.dataset.no] = []))[+t.dataset.i] = t.value; soon(); }));
  const was = (no, i) => esc(String((M.ans[no] || [])[i] || ""));   // اللي كتبه قبل (إذا رجع من الحفظ)
  // left0: الوقت الباقي إذا رجع من الحفظ · ph0 «wait»: سلّم البنچ وينتظر الجرس
  const station = (left0 = null, ph0 = "run") => {
    const s = M.path[p], secs = secOf(s), t0 = Date.now(), nth = M.path.slice(0, p + 1).filter((q) => !q.rest).length;
    const L0 = left0 == null ? secs : Math.max(0, Math.min(secs, +left0 || 0));
    if (s.rest) { view(`${bar("🎯 OSPE")}${QN}${dots(0)}<div class="stn-rest"><p class="stn-big">☕</p><h3>محطة استراحة</h3><p class="muted">خذ نفس — الجرس ينقلك.</p>${TMH("⏩ سرّع الاستراحة")}</div>`, quit); return clock(L0, ring, "run", secs); }
    const head = `<div class="stn-sthead"><div class="stn-num"><small>محطة</small><b>${s.no}</b></div>${dots(s.no)}</div>`, ttl = bar("🎯 OSPE", `${nth}/10`);
    if (s.t === "bench") {
      view(`${ttl}${QN}${head}<p class="stn-kind" dir="ltr">🧫 Practical skills · Handling of bacterial cultures</p><div id="bn-host"></div>`, quit);
      const waitBell = (left) => { $("#bn-host", R).innerHTML = `<div class="stn-rest"><p class="stn-big">✋</p><h3>سلّمت للممتحن</h3><p class="muted">انتظر الجرس — ما تتحرك قبله.</p>${TMH("⏩ سرّع للجرس")}</div>`; clock(left, ring, "wait"); };
      if (ph0 === "wait" && M.br[s.no]) return waitBell(L0);
      snap("run", secs);   // 💾 البنچ ما ينحفظ بنصّه: إذا انقطع، المحطة ترجع من أولها بوقتها الكامل
      const vn = VN;
      import("./bench.js").then((BN) => {
        if (vn !== VN) return;
        BN.runBench($("#bn-host", R), D.bench, s.it, { mode: "exam", sec: secs, snd: c.snd, onDone: (res) => {
          if (vn !== VN) return;
          M.br[s.no] = res; saveBench(res);
          const left = secs - (Date.now() - t0) / 1000 - (res.ff || 0);   // ⏩ التبريد المسرَّع انحسب من وقت المحطة
          if (left < 1) return ring();
          waitBell(left);
        } });
      }).catch(() => ring());
      return;
    }
    if (s.t === "oral") {
      view(`${ttl}${QN}${head}${TMH("⏩ خلصت — سرّع للجرس")}<div class="stn-card os-oral"><p class="stn-kind">🗣️ Oral — الممتحن يسألك</p><p class="stn-q" dir="ltr">${esc(s.it.q)}</p>
        ${canSay() ? `<button class="btn ghost" id="os-say">🔊 اسمع السؤال مرة ثانية</button>` : ""}<p class="muted small">جاوب بصوتك مثل قدّام الممتحن${c.write ? "، وإذا تحب اكتب رؤوس أقلام:" : "."}</p>
        ${c.write ? `<div class="stn-ar"><textarea class="os-in" data-no="${s.no}" data-i="0" rows="3" dir="ltr" placeholder="Key points…">${was(s.no, 0)}</textarea>${MIC(0)}</div>` : ""}</div>`, quit);
      bindMic(R);
      if (c.snd && canSay()) setTimeout(() => { if (R.isConnected) say(s.it.q); }, 450);
      const sy = $("#os-say", R); if (sy) sy.onclick = () => say(s.it.q);
    } else {
      view(`${ttl}${QN}${head}${TMH("⏩ خلصت — سرّع للجرس")}<div class="stn-card">${fig(s.it)}<p class="stn-kind" dir="ltr">Station ${s.no}</p>
        <ol class="stn-qs os-qs" dir="ltr">${s.it.q.map((q, i) => `<li><span>${esc(q)}</span>${c.write ? `<textarea class="os-in" data-no="${s.no}" data-i="${i}" rows="2" dir="ltr" placeholder="${s.no}${s.it.q.length > 1 ? "abc"[i] : ""} — your answer">${was(s.no, i)}</textarea>` : ""}</li>`).join("")}</ol></div>`, quit);
      bindFig(R);
      const nx = M.path.slice(p + 1).find((q) => q.t === "spot"); if (nx) { const im = new Image(); im.src = imgOf(nx.it); }
    }
    keep(); clock(L0, ring, "run", secs);
  };
  const over = () => {
    stopT(); hush(); snap("over");
    view(`${bar("🎯 OSPE")}<div class="stn-end"><p class="stn-big">🔔</p><h3>انتهى الامتحان</h3><p>بديت بمحطة <b>${M.start}</b> وخلصت بمحطة <b>${M.end}</b>.</p><p class="muted">هسه صحّح ورقتك مثل الممتحن: جوابك جنب الجواب النموذجي.</p></div><button class="btn primary block" id="os-mark">✍️ صحّح ورقتي</button>`, back);
    $("#os-mark", R).onclick = () => marking(M, c, back);
  };
  if (R0) {   // ⏸️ رجع من الحفظ: نفس المكان
    if (R0.ph === "mark") return marking(M, c, back);
    if (R0.ph === "over" || p >= M.path.length) return over();
    p = Math.max(0, p); return station(R0.left, R0.ph);
  }
  // قبل الجرس الأول: ورقة التعليمات ومحطتك الأولى
  view(`${bar("🎯 OSPE")}<div class="stn-end"><p class="stn-kind">محطتك الأولى</p><p class="stn-big">${M.start}</p><p>بعدها تمشي ويّا السهم لحد محطة <b>${M.end}</b> · ${c.sec >= 60 ? (c.sec % 60 ? `${Math.floor(c.sec / 60)}:${String(c.sec % 60).padStart(2, "0")} دقيقة` : `${c.sec / 60 === 1 ? "دقيقة" : "دقيقتين"}`) : `${c.sec} ثانية`} لكل محطة</p><p class="muted small">${M.path.filter((q) => q.rest).length} محطات استراحة بالطريق. أول ما تضغط يبدي الوقت.</p></div><button class="btn primary block stn-start" id="os-go">🔔 ابدأ</button>`, back);
  $("#os-go", R).onclick = () => { if (c.snd) { const a = actx(); if (a && a.resume) a.resume().catch(() => {}); } next(); };
}
// ✍️ التصحيح: كل فرع Spot درجة (✓ 1 · ½ · ✗ 0)، الـ Oral درجتين، والمحطة العملية من ورقة الممتحن (درجتين بأنصاف — الغلطة الأساسية = نص درجة بالأكثر)
const benchMk = (r) => (!r ? 0 : Math.min(r.crit.length ? 0.5 : 2, Math.round(r.sc * 4) / 2));
// 🤖 «صحّحلي» (طلب حسن 2026-12-12): الذكاء الاصطناعي يصحّح كل فرع كتبه الطالب مقابل الجواب النموذجي مثل الممتحن —
//    طلب واحد للورقة كلها (ai.js: الطابور)، الدرجة اقتراح والطالب يغيّرها، وسطر يگول شنو الصح وشنو الناقص. محتوى بس (ولا اسم).
const GRADE_SYS = `You are a strict but fair examiner for the practical exam (OSPE / spot stations and orals) of 3rd-year medical students at Mustansiriyah College of Medicine, Baghdad.
Each item has: the station question, the MODEL ANSWER (from the department handout — the reference) and the STUDENT ANSWER.
Grade each item exactly like the real examiner:
- Spot items (max 1): 1 = correct and complete (the key name/concept is right; a small spelling slip in a common word is fine, but a wrong organism, medium, stain, test, instrument or genus/species = wrong); 0.5 = partly correct or incomplete (right idea but a required part missing, or right genus with wrong species); 0 = wrong, irrelevant or empty.
- Oral items (max 2): 2 = all main points of the model answer; 1 = about half the points or the main idea without the needed details; 0 = wrong or almost nothing.
Judge meaning, not wording. Never credit anything the student did not write. Correct extra facts are not penalized but earn no extra marks. If the student contradicts the model answer, that part is wrong.
For each item write "why" in Iraqi Arabic (medical terms in English, max 25 words): what was right and exactly what is missing or wrong.
Reply with JSON only: {"<id>": {"m": <mark>, "why": "<reason>"}, ...} — include every id.`;
const GRADE_DAY = 15, ORAL_DAY = 40;
function oralQuota() { const d = new Date().toDateString(); let q = {}; try { q = JSON.parse(localStorage.getItem("mucom50.spot.aiq1") || "{}"); } catch {} if (q.d !== d) q = { d, n: 0 };
  return { left: ORAL_DAY - q.n, use: () => { q.n++; try { localStorage.setItem("mucom50.spot.aiq1", JSON.stringify(q)); } catch {} } }; }
function gradeQuota() { const d = new Date().toDateString(); let q = {}; try { q = JSON.parse(localStorage.getItem("mucom50.spot.aiq") || "{}"); } catch {} if (q.d !== d) q = { d, n: 0 };
  return { left: GRADE_DAY - q.n, use: () => { q.n++; try { localStorage.setItem("mucom50.spot.aiq", JSON.stringify(q)); } catch {} } }; }
// items: [{id, kind: "spot"|"oral", max, q, key, ans, ctx}] ← { [id]: { m, why } }
async function aiGrade(items, onWait) {
  const ai = await import("./ai.js");
  if (ai.aiOff && ai.aiOff()) throw Object.assign(new Error("emg"), { code: "emg" });
  if (!(await ai.aiReady().catch(() => false))) throw Object.assign(new Error("nokey"), { code: "nokey" });
  const text = `${D.title || "Practical exam"} — grade these items:\n` + JSON.stringify(items.map((x) => ({ id: x.id, type: x.kind, max: x.max, context: x.ctx || "", question: x.q, model_answer: x.key, student_answer: x.ans })), null, 1);
  const raw = await ai.geminiRaw([{ role: "user", parts: [{ text }] }], GRADE_SYS, { json: true, max: 3500, think: 512, onWait });
  let j = null; const t = String(raw).replace(/^```(?:json)?\s*|\s*```$/g, "");
  try { j = JSON.parse(t); } catch { const mm = t.match(/\{[\s\S]*\}/); try { j = mm ? JSON.parse(mm[0]) : null; } catch {} }   // كلام زايد حوالين الـ JSON
  if (!j || typeof j !== "object") throw new Error("bad-json");
  const out = {};
  for (const x of items) {
    const r = j[x.id] || j[String(x.id)]; if (!r || r.m == null) continue;
    const mv = parseFloat(String(r.m).replace("½", "0.5")); if (!Number.isFinite(mv)) continue;   // «½» أو "0.5" نص — يتقبل؛ غيره ما ينحط
    const allowed = x.max === 2 ? [0, 1, 2] : [0, 0.5, 1], m = allowed.reduce((a, b) => (Math.abs(b - mv) < Math.abs(a - mv) ? b : a), 0);
    out[x.id] = { m, why: String(r.why || "").slice(0, 220) };
  }
  return out;
}

function marking(M, c, back) {
  const byNo = {}; M.path.forEach((q) => { if (!q.rest) byNo[q.no] = q; });
  const nos = Object.keys(byNo).map(Number).sort((a, b) => a - b), mxOf = (q) => (q.t === "spot" ? q.it.q.length : 2);
  if (!M.mk) { M.mk = {}; nos.forEach((n) => { const q = byNo[n], A = M.ans[n] || []; M.mk[n] = q.t === "bench" ? [benchMk(M.br[n])] : q.t === "oral" ? [null] : q.it.q.map((_, i) => (c.write && !String(A[i] || "").trim() ? 0 : null)); }); }
  if (M.sv) M.sv();   // 💾 التصحيح ينحفظ بالتلفون — إذا طلعت ترجع لنفس الورقة
  const sum = () => nos.reduce((a, n) => a + M.mk[n].reduce((b, v) => b + (v || 0), 0), 0), mx = nos.reduce((a, n) => a + mxOf(byNo[n]), 0), left = () => nos.reduce((a, n) => a + M.mk[n].filter((v) => v == null).length, 0);
  const btns = (n, i, vals) => `<div class="os-btns" role="group">${vals.map(([v, t]) => `<button class="${M.mk[n][i] === v ? "on" : ""} ${v === 0 ? "z" : ""}" data-n="${n}" data-i="${i}" data-v="${v}" aria-label="${v} من ${Math.max(...vals.map((x) => x[0]))}">${t}</button>`).join("")}</div>`;
  const yours = (n, i) => { const a = String((M.ans[n] || [])[i] || "").trim(), g = M.ai && M.ai.g && M.ai.g[`${n}:${i}`];
    return c.write ? `<p class="os-your" dir="ltr">${a ? esc(a) : "<span class='muted'>— ما كتبت شي</span>"}</p>${g ? `<p class="os-ain ${g.m === 0 ? "no" : g.m >= (g.max || 1) ? "ok" : "half"}" dir="rtl">🤖 <b>${g.m === 0 ? "✗" : g.m >= (g.max || 1) ? "✓" : "½"} <bdi dir="ltr">${g.m}/${g.max || 1}</bdi></b> ${bidiHTML(g.why)}</p>` : ""}` : ""; };
  // 🤖 الفروع اللي كتبها الطالب (الفارغ صفر أصلاً)
  const toGrade = () => { const L = []; nos.forEach((n) => { const q = byNo[n], A = M.ans[n] || []; if (q.t === "spot") q.it.q.forEach((qq, i) => { const a = String(A[i] || "").trim(); if (a) L.push({ id: `${n}:${i}`, kind: "spot", max: 1, q: qq, key: q.it.a[i] || "", ans: a, ctx: `Lab ${q.it.lab}${D.labs && D.labs[q.it.lab] ? ": " + D.labs[q.it.lab] : ""}` }); });
    else if (q.t === "oral") { const a = String(A[0] || "").trim(); if (a) L.push({ id: `${n}:0`, kind: "oral", max: 2, q: q.it.q, key: q.it.a, ans: a }); } }); return L; };
  const aiBox = () => !c.write ? "" : M.ai && M.ai.g ? `<div class="os-ai done"><b>🤖 صحّحها الذكاء الاصطناعي</b><span>حط درجة لـ ${pl(Object.keys(M.ai.g).length, "جواب")} مثل الممتحن — راجعها وغيّر اللي تشوفه. التصحيح الحقيقي يقرره الفرع.</span></div>`
    : `<div class="os-ai"><button class="btn primary block" id="os-ai">🤖 صحّحلي بالذكاء الاصطناعي</button><small class="muted">يقارن كل جواب كتبته بالجواب النموذجي مثل الممتحن، ويحط الدرجة ويگلك شنو الناقص — وانت تكدر تغيّرها.</small><p class="os-aiw" id="os-aiw" hidden></p></div>`;
  const row = (n) => {
    const q = byNo[n], m = M.mk[n].reduce((b, v) => b + (v || 0), 0), mxx = mxOf(q);
    if (q.t === "bench") { const r = M.br[n]; return `<article class="os-mk"><div class="os-mh"><b>محطة ${n}</b><span>🧫 Handling</span><em><bdi dir="ltr">${m}/${mxx}</bdi></em></div><p dir="auto" class="muted small">${r ? `ورقة الممتحن: <bdi dir="ltr">${Math.round(r.sc * 100)}%</bdi> · ${r.pass ? "✓ عبرت" : "✗ ما عبرت"}${r.crit.length ? " · غلطة أساسية" : ""} — الدرجة من الورقة نفسها.` : "ما سلّمت — صفر."}</p>${r ? `<button class="btn ghost" data-sheet="${n}">📋 شوف ورقة الممتحن</button>` : ""}</article>`; }
    if (q.t === "oral") return `<article class="os-mk"${ELI(q.it)}><div class="os-mh"><b>محطة ${n}</b><span>🗣️ Oral</span><em><bdi dir="ltr">${m}/${mxx}</bdi></em></div><p class="os-q" dir="ltr">${esc(q.it.q)}</p>${yours(n, 0)}<p class="os-key" dir="ltr">${esc(q.it.a)}</p>${btns(n, 0, [[2, "✓ كامل"], [1, "½ نص"], [0, "✗"]])}</article>`;
    return `<article class="os-mk"${ELI(q.it)}><div class="os-mh"><b>محطة ${n}</b><span>🔬 Spot · Lab ${q.it.lab}</span><em><bdi dir="ltr">${m}/${mxx}</bdi></em></div>${fig(q.it, true)}
      ${q.it.q.map((qq, i) => `<p class="os-q" dir="ltr">${q.it.q.length > 1 ? `(${"abc"[i]}) ` : ""}${esc(qq)}</p>${yours(n, i)}<p class="os-key" dir="ltr">${esc(q.it.a[i] || "")}</p>${btns(n, i, [[1, "✓"], [0.5, "½"], [0, "✗"]])}`).join("")}
      ${q.it.t ? `<p class="stn-tip" dir="auto">💡 ${esc(q.it.t)}</p>` : ""}</article>`;
  };
  const paint = (keepY) => {
    const y = keepY ? R.scrollTop : 0, sh = R.closest(".sheet"), sy = sh ? sh.scrollTop : 0, L = left();
    view(`${bar("✍️ صحّح ورقتك")}<div class="os-tot"><b><bdi dir="ltr">${sum()} / ${mx}</bdi></b><span>${L ? `باقي ${L} ما صححته` : "✓ كلشي مصحح"}</span></div>
      <p class="muted small">قارن جوابك بالجواب النموذجي وكون عادل مثل الممتحن: ✓ كامل · ½ ناقص · ✗ غلط.${c.write ? " الفارغ ينحسب صفر." : " (المرة الجاية فعّل «✍️ أكتب أجوبتي» حتى الذكاء الاصطناعي يصحّحلك.)"}</p>
      ${aiBox()}${nos.map(row).join("")}<button class="btn primary block" id="os-done" ${L ? "disabled" : ""}>${L ? `صحّح الباقي (${L})` : "✓ خلصت التصحيح — طلّع النتيجة"}</button>`, back);
    if (keepY) { R.scrollTop = y; if (sh) sh.scrollTop = sy; }
    bindFig(R);
    $$("[data-v]", R).forEach((b) => (b.onclick = () => { M.mk[b.dataset.n][+b.dataset.i] = +b.dataset.v; if (M.sv) M.sv(); paint(true); }));
    $$("[data-sheet]", R).forEach((b) => (b.onclick = () => import("./bench.js").then((BN) => { view(`${bar("📋 ورقة الممتحن")}${BN.resultHTML(D.bench, M.br[b.dataset.sheet])}<button class="btn block" id="os-bk">رجوع للتصحيح</button>`, () => paint()); BN.bindResult(R); $("#os-bk", R).onclick = () => paint(); })));
    const d = $("#os-done", R); if (d) d.onclick = () => { if (!left()) osResult(M, c, back); };
    const ab = $("#os-ai", R); if (ab) ab.onclick = async () => {
      if (needNet("التصحيح بالذكاء الاصطناعي") || needMember()) return;
      const L = toGrade(); if (!L.length) return toast("ما كتبت أي جواب — الفارغ ينحسب صفر");
      const Q = gradeQuota(); if (Q.left <= 0) return toast(`خلص حد اليوم (${GRADE_DAY} تصحيح) — يرجع باچر`, "err");
      const w = $("#os-aiw", R); ab.disabled = true; ab.textContent = "⏳ دا يصحّح ورقتك…";
      try {
        const g = await aiGrade(L, ({ ms }) => { if (w) { w.hidden = false; w.textContent = `⏳ ضغط على الذكاء الاصطناعي — دورك بعد ~${Math.max(1, Math.round(ms / 1000))} ثانية…`; } });
        if (!Object.keys(g).length) throw new Error("empty");
        L.forEach((x) => { if (g[x.id]) g[x.id].max = x.max; });
        M.ai = { at: Date.now(), g }; Q.use();
        for (const [id, r] of Object.entries(g)) { const [n, i] = id.split(":").map(Number); if (M.mk[n] && M.mk[n][i] == null) M.mk[n][i] = r.m; } // اللي صحّحه الطالب بنفسه يبقى
        if (M.sv) M.sv(); paint(true); toast("🤖 خلص التصحيح — راجع الدرجات");
      } catch (e) {
        console.warn("aiGrade", e); ab.disabled = false; ab.textContent = "🤖 صحّحلي بالذكاء الاصطناعي";
        toast(e.code === "nokey" ? "الذكاء الاصطناعي مو مفعّل بعد" : e.code === "emg" ? "⏸️ الذكاء الاصطناعي موقوف مؤقتاً بسبب ضغط — صحّح بنفسك هسة" : e.offline ? "📶 يحتاج نت" : "ما كدرت أصحّح هسة — جرّب بعد شوية", "err");
      }
    };
  };
  paint();
}
function osResult(M, c, back) {
  const byNo = {}; M.path.forEach((q) => { if (!q.rest) byNo[q.no] = q; });
  const nos = Object.keys(byNo).map(Number).sort((a, b) => a - b), mxOf = (q) => (q.t === "spot" ? q.it.q.length : 2), got = (n) => M.mk[n].reduce((b, v) => b + (v || 0), 0);
  const tot = nos.reduce((a, n) => a + got(n), 0), mx = nos.reduce((a, n) => a + mxOf(byNo[n]), 0), pct = mx ? Math.round((tot / mx) * 100) : 0, pass = nos.filter((n) => got(n) >= mxOf(byNo[n]) / 2).length;
  if (!M.saved) {
    M.saved = 1; runDrop("run");   // خلص: النتيجة بسجلّك، والامتحان المحفوظ ينمسح
    put((x) => { x.m = [{ at: Date.now(), sc: pass, pct, mk: tot, mx, os: 1 }, ...(x.m || [])].slice(0, 10); });
    nos.forEach((n) => { const q = byNo[n]; if (q.t === "spot" || q.t === "oral") grade(q.t, q.it, got(n) >= mxOf(q)); });
  }
  const weak = [...new Set(nos.filter((n) => got(n) < mxOf(byNo[n])).map((n) => byNo[n].it.lab || 4))].filter((l) => D.labs && D.labs[l]).sort((a, b) => a - b);
  const ic = { spot: "🔬", oral: "🗣️", bench: "🧫", steps: "🧫" };
  view(`${bar("🎯 نتيجة الـ OSPE")}<div class="stn-end os-res"><p class="stn-big"><bdi dir="ltr">${pct}%</bdi></p><p><b><bdi dir="ltr">${tot} / ${mx}</bdi></b> · عبرت <b>${pass}</b> من 10 محطات</p><p class="muted small">التصحيح تدريبي — توزيع الدرجات الحقيقي يقرره الفرع.</p></div>
    <div class="stn-sheet" dir="ltr">${nos.map((n) => { const g = got(n), m = mxOf(byNo[n]); return `<div class="stn-box ${g >= m ? "y" : g >= m / 2 ? "h" : "n"} ${n === M.start ? "st" : ""}"><small>${n}</small><b>${g}/${m}</b><i>${ic[byNo[n].t] || ""}</i></div>`; }).join("")}</div>
    ${weak.length ? `<h3 class="px-h">راجع هالمختبرات</h3><div class="px-sts">${weak.map((l) => STEP(`data-go="lab:${l}"`, "📖", `Lab ${l}`, esc(D.labs[l] || ""), "←")).join("")}</div>` : `<p class="px-ok">👏 كل المحطات كاملة</p>`}
    <p class="muted small">الأسئلة اللي ما أخذت درجتها كاملة راحت لـ «📕 دفتر أغلاطي».</p>
    <div class="stn-row"><button class="btn primary" id="os-new">امتحان جديد</button><button class="btn" id="os-out">رجوع</button></div>`, back);
  bindGo(R, () => osResult(M, c, back));
  $("#os-new", R).onclick = () => ospe(c, back); $("#os-out", R).onclick = () => back();
}
