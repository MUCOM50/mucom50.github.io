// 🏛️ «قاعة الامتحان» (طلب حسن 15/12): الامتحان التجريبي 3D وواقعي — الطالب كاعد بالقاعة، وكدامه الداتا شو يعرض السؤال.
//   القاعة: مدرّجات وميزات خشب وكراسي، شاشة عرض ببروجكتر بالسقف (ضو وغبار)، شبابيك بستائر (ضو الصبح)، لوحة خروج، وإضاءة خافتة.
//   الشريحة نص DOM ورا الكانفس يبين من «فتحة» شفافة بالرسم (نفس طريقة قاعة الأرشيف nvxarch.js) — النص واضح، والصورة تنعرض مثل ما هي.
//   مثل الحقيقي: كل شريحة دقيقتين ونص (12 = نص ساعة)، تتبدّل وحدها وما ترجع؛ أو «على راحتي» تتنقل بنفسك. ورقة الإجابة تحت (مرقّمة).
//   الوقت من ساعة الجهاز (run.at) — إذا سدّيت ورجعت يكمل من نفس المكان. صفر قراءات، والصوت بس إذا الطالب شغّله.
//   بدون WebGL (أو «تقليل الحركة» القوي): نفس القاعة مسطّحة (شاشة وورقة) — نفس الخطوات.
import { toast } from "./ui.js";
import { overlay, back as ovBack, dropOverlay } from "./overlay.js";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const SEC = 150;   // ثانية لكل شريحة
const SCW = 640, SCH = 360;   // حجم الشريحة (16:9) قبل التحويل المنظوري
const SCR = { x0: -2.6, x1: 2.6, y0: 1.56, y1: 4.485, z: -7.94 };   // الشاشة بالقاعة (5.2م × 2.925م)
const LENS = [0, 4.72, -1.6];   // البروجكتر بالسقف
let H = null;   // الحالة وهي مفتوحة

/* ---------- 🧮 رياضيات صغيرة ---------- */
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// sy = إزاحة العدسة لفوك (مثل كاميرات العمارة): الشاشة تطلع بالقسم الفوكاني والقاعة تبين جوّه، بدون ما تميل الخطوط
function persp(fy, asp, n, f, sy = 0) { const t = 1 / Math.tan(fy / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, -sy, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]; }
function look(e, c, up = [0, 1, 0]) { const z = norm(sub3(e, c)), x = norm(cross(up, z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]; }
function mul(a, b) { const o = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
function proj(M, p, w, h) { const x = M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], y = M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13], ww = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]; if (ww <= 0.01) return null; return [(x / ww * 0.5 + 0.5) * w, (1 - (y / ww * 0.5 + 0.5)) * h]; }
let SEED = 11; const rnd = () => ((SEED = (SEED * 16807) % 2147483647) / 2147483647);

/* ---------- 🏗️ القاعة (قاعة محاضرات مدرّجة: 8 صفوف، 14م × 12.6م، السقف 5.3م) ---------- */
// رأس: x y z · nx ny nz · r g b · مادة (0 جبس، 1 خشب، 2 قماش، 3 بلاستك/معدن، 5 يضوي، 6 سقف ثانوي، 7 كاشي، 8 سبورة)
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
const C = { wall: [0.86, 0.83, 0.76], ceil: [0.9, 0.9, 0.88], tile: [0.66, 0.63, 0.58], riser: [0.48, 0.46, 0.43], wood: [0.6, 0.42, 0.26], woodD: [0.4, 0.27, 0.16], seat: [0.16, 0.22, 0.38],
  plastic: [0.9, 0.9, 0.88], metal: [0.6, 0.61, 0.64], dark: [0.1, 0.1, 0.11], frame: [0.06, 0.06, 0.07] };
const ROWS = 8, ROW0 = -4.4, RISE = 0.17;
const fy = (r) => r * RISE;   // أرضية الصف
function buildHall() {
  const G = geo(), { box, quad } = G, W = 7, Z0 = -8, Z1 = 4.6, TOP = 5.3;
  // الأرضية الأمامية والمدرّجات (كاشي)
  quad([-W, 0, ROW0], [W, 0, ROW0], [W, 0, Z0], [-W, 0, Z0], [0, 1, 0], C.tile, 7);
  box(-3.6, 0, -7.7, 3.6, 0.24, -5.5, C.tile, 7, "t"); box(-3.6, 0, -7.7, 3.6, 0.24, -5.5, C.riser, 3, "sew");   // منصة المحاضر
  for (let r = 0; r < ROWS; r++) {
    const z0 = ROW0 + r, z1 = z0 + 1, y = fy(r);
    quad([-W, y, z1], [W, y, z1], [W, y, z0], [-W, y, z0], [0, 1, 0], C.tile, 7);   // أرض الصف
    if (r) quad([-W, y - RISE, z0], [W, y - RISE, z0], [W, y, z0], [-W, y, z0], [0, 0, 1], C.riser, 3);   // الدرجة
    for (const [a, b] of [[-6.2, -0.75], [0.75, 6.2]]) {
      box(a, y + 0.73, z0 + 0.06, b, y + 0.77, z0 + 0.52, C.wood, 1);   // سطح الميز
      box(a, y + 0.06, z0 + 0.05, b, y + 0.73, z0 + 0.09, C.woodD, 1, "snt");   // واجهة الميز
      for (const x of [a + 0.03, b - 0.07]) box(x, y, z0 + 0.05, x + 0.04, y + 0.73, z0 + 0.5, C.woodD, 1, "sewn");   // جوانب الميز
      for (let x = a + 0.34; x < b - 0.2; x += 0.6) {   // كراسي: قاعدة وظهر (قماش) ورجل حديد
        const sc = rnd() < 0.1 ? [0.2, 0.27, 0.44] : C.seat;
        box(x - 0.22, y + 0.42, z0 + 0.6, x + 0.22, y + 0.48, z0 + 0.98, sc, 2, "tsew");
        box(x - 0.23, y + 0.48, z0 + 0.92, x + 0.23, y + 1.0, z0 + 1.0, sc, 2, "nsewt");
        box(x - 0.02, y, z0 + 0.76, x + 0.02, y + 0.42, z0 + 0.8, C.metal, 3, "nsew");
      }
    }
  }
  // الجدران: جبس فاتح، وتحت خشب (لحد متر) بالجانبين والخلف
  quad([W, 0, Z0], [-W, 0, Z0], [-W, TOP, Z0], [W, TOP, Z0], [0, 0, 1], C.wall, 0);
  quad([-W, 0, Z0], [-W, 0, Z1], [-W, TOP, Z1], [-W, TOP, Z0], [1, 0, 0], C.wall, 0);
  quad([W, 0, Z1], [W, 0, Z0], [W, TOP, Z0], [W, TOP, Z1], [-1, 0, 0], C.wall, 0);
  quad([-W, 0, Z1], [W, 0, Z1], [W, TOP, Z1], [-W, TOP, Z1], [0, 0, -1], C.wall, 0);
  quad([-W, TOP, Z0], [W, TOP, Z0], [W, TOP, Z1], [-W, TOP, Z1], [0, -1, 0], C.ceil, 6);   // سقف ثانوي (بلاطات 60سم)
  box(-W, 0, Z0, -W + 0.03, 1.05, Z1, C.woodD, 1, "e"); box(W - 0.03, 0, Z0, W, 1.05, Z1, C.woodD, 1, "w"); box(-W, 0, Z1 - 0.03, W, 1.05, Z1, C.woodD, 1, "n");
  box(-W, 1.05, Z0, -W + 0.05, 1.1, Z1, C.wood, 1, "et"); box(W - 0.05, 1.05, Z0, W, 1.1, Z1, C.wood, 1, "wt");
  box(-W, 0, Z0, W, 0.1, Z0 + 0.02, C.riser, 3, "s");   // وزرة
  // شبابيك يسار بستائر مسدودة: ضو النهار يطلع من الشقوق
  for (const z of [-6.4, -2.6, 1.2]) {
    box(-W, 1.3, z - 0.08, -W + 0.1, 3.9, z + 2.48, [0.75, 0.75, 0.74], 3, "e");
    for (let y = 1.4; y < 3.82; y += 0.1) {
      box(-W + 0.11, y, z + 0.02, -W + 0.14, y + 0.07, z + 2.38, [0.9, 0.88, 0.82], 0, "e");
      box(-W + 0.101, y + 0.071, z + 0.04, -W + 0.104, y + 0.098, z + 2.36, [1.0, 0.96, 0.84], 5, "e");   // شقّ ضو
    }
  }
  // سبلت (مكيف) بالجدار اليمين
  for (const z of [-5.2, -0.6]) { box(W - 0.26, 3.75, z, W, 4.07, z + 1.05, C.plastic, 3, "wtb"); box(W - 0.265, 3.78, z + 0.06, W - 0.26, 3.83, z + 0.99, C.dark, 3, "w"); }
  // الشاشة: إطار أسود، علبة اللف فوكها ووايرين للسقف
  const zf = SCR.z + 0.01;
  box(SCR.x0 - 0.07, SCR.y0 - 0.07, zf - 0.02, SCR.x1 + 0.07, SCR.y0, zf, C.frame, 3, "s"); box(SCR.x0 - 0.07, SCR.y1, zf - 0.02, SCR.x1 + 0.07, SCR.y1 + 0.07, zf, C.frame, 3, "s");
  box(SCR.x0 - 0.07, SCR.y0, zf - 0.02, SCR.x0, SCR.y1, zf, C.frame, 3, "s"); box(SCR.x1, SCR.y0, zf - 0.02, SCR.x1 + 0.07, SCR.y1, zf, C.frame, 3, "s");
  box(SCR.x0 - 0.3, SCR.y1 + 0.07, SCR.z - 0.04, SCR.x1 + 0.3, SCR.y1 + 0.22, SCR.z + 0.12, C.plastic, 3, "stb");
  for (const x of [SCR.x0 - 0.1, SCR.x1 + 0.1]) box(x - 0.008, SCR.y1 + 0.22, SCR.z + 0.03, x + 0.008, TOP, SCR.z + 0.046, C.dark, 3, "s");
  // سبورة بيضة (يسار) وساعة ولوحة EXIT وباب (يمين)
  box(-6.5, 1.05, Z0, -3.3, 2.55, Z0 + 0.03, [0.94, 0.95, 0.95], 8, "s"); box(-6.55, 1.0, Z0, -3.25, 1.05, Z0 + 0.1, [0.72, 0.72, 0.74], 3, "st");
  box(-6.55, 2.55, Z0, -3.25, 2.6, Z0 + 0.04, [0.72, 0.72, 0.74], 3, "st");
  box(4.4, 3.6, Z0, 4.9, 4.1, Z0 + 0.04, [0.95, 0.95, 0.92], 3, "s");   // ساعة
  box(4.635, 3.85, Z0 + 0.04, 4.665, 4.03, Z0 + 0.05, C.dark, 3, "s"); box(4.65, 3.835, Z0 + 0.04, 4.8, 3.865, Z0 + 0.05, C.dark, 3, "s");
  box(5.35, 2.66, Z0, 6.05, 2.9, Z0 + 0.06, [0.12, 0.85, 0.42], 5, "s");   // EXIT
  box(5.2, 0, Z0, 6.2, 2.5, Z0 + 0.04, [0.42, 0.31, 0.21], 1, "s"); box(5.3, 1.05, Z0 + 0.04, 5.42, 1.09, Z0 + 0.1, C.metal, 3, "st");   // الباب
  // المنبر وميز الأستاذ ويّا لابتوب (هو اللي يعرض)
  box(-3.1, 0.24, -7.0, -2.3, 1.3, -6.4, C.woodD, 1, "nsewt"); box(-3.15, 1.3, -7.05, -2.25, 1.36, -6.3, C.wood, 1, "nsewt");
  box(1.1, 0.99, -7.1, 3.0, 1.03, -6.3, C.wood, 1, "nsewt"); box(1.15, 0.24, -6.32, 2.95, 0.99, -6.3, C.woodD, 1, "s");
  for (const x of [1.15, 2.92]) box(x, 0.24, -7.05, x + 0.03, 0.99, -6.35, C.woodD, 1, "sew");
  box(1.7, 1.03, -6.9, 2.08, 1.045, -6.62, [0.18, 0.18, 0.2], 3, "nsewt"); box(1.7, 1.045, -6.92, 2.08, 1.27, -6.9, [0.18, 0.18, 0.2], 3, "nsew");
  box(1.72, 1.06, -6.899, 2.06, 1.25, -6.895, [0.62, 0.74, 0.95], 5, "s");
  // مصابيح بالسقف (لوحات 60سم) — نص القاعة مطفّي للبروجكتر
  for (let z = -6.6; z < 4; z += 2.4) for (const x of [-4.2, -1.8, 1.8, 4.2]) { const on = !(z < -3 && Math.abs(x) < 3); box(x - 0.3, TOP - 0.02, z, x + 0.3, TOP, z + 0.6, on ? [0.98, 0.98, 0.95] : [0.78, 0.78, 0.76], on ? 5 : 3, "b"); }
  // البروجكتر
  box(LENS[0] - 0.22, LENS[1] - 0.02, LENS[2] - 0.12, LENS[0] + 0.22, LENS[1] + 0.12, LENS[2] + 0.3, C.plastic, 3);
  box(LENS[0] - 0.12, LENS[1] + 0.12, LENS[2] + 0.02, LENS[0] + 0.12, LENS[1] + 0.16, LENS[2] + 0.18, C.metal, 3);
  box(LENS[0] - 0.025, LENS[1] + 0.16, LENS[2] + 0.07, LENS[0] + 0.025, TOP, LENS[2] + 0.13, C.metal, 3, "nsew");
  box(LENS[0] - 0.07, LENS[1] + 0.0, LENS[2] - 0.15, LENS[0] + 0.07, LENS[1] + 0.09, LENS[2] - 0.12, [0.85, 0.92, 1.0], 5, "n");   // العدسة
  return new Float32Array(G.A);
}
function buildHole() { const G = geo(), z = SCR.z + 0.012; G.quad([SCR.x0, SCR.y0, z], [SCR.x1, SCR.y0, z], [SCR.x1, SCR.y1, z], [SCR.x0, SCR.y1, z], [0, 0, 1], [0, 0, 0], 0); return new Float32Array(G.A); }
// ضو البروجكتر: هرم من العدسة لزوايا الشاشة (إضافة)
function buildBeam() {
  const A = [], L = [LENS[0], LENS[1] + 0.04, LENS[2] - 0.15], P = [[SCR.x0, SCR.y0], [SCR.x1, SCR.y0], [SCR.x1, SCR.y1], [SCR.x0, SCR.y1]].map(([x, y]) => [x, y, SCR.z + 0.02]);
  for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], n = norm(cross(sub3(a, L), sub3(b, L))); A.push(...L, ...n, 0, ...a, ...n, 1, ...b, ...n, 1); }
  return new Float32Array(A);
}
function buildDust(n) { const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const t = rnd(), u = rnd() - 0.5, w = rnd() - 0.5; a[i * 4] = u; a[i * 4 + 1] = w; a[i * 4 + 2] = t; a[i * 4 + 3] = rnd(); } return a; }

/* ---------- 🎨 الشيدرز ---------- */
const HP = "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n";
const VS = `attribute vec3 aP;attribute vec3 aN;attribute vec4 aC;uniform mat4 uVP;varying vec3 vP;varying vec3 vN;varying vec4 vC;void main(){vP=aP;vN=aN;vC=aC;gl_Position=uVP*vec4(aP,1.0);}`;
// الضو: الشاشة (ضو بارد من كدّام)، مصابيح السقف (من فوك)، ضو النهار من شقوق الستائر (يسار)، وشوية لمعة على البلاستك والكاشي والسبورة
const FS = HP + `varying vec3 vP;varying vec3 vN;varying vec4 vC;uniform vec3 uEye;uniform vec3 uS;uniform float uSk;uniform vec3 uFC;uniform float uHole;uniform float uAmb;uniform float uCeil;
float h3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
 float a=mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y);
 float b=mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y);return mix(a,b,f.z);}
void main(){if(uHole>0.5){gl_FragColor=vec4(0.0);return;}vec3 N=normalize(vN);int k=int(vC.a+0.5);vec3 al=vC.rgb;float sp=0.0;
 if(k==5){gl_FragColor=vec4(al,1.0);return;}
 if(k==0){al*=0.92+0.1*n3(vP*2.7)+0.03*n3(vP*31.0);}
 else if(k==1){float g=n3(vec3(vP.x*1.4,vP.y*26.0+sin(vP.x*4.0)*1.6,vP.z*26.0));al*=0.8+0.36*g;sp=0.18;}
 else if(k==2){al*=0.82+0.3*(n3(vP*24.0)*0.7+n3(vP*6.0)*0.3);}
 else if(k==3){sp=0.45;}
 else if(k==6){vec2 g=abs(fract(vP.xz/0.6)-0.5);al*=mix(0.95+0.06*n3(vP*9.0),0.66,step(0.488,max(g.x,g.y)));}
 else if(k==7){vec2 g=abs(fract(vP.xz/0.5)-0.5);al*=(0.9+0.14*h3(floor(vP*2.0)))*(0.9+0.14*n3(vP*46.0))*mix(1.0,0.72,step(0.49,max(g.x,g.y)));sp=0.35;}
 else if(k==8){sp=0.9;}
 float up=0.5+0.5*N.y;
 vec3 c=al*uAmb*(0.72+0.28*clamp(vP.y/3.5,0.0,1.0));
 c+=al*vec3(1.0,0.98,0.93)*uCeil*(0.35+0.65*up)*(0.55+0.45*smoothstep(-6.0,2.0,vP.z));
 vec3 Ls=uS-vP;float ds=length(Ls);Ls/=ds;float fs=uSk*max(dot(N,Ls),0.0)*(0.3+0.7*max(dot(-Ls,vec3(0,0,1)),0.0))/(1.0+0.03*ds*ds);c+=al*vec3(0.86,0.92,1.0)*fs;
 vec3 Lw=normalize(vec3(-1.0,0.3,0.0));c+=al*vec3(1.0,0.92,0.78)*0.16*max(dot(N,Lw),0.0)*(1.0-0.6*smoothstep(-7.0,7.0,vP.x));
 if(sp>0.0){vec3 V=normalize(uEye-vP);vec3 Hh=normalize(Ls+V);c+=vec3(0.85,0.9,1.0)*sp*fs*0.5*pow(max(dot(N,Hh),0.0),24.0);vec3 Hc=normalize(vec3(0,1,0)+V);c+=vec3(1.0,0.98,0.94)*sp*uCeil*0.18*pow(max(dot(N,Hc),0.0),18.0);}
 float fd=length(uEye-vP);c=mix(uFC,c,exp(-0.0009*fd*fd));
 c=c/(1.0+c*0.55);c=pow(c,vec3(0.92));gl_FragColor=vec4(c,1.0);}`;
const BVS = `attribute vec3 aP;attribute vec3 aN;attribute float aU;uniform mat4 uVP;uniform vec3 uEye;varying float vU;varying float vF;
void main(){vU=aU;vec3 V=normalize(uEye-aP);vF=abs(dot(normalize(aN),V));gl_Position=uVP*vec4(aP,1.0);}`;
const BFS = HP + `varying float vU;varying float vF;uniform float uK;void main(){float a=smoothstep(0.0,0.06,vU)*(1.0-vU*0.55)*pow(vF,1.3)*uK;gl_FragColor=vec4(vec3(0.92,0.95,1.0)*a,0.0);}`;
const DVS = `attribute vec4 aS;uniform mat4 uVP;uniform float uT;uniform vec3 uL;uniform vec3 uA;uniform vec3 uB;uniform vec3 uCc;uniform float uPx;varying float vA;
void main(){float t=aS.z;vec3 base=mix(uL,uCc,t);vec3 p=base+uA*aS.x*t+uB*aS.y*t;float s=aS.w;
 p+=vec3(sin(uT*0.11+s*6.28),sin(uT*0.07+s*3.1),cos(uT*0.09+s*4.0))*0.05;vec4 cp=uVP*vec4(p,1.0);gl_Position=cp;
 gl_PointSize=uPx*(1.2+2.0*fract(s*7.0))*2.0/max(cp.w,0.6);vA=(0.25+0.75*fract(s*13.0))*(0.6+0.4*sin(uT*0.9+s*30.0))*(1.0-t*0.6);}`;
const DFS = HP + `varying float vA;void main(){vec2 d=gl_PointCoord-0.5;float r=dot(d,d)*4.0;float a=vA*(1.0-r);if(a<=0.0)discard;gl_FragColor=vec4(vec3(1.0,0.98,0.92)*a*0.42,0.0);}`;
function prog(gl, vs, fs, attrs) {
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) || "shader"); return o; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); attrs.forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
  const U = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(p, i); U[u.name] = gl.getUniformLocation(p, u.name); }
  return { p, U };
}
const calm = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
function quality() { const c = navigator.hardwareConcurrency || 4, m = navigator.deviceMemory || 4, low = c <= 4 || m <= 3; return { dpr: Math.min(window.devicePixelRatio || 1, low ? 1.25 : 1.75), dust: low ? 160 : 320 }; }

/* ---------- 🔊 صوت خفيف (بس إذا الطالب شغّله): همهمة البروجكتر ونقرة تبديل الشريحة ---------- */
const SK = "mucom50.pxhall.snd";
const sndOn = () => { try { return localStorage.getItem(SK) === "1"; } catch { return false; } };
function audio(on) {
  if (!H) return;
  if (!on) { try { H.ac && H.ac.close(); } catch {} H.ac = null; return; }
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)(), n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0);
    let last = 0; for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
    const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 420; const g = ac.createGain(); g.gain.value = 0.05;
    n.buffer = b; n.loop = true; n.connect(f).connect(g).connect(ac.destination); n.start(); H.ac = ac;
  } catch { H.ac = null; }
}
function click() {
  const ac = H && H.ac; if (!ac) return;
  try { const o = ac.createOscillator(), g = ac.createGain(); o.type = "square"; o.frequency.value = 1800; g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.06, ac.currentTime + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.05); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.06); } catch {}
}

/* ---------- 🚪 فتح ---------- */
// slides: [{n, topic, histo, ctx, img, subs: [{k, l, q}]}] · run: {A, at, mode, cur, done} · save() · onEnd() · onList()
export function open({ title = "Practical exam", slides, run, save, onEnd, onList }) {
  close(true);
  const root = document.createElement("div"); root.className = "pxhall"; root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "قاعة الامتحان");
  root.innerHTML = `<div class="pxh-stage"><div class="pxh-scr" dir="ltr"></div><canvas class="pxh-cv" aria-hidden="true"></canvas>
      <div class="pxh-hud"><button type="button" class="pxh-x" aria-label="طلعة">✕</button><span class="pxh-tt" aria-live="off"></span><span class="pxh-st" aria-live="off"></span>
        <button type="button" class="pxh-snd" aria-label="الصوت">🔇</button><button type="button" class="pxh-rd" aria-label="كبّر الشريحة">🔍</button></div>
      <div class="pxh-nav" hidden><button type="button" data-nav="-1" aria-label="السابق">›</button><button type="button" data-nav="1" aria-label="التالي">‹</button></div></div>
    <section class="pxh-sheet"><header><b>📝 ورقة الإجابة</b><small dir="ltr">${esc(title)} · Mock</small><button type="button" class="pxh-min" aria-label="صغّر الورقة">▾</button></header>
      <div class="pxh-ans"></div><button type="button" class="btn primary block pxh-end">سلّم الورقة</button></section>`;
  document.body.appendChild(root); document.body.classList.add("pxhall-on");
  H = { root, slides, run, save, onEnd, onList, title, cur: -1, q: quality(), t0: performance.now(), last: 0, raf: 0, yaw: 0, pitch: 0, read: false, flat: false };
  const me = H; H.ov = () => teardown(me); overlay(H.ov);   // زر الرجوع بالتلفون يطلّعك من القاعة (الامتحان يبقى محفوظ)
  sheet();
  const $ = (s) => root.querySelector(s);
  twice($(".pxh-x"), () => close(), () => !!(H.run.at && !H.run.done), "تطلع؟ يبقى محفوظ");
  $(".pxh-rd").onclick = () => setRead(!H.read);
  $(".pxh-scr").onclick = () => { if (H.run.at || H.read) setRead(!H.read); };   // بالمسطّح/المكبّر (الكانفس مخفي أو تحت)
  $(".pxh-snd").onclick = () => { const on = !sndOn(); try { localStorage.setItem(SK, on ? "1" : "0"); } catch {} audio(on); sndBtn(); };
  $(".pxh-min").onclick = () => root.classList.toggle("min");
  twice($(".pxh-end"), () => finish(), () => true, "متأكد؟ دوس مرة ثانية حتى تسلّم");
  root.querySelectorAll("[data-nav]").forEach((b) => (b.onclick = () => { if (H.run.mode !== "free" || !H.run.at) return; H.run.cur = Math.max(0, Math.min(H.slides.length - 1, (H.run.cur || 0) + +b.dataset.nav)); H.save(); tick(true); }));
  sndBtn(); if (sndOn()) audio(true);
  try { gl3d(); } catch (e) { console.warn("pxhall 3d", e); flat(); }
  // سحب = تتلفت بالقاعة شوية · دوسة على الشاشة = تكبير الشريحة
  const cv = $(".pxh-cv"); let drag = null;
  cv.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, yaw: H.yaw, pitch: H.pitch, moved: false }; H.drag = true; });
  addEventListener("pointermove", H.pm = (e) => { if (!drag || !H) return; if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 6) drag.moved = true;
    H.yaw = Math.max(-0.45, Math.min(0.45, drag.yaw - (e.clientX - drag.x) * 0.004)); H.pitch = Math.max(-0.18, Math.min(0.16, drag.pitch + (e.clientY - drag.y) * 0.003)); loop(); });
  addEventListener("pointerup", H.pu = (e) => { if (drag && !drag.moved && H && H.run.at && H.scrP) { const r = cv.getBoundingClientRect(); if (inQuad(H.scrP, e.clientX - r.left, e.clientY - r.top)) setRead(true); }
    if (drag && H) { H.drag = false; H.relAt = performance.now(); loop(); } drag = null; });
  const act = () => { if (H) H.act = performance.now(); }; root.addEventListener("pointerdown", act); root.addEventListener("input", act); act();
  // الكتابة: الرسم يوقف (أخف على التلفون وما يثقّل الكيبورد) ويرجع بعدها
  root.addEventListener("focusin", (e) => { if (H && e.target.tagName === "TEXTAREA") H.typing = true; });
  root.addEventListener("focusout", (e) => { if (H && e.target.tagName === "TEXTAREA") { H.typing = false; setTimeout(loop, 60); } });
  addEventListener("resize", H.rs = () => size());
  try { H.ro = new ResizeObserver(() => size()); H.ro.observe($(".pxh-stage")); } catch {}
  addEventListener("keydown", H.kd = (e) => { if (e.key !== "Escape" || !H) return; if (H.read) setRead(false); else close(); });
  document.addEventListener("visibilitychange", H.vis = () => { if (!document.hidden) { tick(true); loop(); } });

  H.iv = setInterval(() => tick(false), 500);
  size(); tick(true);
  return H;
}
// الطلعة: عن طريق سجل المتصفح (حتى زر الرجوع وزر ✕ نفس الشي)
export function close(instant = false) {
  if (!H) return; const h = H;
  if (instant) { dropOverlay(h.ov); teardown(h, true); return; }
  ovBack(h.ov);   // ← popstate ← teardown
}
function teardown(h, instant = false) {
  if (!h || h.gone) return; h.gone = true; if (H === h) H = null;
  clearInterval(h.iv); if (h.raf) cancelAnimationFrame(h.raf); try { h.ro && h.ro.disconnect(); } catch {}
  removeEventListener("pointermove", h.pm); removeEventListener("pointerup", h.pu); removeEventListener("resize", h.rs); removeEventListener("keydown", h.kd);
  document.removeEventListener("visibilitychange", h.vis);
  try { h.ac && h.ac.close(); } catch {}
  try { const ext = h.gl && h.gl.getExtension("WEBGL_lose_context"); ext && ext.loseContext(); } catch {}
  if (!document.querySelector(".pxhall:not(.out)") || instant) document.body.classList.remove("pxhall-on");
  if (instant) h.root.remove(); else { h.root.classList.add("out"); setTimeout(() => h.root.remove(), 260); }
}
export const isOpen = () => !!H;
function setRead(v) { if (!H) return; H.read = !!v; H.root.classList.toggle("read", H.read); const b = H.root.querySelector(".pxh-rd"); if (b) b.classList.toggle("on", H.read); place(); loop(); }
// دوستين للشي المهم (بدون نوافذ المتصفح): أول دوسة تسأل، والثانية تنفذ
function twice(btn, fn, need, label) {
  btn.onclick = () => { if (!need()) return fn(); if (btn.dataset.c !== "1") { btn.dataset.c = "1"; btn.dataset.l = btn.textContent; btn.textContent = label; setTimeout(() => { btn.dataset.c = ""; btn.textContent = btn.dataset.l; }, 4000); return; } fn(); };
}
const inQuad = (P, x, y) => { let s = 0; for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4], c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); if (c !== 0) { if (s && Math.sign(c) !== s) return false; s = Math.sign(c); } } return true; };
const sndBtn = () => { const b = H && H.root.querySelector(".pxh-snd"); if (b) { const on = sndOn(); b.textContent = on ? "🔊" : "🔇"; b.classList.toggle("on", on); } };

/* ---------- ⏱️ الوقت والشرائح ---------- */
const total = () => H.slides.length * SEC * 1000;
function curIdx(now = Date.now()) {
  const r = H.run; if (!r.at) return -1;
  if (r.mode === "free") return Math.max(0, Math.min(H.slides.length - 1, r.cur || 0));
  return Math.floor((now - r.at) / (SEC * 1000));
}
const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
function tick(force) {
  if (!H) return; const r = H.run, now = Date.now();
  if (r.at && now - r.at >= total()) return finish(true);
  const i = curIdx(now);
  if (i >= H.slides.length) return finish(true);
  const tt = H.root.querySelector(".pxh-tt"), st = H.root.querySelector(".pxh-st");
  if (!r.at) { tt.textContent = ""; st.textContent = ""; }
  else {
    tt.textContent = `⏱️ ${mmss(r.at + total() - now)}`; tt.classList.toggle("low", r.at + total() - now < 300e3);
    if (r.mode === "free") st.textContent = `${i + 1} / ${H.slides.length}`;
    else { const left = r.at + (i + 1) * SEC * 1000 - now; st.textContent = `الشريحة ${i + 1}/${H.slides.length} · ${mmss(left)}`; st.classList.toggle("low", left < 20e3); }
  }
  if (force || i !== H.cur) show(i);
}
function show(i) {
  const prev = H.cur; H.cur = i;
  const scr = H.root.querySelector(".pxh-scr"), r = H.run;
  H.root.querySelector(".pxh-nav").hidden = !(r.at && r.mode === "free");
  if (i < 0) {
    scr.innerHTML = `<div class="sl sl-0"><p class="sl-k">PATHOLOGY DEPARTMENT · PRACTICAL EXAM</p><h1>${esc(H.title)}</h1><p class="sl-s">${H.slides.length} questions · ${Math.round(total() / 60000)} minutes · short essay</p><p class="sl-s">Write your answers on the answer sheet.</p></div>`;
    intro();
  } else {
    const s = H.slides[i];
    scr.innerHTML = `<div class="sl"><div class="sl-h"><b>Q${s.n}</b><span>${esc(s.histo ? "Histopathology" : "Haematology")}</span></div>
      ${s.img && s.ctx ? `<div class="sl-both"><img class="sl-img" src="${esc(s.img)}" alt=""${wh(s)}><div class="sl-ctx"><i>Case</i><p>${esc(s.ctx)}</p></div></div>` : s.img ? `<img class="sl-img" src="${esc(s.img)}" alt=""${wh(s)}>` : s.ctx ? `<div class="sl-ctx"><i>${s.histo ? "Image" : "Case"}</i><p>${esc(s.ctx)}</p></div>` : ""}
      <ol class="sl-q" type="a">${s.subs.map((x) => `<li>${esc(x.q)}</li>`).join("")}</ol><span class="sl-n">${s.n} / ${H.slides.length}</span></div>`;
    fit(scr);
    if (prev !== i) { if (prev >= -1 && r.at) click(); flash(); }
    focusQ(i);
  }
  place(); loop();
}
// مقاس الصورة الأصلي: المتصفح يحجز مكانها قبل ما تنزل، فـ fit() يقيس صح من أول مرة
const wh = (s) => (s.iw > 0 && s.ih > 0 ? ` width="${Math.round(s.iw)}" height="${Math.round(s.ih)}"` : "");
// الشريحة: إذا النص طويل يصغر لحد ما يركب (مثل PowerPoint)
function fit(scr) { const sl = scr.querySelector(".sl"); if (!sl) return; let f = 27; sl.style.fontSize = f + "px"; const hh = scr.clientHeight || SCH; while (sl.scrollHeight > hh + 2 && f > 13) { f -= 1; sl.style.fontSize = f + "px"; } }
function flash() { const st = H.root.querySelector(".pxh-stage"); st.classList.remove("blink"); void st.offsetWidth; st.classList.add("blink"); }
function intro() {
  const a = H.root.querySelector(".pxh-ans");
  a.innerHTML = `<div class="pxh-in"><p>اكعد براحتك. الأسئلة تطلع على الداتا شو، وتكتب جوابك هنا بالورقة.</p>
    <label class="pxh-m"><input type="radio" name="pxm" value="real" ${H.run.mode !== "free" ? "checked" : ""}><span><b>🎓 مثل الحقيقي</b><small>كل شريحة دقيقتين ونص، تتبدّل وحدها وما ترجع</small></span></label>
    <label class="pxh-m"><input type="radio" name="pxm" value="free" ${H.run.mode === "free" ? "checked" : ""}><span><b>🧘 على راحتي</b><small>تتنقل بين الشرائح بنفسك (نفس نص الساعة)</small></span></label>
    <button type="button" class="btn primary block" data-go>ابدأ الامتحان</button><button type="button" class="btn ghost block sm" data-list>📄 النسخة البسيطة (بدون قاعة)</button></div>`;
  a.querySelector("[data-go]").onclick = () => { H.run.mode = a.querySelector("input[name=pxm]:checked").value; H.run.at = Date.now(); H.run.cur = 0; H.save(); sheet(); tick(true); };
  a.querySelector("[data-list]").onclick = () => { const f = H.onList; close(); f && f(); };
  H.root.querySelector(".pxh-end").hidden = true;
}
// ورقة الإجابة: كل الأسئلة مرقّمة؛ اللي بعده ما طلع مقفول
function sheet() {
  if (!H || !H.run.at) return;
  const a = H.root.querySelector(".pxh-ans"); H.root.querySelector(".pxh-end").hidden = false;
  a.innerHTML = H.slides.map((s, i) => `<div class="pxh-q" data-i="${i}"><b>Q${s.n}</b>${s.subs.map((x) => `<label><span>${x.l})</span><span class="pxh-f"><small class="pxh-sq" dir="ltr"></small><textarea rows="1" dir="auto" data-k="${x.k}" placeholder="…">${esc(H.run.A[x.k] || "")}</textarea></span></label>`).join("")}</div>`).join("");
  const grow = (t) => { t.style.height = "auto"; const h = t.scrollHeight + 2; t.style.height = Math.min(120, h) + "px"; t.style.overflowY = h > 120 ? "auto" : "hidden"; };
  a.querySelectorAll("textarea").forEach((t) => { t.oninput = () => { H.run.A[t.dataset.k] = t.value; H.save(); grow(t); }; if (t.value) requestAnimationFrame(() => grow(t)); });
  lock();
}
// اللي بعده ما طلع على الشاشة مقفول (بـ«مثل الحقيقي»)؛ اللي طلع ينكتب فوك خانته نص الفرع بخط صغير (يفيد إذا الكيبورد غطّى الشاشة)
function lock() {
  const i = curIdx();
  H.root.querySelectorAll(".pxh-q").forEach((q) => { const k = +q.dataset.i, off = H.run.mode !== "free" && k > i, s = H.slides[k];
    q.classList.toggle("off", off); q.classList.toggle("now", k === i);
    q.querySelectorAll("textarea").forEach((t, j) => { t.disabled = off; const l = t.parentNode.querySelector(".pxh-sq"); if (l) l.textContent = off || !s.subs[j] ? "" : s.subs[j].q; }); });
}
function focusQ(i) { if (!H.run.at) return; lock(); const q = H.root.querySelector(`.pxh-q[data-i="${i}"]`); if (q) q.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" }); }
function finish(auto) {
  if (!H || H.ending) return; H.ending = true; const f = H.onEnd; H.run.done = true; H.save();
  clearInterval(H.iv);
  if (auto) toast("خلص الوقت ⏰ — انسلمت الورقة");
  close(); f && f(!!auto);
}

/* ---------- 🖥️ الرسم ---------- */
function flat() { if (!H) return; H.flat = true; H.root.classList.add("flat"); place(); }
function gl3d() {
  const cv = H.root.querySelector(".pxh-cv"), gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) throw new Error("no webgl");
  const buf = (a) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); return b; };
  SEED = 11; const hall = buildHall(), hole = buildHole(), beam = buildBeam(), dust = buildDust(H.q.dust);
  H.gl = gl; H.r = { P: prog(gl, VS, FS, ["aP", "aN", "aC"]), PB: prog(gl, BVS, BFS, ["aP", "aN", "aU"]), PD: prog(gl, DVS, DFS, ["aS"]),
    hall: { b: buf(hall), n: hall.length / 10 }, hole: { b: buf(hole), n: hole.length / 10 }, beam: { b: buf(beam), n: beam.length / 7 }, dust: { b: buf(dust), n: dust.length / 4 } };
  const me = H; cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (H === me && !me.gone) flat(); });   // (الطلعة نفسها تفك السياق — مو للقاعة الجديدة)
}
function size() {
  if (!H) return; const st = H.root.querySelector(".pxh-stage"), r = st.getBoundingClientRect(); H.w = r.width; H.h = r.height;
  if (H.gl) { const cv = H.root.querySelector(".pxh-cv"), d = H.q.dpr; cv.width = Math.max(2, Math.round(r.width * d)); cv.height = Math.max(2, Math.round(r.height * d)); }
  place(); loop();
}
// الكاميرا: من كرسي بالصف الرابع يمين الممر، نظرها للشاشة؛ بالتلفون العمودي نقرّب حتى الشاشة تاخذ أغلب العرض
// الكاميرا: كرسيك بالصف الرابع يمين الممر، عينك على نص الشاشة. الشاشة تاخذ أغلب العرض بالتلفون (حتى النص ينقرا) وأقل بالشاشات العريضة
// (حتى تبين القاعة)؛ إزاحة العدسة تخلّي الشاشة فوك والمدرّجات والمنصة جوّه. السحب يلفّتك شوية، وبعدها ترجع وحدها.
const TUNE = { row: 3, fill: 0, frac: 0 };
function cam(now) {
  const t = (now - H.t0) / 1000, still = calm(), w = H.w || 360, h = H.h || 400, asp = w / Math.max(1, h);
  const row = TUNE.row, eye = [1.05, fy(row) + 1.18, ROW0 + row + 0.8];
  const T = [0, (SCR.y0 + SCR.y1) / 2, SCR.z];
  const d = sub3(T, eye), L = Math.hypot(d[0], d[1], d[2]), yaw0 = Math.atan2(d[0], -d[2]), pit0 = Math.asin(d[1] / L);
  if (!H.drag && H.yaw + H.pitch !== 0 && now - (H.relAt || 0) > 2500 && !still) { H.yaw *= 0.9; H.pitch *= 0.9; if (Math.abs(H.yaw) + Math.abs(H.pitch) < 0.002) H.yaw = H.pitch = 0; }
  const sway = still ? 0 : 1, yaw = yaw0 + H.yaw + Math.sin(t * 0.21) * 0.005 * sway, pitch = pit0 + H.pitch + Math.sin(t * 0.17) * 0.003 * sway + Math.sin(t * 1.3) * 0.0012 * sway;
  const tgt = [eye[0] + Math.sin(yaw) * Math.cos(pitch) * L, eye[1] + Math.sin(pitch) * L, eye[2] - Math.cos(yaw) * Math.cos(pitch) * L];
  const fill = TUNE.fill || Math.max(0.5, Math.min(0.9, 380 / w)), tanH = (SCR.x1 - SCR.x0) / 2 / L / fill;
  const fyv = 2 * Math.atan(tanH / Math.max(0.3, asp));
  const frac = TUNE.frac || (asp < 0.75 ? 0.36 : asp < 1.2 ? 0.4 : 0.43);   // مكان نص الشاشة من فوك
  return { eye, tgt, t, fy: Math.min(1.6, Math.max(0.35, fyv)), sy: (0.5 - frac) * 2 };
}
/** للمعاينة بس */
export function tune(o) { Object.assign(TUNE, o || {}); if (H) { H.last = 0; loop(); } }
function loop() { if (!H || H.raf || H.flat || !H.gl || document.hidden) return; H.raf = requestAnimationFrame(frame); }
function frame(now) {
  if (!H) return; H.raf = 0;
  const anim = !calm() && !H.typing && !H.read;
  if (anim && now - H.last < (now - (H.act || 0) > 20000 ? 100 : 50)) { loop(); return; } H.last = now;   // 20 إطار، و10 إذا ماكو حركة من 20 ثانية
  const gl = H.gl, R = H.r, { eye, tgt, t, fy: fv, sy } = cam(now), w = H.w, h = H.h;
  const VP = mul(persp(fv, w / h, 0.1, 40, sy), look(eye, tgt)); H.VP = VP;
  gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.clearColor(0.05, 0.05, 0.055, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
  gl.useProgram(R.P.p); const U = R.P.U, fl = calm() ? 1 : 0.97 + 0.03 * Math.sin(t * 19.0) * Math.sin(t * 5.3);
  gl.uniformMatrix4fv(U.uVP, false, VP); gl.uniform3fv(U.uEye, eye); gl.uniform3fv(U.uS, [0, 3.0, SCR.z + 0.7]); gl.uniform1f(U.uSk, 1.5 * fl); gl.uniform3fv(U.uFC, [0.12, 0.12, 0.13]); gl.uniform1f(U.uAmb, 0.17); gl.uniform1f(U.uCeil, 0.5);
  const draw = (o) => { gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 40, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 40, 12); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 40, 24); gl.drawArrays(gl.TRIANGLES, 0, o.n); };
  gl.uniform1f(U.uHole, 0); draw(R.hall);
  gl.uniform1f(U.uHole, 1); draw(R.hole); gl.uniform1f(U.uHole, 0);
  gl.disableVertexAttribArray(2);
  // ضو البروجكتر والغبار (إضافة)
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
  gl.useProgram(R.PB.p); gl.uniformMatrix4fv(R.PB.U.uVP, false, VP); gl.uniform3fv(R.PB.U.uEye, eye); gl.uniform1f(R.PB.U.uK, 0.035 * fl);
  gl.bindBuffer(gl.ARRAY_BUFFER, R.beam.b); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 12); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 28, 24); gl.drawArrays(gl.TRIANGLES, 0, R.beam.n);
  gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2);
  if (!calm()) {
    const Lp = [LENS[0], LENS[1] + 0.04, LENS[2] - 0.15], Cc = [0, (SCR.y0 + SCR.y1) / 2, SCR.z];
    gl.useProgram(R.PD.p); const D = R.PD.U; gl.uniformMatrix4fv(D.uVP, false, VP); gl.uniform1f(D.uT, t); gl.uniform3fv(D.uL, Lp); gl.uniform3fv(D.uCc, Cc);
    gl.uniform3fv(D.uA, [SCR.x1 - SCR.x0, 0, 0]); gl.uniform3fv(D.uB, [0, SCR.y1 - SCR.y0, 0]); gl.uniform1f(D.uPx, H.q.dpr);
    gl.bindBuffer(gl.ARRAY_BUFFER, R.dust.b); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0); gl.drawArrays(gl.POINTS, 0, R.dust.n);
  }
  gl.depthMask(true); gl.disable(gl.BLEND);
  place();
  if (anim) loop();
}
// الشريحة على الشاشة نفسها (تحويل منظوري)، أو مسطّحة (بدون 3D / وضع «🔍 كبّر»)
function place() {
  if (!H) return; const sc = H.root.querySelector(".pxh-scr"); if (!sc) return;
  const w = H.w || 360, h = H.h || 300, top = 54, av = Math.max(120, h - top - 12);
  if (H.read) {   // 🔍 كبّر: الشريحة تملي المسرح والنص يترتب من جديد بخط أكبر
    const s = Math.min(1, (w - 16) / 500), lw = Math.round((w - 16) / s), lh = Math.round(av / s);
    if (sc.style.width !== lw + "px" || sc.style.height !== lh + "px") { sc.style.width = lw + "px"; sc.style.height = lh + "px"; fit(sc); }
    sc.style.transform = `translate(8px, ${top}px) scale(${s.toFixed(4)})`; sc.style.visibility = "visible"; H.scrP = null; return;
  }
  if (sc.style.width !== SCW + "px") { sc.style.width = SCW + "px"; sc.style.height = SCH + "px"; fit(sc); }
  if (H.flat || !H.VP) {
    const s = Math.min((w - 20) / SCW, av / SCH);
    sc.style.transform = `translate(${((w - SCW * s) / 2).toFixed(1)}px, ${(top + (av - SCH * s) * 0.3).toFixed(1)}px) scale(${s.toFixed(4)})`; sc.style.visibility = "visible"; H.scrP = null;
    return;
  }
  const P = [[SCR.x0, SCR.y1], [SCR.x1, SCR.y1], [SCR.x1, SCR.y0], [SCR.x0, SCR.y0]].map(([x, y]) => proj(H.VP, [x, y, SCR.z + 0.013], H.w, H.h));
  const ok = P.every(Boolean) && quad2css(sc, SCW, SCH, P); sc.style.visibility = ok ? "visible" : "hidden"; H.scrP = ok ? P : null;
}
function quad2css(el, W, Hh, P) {
  const [x0, y0] = P[0], [x1, y1] = P[1], [x2, y2] = P[2], [x3, y3] = P[3];
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, den = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(den) < 1e-9) return false;
  const g = (sx * dy2 - dx2 * sy) / den, hh = (dx1 * sy - sx * dy1) / den, a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3;
  const f = (n) => (Math.abs(n) < 1e-12 ? 0 : +n.toPrecision(7));
  el.style.transform = `matrix3d(${f(a / W)},${f(d / W)},0,${f(g / W)},${f(b / Hh)},${f(e / Hh)},0,${f(hh / Hh)},0,0,1,0,${f(x0)},${f(y0)},0,1)`;
  return true;
}
/** للتجربة */
export function state() { return H ? { flat: H.flat, cur: H.cur, at: H.run.at, mode: H.run.mode, read: H.read, kinds: H.slides.map((s) => (s.histo ? "H" : "B")), m3d: /matrix3d/.test(H.root.querySelector(".pxh-scr").style.transform) } : null; }
