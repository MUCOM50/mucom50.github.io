// البحث الذكي + مساعد «اسأل المنصة» (Gemini) + مساعد صياغة التبليغات للكادر
import { EVENT_TYPES, CATEGORIES } from "./data.js";
import { needNet, isOff } from "./net.js";
import { S, isStaff, targetsMe, visibleAnn, isExpired, getSubjects, getLecturesIn, currentStage, vcached, getUsers } from "./state.js";
import { $, $$, esc, toast, openSheet, fmtDate, fmtDay, normName, icon, pl } from "./ui.js";
import { openLectureById } from "./lectures.js";
import { ttContext, examsContext } from "./timetable.js";
import { providersOf, callProvider, cooled, coolLeft, retryable, busyErr, withWait, GEM_FALLBACK, oaiBody } from "./aiproviders.js";
import { gemGen, intentOf, pickLecs, excerpt, words, norm, ansKey, ansGet, ansPut, worthCheck, CHECK_SYS, checkMsg, parseCheck, FIX_SYS, fixMsg, parseFix, BLIND_SYS, blindMsg, blindDisagree, councilBudget, pickChecker, COUNCIL_DAILY, GEMMA, isGemma, withTerms, absAnswer, blindKeep, pickPages } from "./aibrain.js";

const KN = { theory: "نظري", practical: "عملي" };
const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };

/* ---------- فهرس المنصة (ينبني مرة وحدة بالجلسة) ---------- */
let IDX = null;
async function buildIndex(force = false) {
  if (IDX && !force) return IDX;
  const subs = await getSubjects().catch(() => []);
  const cur = subs.filter((x) => x.stage === currentStage());
  const ids = cur.map((x) => x.id), lecs = [];
  lecs.push(...(await getLecturesIn(ids)));
  const sName = (id) => (subs.find((x) => x.id === id) || {}).name || "";
  const evq = () => S.api.query("events", { where: [["date", ">=", { __ts: Date.now() - 864e5 }]], orderBy: [["date", "asc"]], limit: 40 });
  const events = (await (isStaff() ? evq() : vcached("ev40", +((S.pub || {}).evVer) || 0, 6 * 36e5, evq)).catch(() => [])) // ⚡ نفس رقم نسخة المواعيد (evVer)
    .filter((e) => isStaff() || targetsMe(e.target));
  IDX = {
    subs: cur,
    lecs: lecs.filter((l) => isStaff() || targetsMe(l.target)).map((l) => ({ ...l, subjName: sName(l.subject) })),
    events,
    anns: S.anns.filter((a) => visibleAnn(a) && !isExpired(a)).slice(0, 40)
  };
  return IDX;
}

/* ---------- البحث ---------- */
// يطابق كل كلمة لوحدها (عربي/إنكليزي)، ويرتب حسب عدد الكلمات المطابقة
const tokens = (q) => String(q).toLowerCase().split(/\s+/).map((w) => normName(w).toLowerCase()).filter((w) => w.length > 1);
const score = (text, ws) => { const t = normName(text).toLowerCase(); return ws.reduce((a, w) => a + (t.includes(w) ? 1 : 0), 0); };
export async function openSearch(openAnn, q0 = "") {
  const b = openSheet(`<div class="srch">
    <div class="search big">🔎<input id="sq" type="search" placeholder="ابحث: محاضرة، قسم، سؤال، امتحان، تبليغ…" autocomplete="off"></div>
    <div id="sres"><p class="muted small pad">اكتب كلمة، مثل <b>hemolytic</b> أو <b>امتحان</b> أو <b>Inflammation 3</b>.</p></div>
    <button class="btn primary-soft block" id="toai">✨ ما لگيت اللي تريده؟ اسأل المساعد الذكي</button></div>`);
  const inp = $("#sq", b); inp.focus();
  $("#toai", b).onclick = () => openAssistant(inp.value.trim());
  let t;
  inp.oninput = () => { clearTimeout(t); t = setTimeout(run, 180); };
  if (q0) inp.value = q0;   // بحث جاهز بكلمة (مثلاً من «طب بابل اليومي»)
  await buildIndex();
  if (q0) run();
  async function run() {
    const q = inp.value.trim(), el = $("#sres", b); if (!el) return;
    if (q.length < 2) { el.innerHTML = ""; return; }
    const ws = tokens(q), num = (q.match(/\d+/) || [])[0];
    const L = IDX.lecs.map((l) => ({ l, s: score(`${l.subjName} ${l.section || ""} ${l.title} ${l.lecturer || ""} ${KN[l.kind]}`, ws) + (num && +num === l.number ? 0.5 : 0) }))
      .filter((x) => x.s >= Math.max(1, ws.length * 0.6)).sort((a, b) => b.s - a.s).slice(0, 12);
    const secs = new Map();
    IDX.lecs.forEach((l) => { if (l.section && score(`${l.subjName} ${l.section}`, ws) >= Math.max(1, ws.length * 0.6)) secs.set(l.subject + "|" + l.kind + "|" + l.section, l); });
    const E = IDX.events.filter((e) => score(`${e.title} ${e.note || ""} ${EVENT_TYPES[e.type] || ""}`, ws) >= Math.max(1, ws.length * 0.6)).slice(0, 6);
    const A = IDX.anns.map((a) => ({ a, s: score(`${a.title} ${a.body}`, ws) })).filter((x) => x.s >= Math.max(1, ws.length * 0.6)).sort((x, y) => y.s - x.s).slice(0, 6);
    const S2 = [...secs.values()].slice(0, 6);
    const tok = (run.tok = (run.tok || 0) + 1), none = !L.length && !E.length && !A.length && !S2.length;
    if (none) { el.innerHTML = `<p class="muted small pad" id="sq-none">ماكو نتائج لـ «${esc(q)}»</p><div id="sqq"></div>`; qsBox(ws, tok, el, false); return; }
    el.innerHTML = `
      ${S2.length ? `<h4>الأقسام</h4>${S2.map((l) => `<button class="sr" data-path="${esc(l.subject)}|${esc(l.kind)}|${esc(l.section)}"><i>📂</i><span><strong dir="auto">${esc(l.section)}</strong><small dir="auto">${esc(l.subjName)} · ${KN[l.kind]}</small></span></button>`).join("")}` : ""}
      ${L.length ? `<h4>المحاضرات</h4>${L.map(({ l }) => `<button class="sr" data-lec="${esc(l.id)}"><i>📄</i><span><strong dir="auto">${esc(l.title)}</strong><small dir="auto">${esc(l.subjName)} · ${KN[l.kind]}${l.section ? " · " + esc(l.section) : ""}</small></span></button>`).join("")}` : ""}
      ${E.length ? `<h4>المواعيد</h4>${E.map((e) => `<div class="sr"><i>📅</i><span><strong dir="auto">${esc(e.title)}</strong><small>${EVENT_TYPES[e.type] || ""} · ${fmtDay(e.date)}</small></span></div>`).join("")}` : ""}
      ${A.length ? `<h4>التبليغات</h4>${A.map(({ a }) => `<button class="sr" data-ann="${esc(a.id)}"><i>📢</i><span><strong dir="auto">${esc(a.title)}</strong><small>${esc(CATEGORIES[a.category] || "")} · ${fmtDate(a.createdAt)}</small></span></button>`).join("")}` : ""}`;
    $$("[data-lec]", el).forEach((x) => (x.onclick = () => openLectureById(x.dataset.lec)));
    $$("[data-ann]", el).forEach((x) => (x.onclick = () => openAnn(x.dataset.ann)));
    $$("[data-path]", el).forEach((x) => (x.onclick = () => { const [s, k, c] = x.dataset.path.split("|"); location.hash = `#lec/${s}/${k}/${encodeURIComponent(c)}`; }));
    el.insertAdjacentHTML("beforeend", `<div id="sqq"></div>`); qsBox(ws, tok, el, false);
  }
  // ❓ أسئلة البنك: المحفوظة بالتلفون فوراً، و«دوّر بكل البنك» ينزّل الباقي — الضغطة تفتح السؤال (ويا «🔎 ليش؟» بعد الجواب)
  async function qsBox(ws, tok, el, all) {
    const thr = Math.max(1, ws.length * 0.6), QB = await import("./qbank.js").catch(() => null); if (!QB) return;
    const r = await QB.searchQs((t) => { const s = score(t, ws); return s >= thr ? s : 0; }, { all }).catch(() => null);
    if (!r || tok !== run.tok) return;
    const box = $("#sqq", el); if (!box) return;
    if (r.hits.length) { const n0 = $("#sq-none", el); if (n0) n0.remove(); }
    box.innerHTML = (r.hits.length ? `<h4>الأسئلة${r.total > r.hits.length ? ` <small>(${r.total})</small>` : ""}</h4>${r.hits.map((h, i) => `<button class="sr" data-qi="${i}"><i>❓</i><span><strong dir="auto">${esc(String(h.q.q).slice(0, 140))}</strong><small dir="auto">${esc(h.sub)}${h.sec ? " · " + esc(h.sec) : ""}</small></span></button>`).join("")}` : "")
      + (r.miss && !all ? `<button class="btn sm ghost block" type="button" id="sqq-all">🔎 دوّر بأسئلة البنك كلها <small>(${r.miss} موضوع مو محفوظ بتلفونك)</small></button>` : "");
    $$("[data-qi]", box).forEach((x) => (x.onclick = () => { const h = r.hits[+x.dataset.qi]; QB.quiz([h.q], { title: "🔎 من البحث", bid: h.q.b, practice: true }); }));
    const ab = $("#sqq-all", box); if (ab) ab.onclick = () => { if (needNet("البحث بكل البنك")) return; ab.disabled = true; ab.textContent = "⏳ ينزّل الأسئلة…"; qsBox(ws, tok, el, true); };
  }
}

/* ---------- Gemini ---------- */
let CFG = null;
async function aiCfg() {
  if (CFG) return CFG;
  // ينحفظ بالتلفون 6 ساعات (قراءة وحدة بدل وحدة بكل فتحة للمساعد)
  try { const c = JSON.parse(localStorage.getItem("mucom50.aicfg") || "null"); if (c && Date.now() - c.t < 6 * 36e5 && !isStaff()) { CFG = c.d; return CFG; } } catch {}
  CFG = (await S.api.get("config/ai").catch(() => null)) || {};
  try { if (CFG.key) localStorage.setItem("mucom50.aicfg", JSON.stringify({ t: Date.now(), d: CFG })); } catch {}
  return CFG;
}
export async function aiReady() { const c = await aiCfg(); return !!((c.key || c.fbKey || providersOf(c).length) && c.enabled !== false); }
const DAILY = 40;
function quota() {
  const d = new Date().toDateString(), k = "mucom50.aiq";
  let q = {}; try { q = JSON.parse(LS(k) || "{}"); } catch {}
  if (q.d !== d) q = { d, n: 0 };
  return { left: DAILY - q.n, use: () => { q.n++; LS(k, JSON.stringify(q)); } };
}
// إذا النموذج مضغوط (high demand) نجرب اللي بعده تلقائياً
const FALLBACK = ["gemini-flash-latest", "gemini-flash-lite-latest", "gemini-3.6-flash"];   // 2.5 صار للمشاريع القديمة بس (404)
export async function tryModels(key, model, contents, extra = {}) {
  const list = [model, ...FALLBACK.filter((m) => m !== model)];
  let last, first;
  for (const m of list) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(key)}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contents, ...extra })
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok) return { model: m, text: ((j.candidates || [])[0]?.content?.parts || []).map((p) => p.text || "").join("").trim() };
    last = new Error(String((j.error && j.error.message) || r.status)); last.status = r.status;
    if (!first || (first.status === 404 && r.status !== 404)) first = last;
    // نكمل بس إذا المشكلة ضغط أو النموذج مو موجود؛ غيرها (مفتاح غلط) نوقف
    if (!(r.status === 503 || r.status === 429 || r.status === 404 || /demand|overload|unavailable|not found|quota/i.test(last.message))) throw last;
  }
  throw first || last; // نرجع أوضح خطأ (مو «النموذج مو موجود» مال آخر بديل)
}
export async function geminiRaw(contents, system, opts = {}) { return gemini(contents, system, opts); }
// نموذج احتياطي (OpenAI-compatible: Groq / OpenRouter) — يشتغل تلقائياً إذا Gemini خلص حده أو مضغوط
export const FB_PRESETS = {
  groq: { name: "Groq", url: "https://api.groq.com/openai/v1/chat/completions", model: "openai/gpt-oss-120b", site: "https://console.groq.com/keys" },
  openrouter: { name: "OpenRouter", url: "https://openrouter.ai/api/v1/chat/completions", model: "openrouter/free", site: "https://openrouter.ai/keys" }
};
export async function fbChat({ url, key, model }, contents, system, { json = false, max = 1400 } = {}) {
  const messages = [...(system ? [{ role: "system", content: system }] : []),
    ...contents.map((x) => ({ role: x.role === "model" ? "assistant" : "user", content: (x.parts || []).map((p) => p.text || "").join("\n") }))];
  const call = async (rf) => {
    const r = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ ...oaiBody(url, model, max), messages, temperature: 0.4, ...(rf ? { response_format: { type: "json_object" } } : {}) }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(String((j.error && (j.error.message || j.error)) || r.status)); e.status = r.status; throw e; }
    return ((j.choices || [])[0]?.message?.content || "").trim();
  };
  let t; try { t = await call(json); } catch (e) { if (json && e.status === 400) t = await call(false); else throw e; }
  return json ? t.replace(/^```(?:json)?\s*|\s*```$/g, "") : t;
}
const fbOf = (c) => c.fbKey ? { url: c.fbUrl || FB_PRESETS.groq.url, key: c.fbKey, model: c.fbModel || FB_PRESETS.groq.model } : null;
// المزوّدين الإضافيين (config/ai → extra): يشتغلون بالترتيب بعد Gemini والاحتياطي
async function extraChat(c, contents, system, opts, first, seen = []) {
  const xs = providersOf(c).filter((p) => p.id !== "gemini" && p.id !== "fb");
  const flat = contents.map((x) => ({ role: x.role === "model" ? "assistant" : "user", text: (x.parts || []).map((p) => p.text || "").join("\n") }));
  const last = flat.pop() || { text: "" };
  let err = first;
  for (const p of xs) {
    try { const t = await callProvider(p, { text: last.text, history: flat, system, json: !!opts.json, max: opts.max || 1400 }); S.aiVia = p.name; LAST = { model: p.model }; return t; }
    catch (e) { seen.push(e); err = !err || (!busyErr(err) && busyErr(e)) ? e : err; console.warn(p.name + " فشل:", e.message); }
  }
  throw err || new Error("nokey");
}
// 🚦 الطابور (طلب حسن 12/12: «يتحمل الضغط وبأفضل النتائج دائماً»): كل الطلبات تمر من هنا —
//  • طلبين بالكثير بنفس الوقت من كل تلفون (الباقي ينتظر دوره بالترتيب)
//  • إذا كل النماذج مضغوطة (429 / مشغول / مهلة) ما يصير خطأ: ننتظر بالضبط الوقت اللي Google تحدده (أو 3، 6، 12 ثانية…) + شوية عشوائي، ونعيد — لحد دقيقة وربع
//  • الخطأ الحقيقي (مفتاح غلط، طلب مرفوض) يطلع فوراً بدون انتظار
const SLOTS = 2; let slotsUsed = 0; const LINE = [];
const takeSlot = () => (slotsUsed < SLOTS ? (slotsUsed++, Promise.resolve()) : new Promise((r) => LINE.push(r)));
const giveSlot = () => { const n = LINE.shift(); if (n) n(); else slotsUsed = Math.max(0, slotsUsed - 1); };
// أقرب وقت يرجع بيه نموذج (إذا كلها مؤجّلة)
async function soonGem() {
  const c = await aiCfg(); if (!c.key) return null;
  const v = [c.model || "gemini-flash-latest", ...GEM_FALLBACK, ...(emgGemma() ? [] : GEMMA)].map((m) => coolLeft(c.key, m));
  return v.every((x) => x > 0) ? Math.min(...v) : null;
}
const waitToast = ({ n }) => { if (n === 1) toast("⏳ الذكاء الاصطناعي عليه ضغط هسة — دا أنتظر دوري وأعيد وحدي…"); };
async function gemini(contents, system, opts = {}) {
  if (isOff()) throw Object.assign(new Error("📶 المساعد الذكي يحتاج نت"), { offline: true }); // 📴 كل طلبات الذكاء الاصطناعي تمر من هنا
  if (opts.terms !== false) system = withTerms(system);   // 🔒 م16: «أمانة المصطلحات» بمكان واحد (aibrain.TERMS_RULE) — لكل طلب، والتعليمات اللي بيها القاعدة ما تتكرر
  await takeSlot();
  try {
    return await withWait(async () => {
      const seen = [];
      try { return await gemini1(contents, system, opts, seen); }
      catch (e) { if (!busyErr(e) && seen.some(busyErr)) throw seen.find(busyErr); throw e; } // واحد بس مضغوط؟ = ضغط (ننتظر)
    }, { maxWait: opts.maxWait != null ? opts.maxWait : opts.json ? 60000 : 75000, offline: isOff, soon: soonGem, onWait: opts.onWait || (opts.onText ? waitToast : null) });
  } finally { giveSlot(); }
}
// النموذج اللي جاوب آخر مرة (حتى الشرح يعرف إذا إجا من الأقوى لو من احتياطي)
export const lastVia = () => ({ via: S.aiVia || "", model: LAST.model || "" });
async function gemini1(contents, system, opts, seen) {
  const c = await aiCfg(), fb = fbOf(c);
  const textOnly = contents.every((x) => (x.parts || []).every((p) => "text" in p));
  const hasX = providersOf(c).some((p) => p.id !== "gemini" && p.id !== "fb");
  const pick = (a, b) => (!a || (!busyErr(a) && busyErr(b)) ? b : a);
  if (!c.key && (fb || hasX) && textOnly && !opts.search) {
    if (fb) { try { const t = await fbChat(fb, contents, system, opts); S.aiVia = "احتياطي"; return t; } catch (e) { seen.push(e); if (!hasX) throw e; return extraChat(c, contents, system, opts, e, seen); } }
    return extraChat(c, contents, system, opts, null, seen);
  }
  // 🧠 Gemma أول إذا الطلب طلبه (أسئلة المنصة الخفيفة) — يوفّر حصة Gemini لأسئلة الدراسة
  // وإذا كل نماذج Gemini خالصة حدها (مؤجّلة) نروح لـ Gemma مباشرة بدل ما الطالب ينتظر 3 محاولات فاشلة
  const gemOut = c.key && [c.model || "gemini-flash-latest", ...GEM_FALLBACK].every((m) => cooled(c.key, m));
  const gemmaFirst = (opts.prefer === "gemma" || gemOut) && c.key && !opts.search && !emgGemma();
  let gerr = null;
  if (gemmaFirst) { try { return await gemmaOnly(contents, system, opts); } catch (e) { seen.push(e); gerr = e; console.warn("Gemma:", e.message); } }
  try { const t = await geminiOnly(contents, system, opts); S.aiVia = "Gemini"; return t; }
  catch (e0) {
    seen.push(e0); let e = pick(e0, gerr);
    if (c.key && !opts.search && !gemmaFirst && !emgGemma() && retryable(e0)) { try { return await gemmaOnly(contents, system, opts); } catch (e2) { seen.push(e2); e = pick(e, e2); console.warn("Gemma:", e2.message); } }
    if ((!fb && !hasX) || !textOnly || opts.search) throw e;
    console.warn("Gemini فشل، نجرب الاحتياطي:", e0.message);
    if (fb) { try { const t = await fbChat(fb, contents, system, opts); S.aiVia = "احتياطي"; return t; } catch (e2) { seen.push(e2); e = pick(e, e2); if (!hasX) throw e; return extraChat(c, contents, system, opts, e, seen); } }
    return extraChat(c, contents, system, opts, e, seen);
  }
}
async function geminiOnly(contents, system, { json = false, max = 1400, search = false, onText = null, think = null, ms = 0 } = {}) {
  const c = await aiCfg();
  if (!c.key) throw new Error("nokey");
  // ⚡ كل طلب إله وقت، والنموذج المضغوط يتأجل، و«التفكير» محدود ومضاف فوق حد الجواب (ما ينقص الجواب بالنص)
  const out = await gemGen(c.key, c.model || "gemini-flash-latest", {
    contents,
    ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
    generationConfig: { temperature: 0.4, maxOutputTokens: max, ...(json && !search ? { responseMimeType: "application/json" } : {}) },
    ...(search ? { tools: [{ google_search: {} }] } : {})
  }, { ms: ms || (json ? 150000 : 60000), onText: json ? null : onText, think: think != null ? think : json ? 0 : 768 });
  LAST = { cut: out.cut, model: out.model };
  return out.text;
}
let LAST = {};
// 🧠 Gemma: نموذج Google ثاني على نفس المفتاح — يجاوب لمن Gemini يخلص حده، ويراجع أجوبة غيره. صفر قراءات على Firebase
const emgGemma = () => !!(S.pub && S.pub.emg && S.pub.emg.gemma);
async function gemmaOnly(contents, system, { json = false, max = 1400, onText = null, ms = 0 } = {}) {
  const c = await aiCfg();
  if (!c.key) throw new Error("nokey");
  const out = await gemGen(c.key, GEMMA[0], {
    contents, ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
    generationConfig: { temperature: 0.4, maxOutputTokens: max, ...(json ? { responseMimeType: "application/json" } : {}) }
  }, { models: GEMMA, ms: ms || (json ? 90000 : 60000), onText: json ? null : onText });
  LAST = { cut: out.cut, model: out.model }; S.aiVia = "Gemma";
  return json ? out.text.replace(/^```(?:json)?\s*|\s*```$/g, "") : out.text;
}
// نفس callProvider، بس المراجع Gemma يمشي من طريق gemGen (ما ينزل على حصة Gemini إذا فشل)
const askP = async (p, req) => p.kind !== "gemma" ? callProvider(p, req) : (await gemGen(p.key, p.model, {
  contents: [{ role: "user", parts: [{ text: req.text }] }], ...(req.system ? { systemInstruction: { parts: [{ text: req.system }] } } : {}),
  generationConfig: { temperature: req.temperature != null ? req.temperature : 0.2, maxOutputTokens: req.max || 800, ...(req.json ? { responseMimeType: "application/json" } : {}) }
}, { models: [p.model, ...GEMMA.filter((m) => m !== p.model)], ms: 40000 })).text;

// عرض الجواب: نفس عارض المساعد الدراسي (عناوين، جداول، قوائم) + روابط المحاضرات [[lec:ID]] تصير أزرار
let MDX = null;
function md(t) {
  let h;
  if (MDX) h = MDX(t);
  else { h = esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/^\s*[-*•]\s+(.+)$/gm, "<li>$1</li>").replace(/(<li>.*<\/li>\n?)+/g, (m) => `<ul>${m.replace(/\n/g, "")}</ul>`).replace(/\n{2,}/g, "<br><br>").replace(/\n/g, "<br>"); }
  return h.replace(/\[\[\s*p\s*:\s*([\w-]{2,60})\s*:\s*(\d{1,3})\s*\]\]/gi, (_, id, n) => ((IDX?.lecs || []).some((x) => x.id === id) ? `<button class="ai-lec ai-pg" data-pg="${esc(id)}:${+n}" aria-label="افتح الصفحة ${+n} بالملزمة">📄 ص ${+n}</button>` : ""))   // 📄 صفحة الملزمة (م16)
    .replace(/\[\[\s*(?:lec\s*:\s*)?([\w-]{2,60})\s*\]\]/gi, (_, id) => { const l = (IDX?.lecs || []).find((x) => x.id === id); return l ? `<button class="ai-lec" data-lec="${esc(id)}">📄 ${esc(l.subjName)} · ${esc(l.section ? l.section + " · " : "")}${esc(l.title)}</button>` : ""; });
}

const tms = (x) => (x && (x.toMillis ? x.toMillis() : x.seconds ? x.seconds * 1000 : +new Date(x))) || 0;
const lecLine = (l) => `${l.id} | ${l.subjName} | ${KN[l.kind]} | ${l.section || "-"} | ${l.number ? "Lec " + l.number + " | " : ""}${l.title}${(l.topics || []).length ? " | مواضيعها: " + l.topics.slice(0, 5).join("، ") : ""}`;
// 🧠 السياق على قد السؤال: المحاضرات المتعلقة بس (مو كل محاضرات المرحلة)، ومعلومات المنصة بس إذا السؤال عنها.
// ⚠️ لا اسم الطالب ولا درجاته تروح لـ Gemini (قاعدة حسن)
async function contextFor(q, intent, pin) {
  const p = S.profile || {}, plat = intent !== "study";
  const rel = pickLecs(IDX.lecs, q, plat ? 15 : 10);
  if (pin) { const l = IDX.lecs.find((x) => x.id === pin); if (l && !rel.includes(l)) rel.unshift(l); }
  const secIdx = IDX.subs.map((s) => { const m = new Map(); IDX.lecs.filter((l) => l.subject === s.id).forEach((l) => { const k = `${KN[l.kind]}: ${l.section || "-"}`; m.set(k, (m.get(k) || 0) + 1); }); return m.size ? `${s.name} → ${[...m].map(([k, n]) => `${k} (${n})`).join("، ")}` : ""; }).filter(Boolean).join("\n");
  const newest = plat ? IDX.lecs.slice().sort((a, b) => tms(b.fileAt || b.createdAt) - tms(a.fileAt || a.createdAt)).slice(0, 8) : [];
  let out = `اليوم: ${new Date().toLocaleDateString("ar-IQ", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
الطالب: الكروب ${p.subgroup || "-"} · المرحلة ${currentStage()}
المواد: ${IDX.subs.map((s) => s.name).join("، ")}

[أقسام المحاضرات بالمنصة (عدد المحاضرات)]
${secIdx || "ماكو"}

[محاضرات تخص السؤال: id | المادة | النوع | القسم | الرقم | العنوان]
${rel.map(lecLine).join("\n") || "ماكو محاضرة تطابق كلمات السؤال"}`;
  if (newest.length) out += `\n\n[آخر المحاضرات اللي انضافت]\n${newest.map(lecLine).join("\n")}`;
  if (plat) {
    const ev = IDX.events.map((e) => `${fmtDay(e.date)} | ${EVENT_TYPES[e.type] || ""} | ${e.title}`).join("\n");   // 🔒 م3: بلا ملاحظات (ممكن بيها أسماء)
    const ws = words(q);
    const an = IDX.anns.map((a, i) => ({ a, s: ws.reduce((n, w) => n + (norm(a.title + " " + a.body).includes(w) ? 1 : 0), 0) - i / 100 })).sort((x, y) => y.s - x.s).slice(0, 15)
      .map(({ a }) => `${fmtDate(a.createdAt)} | ${CATEGORIES[a.category] || "-"} | ${a.title}`).join("\n");   // 🔒 م3: العنوان بس — نص التبليغ ممكن بيه أسماء (الترتيب بالتلفون)
    const ctx = await Promise.all([ttContext(), examsContext(), import("./study.js").then((m) => m.studyContext())].map((x) => x.catch(() => "")));   // الغيابات تنجاوب بالتلفون (م3)
    out += `\n\n[المواعيد القادمة]\n${ev || "ماكو"}\n\n[التبليغات — عناوين بس]\n${an || "ماكو"}\n\n${ctx.filter(Boolean).join("\n\n")}`;
  }
  // 📚 من ملازم الدفعة نفسها (أقرب محاضرتين للسؤال): 📄 نص صفحات الملزمة أول — اللي نزلت بـ«دفتري» (بالتلفون، بلا تنزيل وبلا ذكاء اصطناعي، م16)،
  //    وإذا ماكو: الخلاصة (المحفوظة بالتلفون أول؛ قراءتين بالكثير وتنحفظ)
  const src = [];
  if (intent !== "plat") {
    const LA = await import("./lecai.js").catch(() => null);
    if (LA) for (const l of rel.slice(0, 4)) {
      if (src.length >= 2) break;
      const P = await LA.pagesOf(l).catch(() => null), pg = P ? pickPages(P, q, src.length ? 3000 : 4500) : [];
      if (pg.length) src.push({ l, pg });
    }
    // سؤال دراسي: نجيب الخلاصة حتى لو تحتاج قراءة؛ سؤال مخلوط: بس المحفوظة بالتلفون (صفر قراءات)
    const local = (l) => { if (LS("mucom50.mdg." + l.id)) return true; try { const c = JSON.parse(LS("mucom50.dg." + l.id) || "null"); return !!(c && c.t > (l.ai || 0)); } catch { return false; } };
    const cand = rel.filter((l) => !src.some((x) => x.l === l) && (intent === "study" ? (l.ai || local(l)) : local(l))).slice(0, 2 - src.length);
    for (const l of cand) { const d = LA && (await LA.getDigest(l).catch(() => null)), pg = d && d.exact ? pickPages(d.pages, q, 3000) : [];
      if (pg.length) src.push({ l, pg }); else if (d && d.text && !d.exact) src.push({ l, t: excerpt(d.text, q, cand.length > 1 ? 3200 : 5000) }); }
    if (src.length) out += `\n\n=== من ملازم الدفعة (المرجع الأول للجواب) ===\n${src.map((x) => x.pg
      ? x.pg.map(({ p, t }) => `### ${x.l.subjName} · ${x.l.title} · ص ${p} [[p:${x.l.id}:${p}]] — نص الملزمة نفسه\n${t}`).join("\n\n")
      : `### ${x.l.subjName} · ${x.l.title} [[lec:${x.l.id}]] — خلاصة (مو نص الملزمة)\n${x.t}`).join("\n\n")}`;
  }
  return { text: out, src: src.map((x) => x.l.id), exact: src.some((x) => x.pg), srcText: src.map((x) => x.pg ? x.pg.map(({ p, t }) => `### ${x.l.title} · p.${p}\n${t}`).join("\n\n") : `### ${x.l.title}\n${x.t}`).join("\n\n") };
}
const SYSTEM = `انت «مساعد MUCOM 50»، مساعد منصة طلبة المرحلة الثالثة بكلية الطب — الجامعة المستنصرية (بغداد). خبير بالطب وتدرّس مثل أشطر طالب سابق يشرح لصديقه.
اللغة: لهجة عراقية طبيعية، وكل المصطلحات الطبية والعلمية بالإنكليزي.

الدقة (أهم شي):
- أسئلة المنصة (مواعيد، امتحانات، جدول، تبليغات، وين محاضرة): جاوب بس من «معلومات المنصة». التبليغات توصلك بعناوينها بس: إذا يريد تفاصيل تبليغ، اذكر عنوانه وگله يفتحه من التبليغات. إذا المعلومة مو موجودة گول بصراحة إنها مو موجودة بالمنصة وانصحه يسأل الممثلية من «الطلبات». لا تألّف تاريخ أو رقم أو اسم أبداً.
- الأسئلة الدراسية: إذا اكو قسم «من ملازم الدفعة»، ابني جوابك عليه أول (هذا اللي يجي بامتحانهم) واذكر المحاضرة. أي معلومة تضيفها من معرفتك وهي مو بالملزمة حطها بعد «(من برّا الملزمة)».
- الصفحات اللي عنوانها «— نص الملزمة نفسه» هي الملزمة حرفياً: انقل المصطلح منها مثل ما مكتوب بالضبط، وبعد كل معلومة منها حط رمز صفحتها [[p:ID:رقم]] مثل ما بعنوانها (يصير زر «📄 ص» يفتح الصفحة). الخلاصة مو نص الملزمة — لا تحط إلها رمز صفحة.
- لا تألّف جرعات أو نسب أو قيم مختبرية. إذا مو متأكد گول «مو متأكد» بدل ما تخمّن. فرّق بين الحقيقة والاستنتاج.
- قبل ما ترسل، راجع بسرّك: هل كل mechanism ودواء وتصنيف صحيح ومطابق للملزمة؟

الشرح:
- على قد السؤال: سؤال قصير = جواب قصير ومباشر. بدون مقدمات ولا مجاملات.
- للمفاهيم: الفكرة بسطر ← الـ mechanism خطوة بخطوة بالأسهم (→) ← الربط السريري ← سطر «🪤 فخ الامتحان:».
- للمقارنات: جدول markdown بـ |.
- MCQ: الأسئلة أول (A–E)، وبالآخر عنوان «# الأجوبة» وكل جواب ويا سبب قصير.
- لما تذكر محاضرة موجودة بالمنصة، اكتب اسمها وبعدها رمزها [[lec:ID]] بالضبط (ID من القوائم) — الرمز يصير زر يفتح المحاضرة. لا تكتب ID بدون [[lec: ]].
- إذا الطالب دز صورة (سؤال، سلايد، جدول): اقرا اللي بيها وجاوب عليه.
- التنسيق: # للعناوين، - للنقاط، **غامق** للمصطلحات المهمة.
- لا تعطي نصائح علاجية لحالة شخصية حقيقية — وجّهه لطبيب.`;

// 📷 صورة من الكاميرا/المعرض: نصغّرها بالتلفون (≤1280px) قبل الإرسال
const shrink = (file) => new Promise((res, rej) => {
  const u = URL.createObjectURL(file), im = new Image();
  im.onload = () => { const k = Math.min(1, 1280 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
    c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res({ mime: "image/jpeg", data: c.toDataURL("image/jpeg", 0.82).split(",")[1] }); };
  im.onerror = () => { URL.revokeObjectURL(u); rej(new Error("img")); }; im.src = u;
});
// 📊 الدرجات تنجاوب داخل التلفون (ما تروح لأي AI)
async function gradesAnswer() {
  const t = await (await import("./grades.js")).gradesContext().catch(() => "");
  const L = t.split("\n").slice(1).filter(Boolean);
  if (!L.length) return "ماكو درجات منشورة الك بالمنصة لحد هسة. أول ما تنزل تلگاها بقسم الدرجات 📊";
  return `# درجاتك بالمنصة\n${L.map((x) => { const [s, ti, m, av] = x.split(" | "); return `- **${s} · ${ti}**: ${m}${av ? ` (${av})` : ""}`; }).join("\n")}\n\n🔒 هاي جاوبتك من تلفونك مباشرة — درجاتك ما تروح لأي ذكاء اصطناعي.`;
}

const CK = () => "mucom50.aichat." + (S.user?.uid || "x");
// المحادثة تبقى 12 ساعة بتلفون الطالب (لكل حساب لوحده)، وما تنحفظ صور
let chat = [], chatOf = null;
const loadChat = () => { if (chatOf === CK()) return; chatOf = CK(); try { const c = JSON.parse(localStorage.getItem(chatOf) || "null"); chat = c && Date.now() - c.t < 12 * 36e5 ? c.m : []; } catch { chat = []; } };
const saveChat = () => { try { localStorage.setItem(CK(), JSON.stringify({ t: Date.now(), m: chat.slice(-20).map(({ role, text, img, via, rev, local, st }) => ({ role, text, img: img ? 1 : 0, via, rev: rev && rev.st !== "run" ? rev : undefined, local: local ? 1 : undefined, st: st ? 1 : undefined })) })); } catch {} };
/* ---------- 🧑‍⚕️ مجلس النماذج: نموذج ثاني يراجع جواب الأول، والأول يحكم على الملاحظات ويصحّح ---------- */
// كله من تلفون الطالب للمزوّد مباشرة: صفر قراءات وكتابات على Firebase. حد 30 مراجعة باليوم بكل جهاز.
// يطفى من «🚨 وضع الطوارئ» (council)، أو يطفى وحده إذا المساعد كله موقوف. أي فشل = الجواب الأصلي يبقى مثل ما هو.
const emgCouncil = () => !!(S.pub && S.pub.emg && (S.pub.emg.council || (S.pub.emg.ai && !isStaff())));
const race = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
export async function councilOn() { if (emgCouncil()) return false; const c = await aiCfg(); return c.council !== false && councilBudget(localStorage).left > 0 && !!pickChecker(providersOf(c), c.model, () => false, { gemma: !emgGemma() }); }
export async function council({ q, ans, src = "", model = "", onPhase = null }) {
  if (!(await councilOn())) return null;
  const c = await aiCfg(), B = councilBudget(localStorage);
  const chk = pickChecker(providersOf(c), model || LAST.model || c.model, (p) => cooled(p.key, p.model), { n: COUNCIL_DAILY - B.left, gemma: !emgGemma() }); if (!chk) return null;
  const by = chk.diverse ? chk.name : "نموذج Gemini ثاني";
  B.use(); onPhase && onPhase("check", by);
  let res;
  try { res = parseCheck(await race(askP(chk, { text: checkMsg(q, ans, src), system: CHECK_SYS, json: true, max: 700, temperature: 0.1, fast: true }), 30000)); }
  catch (e) { console.warn("المراجعة فشلت:", e.message); return null; }
  if (!res) return null;
  if (res.ok) return { ans, by, fixed: [] };
  onPhase && onPhase("fix", by);
  try {
    const f = parseFix(await race(gemini([{ role: "user", parts: [{ text: fixMsg(q, ans, res.issues, src) }] }], FIX_SYS, { json: true, max: 3500, think: 1024 }), 70000), ans);
    if (f) return f.fixed.length ? { ans: f.answer, by, fixed: f.fixed, rejected: f.rejected } : { ans, by, fixed: [], rejected: f.rejected };
  } catch (e) { console.warn("التصحيح فشل:", e.message); }
  return { ans, by, fixed: [], doubt: res.issues };
}
// للكادر: النموذج الثاني يحل أسئلة MCQ بدون ما يشوف الجواب — يرجع لكل سؤال: -1 (يتفق) أو رقم الخيار اللي يشوفه صح
export async function blindCheck(qs) {
  if (!qs.length || emgCouncil()) return null;
  const c = await aiCfg(), chk = pickChecker(providersOf(c), LAST.model || c.model, (p) => cooled(p.key, p.model), { n: COUNCIL_DAILY - councilBudget(localStorage).left, gemma: !emgGemma() }); if (!chk) return null;
  try { const d = blindDisagree(qs, await race(askP(chk, { text: blindMsg(qs), system: BLIND_SYS, json: true, max: 400, temperature: 0, fast: true }), 45000)); return d ? { by: chk.diverse ? chk.name : "نموذج Gemini ثاني", d } : null; }
  catch (e) { console.warn("blind", e.message); return null; }
}
// 🧑‍⚕️ أسئلة الذكاء الاصطناعي للطالب («🤖 أسئلة»، «اختبرني»، المبارزة): نموذج ثاني يحلها أعمى قبل ما تطلع، واللي يختلف جوابه ينشال.
//    من حد المراجعة اليومي بالتلفون (30)؛ null = ما انفحصت (ماكو مراجع، خلص الحد، أو فشل) — الأسئلة تطلع مثل ما هي
export async function checkMCQs(qs) {
  if (!Array.isArray(qs) || !qs.length || emgCouncil()) return null;
  const B = councilBudget(localStorage); if (B.left <= 0) return null;
  const r = await blindCheck(qs.map((q) => ({ q: q.q, o: q.o, a: q.a }))).catch(() => null); if (!r) return null;
  B.use(); return { ...blindKeep(qs, r.d), by: r.by };
}
function revHTML(r) {
  const li = (a) => a.map((x) => `<li dir="auto">${esc(x)}</li>`).join("");
  if (r.st === "run") return `<small class="ai-rev run">🧑‍⚕️ ${esc(r.by || "نموذج ثاني")} ${r.ph === "fix" ? "لگى ملاحظات — ديصحّح الجواب…" : "يراجع الجواب…"}</small>`;
  if (r.st === "ok") return `<small class="ai-rev ok">✅ راجعه ${esc(r.by)} وما لگى أخطاء${(r.rejected || []).length ? ` (ورفضنا ${r.rejected.length} ملاحظة مو صحيحة)` : ""}</small>`;
  if (r.st === "fix") return `<details class="ai-rev fix"><summary>🧑‍⚕️ راجعه ${esc(r.by)} وتصحّح ${pl(r.fixed.length, "غلط")} ✓</summary><ul>${li(r.fixed)}</ul></details>`;
  if (r.st === "doubt") return `<details class="ai-rev doubt" open><summary>⚠️ ${esc(r.by)} يشك بهالنقاط — تأكد منها بالملزمة</summary><ul>${li(r.doubt.map((x) => `${x.wrong} ← ${x.right}`))}</ul></details>`;
  return "";
}
// opts: نص السؤال، أو { q, lec (ID محاضرة نخلي ملزمتها مرجع), img }
export async function openAssistant(prefill = "") {
  if (needNet("المساعد الذكي")) return; // 📴
  const o = typeof prefill === "string" ? { q: prefill } : (prefill || {});
  let pin = o.lec || "", img = null;
  loadChat();
  MDX = MDX || (await import("./lecai.js").then((m) => m.mdx).catch(() => null));
  const b = openSheet(`<div class="ai-chat">
    <header class="ai-h"><span class="ai-ic">${icon.spark}</span><div><strong>المساعد الذكي</strong><small id="aiq"></small></div><button class="btn sm ghost ai-new" id="ai-new" type="button">＋ محادثة جديدة</button></header>
    <div id="ai-log" class="ai-log"></div>
    <div class="ai-sug" id="ai-sug">${["شوكت امتحاني الجاي؟", "اشرحلي mechanism of inflammation ببساطة", "قارنلي بين hemolytic anemias بجدول", "سويلي 5 أسئلة MCQ عن hemolytic anemia", "شنو نزل محاضرات هالأسبوع؟"].map((x) => `<button class="chip" type="button">${esc(x)}</button>`).join("")}</div>
    <div class="ai-pv" id="ai-pv" hidden></div>
    <form id="ai-f" class="ai-f"><button class="btn ghost ai-cam" type="button" id="ai-cam" aria-label="صوّر سؤال أو سلايد" title="صوّر سؤال أو سلايد">📷</button><textarea name="q" rows="1" maxlength="1500" placeholder="اكتب سؤالك… أو صوّر سؤال/سلايد 📷" dir="auto"></textarea><button class="btn primary" type="submit">إرسال</button></form>
  </div>`, "full");
  const log = $("#ai-log", b), f = $("#ai-f", b), ta = $("textarea", f), qq = $("#aiq", b), pv = $("#ai-pv", b);
  const bub = (m, i) => `<div class="msg ${m.role}" data-i="${i}"${m.role === "model" && m.st ? " data-ai" : ""}>${m.role === "user" ? `${m.img ? `<span class="ai-imgtag">📷 صورة</span>` : ""}${esc(m.text)}` : md(m.text)}${m.role === "model" && m.via ? `<small class="ai-via">${esc(m.via)}</small>` : ""}${m.rev ? revHTML(m.rev) : ""}</div>`;
  // يحدّث فقاعة وحدة بس (حتى ما يخرب جواب ثاني ديطلع هسة)
  const redraw = (m) => { const i = chat.indexOf(m), el = log.querySelector(`.msg[data-i="${i}"]`); if (i < 0 || !el) return; el.outerHTML = bub(m, i); wire(log.querySelector(`.msg[data-i="${i}"]`) || log); };
  const wire = (el) => { $$("[data-lec]", el).forEach((x) => (x.onclick = () => openLectureById(x.dataset.lec)));
    $$("[data-pg]", el).forEach((x) => (x.onclick = async () => { const [id, n] = x.dataset.pg.split(":"), l = (IDX?.lecs || []).find((y) => y.id === id); if (l) (await import("./lecai.js")).openPage(l, +n, l.subjName); })); };   // 📄 الصفحة بـ«دفتري»
  const draw = () => {
    log.innerHTML = chat.length ? chat.map((m, i) => bub(m, i)).join("")
      : `<div class="msg model">هلا 👋 اسألني عن محاضرة، امتحان، تبليغ… أو خلّيني أشرحلك شي من المنهج. أگدر أقرا ملازمكم، وتگدر تصوّرلي سؤال أو سلايد 📷</div>`;
    wire(log); log.scrollTop = log.scrollHeight; qq.textContent = `باقيلك اليوم ${pl(Math.max(0, quota().left), "سؤال")}`;
  };
  if (!(await aiReady())) {
    log.innerHTML = `<div class="msg model">المساعد بعده ما مفعّل. ${isStaff() ? "فعّله من الإدارة ← الإعدادات ← المساعد الذكي." : "الكادر راح يفعّله قريباً 🤍"}</div>`;
    f.querySelector("[type=submit]").disabled = true; return;
  }
  draw();
  if (chat.length) $("#ai-sug", b)?.remove();
  $("#ai-new", b).onclick = () => { chat = []; pin = ""; saveChat(); draw(); };
  $$(".ai-sug .chip", b).forEach((x) => (x.onclick = () => { ta.value = x.textContent; f.requestSubmit(); }));
  $("#ai-cam", b).onclick = () => {
    const i = document.createElement("input"); i.type = "file"; i.accept = "image/*";
    i.onchange = async () => { const fl = i.files[0]; if (!fl) return; try { img = await shrink(fl); pv.hidden = false; pv.innerHTML = `<img src="data:image/jpeg;base64,${img.data}" alt=""><span>الصورة جاهزة — اكتب سؤالك عنها (أو دز بدون كتابة)</span><button type="button" class="x" aria-label="شيل الصورة">✕</button>`; $(".x", pv).onclick = () => { img = null; pv.hidden = true; pv.innerHTML = ""; }; } catch { toast("ما گدرت أفتح الصورة", "err"); } };
    i.click();
  };
  ta.oninput = () => { ta.style.height = "auto"; ta.style.height = Math.min(140, ta.scrollHeight) + "px"; };
  ta.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && matchMedia("(hover:hover)").matches) { e.preventDefault(); f.requestSubmit(); } };
  f.onsubmit = async (e) => {
    e.preventDefault();
    let q = ta.value.trim(); const pic = img; if (!q && !pic) return;
    if (!q) q = "جاوب على السؤال اللي بالصورة واشرحلي ليش.";
    if (emgAI()) return toast("المساعد موقوف مؤقتاً بسبب ضغط على المنصة — جرّب بعد شوية 🙏", "err");
    const intent = pic ? "study" : intentOf(q);
    $("#ai-sug", b)?.remove();
    const prevUser = chat.filter((m) => m.role === "user" && !m.local).slice(-1).map((m) => m.text).join(" ");
    chat.push({ role: "user", text: q, img: !!pic }); ta.value = ""; ta.style.height = "auto"; img = null; pv.hidden = true; pv.innerHTML = "";
    // الدرجات تنجاوب بالتلفون، وسؤالها وجوابها ما يطلعون أبداً بتاريخ المحادثة لأي نموذج (local)
    if (intent === "grades") { chat[chat.length - 1].local = true; chat.push({ role: "model", text: await gradesAnswer(), local: true }); saveChat(); draw(); return; }
    if (intent === "abs") { chat[chat.length - 1].local = true; chat.push({ role: "model", text: absAnswer(await import("./absence.js").then((m) => m.absenceContext()).catch(() => "")), local: true }); saveChat(); draw(); return; }   // 🔒 م3
    const qt = quota(); if (qt.left <= 0) { chat.pop(); draw(); ta.value = q; return toast("خلصت أسئلة اليوم — ارجع باجر 🌙", "err"); }
    draw();
    log.insertAdjacentHTML("beforeend", `<div class="msg model typing"><i></i><i></i><i></i></div>`); log.scrollTop = log.scrollHeight;
    const btn = f.querySelector("[type=submit]"); btn.disabled = true;
    let live = null, raf = 0;
    const onText = (t) => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; if (!live) { log.querySelector(".typing")?.remove(); log.insertAdjacentHTML("beforeend", `<div class="msg model live"></div>`); live = log.lastElementChild; } const nearEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 80; live.innerHTML = md(t); if (nearEnd) log.scrollTop = log.scrollHeight; }); };
    try {
      await buildIndex();
      const first = chat.length === 1 && !pic;
      const C = await contextFor(intent === "study" || intent === "mix" ? `${q} ${prevUser}` : q, intent, pin);
      const key = ansKey(q, C.src.join(","));
      const hit = first && intent === "study" ? ansGet(localStorage, key) : null;
      let ans, via = "", rev = null;
      if (hit) { ans = hit; via = "⚡ جواب محفوظ بتلفونك"; }
      else {
        const hist = chat.slice(0, -1).filter((m) => !m.local).slice(-8).map((m) => ({ role: m.role, parts: [{ text: m.text }] }));
        hist.push({ role: "user", parts: [{ text: q }, ...(pic ? [{ inlineData: { mimeType: pic.mime, data: pic.data } }] : [])] });
        LAST = {};
        ans = await gemini(hist, `${SYSTEM}\n\n=== معلومات المنصة ===\n${C.text}`, { onText, max: intent === "plat" ? 900 : 2200, think: intent === "plat" ? 0 : 1024, prefer: intent === "plat" && !pic ? "gemma" : "" });
        qt.use();
        if (LAST.cut) ans += "\n\n_(الجواب طويل وانگطع — اكتب «كمّل» حتى أكمّل)_";
        const check = !pic && !LAST.cut && worthCheck(intent, ans) && (await councilOn());
        if (first && intent === "study" && !LAST.cut && !check) ansPut(localStorage, key, ans);
        if (C.src.length) via = C.exact ? "📄 من صفحات ملزمتك" : "📚 من خلاصة ملازم الدفعة";
        if (check) rev = { st: "run", q, src: C.srcText, key: first && intent === "study" ? key : "", model: LAST.model || "" };
      }
      chat.push({ role: "model", text: ans || "ما گدرت أجاوب، جرّب تسأل بطريقة ثانية.", via, rev, st: ans && (intent !== "plat" || pic) ? 1 : undefined });   // st = جواب دراسي ← سطر «الملزمة أصح» (م16)
    } catch (err) {
      console.error(err);
      chat.pop(); ta.value = q; // نرجّع السؤال للخانة حتى يعيده بضغطة
      chat.push({ role: "model", text: /quota|exhaust|429/i.test(err.message) ? "المساعد وصل حده من Google هسة، جرّب بعد دقيقة 🙏 (سؤالك رجع بالخانة)" : /API key|referer|permission|403|nokey/i.test(err.message) ? "اكو مشكلة بإعداد المساعد — بلّغ الممثلية." : /safety/i.test(err.message) ? "ما گدرت أجاوب على هالسؤال بهالصيغة — جرّب تكتبه بشكل ثاني." : "صار خطأ بالاتصال (النت ضعيف أو Google مضغوط). سؤالك رجع بالخانة — دوس إرسال مرة ثانية." });
    } finally { if (raf) cancelAnimationFrame(raf); btn.disabled = false; saveChat(); draw(); }
    // 🧑‍⚕️ نموذج ثاني يراجع الجواب بالخلفية (الطالب يقرا ويكمل يسأل بنفس الوقت)
    const m = chat[chat.length - 1];
    if (m && m.rev && m.rev.st === "run") {
      const { q: rq, src, key: ck, model: am } = m.rev;
      const r = await council({ q: rq, ans: m.text, src, model: am, onPhase: (ph, by) => { m.rev = { st: "run", ph, by }; redraw(m); } }).catch(() => null);
      if (!r) delete m.rev;
      else { m.text = r.ans; m.rev = { st: r.fixed.length ? "fix" : r.doubt ? "doubt" : "ok", by: r.by, fixed: r.fixed, rejected: r.rejected || [], doubt: r.doubt || [] }; if (ck && !r.doubt) ansPut(localStorage, ck, r.ans); }
      saveChat(); redraw(m);
    }
  };
  if (o.q) { ta.value = o.q; f.requestSubmit(); }
}

/* ---------- مساعد الكادر: يرتّب نص التبليغ ---------- */
export async function polishAnnouncement(title, body) {
  // 🔒 م3: أي اسم أو كود حساب يتبدّل @P1 بالتلفون قبل ما يطلع (ctl.redact)، ويرجع اسم بالتلفون بعد الجواب
  await getUsers().catch(() => null); const C = await import("./ctl.js");
  const out = await gemini([{ role: "user", parts: [{ text: `العنوان الحالي: ${C.redact(title) || "(فارغ)"}\nالنص الحالي:\n${C.redact(body)}` }] }],
    `انت تكتب تبليغات رسمية لممثلية طلبة المرحلة الثالثة/طب المستنصرية. رتّب التبليغ: عنوان قصير وواضح (أقل من 80 حرف)، ونص مرتب ومختصر بالعربية الفصحى البسيطة، بدون مبالغة ولا إيموجي كثير. لا تضيف أي معلومة (تاريخ، مكان، رقم) مو موجودة بالنص الأصلي. الرموز مثل @P1 أسماء مخفية: خلّيها بمكانها بالضبط. رجّع JSON بس: {"title":"...","body":"..."}`, { json: true, terms: false });
  const j = JSON.parse(out.replace(/^```json|```$/g, "").trim());
  return { title: (j.title ? C.unredact(j.title) : title).slice(0, 120), body: (j.body ? C.unredact(j.body) : body).slice(0, 4000) };
}
// شرح خبر طبي باللهجة العراقية — من العنوان والمقتطف بس
export async function explainNews(it) {
  if (emgAI()) throw new Error("off");
  const qt = quota(); if (qt.left <= 0) throw new Error("daily");
  if (!(await aiReady())) throw new Error("nokey");
  const txt = await gemini([{ role: "user", parts: [{ text: `المصدر: ${it.s}\nالعنوان: ${it.t}\nالمقتطف: ${it.x || "-"}` }] }],
    `انت تشرح خبر طبي لطلاب مرحلة ثالثة طب باللهجة العراقية، والمصطلحات الطبية بالإنكليزي.
- اعتمد بس على العنوان والمقتطف اللي انطوك. لا تألّف أرقام أو نتائج أو أسماء مو مذكورة.
- اكتب: سطرين شنو الخبر، وبعدين **ليش يهمك كطالب** وربطه بمادة (Patho/Pharma/Micro/Para/Community/Internal) بشرح علمي قصير للمفهوم الأساسي.
- إذا المقتطف ناقص، گول إن التفاصيل بالخبر الأصلي. أقل من 130 كلمة.`, { max: 600 });
  qt.use(); return `<div data-ai>${md(txt)}</div>`;   // م16: تحته «الملزمة أصح»
}
export function resetAI() { CFG = null; IDX = null; chatOf = null; }
// حصة الطالب اليومية من المساعد (نفس العداد)
export function quotaLeft() { return Math.max(0, quota().left); } // طاقة الطالب اليوم (للزون)
export const DAILY_AI = () => DAILY;
const emgAI = () => !!(S.pub && S.pub.emg && S.pub.emg.ai && !isStaff()); // 🚨 وضع الطوارئ: المساعد موقوف للطلاب
export const aiOff = () => emgAI();   // 🚨 الممثلية وكّفت الذكاء الاصطناعي للطلاب (وضع الطوارئ) — الشرح الجاهز للدفعة يبقى يشتغل
export function useQuota() { if (emgAI()) throw new Error("off"); const q = quota(); if (q.left <= 0) throw new Error("daily"); q.use(); }
export async function ytKey() { return (await aiCfg()).ytKey || ""; }
