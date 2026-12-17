// 🎄 فعاليات الموسم (محادثة المنصة) — تنربط بصفحة الأعياد من xmas.js بسطر واحد: hook(card, P)، وسطر الباب بكارت الرئيسية: doorLine(P)
//  • 🎄 شجرة الدفعة: كل طالب مقبول يعلّق كرة وحدة ويا أمنيته (قواعد v6.4: xmas/tree + علامة by/{uid} بنفس الدفعة).
//    الشجرة وثيقة وحدة تنقرا مرة كل 30 دقيقة بالكثير، والكرات مكانها ثابت للكل (تسلسل R2 داخل الشجرة).
//  • 🎁 باب اليوم (1→24 كانون الأول): كل باب 3 أسئلة عامة (علوم، فضاء، ثقافة، ألغاز — مو من الملازم، طلب حسن)، نفسها لكل الدفعة، وسلسلة 🔥.
//    الأسئلة بـ qbank/_xmas (تنضاف مشفّرة عن طريق qimport، وتنقرا مرة وتبقى بالتلفون لحد ما يتغيّر config/public.xv).
//    كل كم باب ينفتح شكل كرة نادر (ندفة، هدية، كبسولة، نبض). الأبواب بالتلفون بس — صفر Firebase.
//  • 📤 صورة ستوري (1080×1920) للشجرة وكرتك، وللباب ونتيجتك — تتسوّى بالتلفون وتتشارك.
import { UNION, REMOVE, NOW } from "./data.js";
import { S, isStaff, audit, needMember, vcached, vcGet, vcSet, vcDrop, pv } from "./state.js";
import { $, $$, esc, toast, openSheet, ago, pl } from "./ui.js";

const LSK = "mucom50.xf";
const st = () => { try { return { doors: {}, ...(JSON.parse(localStorage.getItem(LSK) || "{}")) }; } catch { return { doors: {} }; } };
const save = (p) => { try { localStorage.setItem(LSK, JSON.stringify({ ...st(), ...p })); } catch {} };
const reduce = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
const snowOn = () => { try { return (JSON.parse(localStorage.getItem("mucom50.xmas") || "{}").snow) !== false; } catch { return true; } };

/* ---------- الكرات: 8 أشكال × 8 ألوان — نفس الرسم بالشاشة وبصورة الستوري ---------- */
export const COL = ["#D6B46C", "#C8374D", "#2FA37A", "#7FB8E6", "#E78FB3", "#CFD6DE", "#8B6FD1", "#C2773C"];
const CNAME = ["ذهبي", "أحمر", "زمردي", "ثلجي", "وردي", "فضي", "بنفسجي", "نحاسي"];
export const KIND = [
  { n: "كرة", need: 0 }, { n: "نجمة", need: 0 }, { n: "جرس", need: 0 }, { n: "قلب", need: 0 },
  { n: "ندفة ثلج", need: 3 }, { n: "هدية", need: 6 }, { n: "كبسولة", need: 10 }, { n: "نبض", need: 15 }
];
const star5 = (R, r) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r : R; return `${(q * Math.cos(a)).toFixed(2)},${(q * Math.sin(a)).toFixed(2)}`; }).join(" ");
// شكل بصندوق 20×20 حول (0,0)
function shape(k, col) {
  const hi = `<circle cx="-3.4" cy="-3.6" r="2.4" fill="#fff" opacity=".5"/>`;
  switch (k) {
    case 1: return `<polygon points="${star5(11, 4.8)}" fill="${col}" stroke="#fff" stroke-opacity=".35" stroke-width=".8"/>`;
    case 2: return `<path d="M0-10.5v2.5" stroke="#D6B46C" stroke-width="1.8"/><path d="M-7.5 5.5C-7.5-2-5.5-8 0-8s7.5 6 7.5 13.5L9.5 7.5h-19z" fill="${col}"/><circle cy="9.2" r="2" fill="#D6B46C"/><path d="M-4-4.5c1-1.6 2.2-2.2 3.4-2.4" stroke="#fff" stroke-opacity=".55" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
    case 3: return `<path d="M0 8.6C-9.6 1.6-10.6-4.2-7-7.3c2.6-2.1 5.4-1.3 7 1.3 1.6-2.6 4.4-3.4 7-1.3 3.6 3.1 2.6 8.9-7 15.9z" fill="${col}"/><circle cx="-4.2" cy="-3.6" r="1.8" fill="#fff" opacity=".5"/>`;
    case 4: return `<g stroke="${col}" stroke-width="2.1" stroke-linecap="round">${[0, 60, 120].map((a) => `<g transform="rotate(${a})"><path d="M0-10V10M-3-7.4 0-5 3-7.4M-3 7.4 0 5 3 7.4"/></g>`).join("")}</g><circle r="2" fill="#fff"/>`;
    case 5: return `<rect x="-8" y="-6" width="16" height="15" rx="2.2" fill="${col}"/><rect x="-1.4" y="-6" width="2.8" height="15" fill="#F4E2B0"/><rect x="-8" y="-1.2" width="16" height="2.6" fill="#F4E2B0"/><path d="M0-6C-3-11-8-9-5-6.2M0-6C3-11 8-9 5-6.2" fill="none" stroke="#F4E2B0" stroke-width="1.8" stroke-linecap="round"/>`;
    case 6: return `<g transform="rotate(-38)"><rect x="-11" y="-5" width="22" height="10" rx="5" fill="#F4EBD9"/><path d="M0-5h6a5 5 0 0 1 0 10H0z" fill="${col}"/><path d="M-6-2.6h4" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".8"/></g>`;
    case 7: return `<circle r="9.6" fill="${col}"/><path d="M-7.5 .6h3.2l1.6-4.8 2.6 9 2-6.2 1.2 2h4.4" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;
    default: return `<rect x="-2.6" y="-12.6" width="5.2" height="3.6" rx="1" fill="#D6B46C"/><circle r="9.6" fill="${col}"/>${hi}`;
  }
}
export const ornSvg = (k, c, size = 44) => `<svg viewBox="-13 -13 26 26" width="${size}" height="${size}" aria-hidden="true">${shape(k | 0, COL[c | 0] || COL[0])}</svg>`;

/* ---------- الشجرة: 3 طبقات، والكرات بأماكن ثابتة للكل ---------- */
const TW = 360, TH = 450, CX = 180;
const TIERS = [[46, 158, 74], [104, 280, 126], [200, 408, 170]]; // [القمة، القاعدة، نص العرض عند القاعدة]
const inTree = (x, y, m) => TIERS.some(([a, b, hw]) => y >= a + m * 2.2 && y <= b - m * 0.6 && Math.abs(x - CX) <= ((y - a) / (b - a)) * hw - m);
let SLOTS = [];
function slots(n) { // تسلسل R2: أول N نقطة منتشرة زين بكل الشجرة، ومكان كل كرة ما يتغير لما تكثر الكرات
  if (SLOTS.length >= n) return SLOTS;
  const g = 1.32471795724474602596, a1 = 1 / g, a2 = 1 / (g * g);
  for (let i = SLOTS.i || 0; SLOTS.length < n && i < 200000; i++) {
    const x = 10 + ((0.5 + a1 * i) % 1) * 340, y = 52 + ((0.5 + a2 * i) % 1) * 352;
    if (inTree(x, y, 6)) SLOTS.push([x, y]);
    SLOTS.i = i + 1;
  }
  return SLOTS;
}
const rOf = (n) => (n <= 24 ? 12 : n <= 70 ? 10 : n <= 160 ? 8.4 : n <= 320 ? 7 : n <= 600 ? 5.8 : 4.8);
function treeSvg(list, mine = -1, { anim = true, ids = true } = {}) {
  const n = list.length, P = slots(n), r = rOf(n);
  const tiers = TIERS.slice().reverse().map(([a, b, hw]) => `<path d="M${CX} ${a}L${CX + hw} ${b}Q${CX} ${b + 14} ${CX - hw} ${b}Z" fill="url(#xfT)" stroke="url(#xfG)" stroke-width="3" stroke-linejoin="round"/>`).join("");
  const garl = TIERS.map(([a, b, hw]) => { const y = a + (b - a) * 0.52, w = ((y - a) / (b - a)) * hw * 0.92; return `<path d="M${CX - w} ${y}Q${CX} ${y + (b - y) * 0.75} ${CX + w} ${y}" fill="none" stroke="#E9C46A" stroke-width="2.4" stroke-dasharray="0.1 7" stroke-linecap="round" opacity=".85"/>`; }).join("");
  const orns = list.map((e, i) => { const [x, y] = P[i] || [CX, 300]; const me = i === mine;
    return `<g class="xo${me ? " me" : ""}${anim && i % 7 === 3 ? " tw" : ""}"${ids ? ` data-i="${i}"` : ""} style="--d:${((i * 0.37) % 3).toFixed(2)}s" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${me ? `<circle class="xo-ring" r="${(r * 1.55).toFixed(1)}" fill="none" stroke="#F4E2B0" stroke-width="1.6"/>` : ""}<g transform="scale(${(r / 10).toFixed(3)})">${shape(e.k | 0, COL[e.c | 0] || COL[0])}</g></g>`; }).join("");
  return `<svg class="xf-tree" viewBox="0 0 ${TW} ${TH}" width="${TW}" height="${TH}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="شجرة الدفعة: ${n} كرة">
    <defs><linearGradient id="xfT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d6f55"/><stop offset="1" stop-color="#103727"/></linearGradient>
      <linearGradient id="xfG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4E2B0"/><stop offset=".55" stop-color="#D6B46C"/><stop offset="1" stop-color="#9C7633"/></linearGradient>
      <radialGradient id="xfS"><stop offset="0" stop-color="#F4E2B0" stop-opacity=".9"/><stop offset="1" stop-color="#F4E2B0" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="${CX}" cy="432" rx="150" ry="12" fill="#fff" opacity=".07"/>
    <rect x="${CX - 17}" y="404" width="34" height="28" rx="3" fill="url(#xfG)"/>
    ${tiers}${garl}${orns}
    <circle class="xf-glow" cx="${CX}" cy="38" r="34" fill="url(#xfS)"/>
    <polygon class="xf-star" points="${star5(22, 9.5)}" transform="translate(${CX} 40)" fill="url(#xfG)" stroke="#FFF6DA" stroke-width="1"/>
  </svg>`;
}

/* ---------- البيانات: وثيقة وحدة — تنحفظ بالتلفون (طلب حسن 15:36: «حفظ تلقائي لجهاز الطالب مو عالمنصة») ----------
   الشجرة لازم تكون عالمنصة (كل الدفعة تشوف الكرات)، بس نسختها تبقى بالتلفون:
   • بطاقة الرئيسية: من التلفون بس — صفر قراءات.
   • صفحة الشجرة: تبين فوراً من التلفون، وتنقرا من المنصة مرة وحدة بس إذا اللي بالتلفون أقدم من 10 دقايق.
   • بعد ما تعلّق (أو الكادر يشيل): النسخة اللي بالتلفون تتحدّث بمكانها — بدون قراءة ثانية.
   • إذا النت مقطوع: آخر نسخة بالتلفون (لحد أسبوع) — وما تنحفظ «شجرة فارغة» بالغلط. */
const FRESH = 10 * 6e4, KEEP = 7 * 864e5;
const norm = (d) => ({ o: (d && Array.isArray(d.o) ? d.o : []).filter((e) => e && typeof e === "object") });
const onPhone = () => vcGet("xmtree", 0, KEEP);   // اللي بالتلفون — بدون أي قراءة
const keepTree = (t) => vcSet("xmtree", 0, { o: t.o });
async function getTree(force = false) {
  const c = !force && vcGet("xmtree", 0, FRESH); if (c) return c;
  try { const t = norm(await S.api.get("xmas/tree")); keepTree(t); return t; } catch { return onPhone() || { o: [] }; }
}
const sig = (t) => `${t.o.length}:${t.o.reduce((m, e) => Math.max(m, +e.at || 0), 0)}`;
const myUid = () => (S.user && S.user.uid) || "";
const hungMe = () => { const H = st().hung; return !!(H && typeof H === "object" && H[myUid()]); };   // علّقت من هالتلفون (لكل حساب)
// 🎄 الكرة باسم الطالب الحقيقي بس (طلب حسن 15:19: «علمود ما تصير تجاوزات وإساءات») — أول اسمين من الاسم الرسمي، وإذا ماكو فمن اسمه بالحساب.
//    نفس حساب قواعد v6.5 حرفياً (nm2: trim ثم split بالفراغات) — السيرفر يرفض «مجهول» وأي اسم مو اسمه.
const realName = () => { const p = S.profile || {}; for (const v of [p.officialName, p.name]) { const w = String(v || "").trim().split(/ +/), n = w.length > 1 ? `${w[0]} ${w[1]}` : w[0]; if (n && n.length <= 40) return n; } return ""; };
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return +d; };

/* ---------- 🎁 الأبواب ---------- */
const doorsOpen = () => Object.keys(st().doors).length;
function doorInfo(d, now = new Date()) { // هل الباب d (1..24) ينفتح؟
  const y = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear(), at = new Date(y, 11, d);
  const days = Math.round((at - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  return { at, days, open: days <= 0, today: days === 0 };
}
function streak() { // أيام ورا بعض فتحت بيها باب يومه، لحد اليوم (أو أمس إذا باب اليوم بعده)
  const D = st().doors, now = new Date(); if (now.getMonth() !== 11) return 0;
  let d = Math.min(24, now.getDate()); if (!(D[d] && D[d].on)) d--;
  let n = 0; while (d >= 1 && D[d] && D[d].on) { n++; d--; }
  return n;
}
// الأسئلة: qbank/_xmas = {qs: [{id, d (رقم الباب), q, o, a, x, lecTitle (النوع)}]} — نفسها لكل الدفعة
const getXQ = async () => {
  const L = await vcached("xmq", pv("xv"), 30 * 864e5, () => S.api.get("qbank/_xmas").then((d) => (d && Array.isArray(d.qs) ? d.qs : [])));
  if (!L.length) vcDrop("xmq"); // فارغة (بعدها ما انضافت): لا تنحفظ
  return L;
};
async function doorQs(d) { const qs = (await getXQ()).filter((q) => q && q.d === d).slice(0, 3); return qs.length ? { qs } : null; }

/* ---------- 🔗 الربط بكارت الرئيسية وصفحة الأعياد (xmas.js) ---------- */
// سطر الباب بكارت الرئيسية: باب اليوم لحد 24/12، وبعده الأبواب — من التلفون (صفر قراءات)
export function doorLine(P) {
  if (!P) return "";
  if (P.k === "pre") { const d = Math.min(24, new Date().getDate()); return st().doors[d] ? `· باب ${d} ✓` : `· 🎁 باب ${d}`; }
  if (P.k === "day") return "· 🎁 بطاقات التهنئة انفتحت";
  const n = doorsOpen(); return P.k === "ny" && n < 24 ? `· 🎁 الأبواب ${n}/24` : "";
}
// 🔁 بعد باب أو كرة: سطر الرئيسية وأزرار صفحة الأعياد يتحدّثون (بدون قراءة)
function refresh() {
  dispatchEvent(new Event("season"));
  const card = document.querySelector("#xm-page"); if (!card || !card._P) return;
  card.querySelectorAll(".xf-row").forEach((r) => r.remove()); hook(card, card._P);
}
export function hook(card, P) {
  if (!card || card.querySelector(".xf-row") || !P || !["pre", "day", "ny", "nyd"].includes(P.k)) return;
  card.classList.add("xf"); card._P = P;
  const dToday = new Date().getMonth() === 11 ? Math.min(24, new Date().getDate()) : 24, opened = st().doors[dToday];
  card.insertAdjacentHTML("beforeend", `<div class="xf-row">
      <button class="xf-b" id="xf-tree"><i>🎄</i><span><b>شجرة الدفعة</b><small id="xf-tn">علّق كرتك ويا أمنيتك</small></span></button>
      <button class="xf-b" id="xf-door"><i>🎁</i><span><b>${P.k === "pre" ? `باب ${dToday}` : "أبواب الأعياد"}</b><small>${P.k !== "pre" ? `${doorsOpen()}/24 · كمّل اللي فاتك` : opened ? `انفتح ✓ ${opened.ok}/${opened.n}${streak() > 1 ? ` · 🔥 ${streak()}` : ""}` : `3 أسئلة · ${streak() ? `🔥 ${streak()}` : "ابدي السلسلة"}`}</small></span>${P.k === "pre" && !opened ? `<em class="xf-dot"></em>` : ""}</button>
          <button class="xf-b wide" id="xf-games"><i>🎮</i><span><b>ألعاب الكريسماس</b><small>كدّس الهدايا · لقّف الهدايا · طابق الزينة</small></span><em class="xf-new">جديد</em></button>
    </div>`);
  $("#xf-tree", card).onclick = () => openTree();
  $("#xf-door", card).onclick = () => openDoors();
  $("#xf-games", card).onclick = () => import("./xmasgames.js").then((m) => m.openGames());
  // 🎅 Secret Santa (وقت الفعالية، والكادر دايماً)، وبعده 🎆 ألعاب رأس السنة (تاخذ السطر كله)
  import("./santa.js").then((m) => m.xmTile(card)).catch(() => {}).then(() => import("./fireworks.js")).then(async (fw) => {
    await fw.xmTile(card).catch(() => {});
    const t = card.querySelector("#xf-fw"); if (t) t.classList.add("wide");
  }).catch(() => {});
  // عدد الكرات: من نسخة التلفون بس (صفر قراءات عالمنصة) — تتحدّث كلما الطالب يفتح الشجرة
  const show = (t) => { const el = $("#xf-tn", card); if (!el) return; const n = t.o.length, mine = hungMe() || t.o.some((e) => e.u === myUid()), td = t.o.filter((e) => e.at >= today0()).length;
    el.textContent = mine ? `كرتك معلّقة ✨${n ? ` · ${pl(n, "كرة")}` : ""}` : n ? `${pl(n, "كرة")}${td ? ` · +${td} اليوم` : ""} — علّق كرتك` : "علّق كرتك ويا أمنيتك"; };
  if (!S.guest) { const t = onPhone(); if (t || hungMe()) show(t || { o: [] }); }
}

/* ---------- 🎄 صفحة الشجرة ---------- */
export async function openTree() {
  if (needMember()) return;
  const b = openSheet(`<div class="xf-page xf-tp">
      <canvas class="xf-snow" aria-hidden="true"></canvas>
      <header class="xf-h"><small dir="ltr">MUCOM 50 · CHRISTMAS TREE</small><h2>شجرة الدفعة</h2><p id="xf-sub">كل طالب يعلّق كرة وحدة ويا أمنيته للدفعة 🤍</p></header>
      <div class="xf-stage" id="xf-stage"><div class="xf-load">🎄</div></div>
      <div class="xf-bar" id="xf-bar"></div>
    </div>`, "full xf-sheet");
  snow($(".xf-snow", b));
  let tree = onPhone() || null;   // من التلفون فوراً
  if (!tree) tree = await getTree().catch(() => ({ o: [] }));   // أول مرة بس: قراءة وحدة
  // 🎄 الشجرة 3D (طلب حسن 22:07) — إذا ما اشتغلت لأي سبب، الشجرة المسطحة مثل قبل
  const T3 = await import("./xmas3d.js").catch(() => null);
  let ctl = null;
  // اللوحة تشتغل على الشجرة الحالية دائماً (حتى لو انقرت نسخة أجدد بالخلفية وهي مفتوحة)
  const live = { get o() { return tree.o; }, set o(v) { tree = { o: v }; } };
  const draw = (fresh = -1) => {
    const L = tree.o, mine = L.findIndex((e) => e.u === myUid()), td = L.filter((e) => e.at >= today0()).length;
    if (T3) {
      if (!ctl) {
        $("#xf-stage", b).innerHTML = `<div class="xf-bub" id="xf-bub" hidden></div>`;
        const inBub = (x, y) => { const bub = $("#xf-bub", b); if (!bub || bub.hidden) return false; const r = bub.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
        try { ctl = T3.mountTree3D($("#xf-stage", b), { list: L, mine, svgFn: ornSvg, onPick: (i, x, y) => showBub(i, false, x, y), onBlank: hideBub, skip: inBub }); $("#xf-stage", b).classList.add("t3"); }
        catch (e) { console.error(e); ctl = null; }
      }
      if (ctl) { hideBub(); ctl.set(L, mine, fresh); }
    }
    if (!ctl) {
      $("#xf-stage", b).innerHTML = treeSvg(L, mine) + `<div class="xf-bub" id="xf-bub" hidden></div>`;
      if (fresh >= 0) { const g = $(`.xo[data-i="${fresh}"]`, b); if (g) g.classList.add("drop"); }
    }
    $("#xf-sub", b).innerHTML = L.length ? `<b>${pl(L.length, "كرة")}</b> من الدفعة${td ? ` · <b>+${td}</b> اليوم` : ""} — ${ctl ? "اسحب حتى تلف الشجرة، واضغط على أي كرة" : "اضغط على أي كرة وشوف أمنيتها"}` : "الشجرة تنتظر أول كرة — كون انت 🤍";
    $("#xf-bar", b).innerHTML = mine < 0
      ? `<button class="xf-go" id="xf-hang">🎄 علّق كرتك</button><button class="xf-sec" id="xf-doors">🎁 الأبواب <small>${doorsOpen()}/24</small></button>`
      : `<button class="xf-go" id="xf-share">📤 شارك الشجرة وكرتك</button><button class="xf-sec" id="xf-find">✨ وين كرتي</button><button class="xf-sec" id="xf-doors">🎁 <small>${doorsOpen()}/24</small></button>`;
    const h = $("#xf-hang", b); if (h) h.onclick = () => hangPanel(b, live, (i) => draw(i));
    const s = $("#xf-share", b); if (s) s.onclick = () => shareStory({ kind: "tree", tree, mine });
    const f = $("#xf-find", b); if (f) f.onclick = () => (ctl ? ctl.focus(mine, (x, y) => showBub(mine, false, x, y)) : showBub(mine, true));
    $("#xf-doors", b).onclick = () => openDoors();
  };
  const hideBub = () => { const bub = $("#xf-bub", b); if (bub) bub.hidden = true; $$(".xo.sel", b).forEach((x) => x.classList.remove("sel")); ctl && ctl.release(); };
  // الفقاعة فوك الكرة: بالـ 3D المكان يجي من الشجرة نفسها (px, py)، وبالمسطحة من عنصر الكرة
  const showBub = (i, focus = false, px = null, py = null) => {
    const e = tree.o[i], g = ctl ? null : $(`.xo[data-i="${i}"]`, b), bub = $("#xf-bub", b), stage = $("#xf-stage", b); if (!e || (!ctl && !g) || !bub) return;
    let x = px, y = py;
    if (g) { $$(".xo.sel", b).forEach((z) => z.classList.remove("sel")); g.classList.add("sel"); const R = g.getBoundingClientRect(), S0 = stage.getBoundingClientRect(); x = R.left + R.width / 2 - S0.left; y = R.top - S0.top; }
    else y = py - ((ctl.at(i) || {}).r || 8) - 2;
    const S0 = stage.getBoundingClientRect();
    const me = e.u === myUid();
    bub.innerHTML = `<p dir="auto">${e.w ? esc(e.w) : "🎄"}</p><small>${me ? "كرتك ✨" : e.n ? `— ${esc(e.n)}` : "— مجهول"} · ${KIND[e.k] ? KIND[e.k].n : ""} ${CNAME[e.c] || ""}${e.at ? ` · ${ago(e.at)}` : ""}</small>${isStaff() && !me ? `<button class="xf-rm" id="xf-rm">🗑 شيلها</button>` : ""}`;
    bub.hidden = false; bub.style.left = `${Math.max(8, Math.min(S0.width - 8, x))}px`; bub.style.top = `${y}px`;
    bub.classList.toggle("down", y < 90);
    const rm = $("#xf-rm", bub); if (rm) rm.onclick = () => removeOrn(e, b, () => { tree = { o: tree.o.filter((x) => x !== e) }; keepTree(tree); draw(); });
    if (focus && g) g.scrollIntoView && g.scrollIntoView({ block: "center", behavior: "smooth" });
  };
  $("#xf-stage", b).onclick = (ev) => { if (ctl) return; const g = ev.target.closest && ev.target.closest(".xo"); const bub = $("#xf-bub", b); if (g) return showBub(+g.dataset.i); if (bub && !ev.target.closest(".xf-bub")) hideBub(); };
  draw();
  // 🔄 اللي بالتلفون أقدم من 10 دقايق؟ قراءة وحدة بالخلفية، وإذا تغيّر شي ترسم من جديد
  if (!vcGet("xmtree", 0, FRESH)) getTree(true).then((t) => { if (!document.body.contains(b) || sig(t) === sig(tree)) return; tree = t; draw(); }).catch(() => {});
}

function hangPanel(b, tree, done) {
  const unlocked = doorsOpen();
  // 💾 مسودتك (الشكل واللون والأمنية) تنحفظ بالتلفون أول بأول — تسد اللوحة وترجع تلكاها
  const dr = ((st().draft || {})[myUid()]) || {};
  let k = KIND[dr.k] && unlocked >= KIND[dr.k].need ? +dr.k : 0, c = COL[dr.c] ? +dr.c : 0; const who = realName();
  const box = document.createElement("div"); box.className = "xf-hang"; box.setAttribute("role", "dialog");
  box.innerHTML = `<div class="xf-hang-in">
      <button class="xf-x" aria-label="إغلاق">✕</button>
      <div class="xf-pv" id="xf-pv">${ornSvg(k, c, 92)}</div>
      <p class="xf-l">الشكل</p><div class="xf-ks">${KIND.map((x, i) => `<button class="xf-k ${i === k ? "on" : ""} ${unlocked < x.need ? "lock" : ""}" data-k="${i}" aria-label="${x.n}">${ornSvg(i, c, 34)}${unlocked < x.need ? `<em>🔒 ${x.need}</em>` : ""}</button>`).join("")}</div>
      <p class="xf-hint">${unlocked < 15 ? `🔓 الأشكال النادرة تنفتح ويا 🎁 الأبواب (فتحت ${unlocked}) — والكرة تتعلّق مرة وحدة، فاختار على راحتك` : "✨ فتحت كل الأشكال النادرة!"}</p>
      <p class="xf-l">اللون</p><div class="xf-cs">${COL.map((x, i) => `<button class="xf-c ${i === c ? "on" : ""}" data-c="${i}" style="--c:${x}" aria-label="${CNAME[i]}"></button>`).join("")}</div>
      <label class="xf-w"><textarea id="xf-wish" maxlength="90" rows="2" dir="auto" placeholder="أمنيتك للدفعة بـ2027… (اختياري)">${esc(String(dr.w || "").slice(0, 90))}</textarea><small id="xf-wn">${String(dr.w || "").slice(0, 90).length}/90</small></label>
      ${who ? `<p class="xf-who">🎄 تتعلّق باسمك: <b dir="auto">${esc(who)}</b></p>` : `<p class="xf-who no">اسمك مو موجود بحسابك — راجع الممثلية حتى تكدر تعلّق</p>`}
      <button class="xf-go" id="xf-do" ${who ? "" : "disabled"}>علّق على الشجرة 🎄</button>
      <p class="xf-note">الكرة باسمك الحقيقي، والأمنية يشوفها كل طلاب الدفعة · الكادر يشيل أي شي مو مناسب</p>
    </div>`;
  $(".xf-tp", b).appendChild(box); requestAnimationFrame(() => box.classList.add("on"));
  const pv = () => ($("#xf-pv", box).innerHTML = ornSvg(k, c, 92));
  const draft = (v) => { const D0 = { ...(st().draft || {}) }; if (v) D0[myUid()] = v; else delete D0[myUid()]; save({ draft: D0 }); };
  const keepDraft = () => draft({ k, c, w: $("#xf-wish", box).value.slice(0, 90) });
  const close = () => { box.classList.remove("on"); setTimeout(() => box.remove(), 260); };
  $(".xf-x", box).onclick = close;
  box.onclick = (e) => { if (e.target === box) close(); };
  $$("[data-k]", box).forEach((x) => (x.onclick = () => {
    const i = +x.dataset.k; if (unlocked < KIND[i].need) return toast(`🔒 «${KIND[i].n}» تنفتح لما تفتح ${KIND[i].need} أبواب 🎁 (فتحت ${unlocked})`);
    k = i; $$("[data-k]", box).forEach((y) => y.classList.toggle("on", y === x)); pv(); keepDraft();
  }));
  $$("[data-c]", box).forEach((x) => (x.onclick = () => { c = +x.dataset.c; $$("[data-c]", box).forEach((y) => y.classList.toggle("on", y === x)); $$("[data-k]", box).forEach((y) => { y.querySelector("svg").outerHTML = ornSvg(+y.dataset.k, c, 34); }); pv(); keepDraft(); }));
  const wi = $("#xf-wish", box); wi.oninput = () => { $("#xf-wn", box).textContent = `${wi.value.length}/90`; keepDraft(); };
  $("#xf-do", box).onclick = async () => {
    const btn = $("#xf-do", box); if (btn.disabled || !who) return; btn.disabled = true; btn.textContent = "يتعلّق…";
    const e = { u: myUid(), n: who, w: wi.value.trim().slice(0, 90), k, c, at: Date.now() };
    try {
      await S.api.batch([{ op: "set", path: "xmas/tree", data: { o: UNION(e) }, merge: true }, { op: "set", path: `xmas/tree/by/${myUid()}`, data: { at: NOW } }]);
      tree.o.push(e); keepTree(tree); draft(null);   // نسخة التلفون تتحدّث بمكانها (بدون قراءة)، والمسودة تنمسح
      { const H = st().hung; save({ hung: { ...(H && typeof H === "object" ? H : {}), [myUid()]: e.at } }); }
      close(); done(tree.o.length - 1); burst($(".xf-tp", b)); refresh();
      toast("🎄 تعلّقت كرتك! شاركها ويا أصحابك");
    } catch (err) {
      console.error(err);
      const t = await getTree(true).catch(() => null);
      if (t && t.o.some((x) => x.u === myUid())) { tree.o = t.o; close(); done(); return toast("كرتك معلّقة من قبل ✨"); }
      toast(/permission|denied/i.test(String(err && (err.code || err.message))) ? "ما انقبلت — تأكد إن وقت التلفون مضبوط، وإن اسمك بحسابك هو اسمك الحقيقي" : "تعذر — جرّب مرة ثانية", "err");
      btn.disabled = false; btn.textContent = "علّق على الشجرة 🎄";
    }
  };
}
async function removeOrn(e, b, done) {
  if (!isStaff()) return;
  try {
    await S.api.batch([{ op: "update", path: "xmas/tree", data: { o: REMOVE(e) } }, { op: "delete", path: `xmas/tree/by/${e.u}` }]);
    audit("xmas_remove", e.u, String(e.w || "").slice(0, 120)); toast("انشالت — يگدر يعلّق من جديد"); done();
  } catch (err) { console.error(err); toast("تعذر", "err"); }
}

/* ---------- 🎁 صفحة الأبواب ---------- */
export function openDoors() {
  const b = openSheet(`<div class="xf-page xf-dp"><canvas class="xf-snow" aria-hidden="true"></canvas>
      <header class="xf-h"><small dir="ltr">MUCOM 50 · ADVENT</small><h2>أبواب الأعياد</h2><p>كل يوم باب: 3 أسئلة عامة — علوم، فضاء، ثقافة، وألغاز — <b>نفسها لكل الدفعة</b>. اسألوا بعض: «حليت باب اليوم؟» 😏</p></header>
      <div class="xf-stats" id="xf-st"></div>
      <div class="xf-doors" id="xf-ds"></div>
      <div class="xf-unl" id="xf-un"></div>
      <div class="xf-bar"><button class="xf-sec wide" id="xf-totree">🎄 شجرة الدفعة</button></div>
    </div>`, "full xf-sheet");
  snow($(".xf-snow", b));
  const draw = () => {
    const D = st().doors, sk = streak(), n = Object.keys(D).length;
    $("#xf-st", b).innerHTML = `<span><b>🔥 ${sk}</b><small>سلسلة</small></span><span><b>${n}/24</b><small>انفتحت</small></span><span><b>${Object.values(D).reduce((s, x) => s + (x.ok || 0), 0)}</b><small>جواب صح</small></span>`;
    $("#xf-ds", b).innerHTML = Array.from({ length: 24 }, (_, i) => {
      const d = i + 1, I = doorInfo(d), r = D[d];
      return `<button class="xf-d ${r ? "done" : I.today ? "today" : I.open ? "late" : "lock"}" data-d="${d}" style="--i:${i}"><b>${d}</b>${r ? `<small>${r.ok}/${r.n}${r.on ? "" : " ·"}</small>` : I.today ? `<small>اليوم</small>` : I.open ? `<small>فاتك</small>` : `<small>🔒</small>`}</button>`;
    }).join("");
    $("#xf-un", b).innerHTML = `<p>🔓 كرات نادرة للشجرة</p><div>${KIND.filter((x) => x.need).map((x) => `<span class="${n >= x.need ? "ok" : ""}">${ornSvg(KIND.indexOf(x), 0, 26)}<small>${n >= x.need ? "انفتحت" : `${x.need} أبواب`}</small></span>`).join("")}</div>`;
    $$("[data-d]", b).forEach((x) => (x.onclick = () => openDoor(+x.dataset.d, x, draw)));
  };
  $("#xf-totree", b).onclick = () => openTree();
  draw();
  const t = $(".xf-d.today", b); if (t) setTimeout(() => t.scrollIntoView({ block: "center", behavior: "smooth" }), 250);
}
async function openDoor(d, el, redraw) {
  const I = doorInfo(d), r = st().doors[d];
  if (!I.open) return toast(`🔒 الباب ${d} ينفتح بعد ${pl(I.days, "يوم")}`);
  if (needMember()) return;
  if (el) { el.classList.add("opening"); await new Promise((res) => setTimeout(res, reduce() ? 0 : 520)); }
  let Q = null;
  try { Q = await doorQs(d); } catch (e) { console.error(e); }
  if (el) el.classList.remove("opening");
  if (!Q) return toast("🎁 أسئلة الأبواب تتجهز — جرّب بعد شوية", "err");
  const { quiz } = await import("./qbank.js");
  quiz(Q.qs, { title: `🎁 باب ${d}`, practice: true, track: false, onDone: ({ ok, n }) => { // track:false — أسئلة عامة، ما تدخل تقدّم الدراسة ولا دفتر الأغلاط
    const first = !r, on = I.today, D = st().doors;
    if (first || ok > (D[d].ok || 0)) { D[d] = { ok, n, at: Date.now(), on: (D[d] && D[d].on) || on }; save({ doors: D }); refresh(); }
    const total = Object.keys(st().doors).length, unlockedNow = first ? KIND.find((x) => x.need === total) : null, sk = streak();
    setTimeout(() => { // فوق شاشة النتيجة مال الاختبار
      const end = document.querySelector(".qz-end"); if (!end) return;
      end.insertAdjacentHTML("afterbegin", `<div class="xf-won"><div class="xf-gift">🎁</div><b>${first ? `فتحت الباب ${d}!` : `الباب ${d} — مرة ثانية`}</b>
        <small>${on && sk ? `🔥 سلسلة ${pl(sk, "يوم")}` : first ? "انحسب بأبوابك (السلسلة بس لباب يومه)" : ""}${unlockedNow ? ` · 🔓 انفتحت «${unlockedNow.n}» للشجرة!` : ""}</small>
        <div class="xf-wa"><button class="btn sm" id="xf-sh">📤 شارك نتيجتك</button><button class="btn sm" id="xf-bk">🎁 الأبواب</button></div></div>`);
      burst(end);
      $("#xf-sh", end).onclick = () => shareStory({ kind: "door", d, ok, n, sk: on ? sk : 0 });
      $("#xf-bk", end).onclick = () => openDoors();
    }, 30);
    redraw && redraw();
  } });
}

/* ---------- ✨ زينة: ثلج خفيف + نثار ---------- */
function snow(cv, { n = 34, secs = 30 } = {}) {
  if (!cv || reduce() || !snowOn()) return;
  const g = cv.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1); let W = 0, H = 0, raf = 0;
  const fit = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
  fit(); const F = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 0.8 + Math.random() * 2.2, v: 0.3 + Math.random() * 0.9, s: Math.random() * 6 }));
  const t0 = performance.now();
  const tick = (t) => {
    if (!cv.isConnected) return; const k = Math.max(0, 1 - Math.max(0, (t - t0) / 1000 - secs + 4) / 4); g.clearRect(0, 0, W, H);
    if (k <= 0) return; g.fillStyle = "#fff";
    F.forEach((f) => { f.y += f.v; f.x += Math.sin((t / 900) + f.s) * 0.3; if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; } g.globalAlpha = 0.55 * k; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.2832); g.fill(); });
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  document.addEventListener("visibilitychange", () => { if (document.hidden) cancelAnimationFrame(raf); }, { once: true });
}
function burst(host) {
  if (!host || reduce()) return;
  const cv = document.createElement("canvas"); cv.className = "xf-confetti"; host.appendChild(cv);
  const g = cv.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth || host.clientWidth, H = cv.clientHeight || host.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const P = Array.from({ length: 90 }, () => ({ x: W / 2, y: H * 0.35, vx: (Math.random() - 0.5) * 9, vy: -4 - Math.random() * 7, r: 3 + Math.random() * 4, c: COL[(Math.random() * 8) | 0], a: Math.random() * 6, s: Math.random() < 0.5 }));
  const t0 = performance.now();
  const tick = (t) => {
    const e = (t - t0) / 1000; g.clearRect(0, 0, W, H);
    if (e > 2.6 || !cv.isConnected) return cv.remove();
    P.forEach((p) => { p.vy += 0.22; p.x += p.vx; p.y += p.vy; p.a += 0.15; g.globalAlpha = Math.max(0, 1 - e / 2.6); g.fillStyle = p.c; g.save(); g.translate(p.x, p.y); g.rotate(p.a); p.s ? g.fillRect(-p.r, -p.r / 2, p.r * 2, p.r) : (g.beginPath(), g.arc(0, 0, p.r / 1.4, 0, 6.2832), g.fill()); g.restore(); });
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ---------- 📤 صورة ستوري 1080×1920: تتسوّى بالتلفون وتتشارك ---------- */
const AR = "'IBM Plex Sans Arabic', 'Segoe UI', Tahoma, sans-serif", LAT = "Cinzel, Georgia, 'Times New Roman', serif";
const gold = (c, y0, y1) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, "#F4E2B0"); g.addColorStop(0.55, "#D6B46C"); g.addColorStop(1, "#9C7633"); return g; };
function fit(c, t, x, y, maxW, size, font) { let s = size; c.font = font(s); while (s > 12 && c.measureText(t).width > maxW) { s -= 2; c.font = font(s); } c.fillText(t, x, y); }
const svgImg = (svg) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); });
export async function storyCanvas(o) {
  const W = 1080, H = 1920, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d");
  if (document.fonts && document.fonts.load) await Promise.race([Promise.all(["700 100px Cinzel", "700 70px 'IBM Plex Sans Arabic'", "500 40px 'IBM Plex Sans Arabic'"].map((f) => document.fonts.load(f).catch(() => {}))), new Promise((r) => setTimeout(r, 1500))]);
  let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#143a2c"); g.addColorStop(0.6, "#0b231b"); g.addColorStop(1, "#06130f"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const rg = c.createRadialGradient(540, 760, 40, 540, 760, 760); rg.addColorStop(0, "rgba(214,180,108,.28)"); rg.addColorStop(1, "rgba(214,180,108,0)"); c.fillStyle = rg; c.fillRect(0, 0, W, H);
  let seed = 9; const R = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 140; i++) { c.globalAlpha = 0.15 + R() * 0.55; c.fillStyle = "#fff"; c.beginPath(); c.arc(R() * W, R() * H, 1.4 + R() * 4.6, 0, 6.2832); c.fill(); }
  c.globalAlpha = 1; c.strokeStyle = "rgba(214,180,108,.6)"; c.lineWidth = 3; c.beginPath(); c.roundRect ? c.roundRect(44, 44, W - 88, H - 88, 38) : c.rect(44, 44, W - 88, H - 88); c.stroke();
  c.textAlign = "center"; c.direction = "ltr"; c.fillStyle = "rgba(214,180,108,.92)"; fit(c, o.kind === "tree" ? "MUCOM 50 · CHRISTMAS TREE" : o.kind === "game" ? "MUCOM 50 · CHRISTMAS GAMES" : "MUCOM 50 · ADVENT", 540, 170, 900, 34, (z) => `600 ${z}px ${LAT}`);
  if (o.kind === "game") {
    c.save(); c.translate(540, 640); c.shadowColor = "rgba(244,226,176,.6)"; c.shadowBlur = 70; c.font = `260px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; c.textBaseline = "middle"; c.fillText(o.e, 0, 0); c.restore(); c.textBaseline = "alphabetic";
    c.direction = "rtl"; c.fillStyle = "#F4EBD9"; fit(c, o.t, 540, 960, 880, 80, (z) => `700 ${z}px ${AR}`);
    c.direction = "ltr"; c.fillStyle = gold(c, 1010, 1260); fit(c, String(o.score), 540, 1250, 900, 260, (z) => `700 ${z}px ${LAT}`);
    c.direction = "rtl"; c.fillStyle = "rgba(244,235,217,.88)"; c.font = `600 52px ${AR}`; c.fillText(o.unit, 540, 1340);
    c.fillStyle = "rgba(244,235,217,.78)"; c.font = `500 44px ${AR}`; c.fillText(o.mem ? "طابقت كل الزينة — تگدر أسرع مني؟" : "تگدر تكسر رقمي؟ 😏", 540, 1460);
  } else if (o.kind === "tree") {
    const L = o.tree.o;
    const t3 = await import("./xmas3d.js").then((m) => m.snapshotTree(L, o.mine, 900, 1125, ornSvg)).catch((e) => { console.warn("3d story", e); return null; });
    if (t3) c.drawImage(t3, 90, 230, 900, 1125);
    else { const im = await svgImg(treeSvg(L, o.mine, { anim: false, ids: false })); if (im) c.drawImage(im, 90, 230, 900, 1125); }
    c.direction = "rtl"; c.fillStyle = gold(c, 1380, 1470); fit(c, o.mine >= 0 ? "علّقت كرتي على شجرة الدفعة" : "شجرة الدفعة", 540, 1460, 880, 84, (z) => `700 ${z}px ${AR}`);
    const e = L[o.mine]; c.fillStyle = "#F4EBD9"; c.font = `500 46px ${AR}`;
    if (e && e.w) { fit(c, `«${e.w}»`, 540, 1560, 900, 46, (z) => `500 ${z}px ${AR}`); }
    c.fillStyle = "rgba(244,235,217,.8)"; c.font = `500 40px ${AR}`; c.fillText(`🎄 ${pl(L.length, "كرة")} من الدفعة — وانت؟`, 540, e && e.w ? 1650 : 1580);
  } else {
    c.save(); c.translate(540, 720); c.shadowColor = "rgba(244,226,176,.7)"; c.shadowBlur = 60;
    c.fillStyle = "#C8374D"; c.fillRect(-230, -150, 460, 360); c.fillStyle = "#a82d40"; c.fillRect(-260, -230, 520, 110);
    c.shadowBlur = 0; c.fillStyle = gold(c, -230, 210); c.fillRect(-36, -230, 72, 440); c.fillRect(-260, -190, 520, 46);
    c.strokeStyle = gold(c, -330, -220); c.lineWidth = 34; c.lineCap = "round"; c.beginPath(); c.moveTo(0, -230); c.bezierCurveTo(-60, -360, -230, -330, -120, -235); c.moveTo(0, -230); c.bezierCurveTo(60, -360, 230, -330, 120, -235); c.stroke(); c.restore();
    c.direction = "ltr"; c.fillStyle = gold(c, 1040, 1180); fit(c, `DOOR ${o.d}`, 540, 1150, 900, 150, (z) => `700 ${z}px ${LAT}`);
    c.direction = "rtl"; c.fillStyle = "#F4EBD9"; c.font = `700 92px ${AR}`; c.fillText(`${o.ok}/${o.n} صح`, 540, 1300);
    c.fillStyle = "rgba(244,235,217,.85)"; c.font = `500 50px ${AR}`; c.fillText(o.sk > 1 ? `🔥 سلسلة ${pl(o.sk, "يوم")}` : "فتحت باب اليوم 🎁", 540, 1400);
    c.font = `500 40px ${AR}`; c.fillStyle = "rgba(244,235,217,.75)"; c.fillText("نفس الأسئلة لكل الدفعة — حليتها؟", 540, 1490);
  }
  c.direction = "ltr"; c.fillStyle = "rgba(214,180,108,.8)"; fit(c, "mucom50.github.io", 540, 1790, 900, 36, (z) => `600 ${z}px ${LAT}`);
  return cv;
}
async function shareStory(o) {
  toast("🎨 تتسوّى الصورة…");
  try {
    const cv = await storyCanvas(o), blob = await new Promise((r) => cv.toBlob(r, "image/png")); if (!blob) throw new Error("blob");
    const name = o.kind === "tree" ? "MUCOM50-Tree.png" : `MUCOM50-Door-${o.d}.png`, f = new File([blob], name, { type: "image/png" });
    const dl = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); toast("انحفظت الصورة ✓"); };
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: "MUCOM 50", text: o.kind === "tree" ? "علّقت كرتي على شجرة الدفعة 🎄" : `فتحت باب ${o.d} 🎁` }); } catch (e) { if (e && e.name !== "AbortError") dl(); } }
    else dl();
  } catch (e) { console.error(e); toast("تعذر تسوية الصورة", "err"); }
}
export const _t = { slots, treeSvg, doorQs, streak, doorInfo };
