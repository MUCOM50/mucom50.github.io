// 🎶 موسيقى المنصة الهادئة + مؤثر دخول الزون — كلها تتولّد بالتلفون (Web Audio): بدون ملفات ولا إنترنت
//  • الطالب يشغّلها من زر ♪ بالأعلى. تبقى شغالة وهو يتنقل بين الخانات، وتسكت وحدها من يطلع من التطبيق
//  • المتصفح ما يسمح بصوت بدون لمسة: إذا چانت مشغّلة، ترجع تشتغل من أول لمسة بعد فتح المنصة
//  • شاشة التركيز إلها أصواتها؛ من يطلع منها ترجع موسيقى المنصة
import * as SND from "./soundscape.js";

const KEY = "mucom50.amb";
export const TRACKS = ["hq-piano", "hq-guitar", "hq-strings", "hq-lofi", "piano", "pad", "lofi", "rain", "waves"]; // hq-… = صافية HD (soundhq.js)
const st = () => { try { return { on: false, k: "piano", vol: 0.35, fx: true, ...(JSON.parse(localStorage.getItem(KEY) || "{}")) }; } catch { return { on: false, k: "piano", vol: 0.35, fx: true }; } };
const save = (x) => { try { localStorage.setItem(KEY, JSON.stringify(x)); } catch {} };
export const settings = st;
const studying = () => document.body.classList.contains("study-on");

// تشغيل موسيقى المنصة (إذا مفعّلة وماكو شاشة تركيز شغّالة صوتها)
export function resume() {
  const s = st();
  if (!s.on) { if (!studying()) SND.stop(); return; }
  if (SND.playing() !== s.k) SND.play(s.k, s.vol); else SND.setVol(s.vol);
  btn();
}
export function set(p) { const s = { ...st(), ...p }; save(s); if (s.on) resume(); else if (!studying()) SND.stop(); btn(); return s; }

export function initAmbient() {
  // أول لمسة بعد فتح المنصة: إذا الموسيقى مفعّلة نرجّعها
  const first = () => { removeEventListener("pointerdown", first, true); if (st().on && !studying()) resume(); };
  addEventListener("pointerdown", first, true);
  // تسكت من تطلع من التطبيق، وترجع من ترجع
  document.addEventListener("visibilitychange", () => {
    if (studying() || !st().on) return;
    if (document.hidden) SND.suspend(true); else SND.suspend(false);
  });
  btn();
}
function btn() { const b = document.getElementById("t-mu"); if (b) b.classList.toggle("on", st().on && !!SND.playing()); }

// لوحة الموسيقى (من زر ♪)
export async function panel() {
  const { openSheet, $, $$ } = await import("./ui.js");
  const s = st(), names = Object.fromEntries(SND.SOUNDS.map((x) => [x.k, x]));
  const b = openSheet(`<div class="form amb">
    <h2>🎶 موسيقى المنصة</h2><p class="muted small">موسيقى هادئة تبقى وياك وانت تتنقل بالمنصة. ✨ الصافية (HD) تنزل أول مرة بس، والباقي تتولّد بتلفونك بدون إنترنت.</p>
    <label class="amb-row"><span><b>تشغيل الموسيقى</b><small>تسكت وحدها من تطلع من التطبيق</small></span><input type="checkbox" id="amb-on" ${s.on ? "checked" : ""}></label>
    <div class="amb-g">${TRACKS.map((k) => `<button data-k="${k}" class="${s.k === k ? "on" : ""}"><span>${names[k].i}</span><b>${names[k].t}</b></button>`).join("")}</div>
    <label class="snd-v"><span>🔈</span><input type="range" id="amb-v" min="5" max="100" value="${Math.round(s.vol * 100)}"><span>🔊</span></label>
    <label class="amb-row"><span><b>صوت دخول الزون</b><small>مؤثر قصير ويا بوابة الزون</small></span><input type="checkbox" id="amb-fx" ${s.fx ? "checked" : ""}></label>
    <button class="btn block" id="amb-try">▶ جرّب صوت الزون</button></div>`);
  $("#amb-on", b).onchange = (e) => set({ on: e.target.checked });
  $$("[data-k]", b).forEach((x) => (x.onclick = () => { set({ k: x.dataset.k, on: true }); $("#amb-on", b).checked = true; $$("[data-k]", b).forEach((y) => y.classList.toggle("on", y === x)); }));
  $("#amb-v", b).oninput = (e) => { const v = +e.target.value / 100; save({ ...st(), vol: v }); if (st().on && !studying()) SND.setVol(v); };
  $("#amb-fx", b).onchange = (e) => set({ fx: e.target.checked });
  $("#amb-try", b).onclick = () => zoneFx(true);
}

/* ---------- 🔊 مؤثر دخول الزون: نفَس منخفض + ومضة + جرس ذهبي (≈ 2.2 ثانية، ويا البوابة) ---------- */
export function zoneFx(force = false) {
  if (!force && !st().fx) return;
  try {
    const c = SND.audio(), t = c.currentTime + 0.02, out = c.createGain();
    out.gain.value = 0.9; out.connect(c.destination);
    SND.duck(0.25, 2.4); // نخفّض الموسيقى شوية وقت المؤثر
    // 1) نفَس منخفض يكبر (sub swell)
    const o = c.createOscillator(), g = c.createGain(); o.type = "sine"; o.frequency.setValueAtTime(55, t); o.frequency.exponentialRampToValueAtTime(82, t + 0.9);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
    o.connect(g).connect(out); o.start(t); o.stop(t + 1.6);
    // 2) ومضة هوا (whoosh) — ضوضاء من فلتر يفتح
    const len = Math.floor(c.sampleRate * 1.1), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const n = c.createBufferSource(), f = c.createBiquadFilter(), ng = c.createGain(); n.buffer = buf; f.type = "bandpass"; f.Q.value = 0.8;
    f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(3200, t + 0.6);
    ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(0.11, t + 0.35); ng.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
    n.connect(f).connect(ng).connect(out); n.start(t); n.stop(t + 1.1);
    // 3) جرس ذهبي (D maj9 مفرّق) مع صدى خفيف — يجي ويا ظهور الاسم
    const dl = c.createDelay(); dl.delayTime.value = 0.23; const fb = c.createGain(); fb.gain.value = 0.32; const wet = c.createGain(); wet.gain.value = 0.35;
    dl.connect(fb).connect(dl); dl.connect(wet).connect(out);
    [587.33, 739.99, 880, 1108.73, 1318.51].forEach((hz, i) => {
      const s = t + 0.42 + i * 0.07, b = c.createOscillator(), b2 = c.createOscillator(), bg = c.createGain();
      b.type = "sine"; b.frequency.value = hz; b2.type = "sine"; b2.frequency.value = hz * 2.76; // نغمة جرس (partials غير متناسقة)
      const g2 = c.createGain(); g2.gain.value = 0.18;
      bg.gain.setValueAtTime(0.0001, s); bg.gain.exponentialRampToValueAtTime(0.07, s + 0.01); bg.gain.exponentialRampToValueAtTime(0.0001, s + 1.8);
      b.connect(bg); b2.connect(g2).connect(bg); bg.connect(out); bg.connect(dl);
      b.start(s); b2.start(s); b.stop(s + 1.9); b2.stop(s + 1.9);
    });
    setTimeout(() => { try { out.disconnect(); dl.disconnect(); } catch {} }, 4000);
  } catch {}
}
