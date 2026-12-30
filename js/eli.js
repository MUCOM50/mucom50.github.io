// 🧒 «اشرحلي ببساطة» — تحت أي كلام إنگليزي بالمنصة: شرح بالفصحى البسيطة (حسن 30/12 — مهارة DECODE: كان بالعراقي) — قصير، والكامل وراء «اشرح لي أكثر»، حتى توصل الفكرة وتنطبع بالذاكرة
//    (طلب حسن 2026-12-12: «اسفل الكلام بالانكليزي شرح مبسط like I'm in fifth grade عراقي» ← «خلي زر ذكاء اصطناعي بكل مكان، حتى داخل الملازم»)
//  • أي عنصر بيه data-eli ينضافله زر «🧒 اشرحلي ببساطة» بآخره وحده (MutationObserver — مكان الرسم يحط الخاصية بس)، والشرح يطلع تحته.
//      data-eli-text = النص اللي ينشرح بالضبط (إذا ماكو: كلام العنصر نفسه بدون الأزرار) · data-eli-ctx (عليه أو على أبوه) = المادة/المختبر
//      data-eli-img = صورة تنرسل ويا النص (فارغة = أول صورة بالعنصر) · data-eli-kind = station/oral/q · data-eli-skip = جزء ما ينرسل
//      data-eli-wait = الزر مخفي لحد ما تنشال (مثلاً لحد ما الجواب يبين) · data-noeli = منطقة ما يشتغل بيها (الإدارة، الدرجات، الأسماء)
//  • خانات المحادثة الثانية (examhub / studylab) بدون تعديل عليها: نفس الشي بالـ class (REG تحت).
//  • تحديد أي كلام إنگليزي بالمنصة (ضغطة طويلة) ← زر «🧒 اشرحلي» ← الشرح بلوحة تحت.
//  • «دفتري»: أداة 🧒 بشريط الأدوات — تسحب على جزء من الملزمة (reader.js يستعمل explain/fill من هنا).
//  • «جاهز مسبقاً» (data-eli-id = "<مجموعة>:<عنصر>"): شرح تولّد بالليل بأقوى نموذج للدفعة كلها (qbank/_eli_<مجموعة> — .github/scripts/aiprep.py)
//    يطلع فوراً وبدون أي طلب للذكاء الاصطناعي. اللي ما بيه شرح جاهز يتولّد وقته.
//  • كل الطلبات تمر من ai.js (الطابور: ينتظر الضغط بدل ما يفشل؛ Gemini ← Gemma ← الاحتياطي). الشرح ينحفظ بالتلفون (يرجع فوراً وبدون نت)،
//    واللي إجا من نموذج احتياطي يتجدد بعد 12 ساعة بالأقوى. وحد يومي للتلفون.
//  • الخصوصية: ما ينرسل غير الكلام الدراسي — ولا اسم ولا درجة (Gemini: قاعدة المستودع).
import { S, needMember, vcached, vcAny, pv } from "./state.js";
import { esc, toast } from "./ui.js";
import { needNet, isOff } from "./net.js";
import { NOW } from "./data.js";

const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- التعليمات ---------- */
export const SYS = `You are «🧒 اشرح لي ببساطة» inside MUCOM 50 — a study platform for 3rd-year medical students at Mustansiriyah College of Medicine, Baghdad.
The student shows you English study text (a handout paragraph, an exam question with its answer, an oral question, lab steps, or a photo/crop of a handout page). Explain it in simple Modern Standard Arabic for a student who meets it for the first time, so the idea is understood and stays for the exam.

RULES
1. Language: simple Modern Standard Arabic (فصحى بسيطة) — short sentences, common words, correct grammar, not literary. No dialect word at all (never: يصير، شلون، شنو، هسة، ويا، اكو، ماكو، هواية، شوية، كلش، چا، گ، اللي). No English sentences.
2. Terms: every medical/scientific term stays in English exactly as written — never swap it for a «similar» word or a synonym, and keep its exact meaning in that sentence (e.g., «basic stain» is about charge = قاعدية, NOT «simple stain» = بسيطة; «acidic» ≠ «acid-fast»; «leiomyoma» ≠ «fibroid»). Keep every qualifier with its exact strength (usually = عادةً, often = غالباً, may = قد, only = فقط, initially = في البداية, almost always = في أغلب الأحيان). The first time a term that has a standard Arabic meaning appears, write the Arabic meaning with the English term in parentheses: النفاذية (Permeability). Drug names, organisms, abbreviations and units stay in English only. Never Arabize a term. Fixed translations (always the same): Leukocytes = خلايا الدم البيضاء · Injury = إصابة · Permeability = نفاذية · Inflammation = التهاب · Potency = القوة الدوائية · Efficacy = الفعالية القصوى · Half-life = عمر النصف · Steady state = الحالة المستقرة · Agonist = ناهض · Antagonist = مضاد · Competitive = تنافسي · Bioavailability = التوافر الحيوي.
3. Why before what: the cause, then the effect, then what we see in the patient. One idea per sentence.
4. Accuracy is sacred: explain what the text says. Anything that is NOT in the text (background, a number, a newer fact) goes ONLY on the ℹ️ line, and only if it is certain. Never invent facts, numbers, doses, names or exceptions. If the text looks wrong or contradicts itself, say so on the ⚠️ line («تقول الملزمة … ، وقد يكون هذا خطأً مطبعياً») without correcting it silently. If the image/text is unreadable or not study material, reply with one line starting with 🤔 saying so.
5. The example (🍎) comes from everyday life and must be scientifically faithful — leave the line out if it could mislead.
6. Question + its correct answer → 💡 why that answer is right (what to notice in the question); ⚠️ the tempting wrong option and the one word that separates it; 🔎 why each other option is wrong. Steps/procedure → the purpose behind the key steps. A picture of a slide, plate or tube → what you see and what it means.

OUTPUT — exactly these lines, each starting with its emoji, nothing before or after, max 140 words in total:
💡 الفكرة: … (2–3 short sentences: the core idea and why it happens)
⚠️ الفخ: … (ONLY when there is a real, directly related exam trap/confusion or an error in the text — otherwise leave this line out)
🔎 بالتفصيل: … (the full explanation: how and why, the mechanism, the link to related concepts, the clinical importance — only what applies, 2–4 short sentences)
🍎 مثال: … (one everyday example — optional)
ℹ️ توضيح (ليس من الملزمة): … (ONLY if you add anything that is not in the text — otherwise leave this line out)

EXAMPLE
Input: "Catalase test: add a drop of H2O2 to the colony; bubbles = positive. Staphylococcus is catalase positive; Streptococcus is catalase negative."
Output:
💡 الفكرة: بعض البكتيريا تملك إنزيماً اسمه catalase يكسّر H2O2 إلى ماء وأوكسجين، فتظهر فقاعات. Staphylococcus تملك هذا الإنزيم، أما Streptococcus فلا تملكه.
⚠️ الفخ: الفقاعات تعني نتيجة positive، أي وجود الإنزيم. فلا تعكس النتيجة بين Staphylococcus وStreptococcus.
🔎 بالتفصيل: نضع قطرة H2O2 على المستعمرة (Colony). إذا كان catalase موجوداً كسّر H2O2 فخرج الأوكسجين على شكل فقاعات، وهذا يميّز Staphylococcus من Streptococcus.
🍎 مثال: مثل الفوران الذي نراه عند صب الماء الأوكسجيني على جرح.
ℹ️ توضيح (ليس من الملزمة): لا تؤخذ المستعمرة من blood agar، لأن خلايا الدم الحمراء فيها catalase فتظهر نتيجة positive كاذبة.`;

function userMsg({ text, ctx, img, kind }) {
  const head = ctx ? `Context: ${ctx}\n` : "";
  if (kind === "handout") return `${head}${text
    ? `The image is the part of the student's handout page that they selected. Text extracted from that part (may be partial or out of order — trust the image):\n"""\n${text}\n"""`
    : "The image is the part of the student's handout page that they selected (no extractable text — read it from the image)."}\nExplain it as instructed.`;
  const what = kind === "station" ? "Exam station — questions with their model answers" : kind === "oral" ? "Oral exam question with its model answer"
    : kind === "q" ? "MCQ with its correct answer" : kind === "steps" ? "Lab procedure steps (in the correct order)" : "Study text";
  return `${head}${what}${img ? " (the image is the station/item picture)" : ""}:\n"""\n${text}\n"""\nExplain it as instructed.`;
}

/* ---------- الحفظ بالتلفون + الحد اليومي ---------- */
const CK = "mucom50.eli", QK = "mucom50.eliq", CMAX = 300, DAILY = 60;
function hash(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36) + "." + s.length.toString(36); }
const store = () => { try { return JSON.parse(localStorage.getItem(CK) || "{}") || {}; } catch { return {}; } };
export const cached = (k) => { const x = store()[k]; return x ? x.v : null; };
function keep(k, v, lo = false) {
  const s = store(); s[k] = { v, t: Date.now(), ...(lo ? { lo: 1 } : {}) };
  let ks = Object.keys(s).sort((a, b) => s[b].t - s[a].t).slice(0, CMAX);
  for (let n = 0; n < 3; n++) { // المخزن مليان: نشيل الأقدم
    const o = {}; ks.forEach((x) => (o[x] = s[x]));
    try { localStorage.setItem(CK, JSON.stringify(o)); return; } catch { ks = ks.slice(0, Math.floor(ks.length / 2)); }
  }
}
export function quota() {   // نفس الحد لـ«🌐 ترجملي» (trl.js)
  const d = new Date().toDateString(); let q = {}; try { q = JSON.parse(localStorage.getItem(QK) || "{}"); } catch {}
  if (q.d !== d) q = { d, n: 0 };
  return { left: DAILY - q.n, use: () => { q.n++; try { localStorage.setItem(QK, JSON.stringify(q)); } catch {} } };
}
export const keyOf = ({ text = "", ctx = "", img = null, kind = "" }) => hash([kind, ctx, text, text.length >= 40 ? "" : (img && (img.k || img.url)) || ""].join("␞"));

const clip = (s, n = 2600) => { s = String(s || "").replace(/[ \t ]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim(); return s.length > n ? s.slice(0, n) + "…" : s; };
const clean = (t) => String(t || "").replace(/```[a-z]*|```/gi, "").replace(/\*\*|__|^#+\s*/gm, "").replace(/\n{2,}/g, "\n").trim();
const err = (code, msg) => Object.assign(new Error(msg || code), { code });
const b64 = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(blob); });

// ⚡ الشرح الجاهز للدفعة (يتولّد بالليل — aiprep.py): قراءة وحدة لكل مجموعة، وتبقى بالتلفون لحد ما config/public.eliv يتغيّر
// 📴 بدون نت أو خطأ شبكة: يرمي (ما ينحفظ «فارغ» 7 أيام فوق الشرح اللي ممكن يجي) — «ماكو بعد» بس ينحفظ (يتجدد ويا eliv)
// رقم نسخة كل مجموعة (aiprep.py ← config/public.eliq، المفتاح qb~حزمة): التلفون يعيد قراءة بس اللي تغيّر — وإذا ماكو رقم، الرقم العام eliv
const gv = (g) => +(((S.pub && S.pub.eliq) || {})[String(g).replace(/\./g, "~")]) || pv("eliv");
export const preDoc = (g) => vcached("eli." + g, gv(g), 7 * 864e5, async () => { if (isOff()) throw err("off"); return (await S.api.get("qbank/_eli_" + g)) || { items: {} }; })
  .catch((e) => { const c = isOff() || /off|network|fetch/i.test(String(e && e.message)) ? vcAny("eli." + g) : undefined; if (c && c.items) return c; throw e; });   // 📴 بدون نت: آخر نسخة نزلت (fillOx يخفي الشرح إذا السؤال تغيّر بعده)
async function pre(id) {
  const i = String(id || "").indexOf(":"); if (i < 1 || !S.api) return null;
  const d = await preDoc(id.slice(0, i)).catch(() => null), x = d && d.items && d.items[id.slice(i + 1)];
  return x && x.t ? x : null;
}
export const preGet = pre;   // عنصر جاهز كامل (للبنك: { t: 🧒, o: [سطر لكل خيار], k: فخ, bad, fix })
// «📥 جهّز الدراسة بدون نت» يجيب الشرح الجاهز وياه
export async function prefetch(groups) { let n = 0; for (const g of groups || []) { const d = await preDoc(g).catch(() => null); n += Object.keys((d && d.items) || {}).length; } return n; }
const okOut = (t) => /^🤔/.test(t) || (/💡/.test(t) && /[\u0600-\u06FF]{3}/.test(t) && t.length >= 50);
const INF = new Map();   // نفس الطلب شغّال (ضغطتين ورا بعض) = نفس الجواب

// الطلب نفسه: جاهز للدفعة ← من التلفون إذا انشرح قبل ← الذكاء الاصطناعي (يتدفّق أول بأول بـ onText، وينتظر الضغط ويبلّغ بـ onWait)
export async function explain(req, { onText = null, onWait = null, force = false } = {}) {
  const r = { ...req, text: clip(req.text), ctx: clip(req.ctx || "", 200) };
  const k = keyOf(r), old = store()[k];
  if (!force) {
    if (r.id) { const p = await pre(r.id); if (p && (p.a == null || r.a == null || p.a === r.a)) { if (onText) onText(p.t); return { text: p.t, k, pre: true, rev: !!p.r }; } }   // سؤال تعدّل جوابه = شرح جديد
    const stale = old && old.lo && Date.now() - old.t > 12 * 36e5 && !isOff(); // من احتياطي وعتيق: نجرب الأقوى
    if (old && !stale) { if (onText) onText(old.v); return { text: old.v, k, hit: true }; }
  }
  if (!force && INF.has(k)) return INF.get(k);
  const run = (async () => {
    try { return await gen(r, k, { onText, onWait }); }
    catch (e) { if (old && !force) { if (onText) onText(old.v); return { text: old.v, k, hit: true }; } throw e; } // الأقوى ما رد؟ القديم يكفي
  })();
  INF.set(k, run);
  try { return await run; } finally { INF.delete(k); }
}
async function gen(r, k, { onText, onWait }) {
  if (isOff()) { needNet("الشرح المبسّط أول مرة"); throw err("off"); }
  if (needMember()) throw err("guest");
  const q = quota(); if (q.left <= 0) throw err("quota");
  if (!r.text && !(r.img && (r.img.data || r.img.url))) throw err("empty");
  const ai = await import("./ai.js");
  if (ai.aiOff && ai.aiOff()) throw err("emg");
  if (!(await ai.aiReady().catch(() => false))) throw err("nokey");
  const parts = [];
  if (r.img && !r.img.data && r.img.url) { // صورة المحطة: تنرسل ويا النص (إذا تحمّلت)
    try { const b = await (await fetch(r.img.url)).blob(); if (b.size && b.size < 1.6e6) r.img = { ...r.img, data: await b64(b), mime: b.type || "image/webp" }; } catch {}
  }
  if (r.img && r.img.data) parts.push({ inlineData: { mimeType: r.img.mime || "image/jpeg", data: r.img.data } });
  const ask = (extra = "") => ai.geminiRaw([{ role: "user", parts: [...parts, { text: userMsg(r) + extra }] }], SYS,
    { max: 900, think: 256, ms: 50000, onWait, onText: onText ? (t) => onText(clean(t)) : null });
  let out = clean(await ask());
  // 🧪 الجودة: إذا الجواب طلع ناقص أو مو بالشكل (بدون 💡، مو عربي، قصير) نعيده مرة ويا تذكير
  if (!okOut(out)) { const o2 = clean(await ask("\nIMPORTANT: reply ONLY with the emoji lines (💡 and 🔎, plus ⚠️ 🍎 ℹ️ when needed) in simple Modern Standard Arabic, exactly like the example.").catch(() => "")); if (okOut(o2) || !out) out = o2 || out; }
  if (!out) throw err("empty-out");
  const v = ai.lastVia ? ai.lastVia() : { via: "Gemini" };
  keep(k, out, v.via !== "Gemini"); q.use();   // من نموذج احتياطي = يتجدد بالأقوى بعدين
  return { text: out, k, via: v.via };
}

/* ---------- الشكل ---------- */
// المصطلحات الإنگليزية جوّه الكلام العربي: كل وحدة معزولة (bdi) حتى الترتيب ما يتلخبط
const LAT = /[A-Za-z0-9µμα-ωΑ-Ω][A-Za-z0-9µμα-ωΑ-Ω .,'’\-\/()%°+=:×→–⁰¹²³⁴-⁹⁺⁻₀-₉₊₋]*[A-Za-z0-9µμα-ωΑ-Ω)%°⁰¹²³⁴-⁹⁺⁻₀-₉₊₋]|[A-Za-z0-9µμα-ωΑ-Ω]/g;
export const bidiHTML = (s) => bidi(String(s || ""));
const LAT2 = /[A-Za-z0-9µμα-ωΑ-Ω][A-Za-z0-9µμα-ωΑ-Ω .,'’\-\/%°+=:×→–⁰¹²³⁴-⁹⁺⁻₀-₉₊₋]*[A-Za-z0-9µμα-ωΑ-Ω%°⁰¹²³⁴-⁹⁺⁻₀-₉₊₋]|[A-Za-z0-9µμα-ωΑ-Ω]/g;
const iso = (t) => `<bdi dir="ltr">${esc(t)}</bdi>`;
const isoRun = (t) => { if ((t.match(/\(/g) || []).length === (t.match(/\)/g) || []).length) return iso(t);   // «(aureus ضد…» ← القوس برّا
  let out = "", last = 0; for (const m of t.matchAll(LAT2)) { out += esc(t.slice(last, m.index)) + iso(m[0]); last = m.index + m[0].length; } return out + esc(t.slice(last)); };
function bidi(s) { let out = "", last = 0; for (const m of s.matchAll(LAT)) { out += esc(s.slice(last, m.index).replace(/ـ\s+$/, "ـ\u00A0")) + isoRun(m[0]);   // «الـ» تبقى لازگة بالمصطلح (ما تنكسر بين سطرين)
    last = m.index + m[0].length; } return out + esc(s.slice(last)); }
const KIND = [["💡", "i"], ["🍎", "l"], ["🧠", "m"], ["⚠️", "w"], ["⚠", "w"], ["🤔", "u"], ["🔎", "d"], ["ℹ️", "a"], ["ℹ", "a"]];
const MORE = new Set(["l", "m", "d", "a"]);   // ورا «اشرح لي أكثر» (حسن 30/12 — DECODE: شرح قصير، والكامل بزر)
export function bodyHTML(t) {
  const top = [], more = [];
  String(t || "").split(/\n+/).map((x) => x.trim()).filter(Boolean).forEach((ln) => {
    const K = KIND.find(([e]) => ln.startsWith(e)), m = K && ln.match(/^(\S+\s*[^:：\n]{0,32}[:：])\s*([\s\S]*)$/);
    (K && MORE.has(K[1]) && top.length ? more : top).push(`<p class="eli-p${K ? " eli-" + K[1] : ""}">${m ? `<b>${esc(m[1])}</b> ${bidi(m[2])}` : bidi(ln)}</p>`);
  });
  return top.join("") + (more.length ? `<button type="button" class="eli-mo" aria-expanded="false">اشرح لي أكثر</button><div class="eli-mx" hidden>${more.join("")}</div>` : "");
}
export const shell = ({ own = false, pin = false, cards = false } = {}) => `<div class="eli-card"${own ? " data-own" : ""} role="region" aria-label="الشرح المبسّط">
  <div class="eli-hd"><b>🧒 اشرح لي ببساطة</b><button type="button" class="eli-x" aria-label="سد الشرح">✕</button></div>
  <div class="eli-b" aria-live="polite"></div>
  <div class="eli-ft" hidden><small>✨ ذكاء اصطناعي — إذا يختلف ويا الملزمة، الملزمة أصح</small><span>${cards ? `<button type="button" class="eli-cards">🃏 سوّيها بطاقات</button>` : ""}${pin ? `<button type="button" class="eli-pin">📌 حطها بالملزمة</button>` : ""}<button type="button" class="eli-re">🔄 شرح ثاني</button></span></div></div>`;
const WAIT = `<p class="eli-wait"><i></i><i></i><i></i><span>دا أبسّطها…</span></p>`;
const MSG = {
  off: "📶 الشرح يحتاج نت أول مرة بس — بعدها يبقى بتلفونك ويفتح بدون نت.",
  guest: "🔒 الشرح المبسّط لطلاب الدفعة — سجّل دخول بحسابك.",
  quota: `⏳ خلص حد اليوم (${DAILY} شرح جديد بالتلفون) — يرجع باچر. اللي انشرح قبل يبقى ينفتح.`,
  nokey: "الشرح المبسّط مو مفعّل بعد — بلّغ الممثلية.",
  emg: "⏸️ الذكاء الاصطناعي موقوف مؤقتاً بسبب ضغط على المنصة — الشرح الجاهز للدفعة يبقى يفتح، والجديد جرّبه بعد شوية.",
  empty: "ماكو كلام هنا أشرحه."
};
// يعبّي البطاقة: يتدفّق أول بأول، وبالنهاية «🔄 شرح ثاني». يرجع النص (أو null إذا فشل)
export async function fill(card, req, { force = false } = {}) {
  const b = card.querySelector(".eli-b"), ft = card.querySelector(".eli-ft"), tok = (card._tok = {});
  card._req = req; ft.hidden = true; b.innerHTML = WAIT; card.classList.remove("err");
  try {
    if (!force && /^px\./.test(req.id || "")) {   // 🧒×3: ثلاث شروحات جاهزة (js/eli3.js — 📚، أصغر تجربة: الأدوية)
      const X = await import("./eli3.js").catch(() => null), x = X && (await X.get(req.id).catch(() => null));
      if (card._tok !== tok) return null;
      if (x) { X.paint(b, x); ft.hidden = false; card.classList.add("pre", "e3"); card._text = X.text(x); const sm = ft.querySelector("small"); if (sm) sm.textContent = "⚡ ثلاث شروحات جاهزة للدفعة (ذكاء اصطناعي) — إذا يختلف ويا الملزمة، الملزمة أصح"; return card._text; }
    }
    const r = await explain(req, { force,
      onText: (t) => { if (card._tok === tok && t) b.innerHTML = bodyHTML(t); },
      onWait: ({ ms }) => { if (card._tok === tok) b.innerHTML = `<p class="eli-wait"><i></i><i></i><i></i><span>⏳ ضغط على الذكاء الاصطناعي — دورك بعد ~${Math.max(1, Math.round(ms / 1000))} ثانية…</span></p>`; } });
    if (card._tok !== tok) return null;
    b.innerHTML = bodyHTML(r.text); ft.hidden = false; card._text = r.text;
    card.classList.toggle("pre", !!r.pre); const sm = ft.querySelector("small");
    const of = ft.querySelector(".eli-flag"); if (of) of.remove();
    if (r.pre && req.id && req.id.includes(":")) { const i = req.id.indexOf(":"), sp = ft.querySelector("span"); if (sp) sp.insertAdjacentHTML("afterbegin", flagHTML("eli", req.id.slice(0, i), req.id.slice(i + 1), req.text)); }
    if (sm) sm.textContent = r.pre ? `⚡ شرح جاهز للدفعة${r.rev ? " وتراجع" : ""} (ذكاء اصطناعي) — إذا يختلف ويا الملزمة، الملزمة أصح` : "✨ ذكاء اصطناعي — إذا يختلف ويا الملزمة، الملزمة أصح";
    return r.text;
  } catch (e) {
    if (card._tok !== tok) return null;
    console.warn("eli", e);
    card.classList.add("err");
    b.innerHTML = `<p class="eli-p eli-u">${esc(MSG[e.code] || (e.offline ? MSG.off : "ما كدرت أشرحها هسة (ضغط على الذكاء الاصطناعي) — جرّب بعد شوية."))}</p>`;
    ft.hidden = !!MSG[e.code]; // خطأ معروف (بدون نت، زائر، الحد…) بلا «🔄»؛ غيره (ضغط) نخلي «🔄 شرح ثاني» يعيد
    return null;
  }
}

/* ---------- 🃏 بطاقات من الملزمة (دفتري: الجزء المحدد ← 3–5 بطاقات سؤال/جواب ← «📕 دفتر أغلاطي») ---------- */
const CARD_SYS = `You turn one selected part of a medical student's handout into active-recall flashcards for 3rd-year medical students (Mustansiriyah College of Medicine, Baghdad).
You get a picture of the selected part and its extracted text (which may be partial or out of order — trust the picture).
Write 3 to 5 flashcards about the most exam-relevant facts in THIS part only: "q" = a short exam-style question in English; "a" = the short answer in English (max 25 words), faithful to the handout.
Never add facts that are not in the part. Skip trivia and headings. If the part has no study content, return [].
Reply with JSON only: [{"q": "...", "a": "..."}, ...]`;
export async function cards(req) {
  if (isOff()) { needNet("البطاقات من الملزمة"); throw err("off"); }
  if (needMember()) throw err("guest");
  const q = quota(); if (q.left <= 0) throw err("quota");
  const ai = await import("./ai.js");
  if (ai.aiOff && ai.aiOff()) throw err("emg");
  if (!(await ai.aiReady().catch(() => false))) throw err("nokey");
  const parts = [];
  if (req.img && req.img.data) parts.push({ inlineData: { mimeType: req.img.mime || "image/jpeg", data: req.img.data } });
  parts.push({ text: `Handout: ${clip(req.ctx || "(student's own file)", 200)}\nExtracted text:\n"""\n${clip(req.text || "", 2600)}\n"""` });
  const raw = String(await ai.geminiRaw([{ role: "user", parts }], CARD_SYS, { json: true, max: 1400, think: 512 }));
  let j = null; try { j = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, "")); } catch { const m = raw.match(/\[[\s\S]*\]/); try { j = m ? JSON.parse(m[0]) : null; } catch {} }
  const L = (Array.isArray(j) ? j : j && Array.isArray(j.cards) ? j.cards : []).filter((c) => c && typeof c.q === "string" && typeof c.a === "string" && c.q.trim().length > 5 && c.a.trim())
    .slice(0, 6).map((c) => ({ q: c.q.trim().slice(0, 300), a: c.a.trim().slice(0, 400) }));
  q.use(); return L;
}
export const errText = (e) => MSG[e && e.code] || (e && e.offline ? MSG.off : "ما كدرت هسة (ضغط على الذكاء الاصطناعي) — جرّب بعد شوية");

/* ---------- 👎 «غلط؟»: الطالب يبلّغ عن شرح ذكاء اصطناعي جاهز للدفعة (🧒 / «ليش؟» / السؤال الثاني) ----------
   البلاغ يروح لـ questions (kind: report, src: eli|ox|alt — نفس قواعد «بلّغ عن خطأ بالسؤال») ← «المراجعة» بالبنك: «♻️ امسح الشرح» (ينعاد بالليل) */
const FLAGK = "mucom50.eliflag";
const flagged = (k) => { try { return JSON.parse(localStorage.getItem(FLAGK) || "[]").includes(k); } catch { return false; } };
export const flagHTML = (src, gid, id, q) => `<button type="button" class="eli-flag" data-src="${esc(src)}" data-g="${esc(gid)}" data-id="${esc(id)}" data-q="${esc(String(q || "").replace(/\s+/g, " ").slice(0, 300))}">👎 غلط؟</button>`;
function flagOpen(b) {
  const k = `${b.dataset.src}|${b.dataset.g}|${b.dataset.id}`;
  if (flagged(k)) return toast("بلّغت عليه قبل — شكراً 🙏");
  if (needMember()) return;
  const box = document.createElement("div"); box.className = "eli-fbox";
  box.innerHTML = `<textarea rows="2" maxlength="300" dir="auto" placeholder="شنو الغلط؟ (اختياري) — مثلاً: الملزمة تگول…"></textarea><div><button type="button" class="eli-fgo">إرسال للكادر</button><button type="button" class="eli-fx">إلغاء</button></div>`;
  b.replaceWith(box);
  box.querySelector(".eli-fx").onclick = () => box.replaceWith(b);
  box.querySelector(".eli-fgo").onclick = async (e) => {
    if (needNet("البلاغ")) return;
    e.target.disabled = true;
    const note = box.querySelector("textarea").value.trim(), what = /^tr\./.test(b.dataset.g) ? "🌐 الترجمة" : /^zb\./.test(b.dataset.g) ? "🧈 الزبدة" : { eli: "🧒 الشرح المبسّط", ox: "«🔎 ليش؟»", alt: "«🔁 السؤال الثاني»" }[b.dataset.src] || "شرح الذكاء الاصطناعي";
    try {
      await S.api.add("questions", { kind: "report", src: b.dataset.src, report: `👎 ${what} غلط${note ? `: ${note}` : ""}`.slice(0, 500), qid: b.dataset.id.slice(0, 40), bid: b.dataset.g.slice(0, 200),
        q: (b.dataset.q || "—").slice(0, 300), uid: S.user.uid, authorName: S.profile.officialName || S.profile.name, status: "pending", createdAt: NOW });
      try { const L = JSON.parse(localStorage.getItem(FLAGK) || "[]"); L.push(k); localStorage.setItem(FLAGK, JSON.stringify(L.slice(-200))); } catch {}
      box.innerHTML = `<p class="eli-fok">✓ وصل للكادر — شكراً 🙏</p>`;
    } catch (err) { console.warn("flag", err); e.target.disabled = false; toast("ما كدرت أرسل — جرّب بعد شوية", "err"); }
  };
}

/* ---------- 🔎 «ليش؟» تحت سؤال البنك (qbank.js + mistakes.js) ---------- */
// <div class="qz-ox" data-ox="<حزمة>|<id السؤال>" data-pick="<اختيار الطالب أو -1>" data-a="<الصح>" data-opts="<JSON الخيارات>"></div> — يتعبّى من الجاهز للدفعة (aiprep.py)، وإذا بعده ما تجهّز يبقى فارغ
const qText = (el) => { const c = el.closest("article, .qz, .mbk-r"), t = c && c.querySelector(".qz-q, h4, .mbk-q"); return t ? t.textContent : ""; };
export async function fillOx(root) {
  for (const el of $$(".qz-ox[data-ox]:not([data-done])", root)) {
    el.dataset.done = "1";
    const [b, id] = el.dataset.ox.split("|"), pick = +el.dataset.pick, a = +el.dataset.a;
    const x = b && id ? await pre(`qb.${b}:${id}`).catch(() => null) : null;
    if (!x || !Array.isArray(x.o) || !x.o[a]) continue;
    let O = []; try { O = JSON.parse(el.dataset.opts || "[]"); } catch {}
    if ((x.a != null && x.a !== a) || (O.length && O.length !== x.o.length)) continue;   // السؤال تعدّل بعد الشرح ← ينتظر شرح الليلة الجاية
    const nm = (i) => { const t = String(O[i] || "ABCDEFGH"[i] || "").replace(/\s+/g, " ").trim(); return t.length > 44 ? t.slice(0, 42) + "…" : t; };
    const line = (i, ok) => `<p class="qz-ol ${ok ? "ok" : "no"}"><b>${ok ? "✓" : "✗"} <bdi dir="auto">${esc(nm(i))}</bdi></b> ${bidi(String(x.o[i] || ""))}</p>`;
    const rest = x.o.map((_, i) => i).filter((i) => i !== a && i !== pick);
    const fold = "fold" in el.dataset;   // تصفّح الورقة كلها: مطوية حتى القائمة تبقى خفيفة
    const warn = x.bad && !x.ok ? `<p class="qz-obad">⚠️ الذكاء الاصطناعي يشك إن الجواب المأشّر صح: ${bidi(String(x.fix || ""))} — تأكد من الملزمة، وإذا غلط بلّغ.</p>` : "";
    el.innerHTML = (fold ? `${warn}<details class="qz-ofd"><summary>🔎 ليش؟ — شرح كل خيار</summary>` : `<p class="qz-oh">🔎 ليش؟</p>${warn}`) + `
      ${pick >= 0 && pick !== a && x.o[pick] ? line(pick, false) : ""}${line(a, true)}
      ${x.k ? `<p class="qz-otrap">🪤 <b>فخ الامتحان:</b> ${bidi(String(x.k))}</p>` : ""}
      ${rest.length ? `<details class="qz-oall"><summary>باقي الخيارات (${rest.length})</summary>${rest.map((i) => line(i, false)).join("")}</details>` : ""}
      <small class="qz-oft">⚡ جاهز للدفعة (ذكاء اصطناعي${x.r ? "، تراجع" : ""}) — إذا يختلف ويا الملزمة، الملزمة أصح ${flagHTML("ox", "qb." + b, id, qText(el))}</small>` + (fold ? "</details>" : "");
    // 🔁 «جرّبها بسؤال ثاني»: سؤال جديد يفحص نفس الفكرة (aiprep.py يجهّزه بالليل بعد «ليش؟») — تتأكد إنك فهمت، مو حافظ مكان الجواب
    const al = await pre(`alt.${b}:${id}`).catch(() => null);
    if (al && al.a0 === a && Array.isArray(al.o) && al.o.length >= 2 && al.o[al.a] != null && el.isConnected) {
      const box = document.createElement("div"); box.className = "qz-alt"; box.dataset.g = "alt." + b; box.dataset.id = id;
      box.innerHTML = `<button type="button" class="qz-altb">🔁 جرّبها بسؤال ثاني<small>نفس الفكرة بصياغة ثانية — تتأكد إنك فهمتها مو حافظها</small></button>`;
      (el.querySelector(".qz-ofd") || el).append(box);
      box.querySelector(".qz-altb").onclick = () => altQ(box, al);
    }
  }
}
// السؤال البديل داخل «ليش؟»: تجاوب، يبين الصح والليش، و🧒 بعد الجواب
function altQ(box, al) {
  const L = "ABCDE", ord = al.o.map((_, i) => i).sort(() => Math.random() - 0.5);
  const txt = `Q: ${al.t}\n${al.o.map((o, i) => `${L[i]}) ${o}`).join("\n")}\nCorrect answer: ${al.o[al.a]}`;
  box.innerHTML = `<div class="qz-altq" data-eli data-eli-wait data-eli-kind="q" data-eli-text="${esc(txt)}">
    <p class="qz-alth">🔁 نفس الفكرة بسؤال ثاني</p><p class="qz-altt" dir="ltr">${esc(al.t)}</p>
    <div class="qz-alto">${ord.map((i, n) => `<button type="button" data-i="${i}" dir="ltr"><i>${L[n]}</i><span>${esc(al.o[i])}</span></button>`).join("")}</div>
    <div class="qz-altr" hidden></div></div>`;
  box.querySelectorAll("[data-i]").forEach((bt) => (bt.onclick = () => {
    const ok = +bt.dataset.i === al.a;
    box.querySelectorAll("[data-i]").forEach((y) => { y.disabled = true; if (+y.dataset.i === al.a) y.classList.add("ok"); else if (y === bt) y.classList.add("no"); });
    const r = box.querySelector(".qz-altr"); r.hidden = false;
    r.innerHTML = `<p class="qz-altv ${ok ? "ok" : "no"}">${ok ? "✓ صح — الفكرة ثبتت 👏" : "✗ مو هذا — ارجع اقرا «ليش؟» فوك وجرّب مرة ثانية بعدين"}</p>${al.x ? `<p class="qz-altx">${bidi(String(al.x))}</p>` : ""}
      <small class="qz-oft">✨ سؤال من الذكاء الاصطناعي${al.r ? " (وتراجع)" : ""} — إذا يختلف ويا الملزمة، الملزمة أصح ${flagHTML("alt", box.dataset.g || "", box.dataset.id || "", al.t)}</small>`;
    const q = box.querySelector(".qz-altq"); if (q) q.removeAttribute("data-eli-wait");
  }));
}
// 🤔 الأسئلة اللي الذكاء الاصطناعي يشك بجوابها المأشّر (للكادر — aiprep.py يكتبها كل ليلة)
export async function doubts() { const d = await preDoc("doubt").catch(() => null); return (d && Array.isArray(d.items) && d.items) || []; }

/* ---------- الكلام اللي ينشرح من العنصر ---------- */
const BLOCK = /^(P|LI|DIV|H[1-6]|OL|UL|ARTICLE|SECTION|DETAILS|SUMMARY|TR|BLOCKQUOTE|FIGCAPTION|DD|DT)$/;
function textOf(el) {
  const c = el.cloneNode(true);
  c.querySelectorAll(".eli-go, .eli-card, .trl-card, [data-eli-skip], button, svg, script, style, figure, img, input, textarea, select, audio, video").forEach((x) => x.remove());
  c.querySelectorAll("*").forEach((x) => { if (BLOCK.test(x.tagName)) x.append("\n"); else if (x.tagName === "BR") x.replaceWith("\n"); });
  return clip(c.textContent);
}
function headCtx(el) { // أقرب عنوان قبله (بنفس الخانة) — سياق للشرح
  for (let a = el.parentElement, n = 0; a && n < 5 && !a.matches(".sheet-body, #view, body"); a = a.parentElement, n++) {
    const h = $$(":scope > h2, :scope > h3, :scope > h4", a).filter((x) => x.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING).pop();
    if (h) return h.textContent.trim().slice(0, 120);
  }
  return "";
}
export function reqOf(el) {
  const cx = el.closest("[data-eli-ctx]");
  const img = el.hasAttribute("data-eli-img") ? (el.dataset.eliImg || (el.querySelector("img") || {}).src || "") : "";
  return { id: el.dataset.eliId || "", a: el.dataset.eliA != null && el.dataset.eliA !== "" ? +el.dataset.eliA : null, text: el.dataset.eliText || textOf(el), ctx: (cx && cx.dataset.eliCtx) || headCtx(el), img: img ? { url: img } : null, kind: el.dataset.eliKind || "" };
}

/* ---------- الزر تحت كل كلام إنگليزي ---------- */
// خانات المحادثة الثانية (بدون تعديل عليها): فروع الطفيلي بخانة الامتحان، شرح السؤال، الأخطاء، الجواب النموذجي (التجريبي والمختبر)
const REG = ".hb-f, .hb-exp, .hb-wr > div, .hb-rb, .sl-qbm, .sc-paper details.qb";
const SEL = `[data-eli], ${REG}`;
function decorate(el) {
  if (el.closest("[data-noeli]") || el.querySelector(":scope > .eli-go, :scope > .eli-row")) return;
  if (el.parentElement && el.parentElement.closest(SEL)) return; // جوّه عنصر ثاني عنده زر
  const b = document.createElement("button"); b.type = "button"; b.className = "eli-go";
  b.innerHTML = `<span aria-hidden="true">🧒</span>اشرحلي ببساطة`; el.appendChild(b);
}
function scan(n) { if (n.nodeType !== 1) return; if (n.matches(SEL)) decorate(n); n.querySelectorAll(SEL).forEach(decorate); }
function toggle(go) {
  const at = go.parentElement.classList.contains("eli-row") ? go.parentElement : go, el = at.parentElement, ex = el.querySelector(":scope > .eli-card");   // .eli-row = صف 🧒 ويا 🔊 (speak.js)
  try { localStorage.setItem("mucom50.eli.seen", "1"); } catch {} document.documentElement.classList.remove("eli-new");
  if (ex) { ex.remove(); go.classList.remove("on"); return; }
  const req = reqOf(el); if (!req.text && !req.img) return toast(MSG.empty);
  at.insertAdjacentHTML("afterend", shell()); go.classList.add("on");
  fill(at.nextElementSibling, req);
}

/* ---------- تحديد أي كلام إنگليزي ← «🧒 اشرحلي» ---------- */
let chip = null, selT = 0, selReq = null, rafS = 0;
const NO_SEL = "input, textarea, select, [contenteditable=''], [contenteditable='true'], [data-noeli], .eli-card, .trl-card, .eli-pop, #eli-chip, .rdr, .gr-d";
function selNow() {
  const s = getSelection(); if (!s || s.isCollapsed || !s.rangeCount) return null;
  const t = s.toString().replace(/\s+/g, " ").trim();
  if (t.length < 4 || t.length > 1800 || !/[A-Za-z]{3,}/.test(t)) return null;
  const a = s.anchorNode, n = a && (a.nodeType === 1 ? a : a.parentElement);
  if (!n || n.closest(NO_SEL)) return null;
  if (S.tab === "admin" || S.tab === "me") return null; // الإدارة وحسابي (وأوراقهم): بيها أسماء — ما ينرسل منها شي
  const r = s.getRangeAt(0).getBoundingClientRect(); if (!r.width && !r.height) return null;
  const cx = n.closest("[data-eli-ctx]");
  return { req: { text: t, ctx: cx ? cx.dataset.eliCtx : "", kind: "sel" }, r };
}
function chipAt(r) {
  if (!chip) {
    chip = document.createElement("button"); chip.id = "eli-chip"; chip.type = "button"; chip.hidden = true;
    chip.innerHTML = `<span aria-hidden="true">🧒</span>اشرحلي`;
    chip.addEventListener("pointerdown", (e) => e.preventDefault()); // ما يضيّع التحديد بالحاسبة
    chip.onclick = () => { const q = selReq; chipOff(); if (q) pop(q); };
    document.body.appendChild(chip);
  }
  chip.hidden = false;
  const W = chip.offsetWidth || 110, H = chip.offsetHeight || 40, vw = innerWidth, vh = innerHeight;
  let y = r.bottom + 14; if (y + H > vh - 10) y = r.top - H - 60; // تحت التحديد (فوكه قائمة النظام)
  chip.style.left = clamp(r.left + r.width / 2 - W / 2, 8, vw - W - 8) + "px"; chip.style.top = clamp(y, 8, vh - H - 8) + "px";
}
const chipOff = () => { if (chip) chip.hidden = true; selReq = null; };
function onSel() { clearTimeout(selT); selT = setTimeout(() => { const x = selNow(); if (!x) return chipOff(); selReq = x.req; chipAt(x.r); }, 380); }
function onScroll() { if (!chip || chip.hidden || rafS) return; rafS = requestAnimationFrame(() => { rafS = 0; const x = selNow(); if (x) chipAt(x.r); else chipOff(); }); }

// لوحة تحت (فوق أي ورقة مفتوحة، بدون ما تسدها)
export function pop(req, o = {}) {   // o.src = اللي ينكتب فوگ الشرح بدل النص (🎯 «أشّر واشرح»: الجزء المأشّر بس)
  closePop(true);
  const p = document.createElement("div"); p.id = "eli-pop"; p.className = "eli-pop";
  p.innerHTML = `<div class="eli-scr"></div><div class="eli-pp" role="dialog" aria-modal="true" aria-label="الشرح المبسّط"><p class="eli-src" dir="auto">${esc(o.src || (req.text.length > 260 ? req.text.slice(0, 260) + "…" : req.text))}</p>${shell({ own: true })}</div>`;
  document.body.appendChild(p);
  requestAnimationFrame(() => p.classList.add("open"));
  const card = p.querySelector(".eli-card");
  p.querySelector(".eli-scr").onclick = () => closePop();
  card.querySelector(".eli-x").onclick = () => closePop();
  card.querySelector(".eli-re").onclick = () => fill(card, req, { force: true });
  fill(card, req);
}
export function closePop(now = false) { const p = document.getElementById("eli-pop"); if (!p) return; if (now) return p.remove(); p.classList.remove("open"); setTimeout(() => p.remove(), 220); }

/* ---------- البداية (من app.js) ---------- */
let MO = null;
export function init() {
  if (MO || !document.body) return;
  try { if (!localStorage.getItem("mucom50.eli.seen")) document.documentElement.classList.add("eli-new"); } catch {}
  scan(document.body);
  MO = new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && !(n.classList && (n.classList.contains("eli-go") || n.classList.contains("eli-card")))) scan(n); });
  MO.observe(document.body, { childList: true, subtree: true });
  // أزرار الشرح (قبل أي ضغطة ثانية على نفس المكان — مثلاً «اضغط الجواب حتى يبين»)
  document.addEventListener("click", (e) => {
    const fl = e.target.closest && e.target.closest(".eli-flag"); if (fl) { e.preventDefault(); e.stopPropagation(); return flagOpen(fl); }
    const mo = e.target.closest && e.target.closest(".eli-mo"); if (mo) { e.preventDefault(); e.stopPropagation(); const x = mo.nextElementSibling; if (x) { x.hidden = !x.hidden; mo.setAttribute("aria-expanded", String(!x.hidden)); mo.textContent = x.hidden ? "اشرح لي أكثر" : "إخفاء التفصيل"; } return; }   // «اشرح لي أكثر» (🔎 🍎 ℹ️)
    const t = e.target.closest && e.target.closest(".eli-go, .eli-card:not([data-own]) .eli-x, .eli-card:not([data-own]) .eli-re"); if (!t) return;
    e.preventDefault(); e.stopPropagation();
    if (t.classList.contains("eli-go")) return toggle(t);
    const card = t.closest(".eli-card");
    if (t.classList.contains("eli-x")) { const go = card.parentElement && card.parentElement.querySelector(":scope > .eli-go, :scope > .eli-row > .eli-go"); if (go) go.classList.remove("on"); card.remove(); return; }
    fill(card, card._req, { force: true });
  }, true);
  document.addEventListener("selectionchange", onSel);
  addEventListener("scroll", onScroll, true);
  addEventListener("popstate", () => { chipOff(); closePop(true); });
}
