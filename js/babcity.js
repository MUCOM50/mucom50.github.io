// 🏙️ «بابِلِم» — المدينة: بابل 3D من الجو بوقتها الحقيقي، وكل قسم بالمنصة مكان بيها.
//   • المخطط حقيقي (babplan.js): المعالم بمواقعها وقياساتها من Pleiades وكولدفاي ولوح إيساگيلا، بالمقياس الحقيقي.
//   • تدوس تسمية ← الكاميرا تطير إله ← تدخل القسم (babshell.js يفتحه). تدوس بناية ← بطاقتها بمصادرها (babdata.CITY).
//   • سحب = تلفّت، وإصبعين = تقريب/تبعيد ولف (والعجلة باللابتوب).
//   • بيت الألواح = معبد نابو شا خاري الحقيقي (ألواح المدرسة)، والزقّورة والقصر والبوابة والفرات حقيقيين؛ المسلّة وبيتك وبيت الآسو رمزية (البطاقات تقول).
//   • صفر قراءات، والرسم يوكف لمن تدخل مكان أو تطلع من التطبيق.
import { makeScene, quality, skyAt, viewProj, cardHTML, screenRay, radecDir } from "./babylon.js";
import { buildBabylon, EXTRA_TEX, EXTRA_MAT, SM_BOX, NORTH, gridV, LANDMARKS, OVENS, SITE, riverE, riverW, QUARTERS, GATES } from "./babplan.js";
import { CARDS, CITY as CCARDS, MED, medToday } from "./babdata.js";
import { babDate, cune } from "./babcal.js";
import { buildLife, FEST } from "./bablife.js";
import { helloToday, akitu, sealIcon, skyWhen, progress, tiersOf, zigSVG } from "./babui.js";
import { PLANETS, CONST, skyCards, planetRaDec } from "./babsky.js";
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
  market: S('<path d="M3.5 10.5L5.5 5h13l2 5.5"/><path d="M3.5 10.5c0 1.5 1.2 2.5 2.8 2.5s2.8-1 2.8-2.5c0 1.5 1.2 2.5 2.9 2.5s2.9-1 2.9-2.5c0 1.5 1.2 2.5 2.8 2.5s2.8-1 2.8-2.5"/><path d="M5.5 13v7.5h13V13"/><path d="M10 20.5v-4.5h4v4.5"/>'),
  sky: S('<path d="M16.5 3.5a7.5 7.5 0 1 0 4 13.6A8.5 8.5 0 0 1 16.5 3.5z"/><path d="M6 4.5l.7 1.6 1.6.7-1.6.7L6 9.1l-.7-1.6-1.6-.7 1.6-.7z" fill="currentColor" stroke-width=".7"/><circle cx="10.5" cy="13" r=".9" fill="currentColor" stroke="none"/><circle cx="4.5" cy="15.5" r=".8" fill="currentColor" stroke="none"/>'),
  flask: S('<path d="M9.5 3h5"/><path d="M10.3 3v5.6L4.9 18.2A1.9 1.9 0 0 0 6.6 21h10.8a1.9 1.9 0 0 0 1.7-2.8l-5.4-9.6V3"/><path d="M7.2 14.5h9.6" stroke-width="1.3"/><circle cx="10.8" cy="17.4" r=".9" fill="currentColor" stroke="none"/><circle cx="13.9" cy="16.6" r=".7" fill="currentColor" stroke="none"/>'),
  jar: S('<path d="M9 3h6"/><path d="M10 3v2.6C7.4 6.8 5.8 9.4 5.8 12.4c0 3.3 1.9 6.3 4.3 8.1h3.8c2.4-1.8 4.3-4.8 4.3-8.1 0-3-1.6-5.6-4.2-6.8V3"/><path d="M6.8 8.6C5 8.3 4 9.2 4 10.6s1 2.4 2.2 2.4M17.2 8.6c1.8-.3 2.8.6 2.8 2s-1 2.4-2.2 2.4"/><path d="M7.4 12.6h9.2M8 15.4h8" stroke-width="1.2"/>'),
  seal: S('<ellipse cx="8.5" cy="5" rx="3.5" ry="1.4"/><path d="M5 5v9.5M12 5v9.5"/><path d="M5 14.5a3.5 1.4 0 0 0 7 0"/><path d="M12 9.5h8.5v10H8.5v-3"/><path d="M14.3 12.6h1.5M17.4 12.6h1M14.3 15.8h4.1" stroke-width="1.2"/>'),
  book: S('<path d="M3.5 5h5.8A2.7 2.7 0 0 1 12 7.7V20a2.2 2.2 0 0 0-2.2-2.2H3.5z"/><path d="M20.5 5h-5.8A2.7 2.7 0 0 0 12 7.7V20a2.2 2.2 0 0 1 2.2-2.2h6.3z"/>'),
  play: S('<rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="M10.2 9.2v5.6l4.6-2.8z"/>'),
  globe: S('<circle cx="12" cy="12" r="8.8"/><path d="M3.2 12h17.6"/><path d="M12 3.2c2.4 2.5 3.6 5.4 3.6 8.8s-1.2 6.3-3.6 8.8c-2.4-2.5-3.6-5.4-3.6-8.8S9.6 5.7 12 3.2z"/>'),
  refresh: S('<path d="M19.3 12.6A7.4 7.4 0 0 1 6.2 16.9"/><path d="M4.7 11.4A7.4 7.4 0 0 1 17.8 7.1"/><path d="M18.2 3.5v3.9h-3.9M5.8 20.5v-3.9h3.9"/>'),
  chev: S('<path d="M14.5 6l-6 6 6 6"/>'),
  rot: S('<path d="M5.6 15.7A7 7 0 1 1 18.4 15.7"/><path d="M21.6 14.4l-3.2 1.3-.7-3.6"/>'),   // ↻ (و↺ = نفسه بالمراية)
  recenter: S('<circle cx="12" cy="12" r="6.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/>'),
  plus: S('<path d="M12 5.5v13M5.5 12h13"/>'), minus: S('<path d="M5.5 12h13"/>'),
  star: S('<path d="M12.0 2.4L13.7 7.9L18.8 5.2L16.1 10.3L21.6 12.0L16.1 13.7L18.8 18.8L13.7 16.1L12.0 21.6L10.3 16.1L5.2 18.8L7.9 13.7L2.4 12.0L7.9 10.3L5.2 5.2L10.3 7.9z"/><circle cx="12" cy="12" r="1.6"/>'),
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
  ["الحياة اليومية", ["people", "tannur", "market", "akitu"]],
  ["سما بابل (MUL.APIN)", ["sky_jupiter", "sky_venus", "sky_mars", "sky_saturn", "sky_mercury", "sky_sin", "sky_mulmul", "sky_gu4anna", "sky_sipazianna", "sky_mastabba", "sky_urgula", "sky_absin", "sky_zibanna", "sky_girtab", "sky_luhunga", "sky_apin"]],
  ["كلمات بابل بالمنصة", ["t_feed", "t_lectures", "t_qbank", "t_info", "t_admin", "seal", "hello", "worldmap"]],
  ["الأحياء العشرة", ["q_eridu", "q_kadingirra", "q_shuanna", "q_newcity", "q_kullab", "q_tee", "q_bablug", "q_kumar", "q_tuba", "q_nux"]],
  ["أماكن رمزية بالمنصة", ["home", "asu", "stele"]],
];

/* ---------- 📍 الأماكن ---------- */
// at = مكان التسمية بالمشهد، cam = [عين، هدف] للطيران. need: "staff" | "hx"
const RM = (B) => (riverE(B) + riverW(B)) / 2;   // نص الفرات
const cam = (at, dx, dy, dz) => [[at[0] + dx, at[1] + dy, at[2] + dz], [at[0], Math.max(2, at[1] * 0.3), at[2]]];
export const PLACES = [
  { k: "gate", f: "التبليغات", n: "المنادي", s: "بوابة عشتار · التبليغات", ic: "gate", at: [0, 26, 6], cam: [[46, 44, -118], [0, 11, 4]] },
  { k: "lectures", f: "المحاضرات", n: "بيت الألواح", s: "معبد نابو · المحاضرات", ic: "tablet", at: [SITE.nabu[0] < -38 ? SITE.nabu[0] : -38, 16, SITE.nabu[1]] },
  { k: "qbank", f: "بنك الأسئلة", n: "المسلّة", s: "بنك الأسئلة", ic: "stele", at: [60, 15, 520] },
  { k: "study", f: "الزون", n: "الزقّورة", s: "برج بابل · الزون", ic: "zig", at: [SITE.zig[0], 100, SITE.zig[1]], cam: [[SITE.zig[0] + 150, 175, SITE.zig[1] - 230], [SITE.zig[0], 40, SITE.zig[1]]] },
  { k: "info", f: "دراستي", n: "بيتك", s: "دراستي", ic: "house", at: [152, 12, 455] },
  { k: "tickets", f: "طلباتي", n: "السوق", s: "sūqu · طلباتك للممثلية", ic: "market", at: [-72, 10, 955], cam: [[-12, 58, 880], [-72, 4, 955]] },
  { k: "music", f: "الأصوات", n: "الفرات", s: "الموسيقى والأصوات", ic: "river", at: [RM(120), 6, 120], cam: [[RM(120) + 120, 70, 10], [RM(120), 0, 140]] },
  { k: "hx", f: "Hx50", n: "بيت الآسو", s: "Hx50 · الهستري", ic: "herb", at: [84, 12, 290], need: "hx" },
  { k: "admin", f: "الإدارة", n: "القصر الجنوبي", s: "الإدارة", ic: "palace", at: [-168, 24, 64], cam: [[-96, 120, -70], [-168, 8, 86]], need: "staff" },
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
    // 🎬 الشمس واطية (الصبح الباكر والعصر): الشمس ورا الكاميرا من صفحة، فالواجهات تتوهّج بضوها الدافي بدل ما نباوع عكس الضو
    const a = Math.atan2(s[0], s[2]), low = s0 === k.sun && s0[1] < 0.3, c = (low ? [a - 0.75, a + 0.75] : [a + Math.PI - 0.75, a + Math.PI + 0.75]).map(wrap);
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
const vis = () => C && C.on && !document.hidden && !document.documentElement.classList.contains("nf-on");   // 🎆 ألعاب رأس السنة فوكاها ← المدينة توگف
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
  festNow(); hud(); labels(); requestAnimationFrame(() => C && C.root.classList.add("in"));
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
  C.root.remove(); removeEventListener("resize", C.resize); removeEventListener("pointermove", C.pm); removeEventListener("pointerup", C.pu); removeEventListener("pointercancel", C.pu); document.removeEventListener("visibilitychange", C.onVis); document.removeEventListener("mucom50:babsnd", C.onSnd); document.removeEventListener("keydown", C.onKey); document.removeEventListener("keyup", C.onKey); FX.amb(null); C = null;
}
async function mount(ctx) {
  const root = document.createElement("div"); root.id = "bab-city"; root.className = "bc"; root.dir = "rtl";
  root.setAttribute("role", "region"); root.setAttribute("aria-label", "مدينة بابل — اختار مكان");
  root.innerHTML = `<canvas aria-hidden="true"></canvas><div class="bc-vig"></div>
    <div class="bc-sky" hidden><svg class="bcs-l" aria-hidden="true"></svg><div class="bcs-n"></div><p class="bcs-h">اسحب حتى تتلفّت بالسما · دوس على أي اسم</p></div><div class="bc-labels"></div>
    <div class="bc-top"><div class="bc-date"></div></div>
    <div class="bc-tools"><button type="button" class="bc-seal" data-bc="seal" aria-label="ختمك الأسطواني">${sealIcon()}</button><button type="button" class="bc-tb" data-bc="map" aria-pressed="false" aria-label="خريطة الأحياء والبوابات">${IC.map}</button><button type="button" class="bc-tb bc-skyb" data-bc="sky" aria-pressed="false" aria-label="سما بابل بالليل">${IC.sky}</button><button type="button" class="bc-tb bc-snd" data-bc="snd" aria-label="أصوات بابل">${IC.mute}</button><button type="button" class="bc-tb bc-home" data-bc="home" aria-label="رجوع لمنظر المدينة">${IC.home}</button></div>
    <div class="bc-hw"><div class="bc-hello"></div></div>
    <div class="bc-chips" role="group" aria-label="اليوم ببابل"></div>
    <div class="bc-nav" role="group" aria-label="التحرك بالمدينة">
      <div class="bc-zm"><button type="button" data-nav="zi" aria-label="قرّب" title="قرّب">${IC.plus}</button><button type="button" data-nav="zo" aria-label="بعّد" title="بعّد">${IC.minus}</button></div>
      <div class="bc-pad" dir="ltr">
        <button type="button" class="bn-r bn-rl" data-nav="rl" aria-label="لف المدينة عكس الساعة" title="لف">${IC.rot}</button><button type="button" class="bn-u" data-nav="up" aria-label="لكدّام" title="لكدّام">${IC.chev}</button><button type="button" class="bn-r" data-nav="rr" aria-label="لف المدينة ويا الساعة" title="لف">${IC.rot}</button>
        <button type="button" data-nav="lf" aria-label="يسار" title="يسار">${IC.chev}</button><button type="button" class="bn-c" data-nav="home" aria-label="رجّع المنظر الأول" title="المنظر الأول">${IC.recenter}</button><button type="button" class="bn-rt" data-nav="rt" aria-label="يمين" title="يمين">${IC.chev}</button>
        <i></i><button type="button" class="bn-d" data-nav="dn" aria-label="لورا" title="لورا">${IC.chev}</button><i></i>
      </div>
    </div>
    <div class="bc-dock">
      <button type="button" data-bc="menu">${IC.tablets}<span>الألواح · دليل المدينة</span></button>
      <button type="button" class="bc-out" data-bc="exit">${IC.home}<span>رجوع للمنصة</span></button>
    </div><div class="bg-card bc-card" hidden></div>`;
  document.body.appendChild(root);
  let map0 = false; try { map0 = localStorage.getItem("mucom50.bab.map") === "1"; } catch {}
  const S0 = { root, cv: root.querySelector("canvas"), ctx, on: false, raf: 0, cam: { ...HOME, t: HOME.t.slice(), yaw: sunYaw() }, flyT: null, look: null, sc: null, flat: false, t0: performance.now(), d0: performance.now(), q: null, sq: { fovX: 40, near: 2, far: 9000 }, map: map0, focus: null, lastCam: null, nav: null };
  S0.yaw0 = S0.cam.yaw; C = S0;
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act],[data-bc],[data-place],[data-card]"); if (!b) return; e.preventDefault();
    const S = C || S0, k = b.dataset.bc;
    if (b.dataset.act) { closeCard(true); return S.ctx.go(b.dataset.act); }   // زر بالبطاقة (مثلاً: دوّر بالمنصة)
    if (b.dataset.place) return goPlace(b.dataset.place, S);
    if (b.dataset.card) return focusOn(b.dataset.card);
    if (k === "map") return toggleMap();
    if (k === "home") return goHome();
    if (k === "snd") return FX.set(!FX.isOn());
    if (k === "sky") { FX.play("tap"); return S.sky ? goHome() : skyEnter(); }
    if (k === "hello" || k === "med") { FX.play("seal"); return openCard(k === "med" ? "med_" + medToday().k : "hello"); }
    if (k === "akitu") return akituGo();
    if (k === "zig") return S.ctx.go("progress");
    if (k === "exam") { FX.play("tap"); return import("./spot.js").then((m) => m.openSpot(b.dataset.sp)).catch(() => {}); }   // 🧫 خانة الامتحان العملي
    S.ctx.go(k);
  });
  // 🕹️ الأسهم: ضغطة = خطوة، والضغط المطوّل يضل يحرّك لحد ما تشيل إصبعك
  const nav = root.querySelector(".bc-nav");
  nav.addEventListener("pointerdown", (e) => { const b = e.target.closest("[data-nav]"); if (!b) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} b.classList.add("on"); navStart(b.dataset.nav); });
  const navUp = (e) => { const b = e.target.closest && e.target.closest("[data-nav]"); if (b) b.classList.remove("on"); navStop(); };
  nav.addEventListener("pointerup", navUp); nav.addEventListener("pointercancel", navUp); nav.addEventListener("lostpointercapture", navUp);
  nav.addEventListener("click", (e) => { const b = e.target.closest("[data-nav]"); if (!b) return; e.preventDefault(); e.stopPropagation(); if (e.detail === 0) { navStart(b.dataset.nav); navStop(); } });   // كيبورد أو قارئ شاشة: خطوة
  nav.addEventListener("contextmenu", (e) => e.preventDefault());
  // ⌨️ بالحاسبة: الأسهم تحرّك، + و− تقرّب وتبعّد، [ و] تلف، Home = المنظر الأول
  S0.onKey = (e) => {
    const k = NAVK[e.key]; if (!k || !C || !C.on || e.altKey || e.ctrlKey || e.metaKey) return;
    if (document.querySelector("#sheet-root.open,.bab-gate") || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || "") || (e.target && e.target.isContentEditable)) return;
    e.preventDefault(); if (e.type === "keyup") navStop(); else if (!e.repeat) navStart(k);
  };
  document.addEventListener("keydown", S0.onKey); document.addEventListener("keyup", S0.onKey);
  // سحب = تلفّت، إصبعين = تقريب/تبعيد ولف، دوسة = بطاقة البناية
  const pts = new Map(); let dn = null, two = null;
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }, ang = () => { const [a, b] = [...pts.values()]; return Math.atan2(b.y - a.y, b.x - a.x); };
  S0.cv.addEventListener("pointerdown", (e) => {
    if (C.flyT) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { dn = null; two = C.sky ? null : { d: dist(), a: ang(), cd: C.cam.d, yaw: C.cam.yaw }; }
    else if (pts.size === 1) dn = { x: e.clientX, y: e.clientY, yaw: C.cam.yaw, pitch: C.cam.pitch, sy: C.sky ? C.sky.yaw : 0, sp: C.sky ? C.sky.pitch : 0, t: performance.now(), moved: 0 };
  });
  S0.pm = (e) => {
    if (!C || !pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (two && pts.size === 2) { C.cam.d = clamp(two.cd * two.d / Math.max(20, dist()), 26, 2600); C.cam.yaw = two.yaw - (ang() - two.a); return; }
    if (!dn) return; dn.moved = Math.max(dn.moved, Math.hypot(e.clientX - dn.x, e.clientY - dn.y));
    if (C.sky) { C.sky.yaw = dn.sy + (e.clientX - dn.x) * 0.004; C.sky.pitch = clamp(dn.sp + (e.clientY - dn.y) * 0.004, 0.02, 1.35); return; }   // 🌌 تتلفّت بالسما
    C.cam.yaw = dn.yaw - (e.clientX - dn.x) * 0.005; C.cam.pitch = clamp(dn.pitch + (e.clientY - dn.y) * 0.003, 0.3, 1.32);
  };
  S0.pu = (e) => {
    if (!C) return; const tap = dn && dn.moved < 8 && performance.now() - dn.t < 400 && pts.size === 1 && pts.has(e.pointerId);
    pts.delete(e.pointerId); if (pts.size < 2) two = null; if (!pts.size) dn = null;
    if (tap && !C.sky) tapAt(e.clientX, e.clientY);
  };
  S0.cv.addEventListener("wheel", (e) => { e.preventDefault(); if (C.sky) return; C.cam.d = clamp(C.cam.d * Math.exp(e.deltaY * 0.0012), 26, 2600); }, { passive: false });
  addEventListener("pointermove", S0.pm); addEventListener("pointerup", S0.pu); addEventListener("pointercancel", S0.pu);
  S0.resize = () => { size(); requestAnimationFrame(reserve); }; addEventListener("resize", S0.resize);
  S0.onVis = () => { if (vis()) loop(); }; document.addEventListener("visibilitychange", S0.onVis);
  S0.onSnd = () => { sndIcon(); ambNow(); }; document.addEventListener("mucom50:babsnd", S0.onSnd);
  try {
    const q = await quality(); S0.q = q; S0.sq = { ...q, fog: 0.00013, fovX: 40, near: 2, far: 9000, exp: 0.93, aoH: 3, north: NORTH, decK: 0.55, sm: q.tier >= 1 ? 2048 : 1024, smBox: SM_BOX, extraTex: EXTRA_TEX, extraMat: EXTRA_MAT }; size();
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
  const t0 = [(Math.min(...X) + Math.max(...X)) / 2, 0, (Math.min(...Z) + Math.max(...Z)) / 2];
  const r = C.root.getBoundingClientRect(), w = r.width || 390, h = r.height || 844;
  const nv = C.root.querySelector(".bc-nav"), nr = nv && nv.getBoundingClientRect(), m = 26;   // 🕹️ ولا مكان تحت الأسهم
  const free = (s) => !nr || !nr.width || s[0] < nr.left - r.left - m || s[0] > nr.right - r.left + m || s[1] < nr.top - r.top - m || s[1] > nr.bottom - r.top + m;
  // أقرب بعد يخلي كل الأماكن تبين؛ وإذا الأسهم مغطية شي، الهدف يتزحزح شوية (لورا = المدينة تصعد، يمين = تروح يسار) بدل ما نبعّد هواي
  const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const SH = [[0, 0], [-0.05, 0], [0, 0.05], [-0.05, 0.05], [-0.1, 0], [-0.1, 0.05], [0, 0.1], [-0.05, 0.1], [-0.1, 0.1], [-0.15, 0.05], [-0.15, 0.1]];
  for (let d = 560; d <= 1800; d += 40) for (const [sf, sr] of SH) {
    const t = [t0[0] + (fx * sf + rx * sr) * d, 0, t0[2] + (fz * sf + rz * sr) * d], o = { t, d, yaw, pitch: HOME.pitch }, VP = viewProj(orbit(o), w, h, C.sq);
    if (ps.every((p) => { const s = project(VP, p.at, w, h); return s && s[0] > w * 0.12 && s[0] < w * 0.88 && s[1] > h * 0.25 && s[1] < h * 0.8 && free(s); })) return o;   // تحت التحية وفوك الشرايط
  }
  return { t: t0, d: 1400, yaw, pitch: HOME.pitch };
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
  if (k.startsWith("sky_")) return C.sky && isNight() ? skyAim(k) : skyEnter(k);   // 🌌 الكواكب والأبراج
  if (k === "akitu" && C.fest) return akituGo();
  skyOff(); C.follow = null;
  let t, d;
  if (k === "market") { const p = PLACES.find((x) => x.k === "tickets"); t = [p.at[0], 2, p.at[2]]; d = 150; }
  else if (k.startsWith("q_")) { const p = QUARTERS[k.slice(2)]; if (!p) return; t = [p[0], 0, p[1]]; d = 620; }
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
  setTimeout(() => { if (C && C.focus === k && !(C.flyT && C.flyT.go)) { openCard(k); FX.play("seal"); } }, 420);
}
function goHome(yaw) { if (!C) return; skyOff(); C.follow = null; C.focus = null; C.nav = null; C.root.classList.remove("focused"); closeCard(true); FX.play("whoosh", { d: 1 }); if (C.sc && !C.flat) flyCam(homeCam(yaw == null ? C.cam.yaw : yaw), 1.0); }
// 🕹️ التحرك بالأسهم: الهدف يمشي على الأرض حسب اتجاه الكاميرا، واللف والتقريب نفس السحب والإصبعين
//   ضغطة قصيرة = خطوة (حركة ≥ 260ms)، والمطوّلة تضل تتحرك. السرعة نسبة للبعد: نفس الإحساس قريب وبعيد.
const NAV = { up: [0, 1], dn: [0, -1], lf: [-1, 0], rt: [1, 0] };
const NAVK = { ArrowUp: "up", ArrowDown: "dn", ArrowLeft: "lf", ArrowRight: "rt", "+": "zi", "=": "zi", "-": "zo", "_": "zo", "[": "rl", "]": "rr", Home: "home" };
let BOUND = null;
const bounds = () => BOUND || (BOUND = (() => { const X = [], Z = []; for (const v of Object.values(SITE)) { X.push(v[0]); Z.push(v[1]); } for (const p of PLACES) { X.push(p.at[0]); Z.push(p.at[2]); } return [Math.min(...X) - 350, Math.max(...X) + 350, Math.min(...Z) - 350, Math.max(...Z) + 350]; })());
function navStart(k) {
  if (!C || !C.sc || C.flat || C.sky || C.flyT) return;
  if (k === "home") return goHome(C.yaw0);
  const now = performance.now();
  if (!C.follow) C.cam.yaw += Math.sin((now - C.d0) / 9000) * 0.05;   // التمايل يدخل بالزاوية (بلا قفزة)
  C.follow = null; C.d0 = now; closeCard(true);
  C.nav = { k, t0: now, last: now, end: Infinity }; loop();
}
function navStop() { if (C && C.nav && C.nav.end === Infinity) C.nav.end = Math.max(performance.now(), C.nav.t0 + 260); }
function navStep(now) {
  const n = C.nav, c = C.cam, t = Math.min(now, n.end), dt = Math.min(0.12, Math.max(0, (t - n.last) / 1000)); n.last = t; C.d0 = now;
  if (NAV[n.k]) {
    const [sx, sf] = NAV[n.k], v = c.d * 0.8 * dt, B = bounds();
    const dx = (Math.cos(c.yaw) * sx - Math.sin(c.yaw) * sf) * v, dz = (-Math.sin(c.yaw) * sx - Math.cos(c.yaw) * sf) * v;   // يمين الشاشة / لكدّام
    c.t = [clamp(c.t[0] + dx, B[0], B[1]), c.t[1], clamp(c.t[2] + dz, B[2], B[3])];
  } else if (n.k === "zi" || n.k === "zo") c.d = clamp(c.d * Math.exp((n.k === "zi" ? -1.1 : 1.1) * dt), 26, 2600);
  else if (n.k === "rl" || n.k === "rr") c.yaw += (n.k === "rl" ? -0.95 : 0.95) * dt;
  if (now >= n.end) C.nav = null;
}
/** للتجربة: وين الكاميرا هسة */
export function camState() { return C && C.cam ? { t: C.cam.t.slice(), d: C.cam.d, yaw: C.cam.yaw, fly: !!C.flyT, nav: !!C.nav, flat: !!C.flat, yaw0: C.yaw0 } : null; }
function toggleMap() { FX.play("tap"); C.map = !C.map; try { localStorage.setItem("mucom50.bab.map", C.map ? "1" : "0"); } catch {} labels(); }
// طيران بين وضعين للكاميرا الدوّارة (orbit)، ومن مكانها الحالي بالضبط
function endFly(f, now = performance.now()) { if (!C || C.flyT !== f) return; C.flyT = null; C.root.classList.remove("flying"); if (f.cam) C.cam = f.cam; C.lastCam = f.b; C.d0 = now; setTimeout(() => f.done && f.done(), 30); }
function stopFly() { const f = C && C.flyT; if (!f) return; C.flyT = null; C.root.classList.remove("flying"); if (f.cam) C.cam = f.cam; }   // يقطع الطيران من مكان الكاميرا هسة (بدون done)
function startFly(f) { C.flyT = f; C.root.classList.add("flying"); loop(); setTimeout(() => endFly(f), f.dur + 900); }   // 🛟 حارس: إذا الرسم ما لحگ، الطيران يخلص وحده والتنقّل ما يعلك
function flyCam(nc, dur) { const a = C.lastCam || orbit(C.cam), b = orbit(nc); startFly({ a, b, cam: nc, t0: performance.now(), dur: dur * 1000, done: null }); }
const SKYC = skyCards(), MEDC = Object.fromEntries(MED.map((m) => ["med_" + m.k, m]));
function openCard(k) {
  if (k === "sky_day") SKYC.sky_day.now = `السما تطلع بعد الغروب — اليوم تبين النجوم تقريباً من الساعة ${skyWhen().txt}.`;
  const cards = { ...CCARDS, ...SKYC, ...MEDC, gate: CARDS.gate, street: CARDS.street }, el = C.root.querySelector(".bc-card"); if (!cards[k] || !el) return;
  el.innerHTML = cardHTML(k, cards); el.hidden = false; C.root.classList.add("carded"); el.querySelector(".bg-x").onclick = () => closeCard();
}
function closeCard(quiet) { const el = C && C.root.querySelector(".bc-card"); if (el && !el.hidden) { el.hidden = true; C.root.classList.remove("carded"); if (!quiet) FX.play("close"); } }
function goPlace(k, S = C) {
  const p = PLACES.find((x) => x.k === k); if (!p || !S) return;
  if (S.flyT && S.flyT.go) return;   // رايح لمكان هسة: أول دوسة تفوز
  if (S !== C || S.flat || !S.sc) return S.ctx.go(k);   // المشهد بعده ما جهز (أو ماكو WebGL): افتح القسم على طول
  stopFly();   // ✋ دوسة وكت الطيران (الرجعة للجو، معلم، السما) ما تنبلع: الكاميرا تلف من مكانها هسة للمكان
  closeCard(); skyOff(); C.follow = null; C.back = k; FX.play("tap"); FX.play("whoosh", { d: 1.05 }); fly(null, p, 1.05, () => FX.doors(() => C && C.ctx.go(k)));
  if (C.flyT) C.flyT.go = k;
}
// طيران بين وضع المدينة (من الجو) ومكان
function fly(from, to, dur, done) {
  const P = (x) => (x ? { e: x.cam[0], c: x.cam[1] } : null);
  const a = from ? P(PLACES.find((x) => x.k === from)) : (C.lastCam || orbit(C.cam)), b = to ? P(to) : orbit(C.cam);
  if (!a || !b) return done && done();
  startFly({ a, b, t0: performance.now(), dur: dur * 1000, done });
}
function camNow(now) {
  if (C.flyT) {
    const f = C.flyT, k = clamp((now - f.t0) / f.dur, 0, 1), s = ease(k), hop = Math.sin(k * Math.PI) * 60 * (1 - Math.abs(f.a.e[1] - f.b.e[1]) / 400);
    const e = lerp3(f.a.e, f.b.e, s); e[1] += Math.max(0, hop);
    const c = lerp3(f.a.c, f.b.c, s);
    if (k >= 1) endFly(f, now);
    return { e, c };
  }
  if (C.sky) return skyCam();
  if (C.follow === "fest") { const z = festZ(now), o = C.followOff || [0, 0]; if (z != null) C.cam.t = [o[0], 1.6, z + o[1]]; }   // 🎉 الكاميرا تمشي ويا الموكب
  // هدوء: الكاميرا تتمايل شوية حول المدينة (تبدي من صفر بعد كل طيران — بلا قفزة)
  const drift = C.follow || C.nav ? 0 : Math.sin((now - C.d0) / 9000) * 0.05;
  return orbit({ ...C.cam, yaw: C.cam.yaw + drift });
}
function loop() {
  if (!C || C.raf || C.flat) { if (C && C.flat) labels(); return; }
  let last = 0;
  const step = (now) => {
    if (!vis()) { C && (C.raf = 0); return; }
    C.raf = requestAnimationFrame(step);
    if (!C.sc) return;
    if (now - last < (C.flyT || C.nav ? 15 : 33)) return; last = now;   // 30 إطار بالثانية يكفي للمدينة، والطيران والأسهم أنعم
    if (C.nav) navStep(now);
    const cam = camNow(now); C.lastCam = cam;
    C.VP = C.sc.draw(cam, (now - C.t0) / 1000, 0); place(cam); if (C.sky && !C.flyT) skyPlace();
  };
  C.raf = requestAnimationFrame(step);
}
/* ---------- 🏷️ التسميات (فوك البنايات) ---------- */
function allowed(p) { const x = C.ctx; return !p.need || (p.need === "staff" ? x.staff : p.need === "hx" ? x.hx : true); }
function labels() {
  const L = C.root.querySelector(".bc-labels"), n = C.ctx.badge ? C.ctx.badge() : 0, B = badges(n);
  L.innerHTML = PLACES.filter(allowed).map((p) => { const x = B[p.k]; return `<button type="button" class="bc-pl" data-place="${p.k}" aria-label="${esc(p.f)} — ${esc(p.n)}" title="${esc(p.n)} · ${esc(p.s)}" style="--d:${PLACES.indexOf(p) * 60}ms">
    <i>${IC[p.ic]}${x ? `<em class="${x[2] || ""}" aria-label="${x[0]} ${x[1]}">${cune(x[0])}<span>${x[0]}</span></em>` : ""}</i><span><b>${esc(p.f)}</b><small>${esc(p.n)}</small></span></button>`; }).join("")
    + (C.map && !C.flat ? Object.entries(QN).map(([k, nm], i) => `<button type="button" class="bc-q" data-card="q_${k}" data-qk="${k}" style="--d:${i * 40}ms"><b>${esc(nm)}</b></button>`).join("")
      + GATES.map(([k], i) => `<button type="button" class="bc-q g" data-card="${k}" data-gk="${k}" style="--d:${200 + i * 40}ms">${IC.gate}<b>${esc(GN[k])}</b></button>`).join("") : "");
  const mb = C.root.querySelector('[data-bc="map"]'); if (mb) mb.setAttribute("aria-pressed", C.map ? "true" : "false");
}
// 𒐕 الأرقام بالمسماري فوك الأماكن: تبليغات جديدة، ردود جديدة على طلباتك، أسئلة للمراجعة (كلها من التلفون)
function badges(n) {
  const o = {}; if (n) o.gate = [n, "تبليغ جديد"];
  try { const r = +localStorage.getItem("mucom50.newReplies") || 0; if (r) o.tickets = [r, "رد جديد"]; } catch {}
  try { const q = (JSON.parse(localStorage.getItem("mucom50.qprog") || "{}").q) || {}, w = Object.values(q).filter((x) => x && x.wrong).length; if (w) o.qbank = [w, "سؤال للمراجعة", "n"]; } catch {}
  return o;
}
const GAT = Object.fromEntries(GATES);
// 📍 كل مكان علامة: أيقونة مدوّرة على البناية بالضبط، واسمه سطر واحد تحتها — وإذا يركب على علامة ثانية أو على الواجهة: فوكها،
//    وإذا بعد يركب تبقى الأيقونة بس (الاسم بالـ aria وبالدوسة). الأقرب أولى. بلا صناديق ولا خيوط.
function place() {
  if (!C.VP) return; const r = C.root.getBoundingClientRect(), w = r.width, h = r.height, items = [], put = [];
  C.root.querySelectorAll(".bc-pl").forEach((el) => {
    const p = PLACES.find((x) => x.k === el.dataset.place), s = project(C.VP, p.at, w, h);
    if (!s || s[0] < -30 || s[0] > w + 30 || s[1] < 60 || s[1] > h - 60) { el.style.visibility = "hidden"; return; }
    if (!el._w) { el.classList.remove("nm-off", "nm-up", "nm-l", "nm-r"); el._w = el.offsetWidth || 70; el._h = el.offsetHeight || 52; }
    const k = clamp(1.12 - s[2] / 3600, 0.86, 1.04);
    items.push({ el, x: s[0], y: s[1], z: s[2], k, w: el._w * k, h: el._h * k });
  });
  items.sort((a, b) => a.z - b.z);
  const R = C.res || []; for (const q of R) if (q[4] === "bot") put.push(q);
  C.root.querySelectorAll(".bc-q").forEach((el) => {
    const q = el.dataset.qk ? QUARTERS[el.dataset.qk] : null, p = q ? [q[0], 6, q[1]] : GAT[el.dataset.gk], s = p && project(C.VP, p, w, h);
    if (!s || s[0] < 0 || s[0] > w || s[1] < 80 || s[1] > h - 96) { el.style.visibility = "hidden"; return; }
    if (!el._w) el._w = el.offsetWidth || 70; const x = clamp(s[0], el._w / 2 + 6, w - el._w / 2 - 6);
    el.style.visibility = ""; el.style.transform = `translate(${(x - w / 2).toFixed(1)}px,${s[1].toFixed(1)}px) translate(-50%,-50%)`;
  });
  const col = R.find((q) => q[4] === "col"), ov = (a, b, m) => a[0] < b[2] + m && a[2] > b[0] - m && a[1] < b[3] + m && a[3] > b[1] - m;
  const ui = (b) => R.some((q) => q[4] !== "bot" && ov(b, q, 0));
  // ١) الأيقونات أول شي: كل مكان إله أيقونة على بنايته (تختفي بس إذا تحت التاريخ/التحية)
  const P = [];
  for (const it of items) {
    const M = 34 * it.k, half = Math.max(M, it.w) / 2;
    let cx = clamp(it.x, half + 6, w - half - 6);
    if (col && it.y - M / 2 < col[3] + 4 && cx - half < col[2] + 4) cx = Math.min(w - half - 6, col[2] + 4 + half);   // جنب عمود الأدوات: يمينه
    const med = [cx - M / 2, it.y - M / 2, cx + M / 2, it.y + M / 2];
    if (ui(med)) { it.el.style.visibility = "hidden"; continue; }
    P.push({ it, cx, M, med });
  }
  // ٢) الأسماء: تحت الأيقونة، وإذا تركب على أيقونة/اسم/الواجهة فوكها أو يسارها أو يمينها، وإلا الأيقونة وحدها.
  //    نجرّب ترتيبين (الأقرب أول، والأضيق مكاناً أول) وناخذ اللي يخفي أقل أسماء؛ وكل اسم يفضّل مكانه السابق (بلا رجفة وانت تتحرك)
  const base = put.concat(P.map((o) => o.med));
  const cand = P.map(({ it, cx, M, med }) => {
    const nh = it.h - M, nw = it.w, sh = Math.max(nh, 22 * it.k), cy = it.y;
    const B = { dn: [cx - nw / 2, med[3], cx + nw / 2, med[3] + nh], up: [cx - nw / 2, med[1] - nh, cx + nw / 2, med[1]],
      l: [med[0] - 4 - nw, cy - sh / 2, med[0] - 4, cy + sh / 2], r: [med[2] + 4, cy - sh / 2, med[2] + 4 + nw, cy + sh / 2] };   // l/r: الاسم يسار/يمين الأيقونة
    const ok = (b) => b[0] > 2 && b[2] < w - 2 && !base.some((q) => q !== med && ov(b, q, 2)) && !ui(b);
    const ms = ["dn", "up", "l", "r"].filter((m) => ok(B[m])), pv = it.el._m;
    if (pv && ms.includes(pv)) { ms.splice(ms.indexOf(pv), 1); ms.unshift(pv); }
    return { it, cx, B, ms };
  });
  const run = (order) => { const used = [], res = new Map(); let off = 0; for (const c of order) { const m = c.ms.find((x) => !used.some((q) => ov(c.B[x], q, 2))); if (m) used.push(c.B[m]); else off++; res.set(c, m || "off"); } return { res, off }; };
  let best = run(cand);
  if (best.off) { const alt = run(cand.slice().sort((a, b) => a.ms.length - b.ms.length)); if (alt.off < best.off) best = alt; }
  for (const c of cand) {
    const { it, cx } = c, mode = best.res.get(c), el = it.el; el._m = mode === "off" ? null : mode;
    el.classList.toggle("nm-up", mode === "up"); el.classList.toggle("nm-l", mode === "l"); el.classList.toggle("nm-r", mode === "r"); el.classList.toggle("nm-off", mode === "off");
    el.style.visibility = "";
    const tr = mode === "up" ? "-50%,calc(17px - 100%)" : mode === "l" ? "calc(17px - 100%),-50%" : mode === "r" ? "-17px,-50%" : "-50%,-17px";
    el.style.transform = `translate(${(cx - w / 2).toFixed(1)}px,${it.y.toFixed(1)}px) translate(${tr}) scale(${it.k.toFixed(3)})`;
  }
}
/* ---------- 📅 فوك: التاريخ البابلي، الختم، والتحية ---------- */
const WD = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
function hud() {
  const b = babDate(), now = new Date(), x = C.ctx;
  const dEl = C.root.querySelector(".bc-date");
  dEl.innerHTML = `<b><span class="bc-cn">${cune(b.day, `اليوم ${b.day}`)}</span> ${b.day} ${esc(b.name)}</b><small>${WD[now.getDay()]} ${now.toLocaleDateString("ar-IQ-u-nu-latn", { day: "numeric", month: "long" })}${b.night ? " · بعد الغروب" : ""}</small>`;
  dEl.title = `${b.ak} — الشهر يبدي بأول هلال، واليوم البابلي يبدي من الغروب`;
  // 👑 التحية الأكدية (من رسائل بابل للملك — تتبدّل كل يوم)، وتحتها تحيتنا
  const [ak, ar] = helloToday(), hr = now.getHours(), g = hr < 12 ? "صباح الخير" : "مساء الخير";
  C.root.querySelector(".bc-hello").innerHTML = `<button type="button" class="bc-hi" data-bc="hello" aria-label="${esc(ar)} — ${g}${x.name ? `، ${esc(x.name)}` : ""}. شنو هاي التحية؟"><em dir="ltr">${esc(ak)}</em><b>«${esc(ar)}»</b></button>`;
  chips();
}
// 🎉 أكيتو، 🏔️ زقّورتك، 🏺 طب بابل اليوم
function chips() {
  const el = C.root.querySelector(".bc-chips"); if (!el) return;
  const a = akitu(), md = medToday(), sp = C.sp && C.sp[0];
  el.innerHTML = (sp ? `<button type="button" class="bc-chip bc-ex" data-bc="exam" data-sp="${esc(sp.id)}"><i class="bc-ci">${IC.flask}</i><span><b>${esc(sp.name)}</b><small>${esc(sp.sub)}</small></span></button>` : "")
    + (a ? `<button type="button" class="bc-chip bc-ak" data-bc="akitu"><i class="bc-ci">${IC.star}</i><span><b>${a.fest ? (a.fest === 1 ? "موكب أكيتو طالع هسة" : "موكب أكيتو راجع هسة") : "أكيتو — رأس السنة البابلية"}</b><small>${cune(a.day)} اليوم ${a.day} من 12${a.fest ? " · دوس وشوفه" : ""}</small></span></button>` : "")
    + `<button type="button" class="bc-chip bc-zg" data-bc="zig" aria-label="زقّورتك — تقدّمك"><span class="bc-zz">${C.zig || ""}</span><span><b>زقّورتك</b><small class="bc-zn">${C.zigN != null ? `${cune(C.zigN)} ${C.zigN} من 7` : "…"}</small></span></button>`
    + `<button type="button" class="bc-chip bc-md" data-bc="med"><i class="bc-ci">${IC.jar}</i><span><b>طب بابل اليوم</b><small dir="rtl">${esc(md.t)}</small></span></button>`;
  if (!C.zigP && (!C.zigAt || Date.now() - C.zigAt > 120000)) {
    C.zigP = progress().then((P) => { if (!C) return; C.zigAt = Date.now(); C.zig = zigSVG(P.all, `زقّورتك: ${tiersOf(P.all)} من 7`); C.zigN = tiersOf(P.all); const z = C.root.querySelector(".bc-zz"), zn = C.root.querySelector(".bc-zn"); if (z) z.innerHTML = C.zig; if (zn) zn.innerHTML = `${cune(C.zigN)} ${C.zigN} من 7`; })
      .catch(() => {}).finally(() => { if (C) C.zigP = null; });
  }
  if (!C.spP && !(C.ctx && C.ctx.guest) && (!C.spAt || Date.now() - C.spAt > 60000)) {
    const key = (L) => (L || []).map((x) => x.id + "|" + x.sub).join(",");
    C.spP = import("./spot.js").then((m) => m.activeSpots()).then((L) => { if (!C) return; const was = key(C.sp); C.sp = L || []; C.spAt = Date.now(); if (key(C.sp) !== was) chips(); })
      .catch(() => {}).finally(() => { if (C) C.spP = null; });
  }
  requestAnimationFrame(() => { hwFit(); reserve(); const c = C && C.root.querySelector(".bc-chips"); if (c) c.classList.toggle("ov", c.scrollWidth > c.clientWidth + 2); });
}
// المحجوز للواجهة: فوك (التاريخ، التحية، عمود الأدوات) وتحت (الشرايط وشريط الأدوات) — place() ما يحط أسماء تحتها
function reserve() {
  if (!C || !C.root) return; const r0 = C.root.getBoundingClientRect(), out = [];
  const add = (sel, kind, pad = 6) => { const e = C.root.querySelector(sel); if (!e) return; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return; out.push([r.left - r0.left - pad, r.top - r0.top - pad, r.right - r0.left + pad, r.bottom - r0.top + pad, kind]); };
  add(".bc-date", "top"); add(".bc-hw", "top"); add(".bc-tools", "col"); add(".bc-chips", "bot", 4); add(".bc-dock", "bot", 4); add(".bc-nav", "nav", 6);
  C.res = out;
}
// بدون WebGL: شبكة الأماكن تبدي تحت التحية بالضبط
function hwFit() {
  if (!C || !C.flat || !C.root) return; const hw = C.root.querySelector(".bc-hw"); if (!hw) return;
  const r = hw.getBoundingClientRect(), r0 = C.root.getBoundingClientRect(); if (!r.height) return;
  C.root.style.setProperty("--hwb", Math.round(r.bottom - r0.top + 12) + "px");
}
// 🎉 الموكب: باليوم 8 طالع لبرّه، وباليوم 11 راجع (لحد 2 الظهر)
function festNow() { const a = akitu(); C.fest = a ? a.fest : 0; if (C.sc && C.sc.fest) C.sc.fest(C.fest); if (!C.fest && C.follow === "fest") C.follow = null; }
// وين محفّة مردوخ هسه (نفس حساب ACT_VS)
function festZ(now = performance.now()) {
  if (!C || !C.fest) return null;
  const f = (((FEST.ph0 - 9 / FEST.L + FEST.rate * (now - C.t0) / 1000) % 1) + 1) % 1, g = C.fest === 1 ? f : 1 - f;
  return FEST.A[1] + (FEST.B[1] - FEST.A[1]) * g;
}
function akituGo() {
  if (!C) return;
  if (!C.fest || !C.sc || C.flat) { FX.play("seal"); return openCard("akitu"); }
  skyOff(); const z = festZ(); C.focus = "akitu"; C.root.classList.add("focused"); closeCard(true);
  // الكاميرا بنص شارع الموكب گدّام الموكب (شماله بيوم 8، جنوبه بيوم 11)، على 7 م و26 م بعيد عن محفّة مردوخ،
  //   وتباوع لتحت بزاوية تخلي الموكب بالثلث الفوكاني (البطاقة ما تغطيه)
  const yaw = C.fest === 1 ? Math.PI + 0.22 : 0.22, pitch = 0.62, D = 26, H = 7, dh = (H - 1.6) / Math.tan(pitch), d = Math.hypot(dh, H - 1.6), off = D - dh;
  C.followOff = [Math.sin(yaw) * off, Math.cos(yaw) * off]; C.follow = "fest"; flyCam({ t: [C.followOff[0], 1.6, z + C.followOff[1]], d, yaw, pitch }, 1.1); FX.play("whoosh", { d: 1.1 });
  setTimeout(() => { if (C && C.focus === "akitu") { openCard("akitu"); FX.play("seal"); } }, 600);
}

/* ---------- 🌌 سما بابل بالليل: الكواكب والأبراج بأسمائها البابلية وبمواقعها هسه ---------- */
const isNight = () => !!(C && C.sc && !C.flat && C.sc.light().night > 0.5);
const skyDir = (yaw, pitch) => [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
function skyCam() { const d = skyDir(C.sky.yaw, C.sky.pitch), e = C.sky.e; return { e: e.slice(), c: [e[0] + d[0] * 100, e[1] + d[1] * 100, e[2] + d[2] * 100] }; }
// اتجاهات كل شي بالسما هسه، بمحاور شبكة المدينة (نفس دوران الشمس والنجوم بالمشهد)
function skyObjs(t = Date.now()) {
  const g = (ra, dec) => { const v = radecDir(ra, dec, t); return gridV([v[0], v[1], v[2]]); };
  const out = PLANETS.map((p) => { const [ra, dec] = planetRaDec(p.k, t); return { k: "sky_" + p.k, v: g(ra, dec), w: 2.5, pl: p }; });
  for (const c of CONST) { const st = c.st.map(([ra, dec]) => g(ra, dec)), m = st.reduce((a, v) => [a[0] + v[0], a[1] + v[1], a[2] + v[2]], [0, 0, 0]), L = Math.hypot(m[0], m[1], m[2]) || 1; out.push({ k: "sky_" + c.k, v: m.map((x) => x / L), st, w: 2, c }); }
  const mo = C.sc.sky().moon; out.push({ k: "sky_sin", v: [mo[0], mo[1], mo[2]], w: 1.5, moon: true });
  return out;
}
function skyEnter(target) {
  if (!C || !C.sc || C.flat) return;
  if (!isNight()) { FX.play("seal"); return openCard(target && SKYC[target] ? target : "sky_day"); }
  C.follow = null; C.skyO = skyObjs(); C.skyT = Date.now();
  let yaw = 0, pitch = 0.6; const tg = target && C.skyO.find((o) => o.k === target);
  if (tg && tg.v[1] > 0.03) { yaw = Math.atan2(tg.v[0], tg.v[2]); pitch = clamp(Math.asin(tg.v[1]) - 0.3, 0.02, 1.2); }   // الشي فوك البطاقة
  else {   // نختار الجهة اللي بيها أكثر كواكب وأبراج فوك الأفق
    let bs = -1;
    for (let i = 0; i < 24; i++) {
      const y0 = (i / 24) * 6.2832; let sc = 0; const al = [];
      for (const o of C.skyO) { if (o.v[1] < 0.17 || o.v[1] > 0.93) continue; const dy = Math.abs(wrap(Math.atan2(o.v[0], o.v[2]) - y0)); if (dy < 0.5) { sc += o.w * (1 - dy * 1.2); al.push(Math.asin(o.v[1])); } }   // اللي يبين بالصورة (عرضها ~40°)
      if (sc > bs) { bs = sc; yaw = y0; al.sort((a, b) => a - b); pitch = al.length ? clamp(al[al.length >> 1] - 0.1, 0.32, 0.6) : 0.5; }   // برج بابل يبين تحت
    }
  }
  const Z = SITE.zig; C.sky = { e: [Z[0] - Math.sin(yaw) * 430, 30, Z[1] - Math.cos(yaw) * 430], yaw, pitch };   // واقف شمال/جنوب برج بابل، والبرج تحت بالصورة
  C.focus = "sky"; C.root.classList.add("focused", "skymode"); closeCard(true); skyBuild(); if (C.sc.starBoost) C.sc.starBoost(1);
  const sb = C.root.querySelector(".bc-skyb"); if (sb) sb.setAttribute("aria-pressed", "true");
  startFly({ a: C.lastCam || orbit(C.cam), b: skyCam(), t0: performance.now(), dur: 1400, done: tg ? () => { openCard(target); FX.play("seal"); } : null }); FX.play("whoosh", { d: 1.3 });
}
// تباوع لشي بالسما (وانت بوضع السما)
function skyAim(k) {
  const o = C.skyO && C.skyO.find((x) => x.k === k); if (!o || o.v[1] < 0.03) return openCard(k);
  const a = skyCam(); C.sky.yaw = Math.atan2(o.v[0], o.v[2]); C.sky.pitch = clamp(Math.asin(o.v[1]) - 0.3, 0.02, 1.25);   // الشي يطلع فوك البطاقة
  closeCard(true); startFly({ a, b: skyCam(), t0: performance.now(), dur: 700, done: () => { openCard(k); FX.play("seal"); } });
}
function skyOff() {
  if (!C || !C.sky) return; C.sky = null; C.root.classList.remove("skymode"); if (C.sc && C.sc.starBoost) C.sc.starBoost(0);
  const L = C.root.querySelector(".bc-sky"); if (L) L.hidden = true; const sb = C.root.querySelector(".bc-skyb"); if (sb) sb.setAttribute("aria-pressed", "false");
}
function skyBuild() {
  const L = C.root.querySelector(".bc-sky"); if (!L) return;
  L.querySelector(".bcs-n").innerHTML = C.skyO.map((o) => o.pl ? `<button type="button" class="bcs-p" data-card="${o.k}" data-sk="${o.k}"><i>${o.pl.sym}</i><b>${esc(o.pl.ar)}</b><small dir="auto">${esc(o.pl.bab)}</small></button>`
    : o.c ? `<button type="button" class="bcs-c" data-card="${o.k}" data-sk="${o.k}"><b>${esc(o.c.sh)}</b><small dir="ltr">${esc(o.c.ak)}</small></button>`
    : `<button type="button" class="bcs-p m" data-card="sky_sin" data-sk="sky_sin"><i>☾</i><b>سين</b><small>القمر</small></button>`).join("");
  C.skyEl = {}; L.querySelectorAll("[data-sk]").forEach((el) => { C.skyEl[el.dataset.sk] = el; });
  L.hidden = false;
}
function skyPlace() {
  const L = C.root.querySelector(".bc-sky"); if (!L || L.hidden || !C.VP || !C.lastCam) return;
  if (Date.now() - C.skyT > 20000) { C.skyO = skyObjs(); C.skyT = Date.now(); }
  const r = C.root.getBoundingClientRect(), w = r.width, h = r.height, e = C.lastCam.e;
  const P = (v) => v[1] > 0.01 ? project(C.VP, [e[0] + v[0] * 400, e[1] + v[1] * 400, e[2] + v[2] * 400], w, h) : null;
  let lines = "";
  for (const o of C.skyO) {
    const el = C.skyEl[o.k]; if (!el) continue;
    const s = o.v[1] > 0.03 ? P(o.v) : null;
    if (!s || s[0] < -30 || s[0] > w + 30 || s[1] < 60 || s[1] > h - 96) { el.style.visibility = "hidden"; continue; }
    el.style.visibility = ""; el.style.transform = `translate(${s[0].toFixed(1)}px,${s[1].toFixed(1)}px) translate(-50%,${o.c ? "-50%" : "9px"})`;
    if (o.c) for (const [a, b] of o.c.ln) { const pa = P(o.st[a]), pb = P(o.st[b]); if (pa && pb) lines += `<line x1="${pa[0].toFixed(1)}" y1="${pa[1].toFixed(1)}" x2="${pb[0].toFixed(1)}" y2="${pb[1].toFixed(1)}"/>`; }
  }
  const svg = L.querySelector(".bcs-l"); svg.setAttribute("viewBox", `0 0 ${w.toFixed(0)} ${h.toFixed(0)}`); svg.innerHTML = lines;
}
export function refresh() { if (C) { festNow(); hud(); labels(); ambNow(); } }
// 🔊 جو المدينة (نهار/ليل حسب الشمس الحقيقية) — بس والمدينة ظاهرة والصوت شغّال
function ambNow() { if (!C || !C.on || !FX.isOn()) return FX.amb(null); const night = C.sc && !C.flat ? C.sc.light().night > 0.5 : babDate().night; FX.amb(night ? "night" : "day"); }
function sndIcon() { const b = C && C.root.querySelector(".bc-snd"); if (!b) return; const on = FX.isOn(); b.innerHTML = on ? IC.snd : IC.mute; b.setAttribute("aria-pressed", on ? "true" : "false"); b.setAttribute("aria-label", on ? "أطفي أصوات بابل" : "شغّل أصوات بابل"); b.hidden = !on; requestAnimationFrame(reserve); }

