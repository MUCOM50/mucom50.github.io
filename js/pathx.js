// 🔬 «الأمراض العملي» (طلب حسن 15/12): ⭐ الـ Commons · ✍️ تمرين Short essay · ⏱️ امتحان تجريبي (12 سؤال: 8 Histo + 4 Hemato بنص ساعة)
//   فهم كلام الدكتورة: كل سؤال على صورة (Gross specimen، Microscopic slide، صورة مريض/Karyotype، أو حالة CBC + Blood film)
//   بأفعال مثل Identify · Gross · Microscopic · Describe · Cause (ومعها غيرها: Karyotype، Inheritance، Tests، Comment on CBC…)
//   المحتوى من الملازم العملية السبعة بس — بـ qbank/_px_<id> من الاستيراد المشفّر (مو بالمستودع العام). o=1 = الجواب مو مكتوب بالملزمة (م16).
//   ينقرا مرة ويبقى بالتلفون لحد ما يتغيّر config/public.pxv (vcached) — صفر قراءات بعدها، ويشتغل بدون نت بعد أول فتحة (م7).
//   تنفتح من: «مادة الامتحان» (scope.px)، بطاقة «مهم هسة» بالرئيسية لحد 2 الظهر من يوم الامتحان (م11)، و«🆕 شنو الجديد».
//   التقدّم بالتلفون (localStorage)، والغلط يروح لـ «📕 دفتر أغلاطي» (src px، tag = الموضوع) فيتربط بـ «🧵 لوحة الأدلة».
//   «🤖 صحّحلي» يمر من ai.js (م9) بحد باليوم، وما يوصله غير السؤال والجواب النموذجي وجواب الطالب (م3).
import { S, vcached, vcAny, pv } from "./state.js";
import { $, $$, esc, openSheet, closeSheet, toast } from "./ui.js";
import { isOff } from "./net.js";
import * as MB from "./mistakes.js";

const TTL = 30 * 864e5, MEM = new Map(), DAY = 864e5;
const CTX = "Pathology practical";
const pl = (n, w) => (window.pl ? window.pl(n, w) : `${n} ${w}`);

/* ---------- المحتوى ---------- */
export async function load(id) {
  const k = `${id}|${pv("pxv")}`; if (MEM.has(k)) return MEM.get(k);
  const ok = (x) => (x && Array.isArray(x.items) && x.items.length && Array.isArray(x.topics) ? x : null);
  let d = null;
  if (isOff()) d = ok(vcAny("px." + id));
  else d = await vcached("px." + id, pv("pxv"), TTL, () => S.api.get("qbank/_px_" + id).then(ok)).catch(() => ok(vcAny("px." + id)));
  if (d) MEM.set(k, d);
  return d;
}
const topicOf = (D, it) => D.topics.find((t) => t.k === it.t) || { n: it.t, h: 1 };
const isHisto = (D, it) => !!topicOf(D, it).h;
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
  return L.map((x, j) => { const ctx = it.i && (x.v === "Identify" || !/^(Gross|Microscopic|Describe|Cause)$/.test(x.v) || !histo) ? it.i : "";
    return { ...x, q: ctx && x.qa ? x.qa : x.q, id: `${it.id}:${j}`, ctx, it }; });
}
// سؤال يكشف اسم الحالة (ما ينفع ويا Identify بنفس السؤال)
const STOP = new Set(["disease", "diseases", "syndrome", "disorders", "anemia", "anaemia", "tumor", "tumors", "inflammation", "chronic", "acute", "cells", "change", "patterns", "their"]);
// فرع جوابه بنص الشريحة (مثلاً «Describe the microscopic features» والصورة موصوفة بنفس الكلام) — بالامتحان الحقيقي الصورة تنعرض بدون كلام
const SW = new Set(["with", "from", "that", "this", "there", "their", "which", "these", "those", "into", "have", "been", "also", "more", "less", "than", "very", "between", "within", "without", "show", "shows", "seen", "still", "area", "areas"]);
const words = (t) => new Set((String(t).toLowerCase().match(/[a-zα-ω]{4,}/g) || []).filter((w) => !SW.has(w)));
const shown = (q, it) => { if (!it.i || q.v === "Identify") return false; const A = [...words(q.a)], I = words(it.i); return A.length >= 3 && A.filter((w) => I.has(w)).length / A.length >= 0.34; };
const leaks = (q, it) => String(it.n).toLowerCase().split(/[^a-zα-ω0-9]+/).filter((w) => w.length >= 5 && !STOP.has(w)).some((w) => String(q.q).toLowerCase().includes(w));

/* ---------- التقدّم بالتلفون ---------- */
const PK = (id) => `mucom50.px.${(S.user && S.user.uid) || "x"}.${id}`;
const prog = (id) => { try { return JSON.parse(localStorage.getItem(PK(id)) || "{}") || {}; } catch { return {}; } };
const setProg = (id, P) => { try { localStorage.setItem(PK(id), JSON.stringify(P)); } catch {} };
function mark(D, q, g) {
  const P = prog(D.id); P[q.id] = { g, at: Date.now() }; setProg(D.id, P);
  const mid = "px:" + D.id + ":" + q.id;
  if (g >= 1) MB.right(mid);
  else MB.add({ id: mid, src: "px", sk: "pathology", tag: topicOf(D, q.it).n, q: `${q.ctx ? q.ctx + "\n" : ""}[${q.v}] ${q.q}`, a: q.a, x: q.it.n });
}
const weakOf = (D) => { const P = prog(D.id); return Object.keys(P).filter((k) => P[k].g < 1); };

/* ---------- فتح الملزمة (الصورة الحقيقية) ---------- */
async function openLec(D, it) {
  try {
    const st = await import("./state.js"), t = topicOf(D, it), rx = new RegExp(t.re || t.k, "i");
    const sb = (await st.getSubjects()).find((s) => /^patholog/i.test(s.name || "") && (!s.stage || +s.stage === +st.currentStage()));
    const l = sb && (await st.getLecturesOf(sb.id)).find((x) => x.kind === "practical" && rx.test(x.title || ""));
    if (!l) return toast("ما لگيت ملزمة هالموضوع بالمحاضرات");
    closeSheet(); (await import("./lectures.js")).openLectureById(l.id);
  } catch (e) { console.warn(e); toast("تعذر فتح الملزمة", "err"); }
}

/* ---------- الخانة ---------- */
const HOW = [["Identify", "شنو هذا؟ اسم الآفة أو الحالة"], ["Gross", "شكله بالعين: اللون، الحجم، القوام، الحدود"], ["Microscopic", "تحت المجهر: الخلايا وترتيبها والعلامة المميزة"],
  ["Describe", "صف اللي تشوفه — بالهيماتو غالباً <bdi dir=\"ltr\">Describe the blood film</bdi>"], ["Cause", "السبب — مثلاً <bdi dir=\"ltr\">Nutmeg liver: right-sided heart failure</bdi>"]];
export async function open(id = "path1", view = "") {
  const b = openSheet(`<div class="pxh"><div class="skel"></div></div>`, "full");
  const D = await load(id), box = $(".pxh", b);
  if (!D) { box.innerHTML = `<h2>🔬 الأمراض العملي</h2><div class="attn-ok">${isOff() ? "افتحها مرة وحدة ويا نت حتى تنحفظ بتلفونك." : "المحتوى بعده ما نزل."}</div>`; return; }
  const com = D.items.filter((x) => x.s).length, weak = weakOf(D).length;
  box.innerHTML = `<p class="muted small">مادة الامتحان · Pathology Practical</p><h2>🔬 الأمراض العملي</h2>
    <p class="pxh-sub">12 سؤال Short essay: <b>8 Histo + 4 Hemato</b> · بالقاعات، والأسئلة صور على الداتا شو · تقريباً نص ساعة لكل مجموعة <small>(الوقت مبدئي)</small></p>
    <div class="pxh-g">
      <button type="button" data-v="com"><i>⭐</i><b>الـ Commons</b><small>${com} حالة شائعة من ${D.items.length} بالملازم السبعة</small></button>
      <button type="button" data-v="drill"><i>✍️</i><b>تمرين Short essay</b><small>اكتب ← اكشف ← قيّم نفسك</small></button>
      <button type="button" data-v="mock"><i>⏱️</i><b>امتحان تجريبي</b><small>12 سؤال (8 + 4) بنص ساعة</small></button>
      <button type="button" data-v="weak" ${weak ? "" : "disabled"}><i>📕</i><b>اللي ما عرفتها</b><small>${weak ? pl(weak, "سؤال") : "بعدك ما غلطت"}</small></button>
    </div>
    <section class="pxh-how"><h3>شلون تجاوب؟</h3><ul>${HOW.map(([v, t]) => `<li><b dir="ltr">${v}</b><span>${t}</span></li>`).join("")}</ul>
      <p>📽️ كل سؤال صورة على الداتا شو: تعوّد على صور الملزمة نفسها (زر «📖 الصورة بالملزمة» بكل سؤال) — الصورة اللي شفتها بالمختبر هي اللي تطلع.</p>
      <p>الجواب قصير ومركز: <b>الاسم + 2–4 علامات مميزة + السبب</b>. 12 سؤال بنص ساعة ≈ دقيقتين ونص للسؤال.</p>
      <p class="muted small">⚠️ شكل الأسئلة مبدئي من اتصال الممثلية ويا الدكتورة، وممكن تجي أنواع ثانية (Karyotype، Type of inheritance، Further tests، Comment on CBC…) — كلها موجودة بالتمرين.</p></section>
    <p class="muted tiny">المحتوى من الملازم العملية السبعة. إذا شي يختلف ويا الملزمة، الملزمة أصح.</p>`;
  $$("[data-v]", box).forEach((x) => (x.onclick = () => ({ com: () => commons(D), drill: () => drill(D), mock: () => mock(D), weak: () => drill(D, { weak: true }) })[x.dataset.v]()));
  if (view) ({ com: () => commons(D), drill: () => drill(D), mock: () => mock(D) })[view]?.();
}

/* ---------- ⭐ الـ Commons ---------- */
const FLD = [["g", "Gross"], ["m", "Microscopic"], ["c", "Cause"], ["x", "Key points"]];
function commons(D, t0 = "", all = false) {
  const b = openSheet(`<div class="pxc"><header class="pxc-h"><button class="btn sm ghost" data-back>‹ رجوع</button><h2>⭐ الـ Commons</h2></header>
    <div class="cats pxc-t">${[["", "الكل"], ...D.topics.map((t) => [t.k, t.n])].map(([k, n]) => `<button class="cat ${k === t0 ? "on" : ""}" data-t="${esc(k)}" dir="auto">${esc(n)}</button>`).join("")}</div>
    <label class="switch pxc-s"><input type="checkbox" ${all ? "checked" : ""} data-all><i></i><span>كل الحالات (مو بس الشائعة)</span></label>
    <div class="pxc-l"></div></div>`, "full");
  const draw = () => {
    const L = D.items.filter((x) => (!t0 || x.t === t0) && (all || x.s));
    $(".pxc-l", b).innerHTML = L.map((it) => `<details class="pxi" data-id="${esc(it.id)}"><summary><b dir="ltr">${esc(it.n)}</b>${it.s ? `<i title="شائع">⭐</i>` : ""}<small dir="auto">${esc(topicOf(D, it).n)}</small></summary>
      ${it.i ? `<p class="pxi-i" dir="ltr"><span>${isHisto(D, it) ? "Image / specimen" : "Case"}</span>${esc(it.i)}</p>` : ""}
      ${FLD.filter(([k]) => it[k]).map(([k, n]) => `<div class="pxi-f"><span>${n}</span><p dir="ltr" data-eli data-eli-text="${esc(`${it.n} — ${n}: ${it[k]}`)}" data-eli-ctx="${CTX}">${esc(it[k])}</p></div>`).join("")}
      ${(it.q || []).filter((z) => z[3]).length ? `<p class="pxq-o">⚠️ بعض الأجوبة مو مكتوبة بالملزمة — تأكد منها</p>` : ""}
      <div class="row-actions tight"><button class="btn sm primary-soft" data-dr>✍️ تمرّن عليها</button><button class="btn sm ghost" data-lec>📖 الملزمة</button></div></details>`).join("") || `<p class="muted">ماكو حالات هنا.</p>`;
    $$(".pxi", b).forEach((d) => { const it = D.items.find((x) => x.id === d.dataset.id); $("[data-dr]", d).onclick = () => drill(D, { item: it.id }); $("[data-lec]", d).onclick = () => openLec(D, it); });
  };
  $$("[data-t]", b).forEach((x) => (x.onclick = () => { t0 = x.dataset.t; $$("[data-t]", b).forEach((y) => y.classList.toggle("on", y === x)); draw(); }));
  $("[data-all]", b).onchange = (e) => { all = e.target.checked; draw(); };
  $("[data-back]", b).onclick = () => open(D.id);
  draw();
}

/* ---------- ✍️ التمرين ---------- */
function pool(D, { t = "", item = "", weak = false, com = false } = {}) {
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
  ${q.ctx ? `<p class="pxq-c" dir="ltr" data-eli data-eli-wait data-eli-text="${esc(q.ctx)}" data-eli-ctx="${CTX}">${esc(q.ctx)}</p>` : ""}
  <p class="pxq-q" dir="ltr" data-eli data-eli-text="${esc(q.q)}" data-eli-ctx="${CTX}">${esc(q.q)}</p>`;
function drill(D, opt = {}) {
  let t = opt.t || "", com = !!opt.com, last = "", n = 0, ok = 0;
  const b = openSheet(`<div class="pxd"><header class="pxc-h"><button class="btn sm ghost" data-back>‹ رجوع</button><h2>${opt.weak ? "📕 اللي ما عرفتها" : "✍️ تمرين Short essay"}</h2></header>
    ${opt.item || opt.weak ? "" : `<div class="cats pxc-t">${[["", "الكل"], ...D.topics.map((x) => [x.k, x.n])].map(([k, nm]) => `<button class="cat ${k === t ? "on" : ""}" data-t="${esc(k)}" dir="auto">${esc(nm)}</button>`).join("")}</div>
    <label class="switch pxc-s"><input type="checkbox" data-com ${com ? "checked" : ""}><i></i><span>⭐ الشائع بس</span></label>`}
    <div class="pxd-s" aria-live="polite"></div><div class="pxd-b"></div></div>`, "full");
  const next = () => {
    const L = pool(D, { t, item: opt.item, weak: opt.weak, com });
    const box = $(".pxd-b", b);
    if (!L.length) { box.innerHTML = `<div class="attn-ok">${opt.weak ? "خلصت كلها 👏 ماكو شي غلطت بيه هسة." : "ماكو أسئلة هنا."}</div>`; return; }
    const q = pick(L, prog(D.id), last); last = q.id;
    box.innerHTML = `${qCard(q, topicOf(D, q.it).n)}<textarea class="pxq-w" rows="3" dir="auto" placeholder="اكتب جوابك (اختياري)…"></textarea>
      <button class="btn primary block" data-rev>اكشف الجواب</button>
      <div class="pxq-a" hidden><span>Model answer</span><p dir="ltr" data-eli data-eli-wait data-eli-text="${esc(q.a)}" data-eli-ctx="${CTX}">${esc(q.a)}</p>${q.o ? `<p class="pxq-o">⚠️ هذا الجواب مو مكتوب بالملزمة — تأكد منه</p>` : ""}</div>
      <div class="pxq-g" hidden><button class="btn sm" data-g="1">✅ عرفته</button><button class="btn sm" data-g="0.5">🟡 نص</button><button class="btn sm" data-g="0">❌ ما عرفته</button></div>
      <div class="row-actions tight pxq-f"><button class="btn sm ghost" data-lec>📖 الصورة بالملزمة</button><button class="btn sm ghost" data-skip>تخطّى ←</button></div></div>`;
    $("[data-rev]", box).onclick = (e) => { e.target.hidden = true; $(".pxq-a", box).hidden = false; $(".pxq-g", box).hidden = false; $$("[data-eli-wait]", box).forEach((x) => x.removeAttribute("data-eli-wait")); };
    $$("[data-g]", box).forEach((x) => (x.onclick = () => { const g = +x.dataset.g; mark(D, q, g); n++; if (g >= 1) ok++; stat(); next(); }));
    $("[data-lec]", box).onclick = () => openLec(D, q.it);
    $("[data-skip]", box).onclick = next;
  };
  const stat = () => { $(".pxd-s", b).textContent = n ? `هالجلسة: ${ok} من ${n} عرفتها` : ""; };
  $$("[data-t]", b).forEach((x) => (x.onclick = () => { t = x.dataset.t; $$("[data-t]", b).forEach((y) => y.classList.toggle("on", y === x)); next(); }));
  const cc = $("[data-com]", b); if (cc) cc.onchange = (e) => { com = e.target.checked; next(); };
  $("[data-back]", b).onclick = () => open(D.id);
  next();
}

/* ---------- ⏱️ الامتحان التجريبي: 12 سؤال (8 Histo + 4 Hemato) بنص ساعة ---------- */
const MOCK_MIN = 30, MK = (id) => `mucom50.pxm.${(S.user && S.user.uid) || "x"}.${id}`;
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// الشائع يطلع أكثر (الدكتورة: «أغلب الأسئلة من الـ commons»)، واللي إلها صورة/حالة (i) أكثر — الامتحان الحقيقي على صور وحالات
const wpick = (L, n) => { const out = [], A = L.slice(); while (out.length < n && A.length) { const w = A.map((x) => (x.s ? 3 : 1) * (x.i ? 3 : 1)), s = w.reduce((a, b) => a + b, 0); let r = Math.random() * s, i = 0; for (; i < A.length; i++) { r -= w[i]; if (r <= 0) break; } out.push(A.splice(Math.min(i, A.length - 1), 1)[0]); } return out; };
// بالامتحان بس الحالات اللي إلها سؤال بشكل الامتحان (Identify/Gross/Microscopic/Cause/سؤال إضافي) — «اكتب النقاط المهمة» يبقى للتمرين
const mockable = (D, x) => qsOf(D, x).some((q) => q.v !== "Key points");
export function buildMock(D) {
  const H = D.topics.filter((t) => t.h), by = (k) => D.items.filter((x) => x.t === k && mockable(D, x));
  let histo = H.flatMap((t) => wpick(by(t.k), 1));   // سؤال من كل ملزمة Histo
  histo = histo.concat(wpick(D.items.filter((x) => isHisto(D, x) && !histo.includes(x) && mockable(D, x)), 8 - histo.length));
  const heme = D.topics.filter((t) => !t.h).flatMap((t) => wpick(by(t.k), 2));
  const fill = 12 - histo.length - heme.length, rest = fill > 0 ? wpick(D.items.filter((x) => !histo.includes(x) && !heme.includes(x) && mockable(D, x)), fill) : [];
  return shuffle([...histo, ...heme, ...rest]).slice(0, 12).map((it) => {
    const Q = qsOf(D, it), idq = Q.find((q) => q.v === "Identify");
    // ويا Identify: الفرع الثاني بصيغة بدون اسم (qa)، والإضافي اللي بيه الاسم ما ينختار؛ واللي جوابه مكتوب بوصف الصورة/الحالة نفسه ما ينسأل
    const others = shuffle(Q.filter((q) => q !== idq && (!idq || q.qa || !leaks(q, it)) && !shown(q, it)));
    return { it: it.id, sub: (idq ? [idq, others[0]] : others.slice(0, 2)).filter(Boolean).map((q) => q.id), anon: !!idq };
  });
}
// الامتحان المحفوظ بالتلفون: at = وقت البدء (0 = بعده ما بدأ)، mode = real (مثل الحقيقي) أو free (على راحتي)، A = الأجوبة بمفتاح «سؤال:فرع»
function getRun(D) {
  let run = null; try { run = JSON.parse(localStorage.getItem(MK(D.id)) || "null"); } catch {}
  if (!run || run.done || !Array.isArray(run.Q) || (run.at && Date.now() - run.at > 3 * 3600e3)) run = { at: 0, Q: buildMock(D), A: {}, done: false, mode: "real" };
  return run;
}
const qmap = (D) => Object.fromEntries(D.items.flatMap((it) => qsOf(D, it)).map((q) => [q.id, q]));
// 🏛️ الامتحان التجريبي = «قاعة الامتحان» (3D): الأسئلة على الداتا شو، والجواب بورقة الإجابة (js/pxhall.js)
async function mock(D) {
  const run = getRun(D), QQ = qmap(D), save = () => { try { localStorage.setItem(MK(D.id), JSON.stringify(run)); } catch {} };
  save();
  const slides = run.Q.map((x, i) => {
    const it = D.items.find((y) => y.id === x.it) || {}, subs = x.sub.map((id) => QQ[id]).filter(Boolean);
    return { n: i + 1, histo: isHisto(D, it), ctx: (subs.find((q) => q.ctx) || {}).ctx || it.i || "",
      subs: subs.map((q, j) => ({ k: `${i}:${j}`, l: String.fromCharCode(97 + j), q: x.anon && q.qa ? q.qa : q.q })) };
  });
  try { (await import("./pxhall.js")).open({ title: D.title || "Pathology practical", slides, run, save, onEnd: () => paper(D, run), onList: () => paper(D, run) }); }
  catch (e) { console.warn("pxhall", e); paper(D, run); }
}
// 📄 الورقة (النسخة البسيطة بدون قاعة، والنتيجة بعد التسليم)
function paper(D, run) {
  if (!run.at) run.at = Date.now();   // بدأ من الورقة: الوقت يبدي هسة
  const save = () => { try { localStorage.setItem(MK(D.id), JSON.stringify(run)); } catch {} };
  save();
  const QQ = qmap(D);
  const b = openSheet(`<div class="pxm"><header class="pxc-h"><button class="btn sm ghost" data-back>‹ رجوع</button><h2>⏱️ امتحان تجريبي</h2><b class="pxm-t" aria-live="off"></b></header>
    <p class="muted small">12 سؤال: 8 Histo + 4 Hemato. اكتب جواب قصير لكل فرع، وبالأخير شوف الأجوبة النموذجية وقيّم نفسك أو خلّي «🤖 صحّحلي».</p>
    <ol class="pxm-l">${run.Q.map((x, i) => { const it = D.items.find((y) => y.id === x.it); if (!it) return ""; const subs = x.sub.map((id) => QQ[id]).filter(Boolean);
      const ctx = (subs.find((q) => q.ctx) || {}).ctx || it.i || "";
      const qt = (q) => (x.anon && q.qa ? q.qa : q.q);
      return `<li class="pxm-q" data-i="${i}"><div class="pxq-h"><span class="pxv">Q${i + 1}</span><small dir="auto">${esc(topicOf(D, it).n)} · ${isHisto(D, it) ? "Histo" : "Hemato"}</small></div>
        ${ctx ? `<p class="pxq-c" dir="ltr" data-eli data-eli-wait data-eli-text="${esc(ctx)}" data-eli-ctx="${CTX}">${esc(ctx)}</p>` : ""}
        ${subs.map((q, j) => `<div class="pxm-s" data-s="${i}:${j}"><p class="pxq-q" dir="ltr"><b>${String.fromCharCode(97 + j)})</b> ${esc(qt(q))}</p>
          <textarea rows="2" dir="auto" placeholder="جوابك…">${esc(run.A[`${i}:${j}`] || "")}</textarea></div>`).join("")}</li>`; }).join("")}</ol>
    <button class="btn primary block" data-end>سلّم الورقة</button><div class="pxm-r"></div></div>`, "full");
  $("[data-back]", b).onclick = () => open(D.id);
  if (run.done) { $(".pxm-t", b).textContent = "✓"; return results(D, run, QQ, b); }
  $$("textarea", b).forEach((ta) => (ta.oninput = () => { run.A[ta.closest("[data-s]").dataset.s] = ta.value; save(); }));
  const tEl = $(".pxm-t", b), endAt = run.at + MOCK_MIN * 6e4;
  const tick = () => { if (!b.isConnected || run.done) return clearInterval(T); const s = Math.max(0, Math.round((endAt - Date.now()) / 1000)); tEl.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; tEl.classList.toggle("low", s < 300); if (!s) end(true); };
  const T = setInterval(tick, 1000); tick();
  const end = (auto) => { if (run.done) return; run.done = true; save(); clearInterval(T); if (auto) toast("خلص الوقت ⏰ — انسلمت الورقة"); results(D, run, QQ, b); };
  $("[data-end]", b).onclick = () => end(false);
}
function results(D, run, QQ, b) {
  $("[data-end]", b).remove(); $$("textarea", b).forEach((x) => (x.readOnly = true));
  $$("[data-eli-wait]", b).forEach((x) => x.removeAttribute("data-eli-wait"));   // انسلمت: 🧒 على الحالات يطلع
  const M = run.M || (run.M = {});
  $$(".pxm-s", b).forEach((el) => {
    const [i, j] = el.dataset.s.split(":").map(Number), q = QQ[run.Q[i].sub[j]]; if (!q) return;
    el.insertAdjacentHTML("beforeend", `<div class="pxq-a"><span>Model answer</span><p dir="ltr" data-eli data-eli-text="${esc(q.a)}" data-eli-ctx="${CTX}">${esc(q.a)}</p>${q.o ? `<p class="pxq-o">⚠️ مو مكتوب بالملزمة</p>` : ""}</div>
      <div class="pxq-g"><button class="btn sm" data-m="1">✅ 1</button><button class="btn sm" data-m="0.5">🟡 ½</button><button class="btn sm" data-m="0">❌ 0</button><small class="pxm-why"></small></div>`);
    $$("[data-m]", el).forEach((x) => (x.onclick = () => { setM(el.dataset.s, +x.dataset.m, ""); }));
  });
  const setM = (k, m, why) => {
    M[k] = { m, why }; try { localStorage.setItem(MK(D.id), JSON.stringify(run)); } catch {}
    const el = $(`.pxm-s[data-s="${k}"]`, b); if (el) { $$("[data-m]", el).forEach((x) => x.classList.toggle("on", +x.dataset.m === m)); $(".pxm-why", el).textContent = why || ""; }
    const [i, j] = k.split(":").map(Number), q = QQ[run.Q[i].sub[j]]; if (q) mark(D, q, m);
    score();
  };
  const total = $$(".pxm-s", b).length;
  const score = () => { const v = Object.values(M), s = v.reduce((a, x) => a + x.m, 0); $(".pxm-r", b).innerHTML = `<div class="pxm-sc"><b>${s} / ${total}</b><small>${v.length < total ? `قيّمت ${v.length} من ${total}` : s >= total * 0.75 ? "ممتاز 👏" : s >= total / 2 ? "زين — راجع اللي غلطت بيه" : "راجع الـ Commons وارجع جرّب"}</small></div>
    <div class="row-actions tight"><button class="btn sm primary" data-ai>🤖 صحّحلي</button><button class="btn sm" data-again>🔁 امتحان جديد</button></div>`;
    $("[data-again]", b).onclick = () => { try { localStorage.removeItem(MK(D.id)); } catch {} open(D.id, "mock"); };   // الخانة تحت، والقاعة فوكها
    $("[data-ai]", b).onclick = (e) => aiMark(D, run, QQ, setM, e.target);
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
async function aiMark(D, run, QQ, setM, btn) {
  const items = []; run.Q.forEach((x, i) => x.sub.forEach((id, j) => { const q = QQ[id], ans = String(run.A[`${i}:${j}`] || "").trim(); if (q) items.push({ id: `${i}:${j}`, q, ans }); }));
  const blank = items.filter((x) => !x.ans); blank.forEach((x) => setM(x.id, 0, "ما كتبت جواب"));
  const L = items.filter((x) => x.ans); if (!L.length) return toast("ما كتبت ولا جواب");
  const Q = quota(); if (Q.left <= 0) return toast(`خلص حد التصحيح اليوم (${QDAY}) — قيّم نفسك بالأزرار`);
  const ai = await import("./ai.js");
  if (ai.aiOff && ai.aiOff()) return toast("⏸️ الذكاء الاصطناعي موقوف مؤقتاً — قيّم نفسك بالأزرار");
  if (!(await ai.aiReady().catch(() => false))) return toast("الذكاء الاصطناعي مو مفعّل");
  btn.disabled = true; const t0 = btn.textContent; btn.textContent = "⏳ دا يصحّح…";
  try {
    const text = `${D.title || "Pathology practical"} — grade these items:\n` + JSON.stringify(L.map((x) => ({ id: x.id, type: x.q.v, max: 1, context: x.q.ctx || "", question: x.q.q, model_answer: x.q.a, student_answer: x.ans.slice(0, 1200) })), null, 1);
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
export async function homeCard(el) {
  if (!el || !S.user || S.guest) return;
  try {
    const a = await activeExam(); if (!a || !el.isConnected) return;
    const d = Math.max(0, Math.ceil((new Date(a.x.at).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / DAY));
    el.innerHTML = `<div class="pxhc"><div class="pxhc-t"><b>🔬 الأمراض العملي</b><small>${d === 0 ? "اليوم" : d === 1 ? "باچر" : `باقي ${pl(d, "يوم")}`} · 12 Short essay (8 Histo + 4 Hemato)</small></div>
      <div class="pxhc-b"><button type="button" data-v="com">⭐ Commons</button><button type="button" data-v="drill">✍️ تمرين</button><button type="button" data-v="mock">⏱️ تجريبي</button></div></div>`;
    $$("[data-v]", el).forEach((x) => (x.onclick = () => open(a.px, x.dataset.v)));
    dispatchEvent(new Event("nowstrip"));
  } catch (e) { console.warn("px card", e); }
}
