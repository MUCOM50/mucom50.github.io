// 🧠 «دماغ» المساعد الذكي — دوال بدون واجهة (تنفحص بـ node):
// نوع السؤال، اختيار المحاضرات المتعلقة بالسؤال، ذاكرة الأجوبة بالتلفون، واتصال Gemini (وقت محدد + بث + تفكير محدود + تبديل النموذج)
import { GEM_FALLBACK, cooled, cool, byCool, tfetch, retryable, httpErr, q429, busyErr } from "./aiproviders.js";

/* ---------- تطبيع النص (عربي/إنكليزي) ---------- */
export const norm = (s) => String(s || "").toLowerCase()
  .replace(/[ً-ٰٟـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/[گ]/g, "ك").replace(/[چ]/g, "ج");
const STOP = new Set(["the", "and", "of", "in", "to", "a", "an", "is", "are", "what", "how", "why", "for", "with", "on", "me", "about",
  "شنو", "شني", "شلون", "ليش", "اشرحلي", "اشرح", "عن", "على", "من", "في", "بال", "هاي", "هذا", "هذي", "الي", "اللي", "يعني", "سويلي", "اريد", "ابي", "مال", "وين", "شوكت", "بس", "كلش", "عندي", "عدنا", "لي", "اله", "الها"]);
export const words = (q) => norm(q).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1 && !STOP.has(w));

/* ---------- نوع السؤال ---------- */
const RX = {
  grades: /(درج[هت]|درجات|السعي|سعيي|نتيج|نتايج|معدل[يي]?\b|شكد\s*جبت|mark|grade)/,
  abs: /(غياب|غيابات|غيابي|غبت)/,   // 🔒 م3: غيابات الطالب تنجاوب بتلفونه (عربي بس — absence seizure سؤال دراسي)
  plat: /(امتحان|امتحاني|اختبار|كويز|quiz|exam|موعد|مواعيد|تبليغ|تبليغات|جدول|محاضر[هة]?\s*(اليوم|باجر)|اليوم|باجر|بكره|الاسبوع|شوكت|متى|وين\s+(محاضر|ملزم|ملف)|غياب|غيابات|سمنار|seminar|دوام|قاع[هة]|كروب|ممثل|مختبر\s*(اليوم|باجر)|خطه|خطتي|شكد\s*باقي|منهج\s*الامتحان|scope)/,
  study: /(اشرح|شرح|ليش|شلون|mechanism|اليه|الية|آلية|pathophys|drug|دواء|ادويه|علاج|treat|diagnos|تشخيص|symptom|اعراض|عرض|سبب|cause|قارن|مقارن|compare|difference|فرق|فروق|mcq|اسئل[هة]|سؤال|اختبرني|ملخص|لخص|high.?yield|فخ|mnemonic|حيل|احفظ|classification|تصنيف|types?|انواع|side effect|اعراض جانبي|moa|indication|contraindication|investigation|vs\.?|versus)/
};
// يرجع: grades / abs (نجاوب بالتلفون بدون AI — م3) | plat (معلومات المنصة) | study (شرح ودراسة) | mix
export function intentOf(q) {
  const t = norm(q);
  const g = RX.grades.test(t), s0 = RX.study.test(t), p = RX.plat.test(t), s = s0 || /[a-z]{4,}/.test(t);
  if (g && !s0) return "grades";
  if (RX.abs.test(t) && !s0) return "abs";
  if (p && !s) return "plat";
  if (s && !p) return "study";
  return "mix";
}

/* ---------- المحاضرات المتعلقة بالسؤال ---------- */
// l: { id, title, section, subjName, kind, number, topics, lecturer }
export function pickLecs(lecs, q, n = 12) {
  const ws = words(q); if (!ws.length) return [];
  const num = +((String(q).match(/\b(\d{1,2})\b/) || [])[1] || 0);
  const out = [];
  for (const l of lecs || []) {
    const head = norm(`${l.title} ${(l.topics || []).join(" ")}`), tail = norm(`${l.subjName || ""} ${l.section || ""} ${l.lecturer || ""}`);
    let s = 0;
    for (const w of ws) { if (head.includes(w)) s += w.length > 3 ? 2 : 1; else if (tail.includes(w)) s += 1; }
    if (!s) continue;
    if (num && +l.number === num) s += 1.5;
    out.push({ l, s });
  }
  return out.sort((a, b) => b.s - a.s).slice(0, n).map((x) => x.l);
}
// مقتطف من خلاصة الملزمة يخص السؤال (الفقرات اللي بيها كلمات السؤال أكثر شي)
export function excerpt(text, q, max = 3500) {
  const T = String(text || ""); if (T.length <= max) return T;
  const ws = words(q), parts = T.split(/\n(?=#)|\n{2,}/);
  const sc = parts.map((p, i) => { const t = norm(p); return { i, p, s: ws.reduce((a, w) => a + (t.includes(w) ? 1 : 0), 0) }; });
  const keep = new Set([0]); let len = parts[0].length;
  for (const x of sc.filter((x) => x.s > 0).sort((a, b) => b.s - a.s)) { if (len + x.p.length > max) continue; keep.add(x.i); len += x.p.length; }
  for (const x of sc) { if (len >= max * 0.8) break; if (!keep.has(x.i) && len + x.p.length <= max) { keep.add(x.i); len += x.p.length; } }
  return [...keep].sort((a, b) => a - b).map((i) => parts[i]).join("\n\n");
}

/* ---------- 🔒 م16 «أمانة المصطلحات»: بمكان واحد — ai.js يضيفها لكل طلب يمر من الطابور ---------- */
export const TERMS_RULE = `TERM FIDELITY (platform constitution, article 16 — applies to everything you write here):
- Write every medical/scientific term exactly as the source or handout writes it, with the same meaning it has in that sentence. Never replace a term with a «similar» word or a synonym the source does not use (basic stain ≠ simple stain · acidic ≠ acid-fast · leiomyoma ≠ fibroid).
- Never drop, add or change a qualifier (usually · often · almost always · initially · typically · moderately severe).
- When grading a student's answer against a model answer, a swapped term or a dropped qualifier is an error, not a full mark.
- Anything that is not in the source must be clearly marked as outside the handout.`;
// تعليمات بيها القاعدة أصلاً (🧒 SYS) ما تتكرر
export const withTerms = (sys) => { const s = String(sys || ""); return /TERM FIDELITY|never swap a term/i.test(s) ? s : s ? `${s}\n\n${TERMS_RULE}` : TERMS_RULE; };

/* ---------- 🔒 م3: الغيابات تنجاوب بالتلفون (مثل الدرجات) — من absenceContext() مال absence.js ---------- */
const LOCK = "🔒 جاوبتك من تلفونك — غياباتك ما تروح لأي ذكاء اصطناعي.";
export function absAnswer(ctx) {
  const L = String(ctx || "").split("\n").slice(1).map((x) => x.trim()).filter(Boolean);
  if (!L.length) return `ماكو غيابات مسجّلة بتلفونك لحد هسة — سجّلها من قسم الغيابات حتى أحسبلك وين وصلت 📋\n\n${LOCK}`;
  return `# غياباتك بالمختبرات\n${L.map((x) => { const [a, lim] = x.split(" | الحدود: "), i = a.indexOf(": "); return `- **${i > 0 ? a.slice(0, i) : a}**${i > 0 ? `: ${a.slice(i + 2)}` : ""}${lim ? ` (الحدود: ${lim})` : ""}`; }).join("\n")}\n\n${LOCK}`;
}

/* ---------- 🧑‍⚕️ أسئلة الذكاء الاصطناعي للطالب: اللي النموذج الثاني يحلها غير جوابها ينشال ---------- */
// d من blindDisagree: -1 = يتفق، رقم = الخيار اللي يشوفه صح
export function blindKeep(qs, d) {
  if (!Array.isArray(d) || d.length !== qs.length) return { keep: qs, drop: 0, checked: false };
  const keep = qs.filter((_, i) => d[i] === -1);
  return { keep, drop: qs.length - keep.length, checked: true };
}

/* ---------- 📄 صفحات الملزمة نفسها (م16): الأقرب للسؤال، بترتيبها بالملزمة، ضمن حد الحروف ---------- */
// pages: [نص صفحة 1، نص صفحة 2…] (من lecai.pagesOf) ← [{ p: رقم الصفحة، t: نصها }]
export function pickPages(pages, q, max = 4500, n = 3) {
  const ws = words(q); if (!ws.length || !Array.isArray(pages)) return [];
  const sc = pages.map((t, i) => { const x = norm(t); return { p: i + 1, t: String(t || ""), s: ws.reduce((a, w) => a + (x.includes(w) ? (w.length > 3 ? 2 : 1) : 0), 0) }; })
    .filter((x) => x.s > 0 && x.t.length > 30).sort((a, b) => b.s - a.s || a.p - b.p);
  const out = []; let len = 0;
  for (const x of sc) { if (out.length >= n) break; const t = x.t.length > max ? x.t.slice(0, max) : x.t; if (out.length && len + t.length > max) continue; out.push({ p: x.p, t }); len += t.length; }
  return out.sort((a, b) => a.p - b.p);
}
// الملزمة كلها بعلامة لكل صفحة (لأدوات المحاضرة)
export const pagesText = (pages) => (pages || []).map((t, i) => (String(t || "").trim() ? `--- page ${i + 1} ---\n${String(t).trim()}` : "")).filter(Boolean).join("\n\n");

/* ---------- ذاكرة الأجوبة (بالتلفون) ---------- */
// نفس السؤال الدراسي (بنفس الملازم) يرجع جوابه فوراً بدون ما ياكل من حصة اليوم
const AK = "mucom50.aians", AMAX = 40, ATTL = 3 * 864e5;
const store = (ls) => { try { return JSON.parse(ls.getItem(AK) || "{}") || {}; } catch { return {}; } };
export const ansKey = (q, extra = "") => norm(q).replace(/[^\p{L}\p{N}]+/gu, " ").trim() + "|" + extra;
export function ansGet(ls, key) { const s = store(ls), x = s[key]; return x && Date.now() - x.t < ATTL ? x.a : null; }
export function ansPut(ls, key, a) {
  if (!a || a.length < 40) return;
  const s = store(ls); s[key] = { a, t: Date.now() };
  const ks = Object.keys(s).filter((k) => Date.now() - s[k].t < ATTL).sort((x, y) => s[y].t - s[x].t);
  const o = {}; ks.slice(0, AMAX).forEach((k) => (o[k] = s[k]));
  try { ls.setItem(AK, JSON.stringify(o)); } catch {}
}

/* ---------- اتصال Gemini ---------- */
// body: جسم generateContent الجاهز. opts: { ms, onText, think (عدد tokens للتفكير، 0 = بدون) }
// - كل محاولة إلها وقت (ما يعلگ الطالب)، والنموذج المضغوط (429) يتأجل ونجرب اللي بعده
// - «التفكير» محدود ومضاف فوق حد الجواب، حتى الجواب ما ينقص بالنص
// - إذا النموذج ما يقبل إعداد التفكير (400) نعيد بدونه
// models: قائمة النماذج بالترتيب (الافتراضي: النموذج + بدائل Gemini). نماذج Gemma تتحوّل تلقائياً لصيغتها (gemmaBody)
export async function gemGen(key, model, body, { ms = 45000, onText = null, think = null, fetchImpl = null, models = null } = {}) {
  const F = fetchImpl || tfetch;
  let first;
  for (const m of byCool(models || [model, ...GEM_FALLBACK.filter((x) => x !== model)], (x) => cooled(key, x))) {
    const gem = isGemma(m), base = gem ? gemmaBody(body) : body;
    if (!base) { if (!first) first = httpErr(0, "too-big"); continue; }   // السياق أكبر من حد Gemma بالدقيقة: ما نضيّع حصته
    const gc = base.generationConfig || {};
    const withThink = think == null || gem ? base : { ...base, generationConfig: { ...gc, maxOutputTokens: (gc.maxOutputTokens || 1400) + think, thinkingConfig: { thinkingBudget: think } } };
    const st = !!onText;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:${st ? "streamGenerateContent?alt=sse&" : "generateContent?"}key=${encodeURIComponent(key)}`;
    const post = (b) => F(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }, ms);
    let r, j = {};
    try {
      r = await post(withThink);
      if (!r.ok && withThink !== base && r.status === 400) r = await post(base);
      if (r.ok && st && r.body) {
        const rd = r.body.getReader(), dec = new TextDecoder(); let buf = "", out = "", why = "";
        for (;;) {
          let tm; const stall = new Promise((_, rej) => { tm = setTimeout(() => rej(httpErr(0, "timeout")), 20000); });
          const { done, value } = await Promise.race([rd.read(), stall]).finally(() => clearTimeout(tm));
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let i; while ((i = buf.indexOf("\n")) >= 0) {
            const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
            if (!line.startsWith("data:")) continue;
            try {
              const d = JSON.parse(line.slice(5)), c = (d.candidates || [])[0] || {};
              const t = (c.content?.parts || []).filter((x) => !x.thought).map((x) => x.text || "").join("");
              if (c.finishReason) why = c.finishReason;
              if (t) { out += t; try { onText(out); } catch {} }
            } catch {}
          }
        }
        if (out.trim()) return { text: out.trim(), model: m, cut: why === "MAX_TOKENS" };
        throw httpErr(0, why === "SAFETY" ? "safety" : "empty stream");
      }
      j = await r.json().catch(() => ({}));
    } catch (e) { if (!first || (!busyErr(first) && busyErr(e))) first = e; if (!retryable(e) && !(gem && e.status === 400)) throw e; if (e.status === 429) cool(key, m, e); continue; }
    if (r.ok) {
      const c = (j.candidates || [])[0] || {};
      const text = (c.content?.parts || []).filter((x) => !x.thought).map((x) => x.text || "").join("").trim();
      if (text) return { text, model: m, cut: c.finishReason === "MAX_TOKENS" };
      const e = httpErr(0, c.finishReason === "SAFETY" ? "safety" : "empty"); if (!first) first = e; continue;
    }
    const e = httpErr(r.status, String((j.error && j.error.message) || r.status)); if (!first || (first.status === 404 && r.status !== 404) || (!busyErr(first) && busyErr(e))) first = e;
    if (r.status === 429) { e.q = q429(j); cool(key, m, e); }   // بالضبط شكد Google تريد ننتظر (حد الدقيقة / اليوم)
    else if (r.status === 404) cool(key, m, { q: { day: true } });   // النموذج مو متوفر لهالمفتاح (مثل 2.5 للمشاريع الجديدة): لا نعيده لحد باچر
    if (!retryable(e) && !(gem && r.status === 400)) throw e;   // Gemma قديم ما يقبل شي (صورة مثلاً): نجرب اللي بعده
  }
  throw first || httpErr(0, "no-model");
}

/* ---------- 🧠 Gemma: نموذج Google الثاني على نفس مفتاح Gemini (بدون حساب جديد) ---------- */
// حصة يومية مستقلة وأكبر من Gemini، بس حد التوكنز بالدقيقة صغير (~16 ألف لكل المفتاح)، فنرسله سياق مختصر بس
export const GEMMA = ["gemma-4-31b-it", "gemma-4-26b-a4b-it", "gemma-3-27b-it"];
export const isGemma = (m) => /^gemma/i.test(String(m || ""));
export const GEMMA_MAX_IN = 30000;   // حروف ≈ 10 آلاف توكن كحد أعلى للطلب الواحد
export const GEMMA_MAX_OUT = 2048;
const plen = (c) => (c.parts || []).reduce((n, p) => n + (p.text || "").length + (p.inlineData ? 1200 : 0), 0);
// يحوّل جسم Gemini لجسم يقبله Gemma: التعليمات تنضم لأول رسالة، بدون JSON mode وبدون «تفكير» وبدون أدوات؛ يقص التاريخ القديم إذا كبير
export function gemmaBody(body) {
  const sys = ((body.systemInstruction && body.systemInstruction.parts) || []).map((p) => p.text || "").join("\n");
  const gc = body.generationConfig || {}, json = gc.responseMimeType === "application/json";
  if (body.tools) return null;
  let contents = (body.contents || []).map((c) => ({ role: c.role === "model" ? "model" : "user", parts: [...(c.parts || [])] }));
  const size = () => sys.length + contents.reduce((n, c) => n + plen(c), 0);
  while (contents.length > 1 && size() > GEMMA_MAX_IN) { contents.shift(); while (contents.length > 1 && contents[0].role === "model") contents.shift(); }
  if (!contents.length || size() > GEMMA_MAX_IN) return null;
  const pre = (sys ? `[INSTRUCTIONS]\n${sys}\n[/INSTRUCTIONS]\n\n` : "") + (json ? "Reply with valid JSON only (no markdown, no code fences).\n\n" : "");
  if (pre) { const c0 = contents[0], t = c0.parts.findIndex((p) => "text" in p); if (t >= 0) c0.parts[t] = { text: pre + c0.parts[t].text }; else c0.parts.unshift({ text: pre }); }
  return { contents, generationConfig: { temperature: gc.temperature != null ? gc.temperature : 0.4, maxOutputTokens: Math.min(gc.maxOutputTokens || 1400, GEMMA_MAX_OUT) } };
}

/* ---------- 🧑‍⚕️ «مجلس النماذج»: نموذج ثاني يراجع الأول ويصحّحه ---------- */
// كلها اتصالات مباشرة من تلفون الطالب لمزوّد الذكاء الاصطناعي — صفر قراءات وصفر كتابات على Firebase
export const parseJSON = (t) => { const s = String(t || "").replace(/^```(?:json)?\s*|\s*```$/g, "").trim(); try { return JSON.parse(s); } catch {} const m = s.match(/\{[\s\S]*\}/); if (m) try { return JSON.parse(m[0]); } catch {} return null; };
// المراجعة تستاهل بس للجواب الدراسي اللي بيه معلومات تنحفظ (مو تحية أو جواب قصير)
export const worthCheck = (intent, ans) => (intent === "study" || intent === "mix") && String(ans || "").length >= 220;
export const CHECK_SYS = `You are a strict senior medical examiner reviewing a tutor's answer for 3rd-year medical students. Find ONLY real factual errors: wrong mechanisms, drugs, doses, classifications, numbers, lab values, associations, or a wrong MCQ answer key. If HANDOUT text is given, the handout is the reference for this exam, and these also count as errors: a technical term changed to a «similar» word or synonym the handout does not use (e.g. 'simple stain' where the handout says 'basic stain'), or a qualifier dropped or added so the claim changes (usually · often · almost always · initially · typically). Ignore style, language, missing extras and minor simplifications. Reply with JSON only: {"ok":true|false,"issues":[{"wrong":"<the exact wrong claim, short>","right":"<the correct fact, short>","why":"<one line>"}]} (max 5 issues; ok=true and empty issues if nothing is factually wrong).`;
export const checkMsg = (q, ans, src = "") => `${src ? `HANDOUT (reference):\n${String(src).slice(0, 6000)}\n\n` : ""}STUDENT QUESTION:\n${String(q).slice(0, 1500)}\n\nTUTOR ANSWER TO REVIEW:\n${String(ans).slice(0, 7000)}`;
export function parseCheck(t) {
  const j = parseJSON(t); if (!j || typeof j !== "object") return null;
  const issues = (Array.isArray(j.issues) ? j.issues : []).filter((x) => x && x.wrong && x.right).slice(0, 5).map((x) => ({ wrong: String(x.wrong).slice(0, 300), right: String(x.right).slice(0, 300), why: String(x.why || "").slice(0, 300) }));
  return { ok: !issues.length, issues };
}
export const FIX_SYS = `You wrote the ANSWER below for a medical student. A second, independent model flagged possible factual errors. Judge each flag yourself against the HANDOUT (if given) and standard medical textbooks. Fix ONLY the flags that are truly errors; reject flags that are wrong. A flag about a term or a qualifier is real when the HANDOUT writes it that way — then use the handout's exact wording. Keep everything else in the answer exactly as it is (same Iraqi Arabic dialect, same English medical terms, same markdown, same [[lec:ID]] codes). Reply with JSON only: {"answer":"<full corrected answer>","fixed":["<short Arabic note of each real fix>"],"rejected":["<short note of each flag you rejected>"]}`;
export const fixMsg = (q, ans, issues, src = "") => `${src ? `HANDOUT (reference):\n${String(src).slice(0, 6000)}\n\n` : ""}QUESTION:\n${String(q).slice(0, 1500)}\n\nANSWER:\n${ans}\n\nFLAGS FROM THE SECOND MODEL:\n${issues.map((x, i) => `${i + 1}. "${x.wrong}" → should be "${x.right}" (${x.why})`).join("\n")}`;
export function parseFix(t, orig) {
  const j = parseJSON(t); if (!j || typeof j.answer !== "string" || j.answer.trim().length < Math.min(120, String(orig).length * 0.5)) return null;
  return { answer: j.answer.trim(), fixed: (j.fixed || []).map(String).slice(0, 5), rejected: (j.rejected || []).map(String).slice(0, 5) };
}
// MCQ بالعمى: النموذج الثاني يحل الأسئلة بدون ما يشوف مفتاح الأجوبة، والاختلاف = سؤال مشكوك
export const BLIND_SYS = `You are an expert medical examiner. Solve each single-best-answer MCQ independently. Reply with JSON only: {"answers":[<0-based index of the best option for each question, in order>]}`;
export const blindMsg = (qs) => qs.map((q, i) => `Q${i + 1}. ${q.q}\n${q.o.map((o, k) => `${k}) ${o}`).join("\n")}`).join("\n\n");
export function blindDisagree(qs, t) {
  const j = parseJSON(t), a = j && Array.isArray(j.answers) ? j.answers : null; if (!a || a.length !== qs.length) return null;
  return qs.map((q, i) => (Number.isInteger(+a[i]) && +a[i] !== +q.a ? +a[i] : -1));
}
// حد يومي للمراجعة بكل جهاز (حتى الحصة المجانية مالت المزوّدين ما تخلص بسرعة)
export const COUNCIL_DAILY = 30;
export function councilBudget(ls) {
  const d = new Date().toDateString(); let q = {}; try { q = JSON.parse(ls.getItem("mucom50.aicouncil") || "{}") || {}; } catch {}
  if (q.d !== d) q = { d, n: 0 };
  return { left: COUNCIL_DAILY - q.n, use: () => { q.n++; try { ls.setItem("mucom50.aicouncil", JSON.stringify(q)); } catch {} } };
}
// منو يراجع: أي مزوّد من غير عائلة (Groq/OpenRouter/…) أول، وإذا ماكو غير Gemini نستعمل نموذج Gemini ثاني (أضعف كمراجعة)
// Gemma (نفس مفتاح Gemini) يدخل ويا المراجعين المختلفين. n: عدّاد حتى نتناوب بيناتهم ونوزّع الحصص (ما نخلّص حصة مزوّد واحد)
// المراجع ما يكون نفس النموذج اللي كتب الجواب
export function pickChecker(list, primaryModel, isCooled = () => false, { n = 0, gemma = true } = {}) {
  const pm0 = String(primaryModel || "");
  const other = list.filter((p) => p.kind !== "gemini" && p.model !== pm0 && !isCooled(p));
  const g = list.find((p) => p.kind === "gemini");
  if (g && gemma && !isGemma(pm0)) { const gm = GEMMA.find((m) => !isCooled({ ...g, model: m })); if (gm) other.push({ ...g, id: "gemma", kind: "gemma", name: "Gemma", model: gm, vision: false }); }
  if (other.length) return { ...other[Math.abs(n | 0) % other.length], diverse: true };
  if (!g) return null;
  const pm = isGemma(pm0) ? "" : pm0 || g.model || "gemini-flash-latest";
  const m = ["gemini-3.6-flash", "gemini-flash-lite-latest", "gemini-flash-latest"].find((x) => x !== pm && !isCooled({ ...g, model: x }));   // 2.5 صار للمشاريع القديمة بس (404)
  return m ? { ...g, model: m, name: "Gemini (" + m + ")", diverse: false } : null;
}
