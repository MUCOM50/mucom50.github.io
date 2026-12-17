// ⚡ المدرّب الذكي (المرحلة 2): كلها تشتغل على «خلاصة المحاضرة» اللي عند الطالب (ملزمة المنصة أو ملازمي)
//  • خطة اليوم: طلب واحد باليوم يرتّب جلساتك حسب امتحاناتك، المراجعات المستحقة، وأضعف نقاطك
//  • الفايفا: ممتحن يسألك شفهي (بالصوت أو الكتابة) ويقيّم جوابك ويسأل اللي بعده
//  • اشرحها إلي (Feynman): انت تشرح، هو يطلّع الفجوات والأغلاط
//  • باني الآلية: خطوات السلسلة مخربطة وانت ترتّبها سبب ← نتيجة
// كل طلب ياخذ وحدة من «الطاقة» اليومية. النتائج تبقى بتلفون الطالب.
import { $, $$, esc, toast, openSheet, closeSheet } from "./ui.js";
import * as Z from "./zonecore.js";
import { zi } from "./zicons.js";
import * as MB from "./mistakes.js";

const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
const pl = (n, w) => (window.pl ? window.pl(n, w) : `${n} ${w}`);
const md = (t) => import("./lecai.js").then((m) => m.mdx(t));
const errMsg = (e) => (e && e.message === "off" ? "المساعد الذكي مو مفعّل هسة" : e && e.message === "daily" ? "خلصت طاقتك اليوم ⚡ — ترجع باچر" : "المساعد ما ردّ هسة — جرّب بعد شوية");
export async function energy() { try { const m = await import("./ai.js"); return { left: m.quotaLeft(), max: m.DAILY_AI(), ready: await m.aiReady() }; } catch { return { left: 0, max: 40, ready: false }; } }
// طلب للمساعد: يتأكد إنه مفعّل، ياخذ طاقة، ويرجع نص أو JSON
async function ask(text, { json = false, max = 1600, system = "" } = {}) {
  const m = await import("./ai.js");
  if (!(await m.aiReady())) throw new Error("off");
  m.useQuota();
  const out = await m.geminiRaw([{ role: "user", parts: [{ text }] }], system || (json ? "Reply with valid JSON only." : "Medical tutor. Concise."), { json, max });
  return json ? JSON.parse(String(out).replace(/^```json|```$/g, "").trim()) : String(out);
}
const TUTOR = `You are an expert examiner and tutor for 3rd-year medical students at Mustansiriyah College of Medicine (Baghdad). Write feedback in natural Iraqi Arabic dialect but keep ALL medical terms in English. Be accurate and fair; base everything ONLY on the lecture material given.`;

/* ================= خطة اليوم من المدرّب ================= */
// ctx = { L, exs, done, byId, open } من صفحة الزون
export async function coachRoom(ctx) {
  const b = openSheet(`<div class="zc"><div class="skel"></div></div>`, "full");
  const box = () => $(".zc", b);
  const D = Z.zone(), today = Z.dayKey();
  const draw = async () => {
    const e = await energy(), C = D.coach && D.coach.day === today ? D.coach : null;
    box().innerHTML = `<div class="zc-h"><p class="zx-mk">${zi("coach", 16)} <span>المدرّب</span><em>${zi("energy", 14)} ${e.left}/${e.max} طاقة</em></p>
      <h2>${C ? "خطة اليوم" : "شكد عندك وقت اليوم؟"}</h2></div>
      ${C ? await planHtml(C, ctx) : `<p class="zc-s">المدرّب يشوف امتحاناتك، مراجعاتك المستحقة، وأضعف نقاطك — ويرتّبلك جلسات اليوم بالترتيب الصح.</p>
        <div class="zr-ch zc-mins">${[30, 60, 120, 180, 240].map((m, i) => `<button data-m="${m}" class="${i === 1 ? "on" : ""}">${m < 60 ? m + " د" : m / 60 + " س"}</button>`).join("")}</div>
        <button class="zx-go" id="zc-mk">${zi("coach", 18)}<span>رتّبلي اليوم</span><small>${e.ready ? "1 طاقة" : "بدون مساعد"}</small></button>`}
      <div class="zc-more"><p class="zx-mk">${zi("voice", 16)} <span>تدريب مع المدرّب</span></p>
        <p class="zc-s">افتح أي محاضرة بالزون، وجوّا «أدوات أكثر» تلگى: <b>الفايفا</b> (يسألك شفهي)، <b>اشرحها إلي</b>، و<b>باني الآلية</b>.</p></div>`;
    $$(".zc-mins [data-m]", b).forEach((x) => (x.onclick = () => $$(".zc-mins [data-m]", b).forEach((y) => y.classList.toggle("on", y === x))));
    const mk = $("#zc-mk", b); if (mk) mk.onclick = () => make(+$(".zc-mins .on", b).dataset.m, mk);
    bindPlan();
  };
  const make = async (mins, btn) => {
    btn.disabled = true; btn.querySelector("span").textContent = "يرتّب…";
    const cand = candidates(ctx);
    let data = null;
    try {
      const j = await ask(`${TUTOR}
Build TODAY's study plan for this student. Available time: ${mins} minutes. Today they already studied ${Math.round(Z.daySecs() / 60)} min; streak ${Z.streak()} days.
Upcoming exams: ${ctx.exs.slice(0, 4).map((e) => `"${e.x.title}" in ${Math.max(0, Math.ceil((e.x.at - Date.now()) / 864e5))} day(s), readiness ${e.r.pct}% (covered ${e.r.cov}/${e.r.tot})`).join("; ") || "none"}.
Candidate items (key | type | title | status):
${cand.map((c) => `${c.k} | ${c.type} | ${c.t} | ${c.st}`).join("\n") || "none"}
Rules: due reviews and the nearest exam come first; mix new learning with recall; sessions 15-45 min; total ≈ available time; use only the keys above; add a 5-10 min "break" item between long blocks only as needed.
JSON only: {"brief":"2 short sentences in Iraqi Arabic about today's focus","plan":[{"k":"C3","task":"short Iraqi action","mode":"recall|read|review","mins":25,"why":"short Iraqi reason"}],"tip":"one short exam tip in Iraqi with English terms"}`, { json: true, max: 1800 });
      const plan = (j.plan || []).map((p) => ({ ...p, c: cand.find((c) => c.k === String(p.k || "").trim()) })).filter((p) => p.c).slice(0, 8)
        .map((p) => ({ k: p.c.k, id: p.c.id, s: p.c.s, t: p.c.t, task: String(p.task || "").slice(0, 120), mode: ["recall", "read", "review"].includes(p.mode) ? p.mode : "recall", mins: Math.max(5, Math.min(90, +p.mins || 25)), why: String(p.why || "").slice(0, 140) }));
      if (plan.length) data = { ai: true, brief: String(j.brief || "").slice(0, 300), tip: String(j.tip || "").slice(0, 240), plan };
    } catch (e) { if (e.message !== "off") toast(errMsg(e), "err"); }
    if (!data) data = localPlan(cand, mins);
    D.coach = { day: today, mins, ...data }; Z.save(); draw();
  };
  const bindPlan = () => {
    $$("[data-cp]", b).forEach((x) => (x.onclick = () => {
      const p = D.coach.plan[+x.dataset.cp]; if (!p) return;
      closeSheet(); D.recall = p.mode !== "read"; Z.save();
      setTimeout(() => ctx.open(p.id === "_due" ? { review: "due" } : p.s === "_mine" ? { mine: p.id } : { subject: p.s, lec: p.id }), 200);
    }));
    $$("[data-ck]", b).forEach((x) => (x.onclick = () => { const p = D.coach.plan[+x.dataset.ck]; p.done = !p.done; Z.save(); draw(); }));
    const re = $("#zc-re", b); if (re) re.onclick = () => { D.coach = null; Z.save(); draw(); };
  };
  draw();
}
async function planHtml(C, ctx) {
  const tot = C.plan.reduce((a, p) => a + p.mins, 0), dn = C.plan.filter((p) => p.done).length;
  return `${C.brief ? `<p class="zc-s" dir="auto">${esc(C.brief)}</p>` : ""}
    <div class="zc-sum"><span>${pl(C.plan.length, "جلسة")} · ${tot} د</span><span>${dn}/${C.plan.length} خلصت</span></div>
    <ol class="zc-pl">${C.plan.map((p, i) => `<li class="${p.done ? "dn" : ""}"><button class="zc-ck" data-ck="${i}" aria-label="خلصت">${p.done ? "✓" : i + 1}</button>
      <button class="zc-it" data-cp="${i}"><b dir="auto">${esc(p.task || p.t)}</b><small dir="auto">${esc(p.t)} · ${p.mins} د · ${p.mode === "recall" ? "استذكار" : p.mode === "review" ? "مراجعة" : "قراءة"}</small>${p.why ? `<em dir="auto">${esc(p.why)}</em>` : ""}</button></li>`).join("")}</ol>
    ${C.tip ? `<div class="zc-tip">${zi("mission", 16)}<span dir="auto">${esc(C.tip)}</span></div>` : ""}
    <p class="zc-s small">${C.ai ? "رتّبها المدرّب" : "ترتيب تلقائي (المساعد مو متوفر)"} · <button class="lnk" id="zc-re">خطة جديدة</button></p>`;
}
// المرشّحين: مراجعات مستحقة ← محاضرات امتحان قريب ما خلصت ← أضعف المحاضرات ← محاضرات خطة
function candidates({ exs, done, byId }) {
  const out = [], seen = new Set(), D = Z.zone(), add = (id, type, st) => {
    if (seen.has(id)) return; let t, s;
    if (id === "_due") { t = "مراجعة اليوم"; s = ""; }
    else if (byId.has(id)) { const { l, d } = byId.get(id); t = `${d.c.en}: ${l.number ? l.number + ". " : ""}${l.title}`; s = d.c.k; }
    else { const m = (D.mine || []).find((x) => x.id === id); if (!m) return; t = m.title; s = "_mine"; }
    seen.add(id); out.push({ k: "C" + (out.length + 1), id, s, t, type, st });
  };
  const due = Z.dueList(); if (due.length) add("_due", "due-reviews", `${due.length} lectures due`);
  exs.filter((e) => e.x.at - Date.now() < 14 * 864e5).slice(0, 2).forEach((e) => e.lecs.filter((l) => !done.has(l.id)).slice(0, 6).forEach((l) => add(l.id, `exam:${e.x.title}`, "not done")));
  Z.weakList(5).forEach((id) => add(id, "weak", `recall ${Math.round((D.rec[id] || {}).p * 100)}%`));
  exs.slice(0, 3).forEach((e) => e.lecs.filter((l) => done.has(l.id) && !(D.rec[l.id] && D.rec[l.id].p != null)).slice(0, 3).forEach((l) => add(l.id, `exam:${e.x.title}`, "done, never recalled")));
  return out.slice(0, 20);
}
function localPlan(cand, mins) {
  const plan = []; let left = mins;
  for (const c of cand) { if (left < 10) break; const m = Math.min(left, c.id === "_due" ? 30 : 25); plan.push({ k: c.k, id: c.id, s: c.s, t: c.t, task: c.id === "_due" ? "راجع المستحق بالاستذكار" : c.st === "not done" ? "ادرسها وخلصها" : "ثبّتها بالاستذكار", mode: c.st === "not done" ? "read" : "recall", mins: m, why: "" }); left -= m; }
  return { ai: false, brief: plan.length ? "" : "ماكو شي مستعجل اليوم — جلسة حرة على أي مادة تحبها.", tip: "", plan };
}

/* ================= الفايفا الصوتي ================= */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
function speak(t) { try { if (!("speechSynthesis" in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = "en-GB"; u.rate = 0.98; speechSynthesis.speak(u); } catch {} }
// زر المايك: يكتب اللي تحچيه بالمربع (إنكليزي أو عربي)
function mic(btn, ta, langBtn) {
  if (!SR) { btn.hidden = true; if (langBtn) langBtn.hidden = true; return; }
  let rec = null, lang = "en-US";
  if (langBtn) langBtn.onclick = () => { lang = lang === "en-US" ? "ar-IQ" : "en-US"; langBtn.textContent = lang === "en-US" ? "EN" : "ع"; };
  btn.onclick = () => {
    if (rec) { rec.stop(); return; }
    rec = new SR(); rec.lang = lang; rec.interimResults = true; rec.continuous = true;
    const base = ta.value ? ta.value.trim() + " " : "";
    rec.onresult = (e) => { let t = ""; for (const r of e.results) t += r[0].transcript; ta.value = base + t; };
    rec.onend = () => { rec = null; btn.classList.remove("on"); };
    rec.onerror = (e) => { if (e.error === "not-allowed") toast("لازم تسمح للمايك من إعدادات المتصفح", "err"); };
    try { rec.start(); btn.classList.add("on"); try { navigator.vibrate && navigator.vibrate(10); } catch {} } catch { rec = null; }
  };
}
export async function viva(l, dg) {
  if (!dg || !dg.text) return toast("الفايفا تحتاج خلاصة المحاضرة — خلي المساعد يقرا الملف أول", "err");
  const N = 4, hist = [];
  let voice = LS("mucom50.viva.voice") !== false;
  const b = openSheet(`<div class="zc zv" data-ai><div class="zc-h"><p class="zx-mk">${zi("voice", 16)} <span>الفايفا</span><em id="zv-n">سؤال 1 من ${N}</em></p><h2 dir="auto">${esc(l.title)}</h2></div><div id="zv-b"><div class="skel"></div></div></div>`, "full");
  const body = () => $("#zv-b", b);
  const turn = async (answer) => {
    body().insertAdjacentHTML("beforeend", `<div class="zv-wait"><i class="spin-d"></i> الممتحن يفكّر…</div>`);
    const prev = hist.map((h, i) => `Q${i + 1}: ${h.q}\nStudent: ${h.a || "(no answer)"}`).join("\n");
    try {
      const j = await ask(`${TUTOR}
You are running an oral VIVA (like the doctor in the practical/oral exam) on this lecture. Ask ONE clear question at a time in English, from the most important to finer details, mixing "what/why/how" and a clinical twist. Keep questions short (1-2 lines).
LECTURE MATERIAL:
${dg.text.slice(0, 14000)}
${prev ? `\nSO FAR:\n${prev}` : ""}
${answer != null ? `\nGrade the LAST answer strictly but fairly against the material (0-10).` : ""}
${hist.length >= N ? "This was the last question: do not ask another." : ""}
JSON only: {${answer != null ? `"score":0,"feedback":"2-3 lines in Iraqi: what was right and what was missing","model":"ideal answer in English, 1-3 lines",` : ""}"next":"${hist.length >= N ? "" : "next question in English"}"}`, { json: true, max: 900 });
      const w = $(".zv-wait", b); if (w) w.remove();
      if (answer != null) { const h = hist[hist.length - 1]; h.score = Math.max(0, Math.min(10, +j.score || 0)); h.fb = String(j.feedback || ""); h.model = String(j.model || "");
        // 📕 سؤال فايفا ما عرفته (5/10 أو أقل) يروح لدفتر أغلاطي ويا الجواب النموذجي
        const mid = `viva:${l.id}:${MB.hid(h.q)}`; if (h.score <= 5 && h.model) MB.add({ id: mid, src: "viva", sid: l.mine ? "" : l.subject, tag: l.title, q: h.q, a: h.model, x: h.fb }); else if (h.score >= 8) MB.right(mid); }
      if (hist.length < N && j.next) { hist.push({ q: String(j.next) }); }
      draw(hist.length > N - 1 && answer != null && hist.length === N && hist[N - 1].score != null);
    } catch (e) { const w = $(".zv-wait", b); if (w) w.remove(); toast(errMsg(e), "err"); draw(); }
  };
  const draw = (fin = false) => {
    const last = hist[hist.length - 1], over = hist.length === N && last && last.score != null;
    $("#zv-n", b).textContent = over ? "النتيجة" : `سؤال ${hist.length} من ${N}`;
    const tot = hist.filter((h) => h.score != null).reduce((a, h) => a + h.score, 0), cnt = hist.filter((h) => h.score != null).length;
    body().innerHTML = `${hist.map((h, i) => `<div class="zv-q"><p class="zv-qt"><b>Q${i + 1}</b> <span dir="ltr">${esc(h.q)}</span>${i === hist.length - 1 && !over ? `<button class="zv-say" data-say="${i}" aria-label="اسمع السؤال">🔊</button>` : ""}</p>
        ${h.a != null ? `<p class="zv-a" dir="auto">${esc(h.a || "—")}</p>` : ""}
        ${h.score != null ? `<div class="zv-fb"><span class="zv-sc ${h.score >= 7 ? "ok" : h.score >= 4 ? "mid" : "no"}">${h.score}/10</span><p dir="auto">${esc(h.fb)}</p>${h.model ? `<details><summary>الجواب النموذجي</summary><p dir="ltr">${esc(h.model)}</p></details>` : ""}</div>` : ""}</div>`).join("")}
      ${over ? `<div class="zv-end"><div class="zx-rg" style="--p:${Math.round((tot / (cnt * 10)) * 100)}"><b>${Math.round((tot / (cnt * 10)) * 100)}<small>%</small></b></div><p>${tot / cnt >= 7 ? "ممتاز 👏 جاهز للفايفا الحقيقية" : tot / cnt >= 4 ? "زين — راجع الأجوبة النموذجية وعيدها" : "تحتاج تراجعها — اقرا الخلاصة وجرّب مرة ثانية"}</p><button class="zx-go" id="zv-again">فايفا جديدة</button></div>`
      : last && last.a == null ? `<div class="zv-in"><textarea id="zv-t" rows="3" dir="auto" placeholder="جاوب بالكتابة أو اضغط المايك واحچي…"></textarea>
        <div class="zv-ctl"><button class="zv-mic" id="zv-mic" aria-label="المايك">${zi("voice", 20)}</button><button class="zv-lang" id="zv-lang" title="لغة المايك">EN</button>
          <label class="zv-v"><input type="checkbox" id="zv-voice" ${voice ? "checked" : ""}> يقرالي السؤال</label><button class="zx-go" id="zv-send">جاوب</button></div>
        <button class="zx-alt" id="zv-skip">ما أعرف — عبّر</button></div>` : ""}`;
    const say = $("[data-say]", b); if (say) say.onclick = () => speak(hist[+say.dataset.say].q);
    const ta = $("#zv-t", b);
    if (ta) {
      mic($("#zv-mic", b), ta, $("#zv-lang", b));
      $("#zv-voice", b).onchange = (e) => { voice = e.target.checked; LS("mucom50.viva.voice", voice); };
      const send = (a) => { last.a = a; draw(); turn(a); };
      $("#zv-send", b).onclick = () => { const a = ta.value.trim(); if (!a) return toast("اكتب أو احچي جوابك أول"); send(a); };
      $("#zv-skip", b).onclick = () => send("");
      if (voice && !last.spoken) { last.spoken = 1; speak(last.q); }
    }
    const ag = $("#zv-again", b); if (ag) ag.onclick = () => { hist.length = 0; body().innerHTML = `<div class="skel"></div>`; turn(null); };
    if (over && cnt) { const z = Z.zone(), r = z.rec[l.id] || (z.rec[l.id] = { s: {}, p: null, n: 0 }); r.viva = Math.round((tot / (cnt * 10)) * 100); Z.save(); }
  };
  turn(null);
}

/* ================= اشرحها إلي (Feynman) ================= */
export async function feynman(l, dg, sec) {
  if (!dg || !dg.text) return toast("تحتاج خلاصة المحاضرة أول", "err");
  const topic = sec ? sec.h : l.title;
  const b = openSheet(`<div class="zc" data-ai><div class="zc-h"><p class="zx-mk">${zi("chain", 16)} <span>اشرحها إلي</span></p><h2 dir="auto">${esc(topic)}</h2></div>
    <p class="zc-s">اشرح الموضوع بكلامك كأنك تشرحه لصديق ما يعرف شي — بالصوت أو الكتابة. المدرّب يطلّع اللي فاتك واللي غلطت بيه.</p>
    <div class="zv-in"><textarea id="zf-t" rows="6" dir="auto" placeholder="ابدأ اشرح…"></textarea>
      <div class="zv-ctl"><button class="zv-mic" id="zf-mic" aria-label="المايك">${zi("voice", 20)}</button><button class="zv-lang" id="zf-lang">EN</button><button class="zx-go" id="zf-go">قيّم شرحي</button></div></div>
    <div id="zf-out"></div></div>`, "full");
  const ta = $("#zf-t", b); mic($("#zf-mic", b), ta, $("#zf-lang", b));
  $("#zf-go", b).onclick = async () => {
    const a = ta.value.trim(); if (a.length < 40) return toast("اشرح أكثر شوية — جملتين على الأقل");
    const go = $("#zf-go", b); go.disabled = true; $("#zf-out", b).innerHTML = `<div class="zv-wait"><i class="spin-d"></i> يقيّم…</div>`;
    try {
      const j = await ask(`${TUTOR}
The student explains "${topic}" in their own words (Feynman technique). Compare with the material.
MATERIAL:
${(sec ? `# ${sec.h}\n${sec.b.join("\n")}` : dg.text).slice(0, 12000)}
STUDENT EXPLANATION:
${a.slice(0, 4000)}
JSON only: {"score":0,"good":["what they got right, Iraqi, max 3"],"missing":["important points they missed, Iraqi with English terms, max 4"],"wrong":["misconceptions/errors, Iraqi, max 3"],"better":"a tight model explanation in Iraqi with English terms, 4-6 lines"}`, { json: true, max: 1400 });
      const L = (arr, cls, t) => (arr && arr.length ? `<div class="zf-l ${cls}"><b>${t}</b><ul>${arr.map((x) => `<li dir="auto">${esc(x)}</li>`).join("")}</ul></div>` : "");
      const sc = Math.max(0, Math.min(100, +j.score || 0));
      $("#zf-out", b).innerHTML = `<div class="zv-end"><div class="zx-rg" style="--p:${sc}"><b>${sc}<small>%</small></b></div></div>
        ${L(j.good, "ok", "✓ صح")}${L(j.missing, "mid", "○ فاتك")}${L(j.wrong, "no", "✗ غلط")}
        ${j.better ? `<div class="zf-l"><b>الشرح الأقوى</b><div dir="auto">${await md(j.better)}</div></div>` : ""}`;
    } catch (e) { $("#zf-out", b).innerHTML = ""; toast(errMsg(e), "err"); }
    go.disabled = false;
  };
}

/* ================= باني الآلية ================= */
export async function chain(l, dg) {
  if (!dg || !dg.text) return toast("تحتاج خلاصة المحاضرة أول", "err");
  const key = "mucom50.chain." + l.id;
  const b = openSheet(`<div class="zc" data-ai><div class="zc-h"><p class="zx-mk">${zi("chain", 16)} <span>باني الآلية</span></p><h2 dir="auto">${esc(l.title)}</h2></div><div id="zk-b"><div class="zv-wait"><i class="spin-d"></i> يجهّز السلاسل…</div></div></div>`, "full");
  let C = LS(key);
  if (!C) {
    try {
      const j = await ask(`${TUTOR}
From this lecture, extract up to 3 key PROCESSES that are cause→effect chains (pathogenesis, mechanism of action, life cycle, pathway, sequence of events). Each chain 5-8 short steps in correct order, English, max 12 words per step.
MATERIAL:
${dg.text.slice(0, 14000)}
JSON only: {"chains":[{"title":"process name","steps":["step 1","step 2"]}]}`, { json: true, max: 1400 });
      C = (j.chains || []).filter((c) => c && Array.isArray(c.steps) && c.steps.length >= 4).slice(0, 3).map((c) => ({ title: String(c.title || "").slice(0, 80), steps: c.steps.map((s) => String(s).slice(0, 120)).slice(0, 8) }));
      if (!C.length) throw new Error("empty");
      LS(key, C);
    } catch (e) { $("#zk-b", b).innerHTML = `<p class="zc-s">${e.message === "empty" ? "هالمحاضرة ما بيها سلاسل واضحة (آلية/دورة/مسار)." : errMsg(e)}</p>`; return; }
  }
  let ci = 0;
  const play = () => {
    const c = C[ci], idx = c.steps.map((_, i) => i).sort(() => Math.random() - 0.5), pick = [];
    const draw = (checked) => {
      $("#zk-b", b).innerHTML = `${C.length > 1 ? `<div class="zr-ch">${C.map((x, i) => `<button data-c="${i}" class="${i === ci ? "on" : ""}" dir="ltr">${esc(x.title)}</button>`).join("")}</div>` : `<p class="zc-s" dir="ltr"><b>${esc(c.title)}</b></p>`}
        <p class="zc-s small">اضغط الخطوات بالترتيب الصح: من السبب للنتيجة.</p>
        <ol class="zk-seq">${pick.map((i, n) => `<li class="${checked ? (i === n ? "ok" : "no") : ""}" dir="ltr">${esc(c.steps[i])}${checked && i !== n ? `<small>الصح: ${esc(c.steps[n])}</small>` : ""}</li>`).join("")}</ol>
        <div class="zk-pool">${idx.filter((i) => !pick.includes(i)).map((i) => `<button data-s="${i}" dir="ltr">${esc(c.steps[i])}</button>`).join("")}</div>
        <div class="zv-ctl">${pick.length && !checked ? `<button class="zx-alt" id="zk-undo">↶ رجّع</button>` : ""}${pick.length === c.steps.length && !checked ? `<button class="zx-go" id="zk-chk">تحقق</button>` : ""}${checked ? `<span class="zk-res">${pick.filter((i, n) => i === n).length}/${c.steps.length} بمكانها</span><button class="zx-go" id="zk-again">عيدها</button>` : ""}</div>`;
      $$("[data-c]", b).forEach((x) => (x.onclick = () => { ci = +x.dataset.c; play(); }));
      $$("[data-s]", b).forEach((x) => (x.onclick = () => { pick.push(+x.dataset.s); draw(); }));
      const u = $("#zk-undo", b); if (u) u.onclick = () => { pick.pop(); draw(); };
      const k = $("#zk-chk", b); if (k) k.onclick = () => { draw(true); const ok = pick.every((i, n) => i === n); try { navigator.vibrate && navigator.vibrate(ok ? [15, 40, 15] : 40); } catch {} if (ok) toast("🔥 السلسلة كاملة صح!", "ok"); };
      const a = $("#zk-again", b); if (a) a.onclick = play;
    };
    draw();
  };
  play();
}
