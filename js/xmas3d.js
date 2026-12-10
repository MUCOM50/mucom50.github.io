// 🎄 شجرة الدفعة 3D (طلب حسن 22:07: «شجرة الكريسماس اريدها 3D») — Canvas بس، بدون أي مكتبة:
//   • شجرة ثلاثية الأبعاد: خصل إبر بـ5 طبقات، إضاءة ثابتة من فوك قدّام، والبعيد أغمق (عمق حقيقي).
//   • تدور وحدها ببطء، تسحبها يمين/يسار تلفها (ويا عزم)، وتضغط على أي كرة تطلع أمنيتها.
//   • الكرات بنفس أشكالها وألوانها، ومكان كل كرة ثابت للكل على سطح الشجرة (تسلسل R2 حسب ترتيبها).
//     الكرات اللي ورا تتغطى بالأغصان — مثل الشجرة الحقيقية.
//   • سلسلة أضواء تلف الشجرة وتلمع، نجمة فوك، جذع، وظل بالأرض.
//   • خفيفة: عدد الإبر حسب الجهاز، وينزل وحده إذا الرسم ثقيل، وتوكف لما الصفحة تنسد أو الشاشة تطفي.

const TAU = Math.PI * 2;
const TH = 2.2, YC = 1.02, D = 4.6, PITCH = 0.15;
// [القاعدة، القمة، نص القطر عند القاعدة] — طبقات متداخلة مثل الشجرة الحقيقية
const TIERS = [[0, 0.98, 0.98], [0.42, 1.38, 0.8], [0.82, 1.74, 0.62], [1.2, 2.04, 0.44], [1.56, 2.2, 0.26]];
const tierR = (T, y) => (y < T[0] || y > T[1] ? 0 : T[2] * Math.pow((T[1] - y) / (T[1] - T[0]), 0.92));
const envR = (y) => { let m = 0; for (const T of TIERS) { const r = tierR(T, y); if (r > m) m = r; } return m; };
const LL = Math.hypot(0.42, 0.62, 0.66), LX = -0.42 / LL, LY = 0.62 / LL, LZ = -0.66 / LL; // الضوء: من فوك يسار، باتجاه الكاميرا
const reduceMotion = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
const rng = (s) => () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

/* ---------- الإبر: خصل بأماكن ثابتة (نفس الشجرة كل مرة) ---------- */
function needles(N0) {
  const K = Math.round(N0 * 0.1), N = N0 + K;   // +10% على حافة الطبقة الأخيرة (القاعدة تبين كثيفة مو فراغات)
  const r = rng(50), A = TIERS.map(([b, t, R]) => R * Math.hypot(t - b, R)), sum = A.reduce((a, b) => a + b, 0);
  const P = { n: N, x: new Float32Array(N), y: new Float32Array(N), z: new Float32Array(N), nx: new Float32Array(N), ny: new Float32Array(N), nz: new Float32Array(N), s: new Float32Array(N), k: new Float32Array(N), v: new Uint8Array(N) };
  for (let i = 0; i < N; i++) {
    let q = r() * sum, ti = 0; while (q > A[ti] && ti < TIERS.length - 1) q -= A[ti++];
    if (i >= N0) ti = 0;
    const T = TIERS[ti], y = i >= N0 ? r() * 0.14 : T[1] - (T[1] - T[0]) * Math.sqrt(r()), rt = tierR(T, y);
    const dep = i >= N0 ? r() * 0.07 : Math.pow(r(), 2.2) * 0.42, rr = rt * (1 - dep), th = r() * TAU;
    const droop = 0.07 * Math.pow(rr / T[2], 3);   // طرف الطبقة ينزل شوية
    const s = Math.sin(th), c = Math.cos(th), nl = Math.hypot(1, 0.55);
    P.x[i] = rr * s; P.z[i] = rr * c; P.y[i] = y - droop;
    P.nx[i] = s / nl; P.nz[i] = c / nl; P.ny[i] = 0.55 / nl;
    P.s[i] = 0.82 + r() * 0.36; P.k[i] = 0.85 + r() * 0.55; P.v[i] = (r() * NV) | 0;
  }
  return P;
}
/* ---------- الكرات: مكان ثابت لكل ترتيب — توزيع متساوي على سطح الشجرة ---------- */
const A1 = 0.7548776662466927, A2 = 0.5698402909980532, SL = [];
function slot(i) {
  if (SL[i]) return SL[i];
  const u = (0.5 + A1 * (i + 1)) % 1, v = (0.5 + A2 * (i + 1)) % 1;
  const F0 = 1 - 0.9 * 0.9, F1 = 1 - 0.12 * 0.12, uu = F0 + (F1 - F0) * u, y = TH * (1 - Math.sqrt(1 - uu));
  const th = TAU * v, rr = envR(y) * 1.015 + 0.02;
  return (SL[i] = { x: rr * Math.sin(th), y, z: rr * Math.cos(th), th });
}
const orS = (n) => Math.max(0.034, Math.min(0.085, 0.085 * Math.sqrt(36 / Math.max(36, n))));
/* ---------- الأضواء: خيطين يلفون الشجرة ---------- */
function bulbs() {
  const B = [], r = rng(7);
  for (let s = 0; s < 2; s++) for (let j = 0, M = 78; j < M; j++) {
    const t = j / (M - 1), y = 0.1 + t * 1.94, th = TAU * 5.5 * t + s * Math.PI, rr = envR(y) * 0.99 + 0.025;
    B.push({ x: rr * Math.sin(th), y, z: rr * Math.cos(th), ph: r() * TAU, sp: 0.7 + r() * 1.3, warm: r() < 0.8 });
  }
  return B;
}

/* ---------- الرسومات الجاهزة (sprites) ---------- */
const LV = 12, NV = 2, NT = 15, TMAX = 0.95;
let ATL = null, AC = 0, AZ = 0, ABX = [], GLOW = null, GLOW2 = null, SHADE = null, DARK = null, STAR = null;
function sprites(dpr) {
  if (ATL && ATL.dpr === dpr) return;
  const z = Math.round(22 * Math.min(2, dpr)), C = 2 * Math.ceil(z * 0.66) + 2, mix = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
  ATL = mk(C * NT, C * LV * NV); ATL.dpr = dpr; AC = C; AZ = z;
  const g = ATL.getContext("2d"); g.lineCap = "round";
  const lo = [7, 30, 21], mid = [28, 86, 58], hi = [96, 168, 112];
  ABX = [];
  for (let ti = 0; ti < NT; ti++) {   // حدود الخصلة بكل ميلان (من الجذر)
    const ro = -TMAX + (2 * TMAX * ti) / (NT - 1), cr = Math.cos(ro), sr = Math.sin(ro), pad = z * 0.12 + 1, h = C / 2;
    let x0 = 0, y0 = 0, x1 = 0, y1 = 0;
    for (let a = 0.2 * Math.PI - 0.16; a <= 0.8 * Math.PI + 0.16; a += 0.04) { const ex = Math.cos(a) * z * 0.6, ey = Math.sin(a) * z * 0.63, rx = ex * cr - ey * sr, ry = ex * sr + ey * cr; x0 = Math.min(x0, rx); x1 = Math.max(x1, rx); y0 = Math.min(y0, ry); y1 = Math.max(y1, ry); }
    const bx = Math.max(-h, Math.floor(x0 - pad)), by = Math.max(-h, Math.floor(y0 - pad));
    ABX.push([bx, by, Math.min(h, Math.ceil(x1 + pad)) - bx, Math.min(h, Math.ceil(y1 + pad)) - by]);
  }
  for (let l = 0; l < LV; l++) {
    const b = l / (LV - 1), base = b < 0.6 ? mix(lo, mid, b / 0.6) : mix(mid, hi, (b - 0.6) / 0.4);
    for (let v = 0; v < NV; v++) {
      const r = rng(100 + l * 7 + v), fan = [];
      for (let j = 0; j < 9; j++) {   // إبر تطلع من نقطة وحدة وتنزل لبرّا (نفس الشكل بكل ميلان)
        const a = Math.PI * (0.2 + 0.6 * (j / 8)) + (r() - 0.5) * 0.3, L = z * (0.3 + r() * 0.18 + 0.1 * Math.sin(Math.PI * (j / 8))), sh = 0.82 + r() * 0.3;
        fan.push([a, L, `rgb(${base.map((x) => Math.min(255, Math.round(x * sh))).join(",")})`]);
      }
      const knot = `rgb(${mix(base, [0, 0, 0], 0.3).join(",")})`;
      for (let ti = 0; ti < NT; ti++) {
        const x0 = ti * C, y0 = (l * NV + v) * C;
        g.save(); g.beginPath(); g.rect(x0, y0, C, C); g.clip(); g.translate(x0 + C / 2, y0 + C / 2); g.rotate(-TMAX + (2 * TMAX * ti) / (NT - 1));
        g.lineWidth = z * 0.075;
        for (const [a, L, col] of fan) { g.strokeStyle = col; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * L, Math.sin(a) * L * 1.05); g.stroke(); }
        g.fillStyle = knot; g.beginPath(); g.arc(0, 0, z * 0.07, 0, TAU); g.fill(); g.restore();
      }
    }
  }
  const glow = (col, n) => { const c = mk(n, n), g = c.getContext("2d"), rg = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); rg.addColorStop(0, col[0]); rg.addColorStop(0.18, col[1]); rg.addColorStop(1, "rgba(255,200,120,0)"); g.fillStyle = rg; g.fillRect(0, 0, n, n); return c; };
  GLOW = glow(["rgba(255,248,226,1)", "rgba(255,214,140,.55)"], 64); GLOW2 = glow(["rgba(255,236,236,1)", "rgba(255,170,150,.5)"], 64);
  { // ظل ولمعة على كل كرة: تطلع كروية
    const n = 64; SHADE = mk(n, n); const g = SHADE.getContext("2d"), rg = g.createRadialGradient(n * 0.36, n * 0.32, n * 0.05, n * 0.5, n * 0.5, n * 0.52);
    rg.addColorStop(0, "rgba(255,255,255,.28)"); rg.addColorStop(0.45, "rgba(255,255,255,0)"); rg.addColorStop(0.8, "rgba(0,0,0,.18)"); rg.addColorStop(1, "rgba(0,0,0,.45)");
    g.fillStyle = rg; g.beginPath(); g.arc(n / 2, n / 2, n / 2, 0, TAU); g.fill();
    DARK = mk(n, n); const d = DARK.getContext("2d"), dg = d.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); dg.addColorStop(0, "rgba(4,16,11,1)"); dg.addColorStop(0.75, "rgba(4,16,11,.9)"); dg.addColorStop(1, "rgba(4,16,11,0)"); d.fillStyle = dg; d.fillRect(0, 0, n, n);
  }
  { // النجمة
    const n = 160; STAR = mk(n, n); const g = STAR.getContext("2d"), R = n * 0.34, r = R * 0.44;
    const rg = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); rg.addColorStop(0, "rgba(255,236,180,.85)"); rg.addColorStop(0.3, "rgba(255,214,140,.28)"); rg.addColorStop(1, "rgba(255,214,140,0)");
    g.fillStyle = rg; g.fillRect(0, 0, n, n);
    g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r : R; g.lineTo(n / 2 + q * Math.cos(a), n / 2 + q * Math.sin(a)); } g.closePath();
    const lg = g.createLinearGradient(0, n / 2 - R, 0, n / 2 + R); lg.addColorStop(0, "#FFF6DA"); lg.addColorStop(0.5, "#E9C46A"); lg.addColorStop(1, "#A87D30");
    g.fillStyle = lg; g.shadowColor = "rgba(255,226,160,.9)"; g.shadowBlur = n * 0.08; g.fill(); g.shadowBlur = 0; g.lineWidth = 1.5; g.strokeStyle = "rgba(255,250,232,.9)"; g.stroke();
  }
}
// صور الكرات (من نفس رسم SVG مال الكرات) — تتسوّى مرة وحدة لكل شكل ولون
const ORN = new Map();
function ornSprite(k, c, svgFn) {
  const key = `${k}|${c}`; let o = ORN.get(key); if (o) return o;
  o = { img: null }; ORN.set(key, o);
  if (!svgFn) return o;
  const im = new Image(); im.onload = () => { const n = 72, cv = mk(n, n); cv.getContext("2d").drawImage(im, 0, 0, n, n); o.img = cv; };
  im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgFn(k, c, 72).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '));
  return o;
}
const ORN_FALL = ["#D6B46C", "#C8374D", "#2FA37A", "#7FB8E6", "#E78FB3", "#CFD6DE", "#8B6FD1", "#C2773C"];

/* ---------- المشهد ---------- */
// S: { list, mine, sel, phi, drop:{i,t0}, P (needles), B (bulbs), svgFn }
function layout(W, H) {
  const cp = Math.cos(PITCH), top = TH + 0.34, bot = -0.46;
  const F = Math.min((0.88 * H * D) / ((top - bot) * cp), (0.94 * W * D) / 2.1);
  const mid = (top + bot) / 2, cy = H / 2 + (mid - YC) * cp * (F / D);
  return { F, cy, cx: W / 2 };
}
let BUF = null;
function bufs(n) {
  if (BUF && BUF.cap >= n) return BUF;
  const cap = Math.ceil(n * 1.3);
  return (BUF = { cap, Z: new Float32Array(cap), X: new Float32Array(cap), Y: new Float32Array(cap), K: new Float32Array(cap), T: new Uint8Array(cap), I: new Int32Array(cap), B: new Uint16Array(cap), ord: new Int32Array(cap), cnt: new Int32Array(130) });
}
function render(g, S, W, H, t) {
  const { F, cy, cx } = layout(W, H), cf = Math.cos(S.phi), sf = Math.sin(S.phi), cp = Math.cos(PITCH), sp = Math.sin(PITCH);
  const P = S.P, Bl = S.B, L = S.list, nO = L.length, total = P.n + nO + Bl.length, R = bufs(total);
  const proj = (x, y, z, j, type, idx, k) => {
    const xr = x * cf + z * sf, zr = -x * sf + z * cf, yv = y - YC, up = yv * cp + zr * sp, Z = zr * cp - yv * sp, s = F / (D + Z);
    R.X[j] = cx + xr * s; R.Y[j] = cy - up * s; R.Z[j] = Z; R.K[j] = k === undefined ? s : k; R.T[j] = type; R.I[j] = idx;
    return s;
  };
  g.clearRect(0, 0, W, H);
  // الأرض: ظل + ثلج خفيف
  { const s = F / D, gy = cy - (-0.42 - YC) * cp * s, rx = 1.3 * s, ry = Math.max(6, rx * sp * 1.15);
    const rg = g.createRadialGradient(cx, gy, 0, cx, gy, rx); rg.addColorStop(0, "rgba(0,0,0,.42)"); rg.addColorStop(0.6, "rgba(0,0,0,.18)"); rg.addColorStop(1, "rgba(0,0,0,0)");
    g.save(); g.translate(cx, gy); g.scale(1, ry / rx); g.translate(-cx, -gy); g.fillStyle = rg; g.beginPath(); g.arc(cx, gy, rx, 0, TAU); g.fill(); g.restore();
    const sg = g.createRadialGradient(cx, gy, 0, cx, gy, rx * 1.4); sg.addColorStop(0, "rgba(255,255,255,.08)"); sg.addColorStop(1, "rgba(255,255,255,0)");
    g.save(); g.translate(cx, gy); g.scale(1, ry / rx); g.translate(-cx, -gy); g.fillStyle = sg; g.beginPath(); g.arc(cx, gy, rx * 1.4, 0, TAU); g.fill(); g.restore();
    // الجذع
    const y0 = cy - (-0.42 - YC) * cp * s, y1 = cy - (0.12 - YC) * cp * s, hw = 0.12 * s, tg = g.createLinearGradient(cx - hw, 0, cx + hw, 0);
    tg.addColorStop(0, "#2a160b"); tg.addColorStop(0.45, "#6b4423"); tg.addColorStop(1, "#24130a"); g.fillStyle = tg; g.fillRect(cx - hw, y1, hw * 2, y0 - y1);
  }
  // لب الشجرة الغامق (حتى ما تبين فراغات بين الخصل) — ويا قاعدتها البيضوية اللي تبين من فوك
  { const P2 = (x, y, z) => { const yv = y - YC, up = yv * cp + z * sp, k = F / (D + z * cp - yv * sp); g.lineTo(cx + x * k, cy - up * k); }, rb = envR(0) * 0.88;
    g.beginPath();
    for (let y = TH; y >= 0; y -= 0.03) P2(envR(y) * 0.9, y, 0);
    for (let a = 0; a <= Math.PI + 1e-6; a += Math.PI / 24) P2(rb * Math.cos(a), -0.06, -rb * Math.sin(a));
    for (let y = 0; y <= TH; y += 0.03) P2(-envR(y) * 0.9, y, 0);
    g.closePath();
    const s = F / D, cg = g.createLinearGradient(0, cy - (TH - YC) * cp * s, 0, cy + YC * cp * s); cg.addColorStop(0, "#0f3826"); cg.addColorStop(1, "#0a2519");
    g.fillStyle = cg; g.fill(); }
  // كل شي بالمشهد: نحسب مكانه وعمقه
  let j = 0;
  for (let i = 0; i < P.n; i++, j++) proj(P.x[i], P.y[i], P.z[i], j, 0, i);
  const os = orS(nO);
  for (let i = 0; i < nO; i++, j++) {
    const q = slot(i); let y = q.y;
    if (S.drop && S.drop.i === i) { const e = Math.min(1, (t - S.drop.t0) / 900), b = 1 - Math.pow(1 - e, 3) * Math.abs(Math.cos(e * 7.5)); y += (1 - b) * 0.9; if (e >= 1) S.drop = null; }
    proj(q.x, y, q.z, j, 1, i);
  }
  for (let i = 0; i < Bl.length; i++, j++) proj(Bl[i].x, Bl[i].y, Bl[i].z, j, 2, i);
  // ترتيب من البعيد للقريب (عدّ بـ128 سلّة — بدون فرز ثقيل)
  const NB = 128, cnt = R.cnt; cnt.fill(0);
  for (let i = 0; i < j; i++) { let b = ((1.35 - R.Z[i]) / 2.7 * (NB - 1)) | 0; b = b < 0 ? 0 : b > NB - 1 ? NB - 1 : b; R.B[i] = b; cnt[b + 1]++; }
  for (let b = 1; b <= NB; b++) cnt[b] += cnt[b - 1];
  for (let i = 0; i < j; i++) R.ord[cnt[R.B[i]]++] = i;
  // الرسم
  const pick = S.pick = []; const lvl = LV - 1;
  for (let o = 0; o < j; o++) {
    const i = R.ord[o], X = R.X[i], Y = R.Y[i], s = R.K[i], Z = R.Z[i], fog = Math.min(1, Math.max(0, (Z + 1) / 2)), idx = R.I[i];
    if (R.T[i] === 0) {
      const nxr = P.nx[idx] * cf + P.nz[idx] * sf, nzr = -P.nx[idx] * sf + P.nz[idx] * cf;
      const dot = nxr * LX + P.ny[idx] * LY + nzr * LZ, br = (0.2 + 0.8 * Math.max(0, dot)) * P.k[idx] * (1 - 0.55 * fog);
      const lv = br <= 0 ? 0 : br >= 1 ? lvl : (br * lvl) | 0, k = (0.13 * P.s[idx] * s) / AZ;
      // الغصن يطلع لبرّا: بالنص الخصلة نازلة، وبالجوانب تميل لبرّا (حافة الشجرة تبين أغصان مو خط)
      let ti = Math.round(((-(nxr * 1.14) * TMAX + TMAX) / (2 * TMAX)) * (NT - 1)); ti = ti < 0 ? 0 : ti > NT - 1 ? NT - 1 : ti;
      const bx = ABX[ti];
      g.drawImage(ATL, ti * AC + AC / 2 + bx[0], (lv * NV + P.v[idx]) * AC + AC / 2 + bx[1], bx[2], bx[3], X + bx[0] * k, Y + bx[1] * k, bx[2] * k, bx[3] * k);
    } else if (R.T[i] === 1) {
      const e = L[idx] || {}, q = slot(idx), sp2 = ornSprite(e.k | 0, e.c | 0, S.svgFn), rr = os * s;
      const nx = Math.sin(q.th), nz = Math.cos(q.th), nxr = nx * cf + nz * sf, nzr = -nx * sf + nz * cf;
      const face = -(nzr * cp), lit = Math.max(0, Math.min(1, 0.35 + 0.65 * Math.max(0, nxr * LX + nzr * LZ + 0.3) )) * (1 - 0.6 * fog);
      if (sp2.img) g.drawImage(sp2.img, X - rr * 1.25, Y - rr * 1.25, rr * 2.5, rr * 2.5);
      else { g.fillStyle = ORN_FALL[e.c | 0] || ORN_FALL[0]; g.beginPath(); g.arc(X, Y, rr, 0, TAU); g.fill(); }
      if ((e.k | 0) === 0 || (e.k | 0) === 7) g.drawImage(SHADE, X - rr, Y - rr, rr * 2, rr * 2);
      if (lit < 0.92) { g.globalAlpha = Math.min(0.85, (0.92 - lit) * 1.1); g.drawImage(DARK, X - rr * 1.3, Y - rr * 1.3, rr * 2.6, rr * 2.6); g.globalAlpha = 1; }
      if (idx === S.mine || idx === S.sel) {
        const pul = 0.5 + 0.5 * Math.sin(t / 380); g.strokeStyle = idx === S.sel ? "rgba(255,255,255,.95)" : `rgba(244,226,176,${(0.55 + 0.45 * pul).toFixed(2)})`;
        g.lineWidth = Math.max(1.4, rr * 0.16); g.beginPath(); g.arc(X, Y, rr * (1.55 + 0.12 * pul), 0, TAU); g.stroke();
      }
      pick.push({ i: idx, x: X, y: Y, r: rr, z: Z, front: face > -0.25 });
    } else {
      const b = Bl[idx], tw = 0.55 + 0.45 * Math.sin(t * 0.0021 * b.sp + b.ph), a = tw * (1 - 0.75 * fog), sz = 0.16 * s * (0.8 + 0.4 * tw);
      g.globalAlpha = Math.max(0, a); g.drawImage(b.warm ? GLOW : GLOW2, X - sz / 2, Y - sz / 2, sz, sz); g.globalAlpha = 1;
      g.fillStyle = b.warm ? "#FFF3D1" : "#FFD9D2"; g.beginPath(); g.arc(X, Y, Math.max(0.8, 0.012 * s), 0, TAU); g.fill();
    }
  }
  // النجمة فوك
  { const s = F / D, X = cx, Y = cy - (TH + 0.13 - YC) * cp * s, pul = 1 + 0.06 * Math.sin(t / 700), z = 0.42 * s * pul;
    g.drawImage(STAR, X - z, Y - z, z * 2, z * 2); }
}

/* ---------- التركيب بالصفحة ---------- */
// host: عنصر بمكان الشجرة · o: { list, mine, svgFn(k, c, size) → svg, onPick(i, x, y), onBlank(), skip(clientX, clientY) → true = الضغطة على شي فوك الشجرة (الفقاعة) }
export function mountTree3D(host, o = {}) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  sprites(dpr);
  const weak = (navigator.deviceMemory && navigator.deviceMemory <= 3) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
  let N = innerWidth >= 1024 ? 1700 : weak ? 950 : 1350;
  const cv = document.createElement("canvas"); cv.className = "xf-3d"; cv.tabIndex = 0; cv.setAttribute("role", "img");
  host.appendChild(cv);
  const g = cv.getContext("2d");
  const S = { list: o.list || [], mine: o.mine ?? -1, sel: -1, phi: 0.35, drop: null, P: needles(N), B: bulbs(), svgFn: o.svgFn, pick: [] };
  const aria = () => cv.setAttribute("aria-label", `شجرة الدفعة ثلاثية الأبعاد: ${S.list.length} كرة — اسحب حتى تلفها، واضغط على كرة حتى تشوف أمنيتها`);
  aria();
  let W = 0, H = 0, raf = 0, last = 0, omega = reduceMotion() ? 0 : 0.16, held = false, holdTo = 0, drawn = 0, anim = null, alive = true, slow = 0, frames = 0, dirty = true;
  const AUTO = reduceMotion() ? 0 : 0.16;
  const fit = () => { const r = host.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + "px"; cv.style.height = H + "px"; g.setTransform(dpr, 0, 0, dpr, 0, 0); dirty = true; };
  fit();
  const ro = "ResizeObserver" in window ? new ResizeObserver(fit) : null; ro && ro.observe(host);
  const loop = (t) => {
    if (!alive) return;
    if (!cv.isConnected) return destroy();
    const gap = last ? t - last : 16, dt = Math.min(0.05, gap / 1000); last = t;
    const stay = held || t < holdTo;
    if (anim) { const e = Math.min(1, (t - anim.t0) / anim.ms), k = 1 - Math.pow(1 - e, 3); S.phi = anim.a + (anim.b - anim.a) * k; if (e >= 1) { const cb = anim.cb; anim = null; cb && cb(); } }
    else if (!stay && !drag) { if (Math.abs(omega - AUTO) > 0.001) omega += (AUTO - omega) * Math.min(1, dt * 1.6); S.phi += omega * dt; }
    const turning = anim || drag || S.drop || (!stay && Math.abs(omega) > 0.0005);
    // واكفة (بس الأضواء تلمع): 30 فريم تكفي وتوفّر البطارية
    if (turning || dirty || (!reduceMotion() && t - drawn >= 31)) {
      const a = performance.now(); render(g, S, W, H, t); dirty = false; drawn = t;
      // جهاز ضعيف: إذا الرسم ثقيل (وقت الرسم أو الفريمات تتأخر)، نقلّل الإبر مرة أو مرتين
      const heavy = performance.now() - a > 22 || (turning && gap > 45);
      if (++frames > 20 && heavy && ++slow > 12 && N > 600) { N = Math.round(N * 0.7); S.P = needles(N); slow = 0; frames = 0; }
      else if (!heavy) slow = Math.max(0, slow - 1);
    }
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  const vis = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (alive && !raf) { last = 0; raf = requestAnimationFrame(loop); } };
  document.addEventListener("visibilitychange", vis);
  // السحب واللمس
  let drag = null;
  cv.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse") e.preventDefault(); drag = { x: e.clientX, y: e.clientY, t: performance.now(), lx: e.clientX, lt: performance.now(), moved: false, v: 0 }; anim = null; });
  cv.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.lx, now = performance.now();
    if (!drag.moved && Math.abs(e.clientX - drag.x) > 6 && Math.abs(e.clientX - drag.x) > Math.abs(e.clientY - drag.y)) { drag.moved = true; try { cv.setPointerCapture(e.pointerId); } catch {} o.onBlank && o.onBlank(); held = false; }
    if (drag.moved) { const da = dx * (4.2 / Math.max(240, W)); S.phi += da; drag.v = da / Math.max(0.008, (now - drag.lt) / 1000); dirty = true; }
    drag.lx = e.clientX; drag.lt = now;
  });
  const up = (e) => {
    if (!drag) return; const d = drag; drag = null;
    if (d.moved) { omega = Math.max(-6, Math.min(6, d.v)); return; }
    if (performance.now() - d.t > 600) return;
    if (o.skip && o.skip(e.clientX, e.clientY)) { S.sel = -1; held = false; dirty = true; o.onBlank && o.onBlank(); return; }   // ضغطة على الفقاعة = تتسد
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best = null;
    for (const p of S.pick) { if (!p.front) continue; const dd = Math.hypot(p.x - x, p.y - y); if (dd <= Math.max(14, p.r * 1.6) && (!best || p.z < best.z - 0.05 || (Math.abs(p.z - best.z) <= 0.05 && dd < best.d))) best = { ...p, d: dd }; }
    if (best) { S.sel = best.i; held = true; dirty = true; o.onPick && o.onPick(best.i, best.x, best.y); }
    else { S.sel = -1; held = false; dirty = true; o.onBlank && o.onBlank(); }
  };
  cv.addEventListener("pointerup", up);
  cv.addEventListener("pointercancel", () => { drag = null; });
  cv.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { S.phi += e.key === "ArrowLeft" ? -0.25 : 0.25; held = true; dirty = true; e.preventDefault(); } });
  function destroy() { alive = false; cancelAnimationFrame(raf); ro && ro.disconnect(); document.removeEventListener("visibilitychange", vis); }
  // الكرة i قدّام: نلف الشجرة لحد ما تصير بالنص، وبعدين cb(x, y)
  const front = (i) => { const q = slot(i), want = -q.th + Math.PI; let a = S.phi % TAU, b = want % TAU; let d = ((b - a) % TAU + TAU * 1.5) % TAU - Math.PI; return S.phi + d; };
  const api = {
    set(list, mine = -1, dropI = -1) { S.list = list; S.mine = mine; if (dropI >= 0) { S.drop = { i: dropI, t0: performance.now() }; S.phi = front(dropI); holdTo = performance.now() + 2600; } aria(); dirty = true; },
    focus(i, cb) { if (i < 0) return; held = true; S.sel = i; anim = { a: S.phi, b: front(i), t0: performance.now(), ms: 900, cb: () => { const p = S.pick.find((x) => x.i === i); cb && cb(p ? p.x : W / 2, p ? p.y : H / 2); } }; },
    at(i) { const p = S.pick.find((x) => x.i === i); return p ? { x: p.x, y: p.y, r: p.r, front: p.front } : null; },
    release() { S.sel = -1; held = false; dirty = true; },
    spin() { return S.phi; },
    stat() { return { n: S.P.n, w: W, h: H }; },
    destroy,
  };
  cv._t3 = api; // للفحص
  return api;
}

// 📸 صورة ثابتة للشجرة (لصورة الستوري): كرتك قدّام، والإبر كاملة
export async function snapshotTree(list, mine, W, H, svgFn) {
  sprites(2);
  const S = { list, mine, sel: -1, phi: 0.35, drop: null, P: needles(2200), B: bulbs(), svgFn, pick: [] };
  if (mine >= 0) S.phi = -slot(mine).th + Math.PI;
  [...new Set(list.map((e) => `${e.k | 0}|${e.c | 0}`))].forEach((k) => { const [a, b] = k.split("|"); ornSprite(+a, +b, svgFn); });
  for (let i = 0; i < 40 && list.some((e) => !ornSprite(e.k | 0, e.c | 0, svgFn).img); i++) await new Promise((r) => setTimeout(r, 50));   // صور الكرات تخلص
  const cv = mk(W, H), g = cv.getContext("2d");
  render(g, S, W, H, 2600);
  return cv;
}
