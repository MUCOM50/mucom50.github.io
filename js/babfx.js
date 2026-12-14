// 🔊🎞️ «بابِلِم» — أصوات وحركة التنقّل.
//   • كل الأصوات تتولّد بالتلفون (WebAudio) — ولا ملف ينزل، وتشتغل بدون نت:
//     نقرة لوح طين، وتر قيثارة (سلّم سباعي — البابليين وثّقوا دوزانات القيثارة ذات التسع أوتار بألواح مثل UET VII 126 وCBS 10996)،
//     صفير طيران الكاميرا، باب أرز (أبواب بوابة عشتار أرز مغلّف بالبرونز)، ودحرجة ختم أسطواني.
//   • جو المدينة: نهر وريح وطيور بالنهار، صراصير وضفادع بالليل — بس بشاشة المدينة.
//   • أول مرة يسأل الطالب (حتى ما يطلع صوت فجأة بالمحاضرة)، وبعدين زر. بالآيفون «ambient» = يحترم زر الصامت.
//   • الحركة: باب أرز ينسد ويفتح بين المدينة والأماكن. «تقليل الحركة» بالتلفون = بلا أبواب.
const PREF = "mucom50.bab.snd";
const getP = () => { try { return localStorage.getItem(PREF); } catch { return null; } };
export const asked = () => getP() !== null;
export const isOn = () => getP() === "1";
export const calm = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
let AC = null, X = null, AMB = null;   // X = { A: السياق، O: المخرج، N: ضجّة } — نفس الأصوات تنرسم أوفلاين (للفيديو والفحص)
const KS = new Map();
const mkNoise = (A) => { const b = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
const mkOut = (A) => { const o = A.createGain(); o.gain.value = 0.6; const c = A.createDynamicsCompressor(); c.threshold.value = -16; o.connect(c); c.connect(A.destination); return o; };
function ctx() {
  if (AC) return AC;
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
  try { if (navigator.audioSession) navigator.audioSession.type = "ambient"; } catch {}
  try {
    AC = new A(); X = { A: AC, O: mkOut(AC), N: mkNoise(AC) };
    document.addEventListener("visibilitychange", () => { if (!AC) return; if (document.hidden) AC.suspend().catch(() => {}); else if (isOn()) AC.resume().catch(() => {}); });
  } catch { AC = null; }
  return AC;
}
/** تشغيل/إطفاء (لازم من دوسة حتى المتصفح يسمح بالصوت). */
export function set(on) {
  try { localStorage.setItem(PREF, on ? "1" : "0"); } catch {}
  if (on) { const a = ctx(); if (a) a.resume().catch(() => {}); play("chord"); }
  else { amb(null); if (AC) AC.suspend().catch(() => {}); }
  document.dispatchEvent(new CustomEvent("mucom50:babsnd", { detail: on }));
}

/* ---------- 🎼 أصوات قصيرة ---------- */
// القيثارة (Karplus–Strong): وتر من ضجّة قصيرة تتكرر وتخفت — يتحسب مرة لكل نغمة
const NOTES = [293.66, 329.63, 349.23, 392, 440, 493.88, 523.25, 587.33, 659.25];   // سلّم سباعي من تسع أوتار
function pluckBuf(A, f) {
  const k = A.sampleRate + ":" + Math.round(f); if (KS.has(k)) return KS.get(k);
  const sr = A.sampleRate, len = Math.floor(sr * 2), b = A.createBuffer(1, len, sr), d = b.getChannelData(0), N = Math.max(2, Math.round(sr / f)), w = new Float32Array(N);
  let pv = 0; for (let i = 0; i < N; i++) { pv = pv * 0.55 + (Math.random() * 2 - 1) * 0.45; w[i] = pv; }
  for (let i = 0, j = 0; i < len; i++) { const a = w[j], n = w[(j + 1) % N]; d[i] = a; w[j] = 0.4985 * (a + n); j = (j + 1) % N; }
  for (let i = len - 3000; i < len; i++) d[i] *= (len - i) / 3000;
  KS.set(k, b); return b;
}
function pluck(x, i, t, g = 0.42) {
  const { A, O } = x, s = A.createBufferSource(), lp = A.createBiquadFilter(), v = A.createGain();
  s.buffer = pluckBuf(A, NOTES[Math.max(0, Math.min(NOTES.length - 1, i))]); lp.type = "lowpass"; lp.frequency.value = 3200; v.gain.value = g;
  s.connect(lp); lp.connect(v); v.connect(O); s.start(t);
}
function noise(x, t, dur, f0, f1, q, g, type = "bandpass", out) {
  const { A, O, N } = x, s = A.createBufferSource(), bp = A.createBiquadFilter(), v = A.createGain();
  s.buffer = N; s.loop = true; bp.type = type; bp.Q.value = q; bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
  v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + Math.min(0.03, dur / 3)); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(bp); bp.connect(v); v.connect(out || O); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
function tone(x, t, type, f0, f1, dur, g, out) {
  const { A, O } = x, o = A.createOscillator(), v = A.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + 0.01); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(v); v.connect(out || O); o.start(t); o.stop(t + dur + 0.05);
}
function sfx(x, k, t, opt = {}) {
  const d = opt.d || 0.9;
  switch (k) {
    case "tap": noise(x, t, 0.07, 1500, 900, 2.2, 0.22); tone(x, t, "sine", 190, 120, 0.06, 0.16); break;            // نقرة على لوح طين
    case "close": noise(x, t, 0.06, 1100, 700, 2, 0.12); break;
    case "pluck": pluck(x, opt.n ?? 4, t); break;
    case "chord": [0, 2, 4, 7].forEach((n, i) => pluck(x, n + (opt.up || 0), t + i * 0.075, 0.34)); break;       // دخلت مكان: وتر صاعد
    case "back": [7, 4, 2].forEach((n, i) => pluck(x, n, t + i * 0.085, 0.3)); break;                              // رجعت للمدينة
    case "whoosh": noise(x, t, d, 280, 1300, 0.7, 0.07); noise(x, t + d * 0.35, d, 900, 350, 0.9, 0.05); break;   // طيران الكاميرا
    case "door": tone(x, t, "sine", 95, 48, 0.32, 0.38); noise(x, t, 0.18, 500, 160, 1.1, 0.2, "lowpass"); noise(x, t + 0.05, 0.28, 900, 520, 9, 0.025); break;   // باب أرز ثقيل
    case "seal": for (let i = 0; i < 9; i++) noise(x, t + i * 0.028, 0.03, 2600 + Math.random() * 900, 2000, 3, 0.05 + Math.random() * 0.03); pluck(x, 5, t + 0.22, 0.16); break;   // دحرجة ختم + وتر
  }
}
/** صوت قصير: tap · pluck · chord · back · whoosh · door · seal · close */
export function play(k, opt = {}) {
  if (!isOn() || !ctx() || AC.state === "closed") return;
  if (AC.state === "suspended") AC.resume().catch(() => {});
  try { sfx(X, k, AC.currentTime, opt); } catch {}
}

/* ---------- 🌿 جو المدينة ---------- */
// الحلقات (نهر وريح) تشتغل على طول، والطيور والصراصير والضفادع تنجدول قطعة قطعة (كل ~5 ث نجدول اللي بعدها)
function ambStart(x, kind, t0, bus) {
  const { A, N } = x, srcs = [];
  const loopN = (type, f, q, g, lfoF, lfoD) => {
    const s = A.createBufferSource(), fl = A.createBiquadFilter(), v = A.createGain(), lfo = A.createOscillator(), ld = A.createGain();
    s.buffer = N; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; v.gain.value = g;
    lfo.frequency.value = lfoF; ld.gain.value = lfoD; lfo.connect(ld); ld.connect(v.gain);
    s.connect(fl); fl.connect(v); v.connect(bus); s.start(t0, Math.random() * 1.5); lfo.start(t0); srcs.push(s, lfo);
  };
  if (kind === "day") { loopN("bandpass", 620, 0.6, 0.17, 0.09, 0.05); loopN("lowpass", 420, 0.7, 0.1, 0.05, 0.05); }   // جريان الفرات + هوا بين النخل
  else { loopN("bandpass", 520, 0.6, 0.1, 0.07, 0.03); loopN("lowpass", 300, 0.7, 0.07, 0.04, 0.03); }
  return srcs;
}
function ambSched(x, kind, from, to, bus) {   // يجدول الأصوات المتقطّعة بين وقتين (ثواني السياق)
  const { A } = x, R = Math.random;
  const chirp = (t, f, n, gap, g) => { for (let i = 0; i < n; i++) { const o = A.createOscillator(), v = A.createGain(), p = A.createStereoPanner ? A.createStereoPanner() : null, ti = t + i * gap;
    o.type = "sine"; o.frequency.setValueAtTime(f * (1 + R() * 0.08), ti); o.frequency.exponentialRampToValueAtTime(f * (1.25 + R() * 0.2), ti + gap * 0.45); o.frequency.exponentialRampToValueAtTime(f * 0.9, ti + gap * 0.8);
    v.gain.setValueAtTime(0.0001, ti); v.gain.exponentialRampToValueAtTime(g, ti + 0.012); v.gain.exponentialRampToValueAtTime(0.0001, ti + gap * 0.8);
    o.connect(v); if (p) { p.pan.value = R() * 1.6 - 0.8; v.connect(p); p.connect(bus); } else v.connect(bus); o.start(ti); o.stop(ti + gap); } };
  const every = (min, max, f) => { for (let t = from + R() * min; t < to; t += min + R() * (max - min)) f(t); };
  if (kind === "day") every(1.4, 4.5, (t) => chirp(t, 2600 + R() * 1600, 2 + Math.floor(R() * 4), 0.11 + R() * 0.06, 0.075));   // طيور
  else {
    every(0.6, 1.4, (t) => { const f = 4300 + R() * 400; for (let i = 0; i < 4; i++) tone(x, t + i * 0.055, "sine", f, f, 0.028, 0.05, bus); });   // صراصير
    every(2.5, 6.5, (t) => { for (let i = 0; i < 5; i++) tone(x, t + i * 0.045, "sawtooth", 170 + R() * 40, 150, 0.035, 0.045, bus); });         // ضفادع
  }
}
/** amb("day" | "night" | null) */
export function amb(kind) {
  if (AMB && AMB.kind === kind) return;
  if (AMB) { const a = AMB; AMB = null; a.stop(); }
  if (!kind || !isOn() || !ctx()) return;
  const t0 = AC.currentTime, bus = AC.createGain(); bus.gain.setValueAtTime(0.0001, t0); bus.gain.exponentialRampToValueAtTime(1, t0 + 2.5); bus.connect(X.O);
  const srcs = ambStart(X, kind, t0, bus); let upto = t0;
  const tick = () => { const now = AC.currentTime; if (upto < now + 6) { ambSched(X, kind, Math.max(upto, now), now + 6, bus); upto = now + 6; } };
  tick(); const iv = setInterval(tick, 4000);
  AMB = { kind, stop: () => { const t = AC.currentTime; clearInterval(iv); bus.gain.cancelScheduledValues(t); bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), t); bus.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
    setTimeout(() => { srcs.forEach((s) => { try { s.stop(); } catch {} }); bus.disconnect(); }, 900); } };
}
/** أوفلاين (للفيديو والفحص): نفس الأصوات بالضبط على خط زمني — events = [[ثانية، اسم، خيارات]] → WAV (base64) */
export async function _offline(events, dur, ambKind = "day", sr = 44100) {
  const A = new OfflineAudioContext(2, Math.ceil(dur * sr), sr), x = { A, O: mkOut(A), N: mkNoise(A) };
  if (ambKind) { const bus = A.createGain(); bus.gain.setValueAtTime(0.0001, 0); bus.gain.exponentialRampToValueAtTime(1, 1.5); bus.connect(x.O); ambStart(x, ambKind, 0, bus); ambSched(x, ambKind, 0, dur, bus); }
  for (const [t, k, o] of events) sfx(x, k, t, o || {});
  const buf = await A.startRendering(), L = buf.getChannelData(0), R = buf.getChannelData(1), n = L.length, out = new DataView(new ArrayBuffer(44 + n * 4));
  const W = (o, str) => { for (let i = 0; i < str.length; i++) out.setUint8(o + i, str.charCodeAt(i)); };
  W(0, "RIFF"); out.setUint32(4, 36 + n * 4, true); W(8, "WAVEfmt "); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 2, true); out.setUint32(24, sr, true); out.setUint32(28, sr * 4, true); out.setUint16(32, 4, true); out.setUint16(34, 16, true); W(36, "data"); out.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { out.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); out.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); }
  let bin = ""; const u8 = new Uint8Array(out.buffer); for (let i = 0; i < u8.length; i += 32768) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
  return btoa(bin);
}

/* ---------- 🚪 باب الأرز بين المدينة والأماكن ---------- */
function doorsEl() {
  let el = document.getElementById("bab-doors");
  if (!el) { el = document.createElement("div"); el.id = "bab-doors"; el.setAttribute("aria-hidden", "true"); el.innerHTML = '<i class="l"></i><i class="r"></i>'; document.body.appendChild(el); }
  return el;
}
let busy = false;
// الحركة بـ requestAnimationFrame (مو CSS): ناعمة، وتمشي ويا ساعة الصفحة (حتى التصوير يطلع مضبوط)
const easeIn = (x) => x * x * x, easeOut = (x) => 1 - Math.pow(1 - x, 3);
function slide(el, from, to, ms, ez) {
  const [l, r] = el.children;
  const set = (v) => { l.style.transform = `translateX(${-v}%)`; r.style.transform = `translateX(${v}%)`; };
  return new Promise((res) => {
    let end = false; const t0 = performance.now(), fin = () => { if (end) return; end = true; set(to); res(); };
    const f = (now) => { if (end) return; const k = Math.min(1, (now - t0) / ms); set(from + (to - from) * ez(k)); if (k < 1) requestAnimationFrame(f); else fin(); };
    requestAnimationFrame(f); setTimeout(fin, ms + 1200);   // احتياط: إذا الإطارات وكفت (التطبيق بالخلفية) ما يعلك الباب
  });
}
/** يسد الباب، ينفّذ mid() (يبدّل الشاشة ورا الباب)، ويفتحه. */
export async function doors(mid, opt = {}) {
  if (calm() || busy) { try { mid && mid(); } catch (e) { console.warn(e); } return; }
  busy = true; const el = doorsEl(); el.className = "on";
  try {
    play("door"); await slide(el, 101, 0, 300, easeIn);
    try { mid && mid(); } catch (e) { console.warn(e); }
    document.body.classList.add("bab-enter"); setTimeout(() => document.body.classList.remove("bab-enter"), 900);
    await new Promise((r) => setTimeout(r, 170));
    play(opt.back ? "back" : "chord"); await slide(el, 0, 101, 520, easeOut);
  } finally { el.className = ""; busy = false; }
}

/* ---------- 🔔 سؤال أول مرة ---------- */
export function ask(root) {
  if (asked() || !root || root.querySelector(".bx-ask")) return;
  const el = document.createElement("div"); el.className = "bx-ask"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "أصوات بابل");
  el.innerHTML = `<b>🔊 تشغّل أصوات بابل؟</b><small>صوت النهر والطيور، وأوتار قيثارة وأبواب بالتنقّل. تكدر تطفيها بأي وقت.</small><div><button type="button" data-a="1">شغّل</button><button type="button" data-a="0">لا، بعدين</button></div>`;
  el.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (!b) return; set(b.dataset.a === "1"); el.classList.add("out"); setTimeout(() => el.remove(), 300); });
  root.appendChild(el);
}
