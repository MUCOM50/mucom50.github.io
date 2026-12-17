// 🌙 وضع ليلة الامتحان — آخر يومين قبل أي امتحان، «اليوم» بالزون يصير خطة مضغوطة بدل «المهمة الجاية»:
//  • خطوات قليلة بالترتيب، تتأشر ✓ وحدها لما تسويها
//  • أضعف نقاطك · الفخاخ · تذكير النوم (حسب الوقت: اليومين ← الليلة ← صباح الامتحان)
//  امتحان إله خانة (مثل Parasitology العملي): المايكروسكوب الحي، التوأم، البطاقات، التجريبي، ودفتر أغلاطي.
//  باقي الامتحانات: اللي باقي من المادة، أضعف محاضرة بالاستذكار، 10 أسئلة من البنك، دفتر أغلاطي، و«ورقة الليلة».
// كلشي من بيانات التلفون (صفر قراءات). «ورقة الليلة» طلب مساعد واحد، وتقرا بس خلاصات المحاضرات اللي مو محفوظة بالتلفون.
import { $, $$, esc, toast, openSheet, closeSheet } from "./ui.js";
import * as Z from "./zonecore.js";
import * as MB from "./mistakes.js";

const H = 36e5, DAY = 864e5, WIN = 48 * H;
const pl = (n, w) => (window.pl ? window.pl(n, w) : `${n} ${w}`);
const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const LS = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
const lecName = (l) => `${l.number ? `${l.number}. ` : ""}${l.title}`;
const keyOf = (x) => `${x.start || ""}|${x.title}`;
const hh = (h) => { const H0 = Math.floor(h), m = Math.round((h - H0) * 60); return `<bdi dir="ltr">${H0 % 12 || 12}:${String(m).padStart(2, "0")}</bdi> ${H0 < 12 ? "ص" : "م"}`; };
// الامتحانات اللي ما إلها وقت بالجدول (النظري): نحسبها الصبح حتى «الليلة» و«الصباح» يطلعون صح
const atOf = (x) => (x.my ? x.at : x.at + 8 * H);

/* ---------- شنو الامتحان، وبيا مرحلة ---------- */
export function pick(exs, now = Date.now()) {
  return exs.find((e) => !e.x.sem && e.x.endAt >= now && atOf(e.x) - now <= WIN && (e.x.my || !e.x.multi)) || null;
}
function phase(x, now = Date.now()) {
  const at = atOf(x), d0 = new Date(at); d0.setHours(0, 0, 0, 0);
  if (now >= at) return "now";
  if (at - now <= 4 * H) return "morn";
  if (now >= d0.getTime() - 6 * H) return "night"; // من 6 المسا باليوم اللي قبله
  return "days";
}
const leftTxt = (x, now = Date.now()) => {
  const h = (atOf(x) - now) / H;
  if (!x.my) { const d = Math.round((new Date(atOf(x)).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / DAY); return d <= 0 ? "اليوم" : d === 1 ? "باچر" : `بعد ${pl(d, "يوم")}`; }
  return h < 1 ? `باقي ${pl(Math.max(1, Math.round(h * 60)), "دقيقة")}` : h < 36 ? `باقي ${pl(Math.round(h), "ساعة")}` : `باقي ${pl(Math.floor(h / 24), "يوم")} و${pl(Math.round(h % 24), "ساعة")}`;
};
const whenTxt = (x) => { const d = x.my ? new Date(x.my.date) : new Date(x.at); return `${DAYS[d.getDay()]} <bdi dir="ltr">${d.getDate()}/${d.getMonth() + 1}</bdi>${x.my ? ` · ${x.my.ts ? esc(x.my.ts) : hh(x.my.s)}` : ""}`; };   // ts = وقت الوجبة من تبليغ الفرع («9:00 تقريباً»، «بعد مختبر المجتمع») — timetable.js

/* ---------- حالة كل امتحان (بالزون: تنحفظ ويا النسخة الاحتياطية) ---------- */
function stOf(x) {
  const z = Z.zone(), k = keyOf(x); z.eve = z.eve || {};
  for (const [kk, v] of Object.entries(z.eve)) if (v && v.t && Date.now() - v.t > 30 * DAY) delete z.eve[kk];
  return (z.eve[k] = z.eve[k] || { t: Date.now() });
}
const mark = (x, f, v = Date.now()) => { stOf(x)[f] = v; Z.save(); };
// مادة الامتحان العملي = المحاضرات العملية (إذا موجودة)
const lecsOf = (e) => { const pr = /practical|lab/i.test(e.x.title) || e.x.lab ? e.lecs.filter((l) => l.kind === "practical") : []; return pr.length ? pr : e.lecs; };
const isHub = (e) => !!e.x.hub;
const groupsOf = (lecs) => [...new Map(lecs.map((l) => { const c = (l.section || "").trim() || "عام"; return [`${l.subject}|${l.kind}|${c}`, { s: l.subject, k: l.kind, c }]; })).values()];

/* ---------- الخطوات ---------- */
async function hubSteps(e, ws, rerender) {
  const [HB, LB] = await Promise.all([import("./examhub.js"), import("./studylab.js")]);
  const K = HB.hubKit; if (!HB.hubActive()) return null;
  const s = K.st(), lab = LB.labSince(K, ws), mc = MB.counts("parasitology"), unk = Object.values(s.fc || {}).filter((v) => v === 0).length;
  const lab$ = (kind) => () => LB.openLab(kind, K, { onExit: rerender });
  return {
    pct: K.pct(),
    steps: [
      { k: "mic", t: "🔬 5 محطات مايكروسكوب", s: "وضع الامتحان: جرس ووقت، والعيّنة مضبوطة مثل القاعة", ok: lab.mic, go: lab$("mic") },
      { k: "twin", t: "👯 التوأم المخادع", s: "السلايدات اللي يتلخبط بيها الكل — الميزة اللي تفرّق", ok: lab.twin, go: lab$("twin") },
      { k: "cards", t: unk ? `🃏 البطاقات اللي ما عرفتها (${unk})` : "🃏 بطاقات أضعف 3 طفيليات", s: "تذكّر الجواب براسك وبعدين اقلب", ok: (s.fcAt || 0) >= ws, go: () => (unk ? K.cardsUnk() : K.cardsFor(LB.weakTop(K, 3).map((w) => w.i))) },
      { k: "mock", t: "🎯 امتحان تجريبي كامل", s: "10 محطات — محطات الـ Microscope بالمايكروسكوب الحي", ok: (s.mock || []).some((m) => m.t >= ws), go: () => K.open("train", "mock") },
      mc.all ? { k: "mist", t: `📕 دفتر أغلاطي${mc.due ? ` (${mc.due})` : ""}`, s: mc.due ? "اللي غلطت بيه — راجعه هسه حتى ما يرجع بالامتحان" : "ماكو شي مستحق — اللي غلطت بيه راجعته", ok: !mc.due, go: () => MB.open({ sk: "parasitology" }) } : null
    ].filter(Boolean),
    weak: LB.weakTop(K, 3).map((w) => ({ t: K.P(w.i).n, seen: w.seen, s: w.seen ? `${Math.round((1 - w.w) * 100)}%` : "ما تدرّبت", go: () => import("./studymode.js").then((m) => m.openStudy(w.i)) })),
    traps: LB.hubTraps()
  };
}
function genSteps(e, ws, ctx, st, qn) {
  const D = Z.zone(), lecs = lecsOf(e), done = ctx.done, sk = e.d.c.k;
  const left = lecs.filter((l) => !done.has(l.id)), rec = (id) => D.rec[id] || {};
  const weak = lecs.filter((l) => done.has(l.id)).sort((a, b) => (rec(a.id).p ?? -1) - (rec(b.id).p ?? -1))[0];
  const mc = MB.counts(sk);
  const groups = groupsOf(lecs);
  const steps = [
    left.length ? { k: "left", t: `📖 خلّص اللي باقي (${left.length})`, s: lecName(left[0]), ok: false, go: () => ctx.open({ subject: sk, lec: left[0].id }) }
      : { k: "left", t: "📖 خلصت كل مادة الامتحان", s: lecs.length ? `${pl(lecs.length, "محاضرة")} 👏` : "مادة الامتحان بعدها ما تحددت", ok: true, go: () => ctx.open({ subject: sk }) },
    weak ? { k: "weak", t: "🧠 استذكر أضعف محاضرة", s: `${lecName(weak)}${rec(weak.id).p != null ? ` · تذكّرت ${Math.round(rec(weak.id).p * 100)}%` : " · ما استذكرتها بعد"}`, ok: (rec(weak.id).at || 0) >= ws, go: () => { Z.zone().recall = true; Z.save(); ctx.open({ subject: sk, lec: weak.id }); } } : null,
    qn ? { k: "quiz", t: `⚡ ${Math.min(10, qn)} أسئلة من مادة الامتحان`, s: "من بنك الأسئلة — تشوف الجواب بعد كل سؤال", ok: (st.quiz || 0) >= ws, go: () => import("./qbank.js").then((m) => m.quickFor(groups, `⚡ ${e.x.title}`, 10, () => mark(e.x, "quiz"))) } : null,
    mc.all ? { k: "mist", t: `📕 دفتر أغلاطي${mc.due ? ` (${mc.due})` : ""}`, s: mc.due ? "اللي غلطت بيه بهالمادة — راجعه هسه" : "ماكو شي مستحق بهالمادة", ok: !mc.due, go: () => MB.open({ sk }) } : null,
    lecs.length ? { k: "sheet", t: "🌙 ورقة الليلة", s: st.sheet ? `جاهزة — ${pl(st.sheet.hy.length, "نقطة")} + فخاخ + أسئلة` : "المساعد يجمع مادة الامتحان بورقة وحدة (طلب واحد)", ok: !!st.sheet, go: () => sheetOpen(e, lecs) } : null
  ].filter(Boolean);
  // أهم النقاط والفخاخ: من ورقة الليلة، وإلا من خطة المادة، وإلا من الخلاصات المحفوظة بالتلفون
  const ids = new Set(lecs.map((l) => l.id)), P = (D.plans || {})[sk];
  const focus = P ? (P.order || []).filter((o) => ids.has(o.id)).flatMap((o) => o.focus || []) : [];
  const dgTraps = [];
  for (const l of lecs) { const c = LS("mucom50.dg." + l.id) || LS("mucom50.mdg." + l.id), t = c && ((c.d && c.d.text) || c.text); if (!t) continue; String(t).split("\n").forEach((ln) => { const m = ln.match(/^\s*>?\s*(?:⚠️\s*)?(?:\*\*)?(?:Trap|فخ)[^:：]*[:：]\s*(.+)/i); if (m) dgTraps.push(m[1].replace(/\*\*/g, "").trim()); }); }
  return {
    pct: e.r && e.r.pct, steps,
    weak: (st.sheet ? st.sheet.hy : focus).slice(0, 6).map((t) => ({ t, ltr: true })),
    traps: [...new Set([...(st.sheet ? st.sheet.traps : []), ...((P && P.traps) || []), ...dgTraps])].slice(0, 6)
  };
}

/* ---------- الرسم ---------- */
const SLEEP = {
  days: "🗓️ عندك يومين: سوّي الخطوات بالترتيب، وخلّي آخر ليلة خفيفة.",
  night: "🛌 الليلة خفيفة: آخر 30–45 دقيقة على أغلاطك والفخاخ، وبعدين نام 7 ساعات على الأقل — النوم يثبّت اللي حفظته أكثر من السهر.",
  late: "🌙 هسه وقت النوم. اللي درسته يثبت وانت نايم — باچر الصبح 10 دقايق على الفخاخ بس.",
  morn: "☀️ لا تبدي شي جديد هسه: اقرا الفخاخ بس، اشرب مي، واطلع بوقتك."
};
export async function render(el, ctx) {
  const e = ctx.e, x = e.x; if (!el) return;
  const st = stOf(x), ws = Math.max(atOf(x) - WIN, 0);
  await MB.importOld().catch(() => {}); // أغلاط التقدّم القديم تدخل الدفتر قبل ما نحسب الخطوات
  let lastSig = "", qn = null;
  const draw = async () => {
    if (!el.isConnected) return off();
    const now = Date.now(), ph = phase(x, now);
    if (x.endAt < now) { el.innerHTML = ""; return off(); }
    if (st.off) {
      el.innerHTML = `<button class="zev-chip" id="zev-on">🌙 <span>وضع ليلة الامتحان</span><b dir="ltr">${esc(x.title)}</b><em>${leftTxt(x, now)}</em></button>`;
      $("#zev-on", el).onclick = () => { st.off = 0; Z.save(); ctx.onMode && ctx.onMode(true); lastSig = ""; draw(); };
      return;
    }
    // 🧫 امتحان مادته بيها محاكي محطات (محادثة المنصة — spot.js): خطوات خانة العملي بدل الخطوات العامة
    const data = isHub(e) ? await hubSteps(e, ws, () => draw()).catch((err) => (console.warn(err), null)) : await import("./spot.js").then((m) => m.eveSteps(x, ws)).catch(() => null);
    if (!data && qn == null) qn = await import("./qbank.js").then((m) => m.countFor(groupsOf(lecsOf(e)))).catch(() => 0);
    const M = data || genSteps(e, ws, ctx, st, qn);
    if (!el.isConnected) return off();
    const nx = M.steps.find((s) => !s.ok), nOk = M.steps.filter((s) => s.ok).length;
    const sig = JSON.stringify([ph, st.off, M.steps.map((s) => [s.t, s.s, s.ok]), M.weak.map((w) => w.t + (w.s || "")), M.traps.length, Math.floor(now / 6e4)]);
    if (sig === lastSig) return; lastSig = sig;
    const late = ph === "night" && (new Date(now).getHours() >= 23 || new Date(now).getHours() < 5);
    // (حسن 17/12: «قلل الازرار»): الظاهر الخطوة الجاية بس + نقاط التقدّم، والخطوات والنقاط والفخاخ جوّا «الخطة كاملة»
    const weakH = () => M.weak.length ? `<div class="zev-b"><h4>🎯 ${!isHub(e) ? "أهم النقاط" : M.weak.some((w) => w.seen) ? "أضعف طفيلياتك" : "ما تدرّبت عليهن بعد — ابدي بيهن"}</h4>${isHub(e) ? `<div class="zev-wk">${M.weak.map((w, i) => `<button data-wk="${i}"><b dir="ltr"><i>${esc(w.t)}</i></b><small>${esc(w.s)}</small></button>`).join("")}</div>` : `<ul class="zev-l">${M.weak.map((w) => `<li dir="auto">${esc(w.t)}</li>`).join("")}</ul>`}</div>` : "";
    const trapsH = (open) => M.traps.length ? `<details class="zev-b zev-tr" ${open ? "open" : ""}><summary><h4>🪤 الفخاخ <small>${M.traps.length}</small></h4></summary><ul class="zev-l">${M.traps.map((t) => `<li dir="auto">${esc(t)}</li>`).join("")}</ul></details>` : "";
    el.innerHTML = `<section class="zev ${ph}">
      <div class="zev-h">
        <div class="zev-ht"><p class="zx-mk">🌙 <span>وضع ليلة الامتحان</span><em>${ph === "now" ? "🔴 هسه" : leftTxt(x, now)}</em></p>
          <h2 dir="ltr">${esc(x.title)}</h2><p class="zev-w">${whenTxt(x)}${x.my && x.my.moved ? " · موعد معدّل" : ""}</p></div>
        ${M.pct != null ? `<div class="zx-rg" style="--p:${M.pct}" title="جاهزيتك"><b>${M.pct}<small>%</small></b></div>` : ""}
      </div>
      ${ph === "now" ? `<p class="zev-now">🔴 امتحانك هسه — بالتوفيق 🤍</p>` : `
      ${nx ? `<button class="zx-go zev-go" id="zev-go">▶ <span>${esc(nx.t.replace(/^\S+\s/, ""))}</span><small>الخطوة ${M.steps.indexOf(nx) + 1} من ${M.steps.length}</small></button>` : `<p class="zev-done">✓ خلصت كل الخطوات (${nOk}/${M.steps.length}) — هسه راجع الفخاخ ونام زين</p>`}
      <div class="zev-dots" aria-hidden="true">${M.steps.map((s) => `<i class="${s.ok ? "ok" : s === nx ? "cur" : ""}"></i>`).join("")}</div>`}
      ${ph === "morn" ? trapsH(true) : ""}
      ${ph === "now" ? "" : `<p class="zev-sl ${late ? "late" : ""}">${late ? SLEEP.late : SLEEP[ph]}</p>`}
      <button class="zx-lnk zev-all" id="zev-all"><span>الخطة كاملة${M.weak.length || M.traps.length ? " · النقاط والفخاخ" : ""} ←</span></button>
    </section>`;
    const go = $("#zev-go", el); if (go) go.onclick = () => nx.go();
    $("#zev-all", el).onclick = () => {
      const b = openSheet(`<div class="zc zev-pl"><div class="zc-h"><p class="zx-mk">🌙 <span>خطة الليلة</span><em dir="ltr">${esc(x.title)}</em></p><h2>${ph === "now" ? "بالتوفيق 🤍" : `خلصت ${nOk} من ${M.steps.length} خطوات`}</h2></div>
        ${ph === "now" ? "" : `<ol class="zev-st">${M.steps.map((s) => `<li class="${s.ok ? "ok" : s === nx ? "cur" : ""}"><button data-st="${s.k}"><i>${s.ok ? "✓" : M.steps.indexOf(s) + 1}</i><span><b>${esc(s.t)}</b><small dir="auto">${esc(s.s)}</small></span><em>←</em></button></li>`).join("")}</ol>`}
        ${weakH()}${trapsH(true)}
        <button class="zx-alt zev-off" id="zev-off">رجّع «اليوم» العادي</button></div>`, "full");
      $$("[data-st]", b).forEach((y) => (y.onclick = () => { const s = M.steps.find((z) => z.k === y.dataset.st); closeSheet(); if (s) setTimeout(() => s.go(), 220); }));
      $$("[data-wk]", b).forEach((y) => (y.onclick = () => { const w = M.weak[+y.dataset.wk]; closeSheet(); if (w && w.go) setTimeout(() => w.go(), 220); }));
      $("#zev-off", b).onclick = () => { closeSheet(); st.off = 1; Z.save(); ctx.onMode && ctx.onMode(false); lastSig = ""; draw(); };
    };
  };
  // الخطوات تتحدث وحدها لما ترجع من أي أداة (ورقة، مختبر، وضع دراسة) أو يتغيّر الدفتر
  let tm = 0; const soon = () => { clearTimeout(tm); tm = setTimeout(draw, 350); };
  const evs = ["navchange", "popstate", "mucom:mist", "focus"];
  const vis = () => { if (!document.hidden) soon(); };
  const off = () => { evs.forEach((n) => removeEventListener(n, soon)); document.removeEventListener("visibilitychange", vis); clearInterval(iv); };
  evs.forEach((n) => addEventListener(n, soon)); document.addEventListener("visibilitychange", vis);
  const iv = setInterval(soon, 60000);
  await draw();
}
export const isOff = (e) => !!stOf(e.x).off;

/* ---------- 🌙 ورقة الليلة (المساعد) ---------- */
async function makeSheet(e, lecs) {
  const ai = await import("./ai.js");
  if (!(await ai.aiReady())) throw new Error("off");
  const LA = await import("./lecai.js"), parts = [];
  for (const l of lecs.slice(0, 14)) { const g = await LA.getDigest(l).catch(() => null); if (g && g.text) parts.push(`## ${lecName(l)}\n${String(g.text).slice(0, 2400)}`); }
  if (!parts.length) throw new Error("nodg");
  ai.useQuota();
  const prompt = `You are preparing a ONE-PAGE night-before-exam sheet for 3rd-year medical students (Mustansiriyah College of Medicine, Iraq).
Exam: ${e.x.title}.
Use ONLY the lecture material below — do not add facts that are not in it.
Reply JSON only:
{"hy":["10-14 highest-yield facts from the material, one short line each, English"],
 "traps":["4-6 classic exam traps or confusions from the material, Iraqi Arabic with English medical terms, one line each"],
 "qs":[{"q":"short exam-style question, English","a":"short answer, English"}]}
Give exactly 6 qs.

MATERIAL:
${parts.join("\n\n").slice(0, 32000)}`;
  const out = await ai.geminiRaw([{ role: "user", parts: [{ text: prompt }] }], "Reply with valid JSON only.", { json: true, max: 2600 });
  const j = JSON.parse(String(out).replace(/^```json|```$/g, "").trim());
  const S = { at: Date.now(), n: parts.length, hy: (j.hy || []).map(String).filter(Boolean).slice(0, 14), traps: (j.traps || []).map(String).filter(Boolean).slice(0, 6), qs: (j.qs || []).filter((q) => q && q.q && q.a).map((q) => ({ q: String(q.q), a: String(q.a) })).slice(0, 8) };
  if (!S.hy.length) throw new Error("empty");
  return S;
}
async function sheetOpen(e, lecs, fresh = false) {
  const st = stOf(e.x);
  const b = openSheet(`<div class="form zev-sh" id="zev-sh" data-ai><p class="zx-mk">🌙 <span>ورقة الليلة</span><em dir="ltr">${esc(e.x.title)}</em></p><div id="zev-sb"></div></div>`, "full");
  const box = $("#zev-sb", b);
  if (!st.sheet || fresh) {
    box.innerHTML = `<div class="zev-wait"><i class="spin-d"></i><p>المساعد يقرا خلاصات ${pl(Math.min(lecs.length, 14), "محاضرة")} ويجمعها بورقة وحدة…</p></div>`;
    try { st.sheet = await makeSheet(e, lecs); Z.save(); }
    catch (err) {
      const m = err && err.message;
      box.innerHTML = `<p class="zev-err">${m === "off" ? "المساعد الذكي مو مفعّل هسه." : m === "daily" ? "خلصت طاقة المساعد لليوم ⚡ — ترجع باچر." : m === "nodg" ? "محاضرات هالامتحان بعدها ما إلها خلاصة — افتحها بالزون وخلي المساعد يقرا الملف أول." : "ما ضبطت الورقة هسه — جرّب بعد شوية."}</p>`;
      return;
    }
  }
  const S = st.sheet;
  box.innerHTML = `<h3>🎯 أهم النقاط</h3><ol class="zev-l">${S.hy.map((t) => `<li dir="ltr">${esc(t)}</li>`).join("")}</ol>
    ${S.traps.length ? `<h3>🪤 الفخاخ</h3><ul class="zev-l">${S.traps.map((t) => `<li dir="auto">${esc(t)}</li>`).join("")}</ul>` : ""}
    ${S.qs.length ? `<h3>⚡ اختبر نفسك <small>جاوب براسك وبعدين افتح</small></h3><div class="zev-qs">${S.qs.map((q, i) => `<details><summary dir="ltr">${esc(q.q)}</summary><p dir="ltr">${esc(q.a)}</p><div class="zev-qg"><button data-q="${i}" data-v="1">✓ عرفته</button><button data-q="${i}" data-v="0">✗ ما عرفته — للدفتر</button></div></details>`).join("")}</div>` : ""}
    <p class="zx-note">من خلاصات ${pl(S.n, "محاضرة")} · المساعد ممكن يغلط — المرجع الملزمة.</p>
    <button class="btn" id="zev-re">🔄 ورقة جديدة (طلب ثاني)</button>`;
  $$("[data-q]", box).forEach((y) => (y.onclick = () => {
    const q = S.qs[+y.dataset.q], id = "eve:" + MB.hid(q.q);
    if (y.dataset.v === "1") MB.right(id); else { MB.add({ id, src: "eve", sk: e.d.c.k, tag: e.x.title, q: q.q, a: q.a }); toast("انضافت لدفتر أغلاطي 📕"); }
    $$(`[data-q="${y.dataset.q}"]`, box).forEach((z) => (z.disabled = true)); y.classList.add("on");
  }));
  $("#zev-re", box).onclick = () => { if (confirm("ورقة جديدة تاخذ طلب ثاني من طاقة المساعد — نكمل؟")) sheetOpen(e, lecs, true); };
}
