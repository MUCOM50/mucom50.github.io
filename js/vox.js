// 🧱 محرّك المكعبات (WebGL1 بدون مكتبات) — لوحة الدفعة 3D وسما رأس السنة.
//  اللوحة N×N، كل عمود «y_x» = ألوان مكعباته من تحت لفوق (حرف hex لكل مكعب).
//  الإضاءة مخبوزة بالرؤوس: ظل الشمس + AO بين المكعبات + حافة خفيفة لكل مكعب — الشيدر بسيط فيشتغل حتى بالتلفونات الضعيفة.
//  يرسم بس لما شي يتغيّر (الكاميرا، مكعب ينزل، لمعة) حتى البطارية ما تخلص.

/* ---------- رياضيات (مصفوفات 4×4 عمودية) ---------- */
const persp = (fy, a, n, f) => { const t = 1 / Math.tan(fy / 2), r = 1 / (n - f); return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (n + f) * r, -1, 0, 0, 2 * n * f * r, 0]); };
function lookAt(e, c, u) {
  let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2], l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
  let xx = u[1] * zz - u[2] * zy, xy = u[2] * zx - u[0] * zz, xz = u[0] * zy - u[1] * zx; l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1]);
}
function mul(a, b) { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
function inv(m) {
  const o = new Float32Array(16), [a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33] = m;
  const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
  let d = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06; if (!d) return o; d = 1 / d;
  o[0] = (a11 * b11 - a12 * b10 + a13 * b09) * d; o[1] = (a02 * b10 - a01 * b11 - a03 * b09) * d; o[2] = (a31 * b05 - a32 * b04 + a33 * b03) * d; o[3] = (a22 * b04 - a21 * b05 - a23 * b03) * d;
  o[4] = (a12 * b08 - a10 * b11 - a13 * b07) * d; o[5] = (a00 * b11 - a02 * b08 + a03 * b07) * d; o[6] = (a32 * b02 - a30 * b05 - a33 * b01) * d; o[7] = (a20 * b05 - a22 * b02 + a23 * b01) * d;
  o[8] = (a10 * b10 - a11 * b08 + a13 * b06) * d; o[9] = (a01 * b08 - a00 * b10 - a03 * b06) * d; o[10] = (a30 * b04 - a31 * b02 + a33 * b00) * d; o[11] = (a21 * b02 - a20 * b04 - a23 * b00) * d;
  o[12] = (a11 * b07 - a10 * b09 - a12 * b06) * d; o[13] = (a00 * b09 - a01 * b07 + a02 * b06) * d; o[14] = (a31 * b01 - a30 * b03 - a32 * b00) * d; o[15] = (a20 * b03 - a21 * b01 + a22 * b00) * d;
  return o;
}
const xf = (m, x, y, z, w) => [m[0] * x + m[4] * y + m[8] * z + m[12] * w, m[1] * x + m[5] * y + m[9] * z + m[13] * w, m[2] * x + m[6] * y + m[10] * z + m[14] * w, m[3] * x + m[7] * y + m[11] * z + m[15] * w];
const hex3 = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const HX = "0123456789abcdef";

const VS = `attribute vec3 p;attribute vec3 c;attribute vec2 t;attribute float e;
uniform mat4 M;uniform vec3 O;uniform vec3 S;varying vec3 vc;varying vec2 vt;varying float ve;
void main(){vc=c;vt=t;ve=e;gl_Position=M*vec4(p*S+O,1.0);}`;
const FS = `precision mediump float;varying vec3 vc;varying vec2 vt;varying float ve;uniform int K;uniform vec4 T;
void main(){float m=min(min(vt.x,1.0-vt.x),min(vt.y,1.0-vt.y));
if(K==2){float a=1.0-smoothstep(0.035,0.075,m);if(a<0.02)discard;gl_FragColor=vec4(T.rgb*a*T.a,a*T.a);return;}
vec3 col=K==0?vc:T.rgb*vc;col*=mix(1.0-0.2*ve,1.0,smoothstep(0.0,0.085,m));
if(K==0){gl_FragColor=vec4(col,1.0);}else{gl_FragColor=vec4(col*T.a,T.a);}}`;

// الوجوه: [المحور الطبيعي n، المحورين u و v، الأركان الأربعة]
const FACES = [
  { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1], q: [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]] },   // فوق
  { n: [1, 0, 0], u: [0, 0, 1], v: [0, 1, 0], q: [[1, 0, 0], [1, 0, 1], [1, 1, 1], [1, 1, 0]] },   // +x
  { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0], q: [[0, 0, 1], [0, 0, 0], [0, 1, 0], [0, 1, 1]] },  // -x
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0], q: [[1, 0, 1], [0, 0, 1], [0, 1, 1], [1, 1, 1]] },   // +z
  { n: [0, 0, -1], u: [1, 0, 0], v: [0, 1, 0], q: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]] },  // -z
];
const SUN = (() => { const l = Math.hypot(-0.42, 1, -0.62); return [-0.42 / l, 1 / l, -0.62 / l]; })(); // الشمس من فوق-يسار-ورا
const AOK = [0.56, 0.72, 0.86, 1];

export function Vox(canvas, o = {}) {
  const N = o.N || 40, PAL = (o.pal || []).map(hex3), night = !!o.night;
  const gl = canvas.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: !!o.keep });
  if (!gl) return null;
  const U32 = gl.getExtension("OES_element_index_uint");
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const A = { p: gl.getAttribLocation(pr, "p"), c: gl.getAttribLocation(pr, "c"), t: gl.getAttribLocation(pr, "t"), e: gl.getAttribLocation(pr, "e") };
  const Ul = { M: gl.getUniformLocation(pr, "M"), O: gl.getUniformLocation(pr, "O"), S: gl.getUniformLocation(pr, "S"), K: gl.getUniformLocation(pr, "K"), T: gl.getUniformLocation(pr, "T") };
  const vb = gl.createBuffer(), ib = gl.createBuffer(), cvb = gl.createBuffer(), cib = gl.createBuffer();
  let nIdx = 0, idxType = gl.UNSIGNED_SHORT;
  const bindVB = (b) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); const s = 36; gl.vertexAttribPointer(A.p, 3, gl.FLOAT, false, s, 0); gl.vertexAttribPointer(A.c, 3, gl.FLOAT, false, s, 12); gl.vertexAttribPointer(A.t, 2, gl.FLOAT, false, s, 24); gl.vertexAttribPointer(A.e, 1, gl.FLOAT, false, s, 32); };
  [A.p, A.c, A.t, A.e].forEach((a) => gl.enableVertexAttribArray(a));
  // مكعب واحد (للمكعبات النازلة والمعاينة والإطار): اللون = ظل الوجه بس، واللون الحقيقي من T
  {
    const v = [], ix = []; const fs = [...FACES, { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1], q: [[0, 0, 1], [1, 0, 1], [1, 0, 0], [0, 0, 0]] }];
    fs.forEach((f, i) => { const s = faceShade(f.n); f.q.forEach((c, j) => v.push(c[0] - 0.5, c[1], c[2] - 0.5, s, s, s, j === 1 || j === 2 ? 1 : 0, j >= 2 ? 1 : 0, 1)); ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    gl.bindBuffer(gl.ARRAY_BUFFER, cvb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
  }
  function faceShade(n) { const d = Math.max(0, n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]); return (night ? 0.78 : 0.6) + (night ? 0.3 : 0.44) * d + (n[1] > 0 ? 0.02 : 0); }

  /* ---------- الحالة ---------- */
  let cols = {}, Hmax = o.H || 10, curMax = 0;
  const hts = new Uint8Array(N * N), lay = new Array(N * N).fill("");
  const anims = [];            // {x, z, y, c, t0, d, k: drop|pop|flash}
  let sel = null, ghost = null, dirty = true, raf = 0, alive = true, spin = 0, lastT = 0;
  const cam = { tx: 0, ty: 1, tz: 0, yaw: -0.42, pitch: 0.88, d: 70 }, goal = { ...cam };
  let W = 1, Hh = 1, VP = null;
  const H = (x, z) => (x < 0 || z < 0 || x >= N || z >= N ? 0 : hts[z * N + x]);
  const occ = (x, y, z) => y < 0 ? x >= 0 && z >= 0 && x < N && z < N : y < H(x, z) && !hidden(x, z, y);
  const hidden = (x, z, y) => { for (const a of anims) if (a.x === x && a.z === z && a.y === y && a.k === "drop") return true; return false; };
  function setAll(c) {
    cols = {}; hts.fill(0); lay.fill("");
    for (const k in c || {}) { const v = String(c[k] || ""); const [y, x] = k.split("_").map(Number); if (!(x >= 0 && x < N && y >= 0 && y < N) || !v) continue; cols[k] = v; hts[y * N + x] = Math.min(16, v.length); lay[y * N + x] = v; }
    dirty = true; kick();
  }
  // تغيير عمود وحد ويا حركة: add = مكعب ينزل، del = الفوق يطير ويختفي، paint = لمعة
  function setCol(k, v, how = "") {
    const [z, x] = k.split("_").map(Number); if (!(x >= 0 && x < N && z >= 0 && z < N)) return;
    const old = lay[z * N + x]; v = String(v || "");
    if (v) cols[k] = v; else delete cols[k];
    hts[z * N + x] = Math.min(16, v.length); lay[z * N + x] = v;
    const now = performance.now();
    if (how === "add" && v.length > old.length) anims.push({ x, z, y: v.length - 1, c: HX.indexOf(v[v.length - 1]), t0: now, d: 520, k: "drop" });
    else if (how === "del" && old.length > v.length) anims.push({ x, z, y: old.length - 1, c: HX.indexOf(old[old.length - 1]), t0: now, d: 420, k: "pop" });
    else if (how === "paint" && v.length) anims.push({ x, z, y: v.length - 1, c: HX.indexOf(v[v.length - 1]), t0: now, d: 600, k: "flash" });
    dirty = true; kick();
  }

  /* ---------- بناء الشكل (بس لما اللوحة تتغيّر) ---------- */
  function shadowAt(px, py, pz) {   // نمشي باتجاه الشمس: إذا صادفنا مكعب = ظل
    for (let s = 0.3; s < 60; s += 0.38) {
      const x = px + SUN[0] * s, y = py + SUN[1] * s, z = pz + SUN[2] * s;
      if (y >= Hmax + 0.5) return 1;
      const ix = Math.floor(x), iz = Math.floor(z), iy = Math.floor(y);
      if (iy >= 0 && ix >= 0 && iz >= 0 && ix < N && iz < N && iy < hts[iz * N + ix] && !hidden(ix, iz, iy)) return night ? 0.86 : 0.62;
    }
    return 1;
  }
  function build() {
    dirty = false;
    let mh = 0; for (let i = 0; i < hts.length; i++) if (hts[i] > mh) mh = hts[i]; Hmax = Math.max(o.H || 10, mh); curMax = mh;
    const V = [], I = []; let n = 0;
    const PLATE = hex3(night ? "#232A5C" : "#EEE9DF"), EDGE = hex3(night ? "#151A3C" : "#D8CFBF"), half = N / 2;
    const quad = (f, bx, by, bz, col, e) => {
      const ao = [];
      for (let i = 0; i < 4; i++) {
        const c = f.q[i], su = (c[0] * f.u[0] + c[1] * f.u[1] + c[2] * f.u[2]) ? 1 : -1, sv = (c[0] * f.v[0] + c[1] * f.v[1] + c[2] * f.v[2]) ? 1 : -1;
        const ox = bx + f.n[0], oy = by + f.n[1], oz = bz + f.n[2];
        const s1 = occ(ox + f.u[0] * su, oy + f.u[1] * su, oz + f.u[2] * su), s2 = occ(ox + f.v[0] * sv, oy + f.v[1] * sv, oz + f.v[2] * sv);
        const cr = occ(ox + f.u[0] * su + f.v[0] * sv, oy + f.u[1] * su + f.v[1] * sv, oz + f.u[2] * su + f.v[2] * sv);
        ao.push(s1 && s2 ? 0 : 3 - (s1 + s2 + cr));
      }
      const fsd = faceShade(f.n);
      for (let i = 0; i < 4; i++) {
        const c = f.q[i], wx = bx + c[0], wy = by + c[1], wz = bz + c[2];
        // نقطة الظل: على الوجه نفسه، مسحوبة شوية لنصّه (حتى الحافة ما تظلم نفسها)
        const fx = bx + 0.5 + f.n[0] * 0.5, fy = by + 0.5 + f.n[1] * 0.5, fz = bz + 0.5 + f.n[2] * 0.5;
        const cx = wx + (fx - wx) * 0.3 + f.n[0] * 0.03, cy = wy + (fy - wy) * 0.3 + f.n[1] * 0.03, cz = wz + (fz - wz) * 0.3 + f.n[2] * 0.03;
        const sd = (f.n[0] * SUN[0] + f.n[1] * SUN[1] + f.n[2] * SUN[2]) > 0 ? shadowAt(cx, cy, cz) : 1;
        const k = fsd * AOK[ao[i]] * sd;
        V.push(wx - half, wy, wz - half, col[0] * k, col[1] * k, col[2] * k, i === 1 || i === 2 ? 1 : 0, i >= 2 ? 1 : 0, e);
      }
      if (ao[0] + ao[2] > ao[1] + ao[3]) I.push(n + 1, n + 2, n + 3, n + 1, n + 3, n); else I.push(n, n + 1, n + 2, n, n + 2, n + 3);
      n += 4;
    };
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
      const h = hts[z * N + x], s = lay[z * N + x];
      if (!h) { const t = ((x + z) & 1) ? (night ? 0.94 : 0.985) : (night ? 1.06 : 1.012); quad(FACES[0], x, -1, z, [PLATE[0] * t, PLATE[1] * t, PLATE[2] * t], 0.5); }
      for (let y = 0; y < h; y++) {
        if (hidden(x, z, y)) continue;
        const col = PAL[HX.indexOf(s[y])] || PAL[0] || [1, 1, 1];
        const cc = night ? [col[0] * 0.75 + 0.25, col[1] * 0.75 + 0.25, col[2] * 0.75 + 0.25] : col;
        if (y === h - 1 || hidden(x, z, y + 1)) quad(FACES[0], x, y, z, cc, 1);
        for (let fi = 1; fi < 5; fi++) { const f = FACES[fi]; if (!occ(x + f.n[0], y, z + f.n[2]) || (x + f.n[0] < 0 || z + f.n[2] < 0 || x + f.n[0] >= N || z + f.n[2] >= N)) quad(f, x, y, z, cc, 1); }
      }
    }
    { // جوانب اللوح
      const th = 0.9, e = [EDGE[0] * 0.92, EDGE[1] * 0.92, EDGE[2] * 0.92];
      const side = (a, b, c2, d, col) => { V.push(...a, ...col, 0, 0, 0.3, ...b, ...col, 1, 0, 0.3, ...c2, ...col, 1, 1, 0.3, ...d, ...col, 0, 1, 0.3); I.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; };
      const m = (k) => [e[0] * k, e[1] * k, e[2] * k];
      side([-half, -th, half], [half, -th, half], [half, 0, half], [-half, 0, half], m(faceShade([0, 0, 1])));
      side([half, -th, -half], [-half, -th, -half], [-half, 0, -half], [half, 0, -half], m(faceShade([0, 0, -1])));
      side([half, -th, half], [half, -th, -half], [half, 0, -half], [half, 0, half], m(faceShade([1, 0, 0])));
      side([-half, -th, -half], [-half, -th, half], [-half, 0, half], [-half, 0, -half], m(faceShade([-1, 0, 0])));
    }
    const big = n > 65535;
    if (big && !U32) { I.length = Math.floor(65535 / 4) * 6; }
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, big && U32 ? new Uint32Array(I) : new Uint16Array(I), gl.DYNAMIC_DRAW);
    idxType = big && U32 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT; nIdx = I.length;
  }

  /* ---------- الكاميرا ---------- */
  function size() {
    if (o.w && o.h) { W = o.w; Hh = o.h; if (canvas.width !== W || canvas.height !== Hh) { canvas.width = W; canvas.height = Hh; } return kick(); } // صورة بحجم ثابت (ما بالصفحة)
    const r = canvas.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, o.dpr || 2);
    W = Math.max(1, Math.round(r.width * d)); Hh = Math.max(1, Math.round(r.height * d));
    if (canvas.width !== W || canvas.height !== Hh) { canvas.width = W; canvas.height = Hh; }
    kick();
  }
  const eye = (c) => [c.tx + c.d * Math.cos(c.pitch) * Math.sin(c.yaw), c.ty + c.d * Math.sin(c.pitch), c.tz + c.d * Math.cos(c.pitch) * Math.cos(c.yaw)];
  const matrix = (c, w = W, h = Hh) => mul(persp(0.62, w / h, 0.5, 600), lookAt(eye(c), [c.tx, c.ty, c.tz], [0, 1, 0]));
  // أقرب مسافة يبين بيها كل اللوح (والأعمدة) بالشاشة
  function fitD(c, w = W, h = Hh, pad = 0.95) {
    if (dirty) { let mh = 0; for (let i = 0; i < hts.length; i++) if (hts[i] > mh) mh = hts[i]; curMax = mh; }
    const half = N / 2, top = Math.max(1.2, curMax + 0.3), P = [];
    for (const x of [-half, half]) for (const z of [-half, half]) for (const y of [-0.9, top]) P.push([x, y, z]);
    let lo = 10, hi = 400;
    for (let i = 0; i < 26; i++) {
      const mid = (lo + hi) / 2, M = matrix({ ...c, d: mid }, w, h);
      const ok = P.every(([x, y, z]) => { const q = xf(M, x, y, z, 1); return q[3] > 0 && Math.abs(q[0] / q[3]) < pad && Math.abs(q[1] / q[3]) < pad; });
      if (ok) hi = mid; else lo = mid;
    }
    return hi;
  }
  function view(kind = "all", k) {
    if (kind === "all") Object.assign(goal, { tx: 0, ty: 1, tz: 0, yaw: goal.yaw, pitch: Math.min(goal.pitch, 1.05) }), (goal.d = fitD(goal));
    else if (kind === "top") Object.assign(goal, { tx: 0, ty: 0, tz: 0, pitch: 1.5, yaw: 0 }), (goal.d = fitD(goal, W, Hh, 0.96));
    else if (kind === "front") Object.assign(goal, { tx: 0, ty: 1, tz: 0, pitch: 0.88, yaw: -0.42 }), (goal.d = fitD(goal));
    else if (kind === "focus" && k) { const [z, x] = k.split("_").map(Number); Object.assign(goal, { tx: x + 0.5 - N / 2, ty: Math.max(0.5, H(x, z) * 0.6), tz: z + 0.5 - N / 2, d: Math.min(goal.d, 26) }); }
    kick();
  }
  function jump() { Object.assign(cam, goal); kick(); }

  /* ---------- الرسم ---------- */
  function draw() {
    if (!alive) return;
    if (dirty) build();
    gl.viewport(0, 0, W, Hh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    VP = matrix(cam); gl.uniformMatrix4fv(Ul.M, false, VP);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
    gl.uniform3f(Ul.O, 0, 0, 0); gl.uniform3f(Ul.S, 1, 1, 1); gl.uniform1i(Ul.K, 0); gl.uniform4f(Ul.T, 1, 1, 1, 1);
    bindVB(vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); if (nIdx) gl.drawElements(gl.TRIANGLES, nIdx, idxType, 0);
    // المكعبات النازلة (صلبة)
    bindVB(cvb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cib);
    const now = performance.now(), half = N / 2, cube = (x, y, z, s, col, a, k) => { gl.uniform3f(Ul.O, x + 0.5 - half, y, z + 0.5 - half); gl.uniform3f(Ul.S, s[0], s[1], s[2]); gl.uniform1i(Ul.K, k); gl.uniform4f(Ul.T, col[0], col[1], col[2], a); gl.drawElements(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0); };
    let rebuild = false;
    for (let i = anims.length - 1; i >= 0; i--) {
      const a = anims[i], t = (now - a.t0) / a.d;
      if (t >= 1) { anims.splice(i, 1); if (a.k === "drop") rebuild = true; continue; }
      if (a.k === "drop") { const e = t < 0.62 ? 1 - Math.pow(t / 0.62, 2) : 0.09 * Math.sin(((t - 0.62) / 0.38) * Math.PI) * (1 - t); const c = PAL[a.c] || [1, 1, 1]; cube(a.x, a.y + e * 7, a.z, [1, 1, 1], night ? c.map((v) => v * 0.75 + 0.25) : c, 1, 3); }
    }
    if (rebuild) { dirty = true; }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    for (const a of anims) {
      const t = Math.min(1, (now - a.t0) / a.d), c = PAL[a.c] || [1, 1, 1];
      if (a.k === "pop") { const s = 1 + t * 0.5; cube(a.x, a.y + t * 1.2, a.z, [s, s, s], c, 1 - t, 3); }
      else if (a.k === "flash") { const s = 1.06 + t * 0.12; cube(a.x, a.y - (s - 1) / 2, a.z, [s, s, s], [1, 1, 1], 0.55 * (1 - t), 3); }
    }
    if (sel) {
      const [z, x] = sel.split("_").map(Number), h = H(x, z);
      if (ghost && ghost.mode === "add" && h < (o.H || 10)) { const c = PAL[ghost.c] || [1, 1, 1]; cube(x, h, z, [1, 1, 1], c, 0.5, 3); cube(x, h - 0.02, z, [1.04, 1.04, 1.04], [1, 1, 1], 0.95, 2); }
      const tint = ghost && ghost.mode === "del" ? [0.92, 0.2, 0.25] : [0.06, 0.07, 0.09];
      if (h) cube(x, h - 1 - 0.02, z, [1.05, 1.05, 1.05], tint, 1, 2);
      else cube(x, -0.02, z, [1.02, 0.06, 1.02], tint, 1, 2);
    }
    gl.depthMask(true); gl.disable(gl.BLEND);
  }
  function step(t) {
    raf = 0; if (!alive) return;
    const dt = Math.min(0.05, lastT ? (t - lastT) / 1000 : 0.016); lastT = t;
    if (spin) goal.yaw += spin * dt;
    let moving = false; const k = 1 - Math.pow(0.0009, dt);
    for (const f of ["tx", "ty", "tz", "yaw", "pitch", "d"]) { const d = goal[f] - cam[f]; if (Math.abs(d) > 1e-4) { cam[f] += d * k; moving = true; } else cam[f] = goal[f]; }
    draw();
    if (moving || anims.length || spin || dirty) raf = requestAnimationFrame(step); else lastT = 0;
  }
  function kick() { if (!raf && alive) raf = requestAnimationFrame(step); }

  /* ---------- اللمس: إصبع يدوّر، إصبعين تكبير وتحريك، ضغطة تختار ---------- */
  const P = new Map(); let g0 = null, moved = false, downAt = 0;
  const pt = (e) => ({ x: e.clientX, y: e.clientY });
  function gesture() {
    const a = [...P.values()];
    if (a.length === 1) return { n: 1, x: a[0].x, y: a[0].y, cam: { ...goal } };
    const [p, q] = a; return { n: 2, x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, dist: Math.hypot(p.x - q.x, p.y - q.y) || 1, cam: { ...goal } };
  }
  if (!o.still) {
    canvas.addEventListener("pointerdown", (e) => { canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); P.set(e.pointerId, pt(e)); g0 = gesture(); if (P.size === 1) { moved = false; downAt = performance.now(); } else moved = true; spin = 0; });
    canvas.addEventListener("pointermove", (e) => {
      if (!P.has(e.pointerId)) return; P.set(e.pointerId, pt(e)); const g = gesture(); if (!g0 || g.n !== g0.n) { g0 = g; return; }
      const r = canvas.getBoundingClientRect(), sc = 1 / Math.max(1, Math.min(r.width, r.height));
      if (g.n === 1) {
        const dx = g.x - g0.x, dy = g.y - g0.y; if (Math.hypot(dx, dy) > 6) moved = true; if (!moved) return;
        goal.yaw = g0.cam.yaw - dx * sc * 4.2; goal.pitch = Math.max(0.2, Math.min(1.52, g0.cam.pitch + dy * sc * 3.2));
      } else {
        goal.d = Math.max(7, Math.min(fitD(goal) * 1.35, g0.cam.d * (g0.dist / g.dist)));
        const dx = (g.x - g0.x) * sc * goal.d * 0.9, dy = (g.y - g0.y) * sc * goal.d * 0.9, s = Math.sin(goal.yaw), c = Math.cos(goal.yaw);
        goal.tx = Math.max(-N / 2, Math.min(N / 2, g0.cam.tx - dx * c - dy * s)); goal.tz = Math.max(-N / 2, Math.min(N / 2, g0.cam.tz + dx * s - dy * c));
      }
      kick();
    });
    const up = (e) => {
      if (!P.has(e.pointerId)) return; P.delete(e.pointerId);
      if (!P.size && !moved && performance.now() - downAt < 450 && o.onPick) { const h = pick(e.clientX, e.clientY); if (h) o.onPick(h); }
      g0 = P.size ? gesture() : null;
    };
    canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", (e) => { e.preventDefault(); goal.d = Math.max(7, Math.min(fitD(goal) * 1.35, goal.d * Math.exp(e.deltaY * 0.0012))); kick(); }, { passive: false });
  }
  // شعاع من الشاشة للّوحة: أول مكعب يصيبه (أو بلاطة اللوح)
  function pick(cx, cy) {
    const r = canvas.getBoundingClientRect(), nx = ((cx - r.left) / r.width) * 2 - 1, ny = 1 - ((cy - r.top) / r.height) * 2;
    const IM = inv(VP || matrix(cam)), a = xf(IM, nx, ny, -1, 1), b = xf(IM, nx, ny, 1, 1);
    const o0 = [a[0] / a[3] + N / 2, a[1] / a[3], a[2] / a[3] + N / 2], o1 = [b[0] / b[3] + N / 2, b[1] / b[3], b[2] / b[3] + N / 2];
    let d = [o1[0] - o0[0], o1[1] - o0[1], o1[2] - o0[2]]; const L = Math.hypot(...d); d = d.map((v) => v / L);
    const top = Hmax + 1;
    let t0 = 0, t1 = 1e9; const lo = [0, 0, 0], hi = [N, top, N];
    for (let i = 0; i < 3; i++) {
      if (Math.abs(d[i]) < 1e-9) { if (o0[i] < lo[i] || o0[i] > hi[i]) return null; continue; }
      let ta = (lo[i] - o0[i]) / d[i], tb = (hi[i] - o0[i]) / d[i]; if (ta > tb) [ta, tb] = [tb, ta];
      t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) return null;
    }
    const p = o0.map((v, i) => v + d[i] * (t0 + 1e-4));
    let ix = Math.min(N - 1, Math.max(0, Math.floor(p[0]))), iy = Math.min(top - 1, Math.max(0, Math.floor(p[1]))), iz = Math.min(N - 1, Math.max(0, Math.floor(p[2])));
    const st = d.map((v) => (v > 0 ? 1 : -1)), nb = [ix + (st[0] > 0 ? 1 : 0), iy + (st[1] > 0 ? 1 : 0), iz + (st[2] > 0 ? 1 : 0)];
    const tm = [0, 1, 2].map((i) => (Math.abs(d[i]) < 1e-9 ? 1e9 : t0 + (nb[i] - p[i]) / d[i])), td = d.map((v) => (Math.abs(v) < 1e-9 ? 1e9 : Math.abs(1 / v)));
    for (let it = 0; it < 400; it++) {
      if (ix < 0 || iz < 0 || ix >= N || iz >= N || iy < 0 || iy >= top) break;
      if (iy < H(ix, iz)) return { k: `${iz}_${ix}`, x: ix, z: iz, y: iy };
      const m = tm[0] < tm[1] ? (tm[0] < tm[2] ? 0 : 2) : (tm[1] < tm[2] ? 1 : 2);
      if (m === 0) { ix += st[0]; tm[0] += td[0]; } else if (m === 1) { iy += st[1]; tm[1] += td[1]; if (iy < 0) break; } else { iz += st[2]; tm[2] += td[2]; }
    }
    if (d[1] < 0) { const t = -o0[1] / d[1], x = o0[0] + d[0] * t, z = o0[2] + d[2] * t; if (x >= 0 && z >= 0 && x < N && z < N) return { k: `${Math.floor(z)}_${Math.floor(x)}`, x: Math.floor(x), z: Math.floor(z), y: -1 }; }
    return null;
  }
  // وين يطلع نقطة بالشاشة (للشرار والفقاعات فوق المكعب)
  function screen(x, y, z) { const q = xf(VP || matrix(cam), x + 0.5 - N / 2, y, z + 0.5 - N / 2, 1), r = canvas.getBoundingClientRect(); return q[3] > 0 ? { x: r.left + ((q[0] / q[3] + 1) / 2) * r.width, y: r.top + ((1 - q[1] / q[3]) / 2) * r.height } : null; }

  const onLost = (e) => { e.preventDefault(); alive = false; o.onLost && o.onLost(); };
  canvas.addEventListener("webglcontextlost", onLost);
  size(); view("front"); jump();
  return {
    setAll, setCol, view, jump, size, pick, screen, kick,
    sel(k) { sel = k || null; kick(); }, ghost(g) { ghost = g || null; kick(); },
    spin(v) { spin = v || 0; kick(); }, cam: () => ({ ...goal }), setCam(c) { Object.assign(goal, c); kick(); },
    height: (k) => { const [z, x] = k.split("_").map(Number); return H(x, z); },
    busy: () => anims.length > 0,
    render() { if (dirty) build(); draw(); },
    destroy() { alive = false; cancelAnimationFrame(raf); canvas.removeEventListener("webglcontextlost", onLost); try { const x = gl.getExtension("WEBGL_lose_context"); x && x.loseContext(); } catch {} },
  };
}
export const _vt = { persp, lookAt, mul, inv, xf };
