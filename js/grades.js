// درجاتي: نتائج الامتحانات — كل طالب يشوف درجته بس، ويا إحصائيات الدفعة (بدون أسماء)
// البيانات: personalInfo/{id} بنوع kind:"grade"، والصفوف personalInfo/{id}/rows/{code}
import { NOW } from "./data.js";
import { S, audit, cGet, cSet, getSubjects, currentStage } from "./state.js";
import { $, $$, esc, toast, openSheet, closeSheet, confirmClick, fmtDate, readTable, guessCol, nameScore, nameKey, parseCSV } from "./ui.js";

const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
// سلّم التقديرات العراقي (نسبة مئوية)
export const band = (p) => p >= 90 ? ["امتياز", "b5"] : p >= 80 ? ["جيد جداً", "b4"] : p >= 70 ? ["جيد", "b3"] : p >= 60 ? ["متوسط", "b2"] : p >= 50 ? ["مقبول", "b1"] : ["ضعيف", "b0"];
const fmt = (n) => (n == null || isNaN(n) ? "—" : Number.isInteger(+n) ? String(+n) : (+n).toFixed(1));
const pctOf = (s, m) => (m == null || !s.max ? null : (m / s.max) * 100);

/* ---------- تحميل مع كاش (ما يعيد القراءة إلا إذا الكادر غيّر شي) ---------- */
export async function activeSets() {
  let L = cGet("pi.sets");
  if (!L) { L = await S.api.query("personalInfo", { where: [["active", "==", true]] }); cSet("pi.sets", L); }
  return L.slice().sort((a, b) => b.createdAt - a.createdAt);
}
export async function myRow(setId) {
  const code = S.profile && S.profile.code; if (!code) return null;
  const k = `pi.row.${setId}.${code}`;
  let r = cGet(k);
  if (!r) { r = (await S.api.get(`personalInfo/${setId}/rows/${code}`).catch(() => null)) || { _none: 1 }; cSet(k, r); }
  return r._none ? null : r;
}
// كل النتائج المنشورة: r = سطر الطالب (إذا موجود)، و s.url = القائمة الرسمية PDF (متاحة للكل)
async function allGrades() {
  const sets = (await activeSets()).filter((s) => s.kind === "grade");
  const rows = await Promise.all(sets.map((s) => (s.rowCount ? myRow(s.id) : null)));
  return sets.map((s, i) => ({ s, r: rows[i] }));
}
async function myGrades() { return (await allGrades()).filter((x) => x.r); }
const seen = () => { try { return JSON.parse(LS("mucom50.gseen") || "{}"); } catch { return {}; } };
const markSeen = (id) => { const x = seen(); x[id] = 1; LS("mucom50.gseen", JSON.stringify(x)); };

/* ---------- قسم «درجاتي» بدراستي ---------- */
export async function renderGrades(el) {
  if (!el) return;
  let A; try { A = await allGrades(); } catch (e) { console.error(e); el.innerHTML = `<p class="muted small pad">تعذر تحميل الدرجات</p>`; return; }
  if (!A.length) { el.innerHTML = `<p class="muted small pad">ماكو نتائج منشورة بعد. أول ما تنزل نتيجة تطلعلك هنا.</p>`; return; }
  const L = A.filter((x) => x.r), files = A.filter((x) => x.s.url);
  const ps = L.map(({ s, r }) => pctOf(s, r.mark)).filter((x) => x != null);
  const avg = ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : null;
  const sn = seen();
  const mine = !L.length ? (S.profile.code ? "" : `<div class="note-card">درجتك الشخصية تطلع هنا بعد ما ياخذ حسابك الكود. القوائم الرسمية تحت متاحة إلك هسه.</div>`) : `${avg != null ? `<div class="gr-sum"><div><b>${fmt(avg)}%</b><span>معدّلك بكل الامتحانات</span></div><div><b>${ps.length}</b><span>نتيجة</span></div><div><b class="${band(avg)[1]}">${band(avg)[0]}</b><span>التقدير العام</span></div></div>` : ""}
    <div class="gr-list">${L.map(({ s, r }, i) => {
      const p = pctOf(s, r.mark), [bt, bc] = p == null ? ["—", ""] : band(p), fail = p != null && r.mark < (s.pass ?? s.max / 2);
      const ap = s.stats && s.stats.avg != null ? (s.stats.avg / s.max) * 100 : null;
      return `<button class="gr ${fail ? "fail" : ""}" data-g="${i}">
        <div class="gr-h"><span class="gr-s" dir="ltr">${esc(s.subject || "")}</span>${!sn[s.id] ? `<i class="gr-new">جديد</i>` : ""}<time>${fmtDate(s.createdAt)}</time></div>
        <div class="gr-m"><strong>${esc(s.title)}</strong><span class="gr-v"><b>${r.mark != null ? fmt(r.mark) : esc(r.markText || "—")}</b>${r.mark != null ? `<small>/ ${fmt(s.max)}</small>` : ""}</span></div>
        ${p != null ? `<div class="gr-bar"><i class="${bc}" style="width:${Math.min(100, p)}%"></i>${ap != null ? `<em style="inset-inline-start:${ap}%" title="معدل الدفعة"></em>` : ""}</div>
        <div class="gr-f"><span class="${bc}">${fail ? "راسب" : bt}</span>${ap != null ? `<span>معدّل الدفعة ${fmt(s.stats.avg)}</span>` : ""}</div>` : ""}
      </button>`;
    }).join("")}</div>`;
  // القوائم الرسمية مجمّعة حسب المادة
  const bySub = {}; files.forEach(({ s }) => (bySub[s.subject || "أخرى"] = bySub[s.subject || "أخرى"] || []).push(s));
  el.innerHTML = mine + (files.length ? `<h3 class="gr-oh">📄 القوائم الرسمية <small>متاحة لكل الدفعة</small></h3>
    <div class="gr-files">${Object.entries(bySub).map(([sub, l]) => `<div class="gr-fg"><span dir="ltr">${esc(sub)}</span>${l.map((s) => `<a class="gr-file" href="${esc(s.url)}" target="_blank" rel="noopener" data-seen="${esc(s.id)}"><b>${esc(s.title)}</b><small>${fmtDate(s.createdAt)}</small>${!sn[s.id] ? `<i class="gr-new">جديد</i>` : ""}<em>↗</em></a>`).join("")}</div>`).join("")}</div>` : "");
  $$("[data-g]", el).forEach((b) => (b.onclick = () => { const x = L[+b.dataset.g]; markSeen(x.s.id); openGrade(x.s, x.r); renderGrades(el); }));
  $$("[data-seen]", el).forEach((a) => a.addEventListener("click", () => { markSeen(a.dataset.seen); setTimeout(() => renderGrades(el), 300); }));
}

function openGrade(s, r) {
  const p = pctOf(s, r.mark), st = s.stats, [bt, bc] = p == null ? ["—", ""] : band(p);
  const fail = p != null && r.mark < (s.pass ?? s.max / 2);
  const bin = p == null ? -1 : Math.min(9, Math.floor(p / 10));
  const hmax = st && st.hist ? Math.max(1, ...st.hist) : 1;
  const extra = Object.entries(r.values || {}).filter(([, v]) => String(v).trim());
  const b = openSheet(`<div class="detail gr-d">
    <p class="muted small" dir="ltr" style="text-align:right">${esc(s.subject || "")}</p><h2>${esc(s.title)}</h2>
    <div class="gr-ring ${fail ? "fail" : bc}" style="--p:${p == null ? 0 : Math.min(100, p)}">
      <div><b>${r.mark != null ? fmt(r.mark) : esc(r.markText || "—")}</b>${r.mark != null ? `<small>من ${fmt(s.max)}</small>` : ""}</div></div>
    ${p != null ? `<p class="gr-band ${fail ? "fail" : bc}">${fail ? "راسب" : bt} · ${fmt(p)}%</p>` : ""}
    ${r.rank ? `<p class="gr-rank">ترتيبك <b>${r.rank}</b> من ${r.of}${r.of > 1 ? ` · أعلى من ${Math.round(((r.of - r.rank - (r.ties || 0)) / r.of) * 100)}% من الدفعة` : ""}</p>` : ""}
    ${st ? `<div class="gr-stats"><div><b>${fmt(st.avg)}</b><span>المعدّل</span></div><div><b>${fmt(st.med)}</b><span>الوسيط</span></div><div><b>${fmt(st.hi)}</b><span>أعلى درجة</span></div><div><b>${st.n ? Math.round((st.passN / st.n) * 100) : 0}%</b><span>نسبة النجاح</span></div></div>
      ${st.hist ? `<h3 class="mt">توزيع درجات الدفعة</h3><div class="gr-hist">${st.hist.map((n, i) => `<div class="${i === bin ? "me" : ""}"><i style="height:${(n / hmax) * 100}%"></i><small>${i * 10}</small></div>`).join("")}</div><p class="muted small">العمود المميّز هو مكانك. محد يشوف درجة غيره.</p>` : ""}` : ""}
    ${extra.length ? `<dl class="gr-x">${extra.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}
    ${s.note ? `<p class="pnote">${esc(s.note)}</p>` : ""}
    ${s.url ? `<a class="btn primary block mt" href="${esc(s.url)}" target="_blank" rel="noopener">📄 القائمة الرسمية (PDF)</a>` : ""}
    <button class="btn block mt" id="gr-obj">اعتراض على الدرجة</button></div>`);
  $("#gr-obj", b).onclick = async () => {
    closeSheet(); const t = document.querySelector('[data-tab="tickets"]'); if (t) t.click();
    setTimeout(async () => (await import("./tickets.js")).openNew({ type: "grade", subject: `اعتراض على درجة ${s.subject || ""} — ${s.title}`.slice(0, 120) }), 250);
  };
}

/* ---------- للتنبيهات والمساعد ---------- */
export async function gradeAlerts() {
  if (!S.profile) return [];
  const sn = seen(); return (await allGrades().catch(() => [])).filter(({ s, r }) => (r || s.url) && !sn[s.id]);
}
export async function gradesContext() {
  const L = await myGrades().catch(() => []); if (!L.length) return "";
  return `[درجات الطالب (يشوفها هو بس)]\n${L.map(({ s, r }) => `${s.subject} | ${s.title} | ${r.mark != null ? `${fmt(r.mark)}/${fmt(s.max)}` : r.markText || "-"}${s.stats ? ` | معدل الدفعة ${fmt(s.stats.avg)}` : ""}`).join("\n")}`;
}

/* =================== الإدارة: رفع النتائج =================== */
const num = (v) => { const t = String(v ?? "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/٫/g, ".").replace(",", ".").trim(); return /^-?\d+(\.\d+)?$/.test(t) ? +t : null; };
function statsOf(marks, max, pass) {
  const m = marks.filter((x) => x != null).sort((a, b) => a - b), n = m.length; if (!n) return null;
  const avg = m.reduce((a, b) => a + b, 0) / n, med = n % 2 ? m[(n - 1) / 2] : (m[n / 2 - 1] + m[n / 2]) / 2;
  const hist = Array(10).fill(0); m.forEach((x) => hist[Math.max(0, Math.min(9, Math.floor((x / max) * 10)))]++);
  return { n, avg: +avg.toFixed(2), med, hi: m[n - 1], lo: m[0], passN: m.filter((x) => x >= pass).length, hist };
}
export async function secGrades(el, ensure) {
  await ensure();
  const sets = (await S.api.query("personalInfo", { where: [["kind", "==", "grade"]] }).catch(() => [])).sort((a, b) => b.createdAt - a.createdAt);
  el.innerHTML = `<div class="note-card"><strong>شلون تشتغل؟</strong> ترفع نتيجة امتحان (ملف Excel أو تلصق الجدول)، والمنصة تطابق كل سطر ويا الطالب بالكود أو بالاسم. كل طالب يشوف درجته بس بـ«دراستي ← درجاتي»، ويا معدل الدفعة والتوزيع بدون أسماء.</div>
    <div class="row-actions"><button class="btn primary" id="newg">+ رفع نتيجة</button></div>
    <div class="clist">${sets.map((s) => `<div class="crow"><div><strong>${esc(s.subject || "")} · ${esc(s.title)}</strong><small>${fmtDate(s.createdAt)} · ${s.url ? "📄 PDF · " : ""}${s.rowCount ? `${s.rowCount} طالب` : "ملف بس"}${s.stats ? ` · المعدل ${fmt(s.stats.avg)}/${fmt(s.max)}` : ""}</small></div>
      <div class="u-side"><label class="switch sm"><input type="checkbox" data-gact="${esc(s.id)}" ${s.active ? "checked" : ""}><i></i></label><button class="btn sm" data-gurl="${esc(s.id)}">رابط</button><button class="btn sm danger" data-gdel="${esc(s.id)}">حذف</button></div></div>`).join("") || `<div class="empty"><p>ما رفعت أي نتيجة بعد</p></div>`}</div>`;
  $("#newg", el).onclick = () => newGrade(() => secGrades(el, ensure));
  $$("[data-gact]", el).forEach((x) => (x.onchange = async () => { await S.api.update(`personalInfo/${x.dataset.gact}`, { active: x.checked }); toast(x.checked ? "صارت ظاهرة للطلاب" : "انخفت عن الطلاب"); }));
  $$("[data-gurl]", el).forEach((x) => (x.onclick = () => {
    const s = sets.find((y) => y.id === x.dataset.gurl);
    const b = openSheet(`<div class="form"><h2>رابط القائمة الرسمية</h2><p class="muted small">${esc(s.subject || "")} · ${esc(s.title)}</p>
      <label class="field"><span>رابط الـ PDF (Drive أو تلگرام)</span><input id="gu" dir="ltr" value="${esc(s.url || "")}" placeholder="https://drive.google.com/..."></label>
      <button class="btn primary block" id="gus">حفظ</button></div>`);
    $("#gus", b).onclick = async () => { const u = $("#gu", b).value.trim(); if (u && !/^https:\/\//.test(u)) return toast("الرابط لازم يبدأ بـ https://", "err");
      await S.api.update(`personalInfo/${s.id}`, { url: u }); closeSheet(); toast("انحفظ"); secGrades(el, ensure); };
  }));
  $$("[data-gdel]", el).forEach((x) => confirmClick(x, async () => {
    const id = x.dataset.gdel, rows = await S.api.query(`personalInfo/${id}/rows`);
    await S.api.batch([...rows.map((r) => ({ op: "delete", path: `personalInfo/${id}/rows/${r.id}` })), { op: "delete", path: `personalInfo/${id}` }]);
    audit("grade_delete", id, ""); toast("انحذفت"); secGrades(el, ensure);
  }, "متأكد؟ تنحذف لكل الطلاب"));
}

async function newGrade(done) {
  const subs = (await getSubjects().catch(() => [])).filter((x) => x.stage === currentStage()).map((x) => x.name);
  const b = openSheet(`<div class="form"><h2>رفع نتيجة امتحان</h2>
    <div class="two"><label class="field"><span>المادة</span><input id="gs" list="gsl" maxlength="60" placeholder="Pathology"><datalist id="gsl">${subs.map((x) => `<option value="${esc(x)}">`).join("")}</datalist></label>
      <label class="field"><span>الامتحان</span><input id="gt" maxlength="80" placeholder="Midterm — نظري"></label></div>
    <div class="two"><label class="field"><span>الدرجة الكاملة</span><input id="gm" type="number" inputmode="decimal" value="100" min="1"></label>
      <label class="field"><span>درجة النجاح</span><input id="gp" type="number" inputmode="decimal" value="50" min="0"></label></div>
    <label class="field"><span>رابط القائمة الرسمية PDF <em>(يشوفه كل الطلاب)</em></span><input id="gu" dir="ltr" placeholder="https://drive.google.com/..."></label>
    <label class="field"><span>ملاحظة للطلاب <em>(اختياري)</em></span><input id="gn" maxlength="200" placeholder="الاعتراضات لحد يوم الخميس"></label>
    <p class="muted small">تكدر تنشر الرابط بس، أو ترفع الجدول هم حتى كل طالب يشوف درجته ويا معدل الدفعة.</p>
    <button class="btn primary block" type="button" id="gonly">نشر الملف بس (بدون جدول)</button>
    <div class="two"><label class="btn file-btn block">📄 اختر ملف Excel / CSV<input type="file" id="gf" accept=".csv,.xlsx,.xls,text/csv" hidden></label>
      <button class="btn block" type="button" id="gpaste">📋 لصق الجدول</button></div>
    <div id="gpa" hidden><textarea id="gtxt" rows="6" dir="auto" placeholder="انسخ الأعمدة من Excel أو Google Sheets والصقها هنا (أول سطر = العناوين)&#10;مثال:&#10;الاسم	الدرجة&#10;علي حسين كاظم جبار	78"></textarea><button class="btn primary-soft block mt" id="gread">قراءة الجدول</button></div>
    <div id="gmap"></div></div>`);
  $("#gonly", b).onclick = async () => {
    const subject = $("#gs", b).value.trim(), title = $("#gt", b).value.trim(), url = $("#gu", b).value.trim();
    if (!subject || !title) return toast("اكتب المادة واسم الامتحان", "err");
    if (!/^https:\/\//.test(url)) return toast("حط رابط الـ PDF (يبدأ بـ https://)", "err");
    try { await S.api.add("personalInfo", { kind: "grade", title, subject, url, max: +$("#gm", b).value || 100, pass: +$("#gp", b).value || 50, note: $("#gn", b).value.trim(), stats: null, showRank: false, columns: [], active: true, rowCount: 0, createdAt: NOW });
      audit("grade_create", "", `${subject} · ${title} · PDF`); closeSheet(); toast("انتشرت القائمة ✓"); done && done(); } catch (e) { console.error(e); toast("تعذر النشر", "err"); }
  };
  $("#gm", b).oninput = () => { const m = +$("#gm", b).value; if (m > 0) $("#gp", b).value = +(m / 2).toFixed(2); };
  $("#gpaste", b).onclick = () => { $("#gpa", b).hidden = false; $("#gtxt", b).focus(); };
  $("#gread", b).onclick = () => { const t = parseCSV($("#gtxt", b).value); if (t.length < 2) return toast("ما لكيت جدول — تأكد أول سطر بيه العناوين", "err"); mapTable(b, t, "لصق", done); };
  $("#gf", b).onchange = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    let t; try { t = await readTable(file); } catch { return toast("تعذر قراءة الملف", "err"); }
    if (t.length < 2) return toast("الملف فارغ", "err");
    mapTable(b, t, file.name, done);
  };
}

function mapTable(b, table, src, done) {
  // نشيل الأسطر العلوية اللي مو عناوين (مثل اسم الكلية) — العنوان أول سطر بيه أكثر من خليتين
  while (table.length > 2 && table[0].filter(Boolean).length < 2) table.shift();
  const head = table[0].map((h, i) => h || `عمود ${i + 1}`), body = table.slice(1);
  const cc = guessCol(head, ["الكود", "كود", "code"]), nc = guessCol(head, ["الاسم", "اسم", "name"]);
  const mc = (() => { const g = guessCol(head, ["المجموع", "الدرجة", "درجة", "النتيجة", "total", "mark", "score", "grade"]); if (g >= 0) return g;
    return head.findIndex((_, i) => body.filter((r) => num(r[i]) != null).length > body.length * 0.6); })();
  $("#gmap", b).innerHTML = `<p class="muted small mt">${esc(src)} · ${body.length} سطر</p>
    <div class="two"><label class="field"><span>نعرف الطالب من</span><select id="gid">${head.map((h, i) => `<option value="${i}" ${i === (cc >= 0 ? cc : nc) ? "selected" : ""}>${esc(h)}</option>`).join("")}</select></label>
      <label class="field"><span>عمود الدرجة</span><select id="gmc">${head.map((h, i) => `<option value="${i}" ${i === mc ? "selected" : ""}>${esc(h)}</option>`).join("")}</select></label></div>
    <div class="field"><span>أعمدة إضافية يشوفها الطالب <em>(اختياري — مثل السعي، العملي)</em></span><div class="chips">${head.map((h, i) => `<label class="chip-check"><input type="checkbox" data-gx="${i}"><span>${esc(h)}</span></label>`).join("")}</div></div>
    <label class="switch"><input type="checkbox" id="gst" checked><i></i><span>أظهر معدل الدفعة والتوزيع (بدون أسماء)</span></label>
    <label class="switch"><input type="checkbox" id="grk"><i></i><span>أظهر لكل طالب ترتيبه</span></label>
    <div id="gprev"></div><button class="btn primary block mt" id="gsave">نشر النتيجة</button>`;
  let R = [];
  const run = () => {
    const ic = +$("#gid", b).value, mi = +$("#gmc", b).value, max = +$("#gm", b).value || 100;
    const xs = $$("[data-gx]", b).filter((x) => x.checked).map((x) => +x.dataset.gx);
    const byCode = /كود|code/i.test(head[ic]);
    const codes = new Map(S.roster.map((r) => [String(r.code || "").toUpperCase(), r]));
    const used = new Map(), miss = [], dup = [], over = [];
    R = [];
    body.forEach((row) => {
      const id = String(row[ic] || "").trim(); if (!id) return;
      let r = null;
      if (byCode) r = codes.get(id.toUpperCase().replace(/\s|\//g, "")) || null;
      else {
        const exact = S.roster.filter((x) => nameScore(id, x.name) === 1);
        const near = exact.length ? exact : S.roster.filter((x) => nameScore(id, x.name) >= 0.75 || (nameKey(id) && nameKey(id) === nameKey(x.name)));
        r = near.length === 1 ? near[0] : null;
      }
      if (!r || !r.code) { miss.push(id); return; }
      if (used.has(r.code)) { dup.push(id); return; }
      const raw = String(row[mi] ?? "").trim(), mark = num(raw);
      if (mark != null && (mark < 0 || mark > max)) over.push(`${id}: ${raw}`);
      used.set(r.code, 1);
      R.push({ code: r.code, name: r.name, mark, markText: mark == null ? raw : "", values: Object.fromEntries(xs.map((c) => [head[c], String(row[c] ?? "")])) });
    });
    const st = statsOf(R.map((x) => x.mark), max, +$("#gp", b).value || max / 2);
    $("#gprev", b).innerHTML = `<div class="preview">
      <p>✅ <strong>${R.length}</strong> طالب انطابق${R.filter((x) => x.mark == null).length ? ` · ${R.filter((x) => x.mark == null).length} بدون رقم (مثل «غائب»)` : ""}</p>
      ${st ? `<p class="muted small">المعدل ${fmt(st.avg)} · أعلى ${fmt(st.hi)} · أقل ${fmt(st.lo)} · نجاح ${Math.round((st.passN / st.n) * 100)}%</p>` : ""}
      ${miss.length ? `<p class="warn-t">⚠️ ما انطابقوا (${miss.length}) — ما راح يشوفون درجتهم: ${esc(miss.slice(0, 8).join("، "))}${miss.length > 8 ? "…" : ""}</p>` : ""}
      ${dup.length ? `<p class="warn-t">⚠️ مكرر (${dup.length}): ${esc(dup.slice(0, 5).join("، "))}</p>` : ""}
      ${over.length ? `<p class="warn-t">⛔ درجات أكبر من الكاملة أو سالبة: ${esc(over.slice(0, 5).join("، "))} — صحّح الدرجة الكاملة أو الملف</p>` : ""}
      ${R[0] ? `<p class="muted small">مثال: ${esc(R[0].name)} ← ${esc(R[0].mark != null ? fmt(R[0].mark) : R[0].markText)}</p>` : ""}</div>`;
    return { st, over, max };
  };
  $$("#gid, #gmc, [data-gx], #gm, #gp", b).forEach((x) => (x.onchange = run)); run();
  $("#gsave", b).onclick = async () => {
    const subject = $("#gs", b).value.trim(), title = $("#gt", b).value.trim();
    if (!subject || !title) return toast("اكتب المادة واسم الامتحان", "err");
    const url = $("#gu", b).value.trim(); if (url && !/^https:\/\//.test(url)) return toast("رابط الـ PDF لازم يبدأ بـ https://", "err");
    const { st, over, max } = run();
    if (!R.length) return toast("ماكو طلاب انطابقوا", "err");
    if (over.length) return toast("اكو درجات أكبر من الكاملة — صحّحها أول", "err");
    const pass = +$("#gp", b).value || max / 2, rank = $("#grk", b).checked;
    if (rank) { const ms = R.map((x) => x.mark).filter((x) => x != null).sort((a, c) => c - a);
      R.forEach((x) => { if (x.mark == null) return; x.rank = ms.indexOf(x.mark) + 1; x.of = ms.length; x.ties = ms.filter((m) => m === x.mark).length - 1; }); }
    const btn = $("#gsave", b); btn.disabled = true; btn.textContent = "جاري النشر…";
    try {
      const id = S.api.newId("personalInfo");
      await S.api.batch(R.map((x) => ({ op: "set", path: `personalInfo/${id}/rows/${x.code}`, data: { mark: x.mark, markText: x.markText, values: x.values, ...(x.rank ? { rank: x.rank, of: x.of, ties: x.ties } : {}) } })));
      await S.api.set(`personalInfo/${id}`, { kind: "grade", title, subject, url, max, pass, note: $("#gn", b).value.trim(), stats: $("#gst", b).checked ? st : null, showRank: rank, columns: [], active: true, rowCount: R.length, createdAt: NOW });
      audit("grade_create", id, `${subject} · ${title} · ${R.length}`); closeSheet(); toast("انتشرت ✓ كل طالب يشوف درجته بس"); done && done();
    } catch (e) { console.error(e); toast("تعذر النشر", "err"); btn.disabled = false; btn.textContent = "نشر النتيجة"; }
  };
}
