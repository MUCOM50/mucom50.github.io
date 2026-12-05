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
  if (!R) return; const r = R; R = null; clearInterval(TM); r.classList.remove("in"); setTimeout(() => r.remove(), 200);
  if (fromBtn && history.state && history.state.slab) { window.__navHandled = true; try { history.back(); } catch {} }
  if (onExit) onExit();
}
addEventListener("popstate", () => { if (R && !document.querySelector(".img-zoom")) { window.__navHandled = true; close(false); } });
const head = (t, s = "") => { $("#sl-t", R).textContent = t; $("#sl-s", R).innerHTML = s; };
const body = (h) => { const b = $("#sl-b", R); b.innerHTML = h; b.scrollTop = 0; return b; };

/* ====================== 🔬 المايكروسكوب الحي ====================== */
const ID_K = ["adult", "male", "female", "egg", "scolex", "mature", "gravid", "cyst", "sand", "cercaria"]; // مو بطاقات ولا دورات حياة (بيها الجواب مكتوب)
let TM = null;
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
// شرائح Schistosoma (بالغات/بيوض/سركاريا) وبيضة Taenia: الامتحان يقبل الجنس (ما تتميّز على مستوى النوع إلا بالشوكة)
const nameOf = (x) => (x.gen ? `${K.P(x.i).n.split(" ")[0]} spp.` : K.P(x.i).n);
const genNote = (x) => (!x.gen ? "" : x.i.startsWith("h") ? "الـ mature segment مال H. nana و H. diminuta نفس الشكل (wider than long، 3 globose testes) — الفرق بالحجم بس، فـ Hymenolepis spp. يكفي." : x.i.startsWith("s") ? (x.k === "egg" ? "شوف الشوكة: terminal = S. haematobium · lateral = S. mansoni · knob صغير = S. japonicum." : "البالغات والسركاريا ما تتميّز على مستوى النوع — يكفي Schistosoma spp.") : "بيضة T. saginata و T. solium ما تتميّز — اكتب Taenia spp. egg.");
// غبار وفقاعات صغيرة على الـ coverslip (طبقة فوق العيّنة بفوكس ثاني) — عشوائية بكل سلايد
function dustSvg() {
  let c = ""; for (let i = 0; i < 26; i++) { const x = Math.random() * 400, y = Math.random() * 400, r = Math.random() < 0.2 ? 3 + Math.random() * 5 : 0.6 + Math.random() * 1.6; c += Math.random() < 0.25 ? `<circle cx='${x.toFixed(0)}' cy='${y.toFixed(0)}' r='${(r + 2).toFixed(1)}' fill='none' stroke='rgba(40,40,30,.35)' stroke-width='.8'/>` : `<circle cx='${x.toFixed(0)}' cy='${y.toFixed(0)}' r='${r.toFixed(1)}' fill='rgba(30,25,15,.4)'/>`; }
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='400' height='400'>${c}</svg>`)}")`;
}
const AVG = {};
function avgColor(u) {
  if (AVG[u]) return Promise.resolve(AVG[u]);
  return new Promise((res) => { const im = new Image(); im.onload = () => { try { const c = document.createElement("canvas"); c.width = c.height = 12; const g = c.getContext("2d"); g.drawImage(im, 0, 0, 12, 12); const d = g.getImageData(0, 0, 12, 12).data; let r = 0, gg = 0, bb = 0, n = 0; for (let i = 0; i < d.length; i += 4) { const edge = (i / 4) % 12 < 2 || (i / 4) % 12 > 9 || i / 4 < 24 || i / 4 > 119; if (!edge) continue; r += d[i]; gg += d[i + 1]; bb += d[i + 2]; n++; } res((AVG[u] = `rgb(${(r / n) | 0},${(gg / n) | 0},${(bb / n) | 0})`)); } catch { res(null); } }; im.onerror = () => res(null); im.src = u; });
}
async function micSetup() {
  head("🔬 المايكروسكوب الحي");
  const P = await pool(), d = ld(), miss = P.filter((x) => d.mic[x.f] === 0);
  const b = body(`<div class="sl-intro">
    <div class="sl-scope-ico"></div>
    <h2>محطة امتحان… بس بتلفونك</h2>
    <p>السلايد يطلع <b>مضبّب</b> مثل ما تحطه تحت المايكروسكوب: دوّر <b>الفوكس</b> لحد ما يوضح، غيّر <b>التكبير</b> واسحب السلايد. وبعدين جاوب مثل المحطة: <b dir="ltr">Q A: Identify</b> + <b dir="ltr">Q B</b> — والوقت يمشي.</p>
    <div class="sl-opts"><span>عدد المحطات</span><div class="sl-seg" id="sl-n">${[5, 10].map((n) => `<button data-n="${n}" class="${n === 5 ? "on" : ""}">${n}</button>`).join("")}</div></div>
    <div class="sl-opts"><span>وقت المحطة</span><div class="sl-seg" id="sl-tm">${[[60, "1 د"], [90, "1.5 د"], [0, "بدون"]].map(([v, t]) => `<button data-v="${v}" class="${v === 90 ? "on" : ""}">${t}</button>`).join("")}</div></div>
    <button class="sl-cta" id="sl-go">▶ ابدأ المحطات</button>
    ${miss.length ? `<button class="sl-btn" id="sl-miss">🔁 بس السلايدات اللي غلطت بيها (${miss.length})</button>` : ""}
    <p class="sl-mini">${P.length} سلايد حقيقي من الملف الشامل · Genus بحرف Capital والـ species small (قاعدة الفرع)</p></div>`);
  let N = 5, T = 90;
  $$("#sl-n button", b).forEach((x) => (x.onclick = () => { N = +x.dataset.n; $$("#sl-n button", b).forEach((y) => y.classList.toggle("on", y === x)); }));
  $$("#sl-tm button", b).forEach((x) => (x.onclick = () => { T = +x.dataset.v; $$("#sl-tm button", b).forEach((y) => y.classList.toggle("on", y === x)); }));
  // محطات متنوعة: طفيلي مختلف بكل محطة قدر الإمكان (مثل الامتحان)
  const build = (src) => { const by = {}; shuffle(src).forEach((x) => (by[x.i] = by[x.i] || []).push(x)); const ids = shuffle(Object.keys(by)); const out = []; let r = 0; while (out.length < N && r < 20) { ids.forEach((i) => { if (out.length < N && by[i][r]) out.push(by[i][r]); }); r++; } return out; };
  $("#sl-go", b).onclick = () => micRun(build(P), T, []);
  const m = $("#sl-miss", b); if (m) m.onclick = () => micRun(shuffle(miss).slice(0, N), T, []);
}
function micRun(L, T, res) {
  const k = res.length; if (k >= L.length) return micEnd(L, res);
  const x = L[k], p = K.P(x.i), br = pick(K.HUB.branches);
  const focusAt = 25 + Math.random() * 50, lightAt = 50;
  head("🔬 المايكروسكوب الحي", `<span dir="ltr">${k + 1}/${L.length}</span>`);
  const b = body(`<div class="sl-mic">
    <div class="sl-eye" id="sl-eye"><div class="sl-3d" id="sl-3d"><div class="sl-fd" id="sl-fd">
      <div class="sl-sp back" style="background-image:url('${MIMG(x.f)}')"></div>
      <div class="sl-sp" id="sl-sl" style="background-image:url('${MIMG(x.f)}')"></div>
      <div class="sl-dust" id="sl-du"></div></div></div>
      <i class="sl-vig"></i><i class="sl-lens"></i><i class="sl-ptr"></i></div>
    ${T ? `<div class="sl-time"><i id="sl-tb"></i><span id="sl-tt"></span></div>` : ""}
    <div class="sl-ctl">
      <label><span>🎯 فوكس</span><input type="range" id="sl-f" min="0" max="100" value="${Math.random() < 0.5 ? 2 : 98}"></label>
      <label><span>💡 إضاءة</span><input type="range" id="sl-l" min="20" max="100" value="45"></label>
      <div class="sl-move"><div class="sl-joy" id="sl-joy" aria-label="حرّك السلايد"><b></b><i class="n"></i><i class="e"></i><i class="s"></i><i class="w"></i></div><p>حرّك السلايد<small>بالعصا أو بسحب الصورة · بكل الاتجاهات</small></p></div>
      <div class="sl-obj" id="sl-obj">${[[1, "4x"], [1.9, "10x"], [3.2, "40x"]].map(([z, t], n) => `<button data-z="${z}" class="${n ? "" : "on"}">${t}</button>`).join("")}</div>
    </div>
    <div class="sl-q">
      <p class="sl-qh"><b dir="ltr">Q A — Identify</b><small>(اسم الطفيلي + المرحلة)</small></p>
      <input id="sl-a" dir="ltr" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="e.g. Taenia solium">
      <div class="sl-stg" id="sl-stg">${shuffle([...new Set([x.k, ...shuffle(ID_K.filter((y) => y !== x.k)).slice(0, 3)])]).map((y) => `<button data-k="${y}" dir="ltr">${esc(STG[y])}</button>`).join("")}</div>
      <p class="sl-qh"><b dir="ltr">Q B — ${esc(br[1])}</b><small>جاوب براسك أو اكتب</small></p>
      <textarea id="sl-qb" rows="2" dir="auto" placeholder="اختياري…"></textarea>
      <button class="sl-cta" id="sl-ok">✓ سلّم المحطة</button>
    </div></div>`);
  // الفوكس والإضاءة والتكبير والتحريك (منصة ميكانيكية بكل الاتجاهات) + عمق ثلاثي الأبعاد:
  // ثلاث طبقات على مستويات مختلفة: ظل العيّنة (تحت) · العيّنة · غبار الـ coverslip (فوق) — كل وحدة تتوضح بفوكس مختلف وتتحرك بـ parallax
  const sl = $("#sl-sl", b), fd = $("#sl-fd", b), d3 = $("#sl-3d", b), du = $("#sl-du", b), bk = $(".sl-sp.back", b), f = $("#sl-f", b), l = $("#sl-l", b), eye = $("#sl-eye", b);
  let z = 1, px = 0, py = 0, tx = 0, ty = 0, gx = 0, gy = 0;
  const dustAt = (focusAt + 38) % 100;
  du.style.backgroundImage = dustSvg();
  // لون الزجاج حول العيّنة = متوسط لون الصورة (حتى الحافة تذوب طبيعي)
  avgColor(MIMG(x.f)).then((c) => { if (c && fd.isConnected) fd.style.backgroundColor = c; });
  const lim = () => { const w = eye.clientWidth || 300; return w * (0.42 + 0.55 * (z - 1)); };
  const paint = () => {
    const fv = +f.value, blur = Math.min(9, Math.abs(fv - focusAt) * 0.16), dblur = Math.min(6, Math.abs(fv - dustAt) * 0.12);
    const br2 = 0.45 + (+l.value / 100) * 0.9 - Math.abs(+l.value - lightAt - 25) / 260;
    const flt = `brightness(${br2.toFixed(2)}) contrast(${(1 + blur / 30).toFixed(2)})`;
    sl.style.filter = `blur(${blur.toFixed(2)}px)`; bk.style.filter = `blur(${(blur + 3).toFixed(2)}px)`; du.style.filter = `blur(${dblur.toFixed(2)}px)`;
    fd.style.filter = flt;
    fd.style.transform = `translate(${px}px,${py}px) scale(${z})`;
    d3.style.transform = `rotateX(${(-ty - gy).toFixed(2)}deg) rotateY(${(tx + gx).toFixed(2)}deg)`;
    eye.classList.toggle("sharp", blur < 0.8);
  };
  const move = (dx, dy) => { const m = lim(); px = Math.max(-m, Math.min(m, px + dx)); py = Math.max(-m, Math.min(m, py + dy)); tx = Math.max(-7, Math.min(7, dx * 0.6)); ty = Math.max(-7, Math.min(7, dy * 0.6)); paint(); settle(); };
  let st = null; const settle = () => { clearTimeout(st); st = setTimeout(() => { tx = ty = 0; paint(); }, 140); };
  f.oninput = paint; l.oninput = paint;
  $$("#sl-obj button", b).forEach((y) => (y.onclick = () => { z = +y.dataset.z; move(0, 0); $$("#sl-obj button", b).forEach((q) => q.classList.toggle("on", q === y)); if (navigator.vibrate) try { navigator.vibrate(8); } catch {} paint(); }));
  // سحب الصورة نفسها
  let drag = null;
  eye.onpointerdown = (e) => { drag = { x: e.clientX, y: e.clientY }; eye.setPointerCapture(e.pointerId); eye.classList.add("grab"); };
  eye.onpointermove = (e) => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY }; move(dx, dy); };
  eye.onpointerup = eye.onpointercancel = () => { drag = null; eye.classList.remove("grab"); };
  // عصا المنصة الميكانيكية: كل ما تبعدها أكثر، السلايد يمشي أسرع — بأي اتجاه
  const joy = $("#sl-joy", b), knob = joy.firstElementChild; let jv = null, raf = 0;
  const loop = () => { if (!jv) return; move(-jv.x * 0.16 * (0.6 + z * 0.4), -jv.y * 0.16 * (0.6 + z * 0.4)); raf = requestAnimationFrame(loop); };
  const jset = (e) => { const r = joy.getBoundingClientRect(), R = r.width / 2 - 22; let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } jv = { x: dx, y: dy }; knob.style.transform = `translate(${dx}px,${dy}px)`; };
  joy.onpointerdown = (e) => { joy.setPointerCapture(e.pointerId); jset(e); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); if (navigator.vibrate) try { navigator.vibrate(6); } catch {} };
  joy.onpointermove = (e) => { if (jv) jset(e); };
  joy.onpointerup = joy.onpointercancel = () => { jv = null; cancelAnimationFrame(raf); knob.style.transform = ""; };
  // إمالة التلفون تحرّك العمق شوية (parallax)
  const tilt = (e) => { if (!eye.isConnected) return removeEventListener("deviceorientation", tilt); if (e.gamma == null) return; gx = Math.max(-6, Math.min(6, e.gamma / 6)); gy = Math.max(-6, Math.min(6, (e.beta - 45) / 8)); paint(); };
  addEventListener("deviceorientation", tilt);
  paint();
  let stg = null; $$("#sl-stg button", b).forEach((y) => (y.onclick = () => { stg = y.dataset.k; $$("#sl-stg button", b).forEach((q) => q.classList.toggle("on", q === y)); }));
  // التايمر
  clearInterval(TM); const t0 = Date.now();
  if (T) { TM = setInterval(() => { const left = Math.max(0, T - (Date.now() - t0) / 1000); const tb = $("#sl-tb", b); if (!tb) return clearInterval(TM); tb.style.width = `${(left / T) * 100}%`; $("#sl-tt", b).textContent = `${Math.ceil(left)} ث`; tb.parentElement.classList.toggle("hot", left < 15); if (left <= 0) { clearInterval(TM); toast("⏰ خلص وقت المحطة — انتقل"); submit(true); } }, 250); }
  const submit = (late = false) => {
    clearInterval(TM);
    const ans = $("#sl-a", b).value.trim(), chk = K.checkA(ans, p.n, p.gen || x.gen), stOk = stg === x.k;
    const r = { x, ans, ok: chk.ok, caps: chk.caps, stOk, br, qb: $("#sl-qb", b).value.trim(), late, secs: Math.round((Date.now() - t0) / 1000) };
    const d = ld(); d.mic[x.f] = chk.ok && stOk ? 1 : 0; sv(d);
    micReveal(L, T, res.concat(r));
  };
  $("#sl-ok", b).onclick = () => submit(false);
  $("#sl-a", b).onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); $("#sl-qb", b).focus(); } };
}
function micReveal(L, T, res) {
  const r = res[res.length - 1], p = K.P(r.x.i);
  const b = body(`<div class="sl-mic">
    <div class="sl-eye sharp done"><div class="sl-slide" style="background-image:url('${MIMG(r.x.f)}')"></div><i class="sl-vig"></i></div>
    <div class="sl-rev ${r.ok && r.stOk ? "ok" : "no"}">
      <h3>${r.ok && r.stOk ? "✓ صح" : r.ok ? "½ الطفيلي صح — المرحلة غلط" : "✗ غلط"}</h3>
      <p class="sl-ans">${sci(nameOf(r.x))} — <b dir="ltr">${esc(K.kName(r.x.i, r.x.k))}</b></p>${genNote(r.x) ? `<p class="sl-mine">ℹ️ ${esc(genNote(r.x))}</p>` : ""}
      ${r.ans ? `<p class="sl-mine">جوابك: <span dir="ltr">${esc(r.ans)}</span></p>` : ""}
      ${r.caps ? `<p class="sl-warn">⚠️ ${esc(r.caps)}</p>` : ""}
      ${!r.x.gen && (p.sp.find((s) => s.k === r.x.k) || {}).d ? `<p class="sl-key">🔑 <span dir="ltr">${esc(p.sp.find((s) => s.k === r.x.k).d)}</span></p>` : ""}
      <details class="sl-qbm" open><summary dir="ltr">Q B — ${esc(r.br[1])}</summary><p dir="ltr">${esc(p.f[r.br[0]] || "").replace(/\n/g, "<br>")}</p>
        <div class="sl-sg"><span>قيّم جوابك:</span><button data-g="1">✓ صح</button><button data-g="0.5">½</button><button data-g="0">✗</button></div></details>
      <button class="sl-cta" id="sl-nx">${res.length >= L.length ? "النتيجة ←" : "المحطة الجاية ←"}</button>
    </div></div>`);
  r.g = null; $$("[data-g]", b).forEach((y) => (y.onclick = () => { r.g = +y.dataset.g; $$("[data-g]", b).forEach((q) => q.classList.toggle("on", q === y)); }));
  $("#sl-nx", b).onclick = () => micRun(L, T, res);
}
function micEnd(L, res) {
  const qa = res.reduce((a, r) => a + (r.ok ? (r.stOk ? 1 : 0.5) : 0), 0), qb = res.reduce((a, r) => a + (r.g || 0), 0), N = res.length;
  const d = ld(); (d.hist = d.hist || []).push({ at: Date.now(), qa, qb, n: N }); d.hist = d.hist.slice(-20); sv(d);
  head("🔬 النتيجة");
  const b = body(`<div class="sl-end"><div class="sl-score"><b>${Math.round(((qa + qb) / (2 * N)) * 100)}%</b><small>Identify ${qa}/${N} · Q B ${qb}/${N}</small></div>
    <div class="sl-list">${res.map((r) => `<div class="${r.ok && r.stOk ? "ok" : "no"}"><img src="${MIMG(r.x.f)}" alt=""><div>${sci(nameOf(r.x))}<small dir="ltr">${esc(K.kName(r.x.i, r.x.k))}${r.ans ? ` · «${esc(r.ans)}»` : ""}</small></div><i>${r.ok && r.stOk ? "✓" : r.ok ? "½" : "✗"}</i></div>`).join("")}</div>
    <button class="sl-cta" id="sl-again">🔁 جولة ثانية</button><button class="sl-btn" id="sl-out">رجوع</button></div>`);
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
  $$("[data-s]", b).forEach((x) => (x.onclick = () => {
    if (b.dataset.done) return; b.dataset.done = 1;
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
