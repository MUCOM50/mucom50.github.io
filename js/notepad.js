// ✏️ «ورقة الملاحظات» (📚 الدراسة، حسن 17/12 — م26 أصغر تجربة، استثناء من التجميد)
// ورقة من «دفتري» تطوف فوگ وضع الامتحان ووضع الدراسة حتى الطالب يكتب وهو يقرا («اكدر اكبرها واصغرها علمود اكتب اثناء ما اقرا»).
//  • نفس تخزين «دفتري» بالتلفون (inkdb: ink + docs): دفتر «📝 ملاحظات · المادة» بـ«مكتبتي»، صفحات A4 مسطّرة، والخطوط بنفس
//    عناصر «دفتري» ({ id, t: "s", k, c, w, d }) ونفس رسمها (inkdraw.strokeTo) — فينفتح بعدين بـ«دفتري» كامل. ولا شي على Firebase.
//  • التابلت (700px وفوگ): نافذة تتسحب من شريطها وتكبر وتصغر من زاويتها · التلفون: ورقة تحت يتغيّر طولها من شريطها.
//    المكان والحجم ينحفظون بالجهاز (mucom50.npad). «—» يصغّرها لزر «✏️ ملاحظاتي».
//  • القلم يكتب والإصبع يمرّر (من ينشاف قلم)، وبلا قلم الإصبع يكتب وإصبعين يمرّرون. قلم · ممحاة (وزر ممحاة القلم) · تراجع · صفحات.
import * as DB from "./inkdb.js";
import { touches } from "./inkgeo.js";
import { strokeTo } from "./inkdraw.js";

const LS = "mucom50.npad", PAGE = DB.A4, LINE = 24, INK = "#1f2a44", PW = 2.2, ER = 7;
const PH = () => innerWidth < 700;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r2 = (v) => Math.round(v * 100) / 100;
const geo = () => { try { return JSON.parse(localStorage.getItem(LS) || "{}") || {}; } catch { return {}; } };
const setGeo = (o) => { try { localStorage.setItem(LS, JSON.stringify({ ...geo(), ...o })); } catch {} };
const penSeen = () => { try { return localStorage.getItem(LS + ".pen") === "1"; } catch { return false; } };
const IC = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
export const PEN = IC('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>');
const IK = {
  pen: PEN,
  erase: IC('<path d="m7 21-4.3-4.3a2.4 2.4 0 0 1 0-3.4l9.6-9.6a2.4 2.4 0 0 1 3.4 0l5.6 5.6a2.4 2.4 0 0 1 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>'),
  undo: IC('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
  prev: IC('<path d="m9 18 6-6-6-6"/>'), next: IC('<path d="m15 18-6-6 6-6"/>'),
  add: IC('<path d="M12 5v14M5 12h14"/>'), min: IC('<path d="M5 12h14"/>'), x: IC('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'),
};
const TL = [["pen", "قلم"], ["erase", "ممحاة"], ["undo", "تراجع"], ["prev", "الصفحة اللي قبل"], ["pn"], ["next", "الصفحة اللي بعد"], ["add", "صفحة جديدة"], ["min", "صغّرها"], ["x", "سدّها"]];
let W = null, PILL = null, S = null, saveT = 0;

const page = () => S.rec.order[S.pg];
const els = (id = page()) => (S.rec.p[id] = S.rec.p[id] || []);
const cv = () => W.querySelectorAll(".np-pg canvas");
const ctx = (c) => { const g = c.getContext("2d"), d = +c.dataset.dpr || 1; g.setTransform(d, 0, 0, d, 0, 0); return g; };

// يفتح ورقة المادة (id: «px.<خانة>» أو «sm.<مادة>»)، أو يسدها إذا هي نفسها مفتوحة
export async function toggle(o) { if (W && !W.hidden && S && S.key === keyOf(o.id)) return hide(); return open(o); }
const keyOf = (id) => "nb:pad." + String(id || "study").replace(/[^\w.-]+/g, "_").slice(0, 60);
export async function open({ id, title = "", subj = "" } = {}) {
  const key = keyOf(id), t = `📝 ملاحظات · ${title || "الدراسة"}`.slice(0, 80);
  mount(); pill(false); W.hidden = false; setGeo({ min: 0 }); place(); W.querySelector(".np-t").textContent = "📝 " + (title || "ملاحظاتي");   // الإطار فوراً
  await flush();
  let rec = await DB.get("ink", key).catch(() => null);
  if (!rec || !Array.isArray(rec.order) || !rec.order.length) { const pid = "x" + DB.newId(); rec = { v: 2, order: [pid], xp: { [pid]: { t: "lined", w: PAGE[0], h: PAGE[1] } }, p: {}, bm: {}, last: pid, at: Date.now() }; }
  rec.xp = rec.xp || {}; rec.p = rec.p || {};
  S = { key, title: t, label: "📝 " + (title || "ملاحظاتي"), subj: subj || title || "", rec, pg: Math.max(0, rec.order.indexOf(rec.last)), undo: [], tool: (S && S.tool) || "pen", dirty: false };
  if (!W.hidden) paint();
}
export function hide() { if (!W) return; flush(); W.hidden = true; pill(false); }
export const isOpen = () => !!(W && !W.hidden);

function mount() {
  if (W && W.isConnected) return;
  css();
  W = document.createElement("div"); W.id = "npad"; W.className = "np"; W.hidden = true;
  W.setAttribute("role", "dialog"); W.setAttribute("aria-label", "ورقة الملاحظات");
  W.innerHTML = `<div class="np-bar"><span class="np-grip" aria-hidden="true"></span><b class="np-t"></b><span class="np-tools">${TL.map(([k, t]) => (k === "pn" ? `<small class="np-pn"></small>` : `<button type="button" data-np="${k}" aria-label="${t}" title="${t}">${IK[k]}</button>`)).join("")}</span></div>
    <div class="np-sc"><div class="np-pg"><canvas class="np-c0"></canvas><canvas class="np-c1"></canvas></div></div>
    <div class="np-rz" aria-hidden="true"></div>`;
  document.body.appendChild(W);
  PILL = document.createElement("button"); PILL.type = "button"; PILL.className = "np-pill"; PILL.hidden = true;
  PILL.innerHTML = `${PEN}<span>ملاحظاتي</span>`;
  PILL.onclick = () => { pill(false); W.hidden = false; setGeo({ min: 0 }); place(); paint(); };
  document.body.appendChild(PILL);
  W.addEventListener("click", (e) => { const b = e.target.closest("[data-np]"); if (b) act(b.dataset.np); });
  // الشريط: يسحب النافذة (التابلت) أو يغيّر طول الورقة (التلفون) · الزاوية: تكبير وتصغير
  drag(W.querySelector(".np-bar"), (dx, dy, st) => {
    if (PH()) { const h = Math.round(clamp(st.h - dy, 180, innerHeight * 0.85)); W.style.height = h + "px"; return { ph: h }; }
    const x = Math.round(clamp(st.x + dx, 8, innerWidth - st.w - 8)), y = Math.round(clamp(st.y + dy, 8, innerHeight - st.h - 8));
    W.style.left = x + "px"; W.style.top = y + "px"; return { x, y };
  });
  drag(W.querySelector(".np-rz"), (dx, dy, st) => {
    const w = Math.round(clamp(st.w - dx, 260, st.x + st.w - 8)), h = Math.round(clamp(st.h + dy, 220, innerHeight - st.y - 8)), x = Math.round(st.x + st.w - w);
    Object.assign(W.style, { left: x + "px", width: w + "px", height: h + "px" }); return { x, w, h };
  });
  ink(W.querySelector(".np-sc"));
  addEventListener("resize", () => { if (W && !W.hidden) { place(); paint(); } });
  document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); });
}
function drag(el, fn) {
  el.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button") || W.hidden) return;
    e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch {}
    const r = W.getBoundingClientRect(), st = { x: r.left, y: r.top, w: r.width, h: r.height }, x0 = e.clientX, y0 = e.clientY; let last = null;
    const mv = (ev) => { last = fn(ev.clientX - x0, ev.clientY - y0, st); };
    const up = () => { el.removeEventListener("pointermove", mv); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); if (last) { setGeo(last); paint(); } };
    el.addEventListener("pointermove", mv); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  });
}
// فوگ الخانة ووضع الدراسة (أعلى منهم بوحدة، و54 بالقليلة — تحت 🧒 «اشرحلي» 55)
function z() { const v = Math.max(54, ...[...document.querySelectorAll("#pxapp, #study")].map((e) => (+getComputedStyle(e).zIndex || 0) + 1)); W.style.zIndex = v; PILL.style.zIndex = v; }
function place() {
  const g = geo(), vw = innerWidth, vh = innerHeight;
  W.classList.toggle("np-ph", PH());
  if (PH()) Object.assign(W.style, { left: "0px", right: "0px", top: "", bottom: "0px", width: "", height: Math.round(clamp(g.ph || vh * 0.45, 180, vh * 0.85)) + "px" });
  else {
    const w = Math.round(clamp(g.w || Math.min(440, vw * 0.46), 260, vw - 16)), h = Math.round(clamp(g.h || Math.min(560, vh * 0.62), 220, vh - 16));
    const x = Math.round(clamp(g.x ?? vw - w - 16, 8, vw - w - 8)), y = Math.round(clamp(g.y ?? 72, 8, vh - h - 8));
    Object.assign(W.style, { left: x + "px", top: y + "px", right: "", bottom: "", width: w + "px", height: h + "px" });
  }
  z();
}
function pill(on) { if (!PILL) return; PILL.hidden = !on; if (on) z(); }
function tools() { W.querySelectorAll("[data-np=pen],[data-np=erase]").forEach((b) => b.classList.toggle("on", b.dataset.np === S.tool)); }
// الصفحة بعرض الورقة (k = بكسل لكل نقطة) — الخطوط بنقاط الصفحة مثل «دفتري»
function paint() {
  if (!S || !W || W.hidden) return;
  const sc = W.querySelector(".np-sc"), pg = W.querySelector(".np-pg"), xp = S.rec.xp[page()] || { w: PAGE[0], h: PAGE[1] };
  const cw = sc.clientWidth || 1, k = (S.k = cw / (xp.w || PAGE[0])), ch = Math.round((xp.h || PAGE[1]) * k), dpr = Math.min(2, devicePixelRatio || 1);
  pg.style.height = ch + "px"; pg.style.setProperty("--ln", LINE * k + "px");
  for (const c of cv()) { c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); c.style.width = cw + "px"; c.style.height = ch + "px"; c.dataset.dpr = dpr; }
  redraw();
  W.querySelector(".np-t").textContent = S.label;
  W.querySelector(".np-pn").textContent = `${S.pg + 1}/${S.rec.order.length}`;
  W.querySelector("[data-np=prev]").disabled = S.pg <= 0; W.querySelector("[data-np=next]").disabled = S.pg >= S.rec.order.length - 1;
  sc.classList.toggle("fd", !penSeen()); tools();
}
function redraw() {
  const c = cv()[0], g = ctx(c); g.clearRect(0, 0, c.width, c.height);
  for (const it of els()) if (it.t === "s") strokeTo(g, it, S.k);
}
function act(a) {
  if (!S) return;
  if (a === "pen" || a === "erase") { S.tool = a; return tools(); }
  if (a === "undo") return undo();
  if (a === "prev" || a === "next") { const n = S.pg + (a === "next" ? 1 : -1); if (n >= 0 && n < S.rec.order.length) { S.pg = n; W.querySelector(".np-sc").scrollTop = 0; paint(); } return; }
  if (a === "add") {
    const id = "x" + DB.newId(); S.rec.order.splice(S.pg + 1, 0, id); S.rec.xp[id] = { t: "lined", w: PAGE[0], h: PAGE[1] };
    S.pg++; S.undo.push({ page: id }); W.querySelector(".np-sc").scrollTop = 0; paint(); return save();
  }
  if (a === "min") { flush(); W.hidden = true; pill(true); setGeo({ min: 1 }); return; }
  if (a === "x") hide();
}
function undo() {
  const o = S.undo.pop(); if (!o) return;
  if (o.add) { const L = S.rec.p[o.pg] || [], i = L.findIndex((x) => x.id === o.add.id); if (i >= 0) L.splice(i, 1); S.pg = Math.max(0, S.rec.order.indexOf(o.pg)); }
  else if (o.del) { const L = (S.rec.p[o.pg] = S.rec.p[o.pg] || []); for (const [i, el] of o.del.slice().reverse()) L.splice(Math.min(i, L.length), 0, el); S.pg = Math.max(0, S.rec.order.indexOf(o.pg)); }
  else if (o.page) { const i = S.rec.order.indexOf(o.page); if (i >= 0 && !(S.rec.p[o.page] || []).length && S.rec.order.length > 1) { S.rec.order.splice(i, 1); delete S.rec.xp[o.page]; delete S.rec.p[o.page]; S.pg = Math.min(S.pg, S.rec.order.length - 1); } }
  paint(); save();
}
// الكتابة: قلم/فأرة/إصبع (بلا قلم) · إصبعين = تمرير · الممحاة تشيل الخط كله (مثل ممحاة الخطوط بـ«دفتري»)
function ink(sc) {
  const c1 = sc.querySelector(".np-c1"), T = new Map(); let cur = null, pan = null;
  const pt = (e) => { const r = c1.getBoundingClientRect(); return [(e.clientX - r.left) / S.k, (e.clientY - r.top) / S.k]; };
  const avg = () => [...T.values()].reduce((a, b) => a + b, 0) / (T.size || 1);
  const pr = (e) => r2(e.pointerType === "pen" ? e.pressure || 0.5 : 0.5);
  const live = () => { const g = ctx(c1); g.clearRect(0, 0, c1.width, c1.height); if (cur && cur.el) strokeTo(g, cur.el, S.k); };
  const erase = (q) => {   // على طول الطريق من النقطة اللي قبل (حتى المسحة السريعة ما تفوّت خط) · الشايل بترتيبه حتى التراجع يرجّعه بمكانه
    const lp = cur.lp || q, dx = q[0] - lp[0], dy = q[1] - lp[1], n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (ER / 2))), L = els(); let hit = false; cur.lp = q;
    for (let s = 1; s <= n; s++) { const x = lp[0] + (dx * s) / n, y = lp[1] + (dy * s) / n; for (let i = L.length - 1; i >= 0; i--) if (L[i].t === "s" && touches(L[i], x, y, ER)) { cur.del.push([i, L.splice(i, 1)[0]]); hit = true; } }
    if (hit) redraw();
  };
  c1.addEventListener("pointerdown", (e) => {
    if (!S) return;
    if (e.pointerType === "pen" && !penSeen()) { try { localStorage.setItem(LS + ".pen", "1"); } catch {} sc.classList.remove("fd"); }
    if (e.pointerType === "touch") {
      if (penSeen()) return;   // ويا القلم: الإصبع يمرّر (النظام)
      T.set(e.pointerId, e.clientY);
      if (T.size >= 2) { if (cur) { cur = null; live(); } pan = { y: avg(), top: sc.scrollTop }; return; }
    }
    e.preventDefault(); try { c1.setPointerCapture(e.pointerId); } catch {}
    if (S.tool === "erase" || e.buttons & 32) { cur = { id: e.pointerId, er: true, del: [] }; erase(pt(e)); return; }
    const [x, y] = pt(e);
    cur = { id: e.pointerId, el: { id: DB.newId(), t: "s", k: e.pointerType === "pen" ? "fp" : "pen", c: INK, w: PW, d: [r2(x), r2(y), pr(e)] } };
    live();
  });
  c1.addEventListener("pointermove", (e) => {
    if (T.has(e.pointerId)) T.set(e.pointerId, e.clientY);
    if (pan && T.size >= 2) { sc.scrollTop = pan.top - (avg() - pan.y); return; }
    if (!cur || cur.id !== e.pointerId) return;
    const evs = (e.getCoalescedEvents && e.getCoalescedEvents()) || [];
    for (const ev of evs.length ? evs : [e]) {
      if (cur.er) { erase(pt(ev)); continue; }
      const [x, y] = pt(ev), d = cur.el.d;
      if (Math.hypot(x - d[d.length - 3], y - d[d.length - 2]) >= 0.6) d.push(r2(x), r2(y), pr(ev));
    }
    if (!cur.er) live();
  });
  const end = (e) => {
    T.delete(e.pointerId); if (T.size < 2) pan = null;
    if (!cur || cur.id !== e.pointerId) return;
    const c = cur; cur = null; live();
    if (c.er) { if (c.del.length) { S.undo.push({ del: c.del, pg: page() }); save(); } return; }
    els().push(c.el); S.undo.push({ add: c.el, pg: page() });
    strokeTo(ctx(cv()[0]), c.el, S.k); save();
  };
  c1.addEventListener("pointerup", end); c1.addEventListener("pointercancel", end);
}
// الحفظ بـ«دفتري» (بعد ما يوگف شوية، وأكيد وقت التصغير والسد والطلعة)
function save() { if (!S) return; S.dirty = true; clearTimeout(saveT); saveT = setTimeout(flush, 600); }
async function flush() {
  clearTimeout(saveT); saveT = 0;
  if (!S || !S.dirty) return;
  const s = S; s.dirty = false; s.rec.at = Date.now(); s.rec.last = s.rec.order[s.pg];
  try {
    await DB.put("ink", s.key, s.rec);
    await DB.touch(s.key, { kind: "notebook", title: s.title, sub: s.subj ? `دفتر · ${s.subj}` : "دفتر", paper: "lined", subj: s.subj, pages: s.rec.order.length });
  } catch (e) { s.dirty = true; console.warn("npad", e); }
}
export const _flush = flush;   // للتجربة

function css() {
  if (document.getElementById("np-css")) return;
  const s = document.createElement("style"); s.id = "np-css";
  s.textContent = `.np{container-type:inline-size;position:fixed;display:flex;flex-direction:column;background:var(--card,#fff);color:var(--ink,#1f2328);border:1px solid color-mix(in srgb,currentColor 16%,transparent);border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.28);overflow:hidden;direction:rtl}
.np[hidden],.np-pill[hidden]{display:none!important}
.np-bar{display:flex;align-items:center;gap:4px;padding:5px 8px;min-height:2.9rem;border-bottom:1px solid color-mix(in srgb,currentColor 12%,transparent);touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}
.np-grip{width:20px;height:4px;border-radius:9px;background:color-mix(in srgb,currentColor 30%,transparent);flex:none}
.np-t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.76rem;font-weight:800}
.np-tools{display:flex;align-items:center;gap:1px;flex:none}
.np-tools button{display:grid;place-items:center;width:2.1rem;height:2.1rem;border:0;border-radius:9px;background:transparent;color:inherit;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
.np-tools svg,.pa-np svg,.np-pill svg{width:1.1rem;height:1.1rem;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.np-tools button.on{background:color-mix(in srgb,var(--pa-acc,#c9a227) 24%,transparent)}
.np-tools button:disabled{opacity:.3}
.np-pn{font-size:.68rem;font-weight:800;min-width:2.2em;text-align:center;opacity:.7}
.np-sc{position:relative;flex:1;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;background:#e8e4dc;touch-action:pan-y}
.np-sc.fd{touch-action:none}
.np-pg{position:relative;background-color:#fffdf8;background-image:repeating-linear-gradient(to bottom,transparent 0,transparent calc(var(--ln) - 1px),rgba(70,110,190,.18) calc(var(--ln) - 1px),rgba(70,110,190,.18) var(--ln))}
.np-pg canvas{position:absolute;left:0;top:0;display:block}.np-c0{pointer-events:none}
.np-rz{position:absolute;left:0;bottom:0;width:26px;height:26px;cursor:nesw-resize;touch-action:none;background:linear-gradient(225deg,transparent 52%,color-mix(in srgb,currentColor 40%,transparent) 52% 60%,transparent 60% 70%,color-mix(in srgb,currentColor 40%,transparent) 70% 78%,transparent 78%)}
.np.np-ph{border-radius:16px 16px 0 0;border-bottom:0}.np.np-ph .np-bar{cursor:ns-resize}.np.np-ph .np-rz{display:none}
.np-pill{position:fixed;left:12px;bottom:calc(84px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:6px;padding:9px 14px;border:0;border-radius:999px;background:var(--ink,#1f2328);color:var(--card,#fff);font:inherit;font-size:.8rem;font-weight:800;box-shadow:0 8px 24px rgba(0,0,0,.25);cursor:pointer}
.pa-np{display:grid;place-items:center;width:2.4rem;height:2.4rem;flex:none;border:1px solid color-mix(in srgb,currentColor 16%,transparent);border-radius:50%;background:transparent;color:inherit;padding:0;cursor:pointer}
.pa-acts{display:flex;align-items:center;gap:8px}
@container (max-width:520px){.np-t{display:none}}`;   // ورقة ضيقة: الأدوات بس (العنوان بـ«مكتبتي»)
  document.head.appendChild(s);
}
css();
