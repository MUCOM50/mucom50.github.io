// 🗺️ «بابِلِم» — مخطط بابل الحقيقي (عهد نبوخذنصّر الثاني، حوالي 575 ق.م) بالمتر، للمدينة 3D (babcity.js).
//   كل مكان من مصدر (البطاقات بـ babdata.js تذكره): إحداثيات Pleiades (CC BY 3.0 — من مخططات كولدفاي وPedersén 2021
//   وOpenStreetMap)، وقياسات كولدفاي (The Excavations at Babylon، 1914)، ولوح إيساگيلا للزقّورة.
//   • المحاور: شوارع بابل مايلة ~16° غرب الشمال (كولدفاي، وخط شارع الموكب بـ Pleiades يأكدها)، فنبني على هالشبكة:
//     شارع الموكب = المحور z (جنوب)، والبوابة = (0,0). الفرات والجسر (شمال-جنوب حقيقي) يطلعون مايلين،
//     والشمس والقمر والنجوم تنلف بنفس الزاوية (NORTH) حتى الظلال صحيحة.
//   • اللي ما إله قياس منشور (ارتفاعات أغلب الجدران، مقاس بعض المعابد، القصر الشمالي، مجرى القناة) تقدير ومكتوب بالبطاقة.
//   • البيوت قرب المعالم مبنية بيت بيت (حوش بالنص — بيوت مرگس)، والأحياء البعيدة بلوكات ملمسها سطوح وأحواش.
import { builder, buildCity } from "./babylon.js";

export const NORTH = 16 * Math.PI / 180;
const CN = Math.cos(NORTH), SN = Math.sin(NORTH);
/** متجه حقيقي (شرق، فوك، جنوب) ← شبكة المدينة */
export const gridV = (v) => [v[0] * CN - v[2] * SN, v[1], v[0] * SN + v[2] * CN];
const g2 = (x, z) => [x * CN - z * SN, x * SN + z * CN];
const LL = (lon, lat) => g2((lon - 44.4224860) * 93844, (32.5434953 - lat) * 110886);   // أصل الإحداثيات: بوابة عشتار
const r1 = (v) => Math.round(v * 10) / 10;

/* ---------- 📍 مواقع حقيقية (Pleiades) ← شبكة المدينة ---------- */
export const SITE = {
  emah: LL(44.4232544, 32.5432818),          // معبد ننماخ (إي-ماخ)
  nabu: LL(44.4233707, 32.5397631),          // معبد نابو شا خاري (ألواح المدرسة)
  agade: LL(44.4246901, 32.5401840),         // معبد عشتار أكد (إي-ماش-داري)
  zig: LL(44.42108445, 32.53632775),         // إيتيمينانكي (نص بصمة OSM)
  esagila: LL(44.4214939, 32.5337869),       // إيساگيلا
  ninurta: LL(44.426566, 32.530635),         // معبد ننورتا (إي-خورساگ-تيلا)
  ishara: LL(44.424226, 32.530856),          // معبد إشخارا (إي-شاسورا)
  marduk: LL(44.434361, 32.541837),          // بوابة مردوخ (السور الشرقي)
  urash: LL(44.42494, 32.528737),            // بوابة أوراش (السور الجنوبي)
  king: LL(44.407549, 32.531412),            // بوابة الملك (مقترحة، السور الغربي)
  north: LL(44.420838, 32.544023),           // القصر الشمالي
  babil: LL(44.424670, 32.565629),           // تل بابل (القصر الصيفي)
  outer: LL(44.4387476, 32.5503793),         // السور الخارجي الشرقي
  zababa: LL(44.436979, 32.535602),          // بوابة زبابا (السور الشرقي — نقّبها كولدفاي)
  enlil: LL(44.416392, 32.539609),           // بوابة إنليل (مقترحة: المدينة الغربية، السور الشمالي — Pedersén 2021)
  adad: LL(44.411358, 32.525165),            // بوابة أدد (مقترحة: المدينة الغربية — Pedersén 2021)
  shamash: LL(44.420733, 32.527),            // بوابة شمش (مقترحة: جنوب حي توبا — Pedersén 2021)
};
/* أحياء بابل العشرة (تِنتِر = بابل، اللوح الخامس): نقطة تمثيلية لكل حي من Pleiades (بعضها من مخطط جورج 1992) */
export const QUARTERS = {
  eridu: LL(44.42108445, 32.53632775), shuanna: LL(44.424226, 32.530856), kadingirra: LL(44.421146, 32.5407),
  newcity: LL(44.426853, 32.542578), kullab: LL(44.43119, 32.54371), tee: LL(44.434117, 32.534242),
  bablug: LL(44.413087, 32.538148), kumar: LL(44.415448, 32.532802), tuba: LL(44.418415, 32.528492), nux: LL(44.413507, 32.527972),
};
// الفرات أيام نبوخذنصّر: يمر غرب القصر الجنوبي وغرب الزقّورة وإيساگيلا؛ عرضه ≈ طول الجسر (123 م، كولدفاي)
const RIV = { e: -285, w: -410 };            // حافتا النهر (x حقيقي، شرق-غرب)
const bankA = (xTrue, B) => { const z = (B - xTrue * SN) / CN; return xTrue * CN - z * SN; };   // A على الحافة لـ B معيّن
const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// المجرى تقديري ويمشي ويا الأدلّة: • جنب القصر الجنوبي ينحرف غرب — التحصين الغربي انبنى «بالنهر» (كولدفاي)
//   • جنوب إيساگيلا ينحرف شرق، حتى بوابة شمش وحي توبا (من المدينة الغربية — Pleiades) يطلعون غرب النهر
const RSH = (B) => 300 * sst(1100, 1640, B) - 85 * (sst(-20, 30, B) - sst(260, 330, B));
export const riverE = (B) => bankA(RIV.e, B) + RSH(B), riverW = (B) => bankA(RIV.w, B) + RSH(B);
const RN = [];   // نقاط تقسيم الضفاف (حيث المجرى ينحرف)
for (let z = -20; z <= 30; z += 10) RN.push(z);
for (let z = 260; z <= 330; z += 10) RN.push(z);
for (let z = 1100; z <= 1640; z += 30) RN.push(z);
// المدينة الداخلية (شبكة): السور الشمالي ببوابة عشتار، الشرقي ببوابة مردوخ، الجنوبي ببوابة أوراش، الغربي ببوابة الملك
const CITY = { n: 0, e: r1(SITE.marduk[0]), s: r1(SITE.urash[1]), w: r1(SITE.king[0]) };
// شارع الموكب (نص العرض، ونهايته الجنوبية قبل ما ينعطف للجسر) — للحياة (bablife.js)
export const STREET = { sw: 12, z1: 945 };
// البوابات الثمانية (للتسميات بطبقة الخريطة): [مفتاح البطاقة، النقطة فوك البوابة]
export const GATES = [["gate", [0, 26, 6]], ["marduk", [CITY.e - 8, 24, SITE.marduk[1]]], ["zababa", [CITY.e - 8, 24, SITE.zababa[1]]], ["urash", [SITE.urash[0], 24, CITY.s - 8]],
  ["shamash", [SITE.shamash[0], 24, CITY.s - 8]], ["adad", [SITE.adad[0], 24, CITY.s - 8]], ["king", [CITY.w + 8, 24, SITE.king[1]]], ["enlil", [SITE.enlil[0], 24, CITY.n + 8]]];

/* ---------- 🎨 خامات (تترسم بالتلفون) ---------- */
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function noiseTex(N, seed) {   // ضوضاء قيم دورية (تتكرر بدون فواصل)
  const r = rng(seed), grid = (n) => { const g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = r(); return g; };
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
function texCanvas(N, seed, f, M = N) {
  const c = document.createElement("canvas"); c.width = N; c.height = M; const g = c.getContext("2d"), im = g.createImageData(N, M), d = im.data, n = noiseTex(N, seed);
  for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) { const o = (y * N + x) * 4, [R, G, B, A] = f(n(x / N, y / M), x / N, y / M, n); d[o] = R; d[o + 1] = G; d[o + 2] = B; d[o + 3] = A; }
  g.putImageData(im, 0, 0); return c;
}
const mixc = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
// جدار طين: لبخة (لياسة طين) بتموّج الملّاسة وحبيبات تبن. (اللبن اللي يبين تحت اللبخة الواگعة يترسم بالشيدر حسب مكان الجدار — بلا تكرار)
const mudTex = (seed, a, b) => texCanvas(256, seed, (v, u, w, n) => {
  const k = n(u * 2 + 0.1, w * 6), g = n(u * 16 + 0.3, w * 16 + 0.7), c = mixc(a, b, v * 0.62 + k * 0.28 + g * 0.1), st = g > 0.8 ? 1.06 : 1;
  return [c[0] * st, c[1] * st, c[2] * st * 0.98, 140 + v * 70 + g * 18];
});
const roofTex = (seed, a, b) => texCanvas(128, seed, (v, u, w, n) => { const k = n(u * 5 + 0.2, w * 5); const c = mixc(a, b, v), sp = k > 0.74 ? 0.8 : k < 0.2 ? 1.06 : 1; return [c[0] * sp, c[1] * sp, c[2] * sp, 130 + v * 90]; });
// جدار بدعامات (واجهات المعابد والقصر البابلية): عمود بارز 2.3 م ودخلة غامقة 0.9 م، وخطوط الطابوق
function buttressTex(seed, a, b) {
  return texCanvas(256, seed, (v, u, w, n) => {
    const p = (u * 2) % 1, rec = p > 0.72, edge = Math.abs(p - 0.72) < 0.02 || p > 0.985, course = (w * 256) % 18 < 1.2;
    const c = mixc(a, b, v * 0.8 + n(u * 7, w * 7) * 0.2), k = (rec ? 0.74 : 1) * (edge ? 0.82 : 1) * (course ? 0.93 : 1);
    return [c[0] * k, c[1] * k, c[2] * k, rec ? 70 : 200 - (course ? 40 : 0)];
  });
}
// شرافات بابلية مدرّجة (3 درجات) — شريط شفاف حول المربعات (يتكرر كل 1.6 م)
function crenTex() {
  const c = document.createElement("canvas"); c.width = 128; c.height = 128; const g = c.getContext("2d");
  const steps = [[80, 36], [53, 32], [26, 29]]; let y = 128;
  for (const [w, h] of steps) { g.fillStyle = "rgb(166,138,100)"; g.fillRect(64 - w / 2, y - h, w, h); g.fillStyle = "rgba(60,44,28,.35)"; g.fillRect(64 - w / 2, y - h, w, 2); g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(64 + w / 2 - 6, y - h, 6, h); y -= h; }
  return c;
}
// سطوح حي كامل من الجو (للأحياء البعيدة): بيوت بأحجام مختلفة، أحواش غامقة، أزقة
function roofscapeTex() {
  const N = 512, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"), r = rng(57);
  g.fillStyle = "rgb(92,80,64)"; g.fillRect(0, 0, N, N);
  const lot = (x, y, w, h, d) => {
    if (d > 0 && (w > 60 || h > 60) && (w > 110 || h > 110 || r() < 0.8)) {
      const gap = r() < 0.3 ? 5 : 1.5;
      if (w >= h) { const s = w * (0.36 + r() * 0.28); lot(x, y, s - gap / 2, h, d - 1); lot(x + s + gap / 2, y, w - s - gap / 2, h, d - 1); }
      else { const s = h * (0.36 + r() * 0.28); lot(x, y, w, s - gap / 2, d - 1); lot(x, y + s + gap / 2, w, h - s - gap / 2, d - 1); }
      return;
    }
    const t = 132 + r() * 38, k = [t * 1.0, t * 0.87, t * 0.67];
    g.fillStyle = `rgb(${k.map(Math.round)})`; g.fillRect(x, y, w, h);
    g.strokeStyle = "rgba(40,30,20,.35)"; g.lineWidth = 1.2; g.strokeRect(x + 0.6, y + 0.6, w - 1.2, h - 1.2);
    if (w > 40 && h > 40 && r() < 0.8) {   // حوش: غامق بالنص وأغمق على الحواف
      const cw = Math.min(w, h) * (0.32 + r() * 0.12), cx = x + (w - cw) / 2 + (r() - 0.5) * 6, cy = y + (h - cw) / 2 + (r() - 0.5) * 6;
      const gr = g.createRadialGradient(cx + cw / 2, cy + cw / 2, cw * 0.1, cx + cw / 2, cy + cw / 2, cw * 0.72);
      gr.addColorStop(0, "rgb(122,106,84)"); gr.addColorStop(1, "rgb(80,68,54)"); g.fillStyle = gr; g.fillRect(cx, cy, cw, cw);
      if (r() < 0.25) { g.fillStyle = "rgba(48,64,36,.85)"; g.beginPath(); g.arc(cx + cw / 2, cy + cw / 2, cw * 0.22, 0, 7); g.fill(); }
    } else if (r() < 0.4) { g.fillStyle = "rgba(70,58,46,.6)"; g.fillRect(x + w * 0.2, y + h * 0.2, 7, 7); }
  };
  lot(0, 0, N, N, 9);
  return c;
}
function fieldTex(N, seed) {   // حقول (قمح، شعير، بور) بأحجام مختلفة، وسواقي
  const c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"), r = rng(seed);
  // 🌾 الحقول حسب الموسم الحقيقي (الشعير والحنطة ينزرعون بالخريف): أخضر بالشتا والربيع، أصفر وقت الحصاد، ويابس بالصيف
  const mo = new Date().getMonth(), cols = mo === 11 || mo <= 2 ? ["84,112,56", "98,124,62", "74,100,50", "112,128,74", "126,120,84", "90,118,58", "110,102,76", "80,108,54"]
    : mo <= 4 ? ["152,136,80", "164,144,86", "140,128,74", "124,126,78", "158,136,92", "146,132,76", "128,114,84", "116,120,70"]
    : mo <= 8 ? ["136,122,90", "146,128,96", "124,112,84", "150,136,100", "128,114,84", "140,126,92", "118,108,82", "132,120,88"]
    : ["104,112,66", "118,124,74", "92,102,60", "136,128,90", "146,128,96", "124,132,78", "128,114,84", "110,116,70"];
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
function frondTex() {   // سعفة: عرق بالنص وخوص مايل للطرف
  const c = document.createElement("canvas"); c.width = 256; c.height = 64; const g = c.getContext("2d"), r = rng(41);
  g.lineCap = "round";
  for (let x = 3; x < 252; x += 1.7) {
    const env = Math.pow(Math.sin(Math.PI * Math.min(1, x / 240)), 0.55) * 0.92 + 0.08;
    for (const sd of [-1, 1]) {
      const k = r(), col = k < 0.15 ? "120,118,72" : k < 0.55 ? "68,88,50" : "86,106,60";
      g.strokeStyle = `rgb(${col})`; g.lineWidth = 1.9; g.beginPath(); g.moveTo(x, 32); g.lineTo(Math.min(255, x + 10 + r() * 6), 32 + sd * 30 * env * (0.85 + r() * 0.15)); g.stroke();
    }
  }
  g.strokeStyle = "rgb(92,90,56)"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 32); g.lineTo(256, 32); g.stroke();
  return c;
}
export const EXTRA_TEX = [
  ["earth", () => texCanvas(256, 11, (v, u, w, n) => { const k = n(u * 3.1 + 0.3, w * 3.1); const c = mixc([118, 102, 80], [150, 130, 100], v); const s = 0.88 + 0.22 * k; return [c[0] * s, c[1] * s, c[2] * s, 120 + v * 90]; })],
  ["mud", () => mudTex(5, [140, 116, 86], [170, 144, 108])], ["mud2", () => mudTex(6, [128, 116, 98], [158, 142, 118])], ["mud3", () => mudTex(8, [146, 110, 82], [174, 138, 102])],
  ["roof", () => roofTex(9, [142, 124, 96], [172, 152, 118])], ["roof2", () => roofTex(19, [120, 104, 82], [150, 132, 104])], ["roof3", () => roofTex(23, [150, 128, 100], [176, 156, 124])],
  ["court", () => texCanvas(128, 29, (v, u, w, n) => { const k = n(u * 8, w * 8); const c = mixc([124, 108, 84], [156, 138, 108], v * 0.6 + k * 0.4); return [...c, 120 + v * 90]; })],
  // طابوق مفخور مربع 33 سم بفواصل قير (أرضيات الأحواش الكبيرة) — 8×8 طابوقات بالخامة
  ["bpave", () => texCanvas(256, 37, (v, u, w) => {
    const bx = Math.floor(u * 8), by = Math.floor(w * 8), fx = (u * 8) % 1, fy = (w * 8) % 1, j = fx < 0.05 || fy < 0.05;
    const h = Math.sin(bx * 12.9898 + by * 78.233) * 43758.5453, r = h - Math.floor(h), c = mixc([166, 138, 100], [198, 170, 126], r * 0.6 + v * 0.4), k = j ? 0.58 : 1;
    return [c[0] * k, c[1] * k * 0.98, c[2] * k * 0.95, j ? 70 : 150 + v * 70];
  })],
  ["water", () => texCanvas(256, 3, (v, u, w, n) => { const k = n(u * 2 + 0.5, w * 7); const c = mixc([48, 52, 36], [76, 76, 52], v * 0.7 + k * 0.3); return [...c, 120 + 120 * k]; })],   // الفرات: طيني مخضر، مو أزرق
  ["door", () => texCanvas(64, 41, (v, u, w, n) => {   // 🚪 باب خشب: 4 ألواح عمودية وعارضتين، والخشب محروگ ومتوسّخ من تحت
    const pu = (u * 4) % 1, gap = pu < 0.06, bat = Math.abs(w - 0.2) < 0.035 || Math.abs(w - 0.8) < 0.035, gr = n(u * 16, w * 2), dirt = 1 - 0.22 * Math.max(0, 1 - w * 5);
    const c = mixc([70, 50, 34], [104, 78, 52], v * 0.5 + gr * 0.5), q = (gap ? 0.45 : bat ? 0.82 : 1) * dirt; return [c[0] * q, c[1] * q, c[2] * q, gap ? 40 : bat ? 230 : 150 + gr * 40];
  }, 128)],
  ["garden", () => texCanvas(256, 7, (v, u, w, n) => { const k = Math.pow(n(u * 4.3, w * 4.3), 1.6); const c = mixc([52, 70, 34], [104, 122, 58], v * 0.6 + k * 0.5); return [...c, 90 + 160 * k]; })],
  ["stone", () => texCanvas(64, 13, (v) => [32 + v * 22, 32 + v * 22, 36 + v * 22, 160 + v * 60])],
  ["field", () => fieldTex(512, 21)], ["frond", frondTex], ["roofs", roofscapeTex], ["cren", crenTex],
  ["bwT", () => buttressTex(61, [176, 162, 138], [204, 192, 168])],   // معبد مطلي (طين مكلّس)
  ["bwP", () => buttressTex(67, [150, 118, 82], [178, 146, 104])],    // القصر (طابوق مفخور)
  ["trunk", () => texCanvas(64, 31, (v, u, w) => { const band = 0.78 + 0.22 * Math.abs(Math.sin(w * Math.PI * 16)); const c = mixc([84, 72, 58], [118, 102, 82], v); return [c[0] * band, c[1] * band, c[2] * band, 90 + 120 * band * v]; })],
];
const WALLM = { tw: 5, th: 3.2, gloss: 0.02, relief: 1.1, wx: 1 }, ROOFM = { tw: 9, th: 9, gloss: 0.02, relief: 0.7, wx: 1 };
export const EXTRA_MAT = {
  earth: { tw: 48, th: 48, gloss: 0.02, relief: 0.5, wx: 1 }, mud: WALLM, mud2: WALLM, mud3: WALLM, roof: ROOFM, roof2: ROOFM, roof3: ROOFM,
  court: { tw: 4, th: 4, gloss: 0.03, relief: 0.8, wx: 0.8 }, bpave: { tw: 2.64, th: 2.64, gloss: 0.03, relief: 0.9, wx: 0.6 }, field: { tw: 420, th: 420, gloss: 0.04, relief: 0.8, wx: 0.35 },
  frond: { tw: 1, th: 1, gloss: 0.1, relief: 0, cut: 1, two: 1, sway: 1, wx: 0 }, trunk: { tw: 1, th: 1, gloss: 0.02, relief: 1.2, wx: 0.3 },
  roofs: { tw: 72, th: 72, gloss: 0.02, relief: 0.4, wx: 0.8 }, cren: { tw: 1.6, th: 1.6, gloss: 0.03, relief: 0.3, cut: 1, two: 1, wx: 0.7 },
  bwT: { tw: 6.4, th: 6.4, gloss: 0.03, relief: 1.2, wx: 0.55 }, bwP: { tw: 6.4, th: 6.4, gloss: 0.03, relief: 1.2, wx: 0.7 },
  plain: { tw: 1.32, th: 0.704, gloss: 0.04, relief: 2.0, tint: 0.8, wx: 0.65 },
  water: { tw: 34, th: 34, gloss: 0.78, relief: 0.9, wave: 1, wx: 0 }, door: { tw: 0.95, th: 1.95, gloss: 0.06, relief: 1.2, wx: 0.5 }, garden: { tw: 30, th: 30, gloss: 0.08, relief: 1.6, wx: 0.35 }, stone: { tw: 2.5, th: 2.5, gloss: 0.6, relief: 0.6, wx: 0.4 },
};
// منطقة الظلال الدقيقة (خريطة الظل): القلب — من الفرات لشرق مرگس، ومن شمال البوابة لجنوب إيساگيلا
export const SM_BOX = [-760, -2, -230, 560, 105, 1170];

/* ---------- 🏛️ المعالم (للبطاقات واللمس): صناديق تقريبية بالشبكة ---------- */
export const LANDMARKS = [];
export const OVENS = [];   // 🔥 [x, z] لكل تنور بحوش (للطيران لبطاقة «التنّور»)

/* =====================================================================================
   🧱 بناء بابل
   ===================================================================================== */
export function buildBabylon(photo, opt = {}) {
  const B = builder(); const { box6, vw, hz, box, tri } = B;
  buildCity(photo, B, { city: true });           // شارع الموكب شمال البوابة بجدران الأسود + بوابة عشتار بالتفصيل
  const R = rng(77), R2 = rng(991), lights = [], dec = [], LM = (k, b) => LANDMARKS.push({ k, b });   // R2: النخل الإضافي (ما يحرّك قرعة البيوت)
  // 🔥 تنانير بأحواش بعض البيوت (دخانها يطلع بالـGPU — babylon.js SMK). القرعة بهاش المكان، مو بـ R، حتى ما يتغيّر شي ثاني بالمدينة
  const smoke = [], hs = (x, z) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
  const oven = (a0, b0, a1, b1, pr) => { const k = hs(a0, b0); if (k >= pr || a1 - a0 < 3 || b1 - b0 < 3) return; const c = Math.floor(hs(b1, a1) * 4), x = c & 1 ? a1 - 1.1 : a0 + 1.1, z = c & 2 ? b1 - 1.1 : b0 + 1.1; smoke.push(x, 1.1, z); OVENS.push([x, z]); };
  LANDMARKS.length = 0; OVENS.length = 0; LM("gate", [-17, 0, -3, 17, 24, 23]); LM("street", [-14, 0, -190, 14, 13, -3]);
  const WALL = ["mud", "mud2", "mud3"], ROOF = ["roof", "roof2", "roof3"];
  /* --- أدوات --- */
  // ظل ناعم عند قاعدة البناية (برّه) أو على حواف الحوش (جوّه): يتجمّع ويترسم بطبقة وحدة فوك الأرض
  const decal = (x0, z0, x1, z1, r, inner = false, y = 0.1) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz2 = (z1 - z0) / 2, m = inner ? 0 : r, rr = inner ? -r : r;
    const P = (a, b) => [cx + a, y, cz + b], q = [[-hx - m, -hz2 - m], [hx + m, -hz2 - m], [hx + m, hz2 + m], [-hx - m, hz2 + m]];
    for (const i of [0, 1, 2, 0, 2, 3]) { const [a, b] = q[i]; dec.push(...P(a, b), hx, hz2, rr, a, b); }
  };
  // صندوق مايل (للأشياء اللي على الشمال الحقيقي: الجسر، ضفاف النهر) — زاوية ang حول y
  const obox = (m, cx, cz, hl, hw, ang, y0, y1, top = m, faces = "nsewt") => {
    const c = Math.cos(ang), s = Math.sin(ang), P = (u, v, y) => [cx + u * c - v * s, y, cz + u * s + v * c];
    const wall = (u0, v0, u1, v1, n) => {
      const a = P(u0, v0, y0), b2 = P(u1, v1, y0), cc = P(u1, v1, y1), d = P(u0, v0, y1), L = Math.hypot(u1 - u0, v1 - v0), nn = [n[0] * c - n[1] * s, 0, n[0] * s + n[1] * c];
      const tw = 1.32, th = 0.704; tri(m, a, b2, cc, nn, [0, y0 / th], [L / tw, y0 / th], [L / tw, y1 / th]); tri(m, a, cc, d, nn, [0, y0 / th], [L / tw, y1 / th], [0, y1 / th]);
    };
    if (faces.includes("n")) wall(hl, -hw, -hl, -hw, [0, -1]); if (faces.includes("s")) wall(-hl, hw, hl, hw, [0, 1]);
    if (faces.includes("w")) wall(-hl, -hw, -hl, hw, [-1, 0]); if (faces.includes("e")) wall(hl, hw, hl, -hw, [1, 0]);
    if (faces.includes("t")) { const a = P(-hl, -hw, y1), b2 = P(hl, -hw, y1), cc = P(hl, hw, y1), d = P(-hl, hw, y1), uv = (p) => [p[0] / 9, p[2] / 9]; tri(top, a, b2, cc, [0, 1, 0], uv(a), uv(b2), uv(cc)); tri(top, a, cc, d, [0, 1, 0], uv(a), uv(cc), uv(d)); }
  };
  // سطح أفقي من 4 نقاط (أرض مايلة الحواف — حول النهر)
  const quad = (m, pts, y, tw = 48) => { const p = pts.map(([a, b]) => [a, y, b]), uv = (q) => [q[0] / tw, q[2] / tw]; tri(m, p[0], p[1], p[2], [0, 1, 0], uv(p[0]), uv(p[1]), uv(p[2])); tri(m, p[0], p[2], p[3], [0, 1, 0], uv(p[0]), uv(p[2]), uv(p[3])); };
  // شرافات (شريط شفاف بوجهين) فوك حافة: من (x0,z0) لـ (x1,z1)
  const cren = (x0, z0, x1, z1, y) => { const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1; vw("cren", x0, z0, x1, z1, y, y + 1.6, [dz / l, 0, -dx / l], 0, y); };
  // بناية ضخمة بدعامات + شرافات + ظل عند القاعدة
  const mass = (m, x0, z0, x1, z1, h, top = "roof", cr = true, f = "nsewt") => {
    box(m, x0, 0, z0, x1, h, z1, f, top);
    if (cr) { cren(x0, z0, x1, z0, h); cren(x1, z1, x0, z1, h); cren(x0, z1, x0, z0, h); cren(x1, z0, x1, z1, h); }
    decal(x0, z0, x1, z1, Math.min(9, h * 0.55));
  };
  // بناية حول فناء (معبد، جناح قصر): 4 أجنحة + الفناء
  const courtB = (m, x0, z0, x1, z1, h, cx0, cz0, cx1, cz1, floor = "court", top = "roof", y0 = 0) => {
    const y1 = y0 + h;
    box(m, x0, y0, z0, x1, y1, cz0, "nsewt", top); box(m, x0, y0, cz1, x1, y1, z1, "nsewt", top);
    box(m, x0, y0, cz0, cx0, y1, cz1, "ewt", top); box(m, cx1, y0, cz0, x1, y1, cz1, "ewt", top);
    cren(x0, z0, x1, z0, y1); cren(x1, z1, x0, z1, y1); cren(x0, z1, x0, z0, y1); cren(x1, z0, x1, z1, y1);
    hz(floor, cx0, cz0, cx1, cz1, y0 + 0.05); if (!y0) { decal(x0, z0, x1, z1, Math.min(9, h * 0.55)); decal(cx0, cz0, cx1, cz1, Math.min(7, (cx1 - cx0) * 0.3), true); }
  };
  // مضلّع محدّب بجدران وسقف (التحصين الغربي)
  const prism = (m, pts, y0, y1, top = m) => {
    const n = pts.length; let cx = 0, cz = 0; for (const p of pts) { cx += p[0] / n; cz += p[1] / n; }
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; let nn = [dz / L, 0, -dx / L]; if (nn[0] * ((a[0] + b[0]) / 2 - cx) + nn[2] * ((a[1] + b[1]) / 2 - cz) < 0) nn = [-nn[0], 0, -nn[2]]; vw(m, a[0], a[1], b[0], b[1], y0, y1, nn); }
    const uv = (p) => [p[0] / 9, p[1] / 9];
    for (let i = 1; i < n - 1; i++) tri(top, [pts[0][0], y1, pts[0][1]], [pts[i][0], y1, pts[i][1]], [pts[i + 1][0], y1, pts[i + 1][1]], [0, 1, 0], uv(pts[0]), uv(pts[i]), uv(pts[i + 1]));
  };
  // قبو (نص اسطوانة) طوله على x — البناية المقبّبة
  const vault = (x0, z0, x1, z1, y) => {
    const r = (z1 - z0) / 2, zc = (z0 + z1) / 2, N = 8, U = (x1 - x0) / 1.32, arc = (i) => (Math.PI * r * i / N) / 0.704;
    const pt = (a) => [zc - Math.cos(a) * r, y + Math.sin(a) * r];
    for (let i = 0; i < N; i++) {
      const a0 = Math.PI * i / N, a1 = Math.PI * (i + 1) / N, p0 = pt(a0), p1 = pt(a1), am = (a0 + a1) / 2, n = [0, Math.sin(am), -Math.cos(am)];
      tri("plain", [x0, p0[1], p0[0]], [x1, p0[1], p0[0]], [x1, p1[1], p1[0]], n, [0, arc(i)], [U, arc(i)], [U, arc(i + 1)]);
      tri("plain", [x0, p0[1], p0[0]], [x1, p1[1], p1[0]], [x0, p1[1], p1[0]], n, [0, arc(i)], [U, arc(i + 1)], [0, arc(i + 1)]);
      for (const [x, sx] of [[x0, -1], [x1, 1]]) tri("plain", [x, y, zc], [x, p0[1], p0[0]], [x, p1[1], p1[0]], [sx, 0, 0], [0, 0], [p0[0] / 1.32, (p0[1] - y) / 0.704], [p1[0] / 1.32, (p1[1] - y) / 0.704]);
    }
  };
  /* 🌴 نخلة */
  const palm = (x, z, h, lod = 1, rr = R) => {
    const R = rr, la = R() * 6.2832, lean = 0.02 + R() * 0.07, tx = x + Math.cos(la) * lean * h, tz = z + Math.sin(la) * lean * h, wb = 0.34, wt = 0.25, vv = h / 1.6;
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
  /* 🏠 بيت طين (بيوت مرگس: حوش ≈ 100 م² بالنص، والبيت ≈ 400 م² — وبعضها أكبر بكثير) */
  const house = (x0, z0, x1, z1, h) => {
    const w = x1 - x0, d = z1 - z0, k = Math.floor(R() * 3), wm = WALL[k], rm = ROOF[R() < 0.6 ? k : (k + 1) % 3];
    let flat = true;
    if (w > 11 && d > 11 && R() < 0.88) {
      const cw = Math.min(Math.min(w, d) * (0.32 + R() * 0.14), 16), cx = x0 + w / 2 + (R() - 0.5) * (w - cw - 6) * 0.5, cz = z0 + d / 2 + (R() - 0.5) * (d - cw - 6) * 0.5;
      const a0 = cx - cw / 2, a1 = cx + cw / 2, b0 = cz - cw / 2, b1 = cz + cw / 2, h2 = R() < 0.3 ? h + 2.8 : h; flat = h2 === h;
      box(wm, x0, 0, z0, x1, h2, b0, "nsewt", rm); box(wm, x0, 0, b1, x1, h, z1, "nsewt", rm);
      box(wm, x0, 0, b0, a0, h, b1, "ewt", rm); box(wm, a1, 0, b0, x1, h, b1, "ewt", rm);
      hz("court", a0, b0, a1, b1, 0.04); decal(a0, b0, a1, b1, Math.min(5, cw * 0.32), true); oven(a0, b0, a1, b1, 0.075);
      if (R() < 0.25) palm(cx + (R() - 0.5) * cw * 0.4, cz + (R() - 0.5) * cw * 0.4, 7 + R() * 4);
      else if (hs(cx + 0.37, cz + 0.11) < 0.2) palm(cx + (hs(cz, cx) - 0.5) * cw * 0.4, cz + (hs(cx, cz + 1) - 0.5) * cw * 0.4, 7.5 + 4 * hs(cz + 2, cx), 1, R2);
    } else {
      box(wm, x0, 0, z0, x1, h, z1, "nsewt", rm);
      if (w > 6 && d > 6 && R() < 0.35) { const sx = x0 + 1 + R() * (w - 4.4), sz = z0 + 1 + R() * (d - 4.4); box(wm, sx, h, sz, sx + 2.4, h + 2.1, sz + 2.4, "nsewt", rm); }
    }
    if (flat && R() < 0.45) { const t = 0.35, ph = 0.75; box(wm, x0, h, z0, x1, h + ph, z0 + t, "nsewt"); box(wm, x0, h, z1 - t, x1, h + ph, z1, "nsewt"); box(wm, x0, h, z0 + t, x0 + t, h + ph, z1 - t, "ewt"); box(wm, x1 - t, h, z0 + t, x1, h + ph, z1 - t, "ewt"); }
    decal(x0, z0, x1, z1, Math.min(4.5, h * 0.6));
    // 🚪 باب خشب بواجهة وحدة، وفوكه عارضة من جذع نخل (القرعة بهاش المكان، مو بـ R، حتى ما تتغيّر المدينة)
    const sd = Math.floor(hs(x0 * 1.31 + 0.7, z1 * 0.77) * 4), L = sd < 2 ? w : d, dw = 0.95, dh = 1.95, o = 0.04;
    if (L > 3.2) {
      const c = (sd < 2 ? x0 : z0) + L * (0.5 + (hs(z0 + 0.3, x1) - 0.5) * 0.44);
      if (sd === 0) { vw("door", c + dw / 2, z0 - o, c - dw / 2, z0 - o, 0, dh, [0, 0, -1]); box("trunk", c - 0.72, dh, z0 - 0.13, c + 0.72, dh + 0.17, z0, "nt"); }
      else if (sd === 1) { vw("door", c - dw / 2, z1 + o, c + dw / 2, z1 + o, 0, dh, [0, 0, 1]); box("trunk", c - 0.72, dh, z1, c + 0.72, dh + 0.17, z1 + 0.13, "st"); }
      else if (sd === 2) { vw("door", x0 - o, c - dw / 2, x0 - o, c + dw / 2, 0, dh, [-1, 0, 0]); box("trunk", x0 - 0.13, dh, c - 0.72, x0, dh + 0.17, c + 0.72, "wt"); }
      else { vw("door", x1 + o, c + dw / 2, x1 + o, c - dw / 2, 0, dh, [1, 0, 0]); box("trunk", x1, dh, c - 0.72, x1 + 0.13, dh + 0.17, c + 0.72, "et"); }
    }
  };
  const lots = (x0, z0, x1, z1, dep, f) => {
    const w = x1 - x0, d = z1 - z0;
    if (dep > 0 && Math.max(w, d) > 22 && (Math.max(w, d) > 36 || R() < 0.75)) {
      const gap = R() < 0.28 ? 2.4 + R() * 1.2 : 0.3;
      if (w >= d) { const sp = x0 + w * (0.36 + R() * 0.28); lots(x0, z0, sp - gap / 2, z1, dep - 1, f); lots(sp + gap / 2, z0, x1, z1, dep - 1, f); }
      else { const sp = z0 + d * (0.36 + R() * 0.28); lots(x0, z0, x1, sp - gap / 2, dep - 1, f); lots(x0, sp + gap / 2, x1, z1, dep - 1, f); }
      return;
    }
    f(x0, z0, x1, z1);
  };
  const skip = [];   // مناطق محجوزة (معابد، أماكن)
  const free = (x0, z0, x1, z1) => !skip.some(([a, b, c, d]) => x1 > a && x0 < c && z1 > b && z0 < d);
  const putHouse = (lit) => (x0, z0, x1, z1) => { if (!free(x0, z0, x1, z1) || x1 - x0 < 5 || z1 - z0 < 5) return; const h = R() < 0.22 ? 7 + R() * 2 : 4.6 + R() * 1.8; house(x0, z0, x1, z1, h); if (R() < lit) lights.push((x0 + x1) / 2, h + 1, (z0 + z1) / 2); };
  // حي بعيد بالمرتبة الثانية: بيوت بسيطة (صندوق أو شكل L يترك حوش بالزاوية) — أرخص من البيت الكامل بس حقيقي من الجو
  const farHouse = (x0, z0, x1, z1) => {
    if (!free(x0, z0, x1, z1) || x1 - x0 < 5 || z1 - z0 < 5) return;
    const w = x1 - x0, d = z1 - z0, k = Math.floor(R() * 3), h = R() < 0.22 ? 7 + R() * 1.6 : 4.4 + R() * 1.8, wm = WALL[k], rm = ROOF[(k + (R() < 0.5 ? 0 : 1)) % 3];
    if (w > 13 && d > 13 && R() < 0.8) {
      const zc = z0 + d * (0.5 + R() * 0.12), xc = R() < 0.5 ? x0 + w * 0.42 : x1 - w * 0.42, west = xc < (x0 + x1) / 2;
      box(wm, x0, 0, z0, x1, h, zc, "nsewt", rm); box(wm, west ? x0 : xc, 0, zc, west ? xc : x1, h * (R() < 0.3 ? 0.85 : 1), z1, "nsewt", rm);
      decal(west ? xc : x0, zc, west ? x1 : xc, z1, Math.min(4, Math.min(w, d) * 0.22), true); oven(west ? xc : x0, zc, west ? x1 : xc, z1, 0.045);
      { const ca = west ? xc : x0, cc = west ? x1 : xc; if (cc - ca > 5 && z1 - zc > 5 && hs(cc + 0.7, zc) < 0.15) palm((ca + cc) / 2 + (hs(zc, cc) - 0.5) * 2, (zc + z1) / 2 + (hs(cc, z1) - 0.5) * 2, 7 + 4 * hs(z1, ca), 0.5, R2); }   // 🌴 نخلة بحوش بعض البيوت
    } else box(wm, x0, 0, z0, x1, h, z1, "nsewt", rm);
    decal(x0, z0, x1, z1, Math.min(4, h * 0.6));
    if (R() < 0.05) lights.push((x0 + x1) / 2, h + 1, (z0 + z1) / 2);
  };
  // أرخص شي (تلفونات ضعيفة، والمدينة الغربية البعيدة): بلوك واحد ملمسه سطوح وأحواش — وكل بلوك ياخذ قطعة مختلفة من الملمس
  const slab = (x0, z0, x1, z1) => {
    if (!free(x0, z0, x1, z1)) return; const h = 5.2 + R() * 2.6, k = Math.floor(R() * 3), du = R() * 72, dv = R() * 72, y = h, uv = (x, z) => [(x + du) / 72, (z + dv) / 72];
    box(WALL[k], x0, 0, z0, x1, h, z1, "nsew");
    tri("roofs", [x0, y, z0], [x1, y, z0], [x1, y, z1], [0, 1, 0], uv(x0, z0), uv(x1, z0), uv(x1, z1)); tri("roofs", [x0, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0], uv(x0, z0), uv(x1, z1), uv(x0, z1));
    decal(x0, z0, x1, z1, 3.5); if (R() < 0.18) lights.push((x0 + x1) / 2, h + 1, (z0 + z1) / 2);
  };
  const HIQ = (opt.tier ?? 1) >= 1;
  const blocks = (x0, z0, x1, z1, inside = () => true, real = HIQ) => {
    for (let z = z0; z < z1;) {
      const bd = 50 + R() * 34, zz = Math.min(z + bd, z1);
      for (let x = x0; x < x1;) {
        const bw = 48 + R() * 40, xx = Math.min(x + bw, x1), g = 3 + R() * 3;
        if (xx - x > 20 && zz - z > 20 && inside(x, z, xx - g, zz - g)) { if (real) lots(x + 1, z + 1, xx - g, zz - g, 4, farHouse); else slab(x + 1, z + 1, xx - g, zz - g); }
        x = xx;
      }
      z = zz;
    }
  };

  /* --- 🌊 الأرض، الفرات (شمال-جنوب حقيقي، ماي أوطى من الضفاف)، والحقول برّه السور --- */
  const Nn = -240, FAR = 4200, EM = CITY.e + 14, SM = CITY.s + 14, Wc = CITY.w - 14, MW = 30;
  const eA = riverE, wA = riverW, CZ0 = 226, CZ1 = 239;
  // شرق النهر: المدينة الشرقية (الأرض مقطوعة عند القناة حتى ماي القناة يبين)
  const zs = (a, b) => [a, ...RN.filter((z) => z > a && z < b), b];
  const strip = (m, a, b, xl, xr, y, tw = 48) => { const n = zs(a, b), X = (f, z) => (typeof f === "function" ? f(z) : f); for (let i = 0; i < n.length - 1; i++) { const z0 = n[i], z1 = n[i + 1]; quad(m, [[X(xl, z0), z0], [X(xr, z0), z0], [X(xr, z1), z1], [X(xl, z1), z1]], y, tw); } };
  strip("earth", Nn, CZ0, eA, EM, -0.12);
  quad("earth", [[320, CZ0], [EM, CZ0], [EM, CZ1], [320, CZ1]], -0.12);
  strip("earth", CZ1, SM, eA, EM, -0.12);
  // الخندق (شرق وجنوب) — عرضه تقدير
  quad("water", [[EM, Nn], [EM + MW, Nn], [EM + MW, SM + MW], [EM, SM + MW]], -1.2, 34);
  quad("water", [[eA(SM), SM], [EM, SM], [EM, SM + MW], [eA(SM + MW), SM + MW]], -1.2, 34);
  vw("plain", EM, Nn, EM, SM, -1.2, -0.1, [1, 0, 0]); vw("plain", EM + MW, SM + MW, EM + MW, Nn, -1.2, -0.1, [-1, 0, 0]);
  vw("plain", EM, SM, eA(SM), SM, -1.2, -0.1, [0, 0, 1]); vw("plain", eA(SM + MW), SM + MW, EM + MW, SM + MW, -1.2, -0.1, [0, 0, -1]);
  // غرب النهر
  strip("earth", -20, SM, Wc, wA, -0.12);
  // حقول وبساتين برّه السور
  quad("field", [[eA(-FAR), -FAR], [FAR, -FAR], [FAR, Nn], [eA(Nn), Nn]], -0.1, 420);
  quad("field", [[EM + MW, Nn], [FAR, Nn], [FAR, SM + MW], [EM + MW, SM + MW]], -0.1, 420);
  quad("field", [[eA(SM + MW), SM + MW], [FAR, SM + MW], [FAR, FAR], [eA(FAR), FAR]], -0.1, 420);
  quad("field", [[-FAR, -FAR], [wA(-FAR), -FAR], [wA(-20), -20], [-FAR, -20]], -0.1, 420);
  quad("field", [[-FAR, -20], [Wc, -20], [Wc, SM], [-FAR, SM]], -0.1, 420);
  quad("field", [[-FAR, SM], [wA(SM), SM], [wA(FAR), FAR], [-FAR, FAR]], -0.1, 420);
  strip("water", -FAR, FAR, wA, eA, -1.3, 34);
  { const n = zs(-FAR, FAR); for (let i = 0; i < n.length - 1; i++) { const z0 = n[i], z1 = n[i + 1];
    for (const [f, s] of [[eA, -1], [wA, 1]]) { const dx = f(z1) - f(z0), dz = z1 - z0, L = Math.hypot(dx, dz); vw("plain", f(z0), z0, f(z1), z1, -1.3, -0.1, [s * dz / L, 0, -s * dx / L]); } } }
  for (let z = -600; z < 2200; z += 100) LM("river", [Math.min(wA(z), wA(z + 100)), -1.5, z, Math.max(eA(z), eA(z + 100)), 0.2, z + 100]);
  // أرصفة الفرات (سور أرختو) جوّه المدينة: طابوق مفخور ببيتومين (كولدفاي)
  const bankSeg = (f, a, b, cb) => { const n = zs(a, b); for (let i = 0; i < n.length - 1; i++) { for (let k = 0, m = Math.max(1, Math.round((n[i + 1] - n[i]) / 60)); k < m; k++) { const z0 = n[i] + (n[i + 1] - n[i]) * k / m, z1 = n[i] + (n[i + 1] - n[i]) * (k + 1) / m, ax = f(z0), bx = f(z1); cb((ax + bx) / 2, (z0 + z1) / 2, Math.hypot(bx - ax, z1 - z0), Math.atan2(z1 - z0, bx - ax)); } } };
  bankSeg(wA, CITY.n, CITY.s, (cx, cz, L, ang) => obox("plain", cx, cz, L / 2, 3, ang, -1.3, 2.2, "plain"));
  for (const [a, b] of [[CITY.n, 236], [1120, CITY.s]]) bankSeg(eA, a, b, (cx, cz, L, ang) => obox("plain", cx, cz, L / 2, 3, ang, -1.3, 2.2, "plain"));
  /* 🧱 سور نبونيد على ضفة الفرات الشرقية (قدّام سور أرختو مال نبوبولاصر): عرضه 7.67 م، وأبراج عريضة (7.3 م) وضيّقة (6.3 م)
        بالتناوب كل ~19 م، طابوقه بالقير (كولدفاي). الارتفاع تقدير. فتحة عند الجسر. */
  { const H = 9, segs = [[236, 943], [970, 1120]];
    for (const [a, b] of segs) {
      bankSeg(eA, a, b, (cx, cz, L, ang) => { const nx = Math.sin(ang), nz = -Math.cos(ang); obox("plain", cx + nx * 3.84, cz + nz * 3.84, L / 2 + 0.3, 3.84, ang, -1.3, H, "roof2"); });
      let acc = 9.5, pz = a, px = eA(a), big = true;
      for (let z = a + 0.5; z <= b; z += 0.5) {
        const x = eA(z); acc += Math.hypot(x - px, z - pz);
        if (acc >= 19) { acc -= 19; const ang = Math.atan2(z - pz, x - px), nx = Math.sin(ang), nz = -Math.cos(ang), w = big ? 7.3 : 6.3; obox("plain", x + nx * 2.44, z + nz * 2.44, w / 2, 5.24, ang, -1.3, H + 3, "roof2"); big = !big; }
        px = x; pz = z;
      }
      for (let z = a + 40; z < b; z += 120) lights.push(eA(z) + 4, H + 1, z);
    }
    LM("rwall", [Math.min(eA(236), eA(1120)) - 4, -1.3, 236, Math.max(eA(236), eA(1120)) + 10, H + 3, 1120]); }

  /* --- 🧱 السور الداخلي المزدوج (كولدفاي): إمگور-إنليل 6.5 م (جوّه) + نيميتي-إنليل 3.72 م (برّه)، بيناتهم 7.2 م.
         أبراج إمگور كل 18.1 م (كبير ويا صغير بالتناوب)، وأبراج نيميتي كل 20.5 م. الارتفاع تقدير (كولدفاي: 12–24 م). --- */
  const HI = 15, HO = 11;
  const runN = (x0, x1, zo, zi, holes = []) => {   // سور شمالي/جنوبي: zo = وجه السور الخارجي البرّاني (نيميتي)، zi = إمگور
    const segs = [[x0, x1]]; for (const [h0, h1] of holes) { const s = segs.pop(); segs.push([s[0], h0], [h1, s[1]]); }
    const dir = Math.sign(zi - zo);   // +1: البرّاني شمال
    for (const [a, b] of segs) {
      if (b - a < 2) continue;
      const o0 = zo, o1 = zo + dir * 3.72, i0 = zo + dir * 10.92, i1 = zo + dir * 17.42;
      box("plain", a, 0, Math.min(o0, o1), b, HO, Math.max(o0, o1), "nsewt"); box("plain", a, 0, Math.min(i0, i1), b, HI, Math.max(i0, i1), "nsewt");
      cren(a, Math.min(o0, o1), b, Math.min(o0, o1), HO); cren(b, Math.max(o0, o1), a, Math.max(o0, o1), HO); cren(a, Math.min(i0, i1), b, Math.min(i0, i1), HI);
      for (let x = a + 8; x < b - 6; x += 20.5) { const z0 = dir > 0 ? o0 - 2.1 : o1, z1 = dir > 0 ? o1 : o0 + 2.1; box("plain", x - 2.55, 0, Math.min(z0, z1), x + 2.55, HO + 3, Math.max(z0, z1), "nsewt"); }
      let big = true; for (let x = a + 9; x < b - 6; x += 18.1, big = !big) { const w = big ? 4.8 : 3.4, p = big ? 3 : 1, z0 = dir > 0 ? i0 - p : i1, z1 = dir > 0 ? i1 : i0 + p; box("plain", x - w, 0, Math.min(z0, z1), x + w, HI + 4, Math.max(z0, z1), "nsewt"); }
      decal(a, Math.min(o0, o1), b, Math.max(o0, o1), 5); decal(a, Math.min(i0, i1), b, Math.max(i0, i1), 6); LM("walls", [a, 0, Math.min(o0, i1) - 2, b, HI + 4, Math.max(o0, i1) + 2]);
    }
  };
  const runE = (z0, z1, xo, xi, holes = []) => {   // سور شرقي/غربي
    const segs = [[z0, z1]]; for (const [h0, h1] of holes) { const s = segs.pop(); segs.push([s[0], h0], [h1, s[1]]); }
    const dir = Math.sign(xi - xo);
    for (const [a, b] of segs) {
      if (b - a < 2) continue;
      const o0 = xo, o1 = xo + dir * 3.72, i0 = xo + dir * 10.92, i1 = xo + dir * 17.42;
      box("plain", Math.min(o0, o1), 0, a, Math.max(o0, o1), HO, b, "nsewt"); box("plain", Math.min(i0, i1), 0, a, Math.max(i0, i1), HI, b, "nsewt");
      cren(Math.min(o0, o1), b, Math.min(o0, o1), a, HO); cren(Math.max(o0, o1), a, Math.max(o0, o1), b, HO); cren(Math.min(i0, i1), b, Math.min(i0, i1), a, HI);
      for (let z = a + 8; z < b - 6; z += 20.5) { const x0 = dir > 0 ? o0 - 2.1 : o1, x1 = dir > 0 ? o1 : o0 + 2.1; box("plain", Math.min(x0, x1), 0, z - 2.55, Math.max(x0, x1), HO + 3, z + 2.55, "nsewt"); }
      let big = true; for (let z = a + 9; z < b - 6; z += 18.1, big = !big) { const w = big ? 4.8 : 3.4, p = big ? 3 : 1, x0 = dir > 0 ? i0 - p : i1, x1 = dir > 0 ? i1 : i0 + p; box("plain", Math.min(x0, x1), 0, z - w, Math.max(x0, x1), HI + 4, z + w, "nsewt"); }
      decal(Math.min(o0, o1), a, Math.max(o0, o1), b, 5); decal(Math.min(i0, i1), a, Math.max(i0, i1), b, 6); LM("walls", [Math.min(o0, i1) - 2, 0, a, Math.max(o0, i1) + 2, HI + 4, b]);
    }
  };
  const gateTowers = (x, z, horiz) => {   // بوابة: برجين عاليين عالجانبين
    for (const s of [-1, 1]) { if (horiz) box("plain", x + s * 9 - 5, 0, z - 2, x + s * 9 + 5, HI + 7, z + 20, "nsewt"); else box("plain", x - 2, 0, z + s * 9 - 5, x + 20, HI + 7, z + s * 9 + 5, "nsewt"); }
  };
  // المدينة الشرقية: الشمال (فتحة بوابة عشتار)، الشرق (بوابة مردوخ)، الجنوب (بوابة أوراش)
  runN(eA(CITY.n) + 6, CITY.e - 17, CITY.n, CITY.n + 17.42, [[-17, 17]]);
  runE(CITY.n, CITY.s, CITY.e, CITY.e - 17.42, [[SITE.marduk[1] - 7, SITE.marduk[1] + 7], [SITE.zababa[1] - 7, SITE.zababa[1] + 7]]);
  gateTowers(CITY.e - 17.4, SITE.marduk[1], false); LM("marduk", [CITY.e - 22, 0, SITE.marduk[1] - 16, CITY.e + 4, HI + 7, SITE.marduk[1] + 16]);
  // بوابة زبابا: نقّبها كولدفاي (Pleiades: من مخططاته) — هنا على خط السور (الفرق عن موقعها ~45 م)
  gateTowers(CITY.e - 17.4, SITE.zababa[1], false); LM("zababa", [CITY.e - 22, 0, SITE.zababa[1] - 16, CITY.e + 4, HI + 7, SITE.zababa[1] + 16]);
  runN(eA(CITY.s) + 6, CITY.e, CITY.s, CITY.s - 17.42, [[SITE.urash[0] - 7, SITE.urash[0] + 7]]);
  gateTowers(SITE.urash[0], CITY.s - 17.4, true); LM("urash", [SITE.urash[0] - 16, 0, CITY.s - 22, SITE.urash[0] + 16, HI + 7, CITY.s + 4]);
  // المدينة الغربية
  // البوابات الأربع الغربية ما انحفرت: مواقعها مقترحة (Pleiades من مخطط Pedersén 2021) — منقولة لخط السور الأقرب
  runN(CITY.w, wA(CITY.n) - 6, CITY.n, CITY.n + 17.42, [[SITE.enlil[0] - 7, SITE.enlil[0] + 7]]);
  gateTowers(SITE.enlil[0], CITY.n, true); LM("enlil", [SITE.enlil[0] - 16, 0, CITY.n - 4, SITE.enlil[0] + 16, HI + 7, CITY.n + 22]);
  runE(CITY.n, CITY.s, CITY.w, CITY.w + 17.42, [[SITE.king[1] - 7, SITE.king[1] + 7]]);
  gateTowers(CITY.w, SITE.king[1], false); LM("king", [CITY.w - 4, 0, SITE.king[1] - 16, CITY.w + 22, HI + 7, SITE.king[1] + 16]);
  runN(CITY.w, wA(CITY.s) - 6, CITY.s, CITY.s - 17.42, [[SITE.adad[0] - 7, SITE.adad[0] + 7], [SITE.shamash[0] - 7, SITE.shamash[0] + 7]]);
  for (const k of ["adad", "shamash"]) { gateTowers(SITE[k][0], CITY.s - 17.4, true); LM(k, [SITE[k][0] - 16, 0, CITY.s - 22, SITE[k][0] + 16, HI + 7, CITY.s + 4]); }
  // 🧱 السور الخارجي الشرقي (نبوخذنصّر): واجهة شمال-شرق 4400 م من تل بابل، جدارين 7 و7.8 م بينهم 12 م، أبراج كل 52.5 م (كولدفاي)
  { const a = SITE.babil, b0 = SITE.outer, d = [b0[0] - a[0], b0[1] - a[1]], L = Math.hypot(...d), u = [d[0] / L, d[1] / L], n = [u[1], -u[0]], ang = Math.atan2(u[1], u[0]);
    for (const [off, w] of [[0, 7], [-12 - 7.4, 7.8]]) { const cx = a[0] + u[0] * 2200 + n[0] * off, cz = a[1] + u[1] * 2200 + n[1] * off; obox("plain", cx, cz, 2200, w / 2, ang, 0, 14); }
    for (let t = 30; t < 4400; t += 52.5) { const cx = a[0] + u[0] * t + n[0] * -26, cz = a[1] + u[1] * t + n[1] * -26; obox("plain", cx, cz, 4.2, 6, ang, 0, 18); } }

  /* --- 🛣️ شارع الموكب (آي-إبور-شابو): من البوابة جنوب لحد سور الزقّورة، وبعدين غرب لجسر الفرات --- */
  const SW = 12;   // نص العرض (≈ 24 م — من خط الشارع بـ Pleiades/OSM)
  const PW = { z1: 945 };
  hz("pave", -5, 22, 5, PW.z1 + 20, 0.07); hz("brec", -SW, 22, -5, PW.z1 + 20, 0.07); hz("brec", 5, 22, SW, PW.z1 + 20, 0.07);
  const wy = eA(PW.z1 + 10);
  hz("pave", wy, PW.z1 + 5, -SW, PW.z1 + 15, 0.07); hz("brec", wy, PW.z1 - 2, -SW, PW.z1 + 5, 0.07); hz("brec", wy, PW.z1 + 15, -SW, PW.z1 + 22, 0.07);
  for (let z = 40; z < PW.z1; z += 24) lights.push(-SW - 0.5, 3.2, z, SW + 0.5, 3.2, z);
  for (let x = -40; x > wy; x -= 26) lights.push(x, 3.2, PW.z1 - 3, x, 3.2, PW.z1 + 23);
  LM("street", [-SW, 0, 22, SW, 4, PW.z1]);
  // 🌊 قناة ليبيل-خيگالا جنوب القصر (عرضها الأصلي 13 م — كولدفاي)، والشارع يعبرها بجسر
  hz("water", eA(232) - 4, CZ0, -SW - 1, CZ1, -1.1); hz("water", SW + 1, CZ0, 320, CZ1, -1.1); hz("pave", -SW, CZ0 - 1, SW, CZ1 + 1, 0.5);
  vw("plain", -SW, CZ1 + 1, SW, CZ1 + 1, -1.1, 0.5, [0, 0, 1]); vw("plain", SW, CZ0 - 1, -SW, CZ0 - 1, -1.1, 0.5, [0, 0, -1]);
  for (const zz of [CZ0, CZ1]) { const s = zz === CZ0 ? -1 : 1; vw("plain", s < 0 ? -SW - 1 : eA(232) - 4, zz, s < 0 ? eA(232) - 4 : -SW - 1, zz, -1.1, -0.1, [0, 0, -s]); vw("plain", s < 0 ? 320 : SW + 1, zz, s < 0 ? SW + 1 : 320, zz, -1.1, -0.1, [0, 0, -s]); }

  /* --- 👑 القصر الجنوبي (Südburg): أضلاعه ≈ 200/310/120/270 م، خمس ساحات من الشرق للغرب؛ الساحة الرئيسية 55×60 م
         وجنوبها قاعة العرش 17×52 م بجدران 6 م (كولدفاي). المخطط من بصمة OSM بـ Pleiades. --- */
  {
    const P = [LL(44.4224879, 32.5433055), LL(44.4197234, 32.5425995), LL(44.4196990, 32.5414206), LL(44.4229757, 32.5416262)];   // NE, NW, SW, SE
    const xE = Math.min(P[0][0], P[3][0]) - 2, zN = Math.max(P[0][1], P[1][1]) + 2;
    const south = (x) => P[3][1] + (x - P[3][0]) * (P[2][1] - P[3][1]) / (P[2][0] - P[3][0]);
    const westZ = (x) => P[1][1] + (x - P[1][0]) * (P[2][1] - P[1][1]) / (P[2][0] - P[1][0]);
    const courts = [[-72, 68, -24, 118, "east"], [-128, 36, -84, 92, "central"], [-196, 34, -141, 94, "main"], [-252, 38, -210, 90, "west"], [-283, 58, -259, 100, "west2"]];
    const VB = [-52, 28, -18, 62];   // البناية المقبّبة (≈ 34 م — كولدفاي: ربع «4 پلثرا» اللي كتبها سترابو وديودور)
    const holes = [...courts, VB].sort((p, q) => p[1] - q[1]);
    const throne = [-194.5, 100, -142.5, 117];
    const xW = P[2][0];
    for (let x = xW + 2; x < xE; x += 6) {
      const x1 = Math.min(x + 6, xE), xm = (x + x1) / 2, zS = south(xm) - 2, z0 = xm < P[1][0] ? Math.max(zN, westZ(xm) + 2) : zN;
      if (zS - z0 < 6) continue;
      let cuts = [[z0, zS]];
      for (const [a, b, c, d] of holes) if (xm > a && xm < c) { const s = cuts.pop(); cuts.push([s[0], b], [d, s[1]]); }
      if (xm > throne[0] - 6 && xm < throne[2] + 6) { const s = cuts.pop(); cuts.push([s[0], throne[1] - 6], [throne[3] + 6, s[1]]); }
      for (const [a, b] of cuts) if (b - a > 1) box("bwP", x, 0, a, x1, 13, b, "nsewt", "roof2");
    }
    for (const [a, b, c, d] of courts) { hz("bpave", a, b, c, d, 0.05); decal(a, b, c, d, 6, true); }
    // قاعة العرش: أعلى، وواجهتها على الساحة الرئيسية مزجّجة (اللوح المحفوظ ببرلين)
    box("bwP", throne[0] - 6, 0, throne[1] - 6, throne[2] + 6, 20, throne[3] + 6, "sewt", "roof3");
    vw("lapis", throne[2] + 6, throne[1] - 6, throne[0] - 6, throne[1] - 6, 0, 20, [0, 0, -1]);
    cren(throne[0] - 6, throne[1] - 6, throne[2] + 6, throne[1] - 6, 20);
    // السور البرّاني للقصر + شرافات
    for (let i = 0; i < 4; i++) { const p = P[i], q = P[(i + 1) % 4]; cren(p[0], p[1], q[0], q[1], 13); }
    decal(P[1][0], zN, xE, south(xE), 8);
    for (const [a, b, c, d] of courts) lights.push(a + 2, 12.5, b + 2, c - 2, 12.5, d - 2);
    lights.push(-168, 21, 110, -150, 21, 110);
    LM("palace", [xW, 0, zN, xE, 20, south(xE)]);
    // 🏛️ البناية المقبّبة: 14 غرفة بأقبية على جانبي ممر بالنص، يحيطها سور قوي وممر ضيّق (كولدفاي) — اللي فوكها ما معروف
    { const [a, b, c, d] = VB, H = 13, t = 3.2, yb = 7.5, cx = (a + c) / 2, pw2 = 1.8;
      box("bwP", a, 0, b, c, H, b + t, "nsewt", "roof2"); box("bwP", a, 0, d - t, c, H, d, "nsewt", "roof2");
      box("bwP", a, 0, b + t, a + t, H, d - t, "ewt", "roof2"); box("bwP", c - t, 0, b + t, c, H, d - t, "ewt", "roof2");
      cren(a, b, c, b, H); cren(c, d, a, d, H); cren(a, d, a, b, H); cren(c, b, c, d, H);
      box("plain", a + t, 0, b + t, c - t, yb, d - t, "t", "roof2");
      const span = (d - b - 2 * t) / 7;
      for (let i = 0; i < 7; i++) { const z0 = b + t + i * span + 0.4, z1 = z0 + span - 0.8; vault(a + t + 0.4, z0, cx - pw2, z1, yb); vault(cx + pw2, z0, c - t - 0.4, z1, yb); }
      box("plain", cx - pw2, yb, b + t, cx + pw2, yb + 0.5, d - t, "nsewt");
      lights.push(cx, H + 1, b - 1); LM("vaulted", [a, 0, b, c, H, d]); }
    // 🛡️ التحصين الغربي: انبنى بمجرى الفرات غرب القصر، جدرانه 20–25 م عرض، طابوق نبوخذنصّر بالقير (كولدفاي). الشكل والارتفاع تقدير
    { const pw = (z) => P[1][0] + (z - P[1][1]) * (P[2][0] - P[1][0]) / (P[2][1] - P[1][1]);
      const pts = [[pw(40) - 8, 40], [pw(149) - 8, 149], [pw(149) - 8, 224], [-380, 224], [-380, 40]];
      prism("plain", pts, 0, 14, "roof2"); for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; cren(p[0], p[1], q[0], q[1], 14); }
      decal(-380, 40, pts[0][0], 224, 8); lights.push(-380, 15, 132, pts[1][0], 15, 224);
      LM("outwork", [-380, 0, 40, pts[0][0], 14, 224]);
      // ونبونيد بنى سور على ضفة النهر ينعطف غرب ويلتزق بالزاوية الجنوبية الغربية للتحصين
      const bx = eA(236), dx = bx - -380, dz = 236 - 226; obox("plain", (-380 + bx) / 2, 231, Math.hypot(dx, dz) / 2, 3.84, Math.atan2(dz, dx), 0, 9, "roof2"); }
    // 🌴 حديقة على ضفة الفرات غرب القصر
    for (let z = 40; z < 210; z += 11) palm(eA(z) + 6 + R() * 6, z + R() * 4, 9 + R() * 5);
  }
  /* --- 🏰 القصر الشمالي (بناه نبوخذنصّر شمال القصر الجنوبي، برّه السور) — المقاس تقريبي --- */
  { const c = SITE.north, x0 = Math.max(c[0] - 105, eA(-170) + 8), x1 = -22, z0 = -178, z1 = -26;
    const xm = x0 + 112;
    courtB("bwP", x0, z0, xm, z1, 13, x0 + 30, z0 + 40, xm - 30, z1 - 40, "bpave", "roof2");
    courtB("bwP", xm + 4, z0 + 14, x1, z1 - 14, 12, xm + 26, z0 + 44, x1 - 26, z1 - 44, "bpave", "roof3");
    LM("north", [x0, 0, z0, x1, 13, z1]); }

  /* --- 🦁 أسد بابل: بازلت أسود (~2.6 م) أسد يدوس رجل، ما مكمّل — بالزاوية الشمالية الشرقية للقصر الرئيسي (كولدفاي) --- */
  { const lx = -58, lz = -124;
    box("stone", lx - 1.9, 0, lz - 0.95, lx + 1.9, 1, lz + 0.95, "nsewt", "stone");          // القاعدة (متر)
    box("stone", lx - 1.25, 1.35, lz - 0.42, lx + 1.0, 2.2, lz + 0.42, "nsewt", "stone");     // الجسم
    box("stone", lx + 0.85, 1.7, lz - 0.36, lx + 1.55, 2.55, lz + 0.36, "nsewt", "stone");    // الراس
    for (const [dx, dz] of [[-1.1, -0.3], [-1.1, 0.3], [0.75, -0.3], [0.75, 0.3]]) box("stone", lx + dx - 0.16, 1, lz + dz - 0.12, lx + dx + 0.16, 1.4, lz + dz + 0.12, "nsewt", "stone");
    box("stone", lx - 1.2, 1, lz - 0.55, lx + 0.6, 1.3, lz + 0.55, "nsewt", "stone");         // الرجل المطروح تحته
    LM("lion", [lx - 6, 0, lz - 6, lx + 6, 4, lz + 6]); }
  /* --- 🏯 القصر الصيفي بتل بابل: بناه نبوخذنصّر بأقصى شمال السور الخارجي، وتلّه أعلى خرائب بابل هسه (Pleiades).
         الشكل والمقاس هنا تقريبي (التل ≈ 225 × 255 م بـ OpenStreetMap) --- */
  { const [cx, cz] = SITE.babil, W = 170, D = 200, T = 8;
    box("plain", cx - W / 2 - 18, 0, cz - D / 2 - 18, cx + W / 2 + 18, T, cz + D / 2 + 18, "nsewt", "roof");
    decal(cx - W / 2 - 18, cz - D / 2 - 18, cx + W / 2 + 18, cz + D / 2 + 18, 10);
    const xm = cx - 8;
    courtB("bwP", cx - W / 2, cz - D / 2, xm, cz + D / 2, 12, cx - W / 2 + 24, cz - D / 2 + 34, xm - 24, cz + D / 2 - 34, "bpave", "roof2", T);
    courtB("bwP", xm + 6, cz - D / 2 + 20, cx + W / 2, cz + D / 2 - 20, 11, xm + 28, cz - D / 2 + 50, cx + W / 2 - 22, cz + D / 2 - 50, "bpave", "roof3", T);
    lights.push(cx, T + 13, cz - D / 2 - 1, cx - W / 2, T + 13, cz, cx + W / 2, T + 12, cz);
    LM("summer", [cx - W / 2 - 18, 0, cz - D / 2 - 18, cx + W / 2 + 18, T + 12, cz + D / 2 + 18]); }

  /* --- ⛩️ المعابد (المواقع من Pleiades؛ المقاسات تقريبية إلا اللي مكتوب) --- */
  const temple = (k, c, w, d, h, court, gate = "n") => {
    const x0 = c[0] - w / 2, x1 = c[0] + w / 2, z0 = c[1] - d / 2, z1 = c[1] + d / 2, cw = court[0] / 2, cd = court[1] / 2;
    courtB("bwT", x0, z0, x1, z1, h, c[0] - cw, c[1] - cd, c[0] + cw, c[1] + cd, "court", "roof3");
    // بوابة ببرجين (المدخل)
    const gx = gate === "n" || gate === "s" ? c[0] : gate === "e" ? x1 : x0, gz = gate === "n" ? z0 : gate === "s" ? z1 : c[1];
    if (gate === "n" || gate === "s") for (const s of [-1, 1]) box("bwT", gx + s * 4.5 - 3, 0, gz - 2.2, gx + s * 4.5 + 3, h + 3.5, gz + 2.2, "nsewt", "roof3");
    else for (const s of [-1, 1]) box("bwT", gx - 2.2, 0, gz + s * 4.5 - 3, gx + 2.2, h + 3.5, gz + s * 4.5 + 3, "nsewt", "roof3");
    skip.push([x0 - 6, z0 - 6, x1 + 6, z1 + 6]); LM(k, [x0, 0, z0, x1, h + 3.5, z1]); lights.push(gx, h + 4, gz);
  };
  temple("emah", [SITE.emah[0], Math.max(SITE.emah[1], 45)], 50, 36, 10, [20, 14], "n");      // إي-ماخ: مدخله صوب الشمال (كولدفاي)
  temple("nabu", [Math.min(SITE.nabu[0], -SW - 26), SITE.nabu[1]], 44, 52, 10, [18, 22], "e"); // نابو شا خاري
  temple("agade", SITE.agade, 36, 32, 9, [14, 12], "e");                                        // عشتار أكد
  temple("ninurta", SITE.ninurta, 42, 34, 9, [16, 12], "n");                                    // ننورتا
  temple("ishara", SITE.ishara, 45, 38, 9, [17, 14], "n");                                      // إشخارا (≈ 1710 م²)

  /* --- 🏔️ إيتيمينانكي: لوح إيساگيلا — 7 طوابق والقاعدة ≈ 91 م (كولدفاي قاس 91.48 × 91.66 م) والارتفاع ≈ 91 م.
         الطوابق (الطول × الارتفاع، م): 91×33، 78×18، 60×6، 51×6، 42×6، 33×6 (الطابق السادس ناقص باللوح ومستنتج)، والمعبد فوك 24×15.
         درج كبير من الجنوب (لوح إيساگيلا وحفريات كولدفاي) ومعه درجين جانبيين على الواجهة. --- */
  const [zx, zz] = SITE.zig; let y = 0;
  [[91.5, 33], [78, 18], [60, 6], [51, 6], [42, 6], [33, 6], [24, 15]].forEach(([w, h], i) => {
    const top = i === 6, m = top ? "bwP" : "plain", hw = w / 2;
    box(m, zx - hw, y, zz - hw, zx + hw, y + h, zz + hw, "nsewt", top ? "roof3" : "plain");
    // دعامات عمودية على كل واجهة (ظل بينها) — مثل واجهات الزقّورات
    const step = i === 0 ? 4.6 : 3.9, pd = i === 0 ? 0.9 : 0.55, bw = i === 0 ? 1.9 : 1.4;
    for (let a = -hw + step / 2; a < hw - 1; a += step) {
      if (i === 0 && Math.abs(a) < 6.5) continue;   // مكان الدرج بالجنوب
      box(m, zx + a - bw / 2, y, zz + hw, zx + a + bw / 2, y + h, zz + hw + pd, "sewt", m); box(m, zx + a - bw / 2, y, zz - hw - pd, zx + a + bw / 2, y + h, zz - hw, "nwet", m);
      box(m, zx + hw, y, zz + a - bw / 2, zx + hw + pd, y + h, zz + a + bw / 2, "nset", m); box(m, zx - hw - pd, y, zz + a - bw / 2, zx - hw, y + h, zz + a + bw / 2, "nswt", m);
    }
    if (top) { vw("lapis", zx - hw, zz + hw + 0.02, zx + hw, zz + hw + 0.02, y + h - 3.2, y + h - 1.6, [0, 0, 1]); vw("lapis", zx + hw, zz - hw - 0.02, zx - hw, zz - hw - 0.02, y + h - 3.2, y + h - 1.6, [0, 0, -1]); vw("lapis", zx + hw + 0.02, zz + hw, zx + hw + 0.02, zz - hw, y + h - 3.2, y + h - 1.6, [1, 0, 0]); vw("lapis", zx - hw - 0.02, zz - hw, zx - hw - 0.02, zz + hw, y + h - 3.2, y + h - 1.6, [-1, 0, 0]); }
    const ce = top ? 0 : pd; cren(zx - hw - ce, zz - hw - ce, zx + hw + ce, zz - hw - ce, y + h); cren(zx + hw + ce, zz + hw + ce, zx - hw - ce, zz + hw + ce, y + h); cren(zx - hw - ce, zz + hw + ce, zx - hw - ce, zz - hw - ce, y + h); cren(zx + hw + ce, zz - hw - ce, zx + hw + ce, zz + hw + ce, y + h);
    box6.push([zx - hw, y, zz - hw, zx + hw, y + h, zz + hw]); y += h;
  });
  decal(zx - 45.75, zz - 45.75, zx + 45.75, zz + 45.75, 22);
  lights.push(zx - 12, y + 0.5, zz - 12, zx + 12, y + 0.5, zz - 12, zx - 12, y + 0.5, zz + 12, zx + 12, y + 0.5, zz + 12);
  { const fs = zz + 45.75 + 0.9, len = 52, x0 = zx - 4.5, x1 = zx + 4.5, u = (a, b) => [a, b];
    // درج حقيقي (درجات) بدل منحدر: ~0.33 م كل درجة
    const N = 100, dz = len / N, dy = 33 / N;
    for (let i = 0; i < N; i++) {
      const za = fs + len - i * dz, zb = za - dz, ya = i * dy, yb = ya + dy;
      vw("plain", x0, za, x1, za, ya, yb, [0, 0, 1]); hz("plain", x0, zb, x1, za, yb);
    }
    for (const x of [x0 - 1.2, x1]) box("plain", x, 0, fs, x + 1.2, 1, fs + len, "nsewt");
    for (const x of [x0 - 1.2, x1 + 1.2]) tri("plain", [x, 1, fs + len], [x, 34, fs], [x, 1, fs], [x < zx ? -1 : 1, 0, 0], u(0, 0), u(40, 33), u(40, 0));
    for (const s of [-1, 1]) {   // درجين جانبيين لاصقين بالواجهة الجنوبية
      const xa = zx + s * 44, xb = zx + s * 9, M = 66, ddx = (xb - xa) / M, ddy = 22 / M;
      for (let i = 0; i < M; i++) { const a = xa + i * ddx, b = a + ddx, ya = i * ddy, yb = ya + ddy, lo = Math.min(a, b), hi = Math.max(a, b);
        vw("plain", a, fs, a, fs + 7, ya, yb, [-s, 0, 0]); hz("plain", lo, fs, hi, fs + 7, yb); }
      tri("plain", [xa, 0, fs + 7], [xb, 0, fs + 7], [xb, 22, fs + 7], [0, 0, 1], u(0, 0), u(26, 0), u(26, 31));
    }
    LM("zig", [zx - 46, 0, zz - 46, zx + 46, 91, fs + len]); }
  // سور الحرم (حوالي 409 م — كولدفاي): جدار مزدوج بغرف؛ بوابته الكبيرة بالشرق صوب شارع الموكب، وبوابة ثلاثية جنوب صوب إيساگيلا
  const T0 = { x0: -425, x1: -SW - 2, z0: 520, z1: 936 }, TW = 9, TH = 10;
  const tw = (x0, z0, x1, z1) => { box("bwT", x0, 0, z0, x1, TH, z1, "nsewt", "roof"); decal(x0, z0, x1, z1, 5); };
  tw(T0.x0, T0.z0, T0.x1, T0.z0 + TW);                                   // الشمال
  tw(T0.x0, T0.z1 - TW, zx - 22, T0.z1); tw(zx + 22, T0.z1 - TW, T0.x1, T0.z1);   // الجنوب (فتحة البوابة الثلاثية)
  tw(T0.x0, T0.z0, T0.x0 + TW, T0.z1);                                   // الغرب
  tw(T0.x1 - TW, T0.z0, T0.x1, 830); tw(T0.x1 - TW, 870, T0.x1, T0.z1);   // الشرق (فتحة البوابة الكبيرة)
  for (const [x, z] of [[T0.x1 - TW / 2, 822], [T0.x1 - TW / 2, 878]]) box("bwT", x - 8, 0, z - 6, x + 8, TH + 6, z + 6, "nsewt", "roof");
  for (const s of [-1, 0, 1]) box("bwT", zx + s * 15 - 4, 0, T0.z1 - TW - 2, zx + s * 15 + 4, TH + 4, T0.z1 + 2, "nsewt", "roof");
  hz("court", T0.x0 + TW, T0.z0 + TW, T0.x1 - TW, T0.z1 - TW, 0.03);
  LM("temenos", [T0.x0, 0, T0.z0, T0.x1, TH, T0.z1]);
  /* --- 🛕 إيساگيلا: الواجهة الشمالية 79.3 م والغربية 85.8 م، الفناء الداخلي 31.3×37.6 م، والملحق الشرقي 89.4×116 م (كولدفاي) --- */
  { const [ex, ez] = SITE.esagila, x0 = ex - 39.65, x1 = ex + 39.65, z0 = ez - 42.9, z1 = ez + 42.9;
    courtB("bwT", x0, z0, x1, z1, 16, ex - 15.65, ez - 18.8, ex + 15.65, ez + 18.8, "bpave", "roof3");
    courtB("bwT", x1, z0, x1 + 89.4, z0 + 116, 11, x1 + 14, z0 + 16, x1 + 89.4 - 14, z0 + 116 - 16, "bpave", "roof");
    for (const s of [-1, 1]) box("bwT", ex + s * 6 - 4, 0, z0 - 3, ex + s * 6 + 4, 20, z0 + 3, "nsewt", "roof3");
    skip.push([x0 - 8, z0 - 8, x1 + 98, z0 + 124]); LM("esagila", [x0, 0, z0, x1 + 89.4, 20, z0 + 116]);
    lights.push(ex, 17, z0 - 2, x1 + 44, 12, z0 - 2); }
  /* --- 🌉 الجسر: 123 م، سبع دعامات بالنهر كل وحدة ≈ 21 × 9 م وبينها 9 م، ورأسها صوب أعلى النهر مدبّب مثل مقدّمة سفينة (كولدفاي) --- */
  { const zb = PW.z1 + 10, ax = eA(zb), ang = Math.PI + NORTH, ux = Math.cos(ang), uz = Math.sin(ang), along = (t) => [ax + ux * t, zb + uz * t];
    for (let i = 0; i < 7; i++) {
      const [cx, cz] = along(4.5 + i * 18); obox("plain", cx, cz, 4.5, 10.5, ang, -1.3, 4.2, "plain");
      const nx = -uz, nz = ux, tipD = 10.5 + 5, a = [cx + nx * 10.5 + ux * 4.5, -1.3, cz + nz * 10.5 + uz * 4.5], b2 = [cx + nx * 10.5 - ux * 4.5, -1.3, cz + nz * 10.5 - uz * 4.5], t2 = [cx + nx * tipD, -1.3, cz + nz * tipD];
      // رأس مدبّب صوب الشمال الحقيقي (أعلى النهر)
      for (const [p, q] of [[a, t2], [t2, b2]]) { let n = V3n([q[2] - p[2], 0, -(q[0] - p[0])]); if (n[0] * ((p[0] + q[0]) / 2 - cx) + n[2] * ((p[2] + q[2]) / 2 - cz) < 0) n = n.map((v) => -v); tri("plain", p, q, [q[0], 4.2, q[2]], n, [0, 0], [1, 0], [1, 3]); tri("plain", p, [q[0], 4.2, q[2]], [p[0], 4.2, p[2]], n, [0, 0], [1, 3], [0, 3]); }
      tri("plain", [a[0], 4.2, a[2]], [t2[0], 4.2, t2[2]], [b2[0], 4.2, b2[2]], [0, 1, 0], [0, 0], [1, 0], [1, 1]);
    }
    const [mx, mz] = along(61.5); obox("cedar", mx, mz, 61.5, 4.5, ang, 4.2, 5.0, "cedar");
    for (const t of [0, 40, 82, 123]) { const [lx, lz] = along(t); lights.push(lx, 6.4, lz); }
    LM("bridge", [Math.min(ax, along(123)[0]) - 6, -1, Math.min(zb, along(123)[1]) - 12, Math.max(ax, along(123)[0]) + 6, 6, Math.max(zb, along(123)[1]) + 12]); }

  /* --- 🏘️ البيوت: مرگس (شرق الشارع) والحي غربه بيت بيت؛ الأحياء البعيدة بلوكات --- */
  skip.push([-SW - 2, 0, SW + 2, PW.z1 + 25], [-SW - 2, CZ0 - 3, 340, CZ1 + 3], [36, 498, 84, 542], [54, 264, 114, 316], [124, 430, 180, 480]);   // الشارع، القناة، المسلّة، بيت الآسو، بيتك
  const xb = [SW + 8, 86, 160, 236, 312, 390, 460];
  for (let i = 0; i < xb.length - 1; i++) for (let z = 62; z < 1100;) { const zh = 62 + R() * 30, z1 = Math.min(z + zh, 1104); if (!(z < CZ1 + 4 && z1 > CZ0 - 4)) lots(xb[i], z, xb[i + 1] - 7, z1 - 7, 4, putHouse(0.16)); z = z1; }
  for (let z = 252; z < 512;) { const zh = 56 + R() * 28, z1 = Math.min(z + zh, 514); for (let x = -SW - 12; x > eA(z1) + 18;) { const xw = 58 + R() * 24, x0 = Math.max(x - xw, eA(z1) + 18); lots(x0, z, x - 7, z1 - 7, 4, putHouse(0.12)); x = x0 - 7; } z = z1; }
  // بلوكات: شرق مرگس، جنوب (شوانّا)، ومنطقة جنوب إيساگيلا، والمدينة الغربية كلها
  blocks(470, 40, CITY.e - 26, CITY.s - 26);
  blocks(SW + 8, 1110, 470, CITY.s - 26);
  blocks(Math.min(eA(1100), eA(1250)) + 20, 1100, -SW - 8, CITY.s - 26, (x0, z0, x1, z1) => x0 > Math.max(eA(z0), eA(z1)) + 16);
  // المدينة الغربية: القسم القريب من النهر (اللي يبين) بيوت، والبعيد بلوكات
  blocks(CITY.w + 26, 26, wA(0) - 20, CITY.s - 26, (x0, z0, x1, z1) => x1 < wA(z1) - 16 && x0 > wA(z0) - 560, HIQ);
  blocks(CITY.w + 26, 26, wA(0) - 20, CITY.s - 26, (x0, z0, x1, z1) => x1 < wA(z1) - 16 && x0 <= wA(z0) - 560, false);
  /* --- 🗿 المسلّة (رمزية) بساحة صغيرة، وبيتك، وبيت الآسو (رمزيين بحي مرگس) --- */
  { const cx = 60, cz = 520; hz("bpave", cx - 20, cz - 18, cx + 20, cz + 18, 0.07); box("plain", cx - 8, 0, cz - 8, cx + 8, 1.4, cz + 8, "nsewt"); box("plain", cx - 5, 1.4, cz - 5, cx + 5, 2.6, cz + 5, "nsewt");
    box("stone", cx - 2.5, 2.6, cz - 2, cx + 2.5, 11, cz + 2, "nsewt", "stone"); decal(cx - 8, cz - 8, cx + 8, cz + 8, 4); lights.push(cx - 10, 3, cz - 10, cx + 10, 3, cz + 10); LM("stele", [cx - 8, 0, cz - 8, cx + 8, 11, cz + 8]); }
  { const x0 = 60, z0 = 270, x1 = 108, z1 = 310; courtB("mud", x0, z0, x1, z1, 7, x0 + 12, z0 + 12, x1 - 12, z1 - 12, "garden", "roof"); palm(x0 + 22, z0 + 20, 9); palm(x1 - 18, z1 - 17, 8); lights.push((x0 + x1) / 2, 8, z0 - 1); LM("asu", [x0, 0, z0, x1, 7, z1]); }
  { const x0 = 130, z0 = 436, x1 = 174, z1 = 474; courtB("mud3", x0, z0, x1, z1, 7.5, x0 + 15, z0 + 13, x1 - 15, z1 - 13, "court", "roof3"); palm(x0 + 22, z0 + 20, 8.5); lights.push((x0 + x1) / 2, 8.5, z1 + 1); LM("home", [x0, 0, z0, x1, 7.5, z1]); }
  /* --- 🌴 نخيل على ضفّتي الفرات وبساتين برّه السور --- */
  for (let z = -900; z < 2300; z += 9) { palm(eA(z) + 5 + R() * 5, z + R() * 4, 9 + R() * 6, z < -250 || z > 1700 ? 0.5 : 1); if (R() < 0.6) palm(wA(z) - 6 - R() * 8, z + R() * 4, 8 + R() * 6, z < 0 || z > 1500 ? 0.5 : 1); }
  for (let x = 60; x < 900; x += 14) for (let z = -620; z < -60; z += 14) { const g = Math.sin(x * 0.012 + 2) + Math.sin(z * 0.011); if (g > 0.85 && R() < 0.8) palm(x + R() * 6, z + R() * 6, 9 + R() * 6, 0.5); }
  for (let x = CITY.e + 60; x < CITY.e + 520; x += 14) for (let z = -200; z < 1700; z += 14) { const g = Math.sin(x * 0.011) + Math.sin(z * 0.0083 + 1.7) + Math.sin((x + z) * 0.006); if (g > 1.05 && R() < 0.8) palm(x + R() * 6, z + R() * 6, 9 + R() * 6, 0.5); }
  // 🌴 (طلب حسن 14/12: «خضرة ونخل أكثر» — هيرودوت 1.193: النخل يغطي السهل) — كلها بـ R2 حتى المدينة نفسها ما تتغيّر
  { const k = HIQ ? 1 : 0.5, lo = (x, z) => (Math.abs(x) > 1400 || z < -500 || z > 2000 ? 0.5 : 1);
    for (let x = 60; x < 900; x += 14) for (let z = -620; z < -60; z += 14) { const g = Math.sin(x * 0.012 + 2) + Math.sin(z * 0.011); if (g > 0.5 && g <= 0.85 && R2() < 0.75 * k) palm(x + R2() * 6, z + R2() * 6, 9 + R2() * 6, 0.5, R2); }   // حواف بساتين الشمال
    for (let x = CITY.e + 60; x < CITY.e + 560; x += 14) for (let z = -200; z < 1750; z += 14) { const g = Math.sin(x * 0.011) + Math.sin(z * 0.0083 + 1.7) + Math.sin((x + z) * 0.006); if (g > 0.6 && g <= 1.05 && R2() < 0.7 * k) palm(x + R2() * 6, z + R2() * 6, 9 + R2() * 6, 0.5, R2); }   // بساتين الشرق
    for (let z = -700; z < -40; z += 15) for (let u = 0; u < 1; u += 0.045) { const x = wA(z) - 40 - u * 520, g = Math.sin(x * 0.013 + 0.6) + Math.sin(z * 0.012 + 1.1); if (g > 0.35 && R2() < 0.7 * k) palm(x + R2() * 6, z + R2() * 6, 9 + R2() * 6, 0.5, R2); }   // غرب الفرات شمال المدينة
    for (let z = CITY.s + 70; z < CITY.s + 760; z += 15) for (let x = eA(z) + 30; x < 1450; x += 15) { const g = Math.sin(x * 0.01 + 1.3) + Math.sin(z * 0.012 + 0.4) + Math.sin((x - z) * 0.007); if (g > 0.95 && R2() < 0.75 * k) palm(x + R2() * 6, z + R2() * 6, 9 + R2() * 6, lo(x, z), R2); }   // جنوب السور
    for (let x = SW + 9; x < 318; x += 10.5) for (const z of [CZ0 - 2.4, CZ1 + 2.4]) if (R2() < 0.85) palm(x + (R2() - 0.5) * 2.4, z + (R2() - 0.5) * 1.2, 8 + R2() * 4, HIQ ? 1 : 0.5, R2);   // ضفاف القناة
  }
  B.lights = new Float32Array(lights);
  B.dec = new Float32Array(dec);
  B.smoke = new Float32Array(smoke);
  return B;
}
const V3n = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
