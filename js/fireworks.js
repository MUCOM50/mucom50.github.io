// 🎆 ألعاب نارية جماعية — ليلة رأس السنة (طلب حسن 2026-12-11 «1 + 7»):
//  من 11:30 بالليل لحد 12:30: كل ضغطة = صاروخ، وصواريخ الدفعة كلها تطلع بالسما عند الكل (من زيادة مجموع الدفعة)،
//  وعدّاد «أطلقنا سوية». الساعة 12:00 بالضبط: انفجار جماعي على كل الشاشات و«2027» بالشرار.
//  المكان: كلية الطب بالليل (js/fwscene.js) والألعاب قدام البناية ووراها (🧱 لوحة الدفعة انشالت بطلب حسن 2026-12-11).
//  قبل الوقت: تجربة (الصواريخ ما تنحسب). كلها بـ Realtime Database (js/rt.js) — ما تصرف ولا قراءة من حصة Firestore:
//  كل طالب يكتب صواريخه + يزيد مجموع الدفعة بنفس الكتابة (كل 13 ثانية بالكثير)، والمجموع رقم صغير ينقرا كل 6 ثواني.
//  القواعد (.github/rtdb/fun.rules.json): بوقت الفعالية بس، ≤ 100 صاروخ بالكتابة، والمجموع لازم يطابق زيادة الطالب نفسه.
import { S, isStaff, goneAt } from "./state.js";
import { $, esc, toast, openSheet, pl } from "./ui.js";
import { rt, SV, denied } from "./rt.js";

const uid = () => (S.user && S.user.uid) || "";
export const YR = (now = new Date()) => (now.getMonth() === 0 ? now.getFullYear() : now.getFullYear() + 1); // السنة الجاية
export const MIDN = (y) => Date.UTC(y, 0, 1) - 108e5; // 12 بالليل ببغداد
const DEF = (y) => ({ on: true, start: MIDN(y) - 30 * 6e4, end: MIDN(y) + 30 * 6e4 });
const EVP = (y) => `fw/${y}`;
const KEY = () => "mucom50.fw." + uid();
const C = () => { try { return JSON.parse(localStorage.getItem(KEY()) || "{}") || {}; } catch { return {}; } };
const put = (o) => { try { localStorage.setItem(KEY(), JSON.stringify({ ...C(), ...o })); } catch {} };
const ms = (v) => (v == null ? 0 : typeof v === "number" ? v : v.toMillis ? v.toMillis() : +new Date(v));
const reduce = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
// ⏱️ «نفس اللحظة عند الكل»: تلفون ساعته غلط ياخذ الفرق من ساعة السيرفر (تاريخ رد ملف صغير من نفس الموقع — مرة بالجلسة، ولا قراءة Firebase)
let OFF = 0, SYN = null;
const NOW = () => Date.now() + OFF;
function syncClock() {
  if (SYN || (S.api && S.api.demo)) return SYN || Promise.resolve();
  return (SYN = (async () => {
    const a = Date.now(), r = await fetch("/sw.js?t=" + a, { method: "HEAD", cache: "no-store" }), b = Date.now(), d = Date.parse(r.headers.get("date") || "");
    if (!d || b - a > 4e3) { SYN = null; return; }
    const o = d + 500 - (a + b) / 2; OFF = Math.abs(o) > 2500 ? Math.round(o) : 0;
  })().catch(() => { SYN = null; }));
}
const nf = (n) => Number(n || 0).toLocaleString("en-US");
const DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
function clk(t) { const d = new Date(t), h = d.getHours(), hh = h % 12 || 12, mm = d.getMinutes(); return `${hh}${mm ? ":" + String(mm).padStart(2, "0") : ""} ${h < 12 ? (h < 5 ? "بالليل" : "الصبح") : h < 15 ? "الظهر" : h < 18 ? "العصر" : "بالليل"}`; }
const dayLbl = (t) => { const d = new Date(t); return `${DAYS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`; };
function hms(s) { s = Math.max(0, Math.ceil(s / 1000)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? `${h}:${String(m).padStart(2, "0")}` : `${m}`) + `:${String(x).padStart(2, "0")}`; }
function leftTxt(t) { const s = t - NOW(); if (s > 2 * 864e5) return pl(Math.ceil(s / 864e5), "يوم"); return hms(s); }
const rng = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ---------- البيانات ---------- */
const mapEv = (d) => (d && d.on != null ? { on: !!d.on, start: ms(d.start), end: ms(d.end) } : null);
let MEM = true; // بقائمة اللاعبين؟ (طلاب الدفعة المقبولين — تتحدّث كل 3 ساعات)
export async function getEv(y = YR(), force = false) {
  const c = C(), now = Date.now();
  if (!force && c.y === y && c.evAt && now - c.evAt < 10 * 6e4) { MEM = c.mem !== false; return c.ev || null; }
  let d; try { d = await rt.get(`${EVP(y)}/cfg`); MEM = true; }
  catch (e) { if (denied(e)) { MEM = false; put({ mem: false, evAt: now - 8 * 6e4 }); } return c.y === y ? c.ev || null : null; }
  const ev = mapEv(d); put({ y, ev, evAt: now, mem: true }); return ev;
}
// الكادر يفتح الصفحة أو المربع والفعالية بعدها ما انجهزت: تنجهز وحدها بالوقت الافتراضي (11:30 بالليل ← 12:30)
async function ensureEv(y) {
  const d = DEF(y);
  try { await rt.patch(EVP(y), { cfg: { on: true, start: d.start, end: d.end, by: uid(), at: SV.ts } }); return getEv(y, true); } catch { return null; }
}
// none = ما انجهزت، off = موقّفة، pre = قبل الوقت (تجربة)، live = هسة، done = خلصت (النتيجة لحد 2 الظهر)، over = انتهت
export function phase(ev, now = NOW()) {
  if (!ev) return "none";
  if (now > ev.end) return now < goneAt(ev.end, ev.end) ? "done" : "over";
  if (!ev.on) return "off";
  return now < ev.start ? "pre" : "live";
}
async function getMine(y) { try { const d = await rt.get(`fw/${y}/u/${uid()}`); return d ? { t: +d.t || 0, at: ms(d.at) } : null; } catch { return null; } }
// مجموع الدفعة: {n صواريخ، c مشاركين} — رقمين صغار بـ Realtime Database
// after: النسخة المحفوظة تنقبل بس إذا انجابت بعد هالوقت (بعد ما تخلص الليلة = المجموع النهائي)
export async function total(y = YR(), maxAge = 0, after = 0) {
  const c = C().tot;
  if (maxAge && c && c.y === y && c.got > after && Date.now() - c.got < maxAge) return c;
  const r = (await rt.get(`fw/${y}/s`)) || {}; const t = { y, n: +r.n || 0, c: +r.p || 0, got: Date.now() }; put({ tot: t }); return t;
}

/* ---------- 🔊 الصوت (يتولّد بالمتصفح — ماكو ملفات) ---------- */
let AC = null, NOISE = null, lastBoom = [], GEST = false;
const sndOn = () => { try { return localStorage.getItem("mucom50.fw.snd") !== "0"; } catch { return true; } };
function audio() {
  if (!sndOn() || !GEST) return null;
  try {
    if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); const n = AC.sampleRate * 1.2; NOISE = AC.createBuffer(1, n, AC.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
    if (AC.state === "suspended") AC.resume();
  } catch { return null; }
  return AC;
}
function whistle(v = 1) {
  const a = audio(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.type = "sine"; o.frequency.setValueAtTime(520 + Math.random() * 220, t); o.frequency.exponentialRampToValueAtTime(1500 + Math.random() * 400, t + .75);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.018 * v, t + .06); g.gain.exponentialRampToValueAtTime(.0001, t + .85);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + .9);
}
function boom(v = 1, delay = 0, far = false) { // far: البعيدة (ورا الكلية) صوتها مكتوم أكثر
  const a = audio(); if (!a) return; const now = performance.now();
  lastBoom = lastBoom.filter((x) => now - x < 1000); if (lastBoom.length > 7) return; lastBoom.push(now);
  const t = a.currentTime + delay, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = NOISE; f.type = "lowpass"; f.frequency.setValueAtTime(far ? 700 : 1500, t); f.frequency.exponentialRampToValueAtTime(far ? 110 : 170, t + .9);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.32 * v, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + 1.1);
  s.connect(f).connect(g).connect(a.destination); s.start(t); s.stop(t + 1.15);
}

// طقطقة (crackle): حبيبات صوت قصيرة عالية
function crackle(v = 1, delay = 0) {
  const a = audio(); if (!a) return;
  const t0 = a.currentTime + delay, n = 7 + ((Math.random() * 6) | 0);
  for (let i = 0; i < n; i++) {
    const t = t0 + Math.random() * .38, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = NOISE; f.type = "highpass"; f.frequency.value = 2200 + Math.random() * 1800;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.05 * v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .05);
    s.connect(f).connect(g).connect(a.destination); s.start(t, Math.random() * .8, .06);
  }
}

/* ---------- ✨ السما: ألعاب نارية «واقعية» (طلب حسن 22:25: «واقعية اكثر … من الامام والخلف») ----------
   كل قذيفة = كرة نجوم (توزيع كروي 3D): النجمة تطلع بسرعة وتبطّئ بمقاومة الهوا، الجاذبية تنزّلها، تحترق أبيض
   وبعدين بلونها وتلمع قبل ما تطفى، وتنرسم خط بطول سرعتها (مثل اللي تصوره الكاميرا). دخان خفيف يبقى ويضوّي ويا الانفجارات.
   طبقتين: ورا الكلية (أصغر وأبعد، صوتها يتأخر ويطلع مكتوم) وقدامها (أكبر، تضوّي الحيطان أكثر، والشجيرات القريبة تغطي إطلاقها). */
const COLS = ["255,214,120", "255,96,120", "90,225,170", "120,190,255", "255,150,215", "185,140,255", "255,250,240", "255,165,80", "120,255,150", "255,90,70"];
const GOLD = "255,196,104", WHITE = "255,246,226";
const KINDS = [["peony", 24], ["chrys", 18], ["willow", 12], ["ring", 8], ["palm", 8], ["crackle", 10], ["strobe", 6], ["double", 8], ["change", 6], ["heart", 2]];
const KW = KINDS.reduce((s, k) => s + k[1], 0);
function pickKind() { let r = Math.random() * KW; for (const [k, w] of KINDS) { if ((r -= w) < 0) return k; } return "peony"; }
const pickCol = (not) => { let c; do c = COLS[(Math.random() * COLS.length) | 0]; while (c === not && COLS.length > 1); return c; };
/* ⚡ المستويات (حسن 31/12: «جربتها على الايباد ثقيلة وتعلگ»): عدد نقاط اللوحة إلها سقف مهما كبرت الشاشة (الآيباد چان يرسم 4.3 مليون نقطة لكل طبقة)،
   ويبدي من مستوى يناسب الشاشة، وإذا الإطارات تبطّئ ينزل مستوى خلال ثلث ثانية (وينحفظ بالتلفون). px نقاط اللوحة · st نجوم · sp شرار · sm دخان · lit نقاط ضوء البناية */
const LV = [
  { px: 1.25e6, q: 1, st: 1450, sp: 1300, sm: 24, lit: 2.2e5, fine: 1, sh: 14 },
  { px: 9.5e5, q: .8, st: 1050, sp: 900, sm: 12, lit: 1.5e5, fine: 1, sh: 11 },
  { px: 5.5e5, q: .58, st: 640, sp: 520, sm: 5, lit: 8e4, fine: 0, sh: 8 },
  { px: 3e5, q: .4, st: 380, sp: 260, sm: 0, lit: 0, fine: 0, sh: 6 },
];
const LVK = "mucom50.fw.lv";
const DOT = new Map();
function dot(c) { // نقطة شرار: قلب مضوّي + هالة (صورة صغيرة جاهزة — أخف من رسم دائرة لكل شرارة)
  let s = DOT.get(c); if (s) return s;
  s = document.createElement("canvas"); s.width = s.height = 32; const x = s.getContext("2d"), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, `rgba(${hotOf(c)},1)`); gr.addColorStop(.26, `rgba(${c},.95)`); gr.addColorStop(.42, `rgba(${c},.2)`); gr.addColorStop(1, `rgba(${c},0)`); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); DOT.set(c, s); return s;
}
const HOT = new Map();
const hotOf = (c) => { let h = HOT.get(c); if (!h) { h = c.split(",").map((v) => Math.round((+v + 2 * 255) / 3)).join(","); HOT.set(c, h); } return h; };
const SMK = new Map();
function blob(c) { // دخان: بقعة ناعمة (رمادي، أو ملوّن لمن الانفجار يضوّيه)
  let s = SMK.get(c); if (s) return s;
  s = document.createElement("canvas"); s.width = s.height = 64; const x = s.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(${c},1)`); gr.addColorStop(.45, `rgba(${c},.5)`); gr.addColorStop(1, `rgba(${c},0)`); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); SMK.set(c, s); return s;
}
function Sky(page, scn) {
  const bg = $(".nf-bg", page), gb = bg.getContext("2d");
  const L0 = { cv: $(".nf-fx", page) }; L0.g = L0.cv.getContext("2d");
  const L1 = scn && scn.front ? { cv: scn.front, g: scn.front.getContext("2d") } : null;
  const front = () => (L1 && scn.ok ? L1 : L0);           // قبل ما تبين الكلية: كلها بالسما
  let W = 1, H = 1, D = 1, U = 1, raf = 0, last = 0, on = true, flashA = 0, nS = 0, tNow = 0;
  const R = [], SH = [], SP = [], SM = [];
  let lv = 0, G = LV[0], q = 1, MAXS = 1, MAXP = 1; // المستوى الحالي
  const setLv = (n) => { lv = Math.max(0, Math.min(LV.length - 1, n)); G = LV[lv]; q = G.q; MAXS = reduce() ? Math.min(520, G.st) : G.st; MAXP = reduce() ? Math.min(420, G.sp) : G.sp; if (scn) scn.level = { lit: G.lit, off: !G.lit }; };
  { let v = null; try { v = localStorage.getItem(LVK); } catch {} const r = page.getBoundingClientRect(); setLv(v != null && LV[+v] ? +v : r.width * r.height > 5.5e5 ? 1 : 0); }
  const rnd = Math.random;
  function size() {
    const r = page.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); const dp = window.devicePixelRatio || 1; U = Math.min(W, H) / 390;
    DB = Math.min(dp, 1.75, Math.sqrt(2.2e6 / (W * H))); bg.width = Math.round(W * DB); bg.height = Math.round(H * DB); // السما ثابتة: تنرسم مرة
    if (scn) scn.size();
    res(); paintSky();
  }
  let DB = 1;
  function res() { // دقة طبقات الألعاب حسب المستوى (البناية نفسها صورة، فتبقى حادة)
    D = Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(G.px / (W * H)));
    for (const L of [L0, L1]) if (L) { L.cv.width = Math.round(W * D); L.cv.height = Math.round(H * D); L.dirty = false; }
  }
  function paintSky() {
    gb.setTransform(DB, 0, 0, DB, 0, 0);
    if (scn && scn.ok) { // 🏛️ صورة الكلية بالليل قدام السما: هنا السما بس (توهّج المدينة عند خط السطوح + نجوم)
      const rt0 = Math.max(H * .2, Math.min(H * .9, scn.top() || H * .45)), k = rt0 / H;
      const gr = gb.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#03050F"); gr.addColorStop(k * .55, "#090E2A"); gr.addColorStop(k * .92, "#1B1640"); gr.addColorStop(Math.min(1, k + .06), "#33214A"); gr.addColorStop(1, "#33214A");
      gb.fillStyle = gr; gb.fillRect(0, 0, W, H);
      const r = rng(7); gb.fillStyle = "#fff";
      for (let i = 0; i < 170; i++) { const s = r() * 1.4 + .3, yy = r() * (rt0 + H * .25); gb.globalAlpha = (.18 + r() * .62) * Math.min(1, Math.max(.15, 1 - yy / (rt0 * 1.1))); gb.fillRect(r() * W, yy, s, s); }
      gb.globalAlpha = 1; return;
    }
    const gr = gb.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#03050F"); gr.addColorStop(.5, "#090F2C"); gr.addColorStop(.82, "#1A1442"); gr.addColorStop(1, "#2C1A3E");
    gb.fillStyle = gr; gb.fillRect(0, 0, W, H);
    const r = rng(7); gb.fillStyle = "#fff";
    for (let i = 0; i < 150; i++) { const s = r() * 1.4 + .3; gb.globalAlpha = .2 + r() * .6; gb.fillRect(r() * W, r() * H * .78, s, s); }
    gb.globalAlpha = 1;
    // بغداد بالليل: بنايات + قبة + منارة (ظل) — إذا صورة الكلية ما نزلت
    const h0 = Math.min(H * .12, 104), r2 = rng(11); gb.fillStyle = "#04050C"; gb.beginPath(); gb.moveTo(0, H);
    let x = 0; const tops = [];
    while (x < W) { const w = 16 + r2() * 44, h = h0 * (.3 + r2() * .62); gb.lineTo(x, H - h); gb.lineTo(x + w, H - h); tops.push([x, w, h]); x += w; }
    gb.lineTo(W, H); gb.closePath(); gb.fill();
    const cx = W * .28, dr = h0 * .4, dy = H - h0 * .66;
    gb.beginPath(); gb.arc(cx, dy, dr, Math.PI, 0); gb.fill(); gb.fillRect(cx - dr, dy, dr * 2, h0 * .66);
    gb.beginPath(); gb.moveTo(cx - 2, dy - dr); gb.lineTo(cx, dy - dr - h0 * .16); gb.lineTo(cx + 2, dy - dr); gb.fill();
    const mx = cx + dr * 2, mw = Math.max(5, h0 * .07); gb.fillRect(mx - mw / 2, H - h0 * 1.5, mw, h0 * 1.5);
    gb.fillRect(mx - mw, H - h0 * 1.18, mw * 2, h0 * .05);
    gb.beginPath(); gb.moveTo(mx - mw * .9, H - h0 * 1.5); gb.lineTo(mx, H - h0 * 1.72); gb.lineTo(mx + mw * .9, H - h0 * 1.5); gb.fill();
    for (const [bx, bw, bh] of tops) for (let i = 0; i < bw * bh / 260; i++) { if (r2() > .45) continue; gb.fillStyle = `rgba(255,${190 + (r2() * 40) | 0},120,${.18 + r2() * .35})`; gb.fillRect(bx + 3 + r2() * (bw - 7), H - bh + 4 + r2() * (bh - 10), 1.6, 2.2); }
  }
  const off = (L) => (L === L1 && scn ? scn.fOff() : { x: 0, y: 0 });
  // 🚀 صاروخ لنقطة على الشاشة (x, y). d: 0 = ورا الكلية، 1 = قدامها
  function rocket(px, py, o = {}) {
    // 👥 الزحمة: صاروخ الطالب نفسه يطلع دايماً، وصواريخ الدفعة تاخذ الباقي (وإلا السما تمتلي وضغطته ما تبيّن شي)
    if (o.me ? R.length > (lv > 1 ? 18 : 36) : R.length > (lv > 1 ? 9 : 16) || SH.length > G.sh * .75 || nS > MAXS * .68) return;
    const d = o.d ? 1 : 0, L = d ? front() : L0, f = off(L), sc = o.sc || 1;
    let ty = py;
    if (scn && scn.ok) { const rf = scn.roof(px); if (rf != null) ty = d ? Math.min(ty, rf + H * .1) : Math.min(ty, rf - H * .055); } // ورا: فوق السطوح · قدام: يكدر يغطي فوگ البناية
    ty = Math.max(H * .08, Math.min(ty, H * .74));
    const tx = px - f.x; ty -= f.y;
    R.push({ L, d, x0: tx + (rnd() - .5) * 50 * U, y0: H + 10, tx, ty, t: 0, dur: 1.05 + rnd() * .35 + (d ? 0 : .15), wob: (rnd() - .5) * 10 * U, ph: rnd() * 6, me: o.me, kind: o.kind || pickKind(), col: o.col || pickCol(), sc, v: o.v == null ? 1 : o.v });
    if (o.v !== 0) whistle((o.v == null ? 1 : o.v) * (d ? .9 : .45));
  }
  function spark(L, x, y, vx, vy, life, c, s, k = 3.2, g = 22) { if (SP.length >= MAXP) return; SP.push({ L, x, y, vx, vy, life, max: life, c, s, k, g }); }
  // 💥 الانفجار
  function burst(x, y, o = {}) {
    const d = o.d ? 1 : 0, L = o.L || (d ? front() : L0), sc = o.sc || 1, S = U * (d ? 1.25 : .74) * sc, kq = q * (reduce() ? .5 : 1) * (SH.length > G.sh * .6 ? .6 : 1); // زحمة: نجوم أقل لكل قذيفة
    const kind = o.kind || pickKind(), col = kind === "willow" || kind === "palm" ? GOLD : kind === "strobe" ? WHITE : o.col || pickCol(), col2 = pickCol(col);
    if (o.me) while (SH.length && (nS > MAXS - 95 * kq || SH.length > G.sh + 5)) { let i = SH.findIndex((z) => !z.me); if (i < 0) i = 0; nS -= SH[i].st.length; SH.splice(i, 1); } // أقدم وحدة تفسح المجال
    const sh = { L, d, x, y, t: 0, kind, col, S, st: [], seg: null, me: o.me };
    const V = (kind === "willow" ? 150 : kind === "palm" ? 240 : 205) * S * (.9 + rnd() * .2);
    const star = (vx, vy, z, o2) => { if (nS >= MAXS) return; nS++; sh.st.push({ x, y, vx, vy, z, age: 0, life: 1.5, max: 1.5, c: col, w: 1, k: 2.1, g: 30 * S, ph: rnd() * 6, gl: 0, ga: 0, ...o2 }); };
    const sphere = (n, sp, o2 = {}) => { for (let i = 0; i < n; i++) { const z = rnd() * 2 - 1, a = rnd() * 6.283, r = Math.sqrt(1 - z * z), v = sp * (.93 + rnd() * .14); star(Math.cos(a) * r * v, Math.sin(a) * r * v, z, { ...o2, life: (o2.life || 1.5) * (.85 + rnd() * .3), max: 0 }); } };
    if (kind === "ring") {
      const t1 = rnd() * 6.283, t2 = (rnd() - .5) * 2.4, u = [Math.cos(t1), Math.sin(t1) * Math.cos(t2), Math.sin(t1) * Math.sin(t2)], w0 = [-Math.sin(t1), Math.cos(t1) * Math.cos(t2), Math.cos(t1) * Math.sin(t2)];
      const n = (54 * kq) | 0; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, v = V * (.97 + rnd() * .06); star((Math.cos(a) * u[0] + Math.sin(a) * w0[0]) * v, (Math.cos(a) * u[1] + Math.sin(a) * w0[1]) * v, Math.cos(a) * u[2] + Math.sin(a) * w0[2], { life: 1.5 + rnd() * .3, max: 0 }); }
      sphere((12 * kq) | 0, V * .3, { c: WHITE, life: 1.1, w: .8 });
    } else if (kind === "willow") sphere((68 * kq) | 0, V * .82, { life: 3.1, k: 1.25, g: 36 * S, w: .85, gl: .03, gc: GOLD });
    else if (kind === "palm") { const n = 10 + ((rnd() * 3) | 0); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (rnd() - .5) * 3.2, v = V * (.85 + rnd() * .25); star(Math.cos(a) * v, Math.sin(a) * v * .8, rnd() * 2 - 1, { life: 1.9 + rnd() * .3, max: 0, k: 1.6, g: 34 * S, w: 2, gl: .016, gc: GOLD }); } }
    else if (kind === "crackle") sphere((60 * kq) | 0, V * .92, { life: .95, c: rnd() < .5 ? GOLD : WHITE, pop: 1, w: .9 });
    else if (kind === "strobe") sphere((56 * kq) | 0, V * .9, { life: 2, tw: 1, k: 2.3, w: .9 });
    else if (kind === "double") { sphere((60 * kq) | 0, V); sphere((30 * kq) | 0, V * .48, { c: col2, life: 1.3 }); }
    else if (kind === "change") sphere((80 * kq) | 0, V, { c2: col2, cf: .45, life: 1.75 });
    else if (kind === "heart") { const n = (56 * kq) | 0; for (let i = 0; i < n; i++) { const t = (i / n) * 6.283, hx = 16 * Math.sin(t) ** 3, hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); star(hx / 17 * V, hy / 17 * V, 0, { c: "255,110,150", life: 2, max: 0, k: 2.2, g: 12 * S, w: 1.7 }); } }
    else sphere(((kind === "chrys" ? 84 : 92) * kq) | 0, V, kind === "chrys" ? { life: 1.6, gl: .05, gc: null } : { life: 1.55 });
    for (const s of sh.st) if (!s.max) s.max = s.life;
    SH.push(sh);
    // دخان يبقى بعد الانفجار، والقريب يضوّي بلونه
    for (let i = 0; i < (reduce() ? 1 : 3) && SM.length < G.sm; i++) SM.push({ L, x: x + (rnd() - .5) * 60 * S, y: y + (rnd() - .5) * 50 * S, r: (55 + rnd() * 45) * S, a: .055 + rnd() * .045, t: 0, life: 7 + rnd() * 5, vx: (3 + rnd() * 5) * U, vy: (-1.5 + rnd() * 2.5) * U, lit: 1, lc: col });
    for (const m of SM) if (m.L === L) { const dd = Math.hypot(m.x - x, m.y - y), R0 = 230 * S; if (dd < R0) { const v = 1 - dd / R0; if (v > m.lit) { m.lit = v; m.lc = col; } } }
    // 💡 ضوء الانفجار على الكلية: القدامية أقوى (بيننا وبين الحيطان)
    if (scn) { const f = off(L); scn.light(x + f.x, y + f.y, kind === "crackle" || kind === "strobe" ? WHITE : col, d ? Math.min(.85, .62 * sc + .08) : Math.min(.55, .32 * sc + .08), d ? 1.15 : .9); }
    if (o.v == null || o.v) boom(Math.min(1, (o.v == null ? 1 : o.v) * sc * (d ? 1 : .55)), d ? .04 + rnd() * .06 : .3 + rnd() * .25, !d);
    if (kind === "crackle" && (o.v == null || o.v)) crackle(d ? .9 : .45, (d ? .85 : 1.1) + rnd() * .1);
  }
  // كتابة بالشرار (مثل «2027»): الشرار يطير من النص للحروف، يوقف شوية، وبعدين ينزل
  function word(txt, cy) {
    const c = document.createElement("canvas"), w = Math.round(W), h = Math.round(Math.min(H * .3, W * .42)); c.width = w; c.height = h;
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle";
    const fs = Math.min(w * .3, h * .85), ff = (z) => `800 ${Math.round(z)}px "IBM Plex Sans Arabic", system-ui, sans-serif`; x.font = ff(fs); const tw = x.measureText(txt).width; if (tw > w * .86) x.font = ff(fs * w * .86 / tw); x.fillText(txt, w / 2, h / 2);
    const dd = x.getImageData(0, 0, w, h).data, step = Math.max(2, Math.round(w / (txt.length > 5 ? 150 : 82))), pts = [];
    for (let yy = 0; yy < h; yy += step) for (let xx = 0; xx < w; xx += step) if (dd[(yy * w + xx) * 4 + 3] > 140) pts.push([xx, yy]);
    const keep = Math.min(pts.length, reduce() ? 200 : [900, 800, 660, 540][lv]), long = txt.length > 5, ox = W / 2, oy = cy + h * .1;
    for (let i = 0; i < keep; i++) { const [px0, py0] = pts[(i * pts.length / keep) | 0], px = px0 + (rnd() - .5) * step * .7, py = py0 + (rnd() - .5) * step * .7; if (SP.length >= MAXP + 400) break; SP.push({ L: L0, x: ox, y: oy, fx: ox, fy: oy, tx: px, ty: cy - h / 2 + py, wd: 1, t: 0, vx: 0, vy: 0, life: 6, max: 6, c: i % 4 === 0 ? WHITE : GOLD, s: (long ? 1.35 : 2.1) * U, k: 1, g: 26 * U, ph: rnd() * 6 }); }
    boom(1, 0); boom(.8, .15);
  }
  function step(dt) {
    tNow += dt;
    for (let i = R.length - 1; i >= 0; i--) {
      const r = R[i]; r.t += dt; const e = Math.min(1, r.t / r.dur), ee = 1 - (1 - e) * (1 - e);
      const x = r.x0 + (r.tx - r.x0) * ee + Math.sin(r.ph + r.t * 9) * r.wob * (1 - e) * .15, y = r.y0 + (r.ty - r.y0) * ee;
      const px = r.x == null ? x : r.x, py = r.y == null ? y : r.y; r.x = x; r.y = y; r.vx = (x - px) / Math.max(dt, .001); r.vy = (y - py) / Math.max(dt, .001);
      const S = U * (r.d ? 1.2 : .75), nT = Math.min(5, Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / (2 * U))));
      for (let j = 0; j < nT; j++) { const qq = (j + rnd()) / nT; spark(r.L, px + (x - px) * qq + (rnd() - .5) * 1.4 * U, py + (y - py) * qq, (rnd() - .5) * 14 * U, (10 + rnd() * 26) * U, .22 + rnd() * .3, rnd() < .3 ? WHITE : GOLD, (.9 + rnd() * .6) * S, 2.6, 30 * U); }
      if (e >= 1) { R.splice(i, 1); burst(r.x, r.y, { L: r.L, d: r.d, kind: r.kind, col: r.col, sc: r.sc, v: r.v, me: r.me }); }
    }
    for (let i = SH.length - 1; i >= 0; i--) {
      const sh = SH[i]; sh.t += dt; let alive = 0;
      for (let j = sh.st.length - 1; j >= 0; j--) {
        const s = sh.st[j]; s.life -= dt; s.age += dt;
        if (s.life <= 0) {
          if (s.pop) for (let k = 0; k < 4; k++) { const a = rnd() * 6.283, v = (40 + rnd() * 50) * sh.S; spark(sh.L, s.x, s.y, Math.cos(a) * v, Math.sin(a) * v, .08 + rnd() * .1, WHITE, 1.6 * sh.S, 6, 0); }
          sh.st.splice(j, 1); nS--; continue;
        }
        const dr = Math.exp(-s.k * dt); s.vx *= dr; s.vy = s.vy * dr + s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; alive++;
        if (s.gl && (s.ga += dt) >= s.gl) { s.ga = 0; spark(sh.L, s.x, s.y, s.vx * .1 + (rnd() - .5) * 8 * U, s.vy * .1 + rnd() * 6 * U, (s.gc === GOLD ? .55 : .3) + rnd() * .35, s.gc || hotOf(s.c), (.9 + rnd() * .6) * sh.S, 2.4, 18 * U); }
      }
      if (!alive && sh.t > .6) SH.splice(i, 1);
    }
    for (let i = SP.length - 1; i >= 0; i--) {
      const p = SP[i]; p.life -= dt; if (p.life <= 0) { SP.splice(i, 1); continue; }
      if (p.wd) { // شرار الكتابة
        p.t += dt;
        if (p.t < 1) { const e = 1 - Math.pow(1 - p.t, 3); p.x = p.fx + (p.tx - p.fx) * e; p.y = p.fy + (p.ty - p.fy) * e; continue; }
        if (p.t < 4.2) { p.x = p.tx + Math.sin(p.t * 9 + p.ph) * .3; p.y = p.ty; continue; }
        p.wd = 0; p.vx = (rnd() - .5) * 30 * U; p.vy = rnd() * 12 * U;
      }
      const dr = Math.exp(-p.k * dt); p.vx *= dr; p.vy = p.vy * dr + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    }
    for (let i = SM.length - 1; i >= 0; i--) { const m = SM[i]; m.t += dt; if (m.t >= m.life) { SM.splice(i, 1); continue; } m.x += m.vx * dt; m.y += m.vy * dt; m.lit *= Math.exp(-dt * 2.4); }
  }
  const AB = [.22, .45, .7, .95], segs = Array.from({ length: 12 }, () => []), tails = Array.from({ length: 12 }, () => []);
  function drawLayer(L) {
    const g = L.g; let any = L === L0 && flashA > .005; // طبقة فاضية ما تنرسم
    if (!any) for (const A of [SH, SP, R, SM]) { for (const o of A) if (o.L === L) { any = true; break; } if (any) break; }
    if (!any && !L.dirty) return; L.dirty = any;
    g.setTransform(D, 0, 0, D, 0, 0); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.clearRect(0, 0, W, H); if (!any) return;
    // دخان
    for (const m of SM) if (m.L === L) {
      const f = m.t / m.life, a = m.a * Math.min(1, m.t / .7) * (1 - f) * (1 - f * .3), r = m.r * (1 + m.t * .07);
      if (a > .01) { g.globalAlpha = a; g.drawImage(blob("120,128,150"), m.x - r, m.y - r, r * 2, r * 2); }
      if (m.lit > .03) { g.globalCompositeOperation = "lighter"; g.globalAlpha = Math.min(1, m.lit * .32 * (1 - f)); g.drawImage(blob(m.lc), m.x - r, m.y - r, r * 2, r * 2); g.globalCompositeOperation = "source-over"; }
    }
    g.globalCompositeOperation = "lighter";
    // وميض الانفجار + توهّج لونه بالهوا
    for (const sh of SH) if (sh.L === L) {
      const fa = Math.exp(-sh.t / .075), ca = .15 * Math.exp(-sh.t / .55);
      if (fa > .02) { const r = 34 * sh.S; g.globalAlpha = Math.min(1, fa * .62); g.drawImage(blob(hotOf(sh.col)), sh.x - r, sh.y - r, r * 2, r * 2); g.globalAlpha = Math.min(1, fa); g.drawImage(dot(WHITE), sh.x - r * .5, sh.y - r * .5, r, r); }
      if (ca > .018 && lv < 3) { const r = (lv ? 150 : 190) * sh.S; g.globalAlpha = ca; g.drawImage(blob(sh.col), sh.x - r, sh.y - r, r * 2, r * 2); }
    }
    // النجوم: خط بطول سرعتها (يطول بالبداية ويقصر وهي تبطّئ)، مجمّعة حسب اللون والإضاءة — مرتين: هالة عريضة + قلب
    g.lineCap = G.fine ? "round" : "butt"; g.globalAlpha = 1;
    for (const sh of SH) if (sh.L === L) {
      const cs = [hotOf(sh.col), sh.col, null]; for (const a of segs) a.length = 0; for (const a of tails) a.length = 0;
      for (const s of sh.st) {
        const f = 1 - s.life / s.max; let a = f < .7 ? 1 : (1 - f) / .3;
        if (s.tw) a *= f > .25 && Math.sin(tNow * 34 + s.ph) < .15 ? .1 : 1;
        else if (f > .5) a *= .72 + .28 * rnd();
        a *= .68 + .32 * (s.z + 1) / 2;
        if (a < .05) continue;
        let ci = s.age < .09 ? 0 : 1; if (s.c !== sh.col) { cs[2] = s.age < .09 ? hotOf(s.c) : s.c; ci = 2; } if (s.c2 && f > s.cf) { cs[2] = s.c2; ci = 2; }
        const b = a > .8 ? 3 : a > .55 ? 2 : a > .3 ? 1 : 0, tau = .03, hx = s.x - s.vx * tau, hy = s.y - s.vy * tau;
        segs[ci * 4 + b].push(hx, hy, s.x, s.y, s.w);
        tails[ci * 4 + b].push(s.x - s.vx * tau * 3.2, s.y - s.vy * tau * 3.2, hx, hy, s.w); // ذيل يخفت ورا الراس (مثل الكاميرا)
      }
      const lw = 1.3 * sh.S, line = (A) => { g.beginPath(); for (let k = 0; k < A.length; k += 5) { g.moveTo(A[k], A[k + 1]); g.lineTo(A[k + 2] + .01, A[k + 3]); } g.stroke(); };
      for (let pass = 0; pass < 4; pass++) for (let i = 0; i < 12; i++) {
        const A = pass === 0 ? tails[i] : segs[i]; if (!A.length || !cs[i >> 2]) continue;
        const b = i & 3;
        if (pass === 0) { if (lv > 2) continue; g.strokeStyle = `rgba(${cs[i >> 2]},${AB[b] * .3})`; g.lineWidth = lw * .7 * A[4]; }
        else if (pass === 1) { if (b < 2 || lv || SH.length > 7) continue; g.strokeStyle = `rgba(${cs[i >> 2]},${AB[b] * .13})`; g.lineWidth = lw * 2.5 * A[4]; } // هالة
        else if (pass === 2) { g.strokeStyle = `rgba(${cs[i >> 2]},${AB[b]})`; g.lineWidth = lw * A[4]; }
        else { if (b < 3 || !G.fine || SH.length > 10) continue; g.strokeStyle = "rgba(255,252,238,.75)"; g.lineWidth = lw * .42 * A[4]; } // قلب أبيض للنجمة الحارة
        line(A);
      }
    }
    // الشرار الصغير (ذيول، طقطقة، الكتابة)
    for (const p of SP) if (p.L === L) {
      let a = p.wd ? .85 + .15 * Math.sin(tNow * 20 + p.ph) : Math.min(1, p.life / (p.max * .6)); if (!p.wd && rnd() < .12) a *= .4;
      if (a < .05) continue; const z = p.s * 2.3; g.globalAlpha = a; g.drawImage(dot(p.c), p.x - z, p.y - z, z * 2, z * 2);
    }
    g.globalAlpha = 1;
    // رؤوس الصواريخ
    for (const r of R) if (r.L === L && r.x != null) { const z = (r.d ? 11 : 7.5) * U; g.drawImage(dot(GOLD), r.x - z, r.y - z, z * 2, z * 2); }
    if (L === L0 && flashA > .005) { g.globalAlpha = flashA; g.fillStyle = "#FFE9C4"; g.fillRect(0, 0, W, H); flashA *= .86; }
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
  }
  // ⚡ يقيس كل إطار: بطيء 14 إطار ورا بعض ← ينزل مستوى. وإذا النزول ما فاد (توفير الطاقة بالآيفون/الآيباد = 30 إطار دائماً) يرجع ويثبت
  let ema = 16, bad = 0, seen = 0, probe = null, lock = false;
  function tune(raw) {
    if (raw > 400) return; ema += (raw - ema) * .12; if (++seen < 12) return;
    if (probe) { if (++probe.n < 40) return; if (ema > probe.ema * .93 && probe.ema > 29 && probe.ema < 37) { setLv(probe.lv); res(); lock = true; } probe = null; keep(); return; }
    if (lock) { if (ema > 42) { lock = false; bad = 0; } return; }
    if (ema > 23.5) { if (++bad > 13 && lv < LV.length - 1) { bad = 0; probe = { lv, ema, n: 0 }; setLv(lv + 1); res(); } } else bad = Math.max(0, bad - 1);
  }
  const keep = () => { try { localStorage.setItem(LVK, String(lv)); } catch {} };
  function frame(now) {
    if (!on) return;
    if (!page.isConnected) { on = false; return; }
    const raw = last ? now - last : 16, dt = Math.min(.11, raw / 1000); last = now; tune(raw); // الوقت حقيقي حتى إذا الإطارات قليلة (ما تصير حركة بطيئة)
    step(dt); drawLayer(L0); if (L1) drawLayer(L1); if (scn) scn.frame(dt, now); raf = requestAnimationFrame(frame);
  }
  size(); raf = requestAnimationFrame(frame);
  return {
    size, rocket, burst, word, get lv() { return lv; }, get W() { return W; }, get H() { return H; }, busy: () => R.length + (nS > 600 ? 1 : 0),
    flash(a = .55) { flashA = reduce() ? .12 : a * .6; if (scn) scn.light(W / 2, H * .12, "255,228,190", Math.min(1, a * 1.3), 1.8); }, stop() { on = false; cancelAnimationFrame(raf); if (seen > 200) keep(); }, paint: () => paintSky(),
  };
}

/* ---------- الصفحة ---------- */
const KSEL = [["", "🎲", "منوّع"], ["chrys", "🎆", "أقحوان"], ["willow", "🌾", "صفصاف ذهبي"], ["palm", "🌴", "نخلة"], ["ring", "🪐", "حلقة"], ["heart", "❤️", "قلب"], ["crackle", "✨", "طقطقة"], ["change", "🌈", "يتبدّل لونه"]];
let KIND = "";
let B = null, SKY = null, ST = null, iv = 0, WL = null, SCN = null;
const alive = () => B && B.isConnected;
const shut = () => !alive() || !B.closest("#sheet-root.open");
function cleanup() {
  clearInterval(iv); iv = 0;
  if (SKY) { SKY.stop(); SKY = null; }
  if (SCN) { try { SCN.destroy(); } catch {} SCN = null; }
  if (ST) { (ST.tm || []).forEach(clearTimeout); flush(true); }
  if (document.documentElement.classList.contains("nf-on")) { document.documentElement.classList.remove("nf-on"); document.dispatchEvent(new Event("visibilitychange")); }
  try { if (WL) WL.release(); } catch {} WL = null;
}
export async function openFw() {
  if (S.guest || !S.user) return toast("سجّل دخول بحسابك حتى تشارك 🎆");
  cleanup();
  const y = YR();
  B = openSheet(`<div class="nf-page" id="nf-page"><canvas class="nf-bg"></canvas><canvas class="nf-fx"></canvas>
    <div class="nf-hud"><button class="nf-tag" id="nf-tag" type="button">🎆 ليلة رأس السنة · MUCOM 50</button>
      <div class="nf-clock" id="nf-clock"><small id="nf-cl-l"></small><b id="nf-cl"></b></div><div class="nf-wv" id="nf-wv" hidden></div>
      <div class="nf-ten" id="nf-ten" aria-live="assertive"></div>
      <div class="nf-bot"><button class="nf-mem" id="nf-mem" type="button" hidden>📸 صورة الذكرى</button><p class="nf-hint" id="nf-hint">اضغط بأي مكان = صاروخ 🚀 · اضغط مطوّل = صاروخ جبير 💥</p><div class="nf-kinds" id="nf-kinds" role="group" aria-label="نوع الصاروخ">${KSEL.map(([k, i, n]) => `<button type="button" data-k="${k}" aria-label="${n}" title="${n}" class="${k === KIND ? "on" : ""}">${i}</button>`).join("")}</div><div class="nf-cnt" id="nf-cnt" hidden></div></div></div>
    <button class="nf-snd" id="nf-snd" type="button" aria-label="الصوت">${sndOn() ? "🔊" : "🔇"}</button>
    <div class="nf-intro" id="nf-intro" hidden></div></div>`, "full nf-sheet");
  const page = $("#nf-page", B);
  setTimeout(() => { if (page.isConnected) document.documentElement.classList.add("nf-on"); }, 420);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  if (!alive()) return;
  try { const { Scene } = await import("./fwscene.js"); if (alive()) SCN = Scene(page); } catch { SCN = null; } // 🏛️ الكلية بالليل (3D)
  if (!alive()) return;
  SKY = Sky(page, SCN);
  if (SCN) SCN.ready.then((ok) => { if (ok && SKY && alive()) setTimeout(() => SKY && SKY.paint(), 700); }); // السما القديمة تنشال بعد ما الكلية تبين
  syncClock();
  let ev = await getEv(y, true);
  if (!ev && isStaff()) ev = await ensureEv(y);
  if (!alive()) return;
  const c = C(), mine = await getMine(y);
  ST = { y, ev, ph: "", fin: false, tm: [], wErr: 0, pErr: 0, jw: Math.random(), pend: c.py === y ? +c.pend || 0 : 0, sent: mine ? mine.t : 0, lastW: mine ? mine.at : 0, since: 0, q: 0, lastN: null, cnt: null, pollAt: 0, writing: false, polling: false, taps: [], mineN: mine ? mine.t : 0, intro: true, tenAt: 0, lastLaunch: 0, rush: 0 };
  ST.mineN += ST.pend;
  bind(page);
  hud(); tick();
  iv = setInterval(tick, 1000);
}

function bind(page) {
  page.addEventListener("pointerdown", (e) => {
    GEST = true; // الصوت يشتغل بس بعد أول لمسة
    if (e.target.closest("button, a, input, label, .nf-intro, .nf-card")) return;
    const r = page.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; launch(x, y);
    if (SCN) SCN.nudge(x, y);
    // 💥 ضغطة مطوّلة = شحن، ومن ترفع إصبعك يطلع صاروخ جبير بنفس المكان
    drop(); const t0 = performance.now(), tm = setTimeout(() => { if (!HOLD || !alive()) return; const c = document.createElement("div"); c.className = "nf-chg"; c.style.left = x + "px"; c.style.top = y + "px"; page.appendChild(c); HOLD.el = c; }, 330);
    HOLD = { x, y, t0, tm, el: null };
  });
  const up = (go) => { const h = HOLD; if (!h) return; const el = h.el; drop(); if (go && el) launch(h.x, h.y, 1.35 + Math.min(.65, (performance.now() - h.t0 - 330) / 1700)); };
  page.addEventListener("pointerup", () => up(true)); page.addEventListener("pointercancel", () => up(false)); page.addEventListener("contextmenu", (e) => e.preventDefault());
  $("#nf-kinds", page).onclick = (e) => { const b = e.target.closest("[data-k]"); if (!b) return; KIND = b.dataset.k; page.querySelectorAll("#nf-kinds button").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); other(.9, KIND); };
  page.addEventListener("click", (e) => { if (SCN && !e.target.closest("button, a, input, label, .nf-intro")) SCN.askTilt(); }); // آيفون: إذن الميلان يحتاج «click»
  $("#nf-snd", page).onclick = (e) => { const on = !sndOn(); try { localStorage.setItem("mucom50.fw.snd", on ? "1" : "0"); } catch {} e.currentTarget.textContent = on ? "🔊" : "🔇"; if (on) audio(); };
  $("#nf-mem", page).onclick = () => memory();
  $("#nf-tag", page).onclick = () => { const b = $("#nf-intro", B); if (b && ST && ST.ph !== "live" && b.innerHTML) b.hidden = false; };
}
let rzF = 0;
addEventListener("navchange", () => { if (B && shut()) { cleanup(); B = null; } }); // انسدت ← الرئيسية ترجع فوراً (بلا انتظار الثانية الجاية)
addEventListener("resize", () => { if (!alive() || !SKY) return; cancelAnimationFrame(rzF); rzF = requestAnimationFrame(() => { if (SKY) SKY.size(); }); });
document.addEventListener("visibilitychange", () => { if (!alive() || !ST) return; if (document.hidden) flush(true); else wake(ST.ph === "live"); });
let HOLD = null; function drop() { if (HOLD) { clearTimeout(HOLD.tm); if (HOLD.el) HOLD.el.remove(); HOLD = null; } }
function launch(x, y, big = 0) {
  if (!SKY || !ST) return;
  const now = Date.now();
  const rf = SCN && SCN.ok ? SCN.roof(x) : null; // ضغطة على البناية = صاروخ قدامها، وبالسما = قدام أو ورا
  SKY.rocket(x, y, { v: 1, d: rf != null && y > rf - SKY.H * .02 ? 1 : Math.random() < .5 ? 1 : 0, sc: big || .95 + Math.random() * .2, kind: KIND || (ST.wv && ST.wv.k) || undefined, me: 1 }); ST.lastLaunch = now;
  try { navigator.vibrate && navigator.vibrate(10); } catch {}
  ST.taps = ST.taps.filter((t) => now - t < 1000);
  if (ST.ph === "live" && ST.taps.length < 6) { ST.taps.push(now); ST.pend++; ST.mineN++; put({ pend: ST.pend, py: ST.y }); cnt(); }
  const h = $("#nf-hint", B); if (h && ++ST.hintN > 2) h.classList.add("off");
}

/* ---------- العدّاد: صواريخي + مجموع الدفعة بنفس الكتابة، والمجموع رقم صغير ينقرا كل كم ثانية ----------
   🛡️ ضغط ليلة رأس السنة (طلب حسن «تتأكد ان من يأثرن على المنصة»): كلها طلبات REST صغيرة على Realtime Database
   (ما تنحسب من الـ 100 اتصال، ولا تلمس Firestore). وفوقها: كل تلفون بفاصل عشوائي (ما يكتبون سوية)، أبطأ بالدقايق
   اللي حول الـ 12 (الكل موجود)، وإذا السيرفر ما رد: نوقّف ونعيد بعد وقت يتضاعف (لحد دقيقة) — والصواريخ تكمل بالتلفون. */
const PEAK = (y, now = NOW()) => now > MIDN(y) - 15e4 && now < MIDN(y) + 15e4; // دقيقتين ونص قبل وبعد الـ 12
const back = (n, base) => Math.min(6e4, base * Math.pow(2, Math.min(4, n)));
function wGap() { if (!ST) return 14e3; if (ST.wErr) return back(ST.wErr, 15e3); return PEAK(ST.y) ? 2e4 + ST.jw * 6e3 : 14e3 + ST.jw * 4e3; }
function pGap() { if (!ST) return 7e3; if (ST.pErr) return back(ST.pErr, 8e3); return (PEAK(ST.y) ? 1e4 + Math.random() * 4e3 : 6e3 + Math.random() * 2500) * (1 + Math.min(1, (ST.cnt || 0) / 900)); } // كل ما زاد العدد القراءة أبطأ
async function flush(hide = false) {
  if (!ST || ST.writing || !ST.pend || phase(ST.ev) !== "live" || !MEM) return;
  if (Date.now() - ST.lastW < (hide && !ST.wErr ? 13500 : wGap())) return;
  const add = Math.min(ST.pend, 100), t = ST.sent + add, y = ST.y, me = uid(), first = !ST.sent;
  ST.writing = true;
  try {
    await rt.patch(EVP(y), { [`u/${me}`]: { t, at: SV.ts }, "s/n": SV.inc(add), ...(first ? { "s/p": SV.inc(1) } : {}) }, { print: "silent" });
    ST.sent = t; ST.pend -= add; ST.since += add; ST.lastW = Date.now(); ST.wErr = 0; ST.jw = Math.random(); put({ pend: ST.pend, py: y });
  } catch (e) {
    ST.lastW = Date.now(); if (!denied(e)) ST.wErr = (ST.wErr || 0) + 1; // السيرفر مضغوط/ماكو نت: الصواريخ تنحفظ بالتلفون وتنبعث بعدين
    if (!hide && denied(e)) { const m = await getMine(y); if (m && ST) { ST.sent = Math.max(ST.sent, m.t); ST.lastW = Math.max(ST.lastW - 13500, m.at || 0); } }
  }
  if (ST) ST.writing = false;
}
async function poll() {
  if (!ST || ST.polling) return; ST.polling = true;
  try {
    const t = await total(ST.y);
    if (t.n != null) { if (ST.lastN != null) { const d = t.n - ST.lastN - ST.since; if (d > 0) { ST.q = Math.min(320, ST.q + d); ST.big = Math.min(.5, d / 1400); } } ST.lastN = t.n; ST.since = 0; }
    ST.cnt = t.c; ST.pErr = 0;
  } catch { if (ST) ST.pErr = (ST.pErr || 0) + 1; }
  if (ST) { ST.pollAt = Date.now(); ST.pNext = pGap(); ST.polling = false; cnt(); }
}
// 🎯 هدف الدفعة: كل ما المجموع يعبر رقم ← احتفال على كل الشاشات (من نفس الرقم اللي ينقرا، بلا طلبات زايدة)
const GOALS = [50, 100, 250, 500, 1000, 2000, 3500, 5000, 7500, 1e4, 15e3, 2e4, 3e4, 4e4, 5e4, 75e3, 1e5, 15e4, 2e5, 3e5, 5e5, 75e4, 1e6];
const PGOALS = [25, 50, 75, 100, 150, 200, 250, 300, 350, 400, 450, 500, 750, 1e3]; // 👥 كل ما ينضم عدد جديد
function hit(t, k = "") {
  const pg = $("#nf-page", B); if (!pg) return; pg.querySelectorAll(".nf-hit").forEach((x) => x.remove()); // وحدة بس بكل وقت
  const el = document.createElement("div"); el.className = "nf-hit " + k; el.textContent = t; pg.appendChild(el); setTimeout(() => el.remove(), 3700);
}
const quiet = () => { const l = MIDN(ST.y) - NOW(); return l < 15e3 && l > -3e4; }; // حوالي الـ 12 الشاشة للعد و«2027» بس
function goal(n) {
  const g = GOALS.filter((x) => x <= n).pop() || 0;
  if (ST.goal != null && g > ST.goal && SKY && !document.hidden) {
    if (!quiet()) hit(`🎯 وصلنا ${nf(g)} صاروخ سوية!`);
    for (let i = 0; i < 7; i++) ST.tm.push(setTimeout(() => other(1.15, i % 2 ? "willow" : "chrys"), i * 190));
  }
  ST.goal = Math.max(ST.goal || 0, g);
}
function crowd(c) {
  const g = PGOALS.filter((x) => x <= c).pop() || 0;
  if (ST.pg != null && g > ST.pg && SKY && !document.hidden && !quiet()) { hit(`👥 صرنا ${nf(g)} طالب سوية!`); for (let i = 0; i < 5; i++) ST.tm.push(setTimeout(() => other(1.1, "ring"), i * 170)); }
  ST.pg = Math.max(ST.pg || 0, g);
}
/* 🌊 الموجات الجماعية (حسن 31/12: «طورها بعد»): كل 5 دقايق نفس العرض بنفس اللحظة ونفس الأماكن على كل الشاشات —
   من الساعة بس (رقم عشوائي ثابت)، فصفر طلبات مهما زاد العدد. الدقيقة من 12 · النوع · الاسم */
const WAVES = [[-25, "willow", "الذهب 🌾"], [-20, "heart", "القلوب ❤️"], [-15, "palm", "النخيل 🌴"], [-10, "ring", "الحلقات 🪐"], [-5, "crackle", "الطقطقة ✨"], [5, "change", "الألوان 🌈"], [10, "heart", "القلوب ❤️"], [15, "willow", "الذهب 🌾"], [20, "palm", "النخيل 🌴"], [25, "", "الختام 🎆"]].map(([m, k, n]) => ({ m, k, n }));
const WLEN = 22e3;
function wave(now, ph) {
  const el = $("#nf-wv", B), mid = MIDN(ST.y), at = (w) => mid + w.m * 6e4; if (!el) return;
  const cur = ph === "live" ? WAVES.find((w) => now >= at(w) && now < at(w) + WLEN) : null;
  const nx = ph === "live" && !cur ? WAVES.find((w) => at(w) > now && at(w) < ST.ev.end) : null, left = mid - now;
  const t = cur ? `🌊 موجة ${cur.n} هسة — أطلق وياهم!` : nx && !(left > 0 && left < 9e4) && !(left <= 0 && left > -4e4) ? `🌊 موجة ${nx.n} بعد ${hms(at(nx) - now)}` : "";
  if (el.textContent !== t) el.textContent = t; el.hidden = !t; el.classList.toggle("on", !!cur);
  if (cur === (ST.wv || null) || (cur && cur === ST.wv)) return;
  ST.wv = cur; if (!cur || !SKY || document.hidden) return;
  hit(`🌊 موجة ${cur.n}`, "wv");
  const r = rng(ST.y * 100 + cur.m), skip = now - at(cur), N = 28;
  for (let i = 0; i < N; i++) {
    const side = i % 2, x = side ? 1 - .1 - r() * .32 : .1 + r() * .32, y = .14 + r() * .26, d = r() < .4 ? 1 : 0, c = COLS[(r() * COLS.length) | 0], t0 = 500 + ((i >> 1) * 1300) + side * 160 - skip; // أزواج: يمين ويسار
    if (t0 > -300) ST.tm.push(setTimeout(() => SKY && SKY.rocket(SKY.W * x, SKY.H * y, { d, kind: cur.k || undefined, col: c, sc: 1.15, v: .6, me: 1 }), Math.max(0, t0)));
  }
  if (cur.m === 25) ST.tm.push(setTimeout(() => SKY && SKY.word("MUCOM 50", skyMid()), Math.max(0, 9e3 - skip)));
}
/* 📸 صورة الذكرى: لقطة السما وقت «2027» + أرقام الطالب والدفعة (تنرسم بالتلفون، بلا اسم، وما تنرفع لأي مكان) */
function snap() {
  const pg = $("#nf-page", B); if (!pg || !SKY) return null;
  const W = SKY.W, H = SKY.H, c = document.createElement("canvas"); c.width = 1080; c.height = 1920;
  const g = c.getContext("2d"), k = Math.max(1080 / W, 1920 / H) * (W > H * 1.2 ? .84 : 1), pr = pg.getBoundingClientRect(), ox = (1080 - W * k) / 2, oy = H * k < 1919 ? 1920 - H * k : -Math.min(270, (H * k - 1920) * .65); // الكلية تبين فوك الكلام
  g.fillStyle = "#050815"; g.fillRect(0, 0, 1080, 1920);
  for (const e of pg.querySelectorAll("canvas, img")) {
    if (e.hidden || e.closest(".nf-card") || !e.getClientRects().length || !(e.width || e.naturalWidth)) continue;
    const q = e.getBoundingClientRect(), cs = getComputedStyle(e); if (cs.visibility === "hidden" || +cs.opacity === 0) continue;
    g.globalAlpha = +cs.opacity || 1; g.globalCompositeOperation = cs.mixBlendMode === "screen" ? "screen" : "source-over";
    try { g.drawImage(e, ox + (q.left - pr.left) * k, oy + (q.top - pr.top) * k, q.width * k, q.height * k); } catch {}
  }
  g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; return c;
}
async function memory() {
  if (!ST || !SKY || ST.mem) return; ST.mem = true;
  const btn = $("#nf-mem", B); if (btn) btn.disabled = true;
  try {
    const intro = $("#nf-intro", B); if (intro) intro.hidden = true;
    for (let i = 0; i < 30 && ST && ST.finAt && !ST.snap && Date.now() - ST.finAt < 7e3; i++) await new Promise((r) => setTimeout(r, 250)); // «2027» بعدها بالسما: ننتظر لقطتها
    if (!ST || !alive()) return;
    if (!ST.snap) { SKY.word(String(ST.y), skyMid()); for (let i = 0; i < 4; i++) other(1.1); await new Promise((r) => setTimeout(r, 2100)); if (!ST || !alive()) return; }
    const base = ST.snap || snap(); if (!base) return;
    const c = document.createElement("canvas"); c.width = 1080; c.height = 1920; const g = c.getContext("2d"); g.drawImage(base, 0, 0);
    const gr = g.createLinearGradient(0, 1220, 0, 1920); gr.addColorStop(0, "rgba(5,7,20,0)"); gr.addColorStop(.3, "rgba(5,7,20,.8)"); gr.addColorStop(1, "rgba(5,7,20,.96)"); g.fillStyle = gr; g.fillRect(0, 1220, 1080, 700);
    const F = (w, z) => { g.font = `${w} ${z}px "IBM Plex Sans Arabic", system-ui, sans-serif`; }, T = (t, y, col, w, z) => { F(w, z); const m = g.measureText(t).width; if (m > 960) F(w, z * 960 / m); g.fillStyle = col; g.fillText(t, 540, y); };
    g.textAlign = "center"; g.textBaseline = "middle"; g.direction = "rtl";
    const n = ST.lastN == null ? 0 : ST.lastN + ST.since + ST.pend;
    T(`استقبلت ${ST.y} ويا دفعتي`, 1440, "#FFE3A1", 800, 88);
    if (ST.mineN) T(ST.mineN === 1 ? "أطلقت صاروخ واحد" : ST.mineN === 2 ? "أطلقت صاروخين" : `أطلقت ${nf(ST.mineN)} ${ST.mineN <= 10 ? "صواريخ" : "صاروخ"}`, 1560, "#FFFFFF", 700, 62);
    if (n) T(`وسوية أطلقنا ${nf(n)} صاروخ${ST.cnt > 10 ? ` · ${nf(ST.cnt)} طالب وطالبة` : ""}`, 1650, "#D9D3EA", 500, 46);
    g.fillStyle = "rgba(255,227,161,.45)"; g.fillRect(440, 1720, 200, 3); g.direction = "ltr"; T("MUCOM 50", 1785, "#FFFFFF", 800, 54);
    const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", .92)); if (!blob || !alive()) return;
    const url = URL.createObjectURL(blob), file = new File([blob], `MUCOM50-${ST.y}.jpg`, { type: "image/jpeg" }), can = !!(navigator.canShare && navigator.canShare({ files: [file] }));
    const box = document.createElement("div"); box.className = "nf-card";
    box.innerHTML = `<img alt="صورة الذكرى" src="${url}"><div><button class="nf-btn" type="button" data-s>${can ? "📤 شارك أو احفظ" : "⬇️ احفظ الصورة"}</button><button class="nf-btn alt" type="button" data-x>رجوع للسما</button></div>`;
    box.querySelector("[data-x]").onclick = () => { box.remove(); URL.revokeObjectURL(url); if (ST && ST.ph !== "live") hud(); };
    box.querySelector("[data-s]").onclick = async () => { if (can) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e && e.name === "AbortError") return; } } const a = document.createElement("a"); a.href = url; a.download = file.name; a.click(); };
    $("#nf-page", B).appendChild(box);
  } finally { if (ST) ST.mem = false; if (btn) btn.disabled = false; }
}
function cnt() {
  const el = $("#nf-cnt", B); if (!el || !ST) return;
  const ph = ST.ph, n = ST.lastN == null ? null : ST.lastN + ST.since + ST.pend;
  if (ph !== "live" && ph !== "done") { el.hidden = true; return; }
  el.hidden = false; let gb = "";
  if (n != null && ph === "live") { goal(n); if (ST.cnt) crowd(ST.cnt); const nx = GOALS.find((x) => x > n), pv = GOALS.filter((x) => x <= n).pop() || 0; if (nx) gb = `<div class="nf-goal" style="--p:${Math.round((n - pv) / (nx - pv) * 100)}%"><i></i><small>🎯 باقي ${nf(nx - n)} على ${nf(nx)}</small></div>`; }
  el.innerHTML = n == null ? `🎆 نجمع صواريخ الدفعة…` : `<span>🎆 أطلقنا سوية <b>${nf(n)}</b> ${n >= 3 && n <= 10 ? "صواريخ" : "صاروخ"}</span>${ST.cnt ? `<span class="nf-sep">·</span><span>👥 ${nf(ST.cnt)}</span>` : ""}${ph === "live" && ST.mineN ? `<small>صواريخك: ${nf(ST.mineN)}</small>` : ""}${gb}`;
}

/* ---------- كل ثانية: الساعة، العد التنازلي، والانفجار الجماعي ---------- */
function tick() {
  if (!ST || !SKY) return;
  if (shut()) return cleanup();
  const now = NOW(), ph = phase(ST.ev, now), mid = MIDN(ST.y);
  if (ph !== ST.ph) { ST.ph = ph; hud(); }
  const cl = $("#nf-cl", B), cll = $("#nf-cl-l", B), box = $("#nf-clock", B);
  if (box) {
    if (now >= mid && now < mid + 864e5) { box.classList.remove("last"); box.classList.add("ny"); cl.textContent = String(ST.y); cll.textContent = "سنة سعيدة 🎉"; }
    else if (ph === "live") { box.classList.remove("ny"); cl.textContent = hms(mid - now); cll.textContent = `باقي على ${ST.y}`; box.classList.toggle("last", mid - now <= 6e4); }
    else if (ph === "pre" && ST.ev) { box.classList.remove("ny"); cl.textContent = leftTxt(ST.ev.start); cll.textContent = "باقي على البداية"; }
    else if (ph === "pre" || ph === "none" || ph === "off") { box.classList.remove("ny"); cl.textContent = ""; cll.textContent = ""; }
  }
  const cd = $("#nf-cd", B); if (cd && ST.ev) cd.textContent = leftTxt(ST.ev.start);
  // آخر 10 ثواني
  const ten = $("#nf-ten", B), left = mid - now;
  if (box) box.classList.toggle("hide", ph === "live" && left > 0 && left <= 10500);
  if (ten && ph === "live" && left > 0 && left <= 10500) { const k = Math.ceil(left / 1000); if (ten.textContent !== String(k)) { ten.textContent = String(k); ten.classList.remove("go"); void ten.offsetWidth; ten.classList.add("go"); boom(.35); } }
  else if (ten && ten.textContent) ten.textContent = "";
  if (!ST.fin && now >= mid && now - mid < 9e4 && (ph === "live" || ph === "done")) finale();
  else if (!ST.fin && now - mid >= 9e4 && now < mid + 864e5 && ph !== "pre") ST.fin = true;
  wave(now, ph); { const m = $("#nf-mem", B); if (m) m.hidden = !(ph === "live" && now > mid + 2e4); }
  // صواريخ الدفعة (من زيادة المجموع)، والسما ما تبقى فاضية
  if (!document.hidden) {
    if (ST.q > 0) { const n = Math.min(SKY.lv > 1 ? 3 : 6, Math.max(1, Math.ceil(ST.q / 30)), ST.q); ST.q = Math.max(0, ST.q - Math.max(n, Math.ceil(ST.q / 9))); for (let i = 0; i < n; i++) ST.tm.push(setTimeout(() => other(.85 + (ST ? ST.big || 0 : 0)), Math.random() * 950)); }
    else if (Date.now() - ST.lastLaunch > 3200 && !SKY.busy() && Math.random() < .45) other(.7);
    if (ST.rush > Date.now() && Date.now() > (ST.rushFrom || 0)) for (let i = 0; i < 3; i++) ST.tm.push(setTimeout(() => other(1), Math.random() * 950));
  }
  if (ST.tm.length > 200) ST.tm = ST.tm.slice(-80);
  if (ph === "live") {
    flush();
    if (!document.hidden && Date.now() - ST.pollAt > (ST.pNext || 6e3)) poll();
  } else if (ph === "done" && !ST.pollAt) { ST.pollAt = 1; total(ST.y, 6 * 36e5, ST.ev.end + 5e3).then((t) => { if (!ST) return; ST.lastN = t.n; ST.cnt = t.c; cnt(); hud(); }).catch(() => {}); }
}
function other(sc = .85, kind) {
  if (!SKY) return; const W = SKY.W, H = SKY.H, d = Math.random() < .38 ? 1 : 0, x = W * (.08 + Math.random() * .84);
  SKY.rocket(x, H * (d ? .14 + Math.random() * .42 : .1 + Math.random() * .34), { d, sc: sc * (.8 + Math.random() * .3), v: .35, kind: kind || (ST && ST.wv && ST.wv.k) || undefined }); ST && (ST.lastLaunch = Date.now() - 1200);
}
function finale() {
  ST.fin = true; ST.finAt = Date.now(); if (!SKY) return;
  const W = SKY.W, H = SKY.H, r = rng(ST.y), K = ["peony", "chrys", "willow", "ring", "palm", "crackle", "strobe", "double", "change", "peony"];
  if (SCN) { SCN.look(1); ST.tm.push(setTimeout(() => SCN && SCN.look(0, 3800), 21e3)); } // 🎥 الكاميرا تطلع للسما وترجع بعد الاستعراض
  const roof = (x) => (SCN && SCN.ok ? SCN.top(x - 30, x + 30, true) : H * .72);
  SKY.flash(.6); boom(1); boom(1, .12);
  // موجة أولى: ورا الكلية وقدامها سوية
  for (let i = 0; i < 18; i++) ST.tm.push(setTimeout(() => { if (!SKY) return; const d = i % 3 === 0 ? 1 : 0, x = W * (.1 + r() * .8), y = d ? H * (.16 + r() * .3) : Math.min(H * (.12 + r() * .3), roof(x) - H * .07); SKY.burst(x, y, { d, kind: K[(r() * K.length) | 0], sc: 1.05 + r() * .35, v: .8 }); }, i * 160 + r() * 90));
  ST.tm.push(setTimeout(() => SKY && SKY.word(String(ST.y), skyMid()), 3000));
  // نخلات ذهبية واطية على الجنبين (ورا)، وبعدها الختام الكبير قدام البناية
  for (let i = 0; i < 6; i++) ST.tm.push(setTimeout(() => { if (!SKY) return; const x = W * (i % 2 ? .84 + r() * .08 : .08 + r() * .08); SKY.burst(x, roof(x) - H * (.05 + r() * .05), { kind: i % 3 ? "palm" : "willow", sc: .95, v: .5 }); }, 3400 + i * 500));
  for (let i = 0; i < 12; i++) ST.tm.push(setTimeout(() => { if (!SKY) return; const d = i % 2, x = W * (.15 + r() * .7); SKY.burst(x, d ? H * (.2 + r() * .28) : Math.min(H * (.15 + r() * .25), roof(x) - H * .07), { d, kind: i > 8 ? "willow" : K[(r() * K.length) | 0], sc: 1.1 + r() * .3, v: .7 }); }, 8400 + i * 210 + r() * 120));
  ST.tm.push(setTimeout(() => SKY && SKY.word("MUCOM 50", skyMid()), 13500)); // 🤍 وبعد السنة: اسم الدفعة بالشرار
  ST.tm.push(setTimeout(() => { if (ST && !document.hidden) ST.snap = snap(); }, 5200)); // 📸 لقطة «2027» لصورة الذكرى
  ST.rushFrom = Date.now() + 19e3; ST.rush = Date.now() + 45e3;
  wake(true);
}
// نص السما بين الساعة وخط السطوح (بعد ما الكاميرا تطلع) — للكتابة
function skyMid() { const H = SKY ? SKY.H : innerHeight, t = SCN && SCN.ok ? SCN.top(0, SKY.W, true) : H * .72; return Math.max(H * .26, Math.min(H * .4, (H * .19 + t) / 2)); }
async function wake(on) {
  try {
    if (on && !WL && "wakeLock" in navigator && !document.hidden) { WL = await navigator.wakeLock.request("screen"); WL.addEventListener("release", () => { WL = null; }); }
    else if (!on && WL) { await WL.release(); WL = null; }
  } catch {}
}

/* ---------- البطاقة فوق السما (قبل / بعد) ---------- */
function hud() {
  const box = $("#nf-intro", B), ph = ST.ph, ev = ST.ev, tag = $("#nf-tag", B), hint = $("#nf-hint", B); if (!box) return;
  ST.hintN = 0; if (hint) hint.classList.remove("off");
  if (tag) tag.textContent = ph === "live" ? "🎆 ليلة رأس السنة · MUCOM 50" : ph === "done" || ph === "over" ? "🎆 ليلة رأس السنة · خلصت" : "🎆 تجربة — الصواريخ ما تنحسب لهسة";
  cnt();
  if (ph === "live") { box.hidden = true; wake(true); if (!ST.pollAt) poll(); if (!MEM && hint) hint.textContent = "حسابك ينضاف للعبة خلال ساعات ⏳ — صواريخك تطلع بس ما تنحسب"; return; }
  const staff = isStaff(), when = ev ? `${dayLbl(ev.start)} · من ${clk(ev.start)} لحد ${clk(ev.end)}` : `ليلة 31/12 · من 11:30 لحد 12:30 بالليل`;
  let body = "";
  if (ph === "done" || ph === "over") {
    const n = ST.lastN;
    body = `<div class="nf-i-ic">🎆</div><h2>خلصت الليلة — سنة سعيدة ${ST.y} 🤍</h2>
      ${n != null ? `<p class="nf-big"><b>${nf(n)}</b> صاروخ أطلقناها سوية${ST.cnt ? ` من <b>${nf(ST.cnt)}</b> طالب` : ""}</p>` : `<p class="nf-when">نجمع صواريخ الدفعة…</p>`}
      <button class="nf-btn" id="nf-mem2" type="button">📸 صورة الذكرى</button><button class="nf-btn alt" id="nf-try" type="button">شوف السما ✨</button>`;
  } else {
    body = `<div class="nf-i-ic">🎆</div><h2>${ph === "off" ? "الألعاب النارية موقّفة هسة ⏸️" : "ألعاب نارية جماعية"}</h2>
      <p class="nf-when">${esc(when)}</p>
      ${ev && ph === "pre" ? `<div class="nf-cdw"><b id="nf-cd">${esc(leftTxt(ev.start))}</b><small>باقي على البداية</small></div>` : ""}
      <ul class="nf-ul"><li>🏛️ فوق كلية الطب بالليل — ميّل تلفونك تشوفها 3D</li><li>🚀 كل ضغطة = صاروخ، والضغطة المطوّلة = صاروخ جبير. وتختار نوعه من تحت</li><li>🎯 صواريخ الدفعة كلها تنجمع لهدف واحد، وتطلع عند الكل</li><li>🌊 كل 5 دقايق موجة جماعية: نفس العرض بنفس اللحظة عند الكل</li><li>🎉 الساعة 12:00 بالضبط: انفجار جماعي على كل الشاشات</li></ul>
      <button class="nf-btn" id="nf-try" type="button">جرّب هسة 🚀</button><small class="nf-note">${MEM ? "التجربة ما تنحسب — العدّاد يشتغل بوقت الفعالية بس" : "حسابك ينضاف للعبة خلال ساعات ⏳ — التجربة تشتغل هسة"}</small>`;
  }
  box.innerHTML = body + (staff ? `<details class="nf-adm"><summary>⚙️ للكادر</summary><div id="nf-adm"></div></details>` : "");
  box.hidden = false;
  $("#nf-try", box).onclick = () => { box.hidden = true; audio(); const s = SKY; if (s) for (let i = 0; i < 3; i++) ST.tm.push(setTimeout(() => other(1), i * 260)); };
  { const m = $("#nf-mem2", box); if (m) m.onclick = () => memory(); }
  if (staff) admForm($("#nf-adm", box), ev);
}
// 🔄 قائمة اللاعبين (fun-sync) تتحدّث هسة بدل ما تنتظر 3 ساعات — بس الكادر، وبرمز GitHub المحفوظ بالإعدادات الخاصة
async function kickSync() {
  try {
    if (S.api.demo) return true;
    const cfg = (await S.api.get("config/private")) || {}, t = (cfg.ghDispatch || "").trim(); if (!t) return false;
    const r = await fetch("https://api.github.com/repos/MUCOM50/mucom50.github.io/actions/workflows/fun-sync.yml/dispatches", { method: "POST", headers: { Authorization: `Bearer ${t}`, Accept: "application/vnd.github+json" }, body: JSON.stringify({ ref: "main", inputs: { force: true } }) });
    return r.ok;
  } catch { return false; }
}
const toLocal = (t) => { const d = new Date(t - new Date(t).getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };
function admForm(el, ev, after) {
  if (!el) return;
  const y = YR(), d = ev || DEF(y);
  el.innerHTML = `<form class="nf-set"><label class="nf-on"><input type="checkbox" name="on" ${d.on ? "checked" : ""}> <span>الفعالية شغّالة</span></label>
    <label><span>🎆 تبدي</span><input name="start" type="datetime-local" value="${toLocal(d.start)}"></label>
    <label><span>🌙 تخلص</span><input name="end" type="datetime-local" value="${toLocal(d.end)}"></label>
    <button class="btn primary" type="submit">💾 احفظ</button><small>الانفجار الجماعي دايماً الساعة 12:00 بالضبط.</small>
    <button class="btn" type="button" data-sync>🔄 حدّث قائمة اللاعبين</button><small>اللي انقبلوا هسة ينضافون للعبة خلال دقيقتين (وإلا وحدها كل 3 ساعات).</small></form>`;
  el.querySelector("[data-sync]").onclick = async (e) => { const b = e.currentTarget; b.disabled = true; const ok = await kickSync(); toast(ok ? "انطلب التحديث ✓ — خلال دقيقتين" : "ما گدرت أطلبه — رمز GitHub مو مضبوط بالإعدادات", ok ? "" : "err"); b.disabled = false; };
  el.querySelector("form").onsubmit = async (e) => {
    e.preventDefault(); const f = e.target, s = new Date(f.start.value).getTime(), en = new Date(f.end.value).getTime();
    if (!(s > 0 && en > s)) return toast("وقت النهاية لازم يكون بعد البداية", "err");
    try { await rt.patch(EVP(y), { cfg: { on: f.on.checked, start: s, end: en, by: uid(), at: SV.ts } }); toast("انحفظ ✓"); const ev2 = await getEv(y, true); if (ST && ST.y === y) { ST.ev = ev2; ST.ph = ""; tick(); } if (after) after(); }
    catch (er) { toast(denied(er) ? "ما انحفظ — حسابك بعده ما بقائمة الكادر باللعبة (اضغط «🔄 حدّث قائمة اللاعبين» وانتظر دقيقتين)" : "ما انحفظ — تأكد من النت", "err"); }
  };
}

/* ---------- 🏠 الرئيسية (31/12 لحد 2 الظهر 1/1، تحت «مهم هسة» — حسن 17/12) + زر صفحة الأعياد + قسم الإدارة ----------
   ⏱️ حسن 31/12: «عداد واضح علمود الكل ينتبه اله» ← كارت جبير بالعد التنازلي بأول الرئيسية ليلتها بس (`#nf-slot`، بدل الشارة الصغيرة)، وكبسولة بباقي الصفحات (`countdown` من app.js renderTab).
   صفر قراءات: الوقت من التلفون، والتأكيد بنفس طلب cfg القديم (كل 10 دقايق بالكثير). */
// الوقت ينعرف من التلفون (الافتراضي 11:30 ← 12:30) فالعدّاد يطلع فوراً وللكل، وبعدين يتأكد من السيرفر
const evNow = (y) => { const c = C(); return c.y === y && c.ev ? c.ev : DEF(y); };
const pad = (n) => String(n).padStart(2, "0");
function parts(t) { const s = Math.max(0, Math.ceil((t - NOW()) / 1000)); return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60]; }
function heroHtml(ev, ph, y) {
  const mid = MIDN(y), now = NOW();
  if (ph === "done") return `<span class="nh-b">سنة سعيدة ${y} 🤍</span><span class="nh-s" id="nh-n">شوف ليلة الألعاب النارية</span><span class="nh-c">شوف السما ✨</span>`;
  if (ph === "live" && now >= mid) return `<span class="nh-k">🔥 الألعاب النارية شغّالة</span><span class="nh-b">سنة سعيدة ${y} 🎉</span><span class="nh-c">كمّل ويا الدفعة 🚀</span>`;
  const T = (i, n) => `<span><b data-h="${i}">--</b><small>${n}</small></span>`;
  return `<span class="nh-k">${ph === "live" ? `🔥 بدت! باقي على ${y}` : "🎆 ألعاب رأس السنة تبدي بعد"}</span><span class="nh-t">${T(0, "ساعة")}${T(1, "دقيقة")}${T(2, "ثانية")}</span>
    <span class="nh-s">${ph === "live" ? "عالـ 12:00 انفجار جماعي على كل الشاشات 🎉" : `الليلة ${esc(clk(ev.start))} · وعالـ 12:00 انفجار جماعي 🎉`}</span><span class="nh-c">${ph === "live" ? "ادخل هسة 🚀" : "جرّبها هسة 🚀"}</span>`;
}
let CT = 0, HV = null, PK = "";
function count() { // كل ثانية: الكارت والكبسولة (نص بس، وتوگف إذا المنصة بالخلفية)
  if (document.hidden || document.documentElement.classList.contains("nf-on")) return;
  const y = YR(), mid = MIDN(y), ev = evNow(y), ph = phase(ev), k = ph + (NOW() >= mid ? 1 : 0), card = $("#nf-card"), pill = $("#nf-pill");
  const show = (ph === "pre" || ph === "live") && S.user && !S.guest && !(S.pub && S.pub.ctl && (S.pub.ctl.off || []).includes("fw"));
  if (!show) { if (pill) pill.remove(); if (card && card.dataset.k !== k) { if (ph === "done") paintHero(card, ev, ph, y, k); else (card.closest("#nf-slot") || card).remove(); } if (!$("#nf-card")) { clearInterval(CT); CT = 0; } return; }
  if (card && card.dataset.k !== k) paintHero(card, ev, ph, y, k);
  if (card) { const sl = card.parentElement, h = document.querySelector("#view .hello"); if (h && sl && h.nextElementSibling !== sl) h.after(sl); } // نورفكسو يحط أقسامه بعد الترحيب ← العدّاد يبقى أول
  const to = ph === "live" ? mid : ev.start, P = parts(to);
  if (card) card.querySelectorAll("[data-h]").forEach((b) => { const v = pad(P[+b.dataset.h]); if (b.textContent !== v) b.textContent = v; });
  // 💊 الكبسولة: بكل صفحة ما بيها الكارت (الزون ووضع الدراسة وخانة الامتحان ما تطلع بيهن — تركيز)
  let el = pill; const off = ls("mucom50.fw.px") === `${y}${ph}`, near = ph === "live" || ev.start - NOW() < 6 * 36e5;
  if (off || !near) { if (el) el.remove(); return; }
  if (!el || PK !== k) {
    if (el) el.remove(); PK = k; el = document.createElement("div"); el.id = "nf-pill"; el.hidden = true; if (ph === "live") el.className = "live";
    el.innerHTML = `<button class="np-o" type="button">${ph === "live" ? (NOW() >= mid ? `🎉 سنة سعيدة ${y}` : `🔥 باقي على ${y} <b></b>`) : "🎆 رأس السنة <b></b>"}</button><button class="np-x" type="button" aria-label="إخفاء العداد">✕</button>`;
    el.querySelector(".np-o").onclick = () => openFw(); el.querySelector(".np-x").onclick = () => { ls("mucom50.fw.px", `${y}${ph}`); el.remove(); };
    document.body.appendChild(el);
  }
  const b = el.querySelector("b"); if (b) { const v = hms(to - NOW()); if (b.textContent !== v) b.textContent = v; }
  const r = card && card.isConnected ? card.getBoundingClientRect() : null; el.hidden = !!(r && r.bottom > 60 && r.top < innerHeight - 90);
}
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch {} return null; };
function paintHero(card, ev, ph, y, k) {
  card.dataset.k = k; card.classList.toggle("live", ph === "live"); card.innerHTML = heroHtml(ev, ph, y);
  if (ph === "done") total(y, 6 * 36e5, ev.end + 5e3).then((t) => { const e = $("#nh-n", card); if (e && t.n) e.textContent = `أطلقنا سوية ${nf(t.n)} صاروخ ليلة رأس السنة 🎆`; }).catch(() => {});
}
export function countdown() { if (!CT) CT = setInterval(count, 1000); count(); }
document.addEventListener("visibilitychange", () => { if (!document.hidden && CT) count(); });
export async function homeCard(view) {
  if (!view || S.guest || !S.user) return;
  const y = YR(), mid = MIDN(y), now = Date.now(), old = $("#nf-card", view); if (old) old.remove();
  if (now < mid - 864e5 || now > goneAt(mid + 36e5, mid + 36e5)) { const b = $("#nf-slot", view); if (b) b.remove(); return; }
  const box = $("#nf-slot", view); if (!box) return;
  const draw = () => { const ev = evNow(y), ph = phase(ev), o = $("#nf-card", view); if (ph === "none" || ph === "off" || ph === "over") { box.remove(); return; }
    if (!o) { box.insertAdjacentHTML("afterbegin", `<button class="nf-hero" id="nf-card" type="button"></button>`); $("#nf-card", view).onclick = () => openFw(); } countdown(); };
  draw(); count(); { const c = $("#nf-card", view); if (c && !c.dataset.k) { const ev = evNow(y), ph = phase(ev); paintHero(c, ev, ph, y, ph + (NOW() >= mid ? 1 : 0)); count(); } }
  if (mid - now < 6 * 36e5) setTimeout(syncClock, 1500 + Math.random() * 4e3);
  (async () => { let ev = await getEv(y); if (!ev && isStaff()) ev = await ensureEv(y); if (box.isConnected) draw(); })().catch(() => {});
  // صور الكلية بالليل تنزل من هسة (بهدوء) حتى الصفحة تفتح جاهزة — مرة وحدة وتتخزن
  if (phase(evNow(y)) !== "done") setTimeout(() => import("./fwscene.js").then((m) => m.prefetchScene()).catch(() => {}), 2500 + Math.random() * 6e3);
}
export async function xmTile(card) {
  if (!card || S.guest || card.querySelector("#xf-fw")) return;
  const y = YR(); let ev = await getEv(y), ph = phase(ev); const staff = isStaff();
  if (ph === "none" && staff) { ev = await ensureEv(y); ph = phase(ev); }
  if (ph === "over" || ((ph === "none" || ph === "off") && !staff)) return;
  const row = card.querySelector(".xf-row"); if (!row || card.querySelector("#xf-fw")) return;
  const tot = C().tot;
  const sub = ph === "none" ? "⚙️ للكادر: جهّز الليلة" : ph === "off" ? "⏸️ موقّفة · للكادر" : ph === "live" ? "🔥 شغّالة هسة! ادخل" : ph === "done" ? (tot && tot.y === y && tot.n ? `أطلقنا ${nf(tot.n)} صاروخ 🎆` : "شوف ليلة رأس السنة") : `${new Date(ev.start).getDate()}/${new Date(ev.start).getMonth() + 1} · ${clk(ev.start)}`;
  const now = Date.now(), tonight = ph === "live" || (ph === "pre" && ev.start - now < 864e5); // الليلة ← أول زر بصفحة الأعياد
  row.insertAdjacentHTML(tonight ? "afterbegin" : "beforeend", `<button class="xf-b xf-fw${ph === "live" ? " live" : ""}" id="xf-fw" type="button"><i>🎆</i><span><b>ألعاب رأس السنة</b><small>${esc(sub)}</small></span></button>`);
  card.querySelector("#xf-fw").onclick = () => openFw();
}
export async function secFw(el) {
  if (!el) return;
  const y = YR(); let ev = await getEv(y, true); if (!ev && isStaff()) ev = await ensureEv(y);
  const ph = phase(ev); let t = null; if (ph === "live" || ph === "done") t = await total(y).catch(() => null);
  const stt = { none: "ما انجهزت", off: "⏸️ موقّفة", pre: "⏳ تنتظر الليلة", live: "🔥 شغّالة هسة", done: "✓ خلصت", over: "✓ خلصت" }[ph];
  el.innerHTML = `<div class="card nf-sec"><div class="nf-sec-h"><span>🎆</span><div><b>ألعاب نارية — ليلة رأس السنة ${y}</b><small>${esc(stt)}</small></div></div>
    ${ev ? `<ul class="nf-sec-l"><li>🎆 تبدي: <b>${esc(dayLbl(ev.start))} ${esc(clk(ev.start))}</b></li><li>🌙 تخلص: <b>${esc(dayLbl(ev.end))} ${esc(clk(ev.end))}</b></li><li>🎉 الانفجار الجماعي: <b>12:00 بالضبط</b></li>
      ${t && t.n != null ? `<li>🚀 أطلقنا: <b>${nf(t.n)}</b> صاروخ · 👥 ${nf(t.c)}</li>` : ""}</ul>` : `<p class="muted">ما گدرت أجهّزها هسة — تأكد من النت.</p>`}
    <div id="nf-sec-f"></div><button class="btn" id="nf-sec-o" type="button">🎆 افتح صفحة الألعاب</button></div>`;
  if (ev) admForm($("#nf-sec-f", el), ev, () => secFw(el));
  $("#nf-sec-o", el).onclick = () => openFw();
}
export const _t = { phase, MIDN, YR, DEF, hms, leftTxt };
