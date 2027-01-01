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
//   • 📜 «أسئلة السنوات» (حسن 16/12): past[] = أسئلة امتحانات سابقة وملفات الطلاب بنفس نمط الامتحان (صورة + فروع A/B) — السؤال وجواب الملف حرفياً،
//     واللي ما بيه جواب من الملزمة، ووين يختلف «بملزمتكم» (م16). تمرين وحدة وحدة · اقرأها كلها · الأوراق الكاملة بالقاعة. «🔁 إجت ×N» على الحالة (it._h) وتطلع أكثر بالتجريبي.
//   • «🤖 صحّحلي» يمر من ai.js (م9) بحد باليوم، وما يوصله غير السؤال والجواب النموذجي وجواب الطالب (م3).
import { S, vcached, vcAny, pv, isStaff } from "./state.js";
import { $, $$, esc, toast } from "./ui.js";
import { overlay, back as ovBack } from "./overlay.js";
import { isOff } from "./net.js";
import * as MB from "./mistakes.js";
import * as SPK from "./speak.js";
import * as TRL from "./trl.js";   // 🌐 «ترجملي» جنب 🧒 (أصغر تجربة: الخانة بس — حسن 23/12)
import * as ZB from "./zbda.js";   // 🧈 «الزبدة» بصف 🧒 + صفحة لكل قسم (أصغر تجربة: الأدوية — حسن 23/12)
import * as FS from "./fullscreen.js";   // ⛶ «الشاشة الكاملة» (أصغر تجربة: أماكن القراءة)
import * as NP from "./notepad.js";
import * as PT from "./pointx.js";   // 🎯 «أشّر واشرح» بصف 🧒 (أصغر تجربة: الخانة — حسن 26/12)   // ✏️ «ورقة الملاحظات» من «دفتري» (أصغر تجربة: الخانة ووضع الدراسة)   // 🔊 «اقرالي» جنب 🧒 (أصغر تجربة: الخانة بس)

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
  if (d) { d._id = new Map(d.items.map((x) => [x.id, x])); d.topics = d.topics.slice().sort((a, b) => (a.lab || 99) - (b.lab || 99));
    const H = new Map(); PAST(d).forEach((q) => (q.it || []).forEach((id) => H.set(id, (H.get(id) || 0) + 1))); d.items.forEach((x) => { x._h = H.get(x.id) || 0; });   // 🔁 كم سؤال سابق ينطي الحالة
    MEM.set(k, d); }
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
// 📚 المادة النظرية (D.kind = "mcq" — حسن 22/12: «دخّلها وضع الامتحان: Pharmacology نصف السنة»): نفس الخانة والتبويبات والألوان، والفرق كله من المحتوى —
//   الأقسام بأسمائها (LT) بدل «Lab N» · البطاقة بحقول المادة (D.fld: نص أو قائمة) · السياق D.ctx · دفتر الأغلاط D.skm · الجاهزية بوزن البلو برنت (t.w)
//   · الخطة بأيامها (D.plan) · القسم اللي بعده ما نزل = «🕓 ينزل قبل يومه» · وكلمة «مختبر» بنصوص الخانة تصير «قسم» وحدها (TWX بـ view) — فالمحتوى النظري ما بيه «مختبر».
const TH = (d = D) => !!(d && d.kind === "mcq");
const LT = (t, d = D) => (TH(d) ? (t && (t.sn || t.name || t.n)) || "" : `Lab ${(t && t.lab) || ""}`);
const LK = (k, d = D) => LT(tOf(d, k) || { n: k }, d);
const CX = () => (D && D.ctx) || CTX;
const SK = () => (D && D.skm) || SKM;
const FL = () => (D && Array.isArray(D.fld) && D.fld.length ? D.fld : FLD);
const tx = (v) => (Array.isArray(v) ? v.join("; ") : String(v == null ? "" : v));
/* 🧾 ترتيب النص بالعرض بس (الكلمات نفسها ما تتغير — م16؛ و🧒 ياخذ النص الأصلي):
   • سلسلة أسهم (3 خطوات أو أكثر) ← كل خطوة بسطر · • «1. … 2. …» داخل سطر ← قائمة مرقّمة · • المدى «7–10» ما ينكسر بين سطرين */
const NW = (h) => h.replace(/\d+(?:\.\d+)?\s?[–-]\s?\d+(?:\.\d+)?|\b[A-Za-z0-9]{1,6}-[A-Za-z0-9]{1,6}\b/g, (m) => `<span class="pk-nw">${m}</span>`);   // المدى «7–10» وكلمات مثل LDL-C ما تنكسر بين سطرين (مرة وحدة، بلا تداخل)
const chain1 = (s) => { const P = String(s).split(/\s→\s/); return P.length >= 3 ? `<span class="pk-ch">${P.map((x) => `<span>${NW(esc(x))}</span>`).join("")}</span>` : NW(esc(s)); };
// «Ligand → binding opens · Voltage → change opens» = شغلتين جنب بعض، مو سلسلة وحدة: كل وحدة بسطرها
const chain = (s) => { const S = String(s).split(/\s·\s/); return S.length > 1 && S.some((x) => /\s→\s/.test(x)) ? `<span class="pk-sg">${S.map((x) => `<span>${chain1(x)}</span>`).join("")}</span>` : chain1(s); };
const rich = (s) => {
  s = String(s == null ? "" : s); const m = s.match(/^(.*?)(?:^|\s)1\.\s(.+)$/s);
  if (!m || !/\s2\.\s/.test(m[2])) return chain(s);
  const it = ("1. " + m[2]).split(/\s(?=\d{1,2}\.\s)/).map((x) => x.replace(/^\d{1,2}\.\s/, ""));
  return `${m[1].trim() ? chain(m[1].trim()) : ""}<ol class="pk-en">${it.map((x) => `<li>${chain(x)}</li>`).join("")}</ol>`;
};
// 🔤 جملة عربية بيها إنگليزي/أرقام: كل مقطع لاتيني يتعزل LTR حتى ما يتداخل الترتيب (مثل «37.5–37.7» ما تنقلب)
const AR = (s) => String(s == null ? "" : s).split(/([\u0600-\u06FF][\u0600-\u06FF\s،؛؟ـ]*[\u0600-\u06FF]|[\u0600-\u06FF])/).map((x, i) => {
  if (i % 2) return esc(x);
  const m = x.match(/^([\s—–·:«»),،]*)(.*?)([\s—–·:«»(،]*)$/s);
  if (!m || !/[A-Za-z0-9]/.test(m[2])) return esc(x);
  let [, p, c, q] = m; const n = (z, ch) => z.split(ch).length - 1;   // «…» يبقى سوا داخل نفس العزل حتى ما ينقلب
  if (n(c, "«") > n(c, "»") && q.includes("»")) { const k = q.indexOf("»") + 1; c += q.slice(0, k); q = q.slice(k); }
  if (n(c, "»") > n(c, "«") && p.includes("«")) { const k = p.lastIndexOf("«"); c = p.slice(k) + c; p = p.slice(0, k); }
  return `${esc(p)}<bdi dir="ltr">${esc(c)}</bdi>${esc(q)}`;
}).join("");
const fB = (v, c = "") => (Array.isArray(v) ? `<ul dir="ltr" class="pk-ul ${c}">${v.map((x) => `<li>${rich(x)}</li>`).join("")}</ul>` : ((h) => (h.includes("<ol") ? `<div dir="ltr" class="pk-p${c ? ` ${c}` : ""}">${h}</div>` : `<p dir="ltr"${c ? ` class="${c}"` : ""}>${h}</p>`))(rich(v)));
const IN = (n) => pl(n, TH() ? "بطاقة" : "حالة");
const TWX = (h) => h.replace(/المختبرات/g, "الأقسام").replace(/مختبرات/g, "أقسام").replace(/المختبر/g, "القسم").replace(/مختبر/g, "قسم");
const SPW = () => (TH() ? "شنو هذا؟" : "صور");
const soon = (k) => TH() && !D.items.some((x) => x.t === k);   // قسم بعده ما نزل (ينزل قبل يومه)
const soonD = (k) => { const p = planD().find((x) => (x[1] || []).includes(k)); if (!p) return ""; const d = new Date(`${p[0]}T12:00:00`); return `${DAYS[d.getDay()]} ${dm(d)}`; };
const soonS = (k) => { const p = planD().find((x) => (x[1] || []).includes(k)); return p && day0(new Date(`${p[0]}T12:00:00`).getTime()) <= day0(Date.now()) ? "ينزل اليوم" : `ينزل قبل يومه${soonD(k) ? ` · ${soonD(k)}` : ""}`; };
const soonT = (k) => `🕓 ${LK(k)} ${soonS(k)}`;
const MOK = () => !TH() || !!(D.mcq && D.mcq.length);   // التجريبي: النظري ينزل ويا أسئلة MCQ
const EXN = () => (D.exam || {}).n || 80;
const hasCom = () => PAST(D).length > 0 || D.items.some((it) => it.s || it._h);

// كل أسئلة الحالة بأفعال الامتحان
function qsOf(D, it) {
  if (TH(D)) return [];   // النظري: MCQ مو Short essay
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
const Z0 = () => ({ rv: {}, cr: {}, sk: {}, u: {}, sp: {}, fc: {}, pq: {}, m: [], plan: null, info: 0, imp: 0, cmp: 0, wAt: 0, pqAt: 0, zb: 0 });
function st(id) { try { const v = JSON.parse(localStorage.getItem(SKY(id)) || "{}"); return { ...Z0(), ...(v && typeof v === "object" ? v : {}) }; } catch { return Z0(); } }
function put(id, f) { const x = st(id); f(x); try { localStorage.setItem(SKY(id), JSON.stringify(x)); } catch {} return x; }
const tagOf = (D, it) => { const t = topicOf(D, it); return TH(D) ? t.n : `${LT(t)} · ${t.n}`.trim(); };
function mark(D, q, g) {
  const P = prog(D.id); P[q.id] = { g, at: Date.now() }; setProg(D.id, P);
  const mid = "px:" + D.id + ":" + q.id;
  if (g >= 1) MB.right(mid);
  else MB.add({ id: mid, src: "px", sk: SK(), tag: tagOf(D, q.it), q: `${q.ctx ? q.ctx + "\n" : ""}[${q.v}] ${q.q}`, a: q.a, x: q.it.n });
}
// Spot / البطاقات: آخر تقييم + كم مرة انشاف
function gradeItem(D, it, ok, kind = "sp") {
  put(D.id, (y) => { const o = y[kind][it.id] || { n: 0 }; y[kind][it.id] = { g: ok ? 1 : 0, at: Date.now(), n: (o.n || 0) + 1 }; });
  const mid = `px${kind}:${D.id}:${it.id}`;
  if (ok) MB.right(mid);
  else {
    const sp = kind === "sp", im = sp && hasImg(it);
    MB.add({ id: mid, src: "px", sk: SK(), tag: tagOf(D, it), q: sp ? (im && picQ(D, it) || !it.i ? askOf(it) : `${it.i.trim()}${/[.!?)]$/.test(it.i.trim()) ? "" : "."} ${askOf(it)}`) : TH(D) ? `${it.n} — ${FL().filter(([f]) => it[f]).map(([, l]) => l).join(" · ")}?` : `${it.n} — Gross · Microscopic · Cause?`, a: sp ? it.n : (TH(D) ? FL().map(([f]) => tx(it[f] || "")) : [it.g, it.m, it.c]).filter(Boolean).join(" · ").slice(0, 600), x: it.tr || "", ...(im ? { img: it.img } : {}) });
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
  return { k, lab: t.lab || 0, name: t.n || k, sn: t.sn, n: I.length, nu, ns: S1.length, ks, ne: E.length, ke, rv, m: v / w };
}
// الجاهزية = المختبرات (حسب حجمها) 85% + أحسن تجريبي من آخر 3 بـ 15%
function ready(D, x, P) {
  const L = D.topics.map((t) => labStat(D, t.k, x, P)), W = (s) => (TH(D) ? +(tOf(D, s.k) || {}).w || 0 : s.n), tot = L.reduce((a, s) => a + W(s), 0);   // النظري: بوزن البلو برنت (t.w = أسئلته)
  const lab = tot ? L.reduce((a, s) => a + s.m * W(s), 0) / tot : 0;
  const best = Math.max(0, ...(x.m || []).slice(0, 3).map((r) => (r.tot ? r.sc / r.tot : 0)));
  return { pct: Math.round((lab * 0.85 + best * 0.15) * 100), L };
}
const wrongOf = (D, x, P) => Object.values(x.sp).filter((s) => s && s.g === 0).length + Object.keys(P).filter((k) => P[k].g < 1).length;
// 🗓️ الخطة: من اليوم لحد اليوم اللي قبل الامتحان — آخر يوم مراجعة وتجريبي، والمختبرات اللي بعدك ما متقنها تتوزّع قبله حسب حجمها.
//   تنحسب أول مرة تفتح باليوم وتنحفظ (خطة اليوم ما تتغيّر وانت تخلصها)، وباچر تتعدّل وحدها على اللي باقي.
function planOf(D, ex, now = Date.now()) {
  if (!ex) return null;
  if (now >= ex.endAt) return { over: true };
  if (TH(D) && planD().length) return planTh(D, ex, now);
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
// 🗓️ النظري: أيام الخطة من المحتوى (D.plan = [[YYYY-MM-DD, [أقسام]]]) — قسم يومه فات وما انتقن ينضاف لليوم، وقبل بداية الخطة = أقسام أول يوم («ابدي من هسة»)،
//   والأيام الفاضية لحد الامتحان مراجعة
// 🗓️ «شلون تريد تدرس؟» (حسن 22/12: «نخلي الطالب هو يحدد… خيار هو يرتب دراسته وخيار على نظام د. محمد وخيار نظام المنصة» — م26 وافق):
//   D.plans = {<مفتاح>: {n, s, d[[يوم، [أقسام]، علامة؟]]}} + «أرتّب بنفسي» (st.my = {قسم: يوم}) — الاختيار st.pc بالتلفون، والأقسام تمشي على ترتيب جدوله (orderTopics)
const planD = () => {
  if (!D) return [];
  const y = TH() && D.plans ? st(D.id) : {}, pc = y.pc || "";
  if (pc === "me") { const by = {}; Object.entries(y.my || {}).forEach(([k, d]) => { if (tOf(D, k) && /^\d{4}-\d\d-\d\d$/.test(d)) (by[d] = by[d] || []).push(k); }); return Object.keys(by).sort().map((d) => [d, by[d]]); }
  return (pc && D.plans[pc] && D.plans[pc].d) || D.plan || [];
};
function orderTopics() {
  if (!TH() || !D.plans) return;
  const first = new Map(), base = D._ord || (D._ord = D.topics.map((t) => t.k));
  planD().forEach(([, ks], i) => (ks || []).forEach((k) => { if (!first.has(k)) first.set(k, i); }));
  D.topics.sort((a, b) => (first.has(a.k) ? first.get(a.k) : 99) - (first.has(b.k) ? first.get(b.k) : 99) || base.indexOf(a.k) - base.indexOf(b.k));
  D.topics.forEach((t, i) => { t.lab = i + 1; });
}
const planName = () => { const pc = TH() && D.plans ? st(D.id).pc : ""; return pc === "me" ? "خطتي أني" : pc && D.plans[pc] ? D.plans[pc].n : ""; };
const pnoteOf = () => { const pc = TH() && D.plans ? st(D.id).pc : ""; return pc === "me" ? "خطتك أنت — الأيام الفاضية مراجعة" : pc && D.plans[pc] ? `حسب ${D.plans[pc].n} — ${D.plans[pc].s || ""}` : D.pnote || ""; };
function planTh(D, ex, now) {
  const t0 = day0(now), e0 = day0(ex.at), n = Math.max(0, Math.round((e0 - t0) / DAY)), y = st(D.id), P = prog(D.id);
  const PD = planD(), dk = (d) => day0(new Date(`${d}T12:00:00`).getTime());
  const PL = new Map(PD.map(([d, ks]) => [dk(d), (ks || []).filter((k) => tOf(D, k))])), FL0 = new Map(PD.map(([d, , f]) => [dk(d), f || ""]));
  const ok = (k) => labStat(D, k, y, P).m >= MASTER, first = Math.min(...PL.keys());
  const carry = [...PL].filter(([t]) => t < t0).flatMap(([, ks]) => ks).filter((k) => !ok(k) && D.items.some((it) => it.t === k));
  const spare = [...FL0].find(([t, f]) => f === "spare" && t >= t0);   // د. محمد شاكر: اللي ما خلصته يروح ليوم الاحتياط، مو لليوم الجاي
  const b = new Date(t0), dt = (i) => new Date(b.getFullYear(), b.getMonth(), b.getDate() + i).getTime(), days = [];
  for (let i = 0; i < n; i++) {
    const t = dt(i), pre = i === 0 && t < first; let ks = PL.get(t) || (pre ? PL.get(first) : null) || [];
    if (carry.length && (spare ? t === spare[0] : i === 0)) ks = [...new Set([...carry, ...ks])];
    days.push({ t, kind: ks.length ? "learn" : "review", labs: ks, both: false, pre, f: FL0.get(t) || "" });
  }
  days.push({ t: e0, kind: "exam", labs: [] });
  return { days, left: D.topics.map((t) => t.k).filter((k) => !ok(k)), n };
}
// شغلة المختبر الجاية: اقرأه ← صوره ← Short essay ← البطاقات
function labTask(D, k, x, P) {
  if (soon(k)) return null;   // النظري: القسم بعده ما نزل
  const s = labStat(D, k, x, P), L = `${LT(s)}`;
  if (!s.rv) return { t: TH() ? `📖 اقرأ ${L}` : `📖 اقرأ ${L}: ${s.name}`, go: `learn:${k}` };
  if (s.ns && s.ks / s.ns < 0.7) return { t: TH() ? `🎯 شنو هذا؟ — ${L}` : `🔬 اختبر نفسك بصور ${L}`, go: `spot:${k}` };
  if (s.ne && s.ke / s.ne < 0.6) return { t: `✍️ Short essay ${L}`, go: `essay:${k}` };
  { const M0 = mqOf(k); if (M0.length && mqDone(M0) < M0.length * 0.6) return { t: `✍️ MCQ ${L}: أسئلة السنوات`, go: `mcq:${k}` }; }
  const Q = PAST(D).filter((q) => q.t === k); if (Q.length && Q.filter((q) => (x.pq || {})[q.id]).length < Q.length * 0.6) return { t: `⭐ Commons ${L}: أسئلة السنوات`, go: `com:${k}` };
  if (s.nu < s.n * 0.7) return { t: `🃏 بطاقات ${L}`, go: `cards:${k}` };
  return null;
}
function reviewTasks(D, x, P, t) {
  const w = wrongOf(D, x, P), nc = D.items.filter((i) => i.s).length;
  return [
    { t: TH(D) ? "🏛️ امتحان تجريبي كامل" : "🏛️ امتحان تجريبي كامل بالقاعة", s: TH(D) ? `${EXN()} MCQ بتوزيع البلو برنت ووقت الامتحان` : "12 سؤال على الداتا شو بنص ساعة — إذا تلحق سوّي اثنين", ok: (x.m || []).some((m) => day0(m.at) === t), go: "mock" },
    { t: "🧈 زبدة الأقسام", s: "أهم الأسطر من كل قسم — الأول اللي إجا بأسئلة السنوات", ok: day0(x.zb || 0) === t, go: "zb" },
    { t: "🎯 المرشحات", s: "أقوى النقاط حسب أسئلة السنوات — كل وحدة بسببها", ok: day0(x.anc || 0) === t, go: "anc" },
    { t: "⭐ Commons", s: `${PAST(D).length ? `${pl(PAST(D).length, "سؤال")} سنوات + ` : ""}${IN(nc)} شائعة`, ok: day0(Math.max(x.pqAt || 0, x.imp || 0)) === t, go: "com" },
    { t: "⚖️ قارن وميّز", s: "الجداول و«هاي لو هاي؟» على الأشياء المتشابهة", ok: day0(x.cmp || 0) === t, go: "cmp" },
    { t: "🔁 اللي ما عرفتها", s: w ? `${pl(w, "سؤال")} ترجعلها` : "ماكو شي — كل اللي جربته عرفته 👌", ok: !w || day0(x.wAt || 0) === t, go: "wrong" },
  ].filter((q) => (q.go !== "mock" || MOK()) && (q.go !== "com" || hasCom()) && (q.go !== "zb" || ZB.on(D)) && (q.go !== "anc" || !!(TH(D) && D.an && Array.isArray(D.an.C) && D.an.C.length)));
}
function nextOf(D, x, P, ex, now = Date.now()) {
  const run = runOf(D); if (run && run.at && !run.done) return { t: "⏸️ كمّل امتحانك التجريبي — وقته يمشي", go: "mock" };
  if (!x.info) return { t: TH(D) ? "📋 اقرأ شكل الامتحان والبلو برنت" : "📋 اقرأ شكل الامتحان وشلون تجاوب", go: "info:fmt" };
  const Pl = planOf(D, ex, now);
  if (Pl && !Pl.over) {
    const dd = Pl.days[0];
    if (dd.kind === "exam") return ZB.on(D) ? { t: "🧈 زبدة الأقسام — مراجعة خفيفة", go: "zb" } : hasCom() ? { t: "⭐ Commons — مراجعة خفيفة", go: "com" } : { t: "🔁 أغلاطك — مراجعة خفيفة", go: "wrong" };
    if (dd.kind === "learn") for (const k of dd.labs) { const t = labTask(D, k, x, P); if (t) return t; }
    const rv = reviewTasks(D, x, P, dd.t).find((t) => !t.ok); if (rv && (dd.kind === "review" || dd.both)) return rv;
    const nx = Pl.days.find((q, i) => i > 0 && q.kind === "learn");
    if (nx) for (const k of nx.labs) { const t = labTask(D, k, x, P); if (t) return { ...t, t: `${t.t} (تقدّم من خطة باچر)` }; }
  }
  const s = ready(D, x, P).L.find((q) => q.m < MASTER && !soon(q.k));
  if (s) return labTask(D, s.k, x, P) || { t: `ادرس ${LT(s)}`, go: `lab:${s.k}` };
  return MOK() ? { t: TH(D) ? "🏛️ امتحان تجريبي كامل" : "🏛️ امتحان تجريبي بالقاعة", go: "mock" } : { t: "🔁 راجع أغلاطك", go: "wrong" };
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
// كل جزء (اليوم والتاريخ · الساعة · المجموعة) قطعة وحدة: السطر ينكسر عند « · » بس، مو بنص الجزء
const whenTxt = (x) => (x ? [`${DAYS[new Date(x.at).getDay()]} <bdi dir="ltr">${dm(x.at)}</bdi>`, ...(x.my && x.my.t ? String(x.my.t).split(" · ").map(esc) : [])].map((t) => `<span class="pa-wp">${t}</span>`).join(`<span class="pa-sep"> · </span>`) : "");

/* ---------- 📱 الخانة = تطبيق كامل الشاشة (حسن 16/12: «اريدها فدشي جديد كليا… فقط التصميم + من ادوس على شي… اريد تملأ الشاشة») ----------
   طبقة وحدة فوك المنصة (#pxapp) بأربع تبويبات تحت: الرئيسية · ادرس · اختبر · امتحن، وتصميم تحريري (اختيار حسن).
   كلشي ينفتح صفحة كاملة بمكانه — ولا ورقة منبثقة: «دفتر أغلاطي» يترسم جوّا الخانة (MB.render)، والملزمة تنفتح بـ«دفتري» مباشرة.
   زر الرجوع بالتلفون (overlay.js) يرجع صفحة وحدة ← جذر التبويب ← «الرئيسية» ← يسد الخانة.
   الجلسات (Spot، البطاقات، Short essay، «هاي لو هاي؟»، الورقة) تشيل التبويبات وتاخذ الشاشة كلها (focus). */
let D = null, R = null, EX = null, VN = 0, TM = null, APP = null, OV = null, CLOSING = false, TAB = "home", CUR = null, STK = [], FWD = false;
const SCR = {}, OLD = { drill: "essay", weak: "wrong", labs: "study", past: "com" };   // روابط قديمة (بطاقة الرئيسية القديمة، «شنو الجديد»)
const TABS = [["home", "الرئيسية"], ["study", "ادرس"], ["test", "اختبر"], ["exam", "امتحن"]];
const TABOF = { lab: "study", learn: "study", cmp: "study", hand: "study", find: "study", zb: "study", zi: "study", anat: "study", anx: "study", anl: "study", anc: "study", ikh: "study", ikl: "study", nt: "study", nts: "study", nthy: "study", hub: "study", tk: "test", wrong: "test", book: "test", more: "test", plan: "exam", info: "exam" };   // Commons وصفحاتها تنفتح من أكثر من تبويب: التبويب يبقى نفسه
const two = (n) => String(n || 0).padStart(2, "0");
const EMO = /^(?:[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}]️?‍?)+\s*/u;
const plain = (t) => String(t || "").replace(EMO, "");
function shell() {
  if (APP && APP.isConnected) return;
  APP = document.createElement("div"); APP.id = "pxapp"; APP.className = "pxapp"; SPK.init(); TRL.init(); ZB.use({ fl: FL, rich }); if (!TRL.extra.length) TRL.extra.push((row) => { const ar = row.parentElement; if (D && ar && ar.matches("article.pk-it[data-id]")) ZB.addTo(row, D, byId(D, ar.dataset.id)); }); if (!TRL.extra.includes(PT.addTo)) TRL.extra.push(PT.addTo);
  APP.setAttribute("role", "dialog"); APP.setAttribute("aria-modal", "true"); APP.setAttribute("aria-label", "خانة امتحان الأمراض العملي");
  APP.innerHTML = `<main class="stn pxk pa-main" id="pxk"></main>
    <nav class="pa-tabs" aria-label="أقسام الخانة">${TABS.map(([k, t]) => `<button type="button" data-pt="${k}">${I[k]}<span>${t}</span></button>`).join("")}</nav>`;
  document.body.appendChild(APP); figWatch(APP); document.body.classList.add("pxapp-on", "locked"); document.documentElement.classList.add("locked");
  R = $("#pxk", APP);
  R.addEventListener("click", (e) => { const a = e.target.closest(".px-hide .px-ans"); if (a) a.classList.toggle("px-show"); const xb = e.target.closest("[data-xf]"); if (xb && D) { const f = (D.xf || []).find((x) => x.id === xb.dataset.xf); if (f) openXF(f, +xb.dataset.pg || 0); } const zg = e.target.closest(".zb-go, .zb-x"); if (zg && D) { const ar = zg.closest("[data-id]"); if (ar) ZB.toggle(zg, D, byId(D, ar.dataset.id)); } if (e.target.closest(".pa-x")) closeApp(); const pvb = e.target.closest(".pk-pgb"); if (pvb && D) pagePv(pvb); const pvo = e.target.closest("[data-pvo]"); if (pvo && pvo._open) pvo._open(); if (e.target.closest(".pk-yt")) toast("▶️ يوتيوب — إذا يختلف ويا الملزمة، الملزمة أصح"); if (e.target.closest(".pa-sr")) { const c = CUR || {}, L = LASTG; findView(c.root ? () => tabGo(c.root) : L ? () => goTo(L[0], L[1]) : home); } if (e.target.closest(".pa-np")) pad(); if (e.target.closest(".pa-fs")) FS.toggle(APP, { pen: pad }); });   // «خبّي الأجوبة»: تضغط الجواب يبين
  R.addEventListener("scroll", () => { if (APP) APP.classList.toggle("scrolled", R.scrollTop > 6); }, { passive: true });
  $$("[data-pt]", APP).forEach((b) => (b.onclick = () => tabGo(b.dataset.pt, true)));
  OV = onBack; overlay(OV);
  requestAnimationFrame(() => requestAnimationFrame(() => { if (APP) APP.classList.add("on"); }));
}
// زر الرجوع (التلفون أو المتصفح): الصورة المكبّرة ← صفحة وحدة لورا ← «الرئيسية» ← يسد الخانة
function onBack() {
  OV = null;
  if (!APP) return;
  if (CLOSING) return teardown();
  const z = document.querySelector(".img-zoom"); if (z) { z.remove(); return reg(); }
  if (CUR && CUR.back) { const b = CUR.back; reg(); return b(); }
  if (TAB !== "home") { reg(); return tabGo("home"); }
  teardown();
}
function reg() { OV = onBack; overlay(OV); }
function closeApp() { if (!APP) return; if (OV) { CLOSING = true; ovBack(OV); } else teardown(); }
export function close() { closeApp(); }
function teardown() {
  CLOSING = false; OV = null; stopT(); VN++; CUR = null; STK = []; SPK.stop(); NP.hide(); PT.stop(); figStop();
  const a = APP; APP = null; R = null;
  document.body.classList.remove("pxapp-on");
  if (!document.querySelector("#sheet-root.open")) { document.body.classList.remove("locked"); if (!document.body.classList.contains("study-on")) document.documentElement.classList.remove("locked"); }
  if (a) { a.classList.remove("on"); setTimeout(() => a.remove(), 260); }
  setTimeout(() => dispatchEvent(new Event("navchange")), 0);
}
let NPW = false;   // ✏️ انداست والمحتوى بعده يحمّل ← الورقة تنفتح أول ما يوصل (23/12: چانت الدوسة تضيع)
const pad = () => (D ? NP.toggle({ id: "px." + D.id, title: D.title || "وضع الامتحان" }) : (NPW = true));
export async function open(id = "path1", to = "") {
  const fresh = !APP;
  shell();
  if (fresh || !D || D.id !== id) { CUR = null; STK = []; R.innerHTML = `${rootBar()}<div class="pa-load"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div>`; }
  const [d, ex] = await Promise.all([load(id).catch(() => null), examCtx(id).catch(() => null)]);
  if (!R || !R.isConnected) return;
  D = d; EX = ex; if (NPW) { NPW = false; if (D) pad(); }
  if (APP) APP.dataset.kind = (D && D.kind) || "";   // trl.js (🌐)
  if (APP && TH()) APP.setAttribute("aria-label", cardOfD(id, D).t);
  if (!D) { R.innerHTML = `${rootBar()}<div class="empty"><p>${isOff() ? "افتحها مرة وحدة ويا نت حتى تنحفظ بتلفونك." : "المحتوى بعده ما نزل."}</p></div>`; return; }
  const lk = lockOf(id, D);   // 🔒 card.op (حسن 29/12: «خليها مقفولة ومكتوب تفتح بعد امتحان الادوية») — الكادر يدخل حتى يراجع
  if (lk && !isStaff()) { if (APP) APP.classList.add("focus"); R.innerHTML = `${rootBar()}<div class="empty pa-lock"><p class="pa-lock-i" aria-hidden="true">🔒</p><p><b>${esc(cardOfD(id, D).t)}</b></p><p>${esc(lk)}</p></div>`; return; }
  if (lk) toast(`🔒 مقفولة للطلاب — ${lk}`);
  to = OLD[to] || to;
  orderTopics();
  if (TH() && D.plans && !st(D.id).pc) return planPick(to);   // 🗓️ أول فتحة: يختار شلون يدرس — ما تنعبر بلا اختيار
  route(to);
}
function route(to) {
  const k = String(to || "").split(":")[0];
  if (!to || ROOTS[k]) return tabGo(k || "home");
  if (k === "mock") { examTab(); return MOK() ? mock(D) : toast("🕓 التجريبي ينزل ويا أسئلة MCQ"); }   // القاعة تنفتح فوك تبويب «امتحن»
  goTo(to, home);
}
function stopT() { if (TM) clearInterval(TM); TM = null; }
function setTab(k) { TAB = k; if (APP) $$("[data-pt]", APP).forEach((b) => { const on = b.dataset.pt === k; b.classList.toggle("on", on); if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); }); }
function tabGo(k, tap = false) {
  if (D && lockOf(D.id, D) && !isStaff()) return;   // 🔒 مقفولة: ولا تبويب
  if (!ROOTS[k]) k = "home";
  if (tap && TAB === k && CUR && CUR.root === k) return R.scrollTo({ top: 0, behavior: "smooth" });   // نفس التبويب: لفوك
  ROOTS[k]();
}
// صفحة: o.root = جذر تبويب (يرجع لمكان التمرير)، o.focus = جلسة (التبويبات تختفي والشاشة كلها إلها)
// 🔙 الرجوع يرجّع لنفس المكان (حسن 17/12: «من ادوس رجوع… يرجعني لبداية الصفحة»): STK = الصفحات اللي طلعنا منها لقدّام (مفتاحها + مكان التمرير)،
// وأي صفحة تنرسم ومفتاحها بالكومة (سهم الرجوع، رجوع التلفون، أو زر «رجوع» بآخر الجلسة) ترجع لمكانها. نفس الصفحة تنرسم من جديد، أو جلسة (focus) = من فوگ.
const sigOf = () => { const t = R.firstElementChild && R.firstElementChild.classList.contains("stn-bar") && $(":scope > span", R.firstElementChild); return t ? `${t.textContent}|${[...R.children].slice(1, 3).map((e) => e.tagName + "." + (e.classList[0] || e.id || "")).join(",")}` : ""; };
function view(html, back = home, dark = false, o = {}) {
  if (!R) return;
  if (TH()) html = TWX(html);
  stopT(); VN++;
  if (CUR && CUR.root) SCR[CUR.root] = R.scrollTop;
  const was = CUR && !CUR.root && !CUR.f && CUR.sig ? { sig: CUR.sig, top: R.scrollTop } : null;
  R.innerHTML = html;
  const sig = o.root || o.focus ? "" : sigOf();   // الجلسات (focus) دايماً من فوگ وما تنحفظ
  CUR = { back: o.root ? null : back, root: o.root || "", sig, f: !!o.focus };
  if (o.root) setTab(o.root);
  APP.classList.toggle("focus", !!o.focus);
  let top = o.root ? SCR[o.root] || 0 : 0;
  if (o.root) STK = [];
  else {
    if (was && was.sig !== sig) { const j = STK.findIndex((x) => x.sig === was.sig); if (j >= 0) STK.length = j; STK.push(was); if (STK.length > 30) STK.shift(); }
    const i = sig ? STK.findIndex((x) => x.sig === sig) : -1;
    if (i >= 0 && FWD) STK.splice(i, 1);   // 🧈 رايحين لبطاقة بصفحة انفتحت قبل: هاي مو «رجوع»
    else if (i >= 0) { top = STK[i].top; STK.length = i; }
  }
  FWD = false; R.scrollTop = top; if (top) late(top);
  APP.classList.toggle("scrolled", R.scrollTop > 6);
  const bk = $(".stn-back", R); if (bk) bk.onclick = () => (back || home)();
  R.classList.remove("pa-in"); void R.offsetWidth; R.classList.add("pa-in");
}
// المكان يثبت لحد ما الصفحة تستقر: الصور تنحمّل كلها (حتى اللي فوگ المكان) ونرجّعه بعد كل صورة — إلا إذا الطالب لمس أو طلع منها
function late(top) {
  const v = VN, r = R, t0 = performance.now(), U = ["touchstart", "wheel", "pointerdown"]; let user = false;
  r.querySelectorAll('img[loading="lazy"]').forEach((i) => (i.loading = "eager"));
  const mark = () => { user = true; }, off = () => { r.removeEventListener("load", fix, true); U.forEach((e) => r.removeEventListener(e, mark)); };
  const fix = () => { if (v !== VN || user || R !== r) return off(); r.scrollTop = top; if (performance.now() - t0 > 3000) off(); };
  r.addEventListener("load", fix, true); U.forEach((e) => r.addEventListener(e, mark, { passive: true }));
  requestAnimationFrame(fix); setTimeout(fix, 400); setTimeout(off, 3100);
}
const FSB = `<button type="button" class="pa-fs" aria-label="شاشة كاملة" title="شاشة كاملة">${FS.ICON}</button>`;   // ⛶ بكل شريط بالخانة (js/fullscreen.js)
const NPB = `<button type="button" class="pa-np" aria-label="ورقة الملاحظات" title="ورقة الملاحظات">${NP.PEN}</button>`;   // ✏️ بكل شريط بالخانة
const SRB = () => `<button type="button" class="pa-sr" aria-label="دوّر بمادة الامتحان" title="دوّر بمادة الامتحان">${I.search}</button>`;   // 🔎 بكل شريط بالخانة (حسن 30/12: «خانة البحث داخل خانة الامتحان وتتعلق بس بمادة الامتحان»)
const bar = (title, right = "") => `<div class="stn-bar"><button type="button" class="stn-back" aria-label="رجوع">${I.back}</button><span>${plain(title)}</span>${right !== "" ? `<b>${right}</b>` : ""}${/^🔎/.test(title) ? "" : SRB()}${FSB}${NPB}</div>`;
const rootBar = (t = "") => `<div class="stn-bar pa-top"><span class="pa-brand"><b dir="ltr">MUCOM 50</b><small>${t || "خانة الامتحان"}</small></span>${SRB()}${FSB}${NPB}<button type="button" class="pa-x" aria-label="سد الخانة">${I.close}</button></div>`;
/* ---------- 📄 صفحة الملزمة جنب البطاقة + ▶️ شرح يوتيوب (حسن 30/12، مأخوذة من درسامين — م26 أصغر تجربة: الأمراض النظري، مراجعة 23/1) ----------
   الصفحة تنرسم بالتلفون من ملف الملزمة نفسه («دفتري»: ينزل مرة وحدة وينحفظ) — ولا صورة بالمستودع، ولا قراءة، ولا ذكاء اصطناعي.
   أسطر البطاقة تتأشّر بالأصفر (نص الصفحة من pdf.js)؛ الملزمة المصوّرة = الصفحة بلا تأشير. يوتيوب = رابط بحث بالمصطلح نفسه (بلا بيانات طالب). */
const PVT = new Set(["pa1"]);
const PV = () => !!(D && (PVT.has(D.id) || D.pv === 1));   // D.pv = رحلة pv بـ trial.py
const YT = (n, big = false) => `<a class="${big ? "pk-c pk-yt" : "pk-yt"}" href="https://www.youtube.com/results?search_query=${encodeURIComponent(`${n} ${D.subj || D.ctx || ""} lecture`.replace(/\s+/g, " ").trim())}" target="_blank" rel="noopener" data-noeli title="إذا يختلف ويا الملزمة، الملزمة أصح">${big ? `${I.play}<span>شروحات يوتيوب</span>` : "▶️ يوتيوب"}</a>`;
async function lecOfPg(k, lab) {
  const L = await lecsFor(k).catch(() => []); if (!L.length) return null;
  const m = String(lab).trim().match(/^(.*?)\s*(\d+)?$/), word = ((m && m[1]) || lab).trim().split(/\s+/)[0], n = m && m[2] ? +m[2] : 1;
  const P = L.filter((l) => new RegExp(word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i").test(`${l.section || ""} ${l.title || ""}`)), C = P.length ? P : L;
  return C.find((l) => l.number === n) || C[n - 1] || C[0];
}
// أسطر البطاقة بنص الصفحة (pdf.js): نصها حرفياً أو 80% من كلماته بالبطاقة — 435 من 530 بطاقة بالملازم الحقيقية (فحص 30/12)
const ANW = (t) => FOLD(t).replace(/[^a-z0-9]+/g, " ").trim();   // حروف وأرقام بس (النقاط والأسهم ما تفرّق)
function hitsFor(it) {
  const need = ANW([it.n, it.i, ...Object.keys(it).filter((f) => !/^(id|t|pg|n|i|h|s)$/.test(f)).map((f) => tx(it[f]))].join(" ")), NW = new Set(need.split(" "));
  return (tc) => tc.items.filter((x) => { const t = ANW(x.str || ""); if (t.replace(/ /g, "").length < 10) return false; if (need.includes(t)) return true;
    const w = t.split(" "); return w.length >= 5 && w.filter((y) => NW.has(y)).length / w.length >= 0.8; });
}
async function pagePv(b) {
  const card = b.closest("[data-id]"), it = card && byId(D, card.dataset.id), row = b.closest(".pk-pg"); if (!it || !row) return;
  const ex = row.nextElementSibling; if (ex && ex.classList.contains("pk-pv")) { ex.remove(); b.setAttribute("aria-expanded", "false"); return; }
  const m = String(it.pg || "").match(/^(.*?)\s*·\s*p\s*(\d+)/); if (!m) return;
  b.setAttribute("aria-expanded", "true");
  const box = document.createElement("figure"); box.className = "pk-pv"; box.setAttribute("data-noeli", ""); box.innerHTML = `<p class="muted small">⏳ دا أجيب صفحة الملزمة…</p>`; row.after(box);
  const say = (t) => { if (box.isConnected) box.innerHTML = `<p class="muted small">${t}</p>`; };
  try {
    const l = await lecOfPg(it.t, m[1]); if (!l) return say("ما لگيت ملزمة هالموضوع بالمحاضرات.");
    const RD = await import("./reader.js"), lk = (l.links || []).find((x) => x && x.url && RD.readable(x.url, x.label || ""));
    if (!lk) return say("هالملزمة مو ملف PDF — افتحها من «الملازم».");
    const bytes = await RD.handoutBytes(RD.driveId(lk.url), l.title || "", isStaff()).catch((e) => { throw e && e.notpdf ? "notpdf" : isOff() ? "off" : "dl"; });
    const PJ = await import("./inkpdf.js"), lib = await PJ.lib(), { doc } = await PJ.open(bytes);
    const hitsOf = hitsFor(it);
    let n = Math.min(Math.max(+m[2] || 1, 1), doc.numPages), pg = await doc.getPage(n), tc = await pg.getTextContent(), H = hitsOf(tc);
    if (!H.length) for (let j = 1; j <= doc.numPages; j++) {   // الرقم ما طابق (مثلاً شريحة بدل صفحة): نلگى الصفحة اللي بيها أسطر البطاقة
      if (j === n) continue; const p2 = await doc.getPage(j), t2 = await p2.getTextContent(), h2 = hitsOf(t2);
      if (h2.length > H.length) { n = j; pg = p2; tc = t2; H = h2; }
    }
    if (!box.isConnected) return;
    const w = Math.min(box.clientWidth || 360, 900), v1 = pg.getViewport({ scale: 1 }), dpr = Math.min(2, devicePixelRatio || 1), vp = pg.getViewport({ scale: (w / v1.width) * dpr });
    const cv = document.createElement("canvas"); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height); cv.setAttribute("role", "img"); cv.setAttribute("aria-label", `صفحة ${n} من ${l.title || "الملزمة"}`);
    await pg.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise;
    const g = cv.getContext("2d"); g.save(); g.globalCompositeOperation = "multiply"; g.fillStyle = "rgba(255,214,0,.5)";
    H.forEach((x) => { const t = lib.Util.transform(vp.transform, x.transform), h = Math.hypot(t[2], t[3]); g.fillRect(t[4] - 2, t[5] - h * 1.05, x.width * vp.scale + 4, h * 1.3); });
    g.restore(); try { doc.destroy(); } catch {}
    box.innerHTML = ""; box.append(cv);
    box.insertAdjacentHTML("beforeend", `<figcaption><span>📄 <bdi dir="ltr">${esc(l.title || "")}</bdi> · صفحة <bdi dir="ltr">${n}</bdi>${H.length ? " — الأصفر = أسطر البطاقة" : ""}</span><button type="button" class="btn sm ghost" data-pvo>افتح الملزمة على هالصفحة</button></figcaption>`);
    const o = box.querySelector("[data-pvo]"); o._open = () => RD.openHandout(l, lk.url, lk.label || "", { subjName: D.subj || "", staff: isStaff(), page: n });
    cv.onclick = o._open;
  } catch (e) {
    console.warn("pv", e);
    say(e === "off" ? "📶 الصفحة تحتاج نت أول مرة بس — بعدها تبقى بتلفونك." : e === "notpdf" ? "هالملزمة مو ملف PDF — افتحها من «الملازم»." : "ما گدرت أجيب الصفحة هسة — جرّب بعد شوية.");
  }
}
/* ---------- 🖼️ صور الشرح جنب البطاقة (حسن 1/1: «قص الصور اللي تخص الشرح والصقها قربه لكل المواضيع») — ويا 📄 الصفحة (PV) ----------
   الصور تنقص بالتلفون من صفحة الملزمة نفسها (pdf.js: مكان كل صورة بالصفحة ← نرسم الصفحة ونقص المستطيل) — ولا صورة بالمستودع، ولا قراءة، ولا ذكاء اصطناعي.
   الخلفية اللي تغطي الصفحة والأيقونات الصغيرة تنشال. الناتج ينحفظ بالتلفون (IndexedDB mucom50-figs) فالمرة الجاية فوري وبلا نت.
   تنزل الملزمة وحدها إذا ما نازلة (مرة وحدة، نفس «دفتري») — بس «توفير البيانات» أو بلا نت = ولا تنزيل. */
const FGV = 1;   // غيّره إذا تغيّر القص (ينعاد وحده)
let FGDB = null, FGSRC = null;   // FGSRC: رحلة fig بـ trial.py تعطي ملف تجربة بدل الملزمة
const fgdb = () => FGDB || (FGDB = new Promise((res, rej) => { const r = indexedDB.open("mucom50-figs", 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => res(r.result); r.onerror = () => { FGDB = null; rej(r.error); }; }));
const fgGet = (k) => fgdb().then((d) => new Promise((res) => { const q = d.transaction("f").objectStore("f").get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); })).catch(() => undefined);
const fgPut = (k, v) => fgdb().then((d) => new Promise((res) => { const t = d.transaction("f", "readwrite"); t.objectStore("f").put(v, k); t.oncomplete = t.onerror = () => res(); })).catch(() => {});
const FGDOC = new Map();   // الملزمة مفتوحة بالجلسة (آخر 2 بس) + نص صفحاتها
async function fgDoc(fid, bytes) {
  if (FGDOC.has(fid)) { const v = FGDOC.get(fid); FGDOC.delete(fid); FGDOC.set(fid, v); return v; }
  const v = (async () => { const PJ = await import("./inkpdf.js"), lib = await PJ.lib(), { doc } = await PJ.open(bytes); return { doc, lib, tc: new Map() }; })();
  FGDOC.set(fid, v); v.catch(() => FGDOC.delete(fid));
  while (FGDOC.size > 2) { const [k, o] = FGDOC.entries().next().value; FGDOC.delete(k); o.then((x) => { try { x.doc.destroy(); } catch {} }).catch(() => {}); }
  return v;
}
const fgText = async (F, n) => { if (!F.tc.has(n)) F.tc.set(n, F.doc.getPage(n).then((p) => p.getTextContent())); return F.tc.get(n); };
// مكان كل صورة بالصفحة (بنقاط الصفحة، الأصل فوگ-يسار) — من أوامر الرسم
async function fgRaw(pg, lib) {
  const vp = pg.getViewport({ scale: 1 }), ol = await pg.getOperatorList(), O = lib.OPS, st = [], out = [];
  let m = [1, 0, 0, 1, 0, 0];
  const IMG = new Set([O.paintImageXObject, O.paintInlineImageXObject, O.paintImageXObjectRepeat, O.paintImageMaskXObject].filter((x) => x != null));
  ol.fnArray.forEach((fn, i) => { const a = ol.argsArray[i] || [];
    if (fn === O.save) st.push(m); else if (fn === O.restore) m = st.pop() || m; else if (fn === O.transform) m = lib.Util.transform(m, a);
    else if (fn === O.paintFormXObjectBegin) { st.push(m); if (a[0] && a[0].length === 6) m = lib.Util.transform(m, a[0]); } else if (fn === O.paintFormXObjectEnd) m = st.pop() || m;
    else if (IMG.has(fn)) { const t = lib.Util.transform(vp.transform, m), X = [t[4], t[4] + t[0], t[4] + t[2], t[4] + t[0] + t[2]], Y = [t[5], t[5] + t[1], t[5] + t[3], t[5] + t[1] + t[3]];
      const b = [Math.max(0, Math.min(...X)), Math.max(0, Math.min(...Y)), Math.min(vp.width, Math.max(...X)), Math.min(vp.height, Math.max(...Y))];
      b.px = a[1] && a[2] ? `${a[1]}x${a[2]}` : a[0] && a[0].width ? `${a[0].width}x${a[0].height}` : "?";
      b.sig = `${b.px}|${Math.round((b[2] - b[0]) / 16)}x${Math.round((b[3] - b[1]) / 16)}`; out.push(b); }
  });
  return { vp, out };
}
// زخرفة الملزمة (شعار، صورة تتكرر بكل الشرايح): نفس الصورة بنفس الحجم بـ 3 صفحات أو أكثر من 16 صفحة موزّعة
const fgDec = (F) => F.dec || (F.dec = (async () => {
  const N = F.doc.numPages, S = N <= 16 ? [...Array(N)].map((_, i) => i + 1) : [...Array(16)].map((_, i) => 1 + Math.round((i * (N - 1)) / 15)), c = new Map();
  for (const n of S) { const { out } = await fgRaw(await F.doc.getPage(n), F.lib); new Set(out.map((b) => b.sig)).forEach((x) => c.set(x, (c.get(x) || 0) + 1)); }
  return new Set([...c].filter(([, k]) => k >= 3).map(([x]) => x));
})());
async function fgBoxes(pg, F, tc) {
  const { vp, out } = await fgRaw(pg, F.lib), DEC = await fgDec(F), W = vp.width, H = vp.height, A = W * H, ar = (b) => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
  const rep = new Map(); out.forEach((b) => rep.set(b.px, (rep.get(b.px) || 0) + 1));
  const T = ((tc && tc.items) || []).filter((x) => (x.str || "").trim()).map((x) => { const t = F.lib.Util.transform(vp.transform, x.transform), h = Math.hypot(t[2], t[3]); return [t[4], t[5] - h, t[4] + x.width, t[5]]; });
  const txt = (b) => T.reduce((s, t) => s + ar([Math.max(b[0], t[0]), Math.max(b[1], t[1]), Math.min(b[2], t[2]), Math.min(b[3], t[3])]), 0) / ar(b);
  let B = out.filter((b) => { const a = ar(b) / A;
    return a >= 0.015 && a <= 0.62 && b[2] - b[0] >= 48 && b[3] - b[1] >= 36   // بلا خلفية الصفحة ولا أيقونات
      && !DEC.has(b.sig) && rep.get(b.px) < 3   // بلا زخرفة (تتكرر بالملزمة أو بنفس الصفحة — خلفيات المربعات)
      && txt(b) < 0.12   // مو مربع كلام (الكلام فوگ الصورة يغطي أكثر من 12%)
      && !(a < 0.05 && b[3] < 0.3 * H && (b[0] < 0.15 * W || b[2] > 0.85 * W)); });   // شعار بزاوية الشريحة
  // صورة مقطّعة قطع (أو صورتين فوگ بعض): نلمّها
  for (let go = true; go; ) { go = false;
    for (let i = 0; i < B.length && !go; i++) for (let j = i + 1; j < B.length && !go; j++) { const a = B[i], b = B[j], I = [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
      if (ar(I) >= 0.5 * Math.min(ar(a), ar(b))) { B[i] = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; B.splice(j, 1); go = true; } } }
  return { vp, B: B.sort((a, b) => a[1] - b[1] || a[0] - b[0]).slice(0, 4) };
}
// الصور من بايتات ملزمة: الصفحة n (وإذا أسطر البطاقة مو بيها نلگى صفحتها) ← [{b: Blob, w, h}]
async function fgFrom(fid, bytes, n0, hitsOf) {
  const F = await fgDoc(fid, bytes), N = F.doc.numPages;
  let n = Math.min(Math.max(+n0 || 1, 1), N);
  if (hitsOf && !hitsOf(await fgText(F, n)).length) { let best = 0;
    for (let j = 1; j <= N; j++) { if (j === n) continue; const h = hitsOf(await fgText(F, j)).length; if (h > best) { best = h; n = j; } } }
  if (n === 1 && N > 3) return { n, f: [] };   // شريحة العنوان: شعارات مو شرح
  const pg = await F.doc.getPage(n), { B } = await fgBoxes(pg, F, await fgText(F, n));
  if (!B.length) return { n, f: [] };
  const k = Math.min(3, Math.max(1.25, 760 / Math.max(...B.map((b) => b[2] - b[0])))), v2 = pg.getViewport({ scale: k });
  const cv = document.createElement("canvas"); cv.width = Math.round(v2.width); cv.height = Math.round(v2.height);
  const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height);
  await pg.render({ canvasContext: g, viewport: v2 }).promise;
  const f = [];
  for (const b of B) { const w = Math.round((b[2] - b[0]) * k), h = Math.round((b[3] - b[1]) * k), c = document.createElement("canvas"); c.width = w; c.height = h;
    c.getContext("2d").drawImage(cv, Math.round(b[0] * k), Math.round(b[1] * k), w, h, 0, 0, w, h);
    const bl = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.84)); if (bl) f.push({ b: bl, w, h }); }
  cv.width = cv.height = 0;
  return { n, f };
}
let FGQ = Promise.resolve();   // وحدة ورا وحدة (التلفون ما يثقل)
async function figsOf(it) {
  const m = String(it.pg || "").match(/^(.*?)\s*·\s*p\s*(\d+)/); if (!m) return null;
  const ck = `c:${FGV}:${D.id}:${it.id}`, c = await fgGet(ck);
  if (c && c.fid) { const v = await fgGet(`p:${FGV}:${c.fid}:${c.n}`); if (v) return { ...c, f: v }; }
  let src;
  if (FGSRC) src = await FGSRC(it);
  else {
    const l = await lecOfPg(it.t, m[1]); if (!l) return null;
    const RD = await import("./reader.js"), lk = (l.links || []).find((x) => x && x.url && RD.readable(x.url, x.label || "")); if (!lk) return null;
    const fid = RD.driveId(lk.url), have = await RD.cached("d:" + fid);
    if (!have && (isOff() || (navigator.connection && navigator.connection.saveData))) return null;
    src = { fid, l, lk, bytes: have || await RD.handoutBytes(fid, l.title || "", isStaff()) };
  }
  const r = await fgFrom(src.fid, src.bytes, +m[2], hitsFor(it));
  const meta = { fid: src.fid, n: r.n, t: (src.l && src.l.title) || m[1] };
  await fgPut(`p:${FGV}:${src.fid}:${r.n}`, r.f); await fgPut(ck, meta);
  return { ...meta, f: r.f, l: src.l, lk: src.lk };
}
function figFill(box) {
  const card = box.closest("[data-id]"), it = card && D && byId(D, card.dataset.id); if (!it) return box.remove();
  const job = FGQ.then(() => (box.isConnected ? figsOf(it) : null)).catch((e) => { console.warn("fig", e); return null; });
  FGQ = job.then(() => {}, () => {});
  job.then((r) => {
    if (!box.isConnected) return;
    if (!r || !r.f.length) return box.remove();
    box.hidden = false;
    box.innerHTML = `<div class="pk-fgs">${r.f.map((x, i) => `<button type="button" class="pk-fgi" data-fgi="${i}" aria-label="كبّر الصورة ${i + 1}" style="aspect-ratio:${x.w}/${x.h}"><img alt="" decoding="async"></button>`).join("")}</div>
      <p class="pk-fgc">🖼️ من الملزمة — <bdi dir="ltr">${esc(r.t)}</bdi> · صفحة <bdi dir="ltr">${r.n}</bdi></p>`;
    const U = r.f.map((x) => URL.createObjectURL(x.b));
    $$(".pk-fgi", box).forEach((b, i) => { $("img", b).src = U[i];
      b.onclick = () => { const z = document.createElement("div"); z.className = "img-zoom pk-fgz"; z.innerHTML = `<img src="${U[i]}" alt=""><button class="zx" aria-label="إغلاق">✕</button>`; z.onclick = () => z.remove(); document.body.appendChild(z); }; });
  });
}
let FGIO = null, FGMO = null;
function figWatch(root) {   // كل بطاقة بيها [data-figs] تتعبّى من توصل قرب الشاشة
  if (!("IntersectionObserver" in window)) return;
  // نراقب البطاقة نفسها (مكان الصور مخفي لحد ما تجهز، والمخفي ما ينشاف)
  FGIO = FGIO || new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; FGIO.unobserve(e.target); const b = $("[data-figs]", e.target); if (b) figFill(b); }), { rootMargin: "400px 0px" });
  const scan = (el) => $$("[data-figs]:not([data-fgw])", el).forEach((b) => { b.dataset.fgw = "1"; FGIO.observe(b.closest("[data-id]") || b.parentElement); });
  if (FGMO) FGMO.disconnect();
  FGMO = new MutationObserver(() => scan(root)); FGMO.observe(root, { childList: true, subtree: true }); scan(root);
}
function figStop() { if (FGMO) FGMO.disconnect(); if (FGIO) FGIO.disconnect(); FGMO = FGIO = null; }
export const __fig = { src: (f) => { FGSRC = f; }, boxes: fgBoxes, from: fgFrom };   // رحلة fig بـ trial.py

let LASTG = null;   // آخر شاشة انفتحت بـ goTo — «رجوع» من 🔎 يرجّعها
function goTo(g, here = home) {
  const [k, a = ""] = String(g || "").split(":");
  if (k !== "find") LASTG = [g, here];
  const okT = (x) => !!tOf(D, x);
  if (OLD[k]) return goTo(OLD[k] + (a ? `:${a}` : ""), here);
  if (ROOTS[k]) return tabGo(k);
  if (TABOF[k]) setTab(TABOF[k]);
  if (a && soon(a) && ["lab", "learn", "spot", "cards", "zb"].includes(k)) return toast(soonT(a));
  switch (k) {
    case "info": put(D.id, (y) => { y.info = Date.now(); }); return infoView(a || "fmt", here);
    case "plan": return planView(here);
    case "pick": return TH() && D.plans ? planPick("", here) : home();
    case "me": return TH() && D.plans ? planMe("", here) : home();
    case "lab": return okT(a) ? labPage(a, here) : home();
    case "learn": return okT(a) ? learn(a, here) : home();
    case "spot": return spotRun(spotList(a), a === "imp" ? "Spot · المهم" : a ? `Spot · ${LK(a)}` : "Spot", here, { kind: "sp" });
    case "cards": return spotRun(cardList(a), a ? `بطاقات · ${LK(a)}` : "بطاقات", here, { kind: "fc" });
    case "essay": return drill({ t: okT(a) ? a : "" }, here);
    case "item": return drill({ item: a }, here);
    case "cmp": put(D.id, (y) => { y.cmp = Date.now(); }); return cmpView(okT(a) ? a : "", here);
    case "lk": return lkRun(okT(a) ? a : "", here);
    case "imp": put(D.id, (y) => { y.imp = Date.now(); }); return impView(okT(a) ? a : "", here);
    case "quick": return quick(here);
    case "wrong": put(D.id, (y) => { y.wAt = Date.now(); }); return wrongView(here);
    case "book": return bookView(here);
    case "hand": return handouts(here, okT(a) ? a : "");
    case "find": return findView(here);
    case "zb": return ZB.on(D) ? zbView(okT(a) ? a : "", here) : home();
    case "zi": { const it = byId(D, a); return it ? toItem(it, here) : home(); }
    case "anat": return AN() ? anHome(here) : home();
    case "anx": return AN() && okT(a) ? anSec(a, here) : home();
    case "anl": { const l = anL(a); return l ? anLec(a, here) : home(); }
    case "anc": return AN() ? anCand(here) : home();
    case "nt": return NT() ? ntHome(here) : home();
    case "nts": return NT() && ntL(a) ? ntSt(a, here) : home();
    case "ntw": return NT() ? ntWrong(here) : home();
    case "nthy": return NT() && NT().hy ? ntHy(a, here) : home();
    case "ntf": return NT() ? ntFinal(here) : home();
    case "ikh": return IK() ? ikHome(here) : home();
    case "ikl": { const l = ikLec(a); return l && IK() ? ikLecView(a, here) : home(); }
    case "ikr": { if (!IK()) return home(); if (!a) return ikRun(ikAll(), "🔑 إذا إجاك… شنو تختار", here); const l = ikLec(a); return ikRun(ikR(a).map((r) => ({ ...r, s: l.s })), `🔑 ${l ? LNM(l) : ""}`, here); }
    case "anq": { const l = anL(a); return l ? mcqRun(mqIds(l.mq).slice(0, 25), `✍️ ${LNM(l)}`, here) : home(); }
    case "ancq": return AN() ? mcqRun(anSort(mqIds(AN().cq).filter((q) => !a || q.t === a)).slice(0, 20), "🎯 أسئلة المرشحات", here) : home();
    case "anr": { const r = AN() && AN().rep[+a]; return r && mqIds(r.ex).length ? mcqRun(mqIds(r.ex), plain(r.t), here) : home(); }
    case "com": put(D.id, (y) => { y.pqAt = Date.now(); }); return comView(okT(a) ? a : "", here);
    case "sq": return okT(a) && SQ(tOf(D, a)).length ? sqView(a, here) : home();
    case "mcq": return !MQ().length ? toast("🕓 أسئلة MCQ بعدها") : a && okT(a) ? mcqRun(mqPick(mqOf(a), 20), `✍️ MCQ · ${LK(a)}`, here) : mcqHome(here);
    case "mcqr": return mcqRun(mqPick(MQ(), 20), "✍️ جولة MCQ", here);
    case "cs": return CS() ? csView(okT(a) ? a : "", here) : home();
    case "csr": { if (!CS()) return home(); const [k2, n2] = a.split("."), L = n2 === "p" ? csPast(k2) : n2 ? csQs(k2, +n2) : [...csPast(okT(k2) ? k2 : ""), ...csQs(okT(k2) ? k2 : "")];
      return mcqRun(L, `🩺 ${n2 === "p" ? "كيسات السنوات" : n2 ? `كيس ${n2}` : "الكيسات"}${okT(k2) ? ` · ${LK(k2)}` : ""}`, here); }
    case "mcqs": return mcqRun(MQ().filter((q) => q.src === a), `📜 ${((D.mps || {})[a] || {}).n || "أسئلة السنوات"}`, here);
    case "mcqw": return mcqRun(mqWrong(), "🔁 اللي غلطت بيها", here);
    case "mcqh": return mcqRun(mqRep(), "🔁 الأكثر تكراراً", here);
    case "more": return moreView(here);
    case "hub": return HUB() || (a && hubSecHas(a)) ? hubView(okT(a) ? a : "", here) : home();
    case "tk": return tkView(okT(a) ? a : "", here);
    case "pql": return pastList(okT(a) ? a : "", here);
    case "pqr": { const it = a[0] === "@" ? byId(D, a.slice(1)) : null, k2 = okT(a) ? a : "";
      return pastRun(pqSort(D, it ? PAST(D).filter((q) => (q.it || []).includes(it.id)) : pastOf(D, k2)), it ? "📜 أسئلتها السابقة" : k2 ? `📜 أسئلة السنوات · ${LK(k2)}` : "📜 أسئلة السنوات", here); }
    case "pqi": return byId(D, a) ? pastItem(a, here) : comView("", here);
    case "pqp": return PAST(D).some((q) => q.src === a) ? pastPaper(a) : comView("", here);
    case "mock": return MOK() ? mock(D) : toast("🕓 التجريبي ينزل ويا أسئلة MCQ");
    default: return home();
  }
}
function bindGo(el, here) { $$("[data-go]", el).forEach((b) => (b.onclick = () => goTo(b.dataset.go, here))); }

/* ---------- 🖋️ أيقونات خطية (بدل الإيموجي) ---------- */
const IC = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  home: IC('<path d="M4 10.8 12 4.5l8 6.3"/><path d="M6.3 9.4v10.1h11.4V9.4"/><path d="M10.2 19.5v-5h3.6v5"/>'),
  study: IC('<path d="M12 6.6C10 5.1 7.6 4.6 4 4.6v13.1c3.6 0 6 .5 8 2 2-1.5 4.4-2 8-2V4.6c-3.6 0-6 .5-8 2z"/><path d="M12 6.6v13.1"/>'),
  test: IC('<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="4.4"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>'),
  exam: IC('<path d="M3.5 8.8 12 4.3l8.5 4.5"/><path d="M5 9.6h14"/><path d="M7 10.2v7.3M10.3 10.2v7.3M13.7 10.2v7.3M17 10.2v7.3"/><path d="M4.3 19.6h15.4"/>'),
  close: IC('<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>'),
  back: IC('<path d="M9.5 5.5 16 12l-6.5 6.5"/>'),
  chev: IC('<path d="M14.5 5.5 8 12l6.5 6.5"/>'),
  scope: IC('<path d="M9.2 3.6h3.6l-.5 6.4H9.7z"/><path d="M11 10v2.6"/><path d="M15.4 12a5.2 5.2 0 0 1-8.8 4.6"/><path d="M4.8 20.4h14.4"/><path d="M12 20.4v-2.6"/>'),
  pen: IC('<path d="M4.5 19.5l3.8-.9L19 7.9 16.1 5 5.4 15.7z"/><path d="M14.3 6.8l2.9 2.9"/>'),
  cards: IC('<rect x="4.2" y="6.4" width="11.6" height="13.6" rx="2"/><path d="M8.2 3.8h9.6a2 2 0 0 1 2 2v11.6"/>'),
  bolt: IC('<path d="M13.2 3.4 5.6 13.4h5.8l-1 7.2 7.8-10.2h-5.8z"/>'),
  scale: IC('<path d="M12 4.2v15.6M8 19.8h8"/><path d="M5.2 7.4h13.6"/><path d="M5.2 7.4 2.8 13a2.6 2.6 0 0 0 4.8 0z"/><path d="M18.8 7.4 16.4 13a2.6 2.6 0 0 0 4.8 0z"/>'),
  star: IC('<path d="M12 4.3l2.3 4.8 5.2.6-3.9 3.6 1.1 5.2L12 15.9l-4.7 2.6 1.1-5.2-3.9-3.6 5.2-.6z"/>'),
  doc: IC('<path d="M7 3.6h7.2l3.8 3.8v13H7z"/><path d="M14 3.6v4h4"/><path d="M9.6 12.2h5.8M9.6 15.6h5.8"/>'),
  butter: IC('<path d="M3.2 17.6h17.6"/><path d="M5 17.6v-5.2l3.4-3.2h10.8v8.4"/><path d="M5 12.4h10.6l3.6-3.2"/><path d="M15.6 12.4v5.2"/><path d="M10.4 12.4v5.2"/>'),   // 🧈
  search: IC('<circle cx="10.8" cy="10.8" r="6"/><path d="M19.8 19.8l-4.6-4.6"/>'),
  redo: IC('<path d="M4.4 12a7.6 7.6 0 1 0 2.2-5.4"/><path d="M4.4 4.6v4h4"/>'),
  mark: IC('<path d="M7 3.8h10v16.4l-5-3.4-5 3.4z"/>'),
  cal: IC('<rect x="4" y="5.2" width="16" height="14.8" rx="2"/><path d="M4 10h16M8.8 3.4v3.6M15.2 3.4v3.6"/>'),
  twins: IC('<rect x="3.6" y="5.8" width="7.4" height="12.4" rx="1.6"/><rect x="13" y="5.8" width="7.4" height="12.4" rx="1.6"/><path d="M7.3 9.6v4.8M16.7 9.6v4.8"/>'),
  info: IC('<circle cx="12" cy="12" r="8.4"/><path d="M12 11v5.2"/><circle cx="12" cy="7.9" r=".9" fill="currentColor" stroke="none"/>'),
  flask: IC('<path d="M9.2 3.6h5.6"/><path d="M10.2 3.6v6L5.4 18a1.6 1.6 0 0 0 1.4 2.4h10.4a1.6 1.6 0 0 0 1.4-2.4l-4.8-8.4v-6"/><path d="M7.6 14.6h8.8"/>'),
  play: IC('<path d="M8.4 5.6v12.8l10-6.4z"/>'),
  past: IC('<rect x="6.4" y="5.4" width="11.2" height="14.8" rx="1.6"/><path d="M9.2 3.6h8.6a2 2 0 0 1 2 2v11.6"/><path d="M9 10.2h6M9 13.4h6M9 16.6h3.8"/>'),
  radar: IC('<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="4.6"/><path d="M12 12l6-5.8"/><circle cx="8.4" cy="14.8" r="1.1" fill="currentColor" stroke="none"/>'),   // 📡 «رادار الامتحان»
  moon: IC('<path d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1z"/><path d="M16 3.6l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5z" fill="currentColor" stroke="none"/>'),   // 🌙 «ليلة الامتحان»
  key: IC('<circle cx="8" cy="15" r="4.2"/><path d="M11 12l8.5-8.5M16 6.5l2.5 2.5M14 8.5l2 2"/>'),   // 🔑 «إذا إجاك… شنو تختار»
};
const EMI = { "🌙": "moon", "🔑": "key", "📖": "study", "🔬": "scope", "✍️": "pen", "🃏": "cards", "⚖️": "scale", "⭐": "star", "📄": "doc", "📕": "mark", "🔁": "redo", "🎯": "twins", "🗓️": "cal", "🏛️": "exam", "⚡": "bolt", "🔎": "search", "📝": "info", "🧪": "flask", "▶️": "play", "📋": "info", "📜": "past", "🧈": "butter", "📡": "radar" };
const ico = (e) => I[EMI[e]] || I[e] || esc(e);
// 🎨 (حسن 16/12: «الخانة صايرة كلها لون واحد وممبينه التفاصيل زين»): لون لكل طريقة ولكل مختبر ولكل حقل — المتغيرات بـ styles.css (.pxapp) ولكل شكل (NORVIXO، بابل) والليلي نسخته
const TC = { "🌙": "rev", "📖": "read", "🧪": "read", "🔬": "spot", "▶️": "spot", "✍️": "essay", "⭐": "com", "📜": "com", "⚡": "quick", "🔁": "rev", "📕": "rev", "⚖️": "cmp", "🎯": "cmp", "📄": "doc", "🔎": "doc", "🏛️": "exam", "📝": "exam", "📋": "exam", "🗓️": "exam", "🃏": "cards", "🧈": "zb", "📡": "com" };
const tcv = (e) => (TC[e] ? ` style="--c:var(--tc-${TC[e]})"` : "");
const LCK = ["cell", "infl", "hemo", "gen", "neo", "rbc", "wbc"];   // ألوان الباثو السبعة (--lc-* بـ styles.css بالأشكال الثلاثة)
/* لون القسم: من المحتوى (lc)، أو باسمه (مختبرات الباثو)، وإلا حسب ترتيبه — حتى ولا خانة تصير لون واحد (حسن 16/12) */
const lck = (k) => { if (LCK.includes(k)) return k; const c = D && D.lc && D.lc[k]; return LCK.includes(c) ? c : LCK[Math.max(0, D ? D.topics.findIndex((t) => t.k === k) : 0) % 7]; };
const lcv = (k) => ` style="--c:var(--lc-${lck(k)},var(--pa-acc))"`;
const FC = { Gross: "g", Microscopic: "m", Describe: "m", Cause: "c", "ليش؟": "p", "Key points": "x", "الفخ": "tr" };   // باقي أفعال الأسئلة (Identify، Explain…) = q
const GOC = { com: "⭐", pqr: "⭐", pql: "⭐", imp: "⭐", spot: "🔬", essay: "✍️", learn: "📖", lab: "📖", quick: "⚡", more: "⚡", wrong: "🔁", book: "🔁", cmp: "⚖️", lk: "🎯", hand: "📄", find: "🔎", mock: "🏛️", plan: "🗓️", info: "📝", cards: "🃏", zb: "🧈", anat: "📡", anx: "📡", anl: "📡", anc: "📡", ikh: "🔑", ikl: "🔑", ikr: "🔑", nt: "🌙", nts: "🌙", ntw: "🌙", ntf: "🌙", nthy: "⚡" };
const gcv = (go) => tcv(GOC[String(go || "").split(":")[0]]);
const ROW = (go, ic, b, sm, cls = "", em = "") => `<button type="button" class="pa-row pk-c ${cls}" data-go="${esc(go)}"${tcv(ic)}><i aria-hidden="true">${ico(ic)}</i><span><b>${b}</b>${sm ? `<small>${sm}</small>` : ""}</span><em>${em || I.chev}</em></button>`;
const STEP = (attr, ic, b, sm, em = "", cls = "") => `<button type="button" class="pa-row px-st pk-c ${cls}" ${attr}${tcv(ic)}><i aria-hidden="true">${ico(ic)}</i><span><b>${b}</b>${sm ? `<small>${sm}</small>` : ""}</span><em>${!em || em === "←" ? I.chev : em}</em></button>`;
const fig3 = (l, a, b, e) => `<div${e ? ` class="pk-c"${tcv(e)}` : ""}><b>${a}<small>/${b}</small></b><span>${l}</span></div>`;
// العد التنازلي بخط كبير: 06 · أيام للامتحان
function cdNum(x, now = Date.now()) {
  if (!x) return "";
  if (now >= x.endAt) return `<div class="pa-cd done"><b>✓</b><small>خلص</small></div>`;
  if (now >= x.at) return `<div class="pa-cd now"><b>اليوم</b><small>الامتحان</small></div>`;
  const d = Math.round((day0(x.at) - day0(now)) / DAY);
  if (d <= 0) return `<div class="pa-cd now"><b>اليوم</b><small>الامتحان</small></div>`;
  if (d === 1) return `<div class="pa-cd now"><b>باچر</b><small>الامتحان</small></div>`;
  return `<div class="pa-cd ${d <= 3 ? "warm" : ""}"><b dir="ltr">${two(d)}</b><small>${d <= 10 ? "أيام" : "يوم"} للامتحان</small></div>`;
}

/* ---------- 🏠 الرئيسية ---------- */
function home() {
  const x = st(D.id), P = prog(D.id), r = ready(D, x, P), ex = EX && EX.x, Pl = planOf(D, ex), over = !!(Pl && Pl.over), MS = D.mast || {};
  const nx = over ? null : nextOf(D, x, P, ex), td = Pl && !over ? Pl.days[0] : null, run = runOf(D);
  const nI = D.items.length, nS = D.items.filter(spotable).length, kS = r.L.reduce((a, s) => a + s.ks, 0), nU = r.L.reduce((a, s) => a + s.nu, 0), kE = r.L.reduce((a, s) => a + s.ke, 0), nE = r.L.reduce((a, s) => a + s.ne, 0);
  view(`${rootBar()}
    <header class="pa-mast">
      <p class="pa-kick" dir="ltr">${MS.k ? esc(MS.k) : "Pathology · Practical exam"}</p>
      <h1>${MS.h ? `${esc(MS.h)}${MS.e ? ` <em>${esc(MS.e)}</em>` : ""}` : "الامتحان العملي <em>الأمراض</em>"}</h1>
      ${ex ? `<div class="pa-when"><div><b>${whenTxt(ex)}</b><small>${MS.s ? esc(MS.s) : "المكان يتحدد لاحقاً · الأسئلة على الداتا شو"}</small></div>${cdNum(ex)}</div>` : ""}
    </header>
    <section class="pa-ready" aria-label="جاهزيتك">
      <div class="pa-rh"><span>جاهزيتك</span><b class="pa-pct" dir="ltr">${r.pct}<small>%</small></b></div>
      <i class="pa-bar"><u style="width:${r.pct}%"></u></i>
      <div class="pa-figs">${fig3("فهمت", nU, nI, "📖")}${fig3(SPW(), kS, nS, "🔬")}${TH() ? fig3("متقن", r.L.filter((s) => s.m >= MASTER).length, D.topics.length, "🏛️") : fig3("Short essay", kE, nE, "✍️")}</div>
    </section>
    ${over ? `<p class="pa-over">✓ خلص الامتحان — بالتوفيق 🤍 الخانة تنشال وحدها الساعة 2 الظهر.</p>` : `<button type="button" class="pa-next" data-go="${esc(nx.go)}"><span><small>الخطوة الجاية</small><b>${esc(plain(nx.t))}</b></span><i>${I.chev}</i></button>`}
    ${run && run.at && !run.done && nx && nx.go !== "mock" ? ROW("mock", "🏛️", "كمّل امتحانك التجريبي", "بالقاعة — وقته يمشي من بديت", "pa-hot") : ""}
    ${!over && HUB() ? ROW("hub", "📌", "المهم للامتحان", hubSub(), "pa-hot") : ""}
    ${td ? todayBlock(td, x, P) : ""}
    <button type="button" class="pa-link" data-go="study">${TH() ? "كل الأقسام" : "كل المختبرات"} ${I.chev}</button>
    <p class="pa-foot">${D.foot ? esc(D.foot) : TH() ? "كل المحتوى من ملازم المادة · ℹ️ = مو مكتوب بالملزمة" : "كل المحتوى من الملازم العملية السبعة · ⭐ = شائع (Commons) · ℹ️ = مو مكتوب بالملزمة · ⚠️ = الملازم مختلفة بنقطة"}</p>`, null, false, { root: "home" });
  bindGo(R, home);
}
// «اليوم» من الخطة: مختبرات اليوم بشغلاتها، أو المراجعة
function todayBlock(td, x, P) {
  const lead = td.f === "spare" ? (td.labs.length ? "يوم الاحتياط: كمّل اللي ما خلصته." : "يوم الاحتياط: خلصت كلشي — راجع الجداول وأغلاطك.") : td.pre ? "ابدي من هسة إذا تريد — هذا قسم أول يوم بالخطة." : td.kind === "exam" ? "اليوم امتحانك: مراجعة خفيفة بس — لا تبدي شي جديد." : td.kind === "review" ? (NT() ? "اليوم مراجعة: 🌙 ليلة الامتحان محطة محطة، وبعدها الامتحان الأخير." : MOK() ? "اليوم: مراجعة + امتحان تجريبي كامل." : "اليوم: مراجعة — الجداول وأغلاطك.") : td.both ? "مختبرات اليوم، وبعدها امتحان تجريبي." : "";
  const rows = (td.kind === "learn" ? td.labs : []).map((k) => { const s = labStat(D, k, x, P), t = tOf(D, k) || {};
    return `<button type="button" class="pa-tl pk-c ${s.m >= MASTER ? "ok" : ""}" data-go="lab:${k}"${lcv(k)}><span class="pa-no" dir="ltr">${two(s.lab)}</span><span class="pa-lt"><b dir="ltr">${esc(t.n)}</b><small>${soon(k) ? `🕓 ${soonS(k)}` : `${s.rv ? "قريته ✓" : "اقرأه"}${s.ns ? ` · ${SPW()} ${s.ks}/${s.ns}` : ""}${s.ne ? ` · Essay ${s.ke}/${s.ne}` : ""}`}</small></span><em>${I.chev}</em></button>`; }).join("");
  return `<section class="pa-sec"><h3 class="pa-h"><span>اليوم</span><small>${DAYS[new Date().getDay()]} <bdi dir="ltr">${dm(Date.now())}</bdi></small></h3>
    ${lead ? `<p class="pa-lede sm">${lead}</p>` : ""}${rows}
    ${NT() && (td.kind === "review" || (td.f === "spare" && !td.labs.length)) ? `<button type="button" class="btn primary block" data-go="nt">🌙 ابدي ليلة الامتحان</button>` : ""}
    <button type="button" class="pa-link" data-go="plan">خطتي كاملة لحد الامتحان ${I.chev}</button></section>`;
}

/* ---------- 📖 ادرس: فهرس المختبرات السبعة + أدوات القراءة ---------- */
function studyTab() {
  const x = st(D.id), P = prog(D.id), r = ready(D, x, P), nC = D.items.filter((i) => i.s).length, nT = D.topics.reduce((a, t) => a + (t.tb || []).length, 0);
  view(`${rootBar("ادرس")}
    <header class="pa-mast sm"><p class="pa-kick pk-c" dir="ltr"${tcv("📖")}>Study · ${D.topics.length} ${TH() ? "sections" : "labs"}</p><h1>ادرس</h1><p class="pa-lede">${TH() ? "كل قسم بترتيب ملازمه: الفكرة الكبيرة، كل مفهوم أو دوا ببطاقة، وجداول المقارنة — وبعدها اختبر نفسك." : "كل مختبر بترتيب ملزمته: الفكرة الكبيرة، كل صورة بتفاصيلها، والجداول — وبعدها اختبر نفسك."}</p>${TH() && D.plans ? `<button type="button" class="pa-link pa-lm" data-go="pick">🗓️ ${esc(planName() || "اختار جدول")} · بدّل</button>` : ""}</header>
    <div class="pa-index" id="pk-labs">${r.L.map((s) => labRow(s)).join("")}</div>
    <h3 class="pa-h"><span>${TH() ? "لكل الأقسام" : "لكل المختبرات"}</span></h3>
    <div class="pa-list">
      ${HUB() ? ROW("hub", "📌", "المهم للامتحان", hubSub(), "pa-hot") : ""}
      ${ROW("cmp", "⚖️", "قارن وميّز", `${pl(nT, "جدول")} من الملازم + «هاي لو هاي؟»`)}
      ${ROW("hand", "📄", "الملازم", TH() ? "ملازم كل الأقسام بـ«دفتري» — والبحث بالبطاقات" : "السبعة بـ«دفتري» ويّا صورها الأصلية — وبيها البحث")}
    </div>`, null, false, { root: "study" });
  bindGo(R, studyTab);
}
function labRow(s) {
  const t = tOf(D, s.k) || {}, m = Math.round(s.m * 100), nT = (t.tb || []).length;
  if (soon(s.k)) return `<button type="button" class="pa-lab pk-c" data-go="lab:${s.k}"${lcv(s.k)} style="opacity:.6"><span class="pa-no" dir="ltr">${two(s.lab)}</span>
    <span class="pa-lt"><b dir="ltr">${esc(t.n || s.k)}</b><small>${soonS(s.k)}</small></span><em>🕓</em></button>`;
  return `<button type="button" class="pa-lab pk-c ${s.m >= MASTER ? "ok" : ""}" data-go="lab:${s.k}"${lcv(s.k)}><span class="pa-no" dir="ltr">${two(s.lab)}</span>
    <span class="pa-lt"><b dir="ltr">${esc(t.n || s.k)}</b><small>${IN(s.n)}${s.ns ? ` · ${s.ks}/${s.ns} ${TH() ? "عرفتها" : "صورة"}` : ""}${nT ? ` · ${pl(nT, "جدول")}` : ""}${s.rv ? " · قريته" : ""}</small><i class="pa-bar"><u style="width:${m}%"></u></i></span>
    <em dir="ltr">${s.m >= MASTER ? "✓" : `${m}%`}</em></button>`;
}

/* ---------- 🎯 اختبر: Spot · Short essay · بطاقات · جولة سريعة · «هاي لو هاي؟» · المراجعة ---------- */
function testTab() {
  if (TH()) return testTh();
  const x = st(D.id), P = prog(D.id), r = ready(D, x, P), wrong = wrongOf(D, x, P), mc = MB.counts(SK());
  const nI = D.items.length, nS = D.items.filter(spotable).length, kS = r.L.reduce((a, s) => a + s.ks, 0), nQ = D.items.reduce((a, it) => a + qsOf(D, it).length, 0), nL = D.topics.reduce((a, t) => a + (t.lk || []).length, 0);
  view(`${rootBar("اختبر")}
    <header class="pa-mast sm"><p class="pa-kick pk-c" dir="ltr"${tcv("🔬")}>Test yourself</p><h1>اختبر نفسك</h1><p class="pa-lede">جولات قصيرة على صور الملازم وأسئلة بشكل الامتحان — اللي تغلط بيه يرجعلك لحد ما تتقنه.</p></header>
    <button type="button" class="pa-feat pk-c" data-go="tk" id="pk-tkgo"${tcv("🎯")}><span class="pa-kick" dir="ltr">Test</span><b>ابدي جولة</b><small>تختار المختبر ونوع الأسئلة: Spot · Short essay${hasCom() ? " · Commons" : ""} · بطاقات${nL ? " · هاي لو هاي؟" : ""}</small><i class="pa-bar"><u style="width:${nS ? Math.round((kS / nS) * 100) : 0}%"></u></i><em dir="ltr">${kS}/${nS}</em></button>
    <h3 class="pa-h"><span>راجع</span></h3>
    <div class="pa-list">
      ${ROW("wrong", "🔁", "راجع أغلاطك", [wrong ? `${pl(wrong, "سؤال")} ما عرفته` : "", mc.due ? `${pl(mc.due, "غلطة")} مستحقة بالدفتر` : ""].filter(Boolean).join(" · ") || "اللي ما عرفته + دفتر أغلاطي", wrong || mc.due ? "pa-hot" : "")}
    </div>`, null, false, { root: "test" });
  bindGo(R, testTab);
}

// 📚 النظري: «شنو هذا؟» (الوصف ← الاسم) والبطاقات هسة، وMCQ بشكل الامتحان بعد ما ندرس أسئلة السنوات (حسن 22/12)
function testTh() {
  const x = st(D.id), P = prog(D.id), r = ready(D, x, P), wrong = wrongOf(D, x, P), mc = MB.counts(SK());
  const nS = D.items.filter(spotable).length, kS = r.L.reduce((a, s) => a + s.ks, 0), nL = D.topics.reduce((a, t) => a + (t.lk || []).length, 0);
  view(`${rootBar("اختبر")}
    <header class="pa-mast sm"><p class="pa-kick pk-c" dir="ltr"${tcv("🔬")}>Test yourself</p><h1>اختبر نفسك</h1><p class="pa-lede">جولات قصيرة: تشوف الوصف وتتذكّر شنو هو — اللي تغلط بيه يرجعلك لحد ما تتقنه.</p></header>
    <button type="button" class="pa-feat pk-c" data-go="tk" id="pk-tkgo"${tcv("🎯")}><span class="pa-kick" dir="ltr">Test</span><b>ابدي جولة</b><small>تختار القسم ونوع الأسئلة: شنو هذا؟${MQ().length ? " · MCQ" : ""} · بطاقات${nL ? " · هاي لو هاي؟" : ""}</small><i class="pa-bar"><u style="width:${nS ? Math.round((kS / nS) * 100) : 0}%"></u></i><em dir="ltr">${kS}/${nS}</em></button>
    ${MQ().length ? "" : `<p class="muted small">✍️ أسئلة MCQ تنزل بعد ما ندرس أسئلة السنوات — بنفس نمطها.</p>`}
    <h3 class="pa-h"><span>راجع</span></h3>
    <div class="pa-list">
      ${ROW("wrong", "🔁", "راجع أغلاطك", [wrong ? `${pl(wrong, "سؤال")} ما عرفته` : "", mc.due ? `${pl(mc.due, "غلطة")} مستحقة بالدفتر` : ""].filter(Boolean).join(" · ") || "اللي ما عرفته + دفتر أغلاطي", wrong || mc.due ? "pa-hot" : "")}
    </div>`, null, false, { root: "test" });
  bindGo(R, testTab);
}

/* ---------- 🏛️ امتحن: الموعد · التجريبي بالقاعة · الخطة · تفاصيل الامتحان · نتائجك ---------- */
function examTab() {
  const x = st(D.id), ex = EX && EX.x, Pl = planOf(D, ex), run = runOf(D), M = (x.m || []).slice(0, 5), go = !!(run && run.at && !run.done), td = Pl && !Pl.over ? Pl.days[0] : null;
  const teaser = !td ? "" : td.kind === "exam" ? "اليوم امتحانك: مراجعة خفيفة" : td.kind === "review" ? "اليوم: مراجعة + تجريبي" : `اليوم: ${td.labs.map((k) => `${LK(k)}`).join(" · ")}${td.both ? " + تجريبي" : ""}`;
  view(`${rootBar("امتحن")}
    <header class="pa-mast sm"><p class="pa-kick pk-c" dir="ltr"${tcv("🏛️")}>The exam</p><h1>امتحن</h1>
      ${ex ? `<div class="pa-when"><div><b>${whenTxt(ex)}</b><small>${D.mast && D.mast.s ? esc(D.mast.s) : "المكان يتحدد لاحقاً · 12 سؤال على الداتا شو"}</small></div>${cdNum(ex)}</div>` : `<p class="pa-lede">موعد الامتحان بعده ما نزل بالجدول.</p>`}</header>
    ${!MOK() ? `<button type="button" class="pa-cta" disabled><span class="pa-kick" dir="ltr">Mock exam · ${EXN()} MCQ</span><b>امتحان تجريبي كامل</b><small>🕓 ينزل ويا أسئلة MCQ: ${EXN()} سؤال بتوزيع البلو برنت ووقت الامتحان، والنتيجة تبين بأي قسم راحت الدرجات</small><i>${I.exam}</i></button>` : TH() ? `<button type="button" class="pa-cta" data-go="mock"><span class="pa-kick" dir="ltr">Mock exam · ${EXN()} MCQ</span><b>${go ? "كمّل امتحانك التجريبي" : "امتحان تجريبي كامل"}</b><small>${go ? "وقته يمشي من بديت" : `${EXN()} سؤال بتوزيع البلو برنت و${((D.exam || {}).min) || 120} دقيقة — الأجوبة والنتيجة بكل قسم بالأخير`}</small><i>${I.exam}</i></button>` : `<button type="button" class="pa-cta" data-go="mock"><span class="pa-kick" dir="ltr">Mock exam · 3D hall</span><b>${go ? "كمّل امتحانك التجريبي" : "امتحان تجريبي بالقاعة"}</b><small>${go ? "بالقاعة — وقته يمشي من بديت" : "كأنك بالقاعة والسؤال على الداتا شو: 12 سؤال بنص ساعة، وبالأخير الأجوبة النموذجية و«صحّحلي»"}</small><i>${I.exam}</i></button>`}
    <div class="pa-list">
      ${Pl && !Pl.over ? ROW("plan", "🗓️", "خطتي لحد الامتحان", esc(teaser)) : ""}
      ${ROW("info:fmt", "📝", "تفاصيل الامتحان", `الموعد · شكل الامتحان · ${TH() ? "البلو برنت" : "شلون تجاوب"} · المادة (${pl(D.topics.length, "مختبر")})`)}
    </div>
    ${M.length ? `<h3 class="pa-h"><span>نتائجك التجريبية</span><small>آخر ${M.length}</small></h3><ol class="pa-res">${M.map((m) => `<li><span>${DAYS[new Date(m.at).getDay()]} <bdi dir="ltr">${dm(m.at)}</bdi></span><b dir="ltr">${m.sc}<small>/${m.tot}</small></b></li>`).join("")}</ol>` : ""}`, null, false, { root: "exam" });
  bindGo(R, examTab);
}
const ROOTS = { home: () => home(), study: () => studyTab(), test: () => testTab(), exam: () => examTab() };

/* ---------- 🧪 صفحة المختبر: كل طرق دراسته ---------- */
function labPage(k, back = studyTab) {
  const x = st(D.id), P = prog(D.id), s = labStat(D, k, x, P), t = tOf(D, k), here = () => labPage(k, back), m = Math.round(s.m * 100);
  const L = D.topics.map((q) => q.k), i = L.indexOf(k), nT = (t.tb || []).length, nL = (t.lk || []).length, nC = itemsOf(D, k).filter((it) => it.s).length;
  const PQ = PAST(D).filter((q) => q.t === k), nPq = PQ.length, dPq = PQ.filter((q) => (x.pq || {})[q.id]).length, nC2 = itemsOf(D, k).filter((it) => it.s || it._h).length;
  view(`${bar(`${LT(s)}`, `<bdi dir="ltr">${m}%</bdi>`)}
    <header class="pa-labh px-lh pk-c"${lcv(k)}><p class="pa-no" dir="ltr">${two(s.lab)}</p><h2 dir="ltr">${esc(t.n)}</h2>${t.hand ? `<small class="pk-hand" dir="ltr">${esc(t.hand)}</small>` : ""}
      <div class="pa-figs">${s.rv ? `<div><b>✓</b><span>قريته</span></div>` : `<div><b>—</b><span>قريته</span></div>`}${fig3("فهمتها", s.nu, s.n, "📖")}${s.ns ? fig3(TH() ? "شنو هذا؟" : "Spot", s.ks, s.ns, "🔬") : ""}${s.ne ? fig3("Essay", s.ke, s.ne, "✍️") : ""}</div>
      <i class="pa-bar"><u style="width:${m}%"></u></i></header>
    ${t.ov ? `<p class="pk-ov" dir="ltr">${esc(t.ov)}</p>` : ""}
    <h3 class="pa-h"><span>ادرسه بهالطرق</span></h3>
    <div class="px-sts pa-list">
      ${STEP(`data-go="learn:${k}"`, "📖", "اقرأ المختبر", `الفكرة الكبيرة + ${IN(s.n)} بترتيب الملزمة${nT ? ` + ${pl(nT, "جدول")}` : ""}`, s.rv ? "✓" : "", s.rv ? "" : "hot")}
      ${hubSecHas(k) ? STEP(`data-go="hub:${k}" id="pk-hub"`, "📌", "المهم للامتحان", hubSecSub(k)) : ""}
      ${STEP(`data-go="tk:${k}" id="pk-tk"`, "🎯", "اختبرني", tkSub(k, s), s.ns && s.ks === s.ns ? "✓" : "", nPq && !dPq ? "hot" : "")}
    </div>
    <div class="pa-mini" aria-label="الملازم">${(D.xf || []).filter((f) => f.pg && f.pg[k]).map((f) => `<button type="button" class="pk-c" data-xf="${esc(f.id)}" data-pg="${f.pg[k]}"${tcv("📄")}>${I.doc}<span>${esc(f.s || f.t)}</span></button>`).join("")}<span id="pk-ho" hidden></span>${PV() ? YT(t.n, true) : ""}</div>
    <div class="pa-pn">${i > 0 ? `<button type="button" class="pa-link" data-go="lab:${L[i - 1]}">→ ${LK(L[i - 1])}</button>` : "<span></span>"}${i < L.length - 1 ? `<button type="button" class="pa-link" data-go="lab:${L[i + 1]}">${LK(L[i + 1])} ←</button>` : ""}</div>`, back);
  bindGo(R, here); $$(".pa-pn [data-go]", R).forEach((b) => (b.onclick = () => { const kk = b.dataset.go.split(":")[1]; soon(kk) ? toast(soonT(kk)) : labPage(kk, back); }));
  const vn = VN;
  (TH() ? lecsFor(k) : lecFor(k).then((l) => (l ? [l] : []))).then((L) => { const el = $("#pk-ho", R); if (!L.length || !el || vn !== VN) return;   // النظري: القسم بيه أكثر من ملزمة ← صفحة ملازمه
    el.outerHTML = L.length > 1 ? `<button type="button" class="pk-c" data-go="hand:${esc(k)}"${tcv("📄")}>${I.doc}<span>الملازم (${L.length})</span></button>` : `<button type="button" class="pk-c" data-lec="${esc(L[0].id)}"${tcv("📄")}>${I.doc}<span>الملزمة</span></button>`; bindLec(R); bindGo($(".pa-mini", R), here); }).catch(() => {});
}

/* ---------- 📖 اقرأ المختبر: الفكرة الكبيرة + كل حالة بترتيب الملزمة + الجداول ---------- */
const FLD = [["g", "Gross"], ["m", "Microscopic"], ["c", "Cause"], ["p", "ليش؟"], ["x", "Key points"], ["tr", "الفخ"]];
const lbl = (l) => `<span dir="${/[a-z]/i.test(l) ? "ltr" : "rtl"}">${l}</span>`;
const ET = (s) => `data-eli-text="${esc(s.slice(0, 1800))}"${s.length > 1800 ? ` data-trl-text="${esc(s)}"` : ""}`;   // 🧒 لحد 1800 حرف · 🌐 الترجمة تاخذ الكلام كله
const ELT = (it) => [it.i ? `Image/case: ${it.i}` : "", ...FL().filter(([f]) => it[f]).map(([f, l]) => `${l}: ${tx(it[f])}`), ...(it.q || []).map(([v, q, a]) => `${v} — ${q} ${a}`)].filter(Boolean).join("\n");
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
  const lab = TH() ? "Clue" : pq ? "وصف الصورة" : isHisto(D, it) ? (it.t === "gen" ? "Patient / karyotype" : "Image") : "Case";
  return (hasImg(it) ? fig(it) : "") + (it.i && !hid ? `<p class="pk-img ${big ? "big" : ""}" dir="ltr"><span>${lab}</span>${esc(it.i)}</p>` : "");
};
const descLater = (it) => (picQ(D, it) && it.i && !it.g && !it.m ? `<p class="pk-img later" dir="ltr"><span>وصف الصورة</span>${esc(it.i)}</p>` : "");
function itemCard(it, n, u, noPq = false) {
  return `<article class="px-li pk-it pk-c"${lcv(it.t)} data-id="${esc(it.id)}" data-eli data-eli-id="${esc(`px.${D.id}:i:${it.id}`)}"${hasImg(it) ? " data-eli-img" : ""} ${ET(`${it.n}\n${ELT(it)}`)} data-eli-ctx="${esc(`${CX()} · ${topicOf(D, it).n}`)}">
    <p class="stn-kind">${n} · ${esc(topicOf(D, it).n)}${it.s ? `<span class="stn-tag imp">⭐ شائع</span>` : ""}${it._h ? `<span class="stn-tag rep">🔁 إجت ×${it._h}</span>` : ""}</p>
    <h4 class="pk-n" dir="ltr">${esc(it.n)}</h4>
    ${TH() ? "" : descBox(it)}
    ${FL().filter(([f]) => it[f]).map(([f, l]) => `<div class="pk-f ${f === "tr" ? "tr" : ""}" data-f="${f}">${lbl(l)}${fB(it[f], "px-ans")}</div>`).join("")}
    ${(it.q || []).map(([v, q, a, o]) => `<div class="pk-f pk-qa" data-f="${FC[v] || "q"}"><span dir="ltr">${esc(v)}</span><p dir="ltr"><b>${esc(q)}</b></p><p dir="ltr" class="px-ans">${esc(a)}</p>${o ? `<small class="pk-o">ℹ️ هذا الجواب مو مكتوب بالملزمة — تأكد منه</small>` : ""}</div>`).join("")}
    ${it.fx ? `<p class="stn-fix" dir="rtl">⚠️ ${AR(it.fx)}</p>` : ""}${it.pg && PV() ? `<div class="pk-fg" data-figs hidden data-noeli></div>` : ""}${it.pg ? (PV() ? `<p class="pk-pg" dir="ltr"><button type="button" class="pk-pgb" data-pv aria-expanded="false" data-noeli>📄 ${esc(it.pg)}</button>${YT(it.n)}</p>` : `<p class="pk-pg" dir="ltr">📄 ${esc(it.pg)}</p>`) : ""}
    ${xsBox(it)}
    <div class="pk-ia"><button type="button" class="btn sm pk-u ${u ? "on" : ""}" data-u="${esc(it.id)}">${u ? "✓ فهمتها" : "فهمتها؟"}</button>${qsOf(D, it).length ? `<button type="button" class="btn sm ghost" data-go="item:${esc(it.id)}">تمرّن عليها</button>` : ""}${it._h && !noPq ? `<button type="button" class="btn sm ghost" data-go="pqi:${esc(it.id)}">أسئلتها السابقة (${it._h})</button>` : ""}</div></article>`;
}
function bindU(el) {
  $$("[data-u]", el).forEach((b) => (b.onclick = () => { const id = b.dataset.u, on = !b.classList.contains("on"); put(D.id, (y) => { if (on) y.u[id] = Date.now(); else delete y.u[id]; }); b.classList.toggle("on", on); b.textContent = on ? "✓ فهمتها" : "فهمتها؟"; }));
}
const tableHTML = (tb) => `<div class="pk-tbo ${tb.c.length >= 4 ? "wide" : ""}" data-eli ${ET(`${tb.t}\n${[tb.c.join(" | "), ...tb.r.map((r) => r.join(" | "))].join("\n")}`)} data-eli-ctx="${esc(CX())}"><h4 class="pk-tbt" dir="ltr">${esc(tb.t)}</h4><div class="pk-tbw" dir="ltr"><table class="pk-tb" dir="ltr" aria-label="${esc(tb.t)}">
  <thead><tr>${tb.c.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${tb.r.map((r) => `<tr>${r.map((v, j) => (j ? `<td>${esc(v)}</td>` : `<th scope="row">${esc(v)}</th>`)).join("")}</tr>`).join("")}</tbody></table></div>${tb.c.length >= 4 ? `<div class="pk-rw" dir="ltr">${tb.r.map((r) => `<div class="pk-rc"><b>${esc(r[0])}</b><dl>${tb.c.slice(1).map((h, j) => (r[j + 1] && r[j + 1] !== "—" ? `<dt>${esc(h)}</dt><dd>${esc(r[j + 1])}</dd>` : "")).join("")}</dl></div>`).join("")}</div>` : ""}</div>`;
function bigIdea(t) {
  if (!t.ov && !(t.fl || []).length && !(t.ki || []).length) return "";
  return `<section class="pk-big" data-eli data-eli-id="${esc(`px.${D.id}:t:${t.k}`)}" ${ET([t.ov, ...(t.fl || []), ...(t.ki || []).map(([a, b]) => `${a}: ${b}`)].filter(Boolean).join("\n"))} data-eli-ctx="${esc(`${CX()} · ${t.n}`)}">
    <h3>الفكرة الكبيرة</h3>${t.ov ? String(t.ov).replace(/([.;])\s+(?=[A-Z])/g, "$1\u0000").split("\u0000").map((x) => { const m = x.match(/^([A-Z][\w\s/&()-]{1,38}):\s(.+)$/s); return `<p dir="ltr">${m ? `<b>${esc(m[1])}:</b> ${chain(m[2])}` : chain(x)}</p>`; }).join("") : ""}
    ${(t.fl || []).length ? `<ol class="pk-fl" dir="ltr">${t.fl.map((s) => `<li>${rich(s)}</li>`).join("")}</ol>` : ""}
    ${(t.ki || []).length ? `<dl class="pk-ki" dir="ltr">${t.ki.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd class="px-ans">${rich(b)}</dd></div>`).join("")}</dl>` : ""}</section>`;
}
// 🔎 دوّر بالملازم السبعة: اسم حالة أو صفة (Russell، caseous، Auer…) ← الحالة كاملة بمكانها (بالتلفون، صفر قراءات)
const FOLD = (s) => String(s || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/['’`]/g, "");
function findView(back = home) {
  let q0 = ""; try { q0 = sessionStorage.getItem("mucom50.pxq") || ""; } catch {}
  view(`${bar("🔎 دوّر بالملازم")}
    <div class="pk-fd"><input id="pk-q" class="os-in" type="search" dir="auto" maxlength="60" autocomplete="off" enterkeyhint="search" placeholder="${TH() ? "مصطلح أو دوا… مثلاً agonist، half-life" : "اسم حالة أو صفة… مثلاً Russell، caseous، Auer"}" value="${esc(q0)}"></div>
    <div class="chips pk-chips" id="pk-qs">${(D.find || ["granuloma", "necrosis", "thrombus", "Down", "anemia", "leukemia", "metastasis"]).map((w) => `<button class="chip" data-w="${w}" dir="ltr">${w}</button>`).join("")}</div>
    <p class="muted small" id="pk-qn" aria-live="polite"></p><div class="px-lrn" id="pk-qr"></div>`, back);
  const inp = $("#pk-q", R), out = $("#pk-qr", R), nn = $("#pk-qn", R), x = st(D.id);
  const IX = D.items.map((it) => [it, FOLD(it.n), FOLD([it.i, ...FL().map(([f]) => tx(it[f])), ...(it.q || []).map((q) => `${q[1]} ${q[2]}`), topicOf(D, it).n].join(" "))]);
  // 📋 الجداول (صف لكل نتيجة) و✍️ أسئلة السنوات — بس مادة هالخانة (حسن 30/12)
  const TX = D.topics.flatMap((t) => (t.tb || []).flatMap((tb) => tb.r.map((r) => [t, tb, r, FOLD(`${tb.t} ${r.join(" ")}`)])));
  const MX = MQ().map((q) => [q, FOLD(`${q.q} ${q.o.join(" ")}`)]);
  let tm = 0;
  const run = () => {
    const q = FOLD(inp.value.trim()); try { sessionStorage.setItem("mucom50.pxq", inp.value.trim()); } catch {}
    if (q.length < 2) { out.innerHTML = ""; nn.textContent = TH() ? `${IN(D.items.length)} — اكتب حرفين أو أكثر` : `${D.items.length} حالة بالملازم السبعة — اكتب حرفين أو أكثر`; return; }
    const W = q.split(/\s+/).filter(Boolean);
    const hit = IX.map(([it, n, t]) => { if (!W.every((w) => n.includes(w) || t.includes(w))) return null; return [it, (n.startsWith(q) ? 4 : 0) + (n.includes(q) ? 3 : 0) + W.filter((w) => n.includes(w)).length + (it.s ? 0.5 : 0)]; })
      .filter(Boolean).sort((a, b) => b[1] - a[1] || labNo(D, a[0].t) - labNo(D, b[0].t));
    nn.textContent = hit.length ? `${TH() ? IN(hit.length) : `${hit.length} حالة`}${hit.length > 12 ? " — هذني أقرب 12" : ""}` : `ماكو ${TH() ? "بطاقة" : "حالة"} بهالكلمة — جرّب كلمة ثانية أو الاسم بالإنگليزي`;
    const th = TX.filter((r) => W.every((w) => r[3].includes(w))).slice(0, 8), mh = MX.filter((r) => W.every((w) => r[1].includes(w))).slice(0, 8);
    if (!hit.length && (th.length || mh.length)) nn.textContent = "ماكو بطاقة بهالكلمة — بس لگيتها بالجداول أو الأسئلة تحت";
    out.innerHTML = hit.slice(0, 12).map(([it], i) => itemCard(it, `${LK(it.t)}`, !!x.u[it.id])).join("")
      + (th.length ? `<h3 class="pa-h"><span>📋 بالجداول</span><small>${th.length}</small></h3>${th.map(([t, tb, r]) => tableHTML({ ...tb, r: [r], t: `${tb.t} · ${t.n}` })).join("")}` : "")
      + (mh.length ? `<h3 class="pa-h"><span>✍️ بأسئلة السنوات</span><small>${mh.length}</small></h3>${mh.map(([q]) => `<div class="pk-sec" dir="ltr"><p><b>${esc(q.q)}</b></p><p>✓ ${esc(q.o[q.a])}</p><p class="muted small" dir="rtl">${esc(LK(q.t))}${mqSrc(q) ? ` · 📜 ${esc(mqSrc(q))}` : ""}</p></div>`).join("")}` : "");
    bindFig(out); bindU(out); bindGo(out, () => findView(back));
  };
  inp.oninput = () => { clearTimeout(tm); tm = setTimeout(run, 160); };
  inp.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); inp.blur(); run(); } };
  $$("[data-w]", R).forEach((b) => (b.onclick = () => { inp.value = b.dataset.w; run(); }));
  run();
}
const pgOf = (it) => { const m = String((it && it.pg) || "").match(/^(.*?)\s*·\s*p\.?\s*(\d+)/i); return m ? [m[1].trim(), +m[2]] : null; };
function learn(k, back = () => labPage(k)) {
  const t = tOf(D, k), x = st(D.id), L = D.topics.map((q) => q.k), nx0 = L[L.indexOf(k) + 1], nxt = nx0 && !soon(nx0) ? nx0 : "";
  const secs0 = Array.isArray(t.sec) && t.sec.length ? t.sec : [["", itemsOf(D, k).map((i) => i.id)]];
  // 📑 حد فاصل بين المحاضرات (حسن 1/1: «نوضح شنو ينتمي محاضرة اولى وشنو ثانية»): إذا كل بطاقة بيها «<ملزمة> · p N» ومن أكثر من ملزمة
  //    ← البطاقات تتجمّع حسب الملزمة (بترتيبها ثم رقم الصفحة)، وعنوان الموضوع (sec) يطلع عنوان صغير جوّا المحاضرة. وإلا مثل ما چان.
  const all = secs0.flatMap(([h, ids]) => ids.map((id) => [byId(D, id), h])).filter(([i]) => i);
  const LX = all.length && all.every(([i]) => pgOf(i)) ? [...new Set(all.map(([i]) => pgOf(i)[0]))] : [];
  const lecK = (l) => { const m = l.match(/^(.*?)\s*(\d+)$/) || [, l, 0]; return [LX.findIndex((x) => x.startsWith(m[1])), +m[2]]; };
  const lecs = LX.length > 1 ? LX.slice().sort((a, b) => { const [p, q] = lecK(a), [r, s2] = lecK(b); return p - r || q - s2; }) : null;
  const G = lecs ? lecs.map((l) => all.filter(([i]) => pgOf(i)[0] === l).sort((a, b) => pgOf(a[0])[1] - pgOf(b[0])[1])) : null;
  const secs = G ? lecs.map((l, j) => [l, G[j].map(([i]) => i.id)]) : secs0;
  let n = 0;
  const lecBlock = (l, j) => { const g = G[j], P = g.map(([i]) => pgOf(i)[1]); let sh = "";
    return `<section class="pk-lec"><h3 class="pk-lech pk-anc" id="pk-s${j}"><span class="pk-lecn">${TH() ? "المحاضرة" : "الملزمة"} ${j + 1}</span><b dir="ltr">${esc(l)}</b><small>${pl(g.length, TH() ? "بطاقة" : "حالة")} · ص ${Math.min(...P)}${Math.max(...P) > Math.min(...P) ? `–${Math.max(...P)}` : ""}</small></h3>
      ${g.map(([it, h]) => `${h && h !== sh ? `<h4 class="pk-sub" dir="ltr">${esc((sh = h))}</h4>` : ""}${itemCard(it, ++n, !!x.u[it.id])}`).join("")}</section>`; };
  view(`${bar(`📖 ${LT(t)}`)}
    <div class="px-lrnh"><h2 dir="ltr">${esc(t.n)}</h2>
      <label class="switch"><input type="checkbox" id="pk-hd"><i></i><span>خبّي الأجوبة — اضغط الجواب حتى يبين</span></label></div>
    ${jumpBar(t, secs)}
    <div class="px-lrn" id="pk-lrn">
      ${bigIdea(t)}
      ${G ? lecs.map(lecBlock).join("") : secs.map(([h, ids], j) => { const I = ids.map((id) => byId(D, id)).filter(Boolean); if (!I.length) return "";
        return `${h ? `<h3 class="px-h pk-anc" id="pk-s${j}">${esc(h)} <small>${I.length}</small></h3>` : ""}${I.map((it) => itemCard(it, ++n, !!x.u[it.id])).join("")}`; }).join("")}
      ${(t.tb || []).length ? `<h3 class="px-h pk-anc" id="pk-stb">جداول المقارنة <small>${t.tb.length}</small></h3>${t.tb.map(tableHTML).join("")}` : ""}
    </div>
    <div class="px-lrnf" id="pk-lrnf"></div>`, back);
  bindFig(R); bindU(R); bindGo($("#pk-lrn", R), () => learn(k, back)); bindJump(R); ZB.load(D);
  $("#pk-hd", R).onchange = (e) => $("#pk-lrn", R).classList.toggle("px-hide", e.target.checked);
  const foot = () => {
    const f = $("#pk-lrnf", R), y = st(D.id), rv = !!(y.rv || {})[k]; if (!f) return;
    if (t.more) { f.innerHTML = `<p class="pk-more">🕓 ${esc(t.more)}</p>`; return; }   // 📚 قسم نازل نصّه (t.more): المراجعة والتأشير بعد ما يكمل
    f.innerHTML = rv ? `<p class="px-ok">✓ قريت ${LT(t)} — هسة اختبر نفسك</p><div class="stn-row"><button class="btn primary" data-go="spot:${k}">${TH() ? "🎯 شنو هذا؟ — اختبرني" : "اختبرني بصوره"}</button>${nxt ? `<button class="btn" data-go="learn:${nxt}">${LK(nxt)} ←</button>` : ""}</div>`
      : `<button class="btn primary block" id="pk-rv">✓ خلصت قراءة ${LT(t)}</button>`;
    if (TH()) f.innerHTML = TWX(f.innerHTML);
    bindGo(f, () => labPage(k));
    const b = $("#pk-rv", f); if (b) b.onclick = () => { put(D.id, (y) => { y.rv = { ...(y.rv || {}), [k]: Date.now() }; }); foot(); };
  };
  foot();
}

// شريط القفز: الأقسام (بأسمائها بالملزمة) + الجداول — يطلع إذا اكو أكثر من مكان واحد
function jumpBar(t, secs) {
  const S = secs.map(([h, ids], j) => [h, j, ids.length]).filter(([h, , n]) => h && n), tb = (t.tb || []).length;
  if (S.length + (tb ? 1 : 0) < 2) return "";
  return `<nav class="pk-jump" aria-label="أقسام المختبر">${S.map(([h, j]) => `<button type="button" data-j="pk-s${j}" dir="ltr">${esc(h)}</button>`).join("")}${tb ? `<button type="button" data-j="pk-stb">الجداول</button>` : ""}</nav>`;
}
function bindJump(el) { $$("[data-j]", el).forEach((b) => (b.onclick = () => { const a = $("#" + b.dataset.j, el); if (a) a.scrollIntoView({ block: "start", behavior: "smooth" }); })); }

/* ---------- 🧈 «زبدة القسم»: أهم أسطر القسم حرفياً (js/zbda.js) — للمراجعة بعد القراءة وليلة الامتحان ---------- */
async function zbView(k, back = home) {
  const T = D.topics.filter((t) => !soon(t.k)); if (!T.length) return home();
  if (!k || !T.some((t) => t.k === k)) k = T[0].k;
  put(D.id, (y) => { y.zb = Date.now(); });
  const draw = () => {
    const t = tOf(D, k), L = ZB.top(D, k), i = T.findIndex((q) => q.k === k), nx = T[i + 1], here = () => zbView(k, back), ask = L.filter((r) => r.h).length;
    view(`${bar(`🧈 زبدة ${LT(t)}`)}
      <div class="px-lrnh"><h2>🧈 زبدة <bdi dir="ltr">${esc(LT(t))}</bdi></h2><p class="zb-s">${L.length ? `شنو أحفظ من الأخير — أهم ${pl(L.length, "سطر")}${ask ? "، واللي إجا بأسئلة السنوات أول" : ""}. هاي البداية، والامتحان من الملزمة كلها.` : ""}</p>
        ${L.length ? `<label class="switch"><input type="checkbox" id="pk-hd"><i></i><span>خبّي الأسطر — تذكّرها وبعدين اضغط السطر</span></label>` : ""}</div>
      ${T.length > 1 ? `<nav class="pk-jump zb-tabs" aria-label="الأقسام">${T.map((q) => `<button type="button" data-zk="${esc(q.k)}" class="${q.k === k ? "on" : ""}" ${q.k === k ? `aria-current="page"` : ""} dir="ltr">${esc(LT(q))}</button>`).join("")}</nav>` : ""}
      <div id="pk-lrn">${L.length ? ZB.list(L, D) : `<div class="empty"><p>${isOff() ? "📶 الزبدة تحتاج نت أول مرة، وبعدها تبقى بتلفونك." : "🕓 زبدة هذا القسم بعدها دا تتجهّز."}</p></div>`}</div>
      ${L.length ? `<p class="stn-note">الأسطر من بطاقات القسم حرفياً — اضغط اسم البطاقة تفتحها كاملة. الاختيار: الأسطر اللي جاوبت أسئلة السنوات من ملفاتكم أول، وبعدها اللي عليها أسئلة بنفس نمطها.</p>` : ""}
      ${nx ? `<div class="pa-pn"><span></span><button type="button" class="pa-link" data-zk="${esc(nx.k)}">زبدة ${esc(LT(nx))} ←</button></div>` : ""}`, back);
    const h = $("#pk-hd", R); if (h) h.onchange = (e) => $("#pk-lrn", R).classList.toggle("px-hide", e.target.checked);
    $$("[data-zk]", R).forEach((b) => (b.onclick = () => zbView(b.dataset.zk, back)));
    const nv = $(".zb-tabs", R), c = nv && $(".on", nv); if (c) { const a = c.getBoundingClientRect(), b = nv.getBoundingClientRect(); nv.scrollLeft += a.left + a.width / 2 - b.left - b.width / 2; }   // القسم المفتوح بنص الشريط (بالعرض بس — الطول يبقى بمكانه حتى الرجوع يرجّع لنفس المكان)
    bindGo(R, here);
  };
  if (!ZB.ready(D)) { view(`${bar(`🧈 زبدة ${LK(k)}`)}<div class="pa-load"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div>`, back); const vn = VN; await ZB.load(D); if (vn !== VN || !R) return; }
  draw();
}
function toItem(it, back) {   // البطاقة بمكانها بصفحة قسمها
  FWD = true; learn(it.t, back); const el = $(`[data-id="${CSS.escape(it.id)}"]`, R); if (!el) return;
  el.scrollIntoView({ block: "start" }); late(R.scrollTop);
}

/* ---------- 📡 «رادار الامتحان» (📚 الدراسة 24/12 — حسن: «قسم الملخصات وال high yield… والمرشحات وال mcqs بس مو اعتباطا»؛ م26 أصغر تجربة: الأدوية، المراجعة 31/12)
   D.an من تحليل أسئلة السنوات (.github/EXAMMODE.md §2): كل سؤال مربوط بمحاضرته وسطره بالبطاقة ←
   التقرير (rep) · خريطة الحرارة (sec + L[].e = الامتحانات اللي سألت منها) · صفحة لكل محاضرة: الخلاصة (ln = [بطاقة، رقم السطر، بدايته، q انسأل | c مرشح، مصادر | أسباب]) ·
   زوايا السؤال (mx = {c حقول، r [بطاقة، حالات 0 ماكو · 1 بالملزمة · 2 ملفات الأقسام · 3 امتحان، {عمود: أسئلة}]}) · شلون انسألت (pq [سؤال، امتحان] + zq) · جولتها (mq) · المرشحات (C) وجولتها (cq).
   🔒 م16: السطر من البطاقة نفسها (aLines = نفس ترتيب linesOf بالزبدة) — إذا ما يبدي ببدايته المخزونة ما يطلع. وما نكتب «راح تجي»: المرشح يطلع بسببه. */
const AN = () => (TH() && D.an && Array.isArray(D.an.L) && D.an.L.length ? D.an : null);
const anL = (k) => { const A = AN(); return A ? A.L.find((l) => l.k === k) || null : null; };
const aLines = (it) => [...FL().flatMap(([f, l]) => (it[f] ? (Array.isArray(it[f]) ? it[f] : [it[f]]).map((x) => [f, l, String(x)]) : [])), ...(it.q || []).filter((q) => Array.isArray(q) && q.length >= 3).map((q) => ["q", q[0], `${q[1]} ${q[2]}`])];
const aLine = (e) => { const it = byId(D, e[0]); if (!it) return null; const pre = String(e[2] || "");
  if (!e[1]) return it.n.startsWith(pre) ? { it, f: "", l: "", t: it.n } : null;
  const x = aLines(it)[e[1] - 1]; return x && x[2].startsWith(pre) ? { it, f: x[0], l: x[1], t: x[2] } : null; };
const mqBy = () => { if (mqBy.d !== D) { mqBy.m = new Map(MQ().map((q) => [q.id, q])); mqBy.d = D; } return mqBy.m; };
const mqIds = (L) => (L || []).map((x) => mqBy().get(Array.isArray(x) ? x[0] : x)).filter(Boolean);
const anSort = (L) => { const y = st(D.id).mq || {}, r = (q) => (y[q.id] === 0 ? 0 : y[q.id] == null ? 1 : 2); return L.map((q, i) => [q, r(q), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map((z) => z[0]); };   // الغلط ← اللي ما شفته ← الصح، وبنفس ترتيب الدليل
const AS = (c) => ((AN() || {}).src || {})[c] || c;
const ANG = { cl: "Class", moa: "MoA", u: "Uses", ae: "AE", ci: "CI", ix: "Ix", d: "Def", x: "Key", f: "Formula", e: "e.g.", tr: "فخ" };   // أسماء الحقول إنگليزي — بلا تعريب
const ANGL = { use: "Uses", concept: "Concept", moa: "MoA", ae: "Adverse effects", cls: "Identify the drug", ci: "Contraindications", ix: "Interactions", anti: "Antidote" };
const ANR = { a: "نفس البطاقة انسألت من زاوية ثانية", w: "كلمة قوية بالملزمة", h: "محاضرة تنسأل بأغلب الامتحانات", o: "ماكو عليها دليل، وهي بمادة امتحانكم", g: "المصادر العالمية تسأل عنها كثير" };
const anDots = (e) => { const A = AN(), E = e || []; return `<span class="an-dots" role="img" aria-label="${E.length} من ${A.ord.length} امتحانات">${A.ord.map((c) => `<i class="${E.includes(c) ? "on" : ""}"></i>`).join("")}</span>`; };
const anHide = () => `<label class="switch an-sw"><input type="checkbox" id="an-hd"><i></i><span>خبّي الأسطر — تذكّرها وبعدين اضغط السطر</span></label>`;
const anLine = (e, x, more = "") => `<li class="${e[3] === "q" ? "q" : "c"}"><div><button type="button" class="zb-n" data-go="zi:${esc(x.it.id)}" dir="ltr">${esc(x.it.n)}${x.l ? ` · ${esc(x.l)}` : ""}</button><div class="zb-v px-ans" dir="ltr">${rich(x.t)}</div>
  <small class="an-why">${e[3] === "q" ? `🔁 انسأل: ${(e[4] || []).map(AS).join("، ")}` : `🎯 ${[...String(e[4] || "")].map((c) => ANR[c]).filter(Boolean).join(" · ")}`}${more}</small></div></li>`;
const LNM = (l) => (l.a && !/[\u0600-\u06FF]/.test(l.a) ? l.a : l.t);   // الاسم الإنگليزي الأوضح، وإذا عربي (محتوى قديم) = عنوان الملزمة
const NM = (l) => `<bdi dir="ltr">${esc(LNM(l))}</bdi>`;   // اسم المحاضرة إنگليزي مثل الملزمة (حسن 27/12: «التعريب مرفوض نهائياً»)
const anLk = (l) => ` · <button type="button" class="an-lk" data-go="anl:${esc(l.k)}">${NM(l)}</button>`;
const anRow = (l) => `<button type="button" class="an-ht${l.e.length >= 4 ? " hot" : !l.q ? " cold" : ""}" data-go="anl:${esc(l.k)}"><span><b>${NM(l)}</b></span>${anDots(l.e)}<em>${l.q ? pl(l.q, "سؤال") : "ماكو دليل"}</em></button>`;
const anSecB = (t, link = true) => { const A = AN(), s = (A.sec || {})[t.k] || {}, tot = D.topics.reduce((a, q) => a + (+q.w || 0), 0) || 1, L = A.L.filter((l) => l.s === t.k).sort((a, b) => b.e.length - a.e.length || b.q - a.q || b.b - a.b);
  const h = `<b dir="ltr">${esc(t.n)}</b><small>امتحانكم ${pl(+t.w || 0, "سؤال")} (${Math.round(((+t.w || 0) / tot) * 100)}٪) · بالسنين ${s.p || 0}٪</small>`;
  return `<section class="an-sec pk-c"${lcv(t.k)}>${link ? `<button type="button" class="an-sh" data-go="anx:${esc(t.k)}">${h}<em>${I.chev}</em></button>` : `<div class="an-sh">${h}</div>`}${L.map(anRow).join("")}</section>`; };
function anBind(here) { const h = $("#an-hd", R); if (h) h.onchange = (ev) => $$(".an-l", R).forEach((el) => el.classList.toggle("px-hide", ev.target.checked)); bindGo(R, here); }
function anHome(back = home) {
  const A = AN(); if (!A) return home();
  put(D.id, (y) => { y.an = Date.now(); });
  const here = () => anHome(back), n = A.n || {}, T = D.topics.filter((t) => A.L.some((l) => l.s === t.k)).sort((a, b) => (b.w || 0) - (a.w || 0)), cq = mqIds(A.cq);
  const more = (r, i) => `${mqIds(r.ex).length ? `<button type="button" class="pa-link" data-go="anr:${i}">جرّب أمثلتها (${mqIds(r.ex).length}) ${I.chev}</button>` : ""}${(r.go || []).length ? `<div class="an-go">${r.go.map(anL).filter(Boolean).map((l) => `<button type="button" data-go="anl:${esc(l.k)}">${NM(l)}</button>`).join("")}</div>` : ""}`;
  view(`${bar("📡 رادار الامتحان")}
    <header class="pa-mast sm"><p class="pa-kick pk-c" dir="ltr"${tcv("📡")}>Exam radar · ${n.all || 0} past questions</p><h1>رادار الامتحان</h1>
      <p class="pa-lede">درسنا ${pl(n.all || 0, "سؤال")} من ${pl(n.files || 0, "ملف")} (${n.real || 0} منها من امتحانات وكويزات حقيقية)، وربطنا كل سؤال بمحاضرته وسطره بالملزمة. هنا شلون يسألون، ووين تتركز الأسئلة، وشنو المرشح — بالدليل، مو توقّع.</p></header>
    <h3 class="pa-h"><span>📋 التقرير</span><small>${pl(A.rep.length, "نتيجة")}</small></h3>
    <div class="an-rep">${A.rep.map((r, i) => `<details class="an-r"${i < 2 ? " open" : ""}><summary><i aria-hidden="true">${esc(r.i)}</i><b>${esc(r.t)}</b></summary><p>${AR(r.d)}</p>${more(r, i)}</details>`).join("")}</div>
    <h3 class="pa-h"><span>🌡️ خريطة الحرارة</span><small>● = امتحان سأل منها</small></h3>
    <p class="an-key">النقاط بالترتيب: ${A.ord.map((c) => esc(AS(c))).join(" · ")}</p>
    ${T.map((t) => anSecB(t)).join("")}
    <h3 class="pa-h"><span>🎯 المرشحات</span></h3>
    <div class="pa-list">${ROW("anc", "🎯", "المرشحات كلها", `${pl((A.C || []).length, "نقطة")} مرتبة حسب قوة الدليل — كل وحدة بسببها`, "pa-hot")}${cq.length ? ROW("ancq", "✍️", "امتحنّي على المرشحات", `${pl(Math.min(20, cq.length), "سؤال")} — اللي غلطت بيها تروح لدفتر أغلاطك`) : ""}</div>
    <p class="stn-note">التحليل من ملفات أسئلة السنوات اللي عندنا وملازمكم هالسنة. الدكاترة يتبدّلون والأسئلة تتغيّر — هذا أقوى دليل عندنا، والامتحان من الملزمة كلها.</p>`, back);
  anBind(here);
}
function anSec(k, back = anHome) {
  const A = AN(), t = tOf(D, k); if (!A || !t) return home();
  const here = () => anSec(k, back), C = (A.C || []).filter((c) => (anL(c[0]) || {}).s === k).map((c) => [[c[1], c[2], c[3], "c", c[4]], anL(c[0])]).map(([e, l]) => [e, aLine(e), l]).filter((z) => z[1]), cq = mqIds(A.cq).filter((q) => q.t === k);
  view(`${bar(`📡 رادار ${LT(t)}`)}
    ${anSecB(t, false)}
    ${C.length ? `<h3 class="pa-h"><span>🎯 مرشحات القسم</span><small>${pl(C.length, "نقطة")}</small></h3>${anHide()}<ol class="an-l">${C.map(([e, x, l]) => anLine(e, x, anLk(l))).join("")}</ol>` : ""}
    ${cq.length ? `<div class="stn-row"><button class="btn primary" data-go="ancq:${esc(k)}">✍️ امتحنّي على مرشحات القسم (${Math.min(20, cq.length)})</button></div>` : ""}
    <div class="pa-pn"><span></span><button type="button" class="pa-link" data-go="anat">كل الأقسام ${I.chev}</button></div>`, back);
  anBind(here);
}
const anQ = (q, c) => `<article class="an-q"><small>📜 ${esc(AS(c))}${q.n ? ` · سؤال <bdi dir="ltr">${esc(q.n)}</bdi>` : ""}</small><p dir="ltr">${esc(q.q)}</p><ol dir="ltr" type="A">${q.o.map((o) => `<li>${esc(o)}</li>`).join("")}</ol><p class="an-qa px-ans" dir="ltr"><b>${"ABCDE"[q.a]})</b> ${esc(q.o[q.a])}</p></article>`;
function anMx(l) {
  const M = l.mx || {}, C = M.c || [], Rw = (M.r || []).filter((r) => byId(D, r[0]));
  if (!C.length || !Rw.length) return "";
  return `<h3 class="pa-h"><span>🧭 زوايا السؤال</span><small>● انسألت · ○ بالملزمة</small></h3>
    <div class="an-mx" style="--n:${C.length}" role="table" aria-label="زوايا السؤال"><div class="an-mh" role="row"><span></span>${C.map((f) => `<b data-f="${esc(f)}" role="columnheader">${ANG[f] || esc(f)}</b>`).join("")}</div>
    ${Rw.map((r, ri) => { const it = byId(D, r[0]); return `<div class="an-mr" role="row"><button type="button" class="an-mn" data-go="zi:${esc(it.id)}" dir="ltr">${esc(it.n)}</button>${r[1].map((v, ci) => (v ? `<button type="button" class="an-c s${v}" data-f="${esc(C[ci])}" data-ax="${ri}:${ci}" aria-label="${esc(it.n)} · ${ANG[C[ci]] || ""} · ${v === 3 ? "انسألت بامتحان" : v === 2 ? "انسألت بملفات الأقسام" : "بالملزمة وما انسألت"}">${v > 1 ? "●" : "○"}</button>` : `<span class="an-c s0" aria-hidden="true"></span>`)).join("")}</div>`; }).join("")}</div>
    <div class="an-cx" id="an-cx" hidden></div>`;
}
function anMxBind(l, here) {
  const box = $("#an-cx", R), Rw = ((l.mx || {}).r || []).filter((r) => byId(D, r[0])), C = (l.mx || {}).c || [];
  $$(".an-c[data-ax]", R).forEach((b) => (b.onclick = () => {
    const [ri, ci] = b.dataset.ax.split(":").map(Number), r = Rw[ri], it = r && byId(D, r[0]), f = C[ci]; if (!it || !box) return;
    $$(".an-c.on", R).forEach((x) => x.classList.remove("on")); b.classList.add("on");
    const L = aLines(it).filter((x) => x[0] === f).map((x) => x[2]), Q = mqIds((r[2] || {})[ci] || []), lab = (FL().find((x) => x[0] === f) || [])[1] || f;
    box.hidden = false;
    box.innerHTML = `<div class="an-cxh"><b dir="ltr">${esc(it.n)} · ${esc(lab)}</b><button type="button" class="an-cxx" aria-label="سد">✕</button></div>${L.length ? fB(L) : ""}
      ${Q.length ? `<p class="an-cxq">🔁 انسألت من هالزاوية:</p>${Q.map((q) => `<p class="an-cxs" dir="ltr">${esc(q.q)}</p>`).join("")}<button type="button" class="btn sm" id="an-cxr">✍️ حلّها (${Q.length})</button>` : `<p class="an-cxq">${b.classList.contains("s1") ? "🎯 هالزاوية ما انسألت — بس مكتوبة بالملزمة." : "🔁 انسألت من هالزاوية بملفات الأسئلة."}</p>`}
      <button type="button" class="pa-link" data-go="zi:${esc(it.id)}">افتح البطاقة كاملة ${I.chev}</button>`;
    bindGo(box, here); $(".an-cxx", box).onclick = () => { box.hidden = true; b.classList.remove("on"); };
    const rr = $("#an-cxr", box); if (rr) rr.onclick = () => mcqRun(Q, `🔁 ${it.n}`, here);
    box.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }));
}
function anLec(k, back = anHome) {
  const A = AN(), l = anL(k); if (!l) return anHome(back);
  const here = () => anLec(k, back), S = A.L.filter((x) => x.s === l.s), i = S.indexOf(l);
  const LN = (l.ln || []).map((e) => [e, aLine(e)]).filter((z) => z[1]), nq = LN.filter((z) => z[0][3] === "q").length, M = mqIds(l.mq);
  const PQ = [...(l.pq || []).map((x) => [mqBy().get(x[0]), x[1]]), ...mqIds(l.zq).map((q) => [q, "zs"])].filter((z) => z[0]);
  const g = Object.entries(l.g || {}).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([z]) => ANGL[z] || z);
  view(`${bar(`📡 ${LNM(l)}`)}
    <header class="an-lh pk-c"${lcv(l.s)}><p class="pa-kick" dir="ltr">${esc(LK(l.s))}</p><h2 dir="ltr">${esc(LNM(l))}</h2>
      <div class="an-ls">${anDots(l.e)}<span>${l.e.length ? `انسألت بـ${l.e.length} من ${A.ord.length} امتحانات` : "ماكو سؤال امتحان عليها"} · ${pl(l.q, "سؤال")}${l.b ? ` + ${l.b} بملفات الأقسام` : ""}</span></div>
      ${g.length ? `<p class="an-g">أكثر زاوية يسألون منها: <b>${g.join("، بعدها ")}</b></p>` : ""}</header>
    ${LN.length ? `<h3 class="pa-h"><span>📌 الخلاصة</span><small>${nq ? `🔁 ${nq} انسأل · ` : ""}🎯 ${LN.length - nq} مرشح</small></h3>${anHide()}<ol class="an-l">${LN.map(([e, x]) => anLine(e, x)).join("")}</ol>` : ""}
    ${anMx(l)}
    ${PQ.length ? `<h3 class="pa-h"><span>📝 شلون انسألت</span><small>${pl(PQ.length, "سؤال")}</small></h3><div class="an-pq px-hide">${PQ.map(([q, c]) => anQ(q, c)).join("")}</div><p class="stn-note">الجواب مغبّش — اضغطه حتى يبين.</p>` : ""}
    ${M.length || ikR(k).length ? `<div class="stn-row">${M.length ? `<button class="btn primary" data-go="anq:${esc(k)}">✍️ امتحنّي على هالمحاضرة (${Math.min(25, M.length)})</button>` : ""}${ikR(k).length ? `<button class="btn" data-go="ikl:${esc(k)}">🔑 إذا إجاك… (${ikR(k).length})</button>` : ""}</div>` : ""}
    <div class="pa-pn">${i > 0 ? `<button type="button" class="pa-link" data-go="anl:${esc(S[i - 1].k)}">→ ${NM(S[i - 1])}</button>` : "<span></span>"}${i < S.length - 1 ? `<button type="button" class="pa-link" data-go="anl:${esc(S[i + 1].k)}">${NM(S[i + 1])} ←</button>` : ""}</div>`, back);
  anBind(here); anMxBind(l, here);
}
function anCand(back = anHome) {
  const A = AN(); if (!A) return home();
  put(D.id, (y) => { y.anc = Date.now(); });
  const here = () => anCand(back), L0 = (A.C || []).map((c) => [[c[1], c[2], c[3], "c", c[4]], anL(c[0])]).map(([e, l]) => [e, aLine(e), l]).filter((z) => z[1] && z[2]), L = L0, cq = mqIds(A.cq);
  view(`${bar("🎯 المرشحات")}
    <p class="pa-lede sm">مرتبة حسب قوة الدليل: محاضرة تنسأل بأغلب الامتحانات، وبطاقة انسألت من زاوية ثانية، وكلمة قوية بالملزمة (<bdi dir="ltr">first-line, contraindicated, antidote…</bdi>). <b>مو توقّع</b> — هاي أقوى الأدلة، والامتحان من الملزمة كلها.</p>
    ${anHide()}<ol class="an-l">${L.map(([e, x, l]) => anLine(e, x, anLk(l))).join("")}</ol>
    ${cq.length ? `<div class="stn-row"><button class="btn primary" data-go="ancq">✍️ امتحنّي على المرشحات (${Math.min(20, cq.length)})</button></div>` : ""}`, back);
  anBind(here);
}

/* ---------- 🔑 «إذا إجاك… شنو تختار» (حسن 26/12: «تراجع الملازم كلها… تطلع لي إذا إجاك شنو تختار… طريقة الحفظ» — م26 أصغر تجربة: الأدوية، مراجعة 31/12)
   D.ik = {v, L: {<محاضرة الرادار k>: [{c دلالة السؤال (إنگليزي مثل ما يجي بالسؤال), p اللي تختاره (جزء حرفي من السطر), l [بطاقة, سطر, بدايته], m شلون تحفظها (عربي بس), h 1 = انسأل}]}}
   🔒 م16: السطر يطلع من البطاقة حرفياً (aLine — إذا تبدّل ما يطلع)، و«اختار» لازم جزء منه؛ «شلون تحفظها» طريقة تذكّر مكتوب عليها إنها مو من الملزمة.  */
const IK = () => (TH() && D.ik && D.ik.L && Object.keys(D.ik.L).length ? D.ik : null);
const ikLec = (k) => { const A = AN(); return (A && A.L.find((l) => l.k === k)) || null; };
const ikR = (k) => ((IK() || {}).L || {})[k] ? IK().L[k].map((r, n) => ({ ...r, n, k, x: aLine(r.l) })).filter((r) => r.x && r.x.t.includes(r.p)) : [];
const ikAll = () => { const A = AN(); return A ? A.L.flatMap((l) => ikR(l.k).map((r) => ({ ...r, s: l.s }))) : []; };
const ikN = () => ikAll().length;
const ikCard = (r) => `<li class="ik-r${r.h ? " q" : ""}"><p class="ik-k">إذا إجاك</p><p class="ik-c" dir="ltr">${esc(r.c)}</p>
  <div class="ik-a px-ans"><p class="ik-k">اختار</p><p class="ik-p" dir="ltr">${esc(r.p)}</p><p class="ik-t" dir="ltr">${rich(r.x.t)}</p><p class="ik-m">🧠 <b>شلون تحفظها:</b> ${AR(r.m)}</p></div>
  <small class="ik-s"><button type="button" class="zb-n" data-go="zi:${esc(r.x.it.id)}" dir="ltr">${esc(r.x.it.n)}</button>${r.h ? " · 🔁 إجت بأسئلة السنوات" : ""}</small></li>`;
const ikQ = (r, P) => {   // سؤال الجولة: الدلالة ← اختار من «اختار» مال قواعد ثانية بنفس المحاضرة (وبعدين نفس القسم)
  const own = r.p.toLowerCase(), ok = (q) => q && q.toLowerCase() !== own && !own.includes(q.toLowerCase()) && !q.toLowerCase().includes(own);
  const wc = (t) => t.split(/\s+/).length, W = wc(r.p), sc = (z) => (z.x.f === r.x.f ? 2 : 0) + (z.k === r.k ? 2 : z.s === r.s ? 1 : 0) + (Math.abs(wc(z.p) - W) <= 1 ? 1 : 0) + Math.random() * 0.9;   // نفس الحقل (دوا ↔ دوا) ونفس المحاضرة وطول قريب
  const pool = P.filter((z) => z !== r).map((z) => [z.p, sc(z)]).sort((a, b) => b[1] - a[1]).map((z) => z[0]);
  const D3 = []; for (const q of pool) { if (D3.length >= 3) break; if (ok(q) && !D3.some((d) => d.toLowerCase() === q.toLowerCase())) D3.push(q); }
  const o = shuffle([r.p, ...D3]);
  return { id: `ik.${r.k}.${r.n}`, t: r.s, q: r.c, o, a: o.indexOf(r.p), x: `Handout: "${r.x.t}"`, nt: [`🧠 شلون تحفظها: ${r.m}`], src: "ik" };
};
const ikRun = (L, title, back) => { const P = ikAll(); return L.length ? mcqRun(anSort(L.map((r) => ikQ(r, P))).slice(0, 20), title, back) : toast("ماكو قواعد مفتوحة هنا بعد"); };
function ikHome(back = home) {
  const A = AN(); if (!IK() || !A) return home();
  put(D.id, (y) => { y.ikAt = Date.now(); });
  const here = () => ikHome(back), all = ikAll(), nh = all.filter((r) => r.h).length;
  view(`${bar("🔑 إذا إجاك… شنو تختار")}
    <p class="pa-lede sm">من كل الملازم: <b>شنو الكلمة اللي تدلّك بالسؤال ← شنو تختار ← شلون تحفظها</b>. «اختار» من الملزمة حرفياً، و«شلون تحفظها» طريقة تذكّر (مو من الملزمة). الجواب مغبّش — تذكّره وبعدين اضغطه.</p>
    <div class="ik-top"><b>${pl(all.length, "قاعدة")}</b><span>🔁 ${nh} منها إجت بأسئلة السنوات</span></div>
    <div class="stn-row"><button class="btn primary" data-go="ikr">🎮 جولة: الدلالة ← اختار (${Math.min(20, all.length)})</button></div>
    ${D.topics.map((t) => { const L = A.L.filter((l) => l.s === t.k && ikR(l.k).length); if (!L.length) return "";
      return `<section class="an-sec pk-c"${lcv(t.k)}><div class="an-sh"><b dir="ltr">${esc(t.n)}</b><small>${pl(L.reduce((a, l) => a + ikR(l.k).length, 0), "قاعدة")}</small></div>
        ${L.map((l) => { const R0 = ikR(l.k), h = R0.filter((r) => r.h).length; return `<button type="button" class="an-ht" data-go="ikl:${esc(l.k)}"><span><b>${NM(l)}</b></span><em>${pl(R0.length, "قاعدة")}${h ? ` · 🔁 ${h}` : ""}</em></button>`; }).join("")}</section>`; }).join("")}`, back);
  bindGo(R, here);
}
function ikLecView(k, back = ikHome) {
  const l = ikLec(k), L = ikR(k); if (!l || !L.length) return ikHome(back);
  const here = () => ikLecView(k, back), S = AN().L.filter((x) => x.s === l.s && ikR(x.k).length), i = S.indexOf(l);
  view(`${bar(`🔑 ${LNM(l)}`)}
    <header class="an-lh pk-c"${lcv(l.s)}><p class="pa-kick" dir="ltr">${esc(LK(l.s))} · ${esc(l.t)}</p><h2>إذا إجاك… شنو تختار</h2><p class="an-g">${pl(L.length, "قاعدة")}${L.some((r) => r.h) ? ` · 🔁 ${L.filter((r) => r.h).length} إجت بأسئلة السنوات` : ""}</p></header>
    <label class="switch an-sw"><input type="checkbox" id="ik-sh"><i></i><span>اكشف كل الأجوبة</span></label>
    <ol class="ik-l px-hide">${L.map(ikCard).join("")}</ol>
    <div class="stn-row"><button class="btn primary" data-go="ikr:${esc(k)}">🎮 جولة على هالمحاضرة (${Math.min(20, L.length)})</button>${anL(k) ? `<button class="btn" data-go="anl:${esc(k)}">📡 رادارها</button>` : ""}</div>
    <div class="pa-pn">${i > 0 ? `<button type="button" class="pa-link" data-go="ikl:${esc(S[i - 1].k)}">→ ${NM(S[i - 1])}</button>` : "<span></span>"}${i < S.length - 1 ? `<button type="button" class="pa-link" data-go="ikl:${esc(S[i + 1].k)}">${NM(S[i + 1])} ←</button>` : ""}</div>`, back);
  const sh = $("#ik-sh", R); if (sh) sh.onchange = (e) => { const o = $(".ik-l", R); if (o) o.classList.toggle("px-hide", !e.target.checked); };
  bindGo(R, here);
}

/* ---------- 🌙 «ليلة الامتحان» — مراجعة شاملة ومرشحات (حسن 27/12: «مراجعة شاملة للمادة… معتمدة على اسئلة السنوات وتحليلك… وتوافق دراسة ال mcq» — م26 وافق، أصغر تجربة: الأدوية، مراجعة 31/12)
   D.nt = {v, q: {<محاضرة الرادار>: [أرقام MCQ]}} (أسئلة «بنمط المصادر العالمية» src "in" — نص جديد من عندنا وجوابه سطر الملزمة حرفياً بـ x، م16).
   محطة لكل محاضرة بترتيب وزن قسمها بالامتحان (an.sec.p) ثم الأكثر انسأل: 🔁 اللي انسأل (ln) · 🎯 المرشحات (an.C) · 🔑 المفاتيح (ik) · ✍️ أسئلة سريعة (السنوات + nt).
   الغلط يرجع بـ«راجع غلطك»، والختام امتحان أخير 40 سؤال بوزن الأقسام (60 دقيقة). كله بالتلفون (ntd · NFK)، ولا قراءة زايدة. */
const NT = () => (TH() && D.nt && D.nt.q && AN() ? D.nt : null);
const ntL = (k) => (AN() ? AN().L.find((l) => l.k === k) : null);
const ntOrd = () => { const A = AN(); if (!A) return []; const S = A.sec || {}, si = (s) => D.topics.findIndex((t) => t.k === s);
  return A.L.map((l, i) => [l, i]).sort((a, b) => ((S[b[0].s] || {}).p || 0) - ((S[a[0].s] || {}).p || 0) || si(a[0].s) - si(b[0].s) || (b[0].q || 0) - (a[0].q || 0) || a[1] - b[1]).map((z) => z[0]); };
const ntDone = () => { const y = st(D.id).ntd || {}; return ntOrd().filter((l) => y[l.k]).length; };
const ntQs = (k) => { const l = ntL(k); if (!l) return []; const m = new Map(); [...mqIds(l.mq), ...mqIds((NT().q || {})[k])].forEach((q) => m.set(q.id, q)); return [...m.values()]; };
const ntPick = (k) => { const P = ntQs(k), past = mqPick(P.filter((q) => q.src !== "in"), 2), rest = mqPick(P.filter((q) => !past.includes(q)), 5 - past.length); return shuffle([...past, ...rest]); };
const ntCs = (k) => ((AN() || {}).C || []).filter((c) => c[0] === k).map((c) => [[c[1], c[2], c[3], "c", c[4]], aLine([c[1], c[2], c[3]])]).filter((z) => z[1]);
const ntAsk = (l) => (l.ln || []).filter((e) => e[3] === "q").map((e) => [e, aLine(e)]).filter((z) => z[1]);
function ntHome(back = home) {
  const O = ntOrd(), y = st(D.id).ntd || {}, nx = O.find((l) => !y[l.k]), here = () => ntHome(back), S = (AN() || {}).sec || {};
  const W = ntWrongQs().length, done = O.filter((l) => y[l.k]).length, fr = ntRun();
  view(`${bar("🌙 ليلة الامتحان")}
    <header class="nt-hero"><p class="pa-kick">مراجعة شاملة · ${pl(O.length, "محطة")}</p><h2>المادة كلها بليلة وحدة</h2>
      <p class="pa-lede sm">محطة لكل محاضرة، مرتبة حسب وزن قسمها بالامتحان. بكل محطة: <b>اللي انسأل بالسنوات</b> حرفياً من الملزمة، و<b>المرشحات</b> ويا سبب كل وحدة، و<b>مفاتيح «إذا إجاك»</b>، و<b>أسئلة سريعة</b> من السنوات ومن «بنمط المصادر العالمية». المرشح مو توقّع — هو الأقوى دليل.</p>
      <i class="pa-bar"><u style="width:${O.length ? Math.round((done / O.length) * 100) : 0}%"></u></i><small class="nt-n">${done}/${O.length} محطة خلصت</small></header>
    <div class="stn-row">${nx ? `<button class="btn primary" data-go="nts:${esc(nx.k)}">${done ? "كمّل" : "ابدي"}: ${NM(nx)} ←</button>` : `<button class="btn primary" data-go="ntf">🏁 الامتحان الأخير ←</button>`}</div>
    <div class="pa-list">
      ${NT().hy ? ROW("nthy", "⚡", "High yield MCQ points", `${pl(ntHyN(), "نقطة")} من كل الملازم: drug of choice · antidote · contraindicated · most common/serious AE · الوحيد والاستثناء · واللي انسأل`) : ""}
      ${W ? ROW("ntw", "🔁", "راجع غلطك من المحطات", pl(W, "سؤال"), "pa-hot") : ""}
      ${ROW("ntf", "🌙", fr && fr.at && !fr.done ? "كمّل الامتحان الأخير" : "🏁 الامتحان الأخير — 40 سؤال", "بوزن الأقسام · 60 دقيقة · من السنوات والمرشحات و«بنمط المصادر العالمية»")}
    </div>
    ${D.topics.map((t) => { const L = O.filter((l) => l.s === t.k); if (!L.length) return "";
      return `<section class="an-sec pk-c"${lcv(t.k)}><div class="an-sh"><b dir="ltr">${esc(t.n)}</b><small>${S[t.k] && S[t.k].p ? `~${S[t.k].p}% من أسئلة السنوات` : ""}</small></div>
        ${L.map((l) => `<button type="button" class="an-ht${y[l.k] ? " nt-ok" : ""}" data-go="nts:${esc(l.k)}"><span><b>${y[l.k] ? "✓ " : ""}${NM(l)}</b></span><em>${l.q ? pl(l.q, "سؤال") : "ماكو دليل"}</em></button>`).join("")}</section>`; }).join("")}`, back);
  bindGo(R, here);
}
function ntSt(k, back = ntHome) {
  const O = ntOrd(), i = O.findIndex((l) => l.k === k), l = O[i]; if (!l) return ntHome(back);
  const here = () => ntSt(k, back), Aq = ntAsk(l), C = ntCs(k), K = (typeof ikR === "function" ? ikR(k) : []).slice(0, 8), Q = ntQs(k), nx = O[i + 1];
  view(`${bar(`🌙 ${i + 1}/${O.length}`)}
    <header class="an-lh pk-c"${lcv(l.s)}><p class="pa-kick" dir="ltr">${esc(LK(l.s))}</p><h2 dir="ltr">${esc(LNM(l))}</h2><p class="an-g">${l.q ? `${pl(l.q, "سؤال")} سنوات من هالمحاضرة` : "ماكو أسئلة سنوات عليها — ركّز على المرشحات"}</p></header>
    ${anHide()}
    ${Aq.length ? `<h3 class="pa-h"><span>🔁 اللي انسأل</span><small>${pl(Aq.length, "سطر")}</small></h3><ol class="an-l">${Aq.map(([e, x]) => anLine(e, x, "")).join("")}</ol>` : ""}
    ${C.length ? `<h3 class="pa-h"><span>🎯 المرشحات</span><small>${pl(C.length, "نقطة")}</small></h3><ol class="an-l">${C.map(([e, x]) => anLine(e, x, "")).join("")}</ol>` : ""}
    ${K.length ? `<h3 class="pa-h"><span>🔑 إذا إجاك… شنو تختار</span><small>${pl(K.length, "مفتاح")}</small></h3><ol class="ik-l px-hide">${K.map(ikCard).join("")}</ol>` : ""}
    <div class="stn-row">${Q.length ? `<button class="btn primary" id="nt-q">✍️ ${pl(Math.min(5, Q.length), "سؤال")} سريع</button>` : ""}<button class="btn" id="nt-ok">${nx ? `✓ خلصت — ${NM(nx)} ←` : "✓ خلصت — 🏁 الامتحان الأخير ←"}</button></div>
    <div class="pa-pn">${i > 0 ? `<button type="button" class="pa-link" data-go="nts:${esc(O[i - 1].k)}">→ ${NM(O[i - 1])}</button>` : "<span></span>"}<button type="button" class="pa-link" data-go="nt">كل المحطات</button></div>
    ${(NT().hy || {})[k] ? `<div class="stn-row"><button class="btn sm" data-go="nthy:${esc(k)}">⚡ High yield مال هالمحاضرة</button></div>` : ""}`, back);
  const q = $("#nt-q", R); if (q) q.onclick = () => mcqRun(ntPick(k), `🌙 ${LNM(l)}`, here);
  $("#nt-ok", R).onclick = () => { put(D.id, (y) => { y.ntd = { ...(y.ntd || {}), [k]: Date.now() }; }); nx ? ntSt(nx.k, back) : ntFinal(back); };
  anBind(here);
}
// ⚡ «High yield MCQ points» (حسن 27/12): nt.hy = {محاضرة: [[بطاقة، سطر، بدايته، نوع]]} — السطر من البطاقة حرفياً (aLine، م16)، والنوع q انسأل · d الدوا الأول · a ترياق/عكس · x ممنوع/تجنّب · s أشيع/أخطر عرض · o الوحيد/الاستثناء · c مرشح
const HYT = { q: "🔁 انسأل", d: "💊 Drug of choice", a: "🧪 Antidote / reversal", x: "⛔ Contraindicated / avoid", s: "⚠️ Most common / serious AE", o: "⭐ الوحيد والاستثناء", c: "🎯 مرشح" };
const ntHyL = (k) => (((NT() || {}).hy || {})[k] || []).map((e) => [e, aLine(e)]).filter((z) => z[1]);
const ntHyN = () => ntOrd().reduce((a, l) => a + ntHyL(l.k).length, 0);
function ntHy(k = "", back = ntHome) {
  const O = ntOrd().filter((l) => !k || l.k === k), here = () => ntHy(k, back), one = !!k;
  const row = ([e, x]) => { const y = [...String(e[3])]; return `<li class="hy-i" data-y="${esc(y.join(" "))}"><div><button type="button" class="zb-n" data-go="zi:${esc(x.it.id)}" dir="ltr">${esc(x.it.n)}${x.l ? ` · ${esc(x.l)}` : ""}</button><div class="zb-v px-ans" dir="ltr">${rich(x.t)}</div><small class="hy-t">${y.map((c) => HYT[c]).filter(Boolean).join(" · ")}</small></div></li>`; };
  const body = O.map((l) => { const L = ntHyL(l.k); if (!L.length) return "";
    return `${one ? "" : `<h3 class="pa-h pk-c"${lcv(l.s)}><span>${NM(l)}</span></h3>`}<ol class="an-l hy-l">${L.map(row).join("")}</ol>`; }).join("");
  const l1 = one ? ntL(k) : null;
  view(`${bar(one ? `⚡ ${l1 ? LNM(l1) : ""}` : "⚡ High yield MCQ points")}
    <p class="pa-lede sm">النقاط اللي تنسأل بالـ MCQ من كل الملازم — <b>حرفياً من الملزمة</b>، ومقسّمة حسب نوع السؤال اللي تجاوبه. اختار نوع، واضغط اسم البطاقة تفتحها كاملة.</p>
    <nav class="hy-f pk-jump" aria-label="النوع"><button type="button" class="on" data-hy="">الكل</button>${Object.entries(HYT).map(([c, t]) => `<button type="button" data-hy="${c}">${t}</button>`).join("")}</nav>
    ${anHide()}${body || `<div class="empty"><p>ماكو نقاط هنا.</p></div>`}`, back);
  $$("[data-hy]", R).forEach((b) => (b.onclick = () => { const c = b.dataset.hy; $$("[data-hy]", R).forEach((x) => x.classList.toggle("on", x === b));
    $$(".hy-i", R).forEach((li) => { li.hidden = !!c && !li.dataset.y.split(" ").includes(c); });
    $$(".hy-l", R).forEach((ol) => { const h = ol.previousElementSibling; const any = [...ol.children].some((li) => !li.hidden); ol.hidden = !any; if (h && h.classList.contains("pa-h")) h.hidden = !any; }); }));
  anBind(here);
}
const ntWrongQs = () => { const y = st(D.id).mq || {}, ids = new Set(ntOrd().flatMap((l) => ntQs(l.k).map((q) => q.id))); return MQ().filter((q) => ids.has(q.id) && y[q.id] === 0); };
const ntWrong = (back = ntHome) => { const L = ntWrongQs(); return L.length ? mcqRun(shuffle(L).slice(0, 25), "🔁 غلطك من المحطات", back) : toast("ماكو غلط — عاشت إيدك 👏"); };
const NFK = () => `${MK(D.id)}.nt`, NFN = 40, NFM = 60;
const ntRun = () => { try { return JSON.parse(localStorage.getItem(NFK()) || "null"); } catch { return null; } };
function ntFinal(back = ntHome) {   // 🏁 40 سؤال بوزن الأقسام من: المرشحات (cq) + المحطات + الأكثر تكراراً — اللي غلطت بيها وما شفتها أول (mqPick)
  const by = Object.fromEntries(MQ().map((q) => [q.id, q])), A = AN() || {}, S = A.sec || {};
  let run = ntRun();
  if (!run || run.done || !Array.isArray(run.ids) || (run.at && Date.now() - run.at > NFM * 6e4 + 36e5)) {
    const pool = new Map(); [...mqIds(A.cq || []), ...ntOrd().flatMap((l) => ntQs(l.k)), ...mqRep()].forEach((q) => q && pool.set(q.id, q));
    const P = [...pool.values()], W = D.topics.map((t) => [t.k, (S[t.k] || {}).p || +t.w || 0]), tot = W.reduce((a, [, w]) => a + w, 0) || 1, ids = [];
    W.forEach(([k, w]) => mqPick(P.filter((q) => q.t === k), Math.round((w / tot) * NFN)).forEach((q) => ids.push(q.id)));
    mqPick(P.filter((q) => !ids.includes(q.id)), Math.max(0, NFN - ids.length)).forEach((q) => ids.push(q.id));
    run = { at: Date.now(), ids: shuffle(ids.slice(0, NFN)), picks: {}, done: false };
  }
  const save = (p) => { run.picks = p || run.picks; try { localStorage.setItem(NFK(), JSON.stringify(run)); } catch {} };
  save();
  mcqRun(run.ids.map((id) => by[id]).filter(Boolean), `🏁 الامتحان الأخير · ${run.ids.length} سؤال`, back, { exam: true, until: run.at + NFM * 6e4, picks: run.picks, save,
    onEnd: () => { run.done = true; save(); } });
}

/* ---------- ⭐ المهم بس (Commons) ---------- */
/* ---------- ✍️ MCQ بشكل الامتحان (النظري، 📚 الدراسة 22/12): D.mcq = [{id, t قسم, q, o[], a, x?, nt[]?, src, n}] · D.mps = {src: {n اسم, d وصف}}
   أسئلة السنوات من ملفات الطلاب: نصها مثل الملف (تصحيح إملاء بس) والجواب من الملف أو من الملزمة (م16)؛ الخيارات بترتيب الملف (بلا خلط: «All of the above»).
   h (2–9): نفس السؤال أو نفس الفكرة إجت بكم ملف أسئلة سابقة (الاستيراد يحسبها) ← «🔁 إجت بملفين» + جولة «الأكثر تكراراً» (mcqh)، وتطلع أكثر بالجولة والتجريبي (mqPick).
   التدريب: الجواب يبين بعد كل سؤال · التجريبي (EXN() سؤال بوزن البلو برنت t.w، وقت D.exam.m): الأجوبة بالأخير ويتحفظ بالتلفون (MK) حتى «كمّل». */
const MQ = () => (TH() && Array.isArray(D.mcq) ? D.mcq : []);
const mqOf = (k) => MQ().filter((q) => !k || q.t === k);
const mqSrc = (q) => ((D.mps || {})[q.src] || {}).n || "";
const xWhy = (x) => { const m = String(x).match(/^Handout:\s*"(.*)"$/s); return m ? `<span class="qz-hl">📄 Handout</span>${m[1].split(/\s*[•…]\s*/).filter(Boolean).map((z) => `<span class="qz-hq">${chain(z)}</span>`).join("")}` : `<span class="qz-xb">${rich(x)}</span>`; };
const mqDone = (L) => { const y = st(D.id).mq || {}; return L.filter((q) => y[q.id] === 1).length; };
const mqWrong = () => { const y = st(D.id).mq || {}; return MQ().filter((q) => y[q.id] === 0); };
const mqRep = () => MQ().filter((q) => q.h > 1).map((q) => [q, Math.random()]).sort((a, b) => b[0].h - a[0].h || a[1] - b[1]).map((z) => z[0]);
const repTag = (h) => (h > 1 ? `<span class="stn-tag rep">🔁 إجت ${h === 2 ? "بملفين" : `بـ<bdi dir="ltr">${h}</bdi> ملفات`}</span>` : "");
const mqPick = (L, n = 20) => { const y = st(D.id).mq || {}, r = (q) => (y[q.id] === 0 ? 0 : y[q.id] == null ? 1 : 2);
  return L.map((q) => [q, r(q), Math.random() / (1 + 0.5 * Math.max(0, (q.h || 1) - 1))]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).slice(0, n).map((z) => z[0]); };
function mcqHome(back = home) {
  const here = () => mcqHome(back), L = MQ(), y = st(D.id).mq || {}, w = mqWrong().length;
  const srcs = Object.keys(D.mps || {}).filter((k) => L.some((q) => q.src === k));
  view(`${bar("✍️ MCQ بشكل الامتحان")}
    <p class="muted small">أسئلة السنوات من ملفاتكم — نصها مثل الملف، والجواب من الملف أو من ملزمتكم. إذا يختلف ويا الملزمة، الملزمة أصح.</p>
    <button type="button" class="pa-feat pk-c" data-go="mcqr"${tcv("📝")}><span class="pa-kick" dir="ltr">${pl(L.length, "سؤال")}</span><b>جولة 20 سؤال</b><small>من كل الأقسام · اللي غلطت بيها وما شفتها تجي أول</small><i class="pa-bar"><u style="width:${L.length ? Math.round((mqDone(L) / L.length) * 100) : 0}%"></u></i></button>
    ${mqRep().length ? `<div class="pa-list" style="margin-top:12px">${ROW("mcqh", "🔁", "الأكثر تكراراً", `${pl(mqRep().length, "سؤال")} — نفس السؤال أو نفس الفكرة إجت بأكثر من ملف أسئلة سابقة`)}</div>` : ""}
    <h3 class="pa-h"><span>حسب القسم</span></h3>
    <div class="pa-list">${D.topics.filter((t) => mqOf(t.k).length).map((t) => { const Q = mqOf(t.k);
      return `<button type="button" class="pa-row pk-c" data-go="mcq:${esc(t.k)}"${lcv(t.k)}><span><b dir="ltr">${esc(t.n)}</b><small>${pl(Q.length, "سؤال")} · عرفت ${mqDone(Q)}</small></span><em>${I.chev}</em></button>`; }).join("")}</div>
    ${srcs.length ? `<h3 class="pa-h"><span>حسب الملف</span></h3><div class="pa-list">${srcs.map((k) => { const Q = L.filter((q) => q.src === k), m = D.mps[k];
      return `<button type="button" class="pa-row pk-c" data-go="mcqs:${esc(k)}"${tcv("📜")}><span><b>${esc(m.n)}</b><small>${pl(Q.length, "سؤال")}${m.d ? ` · ${esc(m.d)}` : ""} · عرفت ${mqDone(Q)}</small></span><em>${I.chev}</em></button>`; }).join("")}</div>` : ""}
    ${w ? `<div class="pa-list" style="margin-top:12px">${ROW("mcqw", "🔁", "اللي غلطت بيها", pl(w, "سؤال"), "pa-hot")}</div>` : ""}`, back);
  bindGo(R, here);
}
/* ---------- 🩺 الكيسات (حسن 31/12: «كيسات لكل موضوع… بقسم وحدها» — م26 وافق): D.cs = {p: {قسم: [أرقام MCQ السنوات اللي بيها مريض]}, L: [{id, t, s قصة, q: [{id, q, o[5], a, x, nt[]}]}]}
   كيسات السنوات من D.mcq نفسها (بنصها). كيساتنا: القصة والأسئلة من عندنا بنمط الامتحان، والجواب من البطاقة (x = سطرها حرفياً — م16)، وتمر من mcqRun (q.cs = القصة فوق السؤال). */
const CS = () => (TH() && D.cs && Array.isArray(D.cs.L) ? D.cs : null);
const csPast = (k) => { const P = (CS() || {}).p || {}, ids = new Set(Object.entries(P).filter(([t]) => !k || t === k).flatMap(([, L]) => L)); return MQ().filter((q) => ids.has(q.id)); };
const csOf = (k) => (CS() ? CS().L.filter((c) => !k || c.t === k) : []);
const csQs = (k, n = 0) => { const L = csOf(k); return (n ? [L[n - 1]].filter(Boolean) : L).flatMap((c) => c.q.map((q) => ({ ...q, t: c.t, cs: c.s, src: "cs" }))); };
const csN = (k) => (CS() ? csOf(k).length + csPast(k).length : 0);
const csP = (q) => (q.cs ? `<p class="pk-cs" dir="ltr">${esc(q.cs)}</p>` : "");
function csView(k = "", back = testTab) {
  const here = () => csView(k, back), y = st(D.id).mq || {}, P = csPast(k), L = csOf(k), nQ = (c) => c.q.filter((q) => y[q.id] === 1).length;
  view(`${bar("🩺 الكيسات")}
    <p class="muted small">قصة مريض وأسئلتها مثل الامتحان. 🔁 كيسات السنوات بنصها أول، وبعدها كيسات من عندنا بنمط أسئلة السنوات — مو أسئلة سنوات. الجواب من ملزمتكم.</p>
    <nav class="hy-f pk-jump" aria-label="القسم"><button type="button" class="${!k ? "on" : ""}" data-cs="">الكل</button>${D.topics.filter((t) => csN(t.k)).map((t) => `<button type="button" class="${k === t.k ? "on" : ""}" data-cs="${esc(t.k)}" dir="ltr">${esc(LK(t.k))}</button>`).join("")}</nav>
    <button type="button" class="pa-feat pk-c" data-go="csr:${esc(k)}"${tcv("🩺")}><span class="pa-kick" dir="ltr">${pl(P.length + L.reduce((a, c) => a + c.q.length, 0), "سؤال")}</span><b>${k ? "كل كيسات القسم" : "كل الكيسات"}</b><small>السنوات أول، وبعدها كيساتنا · الجواب والشرح بعد كل سؤال</small></button>
    ${!k ? `<h3 class="pa-h"><span>حسب القسم</span></h3><div class="pa-list">${D.topics.filter((t) => csN(t.k)).map((t) => `<button type="button" class="pa-row pk-c" data-cs="${esc(t.k)}"${lcv(t.k)}><span><b dir="ltr">${esc(t.n)}</b><small>${pl(csOf(t.k).length, "كيس")}${csPast(t.k).length ? ` · 🔁 ${pl(csPast(t.k).length, "كيس")} سنوات` : ""}</small></span><em>${I.chev}</em></button>`).join("")}</div>` : `
    ${P.length ? `<div class="pa-list" style="margin-top:12px">${ROW(`csr:${k}.p`, "🔁", "كيسات السنوات", `${pl(P.length, "سؤال")} بنصها من ملفاتكم`)}</div>` : ""}
    ${L.length ? `<h3 class="pa-h"><span>كيساتنا</span><small>${L.length}</small></h3><div class="pa-list">${L.map((c, i) => `<button type="button" class="pa-row pk-c" data-go="csr:${esc(k)}.${i + 1}"${tcv("🩺")}><span><b>كيس ${i + 1}</b><small dir="ltr">${esc(c.s.length > 90 ? `${c.s.slice(0, 88)}…` : c.s)}</small></span><em dir="ltr">${nQ(c)}/${c.q.length}</em></button>`).join("")}</div>` : ""}`}`, back);
  bindGo(R, here); $$("[data-cs]", R).forEach((b) => (b.onclick = () => csView(b.dataset.cs, back)));
}
// جلسة MCQ: تدريب (الجواب بعد كل سؤال) أو تجريبي (exam: الوقت يمشي والأجوبة بالأخير)
function mcqRun(list, title, back, o = {}) {
  if (!list.length) return toast("ماكو أسئلة هنا");
  const items = list.map((q) => ({ q, pick: o.picks && o.picks[q.id] != null ? o.picks[q.id] : null })), ex = !!o.exam;
  let i = 0, tick = 0, over = false;
  const keep = () => { if (o.save) o.save(Object.fromEntries(items.filter((x) => x.pick != null).map((x) => [x.q.id, x.pick]))); };
  const rec = (q, ok) => { put(D.id, (y) => { y.mq = { ...(y.mq || {}), [q.id]: ok ? 1 : 0 }; });
    const mid = `pxq.${D.id}.${q.id}`; if (ok) MB.right(mid); else MB.add({ id: mid, src: "px", sk: SK(), tag: LK(q.t), q: `${q.cs ? `${q.cs}\n` : ""}${q.q}\n${q.o.map((t, j) => `${"ABCDE"[j]}) ${t}`).join("\n")}`, a: `${"ABCDE"[q.a]}) ${q.o[q.a]}`, x: q.x || mqSrc(q) }); };
  const left = () => { const ms = o.until - Date.now(); return ms <= 0 ? "0:00" : `${Math.floor(ms / 6e4)}:${String(Math.floor((ms % 6e4) / 1000)).padStart(2, "0")}`; };
  const eliT = (q) => esc(`${q.cs ? `Case: ${q.cs}\n` : ""}Q: ${q.q}\n${q.o.map((t, j) => `${"ABCDE"[j]}) ${t}`).join("\n")}\nCorrect answer: ${q.o[q.a]}${q.x ? `\nExplanation: ${q.x}` : ""}`);
  const draw = () => {
    const it = items[i], q = it.q, show = !ex && it.pick != null, n = items.length;
    view(`${bar(title, ex ? `<span class="pxm-t" dir="ltr">${left()}</span>` : `<bdi dir="ltr">${i + 1}/${n}</bdi>`)}
      <div class="qz px-mq"><div class="bar qz-bar"><i style="width:${((i + (it.pick != null ? 1 : 0)) / n) * 100}%"></i></div>
      <p class="muted small qz-src">${ex ? `<bdi dir="ltr">${i + 1}/${n}</bdi> · ` : ""}<span dir="ltr">${esc(LK(q.t))}</span>${!ex && mqSrc(q) ? ` · 📜 ${esc(mqSrc(q))}${q.n ? ` — سؤال ${esc(q.n)}` : ""}` : ""}${ex ? "" : repTag(q.h)}</p>
      ${!show && !ex ? `<div class="qz-qs" data-eli data-eli-kind="q" data-eli-text="${esc(`${q.cs ? `${q.cs}\n` : ""}${q.q}\n${q.o.map((t, j) => `${"ABCDE"[j]}) ${t}`).join("\n")}`)}" data-eli-ctx="${esc(`${D.ctx || D.title || ""} · ${LK(q.t)}`)}">${csP(q)}<h3 class="qz-q" dir="ltr">${esc(q.q)}</h3></div>` : `${csP(q)}<h3 class="qz-q" dir="ltr">${esc(q.q)}</h3>`}
      <div class="qz-opts">${q.o.map((t, j) => `<button type="button" class="qz-o ${show ? (j === q.a ? "ok" : j === it.pick ? "bad" : "") : j === it.pick ? "sel" : ""}" data-o="${j}"${show ? " disabled" : ""}><i>${"ABCDE"[j]}</i><span dir="ltr">${esc(t)}</span></button>`).join("")}</div>
      ${show ? `<div class="qz-x"${((D.mps || {})[q.src] || {}).ai ? " data-ai" : ""} data-eli data-eli-kind="q" data-eli-id="${esc(`px.${D.id}:q:${q.id}`)}" data-eli-text="${eliT(q)}" data-eli-ctx="${esc(`${D.ctx || D.title || ""} · ${LK(q.t)}`)}"><b>${it.pick === q.a ? "✓ صح" : "✗ غلط"}</b><p class="qz-xa" dir="ltr"><b>${"ABCDE"[q.a]}) ${esc(q.o[q.a])}</b></p>${q.x ? `<div class="qz-xw" dir="ltr">${xWhy(q.x)}</div>` : ""}</div>
        ${(q.nt || []).map((t) => `<p class="pk-more" dir="rtl">${/^🧠/.test(t) ? "" : "⚠️ "}${AR(t)}</p>`).join("")}` : ""}
      <div class="qz-nav"><button type="button" class="btn" id="mq-p"${i ? "" : " disabled"}>→ السابق</button>
        ${i < n - 1 ? `<button type="button" class="btn primary" id="mq-n"${!ex && it.pick == null ? " disabled" : ""}>التالي ←</button>` : `<button type="button" class="btn primary" id="mq-f"${!ex && it.pick == null ? " disabled" : ""}>إنهاء</button>`}</div></div>`, back, false, { focus: true });
    $$("[data-o]", R).forEach((b) => (b.onclick = () => { if (!ex && it.pick != null) return; it.pick = +b.dataset.o; if (!ex) rec(q, it.pick === q.a); keep(); draw(); }));
    $("#mq-p", R).onclick = () => { i--; draw(); };
    const nx = $("#mq-n", R); if (nx) nx.onclick = () => { i++; draw(); };
    const f = $("#mq-f", R); if (f) f.onclick = () => { if (ex && items.some((x) => x.pick == null) && f.dataset.c !== "1") { f.dataset.c = "1"; f.textContent = `بعدك ${items.filter((x) => x.pick == null).length} بلا جواب — اضغط للتسليم`; return; } end(); };
  };
  const end = () => {
    clearInterval(tick); if (over) return; over = true;
    if (ex) items.forEach((x) => x.pick != null && rec(x.q, x.pick === x.q.a));
    const ok = items.filter((x) => x.pick === x.q.a).length, n = items.length, pct = Math.round((ok / n) * 100);
    if (o.onEnd) o.onEnd(ok, n);
    const by = D.topics.map((t) => { const L = items.filter((x) => x.q.t === t.k); return L.length ? [t, L.filter((x) => x.pick === x.q.a).length, L.length] : null; }).filter(Boolean);
    const bad = items.filter((x) => x.pick !== x.q.a);
    view(`${bar(title)}<div class="qz px-mq"><div class="qz-end"><div class="ring big" style="--p:${pct}"><b>${pct}%</b></div>
      <h2>${pct >= 85 ? "ممتاز! 🔥" : pct >= 60 ? "زين 👏 كمّل" : "راجع الأقسام الضعيفة وعيد 💪"}</h2><p class="muted"><bdi dir="ltr">${ok}/${n}</bdi> صح${items.some((x) => x.pick == null) ? ` · ${items.filter((x) => x.pick == null).length} بلا جواب` : ""}</p></div>
      ${by.length > 1 ? `<div class="pa-list">${by.map(([t, a, b]) => `<div class="pa-row pk-c"${lcv(t.k)}><span><b dir="ltr">${esc(t.n)}</b></span><em dir="ltr">${a}/${b}</em></div>`).join("")}</div>` : ""}
      ${bad.length ? `<h3 class="pa-h"><span>الأسئلة اللي فاتتك</span><small>${bad.length}</small></h3>${bad.map((x) => `<div class="pk-sec" dir="ltr">${x.q.cs ? `<p class="pk-cs">${esc(x.q.cs)}</p>` : ""}<p><b>${esc(x.q.q)}</b></p><p>${x.pick != null ? `✗ ${"ABCDE"[x.pick]}) ${esc(x.q.o[x.pick])}<br>` : ""}✓ ${"ABCDE"[x.q.a]}) ${esc(x.q.o[x.q.a])}${x.q.x ? ` — ${esc(x.q.x)}` : ""}</p>${(x.q.nt || []).map((t) => `<p class="pk-more" dir="rtl">${/^🧠/.test(t) ? "" : "⚠️ "}${AR(t)}</p>`).join("")}</div>`).join("")}
        <div class="stn-row"><button type="button" class="btn primary" id="mq-ag">🔁 عيد اللي فاتتك</button></div>` : ""}</div>`, back);
    const ag = $("#mq-ag", R); if (ag) ag.onclick = () => mcqRun(bad.map((x) => x.q), title, back);
  };
  if (ex && o.until) tick = setInterval(() => { if (!R || !R.isConnected || !$(".px-mq", R)) return clearInterval(tick);   /* طلع من الامتحان: الوقت يبقى يمشي بالمحفوظ، و«كمّل» ترجعه */ const t = $(".pxm-t", R); if (t) t.textContent = left(); if (Date.now() >= o.until) { toast("خلص الوقت ⏱️"); end(); } }, 1000);
  draw();
}
// 🏛️ التجريبي النظري: EXN() سؤال بوزن البلو برنت (t.w) من أسئلة كل قسم (الما شفتها أول)، ووقت D.exam.min دقيقة — يتحفظ بالتلفون
function mcqMock() {
  // 🩺 قسم أسئلة سنواته أقل من 3 أضعاف حصته بالتجريبي = تنضاف كيساتنا لمجموعته (حتى ما تتكرر نفس الأسئلة بكل تجريبي — 📚 الدراسة 31/12)
  const N = EXN(), mins = +((D.exam || {}).min) || 120, by = Object.fromEntries([...MQ(), ...csQs("")].map((q) => [q.id, q]));
  let run = runOf(D);
  if (!run || run.done || !Array.isArray(run.ids) || (run.at && Date.now() - run.at > mins * 6e4 + 36e5)) {
    const W = D.topics.map((t) => [t.k, +t.w || 0]), tot = W.reduce((a, [, w]) => a + w, 0) || 1, ids = [];
    W.forEach(([k, w]) => { const n = Math.round((w / tot) * N); mqPick(mqOf(k).length >= 3 * n ? mqOf(k) : [...mqOf(k), ...csQs(k)], n).forEach((q) => ids.push(q.id)); });
    mqPick(MQ().filter((q) => !ids.includes(q.id)), Math.max(0, N - ids.length)).forEach((q) => ids.push(q.id));
    run = { at: Date.now(), ids: ids.slice(0, N), picks: {}, done: false };
  }
  const save = (p) => { run.picks = p || run.picks; try { localStorage.setItem(MK(D.id), JSON.stringify(run)); } catch {} };
  save();
  const L = run.ids.map((id) => by[id]).filter(Boolean);
  mcqRun(L, `🏛️ امتحان تجريبي · ${L.length} سؤال`, examTab, { exam: true, until: run.at + mins * 6e4, picks: run.picks, save,
    onEnd: (ok, n) => { run.done = true; save(); put(D.id, (y) => { y.m = [{ at: Date.now(), sc: ok, tot: n }, ...(y.m || [])].slice(0, 10); }); } });
}
/* ---------- 📚 حل من المصادر (📚 الدراسة 22/12 — م26 وافق): t.sq = [{b, r, n, x[[رقم، ليش]], w[[رقم، ملاحظة]]}] ----------
   أرقام أسئلة الكتب اللي وصّى بيها الدكتور وملاحظاتنا بس — نص الكتاب ما ينقل (حقوق النشر)، والطالب يحل من نسخته. */
const SQ = (t) => (t && Array.isArray(t.sq) ? t.sq : []);
function sqView(k, back = home) {
  const t = tOf(D, k), row = ([a, b]) => `<li><bdi dir="ltr"><b>${esc(a)}</b></bdi> — <span dir="rtl">${AR(b)}</span></li>`;
  view(`${bar(`📚 حل من المصادر · ${LK(k)}`)}
    <p class="muted small">أرقام الأسئلة بس — حل من نسختك. إذا جواب الكتاب يختلف عن ملزمتكم، الملزمة أصح للامتحان.</p>
    ${SQ(t).map((q) => `<section class="pk-sec pk-sq"><h3 dir="ltr">${esc(q.b)}</h3>
      ${q.r ? `<p dir="rtl">✅ حل: <b>${AR(q.r)}</b>${q.n ? ` · ${pl(q.n, "سؤال")}` : ""}</p>` : ""}
      ${(q.x || []).length ? `<h4>⏭️ عوف هذني — مو بملازمكم</h4><ul class="pk-sql">${q.x.map(row).join("")}</ul>` : ""}
      ${(q.w || []).length ? `<h4>⚠️ انتبه</h4><ul class="pk-sql">${q.w.map(row).join("")}</ul>` : ""}</section>`).join("")}
    <div class="stn-row"><button class="btn" data-go="learn:${esc(k)}">📖 اقرأ ${LT(t)}</button></div>`, back);
  bindGo(R, () => sqView(k, back));
}
function impView(k = "", back = home) {
  const x = st(D.id), here = () => impView(k, back);
  const L = (k ? itemsOf(D, k) : D.topics.flatMap((t) => itemsOf(D, t.k))).filter((it) => it.s || it._h).map((it, i) => [it, i]).sort((a, b) => (b[0]._h || 0) - (a[0]._h || 0) || a[1] - b[1]).map((z) => z[0]);
  let n = 0;
  view(`${bar(k ? `⭐ الشائع · ${LK(k)}` : "⭐ الحالات الشائعة")}
    <p class="muted small">حسب التبليغ: «التركيز قد يكون بصورة أكبر على الحالات الشائعة (Common) ضمن كل موضوع» — للتوضيح، مو تأكيد لحالة معيّنة. ⭐ = شائعة بالملزمة · 🔁 = نزلت بأسئلة سابقة (×كم مرة) — الأكثر تكرار أول، وكل وحدة بشرحها كامل.</p>
    <div class="chips stn-labs pk-chips"><button class="chip ${k ? "" : "on"}" data-k="">الكل</button>${D.topics.map((t) => `<button class="chip pk-c ${k === t.k ? "on" : ""}" data-k="${esc(t.k)}"${lcv(t.k)}>${LT(t)}</button>`).join("")}</div>
    <div class="stn-row"><button class="btn primary" data-go="spot:imp">اختبرني بصورها</button><label class="switch pk-sw"><input type="checkbox" id="pk-hd"><i></i><span>خبّي الأجوبة</span></label></div>
    <div class="px-lrn" id="pk-lrn">${L.map((it) => itemCard(it, ++n, !!x.u[it.id])).join("") || `<p class="muted">ماكو حالات شائعة هنا.</p>`}</div>`, back);
  bindFig(R); bindU(R); bindGo(R, here);
  $$("[data-k]", R).forEach((b) => (b.onclick = () => impView(b.dataset.k, back)));
  $("#pk-hd", R).onchange = (e) => $("#pk-lrn", R).classList.toggle("px-hide", e.target.checked);
}

/* ---------- 🔬 Spot و🃏 البطاقات: تشوف ← تفكر ← تكشف ← تقيّم نفسك (اللي ما عرفته يرجعلك بنفس الجلسة) ---------- */
// الترتيب: اللي غلطت بيه أول، بعدين اللي ما شفته، بعدين اللي عرفته (الأقدم أول)
function srsSort(L, m) { const sc = (it) => { const s = m[it.id]; return !s ? 1 + Math.random() - Math.min(0.6, (it._h || 0) * 0.3) : s.g === 0 ? Math.random() : 2 + (s.at || 0) / 1e13 + Math.random() * 0.5; }; return L.slice().sort((a, b) => sc(a) - sc(b)); }
function spotList(k) {
  const x = st(D.id), L = k === "imp" ? D.items.filter((it) => it.s || it._h) : k ? itemsOf(D, k) : D.items;
  return srsSort(L.filter(spotable), x.sp);
}
function cardList(k) { const x = st(D.id), L = k ? itemsOf(D, k) : D.items; return srsSort(L.filter((it) => (TH() ? FL().some(([f]) => it[f]) : it.g || it.m || it.c || it.x)), x.fc); }
const askOf = (it) => (TH() ? (tOf(D, it.t) || {}).ask || D.ask || "What is this?" : isHisto(D, it) && it.t !== "gen" ? "Identify the lesion." : "What is the most likely diagnosis?");
function ansHTML(it, full = false) {
  const F = full ? FL() : FL().filter(([f]) => f !== "p");
  return `<div class="pk-ans" data-eli data-eli-wait data-eli-id="${esc(`px.${D.id}:i:${it.id}`)}" ${ET(`${it.n}\n${ELT(it)}`)} data-eli-ctx="${esc(`${CX()} · ${topicOf(D, it).n}`)}">
    <p class="stn-a" dir="ltr">${esc(it.n)}</p>${F.filter(([f]) => it[f]).map(([f, l]) => `<div class="pk-f ${f === "tr" ? "tr" : ""}" data-f="${f}">${lbl(l)}${fB(it[f])}</div>`).join("")}${it.fx ? `<p class="stn-fix" dir="rtl">⚠️ ${AR(it.fx)}</p>` : ""}</div>`;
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
      <div class="stn-row">${big && rest.length ? `<button class="btn primary" id="pk-nxr">▶ الجولة ${rn + 1}</button>` : `<button class="btn primary" id="pk-again">مرة ثانية</button>`}<button class="btn" id="pk-out">رجوع</button></div></div>`, back, false, { focus: true });
    const nx = $("#pk-nxr", R); if (nx) nx.onclick = () => spotRun(rest, title, back, { kind, all: A, rn: rn + 1 });
    const ag = $("#pk-again", R); if (ag) ag.onclick = () => { const U = [...new Map((big ? A : L).map((it) => [it.id, it])).values()]; spotRun(srsSort(U, st(D.id)[kind] || {}), title, back, { kind, limit, secs }); };
    $("#pk-out", R).onclick = () => back();
  };
  const show = () => {
    if (i >= L.length) return end();
    const it = L[i], left = secs ? Math.max(0, secs - Math.round((Date.now() - t0) / 1000)) : 0;
    view(`${bar(big ? `${title} · جولة ${rn}` : title, `${i + 1}/${L.length}`)}<div class="stn-line"><i style="width:${(i / L.length) * 100}%"></i></div>
      ${secs ? `<p class="pk-tm" aria-live="off">⏱️ <b dir="ltr">${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}</b></p>` : ""}
      <article class="px-li pk-sp pk-c"${lcv(it.t)}>${kind === "fc" ? `<p class="stn-kind">${esc(tagOf(D, it))}${it.s ? `<span class="stn-tag imp">⭐ شائع</span>` : ""}</p><h4 class="pk-n big" dir="ltr">${esc(it.n)}</h4><p class="muted small">${TH() ? `تذكّر قبل ما تقلب: ${FL().filter(([f]) => it[f]).map(([, l]) => l).join("، ")}.` : "تذكّر قبل ما تقلب: شكلها بالعين، تحت المجهر، السبب، والفخ."}</p>`
        : `${descBox(it, true, true)}<p class="stn-kind">${esc(tagOf(D, it))}${it.s ? `<span class="stn-tag imp">⭐ شائع</span>` : ""}${it._h ? `<span class="stn-tag rep">🔁 ×${it._h}</span>` : ""}</p><p class="stn-q" dir="ltr">${esc(askOf(it))}</p>`}
        <div id="pk-a" hidden>${kind === "fc" ? ansHTML(it, true).replace(/<p class="stn-a"[^>]*>.*?<\/p>/, "") : descLater(it) + ansHTML(it)}</div>
      ${kind === "fc" ? "" : `<div class="stn-ans"><textarea class="os-in stn-in" rows="1" dir="ltr" placeholder="Your answer (optional)"></textarea></div>`}
      <div class="stn-act" id="pk-act"><button class="btn primary block" id="pk-show">${kind === "fc" ? "اقلب البطاقة" : "شوف الجواب"}</button><button class="btn ghost block" id="pk-skip">التالي</button></div></article>`, back, false, { focus: true });
    bindFig(R);
    if (secs) TM = setInterval(() => { const l = Math.max(0, secs - Math.round((Date.now() - t0) / 1000)), e = $(".pk-tm b", R); if (e) e.textContent = `${Math.floor(l / 60)}:${String(l % 60).padStart(2, "0")}`; if (!l) { stopT(); toast("⏰ خلص الوقت"); end(); } }, 1000);
    $("#pk-skip", R).onclick = () => { i++; show(); };
    $("#pk-show", R).onclick = () => {
      const a = $("#pk-a", R); a.hidden = false; $$("[data-eli-wait]", a).forEach((e) => e.removeAttribute("data-eli-wait"));
      $$(".stn-in", R).forEach((t) => { t.readOnly = true; if (!t.value.trim()) t.closest(".stn-ans").hidden = true; });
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
  const a = srsSort(C, x.sp).slice(0, 7), L = shuffle([...a, ...shuffle(O).slice(0, 10 - a.length)]).slice(0, 10);   // الشائع أقل من 7 = نكمل من الباقي
  spotRun(L, "⚡ جولة سريعة", back, { kind: "sp", limit: 10, secs: 300 });
}

/* ---------- ⚖️ قارن وميّز: الجداول + «هاي لو هاي؟» ---------- */
function cmpView(k = "", back = home) {
  const T = k ? [tOf(D, k)] : D.topics, nL = T.reduce((a, t) => a + (t.lk || []).length, 0), here = () => cmpView(k, back);
  view(`${bar(k ? `⚖️ قارن · ${LK(k)}` : "⚖️ قارن وميّز")}
    <p class="muted small">جداول من الملازم نفسها — الفرق بين الأشياء اللي تتشابه بالامتحان.</p>
    <div class="chips stn-labs pk-chips"><button class="chip ${k ? "" : "on"}" data-k="">الكل</button>${D.topics.map((t) => `<button class="chip pk-c ${k === t.k ? "on" : ""}" data-k="${esc(t.k)}"${lcv(t.k)}>${LT(t)}</button>`).join("")}</div>
    ${nL ? `<button class="px-st hot" data-go="lk:${esc(k)}"><i aria-hidden="true">🎯</i><span><b>هاي لو هاي؟</b><small>${pl(nL, "زوج")} من الأشياء المتشابهة — تشوف الصورة أو الحالة وتختار، وبعدها يبين الفرق</small></span><em>←</em></button>` : ""}
    <div class="px-lrn">${T.map((t) => ((t.tb || []).length ? `${k ? "" : `<h3 class="px-h" dir="ltr">${LT(t)} · ${esc(t.n)}</h3>`}${t.tb.map(tableHTML).join("")}` : "")).join("")}</div>`, back);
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
      view(`${bar("🎯 هاي لو هاي؟")}<div class="stn-end"><p class="stn-big">${right}/${pairs.length}</p><p>ميّزت ${right} من ${pairs.length}</p><div class="stn-row"><button class="btn primary" id="pk-again">مرة ثانية</button><button class="btn" id="pk-out">رجوع</button></div></div>`, back, false, { focus: true });
      $("#pk-again", R).onclick = () => lkRun(k, back); $("#pk-out", R).onclick = () => back(); return;
    }
    const p = pairs[i], cand = p.filter((it) => it.i), tg = cand[Math.floor(Math.random() * cand.length)], opts = shuffle(p);
    view(`${bar("🎯 هاي لو هاي؟", `${i + 1}/${pairs.length}`)}<div class="stn-line"><i style="width:${(i / pairs.length) * 100}%"></i></div>
      <article class="px-li pk-sp">${descBox(tg, true, true)}<p class="stn-q">شنو هذا؟</p>
        <div class="pk-opts">${opts.map((it) => `<button type="button" class="pk-opt" data-o="${esc(it.id)}" dir="ltr">${esc(it.n)}</button>`).join("")}</div>
        <div id="pk-a" hidden class="pk-lk">${descLater(tg)}${p.map((it) => `<div class="pk-f ${it === tg ? "ok" : ""}"><span dir="ltr">${esc(it.n)}</span><p dir="ltr">${esc(it.tr || it.p || it.x || it.c || "")}</p></div>`).join("")}</div></article>
      <div class="stn-act" id="pk-act" hidden><button class="btn primary block" id="pk-nx">التالي ←</button></div>`, back, false, { focus: true });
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
  const x = st(D.id), P = prog(D.id), sp = D.items.filter((it) => (x.sp[it.id] || {}).g === 0), es = weakOf(D).length, fc = D.items.filter((it) => (x.fc[it.id] || {}).g === 0), pw = PAST(D).filter((q) => ((x.pq || {})[q.id] || { g: 1 }).g < 1), here = () => wrongView(back);
  view(`${bar("🔁 راجع أغلاطك")}
    <div class="px-sts">
      ${STEP(`data-w="sp" ${sp.length ? "" : "disabled"}`, "🔬", TH() ? "«شنو هذا؟» اللي ما عرفتها" : "الصور اللي ما عرفتها", sp.length ? pl(sp.length, TH() ? "بطاقة" : "صورة") : "ماكو 👌")}
      ${TH() ? "" : STEP(`data-w="es" ${es ? "" : "disabled"}`, "✍️", "أسئلة Short essay اللي ما عرفتها", es ? pl(es, "سؤال") : "ماكو 👌")}
      ${STEP(`data-w="fc" ${fc.length ? "" : "disabled"}`, "🃏", "البطاقات اللي ما عرفتها", fc.length ? pl(fc.length, "بطاقة") : "ماكو 👌")}
      ${PAST(D).length ? STEP(`data-w="pq" ${pw.length ? "" : "disabled"}`, "⭐", "أسئلة السنوات اللي ما عرفتها", pw.length ? pl(pw.length, "سؤال") : "ماكو 👌") : ""}
      ${STEP(`data-go="book"`, "📕", "دفتر أغلاطي", "مراجعة متباعدة لكل أغلاطك بالمادة")}
    </div>`, back);
  bindGo(R, here);
  $$("[data-w]", R).forEach((b) => (b.onclick = () => (b.dataset.w === "sp" ? spotRun(shuffle(sp), TH() ? "🔁 «شنو هذا؟» اللي ما عرفتها" : "🔁 الصور اللي ما عرفتها", here, { kind: "sp" }) : b.dataset.w === "fc" ? spotRun(shuffle(fc), "🔁 البطاقات اللي ما عرفتها", here, { kind: "fc" }) : b.dataset.w === "pq" ? pastRun(shuffle(pw), "⭐ أسئلة السنوات اللي ما عرفتها", here) : drill({ weak: true }, here))));
  void P;
}

/* ---------- 🗓️ «شلون تريد تدرس؟» (النظري — D.plans) ---------- */
function planPick(to = "", back = null) {
  const cur = st(D.id).pc, P = D.plans || {};
  const days = (d) => (d || []).map(([dd, ks, f]) => { const t = new Date(`${dd}T12:00:00`); return `<li><bdi>${DAYS[t.getDay()]} ${dm(t)}</bdi> · ${(ks || []).length ? `<bdi dir="ltr">${(ks || []).map((k) => esc(LK(k))).join(" + ")}</bdi>` : f === "spare" ? "احتياط" : "مراجعة"}</li>`; }).join("");
  view(`${back ? bar("شلون تريد تدرس؟") : rootBar("قبل ما تبدي")}<div class="pa-mode">
    <h2>شلون تريد تدرس؟</h2>
    <p class="pa-lede">${back ? "تكدر تبدّل وقت ما تريد — اللي قريته وراجعته يبقى مفتوح." : "اختار جدول حتى تبدي — وتكدر تبدّله بعدين من «خطتي»."} الأقسام و«راجع قبل ما تكمل» تمشي على ترتيبه.</p>
    ${Object.entries(P).map(([k, p]) => `<button type="button" class="pa-mo${cur === k ? " on" : ""}" data-p="${esc(k)}"><b>${esc(p.n)}</b>${p.s ? `<span>${esc(p.s)}</span>` : ""}<ol>${days(p.d)}</ol></button>`).join("")}
    <button type="button" class="pa-mo${cur === "me" ? " on" : ""}" data-p="me"><b>🗓️ أرتّب بنفسي</b><span>تختار يوم لكل قسم، والخانة تمشي على ترتيبك.</span></button>
  </div>`, back || close, false, { focus: !back });
  $$("[data-p]", R).forEach((b) => (b.onclick = () => {
    const k = b.dataset.p; if (k === "me") return planMe(to, back);
    put(D.id, (x) => { x.pc = k; x.plan = null; }); orderTopics(); toast(`✓ ${P[k].n}`, "ok");
    back ? back() : route(to);
  }));
}
function planMe(to = "", back = null) {
  const my = st(D.id).my || {}, ex = EX && EX.x, b0 = new Date(day0(Date.now())), e0 = ex ? day0(ex.at) : 0, days = [];
  for (let i = 0; i < 21; i++) { const t = new Date(b0.getFullYear(), b0.getMonth(), b0.getDate() + i).getTime(); if (e0 ? t >= e0 : i >= 8) break; days.push(t); }
  const iso = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  view(`${bar("🗓️ أرتّب بنفسي")}<div class="pa-mode pa-me">
    <p class="pa-lede">اختار يوم لكل قسم. الأيام الفاضية تصير مراجعة، والقسم اللي ما حددت يومه يبقى بالآخر.</p>
    ${D.topics.map((t) => `<label class="pa-mer pk-c"${lcv(t.k)}><b dir="ltr">${esc(t.n)}</b><select class="os-in" data-k="${esc(t.k)}"><option value="">ما حددت</option>${days.map((d) => `<option value="${iso(d)}"${my[t.k] === iso(d) ? " selected" : ""}>${DAYS[new Date(d).getDay()]} ${dm(d)}</option>`).join("")}</select></label>`).join("")}
    <button type="button" class="btn primary block" id="pa-mesv">✓ احفظ خطتي</button></div>`, back || (() => planPick(to)), false, {});
  $("#pa-mesv", R).onclick = () => {
    const m = {}; $$("select[data-k]", R).forEach((x) => { if (x.value) m[x.dataset.k] = x.value; });
    put(D.id, (x) => { x.pc = "me"; x.my = m; x.plan = null; }); orderTopics(); toast("✓ خطتك انحفظت", "ok");
    back ? back() : route(to);
  };
}

/* ---------- 📚 ملفات من الطلاب (D.xf — حسن 18/12: «ملف مسويه الطلاب… ارفعه لخانة امتحان الامراض») ---------- */
// الـ PDF مشفّر بالمستودع العام (__/c/xf/<id>.bin، tools/exam/xfile.py) ومفتاحه بالحزمة (يقراها المقبولين بس) — ينفتح بـ«دفتري» وينحفظ بالتلفون
const ub64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
const mbs = (n) => `${Math.max(0.1, Math.round((n || 0) / 1e5) / 10)} MB`;
// 📚 قسم «من الكواكب الدرّية» تحت الحالة (حسن 18/12: «اريد معلومات الملزمة تصير ايضا من ضمن معلومات خانة الامتحان» — الحل 1):
//   D.xs = [{id حالة، f ملف، l مختبر، q[[سؤال، جواب]]، n[ملاحظات الملف]، w[تصحيحاتنا ⚠️]}] — كلامهم حرفي (تصحيح إملاء بس، م16)، منفصل عن حقول الملزمة، ويّا «الملزمة أصح»
function xsBox(it) {
  const L = (D.xs || []).filter((x) => x.id === it.id); if (!L.length) return "";
  const f = (D.xf || []).find((x) => x.id === L[0].f), nq = L.reduce((a, x) => a + (x.q || []).length, 0);
  return `<details class="pk-xs"><summary>📚 من «${esc(f ? f.s || f.t : "ملف الطلاب")}»${nq ? ` · ${pl(nq, "سؤال")}` : ""}</summary>
    <p class="pk-xs-d">من عمل طلاب، مو الملزمة الرسمية — إذا يختلف ويا الملزمة، الملزمة أصح.</p>
    ${L.map((x) => (x.q || []).map(([q, a]) => `<div class="pk-xq"><p dir="ltr"><b>${esc(q)}</b></p><p dir="ltr">${esc(a)}</p></div>`).join("") + (x.n || []).map((t) => `<p class="pk-xn" dir="auto">${esc(t)}</p>`).join("") + (x.w || []).map((t) => `<p class="pk-xw">⚠️ ${esc(t)}</p>`).join("")).join("")}
    ${f ? `<button type="button" class="btn sm ghost" data-xf="${esc(f.id)}" data-pg="${(f.pg || {})[it.t] || 0}">📄 افتح الملف على صفحتها</button>` : ""}</details>`;
}
async function openXF(f, page = 0) {
  try {
    const m = await import("./reader.js");
    return m.openPdf({ key: `xf:${f.id}:${f.v || 1}`, title: f.t, sub: f.by || "ملف من عمل طلاب", subj: "Pathology", page, load: async (onP) => {
      if (isOff()) throw new Error("off");
      const r = await fetch(`__/c/xf/${f.id}.bin?v=${f.v || 1}`, { cache: "no-store" }); if (!r.ok) throw Object.assign(new Error("dl"), { status: r.status });
      const tot = +r.headers.get("content-length") || f.n || 0, rd = r.body && r.body.getReader(), parts = []; let got = 0;
      if (!rd) parts.push(new Uint8Array(await r.arrayBuffer()));
      else for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (tot) onP(Math.min(1, got / tot)); }
      const b = new Uint8Array(parts.reduce((a, p) => a + p.length, 0)); let o = 0; for (const p of parts) { b.set(p, o); o += p.length; }
      const key = await crypto.subtle.importKey("raw", ub64(f.k), "AES-GCM", false, ["decrypt"]);
      return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b.slice(0, 12) }, key, b.slice(12)));
    } });
  } catch (e) { console.warn(e); toast("تعذر فتح الملف", "err"); }
}

/* ---------- 📄 الملازم («دفتري») ---------- */
let LECS = null;
async function lecsAll() {   // المادة ونوع المحاضرات من المحتوى (D.lec = {s: regex المادة، k: النوع}) — الأصل الأمراض العملي
  if (LECS && LECS.id === D.id) return LECS.L;
  const st0 = await import("./state.js"), lc = D.lec || {}, rx = new RegExp(lc.s || "^patholog", "i"), kind = lc.k || "practical";
  const sb = (await st0.getSubjects()).filter((s) => rx.test(s.name || "") && (!s.stage || +s.stage === +st0.currentStage()));
  const L = (await Promise.all(sb.map((s) => st0.getLecturesOf(s.id).catch(() => [])))).flat().filter((l) => l.kind === kind);
  LECS = { id: D.id, L }; return L;
}
// النظري: كل ملازم القسم (t.re على قسم المحاضرة أو عنوانها) بترتيبها
async function lecsFor(k) {
  const t = tOf(D, k); if (!t) return [];
  const rx = new RegExp(t.re || t.k, "i"), num = (l) => (typeof l.number === "number" ? l.number : 999);
  return (await lecsAll()).filter((l) => rx.test(l.section || "") || rx.test(l.title || "")).sort((a, b) => String(a.section || "").localeCompare(String(b.section || "")) || num(a) - num(b) || (a.order || 0) - (b.order || 0));
}
async function lecFor(k) { const t = tOf(D, k); if (!t) return null; const rx = new RegExp(t.re || t.k, "i"); return (await lecsAll()).find((l) => rx.test(l.title || "")) || null; }
async function openLecId(id) { try { (await import("./lectures.js")).openLectureById(id); } catch (e) { console.warn(e); toast("تعذر فتح الملزمة", "err"); } }
// الملزمة تنفتح بـ«دفتري» مباشرة (صفحة كاملة فوك الخانة، وزر الرجوع يرجّع للخانة)؛ إذا ماكو PDF ينقرا: صفحة المحاضرة
async function openLecObj(l) {
  try { const m = await import("./reader.js"), f = (l.links || []).find((x) => x && x.url && m.readable(x.url, x.label || "")); if (f) return m.openHandout(l, f.url, f.label || "", { subjName: (D && D.subj) || "Pathology" }); }
  catch (e) { console.warn(e); }
  openLecId(l.id);
}
function bindLec(el) { $$("[data-lec]", el).forEach((b) => (b.onclick = async () => { const l = (await lecsAll().catch(() => [])).find((x) => x.id === b.dataset.lec); if (l) openLecObj(l); else openLecId(b.dataset.lec); })); }
async function openLec(it) { const l = await lecFor(it.t).catch(() => null); if (!l) return toast("ما لگيت ملزمة هالموضوع بالمحاضرات"); openLecObj(l); }

/* ---------- 📕 دفتر أغلاطي — جوّا الخانة (صفحة كاملة، مو ورقة منبثقة) ---------- */
function bookView(back = testTab) {
  view(`${bar("📕 دفتر أغلاطي")}<div class="pa-mbk" id="pa-mbk"></div>`, back);
  const el = $("#pa-mbk", R); if (el) Promise.resolve(MB.render(el, { sk: SK() })).catch((e) => console.warn(e));
}
async function handouts(back = home, k = "") {
  if (TH()) return handTh(back, k);
  view(`${bar("📄 الملازم")}<div class="skel"></div>`, back);
  const vn = VN, L = await Promise.all(D.topics.map(async (t) => [t, await lecFor(t.k).catch(() => null)]));
  if (vn !== VN) return;
  view(`${bar("📄 الملازم")}<p class="muted small">ملازم العملي السبعة تنفتح بـ«دفتري»: بيها الصور الأصلية اللي تطلع بالامتحان، وتكدر تكتب وتأشّر عليها.</p>
    <div class="px-sts">${STEP(`data-go="find"`, "🔎", "دوّر بالملازم", "اسم حالة أو صفة — مثلاً Russell، caseous، Auer", "", "hot")}</div>
    <div class="px-sts">${L.map(([t, l]) => STEP(l ? `data-lec="${esc(l.id)}"` : "disabled", "📄", `${LT(t)} · ${esc(t.n)}`, l ? esc(l.title || "") : "بعدها ما نزلت بالمحاضرات", l ? "←" : "")).join("")}</div>
    ${(D.xf || []).length ? `<h3 class="pa-h"><span>📚 ملفات من الطلاب</span></h3><div class="px-sts">${D.xf.map((f) => STEP(`data-xf="${esc(f.id)}"`, "📚", esc(f.t), `${esc(f.by || "ملف من عمل طلاب")} · ${f.np} صفحة · ${mbs(f.n)}`, "←")).join("")}</div>
    <p class="muted small">ملف من عمل طلاب، مو الملزمة الرسمية — إذا يختلف ويا الملزمة، الملزمة أصح.</p>` : ""}`, back);
  bindLec(R); bindGo(R, () => handouts(back));
}

// 📄 النظري: ملازم كل قسم (أو قسم واحد من صفحته)
async function handTh(back, k) {
  view(`${bar("📄 الملازم")}<div class="skel"></div>`, back);
  const vn = VN, T = k ? [tOf(D, k)] : D.topics, L = await Promise.all(T.map(async (t) => [t, await lecsFor(t.k).catch(() => [])]));
  if (vn !== VN) return;
  view(`${bar(k ? `📄 ملازم ${LK(k)}` : "📄 الملازم")}<p class="muted small">ملازم المادة تنفتح بـ«دفتري»: تكتب وتأشّر عليها، وتنحفظ بتلفونك.</p>
    ${k ? "" : `<div class="px-sts">${STEP(`data-go="find"`, "🔎", "دوّر بالبطاقات", "مصطلح أو دوا — يطلعلك ببطاقته", "", "hot")}</div>`}
    ${L.map(([t, ls]) => `<h3 class="pa-h"><span dir="ltr">${esc(t.n)}</span><small>${ls.length ? pl(ls.length, "ملزمة") : ""}</small></h3>
      <div class="px-sts">${ls.length ? ls.map((l) => STEP(`data-lec="${esc(l.id)}"`, "📄", `<bdi dir="ltr">${esc(l.title || "")}</bdi>`, `<bdi dir="ltr">${esc(l.section || "")}</bdi>`, "←")).join("") : `<p class="muted small">بعدها ما نزلت بالمحاضرات</p>`}</div>`).join("")}`, back);
  bindLec(R); bindGo(R, () => handTh(back, k));
}

/* ---------- 🗓️ الخطة ---------- */
function planView(back = home) {
  const ex = EX && EX.x, Pl = planOf(D, ex), now = Date.now(), here = () => planView(back);
  if (!Pl || Pl.over) { view(`${bar("🗓️ خطتي لحد الامتحان")}<div class="empty"><p>${Pl ? "✓ خلص الامتحان — بالتوفيق 🤍" : "الخطة تحتاج موعد الامتحان بالجدول."}</p></div>`, back); return; }
  const y = st(D.id), P = prog(D.id), mastered = ready(D, y, P).L.filter((s) => s.m >= MASTER);
  const labRowP = (k) => { const s = labStat(D, k, y, P), done = s.m >= MASTER;
    if (soon(k)) return `<button class="px-pl pk-c" data-go="lab:${k}"${lcv(k)} style="opacity:.6"><span class="px-ln">🕓</span><span><b dir="ltr">${esc(s.name)}</b><small><i>${soonS(k)}</i></small></span><em>${I.chev}</em></button>`;
    return `<button class="px-pl pk-c ${done ? "ok" : ""}" data-go="lab:${k}"${lcv(k)}><span class="px-ln">${done ? "✓" : two(s.lab)}</span><span><b dir="ltr">${TH() ? esc(s.name) : `${LT(s)} · ${esc(s.name)}`}</b>
      <small><i class="${s.rv ? "y" : ""}">${s.rv ? "قريته ✓" : "اقرأه"}</i>${s.ns ? `<i class="${s.ks / s.ns >= 0.7 ? "y" : ""}">${SPW()} <bdi dir="ltr">${s.ks}/${s.ns}</bdi></i>` : ""}${s.ne ? `<i class="${s.ke / s.ne >= 0.6 ? "y" : ""}">Essay <bdi dir="ltr">${s.ke}/${s.ne}</bdi></i>` : ""}${SQ(tOf(D, k)).map((q) => `<i>📚 <bdi dir="ltr">${esc(q.b)}</bdi>${q.n ? ` · ${q.n}` : ""}</i>`).join("")}</small></span><em>${done ? "✓" : I.chev}</em></button>`; };
  const taskRow = (t) => `<button class="px-pl task pk-c ${t.ok ? "ok" : ""}" data-go="${esc(t.go)}"${gcv(t.go)}><span class="px-ln">${t.ok ? "✓" : "•"}</span><span><b>${esc(plain(t.t))}</b>${t.s ? `<small>${esc(t.s)}</small>` : ""}</span><em>${t.ok ? "✓" : I.chev}</em></button>`;
  const card = (dd, i) => {
    const dn = Math.round((day0(dd.t) - day0(now)) / DAY), lbl = dn === 0 ? "اليوم" : dn === 1 ? "باچر" : DAYS[new Date(dd.t).getDay()];
    const tag = dd.f === "spare" ? `يوم احتياط${dd.labs.length ? ` · ${pl(dd.labs.length, "مختبر")}` : ""}` : dd.kind === "exam" ? "يوم الامتحان" : dd.kind === "review" ? (MOK() ? "مراجعة وتجريبي" : "مراجعة") : `${dd.pre ? "ابدي من هسة · " : ""}${pl(dd.labs.length, "مختبر")}${dd.both ? " + تجريبي" : ""}`;
    const body = dd.kind === "learn" ? dd.labs.map(labRowP).join("") + (dd.both ? reviewTasks(D, y, P, dd.t).map(taskRow).join("") : "")
      : dd.kind === "review" ? reviewTasks(D, y, P, dd.t).map(taskRow).join("")
      : `<p class="px-exn">لا تبدي شي جديد يوم الامتحان: ⭐ المهم وأغلاطك بس، واطلع بوقتك.</p>${reviewTasks(D, y, P, dd.t).filter((q) => q.go !== "mock").map(taskRow).join("")}`;
    return `<section class="px-day ${i === 0 ? "now" : ""} ${dd.kind}"><header><b>${lbl}</b><small>${dn <= 1 ? `${DAYS[new Date(dd.t).getDay()]} ` : ""}<bdi dir="ltr">${dm(dd.t)}</bdi></small><em>${tag}</em></header>${body}</section>`;
  };
  view(`${bar("🗓️ خطتي لحد الامتحان")}
    <div class="px-plh"><p>الامتحان <b>${whenTxt(ex)}</b></p><small>${Pl.n ? `عندك ${Pl.n === 1 ? "يوم واحد" : pl(Pl.n, "يوم")} دراسة قبله` : "الامتحان اليوم"} · الخطة تتعدّل وحدها كل يوم على اللي باقي</small>${TH() && pnoteOf() ? `<small>${esc(pnoteOf())}</small>` : ""}${TH() && D.plans ? `<button type="button" class="pa-link" data-go="pick">🔁 بدّل الجدول${st(D.id).pc === "me" ? "" : " أو رتّبه بنفسك"}</button>` : ""}</div>
    ${Pl.days.map(card).join("")}
    ${mastered.length ? `<p class="px-mst">✓ متقن: ${mastered.map((s) => `${LT(s)}`).join(" · ")}</p>` : ""}
    <p class="stn-note">${TH() ? "«متقن» = 80% وأكثر: قريته، فهمت بطاقاته، وعرفتها بـ«شنو هذا؟». كل قسم بيومه من خطتك، واللي يفوت يومه وما انتقن ينتقل ليوم الاحتياط (أو لليوم إذا ماكو)، وآخر الأيام للمراجعة." : "«متقن» = 80% وأكثر: قريته، فهمت حالاته، وعرفت صوره وأسئلته. المختبرات الباقية تتوزّع حسب حجمها، وآخر يوم قبل الامتحان للمراجعة والتجريبي."}</p>`, back);
  bindGo(R, here);
}

/* ---------- 📋 تفاصيل الامتحان: الموعد · الشكل · شلون تجاوب · المادة ---------- */
const HOW = [["Identify", "شنو هذا؟ اسم الـ lesion أو الحالة (أو الـ diagnosis بالهيماتو)"], ["Gross", "شكله بالعين: اللون، الحجم، القوام، الحدود"], ["Microscopic", "تحت المجهر: الـ cells وترتيبها والعلامة المميزة"],
  ["Describe", "صف اللي تشوفه — بالهيماتو غالباً", "Describe the blood film"], ["Cause", "السبب — مثلاً", "Nutmeg liver → right\u2011sided heart failure"],
  ["Comment", "علّق على الـ CBC: اقرا الأرقام ← نوع الـ anemia ← الـ diagnosis ← الـ test اللي يأكده", "Hb · HCT · MCV · MCH → microcytic / macrocytic"]];
function infoView(sec = "fmt", back = home) {
  if (TH()) return infoTh(sec, back);
  const ex = EX && EX.x, sc = (EX && EX.sc) || {}, fmt = Array.isArray(sc.fmt) ? sc.fmt : [];
  view(`${bar("📋 تفاصيل الامتحان")}
    ${ex ? `<section class="pk-sec"><h3>الموعد</h3><p>${whenTxt(ex)}</p><p class="muted small">المكان بعده قيد المناقشة: القاعات الدراسية أو قاعة المؤتمرات — يتبلّغ لاحقاً</p></section>` : ""}
    <section class="pk-sec" id="pk-fmt"><h3>شكل الامتحان</h3>${fmt.length ? `<ul class="pk-fmt">${fmt.map((l) => `<li><i aria-hidden="true">${esc(l.i || "•")}</i><span>${esc(l.t || "")}</span></li>`).join("")}</ul>` : `<p class="muted">بعده ما نزل.</p>`}${sc.note ? `<p class="muted small">${esc(sc.note)}</p>` : ""}</section>
    <section class="pk-sec" id="pk-how"><h3>شلون تجاوب Short essay</h3><ul class="pk-how">${HOW.map(([v, t, e]) => `<li><b dir="ltr">${v}</b><span>${t}${e ? `<small class="pk-hx" dir="ltr">${esc(e)}</small>` : ""}</span></li>`).join("")}</ul>
      <p>الجواب قصير ومركّز: <b>الاسم + 2–4 علامات مميزة + السبب</b>. 12 سؤال بنص ساعة ≈ دقيقتين ونص للسؤال.</p>
      <p class="pk-ex" dir="ltr"><b>Example —</b> Identify: Caseating granuloma (TB). Microscopic: central caseous necrosis surrounded by epithelioid macrophages, Langhans giant cells (horseshoe nuclei) and a collar of lymphocytes.</p>
      <p class="muted small">⚠️ محاور الأسئلة مبدئية حسب التبليغ («Cause, Gross Identification, Microscopic Description وغيرها»)، وممكن تجي أنواع ثانية (Karyotype، Type of inheritance، Further tests، Comment on CBC…) — كلها موجودة بالتمرين.</p></section>
    <section class="pk-sec" id="pk-mat"><h3>المادة — ${pl(D.topics.length, "مختبر")}</h3><div class="px-sts">${D.topics.map((t) => STEP(`data-go="lab:${esc(t.k)}"`, "🧪", `${LT(t)} · ${esc(t.n)}`, `${IN(itemsOf(D, t.k).length)}${t.hand ? ` · ${esc(t.hand)}` : ""}`, "←")).join("")}</div></section>`, back);
  bindGo(R, () => infoView(sec, back));
  const el = $(`#pk-${sec}`, R); if (el && sec !== "fmt") setTimeout(() => el.scrollIntoView({ block: "start" }), 60);
}

// 📋 النظري: الموعد · شكل الامتحان (من «مادة الامتحان» أو D.exam) · البلو برنت (t.w) · المادة
function infoTh(sec = "fmt", back = home) {
  const ex = EX && EX.x, sc = (EX && EX.sc) || {}, E = D.exam || {}, n = EXN(), T = D.topics, tot = T.reduce((a, t) => a + (+t.w || 0), 0) || 1, MS = D.mast || {};
  const fmt = Array.isArray(sc.fmt) && sc.fmt.length ? sc.fmt : [{ i: "📝", t: `${n} MCQ — جواب واحد صح من ${E.opt || 5} خيارات` },
    ...(E.neg === 0 ? [{ i: "✅", t: "بلا درجة سالبة — لا تترك سؤال بلا جواب" }] : []),
    ...(E.min ? [{ i: "⏱️", t: `${E.min === 120 ? "ساعتين" : pl(E.min, "دقيقة")} ≈ ${Math.round((E.min / n) * 10) / 10} دقيقة للسؤال` }] : []),
    ...(E.marks ? [{ i: "📊", t: `الامتحان ${E.marks} درجة من 100` }] : [])];
  view(`${bar("📋 تفاصيل الامتحان")}
    ${ex ? `<section class="pk-sec"><h3>الموعد</h3><p>${whenTxt(ex)}</p>${MS.p ? `<p class="muted small">${esc(MS.p)}</p>` : ""}</section>` : ""}
    <section class="pk-sec" id="pk-fmt"><h3>شكل الامتحان</h3><ul class="pk-fmt">${fmt.map((l) => `<li><i aria-hidden="true">${esc(l.i || "•")}</i><span>${esc(l.t || "")}</span></li>`).join("")}</ul>${sc.note ? `<p class="muted small">${esc(sc.note)}</p>` : ""}</section>
    <section class="pk-sec" id="pk-bp"><h3>البلو برنت — كم سؤال من كل قسم</h3>
      <div class="px-sts">${T.slice().sort((a, b) => (b.w || 0) - (a.w || 0)).map((t) => STEP(`data-go="lab:${esc(t.k)}"`, "🧪", `<bdi dir="ltr">${esc(t.n)}</bdi> · ${pl(+t.w || 0, "سؤال")}`, `${Math.round(((+t.w || 0) / tot) * 100)}% من الامتحان${t.bn ? ` · ${esc(t.bn)}` : ""}`, "←")).join("")}</div>
      <p class="muted small">الجاهزية تنحسب بنفس هالأوزان: القسم اللي بيه أسئلة أكثر يأثر أكثر.</p></section>
    ${D.sh && Array.isArray(D.sh.t) ? `<section class="pk-sec" id="pk-sh"><h3>📌 ${esc(D.sh.by || "")}</h3><ul class="pk-fmt">${D.sh.t.map((l) => `<li><i aria-hidden="true">•</i><span>${esc(l)}</span></li>`).join("")}</ul></section>` : ""}
    <section class="pk-sec" id="pk-mat"><h3>المادة</h3><div class="px-sts">${STEP(`data-go="hand"`, "📄", "الملازم", "ملازم كل الأقسام بـ«دفتري»", "←")}</div></section>`, back);
  bindGo(R, () => infoTh(sec, back));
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
const qCard = (q, n) => `<div class="pxq pk-c" data-q="${esc(q.id)}"${lcv(q.it.t)}><div class="pxq-h"><span class="pxv" dir="ltr" data-f="${FC[q.v] || "q"}">${esc(q.v)}</span><small dir="auto">${esc(n)}${q.it.s ? " · ⭐ شائع" : ""}${q.it._h ? ` · 🔁 إجت ×${q.it._h}` : ""}</small></div>
  ${q.pic ? fig(q.it) : ""}${q.ctx ? `<p class="pxq-c" dir="ltr" data-eli data-eli-wait data-eli-text="${esc(q.ctx)}" data-eli-ctx="${CX()}">${esc(q.ctx)}</p>` : ""}
  <p class="pxq-q" dir="ltr" data-eli data-eli-text="${esc(q.q)}" data-eli-ctx="${CX()}">${esc(q.q)}</p>`;
function drill(opt = {}, back = home) {
  let t = opt.t || "", com = !!opt.com, last = "", n = 0, ok = 0;
  const title = opt.weak ? "📕 اللي ما عرفتها" : opt.item ? "✍️ تمرّن عليها" : t ? `✍️ Short essay · ${LK(t)}` : "✍️ Short essay";
  view(`${bar(title)}<div class="pxd">
    ${opt.item || opt.weak ? "" : `<div class="chips stn-labs pk-chips">${[["", "الكل"], ...D.topics.map((x) => [x.k, `${LT(x)}`])].map(([k, nm]) => `<button class="chip ${k ? "pk-c" : ""} ${k === t ? "on" : ""}" data-t="${esc(k)}"${k ? lcv(k) : ""}>${esc(nm)}</button>`).join("")}</div>
    <label class="switch pxc-s"><input type="checkbox" data-com ${com ? "checked" : ""}><i></i><span>⭐ الشائع بس</span></label>`}
    <div class="pxd-s" aria-live="polite"></div><div class="pxd-b"></div></div>`, back, false, { focus: true });
  const box = $(".pxd-b", R);
  const next = () => {
    const L = pool({ t, item: opt.item, weak: opt.weak, com });
    if (!L.length) { box.innerHTML = `<div class="attn-ok">${opt.weak ? "خلصت كلها 👏 ماكو شي غلطت بيه هسة." : "ماكو أسئلة هنا."}</div>`; return; }
    const q = pick(L, prog(D.id), last); last = q.id;
    box.innerHTML = `${qCard(q, tagOf(D, q.it))}<textarea class="pxq-w" rows="3" dir="auto" placeholder="اكتب جوابك (اختياري)…"></textarea>
      <button class="btn primary block" data-rev>اكشف الجواب</button>
      <div class="pxq-a" hidden><span>Model answer</span><p dir="ltr" data-eli data-eli-wait data-eli-text="${esc(q.a)}" data-eli-ctx="${CX()}">${esc(q.a)}</p>${q.o ? `<p class="pxq-o">ℹ️ هذا الجواب مو مكتوب بالملزمة — تأكد منه</p>` : ""}${q.it.tr ? `<p class="pxq-tr" dir="ltr">⚠️ ${esc(q.it.tr)}</p>` : ""}</div>
      <div class="pxq-g" hidden><button class="btn sm" data-g="1">✓ عرفته</button><button class="btn sm" data-g="0.5">نص</button><button class="btn sm" data-g="0">✗ ما عرفته</button></div>
      <div class="row-actions tight pxq-f"><button class="btn sm ghost" data-lec>الصورة بالملزمة</button><button class="btn sm ghost" data-skip>تخطّى ←</button></div></div>`;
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
// الشائع يطلع أكثر (تبليغ 16/12: «التركيز قد يكون بصورة أكبر على الحالات الشائعة»)، واللي إلها صورة/حالة (i) أكثر — الامتحان الحقيقي على صور وحالات، واللي إجت بأسئلة السنوات (🔁 _h) أكثر
const wpick = (L, n) => { const out = [], A = L.slice(); while (out.length < n && A.length) { const w = A.map((x) => (x.s ? 3 : 1) * (x.i ? 3 : 1) * (1 + Math.min(2, x._h || 0))), s = w.reduce((a, b) => a + b, 0); let r = Math.random() * s, i = 0; for (; i < A.length; i++) { r -= w[i]; if (r <= 0) break; } out.push(A.splice(Math.min(i, A.length - 1), 1)[0]); } return out; };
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
  if (TH(D0)) return mcqMock();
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
    <p class="muted small">12 سؤال: 8 Histo + 4 Hemato. اكتب جواب قصير لكل فرع، وبالأخير شوف الأجوبة النموذجية وقيّم نفسك أو خلّي «صحّحلي».</p>
    <ol class="pxm-l">${run.Q.map((x, i) => { const it = byId(D0, x.it); if (!it) return ""; const subs = x.sub.map((id) => QQ[id]).filter(Boolean);
      const ctx = picQ(D0, it) ? "" : (subs.find((q) => q.ctx) || {}).ctx || it.i || "";
      const qt = (q) => (x.anon && q.qa ? q.qa : q.q);
      return `<li class="pxm-q" data-i="${i}"><div class="pxq-h"><span class="pxv">Q${i + 1}</span><small dir="auto">${esc(topicOf(D0, it).n)} · ${isHisto(D0, it) ? "Histo" : "Hemato"}</small></div>
        ${it.img && imgOk(it.img) ? fig(it) : ""}${ctx ? `<p class="pxq-c" dir="ltr" data-eli data-eli-wait data-eli-text="${esc(ctx)}" data-eli-ctx="${CX()}">${esc(ctx)}</p>` : ""}
        ${subs.map((q, j) => `<div class="pxm-s" data-s="${i}:${j}"><p class="pxq-q" dir="ltr"><b>${String.fromCharCode(97 + j)})</b> ${esc(qt(q))}</p>
          <textarea rows="2" dir="auto" placeholder="جوابك…">${esc(run.A[`${i}:${j}`] || "")}</textarea></div>`).join("")}</li>`; }).join("")}</ol>
    <button class="btn primary block" data-end>سلّم الورقة</button><div class="pxm-r"></div></div>`, examTab, false, { focus: true });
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
    el.insertAdjacentHTML("beforeend", `<div class="pxq-a"><span>Model answer</span><p dir="ltr" data-eli data-eli-text="${esc(q.a)}" data-eli-ctx="${CX()}">${esc(q.a)}</p>${q.o ? `<p class="pxq-o">ℹ️ مو مكتوب بالملزمة</p>` : ""}</div>
      <div class="pxq-g"><button class="btn sm" data-m="1">✓ 1</button><button class="btn sm" data-m="0.5">½</button><button class="btn sm" data-m="0">✗ 0</button><small class="pxm-why"></small></div>`);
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
      <div class="row-actions tight"><button class="btn sm primary" data-ai>صحّحلي</button><button class="btn sm" data-again>امتحان جديد</button></div>`;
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

/* ---------- 📜 أسئلة السنوات (حسن 16/12: «نفس هالنمط تجي الاسئلة… ضبطلي كلشي بأحسن صورة وباسهل طريقة لوصول الفكرة للطالب») ---------- */
//   past[{id, src, n (رقمه بالملف), t (المختبر), st? (نص فوك الفروع), b[[حرف، فرع]], a[جواب لكل فرع], f (1 = جواب الملف حرفياً، 0 = من ملزمتكم),
//         nt?[«» = نص ملزمتكم · ⚠️ = الملف مختلف · ℹ️ = مو بملزمتكم], ar? (تذكّر الطلاب — يكشف الجواب فيطلع وياه), it?[حالات الخانة], o? (مو بملازمكم السبعة), img?, w?, h?}]
//   ps{src: {n, d}}. التقدّم: st().pq[id] = {g, at, n}، والغلط لـ «📕 دفتر أغلاطي» (pxp:…). الأوراق الكاملة بالقاعة: mucom50.pxp.<uid>.<id>.<src> (نفس قاعة التجريبي).
const PAST = (D0) => (D0 && Array.isArray(D0.past) ? D0.past : []);
const SRC_ORD = ["b1", "b4", "gb1", "r48", "pp1", "gsc", "ty"], PAPERS = ["b1", "b4"];   // ترتيب المصادر (أوراق امتحان ← تذكّر ← ملفات طلاب)؛ PAPERS = أوراق كاملة تنفتح بالقاعة
const srcKeys = (D0) => [...new Set([...SRC_ORD, ...Object.keys(D0.ps || {})])];   // مصدر جديد بالمحتوى يطلع حتى لو مو بالترتيب
const srcOf = (D0, s) => (D0.ps || {})[s] || { n: s, d: "" };
const srcIx = (s) => { const i = SRC_ORD.indexOf(s); return i < 0 ? 9 : i; };
// المختبر بترتيبه ← المصدر (أوراق الامتحان أول) ← ترتيب الملف
function pastOf(D0, k = "") {
  const T = new Map(D0.topics.map((t, i) => [t.k, i])), ix = (t) => (T.has(t) ? T.get(t) : 99);
  return PAST(D0).map((q, i) => [q, i]).filter(([q]) => !k || q.t === k).sort((a, b) => ix(a[0].t) - ix(b[0].t) || srcIx(a[0].src) - srcIx(b[0].src) || a[1] - b[1]).map((x) => x[0]);
}
// اقتباس الملزمة الإنگليزي «…» داخل الملاحظة العربية = سطر وحده من اليسار (مثل «الملزمة بسطر» بخانة المايكرو) — بدونه الاتجاهين يتداخلون
// اقتباس الملزمة الإنگليزي سطر لحاله؛ والفواصل بين اقتباسين (· : ،) تنشال حتى ما تبقى بسطر وحدها، و«→» تلزق بأول الاقتباس الجاي
const qx = (t) => esc(t).replace(/«([^»]*?[A-Za-z][^»]*?)»([.,]?)/g, '<span class="pq-en" dir="ltr">«$1»$2</span>')
  .replace(/<\/span>\s*→\s*<span class="pq-en" dir="ltr">/g, '</span><span class="pq-en" dir="ltr">→ ').replace(/<\/span>\s*[·:،,;]\s*(?=<span class="pq-en")/g, "</span>");
const pqTag = (D0, q) => `${esc(srcOf(D0, q.src).n)} · <bdi dir="ltr">${esc(q.n)}</bdi>`;
// التمرين: اللي غلطت بيه أول، بعدين اللي ما حليته، بعدين اللي عرفته (الأقدم أول)
function pqSort(D0, L) { const m = st(D0.id).pq || {}, sc = (q) => { const s = m[q.id]; return !s ? 1 + Math.random() : s.g < 1 ? Math.random() : 2 + (s.at || 0) / 1e13 + Math.random() * 0.5; }; return L.slice().sort((a, b) => sc(a) - sc(b)); }
function pqMark(D0, q, g) {
  put(D0.id, (y) => { y.pq = y.pq || {}; const o = y.pq[q.id] || { n: 0 }; y.pq[q.id] = { g, at: Date.now(), n: (o.n || 0) + 1 }; });
  const mid = `pxp:${D0.id}:${q.id}`;
  if (g >= 1) MB.right(mid);
  else MB.add({ id: mid, src: "px", sk: SK(), tag: tagOf(D0, q), q: `${q.st ? q.st + "\n" : ""}${q.b.map(([l, t]) => `${l}) ${t}`).join("\n")}`, a: q.b.map(([l], j) => `${l}) ${q.a[j]}`).join("\n").slice(0, 600), x: `${srcOf(D0, q.src).n} · ${q.n}`, ...(q.img && imgOk(q.img) ? { img: q.img } : {}) });
}
// السؤال مثل ما ينعرض بالامتحان: الصورة ← النص ← الفروع
const pqQ = (q) => `${q.img && imgOk(q.img) ? fig(q) : ""}${q.st ? `<p class="pq-st" dir="auto">${esc(q.st)}</p>` : ""}
  <ol class="pq-b">${q.b.map(([l, t]) => `<li><b dir="ltr">${esc(l)})</b>${t ? `<span dir="auto">${esc(t)}</span>` : ""}</li>`).join("")}</ol>`;
// الجواب: لكل فرع جوابه، ومنين (الملف حرفياً لو ملزمتكم)، وشنو كالوا الطلاب، والملاحظات، وروابط الحالة بالخانة
function pqA(D0, q, wait = true, not = "") {
  const txt = `${q.st || ""}\n${q.b.map(([l, t], j) => `${l}) ${t} — ${q.a[j]}`).join("\n")}`.trim(), its = (q.it || []).filter((id) => id !== not && byId(D0, id));
  return `<div class="pq-a" data-eli${wait ? " data-eli-wait" : ""}${q.img && imgOk(q.img) ? ` data-eli-img="${esc(q.img)}"` : ""} ${ET(txt)} data-eli-ctx="${esc(`${CX()} · ${topicOf(D0, q).n}`)}">
    <p class="pq-from ${q.f ? "pf" : "ph"}">${q.f ? "جواب الملف — حرفياً" : "الجواب من ملزمتكم"}${q.o ? " · ℹ️ مو بملازمكم السبعة" : ""}</p>
    <dl class="pq-al">${q.b.map(([l], j) => `<div><dt dir="ltr">${esc(l)})</dt><dd dir="auto" class="px-ans">${esc(q.a[j])}</dd></div>`).join("")}</dl>
    ${q.ar ? `<p class="pq-ar px-ans"><small>شنو كالوا الطلاب (تذكّر الامتحان)</small><span dir="rtl">«${esc(q.ar)}»</span></p>` : ""}
    ${(q.nt || []).map((t) => `<p class="pq-nt px-ans ${/^⚠️/.test(t) ? "pqn-w" : /^ℹ️/.test(t) ? "pqn-i" : ""}" dir="rtl">${qx(t)}</p>`).join("")}
    ${its.length ? `<div class="pq-go">${its.map((id) => `<button type="button" class="pa-link" data-go="pqi:${esc(id)}">افتح الحالة: <bdi dir="ltr">${esc(byId(D0, id).n)}</bdi> ${I.chev}</button>`).join("")}</div>` : ""}</div>`;
}
const pqChips = (D0, k, A) => `<div class="chips stn-labs pk-chips">${[["", "الكل", A.length], ...D0.topics.map((t) => [t.k, `${LT(t)}`, A.filter((q) => q.t === t.k).length]).filter((x) => x[2])].map(([kk, nm, n]) => `<button class="chip ${kk ? "pk-c" : ""} ${kk === k ? "on" : ""}" data-k="${esc(kk)}"${kk ? lcv(kk) : ""}>${esc(nm)} <small dir="ltr">${n}</small></button>`).join("")}</div>`;
// ⭐ Commons (حسن 16/12: «تعتبر اسئلة سنوات + commons… اريد خانة خاصة لل commons»): أسئلة السنوات + الحالات الشائعة (⭐ الملزمة + 🔁 نزلت سابقاً) + الأوراق الكاملة بالقاعة
function comView(k = "", back = home) {
  const x = st(D.id), m = x.pq || {}, A = PAST(D), L = pastOf(D, k), here = () => comView(k, back), by = (s) => A.filter((q) => q.src === s).length;
  const done = L.filter((q) => m[q.id]).length, ok = L.filter((q) => m[q.id] && m[q.id].g >= 1).length;
  const C = (k ? itemsOf(D, k) : D.items).filter((it) => it.s || it._h), nR = C.filter((it) => it._h).length;
  view(`${bar("⭐ Commons")}
    <header class="pa-mast sm"><p class="pa-kick pk-c" dir="ltr"${tcv("⭐")}>The commons</p><h1>Commons</h1>
      <p class="pa-lede">حسب التبليغ: «التركيز قد يكون بصورة أكبر على الحالات الشائعة (Common) ضمن كل موضوع» — للتوضيح، مو تأكيد لحالة معيّنة. هنا كلها بمكان واحد: أسئلة امتحانات سابقة وملفات الطلاب بنفس نمط امتحانكم (صورة وفروع A/B)، والحالات الشائعة بالملازم واللي نزلت قبل.</p></header>
    <div class="chips stn-labs pk-chips">${[["", "الكل"], ...D.topics.filter((t) => A.some((q) => q.t === t.k) || D.items.some((it) => it.t === t.k && (it.s || it._h))).map((t) => [t.k, `${LT(t)}`])].map(([kk, nm]) => `<button class="chip ${kk ? "pk-c" : ""} ${kk === k ? "on" : ""}" data-k="${esc(kk)}"${kk ? lcv(kk) : ""}>${esc(nm)}</button>`).join("")}</div>
    ${L.length ? `<button type="button" class="pa-feat pk-c" data-go="pqr${k ? ":" + k : ""}"${tcv("⭐")}><span class="pa-kick" dir="ltr">Past questions</span><b>أسئلة السنوات — وحدة وحدة</b><small>${pl(L.length, "سؤال")}: الصورة والفروع ← فكّر ← «اكشف الجواب» ← قيّم نفسك. اللي ما عرفته يرجعلك ويروح لدفتر أغلاطك.</small><i class="pa-bar"><u style="width:${L.length ? Math.round((ok / L.length) * 100) : 0}%"></u></i><em dir="ltr">${ok}/${L.length}</em></button>` : ""}
    <div class="pa-list">
      ${L.length ? ROW(`pql${k ? ":" + k : ""}`, "📖", "اقرأ أسئلة السنوات كلها", `بصورها وأجوبتها وملاحظاتها — وتكدر تخبّي الأجوبة${done ? ` · حليت ${done}` : ""}`) : ""}
      ${C.length ? ROW(`imp${k ? ":" + k : ""}`, "⭐", "الحالات الشائعة", `${IN(C.length)}${nR ? ` · ${nR} منها نزلت بأسئلة سابقة 🔁` : ""} — الأكثر تكرار أول`) : ""}
      ${!k ? PAPERS.filter(by).map((s) => ROW(`pqp:${s}`, "🏛️", `ورقة ${esc(srcOf(D, s).n)}`, `${pl(by(s), "سؤال")} بالقاعة على الداتا شو · ${Math.round(by(s) * 2.5)} دقيقة`)).join("") : ""}
    </div>
    ${A.length ? `<h3 class="pa-h"><span>المصادر</span></h3>
    <ul class="pq-srcs">${srcKeys(D).filter(by).map((s) => `<li><b>${esc(srcOf(D, s).n)}</b><small>${esc(srcOf(D, s).d)} · ${pl(by(s), "سؤال")}</small></li>`).join("")}</ul>
    <p class="pa-foot">أسئلة العدوى (Infection) انشالت — مو بمادة امتحانكم. ℹ️ = مو بملزمتكم · ⚠️ = الملف مختلف عن الملزمة · «…» = نص الملزمة.</p>` : ""}`, back);
  bindGo(R, here); $$("[data-k]", R).forEach((b) => (b.onclick = () => comView(b.dataset.k, back)));
}
// ⚡ تمارين سريعة (بطاقات · جولة 5 دقايق · «هاي لو هاي؟») — صفحة وحدة حتى «اختبر» تبقى خفيفة
/* ---------- 📌 «المهم للامتحان»: كل أدوات المراجعة بمكان واحد (حسن 30/12: «كلشي يكون بمكان واحد») ---------- */
const ZBX = () => ZB.on(D);
const HUB = () => !!(NT() || AN() || IK() || ZBX() || hasCom());
function hubSub() { return [NT() ? "ليلة الامتحان" : "", AN() ? "الرادار والمرشحات" : "", IK() ? "إذا إجاك" : "", NT() && NT().hy ? "النقاط المهمة" : "", ZBX() ? "الزبدة" : "", hasCom() ? "Commons" : ""].filter(Boolean).join(" · "); }
const ntOfSec = (k) => (NT() ? ntOrd().filter((c) => { const l = ntL(c); return l && l.s === k; }) : []);
function hubSecHas(k) { return !!(ZBX() || (AN() && AN().L.some((l) => l.s === k)) || ntOfSec(k).length || (hasCom() && (PAST(D).some((q) => q.t === k) || itemsOf(D, k).some((it) => it.s || it._h)))); }
function hubSecSub(k) { return [ZBX() ? "الزبدة" : "", AN() && AN().L.some((l) => l.s === k) ? "الرادار" : "", ntOfSec(k).length ? pl(ntOfSec(k).length, "محطة") : "", hasCom() ? "Commons" : ""].filter(Boolean).join(" · "); }
function hubView(k = "", back = home) {
  const here = () => hubView(k, back), sec = k ? ntOfSec(k) : [];
  view(`${bar(k ? `📌 المهم · ${LK(k)}` : "📌 المهم للامتحان")}
    <p class="pa-lede sm">${k ? "كل اللي يخص هذا القسم للامتحان بمكان واحد." : "كل أدوات المراجعة بمكان واحد — إذا ما تعرف من وين تبدي: ليلة الامتحان."}</p>
    <div class="pa-list">
      ${!k && NT() ? ROW("nt", "🌙", "ليلة الامتحان", `محطة محطة بوزن الأقسام · ${ntDone()}/${ntOrd().length} خلصت`, "pa-hot") : ""}
      ${k && sec.length ? sec.map((c) => ROW(`nts:${c}`, "🌙", `محطة ${esc(LNM(ntL(c)))}`, "اللي انسأل + المرشحات + المفاتيح + أسئلة سريعة")).join("") : ""}
      ${ZBX() ? ROW(k ? `zb:${k}` : "zb", "🧈", "الزبدة", "شنو أحفظ من الأخير — الأول اللي إجا بأسئلة السنوات") : ""}
      ${AN() && (!k || AN().L.some((l) => l.s === k)) ? ROW(k ? `anx:${k}` : "anat", "📡", k ? (TH() ? "رادار القسم" : "رادار المختبر") : "رادار الامتحان", k ? "محاضراته حسب أسئلة السنوات + خلاصتها ومرشحاتها" : "شلون يسألون، ووين تتركز الأسئلة") : ""}
      ${AN() && !k ? ROW("anc", "🎯", "المرشحات", "اللي ما انسأل بعد وممكن يجي بنمطهم") : ""}
      ${IK() && !k ? ROW("ikh", "🔑", "إذا إجاك… شنو تختار", `${pl(ikN(), "قاعدة")} من كل الملازم: الكلمة اللي تدلّك بالسؤال ← الجواب ← شلون تحفظه`) : ""}
      ${NT() && NT().hy && !k ? ROW("nthy", "⚡", "النقاط المهمة (High yield)", "نقاط الـ MCQ من كل الملازم حرفياً") : ""}
      ${hasCom() ? ROW(k ? `com:${k}` : "com", "⭐", "Commons", "أسئلة السنوات + الحالات الشائعة") : ""}
    </div>`, back);
  bindGo(R, here);
}
/* ---------- 🎯 «اختبرني»: جولة وحدة — تختار القسم ونوع الأسئلة ---------- */
function tkSub(k, s) { const L = [s.ns ? `${TH() ? "شنو هذا؟" : "Spot"} ${s.ks}/${s.ns}` : "", mqOf(k).length ? "MCQ" : "", s.ne ? "Short essay" : "", "بطاقات"]; return L.filter(Boolean).join(" · "); }
function tkView(k = "", back = testTab) {
  const here = () => tkView(k, back), t = k ? tOf(D, k) : null, x = st(D.id), P = prog(D.id), s = k ? labStat(D, k, x, P) : null;
  const nL = k ? ((t && t.lk) || []).length : D.topics.reduce((a, q) => a + (q.lk || []).length, 0), nE = k ? s.ne : D.items.reduce((a, it) => a + qsOf(D, it).length, 0), nM = k ? mqOf(k).length : MQ().length;
  const PQ = PAST(D).filter((q) => !k || q.t === k);
  view(`${bar("🎯 اختبرني")}
    <nav class="hy-f pk-jump" aria-label="${TH() ? "القسم" : "المختبر"}"><button type="button" class="${!k ? "on" : ""}" data-tk="">الكل</button>${D.topics.map((q) => `<button type="button" class="${k === q.k ? "on" : ""}" data-tk="${esc(q.k)}" dir="ltr">${esc(LK(q.k))}</button>`).join("")}</nav>
    <div class="pa-list">
      ${ROW(k ? `spot:${k}` : "spot", "🔬", TH() ? "شنو هذا؟" : "Spot — شنو هاي الصورة؟", TH() ? "الوصف ← تتذكّر الاسم ← تكشف · جولات من 20" : "صور الملازم · جولات من 20", "pa-hot")}
      ${nM ? ROW(k ? `mcq:${k}` : "mcq", "✍️", "MCQ بشكل الامتحان", `${pl(nM, "سؤال")} سنوات · عرفت ${mqDone(k ? mqOf(k) : MQ())}`, "pa-hot") : ""}
      ${nE ? ROW(k ? `essay:${k}` : "essay", "✍️", "Short essay", `${pl(nE, "سؤال")} بأفعال الامتحان`) : ""}
      ${csN(k) ? ROW(k ? `cs:${k}` : "cs", "🩺", "الكيسات", `${pl(csN(k), "كيس")} — قصة مريض وأسئلتها · السنوات أول`, "pa-hot") : ""}
      ${hasCom() ? ROW(k ? `com:${k}` : "com", "⭐", "Commons", PQ.length ? `${pl(PQ.length, "سؤال")} سنوات + الشائع` : "الشائع") : ""}
      ${k && t && SQ(t).length ? ROW(`sq:${k}`, "📄", "حل من المصادر", SQ(t).map((q) => `<bdi dir="ltr">${esc(q.b)}</bdi>`).join(" · ")) : ""}
      ${ROW(k ? `cards:${k}` : "cards", "🃏", "بطاقات", "الاسم ← المواصفات")}
      ${nL ? ROW(k ? `lk:${k}` : "lk", "🎯", "هاي لو هاي؟", `${pl(nL, "زوج")} من الأشياء المتشابهة`) : ""}
      ${!k ? ROW("quick", "⚡", "جولة 5 دقايق", TH() ? "10 بطاقات «شنو هذا؟»" : "10 صور") : ""}
    </div>`, back);
  bindGo(R, here); $$("[data-tk]", R).forEach((b) => (b.onclick = () => tkView(b.dataset.tk, back)));
}
function moreView(back = testTab) {
  const nI = D.items.length, nL = D.topics.reduce((a, t) => a + (t.lk || []).length, 0);
  view(`${bar("⚡ تمارين سريعة")}
    <p class="muted small">لمن وقتك قليل: جلسات قصيرة، والغلط يرجعلك.</p>
    <div class="pa-list">
      ${ROW("cards", "🃏", "بطاقات سريعة", `${pl(nI, "بطاقة")} · الاسم ← المواصفات`)}
      ${ROW("quick", "⚡", "جولة سريعة", TH() ? "10 بطاقات «شنو هذا؟» بخمس دقايق" : "10 صور بخمس دقايق")}
      ${nL ? ROW("lk", "🎯", "هاي لو هاي؟", `${pl(nL, "زوج")} من الأشياء المتشابهة`) : ""}
    </div>`, back);
  bindGo(R, () => moreView(back));
}
// 📖 اقرأها كلها (بمختبرها)، و«خبّي الأجوبة»: تدوس الجواب يبين
function pastList(k = "", back = () => comView(k)) {
  const L = pastOf(D, k), here = () => pastList(k, back); let n = 0, lt = "";
  view(`${bar(k ? `📜 ${LK(k)}` : "📜 كل أسئلة السنوات", `${L.length}`)}
    ${pqChips(D, k, PAST(D))}
    <div class="stn-row"><button class="btn primary" data-go="pqr${k ? ":" + k : ""}">تمرّن عليها</button><label class="switch pk-sw"><input type="checkbox" id="pq-hd"><i></i><span>خبّي الأجوبة</span></label></div>
    <div class="px-lrn pq-lrn" id="pq-lrn">${L.map((q) => { const h = q.t !== lt ? ((lt = q.t), `<h3 class="pa-h pq-lab pk-c"${lcv(q.t)}><span dir="ltr">${LK(q.t)} · ${esc((tOf(D, q.t) || {}).n || q.t)}</span></h3>`) : "";
      return `${h}<article class="px-li pq-it pk-c" data-id="${esc(q.id)}"${lcv(q.t)}><p class="stn-kind">${++n} · ${pqTag(D, q)}${q.o ? `<span class="stn-tag">مو بملازمكم</span>` : ""}</p>${pqQ(q)}${pqA(D, q, false)}</article>`; }).join("") || `<p class="muted">ماكو أسئلة هنا.</p>`}</div>`, back);
  bindFig(R); bindGo(R, here);
  $$("[data-k]", R).forEach((b) => (b.onclick = () => pastList(b.dataset.k, back)));
  $("#pq-hd", R).onchange = (e) => $("#pq-lrn", R).classList.toggle("px-hide", e.target.checked);
}
// ✍️ تمرين وحدة وحدة: الصورة والفروع ← اكشف ← قيّم نفسك (الغلط يرجع بعد 3 بنفس الجلسة)
function pastRun(list, title, back) {
  if (!list.length) { toast("ماكو أسئلة هنا"); return back(); }
  const L = list.slice(), again = new Set(), first = new Map(), miss = []; let i = 0, right = 0, seen = 0;
  const end = () => {
    view(`${bar(title)}<div class="stn-end"><p class="stn-big">${right}/${seen}</p><p>عرفت ${pl(right, "سؤال")} من ${seen}</p>
      ${miss.length ? `<div class="pk-miss"><small>راجعها (رجعتلك بنفس الجلسة ونزلت بدفتر أغلاطك):</small>${miss.map((t) => `<span dir="auto">${esc(t)}</span>`).join("")}</div>` : ""}
      <div class="stn-row"><button class="btn primary" id="pq-again">مرة ثانية</button><button class="btn" id="pq-out">رجوع</button></div></div>`, back, false, { focus: true });
    $("#pq-again", R).onclick = () => pastRun(pqSort(D, [...new Map(list.map((q) => [q.id, q])).values()]), title, back);
    $("#pq-out", R).onclick = () => back();
  };
  const show = () => {
    if (i >= L.length) return end();
    const q = L[i];
    view(`${bar(title, `${i + 1}/${L.length}`)}<div class="stn-line"><i style="width:${(i / L.length) * 100}%"></i></div>
      <article class="px-li pk-sp pq-q pk-c"${lcv(q.t)}><p class="stn-kind">${pqTag(D, q)} · ${LK(q.t)}${q.o ? `<span class="stn-tag">مو بملازمكم</span>` : ""}</p>
        ${pqQ(q)}<div id="pq-a" hidden>${pqA(D, q)}</div></article>
      <div class="stn-ans"><textarea class="os-in stn-in" rows="2" dir="auto" placeholder="جوابك (اختياري) — A) … B) …"></textarea></div>
      <div class="stn-act" id="pk-act"><button class="btn primary block" id="pq-show">اكشف الجواب</button><button class="btn ghost block" id="pq-skip">التالي</button></div>`, back, false, { focus: true });
    bindFig(R); bindGo(R, show);
    $("#pq-skip", R).onclick = () => { i++; show(); };
    $("#pq-show", R).onclick = () => {
      const a = $("#pq-a", R); a.hidden = false; $$("[data-eli-wait]", a).forEach((e) => e.removeAttribute("data-eli-wait"));
      $$(".stn-in", R).forEach((t) => { t.readOnly = true; if (!t.value.trim()) t.closest(".stn-ans").hidden = true; });
      $("#pk-act", R).innerHTML = `<div class="stn-grade"><button class="btn stn-ok" data-g="1">✓ عرفته</button><button class="btn stn-no" data-g="0.5">نص</button><button class="btn stn-no" data-g="0">✗ ما عرفته</button></div>`;
      $$("[data-g]", R).forEach((b) => (b.onclick = () => {
        const g = +b.dataset.g; pqMark(D, q, g);
        if (!first.has(q.id)) { first.set(q.id, g); seen++; if (g >= 1) right++; else miss.push(`${srcOf(D, q.src).n} · ${q.n}`); }   // النتيجة من أول مرة
        if (g < 1 && !again.has(q.id)) { again.add(q.id); L.splice(Math.min(L.length, i + 4), 0, q); }
        i++; show();
      }));
    };
  };
  show();
}
// الحالة بالخانة (شرحها كامل) + كل سؤال سابق إجه عليها
function pastItem(id, back = home) {
  const it = byId(D, id), x = st(D.id), L = pastOf(D).filter((q) => (q.it || []).includes(id)), here = () => pastItem(id, back);
  view(`${bar("🔁 الحالة وأسئلتها")}
    <div class="px-lrn">${itemCard(it, `${LK(it.t)}`, !!x.u[it.id], true)}</div>
    ${L.length ? `<h3 class="pa-h"><span>إجت بأسئلة السنوات ×${L.length}</span><button type="button" class="pa-more" data-go="pqr:@${esc(id)}">تمرّن عليها ${I.chev}</button></h3>
      <div class="px-lrn pq-lrn">${L.map((q, i) => `<article class="px-li pq-it pk-c"${lcv(q.t)}><p class="stn-kind">${i + 1} · ${pqTag(D, q)}</p>${pqQ(q)}${pqA(D, q, false, id)}</article>`).join("")}</div>` : ""}`, back);
  bindFig(R); bindU(R); bindGo(R, here);
}
// 🏛️ ورقة امتحان سابق بالقاعة (نفس قاعة التجريبي: كل شريحة دقيقتين ونص)، وبعد التسليم الأجوبة وتقييمك أو «صحّحلي»
const PPK = (id, s) => `mucom50.pxp.${uid()}.${id}.${s}`;
const HALLT = { b1: "Practical Monthly B1 · Batch 48", b4: "Practical Exam · B4" };   // عنوان شريحة البداية بالقاعة
function ppRun(D0, s) {
  let r = null; try { r = JSON.parse(localStorage.getItem(PPK(D0.id, s)) || "null"); } catch {}
  const L = PAST(D0).filter((q) => q.src === s), ids = L.map((q) => q.id).join();
  if (!r || r.done || !Array.isArray(r.Q) || r.Q.map((x) => x.p).join() !== ids || (r.at && Date.now() - r.at > 3 * 3600e3)) r = { at: 0, Q: L.map((q) => ({ p: q.id, sub: q.b.map((_, j) => `${q.id}:${j}`) })), A: {}, done: false, mode: "real" };
  return r;
}
const ppQQ = (D0, s) => Object.fromEntries(PAST(D0).filter((q) => q.src === s).flatMap((q) => q.b.map(([l, t], j) => [`${q.id}:${j}`, { v: `${q.n} ${l}`, ctx: q.st || "", q: t || q.st || "", a: q.a[j] }])));
async function pastPaper(s) {
  const D0 = D, run = ppRun(D0, s), L = PAST(D0).filter((q) => q.src === s), save = () => { try { localStorage.setItem(PPK(D0.id, s), JSON.stringify(run)); } catch {} };
  save();
  // فروع بلا نص (مثلاً «Name in 1 and 2»): السؤال نفسه يطلع ويا كل فرع على الشاشة
  const slides = L.map((q, i) => { const blank = q.b.every(([, t]) => !t);
    return { n: i + 1, histo: true, ctx: blank ? "" : q.st || "", img: q.img && imgOk(q.img) ? q.img : "", iw: q.w || 0, ih: q.h || 0, subs: q.b.map(([l, t], j) => ({ k: `${i}:${j}`, l, q: blank ? `${q.st || "Name"} — ${l}` : t })) }; });
  try { (await import("./pxhall.js")).open({ title: HALLT[s] || srcOf(D0, s).n, slides, run, save, onEnd: () => pastSheet(D0, s, run), onList: () => pastSheet(D0, s, run) }); }
  catch (e) { console.warn("pxhall", e); pastSheet(D0, s, run); }
}
async function pastSheet(D0, s, run) {
  if (!R || !R.isConnected) { await open(D0.id); if (!R || !R.isConnected || !D) return; }
  if (!run.at) run.at = Date.now();
  const L = PAST(D0).filter((q) => q.src === s), save = () => { try { localStorage.setItem(PPK(D0.id, s), JSON.stringify(run)); } catch {} };
  save();
  view(`${bar(`🏛️ ${srcOf(D0, s).n}`, `<span class="pxm-t" aria-live="off"></span>`)}<div class="pxm">
    <p class="muted small">${pl(L.length, "سؤال")} — نفس الورقة. اكتب جواب قصير لكل فرع، وبالأخير شوف الأجوبة وقيّم نفسك أو خلّي «صحّحلي».</p>
    <ol class="pxm-l">${L.map((q, i) => `<li class="pxm-q pk-c" data-i="${i}"${lcv(q.t)}><div class="pxq-h"><span class="pxv">Q${i + 1}</span><small dir="auto">${esc((tOf(D0, q.t) || {}).n || q.t)} · ${LK(q.t)}</small></div>
        ${q.img && imgOk(q.img) ? fig(q) : ""}${q.st ? `<p class="pxq-c" dir="auto">${esc(q.st)}</p>` : ""}
        ${q.b.map(([l, t], j) => `<div class="pxm-s" data-s="${i}:${j}"><p class="pxq-q" dir="auto"><b dir="ltr">${esc(l)})</b> ${esc(t)}</p><textarea rows="2" dir="auto" placeholder="جوابك…">${esc(run.A[`${i}:${j}`] || "")}</textarea></div>`).join("")}</li>`).join("")}</ol>
    <button class="btn primary block" data-end>سلّم الورقة</button><div class="pxm-r"></div></div>`, () => comView(""), false, { focus: true });
  bindFig(R);
  const b = R;
  if (run.done) { $(".pxm-t", b).textContent = "✓"; return pastRes(D0, s, run, b); }
  $$("textarea", b).forEach((ta) => (ta.oninput = () => { run.A[ta.closest("[data-s]").dataset.s] = ta.value; save(); }));
  const tEl = $(".pxm-t", b), endAt = run.at + L.length * 150e3;
  const tick = () => { if (!b.isConnected || run.done || !tEl.isConnected) return clearInterval(T); const sec = Math.max(0, Math.round((endAt - Date.now()) / 1000)); tEl.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`; tEl.classList.toggle("low", sec < 120); if (!sec) end(true); };
  const T = setInterval(tick, 1000); tick();
  const end = (auto) => { if (run.done) return; run.done = true; save(); clearInterval(T); if (auto) toast("خلص الوقت ⏰ — انسلمت الورقة"); pastRes(D0, s, run, b); };
  $("[data-end]", b).onclick = () => end(false);
}
function pastRes(D0, s, run, b) {
  const de = $("[data-end]", b); if (de) de.remove(); $$("textarea", b).forEach((x) => (x.readOnly = true));
  const L = PAST(D0).filter((q) => q.src === s), QQ = ppQQ(D0, s), M = run.M || (run.M = {}), save = () => { try { localStorage.setItem(PPK(D0.id, s), JSON.stringify(run)); } catch {} };
  $$(".pxm-q", b).forEach((li) => { const q = L[+li.dataset.i]; if (q) li.insertAdjacentHTML("beforeend", pqA(D0, q, false).replace('<dl class="pq-al">', '<dl class="pq-al" hidden>')); });   // الملاحظات تحت السؤال؛ جواب كل فرع تحت فرعه
  $$(".pxm-s", b).forEach((el) => {
    const [i, j] = el.dataset.s.split(":").map(Number), q = L[i]; if (!q) return;
    el.insertAdjacentHTML("beforeend", `<div class="pxq-a"><span>${q.f ? "جواب الملف" : "من ملزمتكم"}</span><p dir="auto" data-eli data-eli-text="${esc(q.a[j])}" data-eli-ctx="${CX()}">${esc(q.a[j])}</p></div>
      <div class="pxq-g"><button class="btn sm" data-m="1">✓ 1</button><button class="btn sm" data-m="0.5">½</button><button class="btn sm" data-m="0">✗ 0</button><small class="pxm-why"></small></div>`);
    $$("[data-m]", el).forEach((x) => (x.onclick = () => setM(el.dataset.s, +x.dataset.m, "")));
  });
  const total = $$(".pxm-s", b).length;
  const setM = (k, m, why) => {
    M[k] = { m, why }; save();
    const el = $(`.pxm-s[data-s="${k}"]`, b); if (el) { $$("[data-m]", el).forEach((x) => x.classList.toggle("on", +x.dataset.m === m)); $(".pxm-why", el).textContent = why || ""; }
    const i = +k.split(":")[0], q = L[i];
    if (q) { const v = q.b.map((_, j) => M[`${i}:${j}`]); if (v.every(Boolean)) { const a = v.reduce((x, y) => x + y.m, 0) / v.length; pqMark(D0, q, a >= 1 ? 1 : a >= 0.5 ? 0.5 : 0); } }
    score();
  };
  const score = () => {
    const v = Object.values(M), sc = v.reduce((a, x) => a + x.m, 0);
    $(".pxm-r", b).innerHTML = `<div class="pxm-sc"><b>${sc} / ${total}</b><small>${v.length < total ? `قيّمت ${v.length} من ${total}` : sc >= total * 0.75 ? "ممتاز 👏" : sc >= total / 2 ? "زين — راجع اللي غلطت بيه" : "راجع الحالات وارجع جرّب"}</small></div>
      <div class="row-actions tight"><button class="btn sm primary" data-ai>صحّحلي</button><button class="btn sm" data-again>ورقة من جديد</button></div>`;
    $("[data-again]", b).onclick = () => { try { localStorage.removeItem(PPK(D0.id, s)); } catch {} comView(""); pastPaper(s); };
    $("[data-ai]", b).onclick = (e) => aiMark(D0, run, QQ, setM, e.target);
  };
  Object.entries(M).forEach(([k, x]) => setM(k, x.m, x.why)); score();
  $(".pxm-r", b).scrollIntoView({ behavior: "smooth", block: "center" });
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
// اسم الخانة ووصفها برّا (الرئيسية، الزون، «مادة الامتحان»): من المحتوى (D.card)، والأصل خانة الأمراض العملي
const CARD0 = { i: "🔬", b: "🔬 امتحان الأمراض العملي", h: "الأمراض العملي", w: "12 Short essay (8 Histo + 4 Hemato) على الداتا شو · المكان يتحدد لاحقاً", t: "خانة امتحان الأمراض العملي", s: "شرح الملازم السبعة · Spot · Short essay · بطاقات · امتحان تجريبي بقاعة 3D", et: "تمرين الامتحان العملي", es: "الـ Commons · Short essay · امتحان تجريبي 12 سؤال" };
const GEN0 = { i: "🎓", b: "🎓 خانة الامتحان", h: "", w: "", t: "خانة الامتحان", s: "", et: "خانة الامتحان", es: "" };
const lockAt = (c) => { const t = Date.parse((c && c.op) || ""); return t && Date.now() < t ? t : 0; };
const cardOfD = (px, d) => { const c = { ...(px === "path1" ? CARD0 : GEN0), ...((d && d.card) || {}) }; return lockAt(c) ? { ...c, es: `🔒 ${c.ol || "تنفتح قريباً"}`, lock: 1 } : c; };
export const lockOf = (px, d) => { const c = { ...((d && d.card) || {}) }; return lockAt(c) ? c.ol || "تنفتح قريباً" : ""; };
export async function cardOf(px) { return cardOfD(px, peek(px) || (await load(px).catch(() => null))); }
export async function homeCard(el) {
  if (!el || !S.user || S.guest) return;
  try {
    const a = await activeExam(); if (!a || !el.isConnected) return;
    const d0 = peek(a.px) || (await load(a.px).catch(() => null)), x = a.x, cd = cdOf(x), c = cardOfD(a.px, d0);
    const y = d0 ? st(d0.id) : null, P = d0 ? prog(d0.id) : {}, r = d0 ? ready(d0, y, P) : null, nx = d0 ? nextOf(d0, y, P, x) : null, run = d0 ? runOf(d0) : null, rs = !!(run && run.at && !run.done);
    el.innerHTML = `<article class="px-card pk-card" id="pk-card" tabindex="0" role="button">
      <div class="px-c-top"><span class="px-badge">${esc(c.b)}</span>${cd ? `<span class="px-cd ${cd.c}">${cd.t}</span>` : ""}</div>
      <h3>خانة الامتحان <span>${esc(c.h)}</span></h3>
      <div class="px-c-when">📅 <b>${whenTxt(x)}</b><small>${esc(c.w)}</small></div>
      ${r ? `<div class="px-prog"><div class="px-pbar"><i style="width:${r.pct}%"></i></div><b>جاهزيتك <bdi dir="ltr">${r.pct}%</bdi></b></div>
        <div class="pk-cl">${r.L.map((s) => `<i title="${LT(s, d0)}" class="${s.m >= MASTER ? "ok" : s.m > 0.05 ? "on" : ""}"><u style="height:${Math.max(8, Math.round(s.m * 100))}%"></u><b>${s.lab}</b></i>`).join("")}</div>` : ""}
      ${nx ? `<p class="px-c-next">الخطوة الجاية: <b>${esc(nx.t)}</b></p>` : ""}
      <div class="px-c-act"><button class="btn primary" type="button">${rs ? "كمّل الامتحان التجريبي ←" : r && r.pct ? "كمّل التحضير ←" : "افتح خانة الامتحان ←"}</button></div></article>`;
    const go = () => open(a.px, rs || (nx && r && r.pct) ? nx.go : "");
    $("#pk-card", el).onclick = go;
    $("#pk-card", el).onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } };
    dispatchEvent(new Event("nowstrip"));
  } catch (e) { console.warn("px card", e); }
}
