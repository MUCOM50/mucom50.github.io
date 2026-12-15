// 🧵 «لوحة الأدلة» (طلب حسن 15/12، من NORVIXO للمنصة كلها): كل غلطة بدفتر الأغلاط مربوطة بخيط أحمر بالمحاضرة (أو القسم) اللي جاية منها،
//   والملفات مربوطة بمادتها. الخيط الأثخن = أغلاط أكثر — ابدي منه. دوسة على ملف = أغلاطه، و«راجع هالملف» = اختبار عليها بس
//   (يحدّث صناديق المراجعة بدفتر الأغلاط، وغلطات البنك تنحسب بتقدّمك). بكل الأشكال، وبـ NORVIXO شكلها لوحة تحقيق.
//   صفر قراءات: كلشي من دفتر الأغلاط بالتلفون (mistakes.js).
import { $, esc, toast, openSheet } from "./ui.js";
import * as MB from "./mistakes.js";

const pl = (n, w) => (window.pl ? window.pl(n, w) : `${n} ${w}`);
const NAMES = { pharmacology: "Pharmacology", pathology: "Pathology", microbiology: "Microbiology", parasitology: "Parasitology", "community medicine": "Community Medicine", "internal medicine": "Internal Medicine", surgery: "Surgery" };
const nameOf = (sk) => NAMES[sk] || (sk ? sk.replace(/\b\w/g, (c) => c.toUpperCase()) : "مواد ثانية");
const clip = (s, n) => { const t = String(s || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; };
const SRC = { qb: "❓", mic: "🔬", twin: "👯", cyc: "🧬", mock: "⏱️" };

function groups(items) {
  const G = new Map(), now = Date.now();
  for (const x of items) {
    const sk = x.sk || "", tg = String(x.tag || "").trim() || "—";
    if (!G.has(sk)) G.set(sk, new Map()); const T = G.get(sk); if (!T.has(tg)) T.set(tg, []); T.get(tg).push(x);
  }
  return [...G.entries()].map(([sk, T]) => ({
    sk, n: [...T.values()].reduce((a, l) => a + l.length, 0),
    files: [...T.entries()].map(([tag, L]) => ({ tag, L, w: L.reduce((a, x) => a + Math.max(1, x.w || 1), 0), due: L.filter((x) => x.due <= now).length })).sort((a, b) => b.w - a.w || b.L.length - a.L.length),
  })).sort((a, b) => b.n - a.n);
}

export function open() {
  const b = openSheet(`<div class="evb" id="evb" dir="rtl"></div>`, "full evb-sheet");
  render($("#evb", b));
}
function render(el) {
  if (!el) return;
  const items = MB.list(), G = groups(items), due = items.filter((x) => x.due <= Date.now()).length;
  const top = G.flatMap((g) => g.files.map((f) => ({ ...f, sk: g.sk }))).sort((a, b) => b.w - a.w)[0];
  el.innerHTML = `<header class="evb-h"><small dir="ltr">EVIDENCE BOARD</small><h2>🧵 لوحة الأدلة</h2>
      <p>كل غلطة مربوطة بالمحاضرة اللي جاية منها، والخيط الأثخن = أغلاط أكثر. ابدي من أثخن خيط.</p>
      ${items.length ? `<div class="evb-sum"><span><b>${items.length}</b> غلطة</span><span><b>${due}</b> مستحقة هسه</span>${top ? `<span>أضعف ملف: <bdi>${esc(clip(top.tag === "—" ? "بدون محاضرة" : top.tag, 34))}</bdi></span>` : ""}</div>` : ""}</header>
    ${items.length ? G.map((g, gi) => `<section class="evb-case" data-g="${gi}">
      <div class="evb-pin"><i aria-hidden="true"></i><b dir="auto">${esc(nameOf(g.sk))}</b><small>${pl(g.n, "غلطة")} · ${pl(g.files.length, "ملف")}</small></div>
      <div class="evb-files">${g.files.slice(0, 12).map((f, fi) => `<button type="button" class="evb-file${f.due ? " due" : ""}" data-f="${gi}:${fi}" aria-expanded="false">
          <span class="evb-tack" aria-hidden="true"></span><b dir="auto">${esc(clip(f.tag === "—" ? "بدون محاضرة" : f.tag, 60))}</b>
          <small>${pl(f.L.length, "غلطة")}${f.due ? ` · ${f.due} مستحقة` : ""}</small><i class="evb-tal" aria-hidden="true">${"|".repeat(Math.min(12, f.w))}</i></button>`).join("")}</div>
      ${g.files.length > 12 ? `<p class="evb-more">+ ${pl(g.files.length - 12, "ملف")} أصغر — كلها بدفتر الأغلاط</p>` : ""}
      <svg class="evb-str" aria-hidden="true"></svg>
      <div class="evb-open" hidden></div></section>`).join("")
    : `<p class="evb-empty">ماكو أغلاط مسجّلة هسه. كل ما تغلط بسؤال (بالبنك، الامتحان التجريبي، المايكروسكوب…) ينربط هنا بمحاضرته — وتعرف وين ضعفك.</p>`}
    <div class="evb-foot"><button type="button" class="btn" data-mb>📕 دفتر الأغلاط كامل</button></div>`;
  el.onclick = (e) => {
    if (e.target.closest("[data-mb]")) return MB.open();
    const rv = e.target.closest("[data-rv]"); if (rv) { const [gi, fi] = rv.dataset.rv.split(":").map(Number); const f = G[gi] && G[gi].files[fi]; if (f) review(f.L, f.tag === "—" ? nameOf(G[gi].sk) : f.tag); return; }
    const b = e.target.closest("[data-f]"); if (!b) return;
    const [gi, fi] = b.dataset.f.split(":").map(Number), f = G[gi] && G[gi].files[fi], box = b.closest(".evb-case").querySelector(".evb-open");
    const was = b.getAttribute("aria-expanded") === "true";
    el.querySelectorAll(".evb-file[aria-expanded=true]").forEach((x) => x.setAttribute("aria-expanded", "false")); el.querySelectorAll(".evb-open").forEach((x) => (x.hidden = true));
    if (!was && f) {
      b.setAttribute("aria-expanded", "true");
      const can = f.L.filter((x) => Array.isArray(x.o) && x.o.length > 1).length;
      box.innerHTML = `<b dir="auto" class="evb-ot">${esc(f.tag === "—" ? "بدون محاضرة" : f.tag)}</b><ol>${f.L.slice(0, 8).map((x) => `<li dir="auto"><i>${SRC[x.src] || "📕"}</i>${esc(clip(x.q, 110))}${x.w > 1 ? ` <em>×${x.w}</em>` : ""}</li>`).join("")}</ol>${f.L.length > 8 ? `<p class="evb-more">و${pl(f.L.length - 8, "غلطة")} ثانية</p>` : ""}
        <div class="evb-oa">${can ? `<button type="button" class="btn primary" data-rv="${gi}:${fi}">🧵 راجع هالملف (${can})</button>` : ""}<button type="button" class="btn" data-mb>📕 بدفتر الأغلاط</button></div>`;
      box.hidden = false; setTimeout(() => box.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60);
    }
    strings(el);
  };
  strings(el);
  // الخيوط تنرسم بعد ما الورقة تستقر (وبعد أي تغيير بالحجم)
  [80, 420].forEach((ms) => setTimeout(() => strings(el), ms));
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => strings(el)); ro.observe(el); }
}
// 🧵 الخيوط: من دبوس المادة لكل ملف — منحنية شوية (مثل خيط حقيقي)، وثخنها حسب الأغلاط
function strings(el) {
  if (!el || !el.isConnected) return;
  el.querySelectorAll(".evb-case").forEach((c) => {
    const svg = c.querySelector(".evb-str"), pin = c.querySelector(".evb-pin i"); if (!svg || !pin) return;
    const R = c.getBoundingClientRect(), p = pin.getBoundingClientRect(), x0 = p.left + p.width / 2 - R.left, y0 = p.top + p.height / 2 - R.top;
    svg.setAttribute("viewBox", `0 0 ${Math.max(1, R.width)} ${Math.max(1, R.height)}`); svg.setAttribute("width", R.width); svg.setAttribute("height", R.height);
    svg.innerHTML = [...c.querySelectorAll(".evb-file")].map((f) => {
      const t = f.querySelector(".evb-tack").getBoundingClientRect(), x1 = t.left + t.width / 2 - R.left, y1 = t.top + t.height / 2 - R.top;
      const w = Math.min(12, (f.querySelector(".evb-tal") || { textContent: "" }).textContent.length), sag = 14 + Math.hypot(x1 - x0, y1 - y0) * 0.08;
      return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} Q${((x0 + x1) / 2).toFixed(1)} ${(Math.max(y0, y1) + sag).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}" stroke-width="${(1 + Math.min(2.8, w * 0.28)).toFixed(2)}"/>`;
    }).join("");
  });
}
// مراجعة ملف: اختبار على أغلاطه بس — كل جواب يحدّث صندوقها بدفتر الأغلاط، وغلطات البنك تنحسب بتقدّم البنك
async function review(L, title) {
  const qs = L.filter((x) => Array.isArray(x.o) && x.o.length > 1).map((x) => ({ id: String(x.id).replace(/^qb:/, ""), q: x.q, o: x.o, a: +x.ai || 0, x: x.x || "", lecTitle: x.tag || "", b: x.bid || "", ...(x.img ? { img: x.img } : {}), _mid: x.id, _qb: x.src === "qb" }));
  if (!qs.length) { toast("أغلاط هالملف تنراجع بدفتر الأغلاط"); return MB.open(); }
  const Q = await import("./qbank.js");
  Q.quiz(qs, { title: "🧵 " + clip(title, 50), practice: true, track: false, onDone: ({ items }) => items.forEach((it) => {
    if (it.pick == null) return; const ok = it.pick === it.q.a;
    try { MB.grade(it.q._mid, ok); if (it.q._qb && it.q.b) Q.recordAnswer(it.q.id, it.q.b, ok); } catch {}
  }) });
}
