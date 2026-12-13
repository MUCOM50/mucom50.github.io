// 🏺 «بابِلِم» — نسيج المدينة: الطابوق المزجّج، الأسود، الثيران، التنانين (مُشخُشّو)، الوردات، الرصيف، خشب الأرز.
// كله يترسم بالكود بالتلفون (ولا صورة تنزل من النت) وينحفظ بـ RGB + الارتفاع بـ A (للنقش البارز بالـ 3D).
// المقاسات من الأصل: طابوقة بابل ≈ 33 سم، وصف الطابوق ≈ 8.5 سم ويا الفاصل — والحيوانات نفسها مبنية من طابوق،
// فالفواصل تمر فوكها (مثل الأصل بالضبط).

const TAU = Math.PI * 2;
const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const rng = (s) => () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const P = (d) => new Path2D(d);

/* ---------- الألوان (التزجيج) ---------- */
export const GLAZE = {
  lapis: "#1D3F8F", lapis2: "#173575", peacock: "#1C5878", peacock2: "#164A66",
  white: "#EEE6D3", cream: "#E9DDC2", yellow: "#E1A83A", yellow2: "#C98B22", ochre: "#B8772A",
  red: "#B4452A", black: "#22180F", turq: "#3E8FB0", line: "#2A1C12",
};

/* ---------- 🦁 الأسد (شارع الموكب) — يمشي لليمين، الفم مفتوح، اللبدة خصل، والذيل مرفوع ---------- */
const LION = {
  body: "M650 100 C560 118 470 130 400 128 C330 126 280 108 240 112 C200 116 178 145 180 190 C182 230 196 262 214 290 C222 318 214 350 196 380 C184 400 172 430 170 456 C168 470 160 478 152 486 L246 486 C254 478 248 468 236 464 C228 440 232 412 246 388 C256 370 264 352 276 338 C288 372 300 420 304 456 L300 486 L372 486 C378 478 370 468 356 464 C350 430 350 390 356 350 C430 352 520 354 600 344 C612 380 616 420 616 456 L610 486 L690 486 C696 476 684 466 668 462 C664 430 664 400 668 370 C680 360 700 352 716 346 C740 380 770 420 800 450 C812 464 818 476 826 486 L904 486 C912 476 900 466 882 462 C862 458 846 446 836 430 C816 396 796 356 788 318 C800 290 812 262 820 236 C800 180 740 96 650 100 Z",
  mane: "M836 70 C800 40 720 44 672 80 C632 110 620 170 628 220 C636 270 664 310 704 334 C734 350 770 350 792 336 C806 300 818 266 826 240 C842 236 856 232 866 226 L846 150 L832 96 Z",
  head: "M820 96 C836 78 862 70 892 72 C926 76 950 92 968 112 C980 126 986 140 982 152 C978 162 966 166 956 168 C930 174 902 180 878 186 C900 196 926 204 948 210 C958 214 958 224 948 228 C920 238 884 240 856 232 C834 226 820 210 816 190 C812 160 812 120 820 96 Z",
  mouth: "M978 160 C950 170 912 178 878 186 C900 194 926 200 946 206 C936 196 926 190 918 186 C940 180 962 172 978 160 Z",
  tongue: "M912 188 C926 192 938 198 946 204 C934 204 920 198 912 192 Z",
  ear: "M842 84 C846 62 862 52 876 56 C874 70 864 82 852 90 Z",
  tail: "M214 128 C168 96 150 24 104 34 C70 42 64 86 84 104",
  tuft: "M84 98 C64 106 58 132 66 156 C78 144 94 128 96 108 Z",
  teeth: [[962, 166, 1], [946, 170, 1], [930, 174, 1], [938, 200, -1], [924, 196, -1]],
  lines: [
    "M660 240 C648 270 652 300 668 320", "M262 150 C232 196 232 246 262 290", "M286 170 C270 204 272 240 288 268",
    "M880 100 C892 94 906 94 918 100", "M936 110 C946 106 954 108 960 114", "M946 124 C954 122 962 124 966 130",
    "M846 470 L846 484 M864 470 L864 484 M882 470 L882 484", "M636 470 L636 484 M654 470 L654 484 M672 470 L672 484",
    "M318 470 L318 484 M336 470 L336 484 M352 470 L352 484", "M186 470 L186 484 M204 470 L204 484 M222 470 L222 484",
  ],
  eye: [902, 112],
  belly: [[772, 338], [430, 352]],
};

/* ---------- 🐂 الثور (بوابة عشتار) — قوي، قرن طويل للأمام، وشعر الظهر والبطن خصل ---------- */
const BULL = {
  body: "M640 95 C560 104 470 118 380 122 C320 124 270 118 240 126 C205 136 192 170 194 212 C196 248 206 276 222 298 C216 330 200 362 186 392 C176 416 168 444 162 468 L156 486 L206 486 L206 470 C214 446 224 418 238 392 C250 368 262 350 276 336 C288 368 300 410 306 450 L306 468 L300 486 L350 486 L346 466 C342 430 342 392 350 352 C430 360 520 362 590 350 C600 384 604 420 604 456 L600 470 L596 486 L646 486 L642 468 C640 432 644 396 652 364 C672 362 690 358 706 352 C726 386 748 422 770 452 L776 468 L776 486 L828 486 L820 466 C800 430 782 390 772 352 C780 330 790 310 794 296 C800 270 812 246 828 230 C860 226 900 226 936 220 C958 216 970 204 966 188 C962 176 950 168 936 162 C910 148 880 128 862 112 C846 98 820 88 790 88 C740 86 690 88 640 95 Z",
  horn: "M852 108 C860 70 900 40 962 36 C930 50 900 72 880 112 Z",
  ear: "M830 110 C806 96 784 98 772 110 C792 122 812 124 830 118 Z",
  hooves: ["M156 472 L156 486 L206 486 L206 472 Z", "M300 472 L300 486 L350 486 L347 472 Z", "M596 472 L596 486 L646 486 L643 472 Z", "M776 472 L776 486 L828 486 L823 472 Z"],
  tail: "M236 128 C206 150 196 230 200 320 C202 370 196 410 192 436",
  tuft: "M194 428 C176 442 174 466 184 482 C198 470 206 448 200 430 Z",
  lines: ["M704 196 C690 236 690 280 704 318", "M252 160 C232 206 232 256 254 298", "M948 176 C942 180 940 186 944 190", "M960 206 C946 210 932 210 920 206", "M860 118 C872 112 884 112 894 118"],
  eye: [892, 142],
  dorsal: [[630, 100], [262, 126]],
  belly: [[360, 362], [588, 352]],
  neck: [690, 120, 830, 300],
};

/* ---------- 🐉 مُشخُشّو (تنين مردوخ) — راس أفعى وقرن، رجول أسد قدّام ونسر ورا، وذيل بإبرة عقرب ---------- */
const DRAGON = {
  body: "M300 212 C420 200 560 196 690 196 C712 170 730 130 760 100 L808 128 C800 176 780 240 748 298 C700 302 660 304 620 300 C520 304 420 306 330 302 C300 290 290 250 300 212 Z",
  head: "M760 100 C780 82 830 80 880 92 C910 98 934 106 940 116 C936 126 914 130 890 130 C860 132 830 134 808 136 C790 136 774 124 760 100 Z",
  horn: "M812 90 C806 62 800 38 790 20 C784 8 794 0 804 6 C812 12 808 24 798 22 C808 42 818 64 828 90 Z",
  tongue: "M940 117 L980 128 L996 120 M980 128 L992 140",
  tail: "M304 212 C250 206 210 186 196 146 C184 112 196 78 226 64 C244 56 262 62 266 76 C250 74 236 82 232 98 C228 120 238 146 262 162 C280 174 300 186 318 196 Z",
  sting: "M262 68 C272 52 292 48 304 58 C292 62 282 72 276 86 Z",
  fore: ["M626 298 C630 340 632 400 628 450 L622 486 L690 486 C694 476 684 468 670 464 C664 420 666 360 670 300 Z",
    "M700 296 C716 340 734 400 752 446 C758 462 760 476 768 486 L838 486 C842 476 832 468 816 464 C800 460 788 450 782 434 C768 392 756 340 748 296 Z"],
  thighs: ["M312 290 C306 320 312 350 330 374 L358 374 C362 342 362 312 354 294 Z", "M372 290 C364 320 372 352 392 374 L418 374 C422 342 420 312 410 294 Z"],
  shanks: [[340, 370, 326, 462], [404, 370, 416, 462]],
  crest: [[772, 112], [756, 140], [740, 166], [722, 190]],
  eye: [852, 104],
  lines: ["M938 118 C900 120 860 122 830 122", "M652 330 C646 360 648 390 656 410", "M736 330 C742 360 750 390 760 414", "M646 470 L646 484 M660 470 L660 484", "M790 470 L790 484 M806 470 L806 484 M822 470 L822 484"],
};
const DRAGON_ALL = [DRAGON.body, DRAGON.head, DRAGON.tail, ...DRAGON.fore, ...DRAGON.thighs];

/* ---------- أدوات الرسم ---------- */
function outlined(g, path, fill, w = 3.2) { g.fillStyle = fill; g.fill(path); g.lineWidth = w; g.strokeStyle = GLAZE.line; g.stroke(path); }
function strokes(g, list, w = 2.6, col = GLAZE.line) { g.lineWidth = w; g.strokeStyle = col; g.lineCap = "round"; for (const d of list) g.stroke(P(d)); }
function eye(g, [x, y], r = 9) {
  g.fillStyle = "#F8F1E2"; g.beginPath(); g.ellipse(x, y, r * 1.25, r * 0.8, -0.1, 0, TAU); g.fill();
  g.lineWidth = 2.4; g.strokeStyle = GLAZE.line; g.stroke();
  g.fillStyle = GLAZE.black; g.beginPath(); g.arc(x + r * 0.25, y, r * 0.55, 0, TAU); g.fill();
}
// خصلة شعر: «فاصلة» مثل نقش اللبدة البابلية (تنحني للخلف وللتحت)
function tuft(g, x, y, s, fill, dark) {
  g.beginPath(); g.moveTo(x, y);
  g.quadraticCurveTo(x - 15 * s, y - 7 * s, x - 21 * s, y + 9 * s);
  g.quadraticCurveTo(x - 9 * s, y + 6 * s, x, y);
  g.fillStyle = fill; g.fill(); g.lineWidth = 1.8; g.strokeStyle = dark; g.stroke();
}
// صفوف خصل داخل شكل (اللبدة)، من الوره للكدام حتى تتراكب مثل الأصل
function tufts(g, path, fill, dark, step = 21, s = 1) {
  const m = g.getTransform();   // isPointInPath يشتغل بإحداثيات الكانفس، فنحوّل النقطة
  for (let x = 610; x <= 880; x += step) for (let y = 40; y <= 360; y += step * 0.8) {
    const xx = x + ((Math.round(y / step) % 2) ? step / 2 : 0), q = m.transformPoint(new DOMPoint(xx, y));
    if (g.isPointInPath(path, q.x, q.y)) tuft(g, xx + 10 * s, y - 2, s, fill, dark);
  }
}
// شراشيب تتدلّى (حافة البطن)
function fringe(g, [a, b], fill, dark, n = 13, len = 22) {
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
    g.beginPath(); g.moveTo(x - 9, y - 4); g.quadraticCurveTo(x - 4, y + len * 0.6, x + 2, y + len); g.quadraticCurveTo(x + 4, y + len * 0.4, x + 9, y - 4); g.closePath();
    g.fillStyle = fill; g.fill(); g.lineWidth = 1.6; g.strokeStyle = dark; g.stroke();
  }
}
// خصل لولبية صغيرة (شعر ظهر الثور)
function curls(g, [a, b], col, n = 16) {
  g.lineWidth = 3; g.strokeStyle = col; g.lineCap = "round";
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t + 12;
    g.beginPath(); g.arc(x, y, 6, Math.PI * 0.2, Math.PI * 1.6); g.stroke();
  }
}
// حراشف (قشور) نص دائرية داخل شكل
function scales(g, path, col, step = 18) {
  g.save(); g.clip(path); g.lineWidth = 1.8; g.strokeStyle = col;
  for (let y = -10; y < 500; y += step * 0.7) for (let x = 150; x < 920; x += step) {
    const xx = x + ((Math.round(y / step) % 2) ? step / 2 : 0);
    g.beginPath(); g.arc(xx, y, step * 0.5, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  }
  g.restore();
}

/* ---------- رسم كل حيوان بمربع 1000×500 (وجهه لليمين) ---------- */
export function paintLion(g, v = 0) {
  const body = v ? GLAZE.yellow : GLAZE.white, mane = v ? "#C6612C" : GLAZE.yellow, dk = v ? "#7A3317" : "#8E5F18";
  g.lineJoin = "round"; g.lineCap = "round";
  // الذيل ورا الجسم
  g.lineWidth = 20; g.strokeStyle = GLAZE.line; g.stroke(P(LION.tail)); g.lineWidth = 14; g.strokeStyle = body; g.stroke(P(LION.tail));
  outlined(g, P(LION.tuft), mane, 2.6);
  outlined(g, P(LION.body), body);
  fringe(g, LION.belly, mane, dk, 16, 30);
  const mp = P(LION.mane); outlined(g, mp, mane, 3); tufts(g, mp, mane, dk, 24, 1.3);
  outlined(g, P(LION.ear), body, 2.6);
  outlined(g, P(LION.head), body, 3.2);
  outlined(g, P(LION.mouth), "#6E2417", 2.4); outlined(g, P(LION.tongue), GLAZE.red, 1.6);
  // أسنان
  g.fillStyle = "#FFF7E6"; g.strokeStyle = GLAZE.line; g.lineWidth = 1.3;
  for (const [x, y, d] of LION.teeth) { g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 6, y); g.lineTo(x, y + 13 * d); g.closePath(); g.fill(); g.stroke(); }
  strokes(g, LION.lines, 2.4); eye(g, LION.eye, 9);
}
export function paintBull(g) {
  const body = GLAZE.yellow, hair = GLAZE.turq, dk = "#1F5C78";
  g.lineJoin = "round"; g.lineCap = "round";
  g.lineWidth = 14; g.strokeStyle = GLAZE.line; g.stroke(P(BULL.tail)); g.lineWidth = 9; g.strokeStyle = body; g.stroke(P(BULL.tail));
  outlined(g, P(BULL.tuft), hair, 2.4);
  const bp = P(BULL.body); outlined(g, bp, body);
  for (const h of BULL.hooves) outlined(g, P(h), GLAZE.black, 2);
  fringe(g, BULL.belly, hair, dk, 14, 22);
  curls(g, BULL.dorsal, hair, 22);
  // خصل الرقبة والغبغب: صفوف لولبية زرگ مثل ثيران البوابة
  const [x0, y0, x1, y1] = BULL.neck, m = g.getTransform();
  g.save(); g.clip(bp); g.lineWidth = 3; g.strokeStyle = hair;
  for (let y = y0; y < y1; y += 22) for (let x = x0 + ((y / 22) % 2) * 11; x < x1; x += 22) {
    const q = m.transformPoint(new DOMPoint(x, y)); if (!g.isPointInPath(bp, q.x, q.y) || x + y * 0.55 < 820) continue;
    g.beginPath(); g.arc(x, y, 7, 0.3, Math.PI * 1.75); g.stroke();
  }
  g.restore();
  outlined(g, P(BULL.ear), body, 2.4);
  outlined(g, P(BULL.horn), GLAZE.cream, 2.8);
  strokes(g, BULL.lines, 2.4); eye(g, BULL.eye, 7.5);
}
export function paintDragon(g) {
  const body = GLAZE.white, sc = "#C9A13E";
  g.lineJoin = "round"; g.lineCap = "round";
  // رجول النسر (ورا): ساق بحراشف ومخالب طويلة
  for (const [x0, y0, x1, y1] of DRAGON.shanks) {
    g.lineWidth = 22; g.strokeStyle = GLAZE.line; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.lineWidth = 16; g.strokeStyle = GLAZE.yellow; g.stroke();
    g.lineWidth = 2; g.strokeStyle = GLAZE.yellow2; for (let t = 0.12; t < 1; t += 0.14) { const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; g.beginPath(); g.moveTo(x - 7, y); g.lineTo(x + 7, y + 2); g.stroke(); }
    g.lineWidth = 6; g.strokeStyle = GLAZE.black;
    for (const [dx, dy] of [[40, 24], [26, 24], [12, 24], [-18, 22]]) { g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(x1 + dx * 0.6, y1 + dy * 0.2, x1 + dx, y1 + dy); g.stroke(); }
  }
  const tp = P(DRAGON.tail); outlined(g, tp, body); scales(g, tp, sc, 15); g.lineWidth = 3; g.strokeStyle = GLAZE.line; g.stroke(tp);
  outlined(g, P(DRAGON.sting), GLAZE.yellow, 2.4);
  for (const d of DRAGON.thighs) { const p = P(d); outlined(g, p, body); scales(g, p, sc, 12); g.lineWidth = 3; g.strokeStyle = GLAZE.line; g.stroke(p); }
  // رجول الأسد (قدّام)
  for (const d of DRAGON.fore) outlined(g, P(d), body);
  const bp = P(DRAGON.body); outlined(g, bp, body); scales(g, bp, sc, 17); g.lineWidth = 3.2; g.strokeStyle = GLAZE.line; g.stroke(bp);
  // عرف الرقبة: لولبات
  g.lineWidth = 3.2; g.strokeStyle = GLAZE.yellow2;
  for (const [x, y] of DRAGON.crest) { g.beginPath(); g.arc(x - 12, y - 4, 10, 0.6, Math.PI * 1.9); g.stroke(); }
  outlined(g, P(DRAGON.horn), GLAZE.yellow, 2.6);
  const hp = P(DRAGON.head); outlined(g, hp, body); scales(g, hp, sc, 12); g.lineWidth = 3; g.strokeStyle = GLAZE.line; g.stroke(hp);
  g.lineWidth = 3.6; g.strokeStyle = GLAZE.red; g.stroke(P(DRAGON.tongue));
  strokes(g, DRAGON.lines, 2.4); eye(g, DRAGON.eye, 7);
}
// وردة بابلية: بتلات بيض ووسط أصفر (تتكرر بشرائط فوك وجوّه الأسود)
export function paintRosette(g, x, y, r) {
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU; g.save(); g.translate(x, y); g.rotate(a);
    g.beginPath(); g.ellipse(r * 0.55, 0, r * 0.42, r * 0.16, 0, 0, TAU);
    g.fillStyle = GLAZE.white; g.fill(); g.lineWidth = 1.3; g.strokeStyle = GLAZE.line; g.stroke(); g.restore();
  }
  g.beginPath(); g.arc(x, y, r * 0.3, 0, TAU); g.fillStyle = GLAZE.yellow; g.fill(); g.lineWidth = 1.8; g.strokeStyle = GLAZE.line; g.stroke();
  g.beginPath(); g.arc(x, y, r * 0.12, 0, TAU); g.fillStyle = GLAZE.ochre; g.fill();
}

/* ---------- الطابوق (الفواصل + اختلاف لون كل طابوقة) ---------- */
// pxm = بكسل لكل متر. صف = 8.5 سم، طابوقة = 33 سم، وكل صف يزحف نص طابوقة.
function bricks(g, w, h, pxm, base, seed, amt = 0.07, joint = "rgba(20,14,10,.55)") {
  const r = rng(seed), ch = 0.085 * pxm, bw = 0.33 * pxm;
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let row = 0, y = 0; y < h; row++, y += ch) {
    const off = (row % 2) * bw / 2;
    for (let x = -off; x < w; x += bw) {
      const k = (r() - 0.5) * amt;
      g.fillStyle = k > 0 ? `rgba(255,255,255,${k})` : `rgba(0,0,0,${-k})`;
      g.fillRect(x, y, bw, ch);
    }
  }
  joints(g, w, h, pxm, joint);
}
function joints(g, w, h, pxm, col = "rgba(20,14,10,.5)", lw = 0) {
  const ch = 0.085 * pxm, bw = 0.33 * pxm; g.fillStyle = col; lw = lw || Math.max(1, pxm * 0.008);
  for (let row = 0, y = 0; y < h; row++, y += ch) {
    g.fillRect(0, Math.round(y), w, lw);
    const off = (row % 2) * bw / 2;
    for (let x = -off; x < w; x += bw) g.fillRect(Math.round(x), y, lw, ch);
  }
}
// ارتفاع النقش (A): الفواصل غاطسة، والحيوانات بارزة (حسب الشفافية بعد تنعيم)
function heightFrom(colorCanvas, mask, pxm) {
  const w = colorCanvas.width, h = colorCanvas.height, out = mk(w, h), o = out.getContext("2d");
  o.fillStyle = "#606060"; o.fillRect(0, 0, w, h);                       // السطح
  if (mask) { o.filter = `blur(${Math.max(1.5, pxm * 0.012)}px)`; o.drawImage(mask, 0, 0); o.filter = "none"; }   // البروز
  joints(o, w, h, pxm, "#1A1A1A", Math.max(1.5, pxm * 0.01));             // الفواصل
  return out;
}
// A = الارتفاع؛ وخطوط الحفر الغامقة (حدود الحيوان وتفاصيله) تنزل شوية — مثل القالب الأصلي
function pack(color, height) {
  const w = color.width, h = color.height, c = color.getContext("2d"), cd = c.getImageData(0, 0, w, h);
  const hd = height.getContext("2d").getImageData(0, 0, w, h).data, d = cd.data;
  for (let i = 0; i < d.length; i += 4) {
    let a = hd[i]; const lum = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
    if (lum < 46 && a > 110) a = Math.max(96, a - 70);
    d[i + 3] = a;
  }
  c.putImageData(cd, 0, 0); return color;
}
// قناع الحيوان (أبيض على شفاف) للبروز
function maskOf(w, h, fn) { const m = mk(w, h), g = m.getContext("2d"); fn(g, true); return m; }

/* ---------- 🧱 شريط الأسود (جدار شارع الموكب): أسدين بالعرض (أبيض/أصفر) ووردات فوك وجوّه ---------- */
// العرض = 2 × 2.6 م، الارتفاع = 2.6 م. يتكرر على طول الجدار.
export function friezeTexture(W = 1024) {
  const H = W / 2, pxm = W / 5.2, c = mk(W, H), g = c.getContext("2d");
  bricks(g, W, H, pxm, GLAZE.peacock, 7, 0.08);
  const band = (y0) => { const r = 0.155 * pxm; for (let x = r * 1.25; x < W; x += r * 2.5) paintRosette(g, x, y0 + r * 1.06, r); };
  const lionAt = (i, v, gg) => { gg.save(); gg.translate(i * W / 2 + pxm * 0.15, H - pxm * 0.42 - pxm * 1.15); gg.scale(pxm * 2.3 / 1000, pxm * 1.15 / 500); v === -1 ? (gg.fillStyle = "#fff", gg.fill(P(LION.body)), gg.fill(P(LION.mane)), gg.fill(P(LION.head))) : paintLion(gg, v); gg.restore(); };
  band(H - pxm * 0.36); band(pxm * 0.42);
  lionAt(0, 0, g); lionAt(1, 1, g);
  joints(g, W, H, pxm, "rgba(20,14,10,.42)");
  const m = maskOf(W, H, (gg) => { lionAt(0, -1, gg); lionAt(1, -1, gg); });
  return pack(c, heightFrom(c, m, pxm));
}
/* ---------- 🏛️ واجهة البوابة: صف ثيران وصف تنانين (يتكرر) ---------- */
// العرض 5.2 م (حيوانين)، الارتفاع 5.2 م (صفّين).
export function gateTexture(W = 1024) {
  const pxm = W / 5.2, c = mk(W, W), g = c.getContext("2d");
  bricks(g, W, W, pxm, GLAZE.lapis, 11, 0.09);
  const at = (row, i, kind, gg, mask) => {
    gg.save(); gg.translate(i * W / 2 + pxm * 0.25, row * W / 2 + pxm * 0.55); gg.scale(pxm * 2.1 / 1000, pxm * 1.4 / 500);
    if (mask) { gg.fillStyle = "#fff"; for (const d of (kind === "b" ? [BULL.body, BULL.horn] : DRAGON_ALL)) gg.fill(P(d)); }
    else kind === "b" ? paintBull(gg) : paintDragon(gg);
    gg.restore();
  };
  for (const i of [0, 1]) { at(0, i, "b", g); at(1, i, "d", g); }
  joints(g, W, W, pxm, "rgba(10,10,30,.45)");
  const m = maskOf(W, W, (gg) => { for (const i of [0, 1]) { at(0, i, "b", gg, 1); at(1, i, "d", gg, 1); } });
  return pack(c, heightFrom(c, m, pxm));
}
/* ---------- قطع صغيرة تتكرر ---------- */
export function glazeTexture(W = 512, col = GLAZE.lapis, seed = 3) {   // 1.32 × 0.66 م
  const H = W / 2, pxm = W / 1.32, c = mk(W, H), g = c.getContext("2d");
  bricks(g, W, H, pxm, col, seed, 0.1);
  return pack(c, heightFrom(c, null, pxm));
}
export function plainBrickTexture(W = 512) {   // طابوق مفخور بدون تزجيج (الأسوار العادية)
  const H = W / 2, pxm = W / 1.32, c = mk(W, H), g = c.getContext("2d"), r = rng(5);
  bricks(g, W, H, pxm, "#B98E5E", 9, 0.09, "rgba(40,28,18,.45)");
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,240,210" : "60,40,20"},${r() * 0.12})`; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); }
  return pack(c, heightFrom(c, null, pxm));
}
export function rosetteBandTexture(W = 1024) {   // شريط وردات (5.2 × 0.65 م) لحواف البوابة
  const H = W / 8, pxm = W / 5.2, c = mk(W, H), g = c.getContext("2d");
  bricks(g, W, H, pxm, GLAZE.lapis, 13, 0.08);
  const r = 0.155 * pxm; for (let x = r * 1.25; x < W; x += r * 2.5) paintRosette(g, x, H / 2, r);
  joints(g, W, H, pxm, "rgba(10,10,30,.45)");
  return pack(c, heightFrom(c, null, pxm));
}
// الرصيف: بلاط حجر جيري بالنص (≈1.05 م) — 2×2 بلاطة بالقطعة
export function pavingTexture(W = 512) {
  const c = mk(W, W), g = c.getContext("2d"), r = rng(21), s = W / 2;
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const L = 172 + (r() - 0.5) * 20; g.fillStyle = `rgb(${L},${L - 12},${L - 34})`; g.fillRect(i * s, j * s, s, s);
    for (let k = 0; k < 260; k++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,250,235" : "90,75,55"},${r() * 0.12})`; g.beginPath(); g.arc(i * s + r() * s, j * s + r() * s, 1 + r() * 6, 0, TAU); g.fill(); }
  }
  g.strokeStyle = "rgba(60,48,32,.7)"; g.lineWidth = W / 160;
  for (const k of [0, s, W]) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, W); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(W, k); g.stroke(); }
  const hc = mk(W, W), hg = hc.getContext("2d"); hg.fillStyle = "#808080"; hg.fillRect(0, 0, W, W);
  hg.strokeStyle = "#202020"; hg.lineWidth = W / 90;
  for (const k of [0, s, W]) { hg.beginPath(); hg.moveTo(k, 0); hg.lineTo(k, W); hg.stroke(); hg.beginPath(); hg.moveTo(0, k); hg.lineTo(W, k); hg.stroke(); }
  return pack(c, hc);
}
// البريشيا (حجر أحمر بعروق بيض) — حواف الشارع
export function brecciaTexture(W = 256) {
  const c = mk(W, W), g = c.getContext("2d"), r = rng(33);
  g.fillStyle = "#74362B"; g.fillRect(0, 0, W, W);
  for (let k = 0; k < 120; k++) { g.fillStyle = `rgba(${r() > 0.6 ? "220,200,185" : "70,30,22"},${0.15 + r() * 0.3})`; g.beginPath(); const x = r() * W, y = r() * W; g.moveTo(x, y); for (let q = 0; q < 4; q++) g.lineTo(x + (r() - 0.5) * 40, y + (r() - 0.5) * 40); g.closePath(); g.fill(); }
  g.strokeStyle = "rgba(240,230,220,.5)"; g.lineWidth = 1.2;
  for (let k = 0; k < 14; k++) { g.beginPath(); let x = r() * W, y = r() * W; g.moveTo(x, y); for (let q = 0; q < 6; q++) { x += (r() - 0.5) * 50; y += (r() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); }
  g.strokeStyle = "rgba(40,20,14,.8)"; g.lineWidth = 3; g.strokeRect(0, 0, W, W);
  const hc = mk(W, W), hg = hc.getContext("2d"); hg.fillStyle = "#7A7A7A"; hg.fillRect(0, 0, W, W); hg.strokeStyle = "#202020"; hg.lineWidth = 6; hg.strokeRect(0, 0, W, W);
  return pack(c, hc);
}
// 📜 لوح النقش (3.6 × 4 م): طابوق أزرق وسطور بيض بشكل المسماري — تمثيل لشكل النص من بعيد
// (مو حروفه الحقيقية؛ النص الحقيقي بالحروف اللاتينية بالبطاقة، من ORACC)
export function plaqueTexture(W = 512) {
  const c = mk(W, W), g = c.getContext("2d"), r = rng(60), pxm = W / 3.6;
  bricks(g, W, W, pxm, GLAZE.lapis2, 17, 0.07);
  const m = W * 0.05; g.strokeStyle = "rgba(238,230,211,.9)"; g.lineWidth = W * 0.008; g.strokeRect(m, m, W - 2 * m, W - 2 * m);
  const rows = 30, lh = (W - 4 * m) / rows; g.fillStyle = GLAZE.white;
  for (let i = 0; i < rows; i++) {
    let x = W - 2 * m; const y = 2 * m + i * lh + lh * 0.5;
    while (x > 2 * m + 6) {
      const n = 1 + Math.floor(r() * 4);
      for (let k = 0; k < n; k++) {
        const s = lh * (0.22 + r() * 0.12), kind = r();
        g.beginPath();
        if (kind < 0.55) { g.moveTo(x, y - s * 0.5); g.lineTo(x - s * 0.7, y); g.lineTo(x, y + s * 0.5); g.closePath(); g.fill(); g.fillRect(x - s * 2.2, y - 0.7, s * 1.6, 1.4); x -= s * 2.4; }
        else if (kind < 0.85) { g.moveTo(x - s * 0.5, y - s * 0.6); g.lineTo(x + s * 0.5, y - s * 0.6); g.lineTo(x, y); g.closePath(); g.fill(); g.fillRect(x - 0.7, y - s * 0.4, 1.4, s * 1.0); x -= s * 1.3; }
        else { g.moveTo(x, y - s * 0.6); g.lineTo(x - s * 0.9, y); g.lineTo(x, y + s * 0.6); g.lineTo(x - s * 0.35, y); g.closePath(); g.fill(); x -= s * 1.2; }
      }
      x -= lh * (0.35 + r() * 0.6);
    }
  }
  joints(g, W, W, pxm, "rgba(10,10,30,.35)");
  return pack(c, heightFrom(c, null, pxm));
}
// خشب الأرز (أبواب البوابة وسقفها — حسب نقش نبوخذنصّر)
export function cedarTexture(W = 256) {
  const H = W * 2, c = mk(W, H), g = c.getContext("2d"), r = rng(44);
  const pl = W / 4;
  for (let i = 0; i < 4; i++) {
    const L = 0.9 + r() * 0.2; g.fillStyle = `rgb(${Math.round(112 * L)},${Math.round(62 * L)},${Math.round(38 * L)})`; g.fillRect(i * pl, 0, pl, H);
    for (let k = 0; k < 40; k++) { g.strokeStyle = `rgba(40,18,8,${0.1 + r() * 0.2})`; g.lineWidth = 1 + r() * 1.5; g.beginPath(); const x = i * pl + r() * pl; g.moveTo(x, 0); g.bezierCurveTo(x + (r() - 0.5) * 8, H * 0.3, x + (r() - 0.5) * 8, H * 0.7, x + (r() - 0.5) * 6, H); g.stroke(); }
    g.fillStyle = "rgba(20,8,4,.75)"; g.fillRect(i * pl, 0, 2, H);
  }
  const hc = mk(W, H), hg = hc.getContext("2d"); hg.fillStyle = "#808080"; hg.fillRect(0, 0, W, H); hg.fillStyle = "#303030"; for (let i = 0; i < 4; i++) hg.fillRect(i * pl, 0, 3, H);
  return pack(c, hc);
}
