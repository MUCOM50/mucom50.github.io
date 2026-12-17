// 🧠 المساعد الدراسي لكل محاضرة: فكرة سريعة، شرح، ملخص، High-yield، مقارنة، فلاش كاردز، اختبرني، اسأل…
// المحتوى: «خلاصة الملف» اللي يطلعها المساعد مرة وحدة من PDF المحاضرة (الكادر) وتنحفظ بـ qbank/lx__{id} للكل
// النتائج شخصية: كل طالب يولّد لنفسه وتنحفظ بتلفونه بس (محد يشوفها غيره)
import { NOW } from "./data.js";
import { needNet, isOff } from "./net.js";
import { S, isStaff, canLectures, audit, needMember, noteGet, noteSet } from "./state.js";
import { $, $$, esc, toast, openSheet, numLabel } from "./ui.js";

const canPrep = () => canLectures();
const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
const DG = (id) => "lx__" + id;

/* ---------- خلاصة الملف ---------- */
const b64 = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(blob); });
async function ai() { const m = await import("./ai.js"); if (!(await m.aiReady())) throw new Error("المساعد الذكي مو مفعّل بعد"); return m; }
// يقرا الـ PDF ويطلع: خلاصة كاملة للمعلومات + المواضيع + كلمات بحث يوتيوب
export async function digestPdf(l, blob) {
  const { geminiRaw } = await ai();
  if (blob.size > 18 * 1048576) throw new Error("الملف أكبر من 18MB");
  const out = await geminiRaw([{ role: "user", parts: [{ inlineData: { mimeType: "application/pdf", data: await b64(blob) } }, { text: `This is a medical school lecture handout: "${l.title}"${l.section ? ` (section: ${l.section})` : ""}.
1) "digest": rewrite ALL of its educational content as dense structured study notes in English (headings with #, bullet points, keep every fact, number, drug name, classification, mechanism, table (as rows "a | b | c") and clinical point; skip slide decoration). Max ~2500 words. Do not add facts that are not in the file.
2) "topics": 3-7 main topics (short textbook phrases).
3) "queries": 3 precise YouTube search queries for exactly this content.
JSON only: {"digest":"...","topics":["..."],"queries":["..."]}` }] }], "Reply with JSON only.", { json: true, max: 9000 });
  const j = JSON.parse(out.replace(/^```json|```$/g, "").trim());
  if (!j.digest || j.digest.length < 200) throw new Error("ما گدر يقرا الملف — يمكن صور بس أو محمي");
  return { text: String(j.digest).slice(0, 30000), topics: (j.topics || []).map(String).slice(0, 7), yq: (j.queries || []).map(String).slice(0, 4) };
}
// الكادر: يحفظ الخلاصة للكل + يعلّم المحاضرة إنها جاهزة
export async function saveDigest(l, d) {
  await S.api.batch([
    { op: "set", path: `qbank/${DG(l.id)}`, data: { lecId: l.id, subject: l.subject, title: l.title, text: d.text, topics: d.topics, by: S.profile.name, at: NOW } },
    { op: "update", path: `lectures/${l.id}`, data: { ai: Date.now(), topics: d.topics, yq: d.yq, updatedAt: NOW } }
  ]);
  Object.assign(l, { ai: Date.now(), topics: d.topics, yq: d.yq });
  LS("mucom50.dg." + l.id, { t: Date.now(), d: { text: d.text } });
  audit("lec_digest", l.id, l.title);
}
/* ---------- 📄 صفحات الملزمة نفسها (م16 — «الجواب من صفحة الملزمة»، حسن 17/12) ----------
   • النص يطلع من الـ PDF بالتلفون (pdf.js، بلا ذكاء اصطناعي): من ملف الملزمة اللي نزل بـ«دفتري» (inkdb «pdf»)، أو ينزل من Drive بس إذا الطالب طلب (fetch)
   • ينحفظ بالتلفون (IndexedDB mucom50-ai، 30 يوم) — الملزمة المصوّرة (بلا نص) = null ← الخلاصة. صفر قراءات Firebase */
let PDB = null;
const pdb = () => PDB || (PDB = new Promise((res, rej) => { const r = indexedDB.open("mucom50-ai", 1); r.onupgradeneeded = () => r.result.createObjectStore("pg"); r.onsuccess = () => res(r.result); r.onerror = () => { PDB = null; rej(r.error); }; }));
const ptx = (mode, fn) => pdb().then((d) => new Promise((res) => { const t = d.transaction("pg", mode), q = fn(t.objectStore("pg")); t.oncomplete = () => res(q && q.result); t.onerror = t.onabort = () => res(null); }));
const PG_MAX = 26000;   // أكثر من 26 ألف حرف = طويلة على أدوات المحاضرة كلها (تبقى لأسئلة المساعد بصفحاتها)
const handOf = (R, l) => (l.links || []).find((x) => x && R.readable(x.url, x.label || ""));
export async function pagesOf(l, { fetch = false } = {}) {
  const R = await import("./reader.js"), lk = handOf(R, l), fid = lk && R.driveId(lk.url); if (!fid) return null;
  const k = "d:" + fid, c = await ptx("readonly", (s) => s.get(k)).catch(() => null);
  if (c && Date.now() - c.at < 30 * 864e5) return c.n ? c.p : null;
  let bytes = null;
  const DB = await import("./inkdb.js");
  if ((await DB.keys("pdf").catch(() => [])).includes(k)) bytes = await R.cached(k).catch(() => null);
  if (!bytes && fetch && !isOff()) bytes = await R.handoutBytes(fid, l.title || "", isStaff()).catch(() => null);
  if (!bytes) return null;
  const { doc } = await (await import("./inkpdf.js")).open(bytes), out = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const pg = await doc.getPage(i), tc = await pg.getTextContent();
    out.push(tc.items.map((x) => (x.str || "") + (x.hasEOL ? "\n" : " ")).join("").replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim());
    try { pg.cleanup(); } catch {}
  }
  try { doc.destroy(); } catch {}
  const tot = out.join("").replace(/\s+/g, "").length, n = tot >= 60 && tot / Math.max(1, out.length) >= 25;   // مصوّرة (سكانر) = تقريباً بلا نص بكل صفحة
  await ptx("readwrite", (s) => s.put({ p: out, n, at: Date.now() }, k)).catch(() => null);
  return n ? out : null;
}
// 📄 «ص N» من جواب المساعد ← الملزمة تنفتح بـ«دفتري» على نفس الصفحة
export async function openPage(l, n, subjName = "") {
  const R = await import("./reader.js"), lk = handOf(R, l);
  if (!lk) return toast("ملزمة هالمحاضرة مو PDF من Drive", "err");
  return R.openHandout(l, lk.url, lk.label || "", { subjName: subjName || l.subjName || "", staff: isStaff(), page: +n || 0 });
}
export async function getDigest(l) {
  // 📄 نص صفحات الملزمة نفسها أول (إذا نزلت بالتلفون وتنقرا وكلها تدخل) — المصطلح مثل ما مكتوب بالملزمة (م16)، والخلاصة بعدها
  const P = await pagesOf(l).catch(() => null), PT = P ? (await import("./aibrain.js")).pagesText(P) : "";
  if (PT && PT.length <= PG_MAX) return { text: PT, pages: P, exact: true };
  const pd = await digestOnly(l);
  return pd || (PT ? { text: PT.slice(0, PG_MAX), pages: P, exact: true, cut: true } : null);
}
async function digestOnly(l) {
  const mine = LS("mucom50.mdg." + l.id); // خلاصة شخصية إذا الطالب اختار الملف من تلفونه
  if (!l.ai && mine) return { text: mine.text, own: true };
  if (!l.ai) return null;
  const c = LS("mucom50.dg." + l.id);
  if (c && c.t > l.ai) return c.d;
  const d = await S.api.get(`qbank/${DG(l.id)}`).catch(() => null);
  if (d && d.text) { LS("mucom50.dg." + l.id, { t: Date.now(), d: { text: d.text } }); return { text: d.text }; }
  return mine ? { text: mine.text, own: true } : null;
}
async function fileBlob(l) {
  const up = await import("./upload.js");
  const fid = (l.links || []).map((x) => up.driveFileId(x.url)).find(Boolean);
  if (fid && up.driveReady()) { const bl = await up.driveFetch(fid).catch(() => null); if (bl) return bl; }
  return null;
}
export const pickPdf = () => new Promise((res) => {
  const i = document.createElement("input"); i.type = "file"; i.accept = "application/pdf";
  i.onchange = () => res(i.files[0] || null); addEventListener("focus", () => setTimeout(() => !i.files.length && res(null), 900), { once: true }); i.click();
});

/* ---------- الأدوات ---------- */
const TOOLS = [
  { k: "quick", i: "⚡", n: "فكرة سريعة", d: "شنو المحاضرة بدقيقة", p: "Give the big picture of this lecture in 5-7 short lines: what it is about, the core idea, and why it matters clinically. End with one line: «أهم شي لازم يطلع وياك:»." },
  { k: "explain", i: "📖", n: "اشرحلي المحاضرة", d: "شرح كامل خطوة خطوة", p: "Explain the whole lecture step by step like a great senior student teaching a friend: build from basics to mechanisms to clinical correlation, use simple analogies, use headings (#) per part. Make it stick for the exam." },
  { k: "sum", i: "📝", n: "ملخص منظم", d: "عناوين ونقاط للمراجعة", p: "Write an organized revision summary: headings (#) and concise bullets covering every important point, definitions, classifications, numbers and drugs. No filler." },
  { k: "hy", i: "🎯", n: "High-yield والفخاخ", d: "شنو يجي بالامتحان", p: "List the high-yield exam points of this lecture (numbered), then a section «# فخاخ الامتحان» with common traps/confusions, then «# أسئلة متوقعة» with 4 likely exam questions (short)." },
  { k: "mech", i: "🔀", n: "الآلية خطوة بخطوة", d: "Flowchart بالأسهم", p: "Show the key mechanism(s)/pathophysiology/pathways of this lecture as step-by-step flowcharts using arrows (→ and ↓), one per process, each with a 1-line Iraqi explanation." },
  { k: "cmp", i: "🧩", n: "جداول مقارنة", d: "قارن الأشياء اللي تتلخبط", p: "Build 1-3 comparison tables (markdown tables with | ) between the things in this lecture that students mix up (types, drugs, diseases, features). Then 2 lines on how to tell them apart quickly." },
  { k: "mnem", i: "🧠", n: "حيل للحفظ", d: "Mnemonics وربط", p: "Give memorable mnemonics, acronyms and memory hooks for the hardest-to-memorize lists in this lecture. For each: the list, the mnemonic, and a funny Iraqi way to remember it." },
  { k: "cards", i: "🃏", n: "فلاش كاردز", d: "اقلب وراجع", json: true },
  { k: "test", i: "❓", n: "اختبرني", d: "5 أسئلة MCQ من المحاضرة", json: true },
  { k: "ask", i: "💬", n: "اسأل عن المحاضرة", d: "أي شي ما فهمته" }
];
const SYS = (hasFile) => `You are an expert medical tutor for 3rd-year medical students at Mustansiriya College of Medicine (Baghdad).
Write in natural Iraqi Arabic dialect (عراقي) but keep ALL medical/scientific terms in English. Be accurate, clear and exam-focused; prefer understanding (mechanism → consequence → clinical) over rote memorization.
${hasFile ? "Base your answer ONLY on the LECTURE MATERIAL provided. If something is not in it, say «هذا مو موجود بالملزمة» before adding general knowledge (mark it clearly)." : "The lecture file is NOT available; use standard textbook knowledge for this topic and keep it at 3rd-year level."}
Formatting: use # for headings, - for bullets, **bold** for key terms, markdown tables with |. No preamble.`;

const store = () => LS("mucom50.lai." + (S.user?.uid || "x")) || {};
function keep(lid, k, v) {
  const s = store(); s[lid] = s[lid] || {}; s[lid][k] = { v, t: Date.now() }; s[lid]._t = Date.now();
  const ids = Object.keys(s); if (ids.length > 40) delete s[ids.sort((a, b) => (s[a]._t || 0) - (s[b]._t || 0))[0]];
  LS("mucom50.lai." + (S.user?.uid || "x"), s);
}

/* ---------- عرض نص المساعد (markdown خفيف) ---------- */
export function mdx(t) {
  const lines = String(t || "").replace(/\r/g, "").split("\n"); let h = "", list = null, tbl = null;
  const inl = (x) => esc(x).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>");
  const flush = () => { if (list) { h += `<${list.t}>${list.i.join("")}</${list.t}>`; list = null; } if (tbl) { h += `<div class="mdt"><table>${tbl.map((r, i) => `<tr>${r.map((c) => `<${i ? "td" : "th"} dir="auto">${inl(c)}</${i ? "td" : "th"}>`).join("")}</tr>`).join("")}</table></div>`; tbl = null; } };
  lines.forEach((ln) => {
    const s = ln.trim(); let m;
    if (/^\|.*\|$/.test(s)) { if (/^\|[\s:|-]+\|$/.test(s)) return; if (list) flush(); (tbl = tbl || []).push(s.slice(1, -1).split("|").map((c) => c.trim())); return; }
    if (tbl) flush();
    if (!s) { flush(); return; }
    if ((m = s.match(/^#{1,4}\s+(.+)/))) { flush(); h += `<h4 dir="auto">${inl(m[1])}</h4>`; return; }
    if ((m = s.match(/^>\s*(.+)/))) { flush(); const t = m[1], w = /^(⚠️|🪤|trap|pitfall|exam)/i.test(t); h += `<p class="md-co ${w ? "warn" : ""}" dir="auto">${inl(t)}</p>`; return; }
    if ((m = s.match(/^[-*•]\s+(.+)/))) {
      const it = m[1].replace(/^\*\*([^*]+?):\*\*\s*/, "$1: ").replace(/^\*\*([^*:]+?)\*\*\s*:\s*/, "$1: "), kv = it.match(/^([^:*]{2,48}?)\s*:\s*(.+)$/);
      if (kv && /^(not (mentioned|applicable|stated|specified|provided)|n\/?a\b|none mentioned|unknown)/i.test(kv[2].replace(/\*/g, "").trim())) return; // سطور فارغة مثل "Vector: Not mentioned" — نشيلها
      if (!list || list.t !== "ul") { flush(); list = { t: "ul", i: [] }; }
      list.i.push(kv && kv[1].split(/\s+/).length <= 6 && !/[.;]/.test(kv[1]) ? `<li class="kv" dir="auto"><span class="k">${inl(kv[1].trim())}</span><span class="v">${inl(kv[2].trim())}</span></li>` : `<li dir="auto">${inl(it)}</li>`);
      return;
    }
    if ((m = s.match(/^\d+[.)]\s+(.+)/))) { if (!list || list.t !== "ol") { flush(); list = { t: "ol", i: [] }; } list.i.push(`<li dir="auto">${inl(m[1])}</li>`); return; }
    flush(); h += `<p dir="auto">${inl(s)}</p>`;
  });
  flush(); return h;
}

/* ---------- الشاشة ---------- */
export async function openLectureAI(l, ctx = {}) {
  if (needNet("المساعد الذكي للمحاضرة")) return; // 📴
  if (needMember()) return;
  const b = openSheet(`<div class="lai"><div class="skel"></div></div>`, "full");
  let dg = await getDigest(l).catch(() => null);
  const ready = await import("./ai.js").then((m) => m.aiReady()).catch(() => false);
  const hand = await import("./reader.js").then((R) => !!handOf(R, l)).catch(() => false);   // الملزمة PDF من Drive ← تنقرا صفحاتها
  const home = () => {
    const mine = store()[l.id] || {};
    $(".lai", b).innerHTML = `<div class="lai-hero"><span>🧠 المساعد الدراسي</span><h2 dir="auto">${esc(l.title)}</h2><p dir="auto">${esc(ctx.subjName || "")}${l.section ? " · " + esc(l.section) : ""}${l.number ? " · " + esc(numLabel(l)) : ""}</p>
        <em class="${dg ? "ok" : "warn"}">${dg ? (dg.exact ? "📄 يقرا صفحات ملزمتك نفسها" : dg.own ? "📄 مبني على الملف اللي اخترته" : "✓ قاري خلاصة ملف المحاضرة") : "⚠️ بعده ما قاري الملف — الجواب من المعلومات العامة"}</em></div>
      ${ready ? "" : `<div class="empty"><p>المساعد الذكي بعده ما مفعّل.</p></div>`}
      ${!dg && ready ? `<div class="lai-src"><p class="small">حتى يكون الشرح من <b>ملزمتك بالضبط</b>:</p><div class="row-actions">${hand ? `<button class="btn sm primary" id="la-pg">📄 خليه يقرا صفحات الملزمة</button>` : ""}${canPrep() ? `<button class="btn sm primary" id="la-prep">📄 خلي المساعد يقرا الملف (للكل)</button>` : ""}<button class="btn sm" id="la-mine">📄 اختار الملف من تلفوني</button></div>
        ${canPrep() ? "" : `<p class="muted small">أو انتظر الكادر يجهّزها للدفعة كلها.</p>`}</div>` : ""}
      ${dg && !dg.exact && hand && ready ? `<div class="lai-src"><p class="small">حتى يكون الشرح من <b>نص ملزمتك بالضبط</b> (المصطلح مثل ما مكتوب):</p><div class="row-actions"><button class="btn sm primary" id="la-pg">📄 خليه يقرا صفحات الملزمة</button></div></div>` : ""}
      <div class="lai-grid">${TOOLS.map((t) => `<button class="lai-t ${mine[t.k] ? "has" : ""}" data-k="${t.k}" ${ready ? "" : "disabled"}><i>${t.i}</i><strong>${t.n}</strong><small>${mine[t.k] ? "✓ محفوظ عندك" : t.d}</small></button>`).join("")}</div>
      <p class="muted small mt">كل اللي تولّده يبقى عندك بس، ومحد يشوفه غيرك. المساعد ممكن يغلط — المرجع هو الملزمة والدكتور.${dg && canPrep() ? ` <button class="lnk" id="la-redo">إعادة قراءة الملف</button>` : ""}</p>`;
    $$("[data-k]", b).forEach((x) => (x.onclick = () => run(TOOLS.find((t) => t.k === x.dataset.k))));
    const pr = $("#la-prep", b); if (pr) pr.onclick = () => prep(pr);
    const pgb = $("#la-pg", b); if (pgb) pgb.onclick = async () => {   // 📄 ينزّل الملزمة (إذا مو نازلة بـ«دفتري») ويقرا نص صفحاتها بالتلفون
      pgb.disabled = true; const t0 = pgb.textContent; pgb.textContent = "⏳ ينزّل الملزمة ويقراها…";
      const P = await pagesOf(l, { fetch: true }).catch(() => null);
      if (P) { dg = await getDigest(l).catch(() => dg); toast("📄 صار يقرا صفحات ملزمتك ✓"); return home(); }
      toast(isOff() ? "📶 يحتاج نت أول مرة" : "ما گدرت أقرا نص الملزمة (يمكن مصوّرة أو النت ضعيف) — يبقى على الخلاصة", "err"); pgb.disabled = false; pgb.textContent = t0;
    };
    const rd = $("#la-redo", b); if (rd) rd.onclick = () => prep(rd, true);
    const mn = $("#la-mine", b); if (mn) mn.onclick = async () => {
      const f = await pickPdf(); if (!f) return;
      mn.disabled = true; mn.textContent = "يقرا الملف…";
      try { if (!canPrep()) (await import("./ai.js")).useQuota(); const d = await digestPdf(l, f); LS("mucom50.mdg." + l.id, { text: d.text }); dg = { text: d.text, own: true }; toast("قرا الملف ✓"); home(); }
      catch (e) { console.error(e); toast(errMsg(e), "err"); mn.disabled = false; mn.textContent = "📄 اختار الملف من تلفوني"; }
    };
  };
  const prep = async (btn, force) => {
    btn.disabled = true; const t0 = btn.textContent; btn.textContent = "يقرا الملف… (دقيقة تقريباً)";
    try {
      let blob = await fileBlob(l);
      if (!blob) { toast("اختار ملف المحاضرة (PDF) من تلفونك"); blob = await pickPdf(); }
      if (!blob) throw new Error("ما اخترت ملف");
      const d = await digestPdf(l, blob); await saveDigest(l, d); dg = { text: d.text };
      toast("جاهز للدفعة كلها ✓"); ctx.onChange && ctx.onChange(l); home();
    } catch (e) { console.error(e); toast(errMsg(e), "err"); btn.disabled = false; btn.textContent = t0; }
  };
  const material = () => dg ? `=== LECTURE MATERIAL ===\n${dg.text}\n=== END ===\n` : `Lecture: ${l.title}${l.section ? " | Section: " + l.section : ""} | Subject: ${ctx.subjName || ""}${(l.topics || []).length ? " | Topics: " + l.topics.join("; ") : ""}\n`;
  const call = async (prompt, opts = {}) => {
    const m = await ai();
    if (!canPrep()) m.useQuota();
    return m.geminiRaw([{ role: "user", parts: [{ text: material() + "\n" + prompt }] }], SYS(!!dg), { max: 4000, ...opts });
  };

  const run = async (t, fresh = false) => {
    const saved = (store()[l.id] || {})[t.k];
    if (t.k === "ask") return askView();
    const el = $(".lai", b);
    const top = `<div class="lai-top"><button class="btn sm ghost" id="la-back">→ الأدوات</button><strong>${t.i} ${t.n}</strong></div>`;
    if (saved && !fresh) return show(t, saved.v);
    el.innerHTML = `${top}<div class="lai-wait"><div class="ai-dots"><i></i><i></i><i></i></div><p class="muted">المساعد يكتب${dg ? " من ملزمتك" : ""}…</p></div>`;
    $("#la-back", b).onclick = home;
    try {
      let v;
      if (t.k === "cards") {
        const out = await call(`Make 12 high-yield flashcards from this lecture. Front: a short question (English terms, Iraqi phrasing ok). Back: concise answer. JSON only: {"cards":[{"f":"...","b":"..."}]}`, { json: true, max: 3000 });
        v = (JSON.parse(out.replace(/^```json|```$/g, "").trim()).cards || []).filter((c) => c.f && c.b).slice(0, 20);
        if (!v.length) throw new Error("ما طلعت كاردز");
      } else if (t.k === "test") {
        const out = await call(`Write 5 single-best-answer MCQs (clinical vignette style when possible) strictly from this lecture. 4 options, one correct, short explanation in Iraqi Arabic with English terms. JSON only: {"questions":[{"q":"...","o":["..","..","..",".."],"a":0,"x":"..."}]}`, { json: true, max: 3000 });
        const qs = (JSON.parse(out.replace(/^```json|```$/g, "").trim()).questions || []).filter((q) => q.q && Array.isArray(q.o) && q.o.length >= 3 && q.a >= 0 && q.a < q.o.length);
        if (!qs.length) throw new Error("ما طلعت أسئلة");
        const ck = await (await ai()).checkMCQs(qs).catch(() => null);   // 🧑‍⚕️ نموذج ثاني يحلها أعمى، واللي يختلف جوابه ينشال
        const QS = ck ? ck.keep : qs; if (!QS.length) throw new Error("ما طلعت أسئلة مضمونة — جرّب مرة ثانية");
        if (ck && ck.drop) toast(`🧑‍⚕️ راجعها ${ck.by}: شلت ${ck.drop} سؤال مشكوك بجوابه`);
        const { quiz } = await import("./qbank.js");
        return quiz(QS.map((q, i) => ({ ...q, id: `ai_${l.id}_${Date.now().toString(36)}_${i}`, lecTitle: l.title, src: "ai" })), { title: `❓ ${l.title}`, practice: true });
      } else v = await call(t.p);
      if (!v || (typeof v === "string" && v.length < 20)) throw new Error("ما طلع جواب، جرّب مرة ثانية");
      keep(l.id, t.k, v); show(t, v);
    } catch (e) { console.error(e); toast(errMsg(e), "err"); home(); }
  };
  const show = (t, v) => {
    const el = $(".lai", b);
    el.innerHTML = `<div class="lai-top"><button class="btn sm ghost" id="la-back">→ الأدوات</button><strong>${t.i} ${t.n}</strong></div>
      ${t.k === "cards" ? cardsHtml(v) : `<div class="lai-out md" data-ai>${mdx(v)}</div>`}
      <div class="row-actions lai-acts"><button class="btn sm" id="la-again">🔄 ولّد من جديد</button>${t.k !== "cards" ? `<button class="btn sm" id="la-note">📌 احفظه بملاحظتي</button><button class="btn sm ghost" id="la-copy">نسخ</button>` : ""}</div>`;
    $("#la-back", b).onclick = home;
    $("#la-again", b).onclick = () => run(t, true);
    const cp = $("#la-copy", b); if (cp) cp.onclick = () => navigator.clipboard?.writeText(v).then(() => toast("انتسخ"));
    const nt = $("#la-note", b); if (nt) nt.onclick = async () => {
      try {
        const cur = (await noteGet(l.id).catch(() => null)) || { text: "" };
        const text = `${cur.text ? cur.text + "\n\n" : ""}— ${t.n} (المساعد) —\n${v}`.slice(0, 5000);
        await noteSet(l.id, { text, lecId: l.id, lecTitle: String(l.title).slice(0, 140), subject: ctx.subjName || "" });
        toast("انحفظ بملاحظتك ✓ (تلگاها بدراستي)"); ctx.onChange && ctx.onChange();
      } catch (e) { console.error(e); toast("تعذر الحفظ", "err"); }
    };
    if (t.k === "cards") bindCards(v);
  };
  const cardsHtml = (cards) => `<div class="fc-wrap"><div class="fc" id="fc"><div class="fc-in"><div class="fc-f" dir="auto"></div><div class="fc-b" dir="auto"></div></div></div>
    <div class="fc-nav"><button class="btn" id="fc-p">→</button><span id="fc-n"></span><button class="btn" id="fc-k">✗ ما عرفتها</button><button class="btn primary" id="fc-y">✓ عرفتها</button></div><p class="muted small center" data-ai>اضغط على الكارت حتى تقلبه</p></div>`;
  const bindCards = (cards) => {
    let i = 0, deck = cards.map((c, k) => k); const known = new Set();
    const draw = () => {
      if (!deck.length) { $(".fc-wrap", b).innerHTML = `<div class="empty"><p>🔥 خلصت كل الكاردز! عرفت ${known.size} من ${cards.length}</p><button class="btn primary" id="fc-r">عيد</button></div>`; $("#fc-r", b).onclick = () => { known.clear(); show(TOOLS.find((t) => t.k === "cards"), cards); }; return; }
      i = Math.min(i, deck.length - 1); const c = cards[deck[i]];
      $(".fc-f", b).innerHTML = mdx(c.f); $(".fc-b", b).innerHTML = mdx(c.b); $("#fc", b).classList.remove("flip");
      $("#fc-n", b).textContent = `${i + 1} / ${deck.length}`;
    };
    $("#fc", b).onclick = () => $("#fc", b).classList.toggle("flip");
    $("#fc-p", b).onclick = () => { i = (i - 1 + deck.length) % deck.length; draw(); };
    $("#fc-y", b).onclick = () => { known.add(deck[i]); deck.splice(i, 1); draw(); };
    $("#fc-k", b).onclick = () => { const x = deck.splice(i, 1)[0]; deck.push(x); draw(); };
    draw();
  };
  // 💬 أسئلة حرة عن المحاضرة — المحادثة تنحفظ عندك
  const askView = () => {
    const key = "mucom50.lask." + (S.user?.uid || "x") + "." + l.id;
    let chat = LS(key) || [];
    const el = $(".lai", b);
    el.innerHTML = `<div class="lai-top"><button class="btn sm ghost" id="la-back">→ الأدوات</button><strong>💬 اسأل عن المحاضرة</strong>${chat.length ? `<button class="lnk" id="la-clr">مسح</button>` : ""}</div>
      <div class="ai-log lai-log" id="la-log"></div>
      <div class="ai-sug">${["ليش يصير هيچ؟ اشرحلي الآلية", "شنو الفرق بين النوعين؟", "عطيني مثال سريري", "شنو أهم شي بهالجزء للامتحان؟"].map((x) => `<button class="chip">${x}</button>`).join("")}</div>
      <form class="ai-f" id="la-f"><textarea name="q" rows="1" maxlength="1200" dir="auto" placeholder="اسأل أي شي عن هالمحاضرة…"></textarea><button class="btn primary" type="submit">إرسال</button></form>`;
    const log = $("#la-log", el), f = $("#la-f", el);
    const draw = () => { log.innerHTML = chat.length ? chat.map((m) => `<div class="msg ${m.r}">${m.r === "user" ? esc(m.t) : `<div class="md">${mdx(m.t)}</div>`}</div>`).join("") : `<div class="msg model">اسألني أي شي عن «${esc(l.title)}» 👇</div>`; log.scrollTop = log.scrollHeight; };
    draw();
    $("#la-back", el).onclick = home;
    const cl = $("#la-clr", el); if (cl) cl.onclick = () => { chat = []; LS(key, chat); askView(); };
    $$(".ai-sug .chip", el).forEach((x) => (x.onclick = () => { f.q.value = x.textContent; f.requestSubmit(); }));
    f.onsubmit = async (e) => {
      e.preventDefault(); const q = f.q.value.trim(); if (!q) return;
      chat.push({ r: "user", t: q }); f.q.value = ""; draw();
      log.insertAdjacentHTML("beforeend", `<div class="msg model typing"><i></i><i></i><i></i></div>`); log.scrollTop = log.scrollHeight;
      const btn = f.querySelector("button"); btn.disabled = true;
      try {
        const m = await ai(); if (!canPrep()) m.useQuota();
        const hist = chat.slice(-8).map((x, k, arr) => ({ role: x.r, parts: [{ text: k === arr.length - 1 ? material() + "\nStudent question: " + x.t : x.t }] }));
        const ans = await m.geminiRaw(hist, SYS(!!dg), { max: 2500 });
        chat.push({ r: "model", t: ans || "ما گدرت أجاوب، جرّب بطريقة ثانية." }); LS(key, chat.slice(-30));
      } catch (err) { console.error(err); chat.push({ r: "model", t: errMsg(err) }); }
      finally { btn.disabled = false; draw(); }
    };
  };
  home();
}
const errMsg = (e) => { const m = String(e && e.message || ""); return m === "daily" ? "خلصت حصتك اليومية من المساعد — ارجع باجر 🌙" : /quota|exhaust|429/i.test(m) ? "المساعد وصل حده من Google، جرّب بعد شوية 🙏" : m.slice(0, 120) || "تعذر"; };

/* ---------- الكادر: تجهيز قسم كامل مرة وحدة ---------- */
export async function prepSection(lecs, onChange) {
  const up = await import("./upload.js");
  const todo = lecs.filter((l) => !l.ai && (l.links || []).some((x) => up.driveFileId(x.url)));
  if (!todo.length) return toast(lecs.some((l) => !l.ai) ? "ماكو ملفات مرفوعة من المنصة بهالقسم — جهّزها وحدة وحدة من صفحة المحاضرة" : "كل محاضرات القسم جاهزة ✓");
  if (!up.driveReady()) return toast("اربط Google Drive أول (من زر «رفع ملازم») وبعدها ارجع", "err");
  let ok = 0;
  for (const [i, l] of todo.entries()) {
    toast(`🧠 يقرا ${i + 1} من ${todo.length}: ${l.title.slice(0, 30)}…`);
    try { const bl = await up.driveFetch(up.driveFileId((l.links || []).find((x) => up.driveFileId(x.url)).url)); const d = await digestPdf(l, bl); await saveDigest(l, d); ok++; }
    catch (e) { console.error(l.title, e); }
  }
  toast(`جهزت ${ok} من ${todo.length} ✓`); onChange && onChange();
}
