// 🏛️ «بابِلِم» — الدخول لبابل: تمشي بشارع الموكب بين الأسود لحد بوابة عشتار، والبوابة تنفتح عالمنصة (المرحلة 1).
//   • 3D حقيقي (WebGL) بدون أي مكتبة، وكل النسيج يترسم بالتلفون (babtex.js) — صفر تحميل صور، صفر قراءات Firebase.
//   • الشمس بمكانها الحقيقي فوك بابل هسه (32.54° شمال، 44.42° شرق) والظلال تنحسب منها؛ وبالليل القمر بطوره ومكانه الحقيقي والنجوم.
//   • المقاسات: البوابة الأمامية حسب إعادة البناء ببرلين (26.4 × 14.7 × 4.4 م)، الأسود ≈ 1 × 2.3 م، والجدران أبراج تتناوب ويا جدار.
//   • تضغط على أي أثر (أسد، نقش، بوابة، رصيف، طابوق) تطلع بطاقته ومصدره (babdata.js).
//   • ذكي ويا التلفون: يختار الجودة حسب الجهاز والبطارية، وينزّلها وحده إذا الرسم ثقل؛ و«تقليل الحركة» = صورة ثابتة بس.
import * as TX from "./babtex.js";
import { CARDS, CAPTIONS, gateArt } from "./babdata.js";
import { EXTRA_STARS, planetRaDec } from "./babsky.js";

const RAD = Math.PI / 180, LAT = 32.5425, LON = 44.4211;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const ease2 = (x) => { x = clamp(x, 0, 1); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const reduceMotion = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* =====================================================================================
   ☀️🌙 السماء الحقيقية فوك بابل (طريقة Paul Schlyter — دقة دقائق قوسية، تكفي للعين)
   ===================================================================================== */
const rev = (x) => x - Math.floor(x / 360) * 360;
const sind = (x) => Math.sin(x * RAD), cosd = (x) => Math.cos(x * RAD);
function sunEl(d) {
  const w = 282.9404 + 4.70935e-5 * d, e = 0.016709 - 1.151e-9 * d, M = rev(356.0470 + 0.9856002585 * d);
  const E = M + (180 / Math.PI) * e * sind(M) * (1 + e * cosd(M));
  const xv = cosd(E) - e, yv = Math.sqrt(1 - e * e) * sind(E);
  const v = Math.atan2(yv, xv) / RAD, lon = rev(v + w);
  return { lon, M, L: rev(M + w) };
}
const ecl = (d) => 23.4393 - 3.563e-7 * d;
function eq(lon, lat, d) {   // إحداثيات دائرة البروج ← خط الاستواء السماوي
  const o = ecl(d), x = cosd(lon) * cosd(lat), y = sind(lon) * cosd(lat), z = sind(lat);
  const ye = y * cosd(o) - z * sind(o), ze = y * sind(o) + z * cosd(o);
  return { ra: rev(Math.atan2(ye, x) / RAD), dec: Math.atan2(ze, Math.hypot(x, ye)) / RAD };
}
function moonEl(d, S) {
  const N = rev(125.1228 - 0.0529538083 * d), i = 5.1454, w = rev(318.0634 + 0.1643573223 * d), a = 60.2666, e = 0.0549, M = rev(115.3654 + 13.0649929509 * d);
  let E = M + (180 / Math.PI) * e * sind(M) * (1 + e * cosd(M));
  for (let k = 0; k < 4; k++) E = E - (E - (180 / Math.PI) * e * sind(E) - M) / (1 - e * cosd(E));
  const xv = a * (cosd(E) - e), yv = a * Math.sqrt(1 - e * e) * sind(E), v = Math.atan2(yv, xv) / RAD, r = Math.hypot(xv, yv);
  const xh = r * (cosd(N) * cosd(v + w) - sind(N) * sind(v + w) * cosd(i)), yh = r * (sind(N) * cosd(v + w) + cosd(N) * sind(v + w) * cosd(i)), zh = r * sind(v + w) * sind(i);
  let lon = Math.atan2(yh, xh) / RAD, lat = Math.atan2(zh, Math.hypot(xh, yh)) / RAD;
  const Ms = S.M, Lm = rev(M + w + N), D = Lm - S.L, F = Lm - N;
  lon += -1.274 * sind(M - 2 * D) + 0.658 * sind(2 * D) - 0.186 * sind(Ms) - 0.059 * sind(2 * M - 2 * D) - 0.057 * sind(M - 2 * D + Ms) + 0.053 * sind(M + 2 * D) + 0.046 * sind(2 * D - Ms) + 0.041 * sind(M - Ms) - 0.035 * sind(D) - 0.031 * sind(M + Ms) - 0.015 * sind(2 * F - 2 * D) + 0.011 * sind(M - 4 * D);
  lat += -0.173 * sind(F - 2 * D) - 0.055 * sind(M - F - 2 * D) - 0.046 * sind(M + F - 2 * D) + 0.033 * sind(F + 2 * D) + 0.017 * sind(2 * M + F);
  const el = Math.acos(clamp(cosd(lon - S.lon) * cosd(lat), -1, 1)) / RAD;   // البعد عن الشمس
  return { lon, lat, frac: (1 - cosd(el)) / 2 };
}
// اتجاه بالعالم (x شرق، y فوك، z جنوب) من المطلع والميل
function dirOf(ra, dec, lst) {
  const ha = rev(lst - ra), x = cosd(ha) * cosd(dec), y = sind(ha) * cosd(dec), z = sind(dec);
  const xh = x * sind(LAT) - z * cosd(LAT), zh = x * cosd(LAT) + z * sind(LAT);
  const az = rev(Math.atan2(y, xh) / RAD + 180), alt = Math.asin(clamp(zh, -1, 1)) / RAD;
  return [cosd(alt) * sind(az), sind(alt), -cosd(alt) * cosd(az), alt];
}
// ⭐ ألمع نجوم سماء بابل (المطلع بالساعات، الميل بالدرجات، القدر) — وأسماء أبراجها البابلية بـ babsky.js
const STARS = [[6.752,-16.72,-1.46],[14.261,19.18,-0.05],[18.616,38.78,0.03],[5.278,46.0,0.08],[5.242,-8.2,0.13],[7.655,5.23,0.34],[5.919,7.41,0.5],[19.846,8.87,0.76],[4.599,16.51,0.86],[16.49,-26.43,0.96],[13.42,-11.16,0.97],[7.755,28.03,1.14],[22.961,-29.62,1.16],[20.69,45.28,1.25],[10.139,11.97,1.35],[6.977,-28.97,1.5],[7.577,31.89,1.58],[17.56,-37.1,1.62],[5.419,6.35,1.64],[5.438,28.61,1.65],[5.604,-1.2,1.69],[5.679,-1.94,1.77],[5.533,-0.3,2.23],[12.9,55.96,1.77],[11.062,61.75,1.79],[3.405,49.86,1.79],[7.14,-26.39,1.83],[13.792,49.31,1.86],[5.992,44.95,1.9],[6.629,16.4,1.92],[2.53,89.26,1.98],[6.378,-17.96,1.98],[9.46,-8.66,1.98],[2.12,23.46,2.0],[0.727,-17.99,2.04],[18.921,-26.3,2.05],[13.399,54.93,2.04],[5.796,-9.67,2.06],[17.582,12.56,2.07],[3.136,40.96,2.12],[11.818,14.57,2.13],[0.14,29.09,2.06],[1.163,35.62,2.05],[14.845,74.16,2.08],[2.065,42.33,2.1],[0.675,56.54,2.24],[0.153,59.15,2.28],[11.031,56.38,2.37],[11.897,53.7,2.44],[12.257,57.03,3.3],[1.911,20.81,2.64],[3.791,24.11,2.87],[3.819,24.05,3.62],[3.748,24.11,3.7],[3.763,24.37,3.87],[3.772,23.95,4.18],[3.754,24.47,4.29],[21.736,9.88,2.38],[23.079,15.21,2.48],[23.063,28.08,2.42],[0.22,15.18,2.83],[20.37,40.26,2.23],[20.77,33.97,2.48],[19.512,27.96,3.08],[15.283,-9.38,2.61],[14.848,-16.04,2.75],[16.006,-22.62,2.29],[17.622,-43.0,1.86],[18.403,-34.39,1.85],[10.333,19.84,2.08],[11.235,20.52,2.56],[5.546,-17.82,2.58],[15.738,6.43,2.63],[13.036,10.96,2.83],[12.694,-1.45,2.74],[15.578,26.72,2.22],[14.75,27.07,2.37],[17.943,51.49,2.23],[21.784,-16.13,2.85],[21.526,-5.57,2.9],[3.038,4.09,2.54]];

export function skyAt(t = Date.now()) {
  const d = t / 86400000 + 2440587.5 - 2451543.5, S = sunEl(d), ut = ((t / 3600000) % 24 + 24) % 24;
  const lst = rev(S.L + 180 + ut * 15 + LON);
  const se = eq(S.lon, 0, d), sun = dirOf(se.ra, se.dec, lst);
  const m = moonEl(d, S), me = eq(m.lon, m.lat, d), moon = dirOf(me.ra, me.dec, lst);
  moon[1] -= 0.0166 * Math.cos(Math.asin(clamp(moon[1], -1, 1)));   // اختلاف المنظر (القمر قريب)
  const stars = STARS.concat(EXTRA_STARS, PLN5.map(([k, mag]) => { const [ra, dec] = planetRaDec(k, t); return [ra, dec, mag]; }))
    .map(([ra, dec, mag]) => { const v = dirOf(ra * 15, dec, lst); return [v[0], v[1], v[2], mag]; }).filter((s) => s[1] > -0.02);
  return { sun, moon, frac: m.frac, stars };
}
// 🪐 الكواكب الخمسة تنرسم ويا النجوم (ألمع نقاط بالسما) — القدر تقريبي
const PLN5 = [["venus", -4.2], ["jupiter", -2.3], ["mars", 0.6], ["saturn", 0.7], ["mercury", 0]];
/** اتجاه نقطة بالسما (المطلع بالساعات، الميل بالدرجات) بالوقت t: [شرق، فوك، جنوب، الارتفاع°] — للتسميات (babcity) */
export function radecDir(raH, dec, t = Date.now()) {
  const d = t / 86400000 + 2440587.5 - 2451543.5, S = sunEl(d), ut = ((t / 3600000) % 24 + 24) % 24;
  return dirOf(raH * 15, dec, rev(S.L + 180 + ut * 15 + LON));
}

/* =====================================================================================
   🧮 مصفوفات
   ===================================================================================== */
const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
function persp(fy, asp, n, f) { const t = 1 / Math.tan(fy / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; }
function ortho(l, r, b, t, n, f) { const o = new Float32Array(16); o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = -2 / (f - n); o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = -(f + n) / (f - n); o[15] = 1; return o; }
function look(e, c, u) {
  const z = V.norm(V.sub(e, c)), x = V.norm(V.cross(u, z)), y = V.cross(z, x), o = new Float32Array(16);
  o[0] = x[0]; o[4] = x[1]; o[8] = x[2]; o[1] = y[0]; o[5] = y[1]; o[9] = y[2]; o[2] = z[0]; o[6] = z[1]; o[10] = z[2];
  o[12] = -V.dot(x, e); o[13] = -V.dot(y, e); o[14] = -V.dot(z, e); o[15] = 1; return o;
}
function mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
function inv(m) {
  const o = new Float32Array(16), [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m;
  const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
  const det = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
  o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det; o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det; o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det; o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
  o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det; o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det; o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det; o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
  o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det; o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det; o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det; o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
  o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det; o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det; o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det; o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
  return o;
}
function rotY(a, tx, tz) { const c = Math.cos(a), s = Math.sin(a), o = new Float32Array(16); o[0] = c; o[2] = -s; o[5] = 1; o[8] = s; o[10] = c; o[12] = tx; o[14] = tz; o[15] = 1; return o; }

/* =====================================================================================
   🧱 المدينة (الأبعاد بالمتر: x شرق، y فوك، z جنوب؛ البوابة عند z=0 ووجهها للشمال)
   ===================================================================================== */
const MAT0 = {
  plain: { tw: 1.32, th: 0.66, gloss: 0.04, relief: 2.2, wx: 0.6 }, plinth: { tw: 1.32, th: 0.66, gloss: 0.04, relief: 2.2, tint: 0.72, wx: 0.6 },
  lapis: { tw: 1.32, th: 0.66, gloss: 1, relief: 2.2, wx: 0.2 }, peacock: { tw: 1.32, th: 0.66, gloss: 1, relief: 2.2, wx: 0.2 },
  frieze: { tw: 5.2, th: 2.6, gloss: 1, relief: 5, wx: 0.15 }, gate: { tw: 5.2, th: 5.2, gloss: 1, relief: 5, wx: 0.15 }, band: { tw: 5.2, th: 0.65, gloss: 1, relief: 4, wx: 0.15 },
  plaque: { tw: 3.6, th: 4.0, gloss: 1, relief: 3, wx: 0.15 }, pave: { tw: 2.1, th: 2.1, gloss: 0.06, relief: 1.6, wx: 0.6, tint: 0.84 }, brec: { tw: 0.66, th: 0.66, gloss: 0.3, relief: 1.6, wx: 0.5 },
  cedar: { tw: 1.0, th: 2.0, gloss: 0.12, relief: 1.2, wx: 0.2 }, sand: { tw: 1.32, th: 0.66, gloss: 0.02, relief: 0.6, tint: 0.92, wx: 0.8 },
  tower: { tw: 5.2, th: 5.2, gloss: 1, relief: 5, wx: 0.15 },
};
// 📷 خامات من صور حقيقية (المقاس بالمتر من الصورة): طابوق لازوردي وفيروزي، لوح الأسد، صف الوردات، واجهة الأبراج، وواجهة البوابة الوسطى
const MATP = {
  lapis: { tw: 0.99, th: 0.345, gloss: 1, relief: 1.6, wx: 0.2 }, peacock: { tw: 0.99, th: 0.345, gloss: 1, relief: 1.6, wx: 0.2 },
  frieze: { tw: 4.83, th: 2.59, gloss: 1, relief: 2.4, wx: 0.12 }, band: { tw: 1.62, th: 0.42, gloss: 1, relief: 1.6, wx: 0.12 },
  tower: { tw: 1.57, th: 3.97, gloss: 1, relief: 1.4, wx: 0.12 }, gatef: { tw: 1, th: 1, gloss: 1, relief: 0, cut: 1, wx: 0.1 },
  plain: { tw: 1.32, th: 0.704, gloss: 0.04, relief: 2.0, wx: 0.6 }, plinth: { tw: 1.32, th: 0.704, gloss: 0.04, relief: 2.0, tint: 0.72, wx: 0.6 }, sand: { tw: 1.32, th: 0.704, gloss: 0.02, relief: 0.6, tint: 0.92, wx: 0.8 },
  cedar: { tw: 2.25, th: 2.325, gloss: 0.5, relief: 1.2, wx: 0.15 },
};
// الصور (img/bab/، تنخزن أول مرة): إذا وحدة ما نزلت (بدون نت أول مرة) يرجع المشهد كله للرسم بالكود
export const PHOTOS = { frieze: "pwR-v1", lapis: "lapis-v2", peacock: "turq-v1", band: "band3d-v1", tower: "tower-v1", gatef: "gatef-v1", plain: "plain-v1", cedar: "cedar-v1" };
let MAT = MAT0;
export const DIM = { streetW: 8, wallT: 6, wallH: 12, len: 190, gateW: 13.2, gateH: 14.73, gateD: 4.38, towerF: -1.2, archR: 2.25, archY: 7.05, midH: 11.4, faceW: 4.667, faceH: 12.5 };

// 🧰 مُنشئ هندسة (جدران، أرضيات، صناديق، شرافات) — المشهد والمدينة (babcity.js) يستعملونه
export function builder() {
  const G = {}, pick = [], box6 = [];
  const push = (m, p, n, u) => (G[m] ||= []).push(p[0], p[1], p[2], n[0], n[1], n[2], u[0], u[1]);
  const tri = (m, a, b, c, n, ua, ub, uc) => { push(m, a, n, ua); push(m, b, n, ub); push(m, c, n, uc); };
  // جدار عمودي من p0 لـ p1 (u يزيد من p0 لـ p1 بالمتر/عرض النسيج)
  const vw = (m, x0, z0, x1, z1, y0, y1, n, uo = 0, vo = 0) => {
    const T = MAT[m], L = Math.hypot(x1 - x0, z1 - z0), u0 = uo / T.tw, u1 = (uo + L) / T.tw, v0 = (y0 - vo) / T.th, v1 = (y1 - vo) / T.th;
    tri(m, [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], n, [u0, v0], [u1, v0], [u1, v1]);
    tri(m, [x0, y0, z0], [x1, y1, z1], [x0, y1, z0], n, [u0, v0], [u1, v1], [u0, v1]);
  };
  const hz = (m, x0, z0, x1, z1, y, n = [0, 1, 0]) => {
    const T = MAT[m], a = [x0 / T.tw, z0 / T.th], b = [x1 / T.tw, z1 / T.th];
    tri(m, [x0, y, z0], [x1, y, z0], [x1, y, z1], n, [a[0], a[1]], [b[0], a[1]], [b[0], b[1]]);
    tri(m, [x0, y, z0], [x1, y, z1], [x0, y, z1], n, [a[0], a[1]], [b[0], b[1]], [a[0], b[1]]);
  };
  // صندوق: كل وجه متوجّه صح من برّه (النسيج مو مقلوب)
  const box = (m, x0, y0, z0, x1, y1, z1, f = "nsewt", mt) => {
    const M2 = mt || m;
    if (f.includes("n")) vw(m, x1, z0, x0, z0, y0, y1, [0, 0, -1]);
    if (f.includes("s")) vw(m, x0, z1, x1, z1, y0, y1, [0, 0, 1]);
    if (f.includes("w")) vw(m, x0, z0, x0, z1, y0, y1, [-1, 0, 0]);
    if (f.includes("e")) vw(m, x1, z1, x1, z0, y0, y1, [1, 0, 0]);
    if (f.includes("t")) hz(M2, x0, z0, x1, z1, y1);
  };
  // شرافات بابلية مدرّجة (3 درجات) على طول حافة
  const merlons = (m, a0, a1, fixed, axis, y, dir = 1, step = 1.45) => {
    for (let a = a0 + 0.5; a + 1.0 <= a1; a += step) {
      const s = [[1.0, 0.45], [0.66, 0.4], [0.32, 0.36]]; let yy = y;
      for (const [w, h] of s) {
        const c = a + 0.5, lo = c - w / 2, hi = c + w / 2;
        if (axis === "z") box(m, fixed - (dir > 0 ? 0 : 0.6), yy, lo, fixed + (dir > 0 ? 0.6 : 0), yy + h, hi, "nsewt");
        else box(m, lo, yy, fixed - (dir > 0 ? 0 : 0.6), hi, yy + h, fixed + (dir > 0 ? 0.6 : 0), "nsewt");
        yy += h;
      }
    }
  };
  return { G, pick, box6, push, tri, vw, hz, box, merlons };
}
export function buildCity(photo, B = builder(), opt = {}) {
  const { G, pick, box6, tri, vw, hz, box, merlons } = B;
  const D = DIM, W = D.streetW, z0 = -D.len, zg = D.towerF, BH = photo ? MATP.band.th : 0.65, ANIM = photo ? "tower" : "gate";
  /* --- الرصيف: حجر جيري بالنص وبريشيا عالحواف --- */
  hz("pave", -5, z0, 5, D.gateD + 6, 0);
  hz("brec", -W, z0, -5, D.gateD + 6, 0); hz("brec", 5, z0, W, D.gateD + 6, 0);
  if (!opt.city) hz("sand", -90, -260, 90, 60, -0.3);
  pick.push({ k: "street", t: "floor" });
  /* --- جداري الشارع: أبراج تتناوب ويا جدار، والأسود على الجدار --- */
  const towers = []; for (let zc = -10; zc > z0 + 6; zc -= 20) towers.push(zc);
  for (const side of [-1, 1]) {
    const xi = side * W, xo = side * (W + D.wallT), nI = [-side, 0, 0];
    box("plain", Math.min(xi, xo), 0, z0, Math.max(xi, xo), D.wallH, zg, "t");
    box6.push([Math.min(xi, xo), 0, z0, Math.max(xi, xo), D.wallH, zg]);
    // الوجه الداخلي: قاعدة + شريط الأسود + تزجيج + طابوق عادي — مقطّع بين الأبراج
    const cuts = [zg, ...towers.flatMap((zc) => [zc + 2, zc - 2]), z0];
    for (let i = 0; i < cuts.length; i += 2) {
      const za = cuts[i], zb = cuts[i + 1];   // za جنوب، zb شمال
      vw("plinth", xi, za, xi, zb, 0, 0.9, nI);
      vw("frieze", xi, za, xi, zb, 0.9, 3.5, nI, -za, 0.9);
      vw("peacock", xi, za, xi, zb, 3.5, 4.2, nI);
      vw("plain", xi, za, xi, zb, 4.2, D.wallH, nI);
    }
    for (const zc of towers) {
      const xt = xi - side * 1.0, zs = zc + 2, zn = zc - 2;
      vw("plinth", xt, zs, xt, zn, 0, 0.9, nI); vw("band", xt, zs, xt, zn, 0.9, 0.9 + BH, nI); vw("peacock", xt, zs, xt, zn, 0.9 + BH, 4.2, nI); vw("plain", xt, zs, xt, zn, 4.2, 14, nI);
      vw("plain", xi, zs, xt, zs, 0, 14, [0, 0, 1]); vw("plain", xt, zn, xi, zn, 0, 14, [0, 0, -1]);
      hz("plain", Math.min(xt, xi), zn, Math.max(xt, xi), zs, 14);
      merlons("plain", zn, zs, xt, "z", 14, -side);
      vw("plain", xi, zn, xi, zs, D.wallH, 14, nI);
    }
    merlons("plain", z0, zg, xi, "z", D.wallH, -side);
  }
  /* --- 📜 لوح النقش على الجدار الشرقي قرب البوابة --- */
  vw("band", W - 0.02, -2.3, W - 0.02, -6.5, 0.9, 0.9 + BH, [-1, 0, 0]);
  vw("plaque", W - 0.03, -2.6, W - 0.03, -6.2, 1.6, 5.6, [-1, 0, 0], 0, 1.6);
  vw("band", W - 0.02, -2.3, W - 0.02, -6.5, 5.6, 5.6 + BH, [-1, 0, 0]);
  /* --- 🏛️ بوابة عشتار (الأمامية) --- */
  const H = D.gateH, gd = D.gateD, R = D.archR, ay = D.archY, top = ay + R, mh = D.midH;
  // واجهة مقسّمة شرائط: تزجيج / وردات / حيوانات / وردات / تزجيج — والحيوانات تمشي صوب الممر
  const facade = (x0, x1, z, y0, y1, faceE) => {   // faceE: الحيوانات وجهها للشرق (الجهة الغربية)
    const p0 = faceE ? x0 : x1, p1 = faceE ? x1 : x0, uo = faceE ? x0 : -x1, n = [0, 0, -1];
    const st = [[y0, Math.min(y1, 0.3), "lapis"], [0.3, 0.3 + BH, "band"], [0.3 + BH, y1 - 1.35, ANIM], [y1 - 1.35, y1 - 1.35 + BH, "band"], [y1 - 1.35 + BH, y1, "lapis"]];
    for (const [a0, b0, m] of st) { const a = Math.max(a0, y0), b = Math.min(b0, y1); if (b > a + 0.01) vw(m, p0, z, p1, z, a, b, n, uo, m === ANIM ? 0.3 + BH : 0); }
  };
  for (const side of [-1, 1]) {
    const xa = side * 6, xb = side * D.gateW, lo = Math.min(xa, xb), hi = Math.max(xa, xb);
    facade(lo, hi, zg, 0, H, side < 0);
    box("lapis", lo, 0, zg, hi, H, gd, side < 0 ? "wt" : "et");
    vw("lapis", side < 0 ? -6 : 6, zg, side < 0 ? -6 : 6, 0, 0, H, [side < 0 ? 1 : -1, 0, 0]);
    box6.push([lo, 0, zg, hi, H, gd]);
    merlons("lapis", lo, hi, zg, "x", H, 1);
    // الأرصفة بجنب الممر والممر نفسه
    const pa = side * R, pb = side * 6;
    if (photo) {   // 📷 الواجهة الوسطى صورة حقيقية (تحت)؛ هنا بس الطابوق من حافة الصورة لحد البرج
      const fa = side * D.faceW, lo = Math.min(fa, pb), hi = Math.max(fa, pb);
      vw("lapis", lo, 0, hi, 0, 0, mh, [0, 0, -1]); merlons("lapis", side < 0 ? lo - 0.667 : lo, side < 0 ? hi : hi + 0.2, 0, "x", mh, 1);
    } else facade(Math.min(pa, pb), Math.max(pa, pb), 0, 0, mh, side < 0);
    vw("lapis", pa, 0, pa, gd, 0, ay, [-side, 0, 0]);
    box6.push([Math.min(pa, pb), 0, 0, Math.max(pa, pb), top, gd]);
  }
  if (photo) {   // 🏛️ واجهة بوابة عشتار الوسطى — صورة حقيقية (Raimond Spekking، CC BY-SA 4.0): السما والباب شفافين
    const FW = D.faceW, FH = D.faceH, zf = -0.02, nf = [0, 0, -1];
    tri("gatef", [FW, 0, zf], [-FW, 0, zf], [-FW, FH, zf], nf, [0, 0], [1, 0], [1, 1]);
    tri("gatef", [FW, 0, zf], [-FW, FH, zf], [FW, FH, zf], nf, [0, 0], [1, 1], [0, 1]);
  } else { facade(-R, R, 0, top, mh, true); merlons("lapis", -6, 6, 0, "x", mh, 1); }
  hz("lapis", -6, 0, 6, gd, mh);
  box6.push([-6, top, 0, 6, mh, gd]);
  // القوس: نص أسطوانة جوّه الممر + المثلثات اللي بين القوس والمستطيل بالواجهة
  const seg = 16;
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI, a1 = ((i + 1) / seg) * Math.PI;
    const p = (a) => [R * Math.cos(a), ay + R * Math.sin(a)];
    const [x0, y0] = p(a0), [x1, y1] = p(a1), n = V.norm([-(x0 + x1) / 2, -((y0 + y1) / 2 - ay), 0]);
    const T = MAT.lapis, u0 = (a0 * R) / T.tw, u1 = (a1 * R) / T.tw;
    tri("lapis", [x0, y0, 0], [x1, y1, 0], [x1, y1, gd], n, [u0, 0], [u1, 0], [u1, gd / T.th]);
    tri("lapis", [x0, y0, 0], [x1, y1, gd], [x0, y0, gd], n, [u0, 0], [u1, gd / T.th], [u0, gd / T.th]);
    if (photo) continue;
    const corner = a1 <= Math.PI / 2 ? [R, top] : [-R, top], T2 = MAT.gate, uv = (x, y) => [(x + R) / T2.tw, (y - 0.95) / T2.th];
    tri("gate", [x0, y0, 0], [corner[0], corner[1], 0], [x1, y1, 0], [0, 0, -1], uv(x0, y0), uv(corner[0], corner[1]), uv(x1, y1));
  }
  pick.push({ k: "gate", t: "plane", z: zg - 0.01, x0: -D.gateW, x1: D.gateW, y1: H });
  /* --- الفناء والبوابة الخلفية (الأكبر) --- */
  for (const side of [-1, 1]) {
    const lo = side < 0 ? -D.gateW : 6, hi = side < 0 ? -6 : D.gateW;
    box("lapis", lo, 0, gd, hi, 12, 10, side < 0 ? "et" : "wt");
    const a = side * 4, b = side * 16, l2 = Math.min(a, b), h2 = Math.max(a, b);
    facade(l2, h2, 10, 0, 23, side < 0); box("lapis", l2, 0, 10, h2, 23, 22, "ewst"); merlons("lapis", l2, h2, 10, "x", 23, 1);
    box6.push([l2, 0, 10, h2, 23, 22]);
    const c0 = side * 2.6, c1 = side * 4;
    facade(Math.min(c0, c1), Math.max(c0, c1), 10, 0, 20, side < 0); vw("lapis", c0, 10, c0, 22, 0, 9, [-side, 0, 0]);
  }
  facade(-2.6, 2.6, 10, 9, 20, true); hz("lapis", -4, 10, 4, 22, 20); merlons("lapis", -4, 4, 10, "x", 20, 1);
  hz("lapis", -2.6, 10, 2.6, 22, 9, [0, -1, 0]);
  /* --- سور المدينة (طابوق مفخور عادي) يمتد شرق وغرب البوابة — بالمدينة: السور المزدوج الحقيقي من babplan.js --- */
  if (!opt.city) for (const side of [-1, 1]) {
    const lo = side < 0 ? -80 : D.gateW, hi = side < 0 ? -D.gateW : 80;
    box("plain", lo, 0, 0, hi, D.wallH, 8, "nt"); merlons("plain", lo, hi, 0, "x", D.wallH, 1);
    box6.push([lo, 0, 0, hi, D.wallH, 8]);
    for (let x = side * 24; Math.abs(x) < 78; x += side * 20) { box("plain", x - 2.5, 0, -2, x + 2.5, 14, 0, "nwet"); merlons("plain", x - 2.5, x + 2.5, -2, "x", 14, 1); }
  }
  /* --- 🏔️ زقّورة إيتيمينانكي بعيد بالجنوب (قاعدة 90 م وارتفاع 90 م — لوح إيساگيلا) --- */
  if (!opt.city) { const zx = -40, zz = 950; let y = 0;
    for (const [w, h] of [[91, 33], [78, 18], [60, 6], [51, 6], [42, 6], [33, 6], [24, 15]]) { box("plain", zx - w / 2, y, zz - w / 2, zx + w / 2, y + h, zz + w / 2, "nwet"); y += h; } }
  return { G, pick, box6 };
}
// أبواب الأرز (درفتين) — كل وحدة تدور حول مفصلها
function buildDoor(side) {
  const G = [], R = DIM.archR, H = DIM.archY + R, T = MAT.cedar;
  const x0 = side < 0 ? 0 : -R, x1 = side < 0 ? R : 0;
  const q = (a, b, c, d, n, uv) => { for (const [p, u] of [[a, uv[0]], [b, uv[1]], [c, uv[2]], [a, uv[0]], [c, uv[2]], [d, uv[3]]]) G.push(p[0], p[1], p[2], n[0], n[1], n[2], u[0], u[1]); };
  const u = (x, yy) => [x / T.tw, yy / T.th];
  for (const z of [-0.09, 0.09]) q([x0, 0, z], [x1, 0, z], [x1, H, z], [x0, H, z], [0, 0, z < 0 ? -1 : 1], [u(x0, 0), u(x1, 0), u(x1, H), u(x0, H)]);
  return new Float32Array(G);
}

/* =====================================================================================
   🎨 الرسم (WebGL1)
   ===================================================================================== */
const VS = `attribute vec3 aP;attribute vec3 aN;attribute vec2 aU;uniform mat4 uVP;uniform mat4 uM;uniform mat4 uLVP;uniform float uSMo;uniform float uSway;uniform float uTm;varying vec3 vP;varying vec3 vN;varying vec2 vU;varying vec4 vS;
void main(){vec3 q=aP;if(uSway>0.){float h=max(q.y-5.,0.);vec2 c=floor(q.xz/7.);float a=uTm*1.3+dot(c,vec2(1.7,2.3));q.xz+=vec2(sin(a),cos(a*.83))*h*.03*uSway;}vec4 w=uM*vec4(q,1.);vec3 nw=(uM*vec4(aN,0.)).xyz;vP=w.xyz;vN=nw;vU=aU;vS=uLVP*vec4(w.xyz+normalize(nw)*uSMo,1.);gl_Position=uVP*w;}`;
const FS = `#extension GL_OES_standard_derivatives : enable
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vP;varying vec3 vN;varying vec2 vU;varying vec4 vS;
uniform sampler2D uT;uniform vec2 uTx;uniform float uGl;uniform float uRl;uniform float uTint;uniform float uCut;uniform vec3 uTc;uniform float uTwo;
uniform vec3 uL;uniform vec3 uLc;uniform vec3 uSky;uniform vec3 uGnd;uniform vec3 uCam;uniform vec3 uFogC;uniform float uFog;uniform float uExp;uniform float uAOh;
uniform vec3 uBa[12];uniform vec3 uBb[12];uniform int uNB;uniform float uSh;
uniform sampler2D uSM;uniform float uSMk;uniform vec2 uSMt;uniform float uSMb;uniform float uWave;uniform float uTw;uniform float uWx;
float hs(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+1.),f.x),f.y);}
float unpk(vec4 c){return dot(c,vec4(1.,1./255.,1./65025.,1./16581375.));}
float smv(){vec3 s=vS.xyz*.5+.5;float e=max(abs(s.x-.5),abs(s.y-.5));if(e>.5||s.z>1.)return 1.;float z=s.z-uSMb,v=0.;vec2 o=uSMt*.85;
 v+=step(z,unpk(texture2D(uSM,s.xy)));v+=step(z,unpk(texture2D(uSM,s.xy+o)));v+=step(z,unpk(texture2D(uSM,s.xy-o)));
 v+=step(z,unpk(texture2D(uSM,s.xy+vec2(o.x,-o.y))));v+=step(z,unpk(texture2D(uSM,s.xy+vec2(-o.x,o.y))));return mix(v*.2,1.,smoothstep(.44,.5,e));}
float shade(vec3 p,vec3 n){if(uSh<.5||uL.y<0.)return 1.;vec3 ro=p+n*.03;vec3 rd=uL+vec3(1e-5);
 for(int i=0;i<12;i++){if(i>=uNB)break;vec3 t0=(uBa[i]-ro)/rd,t1=(uBb[i]-ro)/rd;vec3 a=min(t0,t1),b=max(t0,t1);
 float tn=max(max(a.x,a.y),a.z),tf=min(min(b.x,b.y),b.z);if(tf>max(tn,0.))return 0.;}return 1.;}
vec3 grd(vec3 c){float l=dot(c,vec3(.2126,.7152,.0722));c=clamp(mix(vec3(l),c,1.16),0.,1.);c=mix(c,c*c*(3.-2.*c),.2);return clamp(c*mix(vec3(.975,.99,1.045),vec3(1.035,1.,.95),smoothstep(.2,.8,l)),0.,1.);}   // 🎬 تدريج سينمائي: تشبّع وتباين ناعم، ظل بارد وضوء دافي
void main(){vec4 tx=texture2D(uT,vU);vec3 N=normalize(vN);if(uTwo>.5&&dot(N,uCam-vP)<0.)N=-N;
 float h=tx.a,hx=texture2D(uT,vU+vec2(uTx.x,0.)).a,hy=texture2D(uT,vU+vec2(0.,uTx.y)).a;
 vec3 dp1=dFdx(vP),dp2=dFdy(vP);vec2 du1=dFdx(vU),du2=dFdy(vU);vec3 d2=cross(dp2,N),d1=cross(N,dp1);
 vec3 T=d2*du1.x+d1*du2.x,B=d2*du1.y+d1*du2.y;float im=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-12));
 float mip=max(length(fwidth(vU)/uTx),1.);float rl=uRl/mip;vec3 n=normalize(T*im*(h-hx)*rl+B*im*(h-hy)*rl+N);
  if(uWave>.5){float t=uTw;n=normalize(n+vec3(sin(vP.x*.09+t*.9)*.07+sin(vP.z*.15-t*1.4)*.04,0.,cos(vP.z*.08+t*.7)*.07+sin((vP.x+vP.z)*.05+t*1.1)*.04));}
 vec3 c=pow(tx.rgb,vec3(2.2))*uTint*uTc;vec3 Vv=normalize(uCam-vP);
 if(uWx>0.){float vt=1.-smoothstep(.45,.75,abs(N.y)),al=vP.x+vP.z;vec2 wq=mix(vP.xz,vec2(al,vP.y*1.6),vt);   // 🏚️ الزمن: مو لون واحد ونظيف
  float m1=vn(vP.xz*.045+7.),m2=vn(wq*.21),m3=vn(wq*1.3),m4=vn(vP.xz*.013+3.);c*=1.+((m1-.5)*.62+(m2-.5)*.3+(m3-.5)*.14+(m4-.5)*.3)*uWx;
  c=mix(c,c*vec3(1.12,.95,.8),uWx*smoothstep(.5,.85,m1)*.85);c=mix(c,vec3(dot(c,vec3(.3,.4,.3)))*vec3(1.02,.98,.93),uWx*smoothstep(.5,.15,m4)*.16);
  c*=1.-uWx*vt*(1.-smoothstep(.04,1.1,vP.y))*(.3+.14*m3);
  if(uWx>.9&&vt>.5){float er=smoothstep(.6,.68,vn(vec2(al*.33,vP.y*.55)+11.))*(1.-smoothstep(.4,1.7,vP.y));   // اللبخة واگعة قرب القاعدة: يبين اللبن (33×12 سم)
   vec2 bq=vec2(al/.33,vP.y/.12);bq.x+=mod(floor(bq.y),2.)*.5;vec2 bf=fract(bq);float jn=max(1.-smoothstep(.1,.16,bf.y),1.-smoothstep(.03,.06,bf.x));
   c=mix(c,c*vec3(.9,.85,.8)*(1.-jn*.3),er);}
  c*=1.-uWx*vt*smoothstep(.58,.9,vn(vec2(al*2.3,vP.y*.12)))*.13;
  c=mix(c,vec3(dot(c,vec3(.333)))*vec3(1.09,1.05,.98),uWx*(1.-vt)*smoothstep(1.,3.,vP.y)*.1);
  c*=1.+uWx*(1.-vt)*(1.-smoothstep(.15,.6,vP.y))*(vn(vP.xz*.6)-.5)*.24;}
 float s=uSMk>.5?smv():shade(vP,N),nl=(uTwo>.5?.3+.7*max(dot(n,uL),0.):max(dot(n,uL),0.))*s;
 float gl=uGl*smoothstep(.25,.4,h);vec3 Hh=normalize(uL+Vv);float sp=pow(max(dot(n,Hh),0.),90.)*gl*s;
 float fr=pow(1.-max(dot(n,Vv),0.),5.);vec3 R=reflect(-Vv,n);vec3 env=mix(uGnd,uSky,smoothstep(-.2,.5,R.y));
 vec3 amb=mix(uGnd,uSky,.5+.5*n.y);amb=mix(amb,uGnd*1.15,(1.-smoothstep(0.,3.5,vP.y))*.32*step(.01,uWx));float ao=.62+.38*smoothstep(0.,uAOh,vP.y);   // قرب الأرض: ضوء دافي راجع من الجدران المشمّسة
 vec3 col=c*(amb*ao+uLc*nl)+uLc*sp*1.4+env*(.03+.55*fr)*gl;
 float d=length(uCam-vP);col=mix(col,uFogC,1.-exp(-d*uFog));col*=uExp;
 col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);if(uCut>.5&&tx.a<mix(.5,.24,clamp(log2(mip)*.3,0.,1.)))discard;gl_FragColor=vec4(grd(pow(clamp(col,0.,1.),vec3(1./2.2))),1.);}`;
const SKY_VS = `attribute vec2 aP;varying vec2 vQ;void main(){vQ=aP;gl_Position=vec4(aP,.9999,1.);}`;
const SKY_FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vQ;uniform mat4 uIVP;uniform vec3 uL;uniform vec3 uZen;uniform vec3 uHor;uniform vec3 uGlow;uniform vec3 uDisk;
uniform vec3 uMoon;uniform float uMf;uniform float uMa;uniform float uExp;
vec3 grd(vec3 c){float l=dot(c,vec3(.2126,.7152,.0722));c=clamp(mix(vec3(l),c,1.16),0.,1.);c=mix(c,c*c*(3.-2.*c),.2);return clamp(c*mix(vec3(.975,.99,1.045),vec3(1.035,1.,.95),smoothstep(.2,.8,l)),0.,1.);}   // 🎬 تدريج سينمائي: تشبّع وتباين ناعم، ظل بارد وضوء دافي
void main(){vec4 a=uIVP*vec4(vQ,1.,1.);vec4 b=uIVP*vec4(vQ,-1.,1.);vec3 d=normalize(a.xyz/a.w-b.xyz/b.w);
 vec3 c=mix(uHor,uZen,pow(clamp(d.y,0.,1.),.42));float mu=dot(d,uL);
 c+=uGlow*(pow(max(mu,0.),48.)+.12*pow(max(mu,0.),5.));c+=uDisk*smoothstep(.99955,.9998,mu);
 float mm=dot(d,uMoon);if(uMa>0.&&mm>.99985){vec3 r=normalize(cross(uMoon,vec3(0.,1.,0.)));vec3 u=cross(r,uMoon);
  vec2 q=vec2(dot(d-uMoon,r),dot(d-uMoon,u))/.0165;float rr=dot(q,q);
  if(rr<1.){vec3 sp=vec3(q,-sqrt(1.-rr));vec3 ls=normalize(vec3(dot(uL,r),dot(uL,u),dot(uL,uMoon)));float lit=smoothstep(-.05,.08,dot(sp,ls));
   c=mix(c,vec3(.97,.95,.88)*1.7*uMa,lit*smoothstep(1.,.9,rr));c+=vec3(.03,.035,.05)*uMa*(1.-lit)*smoothstep(1.,.9,rr);}}
 c=mix(c,uHor*.6,smoothstep(0.,-.12,d.y));c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);gl_FragColor=vec4(grd(pow(clamp(c,0.,1.),vec3(1./2.2))),1.);}`;
const ST_VS = `attribute vec4 aS;uniform mat4 uVP;uniform float uK;uniform float uB;varying float vA;void main(){gl_Position=uVP*vec4(aS.xyz*400.,1.);gl_Position.z=gl_Position.w*.99985;
 float m=aS.w;gl_PointSize=uK*clamp(3.6-m*.75,1.,4.2)*(1.+uB*.55);vA=clamp(1.25-m*.3+uB*.3,.15,1.);}`;   // uB: وضع «سما بابل» يكبّر النجوم الخافتة شوية
const ST_FS = `precision mediump float;varying float vA;uniform float uA;void main(){vec2 q=gl_PointCoord-.5;float r=dot(q,q);gl_FragColor=vec4(vec3(1.,.97,.9),vA*uA*smoothstep(.25,0.,r));}`;

// 🌑 خريطة الظل (ظلال الشمس الحقيقية بالمدينة): العمق من جهة الشمس، مضغوط بـ RGBA
const SM_VS = `attribute vec3 aP;attribute vec3 aN;attribute vec2 aU;uniform mat4 uLVP;uniform mat4 uM;varying vec2 vU;varying float vZ;void main(){vec4 p=uLVP*(uM*vec4(aP,1.));gl_Position=p;vU=aU;vZ=p.z*.5+.5;}`;
const SM_FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vU;varying float vZ;uniform sampler2D uT;uniform float uCut;
void main(){if(uCut>.5&&texture2D(uT,vU).a<.4)discard;vec4 e=fract(vZ*vec4(1.,255.,65025.,16581375.));e-=e.yzww*vec4(1./255.,1./255.,1./255.,0.);gl_FragColor=e;}`;
// 🌫️ ظل ناعم عند قواعد البنايات وحواف الأحواش (مثل الإطباق المحيطي): طبقة تضرب الأرض (multiply)
//    aN = (نص العرض، نص العمق، المدى: + برّه / − جوّه الحوش)، aU = البعد عن النص بالمتر
const DEC_VS = `attribute vec3 aP;attribute vec3 aN;attribute vec2 aU;uniform mat4 uVP;varying vec3 vH;varying vec2 vL;varying vec3 vW;
void main(){vH=aN;vL=aU;vW=aP;gl_Position=uVP*vec4(aP,1.);}`;
const DEC_FS = `precision mediump float;varying vec3 vH;varying vec2 vL;varying vec3 vW;uniform vec3 uCam;uniform float uFog;uniform float uK;
void main(){vec2 q=abs(vL)-vH.xy;float r=abs(vH.z),a;
 if(vH.z>0.)a=max(q.x,q.y)<0.?0.:1.-smoothstep(0.,r,length(max(q,0.)));else a=1.-smoothstep(0.,r,-max(q.x,q.y));
 a=a*a*uK*exp(-uFog*length(uCam-vW));gl_FragColor=vec4(vec3(1.-a),1.);}`;
// نقطة ضوء دافية (مشعل) — حجمها يصغر ويا البعد
const PL_VS = `attribute vec3 aP;uniform mat4 uVP;uniform float uK;uniform float uT;varying float vF;void main(){gl_Position=uVP*vec4(aP,1.);float fl=.8+.2*sin(uT*9.+aP.x*1.3+aP.z*2.1)*sin(uT*5.3+aP.z*.7);gl_PointSize=clamp(uK*2600./gl_Position.w,2.,26.)*fl;vF=clamp(1.2-gl_Position.w/2600.,.35,1.)*(.75+.25*fl);}`;
const PL_FS = `precision mediump float;varying float vF;uniform float uA;void main(){vec2 q=gl_PointCoord-.5;float r=dot(q,q)*4.;float a=exp(-r*3.2)*uA*vF;gl_FragColor=vec4(vec3(1.,.72,.38)*(1.+.8*exp(-r*18.)),a);}`;
// كل رأس: مكانه المحلي (x قدّام، y فوك، z يمين)، عموده، لونه، مساره A→B، و(سرعة، طور، ارتفاع، نوع)
//   النوع: 0 رايح-جاي (ناس وحمير) · 1 نازل ويا الماي ويختفي بالأطراف (قفف) · 2 يدور (طيور، المسار = مركز ونصف قطر)
const ACT_VS = `attribute vec3 aP;attribute vec3 aN;attribute vec3 aC;attribute vec4 aA;attribute vec4 aB;
uniform mat4 uVP;uniform float uT;uniform vec3 uCam;uniform mat4 uLVP;uniform float uSMo;uniform float uFest;varying vec3 vN;varying vec3 vC;varying vec3 vW;varying vec4 vS;varying float vH;
vec2 rot(vec2 q,float a){float c=cos(a),s=sin(a);return vec2(q.x*c-q.y*s,q.x*s+q.y*c);}
void main(){float k=floor(aB.w+.001),pt=floor(fract(aB.w)*16.+.5),f=fract(aB.y+uT*aB.x),s=1.,y=aB.z,far=700.;vec2 A=aA.xy,B=aA.zw,d=B-A,p,fw;vec3 l=aP,nn=aN;
 if(k<.5){float g=1.-abs(1.-2.*f),ph=uT*6.5+aB.y*40.;p=A+d*g;fw=normalize(d)*(f<.5?1.:-1.);y+=abs(sin(ph))*.04;
  if(pt>4.5){float w=1.-smoothstep(0.,.95,l.y);l.x+=sin(ph)*.055*w;l.z+=cos(ph)*.012*w;}   // الثوب يتمرجح ويا الخطوة
  else if(pt>.5&&pt<2.5){float a=sin(ph)*.34*(pt<1.5?1.:-1.);vec2 q=rot(vec2(l.x,l.y-1.31),a);l.xy=vec2(q.x,q.y+1.31);nn.xy=rot(nn.xy,a);}   // الإيدين من الكتف
  else if(pt>2.5){float a=sin(uT*5.2+aB.y*40.)*.3*(pt<3.5?1.:-1.),x0=l.x>0.?.37:-.41;vec2 q=rot(vec2(l.x-x0,l.y-.76),a);l.xy=vec2(q.x+x0,q.y+.76);nn.xy=rot(nn.xy,a);}}   // رجلين الحمار: كل زوج مقاطع سوا
 else if(k<1.5){p=A+d*f;fw=normalize(d);s=smoothstep(0.,.04,f)*(1.-smoothstep(.96,1.,f));float r=sin(uT*1.3+aB.y*20.)*.05;l.y+=l.z*r;far=1700.;}
 else if(k<2.5){float a=6.2832*f;p=A+vec2(cos(a),sin(a))*B.x;fw=vec2(-sin(a),cos(a));y+=sin(a*3.+aB.y*9.)*5.;l.y+=abs(l.z)*sin(uT*11.+aB.y*30.)*.55;far=1300.;}
 else{if(uFest<.5){gl_Position=vec4(2.,2.,2.,1.);return;}   // 🎉 موكب أكيتو: 1 = طالع لبرّه (اليوم 8)، 2 = راجع (اليوم 11)
  float g=uFest<1.5?f:1.-f,ph=uT*5.4+aB.y*40.;p=A+d*g;fw=normalize(d)*(uFest<1.5?1.:-1.);s=smoothstep(0.,.012,g)*(1.-smoothstep(.988,1.,g));y+=abs(sin(ph))*.03;far=950.;
  if(pt>4.5){float w=1.-smoothstep(0.,.95,l.y);l.x+=sin(ph)*.05*w;l.z+=cos(ph)*.012*w;}
  else if(pt>.5&&pt<2.5){float a=sin(ph)*.28*(pt<1.5?1.:-1.);vec2 q=rot(vec2(l.x,l.y-1.31),a);l.xy=vec2(q.x,q.y+1.31);nn.xy=rot(nn.xy,a);}}
 vH=l.y;vec2 rt=vec2(-fw.y,fw.x);float dd=length(vec3(p.x,y,p.y)-uCam);l*=s*(1.+clamp((dd-80.)/420.,0.,1.)*.8);
 vec3 W=vec3(p.x,y,p.y)+vec3(fw.x,0.,fw.y)*l.x+vec3(0.,l.y,0.)+vec3(rt.x,0.,rt.y)*l.z;
 vN=vec3(fw.x,0.,fw.y)*nn.x+vec3(0.,nn.y,0.)+vec3(rt.x,0.,rt.y)*nn.z;vC=aC;vW=W;vS=uLVP*vec4(W+normalize(vN)*uSMo,1.);
 if(length(W-uCam)>far||s<.01){gl_Position=vec4(2.,2.,2.,1.);return;}gl_Position=uVP*vec4(W,1.);}`;
// الناس والحيوانات تاخذ ظل البنايات (نفس خريطة الظل)، وتغمق شوية عند الرجلين (تلامس الأرض)
const ACT_FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec3 vN;varying vec3 vC;varying vec3 vW;varying vec4 vS;varying float vH;uniform vec3 uL;uniform vec3 uLc;uniform vec3 uSky;uniform vec3 uGnd;uniform vec3 uFogC;uniform vec3 uEye;uniform float uFog;uniform float uExp;
uniform sampler2D uSM;uniform float uSMk;uniform vec2 uSMt;uniform float uSMb;
float unpk(vec4 c){return dot(c,vec4(1.,1./255.,1./65025.,1./16581375.));}
float smv(){if(uSMk<.5)return 1.;vec3 s=vS.xyz*.5+.5;if(max(abs(s.x-.5),abs(s.y-.5))>.5||s.z>1.)return 1.;float z=s.z-uSMb,v=0.;vec2 o=uSMt*.85;
 v+=step(z,unpk(texture2D(uSM,s.xy)));v+=step(z,unpk(texture2D(uSM,s.xy+o)));v+=step(z,unpk(texture2D(uSM,s.xy-o)));return v/3.;}
vec3 grd(vec3 c){float l=dot(c,vec3(.2126,.7152,.0722));c=clamp(mix(vec3(l),c,1.16),0.,1.);c=mix(c,c*c*(3.-2.*c),.2);return clamp(c*mix(vec3(.975,.99,1.045),vec3(1.035,1.,.95),smoothstep(.2,.8,l)),0.,1.);}   // 🎬 تدريج سينمائي: تشبّع وتباين ناعم، ظل بارد وضوء دافي
void main(){vec3 n=normalize(vN);float sh=smv(),nl=max(dot(n,uL),0.)*sh,ao=.55+.45*smoothstep(0.,.6,vH);
 vec3 amb=mix(uGnd,uSky,.5+.5*n.y)*ao;vec3 c=pow(vC,vec3(2.2))*(amb+uLc*nl);c=mix(c,uFogC,1.-exp(-length(uEye-vW)*uFog));c*=uExp;
 c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);gl_FragColor=vec4(grd(pow(clamp(c,0.,1.),vec3(1./2.2))),1.);}`;
// 🔥 دخان التنانير: لطخات ناعمة (مربعات تواجه الكاميرا — بلا حد لحجم النقطة) تطلع من أحواش البيوت، تكبر وتخفّ، وتميل ويا الريح
//   aP = مكان التنور + طور، aC = زاوية المربع (±1)
const SMK_VS = `attribute vec4 aP;attribute vec2 aC;uniform mat4 uVP;uniform float uT;uniform vec2 uWd;uniform vec3 uR;uniform vec3 uU;varying float vA;varying float vF;varying vec3 vW;varying vec2 vQ;
void main(){float sp=.034+fract((aP.x+aP.z)*.37)*.02,f=fract(aP.w+uT*sp);
 vec3 p=aP.xyz+vec3(uWd.x,0.,uWd.y)*(f*f*22.+f*2.5)+vec3(0.,f*25.,0.)+vec3(sin(uT*.7+aP.w*19.),0.,cos(uT*.6+aP.w*23.))*f*1.7;
 float S=(1.6+f*8.)*.5;vW=p;vQ=aC;vF=f;vA=smoothstep(0.,.06,f)*(1.-smoothstep(.42,1.,f));
 gl_Position=uVP*vec4(p+(uR*aC.x+uU*aC.y)*S,1.);}`;
const SMK_FS = `precision mediump float;varying float vA;varying float vF;varying vec3 vW;varying vec2 vQ;uniform vec3 uSky;uniform vec3 uLc;uniform vec3 uFogC;uniform vec3 uEye;uniform float uFog;uniform float uExp;uniform float uA;
vec3 grd(vec3 c){float l=dot(c,vec3(.2126,.7152,.0722));c=clamp(mix(vec3(l),c,1.16),0.,1.);c=mix(c,c*c*(3.-2.*c),.2);return clamp(c*mix(vec3(.975,.99,1.045),vec3(1.035,1.,.95),smoothstep(.2,.8,l)),0.,1.);}   // 🎬 تدريج سينمائي: تشبّع وتباين ناعم، ظل بارد وضوء دافي
void main(){float r=dot(vQ,vQ);if(r>1.)discard;float a=exp(-r*3.)*(1.-r)*vA*uA*.72;
 vec3 b=mix(vec3(.56,.55,.53),vec3(.76,.75,.74),vF),c=pow(b,vec3(2.2))*(vec3(dot(uSky,vec3(.333)))*1.2+uLc*.4*(.6+.2*vQ.y));
 c=mix(c,uFogC,1.-exp(-length(uEye-vW)*uFog));c*=uExp;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);gl_FragColor=vec4(grd(pow(clamp(c,0.,1.),vec3(1./2.2))),a);}`;
function prog(gl, vs, fs, attrs) {
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
  attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const inf = gl.getActiveUniform(p, i), k = inf.name.replace(/\[0\]$/, ""); u[k] = gl.getUniformLocation(p, inf.name); }
  return { p, u };
}
function upTex(gl, cv, aniso) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  return { t, w: cv.width, h: cv.height };
}

/* ---------- 💡 الضوء حسب الشمس الحقيقية (أو القمر بالليل) ---------- */
function lighting(sky) {
  const s = sky.sun, el = Math.asin(clamp(s[1], -1, 1)) / RAD, day = clamp((el + 4) / 14, 0, 1), gold = clamp(1 - Math.abs(el - 6) / 12, 0, 1) * (el > -2 ? 1 : 0);
  const night = 1 - clamp((el + 10) / 10, 0, 1), m = sky.moon, mUp = m[1] > 0 ? 1 : 0, mf = sky.frac;
  const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  let L, Lc;
  if (el > -3) { L = V.norm([s[0], Math.max(s[1], 0.02), s[2]]); Lc = mix([2.74, 2.43, 2.0], [2.45, 1.38, 0.7], gold).map((x) => x * clamp((el + 3) / 6, 0, 1)); }
  else { L = mUp ? V.norm([m[0], Math.max(m[1], 0.03), m[2]]) : [0.3, 0.8, -0.5]; Lc = [0.16, 0.19, 0.27].map((x) => x * (0.25 + mf * 0.9 * mUp)); }
  const sky0 = mix([0.05, 0.07, 0.14], [0.43, 0.54, 0.79], day), skyC = mix(sky0, [0.62, 0.5, 0.48], gold * 0.45);
  const gnd = mix([0.04, 0.045, 0.06], [0.5, 0.4, 0.28], day);
  return {
    L, Lc, sky: skyC.map((x) => x * 0.95), gnd: gnd.map((x) => x * 0.85), el,
    zen: mix(mix([0.012, 0.018, 0.045], [0.05, 0.13, 0.36], day), [0.12, 0.16, 0.34], gold * 0.4),
    hor: mix(mix([0.04, 0.05, 0.09], [0.55, 0.59, 0.65], day), [0.95, 0.56, 0.32], gold * 0.85),
    glow: mix([0, 0, 0], [0.9, 0.62, 0.38], clamp((el + 6) / 10, 0, 1)), disk: el > -1 ? [30, 26, 20] : [0, 0, 0],
    fog: mix(mix([0.05, 0.06, 0.1], [0.53, 0.55, 0.57], day), [0.74, 0.55, 0.42], gold * 0.5), night, starA: clamp((-el - 6) / 8, 0, 1),
  };
}

/* =====================================================================================
   🎬 المشهد: البناء والرسم
   ===================================================================================== */
export async function makeScene(cv, q, build = (photo) => buildCity(photo)) {
  const gl = cv.getContext("webgl", { antialias: q.aa, alpha: false, depth: true, powerPreference: q.tier >= 2 ? "high-performance" : "default", preserveDrawingBuffer: !!q.keep });
  if (!gl) throw new Error("no-webgl");
  if (!gl.getExtension("OES_standard_derivatives")) throw new Error("no-derivatives");
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  const P = prog(gl, VS, FS, ["aP", "aN", "aU"]), PS = prog(gl, SKY_VS, SKY_FS, ["aP"]), PT = prog(gl, ST_VS, ST_FS, ["aS"]);
  const tick = () => new Promise((r) => setTimeout(r, 0));
  const big = q.tier >= 2 ? 2048 : 1024, T = {};
  const make = [["frieze", () => TX.friezeTexture(big)], ["gate", () => TX.gateTexture(big)], ["band", () => TX.rosetteBandTexture(big / 2)],
    ["lapis", () => TX.glazeTexture(512, TX.GLAZE.lapis, 3)], ["peacock", () => TX.glazeTexture(512, TX.GLAZE.peacock, 4)], ["plain", () => TX.plainBrickTexture(512)],
    ["pave", () => TX.pavingTexture(512)], ["brec", () => TX.brecciaTexture(256)], ["cedar", () => TX.cedarTexture(256)], ["plaque", () => TX.plaqueTexture(512)]];
  const load = (n) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = `img/bab/${n}.webp`; });
  const imgs = q.photo === false ? {} : Object.fromEntries(await Promise.all(Object.entries(PHOTOS).map(async ([k, n]) => [k, await load(n)])));
  const photo = Object.keys(PHOTOS).every((k) => imgs[k]);
  // المواد لكل مشهد بروحه: مشهدين ينبنون سوا (البوابة والمدينة) كانوا يتسابقون على MAT المشترك ← «محاولة ثانية»
  const M = { ...(photo ? { ...MAT0, ...MATP } : MAT0), ...(q.extraMat || {}) };
  make.push(["tower", () => TX.gateTexture(big)], ...(q.extraTex || []));
  for (const [k, f] of make) { T[k] = upTex(gl, photo && imgs[k] ? imgs[k] : f(), aniso); await tick(); }
  if (photo) T.gatef = upTex(gl, imgs.gatef, aniso);
  T.plinth = T.plain; T.sand = T.plain;
  MAT = M;   // البناء والأبواب متزامنين (بلا await) فيقرون مواد هذا المشهد بالضبط
  const city = build(photo), bufs = [];
  for (const [m, arr] of Object.entries(city.G)) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW); bufs.push({ m, b, n: arr.length / 8 }); }
  const doors = [-1, 1].map((s) => { const a = buildDoor(s), b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); return { s, b, n: a.length / 8 }; });
  const tri = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tri); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const stB = gl.createBuffer();
  const LIGHTS = q.lights || city.lights || null;
  const boxes = city.box6.slice(0, 11), ba = new Float32Array(36), bb = new Float32Array(36), PL = LIGHTS ? prog(gl, PL_VS, PL_FS, ["aP"]) : null, plB = LIGHTS ? gl.createBuffer() : null;
  if (plB) { gl.bindBuffer(gl.ARRAY_BUFFER, plB); gl.bufferData(gl.ARRAY_BUFFER, LIGHTS, gl.STATIC_DRAW); }
  boxes.push([-DIM.archR, 0, DIM.gateD / 2 - 0.12, DIM.archR, DIM.archY + DIM.archR, DIM.gateD / 2 + 0.12]);
  boxes.forEach((b, i) => { ba.set(b.slice(0, 3), i * 3); bb.set(b.slice(3), i * 3); });
  const I = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]), ONE = [1, 1, 1];
  // 🧭 المدينة مبنية على شبكة شوارع بابل (مايلة عن الشمال): نلف الشمس والقمر والنجوم بنفس الزاوية حتى الظلال صحيحة
  const skyN = (k) => { if (!q.north) return k; const c = Math.cos(q.north), sn = Math.sin(q.north), R = (v) => [v[0] * c - v[2] * sn, v[1], v[0] * sn + v[2] * c, ...v.slice(3)]; return { ...k, sun: R(k.sun), moon: R(k.moon), stars: k.stars.map(R) }; };
  let sky = skyN(skyAt(q.at || Date.now())), Lt = lighting(sky), skyT = 0;
  let PD = null, decB = null, decN = 0, PA = null, actB = null, actN = 0, FEST = 0, SKYB = 0;
  let PK = null, smB = null, smN = 0;
  if (city.smoke && city.smoke.length) { try {
    const S = city.smoke, K = 14, CN = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]], a = new Float32Array((S.length / 3) * K * 36); let o = 0;
    for (let i = 0; i < S.length; i += 3) { const j = Math.sin(S[i] * 3.1 + S[i + 2] * 1.7) * 0.5 + 0.5; for (let k = 0; k < K; k++) for (const [cx, cy] of CN) { a[o++] = S[i]; a[o++] = S[i + 1]; a[o++] = S[i + 2]; a[o++] = k / K + j; a[o++] = cx; a[o++] = cy; } }
    PK = prog(gl, SMK_VS, SMK_FS, ["aP", "aC"]); smB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, smB); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); smN = a.length / 6;
  } catch (e) { console.warn("[بابل] الدخان", e); PK = null; } }
  if (city.actors && city.actors.length) { try { PA = prog(gl, ACT_VS, ACT_FS, ["aP", "aN", "aC", "aA", "aB"]); actB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, actB); gl.bufferData(gl.ARRAY_BUFFER, city.actors, gl.STATIC_DRAW); actN = city.actors.length / 17; } catch (e) { console.warn("[بابل] الحياة", e); PA = null; } }
  if (city.dec && city.dec.length) { try { PD = prog(gl, DEC_VS, DEC_FS, ["aP", "aN", "aU"]); decB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, decB); gl.bufferData(gl.ARRAY_BUFFER, city.dec, gl.STATIC_DRAW); decN = city.dec.length / 8; } catch (e) { console.warn("[بابل] الظل الناعم", e); PD = null; } }
  // 🌑 خريطة الظل (q.sm = المقاس، q.smBox = المنطقة): تنرسم من جهة الشمس، وتتجدد لمن الشمس تتحرك (~كل دقيقة)
  let SM = null;
  if (q.sm && q.smBox) {
    const N = q.sm, tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const fb = gl.createFramebuffer(), rb = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, N, N);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, null);
    if (ok) { try { SM = { N, tex, fb, P: prog(gl, SM_VS, SM_FS, ["aP", "aN", "aU"]), L: null, VP: I, o: 0, b: 0 }; } catch (e) { console.warn("[بابل] الظل", e); } }
  }
  function smRender(L) {
    const bx = q.smBox, up = Math.abs(L[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0], c = [(bx[0] + bx[3]) / 2, (bx[1] + bx[4]) / 2, (bx[2] + bx[5]) / 2];
    const Vw = look([c[0] + L[0] * 3000, c[1] + L[1] * 3000, c[2] + L[2] * 3000], c, up), mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (let i = 0; i < 8; i++) {
      const p = [bx[i & 1 ? 3 : 0], bx[i & 2 ? 4 : 1], bx[i & 4 ? 5 : 2]];
      for (let r = 0; r < 3; r++) { const v = Vw[r] * p[0] + Vw[4 + r] * p[1] + Vw[8 + r] * p[2] + Vw[12 + r]; mn[r] = Math.min(mn[r], v); mx[r] = Math.max(mx[r], v); }
    }
    const n = -mx[2] - 20, f = -mn[2] + 20, texel = Math.max(mx[0] - mn[0], mx[1] - mn[1]) / SM.N;
    SM.VP = mul(ortho(mn[0], mx[0], mn[1], mx[1], n, f), Vw); SM.o = texel * 1.4; SM.b = 0.25 / (f - n); SM.L = L.slice();
    gl.bindFramebuffer(gl.FRAMEBUFFER, SM.fb); gl.viewport(0, 0, SM.N, SM.N); gl.clearColor(1, 1, 1, 1);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // ⚠️ خريطة الظل لازم ما تكون مربوطة بأي وحدة نسيج وهي هدف الرسم (وإلا حلقة: الرسم يفشل بصمت)
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.plain.t);
    const u = SM.P.u; gl.useProgram(SM.P.p); gl.uniformMatrix4fv(u.uLVP, false, SM.VP); gl.uniformMatrix4fv(u.uM, false, I); gl.uniform1i(u.uT, 0);
    for (const B of bufs) {
      const mt = M[B.m]; if (mt.noShadow) continue;
      gl.uniform1f(u.uCut, mt.cut ? 1 : 0); if (mt.cut) gl.bindTexture(gl.TEXTURE_2D, T[B.m].t);
      gl.bindBuffer(gl.ARRAY_BUFFER, B.b); for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
      gl.drawArrays(gl.TRIANGLES, 0, B.n);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  function draw(cam, t, doorA) {
    const w = cv.width, h = cv.height; gl.viewport(0, 0, w, h);
    if (!q.at && t - skyT > 20) { sky = skyN(skyAt(Date.now())); Lt = lighting(sky); skyT = t; }
    if (SM && (!SM.L || V.dot(SM.L, Lt.L) < 0.99999)) { smRender(Lt.L); gl.viewport(0, 0, w, h); }
    const VP = viewProj(cam, w, h, q), exp = (q.exp || 1.0) + Lt.night * 0.7;
    // السماء
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.useProgram(PS.p);
    gl.bindBuffer(gl.ARRAY_BUFFER, tri); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (let i = 1; i < 3; i++) gl.disableVertexAttribArray(i);
    const U = PS.u; gl.uniformMatrix4fv(U.uIVP, false, inv(VP)); gl.uniform3fv(U.uL, sky.sun.slice(0, 3)); gl.uniform3fv(U.uZen, Lt.zen); gl.uniform3fv(U.uHor, Lt.hor); gl.uniform3fv(U.uGlow, Lt.glow); gl.uniform3fv(U.uDisk, Lt.disk);
    gl.uniform3fv(U.uMoon, V.norm(sky.moon.slice(0, 3))); gl.uniform1f(U.uMf, sky.frac); gl.uniform1f(U.uMa, sky.moon[1] > -0.02 ? 1 : 0); gl.uniform1f(U.uExp, exp);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // النجوم
    if (Lt.starA > 0.01 && q.stars) {
      const arr = new Float32Array(sky.stars.flat()); gl.useProgram(PT.p); gl.bindBuffer(gl.ARRAY_BUFFER, stB); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.DYNAMIC_DRAW);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.uniformMatrix4fv(PT.u.uVP, false, mul(VP, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, cam.e[0], cam.e[1], cam.e[2], 1]));
      gl.uniform1f(PT.u.uK, Math.max(1.4, w / 300)); gl.uniform1f(PT.u.uA, Lt.starA); gl.uniform1f(PT.u.uB, SKYB);
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.drawArrays(gl.POINTS, 0, sky.stars.length); gl.disable(gl.BLEND);
    }
    // المدينة
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.CULL_FACE);
    gl.useProgram(P.p); const u = P.u;
    gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform3fv(u.uL, Lt.L); gl.uniform3fv(u.uLc, Lt.Lc); gl.uniform3fv(u.uSky, Lt.sky); gl.uniform3fv(u.uGnd, Lt.gnd);
    gl.uniform3fv(u.uCam, cam.e); gl.uniform3fv(u.uFogC, Lt.fog); gl.uniform1f(u.uFog, q.fog || 0.0011); gl.uniform1f(u.uExp, exp);
    const di = (boxes.length - 1) * 3; bb[di + 1] = doorA > 0.5 ? -1 : DIM.archY + DIM.archR; gl.uniform3fv(u.uBa, ba); gl.uniform3fv(u.uBb, bb); gl.uniform1i(u.uNB, boxes.length); gl.uniform1f(u.uSh, q.shadows && !SM ? 1 : 0); gl.uniform1f(u.uAOh, q.aoH || 2.2);
    gl.uniform1f(u.uSMk, SM ? 1 : 0); gl.uniformMatrix4fv(u.uLVP, false, SM ? SM.VP : I); gl.uniform1f(u.uSMo, SM ? SM.o : 0);
    if (SM) { gl.uniform2f(u.uSMt, 1 / SM.N, 1 / SM.N); gl.uniform1f(u.uSMb, SM.b); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, SM.tex); gl.uniform1i(u.uSM, 1); }
    gl.uniform1i(u.uT, 0); gl.activeTexture(gl.TEXTURE0); gl.uniform1f(u.uTm, t); gl.uniform1f(u.uTw, t);
    const stream = (b, M) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
      gl.uniformMatrix4fv(u.uM, false, M || I);
    };
    const WXQ = q.tier >= 1 && q.weather !== false ? 1 : 0;   // التعتيق بالتلفونات الوسط وفوك
    const useMat = (m) => { const t = T[m], mt = M[m]; gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform2f(u.uTx, 1 / t.w, 1 / t.h); gl.uniform1f(u.uGl, mt.gloss); gl.uniform1f(u.uRl, mt.relief); gl.uniform1f(u.uTint, mt.tint || 1); gl.uniform1f(u.uCut, mt.cut || 0); gl.uniform1f(u.uSway, mt.sway || 0); gl.uniform1f(u.uWave, mt.wave || 0); gl.uniform3fv(u.uTc, mt.tc || ONE); gl.uniform1f(u.uTwo, mt.two ? 1 : 0); gl.uniform1f(u.uWx, WXQ * (mt.wx == null ? 0.5 : mt.wx)); };
    for (const B of bufs) { useMat(B.m); stream(B.b); gl.drawArrays(gl.TRIANGLES, 0, B.n); }
    useMat("cedar");
    for (const d of doors) { stream(d.b, rotY(d.s < 0 ? -doorA : doorA, d.s * DIM.archR, DIM.gateD / 2)); gl.drawArrays(gl.TRIANGLES, 0, d.n); }
    if (PD) {   // 🌫️ الظل الناعم فوك الأرض
      gl.useProgram(PD.p); gl.uniformMatrix4fv(PD.u.uVP, false, VP); gl.uniform3fv(PD.u.uCam, cam.e); gl.uniform1f(PD.u.uFog, (q.fog || 0.0011) * 1.6); gl.uniform1f(PD.u.uK, (q.decK || 0.5) * (1 - Lt.night * 0.6));
      gl.bindBuffer(gl.ARRAY_BUFFER, decB); for (let i = 0; i < 3; i++) gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
      gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -4);
      gl.drawArrays(gl.TRIANGLES, 0, decN);
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.disable(gl.BLEND); gl.depthMask(true);
    }
    if (PA) {   // 🚶 الحياة
      gl.useProgram(PA.p); const a = PA.u; gl.uniformMatrix4fv(a.uVP, false, VP); gl.uniform1f(a.uT, t); gl.uniform3fv(a.uCam, cam.e); gl.uniform3fv(a.uEye, cam.e); gl.uniform1f(a.uFest, FEST);
      gl.uniform3fv(a.uL, Lt.L); gl.uniform3fv(a.uLc, Lt.Lc); gl.uniform3fv(a.uSky, Lt.sky); gl.uniform3fv(a.uGnd, Lt.gnd); gl.uniform3fv(a.uFogC, Lt.fog); gl.uniform1f(a.uFog, q.fog || 0.0011); gl.uniform1f(a.uExp, exp);
      gl.uniform1f(a.uSMk, SM ? 1 : 0); gl.uniformMatrix4fv(a.uLVP, false, SM ? SM.VP : I); gl.uniform1f(a.uSMo, SM ? SM.o : 0);   // ظل البنايات على الناس
      if (SM) { gl.uniform2f(a.uSMt, 1 / SM.N, 1 / SM.N); gl.uniform1f(a.uSMb, SM.b); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, SM.tex); gl.uniform1i(a.uSM, 1); gl.activeTexture(gl.TEXTURE0); }
      gl.bindBuffer(gl.ARRAY_BUFFER, actB); for (let i = 0; i < 5; i++) gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 68, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 68, 12); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 68, 24); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 68, 36); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 68, 52);
      gl.drawArrays(gl.TRIANGLES, 0, actN); gl.disableVertexAttribArray(3); gl.disableVertexAttribArray(4);
    }
    if (PK) {   // 🔥 دخان التنانير (شفاف: يكتب لون بس، مو عمق)
      for (let i = 2; i < 5; i++) gl.disableVertexAttribArray(i);
      const fw = V.norm([cam.c[0] - cam.e[0], cam.c[1] - cam.e[1], cam.c[2] - cam.e[2]]), rt = Math.hypot(fw[0], fw[2]) < 1e-3 ? [1, 0, 0] : V.norm([-fw[2], 0, fw[0]]), upv = [rt[1] * fw[2] - rt[2] * fw[1], rt[2] * fw[0] - rt[0] * fw[2], rt[0] * fw[1] - rt[1] * fw[0]];
      gl.useProgram(PK.p); const k = PK.u;
      gl.bindBuffer(gl.ARRAY_BUFFER, smB); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16);
      gl.uniformMatrix4fv(k.uVP, false, VP); gl.uniform1f(k.uT, t); gl.uniform2f(k.uWd, q.wind ? q.wind[0] : 0.485, q.wind ? q.wind[1] : 0.875); gl.uniform3fv(k.uR, rt); gl.uniform3fv(k.uU, upv);
      gl.uniform3fv(k.uSky, Lt.sky); gl.uniform3fv(k.uLc, Lt.Lc); gl.uniform3fv(k.uFogC, Lt.fog); gl.uniform3fv(k.uEye, cam.e); gl.uniform1f(k.uFog, q.fog || 0.0011); gl.uniform1f(k.uExp, exp); gl.uniform1f(k.uA, 1 - Lt.night * 0.6);
      gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLES, 0, smN); gl.disable(gl.BLEND); gl.depthMask(true); gl.disableVertexAttribArray(1);
    }
    // 🔥 مشاعل بالليل (المدينة): نقاط ضوء دافية تنطفي بالنهار
    if (PL && Lt.night > 0.12) {
      for (let i = 1; i < 3; i++) gl.disableVertexAttribArray(i);
      gl.useProgram(PL.p); gl.bindBuffer(gl.ARRAY_BUFFER, plB); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.uniformMatrix4fv(PL.u.uVP, false, VP); gl.uniform1f(PL.u.uK, h / 900); gl.uniform1f(PL.u.uT, t); gl.uniform1f(PL.u.uA, clamp((Lt.night - 0.12) * 1.6, 0, 1) * (0.85 + 0.15 * Math.sin(t * 7.3)));
      gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.drawArrays(gl.POINTS, 0, LIGHTS.length / 3); gl.disable(gl.BLEND); gl.depthMask(true);
    }
    return VP;
  }
  return { gl, draw, sky: () => sky, light: () => Lt, fest: (v) => { FEST = +v || 0; }, starBoost: (v) => { SKYB = +v || 0; }, pick: city.pick, photo, tris: Math.round(bufs.reduce((a, b) => a + b.n, 0) / 3), actors: Math.round(actN / 3), smoke: smN / 6 };
}

/* =====================================================================================
   🎥 الكاميرا والوقت
   ===================================================================================== */
const PLAN = {
  full: { dur: 12.2, z0: -150, z1: -15, walk: [0.5, 8.6], door: [8.8, 10.4], through: [9.9, 12.0] },
  short: { dur: 3.8, z0: -30, z1: -12, walk: [0, 1.7], door: [1.2, 2.5], through: [2.1, 3.6] },
};
function camAt(p, t, look) {
  const w = ease2((t - p.walk[0]) / (p.walk[1] - p.walk[0])), th = ease((t - p.through[0]) / (p.through[1] - p.through[0]));
  let z = p.z0 + (p.z1 - p.z0) * w; z += (6 - p.z1) * th;
  const bob = Math.sin(t * 5.2) * 0.025 * (1 - th), sway = Math.sin(t * 0.45) * 0.5 * (1 - w);
  const e = [sway, 1.72 + bob + 0.3 * (1 - w), z];
  const up = 3.0 + 6.5 * ease((t - p.walk[1] + 1.8) / 2.6) * (1 - th) + 1.2 * th;
  const auto = p.dur > 8 ? 0.34 * Math.sin(clamp((t - 1.8) / 5.6, 0, 1) * Math.PI * 2) * (1 - th) : 0;
  const yaw = (look?.yaw || 0) + auto, pit = (look?.pitch || 0);
  const tgt = [e[0] * 0.4 + Math.sin(yaw) * 30, up + pit * 30, z + Math.cos(yaw) * 30];
  return { e, c: tgt };
}

/* =====================================================================================
   🖼️ الواجهة (فوك الرسم): العنوان، السطور، التخطّي، البطاقات
   ===================================================================================== */
export function cardHTML(k, cards = CARDS) {
  const c = cards[k]; if (!c) return "";
  const lines = c.lines ? `<div class="bg-ln" dir="ltr">${c.lines.map(([a, b]) => `<div><code>${esc(a)}</code><span dir="rtl">${esc(b)}</span></div>`).join("")}</div>` : "";
  return `<div class="bg-c-h"><i>${c.i}</i><div><b>${esc(c.t)}</b><small>${esc(c.s)}</small></div><button type="button" class="bg-x" aria-label="سد">✕</button></div>
    <ul>${c.p.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>${lines}
    <p class="bg-now"><b>${esc(c.nowT || "وين هسه؟")}</b> ${esc(c.now)}</p>${c.act ? `<button type="button" class="bg-act" data-act="${esc(c.act[1])}">${esc(c.act[0])}</button>` : ""}
    <details class="bg-src"><summary>📚 المصادر</summary>${c.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join("")}</details>`;
}
/** شعاع من الكاميرا عبر نقطة بالشاشة (المدينة تستعمله حتى تعرف أي بناية انداست) */
export function screenRay(VP, w, h, x, y) {
  const a = inv(VP), nx = (x / w) * 2 - 1, ny = 1 - (y / h) * 2;
  const p = (z) => { const v = [nx, ny, z, 1], o = [0, 0, 0, 0]; for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[r] += a[k * 4 + r] * v[k]; return [o[0] / o[3], o[1] / o[3], o[2] / o[3]]; };
  const o = p(-1); return { o, d: V.norm(V.sub(p(1), o)) };
}
// شنو اللي انضغط؟ شعاع من الكاميرا (أسد، نقش، بوابة، رصيف، طابوق)
function hitTest(VP, w, h, x, y) {
  const iv = inv(VP), nx = (x / w) * 2 - 1, ny = 1 - (y / h) * 2;
  const a = iv, p = (z) => { const v = [nx, ny, z, 1], o = [0, 0, 0, 0]; for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[r] += a[k * 4 + r] * v[k]; return [o[0] / o[3], o[1] / o[3], o[2] / o[3]]; };
  const o = p(-1), d = V.norm(V.sub(p(1), o)); let best = null;
  const hit = (t, k) => { if (t > 0 && (!best || t < best.t)) best = { t, k }; };
  for (const s of [-1, 1]) { const x0 = s * DIM.streetW, t = (x0 - o[0]) / d[0], yy = o[1] + d[1] * t, zz = o[2] + d[2] * t; if (zz < DIM.towerF && zz > -DIM.len && yy > 0) hit(t, s > 0 && zz > -6.5 && zz < -2.3 && yy > 0.9 && yy < 6.25 ? "plaque" : yy < 3.5 && yy > 0.9 ? "lion" : "brick"); }
  { const t = (DIM.towerF - o[2]) / d[2], xx = o[0] + d[0] * t, yy = o[1] + d[1] * t; if (Math.abs(xx) < DIM.gateW && yy > 0 && yy < DIM.gateH) hit(t, "gate"); }
  { const t = -o[1] / d[1]; if (d[1] < 0) hit(t, "street"); }
  return best?.k;
}

/* ---------- 📱 الجودة حسب الجهاز ---------- */
/** مصفوفة العرض (نفس اللي يرسم بيها المشهد) — المدينة تحتاجها حتى تضبط الكاميرا وتحط التسميات */
export function viewProj(cam, w, h, q = {}) {
  const asp = w / h, fy = clamp(2 * Math.atan(Math.tan((q.fovX || 54) * RAD / 2) / asp), 50 * RAD, 82 * RAD);
  return mul(persp(fy, asp, q.near || 0.3, q.far || 1600), look(cam.e, cam.c, [0, 1, 0]));
}
export async function quality() {
  let tier = 1;
  const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
  if (mem >= 6 && cores >= 6) tier = 2; else if (mem <= 2 || cores <= 2) tier = 0.5;
  // الآيفون/الآيباد ما يكشف الذاكرة والأنوية صح (خصوصية سفاري) — كرت شاشته قوي، فما ننزله تحت المتوسط
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) tier = Math.max(tier, 1);
  try { const b = await navigator.getBattery?.(); if (b && !b.charging && b.level < 0.2) tier = Math.min(tier, 0.5); } catch {}
  if (navigator.connection?.saveData) tier = Math.min(tier, 0.5);
  const dpr = Math.min(window.devicePixelRatio || 1, tier >= 2 ? 2 : tier >= 1 ? 1.5 : 1);
  return { tier, dpr, aa: tier >= 1, shadows: tier >= 1, stars: tier >= 0.5 };
}

let OPEN = null;
/**
 * يشغّل الدخول. mode: "full" (أول مرة) أو "short" (كل يوم مرة) أو "still" (صورة ثابتة).
 * يرجع Promise ينحل لما الدخول يخلص أو يتخطّاه الطالب.
 */
export function enterGate({ mode = "full", at = 0, debug = null } = {}) {
  if (OPEN) return OPEN.done;
  if (reduceMotion() && !debug) mode = "still";
  const root = document.createElement("div");
  root.className = "bab-gate"; root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "الدخول لبابل من بوابة عشتار"); root.dir = "rtl";
  root.innerHTML = `<canvas aria-hidden="true"></canvas><div class="bg-veil"></div>
    <div class="bg-top"><b class="bg-k">بابِلِم</b><span>بابل · القرن السادس قبل الميلاد</span></div>
    <div class="bg-cap" aria-live="polite"></div>
    <div class="bg-bot"><span class="bg-hint">👆 اضغط على أي أثر يطلعلك شنو هو ومن وين · واسحب حتى تتلفّت</span><button type="button" class="bg-skip">تخطّي ←</button></div>
    <div class="bg-card" hidden></div>`;
  document.body.appendChild(root);
  const cv = root.querySelector("canvas"), cap = root.querySelector(".bg-cap"), card = root.querySelector(".bg-card"), veil = root.querySelector(".bg-veil");
  let resolve; const done = new Promise((r) => (resolve = r));
  let alive = true, raf = 0, sc = null, t0 = 0, paused = 0, pauseAt = 0, VP = null, look = { yaw: 0, pitch: 0 }, slow = 0, frames = 0, ftSum = 0, lastNow = 0;
  const plan = PLAN[mode === "still" ? "short" : mode] || PLAN.full;
  const finish = () => {
    if (!alive) return; alive = false; cancelAnimationFrame(raf);
    root.classList.add("out"); setTimeout(() => { root.remove(); try { sc?.gl.getExtension("WEBGL_lose_context")?.loseContext(); } catch {} }, 650);
    OPEN = null; resolve();
  };
  OPEN = { done, close: finish };
  root.querySelector(".bg-skip").onclick = finish;
  const onKey = (e) => { if (e.key === "Escape") { if (!card.hidden) closeCard(); else finish(); } };
  document.addEventListener("keydown", onKey); done.then(() => document.removeEventListener("keydown", onKey));
  const openCard = (k) => { if (!CARDS[k]) return; card.innerHTML = cardHTML(k); card.hidden = false; root.classList.add("carded"); if (!paused) { paused = 1; pauseAt = performance.now(); } card.querySelector(".bg-x").onclick = closeCard; };
  const closeCard = () => { card.hidden = true; root.classList.remove("carded"); if (paused) { t0 += performance.now() - pauseAt; paused = 0; } };
  // سحب = تلفت، ضغطة = بطاقة الأثر
  let down = null;
  cv.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY, yaw: look.yaw, pitch: look.pitch, m: 0 }; });
  cv.addEventListener("pointermove", (e) => { if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.hypot(dx, dy) > 8) down.m = 1; look.yaw = clamp(down.yaw - dx * 0.004, -0.9, 0.9); look.pitch = clamp(down.pitch - dy * 0.003, -0.25, 0.5); });
  cv.addEventListener("pointerup", (e) => {
    const d0 = down; down = null; if (!d0 || d0.m || !VP) return;
    const r = cv.getBoundingClientRect(), k = hitTest(VP, r.width, r.height, e.clientX - r.left, e.clientY - r.top); if (k) openCard(k);
  });
  (async () => {
    const q = await quality(); q.keep = !!debug; if (debug) Object.assign(q, debug.q || {});
    const size = () => { const r = root.getBoundingClientRect(); cv.width = Math.round(r.width * q.dpr); cv.height = Math.round(r.height * q.dpr); };
    size(); if (!debug) { addEventListener("resize", size); done.then(() => removeEventListener("resize", size)); }
    try { sc = await makeScene(cv, { ...q, at }); } catch (e) { console.warn("[بابل]", e); flat(); return; }
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); finish(); });
    if (!alive) return;
    root.classList.add("on");
    if (debug) { await new Promise((r) => setTimeout(r, 400)); size(); const tt = debug.t ?? 6; const c = debug.cam || camAt(plan, tt, look), dA = 1.45 * ease((tt - plan.door[0]) / (plan.door[1] - plan.door[0])); VP = sc.draw(c, 0, dA); veil.style.opacity = 0; showCaps(tt); if (debug.diag) debug.diag(sc, cv); if (debug.card) openCard(debug.card); root.dataset.ready = "1"; return; }
    if (mode === "still") { const c = camAt(PLAN.short, 0.4, look); VP = sc.draw(c, 0, 0); veil.style.opacity = 0; showCaps(9); setTimeout(finish, 2800); return; }
    t0 = performance.now();
    const loop = (now) => {
      if (!alive) return; raf = requestAnimationFrame(loop);
      if (paused) return;
      const t = (now - t0) / 1000, c = camAt(plan, t, look), dA = 1.45 * ease((t - plan.door[0]) / (plan.door[1] - plan.door[0]));
      VP = sc.draw(c, t, dA);
      // ثقيل؟ (الوقت بين الإطارات) ننزّل الدقة وحدها، وإذا بعده ثقيل نطفي الظلال والنجوم
      frames++; if (frames > 8) { ftSum += now - (lastNow || now); if (frames === 38) { const avg = ftSum / 30; if (avg > 24 && slow < 2) { slow++; q.dpr = Math.max(0.7, q.dpr * 0.72); size(); if (avg > 40 || slow === 2) { q.shadows = false; q.stars = false; } } frames = 8; ftSum = 0; } }
      lastNow = now;
      veil.style.opacity = String(clamp(1 - t / 0.7, 0, 1) + clamp((t - (plan.dur - 1.0)) / 0.8, 0, 1));
      veil.classList.toggle("white", t > plan.dur - 1.2);
      showCaps(t);
      if (t > plan.dur) finish();
    };
    raf = requestAnimationFrame(loop);
  })();
  // تلفون بدون WebGL (أو «تقليل الحركة» وفشل الرسم): البوابة كرسمة ثابتة وتختفي وحدها
  function flat() {
    if (!alive) return;
    root.classList.add("on", "flat"); veil.style.opacity = 0;
    const f = document.createElement("div"); f.className = "bg-flat";
    f.innerHTML = `<img src="img/bab/gatef-v1.webp" alt="بوابة عشتار (إعادة البناء ببرلين)">`;
    f.querySelector("img").onerror = () => { f.innerHTML = gateArt("hero"); };
    root.insertBefore(f, cv.nextSibling);
    showCaps(9); setTimeout(finish, 2800);
  }
  const vis = () => { if (document.hidden) finish(); };
  document.addEventListener("visibilitychange", vis); done.then(() => document.removeEventListener("visibilitychange", vis));
  let capK = "";
  function showCaps(t) {
    if (mode === "short") return;
    const c = CAPTIONS.find((x) => t >= x.at && t < x.to), k = c ? c.k : "";
    if (k === capK) return; capK = k;
    cap.classList.remove("on"); if (!c) return;
    setTimeout(() => { cap.innerHTML = `<button type="button" data-k="${c.k}">${esc(c.tx)} <i>ⓘ</i></button>`; cap.querySelector("button").onclick = () => openCard(c.k); cap.classList.add("on"); }, 160);
  }
  return done;
}
export const gateOpen = () => !!OPEN;
