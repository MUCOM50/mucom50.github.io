// 🎵 أصوات وموسيقى الدراسة — كلها تتولّد بالتلفون (Web Audio): ماكو ملفات، ماكو إنترنت، ماكو استهلاك
// مطر · أمواج · مدفأة · كافيه · بيانو هادي · Ambient · Lo-fi · Binaural (تركيز) · Brown noise
export const SOUNDS = [
  { k: "rain", i: "🌧️", t: "مطر" },
  { k: "piano", i: "🎹", t: "بيانو هادي" },
  { k: "lofi", i: "🎧", t: "Lo-fi" },
  { k: "pad", i: "🌌", t: "Ambient" },
  { k: "waves", i: "🌊", t: "أمواج" },
  { k: "fire", i: "🔥", t: "مدفأة" },
  { k: "cafe", i: "☕", t: "كافيه" },
  { k: "alpha", i: "🧠", t: "تركيز Binaural", n: "بالسماعات" },
  { k: "brown", i: "🤎", t: "Brown noise" },
  // ✨ صافية HD (ملفات بجودة عالية، بلا ضوضاء) — التحميل والتدوير بـ js/soundhq.js
  { k: "hq-piano", i: "🎹", t: "بيانو", hq: 1 },
  { k: "hq-guitar", i: "🎸", t: "گيتار", hq: 1 },
  { k: "hq-strings", i: "🎻", t: "وتريات", hq: 1 },
  { k: "hq-lofi", i: "🎧", t: "Lo-fi صافي", hq: 1 },
  { k: "hq-brook", i: "💧", t: "جدول ماي", hq: 1 },
  { k: "hq-birds", i: "🐦", t: "عصافير الصبح", hq: 1 },
  { k: "hq-night", i: "🦗", t: "ليل صيفي", hq: 1 },
  { k: "hq-bowls", i: "🔔", t: "أوعية تأمل", hq: 1 },
  // 🔇 للعزل والتركيز (حسن 17/12، م26): الثابت اللي يغطي الحچي يقلل التشتت (أبحاث تغطية الكلام)، والماي يهدّي (Buxton 2021)
  { k: "hq-mask", i: "🔇", t: "عازل الكلام", n: "يغطي حچي اللي حواليك", hq: 1, iso: 1 },
  { k: "hq-stream", i: "🏔️", t: "نبع جبلي", hq: 1, iso: 1 },
  { k: "hq-falls", i: "💦", t: "شلال", hq: 1, iso: 1 },
  { k: "hq-pink", i: "🌸", t: "ضوضاء وردية", hq: 1, iso: 1 },
  { k: "hq-cooler", i: "🌀", t: "مبردة", hq: 1, iso: 1 }
];
let C = null, M = null, CUR = "", VOL = 0.6, live = [], timers = [];
const ctx = () => { if (!C) { C = new (window.AudioContext || window.webkitAudioContext)(); M = C.createGain(); M.gain.value = VOL; M.connect(C.destination); } if (C.state === "suspended") C.resume(); return C; };
export const playing = () => CUR;
// للمؤثرات وموسيقى المنصة (ambient.js)
export const audio = () => ctx();
export function suspend(on) { try { if (!C) return; if (on) C.suspend(); else C.resume(); } catch {} }
export function duck(level = 0.3, secs = 2) { if (!M || !C) return; const t = C.currentTime; M.gain.cancelScheduledValues(t); M.gain.setTargetAtTime(VOL * level, t, 0.08); M.gain.setTargetAtTime(VOL, t + secs, 0.4); }
export function setVol(v) { VOL = Math.max(0, Math.min(1, v)); if (M) M.gain.setTargetAtTime(VOL, C.currentTime, 0.1); }
export function stop() {
  timers.forEach((t) => clearInterval(t)); timers = [];
  if (C) { const now = C.currentTime; live.forEach((n) => { try { if (n.gain) n.gain.setTargetAtTime(0, now, 0.25); } catch {} }); }
  const old = live; live = []; CUR = "";
  setTimeout(() => old.forEach((n) => { try { n.stop && n.stop(); } catch {} try { n.disconnect(); } catch {} }), 900);
}
export function play(k, vol) {
  stop(); if (!k) return; if (vol != null) setVol(vol);
  const c = ctx(); CUR = k;
  const out = c.createGain(); out.gain.value = 0; out.gain.setTargetAtTime(1, c.currentTime, 0.6); out.connect(M); live.push(out);
  (GEN[k] || GEN.rain)(c, out);
}

/* ---------- أدوات ---------- */
const bufs = {};
function noise(c, type) {
  if (bufs[type]) return bufs[type];
  const len = c.sampleRate * 6, b = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch); let l = 0, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (type === "brown") { l = (l + 0.02 * w) / 1.02; d[i] = l * 3.4; }
      else if (type === "pink") { b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898; d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926; }
      else d[i] = w * 0.5;
    }
  }
  return (bufs[type] = b);
}
function loop(c, type, dest, gain = 1, filters = []) {
  const s = c.createBufferSource(); s.buffer = noise(c, type); s.loop = true; s.loopStart = Math.random() * 2;
  const g = c.createGain(); g.gain.value = gain; let n = s;
  filters.forEach(([t, f, q]) => { const fl = c.createBiquadFilter(); fl.type = t; fl.frequency.value = f; if (q) fl.Q.value = q; n.connect(fl); n = fl; live.push(fl); });
  n.connect(g).connect(dest); s.start(); live.push(s, g); return { s, g };
}
function lfo(c, param, rate, depth, base) {
  const o = c.createOscillator(), g = c.createGain(); o.frequency.value = rate; g.gain.value = depth; param.value = base; o.connect(g).connect(param); o.start(); live.push(o, g); return o;
}
// صدى ناعم (بديل خفيف للـ reverb)
function space(c, dest, time = 0.33, fb = 0.42, mix = 0.35) {
  const inp = c.createGain(), d = c.createDelay(2), f = c.createGain(), lp = c.createBiquadFilter(), wet = c.createGain();
  d.delayTime.value = time; f.gain.value = fb; lp.type = "lowpass"; lp.frequency.value = 2600; wet.gain.value = mix;
  inp.connect(dest); inp.connect(d); d.connect(lp).connect(f).connect(d); lp.connect(wet).connect(dest); live.push(inp, d, f, lp, wet); return inp;
}
const every = (ms, fn) => { const t = setInterval(fn, ms); timers.push(t); fn(); };
const rnd = (a, b) => a + Math.random() * (b - a);
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
function note(c, dest, f, t, dur, { type = "sine", vol = 0.2, attack = 0.01, rel = 1.6, cut = 3000 } = {}) {
  const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
  o.type = type; o.frequency.value = f; o2.type = "sine"; o2.frequency.value = f * 2.001; lp.type = "lowpass"; lp.frequency.value = cut;
  const g2 = c.createGain(); g2.gain.value = 0.18;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(vol * 0.35, t + dur * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);
  o.connect(lp); o2.connect(g2).connect(lp); lp.connect(g).connect(dest); o.start(t); o2.start(t); o.stop(t + dur + rel + 0.1); o2.stop(t + dur + rel + 0.1);
}

/* ---------- الأصوات ---------- */
const GEN = {
  brown(c, out) { loop(c, "brown", out, 0.5, [["lowpass", 900]]); },
  rain(c, out) {
    loop(c, "pink", out, 0.45, [["highpass", 500], ["lowpass", 7000]]);
    const body = loop(c, "brown", out, 0.25, [["lowpass", 600]]); lfo(c, body.g.gain, 0.07, 0.08, 0.25);
    // قطرات
    every(90, () => { if (Math.random() < 0.55) return; const t = c.currentTime + Math.random() * 0.08, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = noise(c, "white"); f.type = "bandpass"; f.frequency.value = rnd(2500, 6000); f.Q.value = 6; g.gain.setValueAtTime(rnd(0.05, 0.18), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
      s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 3, 0.05); });
  },
  waves(c, out) {
    const a = loop(c, "brown", out, 0.45, [["lowpass", 1100]]); lfo(c, a.g.gain, 0.085, 0.33, 0.37);
    const b = loop(c, "pink", out, 0.15, [["bandpass", 1800, 0.6]]); lfo(c, b.g.gain, 0.085, 0.12, 0.13);
  },
  fire(c, out) {
    loop(c, "brown", out, 0.55, [["lowpass", 450]]);
    every(45, () => { if (Math.random() < 0.6) return; const t = c.currentTime + Math.random() * 0.04, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = noise(c, "white"); f.type = "highpass"; f.frequency.value = rnd(1200, 3500); g.gain.setValueAtTime(rnd(0.08, 0.35), t); g.gain.exponentialRampToValueAtTime(0.0001, t + rnd(0.004, 0.02));
      s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 3, 0.03); });
  },
  cafe(c, out) {
    const m = loop(c, "pink", out, 0.7, [["bandpass", 700, 0.7], ["lowpass", 2400]]); lfo(c, m.g.gain, 0.21, 0.15, 0.65);
    loop(c, "brown", out, 0.18, [["lowpass", 300]]);
    const rv = space(c, out, 0.12, 0.25, 0.3);
    every(2600, () => { if (Math.random() < 0.55) return; const t = c.currentTime + Math.random(); note(c, rv, rnd(2400, 3800), t, 0.02, { vol: 0.035, rel: 0.35, cut: 8000 }); });
  },
  alpha(c, out) {
    // نغمتين: 200Hz يسار و210Hz يمين = إيقاع 10Hz (موجات ألفا) — يحتاج سماعات
    const mg = c.createChannelMerger(2), g = c.createGain(); g.gain.value = 0.12;
    [200, 210].forEach((f, ch) => { const o = c.createOscillator(); o.frequency.value = f; o.connect(mg, 0, ch); o.start(); live.push(o); });
    mg.connect(g).connect(out); live.push(mg, g);
    loop(c, "pink", out, 0.12, [["lowpass", 1200]]);
  },
  pad(c, out) {
    const rv = space(c, out, 0.45, 0.55, 0.45), lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 0.7; lfo(c, lp.frequency, 0.03, 500, 900); lp.connect(rv); live.push(lp);
    const CH = [[48, 55, 59, 64], [45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 55, 59]]; let k = 0; // Cmaj7 · Am7 · Fmaj7 · G
    every(9000, () => { const t = c.currentTime + 0.05, ch = CH[k++ % CH.length];
      ch.forEach((m, n) => [0, 1].forEach((dt) => { const o = c.createOscillator(), g = c.createGain(); o.type = n ? "triangle" : "sawtooth"; o.frequency.value = midi(m) * (dt ? 1.004 : 0.996);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(n ? 0.05 : 0.025, t + 3); g.gain.linearRampToValueAtTime(0.0001, t + 11); o.connect(g).connect(lp); o.start(t); o.stop(t + 11.2); })); });
  },
  piano(c, out) {
    const pg = c.createGain(); pg.gain.value = 1.7; pg.connect(out); live.push(pg);
    const rv = space(c, pg, 0.38, 0.5, 0.5);
    const SC = [60, 62, 64, 67, 69, 72, 74, 76, 79]; let last = 4, bar = 0;
    const BASS = [48, 45, 41, 43];
    every(1400, () => {
      const t = c.currentTime + 0.05;
      if (Math.random() < 0.72) { last = Math.max(0, Math.min(SC.length - 1, last + Math.round(rnd(-2.4, 2.4)))); note(c, rv, midi(SC[last]), t + rnd(0, 0.25), rnd(0.3, 0.9), { type: "triangle", vol: rnd(0.07, 0.13), rel: 2.4, cut: 2400 }); }
      if (Math.random() < 0.18) note(c, rv, midi(SC[Math.max(0, last - 2)]), t + 0.35, 0.4, { type: "triangle", vol: 0.05, rel: 2, cut: 2000 });
      if (bar++ % 4 === 0) note(c, rv, midi(BASS[(bar >> 2) % 4]), t, 2.2, { type: "sine", vol: 0.09, rel: 3, cut: 800 });
    });
  },
  lofi(c, out) {
    const bus = c.createGain(), lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3200; bus.connect(lp).connect(out); live.push(bus, lp);
    loop(c, "white", out, 0.018, [["highpass", 4000]]); // خشخشة أسطوانة
    const rv = space(c, bus, 0.3, 0.35, 0.3), BPM = 74, beat = 60 / BPM;
    const CH = [[57, 60, 64, 67], [53, 57, 60, 64], [50, 53, 57, 60], [52, 55, 59, 62]]; // Am7 · Fmaj7 · Dm7 · Em7
    let next = c.currentTime + 0.1, step = 0;
    const kick = (t) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(g).connect(bus); o.start(t); o.stop(t + 0.32); };
    const hit = (t, f, q, v, d) => { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise(c, "white"); fl.type = q; fl.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(fl).connect(g).connect(bus); s.start(t, Math.random() * 3, d + 0.02); };
    every(60, () => {
      while (next < c.currentTime + 0.25) {
        const s16 = step % 16, t = next + (s16 % 2 ? beat * 0.08 : 0); // swing
        if (s16 === 0 || s16 === 10) kick(t);
        if (s16 === 4 || s16 === 12) hit(t, 1800, "bandpass", 0.22, 0.18);
        if (s16 % 2 === 0) hit(t, 7000, "highpass", s16 % 4 ? 0.04 : 0.07, 0.05);
        if (s16 === 0) { const ch = CH[(step >> 4) % CH.length]; ch.forEach((m) => note(c, rv, midi(m), t, beat * 3.6, { type: "triangle", vol: 0.045, attack: 0.04, rel: 1.2, cut: 1600 })); note(c, bus, midi(ch[0] - 12), t, beat * 3, { type: "sine", vol: 0.12, rel: 0.6, cut: 500 }); }
        if (s16 === 6 && Math.random() < 0.6) { const ch = CH[(step >> 4) % CH.length]; note(c, rv, midi(ch[Math.floor(Math.random() * 4)] + 12), t, beat, { type: "sine", vol: 0.05, rel: 1.4, cut: 2600 }); }
        next += beat / 4; step++;
      }
    });
  }
};

// ✨ الأصوات الصافية HD: soundhq.js يحمّل الملف (أول مرة بس) ويدوّره بلا فاصل — العقد والتسجيل هنا حتى stop() يوقفها
SOUNDS.filter((s) => s.hq).forEach((s) => (GEN[s.k] = (c, out) => {
  const h = { reg: (n) => live.push(n), timer: (t) => timers.push(t), alive: () => CUR === s.k && live.includes(out) };
  import("./soundhq.js").then((m) => h.alive() && m.start(c, out, s.k, h)).catch(() => {});
}));

/* ---------- منتقي الأصوات (لوحة صغيرة داخل شاشة الدراسة) ---------- */
export function picker(root, { cur, vol = 0.6, onChange }) {
  const old = root.querySelector(".snd-pop"); if (old) { old.remove(); return; }
  const p = document.createElement("div"); p.className = "snd-pop";
  const bt = (s) => `<button data-snd="${s.k}" class="${cur === s.k ? "on" : ""}"><span>${s.i}</span><b>${s.t}</b>${s.n ? `<small>${s.n}</small>` : ""}</button>`;
  p.innerHTML = `<div class="snd-h"><b>🎵 صوت الدراسة</b></div>
    <div class="snd-g"><div class="snd-sec snd-iso"><b>🔇 للعزل والتركيز</b><small>تفيد إذا حولك حچي أو ضجة — بالهدوء السكوت أحسن للقراءة</small></div>${SOUNDS.filter((s) => s.iso).map(bt).join("")}
    <div class="snd-sec"><b>✨ صافية HD</b><small>واضحة بلا تشويش · تنزل أول مرة بس</small></div>${SOUNDS.filter((s) => s.hq && !s.iso).map(bt).join("")}
    <div class="snd-sec"><b>🎛️ تتولّد بالتلفون</b><small>بدون إنترنت</small></div>${SOUNDS.filter((s) => !s.hq).map(bt).join("")}</div>
    <label class="snd-v"><span>🔈</span><input type="range" min="0" max="100" value="${Math.round(vol * 100)}"><span>🔊</span></label>
    <button class="snd-off" data-snd="">⏹ إيقاف</button>`;
  root.appendChild(p);
  p.querySelectorAll("[data-snd]").forEach((b) => (b.onclick = () => {
    const k = b.dataset.snd; if (k && k === CUR) return;
    play(k, VOL); p.querySelectorAll("[data-snd]").forEach((x) => x.classList.toggle("on", x.dataset.snd === k && !!k));
    onChange && onChange(k, VOL);
  }));
  const r = p.querySelector("input"); r.oninput = () => { setVol(+r.value / 100); onChange && onChange(CUR, VOL); };
  setTimeout(() => { const off = (e) => { if (!p.contains(e.target) && !e.target.closest("[data-sndbtn]")) { p.remove(); document.removeEventListener("pointerdown", off, true); } }; document.addEventListener("pointerdown", off, true); }, 0);
}
