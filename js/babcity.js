// 🏙️ «بابِلِم» — المدينة: بابل 3D من الجو بوقتها الحقيقي، وكل قسم بالمنصة مكان بيها.
//   • المخطط حقيقي (babplan.js): المعالم بمواقعها وقياساتها من Pleiades وكولدفاي ولوح إيساگيلا، بالمقياس الحقيقي.
//   • تدوس تسمية ← الكاميرا تطير إله ← تدخل القسم (babshell.js يفتحه). تدوس بناية ← بطاقتها بمصادرها (babdata.CITY).
//   • سحب = تلفّت، وإصبعين = تقريب/تبعيد ولف (والعجلة باللابتوب).
//   • بيت الألواح = معبد نابو شا خاري الحقيقي (ألواح المدرسة)، والزقّورة والقصر والبوابة والفرات حقيقيين؛ المسلّة وبيتك وبيت الآسو رمزية (البطاقات تقول).
//   • صفر قراءات، والرسم يوكف لمن تدخل مكان أو تطلع من التطبيق.
import { makeScene, quality, skyAt, viewProj, cardHTML, screenRay } from "./babylon.js";
import { buildBabylon, EXTRA_TEX, EXTRA_MAT, SM_BOX, NORTH, gridV, LANDMARKS, OVENS, SITE, riverE, riverW, QUARTERS, GATES } from "./babplan.js";
import { CARDS, CITY as CCARDS } from "./babdata.js";
import { babDate, cune } from "./babcal.js";
import { buildLife } from "./bablife.js";
import * as FX from "./babfx.js";

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- ✒️ أيقونات ذهبية (خط) ---------- */
const S = (d, extra = "") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}${extra}</svg>`;
export const IC = {
  gate: S('<path d="M3.5 21V4.5h1.7V6h1.6V4.5h1.7V9h7V4.5h1.7V6h1.6V4.5h1.7V21z"/><path d="M10 21v-5a2 2 0 0 1 4 0v5"/><path d="M2.5 21h19"/>'),
  tablet: S('<rect x="5" y="2.5" width="14" height="19" rx="3.2"/><path d="M10.2 8H16M10.2 12H16M10.2 16H14.5" stroke-width="1.3"/><path d="M8 7.1l1.9.9L8 8.9zM8 11.1l1.9.9L8 12.9zM8 15.1l1.9.9L8 16.9z" fill="currentColor" stroke-width=".8"/>'),
  stele: S('<path d="M7.5 21V8.5a4.5 4.5 0 0 1 9 0V21"/><path d="M5.5 21h13"/><circle cx="12" cy="8.3" r="1.7"/><path d="M9.8 13h4.4M9.8 15.7h4.4M9.8 18.4h4.4" stroke-width="1.3"/>'),
  zig: S('<path d="M2.5 21h19"/><path d="M4.5 21v-4.5h15V21"/><path d="M7 16.5v-4h10v4"/><path d="M9.5 12.5V9h5v3.5"/><path d="M11 9V6.8h2V9"/><path d="M10.9 21l.6-4.5h1l.6 4.5" stroke-width="1.2"/>'),
  house: S('<path d="M3 21h18"/><path d="M4.5 21V10h15v11"/><path d="M3.5 10h17"/><path d="M10 21v-5h4v5"/><path d="M7 13.5h2M15 13.5h2" stroke-width="1.3"/>'),
  river: S('<path d="M2.5 8c2.3-2 4.3-2 6.5 0s4.2 2 6.5 0 4.2-2 6 0"/><path d="M2.5 13c2.3-2 4.3-2 6.5 0s4.2 2 6.5 0 4.2-2 6 0"/><path d="M2.5 18c2.3-2 4.3-2 6.5 0s4.2 2 6.5 0 4.2-2 6 0"/>'),
  herb: S('<path d="M12 21V9"/><path d="M12 13c-3.5 0-6-2.3-6-5.5 3.3 0 6 2.2 6 5.5z"/><path d="M12 11c3.3 0 5.6-2.2 5.6-5.2-3.1 0-5.6 2-5.6 5.2z"/><path d="M8 21h8"/>'),
  palace: S('<path d="M2.5 21h19"/><path d="M4 21V9h16v12"/><path d="M4 9l2-3h12l2 3"/><path d="M8 21v-6h2.5v6M13.5 21v-6H16v6"/><path d="M12 3.2v2.8"/>'),
  seer: S('<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/><path d="M7.5 10.5c1-1.6 2-2.4 3-2.4s2 .8 3 2.4c-1 1.6-2 2.4-3 2.4s-2-.8-3-2.4z" stroke-width="1.2"/>'),
  scribe: S('<path d="M5 20V6.5A2.5 2.5 0 0 1 7.5 4H15l4 4v12z"/><path d="M15 4v4h4"/><path d="M8.5 11.5h7M8.5 14.5h7M8.5 17.5h4" stroke-width="1.3"/><path d="M19.5 2.5l.5 1.4 1.4.5-1.4.5-.5 1.4-.5-1.4-1.4-.5 1.4-.5z" fill="currentColor" stroke-width=".6"/>'),
  stylus: S('<path d="M4 20l1.2-4.2L16.5 4.5a2 2 0 0 1 3 3L8.2 18.8z"/><path d="M14.5 6.5l3 3"/><path d="M4 20h7" stroke-width="1.3"/>'),
  tablets: S('<rect x="4" y="3" width="13" height="6" rx="2"/><rect x="6" y="10" width="13" height="5.5" rx="2"/><rect x="5" y="16.5" width="13" height="5" rx="2"/>'),
  map: S('<path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>'),
  home: S('<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/>'),
  snd: S('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'),
  mute: S('<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>'),
};
// 🗺️ طبقة الخريطة: الأحياء العشرة (تِنتِر V) والبوابات الثمانية
const QN = { eridu: "إريدو", shuanna: "شوانّا", kadingirra: "كا-دِنگِرّا", newcity: "المدينة الجديدة", kullab: "كُلّاب", tee: "TE.E", bablug: "باب-لوگال-إرّا", kumar: "كومار", tuba: "توبا", nux: "nu-?-ù" };
const GN = { gate: "عشتار", marduk: "مردوخ", zababa: "زبابا", urash: "أوراش", shamash: "شمش", adad: "أدد", king: "الملك", enlil: "إنليل" };
// 🏛️ دليل المعالم («الألواح»): كل بطاقة موثّقة، مجمّعة
export const GUIDE = [
  ["البوابات والأسوار", ["gate", "street", "marduk", "zababa", "urash", "shamash", "adad", "king", "enlil", "walls", "rwall", "outwork"]],
  ["القصور", ["palace", "vaulted", "north", "lion", "summer"]],
  ["المعابد", ["zig", "temenos", "esagila", "emah", "nabu", "agade", "ninurta", "ishara"]],
  ["الفرات", ["river", "bridge", "quffa", "palms"]],
  ["الحياة اليومية", ["people", "tannur"]],
  ["الأحياء العشرة", ["q_eridu", "q_kadingirra", "q_shuanna", "q_newcity", "q_kullab", "q_tee", "q_bablug", "q_kumar", "q_tuba", "q_nux"]],
  ["أماكن رمزية بالمنصة", ["home", "asu", "stele"]],
];

/* ---------- 📍 الأماكن ---------- */
// at = مكان التسمية بالمشهد، cam = [عين، هدف] للطيران. need: "staff" | "hx"
const RM = (B) => (riverE(B) + riverW(B)) / 2;   // نص الفرات
const cam = (at, dx, dy, dz) => [[at[0] + dx, at[1] + dy, at[2] + dz], [at[0], Math.max(2, at[1] * 0.3), at[2]]];
export const PLACES = [
  { k: "gate", n: "المنادي", s: "بوابة عشتار · التبليغات", ic: "gate", at: [0, 26, 6], cam: [[46, 44, -118], [0, 11, 4]] },
  { k: "lectures", n: "بيت الألواح", s: "معبد نابو · المحاضرات", ic: "tablet", at: [SITE.nabu[0] < -38 ? SITE.nabu[0] : -38, 16, SITE.nabu[1]] },
  { k: "qbank", n: "المسلّة", s: "بنك الأسئلة", ic: "stele", at: [60, 15, 520] },
  { k: "study", n: "الزقّورة", s: "إيتيمينانكي · الزون", ic: "zig", at: [SITE.zig[0], 100, SITE.zig[1]], cam: [[SITE.zig[0] + 150, 175, SITE.zig[1] - 230], [SITE.zig[0], 40, SITE.zig[1]]] },
  { k: "info", n: "بيتك", s: "دراستي", ic: "house", at: [152, 12, 455] },
  { k: "music", n: "الفرات", s: "الموسيقى والأصوات", ic: "river", at: [RM(120), 6, 120], cam: [[RM(120) + 120, 70, 10], [RM(120), 0, 140]] },
  { k: "hx", n: "بيت الآسو", s: "Hx50 · الهستري", ic: "herb", at: [84, 12, 290], need: "hx" },
  { k: "admin", n: "القصر الجنوبي", s: "الإدارة", ic: "palace", at: [-168, 24, 64], cam: [[-96, 120, -70], [-168, 8, 86]], need: "staff" },
];
for (const p of PLACES) if (!p.cam) p.cam = cam(p.at, 70, 62, -70);
const HOME = { t: [-40, 0, 500], d: 1300, yaw: 3, pitch: 48 * Math.PI / 180 };
// ☀️ الكاميرا تباوع صوب الشمس من صفحة (~135° عنها): الظلال تجي صوبنا وتبين، والسطوح تلمع — مثل صور الدرون.
//   (الشمس ورا الكاميرا تخلي كلشي مسطّح.) نختار الجهة الأقرب للشمال حتى المدينة (طولها شمال-جنوب) تملي الشاشة الطولية.
const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
function sunYaw() {
  try {
    const k = skyAt(Date.now()), s0 = k.sun[1] > 0.02 ? k.sun : k.moon[1] > 0.05 ? k.moon : null; if (!s0) return Math.PI - 0.3;
    const s = gridV(s0);   // الشمس بمحاور شبكة المدينة
    const a = Math.atan2(s[0], s[2]), c = [a + Math.PI - 0.75, a + Math.PI + 0.75].map(wrap);
    return Math.abs(wrap(c[0] - Math.PI)) < Math.abs(wrap(c[1] - Math.PI)) ? c[0] : c[1];
  } catch { return Math.PI - 0.3; }
}

const orbit = (o) => { const cp = Math.cos(o.pitch); return { e: [o.t[0] + Math.sin(o.yaw) * cp * o.d, o.t[1] + Math.sin(o.pitch) * o.d, o.t[2] + Math.cos(o.yaw) * cp * o.d], c: o.t.slice() }; };
const lerp3 = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
function project(VP, p, w, h) {
  const x = VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12], y = VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13], ww = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15];
  if (ww <= 0.1) return null; return [(x / ww * 0.5 + 0.5) * w, (1 - (y / ww * 0.5 + 0.5)) * h, ww];
}

/* ---------- 🏙️ الواجهة: المدينة كطبقة فوك المنصة ---------- */
let C = null;   // الحالة: { root, cv, sc, raf, ... }
let WANT = false, DEAD = false, MOUNTING = null;   // المدينة مطلوبة هسة؟ انشالت وهي تتركّب؟ التركيب اللي ماشي
const vis = () => C && C.on && !document.hidden;
export function isOn() { return !!(C && C.on); }
/**
 * يطلّع المدينة. ctx = { name, staff, hx, go(k), badge() }.
 * go(k): الطلعة للمكان (babshell يقرر). badge(): عدد التبليغات الجديدة.
 */
export async function show(ctx) {
  WANT = true; DEAD = false;
  if (!C) {
    MOUNTING = MOUNTING || mount(ctx); const S = await MOUNTING; MOUNTING = null;
    if (!C) C = S;
    if (DEAD) { DEAD = false; return destroy(); }
  }
  C.ctx = ctx;
  if (!WANT) return hide();   // راح لمكان (أو بدّل الشكل) قبل ما تجهز المدينة: تبقى مخفية
  C.on = true; C.root.hidden = false; C.root.classList.remove("out");
  hud(); labels(); requestAnimationFrame(() => C && C.root.classList.add("in"));
  const rising = !!C.back;
  if (C.back) { const from = C.back; C.back = null; fly(from, null, 1.0); FX.play("whoosh", { d: 1 }); }   // راجع من مكان: الكاميرا تطلع للجو
  C.root.classList.toggle("focused", !!C.focus);
  loop(); sndIcon(); FX.ask(C.root); ambNow();
  if (PEND && C.sc) { const k = PEND; PEND = null; setTimeout(() => focusOn(k), rising ? 1150 : 250); }
}
let PEND = null;   // معلم مطلوب قبل ما المدينة تطلع (من «الألواح» وانت داخل مكان)
export function hide() { WANT = false; FX.amb(null); if (!C) return; C.on = false; C.root.classList.remove("in"); C.root.hidden = true; cancelAnimationFrame(C.raf); C.raf = 0; }
export function destroy() {
  WANT = false; if (MOUNTING) DEAD = true;
  if (!C) return; hide(); try { C.sc?.gl.getExtension("WEBGL_lose_context")?.loseContext(); } catch {}
  C.root.remove(); removeEventListener("resize", C.resize); removeEventListener("pointermove", C.pm); removeEventListener("pointerup", C.pu); removeEventListener("pointercancel", C.pu); document.removeEventListener("visibilitychange", C.onVis); document.removeEventListener("mucom50:babsnd", C.onSnd); FX.amb(null); C = null;
}
async function mount(ctx) {
  const root = document.createElement("div"); root.id = "bab-city"; root.className = "bc"; root.dir = "rtl";
  root.setAttribute("role", "region"); root.setAttribute("aria-label", "مدينة بابل — اختار مكان");
  root.innerHTML = `<canvas aria-hidden="true"></canvas><div class="bc-vig"></div><div class="bc-labels"></div>
    <div class="bc-top"><div class="bc-date"></div><button type="button" class="bc-seal" data-bc="me" aria-label="ختمك — حسابي"></button></div>
    <div class="bc-tools"><button type="button" class="bc-tb" data-bc="map" aria-pressed="false" aria-label="خريطة الأحياء والبوابات">${IC.map}</button><button type="button" class="bc-tb bc-snd" data-bc="snd" aria-label="أصوات بابل">${IC.mute}</button><button type="button" class="bc-tb bc-home" data-bc="home" aria-label="رجوع لمنظر المدينة">${IC.home}</button></div>
    <div class="bc-hello"></div>
    <div class="bc-dock">
      <button type="button" data-bc="search">${IC.seer}<span>العرّاف</span></button>
      <button type="button" data-bc="ai">${IC.scribe}<span>الأخ الكبير</span></button>
      <button type="button" data-bc="ink">${IC.stylus}<span>لوحك</span></button>
      <button type="button" data-bc="menu">${IC.tablets}<span>الألواح</span></button>
    </div><div class="bg-card bc-card" hidden></div>`;
  document.body.appendChild(root);
  let map0 = false; try { map0 = localStorage.getItem("mucom50.bab.map") === "1"; } catch {}
  const S0 = { root, cv: root.querySelector("canvas"), ctx, on: false, raf: 0, cam: { ...HOME, t: HOME.t.slice(), yaw: sunYaw() }, flyT: null, look: null, sc: null, flat: false, t0: performance.now(), d0: performance.now(), q: null, sq: { fovX: 40, near: 2, far: 9000 }, map: map0, focus: null, lastCam: null };
  C = S0;
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-bc],[data-place],[data-card]"); if (!b) return; e.preventDefault();
    const S = C || S0, k = b.dataset.bc;
    if (b.dataset.place) return goPlace(b.dataset.place, S);
    if (b.dataset.card) return focusOn(b.dataset.card);
    if (k === "map") return toggleMap();
    if (k === "home") return goHome();
    if (k === "snd") return FX.set(!FX.isOn());
    S.ctx.go(k);
  });
  // سحب = تلفّت، إصبعين = تقريب/تبعيد ولف، دوسة = بطاقة البناية
  const pts = new Map(); let dn = null, two = null;
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }, ang = () => { const [a, b] = [...pts.values()]; return Math.atan2(b.y - a.y, b.x - a.x); };
  S0.cv.addEventListener("pointerdown", (e) => {
    if (C.flyT) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { dn = null; two = { d: dist(), a: ang(), cd: C.cam.d, yaw: C.cam.yaw }; }
    else if (pts.size === 1) dn = { x: e.clientX, y: e.clientY, yaw: C.cam.yaw, pitch: C.cam.pitch, t: performance.now(), moved: 0 };
  });
  S0.pm = (e) => {
    if (!C || !pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (two && pts.size === 2) { C.cam.d = clamp(two.cd * two.d / Math.max(20, dist()), 26, 2600); C.cam.yaw = two.yaw - (ang() - two.a); return; }
    if (!dn) return; dn.moved = Math.max(dn.moved, Math.hypot(e.clientX - dn.x, e.clientY - dn.y));
    C.cam.yaw = dn.yaw - (e.clientX - dn.x) * 0.005; C.cam.pitch = clamp(dn.pitch + (e.clientY - dn.y) * 0.003, 0.3, 1.32);
  };
  S0.pu = (e) => {
    if (!C) return; const tap = dn && dn.moved < 8 && performance.now() - dn.t < 400 && pts.size === 1 && pts.has(e.pointerId);
    pts.delete(e.pointerId); if (pts.size < 2) two = null; if (!pts.size) dn = null;
    if (tap) tapAt(e.clientX, e.clientY);
  };
  S0.cv.addEventListener("wheel", (e) => { e.preventDefault(); C.cam.d = clamp(C.cam.d * Math.exp(e.deltaY * 0.0012), 26, 2600); }, { passive: false });
  addEventListener("pointermove", S0.pm); addEventListener("pointerup", S0.pu); addEventListener("pointercancel", S0.pu);
  S0.resize = () => size(); addEventListener("resize", S0.resize);
  S0.onVis = () => { if (vis()) loop(); }; document.addEventListener("visibilitychange", S0.onVis);
  S0.onSnd = () => { sndIcon(); ambNow(); }; document.addEventListener("mucom50:babsnd", S0.onSnd);
  try {
    const q = await quality(); S0.q = q; S0.sq = { ...q, fog: 0.00016, fovX: 40, near: 2, far: 9000, exp: 0.9, aoH: 3, north: NORTH, decK: 0.55, sm: q.tier >= 1 ? 2048 : 1024, smBox: SM_BOX, extraTex: EXTRA_TEX, extraMat: EXTRA_MAT }; size();
    // محاولة ثانية بعد لحظة: إذا WebGL ما انفتح بأول مرة (مثلاً سياق البوابة بعده ما انسدّ)
    const mk = () => makeScene(S0.cv, S0.sq, (photo) => { const B = buildBabylon(photo, { tier: q.tier }); try { B.actors = buildLife({ tier: q.tier }); } catch (e) { console.warn("[بابل] الحياة", e); } return B; });
    try { S0.sc = await mk(); } catch (e1) { console.warn("[بابل-المدينة] محاولة ثانية", e1); await new Promise((r) => setTimeout(r, 900)); S0.sc = await mk(); }
  } catch (e) { console.warn("[بابل-المدينة]", e); S0.flat = true; root.classList.add("flat"); }
  return S0;
}
function size() { if (!C || C.flat || !C.q) return; const r = C.root.getBoundingClientRect(); C.cv.width = Math.max(2, Math.round(r.width * C.q.dpr)); C.cv.height = Math.max(2, Math.round(r.height * C.q.dpr)); if (!C.flyT) C.cam = homeCam(C.cam.yaw); }
// وضع المدينة: الهدف بنص الأماكن، والبعد أقل شي يخلي كل الأماكن (ويا تسمياتها) داخل الشاشة
function homeCam(yaw) {
  const ps = PLACES.filter(allowed), X = ps.map((p) => p.at[0]), Z = ps.map((p) => p.at[2]);
  const t = [(Math.min(...X) + Math.max(...X)) / 2, 0, (Math.min(...Z) + Math.max(...Z)) / 2];
  const r = C.root.getBoundingClientRect(), w = r.width || 390, h = r.height || 844;
  for (let d = 560; d <= 1800; d += 40) {
    const o = { t, d, yaw, pitch: HOME.pitch }, VP = viewProj(orbit(o), w, h, C.sq);
    if (ps.every((p) => { const s = project(VP, p.at, w, h); return s && s[0] > w * 0.12 && s[0] < w * 0.88 && s[1] > h * 0.25 && s[1] < h * 0.87; })) return o;
  }
  return { t, d: 1400, yaw, pitch: HOME.pitch };
}
// 🏛️ دوسة على بناية ← بطاقتها (شعاع من الكاميرا ويا صناديق المعالم)
function tapAt(x, y) {
  if (!C || !C.VP || C.flat) return; const r = C.root.getBoundingClientRect(), { o, d } = screenRay(C.VP, r.width, r.height, x - r.left, y - r.top);
  let best = null;
  for (const L of LANDMARKS) {
    const b = L.b; let t0 = 0, t1 = 1e9, ok = true;
    for (let i = 0; i < 3 && ok; i++) { const inv = 1 / (d[i] || 1e-9), ta = (b[i] - o[i]) * inv, tb = (b[i + 3] - o[i]) * inv; t0 = Math.max(t0, Math.min(ta, tb)); t1 = Math.min(t1, Math.max(ta, tb)); ok = t1 >= t0; }
    if (ok && (!best || t0 < best.t)) best = { t: t0, k: L.k };
  }
  if (best) focusOn(best.k); else closeCard(true);
}
// 🎯 طيران لمعلم (أو حي) وفتح بطاقته: المعلم يطلع بالنص الفوكاني (البطاقة تغطي الجوّه)
const PICK = { walls: (L) => L.b[2] < 30 && L.b[0] > 0, river: (L) => L.b[2] > 300 && L.b[2] < 600 };
const ALIAS = { quffa: "river", palms: "river", people: "street" };   // بطاقات الحياة: الكاميرا تروح لمكانها
export function focusOn(k) {
  if (!C || !C.on) { PEND = k; return; }
  if (!C.sc || C.flat) return openCard(k);
  let t, d;
  if (k.startsWith("q_")) { const p = QUARTERS[k.slice(2)]; if (!p) return; t = [p[0], 0, p[1]]; d = 620; }
  else if (k === "tannur") {   // أقرب تنور للي تشوفه هسة، من مسافة يبين بيها الدخان طالع من الحوش
    const c = C.cam.t || [0, 0, 0]; let o = null, bd = Infinity; for (const v of OVENS) { const dd = (v[0] - c[0]) ** 2 + (v[1] - c[2]) ** 2; if (dd < bd) { bd = dd; o = v; } }
    if (!o) return openCard(k); t = [o[0], 9, o[1]]; d = 72;
  }
  else if (k === "people") { t = [0, 1.4, 330]; d = 24; }   // جوّه شارع الموكب بين الماشين
  else if (k === "quffa") { const z = 585; t = [riverE(z) - 9, 0.6, z]; d = 12.2; }   // قفّة راسية جنب سور نبونيد، والكاميرا فوك الماي
  else {
    const lk = ALIAS[k] || k, all = LANDMARKS.filter((L) => L.k === lk), L = (PICK[lk] && all.find(PICK[lk])) || all[0];
    if (!L) return openCard(k);
    const b = L.b, sx = b[3] - b[0], sz = b[5] - b[2], sy = b[4] - b[1];
    t = [(b[0] + b[3]) / 2, clamp(sy * 0.3, 0, 22), (b[2] + b[5]) / 2]; d = k === "lion" ? 30 : clamp(Math.max(sx, sz, sy * 1.6) * 2.1 + 60, 70, 1500);
  }
  // الحياة: [اتجاه، ميلان، إزاحة] — الكاميرا قريبة وواطية، والشي يطلع فوك البطاقة
  const LOW = { tannur: [null, 0.5, 0.62], people: [0, 0.3, 0.62], quffa: [-1.2, 0.61, 1.0] }[k];
  const yaw = LOW && LOW[0] != null ? LOW[0] : C.cam.yaw, pitch = LOW ? LOW[1] : clamp(1.0 - d / 3600, 0.62, 0.98), off = d * (LOW ? LOW[2] : 0.62) * Math.cos(pitch);
  const nc = { t: [t[0] + Math.sin(yaw) * off, t[1], t[2] + Math.cos(yaw) * off], d, yaw, pitch };
  C.focus = k; C.root.classList.add("focused"); closeCard(true); FX.play("whoosh", { d: 0.95 }); flyCam(nc, 0.95);
  setTimeout(() => { if (C && C.focus === k) { openCard(k); FX.play("seal"); } }, 420);
}
function goHome() { if (!C) return; C.focus = null; C.root.classList.remove("focused"); closeCard(true); FX.play("whoosh", { d: 1 }); if (C.sc && !C.flat) flyCam(homeCam(C.cam.yaw), 1.0); }
function toggleMap() { FX.play("tap"); C.map = !C.map; try { localStorage.setItem("mucom50.bab.map", C.map ? "1" : "0"); } catch {} labels(); }
// طيران بين وضعين للكاميرا الدوّارة (orbit)، ومن مكانها الحالي بالضبط
function flyCam(nc, dur) { const a = C.lastCam || orbit(C.cam), b = orbit(nc); C.flyT = { a, b, cam: nc, t0: performance.now(), dur: dur * 1000, done: null }; C.root.classList.add("flying"); loop(); }
function openCard(k) {
  const cards = { ...CCARDS, gate: CARDS.gate, street: CARDS.street }, el = C.root.querySelector(".bc-card"); if (!cards[k] || !el) return;
  el.innerHTML = cardHTML(k, cards); el.hidden = false; C.root.classList.add("carded"); el.querySelector(".bg-x").onclick = () => closeCard();
}
function closeCard(quiet) { const el = C && C.root.querySelector(".bc-card"); if (el && !el.hidden) { el.hidden = true; C.root.classList.remove("carded"); if (!quiet) FX.play("close"); } }
function goPlace(k, S = C) {
  const p = PLACES.find((x) => x.k === k); if (!p || !S || S.flyT) return;
  if (S !== C || S.flat || !S.sc) return S.ctx.go(k);   // المشهد بعده ما جهز (أو ماكو WebGL): افتح القسم على طول
  closeCard(); C.back = k; FX.play("tap"); FX.play("whoosh", { d: 1.05 }); fly(null, p, 1.05, () => FX.doors(() => C && C.ctx.go(k)));
}
// طيران بين وضع المدينة (من الجو) ومكان
function fly(from, to, dur, done) {
  const P = (x) => (x ? { e: x.cam[0], c: x.cam[1] } : null);
  const a = from ? P(PLACES.find((x) => x.k === from)) : (C.lastCam || orbit(C.cam)), b = to ? P(to) : orbit(C.cam);
  if (!a || !b) return done && done();
  C.flyT = { a, b, t0: performance.now(), dur: dur * 1000, done }; C.root.classList.add("flying"); loop();
}
function camNow(now) {
  if (C.flyT) {
    const f = C.flyT, k = clamp((now - f.t0) / f.dur, 0, 1), s = ease(k), hop = Math.sin(k * Math.PI) * 60 * (1 - Math.abs(f.a.e[1] - f.b.e[1]) / 400);
    const e = lerp3(f.a.e, f.b.e, s); e[1] += Math.max(0, hop);
    const c = lerp3(f.a.c, f.b.c, s);
    if (k >= 1) { C.flyT = null; C.root.classList.remove("flying"); if (f.cam) C.cam = f.cam; C.d0 = now; setTimeout(() => f.done && f.done(), 30); }
    return { e, c };
  }
  // هدوء: الكاميرا تتمايل شوية حول المدينة (تبدي من صفر بعد كل طيران — بلا قفزة)
  const drift = Math.sin((now - C.d0) / 9000) * 0.05;
  return orbit({ ...C.cam, yaw: C.cam.yaw + drift });
}
function loop() {
  if (!C || C.raf || C.flat) { if (C && C.flat) labels(); return; }
  let last = 0;
  const step = (now) => {
    if (!vis()) { C && (C.raf = 0); return; }
    C.raf = requestAnimationFrame(step);
    if (!C.sc) return;
    if (now - last < (C.flyT ? 15 : 33)) return; last = now;   // 30 إطار بالثانية يكفي للمدينة، والطيران أنعم
    const cam = camNow(now); C.lastCam = cam;
    C.VP = C.sc.draw(cam, (now - C.t0) / 1000, 0); place(cam);
  };
  C.raf = requestAnimationFrame(step);
}
/* ---------- 🏷️ التسميات (فوك البنايات) ---------- */
function allowed(p) { const x = C.ctx; return !p.need || (p.need === "staff" ? x.staff : p.need === "hx" ? x.hx : true); }
function labels() {
  const L = C.root.querySelector(".bc-labels"), n = C.ctx.badge ? C.ctx.badge() : 0;
  L.innerHTML = PLACES.filter(allowed).map((p) => `<button type="button" class="bc-pl" data-place="${p.k}" style="--d:${PLACES.indexOf(p) * 60}ms">
    <i>${IC[p.ic]}</i><span><b>${esc(p.n)}</b><small>${esc(p.s)}</small></span>${p.k === "gate" && n ? `<em aria-label="${n} تبليغ جديد">${cune(n)}<span>${n}</span></em>` : ""}</button>`).join("")
    + (C.map && !C.flat ? Object.entries(QN).map(([k, nm], i) => `<button type="button" class="bc-q" data-card="q_${k}" data-qk="${k}" style="--d:${i * 40}ms"><b>${esc(nm)}</b></button>`).join("")
      + GATES.map(([k], i) => `<button type="button" class="bc-q g" data-card="${k}" data-gk="${k}" style="--d:${200 + i * 40}ms">${IC.gate}<b>${esc(GN[k])}</b></button>`).join("") : "");
  const mb = C.root.querySelector('[data-bc="map"]'); if (mb) mb.setAttribute("aria-pressed", C.map ? "true" : "false");
}
const GAT = Object.fromEntries(GATES);
// كل تسمية فوك مكانها بخيط؛ إذا تغطّي وحدة ثانية (الأقرب أولى) تصعد شوية والخيط يطول — وما تطلع برّه الشاشة
function place() {
  if (!C.VP) return; const r = C.root.getBoundingClientRect(), w = r.width, h = r.height, items = [], put = [];
  C.root.querySelectorAll(".bc-pl").forEach((el) => {
    const p = PLACES.find((x) => x.k === el.dataset.place), s = project(C.VP, p.at, w, h);
    if (!s || s[0] < -40 || s[0] > w + 40 || s[1] < 70 || s[1] > h - 90) { el.style.visibility = "hidden"; return; }
    if (!el._w) { el._w = el.offsetWidth || 112; el._h = el.offsetHeight || 42; }
    const k = clamp(1.18 - s[2] / 3200, 0.84, 1.06);
    items.push({ el, x: s[0], y: s[1], z: s[2], k, w: el._w * k, h: el._h * k });
  });
  items.sort((a, b) => a.z - b.z);
  C.root.querySelectorAll(".bc-q").forEach((el) => {
    const q = el.dataset.qk ? QUARTERS[el.dataset.qk] : null, p = q ? [q[0], 6, q[1]] : GAT[el.dataset.gk], s = p && project(C.VP, p, w, h);
    if (!s || s[0] < 0 || s[0] > w || s[1] < 80 || s[1] > h - 96) { el.style.visibility = "hidden"; return; }
    if (!el._w) el._w = el.offsetWidth || 70; const x = clamp(s[0], el._w / 2 + 6, w - el._w / 2 - 6);
    el.style.visibility = ""; el.style.transform = `translate(${(x - w / 2).toFixed(1)}px,${s[1].toFixed(1)}px) translate(-50%,-50%)`;
  });
  for (const it of items) {
    const cx = clamp(it.x, it.w / 2 + 6, w - it.w / 2 - 6), at = (st) => [cx - it.w / 2, it.y - st - it.h, cx + it.w / 2, it.y - st];
    let st = 10;
    for (let i = 0; i < 12 && put.some((q) => { const b = at(st); return b[0] < q[2] + 4 && b[2] > q[0] - 4 && b[1] < q[3] + 4 && b[3] > q[1] - 4; }); i++) st += 9;
    put.push(at(st));
    it.el.style.visibility = ""; it.el.style.setProperty("--stem", `${(st / it.k).toFixed(1)}px`);
    it.el.style.transform = `translate(${(cx - w / 2).toFixed(1)}px,${(it.y - st).toFixed(1)}px) translate(-50%,-100%) scale(${it.k.toFixed(3)})`;
  }
}
/* ---------- 📅 فوك: التاريخ البابلي، الختم، والتحية ---------- */
const WD = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
function hud() {
  const b = babDate(), now = new Date(), x = C.ctx;
  const dEl = C.root.querySelector(".bc-date");
  dEl.innerHTML = `<b><span class="bc-cn">${cune(b.day, `اليوم ${b.day}`)}</span> ${esc(b.name)}</b><small>${b.day} ${esc(b.name)} · ${WD[now.getDay()]} ${now.toLocaleDateString("ar-IQ-u-nu-latn", { day: "numeric", month: "long" })}${b.night ? " · بعد الغروب" : ""}</small>`;
  dEl.title = `${b.ak} — الشهر يبدي بأول هلال، واليوم البابلي يبدي من الغروب`;
  C.root.querySelector(".bc-seal").innerHTML = `<b>${esc((x.name || "؟").trim()[0] || "؟")}</b>`;
  const hr = now.getHours(), g = hr < 12 ? "صباح الخير" : "مساء الخير";
  C.root.querySelector(".bc-hello").innerHTML = `<b>${g}${x.name ? `، ${esc(x.name)}` : ""}</b><small>وين تروح اليوم ببابل؟</small>`;
}
export function refresh() { if (C) { hud(); labels(); ambNow(); } }
// 🔊 جو المدينة (نهار/ليل حسب الشمس الحقيقية) — بس والمدينة ظاهرة والصوت شغّال
function ambNow() { if (!C || !C.on || !FX.isOn()) return FX.amb(null); const night = C.sc && !C.flat ? C.sc.light().night > 0.5 : babDate().night; FX.amb(night ? "night" : "day"); }
function sndIcon() { const b = C && C.root.querySelector(".bc-snd"); if (!b) return; const on = FX.isOn(); b.innerHTML = on ? IC.snd : IC.mute; b.setAttribute("aria-pressed", on ? "true" : "false"); b.setAttribute("aria-label", on ? "أطفي أصوات بابل" : "شغّل أصوات بابل"); }
