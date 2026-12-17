// 📕 دفتر أغلاطي — كل غلطة بمكان واحد، وترجعلك بالمراجعة المتباعدة لحد ما تتقنها
// المصادر: بنك الأسئلة · المايكروسكوب · التوأم المخادع · دورة الحياة · خانة الامتحان (التجريبي، الأسئلة السريعة، البطاقات، الأسئلة الـ18) · الفايفا · ورقة الليلة
// صناديق Leitner: غلط ← ترجع بعد 10 دقايق · صح ← باچر ← 3 أيام ← أسبوع ← 16 يوم ← «أتقنتها».
// كلشي بتلفون الطالب (صفر Firebase)، وينضاف للنسخة الاحتياطية اليومية (vault.js).
import { S, getSubjects } from "./state.js";
import { $, $$, esc, toast, openSheet } from "./ui.js";

const DAY = 864e5, GAP = [0, 1, 3, 7, 16], MAX = 400;
const pl = (n, w) => (window.pl ? window.pl(n, w) : `${n} ${w}`);
const sod = (t = Date.now()) => new Date(t).setHours(0, 0, 0, 0);
const LK = () => `mucom50.mist.${(S.user && S.user.uid) || "x"}`;
export const SRC = { qb: ["❓", "بنك الأسئلة"], trap: ["🪤", "اصطاد الفخ"], mic: ["🔬", "المايكروسكوب"], twin: ["👯", "التوأم المخادع"], cyc: ["🧬", "دورة الحياة"], mock: ["🎯", "الامتحان التجريبي"], quick: ["⚡", "أسئلة سريعة"], card: ["🃏", "البطاقات"], photo: ["📸", "سؤال مصوّر"], q18: ["🗂️", "الأسئلة الـ18"], hub: ["📕", "خانة الامتحان"], spot: ["🧫", "محاكي المحطات"], viva: ["🎙️", "الفايفا"], eve: ["🌙", "ورقة الليلة"], px: ["🔬", "الأمراض العملي"] };
const SUBJ = { pharmacology: "Pharmacology", pathology: "Pathology", microbiology: "Microbiology", parasitology: "Parasitology", "community medicine": "Community Medicine", "internal medicine": "Internal Medicine", surgery: "Surgery" };
// معرّف ثابت من نص (نفس السؤال = نفس الغلطة)
export const hid = (s) => { let h = 5381; for (const c of String(s)) h = ((h << 5) + h + c.codePointAt(0)) | 0; return (h >>> 0).toString(36); };

/* ---------- التخزين ---------- */
let M = null, MK = null;
function db() {
  const k = LK(); if (M && MK === k) return M;
  let m = null; try { m = JSON.parse(localStorage.getItem(k) || "null"); } catch {}
  MK = k; M = m && m.items ? m : { v: 1, items: {} }; return M;
}
// الخزنة رجّعت نسخة احتياطية بهالتلفون → نقرا من جديد
export function reload() { M = null; MK = null; }
function save() { try { const m = db(); prune(m); localStorage.setItem(MK, JSON.stringify(m)); } catch {} try { dispatchEvent(new Event("mucom:mist")); } catch {} }
// الحد 400: أول شي تنشال اللي أتقنتها، وبعدها الأقدم
function prune(m) {
  const L = Object.values(m.items); if (L.length <= MAX) return;
  L.sort((a, b) => (b.box >= 5) - (a.box >= 5) || a.at - b.at).slice(0, L.length - MAX).forEach((x) => delete m.items[x.id]);
}
const clip = (s, n) => String(s == null ? "" : s).slice(0, n);
const live = (x) => (x.box || 0) < 5;
const pri = (x) => (x.fl === "🚩" ? 0 : 1);   // 🎯 «متأكد؟» (محادثة MACH): الغلط وانت متأكد يتصدّر

/* ---------- الواجهة البرمجية ---------- */
// غلطة جديدة (أو رجعت تغلط بيها): ترجع للصندوق الأول وتستحق هسه
export function add(it, { quiet = false, keep = false } = {}) {
  if (!S.user || S.guest || !it || !it.id || !it.q) return;
  const m = db(), cur = m.items[it.id], now = Date.now();
  if (keep && cur) return; // النقل من التقدّم القديم: ما يرجّع غلطة موجودة للصفر
  m.items[it.id] = {
    id: it.id, src: it.src || "qb", sk: it.sk || (cur && cur.sk) || "", sid: it.sid || (cur && cur.sid) || "", tag: clip(it.tag, 120),
    q: clip(it.q, 1200), a: clip(it.a || (it.o ? it.o[+it.ai || 0] : ""), 1600), x: clip(it.x, 800), ...(it.o ? { o: it.o.map((s) => clip(s, 300)).slice(0, 6), ai: +it.ai || 0 } : {}), ...(it.img ? { img: clip(it.img, 200) } : {}), ...(it.bid || (cur && cur.bid) ? { bid: clip(it.bid || cur.bid, 200) } : {}),   // 🔎 حزمة البنك: «ليش؟» و🧒 الجاهز
    ...(it.fl || (cur && cur.fl) ? { fl: String(it.fl || cur.fl).slice(0, 4) } : {}), at: cur ? cur.at : now, last: now, box: 0, due: +it.due || now, w: ((cur && cur.w) || 0) + 1, n: (cur && cur.n) || 0
  };
  if (!it.sk && it.sid) subjKeyOf(it.sid).then((k) => { const y = db().items[it.id]; if (k && y && !y.sk) { y.sk = k; save(); } });
  if (!quiet) save();
}
// جاوبتها صح بأداة ثانية (نفس السؤال بالبنك، نفس السلايد بالمايكروسكوب…): تحسب مراجعة ناجحة إذا مستحقة
export function right(id) { const x = db().items[id]; if (x && live(x) && x.due <= Date.now()) grade(id, true); }
export function grade(id, ok) {
  const x = db().items[id]; if (!x) return;
  const now = Date.now(); x.n = (x.n || 0) + 1; x.last = now;
  if (ok) { x.box = Math.min(5, (x.box || 0) + 1); x.due = x.box >= 5 ? 0 : sod(now) + GAP[x.box] * DAY; }
  else { x.box = 0; x.w = (x.w || 0) + 1; x.due = now + 10 * 6e4; }
  save();
}
export function remove(id) { delete db().items[id]; save(); }
export function list({ sk = "", due = false } = {}) { const now = Date.now(); return Object.values(db().items).filter((x) => live(x) && (!sk || x.sk === sk) && (!due || x.due <= now)); }
export function counts(sk = "") {
  const now = Date.now(), all = Object.values(db().items).filter((x) => !sk || x.sk === sk);
  return { all: all.filter(live).length, due: all.filter((x) => live(x) && x.due <= now).length, done: all.filter((x) => !live(x)).length };
}
// أقرب موعد جاي (للرسالة «ماكو شي مستحق — الجاية…»)
const nextDue = (sk) => Math.min(...list({ sk }).map((x) => x.due).filter((t) => t > Date.now()), Infinity);

let SUBS = null;
async function subjKeyOf(sid) {
  SUBS = SUBS || getSubjects().catch(() => []);
  const s = (await SUBS).find((x) => x.id === sid);
  return s ? String(s.name || "").trim().toLowerCase() : "";
}

/* ---------- النقل مرة وحدة من التقدّم القديم (كلشي بالتلفون — صفر قراءات) ---------- */
export async function importOld() {
  const m = db(); if (!S.user || S.guest || m.imp >= 1) return;
  const got = [];
  try { const H = await import("./examhub.js"); got.push(...(await H.mistakesOf())); } catch (e) { console.warn("mist hub", e); }
  try { const [H, L] = await Promise.all([import("./examhub.js"), import("./studylab.js")]); got.push(...(await L.mistakesOf(H.hubKit))); } catch (e) { console.warn("mist lab", e); }
  try { got.push(...(await import("./qbank.js")).mistakesOf()); } catch (e) { console.warn("mist qb", e); }
  got.forEach((it) => add(it, { quiet: true, keep: true }));
  db().imp = 1; save();
}

/* ---------- الواجهة ---------- */
const subjName = (k) => SUBJ[k] || (k ? k.replace(/\b\w/g, (c) => c.toUpperCase()) : "");
const srcChip = (x) => { const [i, t] = SRC[x.src] || ["📕", ""]; return `${i} ${t}${x.sk ? ` · <span dir="ltr">${esc(subjName(x.sk))}</span>` : ""}`; };
const whenTxt = (t) => { const d = Math.round((sod(t) - sod()) / DAY); return t <= Date.now() ? "هسه" : d <= 0 ? "اليوم" : d === 1 ? "باچر" : `بعد ${d} يوم`; };
const nl = (t) => esc(t).replace(/\n/g, "<br>");

// يفتح الدفتر بورقة لحاله
export function open(opt = {}) { const b = openSheet(`<div class="form mbk" id="mbk"></div>`, "full"); render($("#mbk", b), opt); }
// يرسم الدفتر داخل أي مكان (ورقة الزون، أو تبويب التدريب بخانة الامتحان)
export async function render(el, opt = {}) {
  el.innerHTML = `<div class="skel"></div>`;
  await importOld().catch(() => {});
  let sk = opt.sk || "";
  const draw = () => {
    if (!el.isConnected) return;
    const c = counts(sk), L = list({ sk }).sort((a, b) => pri(a) - pri(b) || a.due - b.due || b.w - a.w), subs = [...new Set(list().map((x) => x.sk).filter(Boolean))];
    const nx = nextDue(sk);
    el.innerHTML = `${opt.back ? `<button class="btn sm ghost mbk-back" id="mbk-back">→ رجوع</button>` : ""}
      <p class="zx-mk">📕 <span>دفتر أغلاطي</span></p>
      <h2 class="mbk-t">كل غلطة ترجعلك لحد ما تتقنها</h2>
      <div class="mbk-kv"><div class="${c.due ? "hot" : ""}"><b>${c.due}</b><small>مستحقة هسه</small></div><div><b>${c.all}</b><small>بالدفتر</small></div><div><b>${c.done}</b><small>أتقنتها</small></div></div>
      ${subs.length > 1 || (sk && !subs.includes(sk)) ? `<div class="mbk-f">${[["", "الكل"], ...subs.map((k) => [k, subjName(k)])].map(([k, t]) => `<button data-sk="${esc(k)}" class="${k === sk ? "on" : ""}" dir="auto">${esc(t)}${k ? ` <small>${counts(k).due || ""}</small>` : ""}</button>`).join("")}</div>` : ""}
      ${c.due ? `<button class="zx-go mbk-go" id="mbk-go">▶ راجع المستحق <small>${pl(Math.min(c.due, 20), "غلطة")}</small></button>`
        : `<p class="mbk-none">${c.all ? `ماكو شي مستحق هسه 👌 الجاية ${isFinite(nx) ? whenTxt(nx) : "قريباً"}` : "ماكو أغلاط بعد. كل ما تغلط بسؤال أو سلايد أو بطاقة، ينضاف هنا وحده."}</p>`}
      ${L.length ? `<h3 class="sx-h">بالدفتر <small class="sx-hs">اضغط أي وحدة تراجعها</small></h3>
      <div class="mbk-l">${L.slice(0, 60).map((x) => `<div class="mbk-i"><button class="mbk-ib" data-one="${esc(x.id)}">${x.img ? `<img src="${esc(x.img)}" alt="" loading="lazy">` : `<i>${(SRC[x.src] || ["📕"])[0]}</i>`}<span><b dir="auto">${x.fl ? esc(x.fl) + " " : ""}${esc(x.q.split("\n")[0])}</b><small>${srcChip(x)} · ${x.due <= Date.now() ? "<em>مستحقة</em>" : whenTxt(x.due)}</small></span><u class="mbk-bx" aria-label="الصندوق ${x.box || 0} من 5">${[1, 2, 3, 4, 5].map((n) => `<i class="${n <= (x.box || 0) ? "on" : ""}"></i>`).join("")}</u></button><button class="mbk-del" data-del="${esc(x.id)}" aria-label="شيلها من الدفتر">✕</button></div>`).join("")}</div>` : ""}
      <p class="zx-note">صح ← ترجعلك باچر، بعد 3 أيام، أسبوع، و16 يوم، وبعدها تنحسب «أتقنتها». غلط ← ترجعلك بعد 10 دقايق. 🚩 = چنت متأكد وغلطت (تطلع أول) · 🍀 = صح بالحظ. كلشي محفوظ بتلفونك.</p>`;
    const bk = $("#mbk-back", el); if (bk) bk.onclick = opt.back;
    $$("[data-sk]", el).forEach((b) => (b.onclick = () => { sk = b.dataset.sk; draw(); }));
    const go = $("#mbk-go", el); if (go) go.onclick = () => review(el, list({ sk, due: true }).sort((a, b) => pri(a) - pri(b) || a.due - b.due).slice(0, 20), draw);
    $$("[data-one]", el).forEach((b) => (b.onclick = () => { const x = db().items[b.dataset.one]; if (x) review(el, [x], draw); }));
    $$("[data-del]", el).forEach((b) => (b.onclick = () => { if (!confirm("تشيلها من الدفتر؟")) return; remove(b.dataset.del); draw(); }));
  };
  draw();
}

// جلسة مراجعة: الاختيارات تتصحح وحدها، والباقي تكشف الجواب وتقيّم نفسك. اللي تغلط بيه يرجعلك بآخر الجلسة مرة وحدة
function review(el, Q, back) {
  Q = Q.slice(); const N = Q.length, again = new Set(); let k = 0, ok = 0;
  const draw = () => {
    if (!el.isConnected) return;
    if (k >= Q.length) {
      const c = counts();
      el.innerHTML = `<div class="mbk-end"><div class="zx-rg big" style="--p:${N ? Math.round((ok / N) * 100) : 0}"><b>${ok}<small>/${N}</small></b></div>
        <h3>${ok === N ? "🔥 كلها صح" : ok / N >= 0.6 ? "👏 زين" : "📚 تحتاج تثبيت"}</h3>
        <p>اللي عرفتها تنتقل لصندوق أبعد، واللي ما عرفتها ترجعلك بعد شوية. ${c.due ? `باقي ${pl(c.due, "غلطة")} مستحقة.` : "ماكو شي مستحق هسه."}</p>
        <div class="mbk-row">${c.due ? `<button class="zx-go" id="mbk-more">▶ كمّل</button>` : ""}<button class="btn" id="mbk-bk">رجوع للدفتر</button></div></div>`;
      const mo = $("#mbk-more", el); if (mo) mo.onclick = () => review(el, list({ due: true }).sort((a, b) => pri(a) - pri(b) || a.due - b.due).slice(0, 20), back);
      $("#mbk-bk", el).onclick = back; return;
    }
    const x = Q[k], rep = k >= N, mcq = Array.isArray(x.o) && x.o.length > 1;
    if (k) requestAnimationFrame(() => { const r = el.getBoundingClientRect(); if (r.top < 0) el.scrollIntoView({ block: "start", behavior: "smooth" }); });
    const order = mcq ? x.o.map((_, i) => i).sort(() => Math.random() - 0.5) : [];
    el.innerHTML = `<div class="mbk-r">
      <p class="mbk-top"><span>📕 ${Math.min(k + 1, N)}/${N}${rep ? " · 🔁" : ""}</span><em>${srcChip(x)}</em></p>
      ${x.img ? `<div class="mbk-img"><img src="${esc(x.img)}" alt="" id="mbk-im"></div>` : ""}
      ${x.tag && !x.img ? `<p class="mbk-tag" dir="auto">${esc(x.tag)}</p>` : ""}
      <h3 class="mbk-q" dir="auto">${nl(x.q)}</h3>
      ${mcq ? `<div class="mbk-o">${order.map((i, n) => `<button data-o="${i}" dir="auto"><i>${"ABCDEF"[n]}</i><span>${esc(x.o[i])}</span></button>`).join("")}</div>` : `<button class="zx-go mbk-show" id="mbk-show">👁️ اكشف الجواب</button>`}
      <div id="mbk-ans"></div></div>`;
    const im = $("#mbk-im", el); if (im) im.onclick = () => { const z = document.createElement("div"); z.className = "img-zoom"; z.innerHTML = `<img src="${esc(x.img)}" alt=""><button class="zx" aria-label="إغلاق">✕</button>`; z.onclick = () => z.remove(); document.body.appendChild(z); };
    const ans = $("#mbk-ans", el);
    const qid = String(x.id || "").startsWith("qb:") ? x.id.slice(3) : "";
    // 🔎 «ليش؟» (شرح كل خيار) + 🧒 الجاهز للدفعة — للأسئلة اللي انحفظت ويا حزمتها (bid)
    const ox = (pick) => (x.bid && qid ? `<div class="qz-ox" data-ox="${esc(x.bid + "|" + qid)}" data-pick="${pick}" data-a="${x.ai}" data-opts="${esc(JSON.stringify(x.o || []))}"></div>` : "");
    const eli = () => ` data-eli${x.bid && qid ? ` data-eli-id="${esc(`qb.${x.bid}:${qid}`)}" data-eli-a="${+x.ai || 0}"` : ""} data-eli-kind="${mcq ? "q" : "station"}" data-eli-text="${esc(mcq ? `Q: ${x.q}\nCorrect answer: ${x.o[x.ai]}${x.x ? `\nExplanation: ${x.x}` : ""}` : `${x.q}\nA: ${x.a}${x.x ? `\nNote: ${x.x}` : ""}`)}"${x.img ? ` data-eli-img="${esc(x.img)}"` : ""}${x.tag ? ` data-eli-ctx="${esc(x.tag)}"` : ""}`;
    const next = (good) => { if (!rep) { grade(x.id, good); if (good) ok++; } if (!good && !again.has(x.id)) { again.add(x.id); Q.push(x); } k++; draw(); };
    if (mcq) $$("[data-o]", el).forEach((b) => (b.onclick = () => {
      const good = +b.dataset.o === x.ai;
      $$("[data-o]", el).forEach((y) => { y.disabled = true; if (+y.dataset.o === x.ai) y.classList.add("ok"); else if (y === b) y.classList.add("no"); });
      ans.innerHTML = `<div class="mbk-a ${good ? "ok" : "no"}"${eli()}><b>${good ? "✓ صح" : "✗ غلط"}</b>${x.x ? `<p dir="auto">${nl(x.x)}</p>` : ""}</div>${ox(+b.dataset.o)}<button class="zx-go" id="mbk-nx">${k + 1 < Q.length ? "التالي ←" : "النتيجة"}</button>`;
      $("#mbk-nx", el).onclick = () => next(good);
      import("./eli.js").then((m) => m.fillOx(el)).catch(() => {});
    }));
    else $("#mbk-show", el).onclick = () => {
      $("#mbk-show", el).remove();
      ans.innerHTML = `<div class="mbk-a"${eli()}><p dir="auto">${nl(x.a)}</p>${x.x ? `<p class="mbk-x" dir="auto">${nl(x.x)}</p>` : ""}</div>
        <div class="mbk-g"><button class="no" id="mbk-no">✗ بعدني</button><button class="ok" id="mbk-ok">✓ عرفتها</button></div>`;
      $("#mbk-ok", el).onclick = () => next(true); $("#mbk-no", el).onclick = () => next(false);
    };
  };
  draw();
}
