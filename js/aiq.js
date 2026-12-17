// 🤖 أسئلة بالذكاء الاصطناعي: مادة ← نظري/عملي ← تختار الملازم ← الإعدادات ← المساعد يولّد MCQs من الملزمة نفسها
// الأسئلة تبقى بتلفون الطالب بس (آخر 8 مجموعات)، وما تختلط ويا إحصائيات البنك الرسمي
import { S, isStaff, isLeader, canLectures, needMember, getLecturesOf } from "./state.js";
import { $, $$, esc, toast, openSheet, numLabel } from "./ui.js";

const KN = { theory: "نظري", practical: "عملي" };
const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
const SK = () => "mucom50.aiq." + (S.user ? S.user.uid : "x");
const sets = () => LS(SK()) || [];
const MAX_LECS = 4;
const DIFF = { mix: "مختلط", easy: "سهل", mid: "متوسط", hard: "صعب" };
const STYLE = { mix: "مختلط", vignette: "حالات سريرية", direct: "مباشر" };

export async function openAIQ(cur, pre = {}) {
  if (needMember()) return;
  const b = openSheet(`<div class="aiqz"></div>`, "full");
  const el = $(".aiqz", b);
  const st = { subj: pre.subj || null, kind: pre.kind || null, sel: new Set(), n: 10, diff: "mix", style: "mix", mode: "practice" };
  let lecs = [];
  const subjName = () => (cur.find((x) => x.id === st.subj) || {}).name || "";
  const head = (back, t) => `<div class="aiq-top">${back ? `<button class="btn sm ghost" id="aq-back">→ رجوع</button>` : ""}<strong>${t}</strong></div>`;

  const home = () => {
    const old = sets();
    el.innerHTML = `<div class="aiq-hero"><span>🤖</span><h2>أسئلة بالذكاء الاصطناعي</h2><p>اختار المادة، بعدين الملازم اللي تريدها، والمساعد يكتبلك أسئلة MCQ منها مباشرة.</p></div>
      <h4>اختار المادة</h4>
      <div class="subj-grid">${cur.map((s, i) => `<button class="subj-card c${i % 8}" data-s="${esc(s.id)}"><strong dir="auto">${esc(s.name)}</strong></button>`).join("")}</div>
      ${old.length ? `<h4 class="mt">🕘 آخر أسئلتك</h4><div class="aiq-old">${old.map((x, i) => `<button class="aiq-o" data-old="${i}"><span><strong dir="auto">${esc(x.title)}</strong><small>${pl(x.qs.length, "سؤال")} · ${new Date(x.t).toLocaleDateString("ar-IQ", { day: "numeric", month: "short" })}${x.best != null ? ` · أفضل نتيجة ${x.best}%` : ""}</small></span><b>↻</b></button>`).join("")}</div>` : ""}
      <p class="muted small mt">المساعد ممكن يغلط — المرجع هو الملزمة والدكتور. الأسئلة تبقى بتلفونك بس.</p>`;
    $$("[data-s]", el).forEach((x) => (x.onclick = () => { st.subj = x.dataset.s; st.kind = null; st.sel.clear(); kinds(); }));
    $$("[data-old]", el).forEach((x) => (x.onclick = () => { const o = sets()[+x.dataset.old]; if (o) start(o.qs, o.title, +x.dataset.old); }));
  };
  const kinds = () => {
    el.innerHTML = `${head(true, esc(subjName()))}<div class="kinds">${["theory", "practical"].map((k) => `<button class="kind-card ${k}" data-k="${k}"><span class="kc-ic">${k === "theory" ? "📖" : "🔬"}</span><span class="kc-main"><strong>${KN[k]}</strong></span><b>←</b></button>`).join("")}</div>`;
    $("#aq-back", el).onclick = home;
    $$("[data-k]", el).forEach((x) => (x.onclick = () => { st.kind = x.dataset.k; st.sel.clear(); pick(); }));
  };
  const pick = async () => {
    el.innerHTML = `${head(true, `${esc(subjName())} · ${KN[st.kind]}`)}<div class="skel"></div>`;
    $("#aq-back", el).onclick = kinds;
    lecs = (await getLecturesOf(st.subj).catch(() => [])).filter((l) => l.kind === st.kind);
    const ord = (l) => l.order ?? l.createdAt ?? 0;
    const secs = []; [...lecs].sort((a, c) => ord(a) - ord(c)).forEach((l) => { const s = (l.section || "").trim() || "عام"; if (!secs.includes(s)) secs.push(s); });
    const inSec = (s) => lecs.filter((l) => ((l.section || "").trim() || "عام") === s).sort((a, c) => (a.number || 0) - (c.number || 0) || ord(a) - ord(c));
    const draw = () => {
      el.innerHTML = `${head(true, `${esc(subjName())} · ${KN[st.kind]}`)}
        <p class="muted small">اختار لحد ${MAX_LECS} ملازم. ✓ = المساعد قاري ملفها، فالأسئلة تطلع من ملزمتك بالضبط.</p>
        ${lecs.length ? "" : `<div class="empty"><p>ماكو محاضرات بهالقسم بعد.</p></div>`}
        <div class="aiq-secs">${secs.map((s) => `<div class="aiq-sec"><h5 dir="auto">${esc(s)}</h5>${inSec(s).map((l) => `<label class="aiq-l ${st.sel.has(l.id) ? "on" : ""}"><input type="checkbox" value="${esc(l.id)}" ${st.sel.has(l.id) ? "checked" : ""}><span dir="auto">${l.number ? `<em>${esc(numLabel(l))}</em> ` : ""}${esc(l.title)}</span><i class="${l.ai ? "ok" : ""}">${l.ai ? "✓" : "○"}</i></label>`).join("")}</div>`).join("")}</div>
        <div class="aiq-bar"><span>${st.sel.size ? `${pl(st.sel.size, "ملزمة")} مختارة` : "ما اخترت شي بعد"}</span><button class="btn primary" id="aq-next" ${st.sel.size ? "" : "disabled"}>التالي ←</button></div>`;
      $("#aq-back", el).onclick = kinds;
      $$(".aiq-l input", el).forEach((x) => (x.onchange = () => {
        if (x.checked && st.sel.size >= MAX_LECS) { x.checked = false; return toast(`أقصى شي ${MAX_LECS} ملازم بالمرة الوحدة`, "err"); }
        x.checked ? st.sel.add(x.value) : st.sel.delete(x.value); draw();
      }));
      $("#aq-next", el).onclick = opts;
    };
    draw();
  };
  const seg = (name, map, cur) => `<div class="seg">${Object.entries(map).map(([k, v]) => `<button type="button" class="seg-b ${String(cur) === String(k) ? "on" : ""}" data-${name}="${k}">${v}</button>`).join("")}</div>`;
  const opts = () => {
    const L = lecs.filter((l) => st.sel.has(l.id));
    el.innerHTML = `${head(true, "إعدادات الأسئلة")}
      <div class="aiq-chosen">${L.map((l) => `<span dir="auto">${l.ai ? "✓" : "○"} ${esc(l.title)}</span>`).join("")}</div>
      <div class="field"><span>عدد الأسئلة</span>${seg("n", { 5: "5", 10: "10", 15: "15", 20: "20" }, st.n)}</div>
      <div class="field"><span>الصعوبة</span>${seg("diff", DIFF, st.diff)}</div>
      <div class="field"><span>نوع الأسئلة</span>${seg("style", STYLE, st.style)}</div>
      <div class="field"><span>الطريقة</span>${seg("mode", { practice: "تدريب (الجواب فوراً)", exam: "امتحان (دقيقة لكل سؤال)" }, st.mode)}</div>
      ${L.some((l) => !l.ai) ? `<p class="note-card small">○ بعض الملازم المساعد ما قاري ملفها بعد، فأسئلتها راح تكون من المعلومات العامة للموضوع. حتى تكون من الملزمة بالضبط، افتح المحاضرة ← 🧠 لخّصلي ← «خلي المساعد يقرا الملف».</p>` : ""}
      <button class="btn primary block mt" id="aq-go">🧠 ولّدلي الأسئلة</button>`;
    $("#aq-back", el).onclick = pick;
    [["n", (v) => (st.n = +v)], ["diff", (v) => (st.diff = v)], ["style", (v) => (st.style = v)], ["mode", (v) => (st.mode = v)]].forEach(([k, set]) =>
      $$(`[data-${k}]`, el).forEach((x) => (x.onclick = () => { set(x.dataset[k]); $$(`[data-${k}]`, el).forEach((y) => y.classList.toggle("on", y === x)); })));
    $("#aq-go", el).onclick = () => generate(L);
  };

  const generate = async (L) => {
    const A = await import("./ai.js");
    if (!(await A.aiReady())) return toast("المساعد الذكي بعده ما مفعّل", "err");
    el.innerHTML = `${head(false, "🧠 المساعد يكتب الأسئلة")}<div class="lai-wait"><div class="ai-dots"><i></i><i></i><i></i></div><p class="muted">يقرا ${L.length > 1 ? `${L.length} ملازم` : "الملزمة"} ويكتب ${pl(st.n, "سؤال")}… (نص دقيقة تقريباً)</p></div>`;
    try {
      if (!(isStaff() || isLeader() || canLectures())) A.useQuota();
      const { getDigest } = await import("./lecai.js");
      const per = Math.floor(24000 / L.length);
      const mats = await Promise.all(L.map(async (l, i) => {
        const dg = await getDigest(l).catch(() => null);
        const body = dg ? String(dg.text).slice(0, per) : `(no file text — use standard textbook knowledge of this exact topic)${(l.topics || []).length ? " Topics: " + l.topics.join("; ") : ""}`;
        return `=== LECTURE ${i}: ${l.title}${l.section ? " | " + l.section : ""} ===\n${body}`;
      }));
      const diff = { mix: "a realistic exam mix (30% easy, 50% moderate, 20% hard)", easy: "easy (recall of key facts)", mid: "moderate (understanding and application)", hard: "hard (integration, mechanisms, tricky distractors, exam traps)" }[st.diff];
      const style = { mix: "mix of short clinical vignettes and direct questions", vignette: "clinical vignette style (patient scenario then question)", direct: "direct one-line questions" }[st.style];
      const prompt = `${mats.join("\n\n")}\n\nSubject: ${subjName()} (${st.kind}). Write exactly ${st.n} single-best-answer MCQs strictly based on the lecture material above, spread evenly across ${L.length > 1 ? "ALL the lectures" : "the whole lecture"} (not only the beginning). Difficulty: ${diff}. Style: ${style}.
Rules: English question and options (as in Iraqi medical exams); 4 options (5 allowed), exactly one correct; plausible distractors; no "all of the above"; no duplicates; vary the correct position.
"x": 1–2 sentence explanation in Iraqi Arabic with English medical terms (why correct, and why the main distractor is wrong). "w": exactly one short line per option, in the same order (Iraqi Arabic, English terms, max 18 words): why that option is right, or exactly why it is wrong — never refer to options by letter (students see them shuffled). "lec": the LECTURE index the question came from.
JSON only: {"questions":[{"q":"...","o":["...","...","...","..."],"a":0,"x":"...","w":["...","...","...","..."],"lec":0}]}`;
      const out = await A.geminiRaw([{ role: "user", parts: [{ text: prompt }] }], "You are an expert medical exam writer for 3rd-year medical students at Mustansiriya College of Medicine, Baghdad. Accuracy first: never invent facts outside standard medical knowledge. Reply with JSON only.", { json: true, max: Math.min(16000, 1400 + st.n * 800) });
      let j; try { j = JSON.parse(out.replace(/^```(?:json)?|```$/g, "").trim()); } catch { const m = out.match(/\{[\s\S]*\}/); j = JSON.parse(m ? m[0] : "{}"); }
      const tag = Date.now().toString(36);
      // «ليش» لكل خيار: سطر تحت الشرح (✓ الصح، ✗ الباقي) — بنفس الطلب
      const why = (q) => Array.isArray(q.w) && q.w.length === q.o.length ? "\n\n" + q.o.map((o, k) => `${k === q.a ? "✓" : "✗"} ${String(o).length > 40 ? String(o).slice(0, 38) + "…" : String(o)}: ${String(q.w[k] || "").trim()}`).join("\n") : "";
      const qs0 = (j.questions || []).filter((q) => q && q.q && Array.isArray(q.o) && q.o.length >= 3 && q.o.length <= 6 && Number.isInteger(q.a) && q.a >= 0 && q.a < q.o.length)
        .slice(0, st.n).map((q, i) => ({ id: `aiq_${tag}_${i}`, q: String(q.q), o: q.o.map(String), a: q.a, x: (String(q.x || "") + why(q)).trim(), lecTitle: (L[q.lec] || L[0]).title, src: "ai" }));
      // 🧑‍⚕️ نموذج ثاني يحلها أعمى قبل ما تطلع: اللي يختلف جوابه ينشال
      const ck = await A.checkMCQs(qs0).catch(() => null), qs = ck ? ck.keep : qs0;
      if (qs.length < Math.min(3, st.n)) throw new Error("bad");
      if (ck && ck.drop) toast(`🧑‍⚕️ راجعها ${ck.by}: شلت ${ck.drop} سؤال مشكوك بجوابه`);
      const title = `${subjName()} · ${L.length === 1 ? L[0].title : `${L.length} ملازم`}`;
      const all = sets(); all.unshift({ t: Date.now(), title, qs }); LS(SK(), all.slice(0, 8));
      start(qs, title, 0);
    } catch (e) {
      console.error(e);
      const msg = e.message === "daily" ? "خلص حدك اليومي للمساعد — ارجع باچر" : e.message === "bad" ? "المساعد ما رجّع أسئلة صالحة — جرّب مرة ثانية أو قلل العدد" : /quota|429|exhaust/i.test(e.message) ? "المساعد مضغوط هسة — جرّب بعد شوية" : "تعذر توليد الأسئلة: " + String(e.message || "").slice(0, 80);
      el.innerHTML = `${head(true, "🧠 المساعد")}<div class="empty"><p>${esc(msg)}</p><button class="btn primary" id="aq-retry">جرّب مرة ثانية</button></div>`;
      $("#aq-back", el).onclick = opts; $("#aq-retry", el).onclick = () => generate(L);
    }
  };
  const start = async (qs, title, slot) => {
    const { quiz } = await import("./qbank.js");
    quiz(qs, { title: "🤖 " + title, practice: st.mode !== "exam", minutes: st.mode === "exam" ? qs.length : 0, track: false,
      onDone: ({ pct }) => { const all = sets(); if (all[slot]) { all[slot].best = Math.max(all[slot].best ?? 0, pct); LS(SK(), all); } } });
    home();
  };

  if (st.subj) kinds(); else home();
}
