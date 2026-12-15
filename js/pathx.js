// 🔬 «خانة امتحان الأمراض العملي» (حسن 15/12: «نفس مال مايكرو كفكرة… خانة للامتحان مع اكثر من وضع للدراسة واريده متطور اكثر»)
//   كل شي يخص الامتحان بمكان واحد، بنفس شكل خانة العملي (js/spot.js — كلاسات px-*):
//   • فوك: الموعد والعد التنازلي، الجاهزية (حلقة)، و«الخطوة الجاية» من الخطة.
//   • «شلون تدرس؟»: 🗓️ خطتي لحد الامتحان · 📖 ادرس مختبر مختبر (شرح كل ملزمة بترتيبها: الفكرة الكبيرة، كل عينة بـ Gross/Micro/السبب/ليش؟/الفخ،
//     والجداول) · 🔬 Spot (تعرف الصورة، والغلط يرجعلك) · ✍️ Short essay · 🃏 بطاقات · ⚖️ قارن وميّز («هاي لو هاي؟») · ⭐ المهم بس
//     · ⚡ جولة سريعة · 🔁 اللي ما عرفتها · 🏛️ امتحان تجريبي بالقاعة 3D (js/pxhall.js). وصفحة لكل مختبر بكل طرق دراسته.
//   • المحتوى من الملازم العملية السبعة بس (م16) — qbank/_px_<id> من الاستيراد المشفّر، رقمه config/public.pxv (vcached = صفر قراءات بعد أول فتحة، ويشتغل بدون نت).
//     topics[]: {k, n, h, re, lab, hand, ov, fl[], ki[[مصطلح، معنى]], sec[[عنوان، ids]], tb[{t, c[], r[[]]}], lk[[id، id]]}
//     items[]: {id, t, n, s?, i?, g?, m?, c?, x?, p? (ليش/الآلية), tr? (الفخ), fx? (الملازم مختلفة), q?[[فعل، سؤال، جواب، o?]], img?, w?, h?}
//   • التقدّم بالتلفون بس (صفر كتابات): mucom50.pxs.<uid>.<id> (قراءة، فهمتها، Spot، بطاقات، التجريبي، الخطة) + mucom50.px.<uid>.<id> (Short essay).
//     الغلط يروح لـ «📕 دفتر أغلاطي» (src px، tag = المختبر) فيتربط بـ «🧵 لوحة الأدلة».
//   • تنفتح من: «مادة الامتحان» (scope.px)، بطاقة «مهم هسة» لحد 2 الظهر يوم الامتحان (م11)، و«🆕 شنو الجديد».
//   • «🤖 صحّحلي» يمر من ai.js (م9) بحد باليوم، وما يوصله غير السؤال والجواب النموذجي وجواب الطالب (م3).
import { S, vcached, vcAny, pv } from "./state.js";
import { $, $$, esc, openSheet, toast } from "./ui.js";
import { isOff } from "./net.js";
import * as MB from "./mistakes.js";

const TTL = 30 * 864e5, MEM = new Map(), DAY = 864e5, MASTER = 0.8, SKM = "pathology";
const CTX = "Pathology practical";
const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const pl = (n, w) => (window.pl ? window.pl(n, w) : `${n} ${w}`);
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const day0 = (t) => new Date(t).setHours(0, 0, 0, 0);
const dm = (t) => { const d = new Date(t); return `${d.getDate()}/${d.getMonth() + 1}`; };

/* ---------- المحتوى ---------- */
export async function load(id) {
  const k = `${id}|${pv("pxv")}`; if (MEM.has(k)) return MEM.get(k);
  const ok = (x) => (x && Array.isArray(x.items) && x.items.length && Array.isArray(x.topics) ? x : null);
  let d = null;
  if (isOff()) d = ok(vcAny("px." + id));
  else d = await vcached("px." + id, pv("pxv"), TTL, () => S.api.get("qbank/_px_" + id).then(ok)).catch(() => ok(vcAny("px." + id)));
  if (d) { d._id = new Map(d.items.map((x) => [x.id, x])); d.topics = d.topics.slice().sort((a, b) => (a.lab || 99) - (b.lab || 99)); MEM.set(k, d); }
  return d;
}
const topicOf = (D, it) => D.topics.find((t) => t.k === it.t) || { n: it.t, h: 1 };
const tOf = (D, k) => D.topics.find((t) => t.k === k);
const isHisto = (D, it) => !!topicOf(D, it).h;
const byId = (D, id) => (D._id ? D._id.get(id) : D.items.find((x) => x.id === id));
// حالات المختبر بترتيب الملزمة (sec)، والباقي بعدها
function itemsOf(D, k) {
  const t = tOf(D, k), L = D.items.filter((x) => x.t === k); if (!t || !Array.isArray(t.sec)) return L;
  const ord = t.sec.flatMap((s) => s[1] || []), pos = new Map(ord.map((id, i) => [id, i]));
  return L.slice().sort((a, b) => (pos.has(a.id) ? pos.get(a.id) : 999) - (pos.has(b.id) ? pos.get(b.id) : 999));
}
const labNo = (D, k) => (tOf(D, k) || {}).lab || "";
const spotable = (it) => !!it.i;   // الصورة وحدها (بلا وصف) = للتعلّم بس
const imgOk = (s) => /^(?:data|__)\/[\w./-]+\.(?:webp|jpe?g|png)$/.test(String(s || ""));

// كل أسئلة الحالة بأفعال الامتحان
function qsOf(D, it) {
  const histo = isHisto(D, it), L = [];
  if (it.i) L.push({ v: "Identify", q: histo && it.t !== "gen" ? "Identify the lesion." : "What is the most likely diagnosis?", a: it.n });   // الجينات: مريض/Karyotype مو آفة
  // qa = نفس السؤال بدون اسم الحالة (للحالة المعروضة كصورة/قصة، أو ويا Identify — حتى ما ينكشف الجواب)
  if (it.g) L.push({ v: "Gross", q: `Describe the gross appearance of ${it.n}.`, qa: "Describe the gross appearance.", a: it.g });
  // العيّنة إذا الجواب يبديها (مثلاً Testicular biopsy بالـ Klinefelter) حتى السؤال يبين على شنو — بس الأسماء اللي ما تكشف الجواب
  const lab = histo && /^([^:]{3,30}(?:biopsy|section|smear))\s*:/i.exec(it.m || "");
  if (it.m) L.push(histo ? { v: "Microscopic", q: `Describe the microscopic features of ${it.n}.`, qa: lab ? `Describe the microscopic features of the ${lab[1].toLowerCase()}.` : "Describe the microscopic features.", a: it.m } : { v: "Describe", q: `Describe the blood film / marrow findings in ${it.n}.`, qa: "Describe the blood film / marrow findings.", a: it.m });
  if (it.c) L.push({ v: "Cause", q: `What is the cause of ${it.n}?`, qa: "What is the cause?", a: it.c });
  (it.q || []).forEach(([v, q, a, o]) => L.push({ v, q, a, o: !!o }));
  if (!L.length && it.x) L.push({ v: "Key points", q: `Write the key points of ${it.n}.`, a: it.x });
  // السياق (صورة الامتحان بالكلام، أو الحالة) يطلع فوك السؤال — إلا Gross/Microscopic/Cause اللي بيها الاسم أصلاً
  const pq = picQ(D, it);   // الصورة تنعرض بمكان الوصف (Identify/Gross/Microscopic/Cause على نفس الصورة — مثل الامتحان)
  return L.map((x, j) => { const use = it.i && (x.v === "Identify" || !/^(Gross|Microscopic|Describe|Cause)$/.test(x.v) || !histo), ctx = use && !pq ? it.i : "", pic = hasImg(it) && (pq || use);
    return { ...x, q: (ctx || pq) && x.qa ? x.qa : x.q, id: `${it.id}:${j}`, ctx, pic, it }; });
}
// فرع جوابه بنص الشريحة (مثلاً «Describe the microscopic features» والصورة موصوفة بنفس الكلام) — بالامتحان الحقيقي الصورة تنعرض بدون كلام
const SW = new Set(["with", "from", "that", "this", "there", "their", "which", "these", "those", "into", "have", "been", "also", "more", "less", "than", "very", "between", "within", "without", "show", "shows", "seen", "still", "area", "areas"]);
const words = (t) => new Set((String(t).toLowerCase().match(/[a-zα-ω]{4,}/g) || []).filter((w) => !SW.has(w)));
const shown = (q, it, D0 = D) => { if (!it.i || q.v === "Identify" || (D0 && picQ(D0, it))) return false; const A = [...words(q.a)], I = words(it.i); return A.length >= 3 && A.filter((w) => I.has(w)).length / A.length >= 0.34; };
// سؤال يكشف اسم الحالة (ما ينفع ويا Identify بنفس السؤال)
const STOP = new Set(["disease", "diseases", "syndrome", "disorders", "anemia", "anaemia", "tumor", "tumors", "inflammation", "chronic", "acute", "cells", "change", "patterns", "their", "with", "type", "cell", "from", "vs"]);
const leaks = (q, it) => String(it.n).toLowerCase().split(/[^a-zα-ω0-9]+/).filter((w) => w.length >= 4 && !STOP.has(w)).some((w) => String(q.q).toLowerCase().includes(w));

/* ---------- التقدّم بالتلفون ---------- */
const uid = () => (S.user && S.user.uid) || "x";
const PK = (id) => `mucom50.px.${uid()}.${id}`;   // Short essay: {<سؤال>: {g, at}}
const prog = (id) => { try { return JSON.parse(localStorage.getItem(PK(id)) || "{}") || {}; } catch { return {}; } };
const setProg = (id, P) => { try { localStorage.setItem(PK(id), JSON.stringify(P)); } catch {} };
const SKY = (id) => `mucom50.pxs.${uid()}.${id}`;
const Z0 = () => ({ rv: {}, u: {}, sp: {}, fc: {}, m: [], plan: null, info: 0, imp: 0, cmp: 0, wAt: 0 });
function st(id) { try { const v = JSON.parse(localStorage.getItem(SKY(id)) || "{}"); return { ...Z0(), ...(v && typeof v === "object" ? v : {}) }; } catch { return Z0(); } }
function put(id, f) { const x = st(id); f(x); try { localStorage.setItem(SKY(id), JSON.stringify(x)); } catch {} return x; }
const tagOf = (D, it) => { const t = topicOf(D, it); return `Lab ${t.lab || ""} · ${t.n}`.trim(); };
function mark(D, q, g) {
  const P = prog(D.id); P[q.id] = { g, at: Date.now() }; setProg(D.id, P);
  const mid = "px:" + D.id + ":" + q.id;
  if (g >= 1) MB.right(mid);
  else MB.add({ id: mid, src: "px", sk: SKM, tag: tagOf(D, q.it), q: `${q.ctx ? q.ctx + "\n" : ""}[${q.v}] ${q.q}`, a: q.a, x: q.it.n });
}
// Spot / البطاقات: آخر تقييم + كم مرة انشاف
function gradeItem(D, it, ok, kind = "sp") {
  put(D.id, (y) => { const o = y[kind][it.id] || { n: 0 }; y[kind][it.id] = { g: ok ? 1 : 0, at: Date.now(), n: (o.n || 0) + 1 }; });
  const mid = `px${kind}:${D.id}:${it.id}`;
  if (ok) MB.right(mid);
  else {
    const sp = kind === "sp", im = sp && hasImg(it);
    MB.add({ id: mid, src: "px", sk: SKM, tag: tagOf(D, it), q: sp ? (im && picQ(D, it) || !it.i ? askOf(it) : `${it.i.trim()}${/[.!?)]$/.test(it.i.trim()) ? "" : "."} ${askOf(it)}`) : `${it.n} — Gross · Microscopic · Cause?`, a: sp ? it.n : [it.g, it.m, it.c].filter(Boolean).join(" · ").slice(0, 600), x: it.tr || "", ...(im ? { img: it.img } : {}) });
  }
}
const weakOf = (D) => { const P = prog(D.id); return Object.keys(P).filter((k) => P[k].g < 1); };

/* ---------- 📊 الجاهزية والخطة ---------- */
// إتقان المختبر: قريته 10% · فهمت حالاته (✓ أو البطاقة) 25% · صوره (Spot) 40% · Short essay 25%
function labStat(D, k, x, P) {
  const t = tOf(D, k) || {}, I = itemsOf(D, k), S1 = I.filter(spotable), E = I.filter((it) => qsOf(D, it).length);
  const nu = I.filter((it) => x.u[it.id] || (x.fc[it.id] || {}).g === 1).length;
  const ks = S1.filter((it) => (x.sp[it.id] || {}).g === 1).length;
  const ke = E.filter((it) => qsOf(D, it).some((q) => (P[q.id] || {}).g >= 1)).length;
  const rv = !!x.rv[k];
  let w = 10, v = rv ? 10 : 0; const add = (wt, a, b) => { if (b) { w += wt; v += (wt * a) / b; } };
  add(25, nu, I.length); add(40, ks, S1.length); add(25, ke, E.length);
  return { k, lab: t.lab || 0, name: t.n || k, n: I.length, nu, ns: S1.length, ks, ne: E.length, ke, rv, m: v / w };
}
// الجاهزية = المختبرات (حسب حجمها) 85% + أحسن تجريبي من آخر 3 بـ 15%
function ready(D, x, P) {
  const L = D.topics.map((t) => labStat(D, t.k, x, P)), tot = L.reduce((a, s) => a + s.n, 0);
  const lab = tot ? L.reduce((a, s) => a + s.m * s.n, 0) / tot : 0;
  const best = Math.max(0, ...(x.m || []).slice(0, 3).map((r) => (r.tot ? r.sc / r.tot : 0)));
  return { pct: Math.round((lab * 0.85 + best * 0.15) * 100), L };
}
const wrongOf = (D, x, P) => Object.values(x.sp).filter((s) => s && s.g === 0).length + Object.keys(P).filter((k) => P[k].g < 1).length;
// 🗓️ الخطة: من اليوم لحد اليوم اللي قبل الامتحان — آخر يوم مراجعة وتجريبي، والمختبرات اللي بعدك ما متقنها تتوزّع قبله حسب حجمها.
//   تنحسب أول مرة تفتح باليوم وتنحفظ (خطة اليوم ما تتغيّر وانت تخلصها)، وباچر تتعدّل وحدها على اللي باقي.
function planOf(D, ex, now = Date.now()) {
  if (!ex) return null;
  if (now >= ex.endAt) return { over: true };
  const t0 = day0(now), e0 = day0(ex.at), n = Math.max(0, Math.round((e0 - t0) / DAY)), key = `${t0}|${e0}`;
  let x = st(D.id);
  if (!x.plan || x.plan.k !== key) x = put(D.id, (y) => { y.plan = { k: key, left: ready(D, y, prog(D.id)).L.filter((s) => s.m < MASTER).map((s) => s.k) }; });
  const left = (x.plan.left || []).filter((k) => tOf(D, k)), b = new Date(t0);
  const dt = (i) => new Date(b.getFullYear(), b.getMonth(), b.getDate() + i).getTime();
  const days = [];
  if (n >= 1) {
    const review = n >= 2, nl = review ? n - 1 : 1, W = left.map((k) => itemsOf(D, k).length), tgt = W.reduce((a, c) => a + c, 0) / nl, ch = Array.from({ length: nl }, () => []);
    let k = 0, cur = 0;
    left.forEach((l, i) => { if (ch[k].length && cur + W[i] / 2 > tgt && k < nl - 1) { k++; cur = 0; } ch[k].push(l); cur += W[i]; });
    for (let i = 0; i < nl; i++) days.push({ t: dt(i), kind: ch[i].length ? "learn" : "review", labs: ch[i], both: !review });
    if (review) days.push({ t: dt(nl), kind: "review", labs: [] });
  }
  days.push({ t: e0, kind: "exam", labs: [] });
  return { days, left, n };
}
// شغلة المختبر الجاية: اقرأه ← صوره ← Short essay ← البطاقات
function labTask(D, k, x, P) {
  const s = labStat(D, k, x, P), L = `Lab ${s.lab}`;
  if (!s.rv) return { t: `📖 اقرأ ${L}: ${s.name}`, go: `learn:${k}` };
  if (s.ns && s.ks / s.ns < 0.7) return { t: `🔬 اختبر نفسك بصور ${L}`, go: `spot:${k}` };
  if (s.ne && s.ke / s.ne < 0.6) return { t: `✍️ Short essay ${L}`, go: `essay:${k}` };
  if (s.nu < s.n * 0.7) return { t: `🃏 بطاقات ${L}`, go: `cards:${k}` };
  return null;
}
function reviewTasks(D, x, P, t) {
  const w = wrongOf(D, x, P), nc = D.items.filter((i) => i.s).length;
  return [
    { t: "🏛️ امتحان تجريبي كامل بالقاعة", s: "12 سؤال على الداتا شو بنص ساعة — إذا تلحق سوّي اثنين", ok: (x.m || []).some((m) => day0(m.at) === t), go: "mock" },
    { t: "⭐ المهم بس", s: `${pl(nc, "حالة")} شائعة (Commons)`, ok: day0(x.imp || 0) === t, go: "imp" },
    { t: "⚖️ قارن وميّز", s: "الجداول و«هاي لو هاي؟» على الأشياء المتشابهة", ok: day0(x.cmp || 0) === t, go: "cmp" },
    { t: "🔁 اللي ما عرفتها", s: w ? `${pl(w, "سؤال")} ترجعلها` : "ماكو شي — كل اللي جربته عرفته 👌", ok: !w || day0(x.wAt || 0) === t, go: "wrong" },
  ];
}
function nextOf(D, x, P, ex, now = Date.now()) {
  const run = runOf(D); if (run && run.at && !run.done) return { t: "⏸️ كمّل امتحانك التجريبي — وقته يمشي", go: "mock" };
  if (!x.info) return { t: "📋 اقرأ شكل الامتحان وشلون تجاوب", go: "info:fmt" };
  const Pl = planOf(D, ex, now);
  if (Pl && !Pl.over) {
    const dd = Pl.days[0];
    if (dd.kind === "exam") return { t: "⭐ المهم بس — مراجعة خفيفة", go: "imp" };
    if (dd.kind === "learn") for (const k of dd.labs) { const t = labTask(D, k, x, P); if (t) return t; }
    const rv = reviewTasks(D, x, P, dd.t).find((t) => !t.ok); if (rv && (dd.kind === "review" || dd.both)) return rv;
    const nx = Pl.days.find((q, i) => i > 0 && q.kind === "learn");
    if (nx) for (const k of nx.labs) { const t = labTask(D, k, x, P); if (t) return { ...t, t: `${t.t} (تقدّم من خطة باچر)` }; }
  }
  const s = ready(D, x, P).L.find((q) => q.m < MASTER);
  if (s) return labTask(D, s.k, x, P) || { t: `ادرس Lab ${s.lab}`, go: `lab:${s.k}` };
  return { t: "🏛️ امتحان تجريبي بالقاعة", go: "mock" };
}

/* ---------- الامتحان (الموعد والمادة) ---------- */
async function examCtx(id) {
  const [T, ES] = await Promise.all([import("./timetable.js"), import("./examscope.js")]);
  const [L, sc] = await Promise.all([T.examsFor().catch(() => []), ES.getScopes().catch(() => ({}))]);
  const M = L.filter((x) => (sc[ES.examKey(x)] || {}).px === id); if (!M.length) return null;
  const now = Date.now(), x = M.find((e) => e.endAt > now) || M[M.length - 1];
  return { x, sc: sc[ES.examKey(x)] || {}, when: T.fmtExamWhen ? T.fmtExamWhen(x) : "" };
}
function cdOf(x, now = Date.now()) {
  if (!x) return null;
  if (now >= x.endAt) return { t: "✓ خلص الامتحان", c: "done" };
  if (now >= x.at) return { t: "🔴 الامتحان اليوم", c: "now" };
  const d = Math.round((day0(x.at) - day0(now)) / DAY);
  if (d <= 0) return { t: "⏳ اليوم", c: "hot" };
  if (d === 1) return { t: "⏳ باچر", c: "hot" };
  return { t: `⏳ باقي ${pl(d, "يوم")}`, c: d <= 3 ? "warm" : "" };
}
const whenTxt = (x) => (x ? `${DAYS[new Date(x.at).getDay()]} <bdi dir="ltr">${dm(x.at)}</bdi>${x.my && x.my.t ? ` · ${esc(x.my.t)}` : ""}` : "");

/* ---------- الخانة ---------- */
let D = null, R = null, EX = null, VN = 0, TM = null;
const OLD = { com: "imp", drill: "essay", weak: "wrong" };   // روابط قديمة (بطاقة الرئيسية القديمة، «شنو الجديد»)
export async function open(id = "path1", to = "") {
  const b = openSheet(`<div class="stn pxk" id="pxk"><div class="skel"></div><div class="skel"></div></div>`, "full pxs"); R = $("#pxk", b);
  const [d, ex] = await Promise.all([load(id).catch(() => null), examCtx(id).catch(() => null)]);
  if (!R.isConnected) return;
  D = d; EX = ex;
  if (!D) { R.innerHTML = `<div class="empty"><p>${isOff() ? "افتحها مرة وحدة ويا نت حتى تنحفظ بتلفونك." : "المحتوى بعده ما نزل."}</p></div>`; return; }
  R.addEventListener("click", (e) => { const a = e.target.closest(".px-hide .px-ans"); if (a) a.classList.toggle("px-show"); });   // «خبّي الأجوبة»: تضغط الجواب يبين
  to = OLD[to] || to;
  if (to) goTo(to); else home();
}
function stopT() { if (TM) clearInterval(TM); TM = null; }
function view(html, back = home, dark = false) {
  stopT(); VN++; R.innerHTML = html; R.scrollTop = 0;
  const sh = R.closest(".sheet"); if (sh) { sh.scrollTop = 0; sh.classList.toggle("px-dark", dark); }
  const bk = $(".stn-back", R); if (bk) bk.onclick = () => back();
}
const bar = (title, right = "") => `<div class="stn-bar"><button class="stn-back" aria-label="رجوع">‹</button><span>${title}</span>${right !== "" ? `<b>${right}</b>` : ""}</div>`;
function goTo(g, here = home) {
  const [k, a = ""] = String(g || "").split(":");
  const okT = (x) => !!tOf(D, x);
  switch (k) {
    case "info": put(D.id, (y) => { y.info = Date.now(); }); return infoView(a || "fmt", here);
    case "plan": return planView(here);
    case "labs": { home(); const el = $("#pk-labs", R); if (el) setTimeout(() => el.scrollIntoView({ block: "start", behavior: "smooth" }), 60); return; }
    case "lab": return okT(a) ? labPage(a) : home();
    case "learn": return okT(a) ? learn(a, here) : home();
    case "spot": return spotRun(spotList(a), a === "imp" ? "🔬 Spot · ⭐ المهم" : a ? `🔬 Spot · Lab ${labNo(D, a)}` : "🔬 Spot", here, { kind: "sp" });
    case "cards": return spotRun(cardList(a), a ? `🃏 بطاقات · Lab ${labNo(D, a)}` : "🃏 بطاقات", here, { kind: "fc" });
    case "essay": return drill({ t: okT(a) ? a : "" }, here);
    case "item": return drill({ item: a }, here);
    case "cmp": put(D.id, (y) => { y.cmp = Date.now(); }); return cmpView(okT(a) ? a : "", here);
    case "lk": return lkRun(okT(a) ? a : "", here);
    case "imp": put(D.id, (y) => { y.imp = Date.now(); }); return impView(okT(a) ? a : "", here);
    case "quick": return quick(here);
    case "wrong": put(D.id, (y) => { y.wAt = Date.now(); }); return wrongView(here);
    case "book": return MB.open({ sk: SKM });
    case "hand": return handouts(here);
    case "find": return findView(here);
    case "mock": return mock(D);
    default: return home();
  }
}
function bindGo(el, here) { $$("[data-go]", el).forEach((b) => (b.onclick = () => goTo(b.dataset.go, here))); }
const WAY = (go, ic, b, sm, cls = "") => `<button class="px-w ${cls}" data-go="${go}"><i aria-hidden="true">${ic}</i><span><b>${b}</b><small>${sm}</small></span>${/wide/.test(cls) ? "<em>←</em>" : ""}</button>`;
const STEP = (attr, ic, b, sm, em = "", cls = "") => `<button class="px-st ${cls}" ${attr}><i aria-hidden="true">${ic}</i><span><b>${b}</b><small>${sm}</small></span><em>${em}</em></button>`;

function home() {
  const x = st(D.id), P = prog(D.id), r = ready(D, x, P), ex = EX && EX.x, cd = cdOf(ex), Pl = planOf(D, ex), over = !!(Pl && Pl.over);
  const nx = over ? null : nextOf(D, x, P, ex), td = Pl && !over ? Pl.days[0] : null, run = runOf(D);
  const nI = D.items.length, nS = D.items.filter(spotable).length, kS = r.L.reduce((a, s) => a + s.ks, 0), nU = r.L.reduce((a, s) => a + s.nu, 0), kE = r.L.reduce((a, s) => a + s.ke, 0), nE = r.L.reduce((a, s) => a + s.ne, 0);
  const nQ = D.items.reduce((a, it) => a + qsOf(D, it).length, 0), nT = D.topics.reduce((a, t) => a + (t.tb || []).length, 0), nC = D.items.filter((i) => i.s).length, last = (x.m || [])[0];
  const wrong = wrongOf(D, x, P), mc = MB.counts(SKM);
  const teaser = !td ? "" : td.kind === "exam" ? "اليوم امتحانك: مراجعة خفيفة بس" : td.kind === "review" ? "اليوم: مراجعة + امتحان تجريبي" : `اليوم: ${td.labs.map((k) => `Lab ${labNo(D, k)}`).join(" · ")}${td.both ? " + تجريبي" : ""}`;
  view(`<header class="px-hero">
      <div class="px-h1"><span class="px-eb">خانة الامتحان</span><span class="px-brand" dir="ltr">MUCOM 50</span></div>
      <h2>الامتحان العملي <span>الأمراض</span></h2>
      <p class="px-en" dir="ltr">Pathology Practical · 7 Labs · 12 Short essay (8 Histo + 4 Hemato)</p>
      ${ex ? `<div class="px-me"><div><small>📅 الامتحان</small><strong>${whenTxt(ex)}</strong><em>بالقاعات · الأسئلة صور على الداتا شو</em></div>${cd ? `<span class="px-cd ${cd.c}">${cd.t}</span>` : ""}</div>` : ""}
      <div class="px-rd"><div class="px-ring" style="--p:${r.pct}"><b>${r.pct}<small>%</small></b></div>
        <div><b>جاهزيتك</b><small>فهمت <bdi dir="ltr">${nU}/${nI}</bdi> · صور <bdi dir="ltr">${kS}/${nS}</bdi> · <bdi dir="ltr">Short essay ${kE}/${nE}</bdi>${last ? ` · آخر تجريبي <bdi dir="ltr">${last.sc}/${last.tot}</bdi>` : ""}</small></div></div>
      ${over ? `<p class="px-over">✓ خلص الامتحان — بالتوفيق 🤍 الخانة تنشال وحدها الساعة 2 الظهر.</p>` : `<button class="px-next" data-go="${esc(nx.go)}"><span><small>الخطوة الجاية</small><b>${esc(nx.t)}</b></span><i aria-hidden="true">←</i></button>`}
    </header>
    ${run && run.at && !run.done ? `<div class="px-res"><button class="px-rs" data-go="mock"><i aria-hidden="true">▶️</i><span><b>كمّل امتحانك التجريبي</b><small>🏛️ بالقاعة · وقته يمشي من بديت</small></span></button></div>` : ""}
    <div class="px-qk"><button data-go="info:fmt"><i aria-hidden="true">📝</i>شكل الامتحان</button><button data-go="info:how"><i aria-hidden="true">✍️</i>شلون تجاوب</button><button data-go="hand"><i aria-hidden="true">📄</i>الملازم</button><button data-go="find"><i aria-hidden="true">🔎</i>دوّر</button></div>
    <h3 class="px-h">شلون تدرس؟ <small>كلها على نفس الملازم السبعة — امشي بالترتيب لو اختار اللي يناسبك</small></h3>
    ${td ? `<div class="px-ways pk-ways">${WAY("plan", "🗓️", "خطتي لحد الامتحان", esc(teaser), "wide plan")}</div>` : ""}
    <p class="pk-wh"><b>1</b>افهم</p>
    <div class="px-ways pk-ways">
      ${WAY("labs", "📖", "ادرس مختبر مختبر", "شرح كل ملزمة بالتفصيل، بترتيبها", "wide")}
      ${WAY("imp", "⭐", "المهم بس", `${pl(nC, "حالة")} شائعة (Commons)`)}
      ${WAY("cmp", "⚖️", "قارن وميّز", `${pl(nT, "جدول")} · «هاي لو هاي؟»`)}
    </div>
    <p class="pk-wh"><b>2</b>اختبر نفسك</p>
    <div class="px-ways pk-ways">
      ${WAY("spot", "🔬", "Spot", `${pl(nS, "صورة/حالة")} · عرفت ${kS}`)}
      ${WAY("essay", "✍️", "Short essay", `${pl(nQ, "سؤال")} بأفعال الامتحان`)}
      ${WAY("cards", "🃏", "بطاقات سريعة", `${pl(nI, "بطاقة")} · استرجاع نشط`)}
      ${WAY("quick", "⚡", "جولة سريعة", "10 صور بخمس دقايق")}
    </div>
    <p class="pk-wh"><b>3</b>راجع وامتحن</p>
    <div class="px-ways pk-ways">
      ${wrong ? WAY("wrong", "🔁", "اللي ما عرفتها", `${pl(wrong, "سؤال")} ترجعلها`, "wide hot") : WAY("book", "📕", "دفتر أغلاطي", mc.due ? `${pl(mc.due, "غلطة")} مستحقة` : "مراجعة متباعدة لأغلاطك", "wide")}
      ${WAY("mock", "🏛️", "امتحان تجريبي بالقاعة 3D", `كأنك بالقاعة والسؤال على الداتا شو: 12 سؤال (8 Histo + 4 Hemato) بنص ساعة${last ? ` · آخر نتيجة ${last.sc}/${last.tot}` : ""}`, "wide mock")}
    </div>
    <h3 class="px-h" id="pk-labs">المختبرات <small>${D.topics.length} — اضغط أي واحد</small></h3>
    <div class="px-labs">${r.L.map((s) => labRow(s)).join("")}</div>
    <p class="stn-note">كل المحتوى من الملازم العملية السبعة · ⭐ = شائع (Commons) · ℹ️ = مو مكتوب بالملزمة · ⚠️ = الملازم مختلفة بنقطة</p>`, home, true);
  bindGo(R, home);
}
function labRow(s) {
  const t = tOf(D, s.k) || {}, m = Math.round(s.m * 100), nT = (t.tb || []).length;
  return `<button class="px-lab ${s.m >= MASTER ? "ok" : ""}" data-go="lab:${s.k}"><span class="px-ln">${s.lab || "•"}</span>
    <span class="px-lt"><b dir="ltr">${esc(t.n || s.k)}</b><small>${pl(s.n, "حالة")}${s.ns ? ` · ${s.ks}/${s.ns} صورة` : ""}${nT ? ` · ${pl(nT, "جدول")}` : ""}${s.rv ? " · 📖 قريته" : ""}</small><i class="px-bar"><u style="width:${m}%"></u></i></span>
    <em><bdi dir="ltr">${s.m >= MASTER ? "✓" : `${m}%`}</bdi></em></button>`;
}

/* ---------- 🧪 صفحة المختبر: كل طرق دراسته ---------- */
function labPage(k) {
  const x = st(D.id), P = prog(D.id), s = labStat(D, k, x, P), t = tOf(D, k), here = () => labPage(k), m = Math.round(s.m * 100);
  const L = D.topics.map((q) => q.k), i = L.indexOf(k), nT = (t.tb || []).length, nL = (t.lk || []).length, nC = itemsOf(D, k).filter((it) => it.s).length;
  view(`${bar(`Lab ${s.lab}`, `<bdi dir="ltr">${m}%</bdi>`)}
    <div class="px-lh"><h2 dir="ltr">${esc(t.n)}</h2>${t.hand ? `<small class="pk-hand" dir="ltr">📄 ${esc(t.hand)}</small>` : ""}
      <div class="px-lst"><span class="${s.rv ? "ok" : ""}"><b>${s.rv ? "✓" : "—"}</b><small>قريته</small></span><span><b>${s.nu}/${s.n}</b><small>فهمتها</small></span>${s.ns ? `<span><b>${s.ks}/${s.ns}</b><small>Spot</small></span>` : ""}${s.ne ? `<span><b>${s.ke}/${s.ne}</b><small>Essay</small></span>` : ""}</div>
      <i class="px-bar"><u style="width:${m}%"></u></i></div>
    ${t.ov ? `<p class="pk-ov" dir="ltr">${esc(t.ov)}</p>` : ""}
    <h3 class="px-h">ادرسه بهالطرق</h3>
    <div class="px-sts">
      ${STEP(`data-go="learn:${k}"`, "📖", "اقرأ المختبر", `الفكرة الكبيرة + ${pl(s.n, "حالة")} بترتيب الملزمة${nT ? ` + ${pl(nT, "جدول")}` : ""}`, s.rv ? "✓" : "", s.rv ? "" : "hot")}
      ${s.ns ? STEP(`data-go="spot:${k}"`, "🔬", "اختبرني بالصور", `عرفت ${s.ks} من ${s.ns} · اللي ما عرفتها تجي أول`, s.ks === s.ns ? "✓" : "") : ""}
      ${s.ne ? STEP(`data-go="essay:${k}"`, "✍️", "Short essay المختبر", `عرفت ${s.ke} من ${s.ne} حالة`) : ""}
      ${STEP(`data-go="cards:${k}"`, "🃏", "بطاقات المختبر", `${pl(s.n, "بطاقة")} — الاسم ← المواصفات`)}
      ${nT ? STEP(`data-go="cmp:${k}"`, "⚖️", "قارن وميّز", `${pl(nT, "جدول")}${nL ? " · «هاي لو هاي؟»" : ""}`) : ""}
      ${nC ? STEP(`data-go="imp:${k}"`, "⭐", "المهم بالمختبر", `${pl(nC, "حالة")} شائعة`) : ""}
      <div id="pk-ho" hidden></div>
    </div>
    <div class="stn-row px-nav">${i > 0 ? `<button class="btn" data-go="lab:${L[i - 1]}">→ Lab ${labNo(D, L[i - 1])}</button>` : ""}${i < L.length - 1 ? `<button class="btn" data-go="lab:${L[i + 1]}">Lab ${labNo(D, L[i + 1])} ←</button>` : ""}</div>`, home);
  bindGo(R, here);
  const vn = VN;
  lecFor(k).then((l) => { const el = $("#pk-ho", R); if (!l || !el || vn !== VN) return; el.outerHTML = STEP(`data-lec="${esc(l.id)}"`, "📄", "الملزمة", "تنفتح بـ«دفتري» — بيها الصور الأصلية وتكدر تكتب عليها", "←"); bindLec(R); }).catch(() => {});
}

/* ---------- 📖 اقرأ المختبر: الفكرة الكبيرة + كل حالة بترتيب الملزمة + الجداول ---------- */
const FLD = [["g", "👁️ Gross"], ["m", "🔬 Microscopic"], ["c", "🧬 Cause"], ["p", "❓ ليش؟"], ["x", "⚡ Key points"], ["tr", "⚠️ الفخ"]];
const ELT = (it) => [it.i ? `Image/case: ${it.i}` : "", ...FLD.filter(([f]) => it[f]).map(([f, l]) => `${l.replace(/^\S+\s/, "")}: ${it[f]}`), ...(it.q || []).map(([v, q, a]) => `${v} — ${q} ${a}`)].filter(Boolean).join("\n");
function fig(it) { return `<figure class="stn-fig" style="aspect-ratio:${it.w || 4}/${it.h || 3}"><img src="${esc(it.img)}" alt="" decoding="async" loading="lazy"><figcaption class="stn-zoom">⤢</figcaption></figure>`; }
function bindFig(el) {
  $$(".stn-fig", el).forEach((f) => { const im = $("img", f); f.onclick = () => { const z = document.createElement("div"); z.className = "img-zoom"; z.innerHTML = `<img src="${esc(im.src)}" alt=""><button class="zx" aria-label="إغلاق">✕</button>`; z.onclick = () => z.remove(); document.body.appendChild(z); };
    im.onerror = () => { f.classList.add("bad"); f.innerHTML = `<p class="muted small">ما تحمّلت الصورة — تأكد من النت</p>`; }; });
}
const hasImg = (it) => !!(it.img && imgOk(it.img));
// بصورة: الصورة هي السؤال (مثل الداتا شو)، ووصفها بالكلام يكشف الجواب — إلا حالة الهيماتو (cs: عمر/أعراض/CBC) تبقى ويا الصورة
const picQ = (D0, it) => hasImg(it) && (isHisto(D0, it) || !it.cs);
const descBox = (it, big = false, quiz = false) => {
  const pq = picQ(D, it), hid = pq && (quiz || it.g || it.m);   // بالقراية: الوصف يتكرر ويا Gross/Microscopic فما يطلع
  const lab = pq ? "📝 وصف الصورة" : isHisto(D, it) ? (it.t === "gen" ? "👤 Patient / karyotype" : "📷 Image") : "🩸 Case";
  return (hasImg(it) ? fig(it) : "") + (it.i && !hid ? `<p class="pk-img ${big ? "big" : ""}" dir="ltr"><span>${lab}</span>${esc(it.i)}</p>` : "");
};
const descLater = (it) => (picQ(D, it) && it.i && !it.g && !it.m ? `<p class="pk-img later" dir="ltr"><span>📝 وصف الصورة</span>${esc(it.i)}</p>` : "");
function itemCard(it, n, u) {
  return `<article class="px-li pk-it" data-id="${esc(it.id)}" data-eli${hasImg(it) ? " data-eli-img" : ""} data-eli-text="${esc(`${it.n}\n${ELT(it)}`.slice(0, 1800))}" data-eli-ctx="${esc(`${CTX} · ${topicOf(D, it).n}`)}">
    <p class="stn-kind">${n} · ${esc(topicOf(D, it).n)}${it.s ? `<span class="stn-tag imp">⭐ شائع</span>` : ""}</p>
    <h4 class="pk-n" dir="ltr">${esc(it.n)}</h4>
    ${descBox(it)}
    ${FLD.filter(([f]) => it[f]).map(([f, l]) => `<div class="pk-f ${f === "tr" ? "tr" : ""}"><span>${l}</span><p dir="ltr" class="px-ans">${esc(it[f])}</p></div>`).join("")}
    ${(it.q || []).map(([v, q, a, o]) => `<div class="pk-f pk-qa"><span dir="ltr">${esc(v)}</span><p dir="ltr"><b>${esc(q)}</b></p><p dir="ltr" class="px-ans">${esc(a)}</p>${o ? `<small class="pk-o">ℹ️ هذا الجواب مو مكتوب بالملزمة — تأكد منه</small>` : ""}</div>`).join("")}
    ${it.fx ? `<p class="stn-fix" dir="rtl">⚠️ ${esc(it.fx)}</p>` : ""}
    <div class="pk-ia"><button type="button" class="btn sm pk-u ${u ? "on" : ""}" data-u="${esc(it.id)}">${u ? "✓ فهمتها" : "فهمتها؟"}</button>${qsOf(D, it).length ? `<button type="button" class="btn sm ghost" data-go="item:${esc(it.id)}">✍️ تمرّن عليها</button>` : ""}</div></article>`;
}
function bindU(el) {
  $$("[data-u]", el).forEach((b) => (b.onclick = () => { const id = b.dataset.u, on = !b.classList.contains("on"); put(D.id, (y) => { if (on) y.u[id] = Date.now(); else delete y.u[id]; }); b.classList.toggle("on", on); b.textContent = on ? "✓ فهمتها" : "فهمتها؟"; }));
}
const tableHTML = (tb) => `<div class="pk-tbo ${tb.c.length >= 4 ? "wide" : ""}" data-eli data-eli-text="${esc(`${tb.t}\n${[tb.c.join(" | "), ...tb.r.map((r) => r.join(" | "))].join("\n")}`.slice(0, 1800))}" data-eli-ctx="${esc(CTX)}"><h4 class="pk-tbt" dir="ltr">${esc(tb.t)}</h4><div class="pk-tbw" dir="ltr"><table class="pk-tb" dir="ltr" aria-label="${esc(tb.t)}">
  <thead><tr>${tb.c.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${tb.r.map((r) => `<tr>${r.map((v, j) => (j ? `<td>${esc(v)}</td>` : `<th scope="row">${esc(v)}</th>`)).join("")}</tr>`).join("")}</tbody></table></div>${tb.c.length >= 4 ? `<div class="pk-rw" dir="ltr">${tb.r.map((r) => `<div class="pk-rc"><b>${esc(r[0])}</b><dl>${tb.c.slice(1).map((h, j) => (r[j + 1] && r[j + 1] !== "—" ? `<dt>${esc(h)}</dt><dd>${esc(r[j + 1])}</dd>` : "")).join("")}</dl></div>`).join("")}</div>` : ""}</div>`;
function bigIdea(t) {
  if (!t.ov && !(t.fl || []).length && !(t.ki || []).length) return "";
  return `<section class="pk-big" data-eli data-eli-text="${esc([t.ov, ...(t.fl || []), ...(t.ki || []).map(([a, b]) => `${a}: ${b}`)].filter(Boolean).join("\n").slice(0, 1800))}" data-eli-ctx="${esc(`${CTX} · ${t.n}`)}">
    <h3>🧠 الفكرة الكبيرة</h3>${t.ov ? `<p dir="ltr">${esc(t.ov)}</p>` : ""}
    ${(t.fl || []).length ? `<ol class="pk-fl" dir="ltr">${t.fl.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>` : ""}
    ${(t.ki || []).length ? `<dl class="pk-ki" dir="ltr">${t.ki.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd class="px-ans">${esc(b)}</dd></div>`).join("")}</dl>` : ""}</section>`;
}
// 🔎 دوّر بالملازم السبعة: اسم حالة أو صفة (Russell، caseous، Auer…) ← الحالة كاملة بمكانها (بالتلفون، صفر قراءات)
const FOLD = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/['’`]/g, "");
function findView(back = home) {
  let q0 = ""; try { q0 = sessionStorage.getItem("mucom50.pxq") || ""; } catch {}
  view(`${bar("🔎 دوّر بالملازم")}
    <div class="pk-fd"><input id="pk-q" class="os-in" type="search" dir="auto" maxlength="60" autocomplete="off" enterkeyhint="search" placeholder="اسم حالة أو صفة… مثلاً Russell، caseous، Auer" value="${esc(q0)}"></div>
    <div class="chips pk-chips" id="pk-qs">${["granuloma", "necrosis", "thrombus", "Down", "anemia", "leukemia", "metastasis"].map((w) => `<button class="chip" data-w="${w}" dir="ltr">${w}</button>`).join("")}</div>
    <p class="muted small" id="pk-qn" aria-live="polite"></p><div class="px-lrn" id="pk-qr"></div>`, back);
  const inp = $("#pk-q", R), out = $("#pk-qr", R), nn = $("#pk-qn", R), x = st(D.id);
  const IX = D.items.map((it) => [it, FOLD(it.n), FOLD([it.i, ...FLD.map(([f]) => it[f]), ...(it.q || []).map((q) => `${q[1]} ${q[2]}`), topicOf(D, it).n].join(" "))]);
  let tm = 0;
  const run = () => {
    const q = FOLD(inp.value.trim()); try { sessionStorage.setItem("mucom50.pxq", inp.value.trim()); } catch {}
    if (q.length < 2) { out.innerHTML = ""; nn.textContent = `${D.items.length} حالة بالملازم السبعة — اكتب حرفين أو أكثر`; return; }
    const W = q.split(/\s+/).filter(Boolean);
    const hit = IX.map(([it, n, t]) => { if (!W.every((w) => n.includes(w) || t.includes(w))) return null; return [it, (n.startsWith(q) ? 4 : 0) + (n.includes(q) ? 3 : 0) + W.filter((w) => n.includes(w)).length + (it.s ? 0.5 : 0)]; })
      .filter(Boolean).sort((a, b) => b[1] - a[1] || labNo(D, a[0].t) - labNo(D, b[0].t));
    nn.textContent = hit.length ? `${hit.length} حالة${hit.length > 12 ? " — هذني أقرب 12" : ""}` : "ماكو حالة بهالكلمة — جرّب كلمة ثانية أو الاسم بالإنگليزي";
    out.innerHTML = hit.slice(0, 12).map(([it], i) => itemCard(it, `Lab ${labNo(D, it.t)}`, !!x.u[it.id])).join("");
    bindFig(out); bindU(out); bindGo(out, () => findView(back));
  };
  inp.oninput = () => { clearTimeout(tm); tm = setTimeout(run, 160); };
  inp.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); inp.blur(); run(); } };
  $$("[data-w]", R).forEach((b) => (b.onclick = () => { inp.value = b.dataset.w; run(); }));
  run();
}
function learn(k, back = () => labPage(k)) {
  const t = tOf(D, k), x = st(D.id), L = D.topics.map((q) => q.k), nxt = L[L.indexOf(k) + 1];
  const secs = Array.isArray(t.sec) && t.sec.length ? t.sec : [["", itemsOf(D, k).map((i) => i.id)]];
  let n = 0;
  view(`${bar(`📖 Lab ${t.lab || ""}`)}
    <div class="px-lrnh"><h2 dir="ltr">${esc(t.n)}</h2>
      <label class="switch"><input type="checkbox" id="pk-hd"><i></i><span>خبّي الأجوبة — اضغط الجواب حتى يبين</span></label></div>
    ${jumpBar(t, secs)}
    <div class="px-lrn" id="pk-lrn">
      ${bigIdea(t)}
      ${secs.map(([h, ids], j) => { const I = ids.map((id) => byId(D, id)).filter(Boolean); if (!I.length) return "";
        return `${h ? `<h3 class="px-h pk-anc" id="pk-s${j}">${esc(h)} <small>${I.length}</small></h3>` : ""}${I.map((it) => itemCard(it, ++n, !!x.u[it.id])).join("")}`; }).join("")}
      ${(t.tb || []).length ? `<h3 class="px-h pk-anc" id="pk-stb">⚖️ جداول المقارنة <small>${t.tb.length}</small></h3>${t.tb.map(tableHTML).join("")}` : ""}
    </div>
    <div class="px-lrnf" id="pk-lrnf"></div>`, back);
  bindFig(R); bindU(R); bindGo($("#pk-lrn", R), () => learn(k, back)); bindJump(R);
  $("#pk-hd", R).onchange = (e) => $("#pk-lrn", R).classList.toggle("px-hide", e.target.checked);
  const foot = () => {
    const f = $("#pk-lrnf", R), rv = !!(st(D.id).rv || {})[k]; if (!f) return;
    f.innerHTML = rv ? `<p class="px-ok">✓ قريت Lab ${t.lab || ""} — هسة اختبر نفسك</p><div class="stn-row"><button class="btn primary" data-go="spot:${k}">🔬 اختبرني بصوره</button>${nxt ? `<button class="btn" data-go="learn:${nxt}">📖 Lab ${labNo(D, nxt)} ←</button>` : ""}</div>`
      : `<button class="btn primary block" id="pk-rv">✓ خلصت قراءة Lab ${t.lab || ""}</button>`;
    bindGo(f, () => labPage(k));
    const b = $("#pk-rv", f); if (b) b.onclick = () => { put(D.id, (y) => { y.rv = { ...(y.rv || {}), [k]: Date.now() }; }); foot(); };
  };
  foot();
}

// شريط القفز: الأقسام (بأسمائها بالملزمة) + الجداول — يطلع إذا اكو أكثر من مكان واحد
function jumpBar(t, secs) {
  const S = secs.map(([h, ids], j) => [h, j, ids.length]).filter(([h, , n]) => h && n), tb = (t.tb || []).length;
  if (S.length + (tb ? 1 : 0) < 2) return "";
  return `<nav class="pk-jump" aria-label="أقسام المختبر">${S.map(([h, j]) => `<button type="button" data-j="pk-s${j}" dir="ltr">${esc(h)}</button>`).join("")}${tb ? `<button type="button" data-j="pk-stb">⚖️ الجداول</button>` : ""}</nav>`;
}
function bindJump(el) { $$("[data-j]", el).forEach((b) => (b.onclick = () => { const a = $("#" + b.dataset.j, el); if (a) a.scrollIntoView({ block: "start", behavior: "smooth" }); })); }

/* ---------- ⭐ المهم بس (Commons) ---------- */
function impView(k = "", back = home) {
  const x = st(D.id), here = () => impView(k, back);
  const L = (k ? itemsOf(D, k) : D.topics.flatMap((t) => itemsOf(D, t.k))).filter((it) => it.s);
  let n = 0;
  view(`${bar(k ? `⭐ المهم · Lab ${labNo(D, k)}` : "⭐ المهم بس")}
    <p class="muted small">الدكتورة: «أغلب الأسئلة من الأشياء الشائعة» — هذني الـ Commons من الملازم، كل وحدة بشرحها كامل.</p>
    <div class="chips stn-labs pk-chips"><button class="chip ${k ? "" : "on"}" data-k="">الكل</button>${D.topics.map((t) => `<button class="chip ${k === t.k ? "on" : ""}" data-k="${esc(t.k)}">Lab ${t.lab || ""}</button>`).join("")}</div>
    <div class="stn-row"><button class="btn primary" data-go="spot:imp">🔬 اختبرني بصورها</button><label class="switch pk-sw"><input type="checkbox" id="pk-hd"><i></i><span>خبّي الأجوبة</span></label></div>
    <div class="px-lrn" id="pk-lrn">${L.map((it) => itemCard(it, ++n, !!x.u[it.id])).join("") || `<p class="muted">ماكو حالات شائعة هنا.</p>`}</div>`, back);
  bindFig(R); bindU(R); bindGo(R, here);
  $$("[data-k]", R).forEach((b) => (b.onclick = () => impView(b.dataset.k, back)));
  $("#pk-hd", R).onchange = (e) => $("#pk-lrn", R).classList.toggle("px-hide", e.target.checked);
}

/* ---------- 🔬 Spot و🃏 البطاقات: تشوف ← تفكر ← تكشف ← تقيّم نفسك (اللي ما عرفته يرجعلك بنفس الجلسة) ---------- */
// الترتيب: اللي غلطت بيه أول، بعدين اللي ما شفته، بعدين اللي عرفته (الأقدم أول)
function srsSort(L, m) { const sc = (it) => { const s = m[it.id]; return !s ? 1 + Math.random() : s.g === 0 ? Math.random() : 2 + (s.at || 0) / 1e13 + Math.random() * 0.5; }; return L.slice().sort((a, b) => sc(a) - sc(b)); }
function spotList(k) {
  const x = st(D.id), L = k === "imp" ? D.items.filter((it) => it.s) : k ? itemsOf(D, k) : D.items;
  return srsSort(L.filter(spotable), x.sp);
}
function cardList(k) { const x = st(D.id), L = k ? itemsOf(D, k) : D.items; return srsSort(L.filter((it) => it.g || it.m || it.c || it.x), x.fc); }
const askOf = (it) => (isHisto(D, it) && it.t !== "gen" ? "Identify the lesion." : "What is the most likely diagnosis?");
function ansHTML(it, full = false) {
  const F = full ? FLD : FLD.filter(([f]) => f !== "p");
  return `<div class="pk-ans" data-eli data-eli-wait data-eli-text="${esc(`${it.n}\n${ELT(it)}`.slice(0, 1800))}" data-eli-ctx="${esc(`${CTX} · ${topicOf(D, it).n}`)}">
    <p class="stn-a" dir="ltr">${esc(it.n)}</p>${F.filter(([f]) => it[f]).map(([f, l]) => `<div class="pk-f ${f === "tr" ? "tr" : ""}"><span>${l}</span><p dir="ltr">${esc(it[f])}</p></div>`).join("")}${it.fx ? `<p class="stn-fix" dir="rtl">⚠️ ${esc(it.fx)}</p>` : ""}</div>`;
}
const ROUND = 20;
function spotRun(list, title, back, { kind = "sp", limit = 0, secs = 0, all = null, rn = 1 } = {}) {
  if (!list.length) { toast("ماكو شي هنا"); return back(); }
  const A = all || list, big = !limit && A.length > ROUND + 5;   // قائمة طويلة = جولات
  const L = limit ? list.slice(0, limit) : big ? list.slice(0, ROUND) : list.slice(), rest = big ? list.slice(ROUND) : [], again = new Set(), miss = [], first = new Map();
  let i = 0, right = 0, seen = 0; const t0 = Date.now(), W = kind === "fc" ? "بطاقة" : "صورة";
  const end = () => {
    view(`${bar(big ? `${title} · جولة ${rn}` : title)}<div class="stn-end"><p class="stn-big">${right}/${seen}</p><p>عرفت ${pl(right, W)} من ${seen}${big ? " بهالجولة" : ""}</p>
      ${miss.length ? `<div class="pk-miss"><small>راجعها (رجعتلك بنفس الجولة ونزلت بدفتر أغلاطك):</small>${miss.map((n) => `<span dir="ltr">${esc(n)}</span>`).join("")}</div>` : ""}
      ${big && rest.length ? `<p class="muted small">باقي ${pl(rest.length, W)} — كمّل هسة لو بعدين، تقدّمك محفوظ</p>` : big ? `<p class="muted small">✓ خلصت كل الجولات</p>` : ""}
      <div class="stn-row">${big && rest.length ? `<button class="btn primary" id="pk-nxr">▶ الجولة ${rn + 1}</button>` : `<button class="btn primary" id="pk-again">مرة ثانية</button>`}<button class="btn" id="pk-out">رجوع</button></div></div>`, back);
    const nx = $("#pk-nxr", R); if (nx) nx.onclick = () => spotRun(rest, title, back, { kind, all: A, rn: rn + 1 });
    const ag = $("#pk-again", R); if (ag) ag.onclick = () => { const U = [...new Map((big ? A : L).map((it) => [it.id, it])).values()]; spotRun(srsSort(U, st(D.id)[kind] || {}), title, back, { kind, limit, secs }); };
    $("#pk-out", R).onclick = () => back();
  };
  const show = () => {
    if (i >= L.length) return end();
    const it = L[i], left = secs ? Math.max(0, secs - Math.round((Date.now() - t0) / 1000)) : 0;
    view(`${bar(big ? `${title} · جولة ${rn}` : title, `${i + 1}/${L.length}`)}<div class="stn-line"><i style="width:${(i / L.length) * 100}%"></i></div>
      ${secs ? `<p class="pk-tm" aria-live="off">⏱️ <b dir="ltr">${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}</b></p>` : ""}
      <article class="px-li pk-sp">${kind === "fc" ? `<p class="stn-kind">${esc(tagOf(D, it))}${it.s ? `<span class="stn-tag imp">⭐ شائع</span>` : ""}</p><h4 class="pk-n big" dir="ltr">${esc(it.n)}</h4><p class="muted small">تذكّر قبل ما تقلب: شكلها بالعين، تحت المجهر، السبب، والفخ.</p>`
        : `${descBox(it, true, true)}<p class="stn-kind">${esc(tagOf(D, it))}${it.s ? `<span class="stn-tag imp">⭐ شائع</span>` : ""}</p><p class="stn-q" dir="ltr">${esc(askOf(it))}</p>`}
        <div id="pk-a" hidden>${kind === "fc" ? ansHTML(it, true).replace(/<p class="stn-a"[^>]*>.*?<\/p>/, "") : descLater(it) + ansHTML(it)}</div></article>
      ${kind === "fc" ? "" : `<div class="stn-ans"><textarea class="os-in stn-in" rows="1" dir="ltr" placeholder="Your answer (optional)"></textarea></div>`}
      <div class="stn-act" id="pk-act"><button class="btn primary block" id="pk-show">${kind === "fc" ? "🔄 اقلب البطاقة" : "👀 شوف الجواب"}</button><button class="btn ghost block" id="pk-skip">التالي ⏭</button></div>`, back);
    bindFig(R);
    if (secs) TM = setInterval(() => { const l = Math.max(0, secs - Math.round((Date.now() - t0) / 1000)), e = $(".pk-tm b", R); if (e) e.textContent = `${Math.floor(l / 60)}:${String(l % 60).padStart(2, "0")}`; if (!l) { stopT(); toast("⏰ خلص الوقت"); end(); } }, 1000);
    $("#pk-skip", R).onclick = () => { i++; show(); };
    $("#pk-show", R).onclick = () => {
      const a = $("#pk-a", R); a.hidden = false; $$("[data-eli-wait]", a).forEach((e) => e.removeAttribute("data-eli-wait"));
      $$(".stn-in", R).forEach((t) => (t.readOnly = true));
      $("#pk-act", R).innerHTML = `<div class="stn-grade"><button class="btn stn-ok" data-g="1">✓ عرفتها</button><button class="btn stn-no" data-g="0">✗ ما عرفتها</button></div>`;
      $$("[data-g]", R).forEach((b) => (b.onclick = () => {
        const ok = b.dataset.g === "1"; gradeItem(D, it, ok, kind);
        if (!first.has(it.id)) { first.set(it.id, ok); seen++; if (ok) right++; else miss.push(it.n); }   // النتيجة من أول مرة
        if (!ok && !again.has(it.id) && !limit) { again.add(it.id); L.splice(Math.min(L.length, i + 4), 0, it); }   // ترجعلك بعد 3 (بنفس الجولة)
        i++; show();
      }));
    };
  };
  show();
}
// ⚡ جولة سريعة: 10 صور (الشائع أكثر) بخمس دقايق
function quick(back = home) {
  const x = st(D.id), C = D.items.filter((it) => spotable(it) && it.s), O = D.items.filter((it) => spotable(it) && !it.s);
  const L = shuffle([...srsSort(C, x.sp).slice(0, 7), ...shuffle(O).slice(0, 3)]).slice(0, 10);
  spotRun(L, "⚡ جولة سريعة", back, { kind: "sp", limit: 10, secs: 300 });
}

/* ---------- ⚖️ قارن وميّز: الجداول + «هاي لو هاي؟» ---------- */
function cmpView(k = "", back = home) {
  const T = k ? [tOf(D, k)] : D.topics, nL = T.reduce((a, t) => a + (t.lk || []).length, 0), here = () => cmpView(k, back);
  view(`${bar(k ? `⚖️ قارن · Lab ${labNo(D, k)}` : "⚖️ قارن وميّز")}
    <p class="muted small">جداول من الملازم نفسها — الفرق بين الأشياء اللي تتشابه بالامتحان.</p>
    <div class="chips stn-labs pk-chips"><button class="chip ${k ? "" : "on"}" data-k="">الكل</button>${D.topics.map((t) => `<button class="chip ${k === t.k ? "on" : ""}" data-k="${esc(t.k)}">Lab ${t.lab || ""}</button>`).join("")}</div>
    ${nL ? `<button class="px-st hot" data-go="lk:${esc(k)}"><i aria-hidden="true">🎯</i><span><b>هاي لو هاي؟</b><small>${pl(nL, "زوج")} من الأشياء المتشابهة — تشوف الصورة أو الحالة وتختار، وبعدها يبين الفرق</small></span><em>←</em></button>` : ""}
    <div class="px-lrn">${T.map((t) => ((t.tb || []).length ? `${k ? "" : `<h3 class="px-h" dir="ltr">Lab ${t.lab || ""} · ${esc(t.n)}</h3>`}${t.tb.map(tableHTML).join("")}` : "")).join("")}</div>`, back);
  bindGo(R, here);
  $$("[data-k]", R).forEach((b) => (b.onclick = () => cmpView(b.dataset.k, back)));
}
function lkRun(k = "", back = home) {
  const T = k ? [tOf(D, k)] : D.topics;
  const pairs = shuffle(T.flatMap((t) => (t.lk || []).map((p) => p.map((id) => byId(D, id)))).filter((p) => p.length === 2 && p.every(Boolean) && p.some((it) => it.i)));
  if (!pairs.length) { toast("ماكو أزواج هنا"); return back(); }
  let i = 0, right = 0;
  const show = () => {
    if (i >= pairs.length) {
      view(`${bar("🎯 هاي لو هاي؟")}<div class="stn-end"><p class="stn-big">${right}/${pairs.length}</p><p>ميّزت ${right} من ${pairs.length}</p><div class="stn-row"><button class="btn primary" id="pk-again">مرة ثانية</button><button class="btn" id="pk-out">رجوع</button></div></div>`, back);
      $("#pk-again", R).onclick = () => lkRun(k, back); $("#pk-out", R).onclick = () => back(); return;
    }
    const p = pairs[i], cand = p.filter((it) => it.i), tg = cand[Math.floor(Math.random() * cand.length)], opts = shuffle(p);
    view(`${bar("🎯 هاي لو هاي؟", `${i + 1}/${pairs.length}`)}<div class="stn-line"><i style="width:${(i / pairs.length) * 100}%"></i></div>
      <article class="px-li pk-sp">${descBox(tg, true, true)}<p class="stn-q">شنو هذا؟</p>
        <div class="pk-opts">${opts.map((it) => `<button type="button" class="pk-opt" data-o="${esc(it.id)}" dir="ltr">${esc(it.n)}</button>`).join("")}</div>
        <div id="pk-a" hidden class="pk-lk">${descLater(tg)}${p.map((it) => `<div class="pk-f ${it === tg ? "ok" : ""}"><span dir="ltr">${esc(it.n)}</span><p dir="ltr">${esc(it.tr || it.p || it.x || it.c || "")}</p></div>`).join("")}</div></article>
      <div class="stn-act" id="pk-act" hidden><button class="btn primary block" id="pk-nx">التالي ←</button></div>`, back);
    bindFig(R);
    $$("[data-o]", R).forEach((b) => (b.onclick = () => {
      if ($("#pk-a", R).hidden === false) return;
      const ok = b.dataset.o === tg.id; if (ok) right++;
      $$("[data-o]", R).forEach((y) => { y.disabled = true; y.classList.toggle("ok", y.dataset.o === tg.id); y.classList.toggle("no", y === b && !ok); });
      $("#pk-a", R).hidden = false; $("#pk-act", R).hidden = false;
      gradeItem(D, tg, ok, "sp");
      $("#pk-nx", R).onclick = () => { i++; show(); };
    }));
  };
  show();
}

/* ---------- 🔁 اللي ما عرفتها ---------- */
function wrongView(back = home) {
  const x = st(D.id), P = prog(D.id), sp = D.items.filter((it) => (x.sp[it.id] || {}).g === 0), es = weakOf(D).length, fc = D.items.filter((it) => (x.fc[it.id] || {}).g === 0), here = () => wrongView(back);
  view(`${bar("🔁 اللي ما عرفتها")}
    <div class="px-sts">
      ${STEP(`data-w="sp" ${sp.length ? "" : "disabled"}`, "🔬", "الصور اللي ما عرفتها", sp.length ? pl(sp.length, "صورة") : "ماكو 👌")}
      ${STEP(`data-w="es" ${es ? "" : "disabled"}`, "✍️", "أسئلة Short essay اللي ما عرفتها", es ? pl(es, "سؤال") : "ماكو 👌")}
      ${STEP(`data-w="fc" ${fc.length ? "" : "disabled"}`, "🃏", "البطاقات اللي ما عرفتها", fc.length ? pl(fc.length, "بطاقة") : "ماكو 👌")}
      ${STEP(`data-go="book"`, "📕", "دفتر أغلاطي", "مراجعة متباعدة لكل أغلاطك بالمادة")}
    </div>`, back);
  bindGo(R, here);
  $$("[data-w]", R).forEach((b) => (b.onclick = () => (b.dataset.w === "sp" ? spotRun(shuffle(sp), "🔁 الصور اللي ما عرفتها", here, { kind: "sp" }) : b.dataset.w === "fc" ? spotRun(shuffle(fc), "🔁 البطاقات اللي ما عرفتها", here, { kind: "fc" }) : drill({ weak: true }, here))));
  void P;
}

/* ---------- 📄 الملازم («دفتري») ---------- */
let LECS = null;
async function lecsAll() {
  if (LECS) return LECS;
  const st0 = await import("./state.js"), sb = (await st0.getSubjects()).filter((s) => /^patholog/i.test(s.name || "") && (!s.stage || +s.stage === +st0.currentStage()));
  const L = (await Promise.all(sb.map((s) => st0.getLecturesOf(s.id).catch(() => [])))).flat().filter((l) => l.kind === "practical");
  return (LECS = L);
}
async function lecFor(k) { const t = tOf(D, k); if (!t) return null; const rx = new RegExp(t.re || t.k, "i"); return (await lecsAll()).find((l) => rx.test(l.title || "")) || null; }
async function openLecId(id) { try { (await import("./lectures.js")).openLectureById(id); } catch (e) { console.warn(e); toast("تعذر فتح الملزمة", "err"); } }
function bindLec(el) { $$("[data-lec]", el).forEach((b) => (b.onclick = () => openLecId(b.dataset.lec))); }
async function openLec(it) { const l = await lecFor(it.t).catch(() => null); if (!l) return toast("ما لگيت ملزمة هالموضوع بالمحاضرات"); openLecId(l.id); }
async function handouts(back = home) {
  view(`${bar("📄 الملازم")}<div class="skel"></div>`, back);
  const vn = VN, L = await Promise.all(D.topics.map(async (t) => [t, await lecFor(t.k).catch(() => null)]));
  if (vn !== VN) return;
  view(`${bar("📄 الملازم")}<p class="muted small">ملازم العملي السبعة تنفتح بـ«دفتري»: بيها الصور الأصلية اللي تطلع بالامتحان، وتكدر تكتب وتأشّر عليها.</p>
    <div class="px-sts">${L.map(([t, l]) => STEP(l ? `data-lec="${esc(l.id)}"` : "disabled", "📄", `Lab ${t.lab || ""} · ${esc(t.n)}`, l ? esc(l.title || "") : "بعدها ما نزلت بالمحاضرات", l ? "←" : "")).join("")}</div>`, back);
  bindLec(R);
}

/* ---------- 🗓️ الخطة ---------- */
function planView(back = home) {
  const ex = EX && EX.x, Pl = planOf(D, ex), now = Date.now(), here = () => planView(back);
  if (!Pl || Pl.over) { view(`${bar("🗓️ خطتي لحد الامتحان")}<div class="empty"><p>${Pl ? "✓ خلص الامتحان — بالتوفيق 🤍" : "الخطة تحتاج موعد الامتحان بالجدول."}</p></div>`, back); return; }
  const y = st(D.id), P = prog(D.id), mastered = ready(D, y, P).L.filter((s) => s.m >= MASTER);
  const labRowP = (k) => { const s = labStat(D, k, y, P), done = s.m >= MASTER;
    return `<button class="px-pl ${done ? "ok" : ""}" data-go="lab:${k}"><span class="px-ln">${done ? "✓" : s.lab}</span><span><b dir="ltr">Lab ${s.lab} · ${esc(s.name)}</b>
      <small><i class="${s.rv ? "y" : ""}">📖 ${s.rv ? "قريته" : "اقرأ"}</i>${s.ns ? `<i class="${s.ks / s.ns >= 0.7 ? "y" : ""}">🔬 ${s.ks}/${s.ns}</i>` : ""}${s.ne ? `<i class="${s.ke / s.ne >= 0.6 ? "y" : ""}">✍️ ${s.ke}/${s.ne}</i>` : ""}</small></span><em>${done ? "✓" : "←"}</em></button>`; };
  const taskRow = (t) => `<button class="px-pl task ${t.ok ? "ok" : ""}" data-go="${esc(t.go)}"><span class="px-ln">${t.ok ? "✓" : "•"}</span><span><b>${esc(t.t)}</b>${t.s ? `<small>${esc(t.s)}</small>` : ""}</span><em>${t.ok ? "✓" : "←"}</em></button>`;
  const card = (dd, i) => {
    const dn = Math.round((day0(dd.t) - day0(now)) / DAY), lbl = dn === 0 ? "اليوم" : dn === 1 ? "باچر" : DAYS[new Date(dd.t).getDay()];
    const tag = dd.kind === "exam" ? "يوم الامتحان" : dd.kind === "review" ? "مراجعة وتجريبي" : `${pl(dd.labs.length, "مختبر")}${dd.both ? " + تجريبي" : ""}`;
    const body = dd.kind === "learn" ? dd.labs.map(labRowP).join("") + (dd.both ? reviewTasks(D, y, P, dd.t).map(taskRow).join("") : "")
      : dd.kind === "review" ? reviewTasks(D, y, P, dd.t).map(taskRow).join("")
      : `<p class="px-exn">☀️ لا تبدي شي جديد يوم الامتحان: ⭐ المهم وأغلاطك بس، واطلع بوقتك.</p>${reviewTasks(D, y, P, dd.t).filter((q) => q.go !== "mock").map(taskRow).join("")}`;
    return `<section class="px-day ${i === 0 ? "now" : ""} ${dd.kind}"><header><b>${lbl}</b><small>${dn <= 1 ? `${DAYS[new Date(dd.t).getDay()]} ` : ""}<bdi dir="ltr">${dm(dd.t)}</bdi></small><em>${tag}</em></header>${body}</section>`;
  };
  view(`${bar("🗓️ خطتي لحد الامتحان")}
    <div class="px-plh"><p>الامتحان <b>${whenTxt(ex)}</b></p><small>${Pl.n ? `عندك ${Pl.n === 1 ? "يوم واحد" : pl(Pl.n, "يوم")} دراسة قبله` : "الامتحان اليوم"} · الخطة تتعدّل وحدها كل يوم على اللي باقي</small></div>
    ${Pl.days.map(card).join("")}
    ${mastered.length ? `<p class="px-mst">✓ متقن: ${mastered.map((s) => `Lab ${s.lab}`).join(" · ")}</p>` : ""}
    <p class="stn-note">«متقن» = 80% وأكثر: قريته، فهمت حالاته، وعرفت صوره وأسئلته. المختبرات الباقية تتوزّع حسب حجمها، وآخر يوم قبل الامتحان للمراجعة والتجريبي.</p>`, back);
  bindGo(R, here);
}

/* ---------- 📋 تفاصيل الامتحان: الموعد · الشكل · شلون تجاوب · المادة ---------- */
const HOW = [["Identify", "شنو هذا؟ اسم الآفة أو الحالة (أو التشخيص بالهيماتو)"], ["Gross", "شكله بالعين: اللون، الحجم، القوام، الحدود"], ["Microscopic", "تحت المجهر: الخلايا وترتيبها والعلامة المميزة"],
  ["Describe", "صف اللي تشوفه — بالهيماتو غالباً", "Describe the blood film"], ["Cause", "السبب — مثلاً", "Nutmeg liver → right\u2011sided heart failure"],
  ["Comment", "علّق على الـ CBC: اقرا الأرقام ← نوع الفقر ← التشخيص ← الفحص اللي يأكده", "Hb · HCT · MCV · MCH → microcytic / macrocytic"]];
function infoView(sec = "fmt", back = home) {
  const ex = EX && EX.x, sc = (EX && EX.sc) || {}, fmt = Array.isArray(sc.fmt) ? sc.fmt : [];
  view(`${bar("📋 تفاصيل الامتحان")}
    ${ex ? `<section class="pk-sec"><h3>📅 الموعد</h3><p>${whenTxt(ex)}</p><p class="muted small">بالقاعات — المكان والتفاصيل الرسمية بتبليغ الفرع</p></section>` : ""}
    <section class="pk-sec" id="pk-fmt"><h3>📝 شكل الامتحان</h3>${fmt.length ? `<ul class="pk-fmt">${fmt.map((l) => `<li><i aria-hidden="true">${esc(l.i || "•")}</i><span>${esc(l.t || "")}</span></li>`).join("")}</ul>` : `<p class="muted">بعده ما نزل.</p>`}${sc.note ? `<p class="muted small">${esc(sc.note)}</p>` : ""}</section>
    <section class="pk-sec" id="pk-how"><h3>✍️ شلون تجاوب Short essay</h3><ul class="pk-how">${HOW.map(([v, t, e]) => `<li><b dir="ltr">${v}</b><span>${t}${e ? `<small class="pk-hx" dir="ltr">${esc(e)}</small>` : ""}</span></li>`).join("")}</ul>
      <p>الجواب قصير ومركّز: <b>الاسم + 2–4 علامات مميزة + السبب</b>. 12 سؤال بنص ساعة ≈ دقيقتين ونص للسؤال.</p>
      <p class="pk-ex" dir="ltr"><b>Example —</b> Identify: Caseating granuloma (TB). Microscopic: central caseous necrosis surrounded by epithelioid macrophages, Langhans giant cells (horseshoe nuclei) and a collar of lymphocytes.</p>
      <p class="muted small">⚠️ أفعال الأسئلة مبدئية من اتصال الممثلية ويا الدكتورة، وممكن تجي أنواع ثانية (Karyotype، Type of inheritance، Further tests، Comment on CBC…) — كلها موجودة بالتمرين.</p></section>
    <section class="pk-sec" id="pk-mat"><h3>📚 المادة — 7 مختبرات</h3><div class="px-sts">${D.topics.map((t) => STEP(`data-go="lab:${esc(t.k)}"`, "🧪", `Lab ${t.lab || ""} · ${esc(t.n)}`, `${pl(itemsOf(D, t.k).length, "حالة")}${t.hand ? ` · ${esc(t.hand)}` : ""}`, "←")).join("")}</div></section>`, back);
  bindGo(R, () => infoView(sec, back));
  const el = $(`#pk-${sec}`, R); if (el && sec !== "fmt") setTimeout(() => el.scrollIntoView({ block: "start" }), 60);
}

/* ---------- ✍️ Short essay ---------- */
function pool({ t = "", item = "", weak = false, com = false } = {}) {
  const W = new Set(weakOf(D));
  return D.items.filter((x) => (!t || x.t === t) && (!item || x.id === item) && (!com || x.s)).flatMap((it) => qsOf(D, it)).filter((q) => !weak || W.has(q.id));
}
function pick(L, P, last) {
  // ما انشاف أول، بعدين اللي غلطت بيه، بعدين الباقي — وما يتكرر نفس السؤال وراه
  const c = L.filter((q) => q.id !== last), s = c.length ? c : L;
  const score = (q) => { const p = P[q.id]; return (p ? (p.g >= 1 ? 3 : 1) : 0) + Math.random() * 1.5; };
  return s.slice().sort((a, b) => score(a) - score(b))[0];
}
const qCard = (q, n) => `<div class="pxq" data-q="${esc(q.id)}"><div class="pxq-h"><span class="pxv" dir="ltr">${esc(q.v)}</span><small dir="auto">${esc(n)}${q.it.s ? " · ⭐ شائع" : ""}</small></div>
  ${q.pic ? fig(q.it) : ""}${q.ctx ? `<p class="pxq-c" dir="ltr" data-eli data-eli-wait data-eli-text="${esc(q.ctx)}" data-eli-ctx="${CTX}">${esc(q.ctx)}</p>` : ""}
  <p class="pxq-q" dir="ltr" data-eli data-eli-text="${esc(q.q)}" data-eli-ctx="${CTX}">${esc(q.q)}</p>`;
function drill(opt = {}, back = home) {
  let t = opt.t || "", com = !!opt.com, last = "", n = 0, ok = 0;
  const title = opt.weak ? "📕 اللي ما عرفتها" : opt.item ? "✍️ تمرّن عليها" : t ? `✍️ Short essay · Lab ${labNo(D, t)}` : "✍️ Short essay";
  view(`${bar(title)}<div class="pxd">
    ${opt.item || opt.weak ? "" : `<div class="chips stn-labs pk-chips">${[["", "الكل"], ...D.topics.map((x) => [x.k, `Lab ${x.lab || ""}`])].map(([k, nm]) => `<button class="chip ${k === t ? "on" : ""}" data-t="${esc(k)}">${esc(nm)}</button>`).join("")}</div>
    <label class="switch pxc-s"><input type="checkbox" data-com ${com ? "checked" : ""}><i></i><span>⭐ الشائع بس</span></label>`}
    <div class="pxd-s" aria-live="polite"></div><div class="pxd-b"></div></div>`, back);
  const box = $(".pxd-b", R);
  const next = () => {
    const L = pool({ t, item: opt.item, weak: opt.weak, com });
    if (!L.length) { box.innerHTML = `<div class="attn-ok">${opt.weak ? "خلصت كلها 👏 ماكو شي غلطت بيه هسة." : "ماكو أسئلة هنا."}</div>`; return; }
    const q = pick(L, prog(D.id), last); last = q.id;
    box.innerHTML = `${qCard(q, tagOf(D, q.it))}<textarea class="pxq-w" rows="3" dir="auto" placeholder="اكتب جوابك (اختياري)…"></textarea>
      <button class="btn primary block" data-rev>اكشف الجواب</button>
      <div class="pxq-a" hidden><span>Model answer</span><p dir="ltr" data-eli data-eli-wait data-eli-text="${esc(q.a)}" data-eli-ctx="${CTX}">${esc(q.a)}</p>${q.o ? `<p class="pxq-o">ℹ️ هذا الجواب مو مكتوب بالملزمة — تأكد منه</p>` : ""}${q.it.tr ? `<p class="pxq-tr" dir="ltr">⚠️ ${esc(q.it.tr)}</p>` : ""}</div>
      <div class="pxq-g" hidden><button class="btn sm" data-g="1">✅ عرفته</button><button class="btn sm" data-g="0.5">🟡 نص</button><button class="btn sm" data-g="0">❌ ما عرفته</button></div>
      <div class="row-actions tight pxq-f"><button class="btn sm ghost" data-lec>📖 الصورة بالملزمة</button><button class="btn sm ghost" data-skip>تخطّى ←</button></div></div>`;
    bindFig(box);
    $("[data-rev]", box).onclick = (e) => { e.target.hidden = true; $(".pxq-a", box).hidden = false; $(".pxq-g", box).hidden = false; $$("[data-eli-wait]", box).forEach((x) => x.removeAttribute("data-eli-wait")); };
    $$("[data-g]", box).forEach((x) => (x.onclick = () => { const g = +x.dataset.g; mark(D, q, g); n++; if (g >= 1) ok++; stat(); next(); }));
    $("[data-lec]", box).onclick = () => openLec(q.it);
    $("[data-skip]", box).onclick = next;
  };
  const stat = () => { $(".pxd-s", R).textContent = n ? `هالجلسة: ${ok} من ${n} عرفتها` : ""; };
  $$("[data-t]", R).forEach((x) => (x.onclick = () => { t = x.dataset.t; $$("[data-t]", R).forEach((y) => y.classList.toggle("on", y === x)); next(); }));
  const cc = $("[data-com]", R); if (cc) cc.onchange = (e) => { com = e.target.checked; next(); };
  next();
}

/* ---------- 🏛️ الامتحان التجريبي: 12 سؤال (8 Histo + 4 Hemato) بنص ساعة بالقاعة 3D ---------- */
const MOCK_MIN = 30, MK = (id) => `mucom50.pxm.${uid()}.${id}`;
// الشائع يطلع أكثر (الدكتورة: «أغلب الأسئلة من الـ commons»)، واللي إلها صورة/حالة (i) أكثر — الامتحان الحقيقي على صور وحالات
const wpick = (L, n) => { const out = [], A = L.slice(); while (out.length < n && A.length) { const w = A.map((x) => (x.s ? 3 : 1) * (x.i ? 3 : 1)), s = w.reduce((a, b) => a + b, 0); let r = Math.random() * s, i = 0; for (; i < A.length; i++) { r -= w[i]; if (r <= 0) break; } out.push(A.splice(Math.min(i, A.length - 1), 1)[0]); } return out; };
// بالامتحان بس الحالات اللي إلها سؤال بشكل الامتحان (Identify/Gross/Microscopic/Cause/سؤال إضافي) — «اكتب النقاط المهمة» يبقى للتمرين
const mockable = (D0, x) => qsOf(D0, x).some((q) => q.v !== "Key points");
export function buildMock(D0) {
  const H = D0.topics.filter((t) => t.h), by = (k) => D0.items.filter((x) => x.t === k && mockable(D0, x));
  let histo = H.flatMap((t) => wpick(by(t.k), 1));   // سؤال من كل ملزمة Histo
  histo = histo.concat(wpick(D0.items.filter((x) => isHisto(D0, x) && !histo.includes(x) && mockable(D0, x)), 8 - histo.length));
  const heme = D0.topics.filter((t) => !t.h).flatMap((t) => wpick(by(t.k), 2));
  const fill = 12 - histo.length - heme.length, rest = fill > 0 ? wpick(D0.items.filter((x) => !histo.includes(x) && !heme.includes(x) && mockable(D0, x)), fill) : [];
  return shuffle([...histo, ...heme, ...rest]).slice(0, 12).map((it) => {
    const Q = qsOf(D0, it), idq = Q.find((q) => q.v === "Identify");
    // ويا Identify: الفرع الثاني بصيغة بدون اسم (qa)، والإضافي اللي بيه الاسم ما ينختار؛ واللي جوابه مكتوب بوصف الصورة/الحالة نفسه ما ينسأل
    const others = shuffle(Q.filter((q) => q !== idq && (!idq || q.qa || !leaks(q, it)) && !shown(q, it, D0)));
    return { it: it.id, sub: (idq ? [idq, others[0]] : others.slice(0, 2)).filter(Boolean).map((q) => q.id), anon: !!idq };
  });
}
// الامتحان المحفوظ بالتلفون: at = وقت البدء (0 = بعده ما بدأ)، mode = real (مثل الحقيقي) أو free (على راحتي)، A = الأجوبة بمفتاح «سؤال:فرع»
function runOf(D0) { try { return JSON.parse(localStorage.getItem(MK(D0.id)) || "null"); } catch { return null; } }
function getRun(D0) {
  let run = runOf(D0);
  if (!run || run.done || !Array.isArray(run.Q) || (run.at && Date.now() - run.at > 3 * 3600e3)) run = { at: 0, Q: buildMock(D0), A: {}, done: false, mode: "real" };
  return run;
}
const qmap = (D0) => Object.fromEntries(D0.items.flatMap((it) => qsOf(D0, it)).map((q) => [q.id, q]));
async function mock(D0) {
  const run = getRun(D0), QQ = qmap(D0), save = () => { try { localStorage.setItem(MK(D0.id), JSON.stringify(run)); } catch {} };
  save();
  const slides = run.Q.map((x, i) => {
    const it = byId(D0, x.it) || {}, subs = x.sub.map((id) => QQ[id]).filter(Boolean);
    return { n: i + 1, histo: isHisto(D0, it), ctx: picQ(D0, it) ? "" : (subs.find((q) => q.ctx) || {}).ctx || it.i || "", img: hasImg(it) ? it.img : "", iw: it.w || 0, ih: it.h || 0,
      subs: subs.map((q, j) => ({ k: `${i}:${j}`, l: String.fromCharCode(97 + j), q: x.anon && q.qa ? q.qa : q.q })) };
  });
  try { (await import("./pxhall.js")).open({ title: D0.title || "Pathology practical", slides, run, save, onEnd: () => paper(D0, run), onList: () => paper(D0, run) }); }
  catch (e) { console.warn("pxhall", e); paper(D0, run); }
}
// 📄 الورقة (النسخة البسيطة بدون قاعة، والنتيجة بعد التسليم)
async function paper(D0, run) {
  if (!R || !R.isConnected) { await open(D0.id); if (!R || !R.isConnected || !D) return; }
  if (!run.at) run.at = Date.now();   // بدأ من الورقة: الوقت يبدي هسة
  const save = () => { try { localStorage.setItem(MK(D0.id), JSON.stringify(run)); } catch {} };
  save();
  const QQ = qmap(D0);
  view(`${bar("🏛️ امتحان تجريبي", `<span class="pxm-t" aria-live="off"></span>`)}<div class="pxm">
    <p class="muted small">12 سؤال: 8 Histo + 4 Hemato. اكتب جواب قصير لكل فرع، وبالأخير شوف الأجوبة النموذجية وقيّم نفسك أو خلّي «🤖 صحّحلي».</p>
    <ol class="pxm-l">${run.Q.map((x, i) => { const it = byId(D0, x.it); if (!it) return ""; const subs = x.sub.map((id) => QQ[id]).filter(Boolean);
      const ctx = picQ(D0, it) ? "" : (subs.find((q) => q.ctx) || {}).ctx || it.i || "";
      const qt = (q) => (x.anon && q.qa ? q.qa : q.q);
      return `<li class="pxm-q" data-i="${i}"><div class="pxq-h"><span class="pxv">Q${i + 1}</span><small dir="auto">${esc(topicOf(D0, it).n)} · ${isHisto(D0, it) ? "Histo" : "Hemato"}</small></div>
        ${it.img && imgOk(it.img) ? fig(it) : ""}${ctx ? `<p class="pxq-c" dir="ltr" data-eli data-eli-wait data-eli-text="${esc(ctx)}" data-eli-ctx="${CTX}">${esc(ctx)}</p>` : ""}
        ${subs.map((q, j) => `<div class="pxm-s" data-s="${i}:${j}"><p class="pxq-q" dir="ltr"><b>${String.fromCharCode(97 + j)})</b> ${esc(qt(q))}</p>
          <textarea rows="2" dir="auto" placeholder="جوابك…">${esc(run.A[`${i}:${j}`] || "")}</textarea></div>`).join("")}</li>`; }).join("")}</ol>
    <button class="btn primary block" data-end>سلّم الورقة</button><div class="pxm-r"></div></div>`, home);
  bindFig(R);
  const b = R;
  if (run.done) { $(".pxm-t", b).textContent = "✓"; return results(D0, run, QQ, b); }
  $$("textarea", b).forEach((ta) => (ta.oninput = () => { run.A[ta.closest("[data-s]").dataset.s] = ta.value; save(); }));
  const tEl = $(".pxm-t", b), endAt = run.at + MOCK_MIN * 6e4;
  const tick = () => { if (!b.isConnected || run.done || !tEl.isConnected) return clearInterval(T); const s = Math.max(0, Math.round((endAt - Date.now()) / 1000)); tEl.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; tEl.classList.toggle("low", s < 300); if (!s) end(true); };
  const T = setInterval(tick, 1000); tick();
  const end = (auto) => { if (run.done) return; run.done = true; save(); clearInterval(T); if (auto) toast("خلص الوقت ⏰ — انسلمت الورقة"); results(D0, run, QQ, b); };
  $("[data-end]", b).onclick = () => end(false);
}
function results(D0, run, QQ, b) {
  const de = $("[data-end]", b); if (de) de.remove(); $$("textarea", b).forEach((x) => (x.readOnly = true));
  $$("[data-eli-wait]", b).forEach((x) => x.removeAttribute("data-eli-wait"));   // انسلمت: 🧒 على الحالات يطلع
  const M = run.M || (run.M = {});
  $$(".pxm-s", b).forEach((el) => {
    const [i, j] = el.dataset.s.split(":").map(Number), q = QQ[run.Q[i].sub[j]]; if (!q) return;
    el.insertAdjacentHTML("beforeend", `<div class="pxq-a"><span>Model answer</span><p dir="ltr" data-eli data-eli-text="${esc(q.a)}" data-eli-ctx="${CTX}">${esc(q.a)}</p>${q.o ? `<p class="pxq-o">ℹ️ مو مكتوب بالملزمة</p>` : ""}</div>
      <div class="pxq-g"><button class="btn sm" data-m="1">✅ 1</button><button class="btn sm" data-m="0.5">🟡 ½</button><button class="btn sm" data-m="0">❌ 0</button><small class="pxm-why"></small></div>`);
    $$("[data-m]", el).forEach((x) => (x.onclick = () => { setM(el.dataset.s, +x.dataset.m, ""); }));
  });
  const setM = (k, m, why) => {
    M[k] = { m, why }; try { localStorage.setItem(MK(D0.id), JSON.stringify(run)); } catch {}
    const el = $(`.pxm-s[data-s="${k}"]`, b); if (el) { $$("[data-m]", el).forEach((x) => x.classList.toggle("on", +x.dataset.m === m)); $(".pxm-why", el).textContent = why || ""; }
    const [i, j] = k.split(":").map(Number), q = QQ[run.Q[i].sub[j]]; if (q) mark(D0, q, m);
    score();
  };
  const total = $$(".pxm-s", b).length;
  const score = () => {
    const v = Object.values(M), s = v.reduce((a, x) => a + x.m, 0);
    // 📊 نتيجة التجريبي للجاهزية والخطة (آخر 10)
    put(D0.id, (y) => { y.m = (y.m || []).filter((r) => r.at !== run.at); y.m.unshift({ at: run.at, sc: s, tot: total, n: v.length }); y.m = y.m.slice(0, 10); });
    $(".pxm-r", b).innerHTML = `<div class="pxm-sc"><b>${s} / ${total}</b><small>${v.length < total ? `قيّمت ${v.length} من ${total}` : s >= total * 0.75 ? "ممتاز 👏" : s >= total / 2 ? "زين — راجع اللي غلطت بيه" : "راجع المختبرات وارجع جرّب"}</small></div>
      <div class="row-actions tight"><button class="btn sm primary" data-ai>🤖 صحّحلي</button><button class="btn sm" data-again>🔁 امتحان جديد</button></div>`;
    $("[data-again]", b).onclick = () => { try { localStorage.removeItem(MK(D0.id)); } catch {} home(); mock(D0); };   // الخانة تحت، والقاعة فوكها
    $("[data-ai]", b).onclick = (e) => aiMark(D0, run, QQ, setM, e.target);
  };
  Object.entries(M).forEach(([k, x]) => setM(k, x.m, x.why)); score();
  $(".pxm-r", b).scrollIntoView({ behavior: "smooth", block: "center" });
}

/* ---------- 🤖 صحّحلي ---------- */
const GRADE_SYS = `You are a strict but fair examiner for a pathology practical short-essay exam (3rd-year medical students). Mark each item against the model answer from the department handout.
Each item is worth 1 mark: 1 = complete and correct, 0.5 = partly correct or missing key points, 0 = wrong, empty or irrelevant.
Judge meaning, not wording. Never credit anything the student did not write. Correct extra facts are not penalized but earn no extra marks.
For each item write "why" in Iraqi Arabic (medical terms in English, max 25 words): what was right and exactly what is missing or wrong.
Reply with JSON only: {"<id>": {"m": <mark>, "why": "<reason>"}, ...} — include every id.`;
const QDAY = 10;
const quota = () => { const d = new Date().toDateString(); let q = {}; try { q = JSON.parse(localStorage.getItem("mucom50.px.aiq") || "{}"); } catch {} if (q.d !== d) q = { d, n: 0 };
  return { left: QDAY - q.n, use: () => { q.n++; try { localStorage.setItem("mucom50.px.aiq", JSON.stringify(q)); } catch {} } }; };
async function aiMark(D0, run, QQ, setM, btn) {
  const items = []; run.Q.forEach((x, i) => x.sub.forEach((id, j) => { const q = QQ[id], ans = String(run.A[`${i}:${j}`] || "").trim(); if (q) items.push({ id: `${i}:${j}`, q, ans }); }));
  const blank = items.filter((x) => !x.ans); blank.forEach((x) => setM(x.id, 0, "ما كتبت جواب"));
  const L = items.filter((x) => x.ans); if (!L.length) return toast("ما كتبت ولا جواب");
  const Q = quota(); if (Q.left <= 0) return toast(`خلص حد التصحيح اليوم (${QDAY}) — قيّم نفسك بالأزرار`);
  const ai = await import("./ai.js");
  if (ai.aiOff && ai.aiOff()) return toast("⏸️ الذكاء الاصطناعي موقوف مؤقتاً — قيّم نفسك بالأزرار");
  if (!(await ai.aiReady().catch(() => false))) return toast("الذكاء الاصطناعي مو مفعّل");
  btn.disabled = true; const t0 = btn.textContent; btn.textContent = "⏳ دا يصحّح…";
  try {
    const text = `${D0.title || "Pathology practical"} — grade these items:\n` + JSON.stringify(L.map((x) => ({ id: x.id, type: x.q.v, max: 1, context: x.q.ctx || "", question: x.q.q, model_answer: x.q.a, student_answer: x.ans.slice(0, 1200) })), null, 1);
    const raw = await ai.geminiRaw([{ role: "user", parts: [{ text }] }], GRADE_SYS, { json: true, max: 3000, think: 512, onWait: (s) => { btn.textContent = `⏳ دورك… ${s ? Math.ceil(s) + " ث" : ""}`; } });
    let j = null; const s = String(raw).replace(/^```(?:json)?\s*|\s*```$/g, "");
    try { j = JSON.parse(s); } catch { const mm = s.match(/\{[\s\S]*\}/); try { j = mm ? JSON.parse(mm[0]) : null; } catch {} }
    if (!j || typeof j !== "object") throw new Error("bad-json");
    Q.use(); let n = 0;
    for (const x of L) { const r = j[x.id]; if (!r || r.m == null) continue; const mv = parseFloat(String(r.m).replace("½", "0.5")); if (!Number.isFinite(mv)) continue;
      const m = [0, 0.5, 1].reduce((a, b) => (Math.abs(b - mv) < Math.abs(a - mv) ? b : a), 0); setM(x.id, m, String(r.why || "").slice(0, 220)); n++; }
    toast(n ? "انصحّحت ✓ (تصحيح ذكاء اصطناعي — راجع الأجوبة النموذجية)" : "ما رجع تصحيح — قيّم نفسك بالأزرار");
  } catch (e) { console.warn(e); toast("تعذر التصحيح هسة — قيّم نفسك بالأزرار", "err"); }
  finally { btn.disabled = false; btn.textContent = t0; }
}

/* ---------- 🏠 بطاقة «مهم هسة» (لحد 2 الظهر من يوم الامتحان) ---------- */
export async function activeExam() {
  const [T, ES] = await Promise.all([import("./timetable.js"), import("./examscope.js")]);
  const [L, sc] = await Promise.all([T.examsFor().catch(() => []), ES.getScopes().catch(() => ({}))]);
  const now = Date.now();
  return L.filter((x) => x.endAt > now && x.at - now < 14 * DAY)   // endAt = 2 الظهر من يوم الامتحان (م11)
    .map((x) => ({ x, px: (sc[ES.examKey(x)] || {}).px })).find((y) => y.px) || null;
}
const peek = (id) => { const k = `${id}|${pv("pxv")}`; return MEM.get(k) || null; };
export async function homeCard(el) {
  if (!el || !S.user || S.guest) return;
  try {
    const a = await activeExam(); if (!a || !el.isConnected) return;
    const d0 = peek(a.px) || (await load(a.px).catch(() => null)), x = a.x, cd = cdOf(x);
    const y = d0 ? st(d0.id) : null, P = d0 ? prog(d0.id) : {}, r = d0 ? ready(d0, y, P) : null, nx = d0 ? nextOf(d0, y, P, x) : null, run = d0 ? runOf(d0) : null, rs = !!(run && run.at && !run.done);
    el.innerHTML = `<article class="px-card pk-card" id="pk-card" tabindex="0" role="button">
      <div class="px-c-top"><span class="px-badge">🔬 امتحان الأمراض العملي</span>${cd ? `<span class="px-cd ${cd.c}">${cd.t}</span>` : ""}</div>
      <h3>خانة الامتحان <span>الأمراض العملي</span></h3>
      <div class="px-c-when">📅 <b>${whenTxt(x)}</b><small>بالقاعات · 12 Short essay (8 Histo + 4 Hemato) على الداتا شو</small></div>
      ${r ? `<div class="px-prog"><div class="px-pbar"><i style="width:${r.pct}%"></i></div><b>جاهزيتك <bdi dir="ltr">${r.pct}%</bdi></b></div>
        <div class="pk-cl">${r.L.map((s) => `<i title="Lab ${s.lab}" class="${s.m >= MASTER ? "ok" : s.m > 0.05 ? "on" : ""}"><u style="height:${Math.max(8, Math.round(s.m * 100))}%"></u><b>${s.lab}</b></i>`).join("")}</div>` : ""}
      ${nx ? `<p class="px-c-next">الخطوة الجاية: <b>${esc(nx.t)}</b></p>` : ""}
      <div class="px-c-act"><button class="btn primary" type="button">${rs ? "كمّل الامتحان التجريبي ←" : r && r.pct ? "كمّل التحضير ←" : "افتح خانة الامتحان ←"}</button></div></article>`;
    const go = () => open(a.px, rs || (nx && r && r.pct) ? nx.go : "");
    $("#pk-card", el).onclick = go;
    $("#pk-card", el).onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
    dispatchEvent(new Event("nowstrip"));
  } catch (e) { console.warn("px card", e); }
}
