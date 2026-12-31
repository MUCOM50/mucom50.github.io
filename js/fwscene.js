// 🏛️ كلية الطب بالليل — خلفية الألعاب النارية (طلب حسن 2026-12-11: «اريد هاي الصورة تصير خلفية … واقعية و 3D»):
//  صورة الكلية الحقيقية (القبة والأروقة والحديقة) محوّلة لليل — v2 (حسن 22:25: «الاضواء هواي»): ليل حقيقي بكم ضوه بس
//  (فوانيس الرواق، ضوّين على الحايط، والطابق الأرضي)، والانفجارات هي اللي تضوّي الحيطان بلونها.
//  الطبقات: السما والألعاب البعيدة ← البناية ← الألعاب القدامية (.nf-fx2) ← الشجيرات القريبة. تميّل التلفون = كل طبقة
//  تتحرك بمقدار يختلف (3D). الصور ثابتة وتتخزن بالتلفون (ولا طلب لـ Firebase).
//  الصور تنبني من صورة حسن بسكربت (خارج المستودع)؛ أي تغيير بيها = اسم جديد (-v2) حتى الكاش ما يعطي القديمة.
const SRC = { bld: "img/fw/college-night-v2.webp", near: "img/fw/college-near-v2.webp", lit: "img/fw/college-lit-v2.webp" };
// حجم الصورة، أول صف للشجيرات القريبة، وخط السطوح (أول صف بناية لكل 12 بكسل — بالألف من الطول)، ورأس القبة
const META = {
  w: 1080, h: 1440, nearTop: 0.609, dome: [0.5304, 0.2021],
  sky: [94, 97, 99, 101, 103, 106, 108, 110, 112, 115, 117, 119, 122, 124, 126, 128, 131, 133, 136, 138, 140, 142, 144, 147, 149, 151, 153, 156, 295, 295, 296, 299, 288, 276, 267, 260, 254, 247, 242, 236, 232, 228, 224, 221, 217, 215, 213, 205, 201, 199, 201, 203, 206, 214, 215, 218, 222, 224, 228, 233, 238, 242, 247, 251, 262, 266, 265, 262, 261, 260, 260, 265, 262, 231, 219, 219, 218, 217, 216, 215, 213, 212, 211, 210, 210, 208, 207, 206, 205, 203],
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const reduce = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
const load = (src) => new Promise((res, rej) => { const i = new Image(); i.decoding = "async"; i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => res(i)); i.onerror = rej; i.src = src; });
// تحميل مسبق (من بطاقة الرئيسية ليلة 31/12) حتى الصفحة تفتح والصور جاهزة
export function prefetchScene() { try { for (const k in SRC) { const i = new Image(); i.decoding = "async"; i.src = SRC[k]; } } catch {} }

export function Scene(page) {
  const fx = page.querySelector(".nf-fx");
  const wrap = document.createElement("div"); wrap.className = "nf-scene"; wrap.setAttribute("aria-hidden", "true");
  wrap.innerHTML = `<canvas class="nf-side" width="64" height="85"></canvas><div class="nf-l1"><img class="nf-bld" alt="" draggable="false"><canvas class="nf-lit" hidden></canvas></div><canvas class="nf-fx2"></canvas><div class="nf-l2"><img class="nf-near" alt="" draggable="false"></div>`;
  (fx || page.firstChild).after(wrap);
  const l1 = wrap.querySelector(".nf-l1"), l2 = wrap.querySelector(".nf-l2"), side = wrap.querySelector(".nf-side"), fx2 = wrap.querySelector(".nf-fx2");
  const lc = wrap.querySelector(".nf-lit"), g = lc.getContext("2d");
  let ok = false, dead = false, IMG = null, litOn = false, LQ = { lit: 1.5e5, off: false }, baked = null, litT = 0;
  let Lx = { s: 1, pw: 1, ph: 1, tx: 0, ty: 0, W: 1, H: 1, A1: 8, A2: 18 };
  const cur = { px: 0, py: 0, look: 0, x1: 0, y1: 0, x2: 0, y2: 0, fx: 0, fy: 0 };
  let lookT = 0, lookFrom = 0, lookAt = 0, lookDur = 1;
  const tilt = { ok: false, x: 0, y: 0, at: 0, bg: null, bb: null, last: 0 }, nudge = { x: 0, y: 0 };
  const LT = [];
  const ready = Promise.all([load(SRC.bld), load(SRC.near), load(SRC.lit)]).then(([b, n, l]) => {
    if (dead) return false;
    IMG = { b, n, l };
    ok = true; size(); requestAnimationFrame(() => wrap.classList.add("on"));
    return true;
  }).catch(() => false);

  // المقاس: الصورة أعرض من الشاشة شوية (حتى الحركة ما تبيّن حافة)، تحتها على الأرض، ورأس القبة حوالي 40% من الطول
  function size() {
    const r = page.getBoundingClientRect(), W = Math.max(1, r.width), H = Math.max(1, r.height);
    let s = Math.max((W * 1.12) / META.w, (H * 0.6) / META.h); s = Math.min(s, (H * 1.6) / META.h);
    const pw = META.w * s, ph = META.h * s, tx = (W - pw) / 2, ty = Math.max(H - ph * 0.975, 0.4 * H - META.dome[1] * ph);
    const A1 = clamp(W * 0.022, 6, 16);
    Lx = { s, pw, ph, tx, ty, W, H, A1, A2: A1 * 2.3, LU1: H * 0.13, LU2: H * 0.2 };
    l1.style.cssText = `left:${tx}px;top:${ty}px;width:${pw}px;height:${ph}px`;
    const nt = META.nearTop * ph; l2.style.cssText = `left:${tx}px;top:${ty + nt}px;width:${pw}px;height:${ph - nt}px`;
    const wide = pw < W + 2 * A1; wrap.classList.toggle("wide", wide);
    side.style.cssText = wide ? `left:-40px;top:${ty}px;width:${W + 80}px;height:${ph}px` : "";
    bake(wide); fitLit();
    apply();
  }
  function fitLit() { // الضوء ناعم أصلاً ← لوحة صغيرة تكفي (سقفها حسب المستوى)
    const q = LQ.off ? 0 : Math.min(1, Math.sqrt(LQ.lit / (Lx.pw * Lx.ph)));
    lc.width = Math.max(2, Math.round(Lx.pw * q)); lc.height = Math.max(2, Math.round(Lx.ph * q)); litOn = false; lc.hidden = true;
  }
  // شاشة عريضة (آيباد/بالعرض): حواف الصورة تذوب، والجوانب نسخة مضبّبة. نرسمهن مرة وحدة بدل قناع وفلتر ينحسبون بكل إطار (چانت تثقّل الآيباد)
  function bake(wide) {
    if (!IMG || baked === wide) return; baked = wide;
    const ib = wrap.querySelector(".nf-bld"), inr = wrap.querySelector(".nf-near");
    wrap.querySelectorAll(".nf-bk").forEach((c) => c.remove()); ib.hidden = inr.hidden = wide;
    if (!wide) { ib.src = IMG.b.src; inr.src = IMG.n.src; return; }
    for (const [im, el] of [[IMG.b, l1], [IMG.n, l2]]) {
      const c = document.createElement("canvas"); c.className = "nf-bk"; c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext("2d"); x.drawImage(im, 0, 0);
      const e = x.createLinearGradient(0, 0, c.width, 0); e.addColorStop(0, "rgba(0,0,0,0)"); e.addColorStop(.07, "#000"); e.addColorStop(.93, "#000"); e.addColorStop(1, "rgba(0,0,0,0)");
      x.globalCompositeOperation = "destination-in"; x.fillStyle = e; x.fillRect(0, 0, c.width, c.height); el.prepend(c);
    }
    const s = side.getContext("2d"); s.clearRect(0, 0, 64, 85); s.imageSmoothingQuality = "high"; s.drawImage(IMG.b, 0, 0, 64, 85); s.globalCompositeOperation = "source-atop"; s.fillStyle = "rgba(4,5,16,.6)"; s.fillRect(0, 0, 64, 85); s.globalCompositeOperation = "source-over";
  }
  function apply() {
    l1.style.transform = `translate3d(${cur.x1.toFixed(2)}px,${cur.y1.toFixed(2)}px,0)`;
    l2.style.transform = `translate3d(${cur.x2.toFixed(2)}px,${cur.y2.toFixed(2)}px,0)`;
    fx2.style.transform = `translate3d(${cur.fx.toFixed(2)}px,${cur.fy.toFixed(2)}px,0)`; // الألعاب القدامية: بين البناية والشجيرات
  }

  // 📱 الميلان: أي زاوية تمسك بيها التلفون تصير «الوسط» بعد ثواني، والحركة الصغيرة هي اللي تحرّك الطبقات
  function onOri(e) {
    if (e.gamma == null || e.beta == null) return;
    let gx = e.gamma, by = e.beta;
    const ang = (screen.orientation && screen.orientation.angle) || +window.orientation || 0;
    if (ang === 90) [gx, by] = [by, -gx]; else if (ang === 270 || ang === -90) [gx, by] = [-by, gx]; else if (ang === 180) [gx, by] = [-gx, -by];
    const t = performance.now(), dt = tilt.last ? Math.min(0.2, (t - tilt.last) / 1000) : 0; tilt.last = t;
    if (tilt.bg == null) { tilt.bg = gx; tilt.bb = by; }
    const k = Math.min(1, dt / 3.5); tilt.bg += (gx - tilt.bg) * k; tilt.bb += (by - tilt.bb) * k;
    tilt.x = clamp((gx - tilt.bg) / 13, -1, 1); tilt.y = clamp((by - tilt.bb) / 13, -1, 1); tilt.at = t; tilt.ok = true;
  }
  let listening = false, asked = false;
  function listen() { if (listening || reduce()) return; listening = true; addEventListener("deviceorientation", onOri); }
  const needAsk = () => typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function";
  if (!needAsk()) listen();
  // آيفون: الإذن ينطلب بلمسة — أول ضغطة على السما (والصاروخ يطلع عادي)
  function askTilt() {
    if (!needAsk() || asked || listening || reduce()) return; asked = true;
    try { DeviceOrientationEvent.requestPermission().then((r) => { if (r === "granted") listen(); }).catch(() => {}); } catch {}
  }

  // 💡 ضوء الانفجارات على الحيطان: ألوان تنضاف بلون الانفجار، وتطفى خلال ثانية
  function light(x, y, c, a = 0.6, r = 1) {
    if (!ok || LQ.off) return;
    if (reduce()) a = Math.min(a, 0.5);
    if (LT.length >= 7) LT.shift();
    LT.push({ x, y, c: c || "255,220,170", a: Math.min(1, a), r });
    const tot = LT.reduce((t, l) => t + l.a, 0); if (tot > 1.25) for (const l of LT) l.a *= 1.25 / tot; // كذا انفجار سوية: ما تصير البناية بيضة
  }
  const sm = document.createElement("canvas"); sm.width = 48; sm.height = 64; const sg = sm.getContext("2d"); // الانفجارات كلها تنجمع بلوحة 48×64 وبعدين تتكبّر مرة وحدة
  function paintLit() {
    const cw = lc.width, ch = lc.height, k = 48 / Lx.pw, ky = 64 / Lx.ph, ox = Lx.tx + cur.x1, oy = Lx.ty + cur.y1;
    sg.globalCompositeOperation = "source-over"; sg.fillStyle = "#000"; sg.fillRect(0, 0, 48, 64); sg.globalCompositeOperation = "lighter";
    for (const l of LT) {
      const cx = (l.x - ox) * k, cy = (l.y - oy) * ky, R = 50 * l.r, a = l.a;
      const gr = sg.createRadialGradient(cx, cy, 0, cx, cy, R);
      gr.addColorStop(0, `rgba(${l.c},${a})`); gr.addColorStop(0.3, `rgba(${l.c},${a * 0.5})`); gr.addColorStop(0.65, `rgba(${l.c},${a * 0.16})`); gr.addColorStop(1, `rgba(${l.c},0)`);
      sg.fillStyle = gr; sg.fillRect(0, 0, 48, 64);
    }
    g.globalAlpha = 1; g.globalCompositeOperation = "copy"; g.imageSmoothingEnabled = true; g.drawImage(sm, 0, 0, cw, ch);
    g.globalCompositeOperation = "multiply"; g.drawImage(IMG.l, 0, 0, cw, ch);       // كل نقطة تعكس حسب لونها (الحجر أكثر من الزرع)
    g.globalCompositeOperation = "destination-in"; g.drawImage(IMG.b, 0, 0, cw, ch); // بس على البناية (السما تبقى)
    g.globalCompositeOperation = "source-over"; litOn = true; if (lc.hidden) lc.hidden = false;
  }

  // كل فريم (من حلقة السما نفسها): الحركة + الضوء
  function frame(dt, t) {
    if (!ok) return;
    let gx, gy;
    if (tilt.ok && t - tilt.at < 1500) { gx = tilt.x; gy = tilt.y; }
    else if (reduce()) { gx = 0; gy = 0; }
    else { gx = Math.sin(t / 1000 * 0.23) * 0.42; gy = Math.sin(t / 1000 * 0.16 + 1.3) * 0.28; }
    const dn = Math.exp(-dt * 0.9); nudge.x *= dn; nudge.y *= dn;
    const f = Math.min(1, dt * 3.2);
    cur.px += (clamp(gx + nudge.x, -1.2, 1.2) - cur.px) * f; cur.py += (clamp(gy + nudge.y, -1.2, 1.2) - cur.py) * f;
    if (lookAt) { const e = Math.min(1, (t - lookAt) / lookDur), ee = e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; cur.look = lookFrom + (lookT - lookFrom) * ee; if (e >= 1) lookAt = 0; }
    const A1 = Lx.A1, A2 = Lx.A2;
    cur.x1 = -cur.px * A1; cur.y1 = -cur.py * A1 * 0.55 + cur.look * Lx.LU1;
    cur.x2 = -cur.px * A2; cur.y2 = -cur.py * A2 * 0.55 + cur.look * Lx.LU2;
    cur.fx = -cur.px * (A1 + A2) / 2; cur.fy = -cur.py * (A1 + A2) / 2 * 0.55; // بس الميلان (مو حركة الكاميرا للسما)
    apply();
    if (LT.length) {
      const d = Math.exp(-dt * 1.35);
      for (let i = LT.length - 1; i >= 0; i--) { LT[i].a *= d; if (LT[i].a < 0.012) LT.splice(i, 1); }
      if (t - litT > 40) { litT = t; paintLit(); } // 25 مرة بالثانية تكفي للضوء
    } else if (litOn) { litOn = false; lc.hidden = true; }
  }
  // خط السطوح على الشاشة (بعد الحركة): الصواريخ تنفجر فوقه
  function roof(x) {
    if (!ok) return null;
    const u = (x - Lx.tx - cur.x1) / Lx.s / 12, n = META.sky.length;
    const i = clamp(Math.floor(u), 0, n - 1), j = clamp(i + 1, 0, n - 1), fr = clamp(u - i, 0, 1);
    const v = (META.sky[i] * (1 - fr) + META.sky[j] * fr) / 1000;
    return Lx.ty + cur.y1 + v * Lx.ph;
  }
  // أعلى نقطة بالسطوح بين x0 و x1 (أو بعد «الكاميرا تطلع للسما» إذا after=true)
  function top(x0 = 0, x1 = Lx.W, after = false) {
    if (!ok) return null;
    let m = Infinity; for (let x = x0; x <= x1; x += 8) m = Math.min(m, roof(x));
    return after ? m + (1 - cur.look) * Lx.LU1 : m;
  }
  return {
    ready, size, frame, light, roof, top, askTilt, front: fx2,
    fOff: () => ({ x: cur.fx, y: cur.fy }),
    get ok() { return ok; },
    set level(v) { LQ = v; if (v.off) LT.length = 0; if (ok) fitLit(); },
    nudge(x, y) { if (!ok || reduce()) return; nudge.x = clamp(nudge.x + (x / Lx.W - 0.5) * 0.7, -1, 1); nudge.y = clamp(nudge.y + (y / Lx.H - 0.45) * 0.35, -1, 1); },
    // «الكاميرا تطلع للسما»: البناية تنزل شوية حتى اللوحة والكتابة يبينن بالسما (بعد 12 بالليل)
    look(v, ms = 2600) { if (!ok) { cur.look = v; return; } lookFrom = cur.look; lookT = v; lookDur = Math.max(1, reduce() ? 1 : ms); lookAt = performance.now(); },
    destroy() { dead = true; removeEventListener("deviceorientation", onOri); wrap.remove(); },
  };
}
