// 🔬 «خانة الامتحان» المؤقتة: كل شي يخص امتحان واحد بمكان واحد — الموعد، الآلية، المادة، صور السلايدات، التدريب، والمساعد
// تطلع بالرئيسية لحد ما ينتهي الامتحان (HUB.ends). التقدّم ينحفظ بتلفون الطالب.
import { S, isStaff, canLectures, needMember } from "./state.js";
import { $, $$, esc, toast, openSheet } from "./ui.js";
import { NOW } from "./data.js";
import { HUB } from "./hub-para2.js";
import * as SU from "./scopeui.js";
import * as MB from "./mistakes.js";
const imgSrc = (d) => { const s = String(d || ""); return /^data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(s) || /^(?:__|data)\/[\w./-]+\.(?:jpe?g|png|webp)$/.test(s) ? s : ""; }; // 🛡️ نسخة محلية (مو import) — حتى ui.js قديم بالكاش ما يوكّف التطبيق

const pl = (n, w) => (window.pl ? window.pl(n, w) : `${n} ${w}`);
const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const DAY = 864e5;
const hh = (h) => { const H = Math.floor(h), m = Math.round((h - H) * 60); return `${H > 12 ? H - 12 : H}:${String(m).padStart(2, "0")}`; };
const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const fmtD = (d) => `${d.getDate()}/${d.getMonth() + 1}`;
const IDS = HUB.labs.flatMap((l) => l.ids);
const P = (id) => HUB.P[id];
const BR = Object.fromEntries(HUB.branches);
const labOf = (id) => HUB.labs.find((l) => l.ids.includes(id));
// الاسم العلمي مثل ما يريده الفرع: Genus بحرف Capital، وخط تحت كل كلمة لوحدها
export const sci = (n) => `<span class="sci" dir="ltr">${esc(n).split(" ").map((w) => `<u>${w}</u>`).join(" ")}</span>`;
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const nl = (t) => String(t).split("\n").map((l) => (/^📘/.test(l.trim()) ? `<span class="hb-ref">${esc(l.trim())}</span>` : /^⚠️/.test(l.trim()) ? `<span class="hb-cfl">${esc(l.trim())}</span>` : esc(l))).join("<br>");
// اسم العيّنة: السلايدات العامة بالملزمة (Schistosoma spp. / Taenia spp.)
export const specLabel = (i, sp) => (sp && sp.gen ? `${sp.n} — ${P(i).n.split(" ")[0]} spp.` : `${sp ? sp.n : ""} of ${P(i).n}`);

// 📕 دفتر أغلاطي: شكل الغلطة من كل أداة بالخانة (نفس الـ id = نفس الغلطة، مثلاً Q B بالتجريبي = نفس البطاقة)
const mCard = (i, b) => ({ id: `card:${i}.${b}`, src: "card", sk: "parasitology", tag: P(i).n, q: `${BR[b]} — ${P(i).n}?`, a: P(i).f[b] || "" });
const mQ18 = (D, i, n) => { const fx = (D.fix[i] && D.fix[i][n + 1]) || (i !== "hd" && D.fix._all[n + 1]) || ""; return { id: `q18:${i}.${n}`, src: "q18", sk: "parasitology", tag: P(i).n, q: `${D.Q[n]} — ${P(i).n}?`, a: D.P[i][n], x: fx ? `⚠️ تصحيح للملف الشامل: ${fx}` : "" }; };
const mQuick = (q) => ({ id: "quick:" + MB.hid(q.q), src: "quick", sk: "parasitology", q: q.q, o: q.o, ai: Math.max(0, q.o.indexOf(q.a)), x: q.ex || "" });
const mMockId = (x) => ({ id: `mock:${x.i}.${x.spc.k}`, src: "mock", sk: "parasitology", tag: P(x.i).n, ...(x.pic && x.pic.st ? { img: x.pic.t, q: "Identify — شنو هالسلايد؟ (الطفيلي + المرحلة)" } : { q: `Identify: ${x.spc.d}` }), a: specLabel(x.i, x.spc), x: x.pic && x.pic.st && !x.spc.gen ? `🔑 ${x.spc.d}` : "" });
export async function mistakesOf() {
  const s = st(), out = [];
  // «أخطائي» القديمة: نرجّع كل وحدة لنفس الـ id اللي تاخذه الآن (حتى ما تتكرر ويا الجديدة)
  (s.wrong || []).forEach((w) => {
    const d = /^Identify: /.test(w.q) ? w.q.slice(10) : "";
    for (const i of IDS) {
      const sp = d && P(i).sp.find((y) => y.d === d); if (sp) return out.push({ id: `mock:${i}.${sp.k}`, src: "mock", sk: "parasitology", tag: P(i).n, q: w.q, a: specLabel(i, sp) });
      const b = HUB.branches.find(([k]) => w.q === `${BR[k]} of ${P(i).n}?`); if (b) return out.push(mCard(i, b[0]));
    }
    out.push({ id: "quick:" + MB.hid(w.q), src: "quick", sk: "parasitology", q: w.q, a: w.a, x: w.ex || "" });
  });
  Object.entries(s.fc || {}).forEach(([k, v]) => { const [i, b] = k.split("."); if (v === 0 && HUB.P[i] && BR[b]) out.push(mCard(i, b)); });
  const z = Object.entries(s.q18 || {}).filter(([, v]) => v === 0);
  if (z.length) { const D = await q18data(); z.forEach(([k]) => { const [i, n] = k.split("."); if (HUB.P[i] && D.P[i]) out.push(mQ18(D, i, +n)); }); }
  return out;
}

export const studyHubActive = () => (hubActive() ? { title: HUB.title } : null);
// ⏰ (طلب حسن 2026-12-09) اليوم الدراسي يخلص 2 الظهر: الخانة تبقى لحد 2 الظهر من يوم امتحان الطالب (أو نهاية امتحانه إذا بعد 2)
//   وبعدها تختفي عنده حتى لو بعد كروبات ثانية ما امتحنت. اللي ما معروف كروبه: لحد 2 الظهر من آخر يوم امتحان.
//   الوقت ينحسب من الجدول (async) وينحفظ بالتلفون، فـ hubActive يبقى فوري للزون ووضع الدراسة.
const EK = () => `mucom50.hubend.${HUB.id}.${S.user ? S.user.uid : "x"}`;
const myEnd = () => { try { return +localStorage.getItem(EK()) || 0; } catch { return 0; } };
export const hubActive = () => { const n = Date.now(), e = myEnd(); return n < new Date(HUB.ends).getTime() && (!e || n < e) && !S.guest && !!S.profile; };

/* ---------- التقدّم (بتلفون الطالب) ---------- */
const LK = () => `mucom50.hub.${HUB.id}.${S.user ? S.user.uid : "x"}`;
function st() { try { return { read: false, done: {}, pics: false, mock: [], quick: [], wrong: [], fc: {}, ...(JSON.parse(localStorage.getItem(LK()) || "{}")) }; } catch { return { read: false, done: {}, pics: false, mock: [], quick: [], wrong: [], fc: {} }; } }
function save(s) { try { localStorage.setItem(LK(), JSON.stringify(s)); } catch {} }
const upd = (fn) => { const s = st(); fn(s); save(s); return s; };
function steps(s = st()) {
  const nd = IDS.filter((i) => s.done[i]).length;
  return [
    { k: "read", t: "اقرأ موعدك وآلية الامتحان", ok: s.read, tab: "info" },
    { k: "study", t: `ادرس الطفيليات (${nd}/${IDS.length})`, ok: nd === IDS.length, part: nd / IDS.length, tab: "mat" },
    { k: "pics", t: "شوف صور السلايدات", ok: s.pics, tab: "pics" },
    { k: "cards", t: `بطاقات الاستذكار (${fcKnown(s)}/${IDS.length * HUB.branches.length})`, ok: fcKnown(s) >= IDS.length * HUB.branches.length * 0.8, part: Math.min(1, fcKnown(s) / (IDS.length * HUB.branches.length * 0.8)), tab: "train", act: "cards" },
    { k: "quick", t: "جاوب أسئلة سريعة (جولة كاملة)", ok: s.quick.length > 0, tab: "train" },
    { k: "mock", t: "سوّي امتحان تجريبي كامل (10 محطات)", ok: s.mock.length > 0, tab: "train" }
  ];
}
const fcKnown = (s) => Object.values(s.fc || {}).filter((v) => v === 1).length;
function pct(s = st()) {
  const w = { read: 1, study: 3, cards: 2, pics: 1, quick: 1, mock: 3 }, sp = steps(s);
  const tot = Object.values(w).reduce((a, b) => a + b, 0);
  return Math.round((sp.reduce((a, x) => a + w[x.k] * (x.ok ? 1 : x.part || 0), 0) / tot) * 100);
}

/* ---------- المواعيد: من الجدول الأسبوعي + استثناءات الخميس ---------- */
let SLOTS = null;
async function slots() {
  if (SLOTS) return SLOTS;
  const { loadTT } = await import("./timetable.js"); const T = await loadTT().catch(() => null);
  const sun = parse(HUB.starts); sun.setDate(sun.getDate() - sun.getDay());
  SLOTS = {};
  ((T && T.slots) || []).filter((x) => x.k === "lab" && x.subj === HUB.lab).forEach((x) => {
    SLOTS[x.tgt] = { sub: x.tgt, date: new Date(sun.getTime() + x.day * DAY), s: x.s, e: x.e };
  });
  for (const [sub, o] of Object.entries(HUB.ovr)) SLOTS[sub] = { sub, date: parse(o.date), s: o.s, e: o.e, note: o.note, moved: true };
  return SLOTS;
}
const atOf = (x, h) => { const d = new Date(x.date); d.setHours(Math.floor(h), Math.round((h % 1) * 60), 0, 0); return d.getTime(); };
async function mySlot() { const sub = S.profile && S.profile.subgroup; return sub ? (await slots())[sub] || null : null; }
const endOf = (x) => Math.max(atOf(x, 14), atOf(x, x.e)); // 2 الظهر من يوم امتحانه، أو نهاية امتحانه إذا بعدها
async function calcEnd() {
  const L = Object.values(await slots().catch(() => ({}))), x = await mySlot().catch(() => null);
  const e = Math.min(new Date(HUB.ends).getTime(), x ? endOf(x) : L.length ? Math.max(...L.map(endOf)) : Infinity);
  try { if (isFinite(e)) localStorage.setItem(EK(), String(e)); } catch {}
  return e;
}
function whenTxt(x) { return `${DAYS[x.date.getDay()]} <bdi dir="ltr">${fmtD(x.date)}</bdi> · <bdi dir="ltr">${hh(x.s)}–${hh(x.e)}</bdi>`; }
function countdown(x) {
  if (!x) return "";
  const a = atOf(x, x.s), b = atOf(x, x.e), n = Date.now();
  if (n >= b) return `<span class="hb-cd done">✓ خلص امتحانك</span>`;
  if (n >= a) return `<span class="hb-cd now">🔴 امتحانك هسة</span>`;
  const h = (a - n) / 36e5;
  const t = h < 1 ? `باقي ${pl(Math.max(1, Math.round(h * 60)), "دقيقة")}` : h < 24 ? `باقي ${pl(Math.round(h), "ساعة")}` : `باقي ${pl(Math.ceil(h / 24), "يوم")}`;
  return `<span class="hb-cd ${h < 24 ? "hot" : ""}">⏳ ${t}</span>`;
}

/* ---------- بطاقة الرئيسية ---------- */
const badgeOf = (x) => { if (!x) return "امتحان الأسبوع"; const d = Math.round((new Date(x.date).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / DAY); return d <= 0 ? "امتحانك اليوم" : d === 1 ? "امتحانك باچر" : d < 7 ? "امتحان هالأسبوع" : "امتحان الأسبوع الجاي"; };
export async function hubCard(el) {
  if (!el || !hubActive()) return;
  await calcEnd(); if (!hubActive()) { el.innerHTML = ""; return; } // يومه الامتحاني خلص
  const x = await mySlot(), p = pct(), sp = steps(), nx = sp.find((s) => !s.ok);
  el.innerHTML = `<article class="hb-card" id="hb-open" tabindex="0">
    <div class="hb-c-top"><span class="hb-badge">🔬 ${badgeOf(x)}</span>${countdown(x)}</div>
    <h3>${esc(HUB.title)}</h3>
    <p class="hb-c-en"><bdi dir="ltr">Labs 6–10 · ${HUB.stations} Stations</bdi> · ${HUB.grade} درجات من السعي</p>
    <div class="hb-c-when">📍 ${x ? `موعدك <b>${whenTxt(x)}</b> <small>(${esc(x.sub)}${x.moved ? " — موعد معدّل" : ""})</small>` : `من ${fmtD(parse(HUB.starts))} لحد 9/12 — كل كروب بوقت مختبر الطفيليات مالته`}</div>
    <div class="hb-prog"><div class="hb-bar"><i style="width:${p}%"></i></div><b>${p}%</b></div>
    <p class="hb-c-next">${nx ? `الخطوة الجاية: <b>${esc(nx.t)}</b>` : "🎉 كملت كل الخطوات — راجع أخطاءك وسوّي تجريبي ثاني"}</p>
    <div class="hb-c-act">
      <button class="btn primary" data-hb="${nx ? nx.tab : "train"}">${p ? "كمّل ←" : "ابدأ التحضير ←"}</button>
      <div class="hb-c-mini"><button data-hb="train">🎯<span>تجريبي</span></button><button data-hb="cards">🃏<span>بطاقات</span></button><button data-hb="pics">🖼️<span>الصور</span></button><button data-hb="ask">🤖<span>اسأل</span></button></div>
    </div>
  </article>`;
  $$("[data-hb]", el).forEach((b) => (b.onclick = (e) => { e.stopPropagation(); openHub(b.dataset.hb); }));
  $("#hb-open", el).onclick = () => openHub(nx ? nx.tab : "info");
}
const refreshCard = () => { const c = $("#hubcard"); if (c) hubCard(c); };

/* ---------- الخانة ---------- */
let B = null, TAB = "info", timerId = 0;
export async function openHub(tab = "info", opt = {}) {
  if (needMember()) return;
  // 🎧 وضع الدراسة يفتح تلقائياً من تدخل للمادة/التفاصيل (الطالب يكدر يطفيه)
  if (!opt.classic && (tab === "info" || tab === "mat") && studyAuto()) return (await import("./studymode.js")).openStudy();
  TAB = tab;
  B = openSheet(`<div class="hb"><div class="hb-hero" id="hb-hero"></div>
    <button class="hb-sm" id="hb-sm">🎧 <b>وضع الدراسة</b><small>تركيز، استذكار، مؤقت، ومساعد — كلشي بشاشة وحدة</small><i>←</i></button>
    <div class="hb-steps" id="hb-steps"></div>
    <nav class="hb-tabs" role="tablist">${[["info", "📋", "التفاصيل"], ["mat", "🧫", "المادة"], ["pics", "🖼️", "الصور"], ["train", "🎯", "التدريب"], ["ask", "🤖", "اسأل"]].map(([k, i, v]) => `<button data-tab-h="${k}"><i>${i}</i><span>${v}</span></button>`).join("")}</nav>
    <div id="hb-body" class="hb-body"></div></div>`, "full hbs");
  await hero();
  $("#hb-sm", B).onclick = () => import("./studymode.js").then((m) => m.openStudy());
  $$("[data-tab-h]", B).forEach((b) => (b.onclick = () => go(b.dataset.tabH)));
  if (tab === "cards") { go("train"); cardsSetup($("#hb-body", B)); } else go(tab);
}
async function hero() {
  const x = await mySlot();
  $("#hb-hero", B).innerHTML = `<div class="hb-h1"><span class="hb-badge">🔬 Parasitology · Labs 6–10</span>${countdown(x)}</div>
    <h2>${esc(HUB.title)}</h2>
    <div class="hb-me">📍 ${x ? `موعدك <strong>${whenTxt(x)}</strong> <small><bdi dir="ltr">${esc(x.sub)}</bdi>${x.moved ? ` · ⚠️ ${esc(x.note)}` : ""}</small>` : `<strong>كل كروب بوقت مختبره</strong> <small>(شوف «التفاصيل»)</small>`}</div>`;
  drawSteps();
}
let STEPS_OPEN = false;
function drawSteps() {
  const s = st(), p = pct(s), sp = steps(s), nx = sp.find((x) => !x.ok);
  $("#hb-steps", B).innerHTML = `<div class="hb-sbar"><div class="hb-prog"><div class="hb-bar"><i style="width:${p}%"></i></div><b>جاهزيتك ${p}%</b></div>
      <button class="hb-stg" id="hb-stg">${STEPS_OPEN ? "إخفاء ▴" : `الخطوات ${sp.filter((x) => x.ok).length}/${sp.length} ▾`}</button></div>
    ${nx && !STEPS_OPEN ? `<button class="hb-next" data-go="${nx.tab}" ${nx.act ? `data-act="${nx.act}"` : ""}>▶ الخطوة الجاية: <b>${esc(nx.t)}</b></button>` : ""}
    ${STEPS_OPEN ? `<ol>${sp.map((x, i) => `<li class="${x.ok ? "ok" : ""}" data-go="${x.tab}" ${x.act ? `data-act="${x.act}"` : ""}><i>${x.ok ? "✓" : i + 1}</i><span>${esc(x.t)}</span></li>`).join("")}</ol>
      <button class="hb-reset" id="hb-reset">↺ صفّر تقدّمي</button>` : ""}`;
  $$("[data-go]", B).forEach((li) => (li.onclick = () => { go(li.dataset.go); if (li.dataset.act === "cards") cardsSetup($("#hb-body", B)); }));
  $("#hb-stg", B).onclick = () => { STEPS_OPEN = !STEPS_OPEN; drawSteps(); };
  const r = $("#hb-reset", B); if (r) r.onclick = () => { if (confirm("تصفّر كل تقدّمك بالخانة (الخطوات، البطاقات، النتائج، الأخطاء)؟")) { save({}); drawSteps(); go(TAB); } };
  refreshCard();
}
function go(t) {
  clearInterval(timerId); TAB = t;
  $$("[data-tab-h]", B).forEach((b) => b.classList.toggle("on", b.dataset.tabH === t));
  const body = $("#hb-body", B);
  ({ info, mat, pics, train, ask })[t](body);
  const tabs = $(".hb-tabs", B); if (tabs && tabs.getBoundingClientRect().top < 0) tabs.scrollIntoView({ block: "start" });
}

/* ---------- 📋 التفاصيل ---------- */
async function info(el) {
  const all = Object.values(await slots()).sort((a, b) => atOf(a, a.s) - atOf(b, b.s));
  const me = S.profile && S.profile.subgroup;
  el.innerHTML = `
  <div class="hb-file"><span>📄</span><div><strong>الملف الشامل للامتحان</strong><small>30 صفحة: 18 سؤال لكل طفيلي + صور السلايدات · PDF ${FILE_MB} MB</small>
    <small class="w">⚠️ بيه أخطاء ونواقص (مثل «Vector: Not mentioned») — صححناها كلها بـ«🗂️ الأسئلة الـ18» بالتدريب.</small>
    <div class="hb-row"><a class="btn sm primary" href="data/para2/practice-file.pdf" target="_blank" rel="noopener" download>⬇️ تحميل</a><button class="btn sm" id="hb-q18go">🗂️ الأسئلة الـ18 مصحّحة</button></div></div></div>
  <section class="hb-sec"><h3>1️⃣ موعد الامتحان ودرجته</h3>
    <p>الامتحان خلال الأسبوع <b>من 6 إلى <bdi dir="ltr">9/12/2026</bdi></b>. كل مجموعة فرعية تمتحن <b>بموعد مختبرها</b> حسب الجدول الأسبوعي.</p>
    <p>درجة الامتحان: <b>${HUB.grade} درجات من السعي الفصلي</b>.</p>
    <div class="hb-warn">⚠️ <b>مجاميع الخميس:</b> ${esc(HUB.holiday)} عطلة رسمية، فمواعيدهم صارت:
      <ul><li><b>A3</b>: الثلاثاء <bdi dir="ltr">8/12/2026</bdi> · <bdi dir="ltr">8:00 – 9:00</bdi></li><li><b>B</b>: الأربعاء <bdi dir="ltr">9/12/2026</bdi> · <bdi dir="ltr">9:00 – 10:00</bdi> <small>(حسب الجدول هي B4 — مجموعة B الوحيدة اللي عندها طفيليات الخميس)</small></li></ul></div>
    <p class="hb-mini">⏰ الالتزام بالأوقات المحددة وعدم التأخر.</p>
    <h4>📅 موعد كل كروب <small>(محسوب من الجدول الأسبوعي بالمنصة)</small></h4>
    <div class="hb-tt">${all.map((x) => `<div class="${x.sub === me ? "me" : ""} ${x.moved ? "mv" : ""}"><b>${esc(x.sub)}</b><span>${whenTxt(x)}</span>${x.moved ? "<i>معدّل</i>" : ""}${x.sub === me ? "<i class='y'>انت</i>" : ""}</div>`).join("") || `<p class="muted">الجدول مو متوفر هسة.</p>`}</div>
    <div class="hb-note">📌 <b>الطلبة المؤجلين للامتحان الفصلي الأول:</b> الطالب المؤجل يمتحن الفصلي الثاني <b>مرتين</b> — المرة الأولى ويا مجموعته بموعدها، وبعدين يأدي الامتحان مرة ثانية بنفس الأسبوع ويا المجاميع المحددة إله.
      <div class="hb-row"><a class="btn sm" href="${esc(HUB.deferredList)}" target="_blank" rel="noopener">📄 قائمة المؤجلين ومجاميعهم</a><button class="btn sm ghost" data-ann="${esc(HUB.deferredAnnId)}">تبليغ المؤجلين</button></div></div>
  </section>
  <section class="hb-sec"><h3>2️⃣ آلية الامتحان ونمط الأسئلة</h3>
    <div class="hb-flow">
      <div><i>1</i><b>${HUB.stations} محطات</b><small>Stations</small></div>
      <div><i>2</i><b>تستلم ورقة الأسئلة</b><small>كل سؤال مرقّم برقم محطته</small></div>
      <div><i>3</i><b>بالمحطة رقم بس</b><small>ماكو أي سؤال مكتوب بيها</small></div>
    </div>
    <p>المحطات نوعين: <b dir="ltr">🔬 Microscope</b> أو <b dir="ltr">🖼️ Lab Slides</b> (صورة من مختبرات العملي).</p>
    <p>كل محطة بيها <b>سؤالين</b>:</p>
    <div class="hb-qa"><div class="a"><span>Question A</span><b dir="ltr">Identify</b></div>
      <div class="b"><span>Question B</span><small>ممكن يكون واحد من هذني:</small><ol dir="ltr">${HUB.branches.map(([, v]) => `<li>${esc(v)}</li>`).join("")}</ol></div></div>
    <div class="hb-sci"><h4>✍️ كتابة الاسم العلمي (Scientific Name)</h4>
      <ul><li>الحرف الأول من الكلمة الأولى <b>Capital Letter</b>.</li><li>الكلمة الأولى = <b>Genus</b>، والثانية = <b>Species</b>.</li><li>خط تحت الـ Genus وخط تحت الـ Species — <b>كل كلمة لوحدها</b>.</li></ul>
      <div class="hb-ex"><span class="ok">✓ ${sci("Schistosoma haematobium")}</span><span class="no" dir="ltr">✗ <u>schistosoma Haematobium</u></span><span class="no" dir="ltr">✗ <u>Schistosoma haematobium</u> <small>(خط واحد للكلمتين)</small></span></div></div>
  </section>
  <section class="hb-sec"><h3>3️⃣ المادة المطلوبة</h3>
    <p><b>العملي (Labs):</b> من Lab 6 إلى Lab 10:</p>
    <div class="hb-labs">${HUB.labs.map((l) => `<div><b dir="ltr">Lab ${l.n} <small>(${esc(l.t)})</small></b><p>${l.ids.map((i) => sci(P(i).n)).join("<br>")}</p></div>`).join("")}</div>
    <p><b>النظري (Theory):</b> تُقرأ معلومات كل طفيلي من الطفيليات أعلاه من المحاضرات النظرية، حسب الفروع المذكورة بالفقرة الثانية.</p>
    <div class="hb-stop">❗ <b>ملاحظة مهمة:</b> المادة المشمولة (نظري وعملي) تقتصر على الطفيليات اللي انّدرست داخل المختبر فقط. أي طفيلي ما انّدرس بالمختبر <b>غير مطلوب</b> — لا بالعملي ولا بالأسئلة النظرية ضمن المحطات، حتى لو مذكور بالمحاضرات النظرية.</div>
  </section>
  <div class="hb-done">${st().read ? `<p class="ok">✓ قريت التفاصيل</p>` : ""}<button class="btn primary" id="hb-read">${st().read ? "روح للمادة ←" : "✓ قريت وفهمت — الخطوة الجاية"}</button>
    <button class="btn sm ghost" data-ann="${esc(HUB.annId)}">📢 التبليغ الرسمي</button></div>`;
  { const q = $("#hb-q18go", el); if (q) q.onclick = () => { go("train"); q18Setup($("#hb-body", B)); }; }
  $("#hb-read", el).onclick = () => { upd((s) => (s.read = true)); drawSteps(); go("mat"); };
  $$("[data-ann]", el).forEach((b) => (b.onclick = () => { location.hash = "#ann/" + b.dataset.ann; }));
}

/* ---------- 🧫 المادة ---------- */
let BRV = "";
function mat(el) {
  const s = st();
  el.innerHTML = `<div class="hb-srcb">📗 <b>مطابق لملازم العملي + النظري</b><span><i class="hb-ref">📘 رمادي = مو بأي ملزمة (اكتب الـ Genus المذكور)</i><i class="hb-cfl">⚠️ = العملي والنظري مختلفين</i></span></div>
    ${keyTables()}
    <div class="hb-brv"><span>📊 قارن فرع واحد لكل الطفيليات:</span><div class="cats">${HUB.branches.map(([k, v]) => `<button class="cat ${BRV === k ? "on" : ""}" data-brv="${k}" dir="ltr">${esc(v.replace(/ \(.*\)/, ""))}</button>`).join("")}</div></div>
    <div id="hb-brt"></div>
    ${HUB.labs.map((l) => `<section class="hb-lab"><h3 dir="ltr">Lab ${l.n} · ${esc(l.t)} <small>${l.ids.filter((i) => s.done[i]).length}/${l.ids.length} ✓</small></h3>
      ${l.ids.map((i) => `<details class="hb-p ${s.done[i] ? "dn" : ""}" data-p="${i}"><summary><span>${sci(P(i).n)}<small>${esc(P(i).c)}</small></span><button class="hb-tick" data-tick="${i}" aria-label="خلصته">${s.done[i] ? "✓" : ""}</button></summary>
        <div class="hb-pb">${HUB.branches.map(([k, v], n) => `<div class="hb-f"><h5 dir="ltr"><i>${n + 1}</i>${esc(v)}</h5><p dir="ltr">${nl(P(i).f[k])}</p></div>`).join("")}
          <div class="hb-f"><h5>🧫 سلايدات الملزمة</h5><ul dir="ltr">${P(i).sp.map((x) => `<li><b>${esc(x.gen ? x.n + " (" + P(i).n.split(" ")[0] + " spp.)" : x.n)}:</b> ${esc(x.d)}</li>`).join("")}</ul></div>
          <div class="hb-row"><button class="btn sm primary" data-tick2="${i}">${s.done[i] ? "✓ خلصته" : "✓ خلصت دراسته"}</button><button class="btn sm" data-cp="${i}">🃏 بطاقاته</button><button class="btn sm" data-qp="${i}">⚡ اختبرني بيه</button><button class="btn sm" data-askp="${i}">🤖 اشرحلي</button><button class="btn sm ghost" data-picp="${i}">🖼️ صوره</button></div>
        </div></details>`).join("")}</section>`).join("")}`;
  const tick = (i) => { const n = upd((s2) => { s2.done[i] = !s2.done[i]; }); drawSteps(); mat(el); const d = $(`[data-p="${i}"]`, el); if (d && !n.done[i]) d.open = true;
    if (n.done[i] && IDS.every((x) => n.done[x])) toast("🎉 خلصت كل الطفيليات! هسة جرّب الامتحان التجريبي"); };
  $$("[data-tick]", el).forEach((b) => (b.onclick = (e) => { e.preventDefault(); tick(b.dataset.tick); }));
  $$("[data-tick2]", el).forEach((b) => (b.onclick = () => tick(b.dataset.tick2)));
  $$("[data-qp]", el).forEach((b) => (b.onclick = () => { go("train"); quick($("#hb-body", B), [b.dataset.qp]); }));
  $$("[data-cp]", el).forEach((b) => (b.onclick = () => { go("train"); cards($("#hb-body", B), [b.dataset.cp]); }));
  $$("[data-askp]", el).forEach((b) => (b.onclick = () => { go("ask"); askSend(`اشرحلي ${P(b.dataset.askp).n} بطريقة تثبت بالراس: الـ life cycle، الـ infective & diagnostic stages، وشلون أميّز سلايداته بالمحطة.`); }));
  $$("[data-picp]", el).forEach((b) => (b.onclick = () => { PF = b.dataset.picp; go("pics"); }));
  const brt = () => {
    const t = $("#hb-brt", el); if (!BRV) { t.innerHTML = ""; return; }
    t.innerHTML = `<div class="hb-cmp"><h4 dir="ltr">${esc(BR[BRV])}</h4>${IDS.map((i) => `<div><b>${sci(P(i).n)}</b><p dir="ltr">${nl(P(i).f[BRV])}</p></div>`).join("")}</div>`;
  };
  $$("[data-brv]", el).forEach((b) => (b.onclick = () => { BRV = BRV === b.dataset.brv ? "" : b.dataset.brv; $$("[data-brv]", el).forEach((x) => x.classList.toggle("on", x.dataset.brv === BRV)); brt(); }));
  brt();
}

/* ---------- 🖼️ صور السلايدات (يرفعها الطلبة) ---------- */
let PICS = null, PF = "";
// كاش على الجهاز (Cache API، مساحته كبيرة) — حتى فتح الصفحة مرة ثانية ما يرجع يقرا كل الصور من Firestore
const PC = "mucom50-data", PTTL = 30 * 60e3, pkey = () => `/__cache/hubpics-${HUB.id}`;
async function picsLocal() {
  try { if (!self.caches) return null; const r = await (await caches.open(PC)).match(pkey()); if (!r) return null; const j = await r.json(); return Date.now() - j.t < PTTL ? j.d : null; } catch { return null; }
}
function picsSave(d) { try { self.caches && caches.open(PC).then((c) => c.put(pkey(), new Response(JSON.stringify({ t: Date.now(), d }), { headers: { "content-type": "application/json" } }))).catch(() => {}); } catch {} }
async function loadPics(force = false, localOnly = false) {
  if (PICS && !force) return PICS;
  if (!force) { const c = await picsLocal(); if (c) return (PICS = c.map((x) => ({ ...x, t: imgSrc(x.t) }))); }
  if (localOnly) return null;
  let ok = true;
  const L = await S.api.query("hubpics", { where: [["hub", "==", HUB.id]] }).catch((e) => { console.warn(e); ok = false; return []; });
  PICS = L.map((x) => ({ ...x, t: imgSrc(x.t) })).sort((a, b) => (b.at || 0) - (a.at || 0));
  if (ok) picsSave(PICS);
  return PICS;
}
async function thumb(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, 360 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    for (const q of [0.7, 0.55, 0.4]) { const d = c.toDataURL("image/jpeg", q); if (d.length < 38000) return d; }
    return c.toDataURL("image/jpeg", 0.3);
  } finally { URL.revokeObjectURL(url); }
}
async function pics(el) {
  if (!st().pics) { upd((s) => (s.pics = true)); drawSteps(); }
  el.innerHTML = `<div class="hb-up"><div><strong>📸 عندك صورة سلايد من المختبر؟</strong><small>«رفع ذكي»: صوّر واختار — المساعد يتعرّف على السلايد ويوديه لمحاضرة المختبر + هنا + بنك الأسئلة. وكل سلايد يصير محطة بالامتحان التجريبي.</small></div><div class="hb-row tight"><button class="btn primary sm" id="hb-smart">🤖 رفع ذكي</button><button class="btn ghost sm" id="hb-add">رفع يدوي</button></div></div>
    <form id="hb-form" class="hb-form" hidden>
      <label class="field"><span>الطفيلي</span><select name="p">${IDS.map((i) => `<option value="${i}">${esc(P(i).n)}</option>`).join("")}</select></label>
      <label class="field"><span>شنو بالصورة؟</span><select name="sp"></select></label>
      <label class="field"><span>ملاحظة <em>(اختياري)</em></span><input name="cap" maxlength="160" placeholder="مثلاً: سلايد Lab 7، تكبير 10x" dir="auto"></label>
      <label class="btn file-btn">🖼️ اختار الصور (لحد 6)<input type="file" name="f" accept="image/*" multiple hidden></label>
      <div class="hb-prev" id="hb-prev"></div>
      <div class="hb-row"><button class="btn primary" type="submit">نشر</button><button class="btn ghost" type="button" id="hb-cx">إلغاء</button></div>
      <p class="hb-mini">الصورة تنضغط بتلفونك. لا ترفع صور بيها وجوه أو أسماء — بس السلايدات.</p></form>
    <div class="cats" id="hb-pf"></div><div id="hb-fg"></div><h4 class="hb-gh">📸 صور الطلاب من المختبر</h4><div id="hb-grid" class="hb-grid"><div class="skel"></div></div>`;
  const f = $("#hb-form", el); let files = [];
  const spSel = () => { f.sp.innerHTML = P(f.p.value).sp.map((x) => `<option value="${esc(x.n)}">${esc(x.n)}</option>`).join("") + `<option value="Other">Other / غيرها</option>`; };
  f.p.onchange = spSel; if (PF) f.p.value = PF; spSel();
  $("#hb-smart", el).onclick = () => import("./slides.js").then((m) => m.openSmartSlides({ para: PF, onDone: async () => { await loadPics(true); openHub("pics"); } }));
  $("#hb-add", el).onclick = () => { f.hidden = false; f.scrollIntoView({ block: "center", behavior: "smooth" }); };
  $("#hb-cx", el).onclick = () => { f.hidden = true; files = []; $("#hb-prev", el).innerHTML = ""; };
  f.f.onchange = () => { files = [...f.f.files].slice(0, 6); $("#hb-prev", el).innerHTML = files.map((x) => `<img src="${URL.createObjectURL(x)}" alt="">`).join(""); };
  f.onsubmit = async (e) => {
    e.preventDefault(); if (!files.length) return toast("اختار صورة أول", "err");
    const btn = f.querySelector("[type=submit]"); btn.disabled = true; btn.textContent = "جاري الرفع…";
    const { compressImage, putImg, imgErrMsg } = await import("./annimg.js"); let ok = 0;
    for (const file of files) {
      try {
        const [d, t] = await Promise.all([compressImage(file, 300000), thumb(file)]);
        const id = S.api.newId("hubpics"), uid = S.user.uid;
        await putImg(`hubpicd/${id}`, { d, uid }); // v6.7: وياها عدّاد الصور
        await S.api.set(`hubpics/${id}`, { hub: HUB.id, para: f.p.value, sp: f.sp.value, cap: f.cap.value.trim().slice(0, 160), uid, by: String((S.profile.officialName || S.profile.name || "").split(" ").slice(0, 2).join(" ")).slice(0, 60), at: NOW, t });
        ok++;
      } catch (er) { console.error(er); toast(er.message === "الصورة كبيرة كلش" ? er.message : imgErrMsg(er) || "تعذر رفع صورة", "err"); if (imgErrMsg(er)) break; }
    }
    btn.disabled = false; btn.textContent = "نشر";
    if (ok) { toast(`انرفعت ${pl(ok, "صورة")} ✓ شكراً 🤍`); PF = f.p.value; await loadPics(true); pics(el); }
  };
  const list = await loadPics();
  const cnt = (i) => list.filter((x) => x.para === i).length;
  const drawF = () => {
    $("#hb-pf", el).innerHTML = `<button class="cat ${!PF ? "on" : ""}" data-pf="">الكل (${list.length})</button>` + IDS.map((i) => `<button class="cat ${PF === i ? "on" : ""}" data-pf="${i}" dir="ltr"><i>${esc(P(i).n.replace(/^(\w)\w+/, "$1."))}</i> ${cnt(i)}</button>`).join("");
    $$("[data-pf]", el).forEach((b) => (b.onclick = () => { PF = b.dataset.pf; drawF(); drawG(); }));
  };
  const drawG = async () => {
    fileGallery($("#hb-fg", el), PF);
    const L = list.filter((x) => !PF || x.para === PF), g = $("#hb-grid", el);
    if (!L.length) { g.innerHTML = `<div class="hb-empty">📭 ${PF ? `ماكو صور من الطلاب لـ ${sci(P(PF).n)} بعد` : "ماكو صور من الطلاب بعد"} — كون أول واحد يرفع 💪</div>`; return; }
    const SL = await import("./slides.js"), gr = SL.slideGrid(L, async () => { await loadPics(true); pics(el); });
    g.outerHTML = `<div id="hb-grid">${gr.html}</div>`; gr.bind($("#hb-grid", el));
  };
  drawF(); drawG();
}

/* ---------- 📚 صور الملف الشامل (ملفات ثابتة على GitHub — ما تصرف قراءات) ---------- */
const FILE_MB = "6.4";
let FIMG = null;
export async function fileImgs() {
  if (!FIMG) FIMG = fetch("data/para2/img.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  return FIMG;
}
const KN = { life: "🔄 دورة الحياة", card: "📝 بطاقة السلايد", adult: "Adult", egg: "Egg / Ovum", mature: "Mature segment", gravid: "Gravid segment", scolex: "Scolex", cercaria: "Cercaria", sand: "Hydatid sand" };
export const kName = (id, k) => (k === "cyst" ? (id === "eg" ? "Hydatid cyst (section)" : "Cysticercus cellulosae") : KN[k] || k);
export function zoomList(L, i) {
  const z = document.createElement("div"); z.className = "img-zoom"; let k = i;
  const draw = () => (z.innerHTML = `<img src="data/para2/img/${L[k].f}" alt=""><button class="zx" aria-label="إغلاق">✕</button>${L.length > 1 ? `<button class="zn zp" aria-label="السابقة">‹</button><button class="zn zf" aria-label="التالية">›</button><span class="zc">${esc(L[k].cap || "")} · ${k + 1}/${L.length}</span>` : ""}`);
  const go = (d) => { k = (k + d + L.length) % L.length; draw(); };
  z.onclick = (e) => { const t = e.target; if (t.classList.contains("zp")) return go(-1); if (t.classList.contains("zf")) return go(1); if (t.tagName === "IMG" && L.length > 1) return; z.remove(); };
  let x0 = null; z.ontouchstart = (e) => (x0 = e.touches[0].clientX);
  z.ontouchend = (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) go(dx > 0 ? 1 : -1); };
  draw(); document.body.appendChild(z);
}
async function fileGallery(box, pf) {
  if (!box) return;
  const M = await fileImgs(), ids = pf ? [pf] : IDS;
  const L = ids.flatMap((i) => (M[i] || []).filter((x) => !x.crop).map((x) => ({ ...x, i, cap: `${P(i).n} — ${kName(i, x.k)}` })));
  if (!L.length) { box.innerHTML = ""; return; }
  const order = ["life", "adult", "male", "female", "scolex", "mature", "gravid", "cyst", "sand", "cercaria", "egg", "card"];
  L.sort((a, b) => ids.indexOf(a.i) - ids.indexOf(b.i) || order.indexOf(a.k) - order.indexOf(b.k));
  box.innerHTML = `<h4 class="hb-gh">📚 صور الملف الشامل <small>(${L.length})</small></h4><div class="hb-fgrid">${L.map((x, n) => `<button data-fz="${n}"><img src="data/para2/img/${x.f}" alt="" loading="lazy" decoding="async"><span dir="ltr">${pf ? "" : `<i>${esc(P(x.i).n.replace(/^(\w)\w+/, "$1."))}</i> `}${esc(kName(x.i, x.k))}</span></button>`).join("")}</div>`;
  $$("[data-fz]", box).forEach((b) => (b.onclick = () => zoomList(L, +b.dataset.fz)));
}

/* ---------- 🗂️ الأسئلة الـ18 (قالب الملف الشامل — مصحّح) ---------- */
let Q18M = null;
const q18data = () => (Q18M = Q18M || import("./hub-para2-q18.js").then((m) => m.Q18));
function q18Setup(el) {
  const s = st(), unk = Object.entries(s.q18 || {}).filter(([, v]) => v === 0).map(([k]) => k);
  pickScope(el, "🗂️ الأسئلة الـ18 — مصحّحة", (ids) => q18(el, ids),
    `<p class="hb-mini">نفس أسئلة الملف الشامل، بس الأجوبة مدققة على الملازم — ووين الملف غلط تطلعلك ⚠️ تصحيح.</p>` + (unk.length ? `<button class="btn block" id="hb-q18u">🔁 بس اللي ما عرفتها (${unk.length})</button>` : ""));
  const u = $("#hb-q18u", el); if (u) u.onclick = () => q18(el, null, unk);
}
async function q18(el, ids, keys = null) {
  const D = await q18data();
  let Q = keys || shuffle((ids || IDS).flatMap((i) => D.Q.map((_, n) => `${i}.${n}`)));
  const again = new Set(), N = Q.length; let k = 0, ok = 0;
  const fixOf = (i, n) => (D.fix[i] && D.fix[i][n + 1]) || (i !== "hd" && D.fix._all[n + 1]) || "";
  const draw = () => {
    if (k >= Q.length) {
      el.innerHTML = `<div class="hb-res"><span>${ok / N >= 0.8 ? "🔥" : "📚"}</span><h3 dir="ltr">${ok} / ${N}</h3><p>عرفتها من أول مرة.${again.size ? ` ${pl(again.size, "سؤال")} رجعلك لأن ما عرفته.` : ""}</p>
        <div class="hb-row"><button class="btn primary" id="hb-q2">جولة ثانية</button><button class="btn" id="hb-q3">🎯 الامتحان التجريبي</button></div></div>`;
      el.prepend(backBtn(el)); $("#hb-q2", el).onclick = () => q18Setup(el); $("#hb-q3", el).onclick = () => mockSetup(el); return;
    }
    const [i, ns] = Q[k].split("."), n = +ns, fx = fixOf(i, n);
    el.innerHTML = `<div class="hb-fc"><p class="hb-qh">🗂️ ${Math.min(k + 1, N)}/${N}${k >= N ? " · 🔁 مراجعة" : ""} · <span dir="ltr">Lab ${labOf(i).n}</span></p>
      <div class="hb-fcard" id="hb-fcard"><div class="f"><small dir="ltr">Q ${n + 1}</small><h4 dir="ltr">${esc(D.Q[n])}</h4><p>${sci(P(i).n)}</p><em>تذكّر الجواب براسك… وبعدين اقلب</em></div>
        <div class="bk" hidden><small dir="ltr">${esc(D.Q[n])} — ${esc(P(i).n)}</small><p dir="ltr">${esc(D.P[i][n])}</p>${fx ? `<div class="hb-fix">⚠️ <b>تصحيح للملف:</b> ${esc(fx)}</div>` : ""}</div></div>
      <button class="btn primary block" id="hb-flip">↻ اقلب البطاقة</button>
      <div class="hb-fcb" hidden><button class="no" id="hb-no">✗ ما عرفتها</button><button class="ok" id="hb-ok">✓ عرفتها</button></div></div>`;
    el.prepend(backBtn(el));
    const flip = () => { $(".f", el).hidden = true; $(".bk", el).hidden = false; $("#hb-flip", el).hidden = true; $(".hb-fcb", el).hidden = false; };
    $("#hb-flip", el).onclick = flip; $("#hb-fcard", el).onclick = flip;
    $("#hb-ok", el).onclick = () => { if (!again.has(Q[k])) ok++; const key = Q[k]; upd((s) => { (s.q18 = s.q18 || {})[key] = 1; }); MB.right(`q18:${key}`); k++; draw(); };
    $("#hb-no", el).onclick = () => { const key = Q[k]; upd((s) => { (s.q18 = s.q18 || {})[key] = 0; }); MB.add(mQ18(D, i, n)); if (!again.has(key)) { again.add(key); Q.push(key); } k++; draw(); };
  };
  draw();
}

/* ---------- 🎯 التدريب ---------- */
function train(el) {
  const s = st(), best = s.mock.length ? Math.max(...s.mock.map((m) => Math.round((m.sc / m.max) * 100))) : null;
  el.innerHTML = `<div class="hb-tr">
    <button class="hb-tc main" id="hb-mock"><span>🎯</span><div><strong>امتحان تجريبي — ${HUB.stations} محطات</strong><small>نفس نظام الامتحان: بكل محطة سلايد/صورة، و<b dir="ltr">Q A: Identify</b> + <b dir="ltr">Q B</b> من الفروع التسعة. بالآخر تشوف الأجوبة النموذجية وتصحح نفسك.</small>${best != null ? `<em>أعلى نتيجة: ${best}% · ${pl(s.mock.length, "محاولة")}</em>` : ""}</div></button>
    <button class="hb-tc" id="hb-cards"><span>🃏</span><div><strong>بطاقات الاستذكار (Active recall)</strong><small>السؤال قدامك (مثلاً <b dir="ltr">Infective stage of T. solium</b>)، تتذكر الجواب براسك وبعدين تقلب البطاقة. اللي ما تعرفه يرجعلك.</small><em>عرفت ${fcKnown(s)} من ${IDS.length * HUB.branches.length} بطاقة</em></div></button>
    <button class="hb-tc" id="hb-q18"><span>🗂️</span><div><strong>الأسئلة الـ18 لكل طفيلي</strong><small>قالب «الملف الشامل» (Infective stage، Vector، Diagnostic stage…) بأجوبة مدققة — وين الملف غلط يطلعلك تصحيح.</small>${(() => { const v = Object.values(st().q18 || {}); return v.length ? `<em>عرفت ${v.filter((x) => x === 1).length} من ${IDS.length * 18}</em>` : ""; })()}</div></button>
    <button class="hb-tc" id="hb-quick"><span>⚡</span><div><strong>أسئلة سريعة</strong><small>10 أسئلة MCQ من المادة — تشتغل بدون نت وبدون حد يومي.</small>${s.quick.length ? `<em>آخر نتيجة: ${s.quick[s.quick.length - 1].sc}/${s.quick[s.quick.length - 1].n}</em>` : ""}</div></button>
    <button class="hb-tc" id="hb-aiq"><span>🤖</span><div><strong>أسئلة بالذكاء الاصطناعي</strong><small>المساعد يكتبلك أسئلة جديدة من الـ 14 طفيلي بس.</small></div></button>
    ${(() => { const mc = MB.counts("parasitology"), n = Math.max(mc.all, s.wrong.length); return `<button class="hb-tc" id="hb-wrong" ${n ? "" : "disabled"}><span>📕</span><div><strong>دفتر أغلاطي</strong><small>${n ? `كل غلطة (الأسئلة، المايكروسكوب، البطاقات، التوأم…) ترجعلك بالمراجعة المتباعدة${mc.due ? ` — <b>${pl(mc.due, "غلطة")} مستحقة</b>` : ""}` : "لحد هسة ماكو — بعد التدريب تطلع هنا"}</small></div></button>`; })()}
  </div>`;
  $("#hb-mock", el).onclick = () => mockSetup(el);
  $("#hb-quick", el).onclick = () => pickScope(el, "⚡ أسئلة سريعة", (ids) => quick(el, ids));
  $("#hb-cards", el).onclick = () => cardsSetup(el);
  $("#hb-q18", el).onclick = () => q18Setup(el);
  $("#hb-aiq", el).onclick = () => aiQuiz(el);
  $("#hb-wrong", el).onclick = () => MB.render(el, { sk: "parasitology", back: () => train(el) });
}
const backBtn = (el) => { const b = document.createElement("button"); b.className = "btn sm ghost hb-back"; b.textContent = "→ رجوع للتدريب"; b.onclick = () => { clearInterval(timerId); train(el); }; return b; };

// ⚡ أسئلة سريعة من المادة نفسها (بدون AI)
function makeQuick(ids = IDS, n = 10) {
  const L1 = (t) => String(t).split("\n").map((x) => x.replace(/^📘\s*/, "").trim()).filter(Boolean)[0] || "";
  const out = [];
  const pool = ids.flatMap((i) => [...P(i).clues.map((c) => ({ i, t: "clue", c })), { i, t: "dis" }, { i, t: "inf" }, { i, t: "dx" }]);
  for (const q of shuffle(pool)) {
    if (out.length >= n) break;
    const others = shuffle(IDS.filter((x) => x !== q.i));
    if (q.t === "clue") out.push({ q: `Which parasite? — ${q.c}`, o: shuffle([q.i, ...others.slice(0, 3)]).map((x) => P(x).n), a: P(q.i).n, ex: L1(P(q.i).f.feat), sci: true });
    else if (q.t === "dis") { const own = L1(P(q.i).f.dis); const os = [...new Set(others.map((x) => L1(P(x).f.dis)).filter((x) => x !== own))].slice(0, 3); out.push({ q: `Disease name of ${P(q.i).n}?`, o: shuffle([own, ...os]), a: own, ex: "" }); }
    else if (q.t === "inf") { const own = L1(P(q.i).f.inf); const os = [...new Set(others.map((x) => L1(P(x).f.inf)).filter((x) => x !== own))].slice(0, 3); out.push({ q: `Infective stage of ${P(q.i).n}?`, o: shuffle([own, ...os]), a: own, ex: "" }); }
    else { const own = L1(P(q.i).f.dx); const os = [...new Set(others.map((x) => L1(P(x).f.dx)).filter((x) => x !== own))].slice(0, 3); if (os.length === 3) out.push({ q: `Diagnostic stage of ${P(q.i).n}?`, o: shuffle([own, ...os]), a: own, ex: P(q.i).f.dx.split("\n").slice(1).join(" ") }); }
  }
  return out;
}
function quick(el, ids, given = null, title = "⚡ أسئلة سريعة") {
  const Q = given || makeQuick(ids || IDS); let k = 0, sc = 0;
  const draw = () => {
    if (k >= Q.length) {
      if (!given || title.startsWith("🤖")) upd((s) => { s.quick.push({ t: Date.now(), sc, n: Q.length }); s.quick = s.quick.slice(-20); });
      drawSteps();
      el.innerHTML = `<div class="hb-res"><span>${sc / Q.length >= 0.8 ? "🔥" : sc / Q.length >= 0.5 ? "👍" : "📚"}</span><h3 dir="ltr">${sc} / ${Q.length}</h3><p>${sc / Q.length >= 0.8 ? "ممتاز! جرّب الامتحان التجريبي هسة" : "راجع الأخطاء وعيد الجولة"}</p>
        <div class="hb-row"><button class="btn primary" id="hb-again">جولة ثانية</button><button class="btn" id="hb-tom">🎯 الامتحان التجريبي</button></div></div>`;
      el.prepend(backBtn(el));
      $("#hb-again", el).onclick = () => (given ? aiQuiz(el) : quick(el, ids)); $("#hb-tom", el).onclick = () => mockSetup(el); return;
    }
    const q = Q[k];
    el.innerHTML = `<div class="hb-q"><p class="hb-qh">${esc(title)} · ${k + 1}/${Q.length}</p><h4 dir="ltr">${esc(q.q)}</h4>
      <div class="hb-opts">${q.o.map((o, n) => `<button data-o="${n}" dir="ltr">${q.sci ? sci(o) : esc(o)}</button>`).join("")}</div><div id="hb-ex"></div></div>`;
    el.prepend(backBtn(el));
    $$("[data-o]", el).forEach((b) => (b.onclick = () => {
      const pick = q.o[+b.dataset.o], ok = pick === q.a; if (ok) sc++;
      else upd((s) => { if (!s.wrong.some((w) => w.q === q.q)) s.wrong.push({ q: q.q, a: q.a, ex: q.ex || "" }); s.wrong = s.wrong.slice(-60); });
      if (ok) MB.right(mQuick(q).id); else MB.add(mQuick(q));
      $$("[data-o]", el).forEach((x) => { x.disabled = true; const v = q.o[+x.dataset.o]; if (v === q.a) x.classList.add("ok"); else if (x === b) x.classList.add("no"); });
      $("#hb-ex", el).innerHTML = `<div class="hb-exp ${ok ? "ok" : "no"}"><b>${ok ? "✓ صح" : "✗ غلط"}</b>${q.ex ? `<p dir="ltr">${esc(q.ex)}</p>` : ""}<button class="btn primary" id="hb-nx">${k + 1 < Q.length ? "التالي ←" : "النتيجة"}</button></div>`;
      $("#hb-nx", el).onclick = () => { k++; draw(); };
    }));
  };
  draw();
}
function wrongList(el) {
  const s = st();
  el.innerHTML = `<h3>📕 أخطائي (${s.wrong.length})</h3><div class="hb-wr">${s.wrong.map((w, n) => `<div><p dir="ltr">${esc(w.q)}</p><b dir="ltr">✓ ${esc(w.a)}</b>${w.ex ? `<small dir="ltr">${esc(w.ex)}</small>` : ""}<button class="hb-del s" data-w="${n}" aria-label="فهمته">✓ فهمته</button></div>`).join("")}</div>`;
  el.prepend(backBtn(el));
  $$("[data-w]", el).forEach((b) => (b.onclick = () => { upd((x) => x.wrong.splice(+b.dataset.w, 1)); wrongList(el); }));
}

// 🎯 الامتحان التجريبي: 10 محطات، كل محطة طفيلي مختلف
function mockSetup(el) {
  el.innerHTML = `<div class="hb-ms"><h3>🎯 امتحان تجريبي</h3>
    <ul><li>${HUB.stations} محطات — بكل وحدة طفيلي مختلف.</li><li>محطات <b dir="ltr">🔬 Microscope</b> بالمايكروسكوب الحي: العيّنة مضبوطة مثل القاعة، وانت تضبط الـ <b dir="ltr">FINE</b> وتبدّل العدسة وتحرّك السلايد. ومحطات <b dir="ltr">🖼️ Lab Slide</b> بصور الطلبة من المختبر.</li><li>تكتب الجواب مثل الامتحان (بالإنكليزي)، وبالآخر تشوف الجواب النموذجي وتصحح نفسك.</li></ul>
    <label class="hb-sw"><input type="checkbox" id="hb-tm" checked> ⏱️ وقت لكل محطة <select id="hb-tmv"><option value="60">1 دقيقة</option><option value="90" selected>1.5 دقيقة</option><option value="120">2 دقيقة</option></select></label>
    <p class="hb-mini">الوقت هنا للتدريب بس — التبليغ الرسمي ما ذكر وقت المحطة.</p>
    <button class="btn primary" id="hb-go">ابدأ ←</button></div>`;
  el.prepend(backBtn(el));
  $("#hb-go", el).onclick = async () => {
    const [list, MIC] = await Promise.all([loadPics().catch(() => []), fetch("data/para2/mic.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({}))]);
    // صور المجهر الحقيقية الثابتة (المختبر): إذا ماكو صورة طلاب للطفيلي، نطلّع وحدة منها بدل الوصف
    const micOf = (i) => (MIC[i] || []).filter((m) => !m.gen && P(i).sp.some((x) => x.k === m.k));
    // نفضّل الطفيليات اللي إلها سلايدات حقيقية (من مختبرنا أو من صور المجهر)
    const has = new Set([...list.map((x) => x.para), ...IDS.filter((i) => micOf(i).length)]);
    const ids = shuffle([...shuffle(IDS.filter((i) => has.has(i))), ...shuffle(IDS.filter((i) => !has.has(i)))].slice(0, HUB.stations));
    const S2 = ids.map((i, n) => {
      const imgs = list.filter((x) => x.para === i), mc = micOf(i);
      let pic = imgs.length && (!mc.length || Math.random() < 0.45) ? imgs[Math.floor(Math.random() * imgs.length)] : null, spc;
      if (!pic && mc.length) { const m = mc[Math.floor(Math.random() * mc.length)]; pic = { t: `data/para2/mic/${m.f}`, n: 1, st: 1, f: m.f }; spc = P(i).sp.find((x) => x.k === m.k); }
      spc = spc || (pic ? (P(i).sp.find((x) => x.n === pic.sp) || P(i).sp[0]) : P(i).sp[Math.floor(Math.random() * P(i).sp.length)]);
      const br = HUB.branches[Math.floor(Math.random() * HUB.branches.length)][0];
      return { n: n + 1, i, pic, spc, br, kind: pic && pic.st ? "🔬 Microscope" : pic ? "🖼️ Lab Slide" : spc.k === "egg" ? "🔬 Microscope" : "🖼️ Lab Slide", A: "", B: "", g: null };
    });
    const t = $("#hb-tm", el).checked ? +$("#hb-tmv", el).value : 0;
    station(el, S2, 0, t);
  };
}
// 🔬 محطة Microscope: نفس المايكروسكوب الحي (scope3d) — الأستاذ ضابط العيّنة (قريب من الفوكس، بنص الحقل، البيوض على 10x)
let HSC = null, HOFF = null;
const scopeOff = () => { if (HOFF) { HOFF(); HOFF = null; } if (HSC) { HSC.dispose(); HSC = null; } };
function station(el, L, k, sec) {
  clearInterval(timerId); scopeOff();
  if (k >= L.length) return mockReview(el, L);
  const x = L[k], mic = !!(x.pic && x.pic.st && x.pic.f), init = x.sc || { o: ["egg", "sand", "cercaria"].includes(x.spc.k) ? 1 : 0, l: 0.62, a: 0.72 };
  el.innerHTML = `<div class="hb-st"><div class="hb-st-h"><span>Station <b>${x.n}</b> / ${L.length}</span><span class="hb-kind" dir="ltr">${x.kind}</span>${sec ? `<span class="hb-tmr" id="hb-tmr">${sec}</span>` : ""}</div>
    ${mic ? `<div class="hbm">${SU.eyeHtml("hbm-eye")}${SU.panelHtml(init.o, init.a, { lite: true })}<small>العيّنة مضبوطة مثل القاعة — دوّر <b dir="ltr">FINE</b> حتى تتوضح، بدّل العدسة، واسحبها بإصبعك</small></div>` : `<div class="hb-spec">${x.pic ? `<img src="${imgSrc(x.pic.t)}" alt="" id="hb-sp-img">${+x.pic.n > 1 ? `<div class="ss-strip dk">${Array.from({ length: +x.pic.n }, (_, j) => `<button data-ph="${j}" class="${j ? "" : "on"}">📷 ${j + 1}</button>`).join("")}</div><small>نفس السلايد بـ ${x.pic.n} صور — اضغط للتكبير</small>` : `<small>اضغط للتكبير</small>`}` : `<div class="hb-desc"><small>وصف السلايد (ماكو صورة مرفوعة بعد)</small><p dir="ltr">${esc(x.spc.d)}</p></div>`}</div>`}
    <label class="field"><span dir="ltr">Q A: Identify</span><input id="hb-a" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="e.g. Egg of Genus species" value="${esc(x.A)}"></label>
    <label class="field"><span dir="ltr">Q B: ${esc(x.br === "feat" ? "Main features of this slide" : BR[x.br])}?</span><textarea id="hb-b" rows="3" dir="ltr" placeholder="Your answer…">${esc(x.B)}</textarea></label>
    <div class="hb-row"><button class="btn primary" id="hb-next">${k + 1 < L.length ? "المحطة الجاية ←" : "سلّم الورقة"}</button>${k ? `<button class="btn ghost" id="hb-prev">→ السابقة</button>` : ""}</div></div>`;
  const keep = () => { x.A = $("#hb-a", el).value.trim(); x.B = $("#hb-b", el).value.trim(); if (HSC && mic) { const t = HSC.st; x.sc = { o: t.o, l: t.l, a: t.a, f: t.f, px: t.px, py: t.py }; x.foc = HSC.sharp(); } };
  if (sec) SU.sfx("bell");
  if (mic) {
    const eye = $("#hbm-eye", el), nx = L[k + 1];
    if (nx && nx.pic && nx.pic.st) SU.prefetch(nx.pic.t);
    SU.mount(eye, x.pic.t, init).then((sc) => {
      if (!sc) return; if (!eye.isConnected) return sc.dispose();
      HSC = sc; eye.classList.add("in");
      if (x.sc) sc.set(x.sc); else { const at = init.o && sc.tgt ? sc.tgt : { px: 0, py: 0 }; sc.set({ f: sc.best + (Math.random() - 0.5) * 0.06, px: at.px, py: at.py }); }
      HOFF = SU.wire(el, eye, sc);
    });
  } else if (x.pic && x.pic.st) { const im = $("#hb-sp-img", el); if (im) im.onclick = () => { const z = document.createElement("div"); z.className = "img-zoom"; z.innerHTML = `<img src="${imgSrc(x.pic.t)}" alt=""><button class="zx" aria-label="إغلاق">✕</button>`; z.onclick = () => z.remove(); document.body.appendChild(z); }; }
  else if (x.pic) import("./slides.js").then((SL) => {
    let j = 0; const im = $("#hb-sp-img", el); if (!im) return;
    const show = async () => { const d = await SL.slideSrc(j ? `${x.pic.id}__${j}` : x.pic.id); if (d && document.body.contains(im)) im.src = d; $$("[data-ph]", el).forEach((b) => b.classList.toggle("on", +b.dataset.ph === j)); };
    im.onclick = () => SL.zoomSlides([x.pic], 0, true, j);
    $$("[data-ph]", el).forEach((b) => (b.onclick = () => { j = +b.dataset.ph; show(); }));
    show();
  });
  $("#hb-next", el).onclick = () => { keep(); station(el, L, k + 1, sec); };
  if (k) $("#hb-prev", el).onclick = () => { keep(); station(el, L, k - 1, sec); };
  if (sec) {
    let left = sec;
    timerId = setInterval(() => {
      const t = $("#hb-tmr", el); if (!t || !document.body.contains(t)) return clearInterval(timerId);
      left--; t.textContent = left; t.classList.toggle("hot", left <= 15);
      if (left > 0 && left <= 10) SU.sfx("tock");
      if (left <= 0) { SU.sfx("bell2"); keep(); toast("⏱️ خلص الوقت — المحطة الجاية"); station(el, L, k + 1, sec); }
    }, 1000);
  }
  $("#hb-a", el).focus({ preventScroll: true });
}
// تصحيح الـ Identify: اسم الطفيلي (Genus + species) مع سماح بغلطة إملائية بسيطة
const GEN = [...new Set(IDS.map((i) => P(i).n.split(" ")[0].toLowerCase()))];
const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
function checkA(ans, name, gen = false) {
  const w = ans.toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter(Boolean), [g, s] = name.toLowerCase().split(" ");
  let gi = -1; w.forEach((x, n) => { if (gi < 0 && (x === g || (x.length > 4 && lev(x, g) <= 2))) gi = n; });
  const ok = gi >= 0 && (gen || (w[gi + 1] && (w[gi + 1] === s || (s.length > 4 && lev(w[gi + 1], s) <= 2))));
  // قاعدة الفرع: Genus يبدي Capital والـ species small — نفحصها على أي اسم من الـ 14 مكتوب بالجواب
  let caps = "";
  const toks = ans.split(/[^A-Za-z]+/).filter(Boolean);
  toks.forEach((a, n) => { if (caps || !GEN.some((G) => G === a.toLowerCase() || (a.length > 4 && lev(a.toLowerCase(), G) <= 2))) return;
    const b = toks[n + 1]; if (a[0] !== a[0].toUpperCase()) caps = "الـ Genus لازم يبدي بحرف Capital"; else if (b && b[0] !== b[0].toLowerCase()) caps = "الـ species يبدي بحرف small"; });
  return { ok: !!ok, caps };
}
function mockReview(el, L) {
  scopeOff(); SU.release();
  L.forEach((x) => { const r = checkA(x.A, P(x.i).n, x.spc.gen); x.aOk = r.ok; x.caps = r.caps; });
  const total = () => L.reduce((a, x) => a + (x.aOk ? 1 : 0) + (x.g || 0), 0);
  const draw = () => {
    const sc = total(), max = L.length * 2, pend = L.filter((x) => x.g == null).length;
    el.innerHTML = `<div class="hb-res sm"><h3 dir="ltr">${sc} / ${max}</h3><p>${pend ? `صحّح Q B لـ ${pl(pend, "محطة")} حتى تكمل النتيجة` : `تقريباً <b>${((sc / max) * HUB.grade).toFixed(1)} من ${HUB.grade}</b> — تقدير تدريبي بس`}</p></div>
      <div class="hb-rv">${L.map((x, n) => `<div class="hb-rvi"><h5><span>Station ${x.n}</span><span dir="ltr">${x.spc.gen ? `<i>${esc(P(x.i).n.split(" ")[0])}</i> spp.` : sci(P(x.i).n)} · ${esc(x.spc.n)}</span></h5>
        <div class="hb-ra ${x.aOk ? "ok" : "no"}"><small dir="ltr">Q A — Identify</small><p dir="ltr">${x.A ? esc(x.A) : "<i>ما جاوبت</i>"}</p><b>${x.aOk ? "✓ صح" : `✗ الصح: <span dir="ltr">${x.spc.gen ? `${esc(x.spc.n)} — <i>${esc(P(x.i).n.split(" ")[0])}</i> spp.` : `${esc(x.spc.n)} of ${sci(P(x.i).n)}`}</span>`}</b>${x.caps ? `<em>⚠️ ${x.caps}</em>` : ""}${x.foc === false ? `<em>🎯 سلّمت والعيّنة مو واضحة — بالقاعة أول شي اضبط الـ FINE</em>` : ""}${x.pic && x.pic.cap ? `<small dir="ltr">📸 ${esc(x.pic.cap)}</small>` : ""}</div>
        <div class="hb-rb"><small dir="ltr">Q B — ${esc(BR[x.br])}</small><p dir="ltr">${x.B ? esc(x.B) : "<i>ما جاوبت</i>"}</p>
          <details ${x.g == null ? "open" : ""}><summary>الجواب النموذجي</summary><p dir="ltr">${nl(x.br === "feat" ? x.spc.d + "\n" + P(x.i).f.feat : P(x.i).f[x.br])}</p></details>
          <div class="hb-grade">${[[1, "✓ صح"], [0.5, "½ ناقص"], [0, "✗ غلط"]].map(([v, t]) => `<button data-g="${n}" data-v="${v}" class="${x.g === v ? "on" : ""}">${t}</button>`).join("")}<button data-ai="${n}" class="ai">🤖 صحّحلي</button></div><div class="hb-ain" id="hb-ai${n}">${x.aiNote ? esc(x.aiNote) : ""}</div></div></div>`).join("")}</div>
      <div class="hb-row"><button class="btn primary" id="hb-fin" ${pend ? "disabled" : ""}>حفظ النتيجة</button><button class="btn" id="hb-re">امتحان ثاني</button></div>`;
    el.prepend(backBtn(el));
    $$("[data-g]", el).forEach((b) => (b.onclick = () => { L[+b.dataset.g].g = +b.dataset.v; draw(); }));
    $$("[data-ai]", el).forEach((b) => (b.onclick = async () => {
      const x = L[+b.dataset.ai], out = $("#hb-ai" + b.dataset.ai, el);
      if (!x.B) return toast("ما كاتب جواب", "err");
      b.disabled = true; out.textContent = "🤖 يصحح…";
      try {
        const r = await ai([{ role: "user", parts: [{ text: `Question: ${BR[x.br]} of ${P(x.i).n}.\nModel answer: ${x.br === "feat" ? x.spc.d + " " + P(x.i).f.feat : P(x.i).f[x.br]}\nStudent answer: ${x.B}\nGrade the student answer vs the model answer for a practical OSPE station. Return JSON {"score":1|0.5|0,"note":"جملة وحدة باللهجة العراقية: شنو الناقص أو الغلط"}` }] }], "You are a strict but fair parasitology examiner. Judge only against the model answer.", { json: true, max: 300 });
        const j = JSON.parse(r); x.g = [0, 0.5, 1].includes(+j.score) ? +j.score : x.g; x.aiNote = "🤖 " + (j.note || ""); draw();
      } catch (e) { out.textContent = aiErr(e); b.disabled = false; }
    }));
    $("#hb-fin", el).onclick = () => {
      upd((s) => { s.mock.push({ t: Date.now(), sc: total(), max: L.length * 2 }); s.mock = s.mock.slice(-20);
        L.forEach((x) => { if (!x.aOk && !s.wrong.some((w) => w.q === `Identify: ${x.spc.d}`)) s.wrong.push({ q: `Identify: ${x.spc.d}`, a: specLabel(x.i, x.spc), ex: "" });
          if ((x.g || 0) < 1) { const q = `${BR[x.br]} of ${P(x.i).n}?`; if (!s.wrong.some((w) => w.q === q)) s.wrong.push({ q, a: (x.br === "feat" ? P(x.i).f.feat : P(x.i).f[x.br]).replace(/\n/g, " "), ex: "" }); } });
        s.wrong = s.wrong.slice(-60); });
      L.forEach((x) => { if (x.aOk) MB.right(mMockId(x).id); else MB.add(mMockId(x)); if ((x.g || 0) < 1) MB.add(mCard(x.i, x.br)); else MB.right(`card:${x.i}.${x.br}`); });
      drawSteps(); toast("انحفظت النتيجة ✓ والأغلاط انضافت لـ«دفتر أغلاطي»"); train(el);
    };
    $("#hb-re", el).onclick = () => mockSetup(el);
  };
  draw();
}

// اختيار النطاق: كل المادة أو مختبر واحد
function pickScope(el, title, run, extra = "") {
  el.innerHTML = `<div class="hb-ms"><h3>${esc(title)}</h3><p>منين تريد؟</p>
    <div class="hb-scope">${[["all", "كل المادة", `${IDS.length} طفيلي`], ...HUB.labs.map((l) => [String(l.n), `Lab ${l.n}`, l.t])].map(([k, v, d]) => `<button data-sc="${k}"><b dir="ltr">${esc(v)}</b><small dir="ltr">${esc(d)}</small></button>`).join("")}</div>${extra}</div>`;
  el.prepend(backBtn(el));
  $$("[data-sc]", el).forEach((b) => (b.onclick = () => run(b.dataset.sc === "all" ? IDS : HUB.labs.find((l) => String(l.n) === b.dataset.sc).ids)));
}
// 🃏 بطاقات الاستذكار: كل طفيلي × الفروع التسعة
function cardsSetup(el) {
  const s = st(), unk = Object.entries(s.fc || {}).filter(([, v]) => v === 0).map(([k]) => k);
  pickScope(el, "🃏 بطاقات الاستذكار", (ids) => cards(el, ids),
    unk.length ? `<button class="btn block" id="hb-unk">🔁 بس البطاقات اللي ما عرفتها (${unk.length})</button>` : "");
  const u = $("#hb-unk", el); if (u) u.onclick = () => cards(el, null, unk);
}
function cards(el, ids, keys = null) {
  let Q = shuffle(keys || (ids || IDS).flatMap((i) => HUB.branches.map(([k]) => `${i}.${k}`)));
  const again = new Set(), N = Q.length; let k = 0, ok = 0;
  const draw = () => {
    if (k >= Q.length) {
      const s = st(); IDS.forEach((i) => { if (HUB.branches.every(([b]) => s.fc[`${i}.${b}`] === 1) && !s.done[i]) s.done[i] = true; }); s.fcAt = Date.now(); save(s); drawSteps();
      el.innerHTML = `<div class="hb-res"><span>${ok / N >= 0.8 ? "🔥" : "📚"}</span><h3 dir="ltr">${ok} / ${N}</h3><p>عرفتها من أول مرة. ${again.size ? `${pl(again.size, "بطاقة")} رجعتلك لأن ما عرفتها.` : ""}</p>
        <div class="hb-row"><button class="btn primary" id="hb-c2">جولة ثانية</button><button class="btn" id="hb-c3">🎯 الامتحان التجريبي</button></div></div>`;
      el.prepend(backBtn(el));
      $("#hb-c2", el).onclick = () => cardsSetup(el); $("#hb-c3", el).onclick = () => mockSetup(el); return;
    }
    const [i, b] = Q[k].split("."), n = HUB.branches.findIndex(([x]) => x === b) + 1;
    el.innerHTML = `<div class="hb-fc"><p class="hb-qh">🃏 ${Math.min(k + 1, N)}/${N}${k >= N ? " · 🔁 مراجعة" : ""} · <span dir="ltr">Lab ${labOf(i).n}</span></p>
      <div class="hb-fcard" id="hb-fcard"><div class="f"><small dir="ltr">Q B · ${n}</small><h4 dir="ltr">${esc(BR[b])}</h4><p>${sci(P(i).n)}</p><em>تذكّر الجواب براسك… وبعدين اقلب</em></div>
        <div class="bk" hidden><small dir="ltr">${esc(BR[b])} — ${esc(P(i).n)}</small><p dir="ltr">${nl(P(i).f[b])}</p></div></div>
      <button class="btn primary block" id="hb-flip">↻ اقلب البطاقة</button>
      <div class="hb-fcb" hidden><button class="no" id="hb-no">✗ ما عرفتها</button><button class="ok" id="hb-ok">✓ عرفتها</button></div></div>`;
    el.prepend(backBtn(el));
    const flip = () => { $(".f", el).hidden = true; $(".bk", el).hidden = false; $("#hb-flip", el).hidden = true; $(".hb-fcb", el).hidden = false; };
    $("#hb-flip", el).onclick = flip; $("#hb-fcard", el).onclick = flip;
    $("#hb-ok", el).onclick = () => { if (!again.has(Q[k])) ok++; const key = Q[k]; upd((s) => { s.fc[key] = 1; }); MB.right(`card:${key}`); k++; draw(); };
    $("#hb-no", el).onclick = () => { const key = Q[k]; upd((s) => { s.fc[key] = 0; }); MB.add(mCard(i, b)); if (!again.has(key)) { again.add(key); Q.push(key); } k++; draw(); };
  };
  draw();
}
// 🔑 أهم المقارنات (من ملازم العملي + النظري)
function keyTables() {
  const T = (title, head, rows) => `<details class="hb-kt"><summary>${title}</summary><div class="hb-ktw"><table dir="ltr" style="min-width:${head.length > 3 ? 520 : 100}${head.length > 3 ? "px" : "%"}"><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, j) => (j ? `<td>${c}</td>` : `<th>${c}</th>`)).join("")}</tr>`).join("")}</tbody></table></div></details>`;
  const G = (title, rows) => `<details class="hb-kt"><summary>${title}</summary><div class="hb-kg" dir="ltr">${rows.map(([h, v]) => `<div><b>${h}</b><p>${v}</p></div>`).join("")}</div></details>`;
  return `<section class="hb-keys"><h3>🔑 أهم المقارنات <small>(أكثر شي ينسأل — اضغط على أي وحدة)</small></h3>
  ${T("🥚 بيوض الـ Schistosoma", ["", "S. haematobium", "S. mansoni", "S. japonicum"], [
    ["Spine", "<b>Terminal</b>", "<b>Large lateral</b>", "<b>Knob-like</b> lateral (small)"],
    ["Egg", "Elongated ~150 × 50 µm", "Large, rounded both ends", "Rounded 70–100 µm"],
    ["Found in", "<b>Urine</b>", "Stool", "Stool"],
    ["Adult habitat", "Vesical & pelvic venous plexus", "Inferior mesenteric v.", "Superior mesenteric v."],
    ["Snail (IH)", "<i>Bulinus</i>", "<i>Biomphalaria</i>", "<i>Oncomelania</i>"],
    ["Male tegument", "Thick tuberculate", "Warty tubercles; testes 6–9", "Smooth; testes ~7"],
    ["Key outcome", "Haematuria, bladder fibrosis, SCC", "Dysentery, hepatic fibrosis, portal HTN", "Liver cirrhosis, cerebral; most eggs"]])}
  ${T("🐄🐖 T. saginata ضد T. solium", ["", "T. saginata", "T. solium"], [
    ["Name", "Beef / hookless", "Pork / armed (hook)"],
    ["Length", "4–10 m (up to 25)", "2–4 m (&lt;4)"],
    ["Scolex", "Large pear / quadrate, 4 suckers, <b>NO rostellum, NO hooks</b>", "Small globular, 4 suckers + <b>rostellum, double circle of hooks</b>"],
    ["Gravid branches", "<b>&gt;12</b> (lab 13–30 · theory 15–20)", "<b>&lt;12</b> (7–12)"],
    ["Proglottids", "Actively motile, singly", "Passive, chains of 5–6"],
    ["IH", "Cattle", "Pig (man = accidental IH)"],
    ["Infective stage", "Cysticercus bovis", "Cysticercus cellulosae + <b>Egg</b> (cysticercosis)"],
    ["Harmful stage", "Adult", "<b>Cysticercus</b> (neurocysticercosis)"],
    ["Egg", "Identical — Taenia spp.", "Identical — Taenia spp."]])}
  ${T("🐁 H. nana ضد H. diminuta", ["", "H. nana", "H. diminuta"], [
    ["Size", "1.5–4 cm (smallest)", "20–60 cm"],
    ["Rostellum", "Protrusible, <b>with hooklets</b>", "Rudimentary / absent, <b>NO hooks</b>"],
    ["Egg", "<b>Polar filaments</b> (4–8)", "Polar thickening, <b>NO filaments</b>"],
    ["IH", "<b>Not required</b> (direct; insects optional)", "Required — insects"],
    ["Infective stage", "Egg", "Cysticercoid in insect"],
    ["Definitive host", "Man (& rodents)", "Rats, mice (man accidental)"]])}
  ${G("🎯 الـ Infective stage — جمّعها", [
    ["Metacercaria", "<i>C. sinensis</i> (fish) · <i>F. buski</i> (water plants) · <i>H. heterophyes</i> (fish) · <i>P. westermani</i> (crabs)"],
    ["Cercaria — skin penetration", "<i>S. haematobium</i> · <i>S. mansoni</i> · <i>S. japonicum</i>"],
    ["Cysticercus", "<i>T. saginata</i> (C. bovis — beef) · <i>T. solium</i> (C. cellulosae — pork)"],
    ["Egg", "<i>H. nana</i> · <i>T. solium</i> → cysticercosis · <i>E. granulosus</i> → hydatid"],
    ["Cysticercoid in insect", "<i>H. diminuta</i> (beetles, fleas) · <i>D. caninum</i> (flea)"],
    ["Plerocercoid", "<i>D. latum</i> (fish)"]])}
  ${G("🔬 وين نلگى الـ Diagnostic stage؟", [
    ["Urine", "<i>S. haematobium</i> egg"],
    ["Sputum (or stool)", "<i>P. westermani</i> egg"],
    ["Stool — eggs", "<i>C. sinensis</i> · <i>F. buski</i> · <i>H. heterophyes</i> · <i>S. mansoni</i> · <i>S. japonicum</i> · <i>H. nana</i> · <i>H. diminuta</i> · <i>D. latum</i>"],
    ["Stool / perianal — gravid segments & eggs", "<i>T. saginata</i> · <i>T. solium</i>"],
    ["Egg capsules", "<i>D. caninum</i>"],
    ["Imaging & serology (no eggs in stool)", "<i>E. granulosus</i> hydatid cyst · cysticercosis"]])}
  ${G("🥚 البيوض: Operculated ولا لا؟", [
    ["Operculated", "<i>C. sinensis</i> (embryonated + knob) · <i>F. buski</i> (unembryonated) · <i>H. heterophyes</i> (embryonated) · <i>P. westermani</i> (unembryonated, golden) · <i>D. latum</i> (unembryonated + knob)"],
    ["Non-operculated", "<i>Schistosoma</i> (spine) · <i>Taenia</i> & <i>Echinococcus</i> (radially striated) · <i>H. nana</i> (polar filaments) · <i>H. diminuta</i>"]])}
  ${G("🪝 الـ Scolex: بيه hooks لو لا؟", [
    ["NO hooks", "<i>T. saginata</i> · <i>H. diminuta</i> (rudimentary rostellum) · <i>D. latum</i> (2 bothria, no suckers)"],
    ["Hooks", "<i>T. solium</i> (double circle) · <i>H. nana</i> (crown) · <i>D. caninum</i> (6 rows) · <i>E. granulosus</i> (double row)"]])}
  ${G("⚠️ الـ Harmful stage", [
    ["Adult", "<i>C. sinensis</i> · <i>F. buski</i> · <i>H. heterophyes</i> · <i>P. westermani</i> · <i>T. saginata</i> · <i>H. nana</i> · <i>H. diminuta</i> · <i>D. caninum</i> · <i>D. latum</i>"],
    ["Egg", "<i>S. haematobium</i> · <i>S. mansoni</i> · <i>S. japonicum</i>"],
    ["Larva", "<i>T. solium</i> (cysticercus) · <i>E. granulosus</i> (hydatid cyst)"]])}
  ${G("👅 الـ Suckers بالـ Trematodes", [
    ["F. buski", "Oral sucker <b>smaller</b> than ventral"],
    ["P. westermani", "Oral & ventral <b>almost equal</b>"],
    ["H. heterophyes", "<b>3 suckers</b>: oral, ventral + genital"],
    ["C. sinensis", "Oral sucker globose, small acetabulum"],
    ["Schistosoma", "Oral small, ventral large; male gynecophoric canal"]])}
  </section>`;
}

/* ---------- 🤖 الذكاء الاصطناعي ---------- */
const FACTS = () => IDS.map((i) => `## ${P(i).n} (${P(i).c}) — Lab ${labOf(i).n}\n${HUB.branches.map(([k, v]) => `- ${v}: ${P(i).f[k].replace(/\n/g, " | ")}`).join("\n")}`).join("\n\n");
const SYS = () => `انت «مساعد امتحان Parasitology» بمنصة MUCOM 50 (المرحلة الثالثة، طب المستنصرية).
الامتحان: الفصلي الثاني العملي، ${HUB.stations} محطات (Microscope أو Lab Slides)، كل محطة Q A: Identify و Q B من الفروع: ${HUB.branches.map(([, v]) => v).join("، ")}.
المادة المطلوبة بس هذني الـ ${IDS.length} طفيلي (Labs 6–10): ${IDS.map((i) => P(i).n).join("، ")}.
- أي طفيلي غيرهم: قول بوضوح إنه «غير مطلوب بهذا الامتحان» حسب توجيه الفرع، وارجع للمطلوب.
- احچي باللهجة العراقية، والمصطلحات والأسماء العلمية بالإنكليزي. خلي الشرح مركّز ويثبت بالراس (مقارنات، طرق تمييز السلايدات، أفخاخ الامتحان).
- الاسم العلمي: Genus بحرف Capital و species small.
- المعلومات تحت مأخوذة من ملازم العملي (Labs 6–10) والنظري (Trematoda 1–5، Cestodes 1–6)؛ الأسطر اللي تبدي بـ 📘 مو بأي ملزمة (من المراجع)، والأسطر ⚠️ اختلاف بين العملي والنظري — اذكر الاثنين. اعتمد عليها، وإذا شي مو موجود قوله بحذر وذكّر بالمحاضرة النظرية.

[المادة]
${FACTS()}`;
async function ai(contents, system, opts) {
  const m = await import("./ai.js");
  if (!(await m.aiReady())) throw new Error("off");
  m.useQuota();
  return m.geminiRaw(contents, system, opts);
}
const aiErr = (e) => (e.message === "off" ? "المساعد الذكي مو مفعّل هسة." : e.message === "daily" ? "خلص حدّك اليومي من أسئلة المساعد — جرّب باچر، أو استخدم «أسئلة سريعة» (بدون حد)." : "صار خطأ بالاتصال، جرّب مرة ثانية.");
async function aiQuiz(el) {
  el.innerHTML = `<div class="hb-ms"><h3>🤖 أسئلة بالذكاء الاصطناعي</h3><p>اختار شنو تريد:</p>
    <div class="cats wrap">${[["all", "كل المادة"], ...HUB.labs.map((l) => [String(l.n), `Lab ${l.n}`])].map(([k, v], n) => `<button class="cat ${n ? "" : "on"}" data-l="${k}" dir="ltr">${v}</button>`).join("")}</div>
    <button class="btn primary" id="hb-gen">اكتبلي 10 أسئلة</button><p class="hb-mini">المساعد ممكن يغلط — المرجع المحاضرة. كل توليد ينحسب سؤال من حدّك اليومي.</p></div>`;
  el.prepend(backBtn(el));
  let lab = "all";
  $$("[data-l]", el).forEach((b) => (b.onclick = () => { lab = b.dataset.l; $$("[data-l]", el).forEach((x) => x.classList.toggle("on", x === b)); }));
  $("#hb-gen", el).onclick = async () => {
    const btn = $("#hb-gen", el); btn.disabled = true; btn.textContent = "🤖 يكتب…";
    const ids = lab === "all" ? IDS : HUB.labs.find((l) => String(l.n) === lab).ids;
    try {
      const r = await ai([{ role: "user", parts: [{ text: `Write 10 high-yield single-best-answer MCQs in English for an OSPE parasitology station exam, ONLY about: ${ids.map((i) => P(i).n).join(", ")}. Cover the Q B branches (infective stage, stages, pathology & harmful stage, habitat, diagnosis, main features of slides, transmission, disease name, vector/IH scientific names) and slide identification clues. 4 options each, one correct, plausible distractors from the same list. Return JSON: [{"q":"...","o":["...","...","...","..."],"a":0,"ex":"one-line explanation"}]` }] }], SYS(), { json: true, max: 3500 });
      let Q = JSON.parse(r); if (!Array.isArray(Q)) Q = Q.questions || [];
      Q = Q.filter((q) => q && q.q && Array.isArray(q.o) && q.o.length >= 2 && q.o[q.a] != null).slice(0, 10).map((q) => ({ q: q.q, o: q.o, a: q.o[q.a], ex: q.ex || "" }));
      if (!Q.length) throw new Error("bad");
      quick(el, null, Q, "🤖 أسئلة الذكاء");
    } catch (e) { btn.disabled = false; btn.textContent = "اكتبلي 10 أسئلة"; toast(e.message === "bad" ? "الجواب طلع ناقص، جرّب مرة ثانية" : aiErr(e), "err"); }
  };
}
let CHAT = [];
function ask(el) {
  el.innerHTML = `<div class="hb-chat"><div class="hb-log" id="hb-log" data-ai></div>
    <div class="cats wrap" id="hb-sug">${["شلون أميّز بيوض S. haematobium و S. mansoni و S. japonicum؟", "قارنلي بين T. saginata و T. solium بجدول", "شنو الـ infective stage لكل الطفيليات؟", "اختبرني بسؤال محطة"].map((x) => `<button class="cat">${x}</button>`).join("")}</div>
    <form id="hb-af" class="ai-f"><textarea name="q" rows="1" maxlength="1200" placeholder="اسأل عن أي طفيلي من المادة…" dir="auto"></textarea><button class="btn primary" type="submit">إرسال</button></form></div>`;
  drawChat();
  $$("#hb-sug button", el).forEach((b) => (b.onclick = () => askSend(b.textContent)));
  const f = $("#hb-af", el);
  f.onsubmit = (e) => { e.preventDefault(); const q = f.q.value.trim(); if (q) { f.q.value = ""; askSend(q); } };
}
function drawChat() {
  const log = $("#hb-log", B); if (!log) return;
  const md = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/^\s*[-*•]\s+(.+)$/gm, "• $1").replace(/\n/g, "<br>");
  log.innerHTML = (CHAT.length ? CHAT : [{ role: "model", text: "هلا 👋 آني مساعد امتحان الطفيليات. أعرف بس الـ 14 طفيلي المطلوبين — اسألني عن أي واحد، أو قلي «اختبرني»." }])
    .map((m) => `<div class="msg ${m.role}" dir="auto">${m.role === "user" ? esc(m.text) : md(m.text)}</div>`).join("");
  log.scrollTop = log.scrollHeight;
}
async function askSend(q) {
  if (TAB !== "ask") go("ask");
  CHAT.push({ role: "user", text: q }); CHAT.push({ role: "model", text: "…" }); drawChat();
  try {
    const t = await ai(CHAT.slice(0, -1).slice(-10).map((m) => ({ role: m.role, parts: [{ text: m.text }] })), SYS(), { max: 1400 });
    CHAT[CHAT.length - 1].text = t;
  } catch (e) { CHAT[CHAT.length - 1].text = aiErr(e); }
  drawChat();
}

// أدوات «وضع الدراسة» (studymode.js) — نفس بيانات الخانة وتقدّمها
export const studyAuto = () => { try { return localStorage.getItem("mucom50.study.auto") !== "0"; } catch { return true; } };
export const hubKit = {
  HUB, IDS, P, labOf, sci, nl, st, upd, makeQuick, SYS, aiErr, loadPics, mySlot, whenTxt, atOf, pct,
  ai: (c, s, o) => ai(c, s, o),
  refresh: () => { refreshCard(); if (B && document.body.contains(B)) drawSteps(); },
  open: (tab, then) => { openHub(tab, { classic: true }).then(() => { if (then === "cards") cardsSetup($("#hb-body", B)); else if (then === "quick") pickScope($("#hb-body", B), "⚡ أسئلة سريعة", (ids) => quick($("#hb-body", B), ids)); else if (then === "mock") mockSetup($("#hb-body", B)); }); },
  cardsFor: (ids) => openHub("train", { classic: true }).then(() => cards($("#hb-body", B), ids)),
  cardsUnk: () => openHub("train", { classic: true }).then(() => { const unk = Object.entries(st().fc || {}).filter(([, v]) => v === 0).map(([k]) => k); if (unk.length) cards($("#hb-body", B), null, unk); else cardsSetup($("#hb-body", B)); }),
  q18For: (ids) => openHub("train", { classic: true }).then(() => q18($("#hb-body", B), ids)),
  fileImgs, kName, zoomList, checkA,
  quickFor: (ids) => openHub("train", { classic: true }).then(() => quick($("#hb-body", B), ids))
};
