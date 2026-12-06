// «موادي» بدراستي: بطاقة لكل مادة تجمع السعي، الامتحان الجاي، الغيابات والتقدّم — وصفحة كاملة لكل مادة
import { S, getSubjects, getLecturesIn, getDone, currentStage, isStaff, targetsMe } from "./state.js";
import { $, $$, esc, openSheet, closeSheet, fmtDate } from "./ui.js";
import { gradeKit as G } from "./grades.js";
import { absenceAll } from "./absence.js";
import { examsFor, fmtExamWhen } from "./timetable.js";
import { openExamScope } from "./examscope.js";
import { setSubject } from "./lectures.js";
const safeHref = (u) => { const s = String(u || "").trim(); return /^https:\/\/[^\s"'<>]+$/.test(s) ? s : "#"; }; // 🛡️ نسخة محلية (مو import) — حتى ui.js قديم بالكاش ما يوكّف التطبيق

// المواد ومفاتيحها بكل مصدر (الدرجات بالإنگليزي، الغيابات بمعرّف، الامتحانات بأول كلمة من العنوان)
export const SUBJ = [
  { k: "pharmacology", en: "Pharmacology", ar: "الأدوية", abs: "pharma", ic: "💊", hue: 28 },
  { k: "pathology", en: "Pathology", ar: "الأمراض", abs: "patho", ic: "🔬", hue: 350 },
  { k: "microbiology", en: "Microbiology", ar: "الأحياء المجهرية", abs: "micro", ic: "🦠", hue: 150 },
  { k: "parasitology", en: "Parasitology", ar: "الطفيليات", abs: "para", ic: "🪱", hue: 85 },
  { k: "community medicine", en: "Community Medicine", ar: "طب المجتمع", abs: "community", ic: "🏘️", hue: 200 },
  { k: "internal medicine", en: "Internal Medicine", ar: "الباطنية", abs: "internal", ic: "🩺", hue: 230, note: "سعيها 30 نصف السنة + 70 نهائي — ماكو فصليات" },
  { k: "surgery", en: "Surgery", ar: "الجراحة", ic: "⚕️", hue: 270, note: "سعيها 30 نصف السنة + 70 نهائي — ماكو فصليات" }
];
const DAY = 864e5;
const exOf = (L, c) => L.filter((x) => (x.title || "").toLowerCase().startsWith(c.en.toLowerCase().split(" ")[0]));

export const collectSubjects = () => collect();
async function collect() {
  const [A, cfg, abs, ex, subs] = await Promise.all([
    G.allGrades().catch(() => []), G.assessCfg().catch(() => ({})), absenceAll().catch(() => []), examsFor().catch(() => []),
    getSubjects().then((l) => l.filter((x) => x.stage === currentStage())).catch(() => [])
  ]);
  let lec = [], done = new Set();
  try { lec = (await getLecturesIn(subs.map((x) => x.id))).filter((l) => isStaff() || targetsMe(l.target)); done = new Set(Object.keys((await getDone()).m)); } catch {}
  const sn = G.seen(), now = Date.now();
  return SUBJ.map((c) => {
    const g = A.filter((x) => G.skey(x.s.subject) === c.k);
    const mine = g.filter((x) => x.r);
    const conf = cfg[c.k];
    const saay = conf ? G.calcSaay(conf, mine.filter((x) => x.s.part)) : null;
    const exams = exOf(ex, c);
    const next = exams.find((x) => x.endAt >= now) || null;
    const a = abs.find((x) => x.s.id === c.abs) || null;
    const sub = subs.find((x) => (x.name || "").toLowerCase() === c.k);
    const L = sub ? lec.filter((l) => l.subject === sub.id) : [];
    return { c, g, mine, conf, saay, exams, next, a, sub, lec: L, fin: L.filter((l) => done.has(l.id)).length, fresh: g.filter((x) => (x.r || x.s.url) && !sn[x.s.id]).length };
  }).filter((x) => x.g.length || x.exams.length || x.a || x.sub);
}

const bar = (got, dec, tot) => `<div class="sy-bar"><i style="width:${(got / tot) * 100}%"></i><u style="width:${(dec / tot) * 100}%"></u></div>`;
const dleft = (t) => { const d = Math.ceil((t - Date.now()) / DAY); return d <= 0 ? "اليوم" : d === 1 ? "باجر" : `بعد ${d} يوم`; };

const ring = (p, inner) => `<div class="ms-ring" style="--p:${Math.max(0, Math.min(100, p))}"><span>${inner}</span></div>`;
export async function renderSubjects(el) {
  if (!el) return;
  let D; try { D = await collect(); } catch (e) { console.error(e); el.innerHTML = `<p class="muted small pad">تعذر التحميل</p>`; return; }
  if (!D.length) { el.innerHTML = `<p class="muted small pad">ماكو بيانات مواد بعد.</p>`; return; }
  el.innerHTML = `<div class="ms-grid">${D.map((d, i) => {
    const warn = d.a && d.a.st.lvl > 0, sy = d.saay && d.saay.decided ? d.saay : null;
    const chips = [d.next ? `<span>📝 ${dleft(d.next.at)}</span>` : "", d.a ? `<span class="${warn ? "bad" : ""}" title="حسب تسجيلك">✍️ ${d.a.n} غياب</span>` : "", d.lec.length ? `<span>📚 ${d.fin}/${d.lec.length}</span>` : ""].join("");
    return `<button class="ms ${warn ? "warn" : ""}" style="--h:${d.c.hue}" data-ms="${i}">
      <div class="ms-h"><span class="ms-ic">${d.c.ic}${d.fresh ? `<i class="ms-dot" title="جديد">${d.fresh}</i>` : ""}</span>${sy ? ring((sy.got / sy.total) * 100, `<b>${G.fmt(sy.got)}</b><small>/${G.fmt(sy.total)}</small>`) : ""}</div>
      <div class="ms-n"><b dir="ltr">${esc(d.c.en)}</b><small>${esc(d.c.ar)}${sy ? " · السعي" : d.mine.length ? ` · ${d.mine.length} نتيجة` : d.c.note ? " · بدون فصليات" : ""}</small></div>
      ${chips ? `<div class="ms-f">${chips}</div>` : ""}
    </button>`; }).join("")}</div>`;
  $$("[data-ms]", el).forEach((b) => (b.onclick = () => openSubject(D[+b.dataset.ms], () => renderSubjects(el))));
}

export function openSubject(d, refresh) {
  const c = d.c, now = Date.now(), sn = G.seen();
  const up = d.exams.filter((x) => x.endAt >= now), past = d.exams.filter((x) => x.endAt < now);
  const pc = d.lec.length ? Math.round((d.fin / d.lec.length) * 100) : 0, warn = d.a && d.a.st.lvl > 0;
  const gradeRow = (x, i) => { const r = x.r, s = x.s, p = r ? G.pctOf(s, r.mark) : null, [bt, bc] = p == null ? ["", ""] : G.band(p), fail = r && r.mark != null && r.mark < (s.pass ?? s.max / 2);
    return r ? `<button class="ms-g ${fail ? "fail" : ""}" data-gi="${i}"><span><strong>${esc(s.title)}</strong><small>${fmtDate(s.createdAt)}${bt ? ` · ${fail ? "راسب" : bt}` : ""}${!sn[s.id] ? ` <i class="gr-new">جديد</i>` : ""}</small></span><b class="${bc}">${r.mark != null ? G.fmt(r.mark) : esc(r.markText || "—")}${r.mark != null ? `<small>/${G.fmt(s.max)}</small>` : ""}</b></button>`
      : s.url ? `<a class="ms-g" href="${esc(safeHref(s.url))}" target="_blank" rel="noopener" data-seen="${esc(s.id)}"><span><strong>${esc(s.title)}</strong><small>📄 القائمة الرسمية</small></span><b>↗</b></a>`
      : `<div class="ms-g off"><span><strong>${esc(s.title)}</strong><small>نزلت بس اسمك مو بيها — راسل الممثلية إذا أديتها</small></span><b>—</b></div>`; };
  const exRow = (x) => `<button class="ms-g ${x.endAt < now ? "off" : ""}" data-ex="${d.exams.indexOf(x)}"><span><strong dir="ltr" style="text-align:right">${esc(x.title)}</strong><small>${esc(fmtExamWhen(x))}</small></span><b class="ms-when">${x.endAt < now ? "خلص" : dleft(x.at)}</b></button>`;
  const b = openSheet(`<div class="detail ms-d" style="--h:${c.hue}">
    <header class="ms-hero"><span class="ms-hic">${c.ic}</span><div><h2 dir="ltr">${esc(c.en)}</h2><p>${esc(c.ar)}</p></div></header>
    ${d.lec.length ? `<button class="ms-study" id="ms-study">⚡ ادرس ${esc(c.en)} بالزون<small>المساعد يرتّبلك خطة حسب المادة وامتحانك</small></button>` : ""}
    <div class="ms-stats">
      <button class="ms-st" id="ms-sy" ${d.saay ? "" : "disabled"}><small>السعي</small><b>${d.saay && d.saay.decided ? `${G.fmt(d.saay.got)}<i>/${G.fmt(d.saay.total)}</i>` : "—"}</b></button>
      <div class="ms-st"><small>الامتحان الجاي</small><b>${up[0] ? dleft(up[0].at) : "—"}</b></div>
      <div class="ms-st ${warn ? "bad" : ""}"><small>غيابك ✍️</small><b>${d.a ? d.a.n : "—"}</b></div>
    </div>
    ${c.note ? `<p class="ms-note">${esc(c.note)}</p>` : !d.conf ? `<p class="ms-note">تقسيم السعي لهالمادة بعده ما انعلن.</p>` : ""}
    ${d.saay && d.saay.decided ? `<section><h3>السعي لحد هسه</h3><button class="ms-sycard" id="ms-sy2"><div class="sy-bar"><i style="width:${(d.saay.got / d.saay.total) * 100}%"></i><u style="width:${(d.saay.decided / d.saay.total) * 100}%"></u></div><span>انحسب من ${G.fmt(d.saay.decided)} من ${G.fmt(d.saay.total)} · <u>التفاصيل</u></span></button></section>` : ""}
    <section><h3>الدرجات</h3>${d.g.length ? `<div class="ms-gl">${d.g.map(gradeRow).join("")}</div>` : `<p class="ms-empty">ماكو نتائج منشورة بعد — أول ما تنزل تطلعلك هنا.</p>`}</section>
    ${d.exams.length ? `<section><h3>الامتحانات</h3>${up.length ? `<div class="ms-gl">${up.map(exRow).join("")}</div>` : `<p class="ms-empty">ماكو امتحانات جاية.</p>`}${past.length ? `<details class="ms-past"><summary>السابقة (${past.length})</summary><div class="ms-gl">${past.reverse().map(exRow).join("")}</div></details>` : ""}</section>` : ""}
    ${d.a ? `<section><h3>الغيابات <small class="ms-tag">✍️ تسجيلك اليدوي</small></h3><div class="ms-ab ${warn ? "bad" : ""}"><b>${d.a.n}</b><span>${d.a.st.cur ? esc(d.a.st.cur.t) : "ماكو إنذار"}${d.a.st.next ? `<small>باقي ${d.a.st.left} على «${esc(d.a.st.next.t)}»</small>` : ""}</span></div>
      <p class="ms-hint">المنصة ما توصلها غياباتك من الكلية — سجّل كل غياب بنفسك حتى يبقى العدّاد صحيح. المعتمد هو سجل الفرع.</p><button class="btn block" id="ms-ab">✍️ سجّل أو عدّل غياباتي</button></section>` : ""}
    ${d.lec.length ? `<section><h3>المحاضرات</h3><div class="ms-ab"><b>${pc}%</b><span>خلصت ${d.fin} من ${d.lec.length}<small>${d.lec.length - d.fin ? `باقي ${d.lec.length - d.fin}` : "خلصت الكل 👏"}</small></span></div><button class="btn block" id="ms-lec">📚 افتح محاضرات المادة</button></section>` : ""}
  </div>`);
  const sy = () => d.saay && G.openSaay(d.conf, d.saay);
  ["#ms-sy", "#ms-sy2"].forEach((q) => { const e = $(q, b); if (e) e.onclick = sy; });
  { const st = $("#ms-study", b); if (st) st.onclick = () => { closeSheet(); setTimeout(() => import("./studio.js").then((m) => m.openStudio({ subject: c.k })), 240); }; }
  $$("[data-gi]", b).forEach((x) => (x.onclick = () => { const it = d.g[+x.dataset.gi]; G.markSeen(it.s.id); G.openGrade(it.s, it.r); refresh && refresh(); }));
  $$("[data-seen]", b).forEach((a) => a.addEventListener("click", () => { G.markSeen(a.dataset.seen); refresh && refresh(); }));
  $$("[data-ex]", b).forEach((x) => (x.onclick = () => openExamScope(d.exams[+x.dataset.ex], fmtExamWhen)));
  const ab = $("#ms-ab", b); if (ab) ab.onclick = () => { closeSheet(); import("./info.js").then((m) => m.openSec("absence")); };
  const lc = $("#ms-lec", b); if (lc) lc.onclick = () => { closeSheet(); setSubject(d.sub.id); const t = document.querySelector('[data-tab="lectures"]'); if (t) t.click(); };
}
