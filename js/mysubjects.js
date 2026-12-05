// «موادي» بدراستي: بطاقة لكل مادة تجمع السعي، الامتحان الجاي، الغيابات والتقدّم — وصفحة كاملة لكل مادة
import { S, getSubjects, getLecturesIn, getDone, currentStage, isStaff, targetsMe } from "./state.js";
import { $, $$, esc, openSheet, closeSheet, fmtDate } from "./ui.js";
import { gradeKit as G } from "./grades.js";
import { absenceAll } from "./absence.js";
import { examsFor, fmtExamWhen } from "./timetable.js";
import { openExamScope } from "./examscope.js";
import { setSubject } from "./lectures.js";

// المواد ومفاتيحها بكل مصدر (الدرجات بالإنگليزي، الغيابات بمعرّف، الامتحانات بأول كلمة من العنوان)
export const SUBJ = [
  { k: "pharmacology", en: "Pharmacology", ar: "الأدوية", abs: "pharma", ic: "💊" },
  { k: "pathology", en: "Pathology", ar: "الأمراض", abs: "patho", ic: "🔬" },
  { k: "microbiology", en: "Microbiology", ar: "الأحياء المجهرية", abs: "micro", ic: "🦠" },
  { k: "parasitology", en: "Parasitology", ar: "الطفيليات", abs: "para", ic: "🪱" },
  { k: "community medicine", en: "Community Medicine", ar: "طب المجتمع", abs: "community", ic: "🏘️" },
  { k: "internal medicine", en: "Internal Medicine", ar: "الباطنية", abs: "internal", ic: "🩺" }
];
const DAY = 864e5;
const exOf = (L, c) => L.filter((x) => (x.title || "").toLowerCase().startsWith(c.en.toLowerCase().split(" ")[0]));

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
  }).filter((x) => x.g.length || x.next || x.a || x.sub);
}

const bar = (got, dec, tot) => `<div class="sy-bar"><i style="width:${(got / tot) * 100}%"></i><u style="width:${(dec / tot) * 100}%"></u></div>`;
const dleft = (t) => { const d = Math.ceil((t - Date.now()) / DAY); return d <= 0 ? "اليوم" : d === 1 ? "باجر" : `بعد ${d} يوم`; };

export async function renderSubjects(el) {
  if (!el) return;
  let D; try { D = await collect(); } catch (e) { console.error(e); el.innerHTML = `<p class="muted small pad">تعذر التحميل</p>`; return; }
  if (!D.length) { el.innerHTML = `<p class="muted small pad">ماكو بيانات مواد بعد.</p>`; return; }
  el.innerHTML = `<div class="ms-grid">${D.map((d, i) => {
    const warn = d.a && d.a.st.lvl > 0, ab = d.a ? d.a.n : 0;
    return `<button class="ms ${warn ? "warn" : ""}" data-ms="${i}">
      <div class="ms-h"><span class="ms-ic">${d.c.ic}</span><span class="ms-n"><b dir="ltr">${esc(d.c.en)}</b><small>${esc(d.c.ar)}</small></span>${d.fresh ? `<i class="ms-dot">${d.fresh}</i>` : ""}</div>
      ${d.saay && d.saay.decided ? `<div class="ms-sy"><span>السعي</span><b>${G.fmt(d.saay.got)}<small>/${G.fmt(d.saay.total)}</small></b></div>${bar(d.saay.got, d.saay.decided, d.saay.total)}` : d.mine.length ? `<div class="ms-sy"><span>${d.mine.length} نتيجة</span></div>` : `<div class="ms-sy muted"><span>ماكو درجات بعد</span></div>`}
      <div class="ms-f">${d.next ? `<span>📝 ${dleft(d.next.at)}</span>` : ""}${d.a ? `<span class="${warn ? "bad" : ""}">${warn ? "⚠️" : "✓"} ${ab} غياب</span>` : ""}${d.lec.length ? `<span>📚 ${d.fin}/${d.lec.length}</span>` : ""}</div>
    </button>`; }).join("")}</div>`;
  $$("[data-ms]", el).forEach((b) => (b.onclick = () => openSubject(D[+b.dataset.ms], () => renderSubjects(el))));
}

export function openSubject(d, refresh) {
  const c = d.c, now = Date.now();
  const up = d.exams.filter((x) => x.endAt >= now), past = d.exams.filter((x) => x.endAt < now);
  const pc = d.lec.length ? Math.round((d.fin / d.lec.length) * 100) : 0;
  const b = openSheet(`<div class="detail ms-d">
    <p class="muted small">${esc(c.ar)}</p><h2 dir="ltr" style="text-align:right">${c.ic} ${esc(c.en)}</h2>
    ${d.saay ? `<section><h3>🧮 السعي لحد هسه</h3><button class="sy" id="ms-sy"><b>${G.fmt(d.saay.got)}<small> / ${G.fmt(d.saay.total)}</small></b>${bar(d.saay.got, d.saay.decided, d.saay.total)}<small class="muted">انحسب من ${G.fmt(d.saay.decided)} درجة · اضغط للتفاصيل</small></button></section>`
      : d.conf ? "" : `<p class="muted small">تقسيم السعي لهالمادة بعده ما انعلن.</p>`}
    <section><h3>📊 الدرجات</h3>${d.g.length ? `<div class="ms-gl">${d.g.map((x, i) => { const r = x.r, s = x.s, p = r ? G.pctOf(s, r.mark) : null, [bt, bc] = p == null ? ["", ""] : G.band(p), fail = r && r.mark != null && r.mark < (s.pass ?? s.max / 2);
      return r ? `<button class="ms-g ${fail ? "fail" : ""}" data-gi="${i}"><span><strong>${esc(s.title)}</strong><small>${fmtDate(s.createdAt)}${!G.seen()[s.id] ? " · <i class='gr-new'>جديد</i>" : ""}</small></span><b class="${bc}">${r.mark != null ? G.fmt(r.mark) : esc(r.markText || "—")}${r.mark != null ? `<small>/${G.fmt(s.max)}</small>` : ""}</b></button>`
        : s.url ? `<a class="ms-g" href="${esc(s.url)}" target="_blank" rel="noopener" data-seen="${esc(s.id)}"><span><strong>${esc(s.title)}</strong><small>📄 القائمة الرسمية</small></span><b>↗</b></a>`
        : `<div class="ms-g off"><span><strong>${esc(s.title)}</strong><small>نزلت بس اسمك مو بيها — راسل الممثلية إذا أديتها</small></span><b>—</b></div>`; }).join("")}</div>` : `<p class="muted small">ماكو نتائج منشورة بعد.</p>`}</section>
    ${d.exams.length ? `<section><h3>📝 الامتحانات</h3><div class="ms-gl">${[...up, ...past.slice(-2)].map((x, i) => `<button class="ms-g ${x.endAt < now ? "off" : ""}" data-ex="${d.exams.indexOf(x)}"><span><strong dir="ltr" style="text-align:right">${esc(x.title)}</strong><small>${esc(fmtExamWhen(x))}</small></span><b>${x.endAt < now ? "خلص" : dleft(x.at)}</b></button>`).join("")}</div></section>` : ""}
    ${d.a ? `<section><h3>⚠️ الغيابات (المختبر)</h3><div class="ms-ab ${d.a.st.lvl ? "bad" : ""}"><b>${d.a.n}</b><span>${d.a.st.cur ? esc(d.a.st.cur.t) : "ماكو إنذار"}${d.a.st.next ? ` · باقي ${d.a.st.left} على «${esc(d.a.st.next.t)}»` : ""}</span></div><button class="btn sm block" id="ms-ab">سجّل أو عدّل غياباتي</button></section>` : ""}
    ${d.lec.length ? `<section><h3>📚 المحاضرات</h3><div class="ms-ab"><b>${pc}%</b><span>خلصت ${d.fin} من ${d.lec.length}</span></div><button class="btn sm block" id="ms-lec">افتح محاضرات المادة</button></section>` : ""}
  </div>`);
  const sy = $("#ms-sy", b); if (sy) sy.onclick = () => G.openSaay(d.conf, d.saay);
  $$("[data-gi]", b).forEach((x) => (x.onclick = () => { const it = d.g[+x.dataset.gi]; G.markSeen(it.s.id); G.openGrade(it.s, it.r); refresh && refresh(); }));
  $$("[data-seen]", b).forEach((a) => a.addEventListener("click", () => { G.markSeen(a.dataset.seen); refresh && refresh(); }));
  $$("[data-ex]", b).forEach((x) => (x.onclick = () => openExamScope(d.exams[+x.dataset.ex], fmtExamWhen)));
  const ab = $("#ms-ab", b); if (ab) ab.onclick = () => { closeSheet(); import("./info.js").then((m) => m.openSec("absence")); };
  const lc = $("#ms-lec", b); if (lc) lc.onclick = () => { closeSheet(); setSubject(d.sub.id); const t = document.querySelector('[data-tab="lectures"]'); if (t) t.click(); };
}
