// 🧫 المحطة العملية — Practical skills · Handling of bacterial cultures (Lab 4) — طلب حسن 2026-12-10: «اريدها عملية واقعية 100%»
// محاكي بنچ: قدام الطالب نفس أدوات المختبر، ويسوّي الشغلة بإيده خطوة خطوة. أي فعل ممكن (الصح والغلط مثل الواقع)،
// وبالنهاية ورقة الممتحن (checklist) + شكل الوسط بعد 24 ساعة حسب شغله.
//   • هنا «فيزياء» البنچ بس: حالة كل أداة وشنو يصير بكل فعل. النصوص (أسماء الأفعال، المهام، ملاحظات الملزمة، ورقة الممتحن،
//     أسئلته) تجي ويّا المحاكي من qbank/_spot_<id>.bench — للطلاب المقبولين بس، مو بالمستودع.
//   • runBench(el, B, task, {mode: "train"|"exam", sec, onDone(res)}) يرسم بحاوية من الخانة (js/spot.js).
//     resultHTML(B, res) ورقة النتيجة (تنعاد بمراجعة الامتحان التجريبي). nextOf(s) = التلميح «شنو بعدين؟» بالتدريب.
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
// نص عربي بيه اقتباس إنگليزي «…» أو (…) إنگليزي: نعزله LTR حتى ما يتلخبط ترتيبه بالسطر
const fmt = (t) => esc(t).replace(/«([^»]*[A-Za-z][^»]*)»/g, '<bdi dir="ltr">«$1»</bdi>').replace(/\(([A-Za-z0-9][^()]*)\)/g, (m, x) => (/[\u0600-\u06FF]/.test(x) ? m : `<bdi dir="ltr">(${x})</bdi>`));

export function fresh(task) {
  return {
    T: task, n: 0, alc: -1, ppe: -1, fireAt: -1, fire: 0, start: -1,
    L: { hot: 0, ster: 0, load: 0, bad: 0, dead: 0, used: 0 },
    src: { k: task.src, open: 0, cap: "on", m1: 0, m2: 0, inv: 0, lift: 0, off: 0, took: 0 },
    dst: { k: task.dst, open: 0, cap: "on", m1: 0, m2: 0, inv: 0, lift: 0, off: 0, lab: 0, inoc: 0, meth: "", empty: 0, q: 0, qs: [], fq: 0, wall: 0 },
    endFl: 0, inc: "", fin: 0, codes: [], log: [], pure: 1, contam: 0, t0: Date.now()
  };
}

/* ---------- الفيزياء: فعل واحد ← شنو يصير ---------- */
// يرجّع { b: "سبب" } إذا الفعل ما يصير أصلاً (الأنبوبة مسدودة…) — بلا تغيير. وإلا { e: [أغلاط] } (فاضي = تمام).
export function act(s, o, a) {
  const L = s.L, S = s.src, T = s.dst, C = o === "src" ? S : o === "dst" ? T : null, e = [];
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
      if (T.k === "plate" && T.q >= 1 && T.q < 4) T.fq = 1;
      if (inocDone()) s.endFl = 1;
      Object.assign(L, { hot: 1, ster: 1, load: 0, bad: 0, dead: 0, used: 0 });
      break;
    case "lCool": if (!L.hot) return { b: "الـ loop بارد" }; L.hot = 0; break;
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
      if (L.hot) { E("hotTouch"); L.dead = 1; }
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
      T.q = 1; T.qs = [L.load && !L.dead ? "h" : "x"]; T.inoc = 1; T.fq = 0;
      Object.assign(L, { load: T.qs[0] === "h" ? 1 : 0, ster: 0, used: 1 });
      break;
    case "q2x": case "q2n": case "q3x": case "q3n": case "q4x": case "q4n": {
      const k = +a[1], x = a[2] === "x", prev = T.qs[k - 2];
      if (!(T.lift || T.off)) return { b: "الطبق مسدود — افتحه أول" };
      if (T.q !== k - 1) return { b: T.q < k - 1 ? `خطّط المنطقة ${T.q + 1} أول` : `خطّطت المنطقة ${k}` };
      let st;
      if (!x) { E("noCross"); st = !T.fq && L.load ? "h" : "x"; }            // ما عبرت: الـ loop المعقّم ما يجيب شي
      else if (!T.fq) { E("noFlameQ"); st = prev === "x" && !L.load ? "x" : "h"; } // ما لهّبت: النمو الكثيف ينسحب ويّاك
      else if (L.hot) { E("hotStreak"); st = "x"; }                            // حار: البكتريا تموت
      else st = prev === "x" ? "x" : "t";                                       // تخفيف صحيح
      T.qs[k - 1] = st; T.q = k; T.fq = 0;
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
  if (T.k === "plate") { add("k_quad", T.q >= 4 && !c("noCross")); add("k_between", T.q >= 4 && !c("noFlameQ") && !c("hotStreak")); add("k_light", T.q >= 1 && !c("cut")); }
  if (T.k === "slant") add("k_zig", T.meth === "zigUp");
  if (T.k === "semi") add("k_stab", T.meth === "stab");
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
  return { task: s.T.id, sc, pass: sc >= 0.8 && !crit.length, crit, items: it, codes: s.codes.slice(), out: outcome(s), qs: T.qs.slice(), meth: T.meth, k: T.k,
    log: s.log.slice(), t: Math.round((Date.now() - s.t0) / 1000), timeout: !!timeout, at: Date.now() };
}
function outcome(s) {
  const T = s.dst, c = (k) => s.codes.includes(k), o = [];
  const grew = T.inoc && !T.empty && (T.k !== "plate" || T.qs[0] === "h") && s.inc !== "";
  if (!s.inc) o.push("noinc");
  else if (!grew) o.push("none");
  else {
    if (T.k === "plate") {
      if (T.qs.includes("t") && !c("noFlameQ")) o.push("iso"); else if (c("noFlameQ")) o.push("noiso");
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
    if (L.hot) return ["loop", "lCool"];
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
    if (L.hot) return ["loop", "lCool"];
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
  const w = L.hot ? "#ff5a1f" : L.used && !L.ster ? "#9b8a6a" : "#9aa3ad";
  return `<svg viewBox="0 0 120 40" aria-hidden="true"><rect x="2" y="16" width="44" height="9" rx="4" fill="#38404a"/><line x1="46" y1="20.5" x2="96" y2="20.5" stroke="${w}" stroke-width="2.4"/>
    <circle cx="104" cy="20.5" r="7.5" fill="none" stroke="${w}" stroke-width="2.4"/>${L.hot ? `<circle cx="104" cy="20.5" r="12" fill="#ff5a1f" opacity=".18"/>` : ""}${L.load ? `<circle cx="104" cy="20.5" r="5" fill="${L.dead ? "#b9b2a1" : "#e9d79a"}"/>` : ""}</svg>`;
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
const QP = ["M60 22 l6 6 l4 -9 l6 8 l3 -9 l5 9", "M80 58 l-8 5 l9 4 l-9 5 l9 4 l-8 5", "M52 84 l-5 -8 l-4 9 l-6 -8 l-3 9 l-6 -8", "M30 58 l9 -2 l-5 8 l10 -3 l-5 7"];
function svgPlate(P, culture = "") {
  const q = (P.qs || []).map((st, i) => `<path d="${QP[i]}" fill="none" stroke="${st === "x" ? "#d6cfa8" : "#b89c4d"}" stroke-width="2.4" stroke-linecap="round"/>`).join("");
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

/* ---------- البنچ التفاعلي ---------- */
export function runBench(el, B, task, opt = {}) {
  const s = fresh(task), train = opt.mode !== "exam", A = B.acts || {}, M = B.msg || {};
  const ORD = new Map(shuffle([...new Set([...Object.values(ACTS).flatMap((v) => (Array.isArray(v) ? v : Object.values(v).flat()))])]).map((a, i) => [a, i]));
  const nm = { src: task.sn || task.src, dst: task.dn || task.dst, loop: "Loop", fire: "Bunsen", alc: "70% alcohol", ppe: "PPE", mk: "Marker", inc: "الحاضنة" };
  let sel = "", fb = "", hint = null, TM = null, left = opt.sec || 0;
  const lbl = (a, o) => { const k = o === "src" ? task.src : o === "dst" || o === "mk" ? task.dst : ""; return A[`${a}.${k}`] || A[a] || a; };
  // الأفعال اللي ممكن تصير بحالة الأداة هسه (الصح والغلط سوا، بترتيب عشوائي ثابت بالمحاولة)
  const list = (o) => {
    const C = o === "src" ? s.src : o === "dst" ? s.dst : null, L = [];
    if (C && TUBE(C.k)) {
      if (!C.open) L.push("capHand", "capBench");
      else { L.push("mouth", "close"); L.push(...(o === "src" ? ACTS.take[C.k] : ACTS.inoc[C.k].filter((a) => a !== "wall" || C.inoc))); }
    } else if (C) {
      const op = C.lift || C.off;
      if (!op) L.push(C.inv ? "lift" : "inv", "lidOff"); else L.push(C.lift ? "back" : "lidOn");
      if (op) L.push(...(o === "src" ? ACTS.take.plate : C.q >= 4 ? [] : C.q ? [`q${C.q + 1}x`, `q${C.q + 1}n`] : ["q1", "qCut"]));
    } else if (o === "inc") L.push(...ACTS.inc[TUBE(task.dst) ? "tube" : "plate"]);
    else if (o === "fire") L.push(s.fire ? "fireOff" : "fireOn");
    else if (o === "loop") L.push("lFlame", ...(s.L.hot ? ["lCool"] : []), "lDown");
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
    if (o === "loop") return L.hot ? "حار 🔴" : L.load ? "بيه بكتريا" : "بارد";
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
  const paint = () => {
    if (!el.isConnected) return stop();
    el.innerHTML = `<div class="bn ${train ? "train" : "exam"}">
      <div class="bn-task"><div class="bn-th"><small>${train ? "🎓 تدريب" : "🎯 امتحان"} · المطلوب</small>${timeH()}</div><p>${fmt(task.q)}</p></div>
      <div class="bn-bench" role="group" aria-label="البنچ">
        <div class="bn-r4">${obj("alc", "sm")}${obj("ppe", "sm")}${obj("fire", "sm")}${obj("mk", "sm")}</div>
        <div class="bn-r3">${obj("src", "big")}${obj("loop", "big lp")}${obj("dst", "big")}</div>
        ${obj("inc", "wide")}
      </div>
      <div class="bn-acts" aria-live="polite">${sel ? `<p class="bn-ah">شنو تسوي بـ <b dir="auto">${esc(nm[sel])}</b>؟</p>${list(sel).map((a) => `<button class="bn-a ${hint && hint[0] === sel && hint[1] === a ? "hint" : ""}" data-a="${a}" dir="auto">${fmt(lbl(a, sel))}</button>`).join("")}` : `<p class="bn-ah muted">اضغط أي أداة على البنچ حتى تشتغل بيها.</p>`}</div>
      ${fb ? `<div class="bn-fb ${fb.c}" dir="auto">${fb.h}</div>` : ""}
      ${s.log.length ? `<details class="bn-log" ${train ? "open" : ""}><summary>خطواتك (${s.log.length})</summary><ol>${s.log.map((g) => `<li class="${train ? g.c : ""}" dir="auto">${fmt(g.t)}</li>`).join("")}</ol></details>` : ""}
      <div class="bn-foot">${train ? `<button class="btn" id="bn-hint">💡 شنو بعدين؟</button>` : ""}<button class="btn ${s.log.length ? "primary" : ""}" id="bn-end">✋ خلصت — سلّم للممتحن</button></div></div>`;
    $$("[data-o]", el).forEach((b) => (b.onclick = () => { sel = sel === b.dataset.o ? "" : b.dataset.o; fb = ""; hint = null; paint(); const p = $(".bn-acts", el); if (sel && p && p.scrollIntoView) p.scrollIntoView({ block: "nearest", behavior: "smooth" }); }));
    $$("[data-a]", el).forEach((b) => (b.onclick = () => doAct(sel, b.dataset.a)));
    const h = $("#bn-hint", el); if (h) h.onclick = () => { hint = nextOf(s); sel = hint[0]; fb = { c: "hi", h: `💡 ${esc(nm[hint[0]])}: ${fmt(lbl(hint[1], hint[0]))}` }; paint(); };
    $("#bn-end", el).onclick = () => finish(false);
  };
  const doAct = (o, a) => {
    const r = act(s, o, a), t = lbl(a, o);
    hint = null;
    if (r.b) { fb = { c: "bl", h: `↯ ${esc(r.b)}` }; return paint(); }
    s.n++;
    const bad = r.e.filter((c) => c !== "burnLoad"), warn = r.e.includes("burnLoad");
    s.log.push({ t, c: bad.length ? "n" : "y" });
    fb = train ? (bad.length ? { c: "no", h: bad.map((c) => `✗ ${fmt(M[c] || c)}`).join("<br>") } : warn ? { c: "wa", h: `⚠️ ${fmt(M.burnLoad || "")}` } : { c: "ok", h: "✓ تمام" }) : { c: "ex", h: `↳ سوّيت: ${fmt(t)}` };
    if (s.fin) return finish(false);
    paint();
  };
  const stop = () => { if (TM) clearInterval(TM); TM = null; };
  let ended = false;
  const finish = (timeout) => { if (ended) return; ended = true; stop(); const res = evaluate(s, timeout); res.mode = train ? "train" : "exam"; if (opt.onDone) opt.onDone(res); };
  if (opt.sec) TM = setInterval(() => { if (!el.isConnected) return stop(); left = Math.max(0, left - 1); const t = $(".bn-tm", el); if (t) { t.querySelector("bdi").textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`; t.classList.toggle("low", left <= 20); } if (!left) finish(true); }, 1000);
  paint();
  return { stop, state: s };
}

/* ---------- ورقة النتيجة ---------- */
function svgOut(res, task) {
  const o = res.out, none = o.includes("none") || o.includes("noinc");
  if (res.k === "plate") {
    const qs = none ? [] : res.qs, cont = o.includes("contam"), mix = o.includes("mixed"), sm = o.includes("smear");
    const lines = qs.map((st, i) => (st === "x" ? "" : `<path d="${QP[i]}" fill="none" stroke="${st === "h" || o.includes("noiso") ? "#d8c27a" : "#e9dca6"}" stroke-width="${st === "h" ? 6 : 3}" stroke-linecap="round" opacity=".95"/>`)).join("");
    const iso = !none && o.includes("iso") ? qs.map((st, i) => (st === "t" ? (i === 3 ? [[30, 60], [38, 56], [44, 60], [36, 63]] : i === 2 ? [[48, 80], [42, 78], [36, 83], [54, 86]] : []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#f7efd2" stroke="#c4ad66" stroke-width=".6"/>`).join("") : "")).join("") : "";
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
