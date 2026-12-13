// 🏙️ «بابِلِم» — المدينة: بابل 3D من الجو بوقتها الحقيقي، وكل قسم بالمنصة مكان بيها.
//   • نفس محرّك الدخول (babylon.js): نفس الخامات الحقيقية والسماء والشمس والقمر — بس من الجو، ويا مشاعل بالليل.
//   • تضغط على مكان ← الكاميرا تطير إله ← تدخل القسم (babshell.js يفتحه).
//   • الترتيب تقريبي ومضغوط حتى يبين بالتلفون: البوابة شمال، القصر الجنوبي غربها جنب الفرات، الزقّورة وإيساگيلا جنوب،
//     والبيوت شرق شارع الموكب. بيت الألواح وبيتك والمسلّة وبيت الآسو أماكن رمزية بالمدينة (البطاقات تقول هذا).
//   • صفر قراءات، والرسم يوكف لمن تدخل مكان أو تطلع من التطبيق.
import { builder, buildCity, makeScene, quality, skyAt, viewProj } from "./babylon.js";
import { babDate, cune } from "./babcal.js";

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
};

/* ---------- 📍 الأماكن ---------- */
// at = مكان التسمية بالمشهد، cam = [عين، هدف] للطيران. need: "staff" | "hx"
export const PLACES = [
  { k: "gate", n: "المنادي", s: "بوابة عشتار · التبليغات", ic: "gate", at: [0, 24, 0], cam: [[0, 34, -96], [0, 9, 0]] },
  { k: "lectures", n: "بيت الألواح", s: "المحاضرات", ic: "tablet", at: [112, 16, 205], cam: [[168, 66, 120], [112, 4, 205]] },
  { k: "qbank", n: "المسلّة", s: "بنك الأسئلة", ic: "stele", at: [70, 17, 480], cam: [[118, 34, 410], [70, 7, 480]] },
  { k: "study", n: "الزقّورة", s: "الزون", ic: "zig", at: [-140, 100, 310], cam: [[-140, 128, 112], [-140, 42, 310]] },
  { k: "info", n: "بيتك", s: "دراستي", ic: "house", at: [222, 14, 362], cam: [[268, 58, 292], [222, 4, 362]] },
  { k: "music", n: "الفرات", s: "الموسيقى والأصوات", ic: "river", at: [-372, 8, 250], cam: [[-300, 56, 150], [-372, 0, 262]] },
  { k: "hx", n: "بيت الآسو", s: "Hx50 · الهستري", ic: "herb", at: [-40, 14, 562], cam: [[4, 48, 500], [-40, 4, 562]], need: "hx" },
  { k: "admin", n: "القصر الجنوبي", s: "الإدارة", ic: "palace", at: [-160, 26, 82], cam: [[-112, 96, -64], [-160, 8, 82]], need: "staff" },
];
const HOME = { t: [-40, 0, 300], d: 980, yaw: 0.3, pitch: 51 * Math.PI / 180 };
// ☀️ الكاميرا تباوع صوب الشمس من صفحة (~135° عنها): الظلال تجي صوبنا وتبين، والسطوح تلمع — مثل صور الدرون.
//   (الشمس ورا الكاميرا تخلي كلشي مسطّح.) نختار الجهة الأقرب للشمال حتى المدينة (طولها شمال-جنوب) تملي الشاشة الطولية.
const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
function sunYaw() {
  try {
    const k = skyAt(Date.now()), s = k.sun[1] > 0.02 ? k.sun : k.moon[1] > 0.05 ? k.moon : null; if (!s) return Math.PI - 0.3;
    const a = Math.atan2(s[0], s[2]), c = [a + Math.PI - 0.75, a + Math.PI + 0.75].map(wrap);
    return Math.abs(wrap(c[0] - Math.PI)) < Math.abs(wrap(c[1] - Math.PI)) ? c[0] : c[1];
  } catch { return Math.PI - 0.3; }
}

/* ---------- 🎨 خامات المدينة (تترسم بالتلفون: أرض، طين البيوت، سطوح، ماي، بساتين، حجر) ---------- */
function noiseTex(N, seed) {   // ضوضاء قيم دورية (تتكرر بدون فواصل)
  let s = seed >>> 0; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const grid = (n) => { const g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = r(); return g; };
  const oct = [4, 8, 16, 32, 64].map((n) => [n, grid(n)]);
  return (u, v) => {
    let t = 0, a = 1, w = 0;
    for (const [n, g] of oct) {
      const x = u * n, y = v * n, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
      const i = (X, Y) => g[((Y % n + n) % n) * n + ((X % n + n) % n)];
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      t += a * ((i(x0, y0) * (1 - sx) + i(x0 + 1, y0) * sx) * (1 - sy) + (i(x0, y0 + 1) * (1 - sx) + i(x0 + 1, y0 + 1) * sx) * sy); w += a; a *= 0.55;
    }
    return t / w;
  };
}
function texCanvas(N, seed, f) {
  const c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"), im = g.createImageData(N, N), d = im.data, n = noiseTex(N, seed);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4, [R, G, B, A] = f(n(x / N, y / N), x / N, y / N, n); d[o] = R; d[o + 1] = G; d[o + 2] = B; d[o + 3] = A; }
  g.putImageData(im, 0, 0); return c;
}
const mixc = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
// جدران طين (3 درجات حتى البيوت تختلف)، سطوح، حوش، شوارع، حقول، ونخيل
const mudTex = (seed, a, b) => texCanvas(128, seed, (v, u, w, n) => { const k = n(u * 2 + 0.1, w * 6); const c = mixc(a, b, v * 0.7 + k * 0.3); return [...c, 140 + v * 80]; });
const roofTex = (seed, a, b) => texCanvas(128, seed, (v, u, w, n) => { const k = n(u * 5 + 0.2, w * 5); const c = mixc(a, b, v), sp = k > 0.74 ? 0.8 : k < 0.2 ? 1.06 : 1; return [c[0] * sp, c[1] * sp, c[2] * sp, 130 + v * 90]; });
function fieldTex(N, seed) {   // حقول (قمح، شعير، بور) بأحجام مختلفة، وسواقي
  const c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"); let s = seed >>> 0; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const cols = ["104,112,66", "118,124,74", "92,102,60", "136,128,90", "146,128,96", "124,132,78", "128,114,84", "110,116,70"];
  g.fillStyle = "rgb(122,106,80)"; g.fillRect(0, 0, N, N);
  const split = (x, y, w, h, d) => {
    if (d > 0 && (w > N / 9 || h > N / 9) && (d > 3 || r() < 0.7)) {
      if (w > h) { const k = w * (0.3 + r() * 0.4); split(x, y, k, h, d - 1); split(x + k, y, w - k, h, d - 1); }
      else { const k = h * (0.3 + r() * 0.4); split(x, y, w, k, d - 1); split(x, y + k, w, h - k, d - 1); }
      return;
    }
    g.fillStyle = `rgb(${cols[Math.floor(r() * cols.length)]})`; g.fillRect(x + 1.2, y + 1.2, w - 2.4, h - 2.4);
    g.globalAlpha = 0.16; g.strokeStyle = "rgb(52,50,36)"; g.lineWidth = 0.8; const vert = r() < 0.5;
    for (let t = 2.5; t < (vert ? w : h) - 1; t += 2.6) { g.beginPath(); if (vert) { g.moveTo(x + t, y + 1.5); g.lineTo(x + t, y + h - 1.5); } else { g.moveTo(x + 1.5, y + t); g.lineTo(x + w - 1.5, y + t); } g.stroke(); }
    g.globalAlpha = 1;
  };
  split(0, 0, N, N, 7);
  g.strokeStyle = "rgb(58,74,62)"; g.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) { const y = Math.floor(r() * N); g.beginPath(); g.moveTo(0, y); g.lineTo(N, y); g.stroke(); }
  const im = g.getImageData(0, 0, N, N), d = im.data, n = noiseTex(N, seed + 1);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4, v = n(x / N, y / N), k = 0.84 + 0.3 * v; d[o] *= k; d[o + 1] *= k; d[o + 2] *= k; d[o + 3] = 100 + v * 110; }
  g.putImageData(im, 0, 0); return c;
}
function frondTex() {   // سعفة: عرق بالنص وخوص مايل للطرف (الشفاف ينقص)
  const c = document.createElement("canvas"); c.width = 256; c.height = 64; const g = c.getContext("2d"); let s = 41; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  g.lineCap = "round";
  for (let x = 3; x < 252; x += 1.7) {
    const env = Math.pow(Math.sin(Math.PI * Math.min(1, x / 240)), 0.55) * 0.92 + 0.08;
    for (const sd of [-1, 1]) {
      const k = r(), col = k < 0.15 ? "112,106,64" : k < 0.55 ? "56,70,40" : "70,84,46";
      g.strokeStyle = `rgb(${col})`; g.lineWidth = 1.9; g.beginPath(); g.moveTo(x, 32); g.lineTo(Math.min(255, x + 10 + r() * 6), 32 + sd * 30 * env * (0.85 + r() * 0.15)); g.stroke();
    }
  }
  g.strokeStyle = "rgb(92,90,56)"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 32); g.lineTo(256, 32); g.stroke();
  return c;
}
const EXTRA_TEX = [
  ["earth", () => texCanvas(256, 11, (v, u, w, n) => { const k = n(u * 3.1 + 0.3, w * 3.1); const c = mixc([112, 96, 76], [146, 126, 98], v); const s = 0.88 + 0.22 * k; return [c[0] * s, c[1] * s, c[2] * s, 120 + v * 90]; })],
  ["mud", () => mudTex(5, [140, 116, 86], [170, 144, 108])], ["mud2", () => mudTex(6, [128, 116, 98], [158, 142, 118])], ["mud3", () => mudTex(8, [146, 110, 82], [174, 138, 102])],
  ["roof", () => roofTex(9, [142, 124, 96], [172, 152, 118])], ["roof2", () => roofTex(19, [120, 104, 82], [150, 132, 104])], ["roof3", () => roofTex(23, [150, 128, 100], [176, 156, 124])],
  ["court", () => texCanvas(128, 29, (v, u, w, n) => { const k = n(u * 8, w * 8); const c = mixc([124, 108, 84], [156, 138, 108], v * 0.6 + k * 0.4); return [...c, 120 + v * 90]; })],
  ["water", () => texCanvas(256, 3, (v, u, w, n) => { const k = n(u * 2 + 0.5, w * 7); const c = mixc([30, 58, 58], [56, 88, 80], v * 0.7 + k * 0.3); return [...c, 120 + 120 * k]; })],
  ["garden", () => texCanvas(256, 7, (v, u, w, n) => { const k = Math.pow(n(u * 4.3, w * 4.3), 1.6); const c = mixc([52, 70, 34], [104, 122, 58], v * 0.6 + k * 0.5); return [...c, 90 + 160 * k]; })],
  ["stone", () => texCanvas(64, 13, (v) => [32 + v * 22, 32 + v * 22, 36 + v * 22, 160 + v * 60])],
  ["field", () => fieldTex(512, 21)], ["frond", frondTex],
  ["trunk", () => texCanvas(64, 31, (v, u, w) => { const band = 0.78 + 0.22 * Math.abs(Math.sin(w * Math.PI * 16)); const c = mixc([84, 72, 58], [118, 102, 82], v); return [c[0] * band, c[1] * band, c[2] * band, 90 + 120 * band * v]; })],
];
const WALLM = { tw: 5, th: 3.2, gloss: 0.02, relief: 0.9 }, ROOFM = { tw: 9, th: 9, gloss: 0.02, relief: 0.7 };
const EXTRA_MAT = {
  earth: { tw: 48, th: 48, gloss: 0.02, relief: 0.5 }, mud: WALLM, mud2: WALLM, mud3: WALLM, roof: ROOFM, roof2: ROOFM, roof3: ROOFM,
  court: { tw: 4, th: 4, gloss: 0.03, relief: 0.8 }, field: { tw: 420, th: 420, gloss: 0.04, relief: 0.8 },
  frond: { tw: 1, th: 1, gloss: 0.1, relief: 0, cut: 1, two: 1 }, trunk: { tw: 1, th: 1, gloss: 0.02, relief: 1.2 },
  plain: { tw: 1.32, th: 0.704, gloss: 0.04, relief: 2.0, tint: 0.8 },   // من الجو الطابوق تحت الشمس يبيّض — أغمق شوية
  water: { tw: 34, th: 34, gloss: 1, relief: 0.9 }, garden: { tw: 30, th: 30, gloss: 0.08, relief: 1.6 }, stone: { tw: 2.5, th: 2.5, gloss: 0.6, relief: 0.6 },
};
// منطقة الظلال (خريطة الظل): قلب المدينة والضفتين
const SM_BOX = [-760, -2, -170, 720, 135, 1010];

/* ---------- 🧱 بناء بابل ---------- */
function buildBabylon(photo) {
  const B = builder(); const { box6, vw, hz, box, tri } = B;
  buildCity(photo, B, { city: true });           // شارع الموكب والبوابة بالتفصيل (نفس الدخول)
  const big = [], lights = [], R = mulberry(77), WALL = ["mud", "mud2", "mud3"], ROOF = ["roof", "roof2", "roof3"];
  const add = (b) => big.push(b);
  /* 🌴 نخلة: جذع مايل شوية، وسعف (أغلبه متدلّي) — ظله يطلع بالأرض */
  const palm = (x, z, h, lod = 1) => {
    const la = R() * 6.2832, lean = 0.02 + R() * 0.07, tx = x + Math.cos(la) * lean * h, tz = z + Math.sin(la) * lean * h, wb = 0.34, wt = 0.25, vv = h / 1.6;
    for (let i = 0; i < 4; i++) {
      const a0 = i * 1.5708 + 0.785, a1 = a0 + 1.5708, am = a0 + 0.785, n = [Math.cos(am), 0, Math.sin(am)];
      const b0 = [x + Math.cos(a0) * wb, -0.1, z + Math.sin(a0) * wb], b1 = [x + Math.cos(a1) * wb, -0.1, z + Math.sin(a1) * wb];
      const t0 = [tx + Math.cos(a0) * wt, h, tz + Math.sin(a0) * wt], t1 = [tx + Math.cos(a1) * wt, h, tz + Math.sin(a1) * wt];
      tri("trunk", b0, b1, t1, n, [0, 0], [0.5, 0], [0.5, vv]); tri("trunk", b0, t1, t0, n, [0, 0], [0.5, vv], [0, vv]);
    }
    const nF = lod < 1 ? 7 : 9 + Math.floor(R() * 4), L = 4.3 + R() * 1.6;
    for (let i = 0; i < nF; i++) {
      const az = (i + R() * 0.6) / nF * 6.2832, el = i % 3 === 0 ? 0.5 + R() * 0.35 : -0.05 - R() * 0.5, e2 = el - 0.6 - R() * 0.35;
      const dx = Math.cos(az), dz = Math.sin(az), sx = -dz, sz = dx, L1 = L * 0.5;
      const p0 = [tx, h, tz], p1 = [tx + dx * Math.cos(el) * L1, h + Math.sin(el) * L1, tz + dz * Math.cos(el) * L1];
      const p2 = [p1[0] + dx * Math.cos(e2) * L1, p1[1] + Math.sin(e2) * L1, p1[2] + dz * Math.cos(e2) * L1];
      const W1 = 0.8 + R() * 0.3, q = (p, w, sd) => [p[0] + sx * w * sd, p[1], p[2] + sz * w * sd];
      const nf = (e) => { const c = Math.cos(e), sy = Math.sin(e); return [-sy * sz, c, sy * sx]; };
      const A0 = q(p0, 0.16, -1), B0 = q(p0, 0.16, 1), A1 = q(p1, W1, -1), B1 = q(p1, W1, 1), A2 = q(p2, 0.07, -1), B2 = q(p2, 0.07, 1), n1 = nf(el), n2 = nf(e2);
      tri("frond", A0, B0, B1, n1, [0, 0], [0, 1], [0.5, 1]); tri("frond", A0, B1, A1, n1, [0, 0], [0.5, 1], [0.5, 0]);
      tri("frond", A1, B1, B2, n2, [0.5, 0], [0.5, 1], [1, 1]); tri("frond", A1, B2, A2, n2, [0.5, 0], [1, 1], [1, 0]);
    }
  };
  /* 🏠 بيت طين: أغلب البيوت الكبيرة حول حوش مفتوح (يبين من الجو غامق بظله)، وبعضها بطابقين، وسياج سطح، وكوخ درج */
  const house = (x0, z0, x1, z1, h) => {
    const w = x1 - x0, d = z1 - z0, k = Math.floor(R() * 3), wm = WALL[k], rm = ROOF[R() < 0.6 ? k : (k + 1) % 3];
    let flat = true;
    if (w > 11 && d > 11 && R() < 0.85) {
      const cw = Math.min(w, d) * (0.32 + R() * 0.14), cx = x0 + w / 2 + (R() - 0.5) * (w - cw - 6) * 0.5, cz = z0 + d / 2 + (R() - 0.5) * (d - cw - 6) * 0.5;
      const a0 = cx - cw / 2, a1 = cx + cw / 2, b0 = cz - cw / 2, b1 = cz + cw / 2, h2 = R() < 0.3 ? h + 2.8 : h; flat = h2 === h;
      box(wm, x0, 0, z0, x1, h2, b0, "nsewt", rm); box(wm, x0, 0, b1, x1, h, z1, "nsewt", rm);
      box(wm, x0, 0, b0, a0, h, b1, "ewt", rm); box(wm, a1, 0, b0, x1, h, b1, "ewt", rm);
      hz("court", a0, b0, a1, b1, 0.04);
      if (R() < 0.3) palm(cx + (R() - 0.5) * cw * 0.4, cz + (R() - 0.5) * cw * 0.4, 7 + R() * 4);
    } else {
      box(wm, x0, 0, z0, x1, h, z1, "nsewt", rm);
      if (w > 6 && d > 6 && R() < 0.35) { const sx = x0 + 1 + R() * (w - 4.4), sz = z0 + 1 + R() * (d - 4.4); box(wm, sx, h, sz, sx + 2.4, h + 2.1, sz + 2.4, "nsewt", rm); }
    }
    if (flat && R() < 0.6) {   // سياج السطح
      const t = 0.35, ph = 0.75;
      box(wm, x0, h, z0, x1, h + ph, z0 + t, "nsewt"); box(wm, x0, h, z1 - t, x1, h + ph, z1, "nsewt");
      box(wm, x0, h, z0 + t, x0 + t, h + ph, z1 - t, "ewt"); box(wm, x1 - t, h, z0 + t, x1, h + ph, z1 - t, "ewt");
    }
  };
  const bldg = (x0, z0, x1, z1, h, wm = "mud", rm = "roof") => box(wm, x0, 0, z0, x1, h, z1, "nsewt", rm);   // بناية خاصة (بدون حوش عشوائي)
  // تقسيم البلوك لقطع غير منتظمة (وأزقة ضيقة أحياناً) مثل حي مرگس
  const lots = (x0, z0, x1, z1, dep, f) => {
    const w = x1 - x0, d = z1 - z0;
    if (dep > 0 && Math.max(w, d) > 20 && (Math.max(w, d) > 34 || R() < 0.75)) {
      const gap = R() < 0.28 ? 2.4 + R() * 1.2 : 0.3;
      if (w >= d) { const sp = x0 + w * (0.36 + R() * 0.28); lots(x0, z0, sp - gap / 2, z1, dep - 1, f); lots(sp + gap / 2, z0, x1, z1, dep - 1, f); }
      else { const sp = z0 + d * (0.36 + R() * 0.28); lots(x0, z0, x1, sp - gap / 2, dep - 1, f); lots(x0, sp + gap / 2, x1, z1, dep - 1, f); }
      return;
    }
    f(x0, z0, x1, z1);
  };
  /* الأرض والفرات (الماي أوطى من الضفاف)، وحقول برّه السور */
  hz("earth", -310, -60, 392, 960, -0.12); hz("earth", -432, -1000, -310, 1700, -0.14); hz("earth", -1130, 40, -432, 1000, -0.12);
  hz("field", -310, -1000, 1600, -60, -0.1); hz("field", -310, 960, 1600, 1700, -0.1); hz("field", 392, -60, 1600, 960, -0.1);
  hz("field", -1600, -1000, -432, 40, -0.09); hz("field", -1600, 1000, -432, 1700, -0.09); hz("field", -1600, 40, -1130, 1000, -0.09);
  hz("water", -432, -1000, -310, 1700, -1.3);
  vw("plain", -310, -1000, -310, 1700, -1.3, -0.12, [-1, 0, 0]); vw("plain", -432, 1700, -432, -1000, -1.3, -0.12, [1, 0, 0]);
  /* الأسوار (الداخلية) وأبراجها، والخندق شرق */
  const wall = (x0, z0, x1, z1) => { box("plain", x0, 0, z0, x1, 12, z1, "nsewt"); };
  wall(-300, 0, -80, 8); wall(80, 0, 330, 8); wall(322, 0, 330, 900); wall(-300, 892, 330, 900); wall(-306, 0, -298, 900);
  for (let x = -290; x < 330; x += 22) if (Math.abs(x) > 86) box("plain", x - 3, 0, -2, x + 3, 15, 0, "nsewt");
  for (let z = 20; z < 892; z += 24) { box("plain", 330, 0, z - 3, 333, 15, z + 3, "nsewt"); box("plain", -309, 0, z - 3, -306, 15, z + 3, "nsewt"); }
  hz("water", 346, -80, 384, 980, -1.2); vw("plain", 346, 980, 346, -80, -1.2, -0.1, [1, 0, 0]); vw("plain", 384, -80, 384, 980, -1.2, -0.1, [-1, 0, 0]);
  /* شارع الموكب داخل المدينة: جنوب لحد الزقّورة، وبعدين غرب للجسر */
  hz("pave", -8, 8, 8, 486, 0.06); hz("pave", -306, 470, -8, 486, 0.06);
  for (let z = 30; z < 470; z += 22) { lights.push(-10, 3.5, z, 10, 3.5, z); }
  /* 👑 القصر الجنوبي: أجنحة حول 5 ساحات (غرب البوابة، جنب الفرات) */
  const P0 = -290, P1 = -30;
  box("plain", P0, 0, 14, P1, 17, 34, "nsewt", "roof"); box("plain", P0, 0, 130, P1, 17, 150, "nsewt", "roof");
  for (const [a, b] of [[-45, -30], [-95, -85], [-145, -135], [-195, -185], [-245, -235], [-290, -280]]) box("plain", a, 0, 34, b, 15, 130, "ewt", "roof");
  for (const [a, b] of [[-85, -45], [-135, -95], [-185, -145], [-235, -195], [-280, -245]]) hz("pave", a, 34, b, 130, 0.08);
  box("lapis", -135, 0, 112, -95, 22, 130, "nsewt");          // قاعة العرش (واجهتها مزجّجة)
  add([P0, 0, 14, P1, 17, 150]); lights.push(-40, 18, 24, -160, 18, 24, -280, 18, 24, -115, 23, 112);
  /* 🏔️ إيتيمينانكي: 7 طوابق (لوح إيساگيلا: قاعدة 91 م وارتفاع 91 م تقريباً) + الدرج الجنوبي + سور الحرم */
  const zx = -140, zz = 310; let y = 0;
  [[91, 33], [78, 18], [60, 6], [51, 6], [42, 6], [33, 6], [24, 15]].forEach(([w, h], i) => {
    box(i === 6 ? "lapis" : "plain", zx - w / 2, y, zz - w / 2, zx + w / 2, y + h, zz + w / 2, "nsewt", i === 6 ? "lapis" : "plain");
    add([zx - w / 2, y, zz - w / 2, zx + w / 2, y + h, zz + w / 2]); y += h;
  });
  lights.push(zx - 12, y + 0.5, zz - 12, zx + 12, y + 0.5, zz - 12, zx - 12, y + 0.5, zz + 12, zx + 12, y + 0.5, zz + 12);
  { // الدرج الكبير من الجنوب لسطح الطابق الأول
    const x0 = zx - 5, x1 = zx + 5, za = zz + 45.5, zb = zz + 104, n = [0, 0.86, 0.5], u = (a, b) => [a, b];
    tri("plain", [x0, 0, zb], [x1, 0, zb], [x1, 33, za], n, u(0, 0), u(8, 0), u(8, 30)); tri("plain", [x0, 0, zb], [x1, 33, za], [x0, 33, za], n, u(0, 0), u(8, 30), u(0, 30));
    for (const x of [x0, x1]) tri("plain", [x, 0, zb], [x, 33, za], [x, 0, za], [x < zx ? -1 : 1, 0, 0], u(0, 0), u(45, 33), u(45, 0));
  }
  for (const [a, b, c, d] of [[-255, 205, -25, 212], [-255, 408, -25, 415], [-255, 212, -248, 408], [-32, 212, -25, 408]]) box("plain", a, 0, b, c, 8, d, "nsewt", "roof");
  hz("pave", -248, 212, -32, 408, 0.05);
  /* 🛕 إيساگيلا (معبد مردوخ) جنوب الزقّورة */
  for (const [a, b, c, d] of [[-210, 500, -90, 516], [-210, 584, -90, 600], [-210, 516, -194, 584], [-106, 516, -90, 584]]) box("plain", a, 0, b, c, 16, d, "nsewt", "roof");
  box("plain", -190, 0, 530, -160, 20, 570, "nsewt", "roof"); hz("pave", -194, 516, -106, 584, 0.06); add([-210, 0, 500, -90, 16, 600]);
  lights.push(-150, 17, 500, -95, 17, 540);
  /* 🌉 جسر الفرات (أعمدة وسطح) */
  box("plain", -440, 4, 474, -300, 5.6, 488, "nsewt", "pave");
  for (let x = -428; x < -310; x += 11) box("plain", x, -1.3, 472, x + 3.5, 4, 490, "nsewt");
  lights.push(-430, 6.5, 474, -370, 6.5, 474, -310, 6.5, 474);
  /* 🏘️ البيوت: حي مرگس (شرق شارع الموكب) بلوكات بينها شوارع، وكل بلوك قطع غير منتظمة */
  const skip = [[84, 176, 140, 234], [196, 336, 250, 390], [36, 450, 104, 512], [-80, 535, -5, 590]];
  const free = (x0, z0, x1, z1) => !skip.some(([a, b, c, d]) => x1 > a && x0 < c && z1 > b && z0 < d);
  const put = (lit) => (x0, z0, x1, z1) => { if (!free(x0, z0, x1, z1) || x1 - x0 < 5 || z1 - z0 < 5) return; const h = R() < 0.25 ? 7 + R() * 2 : 4.6 + R() * 1.8; house(x0, z0, x1, z1, h); if (R() < lit) lights.push((x0 + x1) / 2, h + 1, (z0 + z1) / 2); };
  const XS = [30, 96, 164, 238, 312];
  for (let i = 0; i < XS.length - 1; i++) for (let z = 26; z < 880;) { const zh = 64 + R() * 34, z1 = Math.min(z + zh, 884); lots(XS[i], z, XS[i + 1] - 6, z1 - 6, 4, put(0.2)); z = z1; }
  // جنوب الحرم (المدينة الجديدة)، وغرب الفرات
  for (let x = -282; x < -44; x += 80) for (let z = 618; z < 884; z += 88) lots(x, z, Math.min(x + 74, -44), Math.min(z + 82, 884), 4, put(0.15));
  for (let x = -1110; x < -470; x += 92) for (let z = 60; z < 980; z += 96) if (R() < 0.7) lots(x, z, Math.min(x + 86, -470), z + 90, 3, put(0.1));
  /* 🏛 بيت الألواح (مدرسة الكتبة): بناية أكبر حول ساحة */
  for (const [a, b, c, d] of [[88, 180, 136, 192], [88, 218, 136, 230], [88, 192, 100, 218], [124, 192, 136, 218]]) bldg(a, b, c, d, 9, "mud3", "roof3");
  hz("court", 100, 192, 124, 218, 0.06); lights.push(112, 10, 186, 112, 10, 224); palm(106, 198, 9); palm(119, 212, 10.5);
  /* 🏠 بيتك */
  for (const [a, b, c, d] of [[200, 340, 244, 350], [200, 374, 244, 384], [200, 350, 208, 374], [236, 350, 244, 374]]) bldg(a, b, c, d, 7);
  hz("garden", 208, 350, 236, 374, 0.07); lights.push(222, 8, 345); palm(216, 358, 9.5); palm(229, 368, 8);
  /* 🗿 ساحة المسلّة: حجر أسود على قاعدة مدرّجة */
  hz("pave", 40, 455, 100, 506, 0.07); box("plain", 62, 0, 472, 78, 1.4, 488, "nsewt"); box("plain", 65, 1.4, 475, 75, 2.6, 485, "nsewt");
  box("stone", 67.5, 2.6, 478, 72.5, 11, 482, "nsewt", "stone"); lights.push(60, 3, 470, 80, 3, 490);
  /* 🌿 بيت الآسو (الطبيب) قرب إيساگيلا، وجنبه حديقة أعشاب */
  for (const [a, b, c, d] of [[-62, 540, -18, 550], [-62, 574, -18, 584], [-62, 550, -54, 574]]) bldg(a, b, c, d, 8, "mud2", "roof2");
  hz("garden", -54, 550, -18, 574, 0.07); lights.push(-40, 9, 538); palm(-26, 556, 8.5);
  /* 🌴 بستان القصر، والنخيل على ضفّتي الفرات، وبساتين برّه السور */
  hz("garden", -296, 170, -262, 460, 0.05);
  for (let z = 176; z < 456; z += 9) for (let x = -292; x < -264; x += 9) if (R() < 0.75) palm(x + R() * 3, z + R() * 3, 8 + R() * 5);
  for (let z = -200; z < 1150; z += 8.5) { palm(-438 - R() * 5, z + R() * 4, 9 + R() * 6); if (R() < 0.55) palm(-448 - R() * 8, z + R() * 4, 8 + R() * 6, 0.5); }
  for (let x = -290; x < 380; x += 14) for (let z = -420; z < -70; z += 14) { if (Math.abs(x) < 40) continue; const g = Math.sin(x * 0.012 + 2) + Math.sin(z * 0.011); if (g > 0.85 && R() < 0.8) palm(x + R() * 6, z + R() * 6, 9 + R() * 6, z < -250 ? 0.5 : 1); }
  for (let x = 396; x < 640; x += 13) for (let z = -160; z < 1000; z += 13) { const g = Math.sin(x * 0.011) + Math.sin(z * 0.0083 + 1.7) + Math.sin((x + z) * 0.006); if (g > 0.9 && R() < 0.85) palm(x + R() * 6, z + R() * 6, 9 + R() * 6, x > 470 ? 0.5 : 1); }
  for (let x = -1110; x < -470; x += 14) for (let z = -360; z < 40; z += 14) { const g = Math.sin(x * 0.013 + 0.4) + Math.sin(z * 0.009); if (g > 1.0 && R() < 0.8) palm(x + R() * 6, z + R() * 6, 9 + R() * 6, 0.5); }
  // الظلال القديمة (12 صندوق) ما تلزم هنا — خريطة الظل تغطي كلشي؛ بس نخلي القائمة للتوافق
  box6.unshift(...big.slice(0, 9));
  B.lights = new Float32Array(lights);
  return B;
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------- 🎥 الكاميرا ---------- */
const orbit = (o) => { const cp = Math.cos(o.pitch); return { e: [o.t[0] + Math.sin(o.yaw) * cp * o.d, o.t[1] + Math.sin(o.pitch) * o.d, o.t[2] + Math.cos(o.yaw) * cp * o.d], c: o.t.slice() }; };
const lerp3 = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
function project(VP, p, w, h) {
  const x = VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12], y = VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13], ww = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15];
  if (ww <= 0.1) return null; return [(x / ww * 0.5 + 0.5) * w, (1 - (y / ww * 0.5 + 0.5)) * h, ww];
}

/* ---------- 🏙️ الواجهة: المدينة كطبقة فوك المنصة ---------- */
let C = null;   // الحالة: { root, cv, sc, raf, ... }
const vis = () => C && C.on && !document.hidden;
export function isOn() { return !!(C && C.on); }
/**
 * يطلّع المدينة. ctx = { name, staff, hx, go(k), badge() }.
 * go(k): الطلعة للمكان (babshell يقرر). badge(): عدد التبليغات الجديدة.
 */
export async function show(ctx) {
  if (!C) C = await mount(ctx); else C.ctx = ctx;
  C.on = true; C.root.hidden = false; C.root.classList.remove("out");
  hud(); labels(); requestAnimationFrame(() => C && C.root.classList.add("in"));
  if (C.back) { const from = C.back; C.back = null; fly(from, null, 1.0); }   // راجع من مكان: الكاميرا تطلع للجو
  loop();
}
export function hide() { if (!C) return; C.on = false; C.root.classList.remove("in"); C.root.hidden = true; cancelAnimationFrame(C.raf); C.raf = 0; }
export function destroy() {
  if (!C) return; hide(); try { C.sc?.gl.getExtension("WEBGL_lose_context")?.loseContext(); } catch {}
  C.root.remove(); removeEventListener("resize", C.resize); removeEventListener("pointermove", C.pm); removeEventListener("pointerup", C.pu); document.removeEventListener("visibilitychange", C.onVis); C = null;
}
async function mount(ctx) {
  const root = document.createElement("div"); root.id = "bab-city"; root.className = "bc"; root.dir = "rtl";
  root.setAttribute("role", "region"); root.setAttribute("aria-label", "مدينة بابل — اختار مكان");
  root.innerHTML = `<canvas aria-hidden="true"></canvas><div class="bc-vig"></div><div class="bc-labels"></div>
    <div class="bc-top"><div class="bc-date"></div><button type="button" class="bc-seal" data-bc="me" aria-label="ختمك — حسابي"></button></div>
    <div class="bc-hello"></div>
    <div class="bc-dock">
      <button type="button" data-bc="search">${IC.seer}<span>العرّاف</span></button>
      <button type="button" data-bc="ai">${IC.scribe}<span>الأخ الكبير</span></button>
      <button type="button" data-bc="ink">${IC.stylus}<span>لوحك</span></button>
      <button type="button" data-bc="menu">${IC.tablets}<span>الألواح</span></button>
    </div>`;
  document.body.appendChild(root);
  const S0 = { root, cv: root.querySelector("canvas"), ctx, on: false, raf: 0, cam: { ...HOME, t: HOME.t.slice(), yaw: sunYaw() }, flyT: null, look: null, sc: null, flat: false, t0: performance.now(), q: null, sq: { fovX: 40, near: 2, far: 5000 } };
  C = S0;
  root.addEventListener("click", (e) => { const b = e.target.closest("[data-bc],[data-place]"); if (!b) return; e.preventDefault(); if (b.dataset.place) goPlace(b.dataset.place); else C.ctx.go(b.dataset.bc); });
  // سحب = تلفّت حول المدينة
  let dn = null;
  S0.cv.addEventListener("pointerdown", (e) => { if (C.flyT) return; dn = { x: e.clientX, y: e.clientY, yaw: C.cam.yaw, pitch: C.cam.pitch }; });
  S0.pm = (e) => { if (!dn || !C) return; C.cam.yaw = dn.yaw - (e.clientX - dn.x) * 0.005; C.cam.pitch = clamp(dn.pitch + (e.clientY - dn.y) * 0.003, 0.32, 0.95); };
  S0.pu = () => { dn = null; };
  addEventListener("pointermove", S0.pm); addEventListener("pointerup", S0.pu);
  S0.resize = () => size(); addEventListener("resize", S0.resize);
  S0.onVis = () => { if (vis()) loop(); }; document.addEventListener("visibilitychange", S0.onVis);
  try {
    const q = await quality(); S0.q = q; S0.sq = { ...q, fog: 0.0001, fovX: 40, near: 2, far: 5000, exp: 0.9, aoH: 3, sm: q.tier >= 1 ? 2048 : 1024, smBox: SM_BOX, extraTex: EXTRA_TEX, extraMat: EXTRA_MAT }; size();
    S0.sc = await makeScene(S0.cv, S0.sq, buildBabylon);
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
function goPlace(k) {
  const p = PLACES.find((x) => x.k === k); if (!p || C.flyT) return;
  if (C.flat) return C.ctx.go(k);
  C.back = k; fly(null, p, 1.05, () => C && C.ctx.go(k));
}
// طيران بين وضع المدينة (من الجو) ومكان
function fly(from, to, dur, done) {
  const P = (x) => (x ? { e: x.cam[0], c: x.cam[1] } : null);
  const a = from ? P(PLACES.find((x) => x.k === from)) : orbit(C.cam), b = to ? P(to) : orbit(C.cam);
  if (!a || !b) return done && done();
  C.flyT = { a, b, t0: performance.now(), dur: dur * 1000, done }; C.root.classList.add("flying"); loop();
}
function camNow(now) {
  if (C.flyT) {
    const f = C.flyT, k = clamp((now - f.t0) / f.dur, 0, 1), s = ease(k), hop = Math.sin(k * Math.PI) * 60 * (1 - Math.abs(f.a.e[1] - f.b.e[1]) / 400);
    const e = lerp3(f.a.e, f.b.e, s); e[1] += Math.max(0, hop);
    const c = lerp3(f.a.c, f.b.c, s);
    if (k >= 1) { C.flyT = null; C.root.classList.remove("flying"); setTimeout(() => f.done && f.done(), 30); }
    return { e, c };
  }
  // هدوء: الكاميرا تتمايل شوية حول المدينة
  const drift = Math.sin((now - C.t0) / 9000) * 0.05;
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
    const cam = camNow(now);
    C.VP = C.sc.draw(cam, (now - C.t0) / 1000, 0); place(cam);
  };
  C.raf = requestAnimationFrame(step);
}
/* ---------- 🏷️ التسميات (فوك البنايات) ---------- */
function allowed(p) { const x = C.ctx; return !p.need || (p.need === "staff" ? x.staff : p.need === "hx" ? x.hx : true); }
function labels() {
  const L = C.root.querySelector(".bc-labels"), n = C.ctx.badge ? C.ctx.badge() : 0;
  L.innerHTML = PLACES.filter(allowed).map((p) => `<button type="button" class="bc-pl" data-place="${p.k}" style="--d:${PLACES.indexOf(p) * 60}ms">
    <i>${IC[p.ic]}</i><span><b>${esc(p.n)}</b><small>${esc(p.s)}</small></span>${p.k === "gate" && n ? `<em aria-label="${n} تبليغ جديد">${cune(n)}<span>${n}</span></em>` : ""}</button>`).join("");
}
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
export function refresh() { if (C) { hud(); labels(); } }
