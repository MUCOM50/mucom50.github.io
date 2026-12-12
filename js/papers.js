// 📜 أرشيف الامتحانات: أسئلة السنوات السابقة + الكوزات + الامتحانات الفصلية + تقييم الباثولوجي
// كل امتحان «ورقة» وحدة (qbank/pp__…) وبالفهرس ملخصها: النوع والسنة والعدد وبصمة كل سؤال (حتى نكشف المكرر بدون قراءات)
import { NOW } from "./data.js";
import { S, isStaff, isLeader, canLectures, audit, getLecturesOf, needMember } from "./state.js";
import { $, $$, esc, toast, openSheet, closeSheet, confirmClick } from "./ui.js";
import { quiz, parseQs, shuffle, getIndex, dropCache, qvOp, markQv, QE } from "./qbank.js";
// الليدر: رقم نسخة الورقة بنفس دفعة كتابتها أو مسحها (قواعد v6.3). الكادر: state.js يرفعه
const withQv = async (ops, id) => { if (isStaff()) return S.api.batch(ops); const v = Date.now(); try { await S.api.batch([...ops, qvOp(id, v)]); markQv(id, v); } catch { await S.api.batch(ops); } };

export const TYPES = {
  past: { n: "سنوات سابقة", one: "نهائي", i: "📜", d: "أسئلة امتحانات النهائي للسنين اللي فاتت" },
  mid: { n: "الامتحانات الفصلية", one: "فصلي", i: "🧪", d: "الفصلي الأول والثاني" },
  quiz: { n: "الكوزات", one: "كوز", i: "📝", d: "كوزات النظري والعملي" },
  assess: { n: "التقييم", one: "تقييم", i: "🩺", d: "أسئلة التقييم" }
};
const KN = { theory: "نظري", practical: "عملي" };
const canEdit = () => isStaff() || isLeader() || canLectures();
const isPatho = (s) => /patho|باثو|أمراض|امراض/i.test(s);
const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
const TTL = 3 * 36e5;
const L = ["A", "B", "C", "D", "E", "F"];

/* ---------- بصمة السؤال: نفس السؤال بسنتين = نفس البصمة (حتى لو تغيّرت الفواصل أو الحروف الكبيرة) ---------- */
const norm = (t) => String(t || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").replace(/\b(the|a|an|of|is|are|which|following|most|likely|all|except)\b/g, " ").replace(/\s+/g, " ").trim().slice(0, 160);
export const fp = (t) => { let h = 5381; const x = norm(t); for (let i = 0; i < x.length; i++) h = ((h << 5) + h + x.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };

/* ---------- قراءة وكتابة ---------- */
const papersOf = (idx, subj) => Object.entries(idx.papers || {}).filter(([, p]) => p.s === subj).map(([id, p]) => ({ id, ...p }))
  .sort((a, b) => String(b.y).localeCompare(String(a.y)) || String(a.ti).localeCompare(String(b.ti)));
const label = (p) => `${p.ti || TYPES[p.t]?.one || ""}${p.y ? " " + p.y : ""}`.trim();
async function getPaper(id, force = false) {
  const c = LS("mucom50.qb." + id);
  if (!force && c && Date.now() - c.t < TTL) return c.d;
  const d = (!force && (await import("./static.js").then((m) => m.staticQDoc(id)).catch(() => null))) || (await S.api.get(`qbank/${id}`).catch(() => null)) || { qs: [] };
  LS("mucom50.qb." + id, { t: Date.now(), d }); return d;
}
// كم ورقة ثانية بنفس المادة بيها نفس السؤال
function repMap(idx, subj) {
  const m = {}; papersOf(idx, subj).forEach((p) => (p.fp || []).forEach((f) => { (m[f] = m[f] || new Set()).add(p.id); }));
  return m;
}
const repOf = (m, f, pid) => (m[f] ? [...m[f]].filter((x) => x !== pid).length : 0);

async function savePaper(id, meta, qs) {
  qs.forEach((q) => { q.fp = fp(q.q); });
  if (JSON.stringify(qs).length > 900000) throw new Error("الورقة وصلت الحد الأعلى");
  const idx = await getIndex(true);
  const sc = {}; qs.forEach((q) => q.sec && (sc[q.sec] = (sc[q.sec] || 0) + 1));
  const papers = { ...(idx.papers || {}) };
  papers[id] = { s: meta.subject, t: meta.type, y: meta.year || "", ti: meta.title || "", k: meta.kind || "theory", m: +meta.minutes || 0, n: qs.length, fp: qs.map((q) => q.fp), sc, at: Date.now() };
  await withQv([
    { op: "set", path: `qbank/${id}`, data: { ...meta, paper: true, qs, updatedAt: NOW } },
    { op: "set", path: "qbank/_index", data: { subjects: idx.subjects || {}, papers, updatedAt: NOW } }
  ], id);
  dropCache(id); LS("mucom50.qb." + id, { t: Date.now(), d: { ...meta, paper: true, qs } });
  audit("paper_save", id, `${label(papers[id])}: ${qs.length}`);
  return papers[id];
}
async function deletePaper(id) {
  const idx = await getIndex(true); const papers = { ...(idx.papers || {}) }; delete papers[id];
  await withQv([{ op: "delete", path: `qbank/${id}` }, { op: "set", path: "qbank/_index", data: { subjects: idx.subjects || {}, papers, updatedAt: NOW } }], id);
  dropCache(id); audit("paper_delete", id, "");
}
const sectionsOf = async (subj, kind) => {
  const ord = (l) => l.order ?? l.createdAt ?? 0;
  const out = []; (await getLecturesOf(subj).catch(() => [])).filter((l) => !kind || l.kind === kind).sort((a, b) => ord(a) - ord(b))
    .forEach((l) => { const s = (l.section || "").trim(); if (s && !out.includes(s)) out.push(s); });
  return out;
};

/* ---------- نتائج الطالب (بالتلفون) ---------- */
const res = () => LS("mucom50.pp") || {};
function saveRes(pid, pct, exam) {
  const r = res(), x = r[pid] || { best: 0, n: 0 };
  x.n++; x.last = pct; x.t = Date.now(); if (exam) x.best = Math.max(x.best || 0, pct); else x.prac = Math.max(x.prac || 0, pct);
  r[pid] = x; LS("mucom50.pp", r);
}

/* ---------- الأرشيف داخل صفحة المادة ---------- */
export function drawArchive(el, subj, subjName, idx) {
  if (!el) return;
  const P = papersOf(idx, subj);
  const types = Object.keys(TYPES).filter((t) => t !== "assess" || isPatho(subjName + " " + subj) || P.some((p) => p.t === "assess"));
  const m = repMap(idx, subj), reps = Object.values(m).filter((s) => s.size > 1).length;
  el.innerHTML = `<section class="arch">
    <header class="arch-h"><div><h3>📜 أرشيف الامتحانات</h3><small>${P.length ? `${pl(P.length, "امتحان")} · ${pl(P.reduce((a, p) => a + p.n, 0), "سؤال")}` : "تدرّب على الأسئلة الحقيقية"}</small></div>
      ${canEdit() ? `<div class="row-actions tight"><button class="btn sm primary" id="ar-smart">📥 رفع ذكي</button><button class="btn sm ghost" id="ar-add">＋ يدوي</button></div>` : ""}</header>
    <div class="arch-grid">${types.map((t) => { const L2 = P.filter((p) => p.t === t);
      return `<button class="arch-t t-${t}" data-t="${t}"><i>${TYPES[t].i}</i><strong>${TYPES[t].n}</strong><small>${L2.length ? `${pl(L2.length, "امتحان")} · ${pl(L2.reduce((a, p) => a + p.n, 0), "سؤال")}` : "قريباً"}</small></button>`; }).join("")}</div>
    ${reps ? `<button class="arch-rep" id="ar-rep"><b>🔁</b><span><strong>الأسئلة المكررة</strong><small>${pl(reps, "سؤال")} إجه بأكثر من امتحان — هذني أهم شي تحفظه</small></span><em>←</em></button>` : ""}
  </section>`;
  $$("[data-t]", el).forEach((b) => (b.onclick = () => openType(subj, subjName, b.dataset.t, () => getIndex().then((i) => drawArchive(el, subj, subjName, i)))));
  const a = $("#ar-add", el); if (a) a.onclick = () => editPaper({ subject: subj, subjName }, () => getIndex().then((i) => drawArchive(el, subj, subjName, i)));
  const sm = $("#ar-smart", el); if (sm) sm.onclick = () => smartFor(subj, subjName, "", () => getIndex().then((i) => drawArchive(el, subj, subjName, i)));
  const r = $("#ar-rep", el); if (r) r.onclick = () => practiceRepeated(subj, subjName, idx);
}

// من الشاشة الرئيسية: كل المواد
export function openArchiveAll(cur, idx, goSubj) {
  const b = openSheet(`<div><h2>📜 أرشيف الامتحانات</h2><p class="muted small">سنوات سابقة، كوزات، فصلي${cur.some((s) => isPatho(s.name + s.id)) ? "، وتقييم الباثو" : ""} — اختار المادة</p>
    <div class="arch-subj">${cur.map((s) => { const P = papersOf(idx, s.id);
      return `<button class="arch-s" data-s="${esc(s.id)}"><strong dir="auto">${esc(s.name)}</strong><small>${P.length ? `${pl(P.length, "امتحان")} · ${pl(P.reduce((a, p) => a + p.n, 0), "سؤال")}` : "ماكو بعد"}</small>
        <span>${Object.keys(TYPES).map((t) => { const n = P.filter((p) => p.t === t).length; return n ? `<em>${TYPES[t].i} ${n}</em>` : ""; }).join("")}</span></button>`; }).join("")}</div></div>`);
  $$("[data-s]", b).forEach((x) => (x.onclick = () => { closeSheet(); setTimeout(() => { goSubj(x.dataset.s); setTimeout(() => { const a = document.getElementById("q-archive"); a && a.scrollIntoView({ behavior: "smooth", block: "start" }); }, 500); }, 60); }));
}

/* ---------- قائمة امتحانات نوع واحد ---------- */
async function openType(subj, subjName, type, onChange) {
  const idx = await getIndex();
  const P = papersOf(idx, subj).filter((p) => p.t === type), R = res();
  const years = [...new Set(P.map((p) => p.y || "بدون سنة"))];
  const b = openSheet(`<div class="pp-list"><p class="muted small" dir="auto">${esc(subjName)}</p><h2>${TYPES[type].i} ${TYPES[type].n}</h2><p class="muted small">${TYPES[type].d}</p>
    ${P.length ? years.map((y) => `<h3 class="pp-y">${esc(y)}</h3>${P.filter((p) => (p.y || "بدون سنة") === y).map((p) => { const r = R[p.id];
      return `<button class="pp-row" data-p="${esc(p.id)}"><span class="pp-ic">${(TYPES[p.t] || {}).i || "📜"}</span><span class="pp-m"><strong dir="auto">${esc(p.ti || (TYPES[p.t] || {}).one || "")}</strong><small>${KN[p.k] || ""} · ${pl(p.n, "سؤال")}${+p.m > 0 ? ` · ${+p.m} دقيقة` : ""}</small></span>
        ${r && r.best ? `<span class="pp-best ${r.best >= 85 ? "hi" : r.best < 50 ? "lo" : ""}">${r.best}%</span>` : r ? `<span class="pp-best">✓</span>` : `<span class="pp-new">جديد</span>`}</button>`; }).join("")}`).join("")
      : `<div class="empty"><p>ماكو ${TYPES[type].n} لهالمادة بعد.${canEdit() ? "" : " الكادر راح يضيفوها قريباً 🙌"}</p></div>`}
    ${canEdit() ? `<button class="qb-ai imp mt" id="pp-smart"><i>📥</i><span><strong>رفع ذكي لـ${TYPES[type].n}</strong><small>ارفع الورقة، والمساعد يطلع الأسئلة ويحطها هنا</small></span><b>←</b></button><button class="btn ghost block mt" id="pp-add">＋ أضف ${TYPES[type].one} يدوي</button>` : ""}</div>`, "full");
  $$("[data-p]", b).forEach((x) => (x.onclick = () => openPaper(x.dataset.p, subjName, onChange)));
  const a = $("#pp-add", b); if (a) a.onclick = () => editPaper({ subject: subj, subjName, type }, onChange);
  const sm = $("#pp-smart", b); if (sm) sm.onclick = () => smartFor(subj, subjName, type, onChange);
}
async function smartFor(subj, subjName, type, onChange) {
  const st = await import("./state.js");
  const cur = (await st.getSubjects().catch(() => [])).filter((x) => x.stage === st.currentStage());
  openSmartImport(cur.length ? cur : [{ id: subj, name: subjName }], onChange, { subject: subj, subjName, type });
}

/* ---------- صفحة الامتحان ---------- */
export async function openPaper(pid, subjName = "", onChange = () => {}) {
  const b = openSheet(`<div class="pp"><div class="skel"></div></div>`, "full");
  const [idx, d] = await Promise.all([getIndex(), getPaper(pid)]);
  const meta = (idx.papers || {})[pid] || { s: d.subject, t: d.type, y: d.year, ti: d.title, k: d.kind, m: d.minutes, n: (d.qs || []).length };
  const m = repMap(idx, meta.s);
  const name = label(meta);
  const qs = (d.qs || []).map((q) => ({ ...q, rep: repOf(m, q.fp || fp(q.q), pid), b: pid }));
  const draw = () => {
    if (!document.body.contains(b) || !$(".pp", b)) return;
    const R = res()[pid], prog = LS("mucom50.qprog") || { q: {} };
    const wrong = qs.filter((q) => prog.q[q.id] && prog.q[q.id].wrong), rep = qs.filter((q) => q.rep);
    const secs = {}; qs.forEach((q) => { const k = q.sec || "بدون موضوع"; secs[k] = (secs[k] || 0) + 1; });
    const mins = +meta.m > 0 ? +meta.m : Math.max(10, Math.round(qs.length * 1.2));
    $(".pp", b).innerHTML = `<div class="pp-hero t-${esc(meta.t)}"><span>${TYPES[meta.t]?.i || "📜"} ${TYPES[meta.t]?.n || ""} · ${KN[meta.k] || ""}</span><h2 dir="auto">${esc(name)}</h2><p dir="auto">${esc(subjName)}</p></div>
      <div class="qt-stat"><div><b>${qs.length}</b><small>سؤال</small></div><div><b>${mins}</b><small>دقيقة</small></div><div><b>${R && R.best ? R.best + "%" : "—"}</b><small>أعلى درجة</small></div><div><b>${R ? R.n : 0}</b><small>محاولات</small></div></div>
      ${qs.length ? `<button class="pp-sim" id="pp-exam"><b>⏱️</b><span><strong>محاكاة الامتحان</strong><small>${pl(qs.length, "سؤال")} · ${mins} دقيقة · بدون تصحيح لحد ما تخلص — مثل القاعة بالضبط</small></span></button>
        <div class="row-actions"><button class="btn primary" id="pp-prac">📖 تدريب ويه الحل</button>
          ${rep.length ? `<button class="btn" id="pp-rep">🔁 المكرر بس (${rep.length})</button>` : ""}
          ${wrong.length ? `<button class="btn" id="pp-wrong">🎯 غلطاتي (${wrong.length})</button>` : ""}
          <button class="btn ghost" id="pp-view">👁️ تصفّح الأسئلة</button></div>
        ${Object.keys(secs).length > 1 || !secs["بدون موضوع"] ? `<h3 class="mt">توزيع الأسئلة على المواضيع</h3><div class="pp-secs">${Object.entries(secs).sort((a, c) => c[1] - a[1]).map(([k, n]) => `<button class="pp-sec" data-sec="${esc(k)}"><span dir="auto">${esc(k)}</span><i style="--w:${Math.round((n / qs.length) * 100)}%"></i><b>${n}</b></button>`).join("")}</div>` : ""}`
      : `<div class="empty"><p>الورقة بعدها فارغة.</p></div>`}
      ${canEdit() ? `<div class="pp-staff"><h3>للكادر</h3><div class="row-actions"><button class="btn sm primary-soft" id="pp-addq">✨ أضف أسئلة (PDF / صور / لصق)</button>${qs.length ? `<button class="btn sm" id="pp-man">إدارة الأسئلة</button>` : ""}<button class="btn sm ghost" id="pp-edit">تعديل المعلومات</button><button class="btn sm danger-soft" id="pp-del">حذف</button></div></div>` : ""}`;
    const run = (list, o) => quiz(list.map((q) => ({ ...q, paper: "" })), { title: name, bid: pid, ...o, onDone: (r) => { saveRes(pid, r.pct, !o.practice); setTimeout(draw, 300); } });
    const ex = $("#pp-exam", b); if (ex) ex.onclick = () => run(qs, { practice: false, minutes: mins });
    const pr = $("#pp-prac", b); if (pr) pr.onclick = () => run(qs, { practice: true });
    const rp = $("#pp-rep", b); if (rp) rp.onclick = () => run(rep, { practice: true });
    const wr = $("#pp-wrong", b); if (wr) wr.onclick = () => run(wrong, { practice: true });
    const vw = $("#pp-view", b); if (vw) vw.onclick = () => viewAll(qs, name, pid);
    $$("[data-sec]", b).forEach((x) => (x.onclick = () => run(qs.filter((q) => (q.sec || "بدون موضوع") === x.dataset.sec), { practice: true })));
    const again = () => { openPaper(pid, subjName, onChange); onChange(); };
    const aq = $("#pp-addq", b); if (aq) aq.onclick = () => addQuestions(pid, d, again);
    const mn = $("#pp-man", b); if (mn) mn.onclick = () => manageQs(pid, d, again);
    const ed = $("#pp-edit", b); if (ed) ed.onclick = () => editPaper({ ...d, id: pid, subjName }, onChange);
    const dl = $("#pp-del", b); if (dl) confirmClick(dl, async () => { try { await deletePaper(pid); closeSheet(); toast("انحذف"); onChange(); } catch (e) { toast(e.message || "تعذر", "err"); } }, `يحذف «${name}» وكل أسئلته — متأكد؟`);
  };
  draw();
}
function viewAll(qs, name, pid = "") {
  if (needMember()) return;
  const sh = openSheet(`<div class="qz-revw"><h2 dir="auto">${esc(name)}</h2><p class="muted small">الجواب الصح مظلل${qs.some((q) => q.guess) ? " · ⚠️ = الجواب مو من مفتاح رسمي (حله المساعد/الكادر)" : ""}</p>${qs.map((q, n) => `<article class="qr"${QE(q, pid)}>
    <p class="muted small">${n + 1}.${q.sec ? ` <span dir="auto">${esc(q.sec)}</span>` : ""}${q.rep ? ` <span class="rep-tag">🔁 تكرر ×${q.rep + 1}</span>` : ""}${q.guess ? ` <span class="warn-tag">⚠️</span>` : ""}</p><h4 dir="auto">${esc(q.q)}</h4>
    <ul>${q.o.map((o, i) => `<li class="${i === q.a ? "ok" : ""}" dir="auto">${L[i]}. ${esc(o)}</li>`).join("")}</ul>${q.x ? `<p class="qz-x" dir="auto">${esc(q.x)}</p>` : ""}${pid && q.id ? `<div class="qz-ox" data-fold data-ox="${esc(pid + "|" + q.id)}" data-pick="-1" data-a="${q.a}" data-opts="${esc(JSON.stringify(q.o || []))}"></div>` : ""}</article>`).join("")}</div>`, "full");
  import("./eli.js").then((m) => m.fillOx(sh)).catch(() => {});   // 🔎 «ليش؟» مطوية تحت كل سؤال (من الجاهز للدفعة)
}

/* ---------- الأسئلة المكررة بالمادة كلها ---------- */
async function practiceRepeated(subj, subjName, idx) {
  const P = papersOf(idx, subj), m = repMap(idx, subj);
  const ids = P.filter((p) => (p.fp || []).some((f) => m[f] && m[f].size > 1)).map((p) => p.id);
  toast("جاري التحميل…");
  const docs = await Promise.all(ids.map((id) => getPaper(id)));
  const seen = new Set(), list = [];
  docs.forEach((d, i) => (d.qs || []).forEach((q) => { const f = q.fp || fp(q.q); if (m[f] && m[f].size > 1 && !seen.has(f)) { seen.add(f); const p = P.find((x) => x.id === ids[i]); list.push({ ...q, b: ids[i], rep: m[f].size - 1, paper: label(p) }); } }));
  list.sort((a, b) => b.rep - a.rep);
  if (!list.length) return toast("ماكو مكرر", "err");
  quiz(list, { title: `🔁 المكرر · ${subjName}`, practice: true });
}

/* ---------- داخل صفحة الموضوع ببنك الأسئلة ---------- */
export async function topicPast(el, subj, kind, sec) {
  if (!el) return;
  const idx = await getIndex();
  const P = papersOf(idx, subj).filter((p) => (p.sc || {})[sec] && (!p.k || p.k === kind));
  const n = P.reduce((a, p) => a + p.sc[sec], 0);
  if (!n) return;
  el.innerHTML = `<button class="pp-topic"><b>📜</b><span><strong>${pl(n, "سؤال")} من امتحانات سابقة بهالموضوع</strong><small>${P.map((p) => esc(label(p))).slice(0, 4).join(" · ")}${P.length > 4 ? "…" : ""}</small></span><em>▶</em></button>`;
  $(".pp-topic", el).onclick = async () => {
    const docs = await Promise.all(P.map((p) => getPaper(p.id)));
    const m = repMap(idx, subj);
    const list = []; docs.forEach((d, i) => (d.qs || []).filter((q) => q.sec === sec).forEach((q) => list.push({ ...q, b: P[i].id, paper: label(P[i]), rep: repOf(m, q.fp || fp(q.q), P[i].id) })));
    quiz(shuffle(list), { title: `📜 ${sec}`, practice: true });
  };
}

/* ---------- إضافة / تعديل امتحان (الكادر والليدرية) ---------- */
function editPaper(p, onSaved) {
  const isNew = !p.id; const y = new Date().getFullYear();
  const b = openSheet(`<form class="form" id="pf"><h2>${isNew ? "＋ امتحان جديد" : "تعديل الامتحان"}</h2><p class="muted small" dir="auto">${esc(p.subjName || "")}</p>
    <label class="field"><span>النوع</span><select name="type">${Object.entries(TYPES).map(([k, t]) => `<option value="${k}" ${(p.type || "past") === k ? "selected" : ""}>${t.i} ${t.n}</option>`).join("")}</select></label>
    <div class="two"><label class="field"><span>السنة الدراسية</span><input name="year" list="pf-y" value="${esc(p.year || "")}" placeholder="${y - 1}-${y}" maxlength="20"></label>
      <label class="field"><span>نظري / عملي</span><select name="kind"><option value="theory" ${p.kind !== "practical" ? "selected" : ""}>نظري</option><option value="practical" ${p.kind === "practical" ? "selected" : ""}>عملي</option></select></label></div>
    <datalist id="pf-y">${[0, 1, 2, 3, 4, 5].map((i) => `<option value="${y - i - 1}-${y - i}">`).join("")}</datalist>
    <label class="field"><span>العنوان</span><input name="title" value="${esc(p.title || "")}" maxlength="60" placeholder="مثلاً: فصلي أول / Quiz 2 / الدور الأول"></label>
    <label class="field"><span>وقت الامتحان بالدقائق <em>(للمحاكاة — اتركه فارغ إذا ما تعرفه)</em></span><input name="minutes" type="number" min="0" max="300" value="${esc(p.minutes || "")}"></label>
    <button class="btn primary block" type="submit">${isNew ? "إنشاء وبعدها أضيف الأسئلة" : "حفظ"}</button></form>`);
  $("#pf", b).onsubmit = async (e) => {
    e.preventDefault(); const f = e.target;
    const meta = { subject: p.subject, type: f.type.value, year: f.year.value.trim(), kind: f.kind.value, title: f.title.value.trim() || TYPES[f.type.value].one, minutes: +f.minutes.value || 0 };
    const btn = f.querySelector("[type=submit]"); btn.disabled = true;
    try {
      const id = p.id || "pp__" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      const qs = p.id ? (await getPaper(p.id, true)).qs || [] : [];
      await savePaper(id, meta, qs); toast(isNew ? "انضاف ✓ — هسة ضيف الأسئلة" : "انحفظ");
      onSaved && onSaved();
      openPaper(id, p.subjName, onSaved);
    } catch (err) { console.error(err); toast(err.message || "تعذر", "err"); btn.disabled = false; }
  };
}

/* ---------- إضافة أسئلة: استخراج بالمساعد من PDF/صور، أو لصق ---------- */
async function addQuestions(pid, d, onDone) {
  const secs = await sectionsOf(d.subject, d.kind);
  const b = openSheet(`<div class="form"><h2>أضف أسئلة · <span dir="auto">${esc(label({ ti: d.title, y: d.year }))}</span></h2>
    <div class="seg"><button class="seg-b on" data-m="ai">✨ من PDF أو صور</button><button class="seg-b" data-m="paste">📋 لصق</button></div>
    <div id="aq-ai"><p class="muted small">صوّر ورقة الأسئلة (صفحة صفحة) أو اختار ملف PDF. المساعد يطلع الأسئلة كما هي، يأخذ الجواب من المفتاح إذا موجود، ويحدد موضوع كل سؤال. <b>إنت تراجع قبل الاعتماد.</b></p>
      <label class="btn file-btn block">📄 اختار PDF أو صور<input type="file" id="aq-f" accept="application/pdf,image/*" multiple hidden></label><p class="muted small" id="aq-fn"></p>
      <button class="btn primary block" id="aq-go" disabled>استخرج الأسئلة</button></div>
    <div id="aq-paste" hidden><textarea id="aq-t" rows="9" dir="ltr" class="mynote" placeholder="1. Question…&#10;A) …&#10;B) …&#10;C) …&#10;D) …&#10;Answer: B"></textarea><p class="muted small" id="aq-pn"></p><button class="btn primary block" id="aq-pgo" disabled>راجع</button></div>
    <div id="aq-res"></div></div>`, "full");
  let files = [];
  $$("[data-m]", b).forEach((x) => (x.onclick = () => { $$("[data-m]", b).forEach((y) => y.classList.toggle("on", y === x)); $("#aq-ai", b).hidden = x.dataset.m !== "ai"; $("#aq-paste", b).hidden = x.dataset.m !== "paste"; }));
  $("#aq-f", b).onchange = (e) => { files = [...e.target.files]; const mb = files.reduce((a, f) => a + f.size, 0) / 1048576; $("#aq-fn", b).textContent = files.length ? `${files.length} ملف · ${mb.toFixed(1)} MB${mb > 18 ? " — كبير، قللها لأقل من 18MB" : ""}` : ""; $("#aq-go", b).disabled = !files.length || mb > 18; };
  let pasted = [];
  $("#aq-t", b).oninput = () => { pasted = parseQs($("#aq-t", b).value); $("#aq-pn", b).textContent = `${pl(pasted.length, "سؤال")} جاهز`; $("#aq-pgo", b).disabled = !pasted.length; };
  $("#aq-pgo", b).onclick = () => reviewStep(pasted.map((q) => ({ ...q, sec: "", guess: false })));
  $("#aq-go", b).onclick = async () => {
    const btn = $("#aq-go", b); btn.disabled = true; btn.textContent = "يقرا الورقة… (ممكن دقيقة أو دقيقتين)";
    try {
      const { geminiRaw, aiReady } = await import("./ai.js");
      if (!(await aiReady())) throw new Error("فعّل المساعد الذكي من الإعدادات أول");
      const parts = [];
      for (const f of files) parts.push({ inlineData: { mimeType: f.type || "application/pdf", data: await new Promise((r, j) => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(",")[1]); fr.onerror = j; fr.readAsDataURL(f); }) } });
      parts.push({ text: `These pages are a real past exam (${TYPES[d.type]?.one || "exam"}, ${KN[d.kind] || ""}) for 3rd-year medical students. Extract EVERY multiple-choice question exactly as written (fix only obvious OCR typos). Keep the original option order.
For each question: if the correct answer is marked/circled/given in an answer key, use it and set "guess": false. Otherwise choose the correct answer yourself and set "guess": true.
Add a one-line explanation "x" (English) only when you are confident.
Assign "sec" to exactly one of these topics (copy the text exactly) or "" if none fits: ${JSON.stringify(secs)}.
Skip non-MCQ questions.` });
      const out = await geminiRaw([{ role: "user", parts }], `You extract exam questions. Reply with JSON only: {"questions":[{"q":"...","o":["...","..."],"a":0,"x":"","sec":"","guess":false}]} where a is the 0-based index.`, { json: true, max: 16000 });
      const j = JSON.parse(out.replace(/^```json|```$/g, "").trim());
      const qs = (j.questions || []).filter((q) => q.q && Array.isArray(q.o) && q.o.length >= 2 && q.a >= 0 && q.a < q.o.length).map((q) => ({ q: String(q.q), o: q.o.map(String).slice(0, 6), a: +q.a, x: String(q.x || ""), sec: secs.includes(q.sec) ? q.sec : "", guess: !!q.guess }));
      if (!qs.length) throw new Error("ما طلعت أسئلة — تأكد إن الصور واضحة");
      reviewStep(qs);
    } catch (e) { console.error(e); toast(String(e.message || "تعذر").slice(0, 120), "err"); }
    finally { btn.disabled = false; btn.textContent = "استخرج مرة ثانية"; }
  };
  const reviewStep = (qs) => {
    const R = $("#aq-res", b);
    const opt = (cur) => `<option value="">— بدون موضوع —</option>${secs.map((s) => `<option ${s === cur ? "selected" : ""}>${esc(s)}</option>`).join("")}`;
    R.innerHTML = `<h3 class="mt">راجع (${qs.length})</h3><p class="muted small">⚠️ = الجواب مو من مفتاح رسمي — تأكد منه. اضغط على أي خيار حتى تخليه هو الجواب.</p>
      ${secs.length && qs.some((q) => !q.sec) ? `<button class="btn sm" id="aq-tag">✨ صنّف المواضيع بالمساعد</button>` : ""}
      ${qs.map((q, i) => `<div class="gq ${q.guess ? "guess" : ""}"><input type="checkbox" data-g="${i}" checked><div><strong dir="auto">${i + 1}. ${esc(q.q)}</strong>
        <ol type="A">${q.o.map((o, k) => `<li class="${k === q.a ? "ok" : ""}" data-ans="${i}:${k}" dir="auto">${esc(o)}</li>`).join("")}</ol>
        <div class="gq-f">${q.guess ? `<span class="warn-tag">⚠️ جواب غير مؤكد</span>` : ""}<select data-sec="${i}">${opt(q.sec)}</select></div></div></div>`).join("")}
      <button class="btn primary block" id="aq-save">اعتماد المحدد</button>`;
    $$("[data-ans]", R).forEach((li) => (li.onclick = () => { const [i, k] = li.dataset.ans.split(":").map(Number); qs[i].a = k; qs[i].guess = false; reviewStep(qs); }));
    $$("[data-sec]", R).forEach((s) => (s.onchange = () => { qs[+s.dataset.sec].sec = s.value; }));
    const tg = $("#aq-tag", R); if (tg) tg.onclick = async () => {
      tg.disabled = true; tg.textContent = "يصنّف…";
      try {
        const { geminiRaw } = await import("./ai.js");
        const out = await geminiRaw([{ role: "user", parts: [{ text: `Topics: ${JSON.stringify(secs)}\nFor each numbered question give the index (0-based) of the best topic or -1.\n${qs.map((q, i) => `${i}. ${q.q.slice(0, 220)}`).join("\n")}\nJSON: {"t":[...]}` }] }], "Reply with JSON only.", { json: true, max: 1500 });
        const t = JSON.parse(out.replace(/^```json|```$/g, "").trim()).t || [];
        qs.forEach((q, i) => { if (!q.sec && secs[t[i]]) q.sec = secs[t[i]]; }); reviewStep(qs);
      } catch (e) { toast("تعذر التصنيف", "err"); tg.disabled = false; }
    };
    $("#aq-save", R).onclick = async () => {
      const pick = $$("[data-g]:checked", R).map((x) => qs[+x.dataset.g]);
      if (!pick.length) return toast("اختار سؤال واحد على الأقل", "err");
      try {
        const cur = (await getPaper(pid, true)).qs || [];
        const add = pick.map((q) => ({ id: "q" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), q: q.q, o: q.o, a: q.a, x: q.x || "", sec: q.sec || "", guess: !!q.guess, src: "past", by: S.profile.name }));
        await savePaper(pid, metaOf(d), [...cur, ...add]); toast(`انضافت ${add.length} ✓`); onDone && onDone();
      } catch (e) { console.error(e); toast(e.message || "تعذر", "err"); }
    };
    R.scrollIntoView({ behavior: "smooth", block: "start" });
  };
}
const metaOf = (d) => ({ subject: d.subject, type: d.type, year: d.year || "", kind: d.kind || "theory", title: d.title || "", minutes: d.minutes || 0 });

async function manageQs(pid, d, onDone) {
  const secs = await sectionsOf(d.subject, d.kind);
  let qs = ((await getPaper(pid, true)).qs || []).slice(), dirty = false;
  const b = openSheet(`<div><h2>إدارة الأسئلة</h2><p class="muted small">${pl(qs.length, "سؤال")} · غيّر الموضوع أو احذف، وبعدين احفظ</p>
    <div class="clist">${qs.map((q, i) => `<div class="crow" data-r="${esc(q.id)}"><div><strong dir="auto">${i + 1}. ${esc(q.q.slice(0, 140))}</strong><small dir="auto">✓ ${esc(q.o[q.a] || "")}${q.guess ? " · ⚠️" : ""}</small>
      <select data-s="${esc(q.id)}"><option value="">— بدون موضوع —</option>${secs.map((s) => `<option ${s === q.sec ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></div>
      <div class="u-side"><button class="btn sm danger" data-del="${esc(q.id)}">حذف</button></div></div>`).join("")}</div>
    <button class="btn primary block mt" id="mq-save">حفظ</button></div>`, "full");
  $$("[data-s]", b).forEach((s) => (s.onchange = () => { const q = qs.find((x) => x.id === s.dataset.s); if (q) { q.sec = s.value; dirty = true; } }));
  $$("[data-del]", b).forEach((x) => (x.onclick = () => { qs = qs.filter((q) => q.id !== x.dataset.del); x.closest(".crow").remove(); dirty = true; }));
  $("#mq-save", b).onclick = async () => {
    if (!dirty) return onDone && onDone();
    try { await savePaper(pid, metaOf(d), qs); toast("انحفظ ✓"); onDone && onDone(); } catch (e) { toast(e.message || "تعذر", "err"); }
  };
}

/* ---------- 📥 رفع ذكي: ترفع الورقة وتكتب وصف قصير، والمساعد يحدد المادة والنوع والسنة ويستخرج الأسئلة ويوديها لمكانها ---------- */
export async function openSmartImport(cur, onDone = () => {}, pre = {}) {
  if (!canEdit()) return toast("للكادر والليدرية فقط", "err");
  const b = openSheet(`<div class="form si"><h2>📥 رفع أسئلة ذكي</h2>${pre.subject ? `<p class="si-pre">📍 ${esc(pre.subjName || "")}${pre.type ? " · " + TYPES[pre.type].i + " " + TYPES[pre.type].n : ""} <small>(تكدر تبدّلها بالمراجعة)</small></p>` : ""}
    <p class="muted small">ارفع ورقة الأسئلة (PDF أو صور) واكتب جملة تعرّفها، مثل: <b>«فصلي أول باثو 2024-2025 نظري»</b> أو <b>«كوز 2 فارما عملي»</b>. المساعد يحدد المادة والنوع والسنة، يطلع الأسئلة، يصنّفها حسب المواضيع، ويوديها للامتحان الصحيح — وإنت تراجع قبل الحفظ.</p>
    <label class="btn file-btn block">📄 اختار PDF أو صور<input type="file" id="si-f" accept="application/pdf,image/*" multiple hidden></label><p class="muted small" id="si-fn"></p>
    <details class="si-paste"><summary>أو الصق الأسئلة كنص</summary><textarea id="si-t" rows="7" dir="ltr" class="mynote" placeholder="1. Question…&#10;A) …&#10;B) …&#10;Answer: B"></textarea></details>
    <label class="field"><span>شنو هاي الأسئلة؟ <em>(اختياري — إذا مكتوب بالورقة يعرفه وحده)</em></span><input id="si-d" dir="auto" maxlength="160" placeholder="مثلاً: أسئلة سنوات باثو 2023 الدور الأول نظري"></label>
    <button class="btn primary block" id="si-go" disabled>✨ حلّل ورتّب</button>
    <div id="si-res"></div></div>`, "full");
  let files = [];
  const ready = () => { const mb = files.reduce((a, f) => a + f.size, 0) / 1048576; $("#si-go", b).disabled = !(files.length || $("#si-t", b).value.trim()) || mb > 18; };
  $("#si-f", b).onchange = (e) => { files = [...e.target.files]; const mb = files.reduce((a, f) => a + f.size, 0) / 1048576; $("#si-fn", b).textContent = files.length ? `${files.length} ملف · ${mb.toFixed(1)} MB${mb > 18 ? " — كبير، قللها لأقل من 18MB" : ""}` : ""; ready(); };
  $("#si-t", b).oninput = ready;

  $("#si-go", b).onclick = async () => {
    const btn = $("#si-go", b); btn.disabled = true; btn.textContent = "يقرا ويرتّب… (دقيقة أو دقيقتين)";
    try {
      const { geminiRaw, aiReady } = await import("./ai.js");
      if (!(await aiReady())) throw new Error("فعّل المساعد الذكي من الإعدادات أول");
      // خريطة المواد والمواضيع حتى يختار منها بالضبط
      const map = {};
      for (const s of cur) map[s.id] = { name: s.name, theory: await sectionsOf(s.id, "theory"), practical: await sectionsOf(s.id, "practical") };
      const parts = [];
      for (const f of files) parts.push({ inlineData: { mimeType: f.type || "application/pdf", data: await new Promise((r, j) => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(",")[1]); fr.onerror = j; fr.readAsDataURL(f); }) } });
      const pasted = $("#si-t", b).value.trim();
      const desc = $("#si-d", b).value.trim();
      const hint = pre.subject ? `\nThe uploader opened this from subject id "${pre.subject}"${pre.type ? ` and section type "${pre.type}"` : ""} — use them unless the paper clearly says otherwise.` : "";
      parts.push({ text: `${pasted ? "PASTED QUESTIONS:\n" + pasted + "\n\n" : ""}Uploader's description (Arabic/Iraqi, may be empty): «${desc}»${hint}
Subjects of this stage (id → name and topic lists): ${JSON.stringify(map)}
Task 1 — classify the exam using the description AND the paper header:
 subject: one id from the list; type: "past" (final/annual exam of a previous year, سنوات/نهائي/دور) | "mid" (فصلي / mid-term / semester exam) | "quiz" (كوز/quiz) | "assess" (تقييم/assessment, mostly Pathology); kind: "theory" | "practical" (عملي/lab/OSPE);
 year: academic year like "2024-2025" if known else a single year or ""; title: the EXAM's name only, short, like "فصلي أول" / "Quiz 2" / "الدور الأول" / "تقييم 3" — NEVER a lecture/topic name (topics go in "sec"); if the exam name is unknown use "" ; minutes: exam time if written else 0; confidence: 0-1.
Task 2 — extract EVERY multiple-choice question exactly as written (fix only obvious OCR typos), original option order. If the correct answer is marked/circled/in an answer key use it ("guess": false), otherwise choose it yourself ("guess": true). "x": one-line English explanation only when confident. "sec": exactly one topic string from that subject+kind list, or "". Skip non-MCQ questions.` });
      const out = await geminiRaw([{ role: "user", parts }], `You organise medical exam question banks. Reply with JSON only: {"meta":{"subject":"","type":"","kind":"","year":"","title":"","minutes":0,"confidence":0},"questions":[{"q":"","o":[""],"a":0,"x":"","sec":"","guess":false}]}`, { json: true, max: 16000 });
      const j = JSON.parse(out.replace(/^```json|```$/g, "").trim());
      const m = j.meta || {};
      const meta = { subject: map[m.subject] ? m.subject : pre.subject || cur[0].id, type: TYPES[m.type] ? m.type : pre.type || "past", kind: m.kind === "practical" ? "practical" : "theory", year: String(m.year || "").slice(0, 20), title: String(m.title || "").slice(0, 60), minutes: +m.minutes || 0, conf: +m.confidence || 0 };
      const qs = (j.questions || []).filter((q) => q.q && Array.isArray(q.o) && q.o.length >= 2 && q.a >= 0 && q.a < q.o.length).map((q) => ({ q: String(q.q), o: q.o.map(String).slice(0, 6), a: +q.a, x: String(q.x || ""), sec: String(q.sec || ""), guess: !!q.guess, on: true }));
      if (!qs.length) throw new Error("ما طلعت أسئلة — تأكد إن الصور واضحة");
      const secL = (map[meta.subject] || {})[meta.kind] || [], tn = meta.title.toLowerCase().trim();
      const asSec = secL.find((x) => x.toLowerCase().trim() === tn || (tn.length > 4 && x.toLowerCase().includes(tn)));
      if (asSec) { qs.forEach((q) => { if (!q.sec) q.sec = asSec; }); meta.title = ""; }
      await review(meta, qs, map);
    } catch (e) { console.error(e); toast(String(e.message || "تعذر").slice(0, 120), "err"); }
    finally { btn.disabled = false; btn.textContent = "✨ حلّل مرة ثانية"; }
  };

  const review = async (meta, qs, map) => {
    const R = $("#si-res", b);
    const idx = await getIndex(true);
    const secs = () => (map[meta.subject] || {})[meta.kind] || [];
    const nk = (t) => String(t || "").replace(/\s+/g, "").toLowerCase();
    const findPaper = () => papersOf(idx, meta.subject).find((p) => p.t === meta.type && (p.k || "theory") === meta.kind && String(p.y || "") === meta.year && nk(p.ti) === nk(meta.title || TYPES[meta.type].one));
    const draw = () => {
      const tgt = findPaper(), have = new Set(tgt ? tgt.fp || [] : []), rep = repMap(idx, meta.subject);
      qs.forEach((q) => { q.dup = have.has(fp(q.q)); q.rep = repOf(rep, fp(q.q), tgt ? tgt.id : ""); if (q.dup) q.on = false; if (q.sec && !secs().includes(q.sec)) q.sec = ""; });
      const n = qs.filter((q) => q.on).length, y = new Date().getFullYear();
      R.innerHTML = `<div class="si-dest"><h3>📍 وين تنحفظ</h3>
        ${meta.conf && meta.conf < 0.6 ? `<p class="warn-tag">⚠️ المساعد مو متأكد من التصنيف — راجعه</p>` : ""}
        <div class="two"><label class="field"><span>المادة</span><select id="si-s">${cur.map((s) => `<option value="${esc(s.id)}" ${s.id === meta.subject ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label>
          <label class="field"><span>النوع</span><select id="si-ty">${Object.entries(TYPES).map(([k, t]) => `<option value="${k}" ${meta.type === k ? "selected" : ""}>${t.i} ${t.n}</option>`).join("")}</select></label></div>
        <div class="two"><label class="field"><span>نظري / عملي</span><select id="si-k"><option value="theory" ${meta.kind === "theory" ? "selected" : ""}>نظري</option><option value="practical" ${meta.kind === "practical" ? "selected" : ""}>عملي</option></select></label>
          <label class="field"><span>السنة</span><input id="si-y" list="si-yl" value="${esc(meta.year)}" maxlength="20" placeholder="${y - 1}-${y}"></label></div>
        <datalist id="si-yl">${[0, 1, 2, 3, 4, 5].map((i) => `<option value="${y - i - 1}-${y - i}">`).join("")}</datalist>
        <label class="field"><span>العنوان</span><input id="si-ti" value="${esc(meta.title)}" maxlength="60" placeholder="${esc(TYPES[meta.type].one)}"></label>
        <p class="si-where ${tgt ? "old" : "new"}">${tgt ? `➕ راح تنضاف للامتحان الموجود «${esc(label(tgt))}» (${pl(tgt.n, "سؤال")} حالياً)` : `🆕 راح ينشأ امتحان جديد: «${esc(label({ ti: meta.title || TYPES[meta.type].one, y: meta.year }))}»`}</p></div>
        <h3 class="mt">راجع الأسئلة (${n} من ${qs.length})</h3>
        <p class="muted small">⚠️ = الجواب مو من مفتاح رسمي · 🔁 = مكرر بسنين ثانية · السؤال الموجود أصلاً بنفس الامتحان ينشال تلقائياً. اضغط على خيار حتى تخليه الجواب.</p>
        ${qs.map((q, i) => `<div class="gq ${q.guess ? "guess" : ""} ${q.dup ? "dup" : ""}"><input type="checkbox" data-g="${i}" ${q.on ? "checked" : ""}><div><strong dir="auto">${i + 1}. ${esc(q.q)}</strong>
          <ol type="A">${q.o.map((o, k) => `<li class="${k === q.a ? "ok" : ""}" data-ans="${i}:${k}" dir="auto">${esc(o)}</li>`).join("")}</ol>
          <div class="gq-f">${q.dup ? `<span class="warn-tag">موجود أصلاً</span>` : ""}${q.guess ? `<span class="warn-tag">⚠️ جواب غير مؤكد</span>` : ""}${q.rep ? `<span class="rep-tag">🔁 ${q.rep}</span>` : ""}
          <select data-sec="${i}"><option value="">— بدون موضوع —</option>${secs().map((s) => `<option ${s === q.sec ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></div></div></div>`).join("")}
        <button class="btn primary block" id="si-save" ${n ? "" : "disabled"}>✓ احفظ ${pl(n, "سؤال")} بمكانها</button>`;
      const re = (k, v) => { meta[k] = v; draw(); };
      $("#si-s", R).onchange = (e) => re("subject", e.target.value);
      $("#si-ty", R).onchange = (e) => re("type", e.target.value);
      $("#si-k", R).onchange = (e) => re("kind", e.target.value);
      $("#si-y", R).onchange = (e) => re("year", e.target.value.trim());
      $("#si-ti", R).onchange = (e) => re("title", e.target.value.trim());
      $$("[data-g]", R).forEach((x) => (x.onchange = () => { qs[+x.dataset.g].on = x.checked; $("#si-save", R).textContent = `✓ احفظ ${pl(qs.filter((q) => q.on).length, "سؤال")} بمكانها`; $("#si-save", R).disabled = !qs.some((q) => q.on); }));
      $$("[data-ans]", R).forEach((li) => (li.onclick = () => { const [i, k] = li.dataset.ans.split(":").map(Number); qs[i].a = k; qs[i].guess = false; draw(); }));
      $$("[data-sec]", R).forEach((s) => (s.onchange = () => { qs[+s.dataset.sec].sec = s.value; }));
      $("#si-save", R).onclick = async (e) => {
        const btn = e.target; btn.disabled = true; btn.textContent = "يحفظ…";
        try {
          const t = findPaper(), id = t ? t.id : "pp__" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
          const curQs = t ? (await getPaper(id, true)).qs || [] : [];
          const add = qs.filter((q) => q.on).map((q) => ({ id: "q" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), q: q.q, o: q.o, a: q.a, x: q.x || "", sec: q.sec || "", guess: !!q.guess, src: "past", by: S.profile.name }));
          const m2 = { subject: meta.subject, type: meta.type, year: meta.year, kind: meta.kind, title: meta.title || TYPES[meta.type].one, minutes: t ? t.m || 0 : meta.minutes };
          await savePaper(id, m2, [...curQs, ...add]);
          audit("paper_smart_import", id, `${label({ ti: m2.title, y: m2.year })}: +${add.length}`);
          toast(`انحفظت ${add.length} ✓ بـ ${(cur.find((s) => s.id === meta.subject) || {}).name} · ${TYPES[meta.type].n}`);
          onDone();
          openPaper(id, (cur.find((s) => s.id === meta.subject) || {}).name || "", onDone);
        } catch (err) { console.error(err); toast(err.message || "تعذر", "err"); btn.disabled = false; btn.textContent = "احفظ"; }
      };
    };
    draw();
    R.scrollIntoView({ behavior: "smooth", block: "start" });
  };
}
