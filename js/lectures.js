// تبويب «المحاضرات» v3
//   الرئيسية: بحث بكل المحاضرات، «كمّل من وين وقفت» (غلاف الملزمة + الصفحة)، الجديد، والمواد بتقدّمك
//   ← صفحة المادة: نظري / عملي بنفس الصفحة، التالية، فلاتر، أقسام مرتبة ← صفحة المحاضرة (lecture.js)
import { GROUPS, TARGETS, NOW, ts, STAGE_NAMES } from "./data.js";
import { S, needMember, isStaff, canLectures, targetsMe, audit, currentStage, getSubjects, getLecturesOf, cachedLectures, peekLectures, doneSet, setDone, getDone } from "./state.js";
import { $, $$, esc, toast, openSheet, closeSheet, confirmClick, fmtDate, toLocalInput, targetLabel, icon, readTable, guessCol, today, parseNum, numLabel } from "./ui.js";
const publish = (...a) => import("./compose.js").then((m) => m.publish(...a)); // كود النشر ينزل بس للكادر وقت النشر
import { openLecturePage, linkKind } from "./lecture.js";
const safeHref = (u) => { const s = String(u || "").trim(); return /^https:\/\/[^\s"'<>]+$/.test(s) ? s : "#"; }; // 🛡️ نسخة محلية (مو import) — حتى ui.js قديم بالكاش ما يوكّف التطبيق
const pl = (n, w) => (window.pl ? window.pl(n, w) : `${n} ${w}`);

const KINDS = { theory: "نظري", practical: "عملي" };
const rdFid = (u) => (String(u || "").match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([\w-]{20,})/) || [])[1] || "";
const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
const DAY = 864e5, NEWDAYS = 4;
const tms = (x) => (typeof x === "number" ? x : x && typeof x.toMillis === "function" ? x.toMillis() : x && x.seconds ? x.seconds * 1000 : +x || 0);

// أيقونات خطية هادئة (بدل الإيموجي بالقوائم)
const sv = (d, w = 18) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const I = {
  book: sv(`<path d="M3 5.6c2.8-1.3 6-1.2 9 .7 3-1.9 6.2-2 9-.7v13.2c-2.8-1.3-6-1.2-9 .7-3-1.9-6.2-2-9-.7z"/><path d="M12 6.3v13.4"/>`, 17),
  pen: sv(`<path d="M15.5 4.5l4 4L8.2 19.8 4 20l.2-4.2z"/><path d="M13.6 6.4l4 4"/>`, 16),
  play: sv(`<path d="M8 5.8v12.4L18 12z"/>`, 12),
  spark: sv(`<path d="M12 3.5l1.9 5.2 5.2 1.9-5.2 1.9L12 17.7l-1.9-5.2L4.9 10.6l5.2-1.9z"/>`, 12),
  back: sv(`<path d="M9 6l6 6-6 6"/>`, 18),
  go: sv(`<path d="M15 6l-6 6 6 6"/>`, 16),
  down: sv(`<path d="M6 9l6 6 6-6"/>`, 16),
  more: sv(`<circle cx="5.5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18.5" cy="12" r="1.2"/>`, 20),
  check: sv(`<path d="M5.5 12.5l4.2 4.2L18.5 7.8"/>`, 17),
  search: sv(`<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>`, 18),
  clock: sv(`<circle cx="12" cy="12" r="8"/><path d="M12 8v4.4l2.8 1.7"/>`, 15),
  ext: sv(`<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>`, 15),
  info: sv(`<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.4"/>`, 16),
  lib: sv(`<path d="M5 4.5h3v15H5zM10 4.5h3v15h-3zM15.2 5.3l2.9-.8 3.6 14.4-2.9.8z"/>`, 15),
  folder: sv(`<path d="M3.5 7.2a1.7 1.7 0 0 1 1.7-1.7h4.2l2 2.1h7.4a1.7 1.7 0 0 1 1.7 1.7v8.5a1.7 1.7 0 0 1-1.7 1.7H5.2a1.7 1.7 0 0 1-1.7-1.7z"/><path d="M8 12.6h8M8 15.6h5"/>`, 17),
  chat: sv(`<path d="M5.2 5.5h13.6a1.7 1.7 0 0 1 1.7 1.7v8.1a1.7 1.7 0 0 1-1.7 1.7h-7.3L7 20.3V17H5.2a1.7 1.7 0 0 1-1.7-1.7V7.2a1.7 1.7 0 0 1 1.7-1.7z"/>`, 18),
};
// 📚 مصادر موثوقة لكل مادة (مجانية وقانونية — تأكدنا منها 2026-12-08). الكادر يبدّلها من «أدوات المادة» (subjects/{id}.res)
const SP = { t: "StatPearls", d: "مقالة لكل موضوع + MCQs", u: "https://www.ncbi.nlm.nih.gov/books/NBK430685/" };
const MSD = { t: "MSD Manual", d: "مرجع الأمراض — مجاني", u: "https://www.msdmanuals.com/professional" };
const ECG = { t: "LITFL ECG", d: "مكتبة تخطيط القلب", u: "https://litfl.com/ecg-library/" };
const RES = [
  [/patho|أمراض|امراض/i, [{ t: "WebPath", d: "صور + تمارين + أسئلة", u: "https://webpath.med.utah.edu/" }, { t: "Leeds Pathology", d: "سلايدات تكبّرها", u: "https://elearning.virtualpathology.leeds.ac.uk/" }, SP]],
  [/micro|مجهري/i, [SP, MSD]],
  [/parasit|طفيلي/i, [{ t: "CDC DPDx", d: "دورات الحياة + صور البيوض", u: "https://www.cdc.gov/dpdx/index.html" }, SP]],
  [/pharma|أدوية|ادوية/i, [{ t: "IUPHAR PEP", d: "أساسيات الأدوية", u: "https://www.pharmacologyeducation.org/" }, SP, MSD]],
  [/community|مجتمع/i, [{ t: "CDC Epidemiology", d: "Risk · Surveillance · Outbreaks", u: "https://archive.cdc.gov/www_cdc_gov/csels/dsepd/ss1978/index.html" }, { t: "WHO Fact sheets", d: "حقائق وأرقام الأمراض", u: "https://www.who.int/news-room/fact-sheets" }]],
  [/internal|باطن/i, [MSD, SP, ECG]],
  [/surg|جراح/i, [{ t: "TeachMeSurgery", d: "+400 موضوع جراحي", u: "https://teachmesurgery.com/" }, { t: "Geeky Medics", d: "ملخصات الجراحة", u: "https://geekymedics.com/category/surgery/" }]],
  [/clinical|سريري/i, [{ t: "Geeky Medics OSCE", d: "خطوات الفحص + فيديو", u: "https://geekymedics.com/category/osce/" }, ECG]],
];
const resOf = (s) => (s && Array.isArray(s.res) ? s.res : ((RES.find(([re]) => re.test((s && s.name) || "")) || [])[1] || [])).filter((r) => r && r.t && /^https:\/\//.test(r.u || ""));

// التنقّل: الرئيسية (المواد) ← صفحة المادة (نظري / عملي بنفس الصفحة) ← صفحة المحاضرة
let stage = null, subj = null, kind = null;
let q = "", filter = "all", hq = "", cache = {}, done = new Set(), totals = {};
let SUBJ = [], ALLS = []; // مواد المرحلة المختارة، وكل المواد
let V = null, openSecs = new Set(), shutSecs = new Set(), focusSec = "", JUST = "";
const H = {}; // قوائم المحاضرات لملخص الرئيسية (من الكاش أو النسخة الثابتة — بدون قراءات)
let DOCS = new Map(), DOCF = new Map(), SEEN = new Set(); // «دفتري» بالتلفون: آخر ملزمة/دفتر لكل محاضرة، والملزمات حسب الملف
// 📂 الفهرس (مثل قائمة قنوات التليكرام): null = مسدود · { s: null } = قائمة المواد · { s, k } = لستة المادة
let fx = null;
const FXK = "mucom50.fx.seen";
// يستخدمها «دراستي» حتى يفتح المحاضرات على مادة معينة
export function setSubject(id) { fx = null; subj = id; kind = null; q = ""; filter = "all"; }
export function openPath(s, k, sec) { fx = null; subj = s; kind = k || null; q = ""; filter = "all"; focusSec = sec || ""; if (k && sec) { openSecs.add(s + k + sec); shutSecs.delete(s + k + sec); } }
// 📂 يفتح الفهرس (قائمة المواد، أو لستة مادة معينة نظري/عملي) — للرابط #fihris وأي مكان ثاني
export function openIndex(s = null, k = null) { subj = null; kind = null; q = ""; fx = s ? { s, k: k === "theory" || k === "practical" ? k : null } : { s: null }; }
const subjName = (id) => (ALLS.find((x) => x.id === id) || SUBJ.find((x) => x.id === id) || {}).name || "";
const level = () => (fx ? (fx.s ? 2 : 1) : subj ? 1 : 0);
// رجوع مستوى وحد: لستة الفهرس ← قائمته ← المحاضرات · صفحة المادة ← المحاضرات
const stepBack = () => { if (fx) fx = fx.s ? { s: null } : null; else { subj = null; kind = null; q = ""; } };
// زر الرجوع بالتلفون يرجع للمواد بدل ما يطلع من الموقع
function goSubject(s) {
  const deeper = !subj && !!s;
  subj = s; kind = null; q = ""; filter = "all";
  if (deeper) try { history.pushState({ lec: 1 }, ""); } catch {}
  renderLectures(V).then(() => scrollTo({ top: 0 }));
}
export const lecLevel = () => (V && document.body.contains(V) ? level() : 0);
export function lecBack() { stepBack(); renderLectures(V); }
const backHome = () => { if (history.state && history.state.lec) { try { history.back(); return; } catch {} } lecBack(); };
addEventListener("popstate", () => {
  if ((location.hash || "").length > 1) return; // رابط داخلي (#lec/…): routeHash يفتحه — مو رجوع
  if (window.__navHandled || window.__rdOpen || !V || !document.body.contains(V) || S.tab !== "lectures" || !level()) return; // __rdOpen: «دفتري» فوق — هو يتعامل ويا الرجوع
  if (document.querySelector("#sheet-root.open")) return;
  window.__navHandled = true;
  stepBack();
  renderLectures(V);
});

/* ---------- آخر ما فتحه الطالب (بالتلفون بس) ---------- */
const RK = "mucom50.lrec";
const recents = () => { try { const a = JSON.parse(LS(RK) || "[]"); return Array.isArray(a) ? a.filter((x) => x && x.i) : []; } catch { return []; } };
function pushRecent(l) {
  if (!l || !l.id) return;
  const a = recents().filter((x) => x.i !== l.id); a.unshift({ i: l.id, s: l.subject || "", n: String(l.title || "").slice(0, 90), t: Date.now() }); // n: للرئيسية («كمّل من وين وكفت»)
  LS(RK, JSON.stringify(a.slice(0, 40))); SEEN.add(l.id);
}
let docsP = null, docsAt = 0;
function loadDocs(force = false) {
  if (docsP && !force && Date.now() - docsAt < 4000) return docsP;
  docsAt = Date.now();
  docsP = import("./inkdb.js").then((DB) => DB.list()).then((L) => {
    const m = new Map(), f = new Map();
    for (const d of L) {
      if (d.key && d.key.startsWith("d:")) f.set(d.key.slice(2), d);
      if (!d.lecId) continue;
      const o = m.get(d.lecId); // الملزمة أولى من الدفتر، وبعدها الأحدث
      if (!o || (o.kind !== "handout" && d.kind === "handout") || (o.kind === d.kind && (d.op || 0) > (o.op || 0))) m.set(d.lecId, d);
    }
    DOCS = m; DOCF = f; return { m, f };
  }).catch(() => ({ m: DOCS, f: DOCF }));
  return docsP;
}
addEventListener("ink:closed", () => {
  docsP = null;
  if (!V || !document.body.contains(V) || S.tab !== "lectures") return;
  loadDocs(true).then(refreshView);
});
const seenNow = () => { SEEN = new Set([...recents().map((x) => x.i), ...DOCS.keys()]); };

/* ---------- مساعدات المحاضرة ---------- */
const fileLink = (l) => (l.links || []).find((x) => linkKind(x.url) !== "yt" && /^https:\/\//.test(x.url)) || null;
const rdOk = (l) => { const f = fileLink(l); return !!f && !!rdFid(f.url) && !/ppt|power|word|docx?|excel|xls/i.test(f.label || ""); };
const nVid = (l) => (l.links || []).filter((x) => linkKind(x.url) === "yt").length + (l.ytv || []).length;
const fileT = (l) => tms(l.fileAt) || tms(l.createdAt);
const isNew = (l) => !!fileLink(l) && Date.now() - fileT(l) < NEWDAYS * DAY && !SEEN.has(l.id) && !done.has(l.id) && !(S.user && l.createdBy === S.user.uid);
const inkOf = (l) => { const f = fileLink(l), d = f && DOCF.get(rdFid(f.url)); return d && d.ink ? d : null; };
const vis = (L) => (L || []).filter((l) => isStaff() || targetsMe(l.target));
const subjIdx = (id) => { const i = SUBJ.findIndex((s) => s.id === id); return i < 0 ? 0 : i % 8; };
const monoOf = (s) => (s && s.abbr ? String(s.abbr).slice(0, 4) : abbr((s && s.name) || "؟"));
// 🎞️ رقم أرشيف المحاضرة (يبين بوضع NORVIXO بس — CSS على data-arc): المادة-الرقم · التاريخ، مثل PAT-07 · 12.11 (والعملي: MIC-L03)
const arcOf = (l, subs = null) => {
  const s = (subs || []).find((x) => x.id === l.subject) || SUBJ.find((x) => x.id === l.subject) || ALLS.find((x) => x.id === l.subject);
  const a = String(s ? monoOf(s) : "MUC").toUpperCase(), n = l.number ? String(numLabel(l)).padStart(2, "0") : "··", d = tms(l.date);
  return `${a}-${l.kind === "practical" ? "L" : ""}${n}${d ? ` · ${String(new Date(d).getDate()).padStart(2, "0")}.${String(new Date(d).getMonth() + 1).padStart(2, "0")}` : ""}`;
};
const ordOf = (l) => l.order ?? l.createdAt ?? 0;
const shortDate = (ms) => { try { return new Date(tms(ms)).toLocaleDateString("ar-IQ-u-nu-latn", { month: "long", day: "numeric" }); } catch { return ""; } };
const rel = (t) => { const d = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / DAY); return d <= 0 ? "اليوم" : d === 1 ? "أمس" : d === 2 ? "قبل يومين" : `قبل ${d} أيام`; };
const nz = (x) => String(x || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const matches = (l, ws) => { const hay = nz(`${l.section || ""} ${l.title} ${l.lecturer || ""} lec ${l.number || ""} ${l.numTo || ""} ${KINDS[l.kind] || ""}`); return ws.every((w) => hay.includes(w)); };
function findLec(id) {
  for (const L of [cache[subj], ...Object.values(H), ...Object.values(cache)]) { const l = (L || []).find((x) => x.id === id); if (l) return l; }
  return null;
}
function openLP(l, extra = {}) {
  pushRecent(l);
  openLecturePage(l, { subjName: subjName(l.subject), arc: arcOf(l), done, onDone: (id) => toggleDone(id), onEdit: (x) => openLecture(x), ...extra });
  if (!level()) setTimeout(fillHome, 300); // «جديد» تنشال من وراها
}
function openPdf(l) {
  const f = l && fileLink(l); if (!f) return;
  pushRecent(l);
  if (!rdOk(l)) { window.open(f.url, "_blank", "noopener"); return; }
  import("./reader.js").then((m) => m.openHandout(l, f.url, f.label || "", { subjName: subjName(l.subject), staff: isStaff() })).catch(() => window.open(f.url, "_blank", "noopener"));
}
/** 🎞️ «ملف اليوم» و«إنجازاتك» (nvxfile.js): الجديد (نفس منطق «جديد» هنا) وكل محاضرات مرحلتك ووقت ما خلصتها — من الكاش/النسخة الثابتة بس (صفر قراءات) */
export async function brief() {
  const all = await getSubjects().catch(() => []), st = currentStage(), subs = all.filter((s) => s.stage === st);
  const [dn] = await Promise.all([getDone().then((d) => (d && d.m) || {}).catch(() => ({})), loadDocs()]);
  seenNow();
  const L = (await Promise.all(subs.map((s) => peekLectures(s.id).then((x) => vis(x || [])).catch(() => [])))).flat();
  const nw = (l) => !!fileLink(l) && Date.now() - fileT(l) < NEWDAYS * DAY && !SEEN.has(l.id) && !(l.id in dn) && !(S.user && l.createdBy === S.user.uid);
  const sn = (id) => (subs.find((s) => s.id === id) || {}).name || "";
  const one = (l) => ({ id: l.id, t: l.title, s: sn(l.subject), sid: l.subject, arc: arcOf(l, all), at: +dn[l.id] > 1e12 ? +dn[l.id] : 0, f: fileT(l) });
  return { news: L.filter(nw).sort((a, b) => fileT(b) - fileT(a)).map(one), all: L.map(one), done: L.filter((l) => l.id in dn).map(one).sort((a, b) => b.at - a.at),
    subs: subs.map((s) => ({ id: s.id, name: s.name, a: monoOf(s) })), last: (recents()[0] || {}).i || "" };
}
export async function openLectureById(id, extra = {}) { // extra: { focus, draft, fileHint } — مثلاً لما نرجع من إذن Google
  const all0 = await getSubjects().catch(() => []);
  let l = null;
  for (const s0 of all0) { const c = cachedLectures(s0.id); if (c) { l = c.find((x) => x.id === id); if (l) break; } }
  if (!l) l = await S.api.get(`lectures/${id}`).catch(() => null);
  if (!l) return toast("هالمحاضرة انحذفت أو ما متاحة", "err");
  const all = await getSubjects().catch(() => []);
  const sn = (all.find((x) => x.id === l.subject) || {}).name || "";
  const d = await doneSet();
  pushRecent(l);
  openLecturePage(l, { subjName: sn, arc: arcOf(l, all), done: d, onDone: async () => { const was = d.has(id); was ? d.delete(id) : d.add(id); try { await setDone(id, !was); done[was ? "delete" : "add"](id); } catch { was ? d.add(id) : d.delete(id); toast("تعذر الحفظ", "err"); } }, ...extra });
}

export async function renderLectures(v) {
  V = v; setTimeout(() => dispatchEvent(new Event("navchange")), 0);
  if (!v.querySelector(".lk")) v.innerHTML = `<div class="skel"></div>`;
  let all = [];
  try { all = await getSubjects(); } catch (e) { console.error(e); }
  ALLS = all;
  const stages = [...new Set(all.map((s) => s.stage))].sort((a, b) => a - b);
  if (stage == null || !stages.includes(stage)) stage = stages.includes(currentStage()) ? currentStage() : stages.at(-1) ?? currentStage();
  SUBJ = all.filter((s) => s.stage === stage);
  if (subj && !SUBJ.some((s) => s.id === subj)) {
    const other = all.find((s) => s.id === subj);
    if (other) { stage = other.stage; SUBJ = all.filter((s) => s.stage === stage); } else { subj = null; kind = null; }
  }
  if (fx && fx.s && !SUBJ.some((s) => s.id === fx.s)) { // رابط فهرس لمادة بمرحلة ثانية
    const other = all.find((s) => s.id === fx.s);
    if (other) { stage = other.stage; SUBJ = all.filter((s) => s.stage === stage); } else fx = { s: null };
  }
  if (!SUBJ.length) {
    v.innerHTML = `<div class="empty"><p>${isStaff() ? "ماكو مواد بعد. ضيف مواد المرحلة من الإدارة ← المواد." : "ماكو محاضرات منشورة بعد."}</p></div>`;
    return;
  }
  try { (await doneSet()).forEach((id) => done.add(id)); } catch {}
  await Promise.race([loadDocs(), new Promise((r) => setTimeout(r, 600))]);
  seenNow();
  if (fx) return drawFx(v);
  if (!subj) return drawHome(v, stages);
  await load();
  drawSubject(v);
}

/* ---------- الرئيسية ---------- */
let hqT = null, hqLoaded = false;
function drawHome(v, stages) {
  v.innerHTML = `<section class="lk lk-home">
    <header class="lk-top"><div><h2>المحاضرات</h2><p class="lk-sum" id="lk-sum">&nbsp;</p></div>
      <div class="lk-topb"><button class="lk-fxb${LS(FXK) ? "" : " fxnew"}" id="lk-fx" aria-label="الفهرس: كل المحاضرات بلستة مرقمة">${I.folder}<span>الفهرس</span></button>${canUp() ? `<button class="btn sm primary" id="lec-up0">📤 رفع ملازم</button>` : ""}</div></header>
    ${stages.length > 1 ? `<div class="lk-stages" role="tablist">${stages.map((st) => `<button role="tab" class="${st === stage ? "on" : ""}" data-st="${st}">${STAGE_NAMES[st] || st}${st < currentStage() ? " · أرشيف" : ""}</button>`).join("")}</div>` : ""}
    <label class="lk-search">${I.search}<input id="lkq" type="search" enterkeyhint="search" autocomplete="off" placeholder="ابحث بكل المحاضرات — Necrosis، WBC 2…" value="${esc(hq)}"></label>
    <div id="lk-res"></div>
    <div id="lk-body">
      <div id="lk-cont"></div>
      <div id="lk-new"></div>
      <div class="lk-h"><h3>المواد</h3><small id="lk-all"></small></div>
      <div class="lk-subs" id="lk-subs"></div>
    </div></section>`;
  $$("[data-st]", v).forEach((b) => (b.onclick = () => { stage = +b.dataset.st; hqLoaded = false; renderLectures(v); }));
  $("#lk-fx", v).onclick = () => goFx(null);
  const up0 = $("#lec-up0", v); if (up0) up0.onclick = async () => (await import("./upload.js")).openUpload({ ...upOpts(""), subj: null, kind: "theory" }); // من هنا المنصة تعرف المادة وحدها
  $("#lkq", v).oninput = (e) => { hq = e.target.value.trim(); clearTimeout(hqT); hqT = setTimeout(homeSearch, 140); };
  SUBJ.forEach((s) => { if (!H[s.id]) H[s.id] = cache[s.id] || cachedLectures(s.id) || null; });
  fillHome();
  if (hq) homeSearch();
  loadHome().then(() => { if (V === v && document.body.contains(v) && !level()) { fillHome(); if (hq) homeSearch(); } });
}
async function loadHome() {
  const net = isStaff() || (S.api && S.api.demo); // الكادر (والتجربة) يحمّل القوائم كاملة؛ الطالب من الكاش والنسخة الثابتة بس
  await Promise.all(SUBJ.map(async (s) => {
    try {
      const L = cache[s.id] || (net ? await getLecturesOf(s.id) : await peekLectures(s.id));
      if (L) H[s.id] = L;
      else if (totals[s.id] == null) totals[s.id] = await S.api.count("lectures", { where: [["subject", "==", s.id]] });
    } catch {}
  }));
  await loadDocs(); seenNow();
}
function fillHome() {
  const v = V; if (!v || !document.body.contains(v) || !$("#lk-subs", v)) return;
  seenNow();
  let T = 0, D = 0;
  $("#lk-subs", v).innerHTML = SUBJ.map((s, i) => {
    const L = H[s.id] ? vis(H[s.id]) : null, t = L ? L.length : totals[s.id];
    const th = L ? L.filter((l) => l.kind === "theory").length : 0, pr = L ? L.length - th : 0;
    const d = L ? L.filter((l) => done.has(l.id)).length : 0, pc = t ? Math.round((d / t) * 100) : 0, nw = L ? L.filter(isNew).length : 0;
    if (L) { T += t; D += d; }
    const meta = t == null ? "…" : !t ? "ماكو محاضرات بعد" : L ? [th && `${th} نظري`, pr && `${pr} عملي`].filter(Boolean).join(" · ") : pl(t, "محاضرة");
    return `<button class="lk-sub c${i % 8} ${t === 0 ? "empty" : ""}" data-s="${esc(s.id)}" style="--i:${i}">
      <span class="lk-st1"><span class="lk-mono" dir="auto">${esc(monoOf(s))}</span>${nw ? `<span class="lk-dot">${nw} جديد</span>` : ""}</span>
      <strong dir="auto">${esc(s.name)}</strong>
      <small>${meta}${isStaff() && L && L.length ? " " + upChip(L, true) : ""}</small>
      ${s.note ? `<span class="lk-snote">${I.info}<span dir="auto">${esc(s.note)}</span></span>` : ""}
      ${t ? `<span class="lk-pb"><span class="lk-bar"><i style="width:${pc}%"></i></span>${pc ? `<em>${pc}%</em>` : ""}</span>` : ""}</button>`;
  }).join("");
  $$("[data-s]", v).forEach((b) => (b.onclick = () => goSubject(b.dataset.s)));
  const sum = $("#lk-sum", v); if (sum) sum.textContent = T ? (D ? `خلصت ${D} من ${pl(T, "محاضرة")}` : `${pl(T, "محاضرة")} · ${pl(SUBJ.length, "مادة")}`) : "اختار المادة";
  const all = $("#lk-all", v); if (all) all.textContent = T && D ? `${Math.round((D / T) * 100)}% من الكل` : "";
  drawContinue(v); drawNew(v);
}
// «كمّل من وين وقفت»: آخر ملزمة/محاضرة فتحتها (الغلاف والصفحة من «دفتري» بالتلفون)
function drawContinue(v) {
  const el = $("#lk-cont", v); if (!el) return;
  const R = new Map();
  for (const r of recents()) R.set(r.i, Math.max(R.get(r.i) || 0, r.t || 0));
  for (const [id, d] of DOCS) R.set(id, Math.max(R.get(id) || 0, d.op || 0));
  const items = [...R.entries()].sort((a, b) => b[1] - a[1]).map(([id, t]) => ({ l: findLec(id), d: DOCS.get(id), t })).filter((x) => x.l && SUBJ.some((s) => s.id === x.l.subject) && (isStaff() || targetsMe(x.l.target))).slice(0, 9);
  if (!items.length) { el.innerHTML = ""; return; }
  const cov = (x, big) => x.d && x.d.th ? `<img src="${esc(x.d.th)}" alt="" loading="lazy">` : `<span class="lk-mono ${big ? "lg" : ""}" dir="auto">${esc(monoOf(SUBJ.find((s) => s.id === x.l.subject)))}</span>`;
  const pg = (d) => (d && d.pages ? `ص ${Math.min(d.pg || 1, d.pages)} من ${d.pages}` : "");
  const a = items[0], d = a.d, pc = d && d.pages ? Math.round(((d.pg || 1) / d.pages) * 100) : 0;
  el.innerHTML = `<div class="lk-cont c${subjIdx(a.l.subject)}" data-l="${esc(a.l.id)}" role="button" tabindex="0">
      <span class="lk-cover">${cov(a, true)}</span>
      <span class="lk-ct"><small>كمّل من وين وقفت</small><b dir="auto">${esc(a.l.title)}</b>
        <span class="lk-cm"><span dir="auto">${esc(subjName(a.l.subject))}</span>${pg(d) ? ` · ${pg(d)}` : ""}${d && d.ink ? ` · ${I.pen}` : ""}</span>
        ${pc ? `<span class="lk-cbar"><i style="width:${pc}%"></i></span>` : ""}</span>
      ${fileLink(a.l) ? `<button class="lk-go" data-rdl="${esc(a.l.id)}">${rdOk(a.l) ? "كمّل" : "افتح"} ${I.go}</button>` : ""}
    </div>
    ${items.length > 1 ? `<div class="lk-h sm"><h3>آخر ما فتحته</h3></div><div class="lk-hs">${items.slice(1).map((x) => `<button class="lk-rc c${subjIdx(x.l.subject)}" data-l="${esc(x.l.id)}">
      <span class="lk-cover sm">${cov(x)}</span><b dir="auto">${esc(x.l.title)}</b><small>${esc(abbr(subjName(x.l.subject)))}${pg(x.d) ? ` · ${pg(x.d)}` : ""}</small></button>`).join("")}</div>` : ""}`;
  bindOpen(el);
}
function drawNew(v) {
  const el = $("#lk-new", v); if (!el) return;
  const news = SUBJ.flatMap((s) => vis(H[s.id]).filter(isNew)).sort((a, b) => fileT(b) - fileT(a)).slice(0, 12);
  el.innerHTML = news.length ? `<div class="lk-h"><h3>جديد <span class="lk-cnt">${news.length}</span></h3><small>آخر ${NEWDAYS} أيام</small></div>
    <div class="lk-hs">${news.map((l) => `<button class="lk-nw c${subjIdx(l.subject)}" data-l="${esc(l.id)}"><span class="lk-mono sm" dir="auto">${esc(monoOf(SUBJ.find((s) => s.id === l.subject)))}</span>
      <b dir="auto">${esc(l.title)}</b><small>${KINDS[l.kind] || ""}${l.section ? ` · <span dir="auto">${esc(l.section)}</span>` : ""}</small><em>${rel(fileT(l))}</em></button>`).join("")}</div>` : "";
  bindOpen(el);
}
function bindOpen(el) {
  $$("[data-rdl]", el).forEach((b) => (b.onclick = (e) => { e.stopPropagation(); openPdf(findLec(b.dataset.rdl)); }));
  $$("[data-l]", el).forEach((c) => {
    const go = (e) => { if (e.target.closest("[data-rdl],[data-done],a")) return; const l = findLec(c.dataset.l); if (l) openLP(l); };
    c.onclick = go; c.onkeydown = (e) => { if (e.key === "Enter") go(e); };
  });
}
// 🔎 البحث بكل محاضرات المرحلة: المواد اللي ما محمّلة تنحمّل مرة وحدة (الطالب هو اللي طلب)
async function homeSearch() {
  const v = V, res = v && $("#lk-res", v), body = v && $("#lk-body", v); if (!res || !body) return;
  if (!hq) { res.innerHTML = ""; body.hidden = false; return; }
  body.hidden = true;
  const miss = SUBJ.filter((s) => !H[s.id]);
  if (miss.length && !hqLoaded) {
    hqLoaded = true; res.innerHTML = `<div class="skel"></div>`;
    await Promise.all(miss.map(async (s) => { try { H[s.id] = await getLecturesOf(s.id); } catch {} }));
    if (!hq || V !== v) return;
  }
  const ws = nz(hq).split(" ").filter(Boolean);
  const G = SUBJ.map((s, i) => ({ s, i, L: vis(H[s.id]).filter((l) => matches(l, ws)).sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "theory" ? -1 : 1) || ordOf(a) - ordOf(b)) })).filter((g) => g.L.length);
  const n = G.reduce((a, g) => a + g.L.length, 0);
  res.innerHTML = n ? `<p class="lk-rn">${pl(n, "نتيجة")}</p>` + G.map((g) => `<div class="lk-rg c${g.i % 8}"><div class="lk-rh"><span class="lk-mono sm" dir="auto">${esc(monoOf(g.s))}</span><b dir="auto">${esc(g.s.name)}</b><small>${g.L.length}</small></div>
      <div class="lk-group">${g.L.slice(0, 30).map((l) => row(l, { ctx: true })).join("")}</div></div>`).join("")
    : `<div class="lk-empty"><b>ماكو نتائج</b><span>جرّب كلمة ثانية — اسم القسم، العنوان، أو «WBC 2»</span></div>`;
  bindRows(res); marks(res);
}
// كم محاضرة بيها ملف فعلاً (مو بس عنوان من القائمة)
const hasFile = (l) => (l.links || []).some((x) => linkKind(x.url) !== "yt");
const upStat = (L) => { const n = L.filter(hasFile).length; return { n, t: L.length, pc: L.length ? Math.round((n / L.length) * 100) : 0 }; };
const upChip = (L, short = false) => { const u = upStat(L); return u.t ? `<span class="up-chip ${u.pc === 100 ? "full" : u.pc < 50 ? "low" : ""}">📄 ${short ? `${u.pc}%` : `مرفوع ${u.n}/${u.t}`}</span>` : ""; };
// إنكليزي: الحروف الأولى (Internal Medicine ← IM) أو أول 3 (Pathology ← PAT) · عربي: آخر كلمة بدون «ال» (اللغة العربية ← عربية)
const abbr = (name) => { const w = String(name).replace(/[^\p{L}\s]/gu, " ").trim().split(/\s+/); return /[a-z]/i.test(name) ? (w.length > 1 ? w.map((x) => x[0]).join("").slice(0, 3) : w[0].slice(0, 3)).toUpperCase() : (w.at(-1) || "").replace(/^ال(?=\p{L}{2})/u, "").slice(0, 5); };

/* ---------- 📂 الفهرس: نظري / عملي ← المادة ← لستة مرقمة، وضغطة وحدة على المحاضرة تفتح ملزمتها ---------- */
// (اقتراح طالب: مثل قائمة قنوات الملازم بالتليكرام) — نفس قوائم المحاضرات المحفوظة بالتلفون، فما يزيد قراءات على صفحة المادة
function goFx(s, k) {
  fx = s ? { s, k: k || null } : { s: null };
  LS(FXK, "1");
  try { history.pushState({ lec: 1 }, ""); } catch {}
  renderLectures(V).then(() => scrollTo({ top: 0 }));
}
function drawFx(v) { return fx && fx.s ? drawFxList(v) : drawFxMenu(v); }
function drawFxMenu(v, again = false) {
  SUBJ.forEach((s) => { if (!H[s.id]) H[s.id] = cache[s.id] || cachedLectures(s.id) || null; });
  const blk = (k) => {
    // مادة قائمتها ما وصلت بعد: تبين مرة وحدة (تحت النظري) بعددها الكلي، وإذا صفر ما تبين
    const its = SUBJ.map((s) => ({ s, L: H[s.id] ? vis(H[s.id]).filter((l) => l.kind === k) : null }))
      .filter((x) => (x.L ? x.L.length : k === "theory" && totals[x.s.id] !== 0));
    return its.length ? `<div class="fx-blk"><div class="lk-h"><h3>${KINDS[k]}</h3><small>${pl(its.length, "مادة")}</small></div>
      <div class="lk-group">${its.map(({ s, L }) => {
        const n = L ? L.length : totals[s.id], d = L ? L.filter((l) => done.has(l.id)).length : 0, nw = L ? L.filter(isNew).length : 0;
        return `<button class="fx-it c${subjIdx(s.id)}" data-fs="${esc(s.id)}" data-fk="${k}">
          <span class="lk-mono" dir="auto">${esc(monoOf(s))}</span>
          <span class="fx-nm"><b dir="auto">${esc(s.name)}</b><small>${n == null ? "…" : pl(n, "محاضرة")}${d ? ` · خلصت ${d}` : ""}</small></span>
          ${nw ? `<span class="lk-dot">${nw} جديد</span>` : ""}<span class="fx-go">${I.go}</span></button>`;
      }).join("")}</div></div>` : "";
  };
  const body = blk("theory") + blk("practical");
  v.innerHTML = `<section class="lk lk-fx">
    <button class="lk-back" id="fx-back">${I.back}<span>المحاضرات</span></button>
    <header class="fx-hd"><span class="fx-ic">${sv(`<path d="M3.5 7.2a1.7 1.7 0 0 1 1.7-1.7h4.2l2 2.1h7.4a1.7 1.7 0 0 1 1.7 1.7v8.5a1.7 1.7 0 0 1-1.7 1.7H5.2a1.7 1.7 0 0 1-1.7-1.7z"/><path d="M8 12.6h8M8 15.6h5"/>`, 24)}</span>
      <div><h2>الفهرس</h2><p>اختار المادة، وضغطة على المحاضرة تفتح ملزمتها</p></div></header>
    ${body || `<div class="lk-empty"><b>ماكو محاضرات منشورة بعد</b><span>أول ما تنرفع تبين هنا</span></div>`}</section>`;
  $("#fx-back", v).onclick = backHome;
  $$("[data-fs]", v).forEach((b) => (b.onclick = () => goFx(b.dataset.fs, b.dataset.fk)));
  // القوائم اللي مو بالتلفون: نفس تحميل صفحة المحاضرات (الكاش ← النسخة الثابتة)، مرة وحدة
  if (!again && SUBJ.some((s) => !H[s.id])) loadHome().then(() => { if (V === v && document.body.contains(v) && fx && !fx.s) drawFxMenu(v, true); });
}
async function drawFxList(v) {
  const s = SUBJ.find((x) => x.id === fx.s);
  if (!s) { fx = { s: null }; return drawFxMenu(v); }
  if (!cache[s.id]) {
    if (!v.querySelector(".lk-fx")) v.innerHTML = `<div class="skel"></div>`;
    try { cache[s.id] = await getLecturesOf(s.id); } catch (e) { console.error(e); cache[s.id] = H[s.id] || []; toast("تعذر تحميل المحاضرات", "err"); }
    if (!fx || fx.s !== s.id || V !== v) return; // طلع قبل ما يخلص التحميل
  }
  const all = vis(cache[s.id]), K = { theory: all.filter((l) => l.kind === "theory"), practical: all.filter((l) => l.kind === "practical") };
  if (!fx.k || (!K[fx.k].length && K[fx.k === "theory" ? "practical" : "theory"].length)) fx.k = K.theory.length || !K.practical.length ? "theory" : "practical";
  v.innerHTML = `<section class="lk lk-fx c${subjIdx(s.id)}">
    <button class="lk-back" id="fx-back">${I.back}<span>الفهرس</span></button>
    <header class="fx-lh"><span class="lk-mono lg" dir="auto">${esc(monoOf(s))}</span><div class="lk-ht"><h2 dir="auto">${esc(s.name)}</h2><p id="fx-meta"></p></div></header>
    ${K.theory.length && K.practical.length ? `<div class="lk-kinds" role="tablist">${["theory", "practical"].map((k) => `<button role="tab" aria-selected="${k === fx.k}" class="${k === fx.k ? "on" : ""}" data-xk="${k}">${KINDS[k]} <em>${K[k].length}</em></button>`).join("")}</div>` : ""}
    <div id="fxlist" class="fx-list"></div></section>`;
  $("#fx-back", v).onclick = backHome;
  $$("[data-xk]", v).forEach((b) => (b.onclick = () => {
    if (!fx || fx.k === b.dataset.xk) return;
    fx.k = b.dataset.xk;
    $$("[data-xk]", v).forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b); });
    fillFx();
  }));
  fillFx();
}
function fillFx() {
  const el = V && $("#fxlist", V); if (!el || !fx || !fx.s) return;
  seenNow();
  const L = vis(cache[fx.s]).filter((l) => l.kind === fx.k), d = L.filter((l) => done.has(l.id)).length;
  const meta = $("#fx-meta", V); if (meta) meta.textContent = `${KINDS[fx.k]} · ${pl(L.length, "محاضرة")}${d ? ` · خلصت ${d}` : ""}`;
  if (!L.length) { el.innerHTML = `<div class="lk-empty"><b>ماكو محاضرات ${KINDS[fx.k]} بهالمادة بعد</b><span>أول ما تنرفع تبين هنا</span></div>`; return; }
  // نفس ترتيب صفحة المادة: الأقسام حسب أول محاضرة انضافت بيها، والمحاضرات بالرقم
  const secOrd = []; [...L].sort((x, y) => ordOf(x) - ordOf(y)).forEach((l) => { const k = (l.section || "").trim(); if (!secOrd.includes(k)) secOrd.push(k); });
  const sIdx = (k) => (k === "" ? 1e6 : secOrd.indexOf(k));
  const byNum = (x, y) => (x.number || 999) - (y.number || 999) || ordOf(x) - ordOf(y) || String(x.title).localeCompare(String(y.title));
  const G = new Map(); L.forEach((l) => { const k = (l.section || "").trim(); if (!G.has(k)) G.set(k, []); G.get(k).push(l); });
  const keys = [...G.keys()].sort((a, b) => sIdx(a) - sIdx(b)), heads = keys.length > 1 || keys[0] !== "";
  const nameOf = (k) => k || (fx.k === "practical" ? (keys.length > 1 ? "مختبرات أخرى" : "المختبرات") : "محاضرات أخرى");
  el.innerHTML = keys.map((k) => `${heads ? `<div class="fx-sh"><b dir="auto">${esc(nameOf(k))}</b><small>${G.get(k).length}</small></div>` : ""}<div class="lk-group">${G.get(k).sort(byNum).map(fxRow).join("")}</div>`).join("");
  bindFx(el);
}
const extName = (f) => { const t = String(f.label || ""); return /ppt|power/i.test(t) ? "PowerPoint" : /word|docx?/i.test(t) ? "Word" : /excel|xls/i.test(t) ? "Excel" : "ملف"; };
// صف الفهرس: الضغط على الصف = الملزمة مباشرة (أو صفحة المحاضرة إذا ملفها بعده) · الدائرة = «خلصتها» · 💬 = ملاحظات الدفعة
function fxRow(l) {
  const dn = done.has(l.id), f = fileLink(l), rd = !!f && rdOk(l), dc = rd ? DOCF.get(rdFid(f.url)) : null;
  const ft = !f ? `<span class="fx-f none">${I.clock}بعدها ما نزلت</span>`
    : rd ? `<span class="fx-f${dc && dc.ink ? " ink" : ""}">${dc && dc.ink ? I.pen : I.book}${dc && dc.ink ? "ملزمتي" : "الملزمة"}${dc && dc.local ? `<i class="fx-off" title="محفوظة بالتلفون — تنفتح بدون نت"></i>` : ""}</span>`
    : `<span class="fx-f ext">${I.ext}${esc(extName(f))}</span>`;
  return `<div class="lk-row fx-row ${dn ? "done" : ""} ${f ? "" : "nof"} ${JUST === l.id ? "pop" : ""}" data-fo="${esc(l.id)}" role="button" tabindex="0">
    <button class="lk-ck ${l.numTo ? "w" : ""}" data-done="${esc(l.id)}" aria-pressed="${dn}" aria-label="${dn ? "إلغاء «خلصتها»" : "تأشير «خلصتها»"}"><span class="n">${l.number ? esc(numLabel(l)) : "•"}</span><span class="c">${I.check}</span></button>
    <div class="lk-tx" data-arc="${esc(arcOf(l))}"><b dir="auto">${esc(l.title)}</b><small>${isNew(l) ? `<span class="lk-new">جديد</span>` : ""}${ft}</small></div>
    ${f ? `<button class="fx-nt" data-fn="${esc(l.id)}" aria-label="ملاحظات الدفعة على المحاضرة">${I.chat}</button>` : ""}
  </div>`;
}
function bindFx(el) {
  $$("[data-done]", el).forEach((b) => (b.onclick = (e) => { e.stopPropagation(); toggleDone(b.dataset.done); }));
  $$("[data-fn]", el).forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const l = findLec(b.dataset.fn); if (l) openLP(l, { focus: "notes" }); }));
  $$("[data-fo]", el).forEach((r) => {
    const go = (e) => {
      if (e.target.closest("button,a")) return;
      const l = findLec(r.dataset.fo); if (!l) return;
      if (!fileLink(l)) return openLP(l);
      openPdf(l);
      if (!rdOk(l)) setTimeout(fillFx, 400); // ملف برا «دفتري»: نشيل «جديد» (الملزمة تتحدث وحدها من تنسد)
    };
    r.onclick = go; r.onkeydown = (e) => { if (e.key === "Enter") go(e); };
  });
}

/* ---------- تحميل محاضرات المادة + اللي خلصها الطالب ---------- */
async function load(force = false) {
  if (cache[subj] && !force) return;
  try { cache[subj] = await getLecturesOf(subj, force); }
  catch (e) { console.error(e); cache[subj] = []; toast("تعذر تحميل المحاضرات", "err"); }
  (await doneSet()).forEach((id) => done.add(id));
}
const visible = () => (cache[subj] || []).filter((l) => isStaff() || targetsMe(l.target));
const canUp = () => isStaff() || (canLectures() && !!(S.pub && S.pub.upRelay));
const upOpts = (section = "") => ({ SUBJ, subj, kind, section, KINDS,
  sections: (sb, k) => [...new Set((cache[sb] || []).filter((l) => l.kind === k).map((l) => (l.section || "").trim()).filter(Boolean))],
  existing: (sb, k, sec) => (cache[sb] || []).filter((l) => l.kind === k && (l.section || "").trim() === sec),
  all: (sb) => cache[sb] || null, // 📤 الرفع الذكي: محاضرات المادة كلها (إذا محمّلة) حتى يعرف الأقسام والأرقام
  done: (sb, k) => { cache = {}; totals = {}; subj = sb; kind = k; renderLectures($("#view")); } });
// محاضرات بنفس الرقم بنفس القسم (مثلاً «Lec 1» فارغة من القائمة + «Lec 1» مرفوعة)
const dupNums = (L) => { const c = {}; L.forEach((l) => l.number && (c[l.number] = (c[l.number] || 0) + 1)); return Object.keys(c).filter((n) => c[n] > 1); };
async function mergeDups(L) {
  const ops = [];
  for (const n of dupNums(L)) {
    const o_ = (l) => l.order ?? l.createdAt ?? 0;
    const same = L.filter((l) => String(l.number) === n).sort((a, b) => o_(a) - o_(b));
    // نخلي الأقدم (حتى ما تضيع المساهمات وعلامات «خلصتها») وننقله روابط الباقي
    const keep = same[0], rest = same.slice(1);
    const links = [...(keep.links || [])]; rest.forEach((r) => (r.links || []).forEach((x) => { if (!links.some((y) => y.url === x.url)) links.push(x); }));
    const generic = /^(lec(ture)?|محاضرة)\s*\d+$/i.test((keep.title || "").trim());
    const better = rest.find((r) => !/^(lec(ture)?|محاضرة)\s*\d+$/i.test((r.title || "").trim()));
    ops.push({ op: "update", path: `lectures/${keep.id}`, data: { links: links.slice(0, 8), ...(generic && better ? { title: better.title.replace(/\s*\(\d+\)\s*$/, "") } : {}) } });
    rest.forEach((r) => ops.push({ op: "delete", path: `lectures/${r.id}` }));
  }
  if (!ops.length) return;
  try { await S.api.batch(ops); audit("lecture_merge", subj, `${ops.length} ops`); toast("اندمجت ✓"); cache = {}; totals = {}; renderLectures($("#view")); }
  catch (e) { console.error(e); toast("تعذر الدمج", "err"); }
}
export async function openUploadAt(s, k, section) { subj = s; kind = k || "theory"; await openUp(section || ""); }
const openUp = async (section) => { if (!cache[subj]) await load(); (await import("./upload.js")).openUpload(upOpts(section)); };

/* ---------- لصق كل الروابط مرة وحدة ---------- */
// يفهم ثلاث أشكال (وتكدر تخلطها):
//  1) روابط بس، رابط بكل سطر → تتوزع على المحاضرات بالترتيب (القسم الأول Lec 1، Lec 2…)
//  2) اسم قسم بسطر، وتحته روابطه → تتوزع على محاضرات هالقسم بالترتيب
//  3) «Hematology Lec 3 | الرابط» أو «Lec 3 | الرابط» تحت اسم القسم → يروح للمحاضرة بالضبط
function orderedLectures() {
  const ord = (l) => l.order ?? l.createdAt ?? 0;
  const L = visible().filter((l) => l.kind === kind);
  const secOrder = new Map();
  [...L].sort((a, b) => ord(a) - ord(b)).forEach((l) => { const k = (l.section || "").trim(); if (!secOrder.has(k)) secOrder.set(k, secOrder.size + (k ? 0 : 1000)); });
  return L.sort((a, b) => secOrder.get((a.section || "").trim()) - secOrder.get((b.section || "").trim()) || (a.number || 999) - (b.number || 999) || ord(a) - ord(b));
}
function mapLinks(txt, lecs) {
  const norm = (x) => String(x || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
  const secs = [...new Set(lecs.map((l) => (l.section || "").trim()).filter(Boolean))].sort((a, b) => b.length - a.length);
  const findSec = (t) => secs.find((x) => norm(t).startsWith(norm(x)) || norm(t) === norm(x));
  const out = [], bad = [], used = new Set();
  let cur = null, ptr = 0;
  const pool = () => (cur ? lecs.filter((l) => (l.section || "").trim() === cur) : lecs);
  const nextFree = () => { const P = pool(); while (ptr < P.length && used.has(P[ptr].id)) ptr++; return P[ptr++]; };
  txt.split("\n").map((x) => x.replace(/[\u200e\u200f]/g, "").trim()).filter(Boolean).forEach((line) => {
    const um = line.match(/https:\/\/\S+/); const url = um ? um[0].replace(/[),.]+$/, "") : "";
    const label = line.replace(/https:\/\/\S+/, "").replace(/[|•●▪\-–*:]+/g, " ").trim();
    if (!url) { const sc = findSec(label); if (sc) { cur = sc; ptr = 0; } else if (label) bad.push(`ما لگيت قسم باسم «${label}»`); return; }
    let target = null;
    if (label) {
      const sc = findSec(label) || cur, m = label.match(/(?:lec(?:ture)?|محاضرة|l)\s*(\d+)/i) || (findSec(label) ? null : label.match(/^(\d+)$/));
      if (sc && sc !== cur) { cur = sc; ptr = 0; }
      if (m) target = pool().find((l) => (l.number || 0) === +m[1] && !used.has(l.id)) || null;
      if (!target && m) { bad.push(`ما لگيت ${label}`); return; }
    }
    if (!target) target = nextFree();
    if (!target) { bad.push(`رابط زايد: ${url.slice(0, 40)}…`); return; }
    used.add(target.id); out.push({ l: target, url });
  });
  return { out, bad };
}
function openLinksPaste() {
  const lecs = orderedLectures();
  if (!lecs.length) return toast("ضيف المحاضرات أول (📋 لصق قائمة المادة)", "err");
  const b = openSheet(`<div class="form"><h2>🔗 لصق روابط ${esc(subjName(subj))} · ${KINDS[kind]}</h2>
    <p class="muted small">الصق كل الروابط مرة وحدة. تكدر تكتب اسم القسم بسطر وتحته روابطه، أو «Lec 3 | الرابط»، أو بس روابط ورا بعض وتتوزع بالترتيب. تشوف المعاينة قبل الحفظ.</p>
    <textarea id="lt" rows="10" dir="ltr" class="mynote" placeholder="Hematology&#10;https://drive.google.com/...  (Lec 1)&#10;https://drive.google.com/...  (Lec 2)&#10;&#10;Heart&#10;Lec 3 | https://t.me/..."></textarea>
    <div id="lprev"></div>
    <button class="btn primary block" id="lgo" disabled>حفظ الروابط</button></div>`);
  let res = { out: [], bad: [] };
  const cur = (l) => ((l.links || []).find((x) => linkKind(x.url) !== "yt") || {}).url || "";
  const prev = () => {
    res = mapLinks($("#lt", b).value, lecs);
    const ch = res.out.filter((x) => x.url !== cur(x.l));
    $("#lprev", b).innerHTML = res.out.length || res.bad.length ? `<div class="preview">
      <p><strong>${ch.length}</strong> رابط راح ينحفظ${res.out.length - ch.length ? ` · ${res.out.length - ch.length} نفس الموجود` : ""}</p>
      <div class="lmap">${res.out.map((x) => `<div class="${x.url === cur(x.l) ? "same" : cur(x.l) ? "repl" : "new"}"><span dir="auto">${esc(x.l.section ? x.l.section + " · " : "")}${esc(x.l.title)}</span><small dir="ltr">${esc(x.url.replace(/^https:\/\//, "").slice(0, 38))}…</small><b>${x.url === cur(x.l) ? "=" : cur(x.l) ? "↻ يبدّل" : "＋"}</b></div>`).join("")}</div>
      ${res.bad.length ? `<p class="bad">${res.bad.slice(0, 5).map(esc).join("<br>")}</p>` : ""}</div>` : "";
    $("#lgo", b).disabled = !ch.length;
  };
  $("#lt", b).oninput = prev;
  $("#lgo", b).onclick = async () => {
    const btn = $("#lgo", b); btn.disabled = true; btn.textContent = "جاري الحفظ…";
    const ops = res.out.filter((x) => x.url !== cur(x.l)).map(({ l, url }) => {
      const k = linkKind(url), keep = (l.links || []).filter((x) => k === "yt" ? x.url !== url : linkKind(x.url) === "yt");
      const links = k === "yt" ? [...(l.links || []).filter((x) => x.url !== url), { label: "فيديو", url }] : [{ label: "ملف المحاضرة", url }, ...keep];
      return { op: "update", path: `lectures/${l.id}`, data: { links: links.slice(0, 8), updatedAt: NOW, ...(k === "yt" ? {} : { fileAt: NOW }) } };
    });
    try { await S.api.batch(ops); audit("links_paste", subj, `${ops.length} رابط`); cache = {}; closeSheet(); toast(`انحفظت ${ops.length} رابط ✓`); renderLectures($("#view")); }
    catch (err) { console.error(err); toast("تعذر الحفظ", "err"); btn.disabled = false; btn.textContent = "حفظ الروابط"; }
  };
}

/* ---------- لصق قائمة المادة (نفس شكل منشور القناة) ---------- */
// السطر اللي يبدي بـ • أو - أو رقم = محاضرة، وغيره = اسم قسم. الأقسام الفارغة (مثل References) تنشال.
// رقم المحاضرة من عنوانها («Lec 4 -molecular-» = 4)، وإلا حسب الترتيب
const lecNo = (t, d) => { const m = String(t).match(/(?:lec(?:ture)?|محاضرة)\s*(\d+)/i); return m ? +m[1] : d; };
function parseMenu(txt) {
  const out = []; let cur = null;
  txt.split("\n").map((x) => x.replace(/\u200f|\u200e/g, "").trim()).filter(Boolean).forEach((line) => {
    const m = line.match(/^(?:[•●▪◦·\-–*]|\d+[.)-])\s*(.+)$/);
    if (m) {
      if (!cur) { cur = { name: "", lecs: [] }; out.push(cur); }
      const parts = m[1].split("|").map((x) => x.trim()), url = parts.length > 1 && /^https:\/\/\S+$/.test(parts.at(-1)) ? parts.pop() : "";
      cur.lecs.push({ t: parts.join(" | ").slice(0, 140), url });
    }
    else { cur = { name: line.slice(0, 80), lecs: [] }; out.push(cur); }
  });
  return out.filter((x) => x.lecs.length);
}
function openMenuPaste() {
  const b = openSheet(`<div class="form"><h2>لصق قائمة ${esc(subjName(subj))}</h2>
    <p class="muted small">انسخ منشور القائمة من القناة والصقه هنا. كل اسم قسم يصير قسم، وكل سطر يبدي بـ • يصير محاضرة بيه بالترتيب.</p>
    <label class="field"><span>النوع</span><div class="seg" id="mk">${Object.entries(KINDS).map(([k, t]) => `<button type="button" class="seg-b ${(kind || "theory") === k ? "on" : ""}" data-mk="${k}">${t}</button>`).join("")}</div></label>
    <textarea id="mt" rows="10" dir="ltr" class="mynote" placeholder="Cell Injury&#10;• Lec 1&#10;• Lec 2&#10;&#10;Inflammation&#10;• Lec 1"></textarea>
    <div id="mp"></div>
    <button class="btn primary block" id="mgo" disabled>إضافة</button></div>`);
  let mk = kind || "theory", parsed = [];
  $$("[data-mk]", b).forEach((x) => (x.onclick = () => { mk = x.dataset.mk; $$("[data-mk]", b).forEach((y) => y.classList.toggle("on", y === x)); prev(); }));
  const existing = () => new Map((cache[subj] || []).filter((l) => l.kind === mk).map((l) => [`${(l.section || "").trim()}|${l.title.trim()}`, l]));
  const hasFile = (l) => (l.links || []).some((x) => linkKind(x.url) !== "yt");
  const prev = () => {
    parsed = parseMenu($("#mt", b).value);
    const ex = existing();
    const total = parsed.reduce((a, x) => a + x.lecs.length, 0), skip = parsed.reduce((a, x) => a + x.lecs.filter((e) => ex.has(`${x.name}|${e.t}`)).length, 0);
    const upd = parsed.reduce((a, x) => a + x.lecs.filter((e) => e.url && ex.has(`${x.name}|${e.t}`) && !hasFile(ex.get(`${x.name}|${e.t}`))).length, 0);
    const withUrl = parsed.reduce((a, x) => a + x.lecs.filter((e) => e.url).length, 0);
    $("#mp", b).innerHTML = parsed.length ? `<div class="preview"><p><strong>${parsed.length}</strong> قسم · <strong>${total - skip}</strong> محاضرة جديدة${skip ? ` · ${skip} موجودة أصلاً (ما تتكرر)` : ""}${withUrl ? ` · ${withUrl} وياها رابط` : ""}${upd ? ` · ينضاف رابط لـ ${pl(upd, "محاضرة")} موجودة` : ""}${skip ? `<br><small class="muted">الأقسام الموجودة تترتب حسب هالقائمة</small>` : ""}</p>
      <div class="mp-list">${parsed.map((x, i) => `<span><b>${i + 1}</b> ${esc(x.name || "بدون اسم")} <em>${x.lecs.length}</em></span>`).join("")}</div></div>` : "";
    $("#mgo", b).disabled = !total;
  };
  $("#mt", b).oninput = prev;
  $("#mgo", b).onclick = async () => {
    const btn = $("#mgo", b); btn.disabled = true; btn.textContent = "جاري الإضافة…";
    const ex = existing(), base = Date.now(), ops = [];
    let k = 0;
    parsed.forEach((x) => x.lecs.forEach((e, i) => {
      k++; const old = ex.get(`${x.name}|${e.t}`);
      const link = e.url ? [{ label: linkKind(e.url) === "yt" ? "فيديو" : "ملف المحاضرة", url: e.url }] : [];
      if (old) {
        // القائمة الملصوقة هي المرجع للترتيب: الأقسام الموجودة تترتب حسبها
        const data = {};
        if (e.url && !hasFile(old)) { data.links = [...link, ...(old.links || [])].slice(0, 8); if (linkKind(e.url) !== "yt") data.fileAt = NOW; }
        if (old.order !== base + k) data.order = base + k;
        if (Object.keys(data).length) ops.push({ op: "update", path: `lectures/${old.id}`, data: { ...data, updatedAt: NOW } });
        return;
      }
      ops.push({ op: "set", path: `lectures/${S.api.newId("lectures")}`, data: { subject: subj, kind: mk, section: x.name, title: e.t, number: lecNo(e.t, i + 1), order: base + k, date: null, lecturer: "", links: link, target: "all", createdBy: S.user.uid, createdAt: NOW } });
    }));
    try {
      await S.api.batch(ops);
      audit("menu_import", subj, `${pl(parsed.length, "قسم")} · ${pl(ops.length, "محاضرة")}`); cache = {}; totals = {}; kind = mk; closeSheet(); toast(`تم ✓ (${ops.length} عملية)`); renderLectures($("#view"));
    } catch (err) { console.error(err); toast("تعذر الإضافة", "err"); btn.disabled = false; btn.textContent = "إضافة"; }
  };
}

/* ---------- روابط القسم دفعة وحدة: رابط بكل سطر حسب ترتيب المحاضرات ---------- */
function openSectionLinks(sec) {
  const L = (cache[subj] || []).filter((l) => l.kind === kind && (l.section || "").trim() === sec).sort((a, b) => (a.number || 999) - (b.number || 999));
  const cur = (l) => ((l.links || []).find((x) => linkKind(x.url) !== "yt") || {}).url || "";
  const b = openSheet(`<form id="slf" class="form"><h2>روابط ${esc(sec)}</h2>
    <p class="muted small">الصق رابط كل محاضرة بسطر، بنفس الترتيب. (بالقناة: ضغطة طويلة على الملف ← Copy Link)</p>
    <div class="sl-rows">${L.map((l, i) => `<label class="field"><span dir="ltr">${esc(l.title)}</span><input data-i="${i}" dir="ltr" inputmode="url" value="${esc(cur(l))}" placeholder="https://t.me/..."></label>`).join("")}</div>
    <button class="btn primary block" type="submit">حفظ الروابط</button></form>`);
  $("#slf", b).onsubmit = async (e) => {
    e.preventDefault();
    const ops = [];
    for (const inp of $$("[data-i]", b)) {
      const l = L[+inp.dataset.i], url = inp.value.trim();
      if (url && !/^https:\/\/\S+$/.test(url)) return toast(`رابط ${l.title} لازم يبدأ بـ https://`, "err");
      if (url === cur(l)) continue;
      const others = (l.links || []).filter((x) => linkKind(x.url) === "yt");
      ops.push({ op: "update", path: `lectures/${l.id}`, data: { links: url ? [{ label: "ملف المحاضرة", url }, ...others] : others, updatedAt: NOW, ...(url ? { fileAt: NOW } : {}) } });
    }
    if (!ops.length) return closeSheet();
    try { await S.api.batch(ops); audit("section_links", subj, `${sec} · ${ops.length}`); cache = {}; closeSheet(); toast(`انحفظت ${ops.length} رابط`); renderLectures($("#view")); }
    catch (err) { console.error(err); toast("تعذر الحفظ", "err"); }
  };
}
const sectionsOf = () => [...new Set((cache[subj] || []).filter((l) => !kind || l.kind === kind).map((l) => (l.section || "").trim()).filter(Boolean))];

/* ---------- قسم جديد بضغطة: اسم القسم + سطر لكل محاضرة ---------- */
function openSectionAdd() {
  const b = openSheet(`<form id="saf" class="form"><h2>قسم جديد · ${esc(subjName(subj))} ${KINDS[kind]}</h2>
    <label class="field"><span>اسم القسم</span><input name="name" required maxlength="80" placeholder="Cell Injury" dir="auto"></label>
    <label class="field"><span>المحاضرات <em>(سطر لكل محاضرة: العنوان | الرابط — الرابط اختياري)</em></span>
      <textarea name="rows" rows="6" dir="ltr" placeholder="Lec 1 | https://t.me/mucom50/123&#10;Lec 2 | https://t.me/mucom50/124&#10;Lec 3&#10;Lec 4"></textarea></label>
    <p class="muted small">تترقّم تلقائياً 1، 2، 3… حسب الترتيب. تكدر بعدين تفتح كل محاضرة وتعدّلها.</p>
    <button class="btn primary block" type="submit">إضافة القسم</button></form>`);
  const f = $("#saf", b);
  f.onsubmit = async (e) => {
    e.preventDefault();
    const name = f.name.value.trim(); if (!name) return toast("اكتب اسم القسم", "err");
    const lines = f.rows.value.split("\n").map((x) => x.trim()).filter(Boolean);
    if (!lines.length) return toast("اكتب محاضرة وحدة على الأقل", "err");
    const recs = lines.map((line, i) => {
      const parts = line.split("|").map((x) => x.trim()); const url = parts.length > 1 ? parts.at(-1) : (/^https:\/\//.test(parts[0]) ? parts[0] : "");
      const title = parts.length > 1 ? parts.slice(0, -1).join(" ") : (url ? `Lec ${i + 1}` : parts[0]);
      return { title: title.slice(0, 140), url };
    });
    if (recs.some((r) => r.url && !/^https:\/\/\S+$/.test(r.url))) return toast("كل رابط لازم يبدأ بـ https://", "err");
    const btn = f.querySelector("[type=submit]"); btn.disabled = true;
    const base = Date.now();
    try {
      await S.api.batch(recs.map((r, i) => ({ op: "set", path: `lectures/${S.api.newId("lectures")}`, data: { subject: subj, kind, section: name, title: r.title, number: lecNo(r.title, i + 1), order: base + i, date: null, lecturer: "", links: r.url ? [{ label: linkKind(r.url) === "yt" ? "فيديو" : "ملف المحاضرة", url: r.url }] : [], target: "all", createdBy: S.user.uid, createdAt: NOW } })));
      audit("section_create", subj, `${name} · ${recs.length}`); cache = {}; totals = {}; openSecs.add(subj + kind + name); closeSheet(); toast(`انضاف القسم (${pl(recs.length, "محاضرة")})`); renderLectures($("#view"));
    } catch (err) { console.error(err); toast("تعذر الإضافة", "err"); btn.disabled = false; }
  };
}
async function renameSection(old) {
  const b = openSheet(`<form id="rsf" class="form"><h2>تغيير اسم القسم</h2>
    <label class="field"><span>الاسم الجديد</span><input name="n" maxlength="80" dir="auto" value="${esc(old)}"></label>
    <button class="btn primary block" type="submit">حفظ</button></form>`);
  $("#rsf", b).onsubmit = async (e) => {
    e.preventDefault(); const n = e.target.n.value.trim(); if (!n || n === old) return closeSheet();
    const L = (cache[subj] || []).filter((l) => l.kind === kind && (l.section || "").trim() === old);
    try { await S.api.batch(L.map((l) => ({ op: "update", path: `lectures/${l.id}`, data: { section: n, updatedAt: NOW } }))); audit("section_rename", subj, `${old} → ${n}`); cache = {}; closeSheet(); toast("تم"); renderLectures($("#view")); }
    catch (err) { console.error(err); toast("تعذر", "err"); }
  };
}

/* ---------- صفحة المادة: نظري / عملي بنفس الصفحة ---------- */
function drawSubject(v) {
  const all = visible(), K = { theory: all.filter((l) => l.kind === "theory"), practical: all.filter((l) => l.kind === "practical") };
  const other = (k) => (k === "theory" ? "practical" : "theory");
  if (!kind) kind = LS("mucom50.lk." + subj) || (K.theory.length || !K.practical.length ? "theory" : "practical");
  if (!K[kind]) kind = "theory";
  if (!K[kind].length && K[other(kind)].length && !canLectures()) kind = other(kind);
  const s = SUBJ.find((x) => x.id === subj) || {}, both = (K.theory.length && K.practical.length) || canLectures();
  v.innerHTML = `<section class="lk lk-subj c${subjIdx(subj)}">
    <button class="lk-back" id="lk-back">${I.back}<span>المواد</span></button>
    <header class="lk-hero">
      <span class="lk-mono lg" dir="auto">${esc(monoOf(s))}</span>
      <div class="lk-ht"><h2 dir="auto">${esc(s.name || subjName(subj))}</h2><p id="lk-hs"></p></div>
      <div class="ring sm lk-ring" id="lk-ring" style="--p:0"><b>0%</b></div>
    </header>
    ${s.note ? `<p class="lk-note">${I.info}<span dir="auto">${esc(s.note)}</span></p>` : ""}
    ${resOf(s).length ? `<div class="lk-res" aria-label="مصادر موثوقة"><span class="lk-rl">${I.lib}<b>مصادر</b></span>${resOf(s).map((r) => `<a class="lk-rs" href="${esc(safeHref(r.u))}" target="_blank" rel="noopener"><b dir="auto">${esc(r.t)}</b><small dir="auto">${esc(r.d || "")}</small></a>`).join("")}</div>` : ""}
    ${both ? `<div class="lk-kinds" role="tablist">${["theory", "practical"].map((k) => `<button role="tab" aria-selected="${k === kind}" class="${k === kind ? "on" : ""}" data-k="${k}">${KINDS[k]} <em>${K[k].length}</em></button>`).join("")}</div>` : ""}
    ${canLectures() ? `<div class="lk-staff">${canUp() ? `<button class="btn sm primary" id="lec-up">📤 رفع ملازم</button>` : ""}<button class="btn sm" id="lk-tools">${I.more} أدوات المادة</button></div>` : ""}
    <div id="lk-next"></div>
    <div class="lk-tools">
      <label class="lk-search sm">${I.search}<input id="lq" type="search" enterkeyhint="search" autocomplete="off" placeholder="ابحث بالعنوان أو القسم أو الرقم" value="${esc(q)}"></label>
      <div class="lk-chips" id="lk-chips" role="tablist"></div>
    </div>
    <div id="llist"></div></section>`;
  $("#lk-back", v).onclick = backHome;
  $$("[data-k]", v).forEach((b) => (b.onclick = () => {
    if (kind === b.dataset.k) return;
    kind = b.dataset.k; LS("mucom50.lk." + subj, kind); filter = "all";
    $$("[data-k]", v).forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b); });
    draw();
  }));
  $("#lq", v).oninput = (e) => { q = e.target.value.trim(); draw(); };
  const up = $("#lec-up", v); if (up) up.onclick = () => openUp("");
  const tl = $("#lk-tools", v); if (tl) tl.onclick = toolsMenu;
  draw();
}
function draw() {
  const el = $("#llist"); if (!el || !cache[subj] || !kind) return;
  seenNow();
  const every = visible(), all = every.filter((l) => l.kind === kind);
  // البطل: تقدّم المادة كلها
  const dA = every.filter((l) => done.has(l.id)).length, pA = every.length ? Math.round((dA / every.length) * 100) : 0;
  const hs = $("#lk-hs"), rg = $("#lk-ring");
  if (hs) hs.innerHTML = every.length ? `${pl(every.length, "محاضرة")}${dA ? ` · خلصت ${dA}` : ""}${isStaff() ? " " + upChip(every) : ""}` : "ماكو محاضرات بعد";
  const sec0 = el.closest(".lk-subj"); if (sec0) sec0.classList.toggle("none", !every.length); // مادة بدون محاضرات: لا نسبة ولا بحث
  if (rg) { rg.style.setProperty("--p", pA); rg.innerHTML = `<b>${pA}%</b>`; }
  // ترتيب الأقسام حسب أول محاضرة انضافت بيها، والمحاضرات بالرقم
  const secOrd = []; [...all].sort((x, y) => ordOf(x) - ordOf(y)).forEach((l) => { const k = (l.section || "").trim(); if (!secOrd.includes(k)) secOrd.push(k); });
  const sIdx = (k) => (k === "" ? 1e6 : secOrd.indexOf(k));
  const byNum = (x, y) => (x.number || 999) - (y.number || 999) || ordOf(x) - ordOf(y) || x.title.localeCompare(y.title);
  const sorted = [...all].sort((x, y) => sIdx((x.section || "").trim()) - sIdx((y.section || "").trim()) || byNum(x, y));
  const next = sorted.find((l) => !done.has(l.id) && fileLink(l));
  const nx = $("#lk-next");
  if (nx) {
    nx.innerHTML = next ? `<div class="lk-next" data-l="${esc(next.id)}" role="button" tabindex="0"><span class="lk-nl"><small>التالية</small><b dir="auto">${next.number ? esc(numLabel(next)) + " · " : ""}${esc(next.title)}</b>${next.section ? `<em dir="auto">${esc(next.section)}</em>` : ""}</span>
        <button class="lk-pdf gold" data-rdl="${esc(next.id)}" data-fid="${esc(rdFid((fileLink(next) || {}).url))}">${I.book}<span>${rdOk(next) ? "الملزمة" : "الملف"}</span></button></div>`
      : all.length && all.every((l) => done.has(l.id)) ? `<div class="lk-next fin"><span>🎉</span><b>خلصت كل ${KINDS[kind]} هالمادة — كفو</b></div>` : "";
    bindRows(nx); marks(nx);
  }
  // الفلاتر
  const nNew = all.filter(isNew).length, nInk = all.filter(inkOf).length, nTodo = all.filter((l) => !done.has(l.id)).length;
  if ((filter === "new" && !nNew) || (filter === "ink" && !nInk)) filter = "all";
  const C = [["all", "الكل", all.length], ["todo", "ما خلصتها", nTodo], nNew && ["new", "جديد", nNew], nInk && ["ink", "كتبت عليها", nInk]].filter(Boolean);
  const ch = $("#lk-chips");
  if (ch) {
    ch.innerHTML = all.length ? C.map(([k, t, n]) => `<button role="tab" aria-selected="${k === filter}" class="${k === filter ? "on" : ""} ${k}" data-f="${k}">${k === "ink" ? I.pen : ""}${t}<b>${n}</b></button>`).join("") : "";
    $$("[data-f]", ch).forEach((b) => (b.onclick = () => { filter = b.dataset.f; draw(); }));
  }
  let list = all;
  if (filter === "todo") list = list.filter((l) => !done.has(l.id));
  if (filter === "new") list = list.filter(isNew);
  if (filter === "ink") list = list.filter(inkOf);
  // البحث يشمل اسم القسم، وكل كلمة لوحدها (wbc disorder ← WBC Disorders)
  if (q) { const ws = nz(q).split(" ").filter(Boolean); list = list.filter((l) => matches(l, ws)); }
  if (!list.length) {
    el.innerHTML = `<div class="lk-empty">${all.length ? `<b>${q ? "ماكو نتائج" : filter === "todo" ? "خلصتها كلها 🔥" : "ماكو شي هنا"}</b>${q ? `<span>جرّب كلمة ثانية</span>` : ""}` : `<b>ماكو محاضرات ${every.length ? KINDS[kind] + " " : ""}بهالمادة بعد</b>${canLectures() ? `<span>ارفع الملازم أو الصق قائمة المادة من «أدوات المادة»</span>` : `<span>أول ما تنرفع تبين هنا</span>`}`}</div>`;
    return;
  }
  const groups = new Map();
  [...list].sort((x, y) => ordOf(x) - ordOf(y)).forEach((l) => { const k = (l.section || "").trim(); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(l); });
  const keys = [...groups.keys()].sort((x, y) => sIdx(x) - sIdx(y));
  const forced = !!q || filter !== "all" || keys.length === 1, nextSec = next ? (next.section || "").trim() : keys[0];
  const isOpen = (k) => { const key = subj + kind + k; return forced || openSecs.has(key) || (!shutSecs.has(key) && k === nextSec); };
  el.innerHTML = keys.map((k, gi) => {
    const L = groups.get(k).sort(byNum), full = all.filter((l) => (l.section || "").trim() === k);
    const dn = full.filter((l) => done.has(l.id)).length, pc = full.length ? Math.round((dn / full.length) * 100) : 0;
    const name = k || (kind === "practical" ? (keys.length > 1 ? "مختبرات أخرى" : "المختبرات") : "محاضرات أخرى");
    return `<section class="lk-sec ${isOpen(k) ? "open" : ""} ${pc === 100 ? "full" : ""}" style="--d:${Math.min(gi, 10) * 0.03}s" data-k="${esc(k)}">
      <div class="lk-sh"><button class="lk-st" data-sec="${esc(k)}" aria-expanded="${isOpen(k)}">
        <span class="lk-sn">${String(secOrd.includes(k) ? secOrd.indexOf(k) + 1 : gi + 1).padStart(2, "0")}</span>
        <span class="lk-stt"><b dir="auto">${esc(name)}</b><small>${pl(full.length, "محاضرة")}${isStaff() ? " " + upChip(full) : ""}</small></span>
        <span class="lk-sp"><span class="lk-spt">${pc === 100 ? I.check : `${dn}/${full.length}`}</span><span class="lk-spb"><i style="width:${pc}%"></i></span></span>
        <span class="lk-chev">${I.down}</span></button>
        ${canLectures() && k ? `<button class="lk-smore" data-smenu="${esc(k)}" aria-label="أدوات القسم">${I.more}${dupNums(full).length ? `<i class="lk-warn"></i>` : ""}</button>` : ""}</div>
      <div class="lk-group">${L.map((l) => row(l)).join("")}</div></section>`;
  }).join("");
  JUST = "";
  if (focusSec) { const t = [...$$(".lk-sec", el)].find((x) => x.dataset.k === focusSec); focusSec = ""; if (t) { t.classList.add("open", "flash"); setTimeout(() => t.scrollIntoView({ behavior: "smooth", block: "start" }), 120); } }
  $$("[data-sec]", el).forEach((h) => (h.onclick = () => {
    const key = subj + kind + h.dataset.sec, sec = h.closest(".lk-sec"), on = !sec.classList.contains("open");
    sec.classList.toggle("open", on); h.setAttribute("aria-expanded", on);
    if (on) { openSecs.add(key); shutSecs.delete(key); } else { openSecs.delete(key); shutSecs.add(key); }
  }));
  $$("[data-smenu]", el).forEach((x) => (x.onclick = () => secMenu(x.dataset.smenu, all.filter((l) => (l.section || "").trim() === x.dataset.smenu))));
  bindRows(el); marks(el);
}
// صف المحاضرة: الدائرة = رقمها وتأشير «خلصتها» · الضغط على الصف = صفحة المحاضرة · الزر = الملزمة مباشرة
function row(l, o = {}) {
  const dn = done.has(l.id), f = fileLink(l), nv = nVid(l);
  const meta = [o.ctx ? KINDS[l.kind] || "" : "", o.ctx && l.section ? esc(l.section) : "", l.lecturer ? esc(l.lecturer) : "", l.date ? shortDate(l.date) : ""].filter(Boolean).map((x) => `<bdi>${x}</bdi>`).join(" · ");
  const tags = `${isNew(l) ? `<span class="lk-new">جديد</span>` : ""}${l.target && l.target !== "all" ? `<span class="lk-tg">${esc(targetLabel(l.target))}</span>` : ""}${nv ? `<span class="lk-tv">${I.play}${nv}</span>` : ""}${l.ai ? `<span class="lk-ta" title="المساعد جاهز">${I.spark}</span>` : ""}`;
  return `<div class="lk-row ${dn ? "done" : ""} ${f ? "" : "nof"} ${JUST === l.id ? "pop" : ""}" data-l="${esc(l.id)}">
    <button class="lk-ck ${l.numTo ? "w" : ""}" data-done="${esc(l.id)}" aria-pressed="${dn}" aria-label="${dn ? "إلغاء «خلصتها»" : "تأشير «خلصتها»"}"><span class="n">${l.number ? esc(numLabel(l)) : "•"}</span><span class="c">${I.check}</span></button>
    <div class="lk-tx" data-arc="${esc(arcOf(l))}"><b dir="auto">${esc(l.title)}</b>${meta || tags ? `<small>${tags}${meta ? `<span>${meta}</span>` : ""}</small>` : ""}</div>
    ${f ? (rdOk(l) ? `<button class="lk-pdf" data-rdl="${esc(l.id)}" data-fid="${esc(rdFid(f.url))}" aria-label="افتح الملزمة">${I.book}<span>الملزمة</span></button>`
      : `<a class="lk-pdf ext" href="${esc(safeHref(f.url))}" target="_blank" rel="noopener" data-ext="${esc(l.id)}" aria-label="افتح الملف">${I.ext}<span>الملف</span></a>`)
      : `<span class="lk-pdf none">${I.clock}<span>بعده</span></span>`}
  </div>`;
}
function bindRows(el) {
  $$("[data-done]", el).forEach((b) => (b.onclick = (e) => { e.stopPropagation(); toggleDone(b.dataset.done); }));
  $$("[data-rdl]", el).forEach((b) => (b.onclick = (e) => { e.stopPropagation(); openPdf(findLec(b.dataset.rdl)); }));
  $$("[data-ext]", el).forEach((a) => (a.onclick = (e) => { e.stopPropagation(); const l = findLec(a.dataset.ext); if (l) pushRecent(l); }));
  $$(".lk-row[data-l],.lk-next[data-l]", el).forEach((r) => {
    const go = (e) => { if (e.target.closest("button,a")) return; const l = findLec(r.dataset.l); if (l) openLP(l); };
    r.onclick = go; r.onkeydown = (e) => { if (e.key === "Enter") go(e); };
  });
}
// الملزمة اللي بيها كتابتك تصير «ملزمتي» ✎، واللي محفوظة بالتلفون عليها نقطة (تنفتح بدون نت) — من التلفون، بدون قراءات
async function marks(el) {
  if (!el || !el.querySelector("[data-rdl][data-fid]")) return;
  await loadDocs();
  $$("[data-rdl][data-fid]", el).forEach((b) => {
    const d = DOCF.get(b.dataset.fid); if (!d) return;
    if (d.ink && !b.classList.contains("ink")) { b.classList.add("ink"); b.innerHTML = `${I.pen}<span>ملزمتي</span>`; }
    if (d.local) { b.classList.add("off"); b.title = "محفوظة بالتلفون — تنفتح بدون نت"; }
  });
}
async function toggleDone(id) {
  if (needMember()) return;
  const was = done.has(id);
  was ? done.delete(id) : done.add(id); JUST = id; redraw();
  try { await setDone(id, !was); }
  catch { was ? done.add(id) : done.delete(id); redraw(); toast("تعذر الحفظ", "err"); }
}
function refreshView() {
  if (!V || !document.body.contains(V)) return;
  if (fx) { if (fx.s && $("#fxlist", V)) fillFx(); else drawFx(V); }
  else if (level()) draw();
  else { fillHome(); if (hq) homeSearch(); }
}
const redraw = () => { refreshView(); JUST = ""; };

/* ---------- أدوات الكادر (بقائمة — حتى الصفحة تبقى نظيفة) ---------- */
function toolsMenu() {
  const b = openSheet(`<div class="lk-menu"><h2 dir="auto">أدوات ${esc(subjName(subj))}</h2><p class="muted small">${KINDS[kind]} · التغييرات تبين للطلاب خلال دقايق</p>
    <button data-a="menu">📋 لصق قائمة المادة <small>نفس منشور القناة</small></button>
    <button data-a="links">🔗 لصق الروابط <small>${KINDS[kind]} — كلها مرة وحدة</small></button>
    <button data-a="sec">＋ قسم جديد</button>
    <button data-a="add">＋ محاضرة</button>
    ${isStaff() ? `<button data-a="import">📥 استيراد من Excel</button>
    <button data-a="res">📚 مصادر المادة <small>${resOf(SUBJ.find((x) => x.id === subj)).length} رابط</small></button>
    <button data-a="note">ⓘ تنويه المادة <small>يبين فوك الصفحة وعلى بطاقتها</small></button>` : ""}</div>`);
  const A = { menu: openMenuPaste, links: openLinksPaste, sec: openSectionAdd, add: () => openLecture(), import: openImport, res: editRes, note: editNote };
  $$("[data-a]", b).forEach((x) => (x.onclick = () => A[x.dataset.a]()));
}
// الكادر (الممثل والمساعدين — قواعد subjects): المصادر والتنويه حقول بوثيقة المادة، وتبين للكل خلال دقايق (contentVer يرتفع وحده)
async function saveSubj(data, ok) {
  const s = SUBJ.find((x) => x.id === subj); if (!s) return;
  try { await S.api.update(`subjects/${subj}`, data); Object.assign(s, data); audit("subject_edit", subj, Object.keys(data).join(",")); closeSheet(); toast(ok); renderLectures($("#view")); }
  catch (e) { console.error(e); toast("تعذر الحفظ", "err"); }
}
function editRes() {
  const s = SUBJ.find((x) => x.id === subj) || {}, cur = resOf(s);
  const b = openSheet(`<form id="rsf" class="form"><h2>📚 مصادر ${esc(s.name || "")}</h2>
    <p class="muted small">سطر لكل مصدر: <b>الاسم | الرابط | وصف قصير</b>. لحد 6 — مواقع مجانية وقانونية بس.</p>
    <textarea name="t" rows="7" dir="ltr" class="mynote" placeholder="WebPath | https://webpath.med.utah.edu/ | صور + أسئلة">${esc(cur.map((r) => [r.t, r.u, r.d || ""].join(" | ")).join("\n"))}</textarea>
    <button class="btn primary block" type="submit">حفظ</button>
    ${Array.isArray(s.res) ? `<button class="btn block" type="button" id="rsd">رجّع المصادر الافتراضية</button>` : ""}</form>`);
  $("#rsf", b).onsubmit = (e) => {
    e.preventDefault();
    const L = e.target.t.value.split("\n").map((x) => x.trim()).filter(Boolean).map((line) => { const [t, u, ...d] = line.split("|").map((x) => x.trim()); return { t: (t || "").slice(0, 40), u: (u || "").slice(0, 300), d: d.join(" ").slice(0, 60) }; });
    if (L.length > 6) return toast("لحد 6 مصادر", "err");
    if (L.some((r) => !r.t || !/^https:\/\/[^\s"'<>]+$/.test(r.u))) return toast("كل سطر: الاسم | رابط يبدي بـ https://", "err");
    saveSubj({ res: L }, "انحفظت المصادر ✓");
  };
  const d = $("#rsd", b); if (d) d.onclick = () => saveSubj({ res: null }, "رجعت المصادر الافتراضية");
}
function editNote() {
  const s = SUBJ.find((x) => x.id === subj) || {};
  const b = openSheet(`<form id="snf" class="form"><h2>ⓘ تنويه ${esc(s.name || "")}</h2>
    <p class="muted small">جملة قصيرة تبين للطلاب فوك صفحة المادة وعلى بطاقتها. فرّغها حتى تنشال.</p>
    <textarea name="t" rows="3" maxlength="300" dir="auto" class="mynote" placeholder="مثلاً: المادة بدون فصليات — سعيها 30 نصف السنة + 70 نهائي">${esc(s.note || "")}</textarea>
    <button class="btn primary block" type="submit">حفظ</button></form>`);
  $("#snf", b).onsubmit = (e) => { e.preventDefault(); const t = e.target.t.value.trim().slice(0, 300); saveSubj({ note: t || null }, t ? "انحفظ التنويه ✓" : "انشال التنويه"); };
}
function secMenu(k, L) {
  const dups = dupNums(L).length, ai = L.filter((l) => l.ai).length;
  const b = openSheet(`<div class="lk-menu"><h2 dir="auto">${esc(k)}</h2><p class="muted small">${pl(L.length, "محاضرة")} · ${KINDS[kind]} ${upChip(L)}</p>
    ${dups ? `<button data-a="merge" class="warn">🧹 دمج المكرر (${dups})</button>` : ""}
    ${canUp() ? `<button data-a="up">📤 رفع لهالقسم</button>` : ""}
    <button data-a="links">🔗 روابط القسم</button>
    <button data-a="add">＋ محاضرة لهالقسم</button>
    <button data-a="prep">🧠 جهّز المساعد <small>${ai}/${L.length}</small></button>
    <button data-a="ren">✏️ تغيير اسم القسم</button></div>`);
  confirmClick($('[data-a="merge"]', b), async () => { closeSheet(); await mergeDups(L); }, "يدمج المحاضرات اللي إلها نفس الرقم — اضغط مرة ثانية");
  const A = { up: () => openUp(k), links: () => openSectionLinks(k), add: () => openLecture(null, k), ren: () => renameSection(k),
    prep: () => { closeSheet(); import("./lecai.js").then((m) => m.prepSection(L, () => draw())); } };
  $$("[data-a]:not([data-a=merge])", b).forEach((x) => (x.onclick = () => A[x.dataset.a]()));
}

/* ---------- إضافة / تعديل (الكادر) ---------- */
// الروابط: سطر لكل رابط — «الاسم | الرابط» أو الرابط وحده
const parseLinks = (txt) => txt.split("\n").map((s) => s.trim()).filter(Boolean).map((line) => {
  const m = line.split("|").map((x) => x.trim());
  const url = m.length > 1 ? m[m.length - 1] : m[0];
  const label = m.length > 1 ? m.slice(0, -1).join(" ") : /\.pdf($|\?)/i.test(url) ? "PDF" : /youtu|drive\.google\.com\/file/i.test(url) ? "فتح" : "رابط";
  return { label, url };
});
function openLecture(l = null, presetSection = "") {
  const b = openSheet(`<form id="lf" class="form"><h2>${l ? "تعديل محاضرة" : "محاضرة جديدة"}</h2>
    <div class="two">
      <label class="field"><span>المادة</span><select name="subject">${SUBJ.map((s) => `<option value="${esc(s.id)}" ${(l?.subject || subj) === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label>
      <label class="field"><span>النوع</span><select name="kind">${Object.entries(KINDS).map(([k, t]) => `<option value="${k}" ${(l?.kind || kind) === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>
    </div>
    <label class="field"><span>القسم <em>(مثل Cell Injury، Inflammation)</em></span><input name="section" list="secs" maxlength="80" dir="auto" value="${esc(l?.section ?? presetSection)}" placeholder="اختار قسم موجود أو اكتب جديد"><datalist id="secs">${sectionsOf().map((x) => `<option value="${esc(x)}">`).join("")}</datalist></label>
    <label class="field"><span>العنوان</span><input name="title" required maxlength="140" value="${esc(l?.title || "")}" placeholder="Lec 1 — Acute inflammation"></label>
    <div class="two">
      <label class="field"><span>رقم المحاضرة <em>(اختياري)</em></span><input name="number" type="text" maxlength="9" dir="ltr" placeholder="مثل 2 أو 2+3" value="${esc(numLabel(l) || "")}"></label>
      <label class="field"><span>التاريخ <em>(اختياري)</em></span><input name="date" type="date" value="${toLocalInput(l?.date)}"></label>
    </div>
    <label class="field"><span>المحاضِر <em>(اختياري)</em></span><input name="lecturer" maxlength="80" value="${esc(l?.lecturer || "")}"></label>
    <div class="field"><span>الملفات والروابط</span><div id="lnk-list" class="lnk-list"></div>
      <div class="lnk-act"><label class="btn sm file-btn">📤 رفع ملف<input type="file" id="lnk-up" accept=".pdf,.ppt,.pptx,.doc,.docx,application/pdf" hidden></label><button type="button" class="btn sm" id="lnk-add">🔗 رابط</button></div>
      <small class="muted">🔄 يبدّل الملف بملف جديد · 🗑 يشيله من المحاضرة</small></div>
    <label class="field"><span>تخص</span><select name="target">${TARGETS.map((t) => `<option value="${t}" ${(l?.target || "all") === t ? "selected" : ""}>${targetLabel(t)}</option>`).join("")}</select></label>
    ${l || !isStaff() ? "" : `<label class="switch"><input type="checkbox" name="announce"><i></i><span>انشر تبليغ عنها بنفس الوقت</span></label>`}
    <button class="btn primary block" type="submit">حفظ</button>
    ${l ? `<button class="btn danger block" type="button" id="ldel">حذف</button>` : ""}</form>`);
  const f = $("#lf", b);
  // محرر الملفات: كل ملف سطر — تغيير الاسم، فتح، استبدال برفع ملف جديد، أو حذف
  let LK = (l?.links || []).map((x) => ({ ...x })), busy = false;
  const up = async (file, i) => {
    if (!canUp()) return toast("الرفع المباشر بعده ما مفعّل لرافعي الملازم — الممثل يفعّله من الإعدادات. هسة: ارفع الملف على Drive مالتك (أي شخص عنده الرابط) والصق الرابط", "err");
    const U = await import("./upload.js");
    if (!U.driveReady()) {
      toast("لازم تربط حساب الرفع أول (مرة كل ساعة) — بعدها ارجع للتعديل", "err");
      if (confirm("تريد تربط حساب الرفع هسه؟ (التعديلات الحالية اللي ما انحفظت تروح)")) U.connectDrive({ s: f.subject.value, k: f.kind.value, c: f.section.value.trim() });
      return;
    }
    busy = true; const sName = (SUBJ.find((x) => x.id === f.subject.value) || {}).name || "";
    const row = i == null ? null : $(`[data-row="${i}"]`, b); if (row) row.classList.add("up");
    try {
      const nl = await U.uploadFileTo(file, sName, f.section.value.trim(), (p) => { const bar = $("#lnk-bar", b); if (bar) bar.style.width = p * 100 + "%"; });
      if (i == null) { if (LK.length >= 8) return toast("حد أقصى 8 ملفات", "err"); LK.push(nl); }
      else LK[i] = { label: LK[i].label || nl.label, url: nl.url };
      toast(i == null ? "انرفع الملف ✓ لا تنسى «حفظ»" : "انبدل الملف ✓ لا تنسى «حفظ»");
    } catch (e) { console.error(e); toast("فشل الرفع: " + (e.message || ""), "err"); }
    finally { busy = false; drawLK(); }
  };
  const drawLK = () => {
    $("#lnk-list", b).innerHTML = (LK.length ? LK.map((x, i) => `<div class="lnk-row" data-row="${i}">
      <input data-lb="${i}" value="${esc(x.label || "")}" placeholder="الاسم (PDF، تسجيل…)" maxlength="40">
      <input data-u="${i}" dir="ltr" value="${esc(x.url || "")}" placeholder="https://…">
      <div class="lnk-b"><a class="btn sm ghost" href="${esc(safeHref(x.url))}" target="_blank" rel="noopener" title="فتح">↗</a>
      <label class="btn sm ghost" title="استبدال">🔄<input type="file" data-rep="${i}" accept=".pdf,.ppt,.pptx,.doc,.docx,application/pdf" hidden></label>
      <button type="button" class="btn sm ghost danger-t" data-dl="${i}" title="حذف">🗑</button></div></div>`).join("") : `<p class="muted small">ماكو ملفات — ارفع ملف أو ضيف رابط.</p>`) + `<div class="up-bar"><i id="lnk-bar" style="width:0"></i></div>`;
    $$("[data-lb]", b).forEach((x) => (x.oninput = () => (LK[+x.dataset.lb].label = x.value)));
    $$("[data-u]", b).forEach((x) => (x.oninput = () => (LK[+x.dataset.u].url = x.value.trim())));
    $$("[data-dl]", b).forEach((x) => (x.onclick = () => { LK.splice(+x.dataset.dl, 1); drawLK(); }));
    $$("[data-rep]", b).forEach((x) => (x.onchange = (e) => { const fl = e.target.files[0]; if (fl) up(fl, +x.dataset.rep); }));
  };
  drawLK();
  $("#lnk-up", b).onchange = (e) => { const fl = e.target.files[0]; e.target.value = ""; if (fl) up(fl, null); };
  $("#lnk-add", b).onclick = () => { if (LK.length >= 8) return toast("حد أقصى 8", "err"); LK.push({ label: "", url: "" }); drawLK(); const last = $$("[data-u]", b).at(-1); if (last) last.focus(); };
  f.onsubmit = async (e) => {
    e.preventDefault();
    if (busy) return toast("انتظر يخلص الرفع", "err");
    const links = LK.filter((x) => x.url).map((x) => ({ label: (x.label || "").trim() || "ملف", url: x.url.trim() }));
    if (links.some((x) => !/^https:\/\/\S+$/.test(x.url))) return toast("كل رابط لازم يبدأ بـ https://", "err");
    const data = { subject: f.subject.value, kind: f.kind.value, title: f.title.value.trim(), ...parseNum(f.number.value),
      date: ts(f.date.value ? new Date(f.date.value + "T09:00:00").getTime() : null), lecturer: f.lecturer.value.trim(), links: links.slice(0, 8), target: f.target.value, section: f.section.value.trim() };
    if (!l) data.order = Date.now();
    if (!data.title) return toast("اكتب العنوان", "err");
    if (!l && !data.number && data.section) { const same = (cache[data.subject] || []).filter((x) => x.kind === data.kind && (x.section || "") === data.section); data.number = Math.max(0, ...same.map((x) => x.number || 0)) + 1; }
    try {
      if (l) { const f0 = (x) => ((x.links || []).find((y) => linkKind(y.url) !== "yt") || {}).url || ""; await S.api.update(`lectures/${l.id}`, { ...data, updatedAt: NOW, ...(f0(data) && f0(data) !== f0(l) ? { fileAt: NOW } : {}) }); audit("lecture_edit", l.id, data.title); }
      else {
        const id = await S.api.add("lectures", { ...data, createdBy: S.user.uid, createdAt: NOW });
        audit("lecture_create", id, data.title);
        if (f.announce && f.announce.checked) {
          const sName = (SUBJ.find((s) => s.id === data.subject) || {}).name || "";
          await publish({ title: `${sName}: ${data.title}`, body: `انضافت محاضرة جديدة (${KINDS[data.kind]}${data.number ? ` · رقم ${numLabel(data)}` : ""}) — تلكاها بتبويب «المحاضرات».`, category: "lectures", target: data.target, links: links.map((x) => x.url), pinned: false, requireAck: false });
        }
      }
      cache = {}; totals = {}; closeSheet(); toast("تم الحفظ");
      if (fx) fx = { s: data.subject, k: data.kind }; else { subj = data.subject; kind = data.kind; } // من الفهرس: نبقى بالفهرس
      renderLectures($("#view"));
    } catch (err) { console.error(err); toast("تعذر الحفظ", "err"); }
  };
  confirmClick($("#ldel", b), async () => { await S.api.del(`lectures/${l.id}`); audit("lecture_delete", l.id, l.title); cache = {}; totals = {}; closeSheet(); renderLectures($("#view")); });
}

/* ---------- استيراد جماعي من Excel / CSV ---------- */
function openImport() {
  const b = openSheet(`<div class="form"><h2>استيراد محاضرات</h2>
    <p class="muted small">ملف بيه أعمدة: العنوان (مطلوب)، والقسم (مثل Cell Injury)، والرقم، والمحاضِر، والتاريخ (YYYY-MM-DD)، والنوع (نظري/عملي)، والرابط. كلها لنفس المادة.</p>
    <label class="field"><span>المادة</span><select id="isub">${SUBJ.map((s) => `<option value="${esc(s.id)}" ${s.id === subj ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label>
    <label class="btn file-btn block">اختر الملف<input type="file" id="ifile" accept=".csv,.xlsx,.xls,text/csv" hidden></label>
    <div id="iprev"></div></div>`);
  $("#ifile", b).onchange = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    let t; try { t = await readTable(file); } catch { return toast("تعذر قراءة الملف", "err"); }
    if (t.length < 2) return toast("الملف فارغ", "err");
    const h = t[0], rows = t.slice(1);
    const c = { title: guessCol(h, ["العنوان", "عنوان", "الموضوع", "title", "topic"]), number: guessCol(h, ["الرقم", "رقم", "no", "number", "#"]), lecturer: guessCol(h, ["المحاضر", "الاستاذ", "الدكتور", "lecturer", "dr"]), date: guessCol(h, ["التاريخ", "date"]), kind: guessCol(h, ["النوع", "type", "kind"]), link: guessCol(h, ["الرابط", "رابط", "link", "url"]), section: guessCol(h, ["القسم", "الفصل", "الباب", "section", "chapter", "unit"]) };
    if (c.title < 0) return toast("ما لكيت عمود العنوان", "err");
    const recs = rows.map((r) => {
      const g = (k) => (c[k] >= 0 ? String(r[c[k]] || "").trim() : "");
      const d = g("date"), url = g("link"), k = g("kind");
      return { section: g("section"), order: Date.now() + rows.indexOf(r), title: g("title"), number: parseInt(g("number"), 10) || null, lecturer: g("lecturer"),
        date: /^\d{4}-\d{2}-\d{2}/.test(d) ? new Date(d.slice(0, 10) + "T09:00:00").getTime() : null,
        kind: /عمل|prac|lab/i.test(k) ? "practical" : "theory", links: /^https:\/\//.test(url) ? [{ label: /\.pdf/i.test(url) ? "PDF" : "رابط", url }] : [] };
    }).filter((r) => r.title);
    $("#iprev", b).innerHTML = `<div class="preview"><p><strong>${recs.length}</strong> محاضرة · ${recs.filter((r) => r.kind === "practical").length} عملي</p>
      ${recs[0] ? `<p class="muted small">مثال: ${esc(recs[0].number ? recs[0].number + " · " : "")}${esc(recs[0].title)}${recs[0].lecturer ? " · " + esc(recs[0].lecturer) : ""}</p>` : ""}</div>
      <button class="btn primary block" id="igo">استيراد</button>`;
    $("#igo", b).onclick = async () => {
      const subject = $("#isub", b).value, btn = $("#igo", b); btn.disabled = true;
      try {
        await S.api.batch(recs.map((r) => ({ op: "set", path: `lectures/${S.api.newId("lectures")}`, data: { ...r, date: ts(r.date), subject, target: "all", createdBy: S.user.uid, createdAt: NOW } })));
        audit("lecture_import", subject, `${pl(recs.length, "محاضرة")}`); cache = {}; totals = {}; subj = subject; kind = null; closeSheet(); toast(`انستوردت ${recs.length}`); renderLectures($("#view"));
      } catch (err) { console.error(err); toast("تعذر الاستيراد", "err"); btn.disabled = false; }
    };
  };
}
