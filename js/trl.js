// 🌐 «ترجملي» (🏛️ المنصة، حسن 23/12: «زر للترجمة مع الحفاظ على المصطلحات الانجليزية قرب زر اشرحلي ببساطة» — م26 أصغر تجربة:
//    بوضع الامتحان بس، مراجعة 23/1). يترجم نفس الكلام سطر سطر للعراقي — من 26/12 عربي خالص حتى المصطلحات (حسن: «بدون اي مصطلح انجليزي»؛ استثناء م16).
//  • مكانه: بصف 🧒 («.eli-row»)، قبله — بمراقب خاص بهذا الملف، وما يشتغل إلا داخل الخانة (SCOPE). يختفي وين يختفي 🧒.
//  • الجاهز للدفعة أول (aiprep.py بالليل ← qbank/_eli_tr.px.<id>): قراءة وحدة لكل مادة، تنحفظ بالتلفون (IndexedDB) وتفتح فوراً وبدون نت.
//    مادة ما تجهّزت (ماكو رقمها بـ config/public.eliq) = ولا قراءة.
//  • اللي مو جاهز (جدول، MCQ…) يترجم وقته من نفس حد 🧒 اليومي، وينحفظ بالتلفون.
//  • أي ترجمة — جاهزة أو جديدة — تعبر من trcheck.js قبل ما تطلع، سطر سطر: السطر اللي ما يعبر يطلع بنصه الإنگليزي.
//  • الخصوصية: ما ينرسل غير الكلام الدراسي (نفس نص 🧒).
import { S, needMember } from "./state.js";
import { esc, toast } from "./ui.js";
import { needNet, isOff } from "./net.js";
import { bidiHTML, flagHTML, keyOf, quota, reqOf } from "./eli.js";

const SCOPE = ".pxapp";
const err = (code) => Object.assign(new Error(code), { code });
const AR = /[\u0600-\u06FF]/;
let CK = null;
const checker = () => CK || (CK = import("./trcheck.js").catch((e) => { CK = null; throw e; }));

/* ---------- التخزين بالتلفون (IndexedDB mucom50-trl: «g:<مجموعة>» الجاهز · «x:<بصمة>» اللي انترجم وقته) ---------- */
let DBP = null;
const idb = () => DBP || (DBP = new Promise((res, rej) => { const r = indexedDB.open("mucom50-trl", 1); r.onupgradeneeded = () => r.result.createObjectStore("k"); r.onsuccess = () => res(r.result); r.onerror = () => { DBP = null; rej(r.error); }; }));
const tx = (mode, fn) => idb().then((d) => new Promise((res) => { const t = d.transaction("k", mode), q = fn(t.objectStore("k")); t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => res(null); })).catch(() => null);
const MEM = new Map(), INF = new Map();
export const ver = (g) => +(((S.pub && S.pub.eliq) || {})[g.replace(/\./g, "~")]) || 0;
export const forget = () => MEM.clear();   // رحلة zbda: مثل فتح الصفحة من جديد (المحفوظ بالتلفون يبقى)
export const peek = (g) => MEM.get(g) || null;   // 🧈 zbda.js: اللي بالذاكرة هسة (بلا انتظار)
export async function group(g) {   // الجاهز لمادة: الذاكرة ← التلفون ← قراءة وحدة (وبس إذا رقمها تبدّل)
  const v = ver(g), m = MEM.get(g);
  if (m && (m.v === v || isOff())) return m;
  if (INF.has(g)) return INF.get(g);
  const run = (async () => {
    const c = m || (await tx("readonly", (s) => s.get("g:" + g)));
    if (c && (c.v === v || isOff())) { MEM.set(g, c); return c; }
    if (!v || isOff() || !S.api) return c || null;
    let r; try { r = await S.api.get("qbank/_eli_" + g); } catch { return c || null; }   // خطأ شبكة: النسخة القديمة إذا اكو (تنفحص قبل ما تطلع)
    const d = { v, items: (r && r.items) || {}, ...(r && r.top ? { top: r.top } : {}) }; MEM.set(g, d);   // top = زبدة الأقسام 🧈
    tx("readwrite", (s) => s.put(d, "g:" + g));
    return d;
  })();
  INF.set(g, run); try { return await run; } finally { INF.delete(g); }
}
async function ready(id) {
  const i = String(id || "").indexOf(":"); if (i < 1) return null;
  const d = await group("tr." + id.slice(0, i)), x = d && d.items && d.items[id.slice(i + 1)];
  return x && Array.isArray(x.t) && x.t.length ? x : null;
}
// «📥 جهّز الدراسة بدون نت» يجيب الجاهز وياه
export async function prefetch(ids) { let n = 0; for (const id of ids || []) { const d = await group("tr.px." + id).catch(() => null); n += Object.keys((d && d.items) || {}).length; } return n; }

/* ---------- الترجمة ---------- */
export async function translate(req, { onWait = null, force = false } = {}) {
  const C = await checker(), text = String(req.text || "").trim();
  if (!text) throw err("empty");
  const need = C.segs(text).filter((s) => s.need).length;
  if (!need) return { none: true };
  if (!force && req.id) {   // جاهز للدفعة (إذا النص تبدّل بعده أو أغلبه ما يعبر = نترجم من جديد)
    const p = await ready(req.id).catch(() => null), r = p && C.check(text, p.t);
    if (r && p.t.length === r.n && r.miss * 2 <= r.need) return { ...r, pre: true, rev: !!p.r };
  }
  const k = "x:" + C.TV + ":" + keyOf({ text, ctx: req.ctx || "", kind: "tr" }), old = await tx("readonly", (s) => s.get(k));
  if (old && !force) { const r = C.check(text, old.t); if (r.miss * 2 <= r.need) return { ...r, k }; }
  if (!INF.has(k)) INF.set(k, make(req, text, C, onWait).then((r) => { tx("readwrite", (s) => s.put({ t: r.t, at: Date.now() }, k)); return { ...r, k }; }).finally(() => INF.delete(k)));
  try { return await INF.get(k); }
  catch (e) { if (old) { const r = C.check(text, old.t); if (r.miss < r.need) { toast("ما كدرت أجيب ترجمة ثانية هسة — هاي اللي قبلها"); return { ...r, k }; } } throw e; }
}
async function make(req, text, C, onWait) {
  if (isOff()) { needNet("الترجمة أول مرة"); throw err("off"); }
  if (needMember()) throw err("guest");
  const q = quota(); if (q.left <= 0) throw err("quota");
  const ai = await import("./ai.js");
  if (ai.aiOff && ai.aiOff()) throw err("emg");
  if (!(await ai.aiReady().catch(() => false))) throw err("nokey");
  const send = async (t) => C.parse(await ai.geminiRaw([{ role: "user", parts: [{ text: t }] }], C.TSYS, { json: true, max: 4096, think: 256, ms: 70000, onWait }), ["x"]).x || {};
  const ctx = String(req.ctx || "").slice(0, 200);
  let o = await send(C.ask({ id: "x", ctx, text })), r = C.check(text, o); q.use();
  if (r.miss) {   // 🧪 الأسطر اللي ما عبرت بس: مرة ثانية ويا سبب الرفض (واللي عبر يبقى)
    const bad = Object.keys(r.bad).map(Number);
    const o2 = await send(`${C.ask({ id: "x", ctx, text, draft: o, notes: r.bad, only: bad })}\n\nThese drafts were rejected by the automatic CHECK. Return the corrected translation of these line numbers only.`).catch(() => null);
    if (o2) { const n2 = C.check(text, o2), t = r.t.map((x, i) => x || n2.t[i] || ""); r = C.check(text, t); }
  }
  if (r.miss * 2 > r.need) throw err("weak");
  return r;
}

/* ---------- الشكل ---------- */
// «A → B» بسطر عربي لازم يصير ← (وإلا يقرا بالعكس)؛ اللي بين كلمتين إنگليزي (جوّه bdi) يبقى
export const rtl = (t) => bidiHTML(t).split(/(<bdi[\s\S]*?<\/bdi>)/).map((x, i) => (i % 2 ? x : x.replace(/[→←]/g, (c) => (c === "→" ? "←" : "→")))).join("");
const lbl = (l, C, M) => { const t = C.LBL[l.toLowerCase()] || M[l] || l.replace(/^([A-Ha-h1-9])\)$/, "$1"); return `<b class="trl-l"><bdi>${esc(t)}</bdi>${/[)\]:؟?]$/.test(t) ? "" : ":"}</b>`; };
function bodyHTML(text, r, C) {
  const G = [], SG = C.segs(text), M = {}; let ti = "";
  SG.forEach((s, i) => { if (s.lab && r.t[i]) M[s.v] = r.t[i]; });   // عناوين مترجمة (عربي خالص)
  SG.forEach((s, i) => {
    const t = r.t[i] || "";
    if (s.lab) return;
    if (s.t) { if (AR.test(t)) ti = t; return; }
    let g = G[G.length - 1]; if (!g || g.l !== s.l) G.push((g = { l: s.l, B: [] }));
    let b = g.B[g.B.length - 1]; if (!b || b.b !== s.b || b.h !== (s.h || "")) g.B.push((b = { b: s.b, h: s.h || "", P: [] }));
    b.P.push(t ? rtl(t) : AR.test(s.v) ? bidiHTML(s.v) : `<bdi dir="ltr"${s.need ? ` class="trl-en"` : ""}>${esc(s.v)}</bdi>`);
  });
  const one = (b) => (b.h ? `<span class="trl-h"><bdi>${esc(C.LBL[b.h.toLowerCase()] || M[b.h] || b.h)}</bdi>:</span> ` : "") + b.P.join(" ");
  return (ti ? `<p class="trl-t">${rtl(ti)}</p>` : "") + G.map((g) => {
    const head = g.l ? lbl(g.l, C, M) + " " : "";
    return g.B.length === 1 ? `<p class="trl-p">${head}${one(g.B[0])}</p>` : `<div class="trl-p">${head}<ul>${g.B.map((b) => `<li>${one(b)}</li>`).join("")}</ul></div>`;
  }).join("");
}
const CARD = `<div class="trl-card" role="region" aria-label="الترجمة"><div class="trl-hd"><b>🌐 الترجمة</b><button type="button" class="trl-x" aria-label="سد الترجمة">✕</button></div><div class="trl-b" aria-live="polite"></div><div class="eli-ft trl-ft" hidden></div></div>`;
const WAIT = (t) => `<p class="eli-wait"><i></i><i></i><i></i><span>${t}</span></p>`;
const MSG = {
  off: "📶 هذا بعده ما انترجم — الترجمة تحتاج نت أول مرة، وبعدها تبقى بتلفونك.",
  guest: "🔒 الترجمة لطلاب الدفعة — سجّل دخول بحسابك.",
  quota: "⏳ خلص حد اليوم (الشرح والترجمة سوا) — يرجع باچر. الجاهز واللي انترجم قبل يبقى ينفتح.",
  nokey: "الترجمة مو مفعّلة بعد — بلّغ الممثلية.",
  emg: "⏸️ الذكاء الاصطناعي موقوف مؤقتاً بسبب ضغط على المنصة — الترجمة الجاهزة تبقى تفتح، والجديدة جرّبها بعد شوية.",
  empty: "ماكو كلام هنا يترجم.",
  weak: "ما طلعت ترجمة مضبوطة (الأرقام أو المعنى ما طابق النص) — اقرا النص الأصلي أو جرّب 🧒."
};
async function fill(card, req, force = false) {
  const b = card.querySelector(".trl-b"), ft = card.querySelector(".trl-ft"), tok = (card._tok = {}), live = () => card._tok === tok && card.isConnected;
  card._req = req; ft.hidden = true;
  const w = setTimeout(() => { if (live()) b.innerHTML = WAIT("دا أترجمها…"); }, force ? 0 : 90);   // الجاهز يطلع قبلها
  try {
    const r = await translate(req, { force, onWait: ({ ms }) => { if (live()) b.innerHTML = WAIT(`⏳ ضغط على الذكاء الاصطناعي — دورك بعد ~${Math.max(1, Math.round(ms / 1000))} ثانية…`); } });
    clearTimeout(w); if (!live()) return;
    if (r.none) { b.innerHTML = `<p class="trl-p">ماكو كلام إنگليزي يترجم هنا.</p>`; return; }
    b.innerHTML = bodyHTML(req.text, r, await checker()); ft.hidden = false;
    const i = String(req.id || "").indexOf(":");
    ft.innerHTML = `<small>${r.miss ? `<b>${r.miss === 1 ? "سطر بقى بالإنگليزي — ترجمته ما عبرت الفحص" : `${r.miss === 2 ? "سطرين بقوا" : `${r.miss} أسطر بقت`} بالإنگليزي — ترجمتهم ما عبرت الفحص`}</b>` : `<b class="ok">✓ الأرقام والنفي والاتجاه مثل ما بالنص</b>`}${r.pre ? `⚡ ترجمة جاهزة${r.rev ? " وتراجعت" : ""} (ذكاء اصطناعي)` : "✨ ذكاء اصطناعي"} — إذا تختلف ويا الملزمة، الملزمة أصح</small>
      <span>${r.pre ? flagHTML("eli", "tr." + req.id.slice(0, i), req.id.slice(i + 1), req.text) : `<button type="button" class="trl-re">🔄 ترجمة ثانية</button>`}</span>`;
  } catch (e) {
    clearTimeout(w); if (!live()) return;
    console.warn("trl", e);
    b.innerHTML = `<p class="trl-p trl-u">${esc(MSG[e.code] || (e.offline ? MSG.off : "ما كدرت أترجمها هسة (ضغط على الذكاء الاصطناعي) — جرّب بعد شوية."))}</p>`;
    if (!MSG[e.code] || e.code === "weak") { ft.hidden = false; ft.innerHTML = `<small></small><span><button type="button" class="trl-re">🔄 جرّب مرة ثانية</button></span>`; }
  }
}

/* ---------- الزر ---------- */
// نص البطاقة كامل. بالمادة النظرية سطر «Image/case» = لمحة سؤال «شنو هذا؟» وما يبين بالبطاقة ← ما ينترجم (نفس tr_items بـ aiprep.py)
const textOf = (el, q) => { const t = el.dataset.trlText || q.text, a = el.closest(SCOPE); return a && a.dataset.kind === "mcq" ? t.replace(/^Image\/case: .*\n?/m, "") : t; };
function shut(card, go) { card.remove(); if (go) { go.classList.remove("on"); go.setAttribute("aria-expanded", "false"); } }
function toggle(go) {
  const row = go.parentElement, el = row && row.parentElement; if (!el) return;
  const ex = el.querySelector(":scope > .trl-card"); if (ex) return shut(ex, go);
  try { localStorage.setItem("mucom50.trl.seen", "1"); } catch {} document.documentElement.classList.remove("trl-new");
  const q = reqOf(el), req = { id: q.id, ctx: q.ctx, text: textOf(el, q) };
  row.insertAdjacentHTML("afterend", CARD); go.classList.add("on"); go.setAttribute("aria-expanded", "true");
  fill(row.nextElementSibling, req);
}
function add(go) {   // بنفس صف 🧒 (وإذا ماكو 🔊 بالجهاز نسوي الصف)
  if (!go.closest(SCOPE) || !go.parentElement) return;
  let row = go.parentElement;
  if (!row.classList.contains("eli-row")) { row = document.createElement("div"); row.className = "eli-row"; go.replaceWith(row); row.appendChild(go); }
  if (row.querySelector(":scope > .trl-go")) return;
  const b = document.createElement("button"); b.type = "button"; b.className = "trl-go"; b.setAttribute("aria-expanded", "false");
  b.innerHTML = `<span aria-hidden="true">🌐</span>ترجملي`; row.insertBefore(b, go);
  extra.forEach((f) => f(row));
}
export const extra = [];   // أزرار ثانية بنفس الصف بعد 🧒 (🧈 zbda.js — يسجّلها pathx)
let MO = null;
export function init() {   // يشتغل من تنفتح الخانة (pathx) — مرة وحدة
  if (MO || !document.body) return;
  try { if (!localStorage.getItem("mucom50.trl.seen")) document.documentElement.classList.add("trl-new"); } catch {}
  MO = new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) { if (n.classList.contains("eli-go")) add(n); else if (n.firstElementChild) n.querySelectorAll(".eli-go").forEach(add); } });
  MO.observe(document.body, { childList: true, subtree: true });
  document.querySelectorAll(".eli-go").forEach(add);
  document.addEventListener("click", (e) => {
    const t = e.target.closest && e.target.closest(".trl-go, .trl-x, .trl-re"); if (!t) return;
    e.preventDefault(); e.stopPropagation();
    if (t.classList.contains("trl-go")) return toggle(t);
    const card = t.closest(".trl-card"), el = card && card.parentElement; if (!card) return;
    if (t.classList.contains("trl-x")) return shut(card, el && el.querySelector(":scope > .eli-row > .trl-go"));
    fill(card, card._req, true);
  }, true);
  (window.requestIdleCallback || ((f) => setTimeout(f, 1200)))(() => checker().catch(() => {}));   // ⚡ الفحص يتحمّل وقت الفراغ (ولا تأخير بالدوسة)
}
