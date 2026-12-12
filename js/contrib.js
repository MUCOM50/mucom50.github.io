// ➕ ساهم بسؤال — خطوة وحدة: الطالب يصوّر السؤال أو يلصقه، والمنصة ترتّبه (السؤال، الخيارات، الجواب)،
//    وتحطه بمادته وموضوعه وملزمته، وتشوف إذا موجود أصلاً. الطالب بس يتأكد من الجواب ويضغط «ضيف».
//    المساعد يشوف السؤال (نص أو صورة) وأسماء المواد والمواضيع بس — ولا أي معلومة عن الطالب.
import { S, needMember, isStaff, getSubjects, getLecturesOf, currentStage } from "./state.js";
import { needNet, isOff } from "./net.js";
import { $, $$, esc, toast, openSheet, closeSheet, pl } from "./ui.js";
import { bundleId, getIndex, bundleQs, contribAdd, parseQs, addQuestion } from "./qbank.js";

const KN = { theory: "نظري", practical: "عملي" };
const LT = ["A", "B", "C", "D", "E"];
const MAX = 10, PDF_MB = 8, IMG_MB = 30;
const nq = (n) => (n === 2 ? "سؤالين" : pl(n, "سؤال")); // 2 ← «سؤالين» (pl يعطي «2 سؤال»)
const okKind = (k) => k === "theory" || k === "practical";
const has = (o, k) => !!o && typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);
const norm = (t) => String(t || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const words = (t) => new Set(norm(t).split(" ").filter((w) => w.length > 2));
const NEG = /\b(not|except|false|incorrect|least|untrue|never)\b|ليس|عدا|خطأ|خاطئ/i;
// نفس السؤال = نفس الكلام تقريباً + نفس النفي (NOT/EXCEPT) + نفس الخيارات (حتى لو ترتيبها غير شكل)
function isDup(a, b) {
  if (!b || !Array.isArray(b.o) || NEG.test(a.q) !== NEG.test(b.q || "")) return false;
  if (norm(a.q) !== norm(b.q)) { const A = words(a.q), B = words(b.q); let n = 0; A.forEach((w) => { if (B.has(w)) n++; }); if (!A.size || n / Math.max(A.size, B.size) < 0.8) return false; }
  const bo = new Set(b.o.map(norm)), same = a.o.filter((o) => bo.has(norm(o))).length;
  return same >= 2 && same >= Math.min(a.o.length, b.o.length) - 1;
}
const countKey = () => `mucom50.contrib.${(S.user && S.user.uid) || "-"}`;
const myCount = () => { try { return +localStorage.getItem(countKey()) || 0; } catch { return 0; } };
const MSG = {
  none: "ما لكيت سؤال اختيارات واضح — تأكد إن السؤال وكل خياراته بالصورة أو بالنص",
  nofile: "قراءة الصور متوقفة هسه — الصق السؤال كنص بدالها",
  fmt: "الصق السؤال بهالشكل: السؤال بسطر، كل خيار بسطر (A) B) C)…)، وبالآخر Answer: B",
  big: "الملف كبير — صوّر السؤال بس"
};

// المواد ← المواضيع ← الملازم (نفس المصدر اللي يبني صفحات البنك، ومن نسخة التلفون إذا موجودة)
async function buildMap(subs) {
  const idx = await getIndex(), map = {}, lec = {};
  await Promise.all(subs.map(async (s) => {
    const ord = (l) => l.order ?? l.createdAt ?? 0;
    const all = (await getLecturesOf(s.id).catch(() => [])).slice().sort((a, b) => ord(a) - ord(b));
    map[s.id] = { name: s.name, theory: {}, practical: {} }; lec[s.id] = { theory: {}, practical: {} };
    for (const l of all) {
      if (!okKind(l.kind)) continue;
      const sec = (l.section || "").trim() || "عام";
      if (!has(map[s.id][l.kind], sec)) { map[s.id][l.kind][sec] = []; lec[s.id][l.kind][sec] = []; }
      map[s.id][l.kind][sec].push(String(l.title || "").slice(0, 90));
      lec[s.id][l.kind][sec].push({ id: l.id, title: String(l.title || "") });
    }
    Object.values(((idx.subjects || {})[s.id] || {}).b || {}).forEach((x) => {
      if (okKind(x.kind) && x.section && !has(map[s.id][x.kind], x.section)) { map[s.id][x.kind][x.section] = []; lec[s.id][x.kind][x.section] = []; }
    });
  }));
  return { map, lec };
}

export async function openContribute(ctx = null) {
  if (needNet("إرسال سؤال")) return; // 📴
  if (needMember()) return;
  const subs = (await getSubjects().catch(() => [])).filter((x) => x.stage === currentStage());
  if (!subs.length) return toast("ماكو مواد بعد", "err");
  const cs = ctx && subs.find((s) => s.id === ctx.subj);
  const b = openSheet(`<div class="form ct"><h2>➕ ساهم بسؤال</h2>
    <div id="ct-in"><p class="muted small">صوّر السؤال أو الصقه بخياراته — المنصة ترتّبه وتحطه بمكانه، وانت بس تتأكد من الجواب.</p>
      ${cs ? `<p class="ct-where">📍 <span dir="auto">${esc(cs.name)}</span> · ${KN[ctx.kind] || ""} · <span dir="auto">${esc(ctx.sec)}</span></p>` : ""}
      <label class="btn block ct-cam">📷 صوّر السؤال<input type="file" id="ct-f" accept="image/*,application/pdf" hidden></label>
      <div class="ct-or"><span>أو</span></div>
      <textarea id="ct-t" rows="5" dir="auto" class="mynote" maxlength="6000" placeholder="الصق السؤال هنا…"></textarea>
      <button class="btn primary block" id="ct-go" disabled>✨ رتّبه</button>
      <p class="fine">صوّر الأسئلة بس، بدون أسماء أو معلومات شخصية.${ctx ? ` <a href="#" id="ct-man">أكتبه يدوياً</a>` : ""}</p></div>
    <div id="ct-res"></div></div>`, "full");
  let D = null;
  const go = $("#ct-go", b), ta = $("#ct-t", b);
  ta.oninput = () => { go.disabled = !ta.value.trim(); };
  const run = async (file) => {
    const t = ta.value.trim();
    if (!t && !file) return;
    go.disabled = true; go.textContent = file ? "⏳ دا أقرا الصورة…" : "⏳ دا أرتّبه…";
    try {
      D = D || (await buildMap(subs));
      const qs = await extract(t, file, ctx, D);
      if (!qs.length) throw new Error("none");
      $("#ct-in", b).hidden = true;
      await review(b, qs, subs, D, ctx);
    } catch (e) { console.warn("contrib", e); toast(MSG[e.message] || "ما كدرت أرتّبه — جرّب مرة ثانية", "err"); }
    finally { go.disabled = !ta.value.trim(); go.textContent = "✨ رتّبه"; }
  };
  go.onclick = () => run(null);
  $("#ct-f", b).onchange = (e) => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    if (f.size > (f.type === "application/pdf" ? PDF_MB : IMG_MB) * 1048576) return toast(MSG.big, "err");
    run(f); // الصورة تترتب مباشرة — بدون ضغطة ثانية
  };
  const man = $("#ct-man", b); if (man) man.onclick = (e) => { e.preventDefault(); closeSheet(); addQuestion(ctx); };
}

/* ---------- القراءة والترتيب ---------- */
const b64 = (f) => new Promise((r, j) => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(",")[1]); fr.onerror = j; fr.readAsDataURL(f); });
// نصغّر الصورة (أطول ضلع 2000) حتى الإرسال يكون خفيف والكتابة تبقى مقروءة
async function shrink(f) {
  const url = URL.createObjectURL(f);
  try {
    const im = await new Promise((res, rej) => { const x = new Image(); x.onload = () => res(x); x.onerror = rej; x.src = url; });
    const k = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.85).split(",")[1];
  } finally { URL.revokeObjectURL(url); }
}
async function inline(f) {
  if (f.type === "application/pdf") return { mimeType: "application/pdf", data: await b64(f) };
  try { return { mimeType: "image/jpeg", data: await shrink(f) }; } catch { return { mimeType: f.type || "image/jpeg", data: await b64(f) }; }
}

const SYS = `You convert medical multiple-choice questions submitted by students into clean JSON for a class question bank. Reply with JSON only:
{"questions":[{"q":"","o":["",""],"a":0,"guess":false,"x":"","subject":"","kind":"theory","sec":"","lec":"","valid":true,"why":""}]}
Rules:
- Take every MCQ in the input exactly as written; fix only obvious typos or OCR errors. Never invent a question, option or explanation that is not in the input. No MCQ in the input → {"questions":[]}.
- "o": the options in their original order (3 to 5), without the letters/numbers in front of them.
- "a": index of the correct option. If the input marks it (circled, ticked, bold, underlined, asterisk, "Answer: B", an answer key) → "guess": false. If nothing marks it, pick the most likely correct option from medical knowledge → "guess": true.
- "x": the explanation only if the input contains one, else "".
- Placement from the COURSE MAP: "subject" = the subject id, "kind" = "theory" or "practical", "sec" = one topic name copied exactly from the map, "lec" = one handout title copied exactly from that topic's list, or "". Leave "sec" empty if unsure.
- "valid": false if it is not a usable MCQ (no stem, missing options, gibberish, not academic); then "why" = a short reason in Iraqi Arabic.
- Each question once, at most ${MAX}. Ignore names, ID numbers, headers, page numbers and anything that is not a question.`;

// يحط السؤال بمكانه: اقتراح المساعد إذا صحيح، وإلا المكان اللي فتح منه الطالب، وإلا يسأله
function place(q, ai, ctx, D) {
  const { map, lec } = D;
  const subject = has(map, ai.subject) ? ai.subject : (Object.keys(map).find((id) => ai.subject && norm(map[id].name) === norm(ai.subject)) || (ctx && has(map, ctx.subj) ? ctx.subj : ""));
  const kind = okKind(ai.kind) ? ai.kind : ctx && okKind(ctx.kind) ? ctx.kind : "theory";
  const secs = subject ? map[subject][kind] : {}, inCtx = !!ctx && ctx.subj === subject && ctx.kind === kind;
  const sec = has(secs, ai.sec) ? ai.sec : inCtx && has(secs, ctx.sec) ? ctx.sec : "";
  const L = sec ? lec[subject][kind][sec] || [] : [];
  const l = (inCtx && ctx.sec === sec && ctx.lec && L.find((x) => x.id === ctx.lec)) || (ai.lec && L.find((x) => norm(x.title) === norm(ai.lec)));
  return { ...q, subject, kind, sec, lecId: l ? l.id : "", open: !subject || !sec };
}

async function extract(text, file, ctx, D) {
  const A = await import("./ai.js");
  const off = !!(S.pub && S.pub.emg && S.pub.emg.ai && !isStaff()); // 🚨 وضع الطوارئ
  const plain = () => { // بدون مساعد: نص بشكل «A) … Answer: B» يترتب محلياً
    const qs = parseQs(text).slice(0, MAX);
    if (!qs.length) throw new Error("fmt");
    return qs.map((q) => place({ q: q.q, o: q.o.slice(0, 5), a: q.a, x: q.x || "", guess: false, valid: true, why: "" }, {}, ctx, D));
  };
  if (off || !(await A.aiReady().catch(() => false))) { if (file) throw new Error("nofile"); return plain(); }
  const parts = [];
  if (file) parts.push({ inlineData: await inline(file) });
  parts.push({ text: `STUDENT INPUT — pasted text (may be empty): <<<${text.slice(0, 6000)}>>>${file ? "\nPlus the attached image/PDF." : ""}
${ctx ? `The student opened this from subject "${ctx.subj}", kind "${ctx.kind}", topic "${ctx.sec}" — keep this placement unless the question clearly belongs elsewhere.\n` : ""}COURSE MAP — subject id → {name, theory: {topic: [handout titles]}, practical: {topic: [handout titles]}}:
${JSON.stringify(D.map)}` });
  let out;
  try { out = String(await A.geminiRaw([{ role: "user", parts }], SYS, { json: true, max: 8000 })); }
  catch (e) { if (!file && parseQs(text).length) return plain(); throw e; }
  const j = JSON.parse(out.slice(out.indexOf("{"), out.lastIndexOf("}") + 1));
  return (Array.isArray(j.questions) ? j.questions : []).slice(0, MAX).map((x) => {
    const o = (Array.isArray(x.o) ? x.o : []).map((t) => String(t).replace(/^\s*\(?[A-Ea-e]\)\s*/, "").trim()).filter(Boolean);
    const a = Number.isInteger(x.a) && x.a >= 0 && x.a < o.length ? x.a : -1;
    return place({ q: String(x.q || "").trim(), o, a, x: String(x.x || "").trim(), guess: a >= 0 && !!x.guess, valid: x.valid !== false, why: String(x.why || "").slice(0, 120) }, x, ctx, D);
  }).filter((q) => q.q);
}

function problem(q) {
  if (!q.valid) return q.why || "مو سؤال اختيارات واضح";
  if (q.q.length < 5) return "السؤال قصير كلش";
  if (q.q.length > 1500 || q.x.length > 1500 || q.o.some((o) => o.length > 300)) return "النص طويل كلش — اختصره";
  if (q.o.length < 3) return "لازم 3 خيارات على الأقل";
  if (q.o.length > 5) return "أكثر شي 5 خيارات";
  if (new Set(q.o.map(norm)).size !== q.o.length) return "اكو خيارين نفس الشي";
  if (q.a < 0 || q.a >= q.o.length) return "اضغط على الجواب الصح";
  if (q.guess) return "الجواب مو مأشّر بالسؤال — اضغط على الجواب الصح حتى تأكده";
  if (!q.subject || !q.sec) return "اختار المادة والموضوع";
  return "";
}

/* ---------- التأكيد ---------- */
async function review(b, qs, subs, D, ctx) {
  const R = $("#ct-res", b), multi = qs.length > 1, cache = {};
  const dupCheck = async (q) => {
    q.dup = false;
    if (!q.subject || !q.sec) return;
    const id = bundleId(q.subject, q.kind, q.sec);
    if (!cache[id]) cache[id] = await bundleQs(id).catch(() => []);
    q.dup = cache[id].some((x) => isDup(q, x));
  };
  // skip: الطالب شال الصح بيده · force: «مختلف؟ ضيفه» على سؤال يشبه الموجود
  const auto = (q) => { q.on = !q.skip && !problem(q) && (!q.dup || !!q.force); };
  await Promise.all(qs.map(dupCheck)); qs.forEach(auto);
  const opts = (list, cur, ph) => `${ph ? `<option value="">${ph}</option>` : ""}${list.map(([v, t]) => `<option value="${esc(v)}" ${v === cur ? "selected" : ""}>${esc(t)}</option>`).join("")}`;
  const card = (q, i) => {
    const p = problem(q), s = subs.find((x) => x.id === q.subject);
    const secs = q.subject ? Object.keys(D.map[q.subject][q.kind]) : [], L = q.sec ? D.lec[q.subject][q.kind][q.sec] || [] : [];
    const lt = (L.find((l) => l.id === q.lecId) || {}).title, dup = q.dup && !q.force;
    return `<div class="gq ct-card ${q.on ? "" : "off"} ${dup ? "dup" : ""}">
      ${multi ? `<input type="checkbox" data-g="${i}" ${q.on ? "checked" : ""} aria-label="ضيف هذا السؤال">` : ""}
      <div class="ct-q"><strong dir="auto">${esc(q.q)}</strong>
        <ol type="A">${q.o.map((o, k) => `<li class="${k === q.a ? (q.guess ? "maybe" : "ok") : ""}" data-ans="${i}:${k}" dir="auto">${esc(o)}</li>`).join("")}</ol>
        ${q.x ? `<p class="muted small" dir="auto">💡 ${esc(q.x)}</p>` : ""}
        ${dup ? `<p class="ct-tag same">👍 هذا السؤال موجود أصلاً بالبنك${multi ? "" : ` · <a href="#" data-force="${i}">مختلف؟ ضيفه</a>`}</p>` : p ? `<p class="ct-tag">${q.guess && q.a >= 0 ? "🤖" : "⚠️"} ${esc(p)}</p>` : ""}
        <div class="ct-place">📍 <span><bdi>${s ? esc(s.name) : "—"}</bdi> · ${KN[q.kind]} · <bdi>${q.sec ? esc(q.sec) : "—"}</bdi>${lt ? ` · <bdi>${esc(lt)}</bdi>` : ""}</span>
          <button type="button" class="ct-link" data-pl="${i}">${q.open ? "تم" : "تغيير"}</button><button type="button" class="ct-link" data-ed="${i}">✏️ تعديل</button></div>
        ${q.open ? `<div class="ct-pick"><select data-s="${i}">${opts(subs.map((x) => [x.id, x.name]), q.subject, q.subject ? "" : "— المادة —")}</select>
          <select data-k="${i}">${opts(Object.entries(KN), q.kind)}</select>
          <select data-sec="${i}">${opts(secs.map((x) => [x, x]), q.sec, secs.length ? "— الموضوع —" : "ماكو مواضيع بعد بهالمادة")}</select>
          ${L.length ? `<select data-lec="${i}">${opts(L.map((l) => [l.id, l.title]), q.lecId, "كل الموضوع")}</select>` : ""}</div>` : ""}
        ${q.edit ? `<div class="ct-edit"><textarea data-eq="${i}" rows="3" dir="auto" maxlength="1500">${esc(q.q)}</textarea>
          ${LT.map((l, k) => `<input data-eo="${i}:${k}" dir="auto" maxlength="300" value="${esc(q.o[k] || "")}" placeholder="${l}${k > 2 ? " (اختياري)" : ""}">`).join("")}
          <textarea data-ex="${i}" rows="2" dir="auto" maxlength="1500" placeholder="شرح (اختياري)">${esc(q.x)}</textarea>
          <button type="button" class="btn sm" data-es="${i}">حفظ التعديل</button></div>` : ""}
      </div></div>`;
  };
  const draw = () => {
    const n = qs.filter((q) => q.on).length;
    R.innerHTML = `<div class="ct-top"><h3>${multi ? `لكيت ${nq(qs.length)}` : "تأكد من سؤالك"}</h3><button type="button" class="ct-link" id="ct-back">↩︎ رجوع</button></div>
      <p class="muted small">الأخضر هو الجواب الصح — إذا غلط اضغط على الصح.${qs.length >= MAX ? ` هذول أول ${MAX}، والباقي ضيفهن بعدين.` : ""}</p>
      ${qs.map(card).join("")}
      <button class="btn primary block" id="ct-add" ${n ? "" : "disabled"}>${n === 2 ? "ضيف السؤالين للبنك" : n > 2 ? `ضيف ${pl(n, "سؤال")} للبنك` : "ضيف للبنك"}</button>`;
    bind();
  };
  const re = async (i, f) => {
    const q = qs[i]; f(q);
    if (!q.subject || !has(D.map[q.subject][q.kind], q.sec)) q.sec = "";
    const L = q.sec ? D.lec[q.subject][q.kind][q.sec] || [] : [];
    if (!L.some((l) => l.id === q.lecId)) q.lecId = "";
    await dupCheck(q); auto(q); draw();
  };
  const bind = () => {
    $$("[data-g]", R).forEach((x) => (x.onchange = () => {
      const q = qs[+x.dataset.g], p = problem(q);
      if (x.checked && p) { x.checked = false; return toast(p, "err"); }
      q.skip = !x.checked; if (x.checked && q.dup) q.force = true; auto(q); draw();
    }));
    $$("[data-ans]", R).forEach((x) => (x.onclick = () => { const [i, k] = x.dataset.ans.split(":").map(Number); qs[i].a = k; qs[i].guess = false; auto(qs[i]); draw(); }));
    $$("[data-force]", R).forEach((x) => (x.onclick = (e) => { e.preventDefault(); const q = qs[+x.dataset.force]; q.force = true; auto(q); draw(); }));
    $$("[data-pl]", R).forEach((x) => (x.onclick = () => { const q = qs[+x.dataset.pl]; q.open = !q.open; draw(); }));
    $$("[data-ed]", R).forEach((x) => (x.onclick = () => { const q = qs[+x.dataset.ed]; q.edit = !q.edit; draw(); }));
    $$("[data-s]", R).forEach((x) => (x.onchange = () => re(+x.dataset.s, (q) => (q.subject = x.value))));
    $$("[data-k]", R).forEach((x) => (x.onchange = () => re(+x.dataset.k, (q) => (q.kind = x.value))));
    $$("[data-sec]", R).forEach((x) => (x.onchange = () => re(+x.dataset.sec, (q) => (q.sec = x.value))));
    $$("[data-lec]", R).forEach((x) => (x.onchange = () => re(+x.dataset.lec, (q) => (q.lecId = x.value))));
    $$("[data-es]", R).forEach((x) => (x.onclick = () => {
      const i = +x.dataset.es, q = qs[i], right = q.a >= 0 ? norm(q.o[q.a]) : null;
      q.q = $(`[data-eq="${i}"]`, R).value.trim();
      q.o = $$(`[data-eo^="${i}:"]`, R).map((e) => e.value.trim()).filter(Boolean);
      q.x = $(`[data-ex="${i}"]`, R).value.trim();
      q.a = right === null ? -1 : q.o.findIndex((o) => norm(o) === right);
      q.valid = true; q.edit = false; re(i, () => {});
    }));
    $("#ct-back", R).onclick = () => { R.innerHTML = ""; $("#ct-in", b).hidden = false; };
    const add = $("#ct-add", R); if (add) add.onclick = () => save(qs.filter((q) => q.on), add, D, ctx);
  };
  draw();
  R.scrollIntoView({ block: "start", behavior: "smooth" });
}

async function save(list, btn, D, ctx) {
  btn.disabled = true; btn.textContent = "⏳ دا أضيف…";
  const groups = {};
  for (const q of list) {
    if (problem(q)) continue;
    const L = D.lec[q.subject][q.kind][q.sec] || [], l = L.find((x) => x.id === q.lecId), id = bundleId(q.subject, q.kind, q.sec);
    (groups[id] = groups[id] || { ctx: { subj: q.subject, kind: q.kind, sec: q.sec }, qs: [] }).qs.push({
      q: q.q, o: q.o, a: q.a, x: q.x, src: isStaff() ? "staff" : "student", lecId: l ? l.id : "", lecTitle: l ? String(l.title).slice(0, 140) : "" });
  }
  let n = 0, fail = 0;
  for (const g of Object.values(groups)) {
    try { n += await contribAdd(g.ctx, g.qs); } catch (e) { console.warn("contrib add", e); fail += g.qs.length; }
  }
  if (!n) { btn.disabled = false; btn.textContent = "ضيف للبنك"; return toast("ما انضاف — تأكد من النت وجرّب مرة ثانية", "err"); }
  const total = myCount() + n; try { localStorage.setItem(countKey(), String(total)); } catch {}
  const d = openSheet(`<div class="ct-done"><div class="ct-big">🎉</div><h2>${n > 1 ? `انضافت أسئلتك للبنك (${n})` : "انضاف سؤالك للبنك"}</h2>
    <p class="muted">شكراً! يطلع للدفعة ويا اسمك.${total > 1 ? ` لحد هسه ضفت ${nq(total)} 💪` : ""}</p>
    ${fail ? `<p class="ct-tag">⚠️ ${fail === 1 ? "سؤال وحد" : nq(fail)} ما انضاف — جرّب مرة ثانية</p>` : ""}
    <button class="btn primary block" id="ct-more">➕ ضيف سؤال ثاني</button>
    <button class="btn ghost block" id="ct-close">تمام</button></div>`);
  $("#ct-more", d).onclick = () => openContribute(ctx);
  $("#ct-close", d).onclick = () => closeSheet();
  if (S.tab === "qbank") import("./qbank.js").then((m) => m.renderBank($("#view"))).catch(() => {});
}
