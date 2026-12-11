// 🎆 ألعاب نارية جماعية — ليلة رأس السنة (طلب حسن 2026-12-11 «1 + 7»):
//  من 11:30 بالليل لحد 12:30: كل ضغطة = صاروخ، وصواريخ الدفعة كلها تطلع بالسما عند الكل (من زيادة مجموع الدفعة)،
//  وعدّاد «أطلقنا سوية». الساعة 12:00 بالضبط: انفجار جماعي على كل الشاشات + «لوحة الدفعة» تطلع بالسما.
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
const nf = (n) => Number(n || 0).toLocaleString("en-US");
const DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
function clk(t) { const d = new Date(t), h = d.getHours(), hh = h % 12 || 12, mm = d.getMinutes(); return `${hh}${mm ? ":" + String(mm).padStart(2, "0") : ""} ${h < 12 ? (h < 5 ? "بالليل" : "الصبح") : h < 15 ? "الظهر" : h < 18 ? "العصر" : "بالليل"}`; }
const dayLbl = (t) => { const d = new Date(t); return `${DAYS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`; };
function hms(s) { s = Math.max(0, Math.ceil(s / 1000)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? `${h}:${String(m).padStart(2, "0")}` : `${m}`) + `:${String(x).padStart(2, "0")}`; }
function leftTxt(t) { const s = t - Date.now(); if (s > 2 * 864e5) return pl(Math.ceil(s / 864e5), "يوم"); return hms(s); }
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
export function phase(ev, now = Date.now()) {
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
function boom(v = 1, delay = 0) {
  const a = audio(); if (!a) return; const now = performance.now();
  lastBoom = lastBoom.filter((x) => now - x < 1000); if (lastBoom.length > 7) return; lastBoom.push(now);
  const t = a.currentTime + delay, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = NOISE; f.type = "lowpass"; f.frequency.setValueAtTime(1400, t); f.frequency.exponentialRampToValueAtTime(160, t + .9);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.32 * v, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + 1.1);
  s.connect(f).connect(g).connect(a.destination); s.start(t); s.stop(t + 1.15);
}

/* ---------- ✨ السما (رسم) ---------- */
const COLS = ["255,214,120", "255,96,120", "90,225,170", "120,190,255", "255,150,215", "185,140,255", "255,250,240", "255,165,80"];
const TYPES = ["peony", "peony", "ring", "willow", "double", "crackle", "heart", "peony"];
function Sky(page, scn) {
  const bg = $(".nf-bg", page), fx = $(".nf-fx", page), gb = bg.getContext("2d"), g = fx.getContext("2d");
  let W = 1, H = 1, D = 1, U = 1, raf = 0, last = 0, on = true, flashA = 0, q = 1, slow = 0;
  const P = [], R = [], SPR = new Map(), MAXP = reduce() ? 700 : 2200;
  const rnd = Math.random;
  function sprite(c) {
    let s = SPR.get(c); if (s) return s;
    s = document.createElement("canvas"); s.width = s.height = 48; const x = s.getContext("2d"), gr = x.createRadialGradient(24, 24, 0, 24, 24, 24);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(.2, `rgba(${c},1)`); gr.addColorStop(.5, `rgba(${c},.32)`); gr.addColorStop(1, `rgba(${c},0)`);
    x.fillStyle = gr; x.fillRect(0, 0, 48, 48); SPR.set(c, s); return s;
  }
  function size() {
    const r = page.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height); D = Math.min(window.devicePixelRatio || 1, 1.75); U = Math.min(W, H) / 390;
    for (const c of [bg, fx]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
    if (scn) scn.size();
    paintSky();
  }
  function paintSky() {
    gb.setTransform(D, 0, 0, D, 0, 0);
    if (scn && scn.ok) { // 🏛️ صورة الكلية بالليل قدام السما: هنا السما بس (توهّج المدينة عند خط السطوح + نجوم)
      const rt0 = Math.max(H * .2, Math.min(H * .9, scn.top() || H * .45)), k = rt0 / H;
      const gr = gb.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#03050F"); gr.addColorStop(k * .55, "#0A1030"); gr.addColorStop(k * .92, "#1F1846"); gr.addColorStop(Math.min(1, k + .06), "#3A2450"); gr.addColorStop(1, "#3A2450");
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
    // بغداد بالليل: بنايات + قبة + منارة (ظل)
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
  // صاروخ من تحت لنقطة (tx, ty)
  function rocket(tx, ty, o = {}) {
    if (R.length > 40) return;
    const sc = o.sc || 1, rf = scn && scn.ok ? scn.roof(tx) : null;
    if (rf != null) ty = Math.min(ty, rf - H * .055); // فوق سطوح الكلية (مو بالحيطان)
    R.push({ x0: tx + (rnd() - .5) * 60 * U, y0: H + 6, tx, ty: Math.max(H * .08, Math.min(ty, H * .72)), t: 0, d: .85 + rnd() * .35, col: o.col || COLS[(rnd() * COLS.length) | 0], type: o.type || TYPES[(rnd() * TYPES.length) | 0], sc, v: o.v == null ? 1 : o.v });
    if (o.v !== 0) whistle(o.v == null ? 1 : o.v * .6);
  }
  function add(p) { if (P.length >= MAXP) P.splice(0, P.length - MAXP + 1); P.push(p); }
  function burst(x, y, col, type = "peony", sc = 1, v = 1) {
    const V = 3.1 * U * sc, k = q * (reduce() ? .45 : 1), col2 = COLS[(rnd() * COLS.length) | 0];
    const spark = (vx, vy, o = {}) => add({ x, y, vx, vy, l: o.l || 1.5 + rnd() * .5, m: o.l || 1.5, c: o.c || col, s: (o.s || 2.6) * sc, dr: o.dr || .975, gr: (o.gr == null ? .032 : o.gr) * U, tw: o.tw || 0, ph: rnd() * 6 });
    if (type === "ring") { const n = (44 * k) | 0; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; spark(Math.cos(a) * V, Math.sin(a) * V, { s: 2.8 }); } }
    else if (type === "willow") { const n = (60 * k) | 0; for (let i = 0; i < n; i++) { const a = rnd() * 6.283, sp = V * (.3 + rnd() * .55); spark(Math.cos(a) * sp, Math.sin(a) * sp, { c: "255,200,110", l: 2.6, gr: .045, dr: .982, s: 2.2, tw: 1 }); } }
    else if (type === "heart") { const n = (56 * k) | 0; for (let i = 0; i < n; i++) { const t = (i / n) * 6.283, hx = 16 * Math.sin(t) ** 3, hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); spark(hx / 17 * V * 1.1, hy / 17 * V * 1.1, { c: "255,110,150", gr: .012, s: 2.8 }); } }
    else if (type === "double") { const n = (40 * k) | 0; for (let i = 0; i < n; i++) { const a = rnd() * 6.283, sp = V * (.85 + rnd() * .2); spark(Math.cos(a) * sp, Math.sin(a) * sp); const b = rnd() * 6.283, s2 = V * (.35 + rnd() * .15); spark(Math.cos(b) * s2, Math.sin(b) * s2, { c: col2, s: 2.2 }); } }
    else { const n = ((type === "crackle" ? 52 : 70) * k) | 0; for (let i = 0; i < n; i++) { const a = rnd() * 6.283, sp = V * Math.sqrt(.15 + rnd() * .85); spark(Math.cos(a) * sp, Math.sin(a) * sp, type === "crackle" ? { tw: 1, c: rnd() < .5 ? col : "255,245,220" } : {}); } }
    flashA = Math.max(flashA, .05 * sc);
    if (scn) scn.light(x, y, type === "willow" ? "255,200,110" : type === "heart" ? "255,110,150" : col, Math.min(1, .58 * sc * (v ? 1 : .85) + .14), .9 + .25 * sc);
    if (v) boom(Math.min(1, v * sc), Math.min(.25, .05 + rnd() * .12));
  }
  // كتابة بالشرار (مثل «2027»): الشرار يطير من النص للحروف، يوقف شوية، وبعدين ينزل
  function word(txt, cy) {
    const c = document.createElement("canvas"), w = Math.round(W), h = Math.round(Math.min(H * .3, W * .42)); c.width = w; c.height = h;
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle";
    x.font = `800 ${Math.round(Math.min(w * .3, h * .85))}px "IBM Plex Sans Arabic", system-ui, sans-serif`; x.fillText(txt, w / 2, h / 2);
    const d = x.getImageData(0, 0, w, h).data, step = Math.max(3, Math.round(w / 78)), pts = [];
    for (let yy = 0; yy < h; yy += step) for (let xx = 0; xx < w; xx += step) if (d[(yy * w + xx) * 4 + 3] > 140) pts.push([xx, yy]);
    const keep = Math.min(pts.length, reduce() ? 180 : 620), ox = W / 2, oy = cy + h * .1;
    for (let i = 0; i < keep; i++) {
      const [px, py] = pts[(i * pts.length / keep) | 0];
      add({ x: ox, y: oy, fx: ox, fy: oy, tx: px, ty: cy - h / 2 + py, k: 1, t: 0, l: 5.6, m: 5.6, c: i % 4 === 0 ? COLS[6] : COLS[0], s: 2.3, dr: .98, gr: .03 * U, tw: 1, ph: rnd() * 6, vx: 0, vy: 0 });
    }
    boom(1); boom(.8, .15);
  }
  function step(dt) {
    const f = dt * 60;
    for (let i = R.length - 1; i >= 0; i--) {
      const r = R[i]; r.t += dt; const e = Math.min(1, r.t / r.d), ee = 1 - (1 - e) * (1 - e);
      const x = r.x0 + (r.tx - r.x0) * ee, y = r.y0 + (r.ty - r.y0) * ee, px = r.x == null ? x : r.x, py = r.y == null ? y : r.y; r.x = x; r.y = y;
      const nT = Math.min(4, Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / (2.2 * U)))); // ذيل متصل (مو خرز): شرارات بين المكانين
      for (let j = 0; j < nT; j++) { const q = (j + rnd()) / nT; add({ x: px + (x - px) * q + (rnd() - .5) * 1.8 * U, y: py + (y - py) * q, vx: (rnd() - .5) * .4, vy: .4 + rnd() * .7, l: .16 + rnd() * .16, m: .3, c: rnd() < .3 ? "255,240,210" : "255,190,130", s: (.75 + rnd() * .5) * r.sc, dr: .9, gr: .02 * U }); }
      if (e >= 1) { R.splice(i, 1); burst(r.tx, r.ty, r.col, r.type, r.sc, r.v); }
    }
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i]; p.l -= dt; if (p.l <= 0) { P.splice(i, 1); continue; }
      if (p.k === 1) { // شرار الكتابة
        p.t += dt;
        if (p.t < 1) { const e = 1 - Math.pow(1 - p.t, 3); p.x = p.fx + (p.tx - p.fx) * e; p.y = p.fy + (p.ty - p.fy) * e; continue; }
        if (p.t < 4.2) { p.x = p.tx + Math.sin(p.t * 9 + p.ph) * .3; p.y = p.ty; continue; }
        p.k = 0; p.vx = (rnd() - .5) * .6 * U; p.vy = rnd() * .3;
      }
      const dr = Math.pow(p.dr, f); p.vx *= dr; p.vy = p.vy * dr + p.gr * f; p.x += p.vx * f; p.y += p.vy * f;
    }
  }
  function render() {
    g.setTransform(D, 0, 0, D, 0, 0);
    g.globalCompositeOperation = "destination-out"; g.globalAlpha = 1; g.fillStyle = "rgba(0,0,0,.22)"; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = "lighter";
    const t = performance.now() / 1000;
    for (const p of P) {
      let a = Math.min(1, p.l / (p.m * .55)); if (p.tw) a *= p.k === 1 ? .8 + .2 * Math.sin(t * 20 + p.ph) : .55 + .45 * Math.sin(t * 28 + p.ph);
      if (a <= .02) continue;
      const s = p.s * U * (.65 + .35 * a) * 2.2; g.globalAlpha = a; g.drawImage(sprite(p.c), p.x - s, p.y - s, s * 2, s * 2);
    }
    for (const r of R) if (r.x != null) { const s = 3.4 * U * r.sc; g.globalAlpha = 1; g.drawImage(sprite("255,236,200"), r.x - s, r.y - s, s * 2, s * 2); }
    if (flashA > .005) { g.globalAlpha = flashA; g.fillStyle = "#FFE9C4"; g.fillRect(0, 0, W, H); flashA *= .86; }
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
  }
  function frame(now) {
    if (!on) return;
    if (!page.isConnected) { on = false; return; }
    const dt = Math.min(.05, last ? (now - last) / 1000 : .016); last = now;
    if (dt > .034) { if (++slow > 40 && q > .5) { q = .55; slow = 0; if (scn) scn.lite = true; } } else slow = Math.max(0, slow - 1); // تلفون بطيء: شرار أقل وضوء أخف
    step(dt); render(); if (scn) scn.frame(dt, now); raf = requestAnimationFrame(frame);
  }
  size(); raf = requestAnimationFrame(frame);
  return {
    size, rocket, burst, word, get W() { return W; }, get H() { return H; }, busy: () => R.length + (P.length > 400 ? 1 : 0),
    flash(a = .55) { flashA = reduce() ? .15 : a; if (scn) scn.light(W / 2, H * .12, "255,228,190", Math.min(1, a * 1.25), 1.7); }, stop() { on = false; cancelAnimationFrame(raf); }, paint: () => paintSky(),
  };
}
// لوحة الدفعة بالسما: كل مربع ملوّن = نقطة ضوء بلونه (الأبيض = سما)
function drawArt(cv, c, PAL) {
  const A = cv.clientWidth || 300, D = Math.min(window.devicePixelRatio || 1, 2); cv.width = cv.height = Math.round(A * D);
  const g = cv.getContext("2d"); g.setTransform(D, 0, 0, D, 0, 0); g.globalCompositeOperation = "lighter";
  const s = A / 40, cache = new Map();
  const glow = (rgb) => { let x = cache.get(rgb); if (x) return x; x = document.createElement("canvas"); x.width = x.height = 32; const q = x.getContext("2d"), gr = q.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, "rgba(255,255,255,.95)"); gr.addColorStop(.28, `rgba(${rgb},.95)`); gr.addColorStop(.6, `rgba(${rgb},.3)`); gr.addColorStop(1, `rgba(${rgb},0)`); q.fillStyle = gr; q.fillRect(0, 0, 32, 32); cache.set(rgb, x); return x; };
  let n = 0;
  for (const k in c) {
    const v = c[k] | 0; if (!v) continue;
    const [y, x] = k.split("_").map(Number); if (!(x >= 0 && x < 40 && y >= 0 && y < 40)) continue;
    const h = PAL[v] || "#FFFFFF", r = parseInt(h.slice(1, 3), 16), gg = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16);
    const lum = (.2126 * r + .7152 * gg + .0722 * b) / 255, mix = (u) => Math.round(u + (255 - u) * .28);
    const rgb = lum < .16 ? "200,210,230" : `${mix(r)},${mix(gg)},${mix(b)}`;
    g.drawImage(glow(rgb), (x + .5) * s - s * .95, (y + .5) * s - s * .95, s * 1.9, s * 1.9); n++;
  }
  return n;
}

/* ---------- الصفحة ---------- */
let B = null, SKY = null, ST = null, iv = 0, WL = null, SCN = null;
const alive = () => B && B.isConnected;
const shut = () => !alive() || !B.closest("#sheet-root.open");
function cleanup() {
  clearInterval(iv); iv = 0;
  if (SKY) { SKY.stop(); SKY = null; }
  if (SCN) { try { SCN.destroy(); } catch {} SCN = null; }
  if (AV) { try { AV.destroy(); } catch {} AV = null; }
  if (ST) { (ST.tm || []).forEach(clearTimeout); flush(true); }
  try { if (WL) WL.release(); } catch {} WL = null;
}
export async function openFw() {
  if (S.guest || !S.user) return toast("سجّل دخول بحسابك حتى تشارك 🎆");
  cleanup();
  const y = YR();
  B = openSheet(`<div class="nf-page" id="nf-page"><canvas class="nf-bg"></canvas><canvas class="nf-art" aria-hidden="true"></canvas><canvas class="nf-fx"></canvas>
    <div class="nf-hud"><button class="nf-tag" id="nf-tag" type="button">🎆 ليلة رأس السنة · MUCOM 50</button>
      <div class="nf-clock" id="nf-clock"><small id="nf-cl-l"></small><b id="nf-cl"></b></div>
      <div class="nf-ten" id="nf-ten" aria-live="assertive"></div>
      <div class="nf-bot"><p class="nf-hint" id="nf-hint">اضغط بأي مكان حتى تطلق صاروخ 🚀</p><div class="nf-cnt" id="nf-cnt" hidden></div></div></div>
    <button class="nf-snd" id="nf-snd" type="button" aria-label="الصوت">${sndOn() ? "🔊" : "🔇"}</button>
    <div class="nf-intro" id="nf-intro" hidden></div></div>`, "full nf-sheet");
  const page = $("#nf-page", B);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  if (!alive()) return;
  try { const { Scene } = await import("./fwscene.js"); if (alive()) SCN = Scene(page); } catch { SCN = null; } // 🏛️ الكلية بالليل (3D)
  if (!alive()) return;
  SKY = Sky(page, SCN);
  if (SCN) SCN.ready.then((ok) => { if (!ok || !SKY || !alive()) return; if (ST && Date.now() >= MIDN(ST.y) && Date.now() < MIDN(ST.y) + 864e5) SCN.look(1, 1); if (ST && ST.art) showArt(true); setTimeout(() => SKY && SKY.paint(), 700); }); // السما القديمة تنشال بعد ما الكلية تبين
  let ev = await getEv(y, true);
  if (!ev && isStaff()) ev = await ensureEv(y);
  if (!alive()) return;
  const c = C(), mine = await getMine(y);
  ST = { y, ev, ph: "", fin: false, tm: [], wErr: 0, pErr: 0, jw: Math.random(), artAt: 5e4 + Math.random() * 19e4, pend: c.py === y ? +c.pend || 0 : 0, sent: mine ? mine.t : 0, lastW: mine ? mine.at : 0, since: 0, q: 0, lastN: null, cnt: null, pollAt: 0, writing: false, polling: false, taps: [], mineN: mine ? mine.t : 0, intro: true, art: false, tenAt: 0, lastLaunch: 0, rush: 0 };
  ST.mineN += ST.pend;
  bind(page);
  hud(); tick();
  iv = setInterval(tick, 1000);
}

function bind(page) {
  page.addEventListener("pointerdown", (e) => {
    GEST = true; // الصوت يشتغل بس بعد أول لمسة
    if (e.target.closest("button, a, input, label, .nf-intro")) return;
    const r = page.getBoundingClientRect(); launch(e.clientX - r.left, e.clientY - r.top);
    if (SCN) SCN.nudge(e.clientX - r.left, e.clientY - r.top);
  });
  page.addEventListener("click", (e) => { if (SCN && !e.target.closest("button, a, input, label, .nf-intro")) SCN.askTilt(); }); // آيفون: إذن الميلان يحتاج «click»
  $("#nf-snd", page).onclick = (e) => { const on = !sndOn(); try { localStorage.setItem("mucom50.fw.snd", on ? "1" : "0"); } catch {} e.currentTarget.textContent = on ? "🔊" : "🔇"; if (on) audio(); };
  $("#nf-tag", page).onclick = () => { const b = $("#nf-intro", B); if (b && ST && ST.ph !== "live" && b.innerHTML) b.hidden = false; };
}
let rzF = 0;
addEventListener("resize", () => { if (!alive() || !SKY) return; cancelAnimationFrame(rzF); rzF = requestAnimationFrame(() => { if (SKY) SKY.size(); if (ST && ST.art) showArt(true); }); });
document.addEventListener("visibilitychange", () => { if (!alive() || !ST) return; if (document.hidden) flush(true); else wake(ST.ph === "live"); });
function launch(x, y) {
  if (!SKY || !ST) return;
  const now = Date.now();
  SKY.rocket(x, y, { v: 1 }); ST.lastLaunch = now;
  try { navigator.vibrate && navigator.vibrate(10); } catch {}
  ST.taps = ST.taps.filter((t) => now - t < 1000);
  if (ST.ph === "live" && ST.taps.length < 6) { ST.taps.push(now); ST.pend++; ST.mineN++; put({ pend: ST.pend, py: ST.y }); cnt(); }
  const h = $("#nf-hint", B); if (h && ++ST.hintN > 2) h.classList.add("off");
}

/* ---------- العدّاد: صواريخي + مجموع الدفعة بنفس الكتابة، والمجموع رقم صغير ينقرا كل كم ثانية ----------
   🛡️ ضغط ليلة رأس السنة (طلب حسن «تتأكد ان من يأثرن على المنصة»): كلها طلبات REST صغيرة على Realtime Database
   (ما تنحسب من الـ 100 اتصال، ولا تلمس Firestore). وفوقها: كل تلفون بفاصل عشوائي (ما يكتبون سوية)، أبطأ بالدقايق
   اللي حول الـ 12 (الكل موجود)، وإذا السيرفر ما رد: نوقّف ونعيد بعد وقت يتضاعف (لحد دقيقة) — والصواريخ تكمل بالتلفون. */
const PEAK = (y, now = Date.now()) => now > MIDN(y) - 15e4 && now < MIDN(y) + 15e4; // دقيقتين ونص قبل وبعد الـ 12
const back = (n, base) => Math.min(6e4, base * Math.pow(2, Math.min(4, n)));
function wGap() { if (!ST) return 14e3; if (ST.wErr) return back(ST.wErr, 15e3); return PEAK(ST.y) ? 2e4 + ST.jw * 6e3 : 14e3 + ST.jw * 4e3; }
function pGap() { if (!ST) return 7e3; if (ST.pErr) return back(ST.pErr, 8e3); return PEAK(ST.y) ? 1e4 + Math.random() * 4e3 : 6e3 + Math.random() * 2500; }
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
    if (t.n != null) { if (ST.lastN != null) { const d = t.n - ST.lastN - ST.since; if (d > 0) ST.q += Math.min(d, 600); } ST.lastN = t.n; ST.since = 0; }
    ST.cnt = t.c; ST.pErr = 0;
  } catch { if (ST) ST.pErr = (ST.pErr || 0) + 1; }
  if (ST) { ST.pollAt = Date.now(); ST.pNext = pGap(); ST.polling = false; cnt(); }
}
function cnt() {
  const el = $("#nf-cnt", B); if (!el || !ST) return;
  const ph = ST.ph, n = ST.lastN == null ? null : ST.lastN + ST.since + ST.pend;
  if (ph !== "live" && ph !== "done") { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = n == null ? `🎆 نجمع صواريخ الدفعة…` : `<span>🎆 أطلقنا سوية <b>${nf(n)}</b> صاروخ</span>${ST.cnt ? `<span class="nf-sep">·</span><span>👥 ${nf(ST.cnt)}</span>` : ""}${ph === "live" && ST.mineN ? `<small>صواريخك: ${nf(ST.mineN)}</small>` : ""}`;
}

/* ---------- كل ثانية: الساعة، العد التنازلي، والانفجار الجماعي ---------- */
function tick() {
  if (!ST || !SKY) return;
  if (shut()) return cleanup();
  const now = Date.now(), ph = phase(ST.ev, now), mid = MIDN(ST.y);
  if (ph !== ST.ph) { ST.ph = ph; hud(); }
  const cl = $("#nf-cl", B), cll = $("#nf-cl-l", B), box = $("#nf-clock", B);
  if (box) {
    if (now >= mid && now < mid + 864e5) { box.classList.add("ny"); cl.textContent = String(ST.y); cll.textContent = "سنة سعيدة 🎉"; }
    else if (ph === "live") { box.classList.remove("ny"); cl.textContent = hms(mid - now); cll.textContent = "لحد 12 بالليل"; }
    else if (ph === "pre" || ph === "none" || ph === "off") { box.classList.remove("ny"); cl.textContent = ""; cll.textContent = ""; }
  }
  const cd = $("#nf-cd", B); if (cd && ST.ev) cd.textContent = leftTxt(ST.ev.start);
  // آخر 10 ثواني
  const ten = $("#nf-ten", B), left = mid - now;
  if (box) box.classList.toggle("hide", ph === "live" && left > 0 && left <= 10500);
  if (ten && ph === "live" && left > 0 && left <= 10500) { const k = Math.ceil(left / 1000); if (ten.textContent !== String(k)) { ten.textContent = String(k); ten.classList.remove("go"); void ten.offsetWidth; ten.classList.add("go"); boom(.35); } }
  else if (ten && ten.textContent) ten.textContent = "";
  if (!ST.fin && now >= mid && now - mid < 9e4 && (ph === "live" || ph === "done")) finale();
  else if (!ST.fin && now - mid >= 9e4 && now < mid + 864e5 && ph !== "pre") { ST.fin = true; showArt(); }
  if (!ART && ph === "live" && left > 0 && left < ST.artAt) artPrefetch(); // كل تلفون بوقت عشوائي بآخر 4 دقايق (مو كلهم سوية)
  // صواريخ الدفعة (من زيادة المجموع)، والسما ما تبقى فاضية
  if (!document.hidden) {
    if (ST.q > 0) { const n = Math.min(6, Math.max(1, Math.ceil(ST.q / 45)), ST.q); ST.q -= n; for (let i = 0; i < n; i++) ST.tm.push(setTimeout(() => other(.85), Math.random() * 950)); }
    else if (now - ST.lastLaunch > 3200 && !SKY.busy() && Math.random() < .45) other(.7);
    if (ST.rush > now && now > (ST.rushFrom || 0)) for (let i = 0; i < 3; i++) ST.tm.push(setTimeout(() => other(1), Math.random() * 950));
  }
  if (ST.tm.length > 200) ST.tm = ST.tm.slice(-80);
  if (ph === "live") {
    flush();
    if (!document.hidden && now - ST.pollAt > (ST.pNext || 6e3)) poll();
  } else if (ph === "done" && !ST.pollAt) { ST.pollAt = 1; total(ST.y, 6 * 36e5, ST.ev.end + 5e3).then((t) => { if (!ST) return; ST.lastN = t.n; ST.cnt = t.c; cnt(); hud(); }).catch(() => {}); }
}
function other(sc = .85) { if (!SKY) return; const W = SKY.W, H = SKY.H; SKY.rocket(W * (.08 + Math.random() * .84), H * (.12 + Math.random() * .36), { sc: sc * (.8 + Math.random() * .25), v: .35 }); ST && (ST.lastLaunch = Date.now() - 1200); }
function finale() {
  ST.fin = true; if (!SKY) return;
  const W = SKY.W, H = SKY.H, r = rng(ST.y);
  if (SCN) SCN.look(1); // 🎥 الكاميرا تطلع للسما: الكلية تنزل شوية حتى «2027» واللوحة يبينن
  const roof = (x) => (SCN && SCN.ok ? SCN.roof(x) : H * .72), low = (x) => Math.min(H * .66, (SCN && SCN.ok ? SCN.top(x - 30, x + 30, true) : H * .7) - H * (.05 + r() * .05));
  SKY.flash(.6); boom(1); boom(1, .12);
  for (let i = 0; i < 16; i++) ST.tm.push(setTimeout(() => { if (!SKY) return; const x = W * (.12 + r() * .76); SKY.burst(x, Math.min(H * (.14 + r() * .36), roof(x) - H * .06), COLS[i % COLS.length], TYPES[(r() * TYPES.length) | 0], 1.15 + r() * .35, .8); }, i * 170 + r() * 100));
  ST.tm.push(setTimeout(() => SKY && SKY.word(String(ST.y), skyMid()), 3000));
  for (let i = 0; i < 6; i++) ST.tm.push(setTimeout(() => { if (!SKY) return; const x = W * (i % 2 ? .82 + r() * .1 : .08 + r() * .1); SKY.burst(x, low(x), COLS[(i * 3) % COLS.length], "peony", .8, .5); }, 3400 + i * 520));
  ST.tm.push(setTimeout(() => showArt(), 8200));
  ST.rushFrom = Date.now() + 7600; ST.rush = Date.now() + 34e3;
  wake(true);
}
// نص السما بين الساعة وخط السطوح (بعد ما الكاميرا تطلع) — للكتابة واللوحة
function skyMid() { const H = SKY ? SKY.H : innerHeight, t = SCN && SCN.ok ? SCN.top(0, SKY.W, true) : H * .72; return Math.max(H * .26, Math.min(H * .4, (H * .19 + t) / 2)); }
let ART = null, AV = null;
let ARTP = null;
function artPrefetch() {
  if (ART) return Promise.resolve(ART);
  if (!ARTP) ARTP = (async () => { try { const px = await import("./pixel.js"); const b = await px.getBoard(10 * 6e4); ART = { c: (b && b.c) || {}, PAL: px.PAL }; } catch { ART = { c: {}, PAL: [] }; } ARTP = null; return ART; })();
  return ARTP;
}
function artBox(cv) {
  if (!cv || !SCN || !SCN.ok || !SKY) { if (cv) cv.style.cssText = ""; return; }
  const W = SKY.W, H = SKY.H, t = SCN.top(W * .12, W * .88, true), y0 = H * .17, sz = Math.max(140, Math.min(W * .88, (t - y0) * 1.04));
  cv.style.cssText = `top:${Math.round(y0 + Math.max(0, (t - y0 - sz) / 2))}px;width:${Math.round(sz)}px;height:${Math.round(sz)}px`;
}
async function showArt(redraw = false) {
  const a = await artPrefetch(), cv = B && $(".nf-art", B); if (!cv || !a || !Object.keys(a.c).length) return;
  if (SCN) SCN.look(1, redraw ? 1 : 2600);
  artBox(cv);
  if (AV) { if (redraw) AV.size(); return; }
  try { const { Vox } = await import("./vox.js"); AV = Vox(cv, { N: 40, H: 16, pal: a.PAL, night: true, still: true, dpr: 1.5 }); } catch { AV = null; }
  if (AV) { AV.setAll(a.c); AV.setCam({ pitch: 0.5 }); AV.view("all"); AV.jump(); AV.spin(reduce() ? 0 : 0.22); }
  else {
    const top = {}; for (const k in a.c) { const v = String(a.c[k]); top[k] = "0123456789abcdef".indexOf(v[v.length - 1]); }
    if (!drawArt(cv, top, a.PAL)) return;
  }
  if (ST) ST.art = true;
  if (!redraw) requestAnimationFrame(() => cv.classList.add("on"));
}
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
      <button class="nf-btn" id="nf-try" type="button">شوف السما ✨</button>`;
  } else {
    body = `<div class="nf-i-ic">🎆</div><h2>${ph === "off" ? "الألعاب النارية موقّفة هسة ⏸️" : "ألعاب نارية جماعية"}</h2>
      <p class="nf-when">${esc(when)}</p>
      ${ev && ph === "pre" ? `<div class="nf-cdw"><b id="nf-cd">${esc(leftTxt(ev.start))}</b><small>باقي على البداية</small></div>` : ""}
      <ul class="nf-ul"><li>🚀 كل ضغطة = صاروخ، وصواريخ الدفعة كلها تطلع بالسما عند الكل</li><li>🎉 الساعة 12:00 بالضبط: انفجار جماعي على كل الشاشات</li><li>🎨 وبعدها تطلع «لوحة الدفعة» بالسما</li></ul>
      <button class="nf-btn" id="nf-try" type="button">جرّب هسة 🚀</button><small class="nf-note">${MEM ? "التجربة ما تنحسب — العدّاد يشتغل بوقت الفعالية بس" : "حسابك ينضاف للعبة خلال ساعات ⏳ — التجربة تشتغل هسة"}</small>`;
  }
  box.innerHTML = body + (staff ? `<details class="nf-adm"><summary>⚙️ للكادر</summary><div id="nf-adm"></div></details>` : "");
  box.hidden = false;
  $("#nf-try", box).onclick = () => { box.hidden = true; audio(); const s = SKY; if (s) for (let i = 0; i < 3; i++) ST.tm.push(setTimeout(() => other(1), i * 260)); };
  if (staff) admForm($("#nf-adm", box), ev);
  if (ph === "done" || ph === "over") showArt();
}
const toLocal = (t) => { const d = new Date(t - new Date(t).getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };
function admForm(el, ev, after) {
  if (!el) return;
  const y = YR(), d = ev || DEF(y);
  el.innerHTML = `<form class="nf-set"><label class="nf-on"><input type="checkbox" name="on" ${d.on ? "checked" : ""}> <span>الفعالية شغّالة</span></label>
    <label><span>🎆 تبدي</span><input name="start" type="datetime-local" value="${toLocal(d.start)}"></label>
    <label><span>🌙 تخلص</span><input name="end" type="datetime-local" value="${toLocal(d.end)}"></label>
    <button class="btn primary" type="submit">💾 احفظ</button><small>الانفجار الجماعي دايماً الساعة 12:00 بالضبط.</small></form>`;
  el.querySelector("form").onsubmit = async (e) => {
    e.preventDefault(); const f = e.target, s = new Date(f.start.value).getTime(), en = new Date(f.end.value).getTime();
    if (!(s > 0 && en > s)) return toast("وقت النهاية لازم يكون بعد البداية", "err");
    try { await rt.patch(EVP(y), { cfg: { on: f.on.checked, start: s, end: en, by: uid(), at: SV.ts } }); toast("انحفظ ✓"); const ev2 = await getEv(y, true); if (ST && ST.y === y) { ST.ev = ev2; ST.ph = ""; tick(); } if (after) after(); }
    catch (er) { toast(denied(er) ? "ما انحفظ — حسابك بعده ما بقائمة الكادر باللعبة (من «لوحة الدفعة» ← 🔄)" : "ما انحفظ — تأكد من النت", "err"); }
  };
}

/* ---------- 🏠 بطاقة الرئيسية (31/12 لحد 2 الظهر 1/1) + مربع الأعياد + قسم الإدارة ---------- */
export async function homeCard(view) {
  if (!view || S.guest || !S.user) return;
  const gone = () => { const o = $("#nf-card", view); if (o) o.remove(); };
  const y = YR(), mid = MIDN(y), now = Date.now();
  if (now < mid - 864e5 || now > goneAt(mid + 36e5, mid + 36e5)) return gone();
  const ev = await getEv(y), ph = phase(ev); if (ph === "none" || ph === "off" || ph === "over") return gone();
  let ic = "🎆", t = "", s = "", cta = "افتح";
  if (ph === "pre") { t = "الليلة: ألعاب نارية جماعية للدفعة"; s = `من ${clk(ev.start)} · وعالـ 12 انفجار جماعي على كل الشاشات 🎉`; cta = "جرّب"; }
  else if (ph === "live") { ic = "🔥"; t = "الألعاب النارية شغّالة هسة!"; s = now < mid ? `اطلق صواريخك ويا الدفعة · ${hms(mid - now)} لحد 12` : `سنة سعيدة ${y} 🎉 — كمّل ويا الدفعة`; cta = "ادخل"; }
  else { let n = null; try { n = (await total(y, 6 * 36e5, ev.end + 5e3)).n; } catch {} t = `سنة سعيدة ${y} 🤍`; s = n ? `أطلقنا سوية ${nf(n)} صاروخ ليلة رأس السنة 🎆` : "شوف ليلة الألعاب النارية"; }
  const old = $("#nf-card", view); if (old) old.remove();
  const html = `<button class="nf-home${ph === "live" ? " live" : ""}" id="nf-card" type="button"><i>${ic}</i><span><b>${esc(t)}</b><small>${esc(s)}</small></span><em>${esc(cta)} ‹</em></button>`;
  const a = $("#sn-card", view) || $("#xm-card", view);
  if (a) a.insertAdjacentHTML("beforebegin", html); else { const an = $("#online", view) || $(".hello", view); if (!an) return; an.insertAdjacentHTML("afterend", html); }
  $("#nf-card", view).onclick = () => openFw();
  // صور الكلية بالليل تنزل من هسة (بهدوء) حتى الصفحة تفتح جاهزة — مرة وحدة وتتخزن
  if (ph === "pre" || ph === "live") setTimeout(() => import("./fwscene.js").then((m) => m.prefetchScene()).catch(() => {}), 2500 + Math.random() * 6e3);
}
export async function xmTile(card) {
  if (!card || S.guest || card.querySelector("#xf-fw")) return;
  const y = YR(); let ev = await getEv(y), ph = phase(ev); const staff = isStaff();
  if (ph === "none" && staff) { ev = await ensureEv(y); ph = phase(ev); }
  if (ph === "over" || ((ph === "none" || ph === "off") && !staff)) return;
  const row = card.querySelector(".xf-row"); if (!row || card.querySelector("#xf-fw")) return;
  const tot = C().tot;
  const sub = ph === "none" ? "⚙️ للكادر: جهّز الليلة" : ph === "off" ? "⏸️ موقّفة · للكادر" : ph === "live" ? "🔥 شغّالة هسة! ادخل" : ph === "done" ? (tot && tot.y === y && tot.n ? `أطلقنا ${nf(tot.n)} صاروخ 🎆` : "شوف ليلة رأس السنة") : `${new Date(ev.start).getDate()}/${new Date(ev.start).getMonth() + 1} · ${clk(ev.start)}`;
  row.insertAdjacentHTML("beforeend", `<button class="xf-b xf-fw${ph === "live" ? " live" : ""}" id="xf-fw" type="button"><i>🎆</i><span><b>ألعاب رأس السنة</b><small>${esc(sub)}</small></span></button>`);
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
