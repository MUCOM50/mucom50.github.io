// ⚡ الزون — المرحلة 4: التكامل
//  • محقق السلايدات: سلايد حقيقي من المختبر ← تحدد الطفيلي والطور وتوصف الـ features ← تصحيح (ذاتي أو بالمدرّب)
//  • الرابط بين المواد: المحاضرة مربوطة بـ Pharma / Micro / Patho / Para / Community / Medicine
//  • حالة سريرية متدرجة: قصة ← فحص ← تحاليل ← تشخيص وعلاج — بكل مرحلة قرار، وتكملها بـ Hx50
//  • تشريح الامتحان: بعد الامتحان تكتب شنو إجا، المدرّب يقارنه بتحضيرك ويرجّع الضعيف للمراجعة
import { $, $$, esc, toast, openSheet, closeSheet } from "./ui.js";
import * as Z from "./zonecore.js";
import { zi } from "./zicons.js";

const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
const errMsg = (e) => (e && e.message === "off" ? "المساعد الذكي مو مفعّل هسة" : e && e.message === "daily" ? "خلصت طاقتك اليوم ⚡ — ترجع باچر" : "المساعد ما ردّ هسة — جرّب بعد شوية");
async function ask(text, max = 1600) {
  const m = await import("./ai.js");
  if (!(await m.aiReady())) throw new Error("off");
  m.useQuota();
  const out = await m.geminiRaw([{ role: "user", parts: [{ text }] }], "Reply with valid JSON only.", { json: true, max });
  return JSON.parse(String(out).replace(/^```json|```$/g, "").trim());
}
const TUTOR = `You are an expert tutor and examiner for 3rd-year medical students at Mustansiriyah College of Medicine (Baghdad). Write explanations in natural Iraqi Arabic dialect with ALL medical terms in English. Be accurate.`;
const mdx = (t) => import("./lecai.js").then((m) => m.mdx(t));
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

/* ================= محقق السلايدات (من صور المختبر الحقيقية) ================= */
export async function detective() {
  const [{ HUB }, mic] = await Promise.all([import("./hub-para2.js"), fetch("data/para2/mic.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({}))]);
  const pool = Object.entries(mic).flatMap(([id, arr]) => (HUB.P[id] ? arr.map((x) => ({ id, ...x })) : [])).filter((x) => (HUB.P[x.id].sp || []).some((s) => s.k === x.k));
  if (!pool.length) return toast("صور المختبر مو متوفرة هسة", "err");
  const st = LS("mucom50.det") || { n: 0, ok: 0 };
  const b = openSheet(`<div class="zc zdt"><div class="zc-h"><p class="zx-mk">${zi("lab", 16)} <span>محقق السلايدات</span><em id="zdt-sc">${st.n ? `${st.ok}/${st.n}` : "Parasitology"}</em></p><h2>شنو هذا السلايد؟</h2></div><div id="zdt-b"></div></div>`, "full");
  const names = [...new Set(pool.map((x) => x.id))].map((id) => ({ id, n: HUB.P[id].n })).sort((a, c) => a.n.localeCompare(c.n));
  const next = () => {
    const x = pool[Math.floor(Math.random() * pool.length)], P = HUB.P[x.id], sp = P.sp.find((s) => s.k === x.k), stages = [...new Set(pool.filter((y) => y.id === x.id).map((y) => y.k))];
    const allSt = [...new Set(pool.map((y) => y.k))];
    $("#zdt-b", b).innerHTML = `<div class="zdt-img"><img src="data/para2/mic/${esc(x.f)}" alt="سلايد" loading="eager"></div>
      <label class="field"><span>الطفيلي</span><select id="zdt-n"><option value="">— اختار —</option>${names.map((y) => `<option value="${y.id}">${esc(y.n)}</option>`).join("")}</select></label>
      <label class="field"><span>الطور</span><div class="zr-ch" id="zdt-k">${allSt.map((k) => `<button data-k="${k}">${esc(k)}</button>`).join("")}</div></label>
      <div class="zv-in"><textarea id="zdt-t" rows="3" dir="ltr" placeholder="Describe the key features you see (like the exam)…"></textarea>
        <div class="zv-ctl">${SR ? `<button class="zv-mic" id="zdt-mic" aria-label="المايك">${zi("voice", 20)}</button>` : ""}<button class="zx-alt" id="zdt-rev">اكشف الجواب</button><button class="zx-go" id="zdt-go">صحّحني ⚡</button></div></div>
      <div id="zdt-out"></div>`;
    let k = ""; $$("#zdt-k [data-k]", b).forEach((y) => (y.onclick = () => { k = y.dataset.k; $$("#zdt-k [data-k]", b).forEach((z) => z.classList.toggle("on", z === y)); }));
    const ta = $("#zdt-t", b), mb = $("#zdt-mic", b);
    if (mb) mb.onclick = () => { const r = new SR(); r.lang = "en-US"; r.interimResults = true; const base = ta.value ? ta.value + " " : ""; r.onresult = (e) => { let t = ""; for (const q of e.results) t += q[0].transcript; ta.value = base + t; }; r.onend = () => mb.classList.remove("on"); try { r.start(); mb.classList.add("on"); } catch {} };
    const reveal = (extra = "") => {
      const sel = $("#zdt-n", b).value, nOk = sel === x.id || (!!x.gen && !!HUB.P[sel] && HUB.P[sel].n.split(" ")[0] === P.n.split(" ")[0]), kOk = k === x.k;
      st.n++; if (nOk && kOk) st.ok++; LS("mucom50.det", st); $("#zdt-sc", b).textContent = `${st.ok}/${st.n}`;
      $("#zdt-out", b).innerHTML = `<div class="zf-l ${nOk && kOk ? "ok" : nOk ? "mid" : "no"}"><b>${nOk ? "✓" : "✗"} ${esc(x.gen ? P.n.split(" ")[0] + " spp." : P.n)} — ${kOk ? "✓" : "✗"} ${esc(sp.n)}</b><p dir="ltr" class="zdt-d">${esc(sp.d)}</p>${extra}</div>
        <button class="zx-go zdt-nx" id="zdt-nx">${zi("play", 18)}<span>السلايد الجاي</span></button>`;
      $("#zdt-go", b).disabled = true; $("#zdt-rev", b).disabled = true;
      $("#zdt-nx", b).onclick = next;
      try { navigator.vibrate && navigator.vibrate(nOk && kOk ? [15, 40, 15] : 40); } catch {}
    };
    $("#zdt-rev", b).onclick = () => reveal();
    $("#zdt-go", b).onclick = async () => {
      const t = ta.value.trim(); if (t.length < 15) return toast("اوصف الـ features أول (سطر على الأقل) — أو اضغط «اكشف الجواب»");
      const go = $("#zdt-go", b); go.disabled = true; go.querySelector && (go.textContent = "يصحّح…");
      try {
        const j = await ask(`${TUTOR}
Practical exam station (Parasitology). The slide shows: ${P.n} — ${sp.n}. Reference key features: ${sp.d}
Student answered: parasite="${(names.find((y) => y.id === $("#zdt-n", b).value) || {}).n || "-"}", stage="${k || "-"}", description: "${t.slice(0, 1200)}"
Grade the DESCRIPTION against the reference features like a fair examiner (0-10). JSON only: {"score":0,"got":["features they described correctly"],"missed":["key features they missed"],"tip":"one Iraqi line on how to recognise it fast"}`, 700);
        const L = (a, c, h) => (a && a.length ? `<div class="zdt-l ${c}"><b>${h}</b><ul>${a.map((y) => `<li dir="ltr">${esc(y)}</li>`).join("")}</ul></div>` : "");
        reveal(`<p class="zdt-s">الوصف: <b>${Math.max(0, Math.min(10, +j.score || 0))}/10</b></p>${L(j.got, "ok", "✓ وصفته")}${L(j.missed, "no", "○ فاتك")}${j.tip ? `<p class="zdt-tip" dir="auto">💡 ${esc(j.tip)}</p>` : ""}`);
      } catch (e) { toast(errMsg(e), "err"); go.disabled = false; go.textContent = "صحّحني ⚡"; }
    };
  };
  next();
}

/* ================= الرابط بين المواد ================= */
export async function linker(l, dg) {
  if (!dg || !dg.text) return toast("تحتاج خلاصة المحاضرة أول", "err");
  const key = "mucom50.link." + l.id;
  const b = openSheet(`<div class="zc" data-ai><div class="zc-h"><p class="zx-mk">${zi("link", 16)} <span>الرابط بين المواد</span></p><h2 dir="auto">${esc(l.title)}</h2></div><div id="zl-b"><div class="zv-wait"><i class="spin-d"></i> يربط المحاضرة بباقي المواد…</div></div></div>`, "full");
  let J = LS(key);
  if (!J) {
    try {
      J = await ask(`${TUTOR}
Connect this lecture to the OTHER 3rd-year subjects (Pathology, Pharmacology, Microbiology, Parasitology, Community Medicine, Internal Medicine). Give the high-yield integrations an examiner loves (e.g. organism → disease → drug of choice → prevention). Only real, standard textbook links; skip a subject if there is no meaningful link.
LECTURE:
${dg.text.slice(0, 10000)}
JSON only: {"core":"the lecture's core concept in 1 Iraqi line","links":[{"subject":"Pharmacology","concept":"short English","link":"1-2 Iraqi lines explaining the connection"}],"pearl":"one integrated exam pearl, Iraqi with English terms"}`, 1500);
      J.links = (J.links || []).filter((x) => x && x.subject && x.link).slice(0, 8);
      if (!J.links.length) throw new Error("empty");
      LS(key, J);
    } catch (e) { $("#zl-b", b).innerHTML = `<p class="zc-s">${e.message === "empty" ? "ما لگيت روابط واضحة لهالمحاضرة." : errMsg(e)}</p>`; return; }
  }
  const IC = { pathology: "🔬", pharmacology: "💊", microbiology: "🦠", parasitology: "🪱", "community medicine": "🏘️", "internal medicine": "🩺" };
  $("#zl-b", b).innerHTML = `${J.core ? `<div class="zln-core"><b>الفكرة الأساسية</b><p dir="auto">${esc(J.core)}</p></div>` : ""}
    <div class="zln">${J.links.map((x) => `<div class="zln-i"><span>${IC[String(x.subject).toLowerCase()] || "🔗"}</span><div><b dir="ltr">${esc(x.subject)} · ${esc(x.concept || "")}</b><p dir="auto">${esc(x.link)}</p></div></div>`).join("")}</div>
    ${J.pearl ? `<div class="zc-tip">${zi("mission", 16)}<span dir="auto">${esc(J.pearl)}</span></div>` : ""}
    <p class="zc-s small">تنحفظ بتلفونك — المرة الجاية تفتح بدون طاقة. <button class="lnk" id="zl-re">ولّدها من جديد</button></p>`;
  $("#zl-re", b).onclick = () => { localStorage.removeItem(key); closeSheet(); setTimeout(() => linker(l, dg), 250); };
}

/* ================= حالة سريرية متدرجة ================= */
export async function clinicalCase(l, dg) {
  if (!dg || !dg.text) return toast("تحتاج خلاصة المحاضرة أول", "err");
  const key = "mucom50.case." + l.id;
  const b = openSheet(`<div class="zc" data-ai><div class="zc-h"><p class="zx-mk">${zi("mission", 16)} <span>حالة سريرية</span></p><h2 dir="auto">${esc(l.title)}</h2></div><div id="zcs-b"><div class="zv-wait"><i class="spin-d"></i> يكتب الحالة…</div></div></div>`, "full");
  let C = LS(key);
  if (!C) {
    try {
      C = await ask(`${TUTOR}
Write ONE realistic clinical case (Iraqi setting) that tests THIS lecture, revealed in 4 stages: History, Examination, Investigations, Diagnosis & Management. Each stage: a short English vignette (2-4 lines) + one decision MCQ (4 options) about what to think/do next, with the correct index and an Iraqi explanation. Base the key facts ONLY on the lecture.
LECTURE:
${dg.text.slice(0, 10000)}
JSON only: {"title":"short case title","stages":[{"name":"History","text":"...","q":"...","o":["a","b","c","d"],"a":0,"why":"Iraqi explanation"}],"teach":["3 Iraqi teaching points with English terms"]}`, 2200);
      C.stages = (C.stages || []).filter((s) => s && s.text && Array.isArray(s.o) && s.o.length === 4).slice(0, 5);
      if (C.stages.length < 3) throw new Error("empty");
      LS(key, C);
    } catch (e) { $("#zcs-b", b).innerHTML = `<p class="zc-s">${e.message === "empty" ? "ما گدر يكتب حالة لهالمحاضرة." : errMsg(e)}</p>`; return; }
  }
  let i = 0, ok = 0; const ans = [];
  const draw = () => {
    const done = i >= C.stages.length;
    $("#zcs-b", b).innerHTML = `${C.title ? `<p class="zc-s" dir="ltr"><b>${esc(C.title)}</b></p>` : ""}
      ${C.stages.slice(0, Math.min(i + 1, C.stages.length)).map((s, n) => `<div class="zcs-st ${n < i ? "past" : ""}"><p class="zcs-n">${n + 1}. ${esc(s.name)}</p><p dir="ltr">${esc(s.text)}</p>
        ${n < i ? `<p class="zcs-r ${ans[n] === s.a ? "ok" : "no"}" dir="ltr">${ans[n] === s.a ? "✓" : "✗"} ${esc(s.o[s.a])}</p><p class="zcs-w" dir="auto">${esc(s.why || "")}</p>`
        : `<p class="zcs-q" dir="ltr"><b>${esc(s.q)}</b></p><div class="zd-o">${s.o.map((o, m) => `<button data-o="${m}" dir="ltr">${esc(o)}</button>`).join("")}</div>`}</div>`).join("")}
      ${done ? `<div class="zv-end"><div class="zx-rg" style="--p:${Math.round((ok / C.stages.length) * 100)}"><b>${ok}<small>/${C.stages.length}</small></b></div>
        ${(C.teach || []).length ? `<div class="zf-l"><b>نقاط تعليمية</b><ul>${C.teach.map((t) => `<li dir="auto">${esc(t)}</li>`).join("")}</ul></div>` : ""}
        <a class="zx-go" href="hx/" id="zcs-hx">${zi("voice", 18)}<span>تدرّب على أخذ الهستري بـ Hx50</span></a>
        <button class="zx-alt" id="zcs-new">حالة جديدة</button></div>` : ""}`;
    $$("#zcs-b [data-o]", b).forEach((x) => (x.onclick = () => { const s = C.stages[i]; ans[i] = +x.dataset.o; if (ans[i] === s.a) ok++; try { navigator.vibrate && navigator.vibrate(ans[i] === s.a ? 12 : 40); } catch {} i++; draw(); const st = $$(".zcs-st", b); if (st.length) st[st.length - 1].scrollIntoView({ behavior: "smooth", block: "start" }); }));
    const nw = $("#zcs-new", b); if (nw) nw.onclick = () => { localStorage.removeItem(key); closeSheet(); setTimeout(() => clinicalCase(l, dg), 250); };
  };
  draw();
}

/* ================= تشريح الامتحان ================= */
// امتحانات خلصت آخر 10 أيام وبعد ما انشرحت
export function pendingAutopsy(L) {
  const z = Z.zone(), now = Date.now(), out = [];
  for (const d of L) for (const x of d.exams || []) { const k = x.title + "|" + x.at; if (x.endAt < now && now - x.endAt < 10 * 864e5 && !(z.autopsy || {})[k]) out.push({ x, d, k }); }
  return out.sort((a, c) => c.x.at - a.x.at);
}
export async function autopsy(e, ctx) {
  const z = Z.zone(), ES = await import("./examscope.js").catch(() => null);
  const sc = ES ? await ES.scopeStatus(e.x).catch(() => null) : null;
  const lecs = (sc ? sc.groups.flatMap((g) => g.lecs) : e.d.lec).filter((l) => ctx.byId.has(l.id));
  const b = openSheet(`<div class="zc" data-ai><div class="zc-h"><p class="zx-mk">${zi("exam", 16)} <span>تشريح الامتحان</span></p><h2 dir="ltr">${esc(e.x.title)}</h2></div>
    <p class="zc-s">اكتب شنو إجا بالامتحان (المواضيع أو الأسئلة اللي تتذكرها) — المدرّب يقارنه بتحضيرك ويرجّعلك اللي كنت ضعيف بيه للمراجعة قبل الفاينل.</p>
    <div class="zv-in"><textarea id="za-t" rows="5" dir="auto" placeholder="مثلاً: سؤال عن granuloma types، رسم دورة حياة Schistosoma، MCQ عن drug of choice…"></textarea></div>
    <label class="field"><span>شلون چان؟</span><div class="zr-ch" id="za-d">${["سهل", "متوسط", "صعب"].map((t, i) => `<button data-d="${t}" class="${i === 1 ? "on" : ""}">${t}</button>`).join("")}</div></label>
    <button class="zx-go" id="za-go">${zi("exam", 18)}<span>شرّح الامتحان</span><small>1 طاقة</small></button>
    <button class="zx-alt" id="za-skip">ما أريد — شيلها</button><div id="za-out"></div></div>`, "full");
  let diff = "متوسط"; $$("#za-d [data-d]", b).forEach((x) => (x.onclick = () => { diff = x.dataset.d; $$("#za-d [data-d]", b).forEach((y) => y.classList.toggle("on", y === x)); }));
  $("#za-skip", b).onclick = () => { (z.autopsy = z.autopsy || {})[e.k] = { skip: 1, at: Date.now() }; Z.save(); closeSheet(); };
  $("#za-go", b).onclick = async () => {
    const t = $("#za-t", b).value.trim(); if (t.length < 15) return toast("اكتب شوية عن شنو إجا");
    const go = $("#za-go", b); go.disabled = true; $("#za-out", b).innerHTML = `<div class="zv-wait"><i class="spin-d"></i> يشرّح…</div>`;
    const list = lecs.map((l, n) => { const r = z.rec[l.id]; return `K${n + 1} | ${l.title} | ${ctx.done.has(l.id) ? "studied" : "not studied"}${r && r.p != null ? ` | recall ${Math.round(r.p * 100)}%` : ""}`; }).join("\n");
    try {
      const j = await ask(`${TUTOR}
A student just sat "${e.x.title}" (difficulty: ${diff}). They report what came:
"""${t.slice(0, 2500)}"""
Their preparation per lecture (key | title | status | recall):
${list || "unknown"}
Compare: which lectures the exam hit, where they were well prepared, where they were weak, and what to do before the final.
JSON only: {"summary":"2 Iraqi lines","hit":["K1"],"weak":["K3"],"lessons":["2-3 Iraqi lessons about their study method"],"plan":["3 concrete Iraqi steps for the final"]}`, 1400);
      const key = (k) => lecs[+String(k).replace(/\D/g, "") - 1];
      const weak = (j.weak || []).map(key).filter(Boolean);
      weak.forEach((l) => { const r = z.rec[l.id] || (z.rec[l.id] = { s: {}, p: null, n: 0 }); r.due = Z.sod(); }); // ترجع للمراجعة اليوم
      (z.autopsy = z.autopsy || {})[e.k] = { at: Date.now(), diff, summary: j.summary, weak: weak.map((l) => l.id) }; Z.save();
      const L = (a, h, c = "") => (a && a.length ? `<div class="zf-l ${c}"><b>${h}</b><ul>${a.map((x) => `<li dir="auto">${esc(x)}</li>`).join("")}</ul></div>` : "");
      $("#za-out", b).innerHTML = `${j.summary ? `<p class="zc-s" dir="auto">${esc(j.summary)}</p>` : ""}
        ${L((j.hit || []).map(key).filter(Boolean).map((l) => l.title), "إجت من", "ok")}${L(weak.map((l) => l.title), "كنت ضعيف بيها — رجعت للمراجعة اليوم", "no")}
        ${L(j.lessons, "دروس لطريقة دراستك")}${L(j.plan, "قبل الفاينل", "mid")}`;
      go.hidden = true; $("#za-skip", b).hidden = true;
    } catch (er) { $("#za-out", b).innerHTML = ""; go.disabled = false; toast(errMsg(er), "err"); }
  };
}
