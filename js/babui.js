// 🏺 «بابِلِم» — إضافات واجهة بابل. كلها بالتلفون: صفر قراءات، وتشتغل بدون نت.
//   • ألواح الطين: اسم كل مكان بالأكدي/السومري (بطاقاته بمصادرها بـ babdata.js) — babshell يرسمها بشريط المكان.
//   • التحية الأكدية: صيغ حقيقية من رسائل بابل للملك (ORACC)، وحدة كل يوم.
//   • ختمك الأسطواني: يتولّد من حسابك برموز أختام بابل الحديثة الموثّقة (متعبّد، مسحاة مردوخ، قلم نابو، هلال ونجوم)، وطبعته تندحرج.
//   • زقّورة تقدّمك: كل مادة زقّورة من 7 طبقات (مثل إيتيمينانكي) تنبني ويا محاضراتك اللي خلصتها وأسئلتك اللي حليتها.
//   • خريطة العالم البابلية (BM 92687) بـ«الألواح»: مستطيل بابل = المدينة، الدواير = الأماكن، المثلثات الثمانية = الأدوات.
//   • أكيتو: أول 12 يوم من نيسانو (يختفي 2 الظهر من اليوم 12)، والموكب باليوم 8 و11 لحد 2 الظهر.
import { babDate, cune, sunset } from "./babcal.js";
import { CITY } from "./babdata.js";
import { dayEnd, getSubjects, peekLectures, getLecturesOf, getDone, currentStage, isStaff, targetsMe } from "./state.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = (seed) => { let x = seed >>> 0 || 7; return () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296); };
const dayN = (t = Date.now()) => Math.floor((t + 3 * 36e5) / 864e5);   // اليوم بتوقيت بغداد
const ls = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
const f1 = (n) => String(Math.round(n));
let UID = 0;

/* ---------- 🏷️ أسماء الأماكن بالأكدي (شريط المكان) ---------- */
// [الكلمة، مفتاح بطاقتها]
export const TERMS = {
  feed: ["nāgiru", "t_feed"], lectures: ["é-dub-ba-a", "t_lectures"], qbank: ["narû", "t_qbank"], study: ["é-temen-an-ki", "zig"],
  info: ["bītu", "t_info"], tickets: ["sūqu", "market"], admin: ["ekallu · é-gal", "t_admin"], me: ["kunukku", "seal"],
};

/* ---------- 👑 التحية: من رسائل بابل للملك (ORACC SAA 19 134، SAA 10 176) ---------- */
export const HELLO = [
  ["lū šulmu ana šarri bēlīya", "العافية للملك سيّدي!"],
  ["Nabû u Marduk ana šarri bēlīya likrubū", "نابو ومردوخ يباركون الملك سيّدي!"],
];
export const helloToday = (t = Date.now()) => HELLO[dayN(t) % HELLO.length];

/* ---------- 🔏 ختمك الأسطواني ---------- */
// رموز أختام بابل الحديثة (Met 86.11.35، Morgan/Porada، ISAW): متعبّد رافع إيديه گدّام منصّة عليها مسحاة مردوخ وقلم نابو،
// وبالسما هلال ونجمة ونجوم صغيرة (وأحياناً قرص مجنّح)، وبعضها بيه كتابة. الترتيب والتفاصيل تتولّد من رمز حسابك.
function sealUnit(uid, name) {
  const R = rng(hash(uid)), pick = (a) => a[Math.floor(R() * a.length)];
  const v = { cap: pick([0, 1, 2]), robe: pick([0, 1, 2]), arms: pick([0, 1]), altar: pick([0, 1]), disc: R() < 0.4, star: R() < 0.85, dots: 3 + Math.floor(R() * 4), moonX: pick([124, 136]) };
  let g = "";
  // 🧍 المتعبّد (يباوع يمين)
  g += `<path d="M27.5 63q1-7.5 8-8.5h7.5q6.5 1 7.6 8.5l3.9 60H24z"/><rect x="35.6" y="50" width="6.4" height="7" rx="2"/><path d="M23.5 121.5h30.5" stroke="currentColor" stroke-width="2.4"/>`;
  g += [`<path d="M47 63l4.4 56" stroke="currentColor" stroke-width="1.4" stroke-dasharray="2 2.2" fill="none"/>`, `<path d="M27.5 82h21.5M26.6 101h24" stroke="currentColor" stroke-width="1.6" fill="none"/>`, `<path d="M31 60l19 42" stroke="currentColor" stroke-width="1.6" fill="none"/>`][v.robe];
  g += `<ellipse cx="33" cy="46.5" rx="4" ry="6.6"/><ellipse cx="39.5" cy="42.5" rx="6.6" ry="7.6"/><path d="M41 46.5l8.6 4.2-6.6 6.4z"/>`;
  g += [`<path d="M31.6 41.2Q39.5 28.5 47.4 41.2z"/>`, `<path d="M32.4 40.5l.8-10.5q6.3-4.6 12.6 0l.8 10.5z"/>`, `<path d="M31.5 39.2h16" stroke="currentColor" stroke-width="3.2"/><circle cx="31.5" cy="44" r="3.4"/>`][v.cap];
  g += v.arms ? `<path d="M44 60.5l12-2 1.4-12.5M42.2 65.5l10.8 3.2" stroke="currentColor" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
    : `<path d="M44 60.5l12-2 1.4-12.5M42.4 65l12.4-.3 2.6-11.8" stroke="currentColor" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  // 🛐 المنصّة ورموز مردوخ ونابو
  g += v.altar ? `<rect x="83" y="95" width="40" height="6" rx="1"/><rect x="88" y="101" width="5.5" height="23"/><rect x="112.5" y="101" width="5.5" height="23"/><rect x="88" y="112" width="30" height="3"/>`
    : `<rect x="81" y="112" width="44" height="12" rx="1"/><rect x="85.5" y="104" width="35" height="8.5"/><rect x="83" y="98.5" width="40" height="6" rx="1"/>`;
  g += `<rect x="93" y="49" width="3.6" height="${v.altar ? 46 : 50}"/><path d="M88.2 53L94.8 33.5 101.4 53z"/>`;           // المسحاة (مردوخ)
  g += `<rect x="106.5" y="44" width="4.6" height="${v.altar ? 51 : 55}"/><path d="M104.8 46h8l-4 -7.5z"/>`;               // القلم (نابو)
  // ✨ السما
  g += `<path d="M${v.moonX - 9} 24A9 9 0 0 0 ${v.moonX + 9} 24A10.5 7.2 0 0 1 ${v.moonX - 9} 24z"/>`;
  if (v.star) { const cx = 66, cy = 22, pts = []; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832 - 1.5708, r = i % 2 ? 2.4 : 7.2; pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`); } g += `<polygon points="${pts.join(" ")}"/>`; }
  if (v.disc) g += `<circle cx="98" cy="19" r="3.6"/><path d="M85 19.5l9-4v8zM111 19.5l-9-4v8z"/>`;
  const D = [[54, 13], [80, 14], [112, 12], [146, 20], [70, 44], [122, 48], [60, 58], [140, 40]];
  for (let i = 0; i < v.dots; i++) { const [x, y] = D[(i * 3 + Math.floor(R() * 8)) % D.length]; g += `<circle cx="${x}" cy="${y}" r="1.7"/>`; }
  // 📜 لوحة الكتابة (اسمك)
  const w = String(name || "").trim().split(/\s+/).filter(Boolean).slice(0, 2);
  g += `<rect x="152" y="16" width="47" height="108" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M152 52h47M152 88h47" stroke="currentColor" stroke-width="1.6"/>`;
  const T = (s, y) => `<text x="175.5" y="${y}" text-anchor="middle" font-size="12.5" font-weight="700" font-family="inherit"${String(s).length > 5 ? ' textLength="40" lengthAdjust="spacingAndGlyphs"' : ""}>${esc(s)}</text>`;
  if (w[0]) g += T(w[0], 39); if (w[1]) g += T(w[1], 75); g += T("٥٠", 111);
  return g;
}
/** طبعة الختم على الطين (دورة ونص، مثل الطبعات الحقيقية) */
export function sealSVG(uid = "x", name = "") {
  const id = `sl${hash(uid) % 99991}x${++UID}`, U = 205, H = 140, W = 300;
  return `<svg viewBox="0 0 ${W} ${H}" class="seal-imp" role="img" aria-label="طبعة ختمك الأسطواني" fill="currentColor">
  <defs><linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D2AC80"/><stop offset=".55" stop-color="#C39A6B"/><stop offset="1" stop-color="#A8805A"/></linearGradient>
   <filter id="${id}n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="${hash(uid) % 97}"/><feColorMatrix values="0 0 0 0 .26 0 0 0 0 .17 0 0 0 0 .1 0 0 0 .5 -.12"/></filter>
   <clipPath id="${id}k"><rect x="0" y="8" width="${W}" height="${H - 16}"/></clipPath><g id="${id}u">${sealUnit(uid, name)}</g></defs>
  <rect width="${W}" height="${H}" rx="7" fill="url(#${id}c)"/><rect width="${W}" height="${H}" rx="7" filter="url(#${id}n)"/>
  <g clip-path="url(#${id}k)">${[-U + 95, 95].map((x) => `<use href="#${id}u" x="${x + 1.4}" y="1.6" color="#5E3F24" opacity=".6"/><use href="#${id}u" x="${x - 0.9}" y="-0.9" color="#F4DEBB" opacity=".75"/><use href="#${id}u" x="${x}" color="#C99F70"/>`).join("")}</g>
  <path d="M0 7.5H${W}M0 ${H - 7.5}H${W}" stroke="#6B4A2C" stroke-width="2.4" opacity=".45"/><path d="M0 5.6H${W}M0 ${H - 9.4}H${W}" stroke="#F4DEBB" stroke-width="1" opacity=".5"/></svg>`;
}
/** الختم نفسه (حجر عقيق أزرق) — زر المدينة */
export function sealIcon() {
  const id = `sc${++UID}`;
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#3E4F73"/><stop offset=".3" stop-color="#9FB4D3"/><stop offset=".55" stop-color="#C8D5EA"/><stop offset=".8" stop-color="#7A90B6"/><stop offset="1" stop-color="#3A4A6C"/></linearGradient></defs>
    <rect x="14.5" y="10" width="19" height="29" rx="2.2" fill="url(#${id})"/><ellipse cx="24" cy="39" rx="9.5" ry="2.6" fill="#33415E"/><ellipse cx="24" cy="10" rx="9.5" ry="2.8" fill="#D6E0F0"/><ellipse cx="24" cy="10" rx="1.9" ry=".8" fill="#26324A"/>
    <path d="M19 17.5v15M19 18.5l3 .2M26 19.5l1.6-3.2 1.6 3.2M27.6 19.5v12M30.4 18.6v12.9M18 32.6h4" stroke="#24304A" stroke-width="1.1" stroke-linecap="round" opacity=".55" fill="none"/></svg>`;
}
/** ورقة «ختمك»: الطبعة تندحرج، وقصّتها بمصادرها، وزر لحسابي */
export async function openSeal({ uid, name, onMe, play }) {
  const { openSheet, closeSheet } = await import("./ui.js"), c = CITY.seal;
  const b = openSheet(`<div class="bsl" dir="rtl">
    <div class="bsl-roll go"><div class="bsl-imp">${sealSVG(uid, name)}</div><i class="bsl-cyl" aria-hidden="true"><i></i></i></div>
    <h2>ختمك — <span dir="ltr">kunukku</span></h2><p class="bsl-s">${esc(c.s)}</p>
    <ul>${c.p.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
    <p class="bg-now"><b>وين هسه؟</b> ${esc(c.now)}</p>
    <div class="bsl-a"><button type="button" data-a="roll">🔁 ادحرجه مرة ثانية</button>${onMe ? `<button type="button" data-a="me">⚙️ حسابي وإعداداتك</button>` : ""}</div>
    <details class="bg-src"><summary>📚 المصادر</summary>${c.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join("")}</details></div>`, "bsl-sheet");
  play && play();
  b.addEventListener("click", (e) => {
    const a = e.target.closest("[data-a]"); if (!a) return;
    if (a.dataset.a === "roll") { const r = b.querySelector(".bsl-roll"); r.classList.remove("go"); void r.offsetWidth; r.classList.add("go"); play && play(); }
    else if (a.dataset.a === "me") { closeSheet(); setTimeout(() => onMe(), 60); }
  });
  return b;
}

/* ---------- 🏔️ زقّورة تقدّمك ---------- */
/** تقدّم كل مادة بالمرحلة الحالية: { subs: [{id, name, lt, ld, qt, qd, f}], all } — من التلفون بس */
export async function progress() {
  const st = currentStage(); let subs = [], done = new Set();
  try { subs = (await getSubjects()).filter((x) => x.stage === st); } catch {}
  try { done = new Set(Object.keys((await getDone()).m || {})); } catch {}
  const qp = ls("mucom50.qprog") || { q: {} };
  let idx = (ls("mucom50.qidx") || {}).d;
  if (!idx) idx = await import("./static.js").then((m) => m.staticQIndex()).catch(() => null);
  idx = idx && idx.subjects ? idx : { subjects: {} };
  const out = [];
  for (const s of subs) {
    let L = []; try { L = ((await peekLectures(s.id)) || (await getLecturesOf(s.id)) || []).filter((l) => l && (isStaff() || targetsMe(l.target || "all"))); } catch {}   // الكاش أو النسخة الثابتة أول (صفر قراءات)
    const lt = L.length, ld = L.filter((l) => done.has(l.id)).length;
    const bs = (idx.subjects[s.id] || {}).b || {}, qt = Object.values(bs).reduce((a, x) => a + (+x.n || 0), 0), bset = new Set(Object.keys(bs));
    let qd = 0; for (const x of Object.values(qp.q || {})) if (x && bset.has(x.b)) qd++;
    const fr = [lt ? ld / lt : null, qt ? Math.min(1, qd / qt) : null].filter((x) => x != null);
    out.push({ id: s.id, name: s.name || s.id, lt, ld, qt, qd: Math.min(qd, qt || qd), f: fr.length ? fr.reduce((a, x) => a + x, 0) / fr.length : 0 });
  }
  return { subs: out, all: out.length ? out.reduce((a, x) => a + x.f, 0) / out.length : 0 };
}
export const tiersOf = (f) => Math.floor(Math.max(0, Math.min(1, f)) * 7 + 1e-9);
/** زقّورة من 7 طبقات: المبنية لبن، اللي بعدها سقالة منقّطة، والجزء الماشي يتعبّى من جوّه لفوك */
export function zigSVG(f, label = "") {
  const k = Math.max(0, Math.min(1, f)) * 7, full = Math.floor(k + 1e-9), part = k - full;
  let g = "";
  for (let i = 0; i < 7; i++) {
    const w = 112 - i * 14.6, h = 11.6, x = (120 - w) / 2, y = 99 - (i + 1) * h, top = i === 6, cl = top ? "bzt" : "bzb";
    if (i < full) g += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h - 1.2}" rx=".8" class="${cl}"/><path d="M${(x + 2).toFixed(1)} ${(y + 5).toFixed(1)}h${(w - 4).toFixed(1)}" class="bzl"/>`;
    else {
      g += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h - 1.2}" rx=".8" class="bzs"/>`;
      if (i === full && part > 0.02) { const ph = (h - 1.2) * part; g += `<rect x="${x.toFixed(1)}" y="${(y + h - 1.2 - ph).toFixed(1)}" width="${w.toFixed(1)}" height="${ph.toFixed(1)}" class="${cl}"/>`; }
    }
  }
  if (full >= 2) g += `<path d="M55.5 98V${(99 - Math.min(full, 3) * 11.6 + 1).toFixed(1)}h9V98" class="bzst"/>`;   // الدرج الگدّامي
  return `<svg viewBox="0 0 120 100" class="bz-svg" role="img" aria-label="${esc(label || `${full} من 7 طبقات`)}"><path d="M2 99.4h116" class="bzg"/>${g}</svg>`;
}
/** ورقة «زقّورتك» */
export async function openProgress({ go } = {}) {
  const { openSheet, closeSheet } = await import("./ui.js");
  const b = openSheet(`<div class="bz" dir="rtl"><h2>زقّورتك 🏔️</h2><p class="bz-d">كل مادة زقّورة من 7 طبقات، مثل إيتيمينانكي (برج بابل): تنبني ويا المحاضرات اللي خلصتها والأسئلة اللي حليتها. كلها محسوبة بتلفونك.</p><div class="bz-body"><p class="muted small">⏳ نحسب…</p></div></div>`, "bz-sheet");
  const P = await progress(), el = b.querySelector(".bz-body"); if (!el) return;
  if (!P.subs.length) { el.innerHTML = `<p class="muted">ماكو مواد بعد لهالمرحلة.</p>`; return; }
  const t = tiersOf(P.all);
  el.innerHTML = `<div class="bz-all">${zigSVG(P.all, `زقّورتك: ${t} من 7`)}<div><b>${cune(t, `${t} من 7`)} <span>${t} من 7 طبقات</span></b><small>معدّل كل موادك (${f1(P.all * 100)}٪)</small></div></div>
    <div class="bz-g">${P.subs.map((s) => { const n = tiersOf(s.f); return `<button type="button" class="bz-s" data-subj="${esc(s.id)}">${zigSVG(s.f, `${s.name}: ${n} من 7`)}<b dir="auto">${esc(s.name)}</b>
      <small>${s.lt ? `📚 ${s.ld}/${s.lt} محاضرة` : "📚 ماكو محاضرات"}<br>${s.qt ? `🗿 ${s.qd}/${s.qt} سؤال` : "🗿 ماكو أسئلة"}</small><em>${cune(n, `${n} من 7`)}</em></button>`; }).join("")}</div>
    <p class="bz-n">الطبقة تنبني لمن تخلص محاضرات (✓ «خلصتها») وتحل أسئلة من البنك. الرقم المسماري = عدد الطبقات.</p>`;
  el.addEventListener("click", (e) => { const s = e.target.closest("[data-subj]"); if (!s) return; closeSheet(); go && setTimeout(() => go("lectures"), 60); });
}

/* ---------- 🗺️ خريطة العالم البابلية (BM 92687) — رأس «الألواح» ---------- */
const inner = (svg) => String(svg).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
/**
 * places: [{k, n, ic}] (ic = SVG كامل)، tools: [[k, icSvg, n]]. يرجّع SVG: data-go للأماكن والمدينة، data-tool للأدوات.
 */
export function worldMap(places, tools) {
  const cx = 190, cy = 184, R1 = 128, R0 = 108, id = `wm${++UID}`;
  const icon = (svg, x, y, s) => `<svg x="${(x - s / 2).toFixed(1)}" y="${(y - s / 2).toFixed(1)}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${inner(svg)}</svg>`;
  // المثلثات الثمانية (ناگو) برّه «النهر المرّ»
  const tri = tools.slice(0, 8).map(([k, ic, n], i) => {
    const a = ((i + 0.5) / 8) * 6.2832, s = Math.sin(a), c = -Math.cos(a), bx = (r, o) => [cx + s * r + c * o, cy + c * r - s * o];
    const p1 = bx(R1 - 1, -16), p2 = bx(R1 - 1, 16), tip = bx(R1 + 29, 0), ic0 = bx(R1 + 11, 0), lb = bx(R1 + 41, 0);
    return `<g class="wm-t" data-tool="${k}" role="button" tabindex="0" aria-label="${esc(n)}"><path d="M${p1[0].toFixed(1)} ${p1[1].toFixed(1)}L${tip[0].toFixed(1)} ${tip[1].toFixed(1)}L${p2[0].toFixed(1)} ${p2[1].toFixed(1)}z"/>${icon(ic, ic0[0], ic0[1], 13)}<text x="${lb[0].toFixed(1)}" y="${(lb[1] + 3.5).toFixed(1)}" text-anchor="middle">${esc(n)}</text></g>`;
  }).join("");
  // الأماكن: دواير مثل مدن الخريطة — عمودين يمين ويسار الفرات، واثنين تحت، والفرات (الموسيقى) على النهر نفسه
  const col = [[58, -40], [58, -2], [58, 36], [-58, -40], [-58, -2], [-58, 36]].map(([x, y]) => [cx + x, cy + y]), low = [[cx + 28, cy + 72], [cx - 28, cy + 72]];
  let ci = 0, li = 0;
  const circ = places.map((p) => {
    const at = p.k === "music" ? [cx, cy + 20] : ci < col.length ? col[ci++] : li < low.length ? low[li++] : null; if (!at) return "";
    const [x, y] = at;
    return `<g class="wm-p${p.k === "music" ? " riv" : ""}" data-go="${p.k}" role="button" tabindex="0" aria-label="${esc(p.n)}"><circle cx="${x}" cy="${y}" r="11.5"/>${icon(p.ic, x, y, 13.5)}<text x="${x}" y="${y + 22}" text-anchor="middle">${esc(p.n)}</text></g>`;
  }).join("");
  return `<svg viewBox="0 0 380 372" class="wm" role="group" aria-label="خريطة العالم البابلية — أماكن المنصة وأدواتها"><defs>
    <radialGradient id="${id}c" cx=".45" cy=".4" r=".75"><stop offset="0" stop-color="#D9B98F"/><stop offset=".7" stop-color="#C29D72"/><stop offset="1" stop-color="#A27C55"/></radialGradient>
    <filter id="${id}n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="11"/><feColorMatrix values="0 0 0 0 .25 0 0 0 0 .16 0 0 0 0 .09 0 0 0 .55 -.15"/></filter>
    <pattern id="${id}w" width="12" height="6" patternUnits="userSpaceOnUse"><path d="M0 4q3-3 6 0t6 0" fill="none" stroke="#6E4E31" stroke-width=".9" opacity=".55"/></pattern></defs>
   <rect x="2" y="2" width="376" height="368" rx="38" fill="url(#${id}c)"/><rect x="2" y="2" width="376" height="368" rx="38" filter="url(#${id}n)"/>
   <circle cx="${cx}" cy="${cy}" r="${R1}" class="wm-r"/><circle cx="${cx}" cy="${cy}" r="${(R1 + R0) / 2}" fill="none" stroke="url(#${id}w)" stroke-width="${R1 - R0 - 2}"/><circle cx="${cx}" cy="${cy}" r="${R0}" class="wm-r in"/>
   <text x="${cx}" y="${cy - R1 + 13}" text-anchor="middle" class="wm-l">النهر المرّ</text>
   <path d="M${cx - 5} ${cy - R0 + 1}V${cy + 95}M${cx + 5} ${cy - R0 + 1}V${cy + 95}" class="wm-e"/>
   <path d="M${cx - 22} ${cy + 96}q11 -5 22 0t22 0M${cx - 20} ${cy + 101}q10 -4 20 0t20 0" class="wm-e m"/><text x="${cx + 26}" y="${cy + 102}" class="wm-l s">المستنقع</text>
   <g class="wm-b" data-go="city" role="button" tabindex="0" aria-label="بابل — المدينة"><rect x="${cx - 34}" y="${cy - 78}" width="68" height="30" rx="2"/><text x="${cx}" y="${cy - 58}" text-anchor="middle">بابل</text></g>
   ${circ}${tri}</svg>`;
}

/* ---------- 🎉 أكيتو ---------- */
/** null خارج أيام أكيتو؛ وإلا { day (1–12)، fest: 0 | 1 (الموكب طالع لبرّه، اليوم 8) | 2 (راجع، اليوم 11) } */
export function akitu(t = Date.now()) {
  const b = babDate(t); if (b.m !== 0 || b.day < 1 || b.day > 12) return null;
  // اليوم البابلي يبدي من الغروب؛ نهاره = اليوم المدني اللي بعد الغروب. آخر يوم (12) يخلص 2 الظهر من نهاره.
  if (b.day === 12 && t >= dayEnd(b.night ? t + 864e5 : t)) return null;
  const h = new Date(t).getHours(), fest = (b.day === 8 || b.day === 11) && !b.night && h >= 6 && t < dayEnd(t) ? (b.day === 8 ? 1 : 2) : 0;
  return { day: b.day, fest };
}

/* ---------- 🌌 السما: إذا مو ليل، إمتى تطلع ---------- */
export function skyWhen(t = Date.now()) {
  const s = sunset(t), at = t < s ? s : sunset(t + 864e5);
  return { at, txt: new Date(at + 30 * 6e4).toLocaleTimeString("ar-IQ-u-nu-latn", { hour: "numeric", minute: "2-digit" }) };
}
