// 🧫 المحطة العملية — Practical skills · Handling of bacterial cultures (Lab 4) — طلب حسن 2026-12-10: «اريدها عملية واقعية 100%»
// محاكي بنچ: قدام الطالب نفس أدوات المختبر، ويسوّي الشغلة بإيده خطوة خطوة. أي فعل ممكن (الصح والغلط مثل الواقع)،
// وبالنهاية ورقة الممتحن (checklist) + شكل الوسط بعد 24 ساعة حسب شغله.
//   • هنا «فيزياء» البنچ بس: حالة كل أداة وشنو يصير بكل فعل. النصوص (أسماء الأفعال، المهام، ملاحظات الملزمة، ورقة الممتحن،
//     أسئلته) تجي ويّا المحاكي من qbank/_spot_<id>.bench — للطلاب المقبولين بس، مو بالمستودع.
//   • runBench(el, B, task, {mode: "train"|"exam", sec, onDone(res)}) يرسم بحاوية من الخانة (js/spot.js).
//     resultHTML(B, res) ورقة النتيجة (تنعاد بمراجعة الامتحان التجريبي). nextOf(s) = التلميح «شنو بعدين؟» بالتدريب.
//   • أقرب للواقع (2026-12-10 13:32): الـ loop يحمر بس إذا ضغطت مطوّل باللهب (HOLD)، ويبرد بوقت حقيقي (10 ثواني — الملزمة 10–15 s)
//     وإذا لمست البكتريا وهو حار «تشششش». التخطيط بإصبعك (طبق · slant · semisolid): الرسمة تنفحص (دوّرت الطبق؟ عبرت المنطقة
//     اللي قبلها مرة؟ zig-zag من الأسفل؟ الطعنة عمودية وعميقة؟) والنمو بعد 24 ساعة يطلع على خطوطك. أصوات: اللهب والتشششش.
//     للفحص الآلي: localStorage mucom50.bench.cool / .hold (ms) و mucom50.bench.draw = "0" (أزرار بدل الرسم).
import { $, $$, esc } from "./ui.js";

const TUBE = (k) => k !== "plate";
const RIGHT = { plate: "q1", slant: "zigUp", semi: "stab", broth: "rub" };
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// كل الأفعال الممكنة لكل أداة (الترتيب بالشاشة عشوائي بكل محاولة — مثل الواقع، ماكو «الخطوة الجاية» مكتوبة)
const ACTS = {
  alc: ["alc"], ppe: ["ppe"], fire: ["fireOn", "fireOff"], mk: ["label"],
  loop: ["lFlame", "lCool", "lDown"],
  tube: ["capHand", "capBench", "mouth", "close"],
  plate: ["inv", "lift", "lidOff", "back", "lidOn"],
  take: { broth: ["take", "takeDeep"], slant: ["take"], plate: ["pick1", "pickMany"] },
  inoc: { plate: ["q1", "qCut", "q2x", "q2n", "q3x", "q3n", "q4x", "q4n"], slant: ["zigUp", "zigDown", "stabSl"], semi: ["stab", "stabWig", "zigSemi"], broth: ["rub", "stir", "deep", "wall"] },
  inc: { plate: ["incInv", "incUp"], tube: ["incRack", "incFlat"] }
};
const NOFIRE = "الـ Bunsen مطفي — شغّله أول";
const LS = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch { return d; } };
const COOL = () => { const v = +LS("mucom50.bench.cool", 10000); return v > 0 ? v : 10000; };   // يبرد بـ 10 ثواني
const HOLD = () => { const v = +LS("mucom50.bench.hold", 1100); return v >= 0 ? v : 1100; };      // كم لازم يبقى باللهب حتى يحمر
export const hotOf = (L, now = Date.now()) => Math.max(0, Math.min(1, ((L.hotUntil || 0) - now) / COOL()));
// 🔊 أصوات بسيطة (WebAudio، بدون ملفات): اشتعال الـ Bunsen، اللهب، تشششش
let AX = null;
const ax = () => { try { return AX || (AX = new (window.AudioContext || window.webkitAudioContext)()); } catch { return null; } };
function noise(dur, f0, f1, vol) {
  const a = ax(); if (!a) return;
  try { if (a.state === "suspended") a.resume(); const n = a.createBuffer(1, Math.floor(a.sampleRate * dur), a.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime; src.buffer = n; bp.type = "bandpass"; bp.frequency.setValueAtTime(f0, t); bp.frequency.linearRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); src.connect(bp).connect(g).connect(a.destination); src.start(); } catch {}
}
const SND = { fire: () => noise(0.7, 250, 900, 0.3), flame: () => noise(1.1, 1800, 3200, 0.07), sizzle: () => noise(0.8, 4500, 7000, 0.35) };
// نص عربي بيه اقتباس إنگليزي «…» أو (…) إنگليزي: نعزله LTR حتى ما يتلخبط ترتيبه بالسطر
const fmt = (t) => esc(t).replace(/«([^»]*[A-Za-z][^»]*)»/g, '<bdi dir="ltr">«$1»</bdi>').replace(/\(([A-Za-z0-9][^()]*)\)/g, (m, x) => (/[\u0600-\u06FF]/.test(x) ? m : `<bdi dir="ltr">(${x})</bdi>`));

export function fresh(task) {
  return {
    T: task, n: 0, alc: -1, ppe: -1, fireAt: -1, fire: 0, start: -1,
    L: { hotUntil: 0, ster: 0, load: 0, bad: 0, dead: 0, used: 0 },
    src: { k: task.src, open: 0, cap: "on", m1: 0, m2: 0, inv: 0, lift: 0, off: 0, took: 0 },
    dst: { k: task.dst, open: 0, cap: "on", m1: 0, m2: 0, inv: 0, lift: 0, off: 0, lab: 0, inoc: 0, meth: "", empty: 0, q: 0, qs: [], fq: 0, wall: 0, paths: [] },
    endFl: 0, inc: "", fin: 0, codes: [], log: [], pure: 1, contam: 0, t0: Date.now()
  };
}

/* ---------- الفيزياء: فعل واحد ← شنو يصير ---------- */
// يرجّع { b: "سبب" } إذا الفعل ما يصير أصلاً (الأنبوبة مسدودة…) — بلا تغيير. وإلا { e: [أغلاط] } (فاضي = تمام).
export function act(s, o, a, ex = {}) {
  const L = s.L, S = s.src, T = s.dst, C = o === "src" ? S : o === "dst" ? T : null, e = [], now = Date.now(), hot = now < (L.hotUntil || 0);
  const E = (c) => { e.push(c); if (!s.codes.includes(c)) s.codes.push(c); };
  const work = () => { if (s.start < 0) s.start = s.n; };
  const inocDone = () => T.inoc && (T.k !== "plate" || T.q >= 4);
  switch (a) {
    case "alc": if (s.alc >= 0) return { b: "عقّمته قبل" }; s.alc = s.n; break;
    case "ppe": if (s.ppe >= 0) return { b: "لابسه" }; s.ppe = s.n; break;
    case "fireOn": if (s.fire) return { b: "شغّال" }; s.fire = 1; if (s.fireAt < 0) s.fireAt = s.n; break;
    case "fireOff": if (!s.fire) return { b: "مطفي" }; s.fire = 0; break;
    case "lFlame":
      if (!s.fire) return { b: NOFIRE };
      if (L.load && !T.inoc) E("burnLoad");
      if (ex.part) { E("notRed"); Object.assign(L, { hotUntil: now + Math.min(COOL(), 3000), ster: 0, load: 0, dead: 0 }); break; }   // ما احمرّ: دافي بس مو معقّم
      if (T.k === "plate" && T.q >= 1 && T.q < 4) T.fq = 1;
      if (inocDone()) s.endFl = 1;
      Object.assign(L, { hotUntil: now + COOL(), ster: 1, load: 0, bad: 0, dead: 0, used: 0 });
      break;
    case "lCool": if (!hot) return { b: "الـ loop بارد" }; L.hotUntil = 0; break;
    case "lDown":
      if (L.load) { E("loadTouch"); L.bad = 1; s.contam = 1; }
      else if (T.inoc && !s.endFl && L.used) E("noEndFlame");
      break;
    case "capHand": case "capBench":
      if (C.open) return { b: "مفتوحة" };
      work(); Object.assign(C, { open: 1, cap: a === "capHand" ? "hand" : "bench", m1: 0, m2: 0 });
      if (a === "capBench") { E("capBench"); s.contam = 1; }
      break;
    case "mouth":
      if (!s.fire) return { b: NOFIRE };
      if (!C.open) return { b: "الأنبوبة مسدودة" };
      if (o === "src" ? S.took : T.inoc) C.m2 = 1; else C.m1 = 1;
      break;
    case "close":
      if (!C.open) return { b: "مسدودة" };
      if ((o === "src" ? S.took : T.inoc) && !C.m2) E("noM2");
      C.open = 0; C.cap = "on";
      break;
    case "inv": if (C.inv || C.off || C.lift) return { b: C.inv ? "مقلوب" : "الطبق مفتوح" }; C.inv = 1; break;
    case "lift": if (C.lift) return { b: "القاعدة مرفوعة" }; if (C.off) return { b: "الغطاء مشال" }; if (!C.inv) return { b: "اقلب الطبق أول (الغطاء جوّه)" }; work(); C.lift = 1; break;
    case "lidOff": if (C.off || C.lift) return { b: "الطبق مفتوح" }; work(); C.off = 1; C.inv = 0; E("lidOff"); s.contam = 1; break;
    case "back": if (!C.lift) return { b: "القاعدة بمكانها" }; C.lift = 0; break;
    case "lidOn": if (!C.off) return { b: "الغطاء بمكانه" }; C.off = 0; break;
    case "take": case "takeDeep": case "pick1": case "pickMany":
      if (TUBE(S.k) ? !S.open : !(S.lift || S.off)) return { b: TUBE(S.k) ? "الأنبوبة مسدودة — افتحها أول" : "الطبق مسدود — افتحه أول" };
      if (L.load) return { b: "الـ loop بيه بكتريا" };
      work();
      if (!L.ster || L.bad) { E("unster"); L.bad = 1; s.contam = 1; }
      if (hot) { E("hotTouch"); L.dead = 1; }
      if (TUBE(S.k) && !S.m1) E("noM1");
      if (a === "takeDeep") { E("deep"); L.bad = 1; s.contam = 1; }
      if (a === "pickMany") { E("pickMany"); s.pure = 0; }
      Object.assign(L, { load: 1, ster: 0, used: 1 }); S.took = 1;
      break;
    case "zigUp": case "zigDown": case "stabSl": case "stab": case "stabWig": case "zigSemi": case "rub": case "stir": case "deep":
      if (!T.open) return { b: "الأنبوبة مسدودة — افتحها أول" };
      if (T.inoc) return { b: "زرعتها" };
      if (!T.m1) E("noM1");
      if (!L.load) { E("emptyInoc"); T.empty = 1; } else if (L.dead) T.empty = 1;
      (ex.codes || []).forEach(E);
      if (a === "zigDown") E("wrongDir");
      if (a === "stabWig") E("wiggle");
      if (a === "stabSl" || a === "zigSemi") E("wrongMeth");
      if (a === "stir") { E("stir"); s.contam = 1; }
      if (a === "deep") { E("deep"); s.contam = 1; }
      T.inoc = 1; T.meth = a; Object.assign(L, { load: 0, ster: 0, used: 1 });
      break;
    case "wall": if (!T.open) return { b: "الأنبوبة مسدودة" }; if (!T.inoc) return { b: "بعدك ما زرعت" }; T.wall = 1; break;
    case "q1": case "qCut":
      if (!(T.lift || T.off)) return { b: "الطبق مسدود — افتحه أول" };
      if (T.q >= 1) return { b: "خطّطت المنطقة 1" };
      if (!L.load) E("emptyInoc");
      if (a === "qCut") E("cut");
      if (hot) E("hotStreak");
      T.q = 1; T.qs = [L.load && !L.dead && !hot ? "h" : "x"]; T.inoc = 1; T.fq = 0; T.paths[0] = ex.paths || null;
      Object.assign(L, { load: T.qs[0] === "h" ? 1 : 0, ster: 0, used: 1 });
      break;
    case "q2x": case "q2n": case "q3x": case "q3n": case "q4x": case "q4n": {
      const k = +a[1], x = a[2] === "x", prev = T.qs[k - 2];
      if (!(T.lift || T.off)) return { b: "الطبق مسدود — افتحه أول" };
      if (T.q !== k - 1) return { b: T.q < k - 1 ? `خطّط المنطقة ${T.q + 1} أول` : `خطّطت المنطقة ${k}` };
      let st;
      if (!x) { E("noCross"); st = !T.fq && L.load ? "h" : "x"; }            // ما عبرت: الـ loop المعقّم ما يجيب شي
      else if (!T.fq) { E("noFlameQ"); st = prev === "x" && !L.load ? "x" : "h"; } // ما لهّبت: النمو الكثيف ينسحب ويّاك
      else if (hot) { E("hotStreak"); st = "x"; }                              // حار: البكتريا تموت
      else st = prev === "x" ? "x" : "t";                                       // تخفيف صحيح
      // من الرسم: رجعت على نفس المنطقة (ما دوّرت)، أو عبرت اللي قبلها هواية مرات ← ينسحب نمو كثيف وما تتعزل
      for (const c of ex.codes || []) { E(c); if ((c === "noRotate" || c === "overCross") && st === "t") st = "h"; }
      T.qs[k - 1] = st; T.q = k; T.fq = 0; T.paths[k - 1] = ex.paths || null;
      Object.assign(L, { load: st === "x" ? 0 : 1, ster: 0, used: 1 });
      break;
    }
    case "label": if (T.lab) return { b: "مكتوب عليه" }; T.lab = 1; break;
    case "incInv": case "incUp": case "incRack": case "incFlat":
      if (TUBE(T.k) ? T.open : (T.lift || T.off)) return { b: TUBE(T.k) ? "سدّ الأنبوبة أول" : "رجّع الطبق وسدّه أول" };
      s.inc = a; s.fin = 1;
      if (a === "incUp") E("incUp");
      if (a === "incFlat") E("incFlat");
      break;
    default: return { b: "؟" };
  }
  return { e };
}

/* ---------- ورقة الممتحن ---------- */
export function evaluate(s, timeout = false) {
  const S = s.src, T = s.dst, c = (k) => s.codes.includes(k), st = s.start < 0 ? 1e9 : s.start, it = [];
  const add = (k, ok, crit = 0) => it.push({ k, ok: !!ok, crit });
  add("k_alc", s.alc >= 0 && s.alc < st);
  add("k_ppe", s.ppe >= 0 && s.ppe < st);
  add("k_fire", s.fireAt >= 0 && s.fireAt < st);
  add("k_flame", S.took && !c("unster"), 1);
  add("k_cool", S.took && !c("hotTouch"), 1);
  if (TUBE(S.k) || TUBE(T.k)) { add("k_cap", s.start >= 0 && !c("capBench")); add("k_mouth", s.start >= 0 && !c("noM1") && !c("noM2")); }
  if (S.k === "plate" || T.k === "plate") add("k_plate", s.start >= 0 && !c("lidOff"));
  if (S.k === "plate") add("k_pick", S.took && !c("pickMany"), 1);
  add("k_touch", S.took && !c("loadTouch"), 1);
  add("k_inoc", T.inoc && !T.empty && !c("emptyInoc") && !c("wrongMeth") && (T.k !== "plate" || T.qs[0] === "h"), 1);
  if (T.k === "plate") { add("k_quad", T.q >= 4 && !c("noCross") && !c("overCross") && !c("noRotate")); add("k_between", T.q >= 4 && !c("noFlameQ") && !c("hotStreak")); add("k_light", T.q >= 1 && !c("cut")); }
  if (T.k === "slant") add("k_zig", T.meth === "zigUp" && !c("noZig") && !c("noBottom"));
  if (T.k === "semi") add("k_stab", T.meth === "stab" && !c("shallow"));
  if (T.k === "broth") { add("k_gentle", T.inoc && !c("stir")); add("k_wall", T.wall); }
  if (S.k === "broth" || T.k === "broth") add("k_handle", s.start >= 0 && !c("deep"));
  const shut = (C) => (TUBE(C.k) ? !C.open : !(C.lift || C.off));
  add("k_close", s.start >= 0 && shut(S) && shut(T));
  add("k_end", s.endFl && !c("noEndFlame"));
  add("k_label", T.lab);
  add("k_inc", s.inc === (T.k === "plate" ? "incInv" : "incRack"));
  const w = it.reduce((a, i) => a + (i.crit ? 2 : 1), 0), g = it.reduce((a, i) => a + (i.ok ? (i.crit ? 2 : 1) : 0), 0);
  const crit = it.filter((i) => i.crit && !i.ok).map((i) => i.k), sc = w ? g / w : 0;
  if (!s.inc && !timeout && !c("noInc")) s.codes.push("noInc");
  return { task: s.T.id, sc, pass: sc >= 0.8 && !crit.length, crit, items: it, codes: s.codes.slice(), out: outcome(s), qs: T.qs.slice(), paths: T.paths.slice(), meth: T.meth, k: T.k,
    log: s.log.slice(), t: Math.round((Date.now() - s.t0) / 1000), timeout: !!timeout, at: Date.now() };
}
function outcome(s) {
  const T = s.dst, c = (k) => s.codes.includes(k), o = [];
  const grew = T.inoc && !T.empty && (T.k !== "plate" || T.qs[0] === "h") && s.inc !== "";
  if (!s.inc) o.push("noinc");
  else if (!grew) o.push("none");
  else {
    if (T.k === "plate") {
      if (T.qs[2] === "t" || T.qs[3] === "t") o.push("iso"); else if (T.qs.includes("h") && T.q >= 2) o.push("noiso");
      if (T.q < 4 || T.qs.slice(1).includes("x")) o.push("empty");
      if (s.inc === "incUp") o.push("smear");
    } else o.push(T.meth === "stabSl" ? "slstab" : T.meth === "stabWig" ? "wig" : T.meth === "zigSemi" ? "semizig" : T.k);
    if (!s.pure) o.push("mixed");
    if (s.contam || c("noM1") || c("noM2")) o.push("contam");
  }
  return o;
}

/* ---------- 💡 التلميح بالتدريب: شنو الخطوة الجاية حسب حالة البنچ ---------- */
export function nextOf(s) {
  const L = s.L, S = s.src, T = s.dst, tube = (C) => TUBE(C.k);
  if (s.alc < 0 && s.start < 0) return ["alc", "alc"];
  if (s.ppe < 0 && s.start < 0) return ["ppe", "ppe"];
  if (!s.fire) return ["fire", "fireOn"];
  const needLoad = !T.inoc && !L.load, inPlate = T.k === "plate" && T.q >= 1 && T.q < 4;
  if (needLoad) {
    if (!L.ster || L.bad) return ["loop", "lFlame"];
    if (Date.now() < L.hotUntil) return ["loop", "lCool"];
    if (tube(S)) { if (!S.open) return ["src", "capHand"]; if (!S.m1) return ["src", "mouth"]; return ["src", "take"]; }
    if (!S.lift && !S.off) return S.inv ? ["src", "lift"] : ["src", "inv"];
    return ["src", "pick1"];
  }
  if (tube(S) && S.open) return S.took && !S.m2 ? ["src", "mouth"] : ["src", "close"];
  if (!tube(S) && S.lift) return ["src", "back"];
  if (!tube(S) && S.off) return ["src", "lidOn"];
  if (!T.inoc || inPlate) {
    if (tube(T)) { if (!T.open) return ["dst", "capHand"]; if (!T.m1) return ["dst", "mouth"]; return ["dst", RIGHT[T.k]]; }
    if (!T.lift && !T.off) return T.inv ? ["dst", "lift"] : ["dst", "inv"];
    if (!T.q) return ["dst", "q1"];
    if (!T.fq) return ["loop", "lFlame"];
    if (Date.now() < L.hotUntil) return ["loop", "lCool"];
    return ["dst", `q${T.q + 1}x`];
  }
  if (T.k === "broth" && T.open && !T.wall) return ["dst", "wall"];
  if (tube(T) && T.open) return T.m2 ? ["dst", "close"] : ["dst", "mouth"];
  if (!tube(T) && T.lift) return ["dst", "back"];
  if (!tube(T) && T.off) return ["dst", "lidOn"];
  if (!s.endFl) return ["loop", "lFlame"];
  if (!T.lab) return ["mk", "label"];
  return ["inc", T.k === "plate" ? "incInv" : "incRack"];
}

/* ---------- الرسم (SVG بسيط — حالة كل أداة تبين بعينك) ---------- */
const AGAR = "#eadfae", BROTH = "#e8cf74", SEMI = "#efe4b8";
const fl = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -14 C6 -6 7 0 0 6 C-7 0 -6 -6 0 -14Z" fill="#ff9b3d"/><path d="M0 -6 C3 -2 3 2 0 4 C-3 2 -3 -2 0 -6Z" fill="#ffe08a"/></g>`;
function svgFire(on) {
  return `<svg viewBox="0 0 60 90" aria-hidden="true"><rect x="10" y="78" width="40" height="8" rx="3" fill="#6b7480"/><rect x="25" y="34" width="10" height="46" rx="2" fill="#8c96a3"/><rect x="21" y="62" width="18" height="6" rx="2" fill="#5b636e"/>
    ${on ? `<path d="M30 4 C40 16 40 26 30 34 C20 26 20 16 30 4Z" fill="#7cc4ff" opacity=".55"/><path d="M30 14 C35 21 35 27 30 32 C25 27 25 21 30 14Z" fill="#2f7fe0"/>` : ""}</svg>`;
}
function svgLoop(L) {
  const h = hotOf(L), mx = (a, b) => Math.round(a + (b - a) * h);
  const w = h > 0 ? `rgb(${mx(154, 255)},${mx(163, 90)},${mx(173, 31)})` : L.used && !L.ster ? "#9b8a6a" : "#9aa3ad";
  return `<svg viewBox="0 0 120 40" aria-hidden="true"><rect x="2" y="16" width="44" height="9" rx="4" fill="#38404a"/><line x1="46" y1="20.5" x2="96" y2="20.5" stroke="${w}" stroke-width="2.4"/>
    <circle cx="104" cy="20.5" r="7.5" fill="none" stroke="${w}" stroke-width="2.4"/>${h > 0.04 ? `<circle cx="104" cy="20.5" r="12" fill="#ff5a1f" opacity="${(0.28 * h).toFixed(2)}"/>` : ""}${L.load ? `<circle cx="104" cy="20.5" r="5" fill="${L.dead ? "#b9b2a1" : "#e9d79a"}"/>` : ""}</svg>`;
}
function svgTube(k, C, culture, pat = "") {
  const lvl = { broth: 60, slant: 0, semi: 42 }[k] ?? 60, glass = `<path d="M14 18 V96 a12 12 0 0 0 24 0 V18" fill="rgba(210,225,235,.25)" stroke="#9fb0be" stroke-width="2"/>`;
  let fill = "";
  if (k === "broth") fill = `<path d="M15.5 ${lvl} V96 a10.5 10.5 0 0 0 21 0 V${lvl}Z" fill="${BROTH}" opacity="${culture ? ".95" : ".6"}"/>${culture ? `<path d="M15.5 ${lvl} V96 a10.5 10.5 0 0 0 21 0 V${lvl}Z" fill="#fff" opacity=".28"/>` : ""}`;
  if (k === "slant") fill = `<path d="M15.5 54 L36.5 34 V96 a10.5 10.5 0 0 1 -21 0Z" fill="${AGAR}"/>${culture ? `<path d="M18 52 l4 -3 l-1 -3 l5 -3 l-1 -3 l5 -3 l-1 -3 l5 -3" fill="none" stroke="#c9b26a" stroke-width="2.2"/>` : ""}`;
  if (k === "semi") fill = `<path d="M15.5 ${lvl} V96 a10.5 10.5 0 0 0 21 0 V${lvl}Z" fill="${SEMI}"/>`;
  if (pat === "zig") fill += `<path d="M20 90 l8 -6 l-6 -6 l8 -6 l-6 -6 l8 -6 l-6 -6" fill="none" stroke="#a7894a" stroke-width="1.8"/>`;
  if (pat === "zigd") fill += `<path d="M20 50 l8 6 l-6 6 l8 6 l-6 6" fill="none" stroke="#a7894a" stroke-width="1.8"/>`;
  if (pat === "stab") fill += `<line x1="26" y1="${k === "semi" ? 44 : 58}" x2="26" y2="98" stroke="#a7894a" stroke-width="1.8"/>`;
  if (pat === "wig") fill += `<path d="M26 44 l-4 10 l7 10 l-6 10 l5 10 l-2 12" fill="none" stroke="#a7894a" stroke-width="1.8"/>`;
  if (pat === "swirl") fill += `<path d="M18 ${lvl + 6} q8 6 16 0" fill="none" stroke="#a7894a" stroke-width="1.6"/>`;
  const cap = C.open ? (C.cap === "hand" ? `<rect x="40" y="6" width="16" height="10" rx="2" fill="#4c7bd9" transform="rotate(25 48 11)"/>` : `<rect x="2" y="104" width="16" height="10" rx="2" fill="#4c7bd9"/>`) : `<rect x="11" y="8" width="30" height="14" rx="3" fill="#4c7bd9"/>`;
  return `<svg viewBox="0 0 60 120" aria-hidden="true">${fill}${glass}${cap}${C.open && (C.m1 || C.m2) ? fl(26, 14, 0.55) : ""}${C.lab ? `<rect x="15" y="66" width="22" height="9" rx="1.5" fill="#fff" stroke="#9fb0be"/><path d="M18 71h15" stroke="#2b3138" stroke-width="1.2"/>` : ""}</svg>`;
}
// مناطق الـ streak: 1 فوق يمين، 2 يمين تحت، 3 يسار تحت، 4 للوسط
// خطوط الطالب (إحداثيات الطبق: المركز 0,0 ونص القطر 1) ← SVG الطبق (المركز 50,52 ونص قطر الـ agar 37)
const P2S = (p) => `${(50 + p[0] * 37).toFixed(1)},${(52 + p[1] * 37).toFixed(1)}`;
const pathsSvg = (strokes, col, w) => (strokes || []).map((st) => (st.length > 1 ? `<polyline points="${st.map(P2S).join(" ")}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>` : "")).join("");
const QP = ["M60 22 l6 6 l4 -9 l6 8 l3 -9 l5 9", "M80 58 l-8 5 l9 4 l-9 5 l9 4 l-8 5", "M52 84 l-5 -8 l-4 9 l-6 -8 l-3 9 l-6 -8", "M30 58 l9 -2 l-5 8 l10 -3 l-5 7"];
function svgPlate(P, culture = "") {
  const q = (P.qs || []).map((st, i) => (P.paths && P.paths[i] ? pathsSvg(P.paths[i], st === "x" ? "#d6cfa8" : "#b89c4d", 1.6) : `<path d="${QP[i]}" fill="none" stroke="${st === "x" ? "#d6cfa8" : "#b89c4d"}" stroke-width="2.4" stroke-linecap="round"/>`)).join("");
  const col = culture === "mixed" ? [[34, 40, "#f4f1e6"], [44, 66, "#e6c25a"], [66, 40, "#f4f1e6"], [70, 64, "#d9d4c1"], [52, 52, "#e6c25a"], [40, 54, "#c9ae73"], [60, 72, "#f4f1e6"], [56, 34, "#d9d4c1"]]
    : culture === "pure" ? [[36, 42, "#f4f1e6"], [46, 64, "#f4f1e6"], [62, 40, "#f4f1e6"], [68, 62, "#f4f1e6"], [52, 50, "#f4f1e6"], [58, 70, "#f4f1e6"]] : [];
  const dots = col.map(([x, y, f]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="${f}" stroke="#bfae7a" stroke-width=".6"/>`).join("");
  const dy = P.lift ? -6 : 0;
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${P.lift ? `<ellipse cx="50" cy="56" rx="44" ry="42" fill="#000" opacity=".08"/>` : ""}
    <g transform="translate(0 ${dy})"><circle cx="50" cy="52" r="42" fill="#f3f0e8" stroke="#a9b4bf" stroke-width="2"/><circle cx="50" cy="52" r="37" fill="${AGAR}"/>${dots}${q}</g>
    ${!P.off && !P.lift ? `<circle cx="50" cy="52" r="45" fill="rgba(200,220,235,.22)" stroke="#b7c3cf" stroke-width="1.6"/>` : ""}
    ${P.off ? `<circle cx="86" cy="88" r="11" fill="rgba(200,220,235,.5)" stroke="#b7c3cf" stroke-width="1.4"/>` : ""}
    ${P.inv && !P.off ? `<text x="7" y="14" font-size="12" fill="#6b7480">↻</text>` : ""}${P.lab ? `<rect x="30" y="86" width="40" height="8" rx="2" fill="#fff" stroke="#9fb0be"/><path d="M34 90h30" stroke="#2b3138" stroke-width="1.2"/>` : ""}</svg>`;
}
function svgInc(done) { return `<svg viewBox="0 0 100 64" aria-hidden="true"><rect x="4" y="4" width="92" height="56" rx="6" fill="#dfe5ea" stroke="#9fb0be" stroke-width="2"/><rect x="12" y="12" width="56" height="40" rx="3" fill="${done ? "#bfe3c8" : "#f4f7f9"}" stroke="#9fb0be"/><text x="82" y="30" font-size="10" text-anchor="middle" fill="#38404a">37°</text><circle cx="82" cy="44" r="4" fill="${done ? "#2f9e5b" : "#c3ccd4"}"/></svg>`; }
const svgAlc = (d) => `<svg viewBox="0 0 50 70" aria-hidden="true"><rect x="12" y="24" width="26" height="42" rx="5" fill="#d8ecf7" stroke="#8fb3c9" stroke-width="2"/><rect x="18" y="12" width="14" height="12" fill="#6b7480"/><rect x="30" y="14" width="12" height="5" fill="#6b7480"/><text x="25" y="50" font-size="9" text-anchor="middle" fill="#2b5876">70%</text>${d ? `<path d="M14 64 l6 -6" stroke="#2f9e5b" stroke-width="3"/>` : ""}</svg>`;
const svgPpe = (d) => `<svg viewBox="0 0 60 70" aria-hidden="true"><path d="M16 66 V30 q0 -6 5 -6 V10 q0 -4 4 -4 q4 0 4 4 V8 q0 -4 4 -4 q4 0 4 4 v4 q0 -4 4 -4 q4 0 4 4 V36 l4 -6 q4 -4 7 0 l-9 18 V66Z" fill="${d ? "#7cb7ff" : "#c9d6e3"}" stroke="#6f86a0" stroke-width="2"/></svg>`;
const svgMk = (d) => `<svg viewBox="0 0 70 50" aria-hidden="true"><rect x="8" y="20" width="44" height="12" rx="3" fill="#2b3138" transform="rotate(-20 30 26)"/><path d="M50 14 l10 -4 l-3 10Z" fill="#e2483d" transform="rotate(-20 30 26)"/>${d ? `<path d="M10 44 h30" stroke="#2b3138" stroke-width="2"/>` : ""}</svg>`;

/* ---------- ✍️ تحليل الرسمة (إحداثيات مستقلة عن تدوير العرض) ---------- */
const plen = (st) => st.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - st[i - 1][0], p[1] - st[i - 1][1]) : 0), 0);
// ذهاب وإياب: لفّات حادة (زاوية أكثر من ~110°) على طول الخط
const turns = (st) => { let k = 0; for (let i = 2; i < st.length; i++) { const a = [st[i - 1][0] - st[i - 2][0], st[i - 1][1] - st[i - 2][1]], b = [st[i][0] - st[i - 1][0], st[i][1] - st[i - 1][1]], la = Math.hypot(...a), lb = Math.hypot(...b); if (la > 1e-4 && lb > 1e-4 && (a[0] * b[0] + a[1] * b[1]) / (la * lb) < -0.35) k++; } return k; };
// الطبق: المركز 0,0 ونص القطر 1. المنطقة n: لازم بمكان جديد (دوّرت الطبق) وتعبر اللي قبلها مرة أو مرتين، والرابعة توصل للوسط
export function anaPlate(n, strokes, prevs) {
  const pts = strokes.flat().filter((p) => Math.hypot(p[0], p[1]) <= 1.02), len = strokes.reduce((a, st) => a + plen(st), 0);
  if (pts.length < 4 || len < 0.45) return { b: "خطّك قصير — خطّط ذهاب وإياب على سطح الـ agar" };
  const codes = [], D2 = 0.08 * 0.08, near = (p, P) => { for (const q of P) if ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 < D2) return true; return false; };
  const out = { n, codes, rev: strokes.reduce((a, st) => a + turns(st), 0) };
  if (n === 1) return { ...out, a: "q1" };
  const prev = (prevs[n - 2] || []).flat(), all = prevs.flatMap((q) => (q || []).flat());
  let ent = 0; for (const st of strokes) { let inn = false; for (const p of st) { const k = near(p, prev); if (k && !inn) ent++; inn = k; } }
  const fresh = pts.filter((p) => !near(p, all)).length / pts.length;
  if (all.length && fresh < 0.45) codes.push("noRotate");
  if (ent >= 3) codes.push("overCross");
  if (n === 4 && Math.min(...pts.map((p) => Math.hypot(p[0], p[1]))) > 0.35) codes.push("notCenter");
  return { ...out, a: `q${n}${prev.length && ent ? "x" : prev.length ? "n" : "x"}`, ent, fresh };
}
// الـ slant (تشوف سطحه من فوق: الأنبوبة نايمة، القاع يسار والفوهة يمين): u على طول السطح من القاع (0) للطرف (1)، v بالعرض
const SX0 = 0.12, SX1 = 0.82, SHW = 0.18;
export function anaSlant(strokes) {
  const pts = strokes.flat(), len = strokes.reduce((a, st) => a + plen(st), 0);
  if (!pts.length) return { b: "ارسم على سطح الـ slant" };
  if (len < 0.08) return { a: "stabSl", codes: [] };   // نقرة بمكان وحد = طعنة بالـ agar
  const u = (p) => (p[0] - SX0) / (SX1 - SX0), us = pts.map(u), span = Math.max(...us) - Math.min(...us);
  if (span < 0.35) return { b: "الرسمة قصيرة — امشي على طول سطح الـ slant" };
  const u0 = u(strokes[0][0]), last = strokes[strokes.length - 1], u1 = u(last[last.length - 1]), codes = [], tn = strokes.reduce((a, st) => a + turns(st), 0);
  if (tn < 3) codes.push("noZig");
  if (u0 - u1 > 0.25) return { a: "zigDown", codes };
  if (u0 > 0.35) codes.push("noBottom");
  return { a: "zigUp", codes };
}
// الـ semisolid (أنبوبة واقفة): السطح y=0.28 والقاع 0.92، عرض الأنبوبة 0.4
export function anaSemi(strokes) {
  const pts = strokes.flat().filter((p) => p[1] > 0.25); if (pts.length < 3) return { b: "اطعن من سطح الـ semisolid لتحت" };
  const ys = pts.map((p) => p[1]), xs = pts.map((p) => p[0]), depth = (Math.max(...ys) - 0.28) / 0.64, span = (Math.max(...xs) - Math.min(...xs)) / 0.4, tn = strokes.reduce((a, st) => a + turns(st), 0);
  if (depth < 0.15 && span > 0.35) return { a: "zigSemi", codes: [] };
  if (span > 0.3 || tn >= 3) return { a: "stabWig", codes: [] };
  return { a: "stab", codes: depth < 0.5 ? ["shallow"] : [] };
}

/* ---------- البنچ التفاعلي ---------- */
const DRAWN = { plate: ["q1", "qCut", "q2x", "q2n", "q3x", "q3n", "q4x", "q4n"], slant: ["zigUp", "zigDown", "stabSl"], semi: ["stab", "stabWig", "zigSemi"] };
export function runBench(el, B, task, opt = {}) {
  const s = fresh(task), train = opt.mode !== "exam", A = B.acts || {}, M = B.msg || {};
  const DRAW = (opt.draw ?? LS("mucom50.bench.draw", "1") !== "0") && !!DRAWN[task.dst], SON = opt.snd ?? LS("mucom50.bench.snd", "1") !== "0";
  const snd = (k) => { if (SON && SND[k]) SND[k](); };
  const ORD = new Map(shuffle([...new Set([...Object.values(ACTS).flatMap((v) => (Array.isArray(v) ? v : Object.values(v).flat())), "draw"])]).map((a, i) => [a, i]));
  const nm = { src: task.sn || task.src, dst: task.dn || task.dst, loop: "Loop", fire: "Bunsen", alc: "70% alcohol", ppe: "PPE", mk: "Marker", inc: "الحاضنة" };
  let sel = "", fb = "", hint = null, TM = null, HT = null, left = opt.sec || 0, busy = 0, alt = 0, padOn = 0, ffs = 0;   // ffs: ثواني ⏩ (تنحسب من وقت المحطة)
  const lbl = (a, o) => { const k = o === "src" ? task.src : o === "dst" || o === "mk" ? task.dst : ""; return A[`${a}.${k}`] || A[a] || a; };
  // الأفعال اللي ممكن تصير بحالة الأداة هسه (الصح والغلط سوا، بترتيب عشوائي ثابت بالمحاولة). بالرسم: «✍️» بدل أزرار التخطيط
  const list = (o) => {
    const C = o === "src" ? s.src : o === "dst" ? s.dst : null, L = [], dr = (xs) => (DRAW && !alt ? ["draw"] : xs);
    if (C && TUBE(C.k)) {
      if (!C.open) L.push("capHand", "capBench");
      else { L.push("mouth", "close"); L.push(...(o === "src" ? ACTS.take[C.k] : DRAWN[C.k] ? (C.inoc ? [] : dr(ACTS.inoc[C.k])) : ACTS.inoc[C.k].filter((a) => a !== "wall" || C.inoc))); }
    } else if (C) {
      const op = C.lift || C.off;
      if (!op) L.push(C.inv ? "lift" : "inv", "lidOff"); else L.push(C.lift ? "back" : "lidOn");
      if (op) L.push(...(o === "src" ? ACTS.take.plate : C.q >= 4 ? [] : dr(C.q ? [`q${C.q + 1}x`, `q${C.q + 1}n`] : ["q1", "qCut"])));
    } else if (o === "inc") L.push(...ACTS.inc[TUBE(task.dst) ? "tube" : "plate"]);
    else if (o === "fire") L.push(s.fire ? "fireOff" : "fireOn");
    else if (o === "loop") L.push("lFlame", ...(hotOf(s.L) > 0 ? ["lCool"] : []), "lDown");
    else L.push(...(ACTS[o] || []));
    return L.sort((a, b) => ORD.get(a) - ORD.get(b));
  };
  const chip = (o) => {
    const L = s.L, C = o === "src" ? s.src : s.dst;
    if (o === "alc") return s.alc >= 0 ? "✓ عقّمت" : "";
    if (o === "ppe") return s.ppe >= 0 ? "✓ لابس" : "";
    if (o === "fire") return s.fire ? "شغّال" : "مطفي";
    if (o === "mk") return s.dst.lab ? "✓ كتبت" : "";
    if (o === "inc") return s.inc ? "✓ بالحاضنة" : "37°C";
    if (o === "loop") return hotOf(L) > 0 ? "حار 🔴" : L.load ? "بيه بكتريا" : "بارد";
    if (TUBE(C.k)) return C.open ? (C.cap === "bench" ? "مفتوحة · الغطاء عالبنچ" : "مفتوحة · الغطاء بإيدك") : o === "dst" && C.inoc ? "مزروعة · مسدودة" : "مسدودة";
    const st = C.off ? "الغطاء مشال" : C.lift ? "القاعدة مرفوعة" : C.inv ? "مقلوب" : "مسدود";
    return o === "dst" && C.q ? `${st} · خطّطت ${C.q}/4` : st;
  };
  const pic = (o) => {
    const T = s.dst, S = s.src;
    if (o === "fire") return svgFire(s.fire);
    if (o === "loop") return svgLoop(s.L);
    if (o === "alc") return svgAlc(s.alc >= 0);
    if (o === "ppe") return svgPpe(s.ppe >= 0);
    if (o === "mk") return svgMk(T.lab);
    if (o === "inc") return svgInc(!!s.inc);
    if (o === "src") return TUBE(S.k) ? svgTube(S.k, S, 1) : svgPlate(S, task.mixed ? "mixed" : "pure");
    const pat = { zigUp: "zig", zigDown: "zigd", stabSl: "stab", stab: "stab", stabWig: "wig", zigSemi: "zigd", rub: "swirl", stir: "swirl", deep: "swirl" }[T.meth] || "";
    return TUBE(T.k) ? svgTube(T.k, T, 0, pat) : svgPlate(T);
  };
  const obj = (o, cls = "") => `<button class="bn-o ${cls} ${sel === o ? "on" : ""} ${hint && hint[0] === o ? "hint" : ""}" data-o="${o}"><span class="bn-pic">${pic(o)}</span><b dir="auto">${esc(nm[o])}</b><small>${esc(chip(o))}</small></button>`;
  const timeH = () => (opt.sec ? `<span class="bn-tm ${left <= 20 ? "low" : ""}">⏱️ <bdi dir="ltr">${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}</bdi></span>` : "");
  const hintA = (a) => (DRAW && !alt && Object.values(DRAWN).some((x) => x.includes(a)) ? "draw" : a);
  const actBtn = (a) => `<button class="bn-a ${a === "lFlame" ? "hold" : ""} ${hint && hint[0] === sel && hintA(hint[1]) === a ? "hint" : ""}" data-a="${a}" dir="auto"><span>${a === "draw" ? esc(A[`draw.${task.dst}`] || "✍️ خطّط بإصبعك") : fmt(lbl(a, sel))}</span></button>`;
  const paint = () => {
    if (!el.isConnected) return stop();
    const L = sel ? list(sel) : [], T0 = s.dst, canAlt = DRAW && sel === "dst" && (L.includes("draw") || (alt && (T0.k === "plate" ? (T0.lift || T0.off) && T0.q < 4 : T0.open && !T0.inoc)));
    el.innerHTML = `<div class="bn ${train ? "train" : "exam"}">
      <div class="bn-task"><div class="bn-th"><small>${train ? "🎓 تدريب" : "🎯 امتحان"} · المطلوب</small>${timeH()}</div><p>${fmt(task.q)}</p></div>
      <div class="bn-bench" role="group" aria-label="البنچ">
        <div class="bn-r4">${obj("alc", "sm")}${obj("ppe", "sm")}${obj("fire", "sm")}${obj("mk", "sm")}</div>
        <div class="bn-r3">${obj("src", "big")}${obj("loop", "big lp")}${obj("dst", "big")}</div>
        ${obj("inc", "wide")}
      </div>
      <div class="bn-acts" aria-live="polite">${sel ? `<p class="bn-ah">شنو تسوي بـ <b dir="auto">${esc(nm[sel])}</b>؟</p>${L.map(actBtn).join("")}${canAlt ? `<button class="bn-alt" id="bn-alt">${alt ? "✍️ رجّع الرسم بإصبعك" : "⋯ بدون رسم (اختار من خيارات)"}</button>` : ""}` : `<p class="bn-ah muted">اضغط أي أداة على البنچ حتى تشتغل بيها.</p>`}</div>
      <div class="bn-padh"></div>
      ${fb ? `<div class="bn-fb ${fb.c}" dir="auto">${fb.h}</div>` : ""}
      ${s.log.length ? `<details class="bn-log" ${train ? "open" : ""}><summary>خطواتك (${s.log.length})</summary><ol>${s.log.map((g) => `<li class="${train ? g.c : ""}" dir="auto">${fmt(g.t)}</li>`).join("")}</ol></details>` : ""}
      <div class="bn-foot">${train ? `<button class="btn" id="bn-hint">💡 شنو بعدين؟</button>` : ""}<button class="btn ${s.log.length ? "primary" : ""}" id="bn-end">✋ خلصت — سلّم للممتحن</button></div></div>`;
    $$("[data-o]", el).forEach((b) => (b.onclick = () => { if (busy || padOn) return; sel = sel === b.dataset.o ? "" : b.dataset.o; fb = ""; hint = null; alt = 0; paint(); const p = $(".bn-acts", el); if (sel && p && p.scrollIntoView) p.scrollIntoView({ block: "nearest", behavior: "smooth" }); }));
    $$("[data-a]", el).forEach((b) => { if (b.dataset.a === "lFlame") return holdFlame(b); b.onclick = () => doAct(sel, b.dataset.a); });
    const al = $("#bn-alt", el); if (al) al.onclick = () => { alt = alt ? 0 : 1; paint(); };
    const h = $("#bn-hint", el); if (h) h.onclick = () => { if (busy || padOn) return; hint = nextOf(s); sel = hint[0]; alt = 0; fb = { c: "hi", h: `💡 ${esc(nm[hint[0]])}: ${hint[1] === "lFlame" ? "اضغط مطوّل على «لهّب» لحد ما يحمر الـ loop" : fmt(lbl(hint[1], hint[0]))}` }; paint(); };
    $("#bn-end", el).onclick = () => { if (!padOn) finish(false); };
  };
  // 🔥 اللهب: تضغط مطوّل لحد ما يحمر (HOLD) — إذا رفعت قبلها ما يتعقّم. من الكيبورد: يلهّب وحده
  const holdFlame = (b) => {
    let t0 = 0, raf = 0;
    const end = (part) => { cancelAnimationFrame(raf); t0 = 0; b.classList.remove("heat"); b.style.removeProperty("--p"); doAct("loop", "lFlame", { part }); };
    const run = () => { if (!t0) return; const k = HOLD() ? Math.min(1, (Date.now() - t0) / HOLD()) : 1; b.style.setProperty("--p", k.toFixed(3)); if (k >= 1) end(false); else raf = requestAnimationFrame(run); };
    b.onpointerdown = (e) => { if (busy || e.button > 0) return; e.preventDefault(); if (!s.fire) return doAct("loop", "lFlame"); try { b.setPointerCapture(e.pointerId); } catch {} t0 = Date.now(); b.classList.add("heat"); snd("flame"); run(); };
    b.onpointerup = b.onpointercancel = () => { if (t0) end(true); };
    b.onclick = (e) => { if (e.detail === 0 && !t0) { t0 = Date.now() - HOLD(); run(); } };   // Enter/Space
  };
  // ⏳ «انتظر يبرد»: وقت حقيقي (الملزمة 10–15 s) — البنچ يوكف لحد ما يبرد
  const coolWait = () => {
    if (hotOf(s.L) <= 0) { fb = { c: "bl", h: "↯ الـ loop بارد" }; return paint(); }
    busy = 1; fb = { c: "wa", h: `⏳ يبرد… <b class="bn-cd"></b> <button class="bn-ff" id="bn-ff">⏩ سرّع الوقت</button>` }; paint();
    // ⏩ تسريع الوقت: يبرد هسه — وبوضع الامتحان الثواني اللي سرّعتها تنقص من وقت المحطة (مثل ما مشى الوقت فعلاً)
    const ffb = $("#bn-ff", el); if (ffb) ffb.onclick = () => { const ms = s.L.hotUntil - Date.now(); if (ms <= 0) return; ffb.disabled = true; s.L.hotUntil = Date.now(); const k = Math.ceil(ms / 1000); ffs += k; if (opt.sec) { left = Math.max(0, left - k); const t = $(".bn-tm bdi", el); if (t) t.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`; if (!left) { busy = 0; return finish(true); } } };
    const tick = () => { if (!el.isConnected) return; const ms = s.L.hotUntil - Date.now(), c = $(".bn-cd", el); if (c) c.textContent = `${Math.max(0, Math.ceil(ms / 1000))}s`; if (ms > 0) return setTimeout(tick, 200); busy = 0; act(s, "loop", "lCool"); s.L.hotUntil = 0; s.n++; s.log.push({ t: lbl("lCool", "loop"), c: "y" }); fb = train ? { c: "ok", h: "✓ برد — هسه تكدر تلمس البكتريا" } : { c: "ex", h: `↳ سوّيت: ${fmt(lbl("lCool", "loop"))}` }; paint(); };
    tick();
  };
  // حرارة الـ loop تخفت بالوقت: نحدّث صورته بس (بدون ما نعيد رسم البنچ)
  HT = setInterval(() => { if (!el.isConnected) return stop(); const b = $('[data-o="loop"]', el); if (!b || hotOf(s.L) <= 0 && !b.dataset.hot) return; b.dataset.hot = hotOf(s.L) > 0 ? "1" : ""; $(".bn-pic", b).innerHTML = svgLoop(s.L); $("small", b).textContent = chip("loop"); }, 300);
  // ✍️ لوحة الرسم بمكان الأفعال: طبق (تدوّره) · slant نايمة · semisolid واقفة
  const openPad = () => {
    const T = s.dst, k = T.k;
    if (TUBE(k) ? !T.open : !(T.lift || T.off)) { fb = { c: "bl", h: `↯ ${TUBE(k) ? "الأنبوبة مسدودة — افتحها أول" : "الطبق مسدود — افتحه أول"}` }; return paint(); }
    const n = k === "plate" ? T.q + 1 : 0, host = $(".bn-padh", el), W = Math.max(240, Math.min(el.clientWidth - 24, 340));
    const cw = k === "semi" ? Math.round(W * 0.62) : W, ch = k === "plate" ? W : k === "slant" ? Math.round(W * 0.62) : Math.round(W * 1.15), dpr = window.devicePixelRatio || 1;
    const ttl = k === "plate" ? `✍️ المنطقة ${n} — خطّط بإصبعك على الـ agar` : k === "slant" ? "✍️ ارسم بإصبعك على سطح الـ slant" : "✍️ اطعن بإصبعك بالـ semisolid";
    const tip = !train ? "لمّا تخلص اضغط ✓" : k === "plate" ? (n === 1 ? "ذهاب وإياب بخفة على جزء من الطبق" : n < 4 ? `دوّر الطبق ~90° وخطّط بمكان جديد وانت تعبر المنطقة ${n - 1} مرة وحدة` : "آخر مرة: من المنطقة 3 باتجاه الوسط") : k === "slant" ? "من الأسفل (جهة القاع) للأعلى — zig-zag على السطح" : "طعنة وحدة عمودية وعميقة، من الوسط";
    padOn = 1; sel = "dst";
    $(".bn-acts", el).hidden = true;
    host.innerHTML = `<div class="bn-pad"><p class="bn-pt" dir="auto">${ttl}</p><p class="bn-pp muted" dir="auto">${tip}</p>
      <canvas class="bn-cv" width="${cw * dpr}" height="${ch * dpr}" style="width:${cw}px;height:${ch}px" aria-label="${ttl}"></canvas>
      <div class="bn-pb">${k === "plate" ? `<button class="btn" data-p="rot">↻ دوّر الطبق 90°</button>` : ""}<button class="btn" data-p="undo">↩️ امسح آخر خط</button></div>
      <div class="bn-pb"><button class="btn" data-p="x">إلغاء</button><button class="btn primary" data-p="ok">✓ خلصت</button></div><p class="bn-pmsg" dir="auto" hidden></p></div>`;
    if (host.scrollIntoView) host.scrollIntoView({ block: "center" });   // فوري — حتى اللوحة ما تتحرك وانت تبدي ترسم
    const cv = $(".bn-cv", host), g = cv.getContext("2d"), strokes = []; let cur = null, rot = 0;
    g.scale(dpr, dpr);
    const RR = cw * 0.42, th = () => (rot * Math.PI) / 2;
    const toP = (x, y) => { if (k !== "plate") return [x / cw, y / ch]; const dx = (x - cw / 2) / RR, dy = (y - ch / 2) / RR, t = th(); return [dx * Math.cos(t) + dy * Math.sin(t), -dx * Math.sin(t) + dy * Math.cos(t)]; };
    const toS = (p) => { if (k !== "plate") return [p[0] * cw, p[1] * ch]; const t = th(), sx = p[0] * Math.cos(t) - p[1] * Math.sin(t), sy = p[0] * Math.sin(t) + p[1] * Math.cos(t); return [cw / 2 + sx * RR, ch / 2 + sy * RR]; };
    const line = (st, col, w) => { if (st.length < 2) return; g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.beginPath(); st.forEach((p, i) => { const q = toS(p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.stroke(); };
    const draw = () => {
      g.clearRect(0, 0, cw, ch);
      if (k === "plate") {
        g.fillStyle = "#f3f0e8"; g.strokeStyle = "#a9b4bf"; g.lineWidth = 2; g.beginPath(); g.arc(cw / 2, ch / 2, RR * 1.1, 0, 7); g.fill(); g.stroke();
        g.fillStyle = AGAR; g.beginPath(); g.arc(cw / 2, ch / 2, RR, 0, 7); g.fill();
        const tab = toS([0, 1.1]); g.fillStyle = "#6b7480"; g.beginPath(); g.arc(tab[0], tab[1], 4, 0, 7); g.fill();   // علامة على حافة الطبق حتى يبين التدوير
        (T.paths || []).forEach((q) => (q || []).forEach((st) => line(st, "rgba(150,120,50,.55)", 2.5)));
      } else if (k === "slant") {
        g.fillStyle = "rgba(210,225,235,.35)"; g.strokeStyle = "#9fb0be"; g.lineWidth = 2; g.beginPath(); g.moveTo(cw * 0.96, ch * 0.26); g.lineTo(cw * 0.1, ch * 0.26); g.arc(cw * 0.1, ch * 0.5, ch * 0.24, -Math.PI / 2, Math.PI / 2, true); g.lineTo(cw * 0.96, ch * 0.74); g.fill(); g.stroke();
        const y0 = ch * 0.5, hw = ch * SHW;   // سطح الـ agar (من فوق): عريض جهة القاع ويدق لحد الطرف
        g.fillStyle = AGAR; g.beginPath(); g.moveTo(cw * SX0, y0 - hw); g.lineTo(cw * (SX1 - 0.08), y0 - hw * 0.5); g.quadraticCurveTo(cw * SX1, y0 - hw * 0.35, cw * SX1, y0); g.quadraticCurveTo(cw * SX1, y0 + hw * 0.35, cw * (SX1 - 0.08), y0 + hw * 0.5); g.lineTo(cw * SX0, y0 + hw); g.arc(cw * SX0, y0, hw, Math.PI / 2, -Math.PI / 2, false); g.closePath(); g.fill();
        g.fillStyle = "#6b7480"; g.font = "12px system-ui"; g.textAlign = "center"; g.fillText("القاع", cw * 0.1, ch * 0.92); g.fillText("الفوهة", cw * 0.92, ch * 0.92);
      } else {
        g.fillStyle = "rgba(210,225,235,.35)"; g.strokeStyle = "#9fb0be"; g.lineWidth = 2; g.beginPath(); g.moveTo(cw * 0.3, ch * 0.04); g.lineTo(cw * 0.3, ch * 0.88); g.arc(cw * 0.5, ch * 0.88, cw * 0.2, Math.PI, 0, true); g.lineTo(cw * 0.7, ch * 0.04); g.fill(); g.stroke();
        g.fillStyle = SEMI; g.beginPath(); g.moveTo(cw * 0.31, ch * 0.28); g.lineTo(cw * 0.69, ch * 0.28); g.lineTo(cw * 0.69, ch * 0.88); g.arc(cw * 0.5, ch * 0.88, cw * 0.19, 0, Math.PI, false); g.closePath(); g.fill();
        g.fillStyle = "#6b7480"; g.font = "12px system-ui"; g.textAlign = "center"; g.fillText("الفوهة", cw * 0.5, ch * 0.03 + 10);
      }
      strokes.forEach((st) => line(st, "#7a5d1e", 3.2));
      const lp = cur && cur[cur.length - 1]; if (lp) { const q = toS(lp); g.strokeStyle = "#9aa3ad"; g.lineWidth = 2; g.beginPath(); g.arc(q[0], q[1], 6, 0, 7); g.stroke(); }
    };
    const add = (e) => { const r = cv.getBoundingClientRect(), p = toP(e.clientX - r.left, e.clientY - r.top), lp = cur[cur.length - 1]; if (!lp || Math.hypot(p[0] - lp[0], p[1] - lp[1]) > 0.018) cur.push(p); };
    cv.onpointerdown = (e) => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch {} cur = []; strokes.push(cur); add(e); draw(); };
    cv.onpointermove = (e) => { if (!cur) return; e.preventDefault(); add(e); draw(); };
    cv.onpointerup = cv.onpointercancel = () => { if (cur && cur.length < 2) strokes.pop(); cur = null; draw(); };
    const close = () => { padOn = 0; host.innerHTML = ""; const ac = $(".bn-acts", el); if (ac) ac.hidden = false; };
    $$("[data-p]", host).forEach((bt) => (bt.onclick = () => {
      const w = bt.dataset.p, msg = $(".bn-pmsg", host);
      if (w === "rot") { rot = (rot + 1) % 4; draw(); }
      if (w === "undo") { strokes.pop(); draw(); }
      if (w === "x") { close(); paint(); }
      if (w === "ok") {
        const r = k === "plate" ? anaPlate(n, strokes, (T.paths || []).slice(0, n - 1).map((q) => q || [])) : k === "slant" ? anaSlant(strokes) : anaSemi(strokes);
        if (r.b) { msg.hidden = false; msg.textContent = r.b; return; }
        close();
        doAct("dst", r.a, { codes: r.codes || [], paths: strokes.map((st) => st.map((p) => [+p[0].toFixed(3), +p[1].toFixed(3)])), drawn: k === "plate" ? `✍️ خطّطت المنطقة ${n} بإصبعك` : k === "slant" ? "✍️ رسمت بإصبعك على الـ slant" : "✍️ طعنت بإصبعك بالـ semisolid" });
      }
    }));
    draw();
  };
  const doAct = (o, a, ex = {}) => {
    if (busy) return;
    if (a === "draw") return openPad();
    if (a === "lCool") return coolWait();
    try { const c = ax(); if (SON && c && c.state === "suspended") c.resume(); } catch {}
    const r = act(s, o, a, ex), t = ex.drawn || lbl(a, o);
    hint = null;
    if (r.b) { fb = { c: "bl", h: `↯ ${esc(r.b)}` }; return paint(); }
    s.n++;
    if (a === "fireOn") snd("fire");
    if (r.e.includes("hotTouch") || r.e.includes("hotStreak")) snd("sizzle");
    const bad = r.e.filter((c) => c !== "burnLoad" && c !== "notCenter"), warn = r.e.filter((c) => c === "burnLoad" || c === "notCenter");
    s.log.push({ t, c: bad.length ? "n" : "y" });
    fb = train ? (bad.length ? { c: "no", h: bad.map((c) => `✗ ${fmt(M[c] || c)}`).join("<br>") } : warn.length ? { c: "wa", h: warn.map((c) => `⚠️ ${fmt(M[c] || "")}`).join("<br>") } : { c: "ok", h: a === "lFlame" ? "✓ احمرّ — خلّيه يبرد 10–15 ثانية قبل ما يلمس البكتريا" : "✓ تمام" }) : { c: "ex", h: `↳ سوّيت: ${fmt(t)}` };
    if (s.fin) return finish(false);
    paint();
  };
  const stop = () => { if (TM) clearInterval(TM); if (HT) clearInterval(HT); TM = HT = null; };
  let ended = false;
  const finish = (timeout) => { if (ended) return; ended = true; stop(); const res = evaluate(s, timeout); res.mode = train ? "train" : "exam"; res.ff = ffs; if (opt.onDone) opt.onDone(res); };
  if (opt.sec) TM = setInterval(() => { if (!el.isConnected) return stop(); left = Math.max(0, left - 1); const t = $(".bn-tm", el); if (t) { t.querySelector("bdi").textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`; t.classList.toggle("low", left <= 20); } if (!left) finish(true); }, 1000);
  paint();
  return { stop, state: s };
}

/* ---------- ورقة النتيجة ---------- */
function svgOut(res, task) {
  const o = res.out, none = o.includes("none") || o.includes("noinc");
  if (res.k === "plate") {
    const qs = none ? [] : res.qs, cont = o.includes("contam"), mix = o.includes("mixed"), sm = o.includes("smear");
    // 🧫 النمو على خطوطك نفسها (إذا رسمت بإصبعك)، وإلا رسمة المنطقة الثابتة
    const P = res.paths || [], dotsAt = (strokes, step) => { const out = []; for (const st of strokes || []) { let acc = 0; for (let j = 1; j < st.length; j++) { const d = Math.hypot(st[j][0] - st[j - 1][0], st[j][1] - st[j - 1][1]); acc += d; if (acc >= step) { acc = 0; out.push(st[j]); } } } return out; };
    const col = (p, r) => `<circle cx="${(50 + p[0] * 37).toFixed(1)}" cy="${(52 + p[1] * 37).toFixed(1)}" r="${r}" fill="#f7efd2" stroke="#c4ad66" stroke-width=".6"/>`;
    const lines = qs.map((st, i) => {
      if (st === "x") return "";
      if (P[i]) return st === "h" || o.includes("noiso") ? pathsSvg(P[i], "#d8c27a", 4.5) : i < 2 ? pathsSvg(P[i], "#e3d39a", 2.6) : "";
      return `<path d="${QP[i]}" fill="none" stroke="${st === "h" || o.includes("noiso") ? "#d8c27a" : "#e9dca6"}" stroke-width="${st === "h" ? 6 : 3}" stroke-linecap="round" opacity=".95"/>`;
    }).join("");
    const iso = !none && o.includes("iso") ? qs.map((st, i) => (st !== "t" ? "" : P[i] ? (i >= 2 ? dotsAt(P[i], i === 3 ? 0.16 : 0.1).map((p) => col(p, i === 3 ? 2.6 : 2.2)).join("") : dotsAt(P[i], 0.07).map((p) => col(p, 1.6)).join(""))
      : (i === 3 ? [[30, 60], [38, 56], [44, 60], [36, 63]] : i === 2 ? [[48, 80], [42, 78], [36, 83], [54, 86]] : []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#f7efd2" stroke="#c4ad66" stroke-width=".6"/>`).join(""))).join("") : "";
    const cc = cont ? [[24, 36], [72, 30], [70, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#f0f0f0" stroke="#9a9a9a" stroke-width=".8"/><circle cx="${x}" cy="${y}" r="1.6" fill="#c9c9c9"/>`).join("") : "";
    const mx = mix ? [[66, 26], [84, 52], [58, 88]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#e6c25a"/>`).join("") : "";
    const smr = sm ? `<path d="M40 40 q10 18 0 34" stroke="#e9dca6" stroke-width="9" opacity=".7" fill="none"/>` : "";
    return `<svg viewBox="0 0 100 100" role="img" aria-label="الطبق بعد 24 ساعة"><circle cx="50" cy="52" r="44" fill="#f3f0e8" stroke="#a9b4bf" stroke-width="2"/><circle cx="50" cy="52" r="39" fill="${AGAR}"/>${lines}${iso}${smr}${mx}${cc}</svg>`;
  }
  const C = { open: 0, cap: "on" }, k = res.k;
  if (none) return svgTube(k, C, 0);
  if (k === "broth") return svgTube("broth", C, 1).replace("</svg>", `${o.includes("contam") ? `<text x="30" y="80" font-size="9" text-anchor="middle">⚠️</text>` : ""}</svg>`);
  const pat = { slant: "zig", slstab: "stab", semi: "stab", wig: "wig", semizig: "zigd" }[o[0]] || "zig";
  return svgTube(k, C, 0, pat).replace(/stroke="#a7894a" stroke-width="1.8"/g, `stroke="#d9c27a" stroke-width="${o[0] === "wig" ? 4.5 : 3.6}"`);
}
export function resultHTML(B, res) {
  const task = (B.tasks || []).find((t) => t.id === res.task) || {}, chk = B.chk || {}, M = B.msg || {}, O = B.out || {};
  const pct = Math.round(res.sc * 100), bad = res.codes.filter((c) => c !== "burnLoad" && M[c]);
  const photo = res.k === "plate" && res.out.includes("iso") && B.photo ? `<figure class="bn-ph"><img src="${esc(B.photo.src)}" alt="" loading="lazy" style="object-position:${esc(B.photo.pos || "left")}"><figcaption dir="auto">📸 ${fmt(B.photo.t || "")}</figcaption></figure>` : "";
  return `<div class="bn-res">
    <div class="bn-score ${res.pass ? "ok" : "no"}"><b><bdi dir="ltr">${pct}%</bdi></b><span>${res.pass ? "✓ عبرت المحطة" : "✗ ما عبرت المحطة"}</span><small>${res.timeout ? "⏰ خلص الوقت — الممتحن وكّفك · " : ""}${res.crit.length ? `غلطة أساسية: ${res.crit.map((k) => fmt(chk[k] || k)).join("، ")}` : res.pass ? "بدون غلطة أساسية" : "تحتاج 80% وبدون غلطة أساسية"}</small></div>
    <div class="bn-out"><span class="bn-opic">${svgOut(res, task)}</span><div><b>${res.out.includes("noinc") ? "ما حضّنت" : "بعد 24 ساعة بالحاضنة"}</b>${res.out.map((c) => (O[c] ? `<p dir="auto">${fmt(O[c])}</p>` : "")).join("")}</div></div>
    ${photo}
    <h4 class="bn-h">📋 ورقة الممتحن</h4>
    <ul class="bn-chk">${res.items.map((i) => `<li class="${i.ok ? "y" : "n"}"><i>${i.ok ? "✓" : "✗"}</i><span dir="auto">${fmt(chk[i.k] || i.k)}</span>${i.crit ? `<em>أساسي</em>` : ""}</li>`).join("")}</ul>
    ${bad.length ? `<h4 class="bn-h">✗ شنو صار وليش (من الملزمة)</h4><ul class="bn-why">${bad.map((c) => `<li dir="auto">${fmt(M[c])}</li>`).join("")}</ul>` : ""}
    ${task.pur ? `<p class="bn-pur" dir="auto">🎯 ${fmt(task.pur)}</p>` : ""}
    ${(task.ask || []).length ? `<h4 class="bn-h">🗣️ ممكن يسألك الممتحن</h4>${task.ask.map((q, i) => `<div class="bn-ask"><p dir="ltr">${esc(q.q)}</p><button class="btn ghost" data-ask="${i}">شوف الجواب</button><p class="bn-ans" dir="ltr" hidden>${esc(q.a)}</p></div>`).join("")}` : ""}
    ${res.log.length ? `<details class="bn-log"><summary>خطواتك بالترتيب (${res.log.length})</summary><ol>${res.log.map((g) => `<li class="${g.c}" dir="auto">${fmt(g.t)}</li>`).join("")}</ol></details>` : ""}
  </div>`;
}
export function bindResult(el) { $$("[data-ask]", el).forEach((b) => (b.onclick = () => { const a = b.nextElementSibling; if (a) a.hidden = false; b.remove(); })); }
