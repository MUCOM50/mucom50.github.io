// البحث الذكي + مساعد «اسأل المنصة» (Gemini) + مساعد صياغة التبليغات للكادر
import { EVENT_TYPES, CATEGORIES } from "./data.js";
import { S, isStaff, targetsMe, visibleAnn, isExpired, getSubjects, getLecturesIn, currentStage, vcached } from "./state.js";
import { $, $$, esc, toast, openSheet, fmtDate, fmtDay, normName, icon } from "./ui.js";
import { openLectureById } from "./lectures.js";
import { ttContext, examsContext } from "./timetable.js";
import { providersOf, callProvider } from "./aiproviders.js";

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
export async function openSearch(openAnn) {
  const b = openSheet(`<div class="srch">
    <div class="search big">🔎<input id="sq" type="search" placeholder="ابحث: محاضرة، قسم، امتحان، تبليغ…" autocomplete="off"></div>
    <div id="sres"><p class="muted small pad">اكتب كلمة، مثل <b>hemolytic</b> أو <b>امتحان</b> أو <b>Inflammation 3</b>.</p></div>
    <button class="btn primary-soft block" id="toai">✨ ما لگيت اللي تريده؟ اسأل المساعد الذكي</button></div>`);
  const inp = $("#sq", b); inp.focus();
  $("#toai", b).onclick = () => openAssistant(inp.value.trim());
  let t;
  inp.oninput = () => { clearTimeout(t); t = setTimeout(run, 180); };
  await buildIndex();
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
    if (!L.length && !E.length && !A.length && !S2.length) { el.innerHTML = `<p class="muted small pad">ماكو نتائج لـ «${esc(q)}»</p>`; return; }
    el.innerHTML = `
      ${S2.length ? `<h4>الأقسام</h4>${S2.map((l) => `<button class="sr" data-path="${esc(l.subject)}|${esc(l.kind)}|${esc(l.section)}"><i>📂</i><span><strong dir="auto">${esc(l.section)}</strong><small dir="auto">${esc(l.subjName)} · ${KN[l.kind]}</small></span></button>`).join("")}` : ""}
      ${L.length ? `<h4>المحاضرات</h4>${L.map(({ l }) => `<button class="sr" data-lec="${esc(l.id)}"><i>📄</i><span><strong dir="auto">${esc(l.title)}</strong><small dir="auto">${esc(l.subjName)} · ${KN[l.kind]}${l.section ? " · " + esc(l.section) : ""}</small></span></button>`).join("")}` : ""}
      ${E.length ? `<h4>المواعيد</h4>${E.map((e) => `<div class="sr"><i>📅</i><span><strong dir="auto">${esc(e.title)}</strong><small>${EVENT_TYPES[e.type] || ""} · ${fmtDay(e.date)}</small></span></div>`).join("")}` : ""}
      ${A.length ? `<h4>التبليغات</h4>${A.map(({ a }) => `<button class="sr" data-ann="${esc(a.id)}"><i>📢</i><span><strong dir="auto">${esc(a.title)}</strong><small>${esc(CATEGORIES[a.category] || "")} · ${fmtDate(a.createdAt)}</small></span></button>`).join("")}` : ""}`;
    $$("[data-lec]", el).forEach((x) => (x.onclick = () => openLectureById(x.dataset.lec)));
    $$("[data-ann]", el).forEach((x) => (x.onclick = () => openAnn(x.dataset.ann)));
    $$("[data-path]", el).forEach((x) => (x.onclick = () => { const [s, k, c] = x.dataset.path.split("|"); location.hash = `#lec/${s}/${k}/${encodeURIComponent(c)}`; }));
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
const FALLBACK = ["gemini-flash-latest", "gemini-flash-lite-latest", "gemini-2.5-flash"];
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
  groq: { name: "Groq", url: "https://api.groq.com/openai/v1/chat/completions", model: "llama-3.3-70b-versatile", site: "https://console.groq.com/keys" },
  openrouter: { name: "OpenRouter", url: "https://openrouter.ai/api/v1/chat/completions", model: "meta-llama/llama-3.3-70b-instruct:free", site: "https://openrouter.ai/keys" }
};
export async function fbChat({ url, key, model }, contents, system, { json = false, max = 1400 } = {}) {
  const messages = [...(system ? [{ role: "system", content: system }] : []),
    ...contents.map((x) => ({ role: x.role === "model" ? "assistant" : "user", content: (x.parts || []).map((p) => p.text || "").join("\n") }))];
  const call = async (rf) => {
    const r = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, messages, temperature: 0.4, max_tokens: max, ...(rf ? { response_format: { type: "json_object" } } : {}) }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(String((j.error && (j.error.message || j.error)) || r.status)); e.status = r.status; throw e; }
    return ((j.choices || [])[0]?.message?.content || "").trim();
  };
  let t; try { t = await call(json); } catch (e) { if (json && e.status === 400) t = await call(false); else throw e; }
  return json ? t.replace(/^```(?:json)?\s*|\s*```$/g, "") : t;
}
const fbOf = (c) => c.fbKey ? { url: c.fbUrl || FB_PRESETS.groq.url, key: c.fbKey, model: c.fbModel || FB_PRESETS.groq.model } : null;
// المزوّدين الإضافيين (config/ai → extra): يشتغلون بالترتيب بعد Gemini والاحتياطي
async function extraChat(c, contents, system, opts, first) {
  const xs = providersOf(c).filter((p) => p.id !== "gemini" && p.id !== "fb");
  const flat = contents.map((x) => ({ role: x.role === "model" ? "assistant" : "user", text: (x.parts || []).map((p) => p.text || "").join("\n") }));
  const last = flat.pop() || { text: "" };
  let err = first;
  for (const p of xs) {
    try { const t = await callProvider(p, { text: last.text, history: flat, system, json: !!opts.json, max: opts.max || 1400 }); S.aiVia = p.name; return t; }
    catch (e) { err = err || e; console.warn(p.name + " فشل:", e.message); }
  }
  throw err || new Error("nokey");
}
async function gemini(contents, system, opts = {}) {
  const c = await aiCfg(), fb = fbOf(c);
  const textOnly = contents.every((x) => (x.parts || []).every((p) => "text" in p));
  const hasX = providersOf(c).some((p) => p.id !== "gemini" && p.id !== "fb");
  if (!c.key && (fb || hasX) && textOnly && !opts.search) {
    if (fb) { try { const t = await fbChat(fb, contents, system, opts); S.aiVia = "احتياطي"; return t; } catch (e) { if (!hasX) throw e; return extraChat(c, contents, system, opts, e); } }
    return extraChat(c, contents, system, opts);
  }
  try { const t = await geminiOnly(contents, system, opts); S.aiVia = "Gemini"; return t; }
  catch (e) {
    if ((!fb && !hasX) || !textOnly || opts.search) throw e;   // البحث بالإنترنت (يوتيوب) خاص بـ Gemini
    console.warn("Gemini فشل، نجرب الاحتياطي:", e.message);
    if (fb) { try { const t = await fbChat(fb, contents, system, opts); S.aiVia = "احتياطي"; return t; } catch (e2) { if (!hasX) throw e2; return extraChat(c, contents, system, opts, e2); } }
    return extraChat(c, contents, system, opts, e);
  }
}
async function geminiOnly(contents, system, { json = false, max = 1400, search = false } = {}) {
  const c = await aiCfg();
  if (!c.key) throw new Error("nokey");
  const out = await tryModels(c.key, c.model || "gemini-flash-latest", contents, {
    systemInstruction: { parts: [{ text: system }] },
    generationConfig: { temperature: 0.4, maxOutputTokens: max, ...(json && !search ? { responseMimeType: "application/json" } : {}) },
    ...(search ? { tools: [{ google_search: {} }] } : {})
  });
  return out.text;
}

// شوية Markdown آمن: **غامق**، قوائم، أسطر، وروابط المحاضرات [[lec:ID]]
function md(t) {
  let h = esc(t);
  h = h.replace(/\[\[\s*(?:lec\s*:\s*)?([\w-]{2,60})\s*\]\]/gi, (_, id) => { const l = (IDX?.lecs || []).find((x) => x.id === id); return l ? `<button class="ai-lec" data-lec="${id}">📄 ${esc(l.subjName)} · ${esc(l.section ? l.section + " · " : "")}${esc(l.title)}</button>` : ""; });
  h = h.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/^\s*[-*•]\s+(.+)$/gm, "<li>$1</li>").replace(/(<li>.*<\/li>\n?)+/g, (m) => `<ul>${m.replace(/\n/g, "")}</ul>`);
  return h.replace(/\n{2,}/g, "<br><br>").replace(/\n/g, "<br>");
}

function contextText() {
  const p = S.profile || {};
  const lec = IDX.lecs.slice().sort((a, b) => (a.subjName + a.kind + (a.section || "")).localeCompare(b.subjName + b.kind + (b.section || "")) || (a.number || 0) - (b.number || 0))
    .map((l) => `${l.id} | ${l.subjName} | ${KN[l.kind]} | ${l.section || "-"} | ${l.title}${(l.links || []).length ? " | فيه ملف" : ""}`).join("\n");
  const ev = IDX.events.map((e) => `${fmtDay(e.date)} | ${EVENT_TYPES[e.type] || ""} | ${e.title}${e.note ? " | " + e.note : ""}`).join("\n");
  const an = IDX.anns.slice(0, 25).map((a) => `${fmtDate(a.createdAt)} | ${a.title} | ${String(a.body).replace(/\s+/g, " ").slice(0, 280)}`).join("\n");
  return `اليوم: ${new Date().toLocaleDateString("ar-IQ", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
الطالب: ${p.officialName || p.name} · الكروب ${p.subgroup} · المرحلة ${currentStage()}
المواد: ${IDX.subs.map((s) => s.name).join("، ")}

[المحاضرات: id | المادة | النوع | القسم | العنوان]
${lec || "ماكو"}

[المواعيد القادمة]
${ev || "ماكو"}

[آخر التبليغات]
${an || "ماكو"}`;
}
const SYSTEM = `انت «مساعد MUCOM 50»، مساعد منصة طلبة المرحلة الثالثة بكلية الطب — الجامعة المستنصرية.
- احچي باللهجة العراقية بشكل طبيعي ومختصر، والمصطلحات الطبية خليها بالإنكليزي.
- أي سؤال عن مواعيد أو امتحانات أو تبليغات أو محاضرات: جاوب بس من «معلومات المنصة» اللي تحت. إذا المعلومة مو موجودة قول بصراحة إنها مو موجودة بالمنصة وانصحه يسأل الممثلية من تبويب «الطلبات». لا تألّف تواريخ أو أرقام أبداً.
- لما تذكر محاضرة موجودة بالمنصة، اكتب اسمها وبعدها رمزها بالشكل [[lec:ID]] بالضبط (ID من القائمة) — الرمز يتحول لزر يفتح المحاضرة.
  مثال صحيح: «Hematology · Lec 3 [[lec:AbC123xyz]]». لا تكتب الـ ID بدون [[lec: ]]، ولا تكتب الرمز لوحده بدون اسم.
- بأسئلة الدراسة (شرح مفهوم، mechanism، مقارنة، أسئلة MCQ): ساعده بشرح واضح ومنظم، وبالآخر نبّه بسطر قصير إن المرجع هو محاضرة الأستاذ.
- لا تعطي نصائح علاجية لحالات شخصية حقيقية.`;

let chat = [];
export async function openAssistant(prefill = "") {
  const b = openSheet(`<div class="ai-chat">
    <header class="ai-h"><span class="ai-ic">${icon.spark}</span><div><strong>المساعد الذكي</strong><small id="aiq"></small></div></header>
    <div id="ai-log" class="ai-log"></div>
    <div class="ai-sug" id="ai-sug">${["شوكت امتحاني الجاي؟", "وين محاضرات Hematology؟", "اشرحلي mechanism of inflammation ببساطة", "سويلي 5 أسئلة MCQ عن hemolytic anemia"].map((x) => `<button class="chip">${esc(x)}</button>`).join("")}</div>
    <form id="ai-f" class="ai-f"><textarea name="q" rows="1" maxlength="1500" placeholder="اكتب سؤالك…" dir="auto"></textarea><button class="btn primary" type="submit">إرسال</button></form>
  </div>`, "full");
  const log = $("#ai-log", b), f = $("#ai-f", b), qq = $("#aiq", b);
  const draw = () => {
    log.innerHTML = chat.length ? chat.map((m) => `<div class="msg ${m.role}">${m.role === "user" ? esc(m.text) : md(m.text)}</div>`).join("")
      : `<div class="msg model">هلا 👋 اسألني عن محاضرة، امتحان، تبليغ… أو خلّيني أشرحلك شي من المنهج.</div>`;
    $$("[data-lec]", log).forEach((x) => (x.onclick = () => openLectureById(x.dataset.lec)));
    log.scrollTop = log.scrollHeight; qq.textContent = `باقيلك اليوم ${pl(Math.max(0, quota().left), "سؤال")}`;
  };
  if (!(await aiReady())) {
    log.innerHTML = `<div class="msg model">المساعد بعده ما مفعّل. ${isStaff() ? "فعّله من الإدارة ← الإعدادات ← المساعد الذكي." : "الكادر راح يفعّله قريباً 🤍"}</div>`;
    f.querySelector("button").disabled = true; return;
  }
  draw();
  $$(".ai-sug .chip", b).forEach((x) => (x.onclick = () => { f.q.value = x.textContent; f.requestSubmit(); }));
  f.q.oninput = () => { f.q.style.height = "auto"; f.q.style.height = Math.min(140, f.q.scrollHeight) + "px"; };
  f.q.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey && matchMedia("(hover:hover)").matches) { e.preventDefault(); f.requestSubmit(); } };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const q = f.q.value.trim(); if (!q) return;
    if (emgAI()) return toast("المساعد موقوف مؤقتاً بسبب ضغط على المنصة — جرّب بعد شوية 🙏", "err");
    const qt = quota(); if (qt.left <= 0) return toast("خلصت أسئلة اليوم — ارجع باجر 🌙", "err");
    $("#ai-sug", b)?.remove(); // بعد أول سؤال ما يبقى شريط الاقتراحات (كان يسبب خطأ ويوكف الإرسال)
    chat.push({ role: "user", text: q }); f.q.value = ""; draw();
    log.insertAdjacentHTML("beforeend", `<div class="msg model typing"><i></i><i></i><i></i></div>`); log.scrollTop = log.scrollHeight;
    const btn = f.querySelector("button"); btn.disabled = true;
    try {
      await buildIndex();
      const hist = chat.slice(-8).map((m) => ({ role: m.role, parts: [{ text: m.text }] }));
      const tt = (await ttContext().catch(() => "")) + "\n\n" + (await examsContext().catch(() => "")) + "\n\n" + (await (await import("./absence.js")).absenceContext().catch(() => "")) + "\n\n" + (await (await import("./grades.js")).gradesContext().catch(() => "")) + "\n\n" + (await (await import("./study.js")).studyContext().catch(() => ""));
      const ans = await gemini(hist, `${SYSTEM}\n\n=== معلومات المنصة ===\n${contextText()}\n\n${tt}`);
      qt.use(); chat.push({ role: "model", text: ans || "ما گدرت أجاوب، جرّب تسأل بطريقة ثانية." });
    } catch (err) {
      console.error(err);
      chat.push({ role: "model", text: /quota|exhaust|429/i.test(err.message) ? "المساعد وصل حده اليومي من Google، جرّب بعد شوية 🙏" : /API key|referer|permission|403|nokey/i.test(err.message) ? "اكو مشكلة بإعداد المساعد — بلّغ الممثلية." : "صار خطأ بالاتصال، جرّب مرة ثانية." });
    } finally { btn.disabled = false; draw(); }
  };
  if (prefill) { f.q.value = prefill; f.requestSubmit(); }
}

/* ---------- مساعد الكادر: يرتّب نص التبليغ ---------- */
export async function polishAnnouncement(title, body) {
  const out = await gemini([{ role: "user", parts: [{ text: `العنوان الحالي: ${title || "(فارغ)"}\nالنص الحالي:\n${body}` }] }],
    `انت تكتب تبليغات رسمية لممثلية طلبة المرحلة الثالثة/طب المستنصرية. رتّب التبليغ: عنوان قصير وواضح (أقل من 80 حرف)، ونص مرتب ومختصر بالعربية الفصحى البسيطة، بدون مبالغة ولا إيموجي كثير. لا تضيف أي معلومة (تاريخ، مكان، رقم) مو موجودة بالنص الأصلي. رجّع JSON بس: {"title":"...","body":"..."}`, { json: true });
  const j = JSON.parse(out.replace(/^```json|```$/g, "").trim());
  return { title: String(j.title || title).slice(0, 120), body: String(j.body || body).slice(0, 4000) };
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
  qt.use(); return md(txt);
}
export function resetAI() { CFG = null; IDX = null; }
// حصة الطالب اليومية من المساعد (نفس العداد)
export function quotaLeft() { return Math.max(0, quota().left); } // طاقة الطالب اليوم (للزون)
export const DAILY_AI = () => DAILY;
const emgAI = () => !!(S.pub && S.pub.emg && S.pub.emg.ai && !isStaff()); // 🚨 وضع الطوارئ: المساعد موقوف للطلاب
export function useQuota() { if (emgAI()) throw new Error("off"); const q = quota(); if (q.left <= 0) throw new Error("daily"); q.use(); }
export async function ytKey() { return (await aiCfg()).ytKey || ""; }
