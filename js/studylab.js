// 🧪 مختبر الدراسة — أدوات تدريب على صور السلايدات الحقيقية (ملفات ثابتة: صفر قراءات من السيرفر)
//  🔬 المايكروسكوب الحي: محطة امتحان محاكاة — فوكس، تكبير، إضاءة، وتايمر
//  🧬 ركّب دورة الحياة: رتّب المراحل + حدد الـ infective و الـ diagnostic stage
//  👯 التوأم المخادع: سلايدين يتشابهون — ميّز بينهم والميزة اللي تفرّق
//  ⏳ خطتي لحد الموعد: جلسات محسوبة على وقت امتحان كروبك ونقاط ضعفك الحقيقية
import { S } from "./state.js";
import { $, $$, esc, toast } from "./ui.js";

let K = null, R = null, onExit = null;
const LK = () => `mucom50.lab.${K.HUB.id}.${(S.user && S.user.uid) || "x"}`;
const ld = () => { try { return { mic: {}, cyc: {}, twin: {}, ...(JSON.parse(localStorage.getItem(LK()) || "{}")) }; } catch { return { mic: {}, cyc: {}, twin: {} }; } };
const sv = (d) => { try { localStorage.setItem(LK(), JSON.stringify(d)); } catch {} };
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const IMG = (f) => `data/para2/img/${f}`;
const sci = (n) => `<i dir="ltr">${esc(n)}</i>`;

export async function openLab(kind, kit, opt = {}) {
  K = kit; onExit = opt.onExit || null;
  if (R) R.remove();
  R = document.createElement("div"); R.id = "slab"; R.className = "slab";
  R.innerHTML = `<header class="sl-top"><button class="sl-x" id="sl-x" aria-label="رجوع">✕</button><b id="sl-t"></b><span id="sl-s"></span></header><main class="sl-body" id="sl-b"></main>`;
  document.body.appendChild(R);
  try { history.pushState({ slab: 1 }, ""); } catch {}
  $("#sl-x", R).onclick = () => close(true);
  requestAnimationFrame(() => R && R.classList.add("in"));
  ({ mic: micSetup, cycle: cycSetup, twin: twinRun, plan: planView })[kind](opt);
}
function close(fromBtn) {
  if (!R) return;
  if (fromBtn && EXAM && EXAM.res.length < EXAM.L.length && !confirm("تطلع من الامتحان؟ راح ينلغي.")) return;
  const r = R; R = null; EXAM = null; clearInterval(TM); r.classList.remove("in"); setTimeout(() => r.remove(), 200);
  if (SC) { SC.dispose(); SC = null; } import("./scope3d.js").then((m) => m.destroyScope()).catch(() => {});
  if (fromBtn && history.state && history.state.slab) { window.__navHandled = true; try { history.back(); } catch {} }
  if (onExit) onExit();
}
addEventListener("popstate", () => { if (R && !document.querySelector(".img-zoom")) { window.__navHandled = true; close(false); } });
const head = (t, s = "") => { $("#sl-t", R).textContent = t; $("#sl-s", R).innerHTML = s; };
const body = (h) => { const b = $("#sl-b", R); b.innerHTML = h; b.scrollTop = 0; return b; };

/* ====================== 🔬 المايكروسكوب الحي ====================== */
// مايكروسكوب واقعي (scope3d.js — WebGL): coarse/fine focus، عدسات 4x·10x·40x بألوانها الحقيقية، ضوء هالوجين و iris،
// منصة تتحرك بكل الاتجاهات، والعيّنة إلها عمق (كل طبقة تتوضح بفوكس). وضعين:
//  🎓 امتحان حقيقي: جرس ببداية كل محطة، وقت ينتهي بجرس وينقلك لحاله، بدون رجوع ولا تصحيح لحد الأخير — مثل القاعة
//  🧪 تدريب: السلايد يبدي مضبّب وبعيد عن النص والضوء واطي — تتعلم تضبطه — وتصحيح بعد كل محطة
const ID_K = ["adult", "male", "female", "egg", "scolex", "mature", "gravid", "cyst", "sand", "cercaria"]; // مو بطاقات ولا دورات حياة (بيها الجواب مكتوب)
let TM = null, SC = null, EXAM = null;
// أسماء عامة للمراحل بالاختيارات (حتى الاختيار الصح ما ينكشف من اسمه)
const STG = { adult: "Adult", male: "Adult male", female: "Adult female", egg: "Egg / Ovum", scolex: "Scolex", mature: "Mature segment", gravid: "Gravid segment", cyst: "Cyst (larval stage)", sand: "Hydatid sand", cercaria: "Cercaria" };
// صور المايكروسكوب: مجموعة منتقاة يدوياً — كل صورة سلايد وحدة (مو كولاج)، بدون أي كتابة تكشف الجواب، ومربّعة ومتوسّطة
let MIC = null;
const micSet = () => (MIC = MIC || fetch("data/para2/mic.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
const MIMG = (f) => `data/para2/mic/${f}`;
async function pool() {
  const M = await micSet();
  return K.IDS.flatMap((i) => (M[i] || []).map((x) => ({ ...x, i })));
}
// صور على مستوى الجنس (Schistosoma / Taenia / Hymenolepis spp.): الجواب الصحيح اسم الجنس
const nameOf = (x) => (x.gen ? `${K.P(x.i).n.split(" ")[0]} spp.` : K.P(x.i).n);
const genNote = (x) => (!x.gen ? "" : x.i.startsWith("h") ? "الـ mature segment مال H. nana و H. diminuta نفس الشكل (wider than long، 3 globose testes) — الفرق بالحجم بس، فـ Hymenolepis spp. يكفي." : x.i.startsWith("s") ? (x.k === "egg" ? "شوف الشوكة: terminal = S. haematobium · lateral = S. mansoni · knob صغير = S. japonicum." : "البالغات والسركاريا ما تتميّز على مستوى النوع — يكفي Schistosoma spp.") : "بيضة T. saginata و T. solium ما تتميّز — اكتب Taenia spp. egg.");
// المرحلة من نص الجواب نفسه (مثل ورقة الامتحان: «Egg of Genus species»)
function stageOf(t) {
  t = ` ${String(t || "").toLowerCase()} `;
  if (/copula|male\s*(&|and)\s*female/.test(t)) return "adult";
  if (/female/.test(t)) return "female";
  if (/\bmale\b/.test(t)) return "male";
  if (/gravid/.test(t)) return "gravid";
  if (/mature|segment|proglottid/.test(t)) return "mature";
  if (/scole[xc]|\bhead\b/.test(t)) return "scolex";
  if (/cercari/.test(t)) return "cercaria";
  if (/\bsand\b|protoscol/.test(t)) return "sand";
  if (/cysticerc(us|ous|i)\b|\bcyst\b|hydatid/.test(t)) return "cyst";
  if (/\beggs?\b|\bova\b|\bovum\b|capsule|packet/.test(t)) return "egg";
  if (/adult|worm|whole/.test(t)) return "adult";
  return "";
}
// الاسم: نفس فاحص الامتحان + أسماء الأطوار اليرقية اللي هي بحد ذاتها تشخيص
function nameOk(x, p, ans) {
  const t = String(ans || "").toLowerCase();
  if (x.k === "cyst" && x.i === "tso" && /cysticerc\w*\s+cell?ulos/.test(t)) return { ok: true, caps: "" };
  if (x.k === "cyst" && x.i === "tsa" && /cysticerc\w*\s+bovis/.test(t)) return { ok: true, caps: "" };
  if (x.i === "eg" && (x.k === "cyst" || x.k === "sand") && /hydatid/.test(t)) return { ok: true, caps: "" };
  return K.checkA(ans, p.n, p.gen || x.gen);
}
// أصوات المختبر (تتولّد بالتلفون): جرس المحطة، نقرة برج العدسات، تكّات آخر 10 ثواني — تتبع إعداد «المؤثرات»
let FXON = null;
async function sfx(kind) {
  try {
    if (FXON === null) FXON = await import("./ambient.js").then((m) => m.settings().fx !== false).catch(() => true);
    if (!FXON) return;
    const SND = await import("./soundscape.js"), c = SND.audio(), t = c.currentTime + 0.01, out = c.createGain(); out.gain.value = 0.8; out.connect(c.destination);
    if (kind === "bell" || kind === "bell2") {
      const ring = (t0) => [[880, 0.2, 1.9], [1318.5, 0.1, 1.4], [2093, 0.045, 0.9], [2794, 0.025, 0.5]].forEach(([hz, v, dur]) => { const o = c.createOscillator(), g = c.createGain(); o.type = "sine"; o.frequency.value = hz; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.connect(g).connect(out); o.start(t0); o.stop(t0 + dur + 0.05); });
      ring(t); if (kind === "bell2") ring(t + 0.34);
      return;
    }
    const len = Math.floor(c.sampleRate * 0.03), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 6);
    const hit = (t0, hz, v) => { const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = buf; f.type = "bandpass"; f.frequency.value = hz; f.Q.value = 2.2; g.gain.value = v; n.connect(f).connect(g).connect(out); n.start(t0); };
    if (kind === "click") { hit(t, 2400, 0.9); hit(t + 0.05, 1700, 0.55); } else if (kind === "tick") hit(t, 3600, 0.16); else hit(t, 1150, 0.45);
  } catch {}
}
const buzz = (ms) => { if (navigator.vibrate) try { navigator.vibrate(ms); } catch {} };

async function micSetup() {
  head("🔬 المايكروسكوب الحي");
  const P = await pool(), d = ld(), miss = P.filter((x) => d.mic[x.f] === 0);
  let M = d.mode === "train" ? "train" : "exam", N = d.n === 10 ? 10 : 5, T = d.t != null ? d.t : 90;
  if (M === "exam" && !T) T = 90;
  const b = body(`<div class="sl-intro">
    <div class="sl-scope-ico"></div>
    <h2>محطة امتحان… بس بتلفونك</h2>
    <p>مايكروسكوب حقيقي: <b dir="ltr">Coarse</b> و <b dir="ltr">Fine focus</b>، عدسات <b dir="ltr">4x · 10x · 40x</b>، ضوء و <b dir="ltr">iris</b>، وتحرّك السلايد بإيدك. العيّنة إلها <b>عمق</b> — كل طبقة تتوضح بفوكس، مثل المختبر.</p>
    <div class="sl-modes" id="sl-md">
      <button data-m="exam" class="${M === "exam" ? "on" : ""}"><b>🎓 امتحان حقيقي</b><small>جرس ووقت، بدون رجوع، والدرجة بالأخير</small></button>
      <button data-m="train" class="${M === "train" ? "on" : ""}"><b>🧪 تدريب</b><small>تضبط السلايد بنفسك + تصحيح بعد كل محطة</small></button>
    </div>
    <div class="sl-opts"><span>عدد المحطات</span><div class="sl-seg" id="sl-n">${[5, 10].map((n) => `<button data-n="${n}" class="${n === N ? "on" : ""}">${n}</button>`).join("")}</div></div>
    <div class="sl-opts"><span>وقت المحطة</span><div class="sl-seg" id="sl-tm">${[[60, "1 د"], [90, "1.5 د"], [0, "بدون"]].map(([v, t]) => `<button data-v="${v}" class="${v === T ? "on" : ""}" ${v === 0 && M === "exam" ? "disabled" : ""}>${t}</button>`).join("")}</div></div>
    <button class="sl-cta" id="sl-go">▶ ابدأ المحطات</button>
    ${miss.length ? `<button class="sl-btn" id="sl-miss">🔁 بس السلايدات اللي غلطت بيها (${miss.length})</button>` : ""}
    <p class="sl-mini">${P.length} سلايد حقيقي من المختبر والملف الشامل · Genus بحرف Capital والـ species small (قاعدة الفرع)</p></div>`);
  const seg = (sel, attr, set) => $$(`${sel} button`, b).forEach((x) => (x.onclick = () => { if (x.disabled) return; set(x.dataset[attr]); $$(`${sel} button`, b).forEach((y) => y.classList.toggle("on", y === x)); }));
  seg("#sl-n", "n", (v) => (N = +v));
  seg("#sl-tm", "v", (v) => (T = +v));
  $$("#sl-md button", b).forEach((x) => (x.onclick = () => {
    M = x.dataset.m; $$("#sl-md button", b).forEach((y) => y.classList.toggle("on", y === x));
    const none = $('#sl-tm [data-v="0"]', b); none.disabled = M === "exam";
    if (M === "exam" && !T) { T = 90; $$("#sl-tm button", b).forEach((y) => y.classList.toggle("on", y.dataset.v === "90")); }
  }));
  // محطات متنوعة: طفيلي مختلف بكل محطة قدر الإمكان (مثل الامتحان)
  const build = (src) => { const by = {}; shuffle(src).forEach((x) => (by[x.i] = by[x.i] || []).push(x)); const ids = shuffle(Object.keys(by)); const out = []; let r = 0; while (out.length < N && r < 20) { ids.forEach((i) => { if (out.length < N && by[i][r]) out.push(by[i][r]); }); r++; } return out; };
  const go = (L) => { const dd = ld(); dd.mode = M; dd.n = N; dd.t = T; sv(dd); micStart(L, T, M); };
  $("#sl-go", b).onclick = () => go(build(P));
  const m = $("#sl-miss", b); if (m) m.onclick = () => go(shuffle(miss).slice(0, N));
}
function micStart(L, T, M) {
  const S = { L, T, M, res: [], at: Date.now() };
  EXAM = M === "exam" ? S : null;
  import("./scope3d.js").then((m) => L[0] && m.prefetch(MIMG(L[0].f))).catch(() => {});
  micRun(S);
}

// دخول المحطة: رقمها + السلايد ينحط على المنصة (3D) + الجرس — وبعدين تحط عينك بالعدسة
function intro(S, k, x) {
  return new Promise((res) => {
    if (!R || matchMedia("(prefers-reduced-motion: reduce)").matches) { if (S.M === "exam") sfx("bell"); return res(); }
    const exam = S.M === "exam", o = document.createElement("div"); o.className = "mxs";
    o.innerHTML = `<div class="mxs-h"><small>STATION</small><b>${k + 1}</b><em>/ ${S.L.length}</em></div>
      <div class="mxs-sc"><div class="mxs-st"><i class="mxs-lt"></i><i class="mxs-cl a"></i><i class="mxs-cl b"></i>
        <div class="mxs-sl"><span class="mxs-cv" style="background-image:url('${MIMG(x.f)}')"></span><span class="mxs-lb">?</span></div></div></div>
      <p class="mxs-tip">${exam ? "🔔 الوقت يبدي من تشوف العيّنة" : "حط عينك بالعدسة…"}</p>`;
    R.appendChild(o); if (exam) sfx("bell");
    let done = false; const fin = () => { if (done) return; done = true; o.classList.add("go"); setTimeout(() => { o.remove(); res(); }, 380); };
    o.onclick = fin; setTimeout(fin, exam ? 1500 : 1150);
  });
}

// نسخة بسيطة إذا التلفون ما يدعم WebGL (نفس الأزرار، بدون العمق)
function cssScope(host, src, init) {
  const el = document.createElement("div"); el.className = "sl-slide"; el.style.backgroundImage = `url('${src}')`; host.appendChild(el);
  const Z = [1, 1.9, 3.2], KB = [6, 13, 26], best = 0.21, st = { f: best, l: 0.62, a: 0.75, o: 0, px: 0, py: 0, ...init };
  const paint = () => { const w = host.clientWidth || 300, bl = Math.min(9, Math.abs(st.f - best) * KB[st.o]); el.style.filter = `blur(${bl.toFixed(2)}px) brightness(${(0.35 + st.l * 0.95).toFixed(2)})`; el.style.transform = `translate(${(-st.px * w * Z[st.o]).toFixed(1)}px,${(st.py * w * Z[st.o]).toFixed(1)}px) scale(${Z[st.o]})`; };
  const api = { st, best, set(p) { Object.assign(st, p); paint(); }, pan(dx, dy) { const k = 1 / ((host.clientWidth || 300) * Z[st.o]); st.px -= dx * k; st.py += dy * k; paint(); }, fling() {}, objective(o, done) { st.o = o; paint(); if (done) done(); }, blurPx() { return Math.abs(st.f - best) * KB[st.o]; }, sharp() { return api.blurPx() < 0.9; }, redraw: paint, dispose() {} };
  paint(); return api;
}

async function micRun(S) {
  const k = S.res.length; if (k >= S.L.length) return micEnd(S);
  const x = S.L[k], p = K.P(x.i), br = pick(K.HUB.branches), exam = S.M === "exam", T = S.T, last = k + 1 >= S.L.length;
  const SM = await import("./scope3d.js").catch(() => null);
  if (!R) return;
  if (SC) { SC.dispose(); SC = null; }
  head(exam ? "🎓 امتحان المايكروسكوب" : "🔬 المايكروسكوب الحي", `<span dir="ltr">Station ${k + 1}/${S.L.length}</span>`);
  if (SM && S.L[k + 1]) SM.prefetch(MIMG(S.L[k + 1].f));
  // الامتحان: الأستاذ ضابط السلايد (قريب من الفوكس، العيّنة بنص الحقل، البيوض على 10x). التدريب: تضبطه انت من الصفر
  const small = ["egg", "sand", "cercaria"].includes(x.k);
  const init = exam ? { o: small ? 1 : 0, l: 0.62, a: 0.72, px: 0, py: 0 } : { o: 0, l: 0.3, a: 0.9, px: (Math.random() - 0.5) * 0.36, py: (Math.random() - 0.5) * 0.36 };
  const b = body(`<div class="sl-mic v2 ${exam ? "exam" : ""}">
    <div class="sc-eye" id="sc-eye"><i class="sc-ptr"></i><i class="sc-cup"></i></div>
    ${exam ? "" : `<p class="sc-tip" id="sc-tip"></p>`}
    ${T ? `<div class="sl-time"><i id="sl-tb"></i><span id="sl-tt"></span></div>` : ""}
    <div class="sc-pan">
      <div class="sc-obj" id="sc-obj">${["4x", "10x", "40x"].map((t, n) => `<button data-o="${n}" class="o${n} ${n === init.o ? "on" : ""}" aria-label="عدسة ${t}"><i></i><b dir="ltr">${t}</b></button>`).join("")}<button class="sc-c" id="sc-c" aria-label="رجّع السلايد لنص الحقل">⌖</button></div>
      <div class="sc-row">
        <div class="sc-whl" id="sc-co" role="slider" aria-label="Coarse focus"><div class="sc-cyl"></div><span dir="ltr">COARSE</span></div>
        <div class="sc-whl" id="sc-fi" role="slider" aria-label="Fine focus"><div class="sc-cyl fine"></div><span dir="ltr">FINE</span></div>
      </div>
      <div class="sc-row">
        <div class="sc-whl" id="sc-li" role="slider" aria-label="الضوء"><div class="sc-cyl lt"></div><span>💡 LIGHT</span></div>
        <label class="sc-ir"><span dir="ltr">IRIS</span><input type="range" id="sc-ir" min="10" max="100" value="${Math.round(init.a * 100)}"></label>
        <div class="sl-joy sc-joy" id="sl-joy" aria-label="حرّك السلايد"><b></b><i class="n"></i><i class="e"></i><i class="s"></i><i class="w"></i></div>
      </div>
    </div>
    <div class="sc-sheet">
      <div class="sc-sh"><b dir="ltr">Station ${k + 1}</b><span>${exam ? "ورقة الجواب" : "جاوب مثل المحطة"}</span></div>
      <label class="sc-q" dir="ltr" for="sl-a">Q A — Identify:</label>
      <input id="sl-a" class="pen" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="e.g. Egg of Genus species">
      ${exam ? "" : `<div class="sl-stg" id="sl-stg">${shuffle([...new Set([x.k, ...shuffle(ID_K.filter((y) => y !== x.k)).slice(0, 3)])]).map((y) => `<button data-k="${y}" dir="ltr">${esc(STG[y])}</button>`).join("")}</div>`}
      <label class="sc-q" dir="ltr" for="sl-qb">Q B — ${esc(br[1])}?</label>
      <textarea id="sl-qb" class="pen" rows="2" dir="auto" placeholder="${exam ? "" : "اختياري…"}"></textarea>
    </div>
    <button class="sl-cta" id="sl-ok">${exam ? (last ? "سلّم الورقة ←" : "سلّم وانتقل للمحطة الجاية ←") : "✓ سلّم المحطة"}</button>
    ${exam ? `<p class="sl-mini">مثل القاعة: ما تكدر ترجع لمحطة سابقة، ومن يخلص الوقت يدك الجرس وينقلك لحاله.</p>` : ""}
  </div>`);
  const eye = $("#sc-eye", b), tip = $("#sc-tip", b);
  // السلايد ينحط ويا مشهد الدخول، والمايكروسكوب يتحضّر بنفس الوقت
  const [sc] = await Promise.all([
    (SM ? SM.mountScope(eye, MIMG(x.f), init).catch((e) => (console.warn(e), null)) : Promise.resolve(null)).then((s) => s || (eye.isConnected ? cssScope(eye, MIMG(x.f), init) : null)),
    intro(S, k, x)
  ]);
  if (!sc || !eye.isConnected || !R) { if (sc) sc.dispose(); return; }
  SC = sc; eye.classList.add("in");
  // الأستاذ يحط أكثف شي بالعيّنة تحت المؤشر (بالـ 10x)؛ بالتدريب السلايد مزحوح وانت تلكاه
  const tg = sc.tgt || { px: 0, py: 0 }, at = init.o ? tg : { px: 0, py: 0 };
  if (!exam) sc.set({ f: sc.best + (Math.random() < 0.5 ? -1 : 1) * (0.55 + Math.random() * 0.35), px: at.px + init.px, py: at.py + init.py });
  else sc.set({ f: sc.best + (Math.random() - 0.5) * 0.06, px: at.px, py: at.py });
  if (exam) import("./soundscape.js").then((m) => m.duck(0.12, (T || 90) + 6)).catch(() => {});
  const upd = () => {
    eye.classList.toggle("sharp", !exam && sc.sharp());
    if (!tip) return;
    const bp = sc.blurPx(), l = sc.st.l;
    const [t, ok] = l < 0.34 ? ["💡 الضوء واطي — زيده من LIGHT", 0] : l > 0.9 ? ["الضوء كلش عالي — يغسل العيّنة الشفافة، نزّله شوية", 0] : bp > 5 ? ["دوّر الـ COARSE لحد ما تبين العيّنة", 0] : bp > 0.9 ? ["قرّبت — كمّل بالـ FINE", 0] : ["✓ واضح — دوّر الـ FINE شوية فوك وجوّا حتى تشوف الطبقات", 1];
    tip.textContent = t; tip.classList.toggle("ok", !!ok);
  };
  upd();
  // عجلات المايكروسكوب (تسحبها يمين/يسار): الـ coarse سريع، الـ fine بطيء ودقيق، والضوء
  const wheel = (el, onD, tickEvery) => { const cyl = el.firstElementChild; let lx = null, rot = 0, acc = 0;
    el.onpointerdown = (e) => { lx = e.clientX; el.setPointerCapture(e.pointerId); el.classList.add("on"); };
    el.onpointermove = (e) => { if (lx == null) return; const dx = e.clientX - lx; lx = e.clientX; rot += dx; cyl.style.backgroundPosition = `0 0,${rot.toFixed(1)}px 0`; onD(dx); upd(); if (tickEvery) { acc += Math.abs(dx); if (acc > tickEvery) { acc = 0; sfx("tick"); buzz(2); } } };
    el.onpointerup = el.onpointercancel = () => { lx = null; el.classList.remove("on"); };
  };
  wheel($("#sc-co", b), (dx) => sc.set({ f: sc.st.f + dx * 0.0085 }), 16);
  wheel($("#sc-fi", b), (dx) => sc.set({ f: sc.st.f + dx * 0.0009 }));
  wheel($("#sc-li", b), (dx) => sc.set({ l: Math.max(0.05, Math.min(1, sc.st.l + dx * 0.0035)) }));
  $("#sc-ir", b).oninput = (e) => { sc.set({ a: +e.target.value / 100 }); upd(); };
  eye.addEventListener("wheel", (e) => { e.preventDefault(); sc.set({ f: sc.st.f - e.deltaY * 0.0004 }); upd(); }, { passive: false });
  // العدسات: البرج يدور (نقرة + الحقل يعتم لحظة)
  $$("#sc-obj [data-o]", b).forEach((y) => (y.onclick = () => { const o = +y.dataset.o; if (o === sc.st.o) return; sfx("click"); buzz(10); sc.objective(o, upd); $$("#sc-obj [data-o]", b).forEach((q) => q.classList.toggle("on", q === y)); }));
  $("#sc-c", b).onclick = () => { const t = sc.st.o && sc.tgt ? sc.tgt : { px: 0, py: 0 }; sc.set({ px: t.px, py: t.py }); upd(); };
  // سحب الصورة نفسها (ويكمل يتزحلق شوية من تترك)
  let drag = null;
  eye.onpointerdown = (e) => { drag = { x: e.clientX, y: e.clientY, t: performance.now(), vx: 0, vy: 0 }; eye.setPointerCapture(e.pointerId); eye.classList.add("grab"); };
  eye.onpointermove = (e) => { if (!drag) return; const now = performance.now(), dx = e.clientX - drag.x, dy = e.clientY - drag.y, dt = Math.max(8, now - drag.t); drag.vx = dx / dt * 16; drag.vy = dy / dt * 16; drag.x = e.clientX; drag.y = e.clientY; drag.t = now; sc.pan(dx, dy); };
  eye.onpointerup = eye.onpointercancel = () => { if (drag && performance.now() - drag.t < 60) sc.fling(drag.vx, drag.vy); drag = null; eye.classList.remove("grab"); };
  // المنصة الميكانيكية: الصورة تمشي عكس العصا (مثل المايكروسكوب الحقيقي، العدسات تقلب الصورة)
  const joy = $("#sl-joy", b), knob = joy.firstElementChild; let jv = null, raf = 0;
  const loop = () => { if (!jv || !SC) return; sc.pan(-jv.x * 0.09, -jv.y * 0.09); raf = requestAnimationFrame(loop); };
  const jset = (e) => { const r = joy.getBoundingClientRect(), RR = r.width / 2 - 16; let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const dd = Math.hypot(dx, dy); if (dd > RR) { dx *= RR / dd; dy *= RR / dd; } jv = { x: dx, y: dy }; knob.style.transform = `translate(${dx}px,${dy}px)`; };
  joy.onpointerdown = (e) => { joy.setPointerCapture(e.pointerId); jset(e); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); buzz(6); };
  joy.onpointermove = (e) => { if (jv) jset(e); };
  joy.onpointerup = joy.onpointercancel = () => { jv = null; cancelAnimationFrame(raf); knob.style.transform = ""; };
  // إمالة التلفون = عينك تتحرك على العدسة: ظل هلالي من جهة، والغبار يتحرك غير العيّنة (عمق)
  const dz = (v, z) => (Math.abs(v) < z ? 0 : v - Math.sign(v) * z);
  const tilt = (e) => { if (!eye.isConnected) return removeEventListener("deviceorientation", tilt); if (e.gamma == null) return; sc.set({ ex: Math.max(-1, Math.min(1, dz(e.gamma, 14) / 26)), ey: Math.max(-1, Math.min(1, -dz(e.beta - 50, 18) / 26)) }); };
  addEventListener("deviceorientation", tilt);
  let stg = null; $$("#sl-stg button", b).forEach((y) => (y.onclick = () => { stg = y.dataset.k; $$("#sl-stg button", b).forEach((q) => q.classList.toggle("on", q === y)); }));
  // الوقت: آخر 10 ثواني تكّات، وبالصفر الجرس ينقلك
  clearInterval(TM); const t0 = Date.now(); let lastSec = -1, sent = false;
  const submit = (late = false) => {
    if (sent) return; sent = true; clearInterval(TM);
    const ans = $("#sl-a", b).value.trim(), chk = nameOk(x, p, ans), kk = stg || stageOf(ans), stOk = kk === x.k;
    const r = { x, ans, ok: chk.ok, caps: chk.caps, stOk, stg: kk, br, qb: $("#sl-qb", b).value.trim(), late, secs: Math.round((Date.now() - t0) / 1000), foc: SC ? SC.sharp() : null, g: null };
    const d = ld(); d.mic[x.f] = chk.ok && stOk ? 1 : 0; sv(d);
    removeEventListener("deviceorientation", tilt);
    S.res.push(r);
    if (exam) micRun(S); else micReveal(S);
  };
  if (T) TM = setInterval(() => {
    const left = Math.max(0, T - (Date.now() - t0) / 1000), tb = $("#sl-tb", b); if (!tb) return clearInterval(TM);
    tb.style.width = `${(left / T) * 100}%`; $("#sl-tt", b).textContent = `${Math.ceil(left)} ث`; tb.parentElement.classList.toggle("hot", left < 15);
    const sec = Math.ceil(left); if (exam && sec <= 10 && sec > 0 && sec !== lastSec) { lastSec = sec; sfx("tock"); }
    if (left <= 0) { clearInterval(TM); sfx("bell2"); buzz([60, 80, 60]); const f = document.createElement("div"); f.className = "mxs-up"; f.innerHTML = "<b>⏰</b><span>الوقت!</span>"; R && R.appendChild(f); setTimeout(() => f.remove(), 900); setTimeout(() => submit(true), exam ? 650 : 300); }
  }, 250);
  $("#sl-ok", b).onclick = () => submit(false);
  $("#sl-a", b).onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); $("#sl-qb", b).focus(); } };
}
// التدريب: تصحيح المحطة مباشرة
function micReveal(S) {
  const r = S.res[S.res.length - 1], p = K.P(r.x.i), sp = p.sp.find((s) => s.k === r.x.k) || {};
  if (SC) { SC.dispose(); SC = null; }
  const b = body(`<div class="sl-mic">
    <div class="sl-eye sharp done"><div class="sl-slide" style="background-image:url('${MIMG(r.x.f)}')"></div><i class="sl-vig"></i></div>
    <div class="sl-rev ${r.ok && r.stOk ? "ok" : "no"}">
      <h3>${r.ok && r.stOk ? "✓ صح" : r.ok ? "½ الطفيلي صح — المرحلة غلط أو ناقصة" : "✗ غلط"}</h3>
      <p class="sl-ans">${sci(nameOf(r.x))} — <b dir="ltr">${esc(K.kName(r.x.i, r.x.k))}</b></p>${genNote(r.x) ? `<p class="sl-mine">ℹ️ ${esc(genNote(r.x))}</p>` : ""}
      ${r.ans ? `<p class="sl-mine">جوابك: <span dir="ltr">${esc(r.ans)}</span>${r.stg && r.stg !== r.x.k ? ` <small>(فهمته: ${esc(STG[r.stg] || r.stg)})</small>` : ""}</p>` : ""}
      ${r.caps ? `<p class="sl-warn">⚠️ ${esc(r.caps)}</p>` : ""}
      ${r.foc === false ? `<p class="sl-warn">🎯 ما ضبطت الفوكس على العيّنة — بالامتحان هاي أول خطوة.</p>` : ""}
      ${!r.x.gen && sp.d ? `<p class="sl-key">🔑 <span dir="ltr">${esc(sp.d)}</span></p>` : ""}
      <details class="sl-qbm" open><summary dir="ltr">Q B — ${esc(r.br[1])}</summary><p dir="ltr">${esc(p.f[r.br[0]] || "").replace(/\n/g, "<br>")}</p>
        <div class="sl-sg"><span>قيّم جوابك:</span><button data-g="1">✓ صح</button><button data-g="0.5">½</button><button data-g="0">✗</button></div></details>
      <button class="sl-cta" id="sl-nx">${S.res.length >= S.L.length ? "النتيجة ←" : "المحطة الجاية ←"}</button>
    </div></div>`);
  $$("[data-g]", b).forEach((y) => (y.onclick = () => { r.g = +y.dataset.g; $$("[data-g]", b).forEach((q) => q.classList.toggle("on", q === y)); }));
  $("#sl-nx", b).onclick = () => micRun(S);
}
// النتيجة: بالامتحان «ورقة مصححة» — كل محطة: جوابك بالقلم الأزرق، الصحيح، والميزة. والـ Q B تصححه انت أو المساعد
function micEnd(S) {
  EXAM = null; clearInterval(TM); if (SC) { SC.dispose(); SC = null; }
  const res = S.res, N = res.length, exam = S.M === "exam";
  const qa = () => res.reduce((a, r) => a + (r.ok ? (r.stOk ? 1 : 0.5) : 0), 0), qb = () => res.reduce((a, r) => a + (r.g || 0), 0);
  const d = ld(); (d.hist = d.hist || []).push({ at: Date.now(), qa: qa(), qb: qb(), n: N, m: S.M }); d.hist = d.hist.slice(-20); sv(d);
  const saveHist = () => { const dd = ld(); const h = (dd.hist || [])[dd.hist.length - 1]; if (h) { h.qb = qb(); sv(dd); } };
  head(exam ? "🎓 ورقة الامتحان" : "🔬 النتيجة");
  const mark = (r) => (r.ok && r.stOk ? "1" : r.ok ? "½" : "0");
  const b = body(`<div class="sl-end">
    <div class="sc-paper"><div class="sc-ph"><b dir="ltr">Parasitology — Practical</b><span>${exam ? "امتحان المايكروسكوب" : "تدريب المايكروسكوب"} · ${N} محطات</span></div>
      <div class="sl-score"><b id="sc-pct">—</b><small id="sc-sub"></small></div></div>
    ${exam ? `<div class="sc-aig" id="sc-aig" hidden><button class="sl-btn" id="sc-ai">🤖 خلي المساعد يصحح الـ Q B</button><small>يقارن جوابك بالملزمة ويحط درجة لكل محطة (طلب واحد من طاقتك)</small></div>` : ""}
    <div class="sc-res">${res.map((r, n) => { const p = K.P(r.x.i), sp = p.sp.find((s) => s.k === r.x.k) || {}; return `<div class="sc-rc ${r.ok && r.stOk ? "ok" : r.ok ? "mid" : "no"}" data-n="${n}">
      <div class="h"><img src="${MIMG(r.x.f)}" alt="" loading="lazy"><div><small dir="ltr">Station ${n + 1}${r.late ? " · ⏰" : ""}</small>${sci(nameOf(r.x))}<em dir="ltr">${esc(K.kName(r.x.i, r.x.k))}</em></div><i class="m">${mark(r)}</i></div>
      <p class="a" dir="ltr"><span>Q A:</span> <u>${r.ans ? esc(r.ans) : "—"}</u></p>
      ${r.caps ? `<p class="w">⚠️ ${esc(r.caps)}</p>` : ""}${genNote(r.x) ? `<p class="w">ℹ️ ${esc(genNote(r.x))}</p>` : ""}
      ${!r.x.gen && sp.d ? `<p class="k" dir="ltr">🔑 ${esc(sp.d)}</p>` : ""}
      ${exam ? `<details class="qb"><summary dir="ltr">Q B — ${esc(r.br[1])}? <b class="scg" id="gq-${n}">${r.g == null ? "" : r.g}</b></summary>
        <p class="a" dir="auto"><span>جوابك:</span> <u>${r.qb ? esc(r.qb) : "—"}</u></p>
        <p class="k" dir="ltr">${esc(p.f[r.br[0]] || "").replace(/\n/g, "<br>")}</p><p class="ain" id="ain-${n}"></p>
        <div class="sl-sg"><span>درجتك:</span><button data-g="1" data-r="${n}">✓</button><button data-g="0.5" data-r="${n}">½</button><button data-g="0" data-r="${n}">✗</button></div></details>` : ""}
    </div>`; }).join("")}</div>
    <button class="sl-cta" id="sl-again">🔁 جولة ثانية</button><button class="sl-btn" id="sl-out">رجوع</button></div>`);
  const tot = () => {
    const a = qa(), q = qb(), graded = res.filter((r) => r.g != null).length;
    $("#sc-pct", b).textContent = `${Math.round(((a + q) / (2 * N)) * 100)}%`;
    $("#sc-sub", b).textContent = `Identify ${a}/${N} · Q B ${q}/${N}${exam && graded < N ? ` (صحّحت ${graded}/${N})` : ""}`;
  };
  const setG = (n, g, note) => { const r = res[n]; r.g = g; const q = $(`#gq-${n}`, b); if (q) q.textContent = g; $$(`[data-r="${n}"]`, b).forEach((y) => y.classList.toggle("on", +y.dataset.g === g)); if (note) { const e = $(`#ain-${n}`, b); if (e) e.textContent = `🤖 ${note}`; } tot(); saveHist(); };
  $$("[data-r]", b).forEach((y) => (y.onclick = () => setG(+y.dataset.r, +y.dataset.g)));
  tot();
  if (exam) import("./ai.js").then(async (ai) => {
    if (!(await ai.aiReady().catch(() => false)) || !res.some((r) => r.qb)) return;
    const box = $("#sc-aig", b); if (!box) return; box.hidden = false;
    $("#sc-ai", b).onclick = async () => {
      const btn = $("#sc-ai", b);
      try { ai.useQuota(); } catch (e) { return toast(e.message === "daily" ? "خلصت طاقة المساعد لليوم" : "المساعد مطفّى هسه", "err"); }
      btn.disabled = true; btn.textContent = "يصحح…";
      try {
        const items = res.map((r, n) => ({ n: n + 1, parasite: K.P(r.x.i).n, question: r.br[1], model: String(K.P(r.x.i).f[r.br[0]] || "").slice(0, 700), student: r.qb || "" }));
        const out = await ai.geminiRaw([{ role: "user", parts: [{ text: `You are a fair parasitology practical examiner (Iraqi medical college). For each station, grade the student's answer to Q B against the model answer from the course handout. s = 1 (correct and enough for full mark), 0.5 (partly correct / incomplete), 0 (wrong or empty). Minor spelling mistakes are fine. note = what was missing or wrong, in Iraqi Arabic, max 14 words (keep English medical terms).\nJSON only: {"g":[{"n":1,"s":1,"note":"..."}]}\n\n${JSON.stringify(items)}` }] }], "Reply with JSON only.", { json: true, max: 1800 });
        const j = JSON.parse(String(out).replace(/^```json|```$/g, "").trim());
        (j.g || []).forEach((x) => { const n = (+x.n || 0) - 1; if (res[n] && [0, 0.5, 1].includes(+x.s)) setG(n, +x.s, String(x.note || "").slice(0, 120)); });
        $$(".sc-rc details.qb", b).forEach((e) => (e.open = true));
        btn.textContent = "✓ صحّح — تكدر تعدّل أي درجة";
      } catch (e) { console.error(e); btn.disabled = false; btn.textContent = "🤖 خلي المساعد يصحح الـ Q B"; toast("ما ضبط التصحيح — جرّب مرة ثانية", "err"); }
    };
  }).catch(() => {});
  $("#sl-again", b).onclick = () => micSetup(); $("#sl-out", b).onclick = () => close(true);
}

/* ====================== 🧬 ركّب دورة الحياة ====================== */
// يقسّم «A → B (x → y) → C» على المستوى الأعلى بس (مو داخل الأقواس)
function chain(s) {
  const out = []; let cur = "", dep = 0;
  for (const ch of s.split("\n")[0]) { if (ch === "(") dep++; if (ch === ")") dep--; if (ch === "→" && !dep) { out.push(cur.trim()); cur = ""; } else cur += ch; }
  if (cur.trim()) out.push(cur.trim());
  return out.map((t) => ({ n: t.replace(/\s*\(.*$/, "").trim(), h: (t.match(/\((.*)\)/) || [, ""])[1] }));
}
const INF = { cs: "Metacercaria", fb: "Metacercaria", hh: "Metacercaria", pw: "Metacercaria", sh: "Cercaria", sm: "Cercaria", sj: "Cercaria", tsa: "Cysticercus bovis", tso: "Cysticercus cellulosae", hn: "Egg", hd: "Cysticercoid", dc: "Cysticercoid", dl: "Plerocercoid / sparganum", eg: "Egg" };
const DXS = { eg: "Hydatid cyst" };
function cycSetup() {
  head("🧬 ركّب دورة الحياة");
  const d = ld();
  const b = body(`<div class="sl-intro"><h2>ركّب الدورة بإيدك</h2><p>المراحل مخلوطة: اضغطها <b>بالترتيب</b> من البيضة للبالغة. بعدها حدد الـ <b dir="ltr">Infective stage</b> و الـ <b dir="ltr">Diagnostic stage</b> — فرعين من فروع الامتحان.</p>
    <div class="sl-grid">${K.IDS.map((i) => `<button data-ci="${i}" class="${d.cyc[i] === 1 ? "ok" : d.cyc[i] === 0 ? "no" : ""}">${sci(K.P(i).n)}<small dir="ltr">Lab ${K.labOf(i).n}</small></button>`).join("")}</div>
    <button class="sl-cta" id="sl-rand">🎲 طفيلي عشوائي</button></div>`);
  $$("[data-ci]", b).forEach((x) => (x.onclick = () => cycRun(x.dataset.ci)));
  $("#sl-rand", b).onclick = () => cycRun(pick(K.IDS.filter((i) => ld().cyc[i] !== 1)) || pick(K.IDS));
}
function cycRun(i) {
  const C = chain(K.P(i).f.stg), order = C.map((c) => c.n), tiles = shuffle(order.map((n, k) => ({ n, k })));
  let got = [], err = 0, phase = 1, inf = null, dx = null;
  const draw = () => {
    head("🧬 " + K.P(i).n);
    const b = body(`<div class="sl-cyc">
      <p class="sl-qh">${phase === 1 ? `<b>1)</b> اضغط المراحل بالترتيب ← (${got.length}/${order.length})` : phase === 2 ? `<b>2)</b> وين الـ <b dir="ltr">Infective stage</b>؟` : phase === 3 ? `<b>3)</b> وين الـ <b dir="ltr">Diagnostic stage</b>؟` : "✓ خلصت"}</p>
      <div class="sl-chain">${got.map((k, n) => `<span class="sl-node ${inf === k ? "inf" : ""} ${dx === k ? "dx" : ""}" data-g="${k}" dir="ltr">${esc(order[k])}${phase === 4 && C[k].h ? `<small>${esc(C[k].h)}</small>` : ""}</span>${n < got.length - 1 ? "<i>→</i>" : ""}`).join("")}${phase === 1 && got.length < order.length ? `<span class="sl-node ghost">؟</span>` : ""}</div>
      ${phase === 1 ? `<div class="sl-tiles">${tiles.filter((t) => !got.includes(t.k)).map((t) => `<button data-t="${t.k}" dir="ltr">${esc(t.n)}</button>`).join("")}</div>` : ""}
      ${phase === 4 ? `<div class="sl-rev ${err ? "no" : "ok"}"><h3>${err ? `خلصتها ويا ${err} ${err === 1 ? "غلطة" : "غلطات"}` : "🔥 بدون ولا غلطة"}</h3>
        <p><b dir="ltr">Infective:</b> <span dir="ltr">${esc(K.P(i).f.inf.split("\n")[0])}</span></p>
        <p><b dir="ltr">Diagnostic:</b> <span dir="ltr">${esc((K.P(i).f.dx.split("\n")[0] || "").replace(/^Diagnostic stage[^:]*:\s*/i, ""))}</span></p>
        <details><summary>🗺️ وين تعيش كل مرحلة؟</summary><p dir="ltr">${esc(K.P(i).f.hab).replace(/\n/g, "<br>")}</p></details>
        <div class="sl-row"><button class="sl-cta" id="sl-next">طفيلي ثاني ←</button><button class="sl-btn" id="sl-list">القائمة</button></div></div>` : ""}
    </div>`);
    $$("[data-t]", b).forEach((x) => (x.onclick = () => {
      const k = +x.dataset.t;
      if (k === got.length || order[k] === order[got.length]) { got.push(order[k] === order[got.length] ? got.length : k); if (navigator.vibrate) try { navigator.vibrate(8); } catch {} if (got.length === order.length) phase = 2; draw(); }
      else { err++; x.classList.add("shake"); setTimeout(() => x.classList.remove("shake"), 420); toast(`مو هسة — شنو يجي بعد ${got.length ? order[got[got.length - 1]] : "البداية"}؟`); }
    }));
    $$("[data-g]", b).forEach((x) => (x.onclick = () => {
      const k = +x.dataset.g, nm = order[k];
      if (phase === 2) { if (nm.toLowerCase().startsWith(INF[i].toLowerCase().split(" ")[0])) { inf = k; phase = 3; draw(); } else { err++; x.classList.add("shake"); setTimeout(() => x.classList.remove("shake"), 420); } }
      else if (phase === 3) { const want = (DXS[i] || "Egg").toLowerCase(); if (nm.toLowerCase().startsWith(want.split(" ")[0])) { dx = k; phase = 4; const d = ld(); d.cyc[i] = err ? 0 : 1; sv(d); draw(); } else { err++; x.classList.add("shake"); setTimeout(() => x.classList.remove("shake"), 420); } }
    }));
    const nx = $("#sl-next", b); if (nx) nx.onclick = () => cycRun(pick(K.IDS.filter((y) => y !== i && ld().cyc[y] !== 1)) || pick(K.IDS));
    const li = $("#sl-list", b); if (li) li.onclick = cycSetup;
  };
  draw();
}

/* ====================== 👯 التوأم المخادع ====================== */
const TWINS = [
  { a: ["tsa", "scolex"], b: ["tso", "scolex"], q: "Scolex", key: "T. saginata: كبير، 4 suckers، بدون rostellum وبدون hooks (unarmed) — T. solium: صغير كروي ويا rostellum بصفين hooks (armed)." },
  { a: ["tsa", "gravid"], b: ["tso", "gravid"], q: "Gravid segment", key: "عدّ تفرعات الرحم: T. saginata أكثر من 12 فرع جانبي — T. solium أقل من 12 (7–12)." },
  { a: ["hn", "egg"], b: ["hd", "egg"], q: "Egg", key: "H. nana: الغشاء الداخلي بي polar thickenings تطلع منها POLAR FILAMENTS — H. diminuta: أكبر وبدون polar filaments." },
  { a: ["hn", "scolex"], b: ["hd", "scolex"], q: "Scolex", key: "H. nana: rostellum يطلع ويدخل ويا hooklets (armed) — H. diminuta: rostellum بدائي بدون hooks (unarmed)." },
  { a: ["cs", "adult"], b: ["fb", "adult"], q: "Adult fluke", key: "C. sinensis: نحيفة lanceolate ويا 2 branched testes بالخلف — F. buski: ضخمة لحمية، oral sucker أصغر من الـ ventral، testes متفرعة كلش بالـ 3/5 الخلفية." },
  { a: ["tsa", "mature"], b: ["dc", "mature"], q: "Mature segment", key: "Taenia: فتحة تناسلية وحدة جانبية + جهاز تناسلي واحد — Dipylidium: جهازين وفتحة تناسلية بكل جانب (double-pored)." }
];
async function twinRun(opt = {}, n = 0, score = 0, order = null) {
  const M = await micSet();
  const imgs = (i, k) => (M[i] || []).filter((x) => x.k === k);
  const T = (order = order || shuffle(TWINS.filter((t) => imgs(...t.a).length && imgs(...t.b).length)));
  if (n >= T.length) {
    head("👯 النتيجة");
    const b = body(`<div class="sl-end"><div class="sl-score"><b>${score}/${T.length}</b><small>ميّزت التوأم صح</small></div><p class="sl-mini">هذني أكثر سلايدات يتلخبط بيهن الطلبة بالمحطة. الميزة اللي تفرّق = نص الدرجة.</p>
      <button class="sl-cta" id="sl-again">🔁 مرة ثانية</button><button class="sl-btn" id="sl-out">رجوع</button></div>`);
    $("#sl-again", b).onclick = () => twinRun(opt); $("#sl-out", b).onclick = () => close(true); return;
  }
  const t = T[n], sides = shuffle([t.a, t.b]), ask = pick([t.a, t.b]), ia = pick(imgs(...sides[0])), ib = pick(imgs(...sides[1]));
  head("👯 التوأم المخادع", `<span dir="ltr">${n + 1}/${T.length}</span>`);
  const b = body(`<div class="sl-twin"><p class="sl-qh">${esc(t.q)}: وين ${sci(K.P(ask[0]).n)}؟</p>
    <div class="sl-pair">${[ia, ib].map((x, k) => `<button data-s="${k}"><img src="${MIMG(x.f)}" alt=""><span>${k ? "ب" : "أ"}</span></button>`).join("")}</div>
    <div id="sl-tr"></div></div>`);
  // علامة «جاوبت» لكل سؤال لحاله (قبل چانت على الصفحة المشتركة فتبقى من السؤال الأول وتقفل الثاني)
  let done = false;
  $$("[data-s]", b).forEach((x) => (x.onclick = () => {
    if (done) return; done = true;
    const k = +x.dataset.s, right = sides[k][0] === ask[0];
    $$("[data-s]", b).forEach((y, j) => { y.classList.add(sides[j][0] === ask[0] ? "ok" : "no"); y.querySelector("span").innerHTML = `<i dir="ltr">${esc(K.P(sides[j][0]).n)}</i>`; });
    const d = ld(); d.twin[t.a[0] + t.b[0] + t.q] = right ? 1 : 0; sv(d);
    $("#sl-tr", b).innerHTML = `<div class="sl-rev ${right ? "ok" : "no"}"><h3>${right ? "✓ صح" : "✗ هذا التوأم الثاني"}</h3><p class="sl-key">🔑 ${esc(t.key)}</p><button class="sl-cta" id="sl-nx">${n + 1 >= T.length ? "النتيجة ←" : "الجاي ←"}</button></div>`;
    $("#sl-nx", b).onclick = () => twinRun(opt, n + 1, score + (right ? 1 : 0), T);
  }));
}

/* ====================== ⏳ خطتي لحد الموعد ====================== */
// ضعف كل طفيلي: تذكّر الفروع (وضع الدراسة) + البطاقات + المايكروسكوب + الدورة + الأسئلة الـ18
function weakness(i, sd) {
  const hs = K.st(), d = ld(); let w = 0, n = 0;
  const add = (v, wt = 1) => { if (v == null) return; w += (1 - v) * wt; n += wt; };
  const rec = (sd.rec || {})[i]; if (rec) Object.values(rec).forEach((v) => add(v, 1));
  K.HUB.branches.forEach(([b]) => add(hs.fc[`${i}.${b}`], 1));
  Object.entries(hs.q18 || {}).forEach(([k, v]) => { if (k.startsWith(i + ".")) add(v, 0.5); });
  Object.entries(d.mic).forEach(([f, v]) => { if (f.startsWith(i + "-")) add(v, 2); });
  add(d.cyc[i], 1);
  const seen = n > 0;
  return { w: seen ? w / n : 0.75, seen, flag: !!(sd.flag || {})[i] };
}
async function planView(opt = {}) {
  head("⏳ خطتي لحد الموعد");
  const x = await K.mySlot().catch(() => null), at = x ? K.atOf(x, x.s) : 0;
  const sd = opt.sd || {};
  const W = K.IDS.map((i) => ({ i, ...weakness(i, sd) })).sort((a, b) => (b.flag - a.flag) || (b.w - a.w));
  const now = Date.now(), hrs = at ? (at - now) / 36e5 : null;
  // الجلسات: 25 دقيقة، ما نحط بين 1 بالليل و7 الصبح، وآخر شي قبل الامتحان بـ ~10 ساعات = مراجعة 30 دقيقة + نوم
  const slots = [];
  if (at && hrs > 0) {
    const lastRev = at - 10 * 36e5;
    let t = new Date(now + 10 * 6e4); t.setMinutes(t.getMinutes() < 30 ? 30 : 60, 0, 0);
    while (t.getTime() < lastRev && slots.length < 12) {
      const h = t.getHours();
      if (h >= 23 || h < 7) { t.setDate(t.getDate() + (h >= 23 ? 1 : 0)); t.setHours(7, 0, 0, 0); continue; }
      slots.push(new Date(t)); t = new Date(t.getTime() + 90 * 6e4);
    }
  }
  const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const when = (d) => `${d.toDateString() === new Date().toDateString() ? "اليوم" : DAYS[d.getDay()]} <bdi dir="ltr">${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")}${d.getHours() < 12 ? "ص" : "م"}</bdi>`;
  const sess = []; const q = W.slice();
  slots.forEach((s, n) => {
    const two = [q[(2 * n) % q.length], q[(2 * n + 1) % q.length]];
    const twin = TWINS.find((t) => two.some((y) => y.i === t.a[0] || y.i === t.b[0]));
    sess.push({ s, ids: two.map((y) => y.i), why: two.map((y) => (y.flag ? "⭐ معلّم للمراجعة" : !y.seen ? "ما تدربت عليه بعد" : y.w > 0.5 ? "ضعيف" : "تثبيت")), tool: n % 3 === 2 ? "mic" : twin && n % 3 === 1 ? "twin" : "read" });
  });
  const L = { read: "📖 قراءة + استذكار", mic: "🔬 محطات مايكروسكوب", twin: "👯 التوأم" };
  const b = body(`<div class="sl-plan">
    ${x ? `<div class="sl-count"><b>${hrs > 48 ? `${Math.floor(hrs / 24)} يوم` : hrs > 1 ? `${Math.floor(hrs)} ساعة` : "أقل من ساعة"}</b><small>لحد امتحانك · ${K.whenTxt(x)}</small></div>` : `<p class="sl-mini">ما گدرت أحدد موعدك (كروبك مو محدد بحسابك) — الخطة تحت مرتبة حسب ضعفك بس.</p>`}
    <h3>🎯 نقاط ضعفك الحقيقية</h3>
    <div class="sl-weak">${W.slice(0, 6).map((y) => `<button data-rd="${y.i}"><span dir="ltr">${esc(K.P(y.i).n)}</span><i style="--w:${Math.round(y.w * 100)}%"></i><small>${y.flag ? "⭐ " : ""}${y.seen ? `${Math.round((1 - y.w) * 100)}% إتقان` : "ما تدربت عليه"}</small></button>`).join("")}</div>
    ${sess.length ? `<h3>🗓️ جلساتك (25 دقيقة)</h3><div class="sl-sess">${sess.map((z, n) => `<button data-ss="${n}"><time>${when(z.s)}</time><div><b dir="ltr">${z.ids.map((i) => esc(K.P(i).n.replace(/^(\w)\w+/, "$1."))).join(" + ")}</b><small>${L[z.tool]} · ${esc(z.why.join(" / "))}</small></div><i>←</i></button>`).join("")}</div>` : ""}
    ${x && hrs > 0 ? `<div class="sl-night"><b>🌙 الليلة اللي قبل الامتحان — 30 دقيقة بس</b><small>البطاقات اللي ما عرفتها + جولة توأم + 5 محطات مايكروسكوب. وبعدها <b>نام</b> — النوم يثبّت الحفظ أكثر من سهر ساعتين.</small><div class="sl-row"><button class="sl-btn" id="sl-nmic">🔬 5 محطات</button><button class="sl-btn" id="sl-ntw">👯 التوأم</button></div></div>` : ""}
    <p class="sl-mini">الخطة تتحدث وحدها كل ما تتدرب — كل جلسة تبدي بالأضعف.</p></div>`);
  $$("[data-rd]", b).forEach((y) => (y.onclick = () => { close(true); opt.read && opt.read(y.dataset.rd); }));
  $$("[data-ss]", b).forEach((y) => (y.onclick = () => { const z = sess[+y.dataset.ss]; if (z.tool === "mic") micSetup(); else if (z.tool === "twin") twinRun(); else { close(true); opt.read && opt.read(z.ids[0]); } }));
  const nm = $("#sl-nmic", b); if (nm) nm.onclick = () => micSetup();
  const nt = $("#sl-ntw", b); if (nt) nt.onclick = () => twinRun();
}
