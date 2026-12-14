// 🚶 «بابِلِم» — حياة المدينة: ناس وحمير بالشوارع، كهنة بالحرم، قفف على الفرات، وطيور.
//   كلها موثّقة بالوصف (البطاقات تذكر المصدر):
//   • القفف: «قواربهم مدوّرة مثل الدرع، من جلود على هيكل صفصاف… يقودها رجلين واقفين، كل واحد بمجذاف…
//     وبكل وحدة حمار حي» — هيرودوت، التاريخ 1.194. والحمولة غالباً براميل من خشب النخل.
//   • الناس: ثوب كتان للكعب وفوكه ثوب صوف وعباية بيضة، شعر طويل بقبعات، وكل رجّال عنده ختم وعصا — هيرودوت 1.195.
//   • الحمير: دابّة الحمل ببابل (وهيرودوت يذكرها ويا القفف).
//   الرسم كله بالـGPU (babylon.js: ACT_VS): كل رأس يحمل مساره وسرعته وطوره، فما نرفع شي كل إطار.
import { riverE, riverW, SITE, STREET, NORTH } from "./babplan.js";

const rng = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };

/* ---------- 🧩 نماذج صغيرة (محلي: x قدّام، y فوك، z يمين) ---------- */
function boxT(T, x0, y0, z0, x1, y1, z1, c) {
  const P = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
  const F = [[[0, 3, 2, 1], [0, 0, -1]], [[4, 5, 6, 7], [0, 0, 1]], [[0, 4, 7, 3], [-1, 0, 0]], [[1, 2, 6, 5], [1, 0, 0]], [[3, 7, 6, 2], [0, 1, 0]], [[0, 1, 5, 4], [0, -1, 0]]];
  for (const [q, n] of F) { T.push([P[q[0]], P[q[1]], P[q[2]], n, c], [P[q[0]], P[q[2]], P[q[3]], n, c]); }
}
// صندوق مايل من p إلى q (عرضه 2hw على الجنب، وسمكه 2hh) — للرجلين والرقبة والمجاذيف
function beam(T, p, q, hw, hh, c) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.hypot(d[0], d[1], d[2]) || 1, u = d.map((v) => v / L);
  const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nz = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return v.map((x) => x / l); };
  const sd = nz(Math.abs(u[1]) < 0.9 ? cr(u, [0, 1, 0]) : cr(u, [1, 0, 0])), up = cr(sd, u);
  const C = (k, a, b) => [p[0] + d[0] * k + sd[0] * a * hw + up[0] * b * hh, p[1] + d[1] * k + sd[1] * a * hw + up[1] * b * hh, p[2] + d[2] * k + sd[2] * a * hw + up[2] * b * hh];
  const Q = (a, b, cc, dd, n) => T.push([a, b, cc, n, c], [a, cc, dd, n, c]);
  Q(C(0, -1, 1), C(1, -1, 1), C(1, 1, 1), C(0, 1, 1), up); Q(C(0, -1, -1), C(0, 1, -1), C(1, 1, -1), C(1, -1, -1), up.map((v) => -v));
  Q(C(0, 1, -1), C(0, 1, 1), C(1, 1, 1), C(1, 1, -1), sd); Q(C(0, -1, -1), C(1, -1, -1), C(1, -1, 1), C(0, -1, 1), sd.map((v) => -v));
  Q(C(1, -1, -1), C(1, 1, -1), C(1, 1, 1), C(1, -1, 1), u); Q(C(0, -1, -1), C(0, -1, 1), C(0, 1, 1), C(0, 1, -1), u.map((v) => -v));
}
// منشور مضلّع عمودي (n وجه) من y0 لـ y1، نص قطره r0 تحت وr1 فوك — للثوب والراس والبراميل
function prism(T, cx, cz, y0, y1, r0, r1, n, c, cap = false) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832, m = (a + b) / 2, P = (g, y, r) => [cx + Math.cos(g) * r, y, cz + Math.sin(g) * r];
    const nn = [Math.cos(m), (r0 - r1) / Math.max(y1 - y0, 0.01), Math.sin(m)];
    T.push([P(a, y0, r0), P(b, y0, r0), P(b, y1, r1), nn, c], [P(a, y0, r0), P(b, y1, r1), P(a, y1, r1), nn, c]);
    if (cap) T.push([[cx, y1, cz], P(b, y1, r1), P(a, y1, r1), [0, 1, 0], c]);
  }
}
// ── أشكال ناعمة (نورمال لكل رأس، مو لكل وجه — هذا اللي يشيل شكل «المكعبات») ──
const nzv = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// سطح دوران حول محور عمودي: pr = [[نص القطر، y]…] من تحت لفوك؛ sx/sz يخلّونه بيضوي (x قدّام، z جنب)
function lathe(T, pr, n, c, part = 0, ox = 0, oz = 0, sx = 1, sz = 1) {
  const N = pr.map((q, i) => { const a = pr[Math.max(i - 1, 0)], b = pr[Math.min(i + 1, pr.length - 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l]; });
  const P = (k, a) => [ox + Math.cos(a) * pr[k][0] * sx, pr[k][1], oz + Math.sin(a) * pr[k][0] * sz];
  const M = (k, a) => nzv([Math.cos(a) * N[k][0] / sx, N[k][1], Math.sin(a) * N[k][0] / sz]);
  for (let i = 0; i < pr.length - 1; i++) for (let j = 0; j < n; j++) {
    const a0 = (j / n) * 6.2832, a1 = ((j + 1) / n) * 6.2832;
    if (pr[i][0] > 1e-4) T.push([P(i, a0), P(i, a1), P(i + 1, a1), [M(i, a0), M(i, a1), M(i + 1, a1)], c, part]);
    if (pr[i + 1][0] > 1e-4) T.push([P(i, a0), P(i + 1, a1), P(i + 1, a0), [M(i, a0), M(i + 1, a1), M(i + 1, a0)], c, part]);
  }
}
// أنبوب ناعم على خط نقاط (رجلين، رقبة، جسم الحمار، إيدين): R = [[نص القطر لفوك، نص القطر للجنب]…]
function tube(T, P, R, n, c, part = 0) {
  const ring = (i) => {
    const a = P[Math.max(i - 1, 0)], b = P[Math.min(i + 1, P.length - 1)], t = nzv([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const sd = nzv(Math.abs(t[1]) < 0.92 ? crs(t, [0, 1, 0]) : crs(t, [1, 0, 0])), up = crs(sd, t), [ry, rz] = R[i];
    const out = []; for (let j = 0; j <= n; j++) { const g = (j / n) * 6.2832, cg = Math.cos(g), sg = Math.sin(g);
      out.push([[P[i][0] + sd[0] * cg * rz + up[0] * sg * ry, P[i][1] + sd[1] * cg * rz + up[1] * sg * ry, P[i][2] + sd[2] * cg * rz + up[2] * sg * ry], nzv([sd[0] * cg / Math.max(rz, 1e-3) + up[0] * sg / Math.max(ry, 1e-3), sd[1] * cg / Math.max(rz, 1e-3) + up[1] * sg / Math.max(ry, 1e-3), sd[2] * cg / Math.max(rz, 1e-3) + up[2] * sg / Math.max(ry, 1e-3)])]); }
    return out;
  };
  let A = ring(0);
  for (let i = 1; i < P.length; i++) { const B = ring(i); for (let j = 0; j < n; j++) T.push([A[j][0], A[j + 1][0], B[j + 1][0], [A[j][1], A[j + 1][1], B[j + 1][1]], c, part], [A[j][0], B[j + 1][0], B[j][0], [A[j][1], B[j + 1][1], B[j][1]], c, part]); A = B; }
}
// بيضوي (راس، شعر، كف، راس العصا): مركز + أنصاف أقطار، rows حلقات
function ell(T, cx, cy, cz, rx, ry, rz, n, rows, c, part = 0) {
  const pr = []; for (let i = 0; i <= rows; i++) { const t = -1.5708 + (i / rows) * 3.1416; pr.push([Math.cos(t), cy + Math.sin(t) * ry]); }
  pr[0][0] = 0; pr[rows][0] = 0; lathe(T, pr, n, c, part, cx, cz, rx, rz);
}
const COL = {   // ألوان صبغات طبيعية باهتة (كتان، صوف، فوّة، نيلة، مغرة) — مو ألوان بلاستك
  linen: [0.79, 0.75, 0.66], white: [0.87, 0.85, 0.79], dark: [0.3, 0.26, 0.22], red: [0.54, 0.31, 0.25], blue: [0.31, 0.35, 0.44], ochre: [0.65, 0.55, 0.37], brown: [0.45, 0.37, 0.28], wool: [0.6, 0.53, 0.43],
  skin: [0.56, 0.41, 0.31], hair: [0.1, 0.085, 0.075], staff: [0.4, 0.29, 0.19], knob: [0.6, 0.48, 0.28], donkey: [0.5, 0.45, 0.4], dLeg: [0.4, 0.36, 0.32], belly: [0.74, 0.7, 0.64], hoof: [0.14, 0.12, 0.1], pack: [0.42, 0.33, 0.24], strap: [0.3, 0.22, 0.15],
  hide: [0.3, 0.22, 0.15], hideIn: [0.37, 0.28, 0.19], rim: [0.48, 0.39, 0.26], straw: [0.63, 0.55, 0.36], cask: [0.36, 0.25, 0.15], band: [0.22, 0.16, 0.1], bird: [0.16, 0.16, 0.18],
};
const TURB = [[0.86, 0.84, 0.78], [0.7, 0.62, 0.45], [0.5, 0.3, 0.25], [0.34, 0.37, 0.45]];
// إنسان (هيرودوت 1.195): ثوب كتان للكعب، وفوكه عباية بيضة، شعر طويل «مغطّى بقبعات»، وعصا راسها منحوت.
//   أجزاء للحركة (ACT_VS): 5 = الثوب (يتمرجح ويا الخطوة)، 1/2 = الإيد اليسرى/اليمنى (تنهز من الكتف)
function person(tunic, staff = true, s = 1, cap = TURB[0], tall = false) {
  const T = [], S = (v) => v * s;
  lathe(T, [[0.235, 0.02], [0.222, 0.3], [0.192, 0.68], [0.18, 1.0]].map(([r, y]) => [S(r), S(y)]), 8, tunic, 5, 0, 0, 0.78, 1);
  lathe(T, [[0.18, 0.97], [0.198, 1.12], [0.195, 1.2]].map(([r, y]) => [S(r), S(y)]), 8, tunic, 0, 0, 0, 0.72, 1);
  lathe(T, [[0.206, 1.13], [0.21, 1.22], [0.172, 1.33], [0.075, 1.385], [0, 1.39]].map(([r, y]) => [S(r), S(y)]), 8, COL.white, 0, 0, 0, 0.74, 1);
  ell(T, S(0.012), S(1.505), 0, S(0.086), S(0.108), S(0.08), 7, 4, COL.skin);
  ell(T, S(-0.055), S(1.43), 0, S(0.05), S(0.13), S(0.083), 6, 3, COL.hair);
  lathe(T, (tall ? [[0.097, 1.545], [0.104, 1.66], [0.094, 1.79], [0.05, 1.845], [0, 1.85]] : [[0.097, 1.545], [0.1, 1.61], [0.07, 1.668], [0, 1.684]]).map(([r, y]) => [S(r), S(y)]), 8, cap, 0, S(0.008), 0, 1.04, 0.98);
  for (const sd of [-1, 1]) {
    const hold = staff && sd > 0, W = hold ? [0.13, 1.0, 0.272] : [0.045, 0.84, 0.236];
    tube(T, [[0, S(1.31), S(sd * 0.212)], [S(W[0] * 0.5), S((1.31 + W[1]) / 2), S(sd * 0.226)], [S(W[0]), S(W[1]), S(sd * W[2])]], [[S(0.056), S(0.05)], [S(0.05), S(0.046)], [S(0.042), S(0.04)]], 4, tunic, hold ? 0 : sd < 0 ? 1 : 2);
    ell(T, S(W[0] + 0.01), S(W[1] - 0.04), S(sd * W[2]), S(0.034), S(0.045), S(0.03), 4, 2, COL.skin, hold ? 0 : sd < 0 ? 1 : 2);
  }
  if (staff) { tube(T, [[S(0.16), 0, S(0.29)], [S(0.13), S(1.62), S(0.29)]], [[S(0.016), S(0.016)], [S(0.018), S(0.018)]], 4, COL.staff); ell(T, S(0.13), S(1.65), S(0.29), S(0.034), S(0.04), S(0.034), 4, 2, COL.knob); }
  return T;
}
// حمار بخُرج: جسم ورقبة وراس ورجلين أنابيب ناعمة. أجزاء: 3/4 = الرجلين (كل زوج مقاطع يمشي سوا)
function donkey() {
  const T = [], c = COL.donkey, lg = COL.dLeg;
  tube(T, [[-0.66, 0.86, 0], [-0.56, 0.87, 0], [-0.32, 0.88, 0], [0.06, 0.88, 0], [0.36, 0.9, 0], [0.5, 0.93, 0], [0.56, 0.95, 0]], [[0.06, 0.05], [0.2, 0.17], [0.25, 0.21], [0.25, 0.21], [0.22, 0.18], [0.12, 0.1], [0.03, 0.03]], 7, c);
  tube(T, [[0.42, 0.95, 0], [0.56, 1.12, 0], [0.66, 1.27, 0]], [[0.14, 0.1], [0.115, 0.085], [0.1, 0.075]], 6, c);
  tube(T, [[0.44, 1.07, 0], [0.56, 1.22, 0], [0.64, 1.35, 0]], [[0.022, 0.014], [0.026, 0.014], [0.02, 0.012]], 4, COL.hair);   // العُرف
  tube(T, [[0.62, 1.3, 0], [0.78, 1.21, 0], [0.94, 1.09, 0], [1.0, 1.05, 0]], [[0.1, 0.082], [0.085, 0.07], [0.068, 0.06], [0.02, 0.02]], 6, c);
  ell(T, 0.95, 1.07, 0, 0.065, 0.058, 0.058, 5, 2, COL.belly);
  for (const sd of [-1, 1]) tube(T, [[0.64, 1.35, sd * 0.05], [0.62, 1.45, sd * 0.085], [0.6, 1.53, sd * 0.11]], [[0.02, 0.042], [0.018, 0.048], [0.004, 0.012]], 4, c);
  for (const [x, z, pt] of [[-0.42, -0.12, 3], [0.36, 0.12, 3], [-0.42, 0.12, 4], [0.36, -0.12, 4]]) {
    tube(T, [[x, 0.78, z], [x + 0.01, 0.36, z], [x + 0.012, 0.07, z]], [[0.078, 0.07], [0.05, 0.046], [0.042, 0.04]], 5, lg, pt);
    tube(T, [[x + 0.012, 0.08, z], [x + 0.015, 0, z]], [[0.046, 0.044], [0.05, 0.048]], 5, COL.hoof, pt);
  }
  tube(T, [[-0.63, 0.94, 0], [-0.69, 0.7, 0], [-0.68, 0.52, 0], [-0.67, 0.45, 0]], [[0.026, 0.026], [0.018, 0.018], [0.032, 0.032], [0.004, 0.004]], 4, COL.hair);
  for (const sd of [-1, 1]) ell(T, -0.16, 0.8, sd * 0.29, 0.2, 0.16, 0.085, 6, 3, COL.pack);   // خُرج (كيسين على الجنبين)
  tube(T, [[-0.16, 0.9, -0.24], [-0.16, 1.1, -0.12], [-0.16, 1.13, 0], [-0.16, 1.1, 0.12], [-0.16, 0.9, 0.24]], [[0.012, 0.04], [0.012, 0.04], [0.012, 0.04], [0.012, 0.04], [0.012, 0.04]], 4, COL.strap);
  return T;
}
const moved = (m, k, ox, oy, oz, part) => m.map((t) => [[t[0][0] * k + ox, t[0][1] * k + oy, t[0][2] * k + oz], [t[1][0] * k + ox, t[1][1] * k + oy, t[1][2] * k + oz], [t[2][0] * k + ox, t[2][1] * k + oy, t[2][2] * k + oz], t[3], t[4], part == null ? t[5] || 0 : part]);
// قفّة (هيرودوت 1.194): بدن مدوّر مثل الدرع، جلد على هيكل صفصاف، قصب بالقاع، براميل نخل، رجلين واقفين بمجاذيف، وحمار حي «بكل وحدة»
function quffa(r) {
  const T = [], N = 14, P = (a, y, k) => [Math.cos(a) * r * k, y, Math.sin(a) * r * k], Nr = (a, ny, sg = 1) => nzv([Math.cos(a) * sg, ny, Math.sin(a) * sg]);
  const Q = (a0, a1, y0, k0, y1, k1, ny, sg, col) => T.push([P(a0, y0, k0), P(a1, y0, k0), P(a1, y1, k1), [Nr(a0, ny, sg), Nr(a1, ny, sg), Nr(a1, ny, sg)], col], [P(a0, y0, k0), P(a1, y1, k1), P(a0, y1, k1), [Nr(a0, ny, sg), Nr(a1, ny, sg), Nr(a0, ny, sg)], col]);
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * 6.2832, a1 = ((i + 1) / N) * 6.2832;
    Q(a0, a1, -0.32, 0.7, 0.18, 0.97, -0.55, 1, COL.hide); Q(a0, a1, 0.18, 0.97, 0.56, 1.0, 0.08, 1, COL.hide);
    Q(a0, a1, 0.56, 0.93, 0.1, 0.84, 0.35, -1, COL.hideIn); Q(a0, a1, 0.6, 0.92, 0.6, 1.03, 8, 1, COL.rim); Q(a0, a1, 0.52, 1.03, 0.6, 1.03, 0, 1, COL.rim);
    T.push([[0, 0.1, 0], P(a1, 0.1, 0.85), P(a0, 0.1, 0.85), [0, 1, 0], COL.straw]);
  }
  for (const [x, z] of [[0.38, 0.3], [0.08, 0.5], [0.48, -0.08]]) { prism(T, x * r, z * r, 0.1, 0.66, 0.19, 0.19, 6, COL.cask, true); prism(T, x * r, z * r, 0.34, 0.42, 0.205, 0.205, 6, COL.band); }
  T.push(...moved(donkey(), 0.78, -0.22 * r, 0.1, -0.05 * r, 0));
  // رجلين: واحد گدّام يسحب مجذافه، والثاني ورا يدفع (هيرودوت)
  for (const [mx, mz, sd, k] of [[0.5, -0.5, -1, 0.35], [-0.55, 0.45, 1, -0.3]]) {
    const ox = mx * r, oz = mz * r; T.push(...moved(person(COL.linen, false, 0.94, TURB[1]), 1, ox, 0.1, oz, 0));
    const hx = ox + 0.12, hy = 1.28, hz = oz + sd * 0.3, wx = ox + k * r * 1.1, wz = sd * r * 1.35;
    beam(T, [hx, hy, hz], [wx, -0.25, wz], 0.025, 0.025, COL.staff); beam(T, [wx + (hx - wx) * 0.16, 0.1, wz + (hz - wz) * 0.16], [wx, -0.45, wz], 0.11, 0.02, COL.staff);
  }
  return T;
}
// 🎉 محفّة تمثال (أكيتو): منصّة على عمودين يشيلوها أربعة، وفوكها التمثال بلبس مذهّب — الشكل تقريبي (البطاقة تقول)
function litter() {
  const T = [], gold = [0.78, 0.6, 0.27], wood = [0.36, 0.25, 0.15];
  for (const z of [-0.62, 0.62]) beam(T, [-1.95, 1.33, z], [1.95, 1.33, z], 0.045, 0.045, wood);
  boxT(T, -0.82, 1.24, -0.56, 0.82, 1.42, 0.56, wood); boxT(T, -0.86, 1.4, -0.6, 0.86, 1.47, 0.6, gold);
  T.push(...moved(person(gold, false, 0.8, gold, true), 1, 0, 1.47, 0, 0));
  return T;
}
export const FEST = { A: [0, 932], B: [0, -430], v: 0.8, ph0: 0.45 };
FEST.L = Math.hypot(FEST.B[0] - FEST.A[0], FEST.B[1] - FEST.A[1]); FEST.rate = FEST.v / FEST.L;
// طير: جسم صغير وجناحين (يرفرفون بالشيدر)
function bird() {
  const T = [], c = COL.bird;
  boxT(T, -0.25, -0.05, -0.06, 0.3, 0.06, 0.06, c);
  T.push([[0.1, 0, 0], [-0.12, 0, 0], [-0.05, 0, 0.85], [0, 1, 0], c], [[0.1, 0, 0], [-0.05, 0, -0.85], [-0.12, 0, 0], [0, 1, 0], c]);
  return T;
}

/* ---------- 🛣️ المسارات ---------- */
export function buildLife(opt = {}) {
  const R = rng(311), hi = (opt.tier ?? 1) >= 1, out = [];
  const put = (model, A, B, rate, phase, y, kind) => {
    for (const t of model) { const pv = Array.isArray(t[3][0]), kp = kind + (t[5] || 0) / 16; for (let i = 0; i < 3; i++) { const nn = pv ? t[3][i] : t[3]; out.push(t[i][0], t[i][1], t[i][2], nn[0], nn[1], nn[2], t[4][0], t[4][1], t[4][2], A[0], A[1], B[0], B[1], rate, phase, y, kp); } }
  };
  const TUN = [COL.wool, COL.brown, COL.wool, COL.red, COL.blue, COL.ochre, COL.linen, COL.dark, COL.wool, COL.red];   // الثوب الصوف فوك الكتان (هيرودوت) — هو اللي يبين
  const walker = (A, B, y = 0, tun) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, v = 0.9 + R() * 0.5; put(person(tun || TUN[Math.floor(R() * TUN.length)], R() < 0.7, 1, tun ? TURB[0] : TURB[Math.floor(R() * TURB.length)]), A, B, v / (2 * L), R(), y, 0); };
  const lane = (A, B, n, y = 0, tun) => { for (let i = 0; i < n; i++) walker(A, B, y, tun); };
  const n = (a, b) => (hi ? a : b);
  const SW = STREET.sw, Z1 = STREET.z1;
  // شارع الموكب (جوّه المدينة) — أربع حارات، وحمير بخُرج
  for (const x of [-8.5, -3.6, 3.6, 8.5]) lane([x, 34], [x, Z1 - 8], n(8, 4));
  for (let i = 0; i < n(5, 2); i++) { const x = R() < 0.5 ? -6.5 : 6.5, A = [x, 40], B = [x, Z1 - 12], L = B[1] - A[1], ph = R(), v = 0.75 / (2 * L); put(donkey(), A, B, v, ph, 0, 0); put(person(COL.brown, true), [x + 0.9, 40], [x + 0.9, Z1 - 12], v, ph + 1.6 / (2 * L), 0, 0); }
  // شمال البوابة: الطالع والداخل من بوابة عشتار
  lane([-1.8, -185], [-1.8, 26], n(5, 2)); lane([1.8, -185], [1.8, 26], n(5, 2));
  // الشارع اللي يلف للجسر، والجسر نفسه (سطحه على 5 م)
  const ax = riverE(Z1 + 10); lane([-SW - 1, Z1 + 7], [ax + 3, Z1 + 7], n(4, 2)); lane([-SW - 1, Z1 + 12], [ax + 3, Z1 + 12], n(4, 2));
  const ang = Math.PI + NORTH, bx = ax + Math.cos(ang) * 123, bz = Z1 + 10 + Math.sin(ang) * 123;
  for (const o of [-1.6, 1.6]) lane([ax + -Math.sin(ang) * o, Z1 + 10 + Math.cos(ang) * o], [bx + -Math.sin(ang) * o, bz + Math.cos(ang) * o], n(3, 1), 5.0);
  // أزقّة مرگس (شمال-جنوب)، ما تعبر القناة
  for (const x of [82.5, 156.5, 232.5, 308.5, 386.5]) { lane([x, 66], [x, 220], n(2, 1)); lane([x, 246], [x, 1096], n(3, 1)); }
  // الحرم وإيساگيلا: كهنة بكتان أبيض
  const [ex, ez] = SITE.esagila, [zx] = SITE.zig;
  lane([ex, ez - 47], [zx, 940], n(4, 2), 0, COL.white); lane([-400, 902], [-40, 902], n(5, 2), 0, COL.white);
  // 🛶 القفف: نازلة ويا الماي (جنوب) بمقاطع على المجرى، ويختفون بالأطراف
  const RM = (B) => (riverE(B) + riverW(B)) / 2, seg = [-900, -20, 30, 260, 330, 1100, 1640, 2300];
  for (let i = 0; i < n(14, 6); i++) {
    const k = Math.floor(R() * (seg.length - 1)), a = seg[k], b = seg[k + 1], off = (R() - 0.5) * 56, L = Math.hypot(RM(b) - RM(a), b - a);
    put(quffa(1.6 + R() * 1.2), [RM(a) + off, a], [RM(b) + off, b], 1.2 / L, R(), -1.05, 1);
  }
  // قفف راسية جنب سور النهر
  for (const z of [430, 585, 720, 1050, 1210]) { const x = riverE(z) - 9; put(quffa(1.8 + R()), [x, z], [x, z + 0.5], 0, 0.5, -1.05, 1); }
  // 🎉 موكب أكيتو (kind 3): كهنة بكتان أبيض، الملك، ومحفّتين (مردوخ ونابو) كل وحدة يشيلها أربعة — يطلع بس باليوم 8 و11 (uFest)
  { const { A, B, L, rate, ph0 } = FEST, mem = (m, dd, x, part) => put(part == null ? m : moved(m, 1, 0, 0, 0, part), [A[0] + x, A[1]], [B[0] + x, B[1]], rate, ph0 - dd / L, 0, 3);
    const priest = () => person(COL.white, false, 1, COL.white), porter = () => person(COL.linen, false, 0.98, TURB[1]);
    for (const dd of [0, 2.4]) for (const x of [-0.9, 0.9]) mem(priest(), dd, x);
    mem(person(COL.red, true, 1.03, [0.62, 0.5, 0.3], true), 5.2, 0);   // الملك
    for (const c of [9, 14]) { mem(litter(), c, 0, 0); for (const o of [-1.45, 1.45]) for (const x of [-0.62, 0.62]) mem(porter(), c + o, x, 0); }
    for (const dd of hi ? [18, 20.4, 22.8] : [18]) for (const x of [-0.9, 0.9]) mem(priest(), dd, x);
  }
  // 🐦 طيور تدور فوك النهر، مرگس، والبساتين
  for (const [cx, cz, r, h] of [[-470, 300, 90, 55], [240, 640, 140, 72], [420, -380, 110, 48]]) for (let i = 0; i < n(7, 3); i++) put(bird(), [cx, cz], [r + (R() - 0.5) * 24, 0], 1 / (38 + R() * 10), i / 7 + R() * 0.05, h + R() * 14, 2);
  return new Float32Array(out);
}
