// 🪤 «اصطاد الفخ» — أول قطعة من طريقة MACH (محادثة «MACH»، حسن 17/12: «اريد نطور طريقة جديدة لدراسة الطب… ممتعة جداً… وغير موجودة»)
//  نص من ملزمتك نفسها بيه كلمات متبدلة، وانت تصيدها قبل لا يخلص الوقت — نفس فخاخ الامتحان (usually ↔ always، increase ↔ decrease، hypo ↔ hyper، الأرقام…).
//  • الكود هو اللي يبدّل (القاموس تحت) — مو ذكاء اصطناعي: صفر تكلفة، يشتغل بدون نت، ونص الملزمة يبقى حرفي (م16): بس كلمات القاموس تتبدل.
//  • النص من الملازم والملفات المحفوظة بالتلفون («دفتري») — pdf.js يقرا نصها بالتلفون: صفر قراءات (م10)، ولا شي يطلع من التلفون.
//  • شكل سؤال مو محتوى: النص معلّم «نص لعبة» وعليه data-noeli؛ 🧒 يطلع على نص ملزمتك الأصلي بعد الكشف (م15).
//  • الفخ اللي فاتك يروح لـ📕 دفتر أغلاطي كسؤال «أي كلمة بملزمتك؟» (src: trap)، واللي صدته يحسب مراجعة ناجحة.
//  • إحصاء بالتلفون (mucom50.trap.<uid>): كم فخ صدت، وأكثر نوع فخ يوگعك.
//  الواجهة: open() = اختيار ملزمة من التلفون · play({ text | lines, title, sk, seed }) = جولة على نص جاهز (التجربة وأي قسم ثاني).
import { S } from "./state.js";
import { $, $$, esc, toast, openSheet } from "./ui.js";

/* ---------- قاموس الفخاخ ---------- */
// «من:إلى» — q التقييد · d الاتجاه · t المصطلح الشبيه. (p البادئة و n الرقم بقواعد تحت.) كلمة جديدة = زوج هنا بس.
const RAW = {
  q: "always:usually usually:always often:always sometimes:always rarely:often never:rarely commonly:rarely common:rare rare:common frequently:rarely mainly:only mostly:always only:mainly all:most most:all can:cannot cannot:can",
  d: "increase:decrease increases:decreases increased:decreased increasing:decreasing decrease:increase decreases:increases decreased:increased decreasing:increasing high:low low:high higher:lower lower:higher highest:lowest lowest:highest elevated:decreased reduced:increased raises:lowers lowers:raises rise:fall fall:rise rises:falls falls:rises more:less less:more maximum:minimum minimum:maximum enhances:reduces reduces:enhances stimulates:inhibits inhibits:stimulates stimulate:inhibit inhibit:stimulate stimulated:inhibited inhibited:stimulated stimulation:inhibition inhibition:stimulation stimulatory:inhibitory inhibitory:stimulatory agonist:antagonist antagonist:agonist agonists:antagonists antagonists:agonists inducer:inhibitor inducers:inhibitors inhibitor:inducer inhibitors:inducers induces:inhibits vasodilation:vasoconstriction vasoconstriction:vasodilation vasodilator:vasoconstrictor vasoconstrictor:vasodilator vasodilators:vasoconstrictors vasoconstrictors:vasodilators dilation:constriction constriction:dilation positive:negative negative:positive acidic:alkaline alkaline:acidic acidosis:alkalosis alkalosis:acidosis aerobic:anaerobic anaerobic:aerobic aerobes:anaerobes anaerobes:aerobes sensitive:resistant resistant:sensitive susceptible:resistant reversible:irreversible irreversible:reversible before:after after:before early:late late:early fast:slow slow:fast rapid:slow short:long",
  t: "acute:chronic chronic:acute benign:malignant malignant:benign primary:secondary secondary:primary local:systemic systemic:local localized:generalized generalized:localized unilateral:bilateral bilateral:unilateral proximal:distal distal:proximal anterior:posterior posterior:anterior superior:inferior inferior:superior medial:lateral lateral:medial upper:lower internal:external external:internal central:peripheral peripheral:central intracellular:extracellular extracellular:intracellular systolic:diastolic diastolic:systolic sympathetic:parasympathetic parasympathetic:sympathetic afferent:efferent efferent:afferent arterial:venous venous:arterial artery:vein vein:artery arteries:veins veins:arteries dominant:recessive recessive:dominant endotoxin:exotoxin exotoxin:endotoxin endotoxins:exotoxins exotoxins:endotoxins cyst:trophozoite trophozoite:cyst cysts:trophozoites trophozoites:cysts male:female female:male cocci:bacilli bacilli:cocci coccus:bacillus bacillus:coccus alpha:beta beta:alpha kidneys:liver kidney:liver liver:kidney renal:hepatic hepatic:renal basic:simple simple:basic endocrine:exocrine exocrine:endocrine endogenous:exogenous exogenous:endogenous polyuria:oliguria oliguria:polyuria microcytic:macrocytic macrocytic:microcytic",
};
// حساسة لشكل الحروف (DNA مو dna)
const CS = Object.fromEntries("DNA:RNA RNA:DNA IgG:IgM IgM:IgG IgA:IgE IgE:IgA CD4:CD8 CD8:CD4 Th1:Th2 Th2:Th1 α:β β:α".split(" ").map((p) => p.split(":")));
// كلمتين: تتبدل الأولى بس (definitive host ← intermediate host)
const BI = { "definitive host": "intermediate", "definitive hosts": "intermediate", "intermediate host": "definitive", "intermediate hosts": "definitive", "infective stage": "diagnostic", "diagnostic stage": "infective", "basic stain": "simple", "basic staining": "simple", "simple stain": "basic", "simple staining": "basic" };
const MAP = {};
for (const [cat, s] of Object.entries(RAW)) for (const p of s.split(" ")) { const [a, b] = p.split(":"); MAP[a] = { to: b, cat }; }
// كلمات شايعة: فخها أضعف فتطلع أقل
const LOW = new Set("can cannot all most only more less simple basic inhibitor inhibitors high low short early late fast slow common rare".split(" "));
// البادئة: hyper ↔ hypo · tachy ↔ brady (ويا حرّاس للكلمات اللي تطلع بلا معنى)
const NOPFX = /^(hypothes|hypothet|hypothal|hypoderm|hypophys|hypotenus|hyperbol)/i, NOREST = /^(x|emes|emia$)/i;
const PFX = { hyper: "hypo", hypo: "hyper", tachy: "brady", brady: "tachy" };
// الرقم: بس اللي وراه وحدة أو % (50 mg · 2 weeks · 10%) — مو Type 2 ولا Lab 4
const UNIT = /^(mg|g|kg|mcg|µg|μg|ng|ml|mL|l|L|dl|dL|mmHg|mmol|mEq|IU|units?|h|hr|hrs|hours?|min|mins|minutes?|days?|weeks?|months?|years?|cm|mm|µm|μm|nm|°C|seconds?|sec|times|fold)$/;
const NONUM = new Set("type phase class grade stage lab page fig figure table chapter lecture cd factor step group".split(" "));

export const CAT = { q: ["🎚️", "فخ التقييد"], d: ["↕️", "فخ الاتجاه"], p: ["🔤", "فخ البادئة"], t: ["👯", "فخ المصطلح الشبيه"], n: ["🔢", "فخ الرقم"] };
const TIP = {
  q: "الامتحان يحب يشيل التقييد: usually تصير always. احفظ التقييد ويا المعلومة.",
  d: "عكس الاتجاه (increase ↔ decrease) أسهل فخ يوگع بيه المستعجل — اقرا الفعل مرتين.",
  p: "حرفين ببداية الكلمة يقلبون المعنى: hyper ↔ hypo. ركّز ببداية الكلمة.",
  t: "مصطلحين متشابهين والامتحان يبدّل واحد بالثاني — احفظ الكلمة الحرفية مو المعنى القريب.",
  n: "الرقم يتبدل بسهولة: احفظه ويا وحدته.",
};

const caseLike = (src, w) => (src.length > 1 && src === src.toUpperCase() && /[A-Z]/.test(src) ? w.toUpperCase() : /^[A-Z]/.test(src) ? w[0].toUpperCase() + w.slice(1) : w);
function pfx(w) {
  const m = w.match(/^(hyper|hypo|tachy|brady)(.{4,})$/i);
  if (!m || NOPFX.test(w) || NOREST.test(m[2])) return null;
  return caseLike(m[1], PFX[m[1].toLowerCase()]) + m[2];
}
function swap(w) {
  if (CS[w]) return { to: CS[w], cat: "t", w: 3 };
  const lw = w.toLowerCase(), d = MAP[lw];
  if (d) return { to: caseLike(w, d.to), cat: d.cat, w: LOW.has(lw) ? 1 : d.cat === "t" ? 3 : 2 };
  const p = pfx(w); return p ? { to: p, cat: "p", w: 3 } : null;
}
function numSwap(core, nx, pv, rnd) {
  const m = core.match(/^(\d+(?:\.\d+)?)([A-Za-zµμ°%]*)$/); if (!m) return null;
  const [, s, u] = m, unit = u || (nx && nx.core) || "";
  if (!(u === "%" || UNIT.test(unit)) || (pv && NONUM.has(pv.core.toLowerCase()))) return null;
  const v = parseFloat(s), dec = (s.split(".")[1] || "").length; if (!(v > 0)) return null;
  const r = u === "%" ? String(v <= 50 ? v * 2 : Math.round(v / 2)) : dec ? (v * 2).toFixed(dec) : v <= 10 ? String(v === 1 ? 2 : rnd() < 0.5 ? v - 1 : v + 1) : String(v % 2 === 0 && rnd() < 0.5 ? v / 2 : v * 2);
  return r === s ? null : r + u;
}

/* ---------- النص ← جولة ---------- */
const LIG = { "ﬁ": "fi", "ﬂ": "fl", "ﬀ": "ff", "ﬃ": "ffi", "ﬄ": "ffl" };
const clean = (s) => String(s || "").replace(/[ﬁﬂﬀﬃﬄ]/g, (c) => LIG[c]).replace(/[\u00a0\u2009\u200a\u202f]/g, " ").replace(/^(?:\s*(?:[•▪●◦■□➢➤►▶✓✔*·–—-]|o(?=\s)))+\s*/u, "").replace(/\s+/g, " ").trim();
const okLine = (s) => s.length >= 3 && !/[\u0600-\u06FF]/.test(s) && (s.match(/[A-Za-z]{2,}/g) || []).length >= 2;
// السطر الطويل (فقرة) يتقسم على نهايات الجمل
function chunk(s) {
  const w = s.split(" "); if (w.length <= 40) return [s];
  const out = []; let cur = [];
  for (const x of w) { cur.push(x); if ((cur.length >= 18 && /[.;:]$/.test(x)) || cur.length >= 40) { out.push(cur.join(" ")); cur = []; } }
  if (cur.length) out.push(cur.join(" ")); return out;
}
const tokOf = (w) => { const m = w.match(/^([^\p{L}\p{N}αβ]*)(.*?)([^\p{L}\p{N}%αβ+]*)$/u); return { pre: m[1], core: m[2], post: m[3] }; };

function cands(lines, rnd) {
  const out = []; let g = 0;
  lines.forEach((L, li) => L.forEach((t, ti) => {
    const gi = g++, core = t.core; if (!core) return;
    const nx = L[ti + 1], pv = L[ti - 1];
    if (nx && nx.core) { const k = (core + " " + nx.core).toLowerCase(); if (BI[k]) return out.push({ g: gi, li, ti, from: core, to: caseLike(core, BI[k]), cat: "t", w: 4 }); }
    const n = numSwap(core, nx, pv, rnd); if (n) return out.push({ g: gi, li, ti, from: core, to: n, cat: "n", w: 3 });
    const parts = core.split("-");   // Gram-positive · short-acting · β-blockers: يتبدل جزء وحد
    for (let j = 0; j < parts.length; j++) {
      const h = parts[j] && !/^\d/.test(parts[j]) ? swap(parts[j]) : null; if (!h) continue;
      const to = parts.slice(); to[j] = h.to; out.push({ g: gi, li, ti, from: core, to: to.join("-"), cat: h.cat, w: h.w }); break;
    }
  }));
  return out;
}
function pickTraps(c, n, rnd) {
  const pool = c.slice(), out = [];
  while (out.length < n && pool.length) {
    let r = rnd() * pool.reduce((s, x) => s + x.w, 0), k = 0;
    for (; k < pool.length - 1; k++) { r -= pool[k].w; if (r <= 0) break; }
    const x = pool.splice(k, 1)[0];
    if (out.some((o) => Math.abs(o.g - x.g) < 3 || o.from.toLowerCase() === x.from.toLowerCase())) continue;
    out.push(x);
  }
  return out.sort((a, b) => a.g - b.g);
}
// أحسن مقطع (22–85 كلمة) بأكثر كلمات تنفع فخ، من الصفحات اللي انقرت
export function makeRound(pages, rnd = Math.random) {
  let best = null;
  for (const pg of pages) {
    const toks = pg.lines.map((l) => l.split(" ").filter(Boolean).map(tokOf));
    for (let s = 0; s < toks.length; s++) {
      let n = 0;
      for (let e = s; e < toks.length && n + toks[e].length <= 85; e++) {
        n += toks[e].length; if (n < 22 && e < toks.length - 1) continue;
        const w = toks.slice(s, e + 1), c = cands(w, rnd), k = new Set(c.map((x) => x.g)).size; if (!k) continue;
        const sc = Math.min(k, 5) * 10 - Math.abs(n - 50) / 5 + rnd() * 4;
        if (!best || sc > best.sc) best = { sc, w, c, n, page: pg.n };
      }
    }
  }
  if (!best) return null;
  const traps = pickTraps(best.c, Math.max(1, Math.min(best.n >= 40 ? 3 : 2, new Set(best.c.map((x) => x.g)).size)), rnd);
  return { lines: best.w, traps, words: best.n, page: best.page };
}

/* ---------- نص الملزمة من التلفون (pdf.js) ---------- */
let DOC = null;   // آخر ملزمة مفتوحة { key, doc } — وحدة بس بالذاكرة
const TXT = new Map();
async function docOf(key) {
  if (DOC && DOC.key === key) return DOC.doc;
  const [R, P] = await Promise.all([import("./reader.js"), import("./inkpdf.js")]);
  const bytes = await R.cached(key); if (!bytes) throw new Error("nolocal");
  const { doc } = await P.open(bytes);
  try { if (DOC && DOC.doc.destroy) DOC.doc.destroy(); } catch {}
  DOC = { key, doc }; return doc;
}
async function pageLines(doc, n) {
  const pg = await doc.getPage(n), tc = await pg.getTextContent(), L = [];
  let cur = "", y = null, end = null;
  for (const it of tc.items) {
    if (!it || typeof it.str !== "string") continue;
    const tr = it.transform || [], x = tr[4], yy = tr[5];
    if (y != null && yy != null && Math.abs(yy - y) > 3 && cur.trim()) { L.push(cur); cur = ""; end = null; }
    if (end != null && x != null && x - end > (it.height || 10) * 0.15 && cur && !/\s$/.test(cur) && !/^\s/.test(it.str)) cur += " ";
    cur += it.str; end = x != null && it.width != null ? x + it.width : null; y = yy != null ? yy : y;
    if (it.hasEOL) { L.push(cur); cur = ""; end = null; }
  }
  if (cur.trim()) L.push(cur);
  try { pg.cleanup(); } catch {}
  return L.map(clean).filter(okLine).flatMap(chunk);
}
async function roundOf(key, rnd) {
  const doc = await docOf(key), all = [...Array(doc.numPages)].map((_, i) => i + 1);
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  for (let b = 0; b < 3 && b * 6 < all.length; b++) {   // 6 صفحات بالمرة، لحد 18
    const pages = [];
    for (const n of all.slice(b * 6, b * 6 + 6)) { const k = key + "#" + n; if (!TXT.has(k)) TXT.set(k, await pageLines(doc, n)); if (TXT.get(k).length) pages.push({ n, lines: TXT.get(k) }); }
    const r = makeRound(pages, rnd); if (r) return r;
  }
  return null;
}

/* ---------- الإحصاء ---------- */
const SK = () => `mucom50.trap.${(S.user && S.user.uid) || "x"}`;
const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
function stat(T, got) {
  const s = LS(SK()) || { r: 0, c: 0, t: 0, k: {} }; s.r++;
  T.forEach((t, i) => { const k = (s.k[t.cat] = s.k[t.cat] || [0, 0]); k[1]++; s.t++; if (got[i]) { k[0]++; s.c++; } });
  LS(SK(), s); return s;
}
const weakest = (s) => Object.entries(s.k || {}).filter(([, v]) => v[1] >= 3).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])[0];

/* ---------- الواجهة ---------- */
const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const skOf = (s) => String(s || "").trim().toLowerCase();
const shell = () => { css(); const b = openSheet(`<div class="tp"></div>`, "full"); return $(".tp", b); };

// اختيار ملزمة من اللي بالتلفون («دفتري»: ملازم المنصة وملفاتك)
export function open() { picker(shell()); }
async function picker(el) {
  const st = LS(SK());
  el.innerHTML = `<p class="zx-mk">🪤 <span>اصطاد الفخ</span></p>
    <h2 class="tp-h">نص من ملزمتك بيه كلمات متبدلة — صيدها قبل لا يخلص الوقت</h2>
    <p class="tp-sub">نفس فخاخ الامتحان: <span dir="ltr">usually ↔ always · increase ↔ decrease · hypo ↔ hyper</span> والأرقام</p>
    ${st && st.t ? `<p class="tp-stat">صدت ${st.c} من ${st.t} فخ لحد هسه${weakest(st) ? ` · أكثر فخ يوگعك: ${CAT[weakest(st)[0]][1]}` : ""}</p>` : ""}
    <div class="tp-docs"><div class="skel"></div></div>`;
  const R = await import("./reader.js");
  const L = (await R.localList().catch(() => [])).filter((d) => d && d.local && d.kind !== "notebook").slice(0, 14);
  const box = $(".tp-docs", el); if (!box || !el.isConnected) return;
  if (!L.length) {
    box.innerHTML = `<p class="tp-empty">ماكو ملزمة محفوظة بتلفونك بعد. افتح أي ملزمة بـ«دفتري» مرة وحدة وتنحفظ، وبعدها الفخ يشتغل عليها حتى بدون نت.</p><button class="btn primary" id="tp-lib">📚 افتح دفتري</button>`;
    $("#tp-lib", el).onclick = () => R.openLibrary(); return;
  }
  box.innerHTML = `<h3 class="sx-h">اختار ملزمة</h3>${L.map((d, i) => `<button class="tp-doc" data-i="${i}"><b dir="auto">${esc(d.title || "ملزمة")}</b>${d.sub || d.subj ? `<small dir="auto">${esc(d.sub || d.subj)}</small>` : ""}</button>`).join("")}`;
  $$("[data-i]", box).forEach((x) => (x.onclick = () => fromDoc(el, L[+x.dataset.i])));
}
async function fromDoc(el, d) {
  el.innerHTML = `<div class="tp-load"><div class="skel"></div><p class="tp-sub">أقرا الملزمة وأحضّر الفخاخ…</p></div>`;
  let r = null, err = "";
  try { r = await roundOf(d.key, Math.random); } catch (e) { err = String((e && e.message) || e); console.warn("trap", e); }
  if (!el.isConnected) return;
  if (!r) {
    el.innerHTML = `<p class="zx-mk">🪤 <span>اصطاد الفخ</span></p><p class="tp-empty">${err === "nolocal" ? "هالملزمة مو محفوظة بالتلفون — افتحها بـ«دفتري» مرة وحدة وارجع." : "ما لگيت بهالملزمة نص ينقرا بيه كلمات تنفع للفخ (يمكن مصوّرة سكانر). جرّب ملزمة ثانية."}</p><button class="btn" id="tp-back">→ ملزمة ثانية</button>`;
    $("#tp-back", el).onclick = () => picker(el); return;
  }
  game(el, r, { key: d.key, title: d.title || "ملزمة", sk: skOf(d.subj), again: () => fromDoc(el, d), back: () => picker(el) });
}
// جولة على نص جاهز
export function play({ text = "", lines = null, title = "", sk = "", key = "", seed = 0 } = {}) {
  const el = shell(), rnd = seed ? rng(seed) : Math.random;
  const pages = [{ n: 0, lines: (lines || String(text).split("\n")).map(clean).filter(okLine).flatMap(chunk) }];
  const go = () => { const r = makeRound(pages, rnd); if (!r) { el.innerHTML = `<p class="tp-empty">هالنص ما بيه كلمات تنفع للفخ.</p>`; return; } game(el, r, { key: key || "txt:" + title, title, sk: skOf(sk), again: go }); };
  go();
}

function game(el, R0, ctx) {
  const T = R0.traps, N = T.length, byG = new Map(T.map((t, i) => [t.g, i])), mk = new Set();
  const dur = R0.words <= 50 ? 60 : 90, t0 = Date.now(); let done = false, g = 0;
  const body = R0.lines.map((L) => `<p class="tp-l">${L.map((t) => {
    const gi = g++; if (!t.core) return esc(t.pre + t.post);
    const i = byG.get(gi); return `<span class="tp-k">${esc(t.pre)}<button type="button" class="tp-w" data-g="${gi}">${esc(i == null ? t.core : T[i].to)}</button>${esc(t.post)}</span>`;   // الكلمة ويا نقطتها ما تنفصل
  }).join(" ")}</p>`).join("");
  el.innerHTML = `<div class="tp-top"><p class="zx-mk">🪤 <span>اصطاد الفخ</span></p><b class="tp-t" id="tp-t">${fmt(dur)}</b></div>
    <p class="tp-src" dir="auto">${esc(ctx.title || "")}${R0.page ? ` · صفحة ${R0.page}` : ""}</p>
    <p class="tp-ask">بهالنص <b>${N}</b> ${N === 1 ? "كلمة متبدلة" : "كلمات متبدلة"} عن ملزمتك — دوس على كل كلمة تشك بيها</p>
    <div class="tp-txt" dir="ltr" data-noeli data-n="${N}">${body}</div>
    <div class="tp-bar"><span id="tp-mk">أشّرت 0 من ${N}</span><button class="btn primary" id="tp-go">اكشف</button></div>
    <p class="tp-note">⚠️ نص لعبة: بيه كلمات غلط بقصد — نص ملزمتك الحرفي يطلع بعد الكشف.</p>`;
  $$(".tp-w", el).forEach((x) => (x.onclick = () => {
    if (done) return; const gi = +x.dataset.g;
    if (mk.has(gi)) mk.delete(gi); else { if (mk.size >= N) return toast(`عندك ${N} بس — شيل وحدة أول`); mk.add(gi); }
    x.classList.toggle("on", mk.has(gi)); const m = $("#tp-mk", el); if (m) m.textContent = `أشّرت ${mk.size} من ${N}`;
  }));
  const tm = setInterval(() => {
    if (!el.isConnected || done) return clearInterval(tm);
    const left = dur - Math.floor((Date.now() - t0) / 1000), e = $("#tp-t", el);
    if (e) { e.textContent = fmt(Math.max(0, left)); e.classList.toggle("hot", left <= 10); }
    if (left <= 0) reveal(true);
  }, 500);
  $("#tp-go", el).onclick = () => reveal(false);

  async function reveal(late) {
    if (done) return; done = true; clearInterval(tm);
    const secs = Math.min(dur, Math.round((Date.now() - t0) / 1000)), got = T.map((t) => mk.has(t.g)), c = got.filter(Boolean).length;
    $$(".tp-w", el).forEach((x) => {
      const gi = +x.dataset.g, i = byG.get(gi); x.disabled = true; x.classList.remove("on");
      if (i != null) { x.classList.add(got[i] ? "ok" : "miss"); x.innerHTML = `<del>${esc(T[i].to)}</del><ins>${esc(T[i].from)}</ins>`; }
      else if (mk.has(gi)) x.classList.add("fa");
    });
    const s = stat(T, got), wk = weakest(s), miss = T.find((t, i) => !got[i]);
    let g2 = 0;
    const orig = R0.lines.map((L) => `<p>${L.map((t) => { const gi = g2++; return byG.has(gi) ? `${esc(t.pre)}<mark>${esc(t.core)}</mark>${esc(t.post)}` : esc(t.pre + t.core + t.post); }).join(" ")}</p>`).join("");
    const plain = R0.lines.map((L) => L.map((t) => t.pre + t.core + t.post).join(" ")).join("\n");
    const res = document.createElement("div"); res.className = "tp-res";
    res.innerHTML = `<div class="tp-score${c === N ? " all" : ""}"><b>${c === N ? "🎯 صدتها كلها!" : late ? "⏱️ خلص الوقت" : `صدت ${c} من ${N}`}</b><small>${c === N ? `بـ ${secs} ثانية` : c ? `${late ? `صدت ${c} من ${N} · ` : ""}${secs} ثانية — شوف الفايت تحت` : "ولا وحدة — شوف وين چانت تحت"}</small></div>
      <ol class="tp-ans">${T.map((t, i) => `<li class="${got[i] ? "ok" : "miss"}"><b>${CAT[t.cat][0]} ${CAT[t.cat][1]}${got[i] ? " ✓" : ""}</b><span>بملزمتك «<span dir="ltr">${esc(t.from)}</span>» مو «<span dir="ltr">${esc(t.to)}</span>»</span></li>`).join("")}</ol>
      ${miss ? `<p class="tp-tip">💡 ${TIP[miss.cat]}</p>` : ""}
      <h3 class="sx-h">نص ملزمتك الأصلي</h3>
      <div class="tp-orig" dir="ltr" data-eli data-eli-text="${esc(plain)}"${ctx.title ? ` data-eli-ctx="${esc(ctx.title)}"` : ""}>${orig}</div>
      ${s.r > 1 ? `<p class="tp-stat">صدت ${s.c} من ${s.t} فخ بكل جولاتك${wk && s.r >= 3 ? ` · أكثر فخ يوگعك: ${CAT[wk[0]][1]}` : ""}</p>` : ""}
      ${miss ? `<p class="tp-stat">الفايت انضاف لـ📕 دفتر أغلاطي — يرجعلك بوقته.</p>` : ""}
      <div class="row-actions"><button class="btn primary" id="tp-again">🔁 فخ ثاني</button>${miss ? `<button class="btn" id="tp-mb">📕 دفتر أغلاطي</button>` : ""}${ctx.back ? `<button class="btn ghost" id="tp-back">ملزمة ثانية</button>` : ""}</div>`;
    const bar = $(".tp-bar", el), note = $(".tp-note", el); if (note) note.remove(); if (bar) bar.replaceWith(res); else el.appendChild(res);
    $("#tp-again", res).onclick = () => ctx.again && ctx.again();
    { const b = $("#tp-mb", res); if (b) b.onclick = () => import("./mistakes.js").then((m) => m.open()); }
    { const b = $("#tp-back", res); if (b) b.onclick = () => ctx.back(); }
    try { res.scrollIntoView({ block: "start", behavior: "smooth" }); } catch {}
    // 📕 الفايت ← دفتر أغلاطي (سؤال: أي كلمة بملزمتك؟) · المصطاد ← مراجعة ناجحة
    const MB = await import("./mistakes.js").catch(() => null);
    if (MB) T.forEach((t, i) => {
      const line = R0.lines[t.li], id = "trap:" + MB.hid(`${ctx.key || ctx.title}|${t.from}|${line.map((x) => x.core).join(" ")}`);
      if (got[i]) return MB.right(id);
      const q = line.map((x, j) => (j === t.ti ? `${x.pre}____${x.post}` : x.pre + x.core + x.post)).join(" ");
      MB.add({ id, src: "trap", sk: ctx.sk || "", tag: ctx.title || "", q: `${q}\n🪤 أي كلمة بملزمتك مكان ____؟`, o: [t.from, t.to], ai: 0, x: `بملزمتك «${t.from}» — مو «${t.to}» · ${CAT[t.cat][1]}` });
    });
    if (secs >= 10) import("./zonecore.js").then((Z) => { Z.addTime(secs, ctx.sk || ""); Z.save && Z.save(); }).catch(() => {});
    try { dispatchEvent(new CustomEvent("mucom:trapdone", { detail: { c, n: N, secs } })); } catch {}
  }
}

/* ---------- الشكل (يمشي ويا ألوان كل الأشكال: فاتح، ليلي، NORVIXO، بابل) ---------- */
function css() {
  if (document.getElementById("tp-css")) return;
  const s = document.createElement("style"); s.id = "tp-css";
  s.textContent = `.tp{padding:2px 2px 22px}
.tp-top{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-inline-end:46px}.tp-top .zx-mk{margin:0}
.tp-t{font:700 1.05rem/1 ui-monospace,SFMono-Regular,Menlo,monospace;padding:7px 11px;border-radius:10px;background:var(--accent-soft);color:var(--ink);direction:ltr}
.tp-t.hot{background:var(--urgent-soft);color:var(--urgent)}
.tp-h{font-size:1.06rem;line-height:1.5;margin:6px 0 4px}.tp-sub,.tp-src{color:var(--muted);font-size:.82rem;margin:4px 0}
.tp-ask{margin:4px 0 10px;font-size:.93rem;line-height:1.6}
.tp-txt,.tp-orig{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px;font-size:1.03rem;line-height:2.1;text-align:left;overflow-wrap:anywhere;color:var(--ink)}
.tp-l,.tp-orig p{margin:0 0 4px}.tp-k{white-space:nowrap}
.tp-w{all:unset;cursor:pointer;padding:1px 2px;margin:0 -1px;border-radius:6px;-webkit-tap-highlight-color:transparent}
.tp-w:focus-visible{outline:2px solid var(--accent)}
.tp-w.on{background:var(--gold);color:#1d1600;box-shadow:0 0 0 2px var(--gold)}
.tp-w.ok{background:rgba(46,160,90,.22)}.tp-w.miss{background:var(--urgent-soft);color:var(--urgent)}
.tp-w.fa{text-decoration:line-through 2px;color:var(--muted)}
.tp-w del{font-size:.7em;opacity:.65;margin-inline-end:4px}.tp-w ins{text-decoration:none;font-weight:700}
.tp-bar{position:sticky;bottom:0;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 2px;background:var(--bg)}
.tp-bar .btn{min-height:46px;padding:0 24px}
.tp-note{font-size:.75rem;color:var(--muted);margin:4px 0 0;line-height:1.6}
.tp-score{margin:14px 0 8px;padding:12px 14px;border-radius:14px;background:var(--accent-soft);display:flex;flex-direction:column;gap:3px}
.tp-score.all{background:rgba(46,160,90,.18)}.tp-score b{font-size:1.12rem}.tp-score small{color:var(--muted)}
.tp-ans{margin:6px 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px}
.tp-ans li{display:flex;flex-direction:column;gap:3px;padding:9px 11px;border-radius:12px;border:1px solid var(--line);font-size:.9rem;line-height:1.6}
.tp-ans li.miss{border-color:var(--urgent)}.tp-ans li b{font-size:.78rem;color:var(--muted);font-weight:600}
.tp-orig mark{background:rgba(46,160,90,.22);color:inherit;border-radius:4px;padding:0 2px}
.tp-tip{font-size:.87rem;line-height:1.7;margin:8px 0}.tp-stat{font-size:.8rem;color:var(--muted);margin:8px 0}
.tp-doc{all:unset;display:flex;flex-direction:column;gap:3px;width:100%;box-sizing:border-box;padding:12px 14px;margin:6px 0;border:1px solid var(--line);border-radius:14px;background:var(--card);cursor:pointer}
.tp-doc small{color:var(--muted);font-size:.8rem}.tp-empty{margin:12px 0;line-height:1.7}.tp-load{padding:20px 0}`;
  document.head.appendChild(s);
}
