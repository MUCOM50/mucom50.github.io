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
const PH = () => innerWidth < 700, MW = 280, MH = 220, PALM = 450;
const big = (e) => Math.max(e.width || 0, e.height || 0) > 80;   // راحة اليد (مساحة لمس جبيرة)
const HD = ["n", "s", "e", "w", "ne", "nw", "se", "sw"];   // مقابض المقاس: كل حافة وكل زاوية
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
let W = null, PILL = null, S = null, saveT = 0, penOn = false, penUp = 0, RZ = null;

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
export function hide() { if (!W) return; if (RZ) RZ.end(true); penOn = false; flush(); W.hidden = true; pill(false); }
export const isOpen = () => !!(W && !W.hidden);

function mount() {
  if (W && W.isConnected) return;
  css();
  W = document.createElement("div"); W.id = "npad"; W.className = "np"; W.hidden = true;
  W.setAttribute("role", "dialog"); W.setAttribute("aria-label", "ورقة الملاحظات");
  W.innerHTML = `<div class="np-bar"><span class="np-grip" aria-hidden="true"></span><b class="np-t"></b><span class="np-tools">${TL.map(([k, t]) => (k === "pn" ? `<small class="np-pn"></small>` : `<button type="button" data-np="${k}" aria-label="${t}" title="${t}">${IK[k]}</button>`)).join("")}</span></div>
    <div class="np-sc"><div class="np-pg"><canvas class="np-c0"></canvas><canvas class="np-c1"></canvas></div></div>
    ${HD.map((d) => `<i class="np-h np-h-${d}" data-h="${d}" aria-hidden="true"></i>`).join("")}`;
  document.body.appendChild(W);
  PILL = document.createElement("button"); PILL.type = "button"; PILL.className = "np-pill"; PILL.hidden = true;
  PILL.innerHTML = `${PEN}<span>ملاحظاتي</span>`;
  PILL.onclick = () => { pill(false); W.hidden = false; setGeo({ min: 0 }); place(); paint(); };
  document.body.appendChild(PILL);
  W.addEventListener("click", (e) => { const b = e.target.closest("[data-np]"); if (b) act(b.dataset.np); });
  // الشريط: يسحب النافذة (التابلت) أو يغيّر طول الورقة (التلفون) · الحواف والزوايا: الطول والعرض مثل ما يريد
  drag(W.querySelector(".np-bar"), (dx, dy, st) => {
    if (PH()) { const h = Math.round(clamp(st.h - dy, 180, innerHeight * 0.85)); W.style.height = h + "px"; return { ph: h }; }
    const x = Math.round(clamp(st.x + dx, 8, innerWidth - st.w - 8)), y = Math.round(clamp(st.y + dy, 8, innerHeight - st.h - 8));
    W.style.left = x + "px"; W.style.top = y + "px"; return { x, y };
  });
  W.querySelectorAll(".np-h").forEach((el) => drag(el, (dx, dy, st) => size(el.dataset.h, dx, dy, st)));
  ink(W.querySelector(".np-sc"));
  addEventListener("resize", () => { if (W && !W.hidden) { place(); paint(); } });
  document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); });
}
// سحب الشريط والمقابض · اللمس وقت القلم (أو بعده بشوية) أو بمساحة جبيرة = راحة يد ما تنحسب، ولو نزل القلم وهي تسحب ترجع النافذة مثل ما چانت
function drag(el, fn) {
  el.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button") || W.hidden) return;
    const touch = e.pointerType === "touch";
    if (touch && (penOn || performance.now() - penUp < PALM || big(e))) return;
    if (RZ) RZ.end(true);
    e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch {}
    const r = W.getBoundingClientRect(), st = { x: r.left, y: r.top, w: r.width, h: r.height }, x0 = e.clientX, y0 = e.clientY, id = e.pointerId, css0 = W.style.cssText;
    let last = null, go = !touch;
    const mv = (ev) => { if (ev.pointerId !== id) return; const dx = ev.clientX - x0, dy = ev.clientY - y0; if (!go && Math.hypot(dx, dy) < 5) return; go = true; W.classList.add("np-mv"); last = fn(dx, dy, st); };
    const end = (keep) => {
      el.removeEventListener("pointermove", mv); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up);
      RZ = null; W.classList.remove("np-mv");
      if (!keep) W.style.cssText = css0; else if (last) setGeo(last);
      paint();
    };
    const up = (ev) => { if (ev.pointerId === id) end(true); };
    RZ = { touch, end };
    el.addEventListener("pointermove", mv); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  });
}
// المقاس من أي حافة أو زاوية (e يمين، w يسار، n فوگ، s جوّا) — داخل الشاشة، وأصغر شي MW×MH
function size(d, dx, dy, st) {
  const vw = innerWidth, vh = innerHeight; let { x, y, w, h } = st;
  if (d.includes("e")) w = clamp(st.w + dx, MW, vw - 8 - st.x);
  if (d.includes("w")) { w = clamp(st.w - dx, MW, st.x + st.w - 8); x = st.x + st.w - w; }
  if (d.includes("s")) h = clamp(st.h + dy, MH, vh - 8 - st.y);
  if (d.includes("n")) { h = clamp(st.h - dy, MH, st.y + st.h - 8); y = st.y + st.h - h; }
  const g = { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) };
  Object.assign(W.style, { left: g.x + "px", top: g.y + "px", width: g.w + "px", height: g.h + "px" });
  paint(1); return g;
}
// فوگ الخانة ووضع الدراسة (أعلى منهم بوحدة، و54 بالقليلة — تحت 🧒 «اشرحلي» 55)
function z() { const v = Math.max(54, ...[...document.querySelectorAll("#pxapp, #study")].map((e) => (+getComputedStyle(e).zIndex || 0) + 1)); W.style.zIndex = v; PILL.style.zIndex = v; }
function place() {
  const g = geo(), vw = innerWidth, vh = innerHeight;
  W.classList.toggle("np-ph", PH());
  if (PH()) Object.assign(W.style, { left: "0px", right: "0px", top: "", bottom: "0px", width: "", height: Math.round(clamp(g.ph || vh * 0.45, 180, vh * 0.85)) + "px" });
  else {
    const w = Math.round(clamp(g.w || Math.min(440, vw * 0.46), MW, vw - 16)), h = Math.round(clamp(g.h || Math.min(560, vh * 0.62), MH, vh - 16));
    const x = Math.round(clamp(g.x ?? vw - w - 16, 8, vw - w - 8)), y = Math.round(clamp(g.y ?? 72, 8, vh - h - 8));
    Object.assign(W.style, { left: x + "px", top: y + "px", right: "", bottom: "", width: w + "px", height: h + "px" });
  }
  z();
}
function pill(on) { if (!PILL) return; PILL.hidden = !on; if (on) z(); }
function tools() { W.querySelectorAll("[data-np=pen],[data-np=erase]").forEach((b) => b.classList.toggle("on", b.dataset.np === S.tool)); }
// الصفحة بعرض الورقة (k = بكسل لكل نقطة) — الخطوط بنقاط الصفحة مثل «دفتري» · live: أثناء تغيير المقاس (المقاس بس، والرسم الحاد بعد ما يترك)
function paint(live) {
  if (!S || !W || W.hidden) return;
  const sc = W.querySelector(".np-sc"), pg = W.querySelector(".np-pg"), xp = S.rec.xp[page()] || { w: PAGE[0], h: PAGE[1] };
  const cw = sc.clientWidth || 1, k = cw / (xp.w || PAGE[0]), ch = Math.round((xp.h || PAGE[1]) * k), oh = pg.offsetHeight, top = sc.scrollTop;
  pg.style.height = ch + "px"; pg.style.setProperty("--ln", LINE * k + "px");
  for (const c of cv()) { c.style.width = cw + "px"; c.style.height = ch + "px"; }
  if (oh && oh !== ch) sc.scrollTop = (top * ch) / oh;   // نفس المكان بالورقة بعد ما يتغيّر عرضها
  if (live) return;
  const dpr = Math.min(2, devicePixelRatio || 1); S.k = k;
  for (const c of cv()) { c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); c.dataset.dpr = dpr; }
  redraw();
  W.querySelector(".np-t").textContent = S.label;
  W.querySelector(".np-pn").textContent = `${S.pg + 1}/${S.rec.order.length}`;
  W.querySelector("[data-np=prev]").disabled = S.pg <= 0; W.querySelector("[data-np=next]").disabled = S.pg >= S.rec.order.length - 1;
  tools();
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
// النظام ما يحرّك الورقة أبداً (touch-action: none + منع اللمس بالآيباد) — التمرير كله منّا:
// ويا القلم: الإصبع يمرّر (وينزلق)، وراحة اليد ما تنحسب (وقت القلم، أو بعده بـ PALM، أو مساحة جبيرة)، ولو مرّرت قبل القلم ترجع الورقة مكانها
function ink(sc) {
  const c1 = sc.querySelector(".np-c1"), T = new Map(); let cur = null, pan = null, fl = null, inert = 0;
  const stop = (e) => { if (e.cancelable) e.preventDefault(); };
  sc.addEventListener("touchstart", stop, { passive: false }); sc.addEventListener("touchmove", stop, { passive: false });
  const halt = () => { cancelAnimationFrame(inert); inert = 0; };
  const glide = (v) => { let t0 = performance.now(); const step = (t) => { const dt = Math.min(32, Math.max(0, t - t0)); t0 = Math.max(t0, t); /* t (بداية الإطار) ممكن أقدم من t0 ← الورقة چانت ترجع لورا */ sc.scrollTop -= v * dt; v *= Math.pow(0.94, dt / 16); inert = Math.abs(v) > 0.02 ? requestAnimationFrame(step) : 0; }; inert = requestAnimationFrame(step); };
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
    halt();
    if (e.pointerType === "pen") {
      if (!penSeen()) try { localStorage.setItem(LS + ".pen", "1"); } catch {}
      penOn = true;
      if (fl) { if (Math.abs(sc.scrollTop - fl.top) < 80) sc.scrollTop = fl.top; fl = null; }   // اللي مرّر قبل القلم چان راحة يد
      if (RZ && RZ.touch) RZ.end(false);
    }
    if (e.pointerType === "touch") {
      if (penSeen()) {
        if (penOn || performance.now() - penUp < PALM || big(e) || fl) return;
        fl = { id: e.pointerId, y0: e.clientY, top: sc.scrollTop, y: e.clientY, t: performance.now(), v: 0, go: false };
        try { c1.setPointerCapture(e.pointerId); } catch {}
        return;
      }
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
    if (fl && fl.id === e.pointerId) {
      const dy = e.clientY - fl.y0; if (!fl.go && Math.abs(dy) < 6) return;
      const t = performance.now(); fl.v = 0.8 * fl.v + (0.2 * (e.clientY - fl.y)) / Math.max(1, t - fl.t); fl.y = e.clientY; fl.t = t; fl.go = true;
      sc.scrollTop = fl.top - dy; return;
    }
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
    if (e.pointerType === "pen" && penOn) { penOn = false; penUp = performance.now(); }
    if (fl && fl.id === e.pointerId) { const f = fl; fl = null; if (f.go && performance.now() - f.t < 80 && Math.abs(f.v) > 0.05) glide(f.v); return; }
    T.delete(e.pointerId); if (T.size < 2) pan = null;
    if (!cur || cur.id !== e.pointerId) return;
    const c = cur; cur = null; live();
    if (c.er) { if (c.del.length) { S.undo.push({ del: c.del, pg: page() }); save(); } return; }
    els().push(c.el); S.undo.push({ add: c.el, pg: page() });
    strokeTo(ctx(cv()[0]), c.el, S.k); save();
  };
  c1.addEventListener("pointerup", end); c1.addEventListener("pointercancel", end); c1.addEventListener("lostpointercapture", end);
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
  s.textContent = `.np{container-type:inline-size;position:fixed;display:flex;flex-direction:column;background:var(--card,#fff);color:var(--ink,#1f2328);border:1px solid color-mix(in srgb,currentColor 16%,transparent);border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.28);direction:rtl}
.np[hidden],.np-pill[hidden]{display:none!important}
.np-bar{display:flex;align-items:center;gap:4px;padding:5px 8px;min-height:2.9rem;border-bottom:1px solid color-mix(in srgb,currentColor 12%,transparent);touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}
.np-grip{width:20px;height:4px;border-radius:9px;background:color-mix(in srgb,currentColor 30%,transparent);flex:none}
.np-t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.76rem;font-weight:800}
.np-tools{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:1px;flex:0 1 auto;min-width:0}
.np-tools button{display:grid;place-items:center;width:2.1rem;height:2.1rem;border:0;border-radius:9px;background:transparent;color:inherit;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
.np-tools svg,.pa-np svg,.np-pill svg{width:1.1rem;height:1.1rem;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.np-tools button.on{background:color-mix(in srgb,var(--pa-acc,#c9a227) 24%,transparent)}
.np-tools button:disabled{opacity:.3}
.np-pn{font-size:.68rem;font-weight:800;min-width:2.2em;text-align:center;opacity:.7}
.np-sc{position:relative;flex:1;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;background:#e8e4dc;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;border-radius:0 0 15px 15px}
.np-pg{position:relative;background-color:#fffdf8;background-image:repeating-linear-gradient(to bottom,transparent 0,transparent calc(var(--ln) - 1px),rgba(70,110,190,.18) calc(var(--ln) - 1px),rgba(70,110,190,.18) var(--ln))}
.np-pg canvas{position:absolute;left:0;top:0;display:block}.np-c0{pointer-events:none}
.np-h{position:absolute;z-index:2;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.np-h-n,.np-h-s{left:24px;right:24px;cursor:ns-resize}.np-h-n{top:-14px;height:14px}.np-h-s{bottom:-14px;height:24px}
.np-h-e,.np-h-w{top:24px;bottom:24px;width:24px;cursor:ew-resize}.np-h-e{right:-14px}.np-h-w{left:-14px}
.np-h-ne,.np-h-nw{top:-14px;width:40px;height:22px}.np-h-se,.np-h-sw{bottom:-16px;width:40px;height:40px}
.np-h-ne,.np-h-nw{--d:-14px}.np-h-se,.np-h-sw{--d:-16px}.np-h-ne,.np-h-se{right:var(--d)}.np-h-nw,.np-h-sw{left:var(--d)}.np-h-ne,.np-h-sw{cursor:nesw-resize}.np-h-nw,.np-h-se{cursor:nwse-resize}
.np-h-se::after,.np-h-sw::after{content:"";position:absolute;bottom:11px;width:21px;height:21px;box-sizing:border-box;border:3px solid transparent;border-bottom-color:var(--np-h)}
.np-h-se::after{right:11px;border-right-color:var(--np-h);border-bottom-right-radius:21px}.np-h-sw::after{left:11px;border-left-color:var(--np-h);border-bottom-left-radius:21px}
.np-h-e::after,.np-h-w::after,.np-h-s::after{content:"";position:absolute;border-radius:9px;background:var(--np-h)}
.np-h-e::after,.np-h-w::after{top:50%;width:4px;height:36px;margin-top:-18px}.np-h-e::after{left:13px}.np-h-w::after{left:7px}
.np-h-s::after{left:50%;top:13px;width:44px;height:4px;margin-left:-22px}
.np{--np-h:color-mix(in srgb,currentColor 42%,transparent)}.np.np-mv{--np-h:var(--pa-acc,#c9a227)}
.np.np-ph{border-radius:16px 16px 0 0;border-bottom:0}.np.np-ph .np-bar{cursor:ns-resize}.np.np-ph .np-h{display:none}.np.np-ph .np-sc{border-radius:0}
.np-pill{position:fixed;left:12px;bottom:calc(84px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:6px;padding:9px 14px;border:0;border-radius:999px;background:var(--ink,#1f2328);color:var(--card,#fff);font:inherit;font-size:.8rem;font-weight:800;box-shadow:0 8px 24px rgba(0,0,0,.25);cursor:pointer}
.pa-np{display:grid;place-items:center;width:2.4rem;height:2.4rem;flex:none;border:1px solid color-mix(in srgb,currentColor 16%,transparent);border-radius:50%;background:transparent;color:inherit;padding:0;cursor:pointer}
.pa-acts{display:flex;align-items:center;gap:8px}
@container (max-width:520px){.np-t{display:none}}`;   // ورقة ضيقة: الأدوات بس (العنوان بـ«مكتبتي»)
  document.head.appendChild(s);
}
css();
