// 🎯 «أشّر واشرح» (حسن 26/12: «زر… يطلع لي فد رمز… احركه اوديه على المكان… اشر هذا المكان سواء كلمة كلمتين جملة… وهو راح يشرح لي هذا الجزء»
//    — م26 أصغر تجربة: خانة الامتحان بس، مراجعة 31/12). زر 🎯 بصف 🔊 🌐 🧒 ← دائرة تتحرك بالإصبع:
//    ١) حرّكها لأول كلمة ما فاهمها (السهم فوگ الإصبع حتى الإصبع ما يغطي الكلام) ← تشيل إصبعك = الكلمة تتأشّر
//    ٢) اسحبها مرة ثانية لحد آخر كلمة (كلمة، كلمتين، جملة…) ← تشيل إصبعك = شرح 🧒 لهالجزئية بالذات، ويا جملتها حتى يفهم معناها
//    الشرح نفسه = eli.js (نفس الحد اليومي ونفس «✨ ذكاء اصطناعي»)، بلا ولا قراءة جديدة. ما يشتغل على أي مكان [data-noeli] (أسماء/درجات).
import { esc } from "./ui.js";

const SCOPE = "#pxapp #pxk", NO = "[data-noeli], .eli-card, .trl-card, .zb-card, button, input, textarea, select, .stn-bar, .pa-tabs";
const WCH = /[A-Za-z0-9\u00B5\u00C0-\u024F\u0370-\u03FF\u0600-\u06FF'’\-+]/;
const TIP = 46;   // السهم فوگ الإصبع (px)
let L = null;     // { lay, mk, bar, hl, ph: "move"|"mark", a: {n,o}, f: {n,o}, root, drag, raf, vy }

/* ---------- الزر (من pathx: TRL.extra) ---------- */
export function addTo(row) {
  if (!row || row.querySelector(":scope > .pt-go") || !row.closest(SCOPE)) return;
  const b = document.createElement("button"); b.type = "button"; b.className = "pt-go"; b.setAttribute("aria-label", "أشّر على الكلام اللي ما فاهمه — ويطلع شرحه");
  b.title = "أشّر واشرح"; b.innerHTML = `<span aria-hidden="true">🎯</span><i>أشّر</i>`;
  b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); start(row.parentElement); };
  row.appendChild(b);
}

/* ---------- الكلمة تحت نقطة ---------- */
function caretAt(x, y) {
  let n = null, o = 0;
  if (document.caretPositionFromPoint) { const c = document.caretPositionFromPoint(x, y); if (c) { n = c.offsetNode; o = c.offset; } }
  else if (document.caretRangeFromPoint) { const r = document.caretRangeFromPoint(x, y); if (r) { n = r.startContainer; o = r.startOffset; } }
  if (!n || n.nodeType !== 3 || !L) return null;
  const el = n.parentElement; if (!el || !el.closest(SCOPE) || el.closest(NO)) return null;
  const r = document.createRange(); r.selectNodeContents(n); const b = [...r.getClientRects()].some((q) => x >= q.left - 2 && x <= q.right + 2 && y >= q.top - 2 && y <= q.bottom + 2);
  return b ? { n, o: Math.min(o, n.data.length) } : null;
}
function word(p) {   // ← { n, s, e } حدود الكلمة
  const t = p.n.data; let s = p.o, e = p.o;
  if (s >= t.length || !WCH.test(t[s])) { if (s > 0 && WCH.test(t[s - 1])) s = e = s - 1; else return null; }
  while (s > 0 && WCH.test(t[s - 1])) s--;
  while (e < t.length && WCH.test(t[e])) e++;
  return { n: p.n, s, e };
}
function rangeOf(a, f) {
  const r = document.createRange();
  const before = a.n === f.n ? a.s <= f.s : !!(a.n.compareDocumentPosition(f.n) & Node.DOCUMENT_POSITION_FOLLOWING);
  const [x, y] = before ? [a, f] : [f, a];
  r.setStart(x.n, x.s); r.setEnd(y.n, y.e); return r;
}
const clean = (s) => String(s || "").replace(/\s+/g, " ").trim();

/* ---------- الرسم ---------- */
function paint() {
  if (!L) return;
  const r = L.a ? rangeOf(L.a, L.f || L.a) : L.hov ? rangeOf(L.hov, L.hov) : null;
  L.hl.innerHTML = r ? [...r.getClientRects()].filter((q) => q.width > 1).map((q) => `<i class="${L.a ? "" : "pt-hov"}" style="left:${q.left - 2}px;top:${q.top - 1}px;width:${q.width + 4}px;height:${q.height + 2}px"></i>`).join("") : "";
}
function place(x, y) { L.x = x; L.y = y; L.mk.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; }
function say() {
  const m = L.bar.querySelector(".pt-msg"), go = L.bar.querySelector(".pt-ex");
  m.textContent = L.ph === "move" ? "حرّك الدائرة لأول كلمة ما فاهمها، وشيل إصبعك" : "هسة اسحبها لحد آخر كلمة — أو اشرح هالكلمة بس";
  go.hidden = L.ph !== "mark";
}

/* ---------- البداية والنهاية ---------- */
export function start(card) {
  stop();
  const root = document.querySelector(SCOPE); if (!root) return;
  const lay = document.createElement("div"); lay.id = "ptx"; lay.setAttribute("role", "dialog"); lay.setAttribute("aria-label", "أشّر واشرح");
  lay.innerHTML = `<div class="pt-hl" aria-hidden="true"></div>
    <div class="pt-mk" aria-label="الدائرة — اسحبها بإصبعك"><b class="pt-tip"></b><span class="pt-ring">🎯</span></div>
    <div class="pt-bar"><p class="pt-msg"></p><button type="button" class="pt-ex">🧒 اشرحها</button><button type="button" class="pt-x" aria-label="طلّع من التأشير">✕</button></div>`;
  document.body.appendChild(lay);
  L = { lay, root, mk: lay.querySelector(".pt-mk"), bar: lay.querySelector(".pt-bar"), hl: lay.querySelector(".pt-hl"), ph: "move", a: null, f: null, hov: null, card };
  // أول مكان: فوگ أول كلام بالبطاقة (أو نص الشاشة)
  const t = card && [...card.querySelectorAll("li, p, .pk-f, h3, h4")].find((e) => !e.closest(NO) && clean(e.textContent).length > 3), q = t && t.getBoundingClientRect();
  const vh = innerHeight;
  place(q && q.top > 60 && q.top < vh - 160 ? Math.min(innerWidth - 40, Math.max(40, q.left + 40)) : innerWidth / 2, q && q.top > 60 && q.top < vh - 160 ? q.top + q.height / 2 + TIP : vh * 0.55);
  say(); bind(); requestAnimationFrame(() => lay.classList.add("on"));
  try { navigator.vibrate && navigator.vibrate(8); } catch {}
}
export function stop() {
  if (!L) return;
  cancelAnimationFrame(L.raf); L.root.removeEventListener("scroll", paint);
  removeEventListener("popstate", stop); removeEventListener("resize", paint);
  L.lay.remove(); L = null;
}
function bind() {
  const mk = L.mk;
  mk.addEventListener("pointerdown", (e) => {
    e.preventDefault(); mk.setPointerCapture(e.pointerId);
    L.drag = { id: e.pointerId, dx: L.x - e.clientX, dy: L.y - e.clientY, moved: false };
    if (L.ph === "mark") L.f = L.a;
    mk.classList.add("dn"); loop();
  });
  mk.addEventListener("pointermove", (e) => {
    const d = L && L.drag; if (!d || e.pointerId !== d.id) return;
    const x = e.clientX + d.dx, y = e.clientY + d.dy; d.moved = true; place(x, y);
    const p = caretAt(x, y - TIP), w = p && word(p);
    if (L.ph === "move") L.hov = w; else if (w) L.f = w;
    L.vy = y < 110 ? -14 : y > innerHeight - 150 ? 14 : 0;   // التمرير وحده قرب الحافة
    paint();
  });
  const up = (e) => {
    const d = L && L.drag; if (!d || e.pointerId !== d.id) return;
    L.drag = null; mk.classList.remove("dn"); L.vy = 0;
    if (L.ph === "move") { if (L.hov) { L.a = L.f = L.hov; L.hov = null; L.ph = "mark"; say(); paint(); try { navigator.vibrate && navigator.vibrate(8); } catch {} } return; }
    if (d.moved && L.f) explain();
  };
  mk.addEventListener("pointerup", up); mk.addEventListener("pointercancel", up);
  L.bar.querySelector(".pt-x").onclick = stop;
  L.bar.querySelector(".pt-ex").onclick = () => { if (L.a) explain(); };
  L.root.addEventListener("scroll", paint, { passive: true });
  addEventListener("popstate", stop); addEventListener("resize", paint);
}
function loop() {
  if (!L) return;
  cancelAnimationFrame(L.raf);
  const t = () => { if (!L || !L.drag) return; if (L.vy) { L.root.scrollTop += L.vy; const p = caretAt(L.x, L.y - TIP), w = p && word(p); if (L.ph === "mark" && w) L.f = w; else if (L.ph === "move") L.hov = w; paint(); } L.raf = requestAnimationFrame(t); };
  L.raf = requestAnimationFrame(t);
}

/* ---------- الشرح ---------- */
// الجملة اللي بيها الجزء: نص أقرب سطر/حقل، ومنه الجملة (لحد . ; ؟) — حتى الشرح يعرف معنى الجزء بمكانه
function sentenceOf(r, part) {
  const n = r.commonAncestorContainer, el = (n.nodeType === 1 ? n : n.parentElement).closest("li, p, .pk-f, td, dd, .px-li, article") || n.parentElement;
  const all = clean(el.textContent); if (all.length <= 280) return all;
  const i = all.indexOf(part); if (i < 0) return all.slice(0, 280);
  const s = Math.max(all.lastIndexOf(". ", i) + 1, all.lastIndexOf("; ", i) + 1, 0), e0 = all.slice(i + part.length).search(/[.;](?:\s|$)/);
  return clean(all.slice(s, e0 < 0 ? all.length : i + part.length + e0 + 1)).slice(0, 400);
}
async function explain() {
  if (!L || !L.a) return;
  const r = rangeOf(L.a, L.f || L.a), part = clean(r.toString()).slice(0, 600); if (!part) return;
  const sent = sentenceOf(r, part), cx = (r.startContainer.parentElement || L.root).closest("[data-eli-ctx]");
  const whole = sent.length <= part.length + 3;
  const text = whole ? part : `Sentence: ${sent}\nThe student marked only this part and does not understand it: «${part}»\nExplain only the marked part, with the meaning it has in this sentence.`;
  stop();
  const E = await import("./eli.js");
  E.pop({ text, ctx: cx ? cx.dataset.eliCtx : "", kind: "sel" }, { src: `🎯 ${part.length > 200 ? part.slice(0, 200) + "…" : part}` });
}
export const _t = { word, rangeOf, sentenceOf, esc };   // للتجربة
