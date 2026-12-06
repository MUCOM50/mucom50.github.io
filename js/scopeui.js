// 🔬 لوحة المايكروسكوب المشتركة — المختبر (studylab) والامتحان التجريبي بخانة الامتحان (examhub)
// العين + العدسات 4x·10x·40x + عجلات coarse/fine/الضوء + الـ iris + سحب العيّنة + إمالة التلفون + أصوات المختبر.
// المحرّك نفسه (WebGL: العمق والفوكس) بـ scope3d.js، وإذا التلفون ما يدعمه نرجع لنسخة بسيطة بنفس الأزرار.
export const OBJ_LBL = ["4x", "10x", "40x"];

/* ---------- أصوات المختبر (تتولّد بالتلفون): جرس المحطة، نقرة برج العدسات، تكّات — تتبع إعداد «المؤثرات» ---------- */
let FXON = null;
export async function sfx(kind) {
  try {
    if (FXON === null) FXON = await import("./ambient.js").then((m) => m.settings().fx !== false).catch(() => true);
    if (!FXON) return;
    const SND = await import("./soundscape.js"), c = SND.audio(), t = c.currentTime + 0.01, out = c.createGain(); out.gain.value = 0.8; out.connect(c.destination);
    if (kind === "bell" || kind === "bell2") {
      const ring = (t0) => [[880, 0.2, 1.9], [1318.5, 0.1, 1.4], [2093, 0.045, 0.9], [2794, 0.025, 0.5]].forEach(([hz, v, dur]) => { const o = c.createOscillator(), g = c.createGain(); o.type = "sine"; o.frequency.value = hz; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.connect(g).connect(out); o.start(t0); o.stop(t0 + dur + 0.05); });
      ring(t); if (kind === "bell2") ring(t + 0.34);
      return;
    }
    const len = Math.floor(c.sampleRate * 0.03), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 6);
    const hit = (t0, hz, v) => { const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = buf; f.type = "bandpass"; f.frequency.value = hz; f.Q.value = 2.2; g.gain.value = v; n.connect(f).connect(g).connect(out); n.start(t0); };
    if (kind === "click") { hit(t, 2400, 0.9); hit(t + 0.05, 1700, 0.55); } else if (kind === "tick") hit(t, 3600, 0.16); else hit(t, 1150, 0.45);
  } catch {}
}
export const buzz = (ms) => { if (navigator.vibrate) try { navigator.vibrate(ms); } catch {} };

/* ---------- نسخة بسيطة إذا التلفون ما يدعم WebGL (نفس الأزرار، بدون العمق) ---------- */
export function cssScope(host, src, init) {
  const el = document.createElement("div"); el.className = "sl-slide"; el.style.backgroundImage = `url('${src}')`; host.appendChild(el);
  const Z = [1, 1.9, 3.2], KB = [6, 13, 26], best = 0.21, st = { f: best, l: 0.62, a: 0.75, o: 0, px: 0, py: 0, ...init };
  const paint = () => { const w = host.clientWidth || 300, bl = Math.min(9, Math.abs(st.f - best) * KB[st.o]); el.style.filter = `blur(${bl.toFixed(2)}px) brightness(${(0.35 + st.l * 0.95).toFixed(2)})`; el.style.transform = `translate(${(-st.px * w * Z[st.o]).toFixed(1)}px,${(st.py * w * Z[st.o]).toFixed(1)}px) scale(${Z[st.o]})`; };
  const api = { st, best, set(p) { Object.assign(st, p); paint(); }, pan(dx, dy) { const k = 1 / ((host.clientWidth || 300) * Z[st.o]); st.px -= dx * k; st.py += dy * k; paint(); }, fling() {}, objective(o, done) { st.o = o; paint(); if (done) done(); }, blurPx() { return Math.abs(st.f - best) * KB[st.o]; }, sharp() { return api.blurPx() < 0.9; }, redraw: paint, dispose() {} };
  paint(); return api;
}
// المايكروسكوب داخل العين: WebGL، وإذا ما ضبط النسخة البسيطة
export async function mount(eye, src, init) {
  const SM = await import("./scope3d.js").catch(() => null);
  const sc = SM ? await SM.mountScope(eye, src, init).catch((e) => (console.warn(e), null)) : null;
  return sc || (eye.isConnected ? cssScope(eye, src, init) : null);
}
export const prefetch = (src) => import("./scope3d.js").then((m) => m.prefetch(src)).catch(() => {});
export const release = () => import("./scope3d.js").then((m) => m.destroyScope()).catch(() => {});

/* ---------- الشكل ---------- */
export const eyeHtml = (id = "sc-eye") => `<div class="sc-eye" id="${id}"><i class="sc-ptr"></i><i class="sc-cup"></i></div>`;
// lite: بدون iris والعصا (الامتحان التجريبي — العيّنة تنسحب بالإصبع)
export function panelHtml(o0 = 0, a0 = 0.75, { lite = false } = {}) {
  return `<div class="sc-pan${lite ? " lite" : ""}">
      <div class="sc-obj" id="sc-obj">${OBJ_LBL.map((t, n) => `<button data-o="${n}" class="o${n} ${n === o0 ? "on" : ""}" aria-label="عدسة ${t}"><i></i><b dir="ltr">${t}</b></button>`).join("")}<button class="sc-c" id="sc-c" aria-label="رجّع السلايد لنص الحقل">⌖</button></div>
      <div class="sc-row">
        <div class="sc-whl" id="sc-co" role="slider" aria-label="Coarse focus"><div class="sc-cyl"></div><span dir="ltr">COARSE</span></div>
        <div class="sc-whl" id="sc-fi" role="slider" aria-label="Fine focus"><div class="sc-cyl fine"></div><span dir="ltr">FINE</span></div>
        ${lite ? `<div class="sc-whl" id="sc-li" role="slider" aria-label="الضوء"><div class="sc-cyl lt"></div><span>💡 LIGHT</span></div>` : ""}
      </div>
      ${lite ? "" : `<div class="sc-row">
        <div class="sc-whl" id="sc-li" role="slider" aria-label="الضوء"><div class="sc-cyl lt"></div><span>💡 LIGHT</span></div>
        <label class="sc-ir"><span dir="ltr">IRIS</span><input type="range" id="sc-ir" min="10" max="100" value="${Math.round(a0 * 100)}"></label>
        <div class="sl-joy sc-joy" id="sl-joy" aria-label="حرّك السلايد"><b></b><i class="n"></i><i class="e"></i><i class="s"></i><i class="w"></i></div>
      </div>`}
    </div>`;
}

/* ---------- الربط: يرجّع دالة تفك كل المستمعات ---------- */
export function wire(root, eye, sc, { onChange = () => {} } = {}) {
  const q = (s) => root.querySelector(s), qa = (s) => [...root.querySelectorAll(s)];
  const live = () => eye.isConnected;
  // عجلات المايكروسكوب (تسحبها يمين/يسار): الـ coarse سريع، الـ fine بطيء ودقيق، والضوء
  const wheel = (el, onD, tickEvery) => { if (!el) return; const cyl = el.firstElementChild; let lx = null, rot = 0, acc = 0;
    el.onpointerdown = (e) => { lx = e.clientX; el.setPointerCapture(e.pointerId); el.classList.add("on"); };
    el.onpointermove = (e) => { if (lx == null) return; const dx = e.clientX - lx; lx = e.clientX; rot += dx; cyl.style.backgroundPosition = `0 0,${rot.toFixed(1)}px 0`; onD(dx); onChange(); if (tickEvery) { acc += Math.abs(dx); if (acc > tickEvery) { acc = 0; sfx("tick"); buzz(2); } } };
    el.onpointerup = el.onpointercancel = () => { lx = null; el.classList.remove("on"); };
  };
  wheel(q("#sc-co"), (dx) => sc.set({ f: sc.st.f + dx * 0.0085 }), 16);
  wheel(q("#sc-fi"), (dx) => sc.set({ f: sc.st.f + dx * 0.0009 }));
  wheel(q("#sc-li"), (dx) => sc.set({ l: Math.max(0.05, Math.min(1, sc.st.l + dx * 0.0035)) }));
  const ir = q("#sc-ir"); if (ir) ir.oninput = (e) => { sc.set({ a: +e.target.value / 100 }); onChange(); };
  eye.addEventListener("wheel", (e) => { e.preventDefault(); sc.set({ f: sc.st.f - e.deltaY * 0.0004 }); onChange(); }, { passive: false });
  // العدسات: البرج يدور (نقرة + الحقل يعتم لحظة)
  qa("#sc-obj [data-o]").forEach((y) => (y.onclick = () => { const o = +y.dataset.o; if (o === sc.st.o) return; sfx("click"); buzz(10); sc.objective(o, onChange); qa("#sc-obj [data-o]").forEach((z) => z.classList.toggle("on", z === y)); }));
  const c = q("#sc-c"); if (c) c.onclick = () => { const t = sc.st.o && sc.tgt ? sc.tgt : { px: 0, py: 0 }; sc.set({ px: t.px, py: t.py }); onChange(); };
  // سحب الصورة نفسها (ويكمل يتزحلق شوية من تترك)
  let drag = null;
  eye.onpointerdown = (e) => { drag = { x: e.clientX, y: e.clientY, t: performance.now(), vx: 0, vy: 0 }; eye.setPointerCapture(e.pointerId); eye.classList.add("grab"); };
  eye.onpointermove = (e) => { if (!drag) return; const now = performance.now(), dx = e.clientX - drag.x, dy = e.clientY - drag.y, dt = Math.max(8, now - drag.t); drag.vx = dx / dt * 16; drag.vy = dy / dt * 16; drag.x = e.clientX; drag.y = e.clientY; drag.t = now; sc.pan(dx, dy); };
  eye.onpointerup = eye.onpointercancel = () => { if (drag && performance.now() - drag.t < 60) sc.fling(drag.vx, drag.vy); drag = null; eye.classList.remove("grab"); };
  // المنصة الميكانيكية: الصورة تمشي عكس العصا (مثل المايكروسكوب الحقيقي، العدسات تقلب الصورة)
  let raf = 0; const joy = q("#sl-joy");
  if (joy) { const knob = joy.firstElementChild; let jv = null;
    const loop = () => { if (!jv || !live()) return; sc.pan(-jv.x * 0.09, -jv.y * 0.09); raf = requestAnimationFrame(loop); };
    const jset = (e) => { const r = joy.getBoundingClientRect(), RR = r.width / 2 - 16; let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const dd = Math.hypot(dx, dy); if (dd > RR) { dx *= RR / dd; dy *= RR / dd; } jv = { x: dx, y: dy }; knob.style.transform = `translate(${dx}px,${dy}px)`; };
    joy.onpointerdown = (e) => { joy.setPointerCapture(e.pointerId); jset(e); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); buzz(6); };
    joy.onpointermove = (e) => { if (jv) jset(e); };
    joy.onpointerup = joy.onpointercancel = () => { jv = null; cancelAnimationFrame(raf); knob.style.transform = ""; };
  }
  // إمالة التلفون = عينك تتحرك على العدسة: ظل هلالي من جهة، والغبار يتحرك غير العيّنة (عمق)
  const dz = (v, z) => (Math.abs(v) < z ? 0 : v - Math.sign(v) * z);
  const tilt = (e) => { if (!live()) return off(); if (e.gamma == null) return; sc.set({ ex: Math.max(-1, Math.min(1, dz(e.gamma, 14) / 26)), ey: Math.max(-1, Math.min(1, -dz(e.beta - 50, 18) / 26)) }); };
  addEventListener("deviceorientation", tilt);
  const off = () => { removeEventListener("deviceorientation", tilt); cancelAnimationFrame(raf); };
  return off;
}
