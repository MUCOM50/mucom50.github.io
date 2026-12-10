// 🧫 محاكي محطات العملي (طلب حسن 2026-12-09) — تدريب على امتحان العملي بنفس شكله:
//   • Spot: صور الملازم نفسها + سؤال أو سؤالين. تجاوب بذهنك، تشوف الجواب، وتقيّم نفسك.
//     📸 ph=1: صورة حقيقية من مختبرنا (ملف حسن «صور الأدوات واسماؤها»)، n = اسمها بالمعرض. بالمختبر تطلع «صور من مختبرنا»: معرض بالأسماء + تدريب عليها بس.
//     📌 imp=1 (Spot وOral): الدكتورة قالت عليه مهم — وسم بالبطاقة + «بس المهم» بالقوائم، والـ Oral بالتجريبي نص المرات منه.
//     💡 D.hints (اختياري) {مختبر: نص}: «طبيعة الأسئلة» من محاضرة كل مختبر — بالرئيسية وقبل التجريبي (كلها)، وبـ Spot لما تختار المختبر (مالته).
//     📌 D.focus (اختياري) {مختبر: نص عربي}: «أهم شي بالمختبر» — يطلع تحت طبيعة أسئلة نفس المختبر.
//        D.hint: تلميح عام قديم، يطلع بس إذا ماكو hints.
//     🎬 D.vids (اختياري): فيديو من المختبر (ملف Drive مشارك بالرابط) يطلع بقائمة مختبره، وزر «🎬» بأي محطة/سؤال بـ rel بعد ما ينكشف الجواب.
//   • امتحان تجريبي: 10 محطات (8 Spot + Oral + Handling). تبدي من محطة عشوائية وتدور ويّا السهم، وبيها محطتين استراحة.
//     بالنهاية «ورقة الإجابة» مرقّمة حسب المحطة، نفس قاعدة الامتحان الحقيقي (بديت بـ 4 ← تخلص بـ 3).
//   • Oral: أسئلة شفهية من العملي · Handling: رتّب خطوات العمل.
// الأسئلة والأجوبة بـ qbank/_spot_<id> (تنقرا مرة وتبقى بالتلفون لحد ما يتغيّر config/public.spv) — مو بالمستودع العام.
// الصور بـ data/<id>/sNN.webp بأسماء محايدة (اسم الملف ما يكشف الجواب). التقدّم بالتلفون (صفر كتابات)، والغلط يروح لـ «📕 دفتر أغلاطي».
import { S, vcached, vcDrop, pv } from "./state.js";
import { $, $$, esc, openSheet } from "./ui.js";
import * as MB from "./mistakes.js";

const pl = (n, w) => (window.pl ? window.pl(n, w) : `${n} ${w}`);
const BR = { bac: "Bacteriology", vir: "Virology", imm: "Immunology" };
const TIMES = [[45, "45 ثانية"], [60, "دقيقة"], [90, "دقيقة ونص"], [120, "دقيقتين"], [0, "بلا وقت"]];
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
let D = null, ID = "", R = null, TM = null;

/* ---------- البيانات والتقدّم ---------- */
async function load(id) {
  const d = await vcached("spot." + id, pv("spv"), 30 * 864e5, () => S.api.get("qbank/_spot_" + id).then((x) => (x && Array.isArray(x.spot) && x.spot.length ? x : null)));
  if (!d) vcDrop("spot." + id); // ما ننحفظ «ماكو» — حتى أول ما ينضاف يبين
  return d;
}
const LK = () => `mucom50.spot.${ID}.${(S.user && S.user.uid) || "x"}`;
function st() { const z = { s: {}, o: {}, h: {}, m: [] }; try { return { ...z, ...JSON.parse(localStorage.getItem(LK()) || "{}") }; } catch { return z; } }
function put(f) { const x = st(); f(x); try { localStorage.setItem(LK(), JSON.stringify(x)); } catch {} }
const imgOf = (it) => `data/${ID}/${it.img}.webp`;
const mid = (k) => `spot:${ID}:${k}`;
// 📕 الغلطة تروح للدفتر (ترجعلك بالمراجعة المتباعدة)، والصح يحسب مراجعة ناجحة
function toBook(it, ok, kind) {
  try {
    if (ok) return MB.right(mid(it.k));
    if (kind === "oral") MB.add({ id: mid(it.k), src: "spot", sk: "microbiology", tag: `Oral · ${BR[it.br] || ""}`, q: it.q, a: it.a });
    else MB.add({ id: mid(it.k), src: "spot", sk: "microbiology", tag: `Lab ${it.lab}`, q: it.q.join("\n"), a: it.a.map((x, i) => (it.a.length > 1 ? `${i + 1}) ` : "") + x).join("\n"), x: it.t || "", img: imgOf(it) });
  } catch {}
}
function grade(kind, it, ok) { put((x) => { x[kind === "oral" ? "o" : "s"][it.k] = ok ? 1 : 0; }); toBook(it, ok, kind); }

/* ---------- المحاكيات الفعّالة (للزون والمختبر) ---------- */
// امتحان جاي مادته بيها محاكي (scope.spot). تختفي وحدها 2 الظهر من يوم الامتحان أو بعد ما يخلص (قاعدة اليوم الدراسي)
export async function activeSpots() {
  const [T, ES, ST] = await Promise.all([import("./timetable.js"), import("./examscope.js"), import("./state.js")]);
  const [L, sc] = await Promise.all([T.examsFor().catch(() => []), ES.getScopes().catch(() => ({}))]);
  const out = [];
  for (const x of L) {
    const s = sc[ES.examKey(x)];
    if (s && s.spot && !ST.isGone(x.my ? x.my.date : x.en, x.endAt) && !out.some((o) => o.id === s.spot)) out.push({ id: s.spot, title: x.title, at: x.at });
  }
  return out;
}

/* ---------- الهيكل ---------- */
export async function openSpot(id = "mp1") {
  ID = id; const b = openSheet(`<div class="stn" id="stn"><div class="skel"></div><div class="skel"></div></div>`, "full"); R = $("#stn", b);
  D = await load(id).catch(() => null);
  if (!R.isConnected) return;
  R.addEventListener("click", (e) => { const b = e.target.closest("[data-vid]"); if (b && D && D.vids) openVid(D.vids[+b.dataset.vid]); });
  if (!D) { R.innerHTML = `<div class="empty"><p>المحاكي ما وصل لتلفونك بعد. تأكد من النت وارجع جرّب.</p></div>`; return; }
  home();
}
function stopT() { if (TM) clearInterval(TM); TM = null; }
function view(html) { stopT(); R.innerHTML = html; R.scrollTop = 0; const sh = R.closest(".sheet"); if (sh) sh.scrollTop = 0; const bk = $(".stn-back", R); if (bk) bk.onclick = home; }
const bar = (title, right = "") => `<div class="stn-bar"><button class="stn-back" aria-label="رجوع">‹</button><span>${title}</span>${right ? `<b>${right}</b>` : ""}</div>`;
function zoom(src) {
  const z = document.createElement("div"); z.className = "img-zoom"; z.innerHTML = `<img src="${esc(src)}" alt=""><button class="zx" aria-label="إغلاق">✕</button>`;
  z.onclick = () => z.remove(); document.body.appendChild(z);
}
function fig(it) {
  return `<figure class="stn-fig" style="aspect-ratio:${it.w || 4}/${it.h || 3}"><img src="${esc(imgOf(it))}" alt="" decoding="async"><figcaption class="stn-zoom">⤢</figcaption></figure>`;
}
function bindFig(el) { $$(".stn-fig", el).forEach((f) => { const im = $("img", f); f.onclick = () => zoom(im.src); im.onerror = () => { f.classList.add("bad"); f.innerHTML = `<p class="muted small">ما تحمّلت الصورة — تأكد من النت</p>`; }; }); }

/* ---------- الرئيسية ---------- */
// 💡 طبيعة الأسئلة من المحاضرات: D.hints {مختبر: نص المحاضرة نفسه}، وإذا ماكو نرجع لـ D.hint القديم
// 💡 طبيعة الأسئلة (D.hints) + 📌 «أهم شي» (D.focus) لكل مختبر — نص المحاضرة نفسه
const HL = () => [...new Set([...Object.keys(D.hints || {}), ...Object.keys(D.focus || {})])].filter((l) => +l && ((D.hints || {})[l] || (D.focus || {})[l])).sort((a, b) => a - b);
const hq = (t) => { const a = String(t).split("» · «"); return `<ul dir="ltr">${a.map((q, i) => `<li>${esc((i ? "«" : "") + q + (i < a.length - 1 ? "»" : ""))}</li>`).join("")}</ul>`; };   // كل سؤال بسطر
const hf = (l) => { const f = D.focus && D.focus[l]; return f ? `<p class="stn-hf" dir="rtl">📌 ${esc(f)}</p>` : ""; };
function hintsBox(open) {
  const L = HL();
  if (!L.length) return D.hint ? `<p class="stn-hint" dir="rtl">${esc(D.hint)}</p>` : "";
  return `<details class="stn-hint stn-hints" dir="rtl"${open ? " open" : ""}><summary>💡 طبيعة الأسئلة من المحاضرات <small><bdi dir="ltr">(${L.map((l) => `Lab ${+l}`).join(" · ")})</bdi></small></summary>${L.map((l) => `<div class="stn-hl" dir="ltr"><b>Lab ${+l}</b>${D.hints && D.hints[l] ? hq(D.hints[l]) : ""}${hf(l)}</div>`).join("")}</details>`;
}
const labHint = (lab) => { const t = lab && D.hints && D.hints[lab], f = lab && D.focus && D.focus[lab]; return t || f ? `<div class="stn-hint stn-hints" dir="rtl"><b>💡 ${t ? "طبيعة أسئلة " : ""}<bdi dir="ltr">Lab ${+lab}</bdi>${t ? " بالمحاضرة" : ""}:</b>${t ? `<div class="stn-hl" dir="ltr">${hq(t)}</div>` : ""}${hf(lab)}</div>` : ""; };
const labRange = () => { const k = Object.keys(D.labs || {}).map(Number).filter(Boolean); return k.length ? `Lab ${Math.min(...k)}–${Math.max(...k)}` : ""; };
function home() {
  const x = st(), sp = D.spot, ok = sp.filter((i) => x.s[i.k] === 1).length, wrong = sp.filter((i) => x.s[i.k] === 0).length + D.oral.filter((i) => x.o[i.k] === 0).length;
  const oralOk = D.oral.filter((i) => x.o[i.k] === 1).length, hOk = D.steps.filter((i) => (x.h[i.k] || 0) >= 1).length, pct = Math.round((ok / sp.length) * 100);
  const last = (x.m || [])[0], nPh = sp.filter((i) => i.ph).length;
  view(`<header class="stn-top"><p class="muted small">مادة الامتحان · <span dir="ltr">${esc(D.title || "")}</span></p><h2>🧫 محاكي محطات العملي</h2>
      <p class="muted">صور الملازم${nPh ? " وصور من مختبرنا" : ""}، والأجوبة من الملازم · <bdi dir="ltr" style="white-space:nowrap">${labRange()}</bdi></p></header>
    ${hintsBox(false)}
    <div class="ring-row stn-ring"><div class="ring" style="--p:${pct}"><b>${pct}%</b></div><div><strong>عرفت ${ok} من ${pl(sp.length, "صورة")}</strong>
      <small class="muted">Oral ${oralOk}/${D.oral.length} · Handling ${hOk}/${D.steps.length}${last ? ` · آخر تجريبي ${last.sc}/10` : ""}</small></div></div>
    <div class="stn-modes">
      <button class="stn-mode hero" data-m="mock"><i>🎯</i><b>امتحان تجريبي</b><small>10 محطات بنفس الدوران: 8 Spot + Oral + Handling</small></button>
      <button class="stn-mode" data-m="spot"><i>🔬</i><b>Spot</b><small>${pl(sp.length, "صورة")} حسب المختبر${nPh ? ` · 📸 ${nPh} من مختبرنا` : ""}</small></button>
      <button class="stn-mode" data-m="oral"><i>🗣️</i><b>Oral</b><small>${pl(D.oral.length, "سؤال")} من العملي</small></button>
      <button class="stn-mode" data-m="steps"><i>🧫</i><b>Handling</b><small>رتّب خطوات العمل</small></button>
    </div>
    ${wrong ? `<button class="btn ghost block" data-m="wrong">🔁 أعد اللي ما عرفتها (${wrong})</button>` : ""}
    ${(D.vids || []).length ? `<button class="btn ghost block" data-m="vids">🎬 فيديوهات من المختبر (${D.vids.length})</button>` : ""}
    <p class="stn-note">ℹ️ = معلومة مو مكتوبة بالملزمة · ⚠️ = الملزمة نفسها مختلفة بهالنقطة · 📌 = مأشّر مهم (الدكتورة، أو صور تجي بالامتحان)</p>`);
  $$("[data-m]", R).forEach((b) => (b.onclick = () => ({ mock: mockSetup, spot: spotMenu, oral: oralMenu, steps: stepsMenu, wrong: redo, vids: vidsMenu })[b.dataset.m]()));
}

/* ---------- Spot حسب المختبر ---------- */
function spotMenu(lab = "") {
  const x = st(), labs = Object.keys(D.labs || {}).map(Number);
  const L = D.spot.filter((i) => !lab || i.lab === +lab), done = L.filter((i) => x.s[i.k] === 1).length, P = L.filter((i) => i.ph), IM = L.filter((i) => i.imp);
  view(`${bar("🔬 Spot")}
    <div class="chips stn-labs"><button class="chip ${lab ? "" : "on"}" data-l="">الكل</button>${labs.map((n) => `<button class="chip ${+lab === n ? "on" : ""}" data-l="${n}">Lab ${n}</button>`).join("")}</div>
    <div class="stn-sum"><b dir="ltr">${lab ? esc(D.labs[lab] || "") : labRange()}</b><small class="muted">${pl(L.length, "صورة")} · عرفت ${done}</small></div>
    ${labHint(lab)}
    <button class="btn primary block" id="stn-go">ابدأ (${L.length})</button>
    ${L.some((i) => x.s[i.k] !== 1) && done ? `<button class="btn ghost block" id="stn-left">بس اللي ما عرفتها بعد (${L.length - done})</button>` : ""}
    ${IM.length ? `<button class="btn ghost block" id="stn-imp">📌 بس المأشّر مهم (${IM.length})</button>` : ""}
    ${vlist((D.vids || []).map((v, i) => [v, i]).filter(([v]) => !lab || v.lab === +lab))}
    ${P.length ? `<div class="stn-real"><div><b>📸 صور من مختبرنا</b><small class="muted">${pl(P.length, "صورة")} حقيقية من مختبرنا (أدوات وأجهزة وأطباق وفحوصات وصور مجهر)، مو من الملزمة</small></div>
      <div class="stn-row"><button class="btn" id="stn-gal">شوفها بأسمائها</button><button class="btn" id="stn-real">تدرّب عليها</button></div></div>` : ""}`);
  $$("[data-l]", R).forEach((b) => (b.onclick = () => spotMenu(b.dataset.l)));
  $("#stn-go", R).onclick = () => practice(shuffle(L), "spot", () => spotMenu(lab));
  const lf = $("#stn-left", R); if (lf) lf.onclick = () => practice(shuffle(L.filter((i) => st().s[i.k] !== 1)), "spot", () => spotMenu(lab));
  const im = $("#stn-imp", R); if (im) im.onclick = () => practice(shuffle(IM), "spot", () => spotMenu(lab));
  const gl = $("#stn-gal", R); if (gl) gl.onclick = () => gallery(P, () => spotMenu(lab));
  const rl = $("#stn-real", R); if (rl) rl.onclick = () => practice(shuffle(P), "spot", () => spotMenu(lab));
}
// 📸 معرض صور مختبرنا: الصورة واسمها — تضغط الصورة تتكبّر، وتضغط الاسم يطلع شنو هي وشنو تستعمل
function gallery(list, back) {
  view(`${bar("📸 صور مختبرنا", list.length)}<p class="muted small">اضغط الصورة تتكبّر، واضغط الاسم يطلع الجواب الكامل.</p>
    <div class="stn-gal">${list.map((it) => `<div class="stn-gi">${fig(it)}<details><summary dir="ltr">${it.imp ? "📌 " : ""}${esc(it.n || it.a[0])}</summary><div dir="ltr">${it.a.map((a) => `<p>${esc(a)}</p>`).join("")}</div>${it.t ? `<p class="stn-gt" dir="auto">💡 ${esc(it.t)}</p>` : ""}</details></div>`).join("")}</div>
    <button class="btn primary block" id="stn-real">تدرّب عليها (${list.length})</button>`);
  $(".stn-back", R).onclick = back; bindFig(R);
  $("#stn-real", R).onclick = () => practice(shuffle(list), "spot", back);
}
function redo() {
  const x = st();
  practice(shuffle([...D.spot.filter((i) => x.s[i.k] === 0).map((i) => ({ ...i, _k: "spot" })), ...D.oral.filter((i) => x.o[i.k] === 0).map((i) => ({ ...i, _k: "oral" }))]), "mix", home);
}

// بطاقة وحدة: Spot (صورة + أسئلة) أو Oral (سؤال) — تجاوب بذهنك، «شوف الجواب»، وتقيّم نفسك
function card(it, kind) {
  if (kind === "oral") return `<div class="stn-card"><p class="stn-kind">🗣️ Oral · ${esc(BR[it.br] || "")}${it.lab ? ` · Lab ${it.lab}` : ""}${it.imp ? IMPT : ""}</p>
      <p class="stn-q" dir="ltr">${esc(it.q)}</p><div class="stn-a stn-oa" dir="ltr" hidden>${esc(it.a)}</div>${vbtns(it.k)}</div>`;
  return `<div class="stn-card">${fig(it)}<p class="stn-kind">🔬 Spot · Lab ${it.lab}${D.labs && D.labs[it.lab] ? ` · <span dir="ltr">${esc(D.labs[it.lab])}</span>` : ""}${it.ph ? `<span class="stn-tag">📸 من مختبرنا</span>` : ""}${it.imp ? IMPT : ""}</p>
    <ol class="stn-qs" dir="ltr">${it.q.map((q, i) => `<li><span>${esc(q)}</span><div class="stn-a" hidden>${esc(it.a[i] || "")}</div></li>`).join("")}</ol>
    ${it.t ? `<p class="stn-tip" dir="auto" hidden>💡 ${esc(it.t)}</p>` : ""}${vbtns(it.k)}</div>`;
}
const IMPT = `<span class="stn-tag imp">📌 مهم</span>`;
const reveal = (el) => $$(".stn-a, .stn-tip, .stn-vbtn", el).forEach((a) => (a.hidden = false));

/* ---------- 🎬 فيديو من المختبر ---------- */
const mmss = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
// أزرار الفيديو المرتبط بمحطة أو سؤال (مخفية لحد ما ينكشف الجواب — حتى ما تكشفه)
const vbtns = (k) => (D.vids || []).map((v, i) => ((v.rel || []).includes(k) ? `<button class="btn ghost stn-vbtn" data-vid="${i}" hidden>🎬 ${esc(v.t)}</button>` : "")).join("");
const vlist = (L) => (L.length ? `<div class="stn-vids"><b>🎬 فيديو من المختبر</b>${L.map(([v, i]) => `<button class="stn-vli" data-vid="${i}"><i>▶</i><span><b dir="auto">${esc(v.t)}</b><small class="muted">${esc(v.dur || "")}${v.n ? ` · ${esc(v.n)}` : ""}</small></span></button>`).join("")}</div>` : "");
function vidsMenu() {
  const labs = [...new Set((D.vids || []).map((v) => v.lab))].sort((a, b) => a - b);
  view(`${bar("🎬 فيديوهات من المختبر")}${labs.map((l) => `<p class="stn-kind" dir="ltr">Lab ${l}${D.labs && D.labs[l] ? ` · ${esc(D.labs[l])}` : ""}</p>${vlist(D.vids.map((v, i) => [v, i]).filter(([v]) => v.lab === l))}`).join("")}`);
}
// مشغّل فوق كلشي (مثل تكبير الصورة) حتى التدريب يبقى بمكانه. ملف Drive بـ /preview (frame-src يسمح بـ drive.google.com)
// الفيديو الطولي (تلفون): ارتفاعه ما يعدّي ثلثين الشاشة، حتى الفصول تبين تحته
function openVid(v) {
  if (!v || !/^[\w-]{20,80}$/.test(v.id || "")) return;
  const z = document.createElement("div"); z.className = "stn-vz";
  z.innerHTML = `<div class="stn-vbox"><div class="stn-vhead"><b dir="auto">🎬 ${esc(v.t)}</b><button class="zx" aria-label="إغلاق">✕</button></div>
    <div class="stn-vframe" style="aspect-ratio:${v.w && v.h ? `${v.w}/${v.h}` : "16/9"}${v.w && v.h > v.w ? `;width:min(100%,calc(64vh * ${v.w} / ${v.h}));margin-inline:auto` : ""}"><iframe src="https://drive.google.com/file/d/${v.id}/preview" title="فيديو" allow="autoplay; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
    ${v.n ? `<p class="stn-vnote" dir="auto">${esc(v.n)}</p>` : ""}
    ${(v.ch || []).length ? `<ol class="stn-vch">${v.ch.map((c) => `<li><time dir="ltr">${mmss(c.s)}</time><span dir="auto">${esc(c.t)}</span></li>`).join("")}</ol>` : ""}
    <a class="stn-vext" href="https://drive.google.com/file/d/${v.id}/view" target="_blank" rel="noopener">ما اشتغل؟ افتحه بـ Google Drive ↗</a></div>`;
  z.onclick = (e) => { if (e.target === z || e.target.closest(".zx")) z.remove(); };
  document.body.appendChild(z);
}

function practice(list, kind, back) {
  if (!list.length) return back();
  let i = 0, right = 0;
  const show = () => {
    if (i >= list.length) {
      view(`${bar(kind === "oral" ? "🗣️ Oral" : "🔬 Spot")}<div class="stn-end"><p class="stn-big">${right}/${list.length}</p><p>عرفت ${pl(right, "سؤال")} من ${list.length}</p>
        <div class="stn-row"><button class="btn primary" id="stn-again">مرة ثانية</button><button class="btn" id="stn-out">رجوع</button></div></div>`);
      $("#stn-again", R).onclick = () => practice(shuffle(list), kind, back); $("#stn-out", R).onclick = back; $(".stn-back", R).onclick = back; return;
    }
    const it = list[i], k = it._k || kind;
    view(`${bar(k === "oral" ? "🗣️ Oral" : "🔬 Spot", `${i + 1}/${list.length}`)}<div class="stn-line"><i style="width:${(i / list.length) * 100}%"></i></div>
      ${card(it, k)}
      <div class="stn-act" id="stn-act"><button class="btn primary block" id="stn-show">👀 شوف الجواب</button><button class="btn ghost block" id="stn-skip">التالي ⏭</button></div>`);
    $(".stn-back", R).onclick = back; bindFig(R);
    $("#stn-skip", R).onclick = () => { i++; show(); };
    $("#stn-show", R).onclick = () => {
      reveal(R);
      $("#stn-act", R).innerHTML = `<div class="stn-grade"><button class="btn stn-ok" data-g="1">✓ عرفتها</button><button class="btn stn-no" data-g="0">✗ ما عرفتها</button></div>`;
      $$("[data-g]", R).forEach((b) => (b.onclick = () => { const ok = b.dataset.g === "1"; grade(k, it, ok); if (ok) right++; i++; show(); }));
    };
  };
  show();
}

/* ---------- Oral ---------- */
function oralMenu(br = "") {
  const x = st(), L = D.oral.filter((i) => !br || i.br === br), IM = L.filter((i) => i.imp);
  view(`${bar("🗣️ Oral")}<p class="muted">محطة شفهية من العملي مو النظري: واحدة من الثلاث.</p>
    <div class="chips stn-labs"><button class="chip ${br ? "" : "on"}" data-b="">الكل</button>${Object.entries(BR).map(([k, n]) => `<button class="chip ${br === k ? "on" : ""}" data-b="${k}">${n}</button>`).join("")}</div>
    <div class="stn-sum"><b>${pl(L.length, "سؤال")}</b><small class="muted">عرفت ${L.filter((i) => x.o[i.k] === 1).length}</small></div>
    <button class="btn primary block" id="stn-go">ابدأ</button>
    ${IM.length ? `<button class="btn ghost block" id="stn-imp">📌 بس المأشّر مهم (${IM.length})</button>` : ""}`);
  $$("[data-b]", R).forEach((b) => (b.onclick = () => oralMenu(b.dataset.b)));
  $("#stn-go", R).onclick = () => practice(shuffle(L), "oral", () => oralMenu(br));
  const im = $("#stn-imp", R); if (im) im.onclick = () => practice(shuffle(IM), "oral", () => oralMenu(br));
}

/* ---------- Handling: رتّب الخطوات ---------- */
function stepsMenu() {
  const x = st();
  view(`${bar("🧫 Handling")}<p class="muted">محطة المهارة العملية تقيّم <bdi dir="ltr">Handling of bacterial cultures</bdi> (Lab 4). رتّب خطوات كل شغلة بالتسلسل الصحيح.</p>
    <div class="stn-list">${D.steps.map((s, n) => { const b = x.h[s.k]; return `<button class="stn-li" data-s="${n}"><span><b dir="ltr">${esc(s.t)}</b><small class="muted">Lab ${s.lab} · ${pl(s.s.length, "خطوة")}${s.h ? " · ⭐ محطة الـ handling" : ""}</small></span><em>${b == null ? "" : b >= 1 ? "✓" : `${Math.round(b * 100)}%`}</em></button>`; }).join("")}</div>`);
  $$("[data-s]", R).forEach((b) => (b.onclick = () => drill(D.steps[+b.dataset.s], stepsMenu)));
}
// ترتيب بالضغط (أسهل من السحب بالتلفون): تضغط الخطوات بالتسلسل، وتگدر ترجّع أي وحدة بضغطة
function orderUI(el, s, onDone) {
  const pool = shuffle(s.s.map((t, i) => ({ t, i }))), got = [];
  const paint = () => {
    el.innerHTML = `<ol class="stn-ord" dir="ltr">${got.map((g, n) => `<li data-u="${n}"><b>${n + 1}</b><span>${esc(g.t)}</span></li>`).join("") || `<li class="stn-ph">اضغط أول خطوة من الجوة…</li>`}</ol>
      <div class="stn-pool" dir="ltr">${pool.filter((p) => !got.includes(p)).map((p) => `<button class="stn-st" data-p="${p.i}">${esc(p.t)}</button>`).join("")}</div>
      <button class="btn primary block" id="stn-chk" ${got.length === s.s.length ? "" : "disabled"}>تحقق</button>`;
    $$("[data-p]", el).forEach((b) => (b.onclick = () => { got.push(pool.find((p) => p.i === +b.dataset.p)); paint(); }));
    $$("[data-u]", el).forEach((b) => (b.onclick = () => { got.splice(+b.dataset.u, 1); paint(); }));
    $("#stn-chk", el).onclick = () => check();
  };
  const check = () => {
    const ok = got.map((g, n) => g.i === n), sc = ok.filter(Boolean).length / s.s.length;
    el.innerHTML = `<ol class="stn-ord done" dir="ltr">${got.map((g, n) => `<li class="${ok[n] ? "y" : "n"}"><b>${n + 1}</b><span>${esc(g.t)}</span><em>${ok[n] ? "✓" : "✗"}</em></li>`).join("")}</ol>
      ${sc < 1 ? `<p class="stn-kind">الترتيب الصحيح</p><ol class="stn-ord key" dir="ltr">${s.s.map((t, n) => `<li><b>${n + 1}</b><span>${esc(t)}</span></li>`).join("")}</ol>` : `<p class="stn-big">👏 ترتيب كامل</p>`}`;
    onDone(sc);
  };
  paint();
}
function drill(s, back) {
  view(`${bar("🧫 Handling")}<div class="stn-card"><p class="stn-kind">Lab ${s.lab}</p><h3 class="stn-q" dir="ltr">${esc(s.t)}</h3><p class="muted small">اضغط الخطوات بالترتيب الصحيح، وإذا غلطت اضغط الخطوة حتى ترجع.</p><div id="stn-o"></div></div><div class="stn-act" id="stn-act"></div>`);
  $(".stn-back", R).onclick = back;
  orderUI($("#stn-o", R), s, (sc) => {
    put((x) => { x.h[s.k] = Math.max(x.h[s.k] || 0, sc); });
    $("#stn-act", R).innerHTML = `<div class="stn-row"><button class="btn primary" id="stn-re">إعادة</button><button class="btn" id="stn-out">رجوع</button></div>${vbtns(s.k).replace(/ hidden>/g, ">")}`;
    $("#stn-re", R).onclick = () => drill(s, back); $("#stn-out", R).onclick = back;
  });
}

/* ---------- امتحان تجريبي: 10 محطات بنفس الدوران ---------- */
function mockSetup() {
  let sec = +(localStorage.getItem("mucom50.spot.t") ?? 60);
  if (!TIMES.some(([t]) => t === sec)) sec = 60;
  const paint = () => {
    view(`${bar("🎯 امتحان تجريبي")}
      <div class="stn-card"><p>نفس شكل الامتحان: <b>10 محطات</b> — 8 Spot، ومحطة Oral، ومحطة Handling، وبيها محطتين استراحة.</p>
      <p>تبدي من محطة عشوائية وتمشي ويّا السهم لحد المحطة اللي قبلها. كل جواب بخانة رقم محطته، وبالنهاية تطلعلك ورقة الإجابة.</p></div>
      ${hintsBox(true)}
      <p class="stn-kind">وقت كل محطة <small class="muted">(تدريبي — الفرع ما حدد الوقت)</small></p>
      <div class="chips">${TIMES.map(([t, n]) => `<button class="chip ${t === sec ? "on" : ""}" data-t="${t}">${n}</button>`).join("")}</div>
      <button class="btn primary block stn-start" id="stn-go">ابدأ الامتحان</button>`);
    $$("[data-t]", R).forEach((b) => (b.onclick = () => { sec = +b.dataset.t; try { localStorage.setItem("mucom50.spot.t", sec); } catch {} paint(); }));
    $("#stn-go", R).onclick = () => mock(sec);
  };
  paint();
}
function buildMock() {
  const x = st(), labs = shuffle([...new Set(D.spot.map((i) => i.lab))]).slice(0, 8);
  // محطة من كل مختبر (8 مختبرات مختلفة)، ونفضّل الصور اللي بعدك ما عرفتها.
  // 📸 المختبر اللي بيه صور من مختبرنا: نص المرات محطته منها (أقرب لشي راح تشوفه بالامتحان)
  const spots = labs.map((l) => { let L = D.spot.filter((i) => i.lab === l); const ph = L.filter((i) => i.ph); if (ph.length && Math.random() < 0.5) L = ph; const w = L.filter((i) => x.s[i.k] !== 1); return pick(w.length ? w : L); });
  while (spots.length < 8) spots.push(pick(D.spot.filter((i) => !spots.includes(i))));
  const hs = D.steps.filter((s) => s.h), oi = D.oral.filter((o) => o.imp); // 📌 الـ Oral نص المرات من اللي قالت عليه الدكتورة مهم
  const st10 = shuffle([...spots.map((it) => ({ t: "spot", it })), { t: "oral", it: pick(oi.length && Math.random() < 0.5 ? oi : D.oral) }, { t: "steps", it: pick(hs.length ? hs : D.steps) }]);
  const start = 1 + Math.floor(Math.random() * 10), order = Array.from({ length: 10 }, (_, n) => ((start - 1 + n) % 10) + 1);
  const rest = shuffle([2, 3, 4, 5, 6, 7, 8]).slice(0, 2); // استراحتين بين المحطات (مو بالبداية)
  const path = []; order.forEach((no, n) => { if (rest.includes(n)) path.push({ rest: true }); path.push({ no, ...st10[no - 1] }); });
  return { start, end: order[9], path, res: {} };
}
function mock(sec) {
  const M = buildMock(); let p = 0;
  const dots = (cur) => `<div class="stn-rot" dir="ltr">${Array.from({ length: 10 }, (_, n) => n + 1).map((n) => `<i class="${n === cur ? "cur" : M.res[n] != null ? "dn" : ""}">${n}</i>`).join("")}</div>`;
  const timer = (onEnd) => {
    if (!sec) return;
    const t0 = Date.now(), tick = () => {
      if (!R.isConnected) return stopT();
      const left = Math.max(0, sec - (Date.now() - t0) / 1000), b = $(".stn-tm i", R), s = $(".stn-tm span", R);
      const L = Math.ceil(left); if (b) b.style.width = `${(left / sec) * 100}%`; if (s) s.textContent = `${Math.floor(L / 60)}:${String(L % 60).padStart(2, "0")}`;
      if (left <= 0) { stopT(); onEnd(); }
    };
    TM = setInterval(tick, 250); tick();
  };
  const next = () => { p++; p < M.path.length ? station() : sheet(); };
  const station = () => {
    const s = M.path[p], tm = sec ? `<div class="stn-tm"><i></i><span></span></div>` : "";
    if (s.rest) {
      view(`${bar("🎯 امتحان تجريبي")}${dots(0)}<div class="stn-rest"><p class="stn-big">☕</p><h3>محطة استراحة</h3><p class="muted">خذ نفس، وبعدها كمّل ويّا السهم.</p>${tm}</div><button class="btn primary block" id="stn-n">كمّل ←</button>`);
      $(".stn-back", R).onclick = quit; $("#stn-n", R).onclick = next; timer(next); return;
    }
    const head = `<div class="stn-sthead"><div class="stn-num"><small>محطة</small><b>${s.no}</b></div>${dots(s.no)}</div>${tm}`;
    if (s.t === "steps") {
      view(`${bar("🎯 امتحان تجريبي", `${Object.keys(M.res).length + 1}/10`)}${head}<div class="stn-card"><p class="stn-kind">🧫 Practical skills · Lab ${s.it.lab}</p><h3 class="stn-q" dir="ltr">${esc(s.it.t)}</h3><div id="stn-o"></div></div><div class="stn-act" id="stn-act"></div>`);
      $(".stn-back", R).onclick = quit;
      const done = (sc) => { stopT(); M.res[s.no] = sc >= 1 ? 1 : 0; put((x) => { x.h[s.it.k] = Math.max(x.h[s.it.k] || 0, sc); }); $("#stn-act", R).innerHTML = `<button class="btn primary block" id="stn-n">المحطة الجاية ←</button>`; $("#stn-n", R).onclick = next; };
      orderUI($("#stn-o", R), s.it, done);
      // خلص الوقت: إذا رتّب كلشي نصحّح، وإلا تنحسب غلط ويطلع الترتيب الصحيح (بدون أزرار تنضغط بعد)
      timer(() => { const c = $("#stn-chk", R); if (c && !c.disabled) return c.click(); M.res[s.no] = 0;
        $("#stn-o", R).innerHTML = `<p class="stn-tout">⏰ خلص الوقت</p><p class="stn-kind">الترتيب الصحيح</p><ol class="stn-ord key" dir="ltr">${s.it.s.map((t, n) => `<li><b>${n + 1}</b><span>${esc(t)}</span></li>`).join("")}</ol>`;
        $("#stn-act", R).innerHTML = `<button class="btn primary block" id="stn-n">المحطة الجاية ←</button>`; $("#stn-n", R).onclick = next; });
      return;
    }
    view(`${bar("🎯 امتحان تجريبي", `${Object.keys(M.res).length + 1}/10`)}${head}${card(s.it, s.t)}<div class="stn-act" id="stn-act"><button class="btn primary block" id="stn-show">خلصت — شوف الجواب</button></div>`);
    $(".stn-back", R).onclick = quit; bindFig(R);
    const show = (late) => {
      stopT(); reveal(R);
      $("#stn-act", R).innerHTML = `${late ? `<p class="stn-tout">⏰ خلص الوقت</p>` : ""}<div class="stn-grade"><button class="btn stn-ok" data-g="1">✓ جاوبت صح</button><button class="btn stn-no" data-g="0">✗ غلط أو ناقص</button></div>`;
      $$("[data-g]", R).forEach((b) => (b.onclick = () => { const ok = b.dataset.g === "1"; M.res[s.no] = ok ? 1 : 0; grade(s.t, s.it, ok); next(); }));
    };
    $("#stn-show", R).onclick = () => show(false);
    timer(() => show(true));
    // الصورة الجاية تتحمّل من هسه
    const nx = M.path.slice(p + 1).find((q) => q.t === "spot"); if (nx) { const im = new Image(); im.src = imgOf(nx.it); }
  };
  const quit = () => { stopT(); home(); };
  const sheet = () => {
    const sc = Object.values(M.res).filter((v) => v === 1).length, ic = { spot: "🔬", oral: "🗣️", steps: "🧫" }, byNo = {};
    M.path.forEach((q) => { if (!q.rest) byNo[q.no] = q; });
    if (!M.saved) { M.saved = 1; put((x) => { x.m = [{ at: Date.now(), sc }, ...(x.m || [])].slice(0, 10); }); }
    view(`${bar("🎯 ورقة الإجابة")}<div class="stn-end"><p class="stn-big">${sc}/10</p><p>بديت بمحطة <b>${M.start}</b> وخلصت بمحطة <b>${M.end}</b> — كل جواب بخانة رقم محطته.</p></div>
      <div class="stn-sheet" dir="ltr">${Array.from({ length: 10 }, (_, n) => n + 1).map((n) => { const q = byNo[n]; return `<button class="stn-box ${M.res[n] === 1 ? "y" : "n"} ${n === M.start ? "st" : ""}" data-no="${n}"><small>${n}</small><b>${M.res[n] === 1 ? "✓" : "✗"}</b><i>${ic[q.t]}</i></button>`; }).join("")}</div>
      <p class="muted small">اضغط أي خانة حتى تشوف محطتها وجوابها.</p>
      <div class="stn-row"><button class="btn primary" id="stn-new">امتحان جديد</button><button class="btn" id="stn-out">رجوع</button></div>`);
    $("#stn-new", R).onclick = () => mock(sec); $("#stn-out", R).onclick = home;
    $$("[data-no]", R).forEach((b) => (b.onclick = () => {
      const q = byNo[+b.dataset.no], body = q.t === "steps" ? `<div class="stn-card"><h3 class="stn-q" dir="ltr">${esc(q.it.t)}</h3><ol class="stn-ord key" dir="ltr">${q.it.s.map((t, n) => `<li><b>${n + 1}</b><span>${esc(t)}</span></li>`).join("")}</ol></div>` : card(q.it, q.t);
      view(`${bar(`محطة ${q.no}`)}${body}<button class="btn block" id="stn-bk">رجوع لورقة الإجابة</button>`);
      reveal(R); bindFig(R); $(".stn-back", R).onclick = sheet; $("#stn-bk", R).onclick = sheet;
    }));
  };
  station();
}
