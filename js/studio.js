// ⚡ الزون (وضع الدراسة سابقاً) لكل المواد — شاشة تركيز مستقلة
// تختار المادة ← الذكاء الاصطناعي يرتّب خطة حسب طبيعة المادة + امتحانك الجاي + اللي خلصته ← تدرس كل محاضرة
// من «خلاصة الملف» (قراءة أو استذكار نشط) ويا أدوات المساعد وأسئلة البنك.
// التقدّم والخطة والإعدادات بتلفون الطالب (صفر كتابات)؛ «خلصتها» بس تنحفظ بحسابه مثل باقي المنصة.
import { S, setDone, doneSet, getDone, isStaff, targetsMe } from "./state.js";
import { $, $$, esc, toast } from "./ui.js";
import * as SND from "./soundscape.js";
import * as Z from "./zonecore.js";
import * as F from "./focus.js";

const DAY = 864e5;
// البيانات كلها بمحرّك الزون (zonecore): نفس الكائن، فـ D.plans / D.rec / D.theme… تنحفظ بمكان واحد
let R = null, D = null, CUR = null, CURS = "", T = null, WL = null, AUD = null, SESS = 0;
let ST = { rk: 0, rn: 0, dn: 0 }, ZI = { zi: () => "" }, ZCTX = null; // إحصائيات الجلسة: أقسام تذكّرتها / قيّمتها · محاضرات خلصتها
const ld = () => Z.zone();
const sv = () => Z.save();
const fmtM = (s) => (s < 3600 ? `${Math.round(s / 60)} د` : `${Math.floor(s / 3600)}س ${Math.round((s % 3600) / 60)}د`);
const pl = (n, w) => (window.pl ? window.pl(n, w) : `${n} ${w}`);

// قالب الدراسة لكل مادة (يمشي حتى إذا المساعد طافي — وهو اللي ينطى للذكاء حتى يرتّب على أساسه)
const HOW = {
  pharmacology: { t: "كل دواء بنفس القالب", s: ["Class → Mechanism of action → Pharmacokinetics → Uses → Adverse effects → Contraindications & interactions", "سوّي جدول مقارنة لكل مجموعة أدوية (بالفروقات بس)", "الأعراض الجانبية المميّزة والـ drug of choice = أكثر شي ينسأل"] },
  pathology: { t: "كل مرض بنفس السلسلة", s: ["Definition → Etiology → Pathogenesis → Morphology (gross / microscopic) → Clinical features → Complications", "ركّز على الـ pathogenesis كسلسلة سبب ← نتيجة، مو حفظ", "العملي: شكل السلايد والـ key microscopic features"] },
  microbiology: { t: "كل كائن بنفس البطاقة", s: ["Morphology & Gram → Culture → Virulence factors → Disease → Lab diagnosis → Treatment & prevention", "قارن الكائنات المتشابهة بجدول (الاختبارات اللي تفرّقها)", "العملي: الصبغة، شكل المستعمرة، والفحوصات الكيميائية"] },
  parasitology: { t: "كل طفيلي بالفروع التسعة", s: ["Infective stage → Life cycle → Habitat → Diagnostic stage & methods → Main features → Mode of transmission → Disease → Intermediate host", "ارسم دورة الحياة من راسك", "العملي: ميّز السلايدات المتشابهة"] },
  "community medicine": { t: "تعاريف + أرقام + مستويات", s: ["التعريف الحرفي لكل مصطلح (ينسأل كما هو)", "المعادلات والحسابات: حل مثال بإيدك", "Levels of prevention ومؤشرات الصحة"] },
  "internal medicine": { t: "من القصة للعلاج", s: ["History → Examination → Differential diagnosis → Investigations → Management", "فكّر كحالة سريرية مو كفصل", "الـ red flags وأسباب كل علامة"] },
  surgery: { t: "من القصة للعلاج", s: ["Presentation → Examination → Investigations → Management (conservative / surgical) → Complications", "قارن الحالات المتشابهة بالعرض", "الـ emergencies أولاً"] }
};
const howOf = (c) => HOW[c.k] || { t: "قالب عام", s: ["اقرا ← سكّر وتذكّر ← قيّم نفسك ← راجع اللي نسيته", "اربط كل معلومة بسؤال محتمل"] };

/* ---------- الفتح والغلق ---------- */
export async function openStudio(opt = {}) {
  if (document.querySelector("#study")) return;
  D = ld(); ST = { rk: 0, rn: 0, dn: 0 }; ZI = await import("./zicons.js");
  R = document.createElement("div"); R.id = "study"; R.className = `sm th-${D.theme}`;
  R.innerHTML = `<header class="sm-top">
      <button class="sm-ib" id="st-x" aria-label="خروج">${ZI.zi("close", 18)}</button>
      <button class="sm-ib st-bk" id="st-bk" aria-label="رجوع" hidden>→</button>
      <button class="sm-tm" id="st-tm" aria-label="المؤقت"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5" class="bg"/><circle cx="18" cy="18" r="15.5" class="fg" id="st-ring"/></svg><b id="st-tt">▶</b></button>
      <span class="sm-pg" id="st-h">⚡ الزون</span>
      <button class="sm-ib" id="st-snd" data-sndbtn aria-label="موسيقى وأصوات الدراسة">🎵</button>
      <button class="sm-ib" id="st-th" aria-label="المظهر">🌗</button></header>
    <main class="sm-stage" id="st-st"></main>`;
  document.body.appendChild(R); document.body.classList.add("study-on"); document.documentElement.classList.add("locked");
  try { history.pushState({ studio: 1 }, ""); } catch {}
  $("#st-x", R).onclick = () => (SESS >= 300 && !R.querySelector(".zr") ? endCard("exit") : close(true));
  addEventListener("focus:done", onFocusDone);
  $("#st-bk", R).onclick = back;
  NAV = [];
  $("#st-tm", R).onclick = toggleRun;
  $("#st-snd", R).onclick = () => SND.picker(R, { cur: SND.playing() || "", vol: D.vol ?? 0.6, onChange: (k, v) => { D.sound = k || false; D.vol = v; sv(); sndBtn(); } });
  $("#st-th", R).onclick = () => { D.theme = { dark: "sepia", sepia: "light", light: "dark" }[D.theme] || "dark"; R.className = `sm th-${D.theme} in`; sv(); };
  import("./ui.js").then((u) => u.touchScroll && u.touchScroll($("#st-st", R)));
  T = setInterval(tick, 1000); wake(true); if (D.sound) sound(true);
  drawTimer();
  requestAnimationFrame(() => R && R.classList.add("in"));
  if (opt.review) return reviewRun(opt.review);
  if (opt.subject === "_mine" && opt.lec) opt.mine = opt.lec;
  if (opt.mine) { // 📄 ملزمة رفعها الطالب
    const M = await import("./mine.js"), d = M.subjectFor(opt.mine);
    if (d) { show("home", home); return read(d, M.planFor(d), opt.mine); }
  }
  if (opt.subject) {
    const L = await subjects(); const d = L.find((x) => x.c.k === opt.subject);
    if (d && opt.lec) { const P = D.plans[d.c.k] || { order: d.lec.map((l) => ({ id: l.id, mins: 25 })), how: howOf(d.c), mins: 60 }; show("home", home); show("plan", () => planView(d, D.plans[d.c.k] || P)); return read(d, P, opt.lec); }
    if (d) return subjectView(d);
  }
  home();
}
function close(fromBtn) {
  if (!R) return; const r = R; R = null; clearInterval(T); wake(false); sound(false); sv(); // مؤقت الجلسة يكمل بالشريط العائم
  removeEventListener("focus:done", onFocusDone);
  r.classList.remove("in"); setTimeout(() => r.remove(), 220);
  document.body.classList.remove("study-on"); if (!document.body.classList.contains("locked")) document.documentElement.classList.remove("locked");
  import("./ambient.js").then((m) => m.resume()).catch(() => {}); // ترجع موسيقى المنصة
  if (fromBtn && history.state && history.state.studio) { window.__navHandled = true; try { history.back(); } catch {} }
  if (SESS >= 60) toast(`📊 درست ${fmtM(SESS)} — عاشت إيدك`, "ok"); SESS = 0;
  if (S.tab === "study") { const v = document.getElementById("view"); if (v) setTimeout(() => renderStudyTab(v), 240); } // تحديث إحصائيات التبويب
}
addEventListener("popstate", () => {
  if (!R || window.__navHandled) return;
  if (document.querySelector("#sheet-root.open") || document.querySelector(".img-zoom")) return;
  window.__navHandled = true;
  if (NAV.length > 1) { try { history.pushState({ studio: 1 }, ""); } catch {} back(); } else close(false);
});
const stage = (h) => { const s = $("#st-st", R); s.innerHTML = h; s.scrollTop = 0; return s; };
/* ---------- الرجوع داخل وضع الدراسة ----------
   كل شاشة تنحفظ بمكدّس؛ زر «→ رجوع» (وزر الرجوع بالتلفون) يرجع شاشة وحدة — وبالرئيسية بس يسد */
let NAV = [];
function show(key, fn) {
  const top = NAV[NAV.length - 1];
  if (top && top.key === key) NAV[NAV.length - 1] = { key, fn };
  else { const i = NAV.findIndex((x) => x.key === key); if (i >= 0) NAV = NAV.slice(0, i + 1); else NAV.push({ key, fn }); NAV[NAV.length - 1].fn = fn; }
  const bk = R && $("#st-bk", R); if (bk) bk.hidden = NAV.length < 2;
}
function back() {
  if (NAV.length < 2) return close(true);
  NAV.pop(); const p = NAV.pop(); p.fn();
}

/* ---------- المؤقت والصوت وإبقاء الشاشة ---------- */
// مؤقت واحد للمنصة كلها (focus.js): نفس الجلسة تبين هنا وبالشريط العائم وتنحسب مرة وحدة.
// وقت الشاشة الظاهرة ينحسب للزون بس إذا ماكو جلسة مؤقت شغالة (المؤقت يسجّل وقته بنفسه) — حتى ما ينحسب مرتين
function tick() {
  if (!R) return;
  const r = F.current(); // قراءة وحدة بالثانية
  if (!document.hidden) { SESS++; if (!r) Z.addTime(1, CURS); }
  drawTimer(r);
}
function toggleRun() { const r = F.current(); if (r) F.pauseToggle(); else if (D.noRitual) startRun(); else ritual(); drawTimer(); }
function startRun(intent) { D.intent = intent || ""; sv(); F.start(CURS || "الزون", D.pom || 25, (D.pom || 25) >= 45 ? 10 : 5); drawTimer(); }

/* ---------- طقس البداية: 3 ثواني تنفّس + هدف الجلسة ---------- */
function ritual() {
  if (!R || R.querySelector(".zr")) return;
  const w = document.createElement("div"); w.className = "zr";
  w.innerHTML = `<div class="zr-in"><div class="zr-br"><i></i><b id="zr-bt">شهيق…</b></div>
    <div class="zr-q" id="zr-q"><p class="zr-k">قبل لا تبدي</p><h2>شنو هدفك بهالجلسة؟</h2>
      <div class="zr-ch">${["أخلص محاضرة", "أستذكر وأقيّم نفسي", "أراجع المستحق", "أحل أسئلة"].map((t) => `<button data-i="${t}">${t}</button>`).join("")}</div>
      <button class="zx-go zr-go" id="zr-go">${ZI.zi("play", 18)}<span>ابدأ ${D.pom || 25} دقيقة</span></button>
      <label class="zr-no"><input type="checkbox" id="zr-no"> لا تطلعلي هاي مرة ثانية</label>
      <button class="zx-alt" id="zr-x">رجوع</button></div></div>`;
  R.appendChild(w); requestAnimationFrame(() => w.classList.add("on"));
  let intent = "";
  setTimeout(() => { const b = w.querySelector("#zr-bt"); if (b) b.textContent = "زفير…"; }, 1600);
  setTimeout(() => w.classList.add("q"), 3200);
  w.querySelectorAll("[data-i]").forEach((b) => (b.onclick = () => { intent = intent === b.dataset.i ? "" : b.dataset.i; w.querySelectorAll("[data-i]").forEach((x) => x.classList.toggle("on", x.dataset.i === intent)); }));
  w.querySelector("#zr-x").onclick = () => w.remove();
  w.querySelector("#zr-go").onclick = () => { if (w.querySelector("#zr-no").checked) D.noRitual = 1; w.remove(); startRun(intent); try { navigator.vibrate && navigator.vibrate(12); } catch {} };
  w.onclick = (e) => { if (e.target === w && w.classList.contains("q")) w.remove(); };
}
/* ---------- طقس النهاية: بطاقة إنجاز بالختم الذهبي ---------- */
function onFocusDone(e) { if (R && e.detail && e.detail.kind === "focus") endCard("done", e.detail.r); }
function endCard(why, r) {
  if (!R) return; const old = R.querySelector(".zr"); if (old) old.remove();
  const mins = why === "done" && r ? r.dur : Math.round(SESS / 60), pct = ST.rn ? Math.round((ST.rk / ST.rn) * 100) : null;
  const w = document.createElement("div"); w.className = "zr end";
  w.innerHTML = `<div class="zr-in"><svg class="zr-seal" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92"/><rect x="38" y="38" width="124" height="124"/><rect x="38" y="38" width="124" height="124" transform="rotate(45 100 100)"/></svg>
    <div class="zr-m"><b>${mins}</b><small>دقيقة تركيز</small></div>
    <p class="zr-k">${why === "done" ? "خلصت الجلسة 👏" : "جلسة اليوم"}</p>
    <div class="zr-kv">${ST.rn ? `<div><b>${pct}%</b><small>تذكّرت (${ST.rk}/${ST.rn} قسم)</small></div>` : ""}${ST.dn ? `<div><b>${ST.dn}</b><small>${ST.dn === 1 ? "محاضرة خلصتها" : "محاضرات خلصتها"}</small></div>` : ""}<div><b>${Z.streak() ? "🔥 " + Z.streak() : fmtM(Z.daySecs())}</b><small>${Z.streak() ? "سلسلة" : "اليوم"}</small></div></div>
    ${D.intent ? `<div class="zr-int" id="zr-int"><small>هدفك چان: <b>${esc(D.intent)}</b> — حققته؟</small><span><button data-a="1">✓ اي</button><button data-a="0">مو كامل</button></span></div>` : ""}
    <div class="zr-act">${why === "done" ? `<button class="zx-go" id="zr-a">☕ استراحة ${r && r.brk ? r.brk : 5} دقايق</button><button class="zx-alt" id="zr-b">خلص اليوم — اطلع</button>` : `<button class="zx-go" id="zr-b">اطلع</button><button class="zx-alt" id="zr-a">ارجع أكمّل</button>`}</div></div>`;
  R.appendChild(w); requestAnimationFrame(() => w.classList.add("on", "q"));
  try { navigator.vibrate && navigator.vibrate([20, 60, 20]); } catch {}
  w.querySelectorAll("[data-a]").forEach((b) => (b.onclick = () => { const i = w.querySelector("#zr-int"); if (i) i.innerHTML = `<small>${b.dataset.a === "1" ? "عاشت إيدك 👏 هيچ الجلسات تصنع الفرق" : "عادي — الجلسة الجاية تكمّله 💪"}</small>`; D.intent = ""; sv(); }));
  w.querySelector("#zr-a").onclick = () => w.remove();
  w.querySelector("#zr-b").onclick = () => { if (why === "done") { const c = F.current(); if (c && c.mode === "break") F.stop(false); } SESS = 0; close(true); };
}
function drawTimer(r = F.current()) {
  if (!R) return; const ring = $("#st-ring", R), tt = $("#st-tt", R);
  if (!r) { if (ring) ring.style.strokeDashoffset = "0"; tt.textContent = "▶"; return; }
  const lf = Math.max(0, F.leftOf(r)), s = Math.ceil(lf / 1000);
  if (ring) ring.style.strokeDashoffset = String(97.4 * (1 - lf / (r.dur * 60e3)));
  tt.textContent = r.paused ? "⏸" : `${r.mode === "break" ? "☕" : ""}${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
function sound(on) {
  if (on) { if (D.sound === true) D.sound = "rain"; if (D.sound) SND.play(D.sound, D.vol ?? 0.6); } else SND.stop();
  sndBtn();
}
function sndBtn() { const b = R && $("#st-snd", R); if (!b) return; const k = SND.playing(), it = SND.SOUNDS.find((x) => x.k === k); b.textContent = it ? it.i : "🎵"; b.classList.toggle("on", !!k); }
async function wake(on) { try { if (on && "wakeLock" in navigator && !WL) { WL = await navigator.wakeLock.request("screen"); WL.addEventListener("release", () => (WL = null)); } else if (!on && WL) { WL.release(); WL = null; } } catch {} }

/* ---------- البيانات ---------- */
let SUBS = null;
async function subjects() {
  if (!SUBS) SUBS = import("./mysubjects.js").then((m) => m.collectSubjects()).catch(() => []);
  return SUBS;
}
const lecName = (l) => `${l.number ? `${l.number}. ` : ""}${l.title}`;
const kindAr = (k) => (k === "practical" ? "عملي" : "نظري");

/* ---------- الرئيسية: كل المواد ---------- */
async function home() {
  NAV = []; show("home", home); CURS = "";
  $("#st-h", R).textContent = "⚡ الزون";
  stage(`<div class="st-load"><div class="skel"></div><div class="skel"></div></div>`);
  const [L, hub] = await Promise.all([subjects(), import("./examhub.js").then((m) => m.studyHubActive && m.studyHubActive()).catch(() => null)]);
  if (!R) return;
  const td = Z.daySecs(), now = Date.now();
  const up = L.flatMap((d) => (d.exams || []).filter((x) => x.endAt >= now).map((x) => ({ x, d }))).sort((a, b) => a.x.at - b.x.at).slice(0, 3);
  stage(`<section class="st-home">
    <p class="sm-k">⚡ الزون</p><h1>شنو تدرس اليوم؟</h1>
    <p class="st-sub">اختار مادة — المساعد يرتّبلك خطة حسب طبيعتها، امتحانك الجاي، واللي خلصته.</p>
    <div class="st-kv"><div><b>${fmtM(td)}</b><small>اليوم</small></div><div><b>${fmtM(D.secs)}</b><small>المجموع</small></div><div><b>${Object.keys(D.plans).length}</b><small>خطط</small></div></div>
    ${hub ? `<button class="st-hub" id="st-hub"><span>🔬</span><div><b>${esc(hub.title)}</b><small>وضع امتحان متخصص: مايكروسكوب حي، توأم مخادع، دورات حياة…</small></div><i>←</i></button>` : ""}
    ${up.length ? `<h3 class="sm-h">📅 امتحاناتك الجاية</h3><div class="st-up">${up.map(({ x, d }) => `<button data-subj="${esc(d.c.k)}"><span>${d.c.ic}</span><div><b dir="ltr">${esc(x.title)}</b><small>${dleft(x.at)}</small></div></button>`).join("")}</div>` : ""}
    <h3 class="sm-h">📚 موادك</h3>
    <div class="st-grid">${L.filter((d) => d.sub || d.lec.length).map((d) => { const p = d.lec.length ? Math.round((d.fin / d.lec.length) * 100) : 0, nx = (d.exams || []).find((x) => x.endAt >= now), has = D.plans[d.c.k];
      return `<button class="st-card" data-subj="${esc(d.c.k)}" style="--h:${d.c.hue}"><span class="st-ic">${d.c.ic}</span><b dir="ltr">${esc(d.c.en)}</b><small>${esc(d.c.ar)}</small>
        <div class="st-bar"><i style="width:${p}%"></i></div><em>${d.fin}/${d.lec.length} محاضرة${nx ? ` · ⏳ ${dleft(nx.at)}` : ""}</em>${has ? `<u>📋 خطة</u>` : ""}</button>`; }).join("") || `<p class="sm-muted">ماكو مواد منشورة بعد.</p>`}</div>
  </section>`);
  $$("[data-subj]", R).forEach((b) => (b.onclick = () => subjectView(L.find((d) => d.c.k === b.dataset.subj))));
  const h = $("#st-hub", R); if (h) h.onclick = async () => { close(true); setTimeout(() => import("./examhub.js").then((m) => m.openHub("info")), 260); };
}
const dleft = (t) => { const d = Math.ceil((t - Date.now()) / DAY); return d <= 0 ? "اليوم" : d === 1 ? "باچر" : `بعد ${d} يوم`; };

/* ---------- المادة: إعداد الخطة أو عرضها ---------- */
async function subjectView(d, force = false) {
  if (!d) return home();
  CURS = d.c.en; $("#st-h", R).textContent = `${d.c.ic} ${d.c.en}`;
  const P = D.plans[d.c.k];
  if (P && !force) return planView(d, P);
  if (!NAV.length) show("home", home);
  show("setup", () => subjectView(d, true));
  const now = Date.now(), nx = (d.exams || []).filter((x) => x.endAt >= now).sort((a, b) => a.at - b.at)[0];
  let scope = null; if (nx) { try { scope = await (await import("./examscope.js")).scopeStatus(nx); } catch {} }
  const th = d.lec.filter((l) => l.kind !== "practical"), pr = d.lec.filter((l) => l.kind === "practical"), how = howOf(d.c);
  const opts = [
    ...(scope && scope.total ? [["exam", `📅 مادة امتحان ${nx.title}`, `${scope.total} محاضرة · ${dleft(nx.at)}`]] : []),
    ...(th.length ? [["th", "📖 النظري", `${th.length} محاضرة`]] : []),
    ...(pr.length ? [["pr", "🧪 العملي", `${pr.length} محاضرة`]] : []),
    ...(d.lec.length ? [["all", "📚 كل المادة", `${d.lec.length} محاضرة`]] : [])
  ];
  stage(`<section class="st-setup">
    <div class="st-hero" style="--h:${d.c.hue}"><span>${d.c.ic}</span><div><h1 dir="ltr">${esc(d.c.en)}</h1><p>${esc(d.c.ar)} · خلصت ${d.fin}/${d.lec.length}</p></div></div>
    ${!opts.length ? `<p class="sm-muted">ماكو محاضرات منشورة لهالمادة بعد.</p><button class="sm-btn" id="st-back">رجوع</button>` : `
    <h3 class="sm-h">1) شنو تريد تدرس؟</h3><div class="st-opts" id="st-sc">${opts.map(([k, t, s], n) => `<button data-k="${k}" class="${n ? "" : "on"}"><b>${t}</b><small dir="auto">${esc(s)}</small></button>`).join("")}</div>
    <h3 class="sm-h">2) شنو هدفك؟</h3><div class="st-opts g3" id="st-gl">${[["learn", "🌱 أفهم من الصفر"], ["review", "🔁 مراجعة"], ["cram", "⚡ ليلة امتحان"]].map(([k, t], n) => `<button data-k="${k}" class="${n === (nx && nx.at - now < 2 * DAY ? 2 : 0) ? "on" : ""}"><b>${t}</b></button>`).join("")}</div>
    <h3 class="sm-h">3) شكد عندك باليوم؟</h3><div class="st-opts g4" id="st-mn">${[30, 60, 120, 180].map((m, n) => `<button data-k="${m}" class="${n === 1 ? "on" : ""}"><b>${m < 60 ? `${m} د` : `${m / 60} س`}</b></button>`).join("")}</div>
    <div class="st-how"><b>🧭 ${esc(how.t)}</b><ul>${how.s.map((x) => `<li dir="auto">${esc(x)}</li>`).join("")}</ul></div>
    <button class="sm-cta" id="st-make">🤖 رتّبلي الخطة</button>
    <p class="sm-muted st-mini">المساعد يرتّب المحاضرات حسب الأهمية والامتحان واللي خلصته (يحسب طلب وحد من حدّك اليومي). إذا المساعد طافي ترتّب تلقائياً.</p>`}
  </section>`);
  const back = $("#st-back", R); if (back) back.onclick = home;
  if (!opts.length) return;
  const sel = (id) => $(`#${id} .on`, R).dataset.k;
  $$(".st-opts", R).forEach((g) => $$("button", g).forEach((b) => (b.onclick = () => { $$("button", g).forEach((x) => x.classList.toggle("on", x === b)); })));
  $("#st-make", R).onclick = async () => {
    const k = sel("st-sc"), goal = sel("st-gl"), mins = +sel("st-mn");
    let lecs = k === "exam" ? scope.groups.flatMap((g) => g.lecs) : k === "th" ? th : k === "pr" ? pr : d.lec;
    lecs = lecs.slice().sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "practical" ? 1 : -1) || (a.number || 999) - (b.number || 999));
    const btn = $("#st-make", R); btn.disabled = true; btn.textContent = "🤖 يرتّب…";
    const plan = await makePlan(d, lecs, { goal, mins, exam: k === "exam" || nx ? nx : null });
    D.plans[d.c.k] = plan; sv(); planView(d, plan);
  };
}

/* ---------- الخطة بالذكاء الاصطناعي (ومع بديل تلقائي) ---------- */
async function makePlan(d, lecs, { goal, mins, exam }) {
  const done = await doneSet().catch(() => new Set());
  const rec = (id) => (D.rec[id] ? Math.round(D.rec[id].p * 100) : null);
  const base = { at: Date.now(), goal, mins, exam: exam ? { title: exam.title, at: exam.at } : null, how: howOf(d.c) };
  const fallback = () => {
    const order = lecs.slice().sort((a, b) => (done.has(a.id) - done.has(b.id)) || ((rec(a.id) ?? 101) - (rec(b.id) ?? 101)));
    return { ...base, ai: false, strategy: base.how.s, order: order.map((l) => ({ id: l.id, mins: goal === "cram" ? 15 : 30, why: done.has(l.id) ? "خلصتها — مراجعة سريعة" : "ما خلصتها بعد", focus: [] })), traps: [] };
  };
  try {
    const m = await import("./ai.js");
    if (!(await m.aiReady())) return fallback();
    m.useQuota();
    const days = exam ? Math.max(0, Math.ceil((exam.at - Date.now()) / DAY)) : null;
    const list = lecs.map((l, n) => `L${n + 1} | ${kindAr(l.kind) === "عملي" ? "practical" : "theory"} | ${l.section || "-"} | ${lecName(l)} | ${done.has(l.id) ? "DONE" : "not done"}${rec(l.id) != null ? ` | recall ${rec(l.id)}%` : ""}`).join("\n");
    const prompt = `You are an expert medical-school study coach (3rd year, Mustansiriyah College of Medicine, Iraq).
Subject: ${d.c.en}. Student goal: ${goal === "learn" ? "learn from scratch" : goal === "review" ? "review" : "night-before-exam cram"}. Daily time: ${mins} minutes.${exam ? ` Upcoming exam: "${exam.title}" in ${days} day(s).` : ""}
Lectures (key | kind | section | title | status | self-recall):
${list}

Build a study plan that fits THIS subject's nature (${base.how.t}: ${base.how.s.join("; ")}).
Rules: put not-done and weak (low recall) lectures first, but respect prerequisites (basics before what builds on them); for cram keep only the highest-yield items and short times; estimate minutes per lecture realistically.
Reply JSON only:
{"strategy":["3-4 short tips in Iraqi Arabic dialect (medical terms in English) specific to studying ${d.c.en} like this"],
 "order":[{"k":"L3","mins":30,"why":"short reason in Iraqi Arabic","focus":["2-3 high-yield points to focus on, English"]}],
 "traps":["2-4 classic exam traps for these lectures, Iraqi Arabic with English terms"]}`;
    const out = await m.geminiRaw([{ role: "user", parts: [{ text: prompt }] }], "Reply with valid JSON only.", { json: true, max: 3500 });
    const j = JSON.parse(String(out).replace(/^```json|```$/g, "").trim());
    const seen = new Set(), order = [];
    (j.order || []).forEach((o) => { const n = +String(o.k || "").replace(/\D/g, "") - 1, l = lecs[n]; if (l && !seen.has(l.id)) { seen.add(l.id); order.push({ id: l.id, mins: Math.max(10, Math.min(120, +o.mins || 30)), why: String(o.why || "").slice(0, 140), focus: (o.focus || []).map(String).slice(0, 3) }); } });
    lecs.forEach((l) => { if (!seen.has(l.id)) order.push({ id: l.id, mins: 25, why: done.has(l.id) ? "خلصتها — مراجعة" : "", focus: [] }); });
    return { ...base, ai: true, strategy: (j.strategy || []).map(String).slice(0, 4), order, traps: (j.traps || []).map(String).slice(0, 4) };
  } catch (e) {
    if (e && e.message === "daily") toast("خلص حدّك اليومي من المساعد — رتّبتها تلقائياً");
    return fallback();
  }
}

/* ---------- عرض الخطة ---------- */
async function planView(d, P) {
  if (!NAV.length) show("home", home);
  if (NAV[NAV.length - 1].key === "setup") NAV.pop(); // بعد ما تنسوّى الخطة: الرجوع يودي للمواد مو لفورم الإعداد
  show("plan", () => planView(d, (d.mine ? null : D.plans[d.c.k]) || P)); CURS = d.c.en;
  const done = await (d.mine ? import("./mine.js").then((m) => m.doneSet()) : doneSet()).catch(() => new Set());
  const byId = new Map(d.lec.map((l) => [l.id, l]));
  const items = P.order.filter((o) => byId.has(o.id));
  const left = items.filter((o) => !done.has(o.id)), totM = left.reduce((a, o) => a + o.mins, 0);
  const days = Math.max(1, Math.ceil(totM / (P.mins || 60)));
  const nx = left[0] || items[0];
  stage(`<section class="st-plan">
    <div class="st-hero" style="--h:${d.c.hue}"><span>${d.c.ic}</span><div><h1 dir="ltr">${esc(d.c.en)}</h1><p>${P.ai ? "🤖 خطة المساعد" : "📋 خطة تلقائية"} · ${items.length - left.length}/${items.length} خلصت</p></div></div>
    <div class="st-kv"><div><b>${fmtM(totM * 60)}</b><small>الباقي</small></div><div><b>${pl(days, "يوم")}</b><small>بمعدّل ${P.mins} د باليوم</small></div><div><b>${P.exam ? dleft(P.exam.at) : "—"}</b><small>${P.exam ? "الامتحان" : "ماكو امتحان"}</small></div></div>
    ${P.exam && days > Math.ceil((P.exam.at - Date.now()) / DAY) ? `<div class="st-warn">⚠️ الوقت ما يكفي بهالمعدّل — زيد وقتك اليومي أو خلّيها «ليلة امتحان» حتى يختصر.</div>` : ""}
    ${nx ? `<button class="sm-cta" id="st-go">▶ ${done.has(nx.id) ? "راجع" : "ابدأ"}: <span dir="ltr">${esc(lecName(byId.get(nx.id)))}</span></button>` : ""}
    <div class="st-how"><b>🧭 شلون تدرس ${esc(d.c.en)}</b><ul>${(P.strategy && P.strategy.length ? P.strategy : P.how.s).map((x) => `<li dir="auto">${esc(x)}</li>`).join("")}</ul></div>
    <h3 class="sm-h">🗺️ المسار</h3>
    <ol class="st-path">${items.map((o, n) => { const l = byId.get(o.id), dn = done.has(o.id), r = D.rec[o.id];
      return `<li class="${dn ? "dn" : ""} ${o === nx ? "cur" : ""}"><button data-lec="${esc(o.id)}"><i>${dn ? "✓" : n + 1}</i><div><b dir="ltr">${esc(lecName(l))}</b>
        <small>${kindAr(l.kind)}${l.section ? ` · <span dir="auto">${esc(l.section)}</span>` : ""} · ${o.mins} د${r ? ` · 🧠 ${Math.round(r.p * 100)}%` : ""}</small>
        ${o.why && !dn ? `<em dir="auto">${esc(o.why)}</em>` : ""}${o.focus && o.focus.length ? `<span class="st-fc">${o.focus.map((f) => `<u dir="ltr">${esc(f)}</u>`).join("")}</span>` : ""}</div></button></li>`; }).join("")}</ol>
    ${P.traps && P.traps.length ? `<div class="st-how trap"><b>🪤 فخاخ الامتحان</b><ul>${P.traps.map((x) => `<li dir="auto">${esc(x)}</li>`).join("")}</ul></div>` : ""}
    <div class="st-row">${d.c.k[0] === "_" ? "" : `<button class="sm-btn" id="st-re">🔄 خطة جديدة</button>`}<button class="sm-btn" id="st-home">كل المواد</button></div>
  </section>`);
  const go = $("#st-go", R); if (go) go.onclick = () => { if (!F.current()) toggleRun(); read(d, P, nx.id); };
  $$("[data-lec]", R).forEach((b) => (b.onclick = () => read(d, P, b.dataset.lec)));
  const re = $("#st-re", R); if (re) re.onclick = () => subjectView(d, true);
  $("#st-home", R).onclick = home;
}

/* ---------- دراسة محاضرة: الخلاصة بقراءة أو استذكار نشط ---------- */
function sections(text) {
  const out = []; let cur = null;
  String(text || "").split("\n").forEach((ln) => { const m = ln.match(/^#{1,3}\s+(.*)/); if (m) { cur = { h: m[1].trim(), b: [] }; out.push(cur); } else { if (!cur) { cur = { h: "Overview", b: [] }; out.push(cur); } cur.b.push(ln); } });
  return out.filter((s) => s.b.join("").trim() || s.h);
}
async function read(d, P, id) {
  const byId = new Map(d.lec.map((l) => [l.id, l])), l = byId.get(id); if (!l) return;
  if (!NAV.some((x) => x.key === "plan")) show("plan", () => planView(d, D.plans[d.c.k] || P));
  show("read", () => read(d, P, id));
  CUR = id; if (d.c.k !== "_review") CURS = d.c.en; const ord = P.order.filter((o) => byId.has(o.id)).map((o) => o.id), k = ord.indexOf(id), o = P.order.find((x) => x.id === id) || {};
  stage(`<div class="st-load"><div class="skel"></div><div class="skel"></div><div class="skel"></div></div>`);
  const LA = await import("./lecai.js");
  const M = l.mine ? await import("./mine.js") : null;
  const [dg, done, qn] = await Promise.all([LA.getDigest(l).catch(() => null), (M ? M.doneSet() : doneSet()).catch(() => new Set()), M ? 0 : import("./qbank.js").then((m) => m.lectureQCount(l)).catch(() => 0)]);
  if (!R || CUR !== id) return;
  const rc = !!D.recall, secs = dg ? sections(dg.text) : [], r = D.rec[id] || { s: {} };
  D.last = { subj: d.c.k, id, t: lecName(l), at: Date.now(), ic: d.c.ic }; sv();
  const gotN = Object.keys(r.s || {}).length;
  stage(`<article class="st-rd">
    <div class="sm-rh"><span class="sm-chip">${kindAr(l.kind)}${l.section ? ` · ${esc(l.section)}` : ""}</span><span class="sm-muted">${k + 1} من ${ord.length}</span></div>
    <h1 class="st-lt" dir="ltr">${esc(lecName(l))}</h1>
    ${secs.length ? `<div class="st-prog"><i style="width:${Math.round((gotN / secs.length) * 100)}%"></i><span>${rc ? `قيّمت ${gotN}/${secs.length} قسم` : `${secs.length} أقسام · ~${Math.max(5, Math.round(dg.text.length / 900))} د قراءة`}</span></div>` : ""}
    ${o.focus && o.focus.length ? `<div class="st-fc big">🎯 ${o.focus.map((f) => `<u dir="ltr">${esc(f)}</u>`).join("")}</div>` : ""}
    ${secs.length ? `<div class="sm-mode"><button class="${rc ? "" : "on"}" data-rc="0">📖 قراءة</button><button class="${rc ? "on" : ""}" data-rc="1">🧠 استذكار</button></div>
      ${rc ? `<p class="sm-hint">العناوين بس قدامك: تذكّر شنو تحت كل عنوان براسك، اضغط حتى ينكشف، وقيّم نفسك بصراحة.</p>` : ""}
      <div class="st-secs">${secs.map((s, n) => `<section class="st-sec ${rc ? "hid" : ""} ${r.s[n] === 1 ? "k1" : r.s[n] === 0 ? "k0" : ""}" data-sn="${n}"><h4 dir="ltr">${esc(s.h)}${r.s[n] === 1 ? " ✓" : r.s[n] === 0 ? " ✗" : ""}</h4>
        <div class="st-sb" dir="ltr">${LA.mdx(s.b.join("\n"))}</div>${rc ? `<div class="st-grade"><button data-g="1">✓ تذكّرت</button><button data-g="0">✗ نسيت</button></div>` : ""}<button class="st-ex" data-ex="${n}">🤖 اشرحلي هالقسم</button><div class="st-exo" id="st-exo-${n}"></div></section>`).join("")}</div>`
      : `<div class="st-empty"><b>📄 ماكو خلاصة جاهزة لهالمحاضرة بعد</b><small>افتح الملف وادرس منه، أو خلي المساعد يقراه ويطلعلك خلاصة وأدوات.</small></div>`}
    <div class="st-tools">
      <button id="st-ai"><span class="zt-ic">${ZI.zi("coach", 22)}</span>المساعد الدراسي<small>شرح · ملخص · فلاش كاردز · اختبرني</small></button>
      ${dg ? `<button id="st-viva"><span class="zt-ic">${ZI.zi("voice", 22)}</span>الفايفا<small>يسألك شفهي ويقيّمك</small></button>
      <button id="st-fey"><span class="zt-ic">${ZI.zi("review", 22)}</span>اشرحها إلي<small>انت تشرح وهو يصحح</small></button>
      <button id="st-chn"><span class="zt-ic">${ZI.zi("chain", 22)}</span>باني الآلية<small>رتّب السلسلة</small></button>
      <button id="st-lnk"><span class="zt-ic">${ZI.zi("link", 22)}</span>اربطها بالمواد<small>Patho · Pharma · Micro…</small></button>
      <button id="st-case"><span class="zt-ic">${ZI.zi("mission", 22)}</span>حالة سريرية<small>قصة ← فحص ← تشخيص</small></button>
      <button id="st-duel"><span class="zt-ic">${ZI.zi("arena", 22)}</span>مبارزة<small>تحدّى صديق بنفس الأسئلة</small></button>` : ""}
      ${qn ? `<button id="st-qb"><span class="zt-ic">${ZI.zi("arena", 22)}</span>أسئلة المحاضرة<small>${qn} سؤال من البنك</small></button>` : ""}
      ${(l.links || []).length ? `<button id="st-f"><span class="zt-ic">${ZI.zi("file", 22)}</span>الملف<small>${esc((l.links[0].label || "افتح").slice(0, 30))}</small></button>` : ""}
      ${l.mine ? `<button id="st-of"><span class="zt-ic">${ZI.zi("file", 22)}</span>الملف الأصلي<small>من تلفونك</small></button>` : ""}
    </div>
    <div class="st-nav"><button class="sm-btn" id="st-pv" ${k > 0 ? "" : "disabled"}>→ السابقة</button>
      <button class="sm-cta" id="st-dn">${done.has(id) ? "✓ خلصتها — الجاية ←" : "✓ خلصتها"}</button>
      <button class="sm-btn" id="st-nx" ${k < ord.length - 1 ? "" : "disabled"}>الجاية ←</button></div>
    <button class="sm-btn" id="st-pl">🗺️ الخطة</button>
  </article>`);
  $$("[data-rc]", R).forEach((b) => (b.onclick = () => { D.recall = b.dataset.rc === "1"; sv(); read(d, P, id); }));
  $$(".st-sec.hid h4", R).forEach((h) => (h.onclick = () => h.parentElement.classList.remove("hid")));
  $$(".st-sec [data-g]", R).forEach((b) => (b.onclick = () => {
    const sec = b.closest(".st-sec"), n = +sec.dataset.sn, gk = id + "|" + n, first = !(ST.g || (ST.g = {}))[gk]; ST.g[gk] = 1; r.s[n] = +b.dataset.g; sec.classList.remove("hid", "k0", "k1"); sec.classList.add(r.s[n] ? "k1" : "k0");
    const v = Object.values(r.s); r.p = v.reduce((a, x) => a + x, 0) / Math.max(1, secs.length); r.at = Date.now();
    D.rec[id] = r; if (first) { ST.rn++; if (r.s[n]) ST.rk++; }
    // مراجعة متباعدة (نظام الزون الموحّد): إذا قيّمت كل الأقسام يتحدد موعد المراجعة الجاية حسب شكد تذكّرت
    if (v.length >= secs.length) { const g = Z.graded(id, r.p); toast(r.p >= 0.8 ? `🔥 تذكّرت ${Math.round(r.p * 100)}% — مراجعتها الجاية بعد ${g} أيام` : `🧠 ${Math.round(r.p * 100)}% — راح ترجعلك للمراجعة ${g === 1 ? "باچر" : `بعد ${g} أيام`}`); }
    else sv();
    const pg = $(".st-prog", R); if (pg) { pg.querySelector("i").style.width = `${Math.round((v.length / secs.length) * 100)}%`; pg.querySelector("span").textContent = `قيّمت ${v.length}/${secs.length} قسم`; }
  }));
  $$("[data-ex]", R).forEach((b) => (b.onclick = () => explainSec(l, secs[+b.dataset.ex], b, $(`#st-exo-${b.dataset.ex}`, R))));
  $("#st-ai", R).onclick = () => LA.openLectureAI(l);
  const zc = (f) => () => import("./zcoach.js").then((m) => m[f](l, dg));
  [["#st-viva", "viva"], ["#st-fey", "feynman"], ["#st-chn", "chain"]].forEach(([s, f]) => { const x = $(s, R); if (x) x.onclick = zc(f); });
  { const x = $("#st-duel", R); if (x) x.onclick = () => import("./zgame.js").then((m) => m.duelNew(l, dg)); }
  [["#st-lnk", "linker"], ["#st-case", "clinicalCase"]].forEach(([s, f]) => { const x = $(s, R); if (x) x.onclick = () => import("./zlab.js").then((m) => m[f](l, dg)); });
  const qb = $("#st-qb", R); if (qb) qb.onclick = async () => (await import("./qbank.js")).openTopic((l.section || "").trim() || "عام", [l], l.subject, l.kind, l.id);
  const f = $("#st-f", R); if (f) f.onclick = () => { const u = String(l.links[0].url || ""); if (/^https:\/\/[^\s"'<>]+$/i.test(u)) window.open(u, "_blank", "noopener"); };
  const of = $("#st-of", R); if (of) of.onclick = () => M.openOriginal(l.id);
  $("#st-pv", R).onclick = () => read(d, P, ord[k - 1]);
  $("#st-nx", R).onclick = () => read(d, P, ord[k + 1]);
  $("#st-pl", R).onclick = () => planView(d, P);
  $("#st-dn", R).onclick = async () => {
    { const C = D.coach && D.coach.day === Z.dayKey() ? D.coach : null; (C ? C.plan : []).forEach((p) => { if (p.id === id) p.done = true; }); }
    if (!done.has(id)) {
      if (M) { M.markDone(id); d.fin++; ST.dn++; toast("✓ عاشت إيدك — راح ترجعلك للمراجعة"); } // ملزمة شخصية: تنحفظ بالتلفون بس
      else { try { await setDone(id, true); d.fin++; ST.dn++; toast("✓ عاشت إيدك"); } catch { toast("ما انحفظ — جرّب مرة ثانية", "err"); return; } }
    }
    if (k < ord.length - 1) read(d, P, ord[k + 1]); else { toast("🎉 خلصت الخطة كلها!"); planView(d, P); }
  };
}

/* ---------- 🤖 اشرحلي هالقسم ---------- */
const EXC = new Map();
async function explainSec(l, sec, btn, out) {
  if (!sec || !out) return;
  const key = l.id + "|" + sec.h;
  if (EXC.has(key)) { out.innerHTML = EXC.get(key); btn.hidden = true; return; }
  btn.disabled = true; btn.textContent = "🤖 يكتب…";
  try {
    const m = await import("./ai.js");
    if (!(await m.aiReady())) throw new Error("off");
    m.useQuota();
    const t = await m.geminiRaw([{ role: "user", parts: [{ text: `Lecture: "${l.title}". Section "${sec.h}":\n${sec.b.join("\n").slice(0, 5000)}\n\nاشرح هذا القسم لطالب طب سنة ثالثة باللهجة العراقية (المصطلحات الطبية بالإنكليزي): الفكرة بجملتين، الآلية/السبب والنتيجة خطوة بخطوة، حيلة حفظ قصيرة إذا تنفع، وبالأخير سؤالين امتحان قصيرين وجوابهم مخفي بعد سطر «— الأجوبة —». مختصر ومرتب.` }] }], "Medical tutor. Concise.", { max: 1100 });
    const md = (x) => esc(x).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/^\s*[-*•]\s+(.+)$/gm, "• $1").replace(/\n/g, "<br>");
    const [a, b] = String(t).split("— الأجوبة —");
    const h = `<div class="st-exb" dir="auto">${md(a)}${b ? `<details><summary>👁️ اكشف الأجوبة</summary>${md(b)}</details>` : ""}<small>المساعد ممكن يغلط — المرجع الملزمة.</small></div>`;
    EXC.set(key, h); out.innerHTML = h; btn.hidden = true;
  } catch (e) {
    btn.disabled = false; btn.textContent = "🤖 اشرحلي هالقسم";
    toast(e.message === "off" ? "المساعد الذكي مو مفعّل هسة" : e.message === "daily" ? "خلص حدّك اليومي من المساعد — جرّب باچر" : "ما گدر يشرح هسة — جرّب بعد شوية", "err");
  }
}

/* ---------- 📅 المراجعة المتباعدة ---------- */
const dueList = () => Z.dueList().map((x) => x.id);
const weakList = (n = 2) => Z.weakList(n);
async function reviewRun(kind) {
  const L = await subjects(); if (!R) return;
  const mineL = await import("./mine.js").then((m) => m.lectures()).catch(() => []);
  const all = [...L.flatMap((d) => d.lec.map((l) => ({ l, d }))), ...mineL.map((l) => ({ l }))];
  const ids = (kind === "quick" ? (dueList().length ? dueList() : weakList(2)).slice(0, 2) : dueList()).filter((id) => all.some((x) => x.l.id === id));
  if (!ids.length) { toast("ماكو شي مستحق للمراجعة هسة 👌"); return home(); }
  const d = { c: { k: "_review", en: kind === "quick" ? "⚡ جلسة سريعة" : "📅 مراجعة اليوم", ar: "", ic: kind === "quick" ? "⚡" : "📅", hue: 200 }, lec: all.filter((x) => ids.includes(x.l.id)).map((x) => x.l), fin: 0 };
  const P = { order: ids.map((id) => ({ id, mins: 10 })), how: { t: "", s: [] }, mins: 30 };
  D.recall = true; sv();
  $("#st-h", R).textContent = d.c.en;
  show("home", home); show("plan", () => reviewRun(kind));
  return read(d, P, ids[0]);
}
/* ---------- ⚡ خانة «الزون» (المرحلة 1): صفحة وحدة تنقرا كقصة ----------
   الهيدر ← حالتك اليوم ← «المهمة الجاية» (زر واحد) ← امتحاناتك وجاهزيتك ← الغرف الخمس ← خريطة الإتقان ← ملازمي
   كل الحسابات بالتلفون من بيانات موجودة (صفر قراءات إضافية) */
const lecOrder = (a, b) => (a.kind === b.kind ? 0 : a.kind === "practical" ? 1 : -1) || (a.number || 999) - (b.number || 999);
// جاهزية محاضرة: ما خلصتها = 0 · خلصتها بدون استذكار = نص · استذكرتها = نص + نص×نسبة التذكّر
const lecScore = (id, done) => { const r = D.rec[id]; return r && r.p != null ? 0.5 + 0.5 * r.p : done.has(id) ? 0.5 : 0; };
function readiness(lecs, done) {
  if (!lecs.length) return null;
  const cov = lecs.filter((l) => done.has(l.id)).length, gr = lecs.filter((l) => D.rec[l.id] && D.rec[l.id].p != null);
  return { pct: Math.round((lecs.reduce((a, l) => a + lecScore(l.id, done), 0) / lecs.length) * 100), cov, tot: lecs.length, rc: gr.length ? Math.round((gr.reduce((a, l) => a + D.rec[l.id].p, 0) / gr.length) * 100) : null };
}
// «المهمة الجاية»: أهم شي يسويه الطالب هسه — بالترتيب: امتحان قريب ← مراجعات مستحقة ← يكمل اللي وقف بيه ← أضعف محاضرة ← خطته ← جلسة تركيز
function missions(L, exs, done, byId) {
  const out = [], now = Date.now(), dueN = dueList().length;
  for (const e of exs) {
    if (e.x.at - now > 10 * DAY || !e.lecs.length) continue;
    const nx = e.lecs.find((l) => !done.has(l.id));
    if (nx) { const d = byId.get(nx.id).d; out.push({ ic: "exam", k: `امتحان ${dleft(e.x.at)}`, t: lecName(nx), s: `${e.x.title} · باقي ${pl(e.lecs.length - e.r.cov, "محاضرة")}`, m: 30, go: { subject: d.c.k, lec: nx.id } }); }
    else { const w = e.lecs.slice().sort((a, b) => lecScore(a.id, done) - lecScore(b.id, done))[0], d = byId.get(w.id).d; out.push({ ic: "review", k: `امتحان ${dleft(e.x.at)}`, t: lecName(w), s: `خلصت المادة 👏 هسه ثبّتها بالاستذكار — ${e.x.title}`, m: 20, go: { subject: d.c.k, lec: w.id } }); }
    break;
  }
  if (dueN) out.push({ ic: "review", k: "مراجعة مستحقة", t: `مراجعة اليوم — ${pl(dueN, "محاضرة")}`, s: "قبل لا تنساها: الاستذكار هسه يثبّتها لأسابيع", m: Math.min(60, dueN * 10), go: { review: "due" } });
  const last = D.last;
  const mineDone = (id) => ((D.mine || []).find((m) => m.id === id) || {}).done;
  if (last && last.id && now - (last.at || 0) < 3 * DAY && !done.has(last.id) && (byId.has(last.id) || (last.subj === "_mine" && (D.mine || []).some((m) => m.id === last.id && m.ok && !mineDone(m.id))))) out.push({ ic: "play", k: "كمّل", t: last.t, s: "كمّل من حيث وقفت", m: 25, go: last.subj === "_mine" ? { mine: last.id } : { subject: last.subj, lec: last.id } });
  const w = weakList(1)[0];
  if (w && D.rec[w].p < 0.6 && byId.has(w)) { const { l, d } = byId.get(w); out.push({ ic: "mission", k: "أضعف نقطة", t: lecName(l), s: `تذكّرت ${Math.round(D.rec[w].p * 100)}% بس — جلسة استذكار وحدة ترفعها`, m: 20, go: { subject: d.c.k, lec: w } }); }
  for (const [k, P] of Object.entries(D.plans || {})) {
    if (k[0] === "_") continue; const d = L.find((x) => x.c.k === k); if (!d) continue;
    const o = (P.order || []).find((x) => byId.has(x.id) && !done.has(x.id));
    if (o) { out.push({ ic: "map", k: `خطة ${d.c.en}`, t: lecName(byId.get(o.id).l), s: "الخطوة الجاية بخطتك", m: o.mins || 25, go: { subject: k, lec: o.id } }); break; }
  }
  out.push({ ic: "focus", k: "جلسة حرة", t: `جلسة تركيز ${D.pom || 25} دقيقة`, s: "اختار شنو تدرس جوة — المؤقت والأصوات جاهزين", m: D.pom || 25, go: {} });
  return out;
}

export async function renderStudyTab(v) {
  D = ld();
  const G = await import("./zgame.js");
  if (G.autoFreeze()) setTimeout(() => toast("❄️ البارحة ما درست — استخدمنا بطاقة التجميد وسلسلتك محفوظة"), 900);
  const open = (o) => openStudio(o), td = Z.daySecs(), streak = Z.streak(), week = Z.week(), mx = Math.max(Z.STREAK_SECS, ...week.map((x) => x.s));
  const { zi } = await import("./zicons.js");
  v.innerHTML = `<section class="sx">
    <header class="zx-top"><button class="zx-b" id="zx-x" aria-label="اطلع من الزون">✕</button><div class="zx-mark"><b>الزون</b><small>THE ZONE</small></div><button class="zx-b" id="zx-hlp" aria-label="تعليمات">؟</button></header>
    <div class="zx-rk-row">${G.rankChip()}</div>
    <nav class="zx-tabs" id="zx-tabs" role="tablist">${[["today", "اليوم"], ["rooms", "الغرف"], ["isle", "🏝️ الجزيرة"], ["me", "أنا"]].map(([k, t]) => `<button role="tab" data-zt="${k}" class="${(D.ztab || "today") === k ? "on" : ""}">${t}</button>`).join("")}</nav>
    <div class="zx-pane" data-zp="today">
    <div class="zx-stat" id="zx-stat" role="button" tabindex="0" aria-label="إحصائياتي ومؤقتي">
      <div class="zx-st"><b>${fmtM(td)}</b><small>اليوم</small></div>
      <div class="zx-wk">${week.map((x) => `<span title="${x.k}"><i style="height:${Math.max(3, Math.round((x.s / mx) * 30))}px" class="${x.s >= Z.STREAK_SECS ? "on" : ""}"></i><small>${x.d}</small></span>`).join("")}</div>
      <div class="zx-st"><b class="${streak ? "fire" : ""}">${streak ? `${zi("streak", 15)} ${streak}` : "—"}</b><small>سلسلة</small></div>
    </div>
    <div id="zx-eve"></div>
    <div id="zx-ms" class="zx-ms skel"></div>
    <div id="zx-spot"></div>
    <button class="zx-up" id="zx-up"><i>${zi("file", 24)}</i><span><b>عندك ملزمة؟ جيبها ندخلها الزون</b><small>PDF أو صوّر صفحاتها · تنفتح هنا مباشرة</small></span><em>＋</em></button>
    <div id="zx-ex"></div>
    ${D.seenHow ? "" : `<div class="sx-how" id="sx-how"><b>شلون يشتغل الزون؟</b><ol><li><b>«المهمة الجاية»</b> تختارلك أهم شي تسويه هسه — زر واحد وتبدي.</li><li><b>ادرس بالاستذكار</b>: تذكّر وقيّم نفسك، والمراجعة ترجعلك وحدها بوقتها.</li><li><b>خريطة الإتقان</b> تذهّب كل ما تتقن، و<b>الجاهزية</b> تگلك شكد انت جاهز لكل امتحان.</li></ol><button class="btn sm" id="sx-ok">تمام ✓</button></div>`}
    </div>
    <div class="zx-pane" data-zp="rooms">
    <h3 class="sx-h">الغرف</h3>
    <div class="zx-rooms">
      <button data-room="focus"><i>${zi("focus", 26)}</i><b>التركيز</b><small>مؤقت وأصوات</small></button>
      <button data-room="review"><i>${zi("review", 26)}</i><b>المراجعة</b><small id="zx-rv">…</small></button>
      <button data-room="lab"><i>${zi("lab", 26)}</i><b>المختبر</b><small>سلايدات حقيقية</small></button>
      <button data-room="arena"><i>${zi("arena", 26)}</i><b>الساحة</b><small>أسئلة وتحديات</small></button>
      <button data-room="coach"><i>${zi("coach", 26)}</i><b>المدرّب</b><small id="zx-en">خطة يومك</small></button>
      <button data-room="ink" class="zx-ink"><i><svg class="zi" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3.5h9.5L18 7v5.5M5 3.5v17h7M8 9h6M8 12.5h4"/><path d="M14.5 20.5l5.7-5.7a1.4 1.4 0 0 1 2 2l-5.7 5.7H14.5z"/></svg></i><span><b>دفتري</b><small>اكتب على ملازمك ودفاترك بالقلم — بتلفونك</small></span></button>
    </div>
    <h3 class="sx-h">خريطة الإتقان <small class="sx-hs">كل مربع محاضرة — يذهّب كل ما تتقنها</small></h3>
    <div class="zx-map" id="zx-map"><div class="skel"></div></div>
    <h3 class="sx-h">ملازمي <small class="sx-hs">عندك ملزمة؟ جيبها ندخلها الزون</small></h3>
    <div id="sx-mine"></div>
    </div>
    <div class="zx-pane" data-zp="isle"><div id="zx-isle"></div></div>
    <div class="zx-pane" data-zp="me"><div id="zx-me"></div><div id="zx-lg"></div></div>
  </section>`;
  $("#zx-x", v).onclick = () => (history.state && history.state.tab === "study" ? history.back() : window.__goTab && window.__goTab("feed"));
  import("./xmas.js").then((m) => m.zone($(".sx", v))).catch(() => {}); // 🎄 ثلج الأعياد
  $("#zx-hlp", v).onclick = () => import("./help.js").then((m) => m.openHelp("study"));
  $("#zx-rank", v).onclick = () => G.profile();
  // 4 أقسام بدل صفحة طويلة: اليوم · الغرف · الجزيرة · أنا (كل شي باقي بمكانه، بس مرتّب)
  const zTab = (k) => {
    D.ztab = k; sv();
    $$("[data-zt]", v).forEach((b) => { b.classList.toggle("on", b.dataset.zt === k); b.setAttribute("aria-selected", b.dataset.zt === k); });
    $$("[data-zp]", v).forEach((p) => (p.hidden = p.dataset.zp !== k));
    if (k === "isle") import("./zisland.js").then((m) => m.renderIsle($("#zx-isle", v))).catch((e) => console.error(e));
    if (k === "me") G.profileInto($("#zx-me", v));
  };
  $$("[data-zt]", v).forEach((b) => (b.onclick = () => { zTab(b.dataset.zt); scrollTo({ top: 0, behavior: "smooth" }); }));
  zTab(D.ztab || "today");
  const ok = $("#sx-ok", v); if (ok) ok.onclick = () => { D.seenHow = 1; sv(); $("#sx-how", v).remove(); };
  // «مذاكرتي» صارت هنا: الهدف اليومي، وقتك لكل مادة، والمؤقت
  $("#zx-stat", v).onclick = async () => { const { openSheet } = await import("./ui.js"); const b = openSheet(`<div class="form"><h2>إحصائياتي</h2><div id="zs-f"><div class="skel sm"></div></div></div>`); F.renderFocus(b.querySelector("#zs-f"), { zone: true }); };
  import("./mine.js").then((M) => M.render($("#sx-mine", v), open)).catch((e) => console.error(e));
  // زر الرفع الواضح بـ«اليوم»: تختار الملف ← يشتغل لحاله ← ينفتح بالزون
  $("#zx-up", v).onclick = () => import("./mine.js").then((M) => M.upload((m) => { M.render($("#sx-mine", v), open); if (m) open({ mine: m.id }); }));

  // الغرف
  const hubP = import("./examhub.js").then((m) => m.studyHubActive && m.studyHubActive()).catch(() => null);
  $$("[data-room]", v).forEach((b) => (b.onclick = async () => {
    const k = b.dataset.room;
    if (k === "focus") return open({});
    if (k === "ink") return import("./reader.js").then((m) => m.openLibrary()); // ✍️ «دفتري» (من محادثة المنصة)
    if (k === "review") return reviewRoom(open);
    if (k === "arena") return window.__goTab && window.__goTab("qbank");
    if (k === "coach") return ZCTX ? import("./zcoach.js").then((m) => m.coachRoom(ZCTX)) : toast("لحظة — دا يجهّز بياناتك");
    if (k === "lab") {
      // 🧫 + محاكي محطات العملي (محادثة المنصة — js/spot.js) إذا امتحان جاي مادته بيها محاكي
      const [hub, LB, sps, pxa] = await Promise.all([hubP, import("./zlab.js"), import("./spot.js").then((m) => m.activeSpots()).catch(() => []), import("./pathx.js").then((m) => m.activeExam()).catch(() => null)]);   // + 🔬 خانة امتحان الأمراض العملي (محادثة المنصة — js/pathx.js)
      if (!hub && !sps.length && !pxa) return LB.detective();
      const { openSheet, closeSheet } = await import("./ui.js");
      const s = openSheet(`<div class="form zx-room"><p class="zx-mk">${zi("lab", 16)} <span>المختبر</span></p><h2>شنو تريد؟</h2>
        ${sps.map((x, i) => `<button class="zx-ro hot" data-l="sp${i}"><b>🧫 ${x.name ? esc(x.name) : `محاكي محطات <bdi dir="ltr">${esc(x.title)}</bdi>`}</b><small>${esc(x.sub || "صور الملازم ومختبرنا · امتحان تجريبي بـ 10 محطات · Oral · Handling")}</small></button>`).join("")}
        ${pxa ? `<button class="zx-ro hot" data-l="px"><b>🔬 خانة امتحان الأمراض العملي</b><small>شرح الملازم السبعة · Spot · Short essay · بطاقات · امتحان تجريبي بقاعة 3D</small></button>` : ""}
        <button class="zx-ro" data-l="det"><b>محقق السلايدات</b><small>سلايد حقيقي — حدد الطفيلي والطور واوصف الـ features</small></button>
        ${hub ? `<button class="zx-ro" data-l="hub"><b>${esc(hub.title)}</b><small>المايكروسكوب الحي، التوأم المخادع، دورات الحياة، الأسئلة</small></button>` : ""}</div>`);
      $$("[data-l]", s).forEach((x) => (x.onclick = () => { const l = x.dataset.l; closeSheet(); setTimeout(() => (l === "px" ? import("./pathx.js").then((m) => m.open(pxa.px)) : l === "det" ? LB.detective() : l === "hub" ? import("./examhub.js").then((m) => m.openHub("info")) : import("./spot.js").then((m) => m.openSpot(sps[+l.slice(2)].id))), 220); }));
      return;
    }
  }));

  // البيانات (كلها من الكاش والتلفون)
  const [L, done] = await Promise.all([subjects(), getDone().then((x) => (Z.enroll(x.m), new Set(Object.keys(x.m)))).catch(() => new Set())]);
  if (!v.isConnected) return;
  const rv = $("#zx-rv", v), dn = dueList().length, wr = await import("./mistakes.js").then(async (m) => { await m.importOld().catch(() => {}); return m.counts().due; }).catch(() => 0);
  if (rv) { rv.textContent = dn ? `${pl(dn, "محاضرة")} مستحقة` : wr ? `${pl(wr, "غلطة")} مستحقة بدفترك` : "ماكو شي مستحق"; rv.closest("button").classList.toggle("hot", !!(dn || wr)); }
  const byId = new Map(); L.forEach((d) => d.lec.forEach((l) => byId.set(l.id, { l, d })));
  // الامتحانات الجاية وجاهزيتك لكل وحدة
  const now = Date.now(), ES = await import("./examscope.js").catch(() => null);
  const exs = [];
  for (const d of L) for (const x of (d.exams || []).filter((x) => x.endAt >= now)) {
    const sc = ES ? await ES.scopeStatus(x).catch(() => null) : null;
    const lecs = (sc ? sc.groups.flatMap((g) => g.lecs) : d.lec).filter((l) => byId.has(l.id)).sort(lecOrder);
    exs.push({ x, d, lecs, scoped: !!sc, r: readiness(lecs, done) || { pct: 0, cov: 0, tot: 0, rc: null } });
  }
  exs.sort((a, b) => a.x.at - b.x.at);
  if (!v.isConnected || !$("#zx-ex", v)) return;   // (محادثة المنصة 14/12) الطالب راح لخانة ثانية وهذا ينتظر: #view نفسه بس محتواه تبدّل
  if (exs.length) $("#zx-ex", v).innerHTML = `<h3 class="sx-h">جاهزيتك للامتحانات</h3><div class="zx-exs">${exs.slice(0, 4).map((e, i) => `<button class="zx-exc" data-ex="${i}" style="--h:${e.d.c.hue}">
      <div class="zx-rg" style="--p:${e.r.pct}"><b>${e.r.pct}<small>%</small></b></div>
      <div class="zx-ei"><b dir="ltr">${esc(e.x.title)}</b><small>${dleft(e.x.at)}${e.r.tot ? ` · غطيت ${e.r.cov}/${e.r.tot}` : ""}${e.r.rc != null ? ` · تذكّرت ${e.r.rc}%` : ""}</small>${e.scoped ? "" : `<em>حسب كل المادة — مادة الامتحان بعدها ما تحددت</em>`}</div></button>`).join("")}</div>
    <p class="zx-note">الجاهزية = خلصت المحاضرة (نص الدرجة) + شكد تتذكرها بالاستذكار (النص الثاني).</p>`;
  // 🧫 محاكي محطات العملي (محادثة المنصة — js/spot.js): بطاقة بـ«اليوم» لحد ما يخلص الامتحان
  import("./spot.js").then(async (SPm) => { const sp = await SPm.activeSpots(), el = $("#zx-spot", v); if (!sp.length || !el || !v.isConnected) return;
    el.innerHTML = sp.map((x, i) => `<button class="zx-spot" data-sp="${i}"><span>🧫</span><div><b>${x.name ? esc(x.name) : `محاكي محطات <bdi dir="ltr">${esc(x.title)}</bdi>`}</b><small>${esc(x.sub || "صور الملازم ومختبرنا · امتحان تجريبي بـ 10 محطات · Oral · Handling")}</small></div><i>←</i></button>`).join("");
    $$("[data-sp]", el).forEach((b) => (b.onclick = () => SPm.openSpot(sp[+b.dataset.sp].id))); }).catch(() => {});
  // 🔬 خانة امتحان الأمراض العملي (محادثة المنصة — js/pathx.js): بطاقة بـ«اليوم» لحد ما يخلص الامتحان (مكانها جنب #zx-spot حتى ما ينمسح)
  import("./pathx.js").then(async (PXm) => { const a = await PXm.activeExam(), el = $("#zx-spot", v); if (!a || !el || !v.isConnected || $("#zx-px", v)) return;
    el.insertAdjacentHTML("afterend", `<div id="zx-px"><button class="zx-spot" id="zx-pxb"><span>🔬</span><div><b>خانة امتحان الأمراض العملي</b><small>شرح الملازم السبعة · Spot · Short essay · بطاقات · امتحان تجريبي بقاعة 3D</small></div><i>←</i></button></div>`);
    $("#zx-pxb", v).onclick = () => PXm.open(a.px); }).catch(() => {});
  // تشريح الامتحان: امتحان خلص قريب وبعد ما انشرح
  import("./zlab.js").then((LB) => { const pa = LB.pendingAutopsy(L)[0], el = $("#zx-ex", v); if (!pa || !el) return;
    el.insertAdjacentHTML("afterbegin", `<button class="zx-aut" id="zx-aut">${zi("exam", 20)}<div><b>شلون چان ${esc(pa.x.title)}؟</b><small>اكتب شنو إجا — المدرّب يقارنه بتحضيرك ويجهّزك للفاينل</small></div><i>←</i></button>`);
    $("#zx-aut", v).onclick = () => LB.autopsy(pa, { byId, done }); }).catch(() => {});
  $$("[data-ex]", v).forEach((b) => (b.onclick = () => { const e = exs[+b.dataset.ex], nx = e.lecs.find((l) => !done.has(l.id)) || e.lecs.slice().sort((a, c) => lecScore(a.id, done) - lecScore(c.id, done))[0]; open(nx ? { subject: e.d.c.k, lec: nx.id } : { subject: e.d.c.k }); }));

  ZCTX = { L, exs, done, byId, open };
  // 🌙 وضع ليلة الامتحان: آخر يومين قبل أي امتحان، الخطة المضغوطة تاخذ مكان «المهمة الجاية»
  import("./zeve.js").then((EV) => {
    const e = EV.pick(exs), el = $("#zx-eve", v); if (!e || !el) return;
    const mode = (on) => { const ms = $("#zx-ms", v); if (ms) ms.hidden = on; };
    mode(!EV.isOff(e)); return EV.render(el, { e, done, byId, open, onMode: mode });
  }).catch((err) => console.warn("eve", err));
  // دوري الكروبات (قراءة وحدة كل 3 ساعات)
  G.leagueSync().then((Lg) => { const el = $("#zx-lg", v); if (!el) return; if (Lg && Lg.off && isStaff()) { el.innerHTML = `<div class="zl zl-off"><b>دوري الكروبات مو مفعّل</b><p class="zc-s small">يحتاج قاعدة Firestore وحدة. انسخها وحطها داخل <code>match /databases/{database}/documents</code> بقواعد Firestore.</p><button class="btn sm" id="zl-cp">انسخ القاعدة</button></div>`; $("#zl-cp", el).onclick = () => navigator.clipboard.writeText(G.LEAGUE_RULES).then(() => toast("انسخت ✓")); } else el.innerHTML = G.leagueHtml(Lg); }).catch(() => {});
  // الأوسمة الجديدة + الترقية (بعد ما ترجع من جلسة)
  { const eve = td >= 3600 && exs.some((e) => e.x.at - Date.now() < 36 * 36e5 && e.x.at > Date.now());
    G.checkBadges({ eve }).forEach((bd, i) => setTimeout(() => toast(`${bd.i} وسام جديد: ${bd.n} — ${bd.d}`, "ok"), 1200 + i * 2600));
    setTimeout(() => G.celebrate(), 600); }
  import("./zcoach.js").then(async (m) => { const e = await m.energy(), el = $("#zx-en", v); if (el && e.ready) el.textContent = `⚡ ${e.left} طاقة`; }).catch(() => {});
  // «المهمة الجاية» — إذا المدرّب رتّب اليوم، أول جلسة ما خلصت بخطته تصير المهمة
  const M = missions(L, exs, done, byId); let mi = 0;
  { const C = D.coach && D.coach.day === Z.dayKey() ? D.coach : null, p = C && C.plan.find((x) => !x.done && (x.id === "_due" || byId.has(x.id) || x.s === "_mine"));
    if (p) M.unshift({ ic: "coach", k: "خطة المدرّب", t: p.task || p.t, s: `${p.t}${p.why ? " · " + p.why : ""}`, m: p.mins, go: p.id === "_due" ? { review: "due" } : p.s === "_mine" ? { mine: p.id } : { subject: p.s, lec: p.id } }); }
  const drawM = () => {
    const m = M[mi], el = $("#zx-ms", v); if (!el) return; el.classList.remove("skel");
    el.innerHTML = `<p class="zx-mk">${zi(m.ic, 16)} <span>المهمة الجاية</span><em>${esc(m.k)}</em></p>
      <h2 dir="auto">${esc(m.t)}</h2><p class="zx-ms-s" dir="auto">${esc(m.s)}</p>
      <div class="zx-ms-r"><button class="zx-go" id="zx-go">${zi("play", 18)}<span>ادخل</span><small>~${m.m} د</small></button>${M.length > 1 ? `<button class="zx-alt" id="zx-alt">غيرها ↻</button>` : ""}</div>`;
    $("#zx-go", v).onclick = () => open(m.go);
    const a = $("#zx-alt", v); if (a) a.onclick = () => { mi = (mi + 1) % M.length; el.classList.remove("swap"); void el.offsetWidth; el.classList.add("swap"); drawM(); };
  };
  drawM();

  // خريطة الإتقان
  const map = L.filter((d) => d.lec.length);
  $("#zx-map", v).innerHTML = map.length ? map.map((d) => { const ls = d.lec.slice().sort(lecOrder), r = readiness(ls, done), has = D.plans[d.c.k];
    return `<div class="zx-mr" style="--h:${d.c.hue}"><button class="zx-mh" data-subj="${esc(d.c.k)}"><span>${d.c.ic}</span><b dir="ltr">${esc(d.c.en)}</b><small>${d.fin}/${d.lec.length}${has ? " · خطة" : ""}</small><em>${r ? r.pct : 0}%</em></button>
      <div class="zx-sq">${ls.map((l) => { const rr = D.rec[l.id], p = rr && rr.p, st = p != null ? (p >= 0.8 ? "g3" : p >= 0.5 ? "g2" : "g1") : done.has(l.id) ? "g0" : "", od = rr && rr.due && rr.due <= now ? " od" : "";
        return `<button class="${st}${od}" data-lec="${esc(l.id)}" data-s="${esc(d.c.k)}" title="${esc(lecName(l))}" aria-label="${esc(lecName(l))}"></button>`; }).join("")}</div></div>`; }).join("")
    + `<div class="zx-lg"><span><i></i>ما درستها</span><span><i class="g0"></i>خلصتها</span><span><i class="g1"></i>ضعيفة</span><span><i class="g3"></i>متقنة</span><span><i class="od"></i>مستحقة</span></div>`
    : `<p class="muted small">ماكو محاضرات منشورة بعد.</p>`;
  $$("#zx-map [data-subj]", v).forEach((b) => (b.onclick = () => open({ subject: b.dataset.subj })));
  $$("#zx-map [data-lec]", v).forEach((b) => (b.onclick = () => open({ subject: b.dataset.s, lec: b.dataset.lec })));
}

// غرفة المراجعة: مستحقة اليوم · جلسة 10 دقايق · دفتر الأغلاط
async function reviewRoom(open) {
  const { openSheet, closeSheet } = await import("./ui.js"), { zi } = await import("./zicons.js");
  const dn = dueList().length, wk = weakList(1).length, MB = await import("./mistakes.js"), mc = MB.counts();
  const b = openSheet(`<div class="form zx-room"><p class="zx-mk">${zi("review", 16)} <span>غرفة المراجعة</span></p><h2>شنو تراجع؟</h2>
    <button class="zx-ro ${dn ? "hot" : ""}" data-r="due"><b>مراجعة اليوم</b><small>${dn ? `${pl(dn, "محاضرة")} إجا وقتها` : "ماكو شي مستحق هسه 👌"}</small></button>
    <button class="zx-ro" data-r="quick"><b>جلسة 10 دقايق</b><small>${wk || dn ? "على أضعف شي عندك" : "تحتاج تستذكر محاضرة وحدة أول"}</small></button>
    <button class="zx-ro ${mc.due ? "hot" : ""}" data-r="wrong"><b>📕 دفتر أغلاطي</b><small>${mc.all ? `${pl(mc.all, "غلطة")} من الأسئلة والمايكروسكوب والبطاقات والفايفا${mc.due ? ` — ${mc.due} مستحقة هسه` : ""}` : "كل غلطة تغلطها بأي أداة تنضاف هنا وترجعلك بوقتها"}</small></button></div>`);
  $$("[data-r]", b).forEach((x) => (x.onclick = async () => {
    const k = x.dataset.r;
    if (k === "due") { if (!dn) return toast("ماكو شي مستحق — ادرس محاضرة بالاستذكار وراح تنجدول وحدها"); closeSheet(); return open({ review: "due" }); }
    if (k === "quick") { if (!wk && !dn) return toast("أول شي ادرس محاضرة بوضع 🧠 الاستذكار حتى نعرف أضعف شي عندك"); closeSheet(); return open({ review: "quick" }); }
    closeSheet(); setTimeout(() => MB.open(), 230);
  }));
}
