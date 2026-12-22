// تبويب «دراستي»: لوحة الطالب الشخصية
// بطاقة الطالب + العد التنازلي + يحتاج انتباهك + تقدّمي + المحفوظات + ملاحظاتي + المواعيد + معلومات تخصّك + الاستبيانات
import { GROUPS, TARGETS, EVENT_TYPES, NOW, ts, ROLES } from "./data.js";
import { S, vcached, vcGet, vcSet, vcDrop, pv, myList, noteSet, noteDel, newNoteId, isStaff, targetsMe, audienceOf, audit, getUsers, getSubjects, getLecturesIn, getDone, currentStage, visibleAnn, isExpired, isGone, goneAt } from "./state.js";
import { $, $$, esc, toast, openSheet, closeSheet, confirmClick, fmtDay, fmtDateTime, fmtDate, targetLabel, toLocalInput, icon, downloadCSV, today, ago, hold, unhold } from "./ui.js";
import { setSubject, openLectureById } from "./lectures.js";
import { renderToday, examsFor, fmtExamWhen } from "./timetable.js";
import { openExamScope, scopeStatus } from "./examscope.js";
import { renderAbsence, absenceAlerts } from "./absence.js";
import { renderGrades, gradeAlerts, activeSets, myRow } from "./grades.js";

const DAY = 864e5;
const go = (tab) => { const t = document.querySelector(`[data-tab="${tab}"]`); if (t) t.click(); else if (window.__goTab) window.__goTab(tab); };
const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
let ticker = null;

// «دراستي» — صفحة وحدة مباشرة: شنو عندي اليوم ← أقرب امتحان ← موادي ← كلشي يخصّني (كل وحدة تنفتح ورقة)
// بدون تبويبات فرعية ولا أقسام تنطوي — كلشي قدامك بنظرة وحدة
const TILES = [
  { k: "exams", ic: "📝", t: "الامتحانات", h: "مواعيد الفصليات ومادة كل امتحان" },
  { k: "grades", ic: "📊", t: "درجاتي", h: "النتائج المنشورة إلك" },
  { k: "absence", ic: "✍️", t: "غياباتي", h: "تسجيلك الشخصي ويا حدود الإنذار" },
  { k: "events", ic: "📅", t: "المواعيد", h: "مواعيد التسليم والفعاليات والعطل" },
  { k: "cards", ic: "📌", t: "معلوماتي", h: "قاعتك، سمنارك… كل واحد يشوف معلوماته بس" },
  { k: "notes", ic: "🗒", t: "ملاحظاتي", h: "محد يشوفها غيرك — تنحفظ بتلفونك" },
  { k: "saved", ic: "★", t: "محفوظاتي", h: "المحاضرات اللي حفظتها (☆)" },
  { k: "polls", ic: "🗳", t: "الاستبيانات", h: "" },
  { k: "tickets", ic: "📨", t: "طلباتي", h: "" }
];
let lastV = null;
const greet = () => { const h = new Date().getHours(); return h < 5 ? "سهرانين؟" : h < 12 ? "صباح الخير" : h < 17 ? "مساء الخير" : "مساء النور"; };
const firstName = (p) => String(p.officialName || p.name || "").trim().split(/\s+/)[0] || "";
// فتح جزء من «دراستي» من أي مكان بالمنصة (مثلاً «غياباتي» من بطاقة مادة)
export function openSec(k) { openTile(k === "progress" ? "exams" : k === "tt" ? "events" : k); }

export async function renderInfo(v) {
  lastV = v;
  const p = S.profile || {};
  v.innerHTML = `<section class="info dd">
    <header class="dd-hi"><div><small>${greet()}</small><h1 dir="auto">${esc(firstName(p))} <span>👋</span></h1></div>
      <button class="dd-id" id="dd-id" aria-label="بطاقتي"><b dir="ltr">${esc(p.code || "—")}</b><small dir="ltr">${esc(p.subgroup || "")}</small></button></header>
    <div class="dd-attn" id="attn" hidden></div>
    <div id="tt-today"><div class="skel"></div></div>
    <div id="count"></div>
    <h2 class="dd-h">موادي <small>اضغط على أي مادة — محاضراتها، امتحاناتها، درجاتك وغياباتك</small></h2>
    <div id="subs"><div class="ms-grid">${"<div class=\"ms sk\"></div>".repeat(4)}</div></div>
    <h2 class="dd-h">كلشي يخصّك</h2>
    <div class="dd-tiles">${TILES.map((t) => `<button class="dd-t" data-t="${t.k}"><i>${t.ic}</i><b>${t.t}</b><small id="tb-${t.k}"></small></button>`).join("")}</div>
    <p class="dd-safe" id="dd-safe"></p>
  </section>`;
  for (const [s, k] of [["#attn", "attn"], ["#tt-today", "today"], ["#count", "count"], ["#subs", "subs"]]) hold($(s, v), k);   // 📐 بلا نط (ui.js)
  $("#dd-id", v).onclick = () => { const b = openSheet(`<div class="dd-sheet"><h2>بطاقتي</h2>${idCard()}<p class="muted small">الكود يجيك من الممثلية بعد مطابقة اسمك بالقائمة الرسمية.</p></div>`); };
  $$("[data-t]", v).forEach((b) => (b.onclick = () => openTile(b.dataset.t)));
  import("./mysubjects.js").then((m) => m.renderSubjects($("#subs", v))).catch((e) => console.error(e)).then(() => unhold($("#subs", v), "subs"));
  Promise.resolve(renderToday($("#tt-today", v))).catch((e) => console.error(e)).then(() => unhold($("#tt-today", v), "today"));
  loadEvents(); // تحسب «أقرب امتحان/موعد» فوك
  safeLine(v);
  // 🔔 يحتاج انتباهك: سطر واحد من أزرار صغيرة — وإذا ماكو شي، ما يطلع
  const att = { ack: 0, polls: 0, replies: [], abs: [], grades: [] };
  const badge = (k, n) => { const e = $("#tb-" + k, v); if (e) { e.textContent = n ? n : ""; e.classList.toggle("on", !!n); } };
  const drawAttn = () => {
    const el = $("#attn", v); if (!el) return;
    const pills = [];
    if (att.ack) pills.push(`<button data-go="ack">✋ ${att.ack} تبليغ يحتاج تأكيدك</button>`);
    if (att.grades.length) pills.push(`<button data-go="grades">📊 ${att.grades.length === 1 ? "نتيجة جديدة" : att.grades.length + " نتائج جديدة"}</button>`);
    const ab = att.abs.filter((x) => x.st.lvl > 0); if (ab.length) pills.push(`<button data-go="absence" class="bad">⚠️ ${ab.length === 1 ? esc(ab[0].s.name) + ": " + ab[0].n + " غياب" : ab.length + " مواد عليها إنذار"}</button>`);
    if (att.replies.length) pills.push(`<button data-go="tickets">💬 ${att.replies.length === 1 ? "رد جديد على طلبك" : att.replies.length + " ردود جديدة"}</button>`);
    if (att.polls) pills.push(`<button data-go="polls">🗳 ${att.polls === 1 ? "استبيان ينتظرك" : att.polls + " استبيانات تنتظرك"}</button>`);
    el.hidden = !pills.length && !el.style.minHeight; el.innerHTML = pills.join("");
    $$("[data-go]", el).forEach((x) => (x.onclick = () => { const g = x.dataset.go; if (g === "ack") { S.cat = "ack"; go("feed"); } else if (g === "tickets") { seenReplies(att.replies); go("tickets"); } else openTile(g); }));
    badge("grades", att.grades.length); badge("absence", ab.length); badge("tickets", att.replies.length); badge("polls", att.polls);
  };
  att.ack = S.anns.filter((a) => visibleAnn(a) && !isExpired(a) && a.requireAck && !(S.reads.get(a.id) || {}).ack).length;
  drawAttn();
  const wait = [loadReplies().then((r) => { att.replies = r || []; drawAttn(); try { localStorage.setItem("mucom50.newReplies", String(att.replies.length)); } catch {} }),
    pollsPending().then((n) => { att.polls = n || 0; drawAttn(); }),
    Promise.all([gradeAlerts().catch(() => []), absenceAlerts().catch(() => [])]).then(([g, a]) => { att.grades = g || []; att.abs = a || []; drawAttn(); })];
  Promise.allSettled(wait).then(() => { const el = $("#attn", v); if (!el) return; el.hidden = !el.innerHTML.trim(); unhold(el, "attn"); });
  // عدّادات صغيرة على المربعات (من التلفون — بدون سيرفر)
  Promise.all([myList("notes").catch(() => []), myList("saved").catch(() => [])]).then(([n, s]) => { const a = $("#tb-notes", v), b = $("#tb-saved", v); if (a && n.length) a.textContent = n.length; if (b && s.length) b.textContent = s.length; });
}
function seenReplies(list) { try { const seen = JSON.parse(LS("mucom50.seenReplies") || "{}"); (list || []).forEach((t) => (seen[t.id] = Date.now())); LS("mucom50.seenReplies", JSON.stringify(seen)); } catch {} }
// 🔐 سطر الطمأنة: كل شي محفوظ بالتلفون + متى آخر نسخة احتياطية
async function safeLine(v) {
  const el = $("#dd-safe", v); if (!el || !S.user || S.guest) { if (el) el.innerHTML = S.guest ? "🔐 تقدّمك محفوظ بهالتلفون" : ""; return; }
  const VA = await import("./vault.js"); await VA.ready(S).catch(() => {});
  const st = VA.status(S.user.uid); if (!st) return;
  const when = st.at ? ago(st.at) : "";
  el.innerHTML = `🔐 ملاحظاتك ومحفوظاتك وتقدّمك محفوظة <b>بتلفونك</b> تلقائياً${when ? ` · آخر نسخة احتياطية ${when}` : " · أول نسخة احتياطية تنعمل اليوم"} <button class="lnk" id="dd-bk">انسخ هسه</button>`;
  $("#dd-bk", el).onclick = async (e) => { e.target.disabled = true; e.target.textContent = "…"; const ok = await VA.backup(S, true); toast(ok ? "✓ انعملت نسخة احتياطية" : "ما تغيّر شي من آخر نسخة"); safeLine(v); };
}
// كل مربع يفتح ورقة بمحتواه (نفس الأقسام السابقة، بس ما تطوّل الصفحة)
function openTile(k) {
  if (k === "tickets") return go("tickets");
  const t = TILES.find((x) => x.k === k); if (!t) return;
  const extra = k === "notes" ? `<button class="btn sm" id="add-note">${icon.plus.replace(/24/g, "16")} ملاحظة جديدة</button>`
    : k === "events" && isStaff() ? `<button class="btn sm" id="add-ev">${icon.plus.replace(/24/g, "16")} موعد</button>`
    : k === "polls" && isStaff() ? `<button class="btn sm" id="add-poll">${icon.plus.replace(/24/g, "16")} استبيان</button>` : "";
  const b = openSheet(`<div class="dd-sheet"><h2>${t.ic} ${t.t}</h2>${t.h ? `<p class="sec-hint">${t.h}</p>` : ""}${extra ? `<div class="dd-add">${extra}</div>` : ""}
    <div id="${k}"><div class="skel sm"></div></div>
    ${k === "exams" ? `<div class="fo-cal"><span>📅 أضف للتقويم مالتك:</span><button class="btn sm" id="ics-ex">الامتحانات</button><button class="btn sm" id="ics-tt">محاضراتي</button></div>` : ""}</div>`, "full");
  const el = $("#" + k, b);
  const run = { exams: loadExamsList, grades: () => renderGrades(el), absence: () => renderAbsence(el), events: loadEvents, cards: loadCards, notes: loadNotes, saved: loadSaved, polls: loadPolls }[k];
  Promise.resolve(run && run()).then(() => { if (el && !el.innerHTML.trim()) el.innerHTML = `<p class="muted small pad">ماكو شي هنا هسه.</p>`; }).catch((e) => console.error(e));
  $$("#ics-ex, #ics-tt", b).forEach((x) => (x.onclick = () => import("./focus.js").then((m) => m.exportICS(x.id === "ics-ex" ? "exams" : "classes"))));
  const an = $("#add-note", b); if (an) an.onclick = () => openNote();
  const ae = $("#add-ev", b); if (ae) ae.onclick = () => openEvent();
  const ap = $("#add-poll", b); if (ap) ap.onclick = () => openPollEditor();
}

/* ---------- بطاقة الطالب ---------- */
function idCard() {
  const p = S.profile || {};
  return `<div class="idc">
    <img src="icons/logo-160.webp" alt="" width="56" height="56">
    <div class="idc-main"><small>MUCOM 50 · ${esc(p.subgroup || "")}</small><strong dir="auto">${esc(p.officialName || p.name || "")}</strong>
      <span>${ROLES[p.role] || ""}${p.role === "leader" && p.leaderOf ? " — " + esc(p.leaderOf) : ""}</span></div>
    <div class="idc-code"><small>الكود</small><b dir="ltr">${esc(p.code || "—")}</b></div>
  </div>`;
}

/* ---------- العد التنازلي لأقرب موعد (الامتحان أولاً) ---------- */
async function drawCountdown(list) {
  const el = $("#count"); if (!el) return;
  clearInterval(ticker);
  const now = Date.now();
  // نجمع امتحانات الجدول الفصلي ويا مواعيد الكادر، وناخذ أقرب امتحان ما خلص
  const ex = (await examsFor().catch(() => [])).filter((x) => x.endAt >= now)
    .map((x) => ({ x, title: x.title, type: "exam", at: x.at, endAt: x.endAt, when: fmtExamWhen(x), hasTime: !!x.my }));
  const evs = list.filter((e) => !isGone(e.date)) // ⏰ اليوم الدراسي يخلص 2 الظهر
    .map((e) => ({ title: e.title, type: e.type, at: new Date(e.date).setHours(0, 0, 0, 0), endAt: goneAt(e.date), when: fmtDay(e.date) + (e.note ? " · " + e.note : ""), hasTime: false }));
  const all = [...ex, ...evs].sort((a, b) => a.at - b.at);
  const ev = all.find((e) => e.type === "exam") || all[0];
  if (!ev) { el.innerHTML = ""; unhold(el, "count"); return; }
  let leftTxt = "";
  if (ev.x) scopeStatus(ev.x).then((st) => { if (st) { leftTxt = st.left ? ` · باقيلك ${pl(st.left, "محاضرة")}` : " · خلصتها ✓"; const el2 = $("#cd-left"); if (el2) el2.textContent = leftTxt; } }).catch(() => {});
  const paint = () => {
    const box = $("#count"); if (!box) return clearInterval(ticker);
    const t = Date.now(), ms = Math.max(0, ev.at - t), live = t >= ev.at && t <= ev.endAt;
    const d = Math.floor(ms / DAY), h = Math.floor((ms % DAY) / 36e5), m = Math.floor((ms % 36e5) / 6e4);
    box.innerHTML = `<div class="cd ${ev.type}">
      <div class="cd-what"><small>أقرب ${EVENT_TYPES[ev.type] || "موعد"}</small><strong dir="auto">${esc(ev.title)}</strong><span>${esc(ev.when)}</span></div>
      ${live ? `<div class="cd-today">${ev.hasTime ? "هسه! بالتوفيق 🤍" : "اليوم / هالأسبوع — بالتوفيق 🤍"}</div>`
        : ev.hasTime ? `<div class="cd-num"><div><b>${d}</b><small>يوم</small></div><div><b>${h}</b><small>ساعة</small></div><div><b>${m}</b><small>دقيقة</small></div></div>`
        : `<div class="cd-num one"><div><b>${Math.ceil((ev.at - t) / DAY)}</b><small>${Math.ceil((ev.at - t) / DAY) === 1 ? "يوم (باجر)" : "يوم"}</small></div></div>`}
      ${ev.x ? `<div class="cd-acts"><button class="btn cd-scope" id="cd-scope">📚 مادة الامتحان<span id="cd-left"></span></button><button class="btn primary cd-zone" id="cd-zone">⚡ ادرس لها</button></div>` : ""}
    </div>`;
    const cs = $("#cd-scope", box); if (cs) { cs.onclick = () => openExamScope(ev.x, fmtExamWhen); if (leftTxt) $("#cd-left", box).textContent = leftTxt; }
    const cz = $("#cd-zone", box); if (cz) cz.onclick = () => (window.__enterZone ? window.__enterZone(cz) : go("study"));
  };
  paint(); unhold(el, "count"); ticker = setInterval(paint, 30000);
}

/* ---------- الامتحانات الفصلية ---------- */
async function loadExamsList() {
  const el = $("#exams"); if (!el) return;
  const L = await examsFor().catch(() => []);
  if (!L.length) { el.innerHTML = ""; return; }
  const now = Date.now();
  const nextI = L.findIndex((x) => x.endAt >= now);
  el.innerHTML = `<ol class="ex-list">${L.map((x, i) => {
    const st = x.endAt < now ? "done" : now >= x.at ? "live" : i === nextI ? "next" : "";
    return `<li class="ex ${st}" data-ex="${i}"><span class="ex-w">W${x.week}</span>
      <div><strong dir="ltr">${esc(x.title)}</strong><small>${esc(fmtExamWhen(x))}</small></div>
      <em>${st === "done" ? "خلص ✓" : st === "live" ? "هسه" : st === "next" ? "الجاي" : ""}</em></li>`;
  }).join("")}</ol><p class="muted small">الجدول موحّد لـ A وB. امتحانات الأسبوع الكامل تصير بوقت مختبرك، والمنصة حسبتلك يومك وساعتك. اضغط على أي امتحان حتى تشوف مادته.</p>`;
  $$("[data-ex]", el).forEach((li) => (li.onclick = () => openExamScope(L[+li.dataset.ex], fmtExamWhen)));
  // شكد باقي من مادة الامتحان الجاي
  const nx = L[nextI]; if (nx) scopeStatus(nx).then((st) => { const li = el.querySelector(`[data-ex="${nextI}"] small`); if (st && li) li.insertAdjacentHTML("beforeend", ` · <b class="ex-left">${st.left ? `باقيلك ${pl(st.left, "محاضرة")}` : "خلصت المادة ✓"}</b>`); }).catch(() => {});
}

/* ---------- الردود الجديدة على طلباتي ---------- */
async function loadReplies() {
  try {
    const seen = JSON.parse(LS("mucom50.seenReplies") || "{}");
    const mine = await vcached("tk." + S.user.uid, 0, 10 * 6e4, () => S.api.query("tickets", { where: [["uid", "==", S.user.uid]] }));
    return mine.filter((t) => t.reply && t.repliedAt && (!seen[t.id] || seen[t.id] < t.repliedAt)).slice(0, 3);
  } catch { return []; }
}

/* ---------- تقدّمي بالمواد + سلسلة الأيام ---------- */
async function loadProgress() {
  const el = $("#progress"); if (!el) return;
  try {
    const subs = (await getSubjects()).filter((x) => x.stage === currentStage());
    if (!subs.length) { el.innerHTML = `<p class="muted small pad">ماكو مواد منشورة بعد.</p>`; return; }
    const ids = subs.map((x) => x.id), lecs = [];
    lecs.push(...(await getLecturesIn(ids)));
    const doneDocs = Object.entries((await getDone()).m).map(([id, at]) => ({ id, at }));
    const done = new Set(doneDocs.map((d) => d.id));
    const vis = lecs.filter((l) => isStaff() || targetsMe(l.target));
    const total = vis.length, fin = vis.filter((l) => done.has(l.id)).length;
    el.innerHTML = `${total ? `<div class="ring-row"><div class="ring" style="--p:${Math.round((fin / total) * 100)}"><b>${Math.round((fin / total) * 100)}%</b></div>
        <div><strong>خلصت ${fin} من ${pl(total, "محاضرة")}</strong><small class="muted">${fin === total ? "خلصت الكل! 👏" : `باقي ${total - fin}`}</small></div></div>` : ""}
      <div class="sprog">${subs.map((s) => {
        const L = vis.filter((l) => l.subject === s.id), d = L.filter((l) => done.has(l.id)).length, pc = L.length ? Math.round((d / L.length) * 100) : 0;
        return `<button class="sp" data-sub="${esc(s.id)}"><span dir="auto">${esc(s.name)}</span><small>${L.length ? `${d}/${L.length}` : "—"}</small><div class="bar"><i style="width:${pc}%"></i></div></button>`;
      }).join("")}</div>`;
    $$("[data-sub]", el).forEach((x) => (x.onclick = () => { setSubject(x.dataset.sub); go("lectures"); }));
    // سلسلة الأيام: كم يوم ورا بعض خلصت بيهن محاضرة
    const days = new Set(doneDocs.map((d) => d.at && new Date(d.at).toDateString()).filter(Boolean));
    let streak = 0; const c = new Date();
    if (!days.has(c.toDateString())) c.setDate(c.getDate() - 1);
    while (days.has(c.toDateString())) { streak++; c.setDate(c.getDate() - 1); }
    const week = doneDocs.filter((d) => d.at && Date.now() - d.at < 7 * DAY).length;
    const st = $("#streak");
    if (st) st.innerHTML = streak >= 2 ? `<span class="chip-fire">🔥 ${streak} أيام ورا بعض</span>` : week ? `<span class="chip-fire soft">هالأسبوع: ${week}</span>` : "";
  } catch (e) { console.error(e); el.innerHTML = `<p class="muted small pad">تعذر تحميل التقدّم</p>`; }
}

/* ---------- المحاضرات المحفوظة ---------- */
async function loadSaved() {
  const el = $("#saved"); if (!el) return;
  try {
    const list = (await myList("saved")).sort((a, b) => (b.at || 0) - (a.at || 0));
    el.innerHTML = list.length ? `<div class="mini-list">${list.map((x) => `<button class="mini" data-lec="${esc(x.id)}"><span>★</span><strong dir="auto">${esc(x.title || "")}</strong><small dir="auto">${esc(x.subject || "")}</small></button>`).join("")}</div>`
      : `<p class="muted small pad">احفظ أي محاضرة (☆) من صفحتها حتى تطلع هنا وترجعلها بسرعة.</p>`;
    $$("[data-lec]", el).forEach((x) => (x.onclick = () => openLectureById(x.dataset.lec)));
  } catch (e) { console.error(e); el.innerHTML = ""; }
}

/* ---------- ملاحظاتي الخاصة ---------- */
async function loadNotes() {
  const el = $("#notes"); if (!el) return;
  try {
    const list = (await myList("notes")).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    el.innerHTML = list.length ? `<div class="notes">${list.map((n) => `<button class="note" data-n="${esc(n.id)}">
        ${n.lecTitle ? `<span class="note-lec" dir="auto">${esc(n.subject ? n.subject + " · " : "")}${esc(n.lecTitle)}</span>` : ""}
        <p dir="auto">${esc(String(n.text || "").slice(0, 180))}${String(n.text || "").length > 180 ? "…" : ""}</p><small>${n.updatedAt ? ago(n.updatedAt) : ""}</small></button>`).join("")}</div>`
      : `<p class="muted small pad">اكتب ملاحظة عامة من الزر فوك، أو افتح أي محاضرة واكتب بتبويب «ملاحظتي».</p>`;
    $$("[data-n]", el).forEach((x) => (x.onclick = () => { const n = list.find((y) => y.id === x.dataset.n); n && n.lecId ? openLectureById(n.lecId) : openNote(n); }));
  } catch (e) { console.error(e); el.innerHTML = ""; }
}
function openNote(n = null) {
  const b = openSheet(`<form id="nf" class="form"><h2>${n ? "ملاحظتي" : "ملاحظة جديدة"}</h2>
    <textarea name="t" class="mynote" rows="10" maxlength="5000" dir="auto" placeholder="اكتب أي شي تريد تتذكره…">${esc(n?.text || "")}</textarea>
    <button class="btn primary block" type="submit">حفظ</button>
    ${n ? `<button class="btn danger block" type="button" id="ndel">حذف</button>` : ""}</form>`);
  const f = $("#nf", b);
  f.onsubmit = async (e) => {
    e.preventDefault();
    const text = f.t.value.trim(); if (!text) return toast("اكتب شي", "err");
    const id = n ? n.id : newNoteId();
    try { await noteSet(id, { text, lecId: n ? n.lecId || "" : "", lecTitle: n ? n.lecTitle || "" : "", subject: n ? n.subject || "" : "" }); closeSheet(); toast("انحفظت بتلفونك ✓"); loadNotes(); }
    catch (err) { console.error(err); toast("تعذر الحفظ", "err"); }
  };
  confirmClick($("#ndel", b), async () => { await noteDel(n.id); closeSheet(); loadNotes(); });
}

/* ---------- المواعيد ---------- */
async function loadEvents() {
  const el = $("#events");
  try {
    const raw = isStaff() ? await S.api.query("events", { where: [["date", ">=", { __ts: Date.now() - DAY }]], orderBy: [["date", "asc"]], limit: 30 })
      : await vcached("ev", pv("evVer"), 6 * 36e5, () => S.api.query("events", { where: [["date", ">=", { __ts: Date.now() - DAY }]], orderBy: [["date", "asc"]], limit: 30 }));
    const list = raw.filter((e) => e.date && !isGone(e.date)).filter((e) => isStaff() || targetsMe(e.target)); // ⏰ يروح 2 الظهر من يومه
    drawCountdown(list);
    if (!el) return;
    if (!list.length) { el.innerHTML = `<p class="muted small pad">ماكو مواعيد قادمة.</p>`; return; }
    el.innerHTML = `<ol class="events">${list.map((e) => {
      const days = Math.ceil((new Date(e.date).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / DAY);
      const when = days <= 0 ? "اليوم" : days === 1 ? "باجر" : days === 2 ? "بعد يومين" : days <= 10 ? `بعد ${days} أيام` : `بعد ${days} يوم`;
      return `<li class="ev ${e.type}" data-ev="${esc(e.id)}">
        <div class="ev-when"><strong>${when}</strong><small>${fmtDay(e.date)}</small></div>
        <div class="ev-what"><span class="ev-type">${EVENT_TYPES[e.type] || ""}${e.target !== "all" ? " · " + esc(targetLabel(e.target)) : ""}</span><strong>${esc(e.title)}</strong>${e.note ? `<small>${esc(e.note)}</small>` : ""}</div>
      </li>`;
    }).join("")}</ol>`;
    if (isStaff()) $$("[data-ev]", el).forEach((li) => (li.onclick = () => openEvent(list.find((x) => x.id === li.dataset.ev))));
  } catch (e) { console.error(e); if (el) el.innerHTML = `<p class="muted small pad">تعذر تحميل المواعيد</p>`; }
}
function openEvent(ev = null) {
  const b = openSheet(`<form id="evf" class="form"><h2>${ev ? "تعديل موعد" : "موعد جديد"}</h2>
    <label class="field"><span>العنوان</span><input name="title" required maxlength="100" value="${esc(ev?.title || "")}"></label>
    <div class="two">
      <label class="field"><span>التاريخ</span><input type="date" name="date" required value="${toLocalInput(ev?.date) || today()}"></label>
      <label class="field"><span>النوع</span><select name="type">${Object.entries(EVENT_TYPES).map(([k, t]) => `<option value="${k}" ${ev?.type === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>
    </div>
    <label class="field"><span>يخص</span><select name="target">${TARGETS.map((t) => `<option value="${t}" ${ev?.target === t ? "selected" : ""}>${targetLabel(t)}</option>`).join("")}</select></label>
    <label class="field"><span>ملاحظة <em>(اختياري)</em></span><input name="note" maxlength="140" value="${esc(ev?.note || "")}"></label>
    <button class="btn primary block" type="submit">حفظ</button>
    ${ev ? `<button class="btn danger block" type="button" id="evdel">حذف</button>` : ""}</form>`);
  const f = $("#evf", b);
  f.onsubmit = async (e) => {
    e.preventDefault();
    const data = { title: f.title.value.trim(), date: ts(new Date(f.date.value + "T09:00:00").getTime()), type: f.type.value, target: f.target.value, note: f.note.value.trim() };
    if (!data.title) return toast("اكتب العنوان", "err");
    try {
      if (ev) await S.api.update(`events/${ev.id}`, data);
      else await S.api.add("events", { ...data, createdBy: S.user.uid, createdAt: NOW });
      audit(ev ? "event_edit" : "event_create", ev?.id || "", data.title); closeSheet(); toast("تم الحفظ"); loadEvents();
    } catch (err) { console.error(err); toast("تعذر الحفظ", "err"); }
  };
  confirmClick($("#evdel", b), async () => { await S.api.del(`events/${ev.id}`); audit("event_delete", ev.id, ev.title); closeSheet(); loadEvents(); });
}

/* ---------- بطاقاتي ---------- */
async function loadCards() {
  const el = $("#cards"); if (!el) return;
  const code = S.profile.code;
  try {
    const sets = (await activeSets()).filter((s) => s.kind !== "grade");
    if (!sets.length) { el.innerHTML = `<p class="muted small pad">ماكو شي منشور إلك حالياً.</p>`; return; }
    if (!code) { el.innerHTML = `<div class="note-card">معلوماتك الشخصية (القاعة، السمنار، الدوام…) تطلع بعد ما ياخذ حسابك الكود من الممثلية.</div>`; return; }
    const rows = await Promise.all(sets.map((s) => myRow(s.id).catch(() => null)));
    el.innerHTML = sets.map((s, i) => {
      const r = rows[i];
      return `<article class="pcard">
        <header><h3>${esc(s.title)}</h3><small>${fmtDate(s.createdAt)}</small></header>
        ${r ? `<dl>${(s.columns || Object.keys(r.values || {})).map((c) => `<div><dt>${esc(c)}</dt><dd>${esc((r.values || {})[c] ?? "—")}</dd></div>`).join("")}</dl>`
            : `<p class="muted small">ما موجود كودك (${esc(code)}) بهالقائمة. إذا هذا خطأ قدّم طلب من تبويب «الطلبات».</p>`}
        ${s.note ? `<p class="pnote">${esc(s.note)}</p>` : ""}
      </article>`;
    }).join("");
  } catch (e) { console.error(e); el.innerHTML = `<p class="muted small pad">تعذر تحميل المعلومات</p>`; }
}

/* ---------- الاستبيانات ---------- */
// البيانات لحالها (حتى نحسب «ينتظرك استبيان» بدون ما نرسم القائمة)
async function pollsData() {
  const q = () => S.api.query("polls", { orderBy: [["createdAt", "desc"]], limit: 10 });
  const list = (isStaff() ? await q() : await vcached("polls", pv("pollVer"), 6 * 36e5, q)).filter((p) => isStaff() || targetsMe(p.target));
  // تصويتي: إذا صوّتت ينحفظ للأبد (ما يتغيّر)، وإذا لا نتأكد بس ويا تحديث قائمة الاستبيانات
  const vk = "vote." + S.user.uid, V = vcGet(vk, 0, 365 * 864e5) || {};
  const mine = await Promise.all(list.map(async (p) => {
    const c = V[p.id]; if (c && c.choice != null) return c;
    if (c === 0 && vcGet("polls", pv("pollVer"), 15 * 6e4) !== undefined) return null; // نفس قبل: «ما صوّتت» يتأكد كل 15 دقيقة (يمكن صوّت من جهاز ثاني)
    const d = await S.api.get(`polls/${p.id}/votes/${S.user.uid}`).catch(() => undefined);
    if (d !== undefined) V[p.id] = d ? { choice: d.choice } : 0;
    return d || null;
  }));
  vcSet(vk, 0, V);
  return { list, mine };
}
async function pollsPending() { if (S.guest) return 0; try { const { list, mine } = await pollsData(); return list.filter((p, i) => isOpen(p) && !mine[i] && targetsMe(p.target)).length; } catch { return 0; } }
async function loadPolls() {
  const el = $("#polls"); if (!el) return;
  try {
    const { list, mine } = await pollsData();
    if (!list.length) { el.innerHTML = `<p class="muted small pad">ماكو استبيانات.</p>`; return 0; }
    el.innerHTML = list.map((p, i) => pollCard(p, mine[i])).join("");
    list.forEach((p, i) => bindPoll(p, mine[i]));
    return list.filter((p, i) => isOpen(p) && !mine[i] && targetsMe(p.target)).length;
  } catch (e) { console.error(e); el.innerHTML = `<p class="muted small pad">تعذر تحميل الاستبيانات</p>`; }
}
const isOpen = (p) => !p.closesAt || p.closesAt > Date.now();
function pollCard(p, vote) {
  const open = isOpen(p), canVote = open && !vote && S.profile.status !== "rejected";
  return `<article class="poll" id="poll-${esc(p.id)}">
    <header><h3 dir="auto">${esc(p.question)}</h3><small>${open ? (p.closesAt ? "يسد " + fmtDateTime(p.closesAt) : "مفتوح") : "مسدود"}${p.target !== "all" ? " · " + esc(targetLabel(p.target)) : ""}</small></header>
    <div class="opts">${p.options.map((o, i) => `<button class="opt ${vote && vote.choice === i ? "mine" : ""}" data-o="${i}" ${canVote ? "" : "disabled"}><span dir="auto">${esc(o)}</span><i class="pbar"></i><b class="pct"></b></button>`).join("")}</div>
    <footer><span class="muted small res">${vote ? "صوّتت ✓" : open ? "اختر جواب وحد — ما يتغير بعد التصويت" : ""}</span>${isStaff() ? `<button class="btn sm ghost" data-manage>التفاصيل</button>` : ""}</footer>
  </article>`;
}
async function bindPoll(p, vote) {
  const card = $(`#poll-${CSS.escape(p.id)}`); if (!card) return;
  const show = vote || !isOpen(p) || isStaff();
  if (show && (p.showResults || isStaff())) fillResults(p, card);
  $$("[data-o]", card).forEach((b) => (b.onclick = async () => {
    if (b.dataset.c !== "1") { $$("[data-o]", card).forEach((x) => { x.dataset.c = ""; x.classList.remove("pick"); }); b.dataset.c = "1"; b.classList.add("pick"); $(".res", card).textContent = "اضغط مرة ثانية للتأكيد"; return; }
    try {
      await S.api.set(`polls/${p.id}/votes/${S.user.uid}`, { choice: +b.dataset.o, subgroup: S.profile.subgroup, at: NOW });
      const vk = "vote." + S.user.uid, V = vcGet(vk, 0, 365 * 864e5) || {}; V[p.id] = { choice: +b.dataset.o }; vcSet(vk, 0, V); vcDrop("pr." + p.id);
      toast("تم التصويت"); loadPolls();
    } catch (e) { console.error(e); toast("تعذر التصويت", "err"); }
  }));
  const m = $("[data-manage]", card); if (m) m.onclick = () => openPollAdmin(p);
}
async function fillResults(p, card) {
  try {
    const cnt = () => Promise.all(p.options.map((_, i) => S.api.count(`polls/${p.id}/votes`, { where: [["choice", "==", i]] })));
    const counts = isStaff() ? await cnt() : await vcached("pr." + p.id, 0, 5 * 6e4, cnt);
    const total = counts.reduce((a, b) => a + b, 0);
    $$("[data-o]", card).forEach((b, i) => {
      const pc = total ? Math.round((counts[i] / total) * 100) : 0;
      b.querySelector(".pbar").style.width = pc + "%"; b.querySelector(".pct").textContent = pc + "%"; b.classList.add("shown");
    });
    const res = $(".res", card); res.textContent = `${res.textContent ? res.textContent + " · " : ""}${total} صوت`;
  } catch (e) { console.warn(e); }
}
// d = مسودة (من «🎛️ المتحكم» بمساعد الإدارة): {question, options, target, closesAt} — الكادر يراجعها وينشر بنفسه
export function openPollEditor(d = {}) {
  const b = openSheet(`<form id="pf" class="form"><h2>استبيان جديد</h2>
    <label class="field"><span>السؤال</span><input name="q" required maxlength="160" value="${esc(d.question || "")}"></label>
    <label class="field"><span>الخيارات <em>(خيار بكل سطر، 2–8)</em></span><textarea name="opts" rows="4" required>${esc((d.options || []).join("\n"))}</textarea></label>
    <div class="two">
      <label class="field"><span>موجّه إلى</span><select name="target">${TARGETS.map((t) => `<option value="${t}" ${t === (d.target || "all") ? "selected" : ""}>${targetLabel(t)}</option>`).join("")}</select></label>
      <label class="field"><span>يسد بتاريخ</span><input type="datetime-local" name="closes" value="${toLocalInput(d.closesAt || Date.now() + 3 * DAY, true)}"></label>
    </div>
    <label class="switch"><input type="checkbox" name="show" checked><i></i><span>الطلاب يشوفون النتائج بعد التصويت</span></label>
    <p class="muted small">التصويت سري بالنسبة للطلاب. الكادر يشوف التوزيع حسب الكروب، بدون أسماء.</p>
    <button class="btn primary block" type="submit">نشر الاستبيان</button></form>`);
  const f = $("#pf", b);
  f.onsubmit = async (e) => {
    e.preventDefault();
    const options = f.opts.value.split("\n").map((s) => s.trim()).filter(Boolean);
    if (options.length < 2 || options.length > 8) return toast("لازم من 2 إلى 8 خيارات", "err");
    try {
      const id = await S.api.add("polls", { question: f.q.value.trim(), options, target: f.target.value, closesAt: ts(f.closes.value ? new Date(f.closes.value).getTime() : null), showResults: f.show.checked, createdBy: S.user.uid, createdAt: NOW });
      audit("poll_create", id, f.q.value.trim()); closeSheet(); toast("انتشر الاستبيان"); loadPolls();
    } catch (err) { console.error(err); toast("تعذر النشر", "err"); }
  };
}
async function openPollAdmin(p) {
  const b = openSheet(`<div class="form"><h2>${esc(p.question)}</h2><div id="pa"><div class="skel"></div></div>
    <div class="row-actions">${isOpen(p) ? `<button class="btn" id="pclose">سد الاستبيان</button>` : ""}<button class="btn" id="pcsv">تصدير CSV</button><button class="btn danger" id="pdel">حذف</button></div></div>`);
  const votes = await S.api.query(`polls/${p.id}/votes`).catch(() => []);
  await getUsers().catch(() => []);
  const aud = audienceOf(p.target, S.users).length;
  const groups = [...new Set(votes.map((v) => v.subgroup))].sort();
  const cnt = (g, i) => votes.filter((v) => (!g || v.subgroup === g) && v.choice === i).length;
  $("#pa", b).innerHTML = `<p class="muted small">${votes.length} صوت من ${aud} (${aud ? Math.round((votes.length / aud) * 100) : 0}%)</p>
    <div class="scroll"><table class="tbl"><thead><tr><th>الخيار</th><th>الكل</th>${groups.map((g) => `<th dir="ltr">${esc(g)}</th>`).join("")}</tr></thead>
    <tbody>${p.options.map((o, i) => `<tr><td>${esc(o)}</td><td class="num">${cnt(null, i)}</td>${groups.map((g) => `<td class="num">${cnt(g, i)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const c = $("#pclose", b); if (c) c.onclick = async () => { await S.api.update(`polls/${p.id}`, { closesAt: NOW }); toast("انسد الاستبيان"); closeSheet(); loadPolls(); };
  $("#pcsv", b).onclick = () => downloadCSV(`poll-${p.id}.csv`, [["الخيار", "الكل", ...groups], ...p.options.map((o, i) => [o, cnt(null, i), ...groups.map((g) => cnt(g, i))])]);
  confirmClick($("#pdel", b), async () => { await S.api.del(`polls/${p.id}`); audit("poll_delete", p.id, p.question); closeSheet(); loadPolls(); });
}
