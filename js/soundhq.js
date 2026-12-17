// 🎧 أصوات الدراسة الصافية (HD) — ملفات بجودة عالية (MP3 192k) بدون أي ضوضاء خلفية:
//    بيانو · گيتار · وتريات · Lo-fi صافي · جدول ماي · عصافير الصبح · ليل صيفي · أوعية تأمل
//    + 🔇 للعزل والتركيز: عازل الكلام · ضوضاء وردية · نبع جبلي · شلال · مبردة
//  • تنزل أول مرة بس (~1.6 MB) وتتخزن (sw.js: snd/ من المخزن أولاً)، وبعدها تشتغل بدون نت
//  • كل ملف = دورة L ثانية + X ثانية «تكملة» (نفس بداية الدورة بالضبط). كل L ثانية نشغّل نسخة جديدة
//    ونذوّبها ويا القديمة على نفس الصوت ← يدور للأبد بلا فاصل ولا طقّة، حتى لو المتصفح حط صمت صغير ببداية الملف
//  • يشتغل من soundscape.js (play/stop/الصوت العام) — هذا الملف بس يحمّل ويدوّر
//  • الأصوات نفسها متولّدة بـ Python (تركيب فيزيائي: أوتار بيانو/گيتار، فقاعات ماي، تغريد) — أي تغيير = اسم ملف جديد (-v2)
const L = 64, X = 3;
export const FILES = {
  "hq-piano": "snd/piano-v1.mp3",
  "hq-guitar": "snd/guitar-v1.mp3",
  "hq-strings": "snd/strings-v1.mp3",
  "hq-lofi": "snd/lofi-clean-v1.mp3",
  "hq-brook": "snd/brook-v1.mp3",
  "hq-birds": "snd/birds-v1.mp3",
  "hq-night": "snd/night-v1.mp3",
  "hq-bowls": "snd/bowls-v1.mp3",
  // 🔇 للعزل والتركيز (حسن 17/12) — tools/snd/iso.py: ضوضاء بالطيف وماي بالفقاعات، ثابتة ودورية
  "hq-mask": "snd/mask-v1.mp3", "hq-pink": "snd/pink-v1.mp3", "hq-stream": "snd/stream-v1.mp3", "hq-falls": "snd/falls-v1.mp3", "hq-cooler": "snd/cooler-v1.mp3"
};
let held = { k: "", buf: null };        // آخر صوت متفكوك (واحد بس بالذاكرة ~25MB)
const busy = {};
const mark = (k, on) => document.querySelectorAll(`[data-snd="${k}"]`).forEach((b) => b.classList.toggle("ld", on));
const decode = (c, ab) => new Promise((res, rej) => { try { const p = c.decodeAudioData(ab, res, rej); if (p && p.catch) p.catch(rej); } catch (e) { rej(e); } });
async function get(c, k) {
  if (held.k === k && held.buf) return held.buf;
  if (busy[k]) return busy[k];
  mark(k, true);
  const slow = setTimeout(() => import("./ui.js").then((u) => u.toast("⏳ يحمّل الصوت أول مرة… بعدها يشتغل بدون نت")).catch(() => {}), 1200);
  busy[k] = (async () => {
    try {
      const r = await fetch(FILES[k]); if (!r.ok) throw new Error("HTTP " + r.status);
      const buf = await decode(c, await r.arrayBuffer());
      held = { k, buf }; return buf;
    } finally { clearTimeout(slow); mark(k, false); delete busy[k]; }
  })();
  return busy[k];
}
// h = { reg(node), timer(id), alive() } من soundscape.js
export async function start(c, out, k, h) {
  if (!FILES[k]) return;
  let buf;
  try { buf = await get(c, k); }
  catch (e) { if (h.alive()) import("./ui.js").then((u) => u.toast("ما گدرت أحمّل الصوت — تأكد من النت (أول مرة بس)", "err")).catch(() => {}); return; }
  if (!h.alive()) return;
  let next = c.currentTime + 0.06, first = true;
  const sched = () => {
    if (!h.alive()) return;
    while (next < c.currentTime + 8) {
      const t0 = next, src = c.createBufferSource(), g = c.createGain();
      src.buffer = buf; src.connect(g); g.connect(out);
      if (first) { g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(1, t0 + 1.2); first = false; }   // دخول ناعم (الملف يبدي بنص الموسيقى)
      else { g.gain.setValueAtTime(0, t0); g.gain.setValueAtTime(0, t0 + 0.15); g.gain.linearRampToValueAtTime(1, t0 + X - 0.15); }
      g.gain.setValueAtTime(1, t0 + L + 0.15); g.gain.linearRampToValueAtTime(0, t0 + L + X - 0.15);   // نفس نافذة دخول النسخة الجاية
      src.start(t0); src.stop(t0 + L + X + 0.4);
      h.reg(src); h.reg(g);
      next += L;
    }
  };
  sched(); h.timer(setInterval(sched, 2500));
}
// نحمّل مسبقاً (مثلاً لما يفتح القائمة) — بدون تشغيل
export function prefetch(k) { try { if (FILES[k]) fetch(FILES[k]).catch(() => {}); } catch {} }
