// 🧠 «دماغ» المساعد الذكي — دوال بدون واجهة (تنفحص بـ node):
// نوع السؤال، اختيار المحاضرات المتعلقة بالسؤال، ذاكرة الأجوبة بالتلفون، واتصال Gemini (وقت محدد + بث + تفكير محدود + تبديل النموذج)
import { GEM_FALLBACK, cooled, cool, byCool, tfetch, retryable, httpErr } from "./aiproviders.js";

/* ---------- تطبيع النص (عربي/إنكليزي) ---------- */
export const norm = (s) => String(s || "").toLowerCase()
  .replace(/[ً-ٰٟـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/[گ]/g, "ك").replace(/[چ]/g, "ج");
const STOP = new Set(["the", "and", "of", "in", "to", "a", "an", "is", "are", "what", "how", "why", "for", "with", "on", "me", "about",
  "شنو", "شني", "شلون", "ليش", "اشرحلي", "اشرح", "عن", "على", "من", "في", "بال", "هاي", "هذا", "هذي", "الي", "اللي", "يعني", "سويلي", "اريد", "ابي", "مال", "وين", "شوكت", "بس", "كلش", "عندي", "عدنا", "لي", "اله", "الها"]);
export const words = (q) => norm(q).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1 && !STOP.has(w));

/* ---------- نوع السؤال ---------- */
const RX = {
  grades: /(درج[هت]|درجات|السعي|سعيي|نتيج|نتايج|معدل[يي]?\b|شكد\s*جبت|mark|grade)/,
  plat: /(امتحان|امتحاني|اختبار|كويز|quiz|exam|موعد|مواعيد|تبليغ|تبليغات|جدول|محاضر[هة]?\s*(اليوم|باجر)|اليوم|باجر|بكره|الاسبوع|شوكت|متى|وين\s+(محاضر|ملزم|ملف)|غياب|غيابات|سمنار|seminar|دوام|قاع[هة]|كروب|ممثل|مختبر\s*(اليوم|باجر)|خطه|خطتي|شكد\s*باقي|منهج\s*الامتحان|scope)/,
  study: /(اشرح|شرح|ليش|شلون|mechanism|اليه|الية|آلية|pathophys|drug|دواء|ادويه|علاج|treat|diagnos|تشخيص|symptom|اعراض|عرض|سبب|cause|قارن|مقارن|compare|difference|فرق|فروق|mcq|اسئل[هة]|سؤال|اختبرني|ملخص|لخص|high.?yield|فخ|mnemonic|حيل|احفظ|classification|تصنيف|types?|انواع|side effect|اعراض جانبي|moa|indication|contraindication|investigation|vs\.?|versus)/
};
// يرجع: grades (نجاوب بالتلفون بدون AI) | plat (معلومات المنصة) | study (شرح ودراسة) | mix
export function intentOf(q) {
  const t = norm(q);
  const g = RX.grades.test(t), s0 = RX.study.test(t), p = RX.plat.test(t), s = s0 || /[a-z]{4,}/.test(t);
  if (g && !s0) return "grades";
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
export async function gemGen(key, model, body, { ms = 45000, onText = null, think = null, fetchImpl = null } = {}) {
  const F = fetchImpl || tfetch;
  const gc = body.generationConfig || {};
  const withThink = think == null ? body : { ...body, generationConfig: { ...gc, maxOutputTokens: (gc.maxOutputTokens || 1400) + think, thinkingConfig: { thinkingBudget: think } } };
  let first;
  for (const m of byCool([model, ...GEM_FALLBACK.filter((x) => x !== model)], (x) => cooled(key, x))) {
    const st = !!onText;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:${st ? "streamGenerateContent?alt=sse&" : "generateContent?"}key=${encodeURIComponent(key)}`;
    const post = (b) => F(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }, ms);
    let r, j = {};
    try {
      r = await post(withThink);
      if (!r.ok && withThink !== body && r.status === 400) r = await post(body);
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
    } catch (e) { if (!first) first = e; if (!retryable(e)) throw e; if (e.status === 429) cool(key, m, e); continue; }
    if (r.ok) {
      const c = (j.candidates || [])[0] || {};
      const text = (c.content?.parts || []).filter((x) => !x.thought).map((x) => x.text || "").join("").trim();
      if (text) return { text, model: m, cut: c.finishReason === "MAX_TOKENS" };
      const e = httpErr(0, c.finishReason === "SAFETY" ? "safety" : "empty"); if (!first) first = e; continue;
    }
    const e = httpErr(r.status, String((j.error && j.error.message) || r.status)); if (!first || (first.status === 404 && r.status !== 404)) first = e;
    if (r.status === 429) cool(key, m, e);
    if (!retryable(e)) throw e;
  }
  throw first || httpErr(0, "no-model");
}

/* ---------- 🧑‍⚕️ «مجلس النماذج»: نموذج ثاني يراجع الأول ويصحّحه ---------- */
// كلها اتصالات مباشرة من تلفون الطالب لمزوّد الذكاء الاصطناعي — صفر قراءات وصفر كتابات على Firebase
export const parseJSON = (t) => { const s = String(t || "").replace(/^```(?:json)?\s*|\s*```$/g, "").trim(); try { return JSON.parse(s); } catch {} const m = s.match(/\{[\s\S]*\}/); if (m) try { return JSON.parse(m[0]); } catch {} return null; };
// المراجعة تستاهل بس للجواب الدراسي اللي بيه معلومات تنحفظ (مو تحية أو جواب قصير)
export const worthCheck = (intent, ans) => (intent === "study" || intent === "mix") && String(ans || "").length >= 220;
export const CHECK_SYS = `You are a strict senior medical examiner reviewing a tutor's answer for 3rd-year medical students. Find ONLY real factual errors: wrong mechanisms, drugs, doses, classifications, numbers, lab values, associations, or a wrong MCQ answer key. Ignore style, language, missing extras and minor simplifications. If HANDOUT text is given, the handout is the reference for this exam. Reply with JSON only: {"ok":true|false,"issues":[{"wrong":"<the exact wrong claim, short>","right":"<the correct fact, short>","why":"<one line>"}]} (max 5 issues; ok=true and empty issues if nothing is factually wrong).`;
export const checkMsg = (q, ans, src = "") => `${src ? `HANDOUT (reference):\n${String(src).slice(0, 6000)}\n\n` : ""}STUDENT QUESTION:\n${String(q).slice(0, 1500)}\n\nTUTOR ANSWER TO REVIEW:\n${String(ans).slice(0, 7000)}`;
export function parseCheck(t) {
  const j = parseJSON(t); if (!j || typeof j !== "object") return null;
  const issues = (Array.isArray(j.issues) ? j.issues : []).filter((x) => x && x.wrong && x.right).slice(0, 5).map((x) => ({ wrong: String(x.wrong).slice(0, 300), right: String(x.right).slice(0, 300), why: String(x.why || "").slice(0, 300) }));
  return { ok: !issues.length, issues };
}
export const FIX_SYS = `You wrote the ANSWER below for a medical student. A second, independent model flagged possible factual errors. Judge each flag yourself against the HANDOUT (if given) and standard medical textbooks. Fix ONLY the flags that are truly errors; reject flags that are wrong. Keep everything else in the answer exactly as it is (same Iraqi Arabic dialect, same English medical terms, same markdown, same [[lec:ID]] codes). Reply with JSON only: {"answer":"<full corrected answer>","fixed":["<short Arabic note of each real fix>"],"rejected":["<short note of each flag you rejected>"]}`;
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
export function pickChecker(list, primaryModel, isCooled = () => false) {
  const other = list.filter((p) => p.kind !== "gemini" && !isCooled(p));
  if (other.length) return { ...other[0], diverse: true };
  const g = list.find((p) => p.kind === "gemini"); if (!g) return null;
  const pm = primaryModel || g.model || "gemini-flash-latest";
  const m = ["gemini-2.5-flash", "gemini-flash-lite-latest", "gemini-flash-latest"].find((x) => x !== pm && !isCooled({ ...g, model: x }));
  return m ? { ...g, model: m, name: "Gemini (" + m + ")", diverse: false } : null;
}
