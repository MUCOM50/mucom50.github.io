// 🔊🎞️ «NORVIXO» — صوت سينمائي يتولّد بالتلفون (WebAudio): ولا ملف ينزل، ويشتغل بدون نت.
//   • بالمقدمة: drone واطي يكبر، riser، ضربة عميقة لمن تطلع N، ونقرات للكلمات الثلاث، ونغمة بيانو أخيرة.
//   • بالأرشيف: صوت الغرفة، pad هادئ (A minor add9)، ونغمات بيانو متفرقة — ودرج يندفع وورق.
//   • الدراسة صامتة (اختيار حسن 15/12): ولا صوت برّا المقدمة والأرشيف.
//   • أول مرة يسأل الطالب (المقدمة الكاملة)، وبعدين زر بالأرشيف. بالآيفون «ambient» = يحترم زر الصامت.
//   • موسيقى المنصة (♪) تسكت وقت الأرشيف وترجع بعده.
const PREF = "mucom50.nvx.snd";
const getP = () => { try { return localStorage.getItem(PREF); } catch { return null; } };
export const asked = () => getP() !== null;
export const isOn = () => getP() === "1";
export const calm = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
let AC = null, OUT = null, VERB = null, NOISE = null, AMB = null, PAUSED = false;

function mkIR(A, sec = 3.4) {
  const n = Math.floor(A.sampleRate * sec), b = A.createBuffer(2, n, A.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) { const t = i / n; d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.6) * (i < A.sampleRate * 0.012 ? i / (A.sampleRate * 0.012) : 1); } }
  return b;
}
function ctx() {
  if (AC) return AC;
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
  try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch {}
  try {
    AC = new A();
    const comp = AC.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3; comp.connect(AC.destination);
    OUT = AC.createGain(); OUT.gain.value = 0.75; OUT.connect(comp);
    VERB = AC.createConvolver(); VERB.buffer = mkIR(AC); const wet = AC.createGain(); wet.gain.value = 0.42; VERB.connect(wet); wet.connect(OUT);
    const nb = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; NOISE = nb;
    document.addEventListener("visibilitychange", () => { if (!AC) return; if (document.hidden) AC.suspend().catch(() => {}); else if (isOn()) AC.resume().catch(() => {}); });
  } catch { AC = null; }
  return AC;
}
/** تشغيل/إطفاء (لازم من دوسة حتى المتصفح يسمح بالصوت). */
export function set(on) {
  try { localStorage.setItem(PREF, on ? "1" : "0"); } catch {}
  if (on) { const a = ctx(); if (a) a.resume().catch(() => {}); }
  else { ambience(false); if (AC) AC.suspend().catch(() => {}); }
  document.dispatchEvent(new CustomEvent("mucom50:nvxsnd", { detail: on }));
}
const ready = () => { if (!isOn()) return null; const a = ctx(); if (!a) return null; if (a.state !== "running") a.resume().catch(() => {}); return a; };
const env = (g, t, a, peak, d, end = 0.0001) => { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(end, t + a + d); };
function send(node, dry = 1, wet = 0.5) { const g = AC.createGain(); g.gain.value = dry; node.connect(g); g.connect(OUT); if (wet > 0) { const w = AC.createGain(); w.gain.value = wet; node.connect(w); w.connect(VERB); } }
function noise(t, dur) { const s = AC.createBufferSource(); s.buffer = NOISE; s.loop = true; s.start(t, Math.random()); s.stop(t + dur + 0.1); return s; }

/* ---------- 🎼 أصوات قصيرة ---------- */
// نغمة بيانو (partials تخفت بسرعات مختلفة)
function piano(f, t, vol = 0.18, dur = 4.5) {
  const P = [[1, 1, 1], [2.002, 0.42, 0.6], [3.005, 0.22, 0.42], [4.2, 0.08, 0.3]];
  const g = AC.createGain(); g.gain.value = 1; send(g, 0.8, 0.7);
  for (const [m, a, dk] of P) { const o = AC.createOscillator(), e = AC.createGain(); o.type = "sine"; o.frequency.value = f * m; env(e, t, 0.006, vol * a, dur * dk); o.connect(e); e.connect(g); o.start(t); o.stop(t + dur * dk + 0.2); }
}
// ضربة عميقة (sub drop) + دقّة واطية
function impact(t, vol = 0.55) {
  const o = AC.createOscillator(), e = AC.createGain(); o.type = "sine"; o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(36, t + 1.1);
  env(e, t, 0.01, vol, 1.9); o.connect(e); send(e, 1, 0.35); o.start(t); o.stop(t + 2.2);
  const n = noise(t, 0.4), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = "lowpass"; f.frequency.value = 220; env(g, t, 0.005, vol * 0.6, 0.35); n.connect(f); f.connect(g); send(g, 1, 0.4);
}
// riser: ضجّة يرتفع ترددها
function riser(t, dur = 1.3, vol = 0.18) {
  const n = noise(t, dur), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = "bandpass"; f.Q.value = 3; f.frequency.setValueAtTime(180, t); f.frequency.exponentialRampToValueAtTime(3200, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.92); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05);
  n.connect(f); f.connect(g); send(g, 1, 0.5);
}
// نقرة (كلمة تطلع)
function tick(t, vol = 0.12) {
  const o = AC.createOscillator(), e = AC.createGain(); o.type = "sine"; o.frequency.value = 1760; env(e, t, 0.002, vol, 0.09); o.connect(e); send(e, 0.9, 0.5); o.start(t); o.stop(t + 0.15);
  const n = noise(t, 0.03), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = "highpass"; f.frequency.value = 3500; env(g, t, 0.001, vol * 0.8, 0.02); n.connect(f); f.connect(g); send(g, 1, 0.2);
}
// drone واطي (A1 + E2) يكبر ويخفت
function drone(t, dur, vol = 0.12) {
  const g = AC.createGain(), f = AC.createBiquadFilter(); f.type = "lowpass"; f.frequency.setValueAtTime(160, t); f.frequency.linearRampToValueAtTime(620, t + dur * 0.7); f.connect(g); send(g, 1, 0.6);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  for (const [fq, ty, dt] of [[55, "sawtooth", -4], [82.41, "sawtooth", 3], [110, "sine", 0]]) { const o = AC.createOscillator(); o.type = ty; o.frequency.value = fq; o.detune.value = dt; o.connect(f); o.start(t); o.stop(t + dur + 0.1); }
}
// درج يندفع (خشب) وورق
function drawer(t, vol = 0.22) {
  const n = noise(t, 0.5), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = "bandpass"; f.Q.value = 1.4; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(260, t + 0.4);
  env(g, t, 0.03, vol, 0.42); n.connect(f); f.connect(g); send(g, 1, 0.3);
  const o = AC.createOscillator(), e = AC.createGain(); o.type = "sine"; o.frequency.setValueAtTime(120, t + 0.4); o.frequency.exponentialRampToValueAtTime(60, t + 0.6); env(e, t + 0.4, 0.004, vol * 0.9, 0.3); o.connect(e); send(e, 1, 0.3); o.start(t + 0.4); o.stop(t + 0.8);
}
function paper(t, vol = 0.14) {
  for (let k = 0; k < 3; k++) { const s = t + k * 0.06 + Math.random() * 0.03, n = noise(s, 0.12), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = "highpass"; f.frequency.value = 2200 + Math.random() * 1500; env(g, s, 0.004, vol * (1 - k * 0.25), 0.09); n.connect(f); f.connect(g); send(g, 1, 0.25); }
}
/** مؤثر قصير: tap | drawer | paper | tick | hit */
export function play(k) {
  const A = ready(); if (!A) return; const t = A.currentTime + 0.01;
  if (k === "drawer") drawer(t); else if (k === "paper") paper(t); else if (k === "tick") tick(t); else if (k === "hit") impact(t, 0.4); else tick(t, 0.06);
}

/* ---------- 🎬 صوت المقدمة (نفس توقيت الحركة بـ nvx.js) ---------- */
export function introScore(mode = "full") {
  const A = ready(); if (!A) return; const t = A.currentTime + 0.05;
  if (mode === "short") { drone(t, 3.2, 0.09); impact(t + 0.75, 0.32); piano(220, t + 1.4, 0.1, 4); return; }
  drone(t, 7.2, 0.12); riser(t + 0.25, 1.25); impact(t + 1.5, 0.5);
  [3.1, 3.6, 4.1].forEach((s, i) => tick(t + s, 0.1 + i * 0.02));
  piano(220, t + 4.6, 0.14, 5); piano(329.63, t + 4.62, 0.08, 5); piano(493.88, t + 5.4, 0.06, 4.5);
}

/* ---------- 🗄️ جو الأرشيف (يتكرر لحد ما تطلع) ---------- */
const SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 523.25];   // A minor pentatonic + D
export async function ambience(on) {
  if (!on) {
    if (AMB) { const a = AMB; AMB = null; clearTimeout(a.tm); try { const t = AC.currentTime; a.g.gain.cancelScheduledValues(t); a.g.gain.setTargetAtTime(0.0001, t, 0.4); setTimeout(() => a.nodes.forEach((n) => { try { n.stop(); } catch {} }), 1600); } catch {} }
    if (PAUSED) { PAUSED = false; import("./ambient.js").then((m) => m.resume()).catch(() => {}); }   // موسيقى المنصة ترجع
    return;
  }
  const A = ready(); if (!A || AMB) return;
  try { const m = await import("./ambient.js"); if (m.settings().on) { PAUSED = true; (await import("./soundscape.js")).stop(); } } catch {}
  const t = A.currentTime, g = A.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1, t + 2.5); g.connect(OUT);
  const nodes = [];
  // صوت الغرفة: ضجّة بنية واطية
  { const n = noise(t, 36000), f = A.createBiquadFilter(), v = A.createGain(); f.type = "lowpass"; f.frequency.value = 320; v.gain.value = 0.035; n.connect(f); f.connect(v); v.connect(g); nodes.push(n); }
  // pad: A2 E3 B3 C4 — مثلثات بفلتر يتنفّس
  const pf = A.createBiquadFilter(); pf.type = "lowpass"; pf.frequency.value = 700; const pv = A.createGain(); pv.gain.value = 0.05; pf.connect(pv); pv.connect(g); const pw = A.createGain(); pw.gain.value = 0.5; pv.connect(pw); pw.connect(VERB);
  const lfo = A.createOscillator(), lg = A.createGain(); lfo.frequency.value = 0.05; lg.gain.value = 260; lfo.connect(lg); lg.connect(pf.frequency); lfo.start(t); nodes.push(lfo);
  for (const [fq, dt] of [[110, -5], [164.81, 4], [246.94, -3], [261.63, 6]]) { const o = A.createOscillator(); o.type = "triangle"; o.frequency.value = fq; o.detune.value = dt; o.connect(pf); o.start(t); nodes.push(o); }
  AMB = { g, nodes, tm: 0 };
  const note = () => { if (!AMB || !AC) return; const n = SCALE[Math.floor(Math.random() * SCALE.length)]; try { piano(n, AC.currentTime + 0.05, 0.07 + Math.random() * 0.04, 5); } catch {} AMB.tm = setTimeout(note, 4200 + Math.random() * 5200); };
  AMB.tm = setTimeout(note, 1800);
}
