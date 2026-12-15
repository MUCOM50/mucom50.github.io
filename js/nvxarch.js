// 🗄️ «NORVIXO» — قاعة الأرشيف 3D (WebGL1، بلا مكتبات ولا صور ولا شبكة): قاعة مظلمة، رفوف أرشيف تختفي بالظلمة،
//   ضوء واحد معلّق فوك خزانة فهرس خشب، وغبار يطفو بالضو. كل قسم درج: اسم القسم بالعربي كبير والاسم الأرشيفي صغير،
//   دوسته تسحب الدرج وتفتح القسم. وعلى الطاولة ظرف «اللحظة الأولى» بخيط أحمر (الأحمر الوحيد بالمشهد).
//   • بدون WebGL: نفس الخزانة بأزرار (صورة ثابتة) — كل شي يشتغل.
//   • الرسم بس وهي مفتوحة (30 إطار/ث)، ويوكف لمن تطلع أو يتسكّر التلفون. «تقليل الحركة» = بلا تمايل ولا دفعة كاميرا.
//   • صفر قراءات من السيرفر. الصوت (nvxfx.js) بس بعد ما الطالب يوافق.
import * as FX from "./nvxfx.js";
import { TERMS } from "./nvxdata.js";

const AR = { feed: "التبليغات", lectures: "المحاضرات", qbank: "بنك الأسئلة", study: "الزون", info: "دراستي", tickets: "طلباتي", music: "الأصوات", hx: "Hx50", admin: "الإدارة" };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const calm = () => FX.calm();
const HINT = "mucom50.nvx.hint";
let S = null;   // الحالة وهي مفتوحة

/* ---------- 🧮 رياضيات صغيرة ---------- */
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function persp(fy, asp, n, f) { const t = 1 / Math.tan(fy / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]; }
function look(e, c, up = [0, 1, 0]) { const z = norm(sub3(e, c)), x = norm(cross(up, z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]; }
function mul(a, b) { const o = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
function proj(M, p, w, h) { const x = M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], y = M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13], ww = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]; if (ww <= 0.01) return null; return [(x / ww * 0.5 + 0.5) * w, (1 - (y / ww * 0.5 + 0.5)) * h, ww]; }
let SEED = 7; const rnd = () => ((SEED = (SEED * 16807) % 2147483647) / 2147483647);

/* ---------- 🏗️ المشهد ---------- */
// رأس: x y z · nx ny nz · r g b · مادة (0 جدار/أرض، 1 خشب، 2 ورق/كرتون، 3 نحاس، 4 خيط أحمر، 5 يضوي)
function geo() {
  const A = [];
  const v = (p, n, c, m) => A.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], m);
  const quad = (a, b, c, d, n, col, m) => { v(a, n, col, m); v(b, n, col, m); v(c, n, col, m); v(a, n, col, m); v(c, n, col, m); v(d, n, col, m); };
  const box = (x0, y0, z0, x1, y1, z1, col, m = 0, f = "nsewtb") => {
    if (f.includes("s")) quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], col, m);
    if (f.includes("n")) quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], col, m);
    if (f.includes("e")) quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], col, m);
    if (f.includes("w")) quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], col, m);
    if (f.includes("t")) quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], col, m);
    if (f.includes("b")) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], col, m);
  };
  return { A, box, quad };
}
const WOOD = [0.2, 0.13, 0.08], WOOD2 = [0.14, 0.09, 0.055], PAPER = [0.74, 0.72, 0.67], BRASS = [0.62, 0.46, 0.2], RED = [0.72, 0.05, 0.07];
// رف أرشيف (وحدة): قوائم، ألواح، وصناديق متفاوتة — side: +1 وجهه لـ +x، -1 لـ -x، 0 من الجهتين
function shelfUnit(G, x, z0, z1, side, few) {
  const d = 0.55, xb = side >= 0 ? x : x - d, xf = xb + d, H = 4.4, cols = [[0.11, 0.11, 0.115], [0.09, 0.09, 0.095]];
  for (const z of [z0, z1]) G.box(xb, 0, z - 0.03, xf, H, z + 0.03, cols[0], 0);
  const lv = [0.12, 0.86, 1.6, 2.34, 3.08, 3.82];
  for (const y of lv) G.box(xb, y - 0.025, z0, xf, y, z1, cols[1], 0, "nsewt");
  for (const y of lv.slice(0, -1)) {
    let z = z0 + 0.05;
    while (z < z1 - 0.3) {
      const w = 0.2 + rnd() * 0.22, h = 0.26 + rnd() * 0.12, gap = rnd() < 0.12 ? 0.25 + rnd() * 0.3 : 0.015;
      if (z + w > z1 - 0.05) break;
      if (!(few && rnd() < 0.45)) {
        const k = rnd(), c = k < 0.62 ? [0.5 + rnd() * 0.2, 0.49 + rnd() * 0.18, 0.46 + rnd() * 0.15] : k < 0.9 ? [0.16 + rnd() * 0.08, 0.15 + rnd() * 0.07, 0.15 + rnd() * 0.06] : [0.32, 0.28, 0.22];
        const bd = 0.36 + rnd() * 0.1, b0 = side >= 0 ? xf - bd - 0.02 : xb + 0.02;
        G.box(b0, y, z, b0 + bd, y + h, z + w, c, 2, side >= 0 ? "estn" : "wstn");
        if (side === 0) { const b1 = xb + 0.02; G.box(b1, y, z, b1 + bd * 0.9, y + h * 0.95, z + w, c, 2, "wstn"); }
      }
      z += w + gap;
    }
  }
}
function buildRoom(q) {
  SEED = 11; const G = geo();
  G.quad([-7, 0, 6], [7, 0, 6], [7, 0, -18], [-7, 0, -18], [0, 1, 0], [0.085, 0.085, 0.09], 0);   // الأرض
  G.quad([-7, 0, -18], [7, 0, -18], [7, 6.5, -18], [-7, 6.5, -18], [0, 0, 1], [0.05, 0.05, 0.055], 0);
  G.quad([-7, 0, 6], [-7, 0, -18], [-7, 6.5, -18], [-7, 6.5, 6], [1, 0, 0], [0.05, 0.05, 0.055], 0);
  G.quad([7, 0, -18], [7, 0, 6], [7, 6.5, 6], [7, 6.5, -18], [-1, 0, 0], [0.05, 0.05, 0.055], 0);
  G.quad([-7, 6.5, -18], [7, 6.5, -18], [7, 6.5, 6], [-7, 6.5, 6], [0, -1, 0], [0.03, 0.03, 0.03], 0);
  // رفوف على الجانبين، ورفوف بالنص بالعمق تختفي بالظلمة
  for (let z = 3; z > -16; z -= 2) { shelfUnit(G, -6.6, z - 1.95, z, 1, false); shelfUnit(G, 6.6, z - 1.95, z, -1, false); }
  if (q.tier > 0) for (let z = -4; z > -16; z -= 2) { shelfUnit(G, -2.9, z - 1.95, z, 0, true); shelfUnit(G, 2.35, z - 1.95, z, 0, true); }
  // خزانة الفهرس: جسم خشب، قاعدة، وغطاء
  G.box(-0.78, 0, -1.18, 0.78, 0.1, -0.5, WOOD2, 1);
  G.box(-0.72, 0.1, -1.15, 0.72, 2.08, -0.55, WOOD, 1);
  G.box(-0.77, 2.08, -1.2, 0.77, 2.13, -0.5, WOOD2, 1);
  // طاولة واطية قدّام الخزانة (ما تغطي الأدراج) وعليها ظرف اللحظة بخيط أحمر، وأوراق
  G.box(-0.62, 0.42, 0.38, 0.62, 0.46, 1.02, WOOD2, 1);
  for (const [x, z] of [[-0.58, 0.42], [0.53, 0.42], [-0.58, 0.93], [0.53, 0.93]]) G.box(x, 0, z, x + 0.05, 0.42, z + 0.05, WOOD2, 1);
  G.box(-0.2, 0.46, 0.55, 0.16, 0.467, 0.82, [0.8, 0.77, 0.7], 2);
  G.box(-0.2, 0.467, 0.68, 0.16, 0.471, 0.692, RED, 4); G.box(-0.026, 0.467, 0.55, -0.014, 0.471, 0.82, RED, 4);
  G.box(0.22, 0.46, 0.5, 0.5, 0.464, 0.9, [0.66, 0.64, 0.6], 2); G.box(0.26, 0.464, 0.54, 0.54, 0.467, 0.94, [0.72, 0.7, 0.66], 2);
  // المصباح المعلّق: سلك، غطاء، ومصباح
  G.box(-0.008, 3.98, -0.27, 0.008, 6.5, -0.25, [0.05, 0.05, 0.05], 0);
  const lamp = (y0, y1, r0, r1, col, m, inward) => { const N = 18; for (let i = 0; i < N; i++) { const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2, c0 = [Math.cos(a0), Math.sin(a0)], c1 = [Math.cos(a1), Math.sin(a1)], s = inward ? -1 : 1;
    const p = (c, r, y) => [c[0] * r, y, -0.26 + c[1] * r]; G.quad(p(c0, r0, y0), p(c1, r0, y0), p(c1, r1, y1), p(c0, r1, y1), [s * (c0[0] + c1[0]) / 2, 0.4, s * (c0[1] + c1[1]) / 2], col, m); } };
  lamp(3.72, 3.98, 0.3, 0.07, [0.07, 0.07, 0.075], 3, false); lamp(3.72, 3.98, 0.295, 0.065, [0.62, 0.56, 0.46], 5, true);
  G.box(-0.045, 3.74, -0.305, 0.045, 3.81, -0.215, [1.0, 0.95, 0.85], 5);
  return new Float32Array(G.A);
}
// الأدراج: 2 عمود × 5 صفوف (يمين لليسار، فوك لجوّا). كل درج: واجهة، بطاقة بيضة، مقبض نحاس، وجسم يبين لمن ينسحب
const DW = 0.62, DH = 0.34, GAP = 0.04;
const slot = (i) => { const col = i % 2, row = Math.floor(i / 2); return { x0: col === 0 ? GAP / 2 : -GAP / 2 - DW, y0: 2.08 - GAP - (row + 1) * DH - row * GAP }; };
function buildDrawer(i, blank) {
  const G = geo(), { x0, y0 } = slot(i), x1 = x0 + DW, y1 = y0 + DH, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  G.box(x0 + 0.03, y0 + 0.03, -1.08, x1 - 0.03, y1 - 0.04, -0.56, [0.16, 0.1, 0.06], 1, "ewbt");   // الجسم
  G.box(x0, y0, -0.56, x1, y1, -0.525, [0.23, 0.15, 0.09], 1);   // الواجهة
  if (!blank) {
    G.box(cx - 0.215, cy - 0.065, -0.525, cx + 0.215, cy + 0.095, -0.5215, BRASS, 3, "s");   // إطار نحاس (حافة رفيعة حول البطاقة)
    G.box(cx - 0.205, cy - 0.055, -0.525, cx + 0.205, cy + 0.085, -0.52, [0.86, 0.84, 0.78], 2, "s");   // البطاقة (الاسم فوكها)
  }
  G.box(cx - 0.08, cy - 0.135, -0.525, cx + 0.08, cy - 0.1, -0.49, BRASS, 3);   // المقبض
  return { buf: new Float32Array(G.A), c: [cx, cy + 0.015, -0.52], hw: 0.205, hh: 0.07 };
}
// تجويف أسود ورا كل درج (يبين لمن ينسحب)
function buildRecess(n) { const G = geo(); for (let i = 0; i < n; i++) { const { x0, y0 } = slot(i); G.quad([x0, y0, -0.549], [x0 + DW, y0, -0.549], [x0 + DW, y0 + DH, -0.549], [x0, y0 + DH, -0.549], [0, 0, 1], [0.015, 0.012, 0.01], 0); } return new Float32Array(G.A); }
// مخروط الضو (حجمي): رأس عند المصباح
const LP = [0, 3.72, -0.26], LT = [0, 0.9, -0.15], LD = norm(sub3(LT, LP)), CONE = [Math.cos(0.32), Math.cos(0.52)];
function buildCone() {
  const N = 28, L = 4.1, R = L * Math.tan(0.48), A = [], up = Math.abs(LD[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], ux = norm(cross(LD, up)), uy = cross(ux, LD);
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
    const rim = (a) => { const d = [ux[0] * Math.cos(a) + uy[0] * Math.sin(a), ux[1] * Math.cos(a) + uy[1] * Math.sin(a), ux[2] * Math.cos(a) + uy[2] * Math.sin(a)]; return [[LP[0] + LD[0] * L + d[0] * R, LP[1] + LD[1] * L + d[1] * R, LP[2] + LD[2] * L + d[2] * R], d]; };
    const [p0, n0] = rim(a0), [p1, n1] = rim(a1);
    A.push(...LP, ...n0, 0, ...p0, ...n0, 1, ...p1, ...n1, 1);
  }
  return new Float32Array(A);
}
function buildDust(n) { const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const r = Math.sqrt(rnd()) * 1.7, t = rnd() * Math.PI * 2; a[i * 4] = Math.cos(t) * r; a[i * 4 + 1] = rnd() * 3; a[i * 4 + 2] = -0.2 + Math.sin(t) * r * 0.9; a[i * 4 + 3] = rnd(); } return a; }

/* ---------- 🎨 الشيدرز ---------- */
const HP = "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n";
const VS = `attribute vec3 aP;attribute vec3 aN;attribute vec4 aC;uniform mat4 uVP;uniform vec3 uOff;varying vec3 vP;varying vec3 vN;varying vec4 vC;
void main(){vec3 p=aP+uOff;vP=p;vN=aN;vC=aC;gl_Position=uVP*vec4(p,1.0);}`;
const FS = HP + `varying vec3 vP;varying vec3 vN;varying vec4 vC;uniform vec3 uEye;uniform vec3 uLP;uniform vec3 uLD;uniform vec2 uCone;uniform float uFog;
float h3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
 float a=mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y);
 float b=mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y);return mix(a,b,f.z);}
void main(){vec3 N=normalize(vN);float m=vC.a;vec3 al=vC.rgb;
 if(m>4.5){gl_FragColor=vec4(al,1.0);return;}
 if(m<0.5){al*=0.78+0.44*(n3(vP*2.3)*0.6+n3(vP*9.0)*0.4);}
 else if(m<1.5){float g=n3(vec3(vP.x*2.0,vP.y*46.0+sin(vP.x*7.0)*2.0,vP.z*2.0));al*=0.8+0.38*g;}
 else if(m<2.5){al*=0.9+0.14*n3(vP*31.0);}
 vec3 L=uLP-vP;float d=length(L);L/=d;float sp=smoothstep(uCone.y,uCone.x,dot(-L,uLD));float at=1.0/(1.0+0.05*d*d);
 float nl=max(dot(N,L),0.0);vec3 lc=vec3(1.0,0.9,0.74)*3.1;
 vec3 F=normalize(vec3(0.15,0.35,1.0));float fl=max(dot(N,F),0.0)*0.16+0.035;
 vec3 c=al*(lc*sp*at*nl+vec3(0.62,0.66,0.74)*fl);
 if(m>2.5&&m<3.5){vec3 V=normalize(uEye-vP);vec3 H=normalize(L+V);c+=lc*sp*at*pow(max(dot(N,H),0.0),36.0)*0.8+al*0.05;}
 if(m>3.5&&m<4.5){c+=al*0.12;}
 float fd=length(uEye-vP);c*=exp(-uFog*uFog*fd*fd);
 c=c/(1.0+c*0.85);c=pow(c,vec3(0.86));
 gl_FragColor=vec4(c,1.0);}`;
const CVS = `attribute vec3 aP;attribute vec3 aN;attribute float aU;uniform mat4 uVP;uniform vec3 uEye;varying float vU;varying float vF;
void main(){vU=aU;vec3 V=normalize(uEye-aP);vF=abs(dot(normalize(aN),V));gl_Position=uVP*vec4(aP,1.0);}`;
const CFS = HP + `varying float vU;varying float vF;uniform float uK;void main(){float a=smoothstep(0.0,0.1,vU)*(1.0-vU*0.8)*pow(vF,1.6)*uK;gl_FragColor=vec4(vec3(1.0,0.93,0.8)*a,1.0);}`;
const DVS = `attribute vec4 aS;uniform mat4 uVP;uniform float uT;uniform vec3 uLP;uniform vec3 uLD;uniform vec2 uCone;uniform float uPx;varying float vA;
void main(){vec3 p=aS.xyz;float s=aS.w;p.x+=sin(uT*0.07+s*6.28)*0.22;p.z+=cos(uT*0.05+s*4.0)*0.22;p.y=mod(p.y+uT*0.018*(0.4+s),3.0)+0.1;
 float sp=smoothstep(uCone.y,uCone.x,dot(normalize(p-uLP),uLD));vec4 cp=uVP*vec4(p,1.0);gl_Position=cp;
 gl_PointSize=uPx*(1.4+2.2*fract(s*7.0))*2.4/max(cp.w,0.6);vA=sp*(0.3+0.7*fract(s*13.0))*(0.6+0.4*sin(uT*0.8+s*30.0));}`;
const DFS = HP + `varying float vA;void main(){vec2 d=gl_PointCoord-0.5;float r=dot(d,d)*4.0;float a=vA*(1.0-r);if(a<=0.0)discard;gl_FragColor=vec4(vec3(1.0,0.96,0.88)*a*0.5,1.0);}`;
function prog(gl, vs, fs, attrs) {
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) || "shader"); return o; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
  const U = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(p, i); U[u.name] = gl.getUniformLocation(p, u.name); }
  return { p, U };
}
function quality() {
  const c = navigator.hardwareConcurrency || 4, m = navigator.deviceMemory || 4;
  return { tier: c <= 4 || m <= 3 ? 0 : 1, dpr: Math.min(window.devicePixelRatio || 1, c <= 4 || m <= 3 ? 1.25 : 1.75), dust: c <= 4 ? 220 : 420 };
}

/* ---------- 🚪 فتح وسد ---------- */
export function isOpen() { return !!S; }
/** opts: { staff, hx, moment, openMoment } */
export async function open(opts = {}) {
  if (S) return;
  const items = Object.keys(AR).filter((k) => (k !== "hx" || opts.hx) && (k !== "admin" || opts.staff)).map((k) => ({ k, ar: AR[k], t: TERMS[k] || ["", ""] }));
  items.push({ k: "moments", ar: "اللحظات الأولى", t: ["الأرشيف", "FIRST MOMENTS"], red: true });
  const root = document.createElement("div"); root.className = "nva"; root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "قاعة الأرشيف — NORVIXO");
  root.innerHTML = `<canvas class="nva-cv" aria-hidden="true"></canvas><div class="nva-vig" aria-hidden="true"></div>
    <div class="nva-top"><p dir="ltr">NORVIXO · THE ARCHIVE</p><b>قاعة الأرشيف</b></div>
    <button type="button" class="nva-snd" data-a="snd" aria-label="صوت الأرشيف" title="صوت الأرشيف"></button>
    <div class="nva-lbls">${items.map((it, i) => `<button type="button" class="nva-d${it.red ? " red" : ""}" data-k="${it.k}" data-i="${i}" aria-label="${esc(it.ar)} — ${esc(it.t[0])}"><b>${esc(it.ar)}</b><small dir="ltr">${esc(it.t[1])}</small></button>`).join("")}</div>
    <button type="button" class="nva-env" data-a="moment" aria-label="اللحظة الأولى لليوم"><span dir="ltr">FRAGMENT · TODAY</span><b>اللحظة الأولى</b></button>
    <p class="nva-hint" hidden>اسحب حتى تتلفّت، ودوس على أي درج حتى تفتح قسمه</p>
    <div class="nva-dock"><button type="button" class="nva-out" data-a="exit">رجوع للمنصة</button></div>
    <div class="nva-ask" hidden><p>تشغّل صوت الأرشيف؟ (موسيقى هادئة وصوت الأدراج — الدراسة تبقى صامتة)</p><div><button type="button" data-snd="1">شغّل</button><button type="button" data-snd="0">لا</button></div></div>`;
  document.body.appendChild(root); document.body.classList.add("nva-on");
  S = { root, items, opts, raf: 0, gl: null, flat: false, t0: performance.now(), yaw: 0, pitch: 0.12, zoom: 1, pull: new Array(items.length).fill(0), busy: false, drag: null, last: 0 };
  root.addEventListener("click", onClick);
  S.onKey = (e) => { if (e.key === "Escape" && !document.querySelector("#sheet-root.open")) close(); };
  document.addEventListener("keydown", S.onKey);
  S.onVis = () => { if (!S) return; if (document.hidden) { cancelAnimationFrame(S.raf); S.raf = 0; } else loop(); };
  document.addEventListener("visibilitychange", S.onVis);
  sndBtn();
  try { await scene(); } catch (e) { console.warn("[الأرشيف] صورة ثابتة:", e && e.message); flat(); }
  requestAnimationFrame(() => root.classList.add("in"));
  if (!FX.asked()) root.querySelector(".nva-ask").hidden = false; else if (FX.isOn()) FX.ambience(true);
  try { if (!localStorage.getItem(HINT)) { const h = root.querySelector(".nva-hint"); if (S.flat) h.textContent = "دوس على أي درج حتى تفتح قسمه"; h.hidden = false; localStorage.setItem(HINT, "1"); setTimeout(() => h.classList.add("gone"), 5200); } } catch {}
}
export function close(instant = false) {
  if (!S) return; const s = S; S = null;
  cancelAnimationFrame(s.raf); document.removeEventListener("keydown", s.onKey); document.removeEventListener("visibilitychange", s.onVis); window.removeEventListener("resize", s.onResize);
  FX.ambience(false);
  const fin = () => { try { const x = s.gl && s.gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); } catch {} s.root.remove(); document.body.classList.remove("nva-on"); };
  if (instant || calm()) fin(); else { s.root.classList.remove("in"); s.root.classList.add("out"); setTimeout(fin, 520); }
}
function sndBtn() { const b = S && S.root.querySelector(".nva-snd"); if (!b) return; const on = FX.isOn(); b.classList.toggle("on", on); b.innerHTML = on ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>` : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>`; }
function go(k) {
  const click = (sel) => { const e = document.querySelector(sel); if (e) { e.click(); return true; } return false; };
  const tab = (t) => click(`.tabs [data-tab="${t}"]`) || (window.__goTab && window.__goTab(t));
  switch (k) {
    case "feed": case "lectures": case "qbank": case "info": tab(k); break;
    case "tickets": window.__goTab && window.__goTab("tickets"); break;
    case "study": window.__enterZone ? window.__enterZone() : tab("study"); break;
    case "admin": click('.top-admin[data-tab="admin"]') || (window.__goTab && window.__goTab("admin")); break;
    case "hx": click("#t-hx"); break;
    case "music": click("#t-mu") || import("./ambient.js").then((m) => m.panel()).catch(() => {}); break;
  }
}
function onClick(e) {
  if (!S) return;
  const sn = e.target.closest("[data-snd]"); if (sn) { FX.set(sn.dataset.snd === "1"); S.root.querySelector(".nva-ask").hidden = true; sndBtn(); if (FX.isOn()) FX.ambience(true); return; }
  const a = e.target.closest("[data-a]");
  if (a) {
    if (a.dataset.a === "exit") return close();
    if (a.dataset.a === "snd") { FX.set(!FX.isOn()); S.root.querySelector(".nva-ask").hidden = true; sndBtn(); if (FX.isOn()) FX.ambience(true); return; }
    if (a.dataset.a === "moment") { FX.play("paper"); S.opts.openMoment && S.opts.openMoment(S.opts.moment && S.opts.moment.id); return; }
  }
  const d = e.target.closest("[data-k]"); if (!d || S.busy) return;
  const i = +d.dataset.i, k = d.dataset.k;
  if (k === "moments") { FX.play("drawer"); pullOut(i, () => import("./nvx.js").then((m) => { if (S) { S.busy = false; S.pull[i] = 0; } m.openIndex(); })); return; }
  FX.play("drawer");
  pullOut(i, () => { close(); setTimeout(() => go(k), 60); });
}
// الدرج ينسحب (نص ثانية) وبعدين الأمر
function pullOut(i, then) {
  S.busy = true; S.root.querySelectorAll(".nva-d").forEach((b) => b.classList.toggle("pulled", +b.dataset.i === i));
  if (calm() || S.flat) { setTimeout(then, calm() ? 0 : 260); return; }
  const t0 = performance.now(), s = S;
  const step = () => { if (S !== s) return; const k = Math.min(1, (performance.now() - t0) / 480); s.pull[i] = 1 - Math.pow(1 - k, 3); if (k < 1) requestAnimationFrame(step); else setTimeout(then, 120); };
  step(); loop();
}

/* ---------- 🖼️ بدون WebGL: صورة ثابتة بأزرار ---------- */
function flat() { if (!S) return; S.flat = true; S.root.classList.add("flat"); }

/* ---------- 🎥 الرسم ---------- */
async function scene() {
  const cv = S.root.querySelector(".nva-cv"), q = quality();
  const gl = cv.getContext("webgl", { antialias: true, alpha: false, depth: true, powerPreference: "default" });
  if (!gl) throw new Error("no-webgl");
  S.gl = gl; S.q = q;
  const P = prog(gl, VS, FS, ["aP", "aN", "aC"]), PC = prog(gl, CVS, CFS, ["aP", "aN", "aU"]), PD = prog(gl, DVS, DFS, ["aS"]);
  const up = (arr) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); return b; };
  const room = buildRoom(q), rec = buildRecess(10);
  S.r = { P, PC, PD, room: { b: up(room), n: room.length / 10 }, rec: { b: up(rec), n: rec.length / 10 } };
  S.dr = S.items.map((it, i) => { const d = buildDrawer(i, false); return { ...d, b: up(d.buf), n: d.buf.length / 10 }; });
  for (let i = S.items.length; i < 10; i++) { const d = buildDrawer(i, true); S.dr.push({ ...d, b: up(d.buf), n: d.buf.length / 10, blank: true }); S.pull.push(0); }
  const cone = buildCone(), dust = buildDust(q.dust);
  S.r.cone = { b: up(cone), n: cone.length / 7 }; S.r.dust = { b: up(dust), n: dust.length / 4 };
  S.onResize = () => size(); window.addEventListener("resize", S.onResize); size();
  // سحب = تلفّت (محدود، مثل كاميرا فلم)، إصبعين = تقريب
  const pts = new Map();
  cv.addEventListener("pointerdown", (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); try { cv.setPointerCapture(e.pointerId); } catch {} S.drag = { x: e.clientX, y: e.clientY, yaw: S.yaw, pitch: S.pitch, zoom: S.zoom, d0: pts.size === 2 ? dist2() : 0 }; });
  const dist2 = () => { const v = [...pts.values()]; return v.length < 2 ? 0 : Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]); };
  cv.addEventListener("pointermove", (e) => {
    if (!S || !S.drag || !pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size >= 2) { const d = dist2(); if (!S.drag.d0) { S.drag.d0 = d; S.drag.zoom = S.zoom; } else S.zoom = Math.max(0.62, Math.min(1.3, S.drag.zoom * (S.drag.d0 / Math.max(40, d)))); }
    else { S.yaw = Math.max(-0.55, Math.min(0.55, S.drag.yaw - (e.clientX - S.drag.x) * 0.004)); S.pitch = Math.max(0.0, Math.min(0.45, S.drag.pitch + (e.clientY - S.drag.y) * 0.003)); }
    loop();
  });
  const up2 = (e) => { pts.delete(e.pointerId); if (S && !pts.size) S.drag = null; };
  cv.addEventListener("pointerup", up2); cv.addEventListener("pointercancel", up2);
  cv.addEventListener("wheel", (e) => { e.preventDefault(); S.zoom = Math.max(0.62, Math.min(1.3, S.zoom * Math.exp(e.deltaY * 0.001))); loop(); }, { passive: false });
  loop();
}
function size() {
  if (!S || !S.gl) return; const cv = S.root.querySelector(".nva-cv"), r = S.root.getBoundingClientRect(), d = S.q.dpr;
  cv.width = Math.max(2, Math.round(r.width * d)); cv.height = Math.max(2, Math.round(r.height * d)); S.w = r.width; S.h = r.height;
  // المسافة: الخزانة (عرضها ~1.5م) تبين كلها بالعرض حتى بالتلفون العمودي
  const fy = 50 * Math.PI / 180, th = Math.tan(fy / 2) * (r.width / r.height); S.D = Math.max(3.4, 1.02 / th); S.fy = fy; loop();
}
function cam(now) {
  const t = (now - S.t0) / 1000, still = calm(), intro = still ? 1 : Math.min(1, t / 2.6), e = 1 - Math.pow(1 - intro, 3);
  const yaw = S.yaw + (still ? 0 : Math.sin(t * 0.13) * 0.025), pitch = S.pitch + (still ? 0 : Math.sin(t * 0.09) * 0.012);
  const D = S.D * S.zoom * (1.22 - 0.22 * e), T = [0, 1.12, -0.45];
  const eye = [T[0] + Math.sin(yaw) * Math.cos(pitch) * D, T[1] + Math.sin(pitch) * D, T[2] + Math.cos(yaw) * Math.cos(pitch) * D];
  return { eye, T, t };
}
function loop() { if (!S || S.raf || S.flat || document.hidden) return; S.raf = requestAnimationFrame(frame); }
function frame(now) {
  if (!S) return; S.raf = 0;
  if (now - S.last < 30) { loop(); return; } S.last = now;
  const gl = S.gl, R = S.r, { eye, T, t } = cam(now), w = S.w, h = S.h;
  const VP = mul(persp(S.fy, w / h, 0.1, 60), look(eye, T));
  gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
  // المشهد
  gl.useProgram(R.P.p); const U = R.P.U;
  gl.uniformMatrix4fv(U.uVP, false, VP); gl.uniform3fv(U.uEye, eye); gl.uniform3fv(U.uLP, LP); gl.uniform3fv(U.uLD, LD); gl.uniform2fv(U.uCone, CONE); gl.uniform1f(U.uFog, 0.085);
  const draw = (o, off) => { gl.uniform3fv(U.uOff, off); gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 40, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 40, 12); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 40, 24); gl.drawArrays(gl.TRIANGLES, 0, o.n); };
  gl.disable(gl.CULL_FACE);   // صناديق مفتوحة الوجوه: نرسم الوجهين
  draw(R.room, [0, 0, 0]); draw(R.rec, [0, 0, 0]);
  S.dr.forEach((d, i) => draw(d, [0, 0, (S.pull[i] || 0) * 0.42]));
  gl.disableVertexAttribArray(2);
  // الضو والغبار (إضافة)
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
  gl.useProgram(R.PC.p); gl.uniformMatrix4fv(R.PC.U.uVP, false, VP); gl.uniform3fv(R.PC.U.uEye, eye); gl.uniform1f(R.PC.U.uK, 0.07);
  gl.bindBuffer(gl.ARRAY_BUFFER, R.cone.b); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 12); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 28, 24); gl.drawArrays(gl.TRIANGLES, 0, R.cone.n);
  gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2);
  gl.useProgram(R.PD.p); const D = R.PD.U; gl.uniformMatrix4fv(D.uVP, false, VP); gl.uniform1f(D.uT, t); gl.uniform3fv(D.uLP, LP); gl.uniform3fv(D.uLD, LD); gl.uniform2fv(D.uCone, CONE); gl.uniform1f(D.uPx, S.q.dpr);
  gl.bindBuffer(gl.ARRAY_BUFFER, R.dust.b); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0); gl.drawArrays(gl.POINTS, 0, R.dust.n);
  gl.depthMask(true); gl.disable(gl.BLEND);
  labels(VP, w, h);
  loop();
}
// الأسماء فوك بطاقات الأدراج (تمشي ويا الكاميرا) + الظرف
function labels(VP, w, h) {
  const bs = S.root.querySelectorAll(".nva-d");
  bs.forEach((b) => {
    const i = +b.dataset.i, d = S.dr[i]; if (!d) return; const z = (S.pull[i] || 0) * 0.42;
    const c = proj(VP, [d.c[0], d.c[1], d.c[2] + z], w, h), l = proj(VP, [d.c[0] - d.hw, d.c[1], d.c[2] + z], w, h), r = proj(VP, [d.c[0] + d.hw, d.c[1], d.c[2] + z], w, h), tp = proj(VP, [d.c[0], d.c[1] + d.hh, d.c[2] + z], w, h);
    if (!c || !l || !r) { b.style.visibility = "hidden"; return; }
    if (S.flat) return;
    const pw = Math.abs(r[0] - l[0]), ph = tp ? Math.abs(c[1] - tp[1]) * 2 : pw * 0.34; b.style.visibility = "visible"; b.style.width = `${pw.toFixed(1)}px`; b.style.height = `${ph.toFixed(1)}px`;
    b.style.transform = `translate(${(c[0] - pw / 2).toFixed(1)}px,${(c[1] - ph / 2).toFixed(1)}px)`;
    b.style.setProperty("--fs", `${Math.max(11.5, Math.min(16, pw / 7.2)).toFixed(1)}px`); b.classList.toggle("sm", pw < 118);
  });
  // عنوان «اللحظة الأولى»: تحت الظرف، على حافة الطاولة الأمامية (ما يغطي الأدراج)
  const env = S.root.querySelector(".nva-env"), e = proj(VP, [-0.02, 0.46, 1.02], w, h);
  if (env && e) { env.style.visibility = "visible"; env.style.transform = `translate(${e[0].toFixed(1)}px,${(e[1] + 6).toFixed(1)}px) translate(-50%,0)`; }
}

/** للتجربة: وين الكاميرا وكم درج */
export function state() { return S ? { flat: S.flat, items: S.items.map((x) => x.k), busy: S.busy, pull: S.pull.slice() } : null; }
