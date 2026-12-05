// 🔬 مايكروسكوب افتراضي واقعي (WebGL) — يشتغل على صور السلايدات نفسها، بدون أي مكتبة:
//  • عمق حقيقي (3D): من الصورة نطلّع «خريطة سُمك» (المصبوغ/الكثيف = أسمك) → كل نقطة إلها مستوى فوكس خاص.
//    تدوّر الـ fine focus → تتوضح طبقات مختلفة من العيّنة. بالـ 40x العمق أضيق (مثل الحقيقي) وبالـ 4x أوسع.
//  • إضاءة مائلة على خريطة السُمك (relief) حتى البيوض والديدان تبين بحجمها مو مسطّحة.
//  • لمبة هالوجين: الضوء الواطي برتقالي ومعتم، العالي أبيض، والزايد «يغسل» العيّنة الشفافة.
//  • الـ iris مال الـ condenser: تسكّره → contrast أعلى + هالات حواف + عمق أكبر، بس الضوء يقل.
//  • هالة حواف تنقلب لمن تعبر الفوكس (فوك = فاتحة، جوّا = غامقة) — نفس اللي تشوفه بالمختبر.
//  • عدسة: vignette، field curvature، barrel خفيف، حافة field stop، غبار على الـ coverslip (إله فوكس خاص)
//    وغبار بالعدسة العينية (ثابت لمن تحرك السلايد)، وظل هلالي إذا العين مو بنص العدسة (إمالة التلفون).
//  • صورة المختبر نفسها إذا بيها دائرة سودة (مصوّرة من العدسة) نشيلها حتى ما تطلع دائرة جوّا دائرة.
// كلشي يترسم على الـ GPU وبس لمن يتغيّر شي (ما يصرف بطارية وهو واكف).

const OBJ = { zoom: [1, 1.9, 3.2], k: [0.02, 0.042, 0.085], loss: [1, 0.86, 0.66] };
export const OBJ_NAMES = ["4x", "10x", "40x"];
export const THICK = 0.16; // سُمك العيّنة بوحدات الفوكس (فرق الفوكس بين أنحف وأسمك نقطة)
export const F_MIN = -0.9, F_MAX = 1.9;

let G = null, OWNER = null;
const PREP = new Map();

const VS = `attribute vec2 a; varying vec2 vP; void main(){ vP = a; gl_Position = vec4(a, 0.0, 1.0); }`;
const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vP;
uniform sampler2D uImg; uniform sampler2D uDep; uniform sampler2D uDust;
uniform float uW, uZoom, uFocus, uK, uExp, uIris, uSw, uThick, uDustZ;
uniform vec2 uPan, uEye;
uniform vec3 uLamp, uBg;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  vec2 p = vP; float r = length(p);
  if (r > 1.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
  float r2 = r * r;
  vec2 q = p * (1.0 + 0.06 * r2);
  vec2 uv = 0.5 + q * (0.5 / uZoom) + uPan;
  float h = texture2D(uDep, uv).r;
  float zE = h * uThick + 0.06 * r2;
  float def = uFocus - zE;
  float rad = min(abs(def) * uK, 26.0) + uSw * 14.0;
  float px = 1.0 / (uW * uZoom);
  vec3 cen = texture2D(uImg, uv).rgb;
  vec3 acc = cen;
  if (rad > 0.75) {
    float b = log2(1.0 + rad * 0.62);
    float rot = hash(gl_FragCoord.xy) * 6.2832;
    acc = vec3(0.0);
    for (int i = 0; i < 16; i++) {
      float fi = float(i);
      float rr = sqrt((fi + 0.5) / 16.0) * rad;
      float th = fi * 2.39996 + rot;
      acc += texture2D(uImg, uv + vec2(cos(th), sin(th)) * rr * px, b).rgb;
    }
    acc /= 16.0;
  }
  vec3 soft = texture2D(uImg, uv, 1.6).rgb;
  float sgn = clamp(def * uK * 0.25, -1.0, 1.0);
  float halo = sgn * 0.45 * exp(-rad * 0.12) + (1.0 - uIris) * 0.5 + 0.06;
  vec3 c = acc + (cen - soft) * halo * exp(-rad * 0.2);
  float e = 1.5 / 256.0;
  float hx = texture2D(uDep, uv + vec2(e, 0.0)).r - texture2D(uDep, uv - vec2(e, 0.0)).r;
  float hy = texture2D(uDep, uv + vec2(0.0, e)).r - texture2D(uDep, uv - vec2(0.0, e)).r;
  c *= 1.0 + (hy - hx) * 1.05 * exp(-rad * 0.18);
  vec3 T = clamp(c / uBg, 0.0, 1.35);
  vec2 ed = smoothstep(vec2(0.0), vec2(0.05), uv) * smoothstep(vec2(1.0), vec2(0.95), uv);
  T = mix(vec3(1.0), T, ed.x * ed.y);
  T = pow(T, vec3(mix(1.6, 1.0, uIris)));
  float dd = abs(uFocus - uDustZ) * uK;
  float du = texture2D(uDust, uv * 2.2 + uEye * 0.012, log2(1.0 + dd * 0.5)).a;
  T *= 1.0 - du * 0.85 * exp(-dd * 0.16);
  vec3 col = 1.0 - exp(-T * uLamp * uExp * 2.4);
  col *= 1.0 - 0.30 * r2 * r;
  float ee = texture2D(uDust, p * 0.55 + vec2(0.31, 0.77), 3.2).a;
  col *= 1.0 - ee * 0.28;
  col += vec3(-0.03, 0.0, 0.06) * smoothstep(0.86, 0.995, r);
  float m = length(uEye);
  if (m > 0.02) { float s = smoothstep(0.25, 1.05, dot(p, -uEye / m)) * clamp(m, 0.0, 1.0); col *= 1.0 - 0.9 * s * s; }
  col *= 1.0 - uSw * 0.9;
  col *= 1.0 - smoothstep(1.0 - 3.0 / uW, 1.0, r);
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

const cvs = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const loadImg = (src) => new Promise((res, rej) => { const im = new Image(); im.decoding = "async"; im.onload = () => res(im); im.onerror = rej; im.src = src; });

export function supported() {
  try { const c = cvs(2, 2); return !!(c.getContext("webgl") || c.getContext("experimental-webgl")); } catch { return false; }
}

function initGL() {
  if (G && !G.gl.isContextLost()) return G;
  const cv = cvs(8, 8); cv.className = "sc-cv";
  const gl = cv.getContext("webgl", { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "low-power", preserveDrawingBuffer: false }) || cv.getContext("experimental-webgl");
  if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  let pr;
  try { pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); }
  catch (e) { console.warn("scope3d", e); return null; }
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const al = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
  const u = {}; ["uImg", "uDep", "uDust", "uW", "uZoom", "uFocus", "uK", "uExp", "uIris", "uSw", "uThick", "uDustZ", "uPan", "uEye", "uLamp", "uBg"].forEach((n) => (u[n] = gl.getUniformLocation(pr, n)));
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const mk = (unit, mip, wrap) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return t; };
  const tImg = mk(0, true, gl.CLAMP_TO_EDGE), tDep = mk(1, false, gl.CLAMP_TO_EDGE), tDust = mk(2, true, gl.REPEAT);
  gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, dustCanvas()); gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniform1i(u.uImg, 0); gl.uniform1i(u.uDep, 1); gl.uniform1i(u.uDust, 2);
  cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); G = null; }, false);
  G = { cv, gl, u, tImg, tDep, src: "" };
  return G;
}

// غبار وألياف وفقاعات صغيرة (طبقة شفافة تتكرر) — نفس الملمس لغبار الـ coverslip وغبار العدسة
function dustCanvas() {
  const N = 512, c = cvs(N, N), g = c.getContext("2d");
  let s = 1234567; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 120; i++) { const r = 0.5 + Math.pow(rnd(), 3) * 3.2; g.fillStyle = `rgba(20,16,10,${(0.35 + rnd() * 0.55).toFixed(2)})`; g.beginPath(); g.arc(rnd() * N, rnd() * N, r, 0, 7); g.fill(); }
  for (let i = 0; i < 10; i++) { const x = rnd() * N, y = rnd() * N, L = 20 + rnd() * 60, a = rnd() * 6.28; g.strokeStyle = `rgba(30,24,16,${(0.25 + rnd() * 0.3).toFixed(2)})`; g.lineWidth = 0.6 + rnd() * 0.9; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a + 1) * L * 0.6, y + Math.sin(a + 1) * L * 0.6, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); }
  for (let i = 0; i < 3; i++) { const x = 40 + rnd() * (N - 80), y = 40 + rnd() * (N - 80), r = 9 + rnd() * 14; g.strokeStyle = "rgba(10,10,10,.55)"; g.lineWidth = 2.2; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.strokeStyle = "rgba(10,10,10,.18)"; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r * 0.7, 0, 7); g.stroke(); }
  return c;
}

// تحضير الصورة: خلفية الضوء (حتى كل السلايدات تنضوي بنفس اللمبة)، خريطة السُمك، الفوكس الأفضل، وشيل دائرة الكاميرا السودة
export function prepare(src) {
  if (PREP.has(src)) return PREP.get(src);
  const pr = loadImg(src).then((im) => {
    const S = 256, n = S * S, sc = cvs(S, S), sg = sc.getContext("2d", { willReadFrequently: true });
    sg.drawImage(im, 0, 0, S, S);
    const d = sg.getImageData(0, 0, S, S).data, Lm = new Float32Array(n);
    for (let i = 0; i < n; i++) Lm[i] = (0.299 * d[4 * i] + 0.587 * d[4 * i + 1] + 0.114 * d[4 * i + 2]) / 255;
    // 1) السواد المتصل بالحواف = برّا دائرة كاميرا المختبر (مو جزء من السلايد) + حلقة الظل اللي حوله
    const vd = new Uint8Array(n), q = new Int32Array(n), dep = new Uint8Array(n); let qh = 0, qt = 0;
    const push = (i, th, dd) => { if (!vd[i] && (Lm[i] < th || (Lm[i] < 0.42 && d[4 * i + 2] > d[4 * i] * 1.18 && d[4 * i + 2] > d[4 * i + 1] * 1.05))) { vd[i] = 1; dep[i] = dd; q[qt++] = i; } };
    for (let x = 0; x < S; x++) { push(x, 0.14, 0); push((S - 1) * S + x, 0.14, 0); }
    for (let y = 0; y < S; y++) { push(y * S, 0.14, 0); push(y * S + S - 1, 0.14, 0); }
    while (qh < qt) { const i = q[qh++], x = i % S, y = (i / S) | 0; if (x > 0) push(i - 1, 0.14, 0); if (x < S - 1) push(i + 1, 0.14, 0); if (y > 0) push(i - S, 0.14, 0); if (y < S - 1) push(i + S, 0.14, 0); }
    const hasVoid = qt > n * 0.01;
    if (hasVoid) { // حلقة الظل/الهالة الزرقة حوالين دائرة الكاميرا
      const blu = (i) => d[4 * i + 2] > d[4 * i] * 1.05; const push2 = (j, nd) => { if (!vd[j] && (Lm[j] < 0.3 || (Lm[j] < 0.5 && blu(j)))) { vd[j] = 1; dep[j] = nd; q[qt++] = j; } };
      qh = 0; while (qh < qt) { const i = q[qh++], x = i % S, y = (i / S) | 0, nd = dep[i] + 1; if (nd > (blu(i) ? 30 : 14)) continue; if (x > 0) push2(i - 1, nd); if (x < S - 1) push2(i + 1, nd); if (y > 0) push2(i - S, nd); if (y < S - 1) push2(i + S, nd); } }
    let lev = new Float32Array(n); if (hasVoid) for (let i = 0; i < n; i++) lev[i] = vd[i];
    if (hasVoid) for (let it = 0; it < 6; it++) { const nx = new Float32Array(lev); for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) { const i = y * S + x; const m = Math.max(lev[i - 1], lev[i + 1], lev[i - S], lev[i + S]) - 0.18; if (m > nx[i]) nx[i] = m; } lev = nx; }
    // 1.5) flat-field: صور الموبايل من العدسة بيها vignette (النص أفتح والأطراف أغمق/أبرتق) — نصلحها
    //      بسطح من الدرجة الثانية نطابقه على أفتح نقاط كل مربّع (ونهمل المربّعات اللي العيّنة غاطيتها)
    const FF = glassy(d, Lm, lev, n) ? flatField(d, Lm, lev, S) : null;
    if (FF) for (let i = 0; i < n; i++) { const x = ((i % S) + 0.5) / S * 2 - 1, y = (((i / S) | 0) + 0.5) / S * 2 - 1, gn = FF(x, y); d[4 * i] = Math.min(255, d[4 * i] * gn[0]); d[4 * i + 1] = Math.min(255, d[4 * i + 1] * gn[1]); d[4 * i + 2] = Math.min(255, d[4 * i + 2] * gn[2]); Lm[i] = (0.299 * d[4 * i] + 0.587 * d[4 * i + 1] + 0.114 * d[4 * i + 2]) / 255; }
    // 2) لون الضوء الخلفي = متوسط ألمع 15% من النقاط (برّا السواد)
    const hist = new Uint32Array(256); let cnt = 0;
    for (let i = 0; i < n; i++) if (lev[i] < 0.05) { hist[Math.min(255, (Lm[i] * 255) | 0)]++; cnt++; }
    let th = 255, acc = 0; while (th > 0 && acc < cnt * 0.15) acc += hist[th--];
    let br = 0, bgc = 0, bb = 0, bn = 0;
    for (let i = 0; i < n; i++) if (lev[i] < 0.05 && Lm[i] * 255 >= th) { br += d[4 * i]; bgc += d[4 * i + 1]; bb += d[4 * i + 2]; bn++; }
    let bg = bn ? [br / bn / 255, bgc / bn / 255, bb / bn / 255].map((v) => Math.max(0.25, v)) : [0.92, 0.86, 0.74];
    // إذا «أفتح شي» وردي (عيّنة مصبوغة مالية الحقل، ماكو زجاج ظاهر) ما نعتبره ضوء — نفترض لمبة دافية
    if (bg[0] - bg[1] > 0.15 && bg[2] / bg[1] > 0.78) { const m = Math.min(1, Math.max(...bg) * 1.04); bg = [0.98 * m, 0.94 * m, 0.86 * m]; }
    // 3) خريطة السُمك: الكثافة (كم يحجب ضوء) + التشبّع (الصبغة) — بعدين تنعّم حتى تصير «أحجام»
    const h0 = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const r = Math.min(1.2, d[4 * i] / 255 / bg[0]), g = Math.min(1.2, d[4 * i + 1] / 255 / bg[1]), b = Math.min(1.2, d[4 * i + 2] / 255 / bg[2]);
      const dens = 1 - (0.299 * r + 0.587 * g + 0.114 * b), sat = Math.max(r, g, b) - Math.min(r, g, b);
      h0[i] = Math.max(0, Math.min(1, (dens - 0.05) * 1.3 + sat * 0.45)) * (1 - lev[i]);
    }
    const norm = (a, pct) => { const s = Float32Array.from(a).sort(); const v = s[Math.min(n - 1, (n * pct) | 0)]; if (v > 0.04) for (let i = 0; i < n; i++) a[i] = Math.min(1, a[i] / v); return a; };
    norm(h0, 0.98);
    const hL = boxBlur(boxBlur(h0, S, 6), S, 6), hS = boxBlur(h0, S, 1), h = new Float32Array(n);
    for (let i = 0; i < n; i++) h[i] = 0.85 * hL[i] + 0.15 * hS[i];
    norm(h, 0.99);
    // 4) الهدف = أكثف تجمّع قريب من النص (هنا يأشّر الأستاذ) — وأفضل فوكس = متوسط السُمك حوله
    const hb = boxBlur(boxBlur(h, S, 14), S, 14); let bi = (S * S / 2 + S / 2) | 0, bv = -1;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const dx = x / S - 0.5, dy = y / S - 0.5, i = y * S + x, w = hb[i] * (1 - 1.3 * (dx * dx + dy * dy)); if (w > bv) { bv = w; bi = i; } }
    const tx = ((bi % S) + 0.5) / S, ty = (((bi / S) | 0) + 0.5) / S;
    let sw = 0, sz = 0; const R0 = S * 0.28;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { if ((x - tx * S) ** 2 + (y - ty * S) ** 2 > R0 * R0) continue; const i = y * S + x, w = h[i] * h[i] + 0.002; sw += w; sz += w * h[i]; }
    const best = (sz / sw) * THICK;
    const dc = cvs(S, S), dg = dc.getContext("2d"), di = dg.createImageData(S, S);
    for (let i = 0; i < n; i++) { di.data[4 * i] = Math.round(h[i] * 255); di.data[4 * i + 1] = Math.round(lev[i] * 255); di.data[4 * i + 3] = 255; }
    dg.putImageData(di, 0, 0);
    // 5) الصورة الكبيرة (1024، حتى نسوي mipmaps): نعبّي السواد بلون الضوء حتى التضبيب ما يجر ظل
    const N = 1024, big = cvs(N, N), g2 = big.getContext("2d", { willReadFrequently: true });
    g2.imageSmoothingQuality = "high"; g2.drawImage(im, 0, 0, N, N);
    if (hasVoid || FF) {
      const B = g2.getImageData(0, 0, N, N), bd = B.data, f = S / N, b0 = bg[0] * 255, b1 = bg[1] * 255, b2 = bg[2] * 255;
      for (let y = 0; y < N; y++) { const sy = Math.min(S - 1, y * f); const y0 = sy | 0, y1 = Math.min(S - 1, y0 + 1), ty = sy - y0, yy = (y + 0.5) / N * 2 - 1;
        for (let x = 0; x < N; x++) { const k = 4 * (y * N + x);
          if (FF) { const gn = FF((x + 0.5) / N * 2 - 1, yy); bd[k] *= gn[0]; bd[k + 1] *= gn[1]; bd[k + 2] *= gn[2]; }
          if (!hasVoid) continue;
          const sx = Math.min(S - 1, x * f), x0 = sx | 0, x1 = Math.min(S - 1, x0 + 1), tx = sx - x0;
          const w = (lev[y0 * S + x0] * (1 - tx) + lev[y0 * S + x1] * tx) * (1 - ty) + (lev[y1 * S + x0] * (1 - tx) + lev[y1 * S + x1] * tx) * ty;
          if (w <= 0.003) continue; bd[k] += (b0 - bd[k]) * w; bd[k + 1] += (b1 - bd[k + 1]) * w; bd[k + 2] += (b2 - bd[k + 2]) * w; } }
      g2.putImageData(B, 0, 0);
    }
    return { big, dc, bg, best, src, tgt: { px: tx - 0.5, py: 0.5 - ty } };
  });
  PREP.set(src, pr); pr.catch(() => PREP.delete(src));
  while (PREP.size > 3) PREP.delete(PREP.keys().next().value);
  return pr;
}
// سطح إضاءة ناعم (a + bx + cy + dx² + exy + fy²) لكل لون — مطابق بالمربعات الساطعة (IRLS يهمل المربّعات الغامقة = عيّنة)
// هل أفتح نقاط الصورة زجاج (أبيض/أصفر/برتقالي من اللمبة) لو عيّنة وردية مالية الحقل؟
function glassy(d, Lm, lev, n) {
  const ids = []; for (let i = 0; i < n; i += 3) if (lev[i] < 0.05) ids.push(i);
  ids.sort((a, b) => Lm[b] - Lm[a]); const top = ids.slice(0, Math.max(1, (ids.length * 0.1) | 0));
  let r = 0, g = 0, b = 0; top.forEach((i) => { r += d[4 * i]; g += d[4 * i + 1]; b += d[4 * i + 2]; });
  return !((r - g) / top.length / 255 > 0.15 && b / Math.max(1, g) > 0.78);
}
function flatField(d, Lm, lev, S) {
  const GB = 16, bs = S / GB, P = [];
  for (let by = 0; by < GB; by++) for (let bx = 0; bx < GB; bx++) {
    const ids = []; for (let y = by * bs; y < (by + 1) * bs; y++) for (let x = bx * bs; x < (bx + 1) * bs; x++) { const i = y * S + x; if (lev[i] < 0.3) ids.push(i); }
    if (ids.length < bs * bs * 0.4) continue;
    ids.sort((a, b) => Lm[b] - Lm[a]); const top = ids.slice(0, Math.max(1, (ids.length * 0.15) | 0));
    let r = 0, g = 0, b = 0; top.forEach((i) => { r += d[4 * i]; g += d[4 * i + 1]; b += d[4 * i + 2]; });
    r /= top.length * 255; g /= top.length * 255; b /= top.length * 255;
    P.push({ x: (bx + 0.5) / GB * 2 - 1, y: (by + 0.5) / GB * 2 - 1, v: [r, g, b, 0.299 * r + 0.587 * g + 0.114 * b], w: 1 });
  }
  if (P.length < 24) return null;
  const basis = (x, y) => [1, x, y, x * x, x * y, y * y];
  const fit = (ch) => { // normal equations 6x6
    const A = Array.from({ length: 6 }, () => new Float64Array(6)), bv = new Float64Array(6);
    P.forEach((p) => { const f = basis(p.x, p.y); for (let i = 0; i < 6; i++) { bv[i] += p.w * f[i] * p.v[ch]; for (let j = 0; j < 6; j++) A[i][j] += p.w * f[i] * f[j]; } });
    for (let i = 0; i < 6; i++) A[i][i] += 1e-6;
    for (let c = 0; c < 6; c++) { let m = c; for (let r = c + 1; r < 6; r++) if (Math.abs(A[r][c]) > Math.abs(A[m][c])) m = r; [A[c], A[m]] = [A[m], A[c]]; [bv[c], bv[m]] = [bv[m], bv[c]];
      for (let r = c + 1; r < 6; r++) { const k = A[r][c] / A[c][c]; for (let j = c; j < 6; j++) A[r][j] -= k * A[c][j]; bv[r] -= k * bv[c]; } }
    const co = new Float64Array(6); for (let i = 5; i >= 0; i--) { let t = bv[i]; for (let j = i + 1; j < 6; j++) t -= A[i][j] * co[j]; co[i] = t / A[i][i]; }
    return co;
  };
  const ev = (co, x, y) => { const f = basis(x, y); let t = 0; for (let i = 0; i < 6; i++) t += co[i] * f[i]; return t; };
  let cL = fit(3);
  for (let it = 0; it < 4; it++) { P.forEach((p) => (p.w = p.v[3] >= ev(cL, p.x, p.y) * 0.9 ? 1 : 0.04)); cL = fit(3); }
  if (P.filter((p) => p.w === 1).length < 16) return null;
  const C = [fit(0), fit(1), fit(2)];
  const good = P.filter((p) => p.w === 1), tgt = [0, 1, 2].map((c) => { const v = good.map((p) => ev(C[c], p.x, p.y)).sort((a, b) => a - b); return v[Math.floor(v.length * 0.9)]; });
  // إذا الإضاءة أصلاً متساوية (فرق < 6%) ما نلعب بيها
  const lv = good.map((p) => ev(cL, p.x, p.y)); if (Math.min(...lv) / Math.max(...lv) > 0.94) return null;
  return (x, y) => [0, 1, 2].map((c) => Math.max(0.85, Math.min(2.2, tgt[c] / Math.max(0.12, ev(C[c], Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)))))));
}
function boxBlur(a, S, r) {
  const n = S * S, t = new Float32Array(n), o = new Float32Array(n), w = 2 * r + 1;
  for (let y = 0; y < S; y++) { let s = 0; for (let x = -r; x <= r; x++) s += a[y * S + Math.min(S - 1, Math.max(0, x))]; for (let x = 0; x < S; x++) { t[y * S + x] = s / w; s += a[y * S + Math.min(S - 1, x + r + 1)] - a[y * S + Math.max(0, x - r)]; } }
  for (let x = 0; x < S; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[Math.min(S - 1, Math.max(0, y)) * S + x]; for (let y = 0; y < S; y++) { o[y * S + x] = s / w; s += t[Math.min(S - 1, y + r + 1) * S + x] - t[Math.max(0, y - r) * S + x]; } }
  return o;
}

const mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// لون اللمبة: الهالوجين الواطي برتقالي، العالي أبيض دافي
const lamp = (l) => { const t = ss(0.05, 0.95, l); return [1, mix(0.5, 0.94, t), mix(0.17, 0.84, t)]; };

// يركّب المايكروسكوب بالعنصر host (مربّع). يرجّع null إذا WebGL مو متوفر (نرجع للنسخة البسيطة)
export async function mountScope(host, src, init = {}) {
  const g = initGL(); if (!g) return null;
  const P = await prepare(src);
  if (!host.isConnected || G !== g) return null;
  const { gl, u, cv } = g;
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, g.tImg); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, P.big); gl.generateMipmap(gl.TEXTURE_2D);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, g.tDep); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, P.dc);
  host.appendChild(cv);
  const st = { f: P.best, l: 0.62, a: 0.75, o: 0, px: 0, py: 0, sw: 0, ex: 0, ey: 0, ...init };
  let W = 0, css = 0, raf = 0, alive = true, vx = 0, vy = 0, anim = null;
  const size = () => { css = host.clientWidth || 300; const w = Math.max(64, Math.round(css * Math.min(2, window.devicePixelRatio || 1))); if (w !== W) { W = w; cv.width = cv.height = W; } };
  const lim = () => 0.5 - 0.5 / OBJ.zoom[st.o] + 0.22;
  const clampPan = () => { const m = lim(); st.px = Math.max(-m, Math.min(m, st.px)); st.py = Math.max(-m, Math.min(m, st.py)); };
  const draw = () => {
    if (OWNER !== api || gl.isContextLost()) return;
    gl.viewport(0, 0, W, W);
    const o = st.o, K = OBJ.k[o] * W, lp = lamp(st.l), E = (0.05 + 2.0 * Math.pow(st.l, 1.6)) * OBJ.loss[o] * (0.4 + 0.6 * st.a);
    gl.uniform1f(u.uW, W); gl.uniform1f(u.uZoom, OBJ.zoom[o]); gl.uniform1f(u.uFocus, st.f); gl.uniform1f(u.uK, K * mix(0.6, 1, st.a));
    gl.uniform1f(u.uExp, E); gl.uniform1f(u.uIris, st.a); gl.uniform1f(u.uSw, st.sw); gl.uniform1f(u.uThick, THICK); gl.uniform1f(u.uDustZ, P.best + 0.34);
    gl.uniform2f(u.uPan, st.px, st.py); gl.uniform2f(u.uEye, st.ex, st.ey); gl.uniform3f(u.uLamp, lp[0], lp[1], lp[2]); gl.uniform3f(u.uBg, P.bg[0], P.bg[1], P.bg[2]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const frame = (t) => {
    raf = 0; if (!alive) return;
    let more = false;
    if (anim) { const k = Math.min(1, (t - anim.t0) / anim.d); anim.step(k); if (k >= 1) { const a = anim; anim = null; a.done && a.done(); } else more = true; }
    if (Math.abs(vx) + Math.abs(vy) > 0.00002) { st.px += vx; st.py += vy; vx *= 0.9; vy *= 0.9; clampPan(); more = true; }
    draw(); if (more) req();
  };
  const req = () => { if (!raf && alive) raf = requestAnimationFrame(frame); };
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => { size(); req(); }) : null; if (ro) ro.observe(host);
  const api = {
    st, best: P.best, bg: P.bg, tgt: P.tgt,
    set(p) { Object.assign(st, p); if ("f" in p) st.f = Math.max(F_MIN, Math.min(F_MAX, st.f)); clampPan(); req(); },
    // سحب الصورة بالـ px (حركة الصورة نفسها)
    pan(dx, dy) { const k = 1 / (css * OBJ.zoom[st.o]); st.px -= dx * k; st.py += dy * k; vx = vy = 0; clampPan(); req(); },
    fling(dx, dy) { const k = 1 / (css * OBJ.zoom[st.o]); vx = -dx * k; vy = dy * k; req(); },
    // تبديل العدسة: الدائرة تعتم وتتضبب لحظة (البرج يدور) وبعدين ينضبط التكبير
    objective(o, done) {
      if (o === st.o || anim) return;
      const t0 = performance.now(); let swapped = false;
      anim = { t0, d: 460, step: (k) => { st.sw = Math.sin(Math.PI * k); if (!swapped && k >= 0.5) { swapped = true; const up = o > st.o; st.o = o; clampPan(); if (up) st.f += (Math.random() - 0.5) * 0.05; } }, done: () => { st.sw = 0; done && done(); } };
      req();
    },
    blurPx() { return Math.abs(st.f - P.best) * OBJ.k[st.o] * mix(0.6, 1, st.a) * (css || 300); },
    sharp() { return api.blurPx() < 0.9; },
    redraw: req,
    dispose() { alive = false; if (raf) cancelAnimationFrame(raf); if (ro) ro.disconnect(); if (OWNER === api) OWNER = null; }
  };
  OWNER = api; size(); req();
  return api;
}

export const prefetch = (src) => { if (supported()) prepare(src).catch(() => {}); };
export function destroyScope() { if (!G) return; try { const x = G.gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); } catch {} G.cv.remove(); G = null; OWNER = null; PREP.clear(); }
