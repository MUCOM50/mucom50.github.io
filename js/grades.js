// درجاتي: نتائج الامتحانات — كل طالب يشوف درجته بس، ويا إحصائيات الدفعة (بدون أسماء)
// البيانات: personalInfo/{id} بنوع kind:"grade"، والصفوف personalInfo/{id}/rows/{code}
import { NOW, GROUPS, SERIES } from "./data.js";
import { S, audit, cGet, cSet, getSubjects, currentStage, cachedDoc, isStaff } from "./state.js";
import { $, $$, esc, toast, openSheet, closeSheet, confirmClick, fmtDate, readTable, guessCol, nameScore, nameKey, nameTokens, parseCSV } from "./ui.js";
const safeHref = (u) => { const s = String(u || "").trim(); return /^https:\/\/[^\s"'<>]+$/.test(s) ? s : "#"; }; // 🛡️ نسخة محلية (مو import) — حتى ui.js قديم بالكاش ما يوكّف التطبيق

const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
// سلّم التقديرات العراقي (نسبة مئوية)
export const band = (p) => p >= 90 ? ["امتياز", "b5"] : p >= 80 ? ["جيد جداً", "b4"] : p >= 70 ? ["جيد", "b3"] : p >= 60 ? ["متوسط", "b2"] : p >= 50 ? ["مقبول", "b1"] : ["ضعيف", "b0"];
const fmt = (n) => (n == null || isNaN(n) ? "—" : Number.isInteger(+n) ? String(+n) : (+n).toFixed(1));
const pctOf = (s, m) => (m == null || !s.max ? null : (m / s.max) * 100);

/* ---------- تقسيم السعي الفصلي ----------
   كل مادة: أجزاء {id, label, w (درجته من السعي), count (كم امتحان بهالجزء), best (كم واحد ينحسب — الأعلى)} */
export const DEFAULT_ASSESS = {
  pharmacology: { name: "Pharmacology", total: 10, parts: [
    { id: "mid1", label: "امتحان فصلي أول", w: 3, count: 1 },
    { id: "mid2", label: "امتحان فصلي ثاني", w: 3, count: 1 },
    { id: "pq", label: "كوزات عملي", w: 2, count: 3, best: 2 },
    { id: "tqo", label: "كوزات نظري — د. علا", w: 1, count: 1 },
    { id: "tqh", label: "كوزات نظري — د. هالة", w: 1, count: 1 }] },
  microbiology: { name: "Microbiology", total: 10, parts: [
    { id: "mid1", label: "امتحان فصلي أول", w: 1.5, count: 1 },
    { id: "mid2", label: "امتحان فصلي ثاني", w: 1.5, count: 1 },
    { id: "tq", label: "كوزات نظري", w: 1.5 },
    { id: "pmid", label: "امتحان عملي فصلي", w: 4, count: 1 },
    { id: "lab", label: "تقييم داخل المختبر", w: 1.5, count: 1 }] },
  pathology: { name: "Pathology", total: 10, parts: [
    { id: "mid1", label: "امتحان فصلي أول", w: 2, count: 1 },
    { id: "mid2", label: "امتحان فصلي ثاني", w: 2, count: 1 },
    { id: "pmid", label: "امتحان عملي فصلي", w: 3, count: 1 },
    { id: "eval", label: "تقييم (كوزات)", w: 2 },
    { id: "sem", label: "سمنار", w: 1, count: 1 }] },
  parasitology: { name: "Parasitology", total: 10, parts: [
    { id: "mid1", label: "امتحان فصلي أول", w: 4.5, count: 1 },
    { id: "mid2", label: "امتحان فصلي ثاني", w: 4, count: 1 },
    { id: "tq", label: "كوزات نظري + تقييم", w: 1.5 }] }
};
const skey = (x) => String(x || "").trim().toLowerCase();
export async function assessCfg() {
  const d = await cachedDoc("site/assess").catch(() => ({}));
  return { ...DEFAULT_ASSESS, ...((d && d.subjects) || {}) };
}
export function calcSaay(cfg, items) {
  let got = 0, decided = 0;
  const parts = cfg.parts.map((p) => {
    const its = items.filter((x) => x.s.part === p.id && x.r && x.r.mark != null).map((x) => ({ ...x, f: Math.max(0, Math.min(1, x.r.mark / x.s.max)) })).sort((a, b) => b.f - a.f);
    const slots = p.best || p.count || Math.max(1, its.length);
    const chosen = its.slice(0, slots);
    const score = its.length ? chosen.reduce((a, c) => a + c.f, 0) * (p.w / slots) : 0;
    const dec = Math.min(its.length, slots) * (p.w / slots);
    got += score; decided += its.length ? dec : 0;
    return { p, its, chosen: new Set(chosen.map((c) => c.s.id)), score, slots };
  });
  return { parts, got, decided, total: cfg.total || cfg.parts.reduce((a, p) => a + p.w, 0) };
}

/* ---------- تحميل مع كاش (ما يعيد القراءة إلا إذا الكادر غيّر شي) ---------- */
/* كل مجموعة (نتيجة/معلومات) إلها رقم نسخة v يتغيّر لما الكادر يعدّلها، و piVer عام بالإعدادات.
   - piVer نفسه = ماكو تغيير → صفر قراءات
   - تغيّر → نجيب بس المجموعات اللي v مالتها أحدث من آخر مزامنة (عادة 1)، والمحذوفة من piDel
   - سطر الطالب ينعاد يقرا بس إذا v مال مجموعته تغيّر
   هيچ يوم نشر النتائج ما يصير «كل طالب يقرا كل المجموعات من جديد» */
const PSK = "mucom50.pisets";
let SETS_P = null;
export function activeSets() {
  if (!SETS_P) SETS_P = loadSets().finally(() => setTimeout(() => (SETS_P = null), 2000));
  return SETS_P;
}
async function loadSets() {
  const ver = +(S.pub && S.pub.piVer) || 0;
  let c = null; try { c = JSON.parse(localStorage.getItem(PSK) || "null"); } catch {}
  const out = (all) => all.filter((x) => x.active === true).sort((a, b) => b.createdAt - a.createdAt);
  if (c && c.pv === ver && Date.now() - c.t < 6 * 36e5) return out(c.list);
  let list;
  if (c && Array.isArray(c.list)) {
    const ch = await S.api.query("personalInfo", { where: [["v", ">", { __ts: c.maxV || 0 }]] });
    const m = new Map(c.list.map((x) => [x.id, x]));
    ch.forEach((x) => m.set(x.id, x));
    (S.pub.piDel || []).forEach((id) => m.delete(id));
    list = [...m.values()];
  } else list = await S.api.query("personalInfo", { where: [["active", "==", true]] });
  const maxV = list.reduce((a, x) => Math.max(a, +x.v || 0), (c && c.maxV) || 0);
  try { localStorage.setItem(PSK, JSON.stringify({ pv: ver, t: Date.now(), maxV, list })); } catch {}
  return out(list);
}
export async function myRow(setId) {
  const code = S.profile && S.profile.code; if (!code) return null;
  const set = (await activeSets()).find((x) => x.id === setId);
  const v = (set && +set.v) || 0, k = `mucom50.pirow.${setId}.${code}`;
  let r = null; try { const x = JSON.parse(localStorage.getItem(k) || "null"); if (x && x.v === v) r = x.d; } catch {}
  if (!r) {
    // خطأ بالاتصال ≠ «ماكو درجة»: ما نحفظ شي حتى نرجع نجرب بالفتحة الجاية
    let got; try { got = await S.api.get(`personalInfo/${setId}/rows/${code}`); } catch { return null; }
    r = got || { _none: 1 }; try { localStorage.setItem(k, JSON.stringify({ v, d: r })); } catch {}
  }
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
  const cfg = await assessCfg();
  const subjOf = {}; L.forEach((x) => { const k = skey(x.s.subject); if (cfg[k] && x.s.part) (subjOf[k] = subjOf[k] || []).push(x); });
  const saay = Object.entries(subjOf).map(([k, items]) => ({ k, c: cfg[k], R: calcSaay(cfg[k], items) }));
  const saayHtml = saay.length ? `<div class="sy-list">${saay.map(({ k, c, R }) => `<button class="sy" data-sy="${esc(k)}"><span class="sy-n" dir="ltr">${esc(c.name || k)}</span><span class="sy-t">السعي لحد هسه</span>
    <b>${fmt(R.got)}<small> / ${fmt(R.total)}</small></b><div class="sy-bar"><i style="width:${(R.got / R.total) * 100}%"></i><u style="width:${(R.decided / R.total) * 100}%"></u></div>
    <small class="muted">انحسب من ${fmt(R.decided)} درجة لحد هسه</small></button>`).join("")}</div>` : "";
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
  // نتائج نزلت بس اسم الطالب مو بيها — حتى ما يظن ماكو شي نازل
  const nomine = A.filter((x) => !x.r && !x.s.url);
  const missHtml = nomine.length && S.profile.code ? `<div class="note-card gr-miss"><strong>📭 نزلت ${nomine.length === 1 ? "نتيجة" : nomine.length + " نتائج"} بس اسمك مو بيها</strong>
    <ul>${nomine.map(({ s }) => `<li><span dir="ltr">${esc(s.subject || "")}</span> · ${esc(s.title)} <small>${fmtDate(s.createdAt)}</small></li>`).join("")}</ul>
    <small class="muted">${isStaff() ? "انت من الكادر: تفاصيل كل نتيجة (عدد الطلاب والمطابقة) من الإدارة ← الدرجات والنتائج." : "إذا أديت هذا الامتحان ودرجتك ما طلعت، راسل الممثلية حتى نتأكد من اسمك بالقائمة."}</small></div>` : "";
  el.innerHTML = saayHtml + mine + missHtml + (files.length ? `<h3 class="gr-oh">📄 القوائم الرسمية <small>متاحة لكل الدفعة</small></h3>
    <div class="gr-files">${Object.entries(bySub).map(([sub, l]) => `<div class="gr-fg"><span dir="ltr">${esc(sub)}</span>${l.map((s) => `<a class="gr-file" href="${esc(safeHref(s.url))}" target="_blank" rel="noopener" data-seen="${esc(s.id)}"><b>${esc(s.title)}</b><small>${fmtDate(s.createdAt)}</small>${!sn[s.id] ? `<i class="gr-new">جديد</i>` : ""}<em>↗</em></a>`).join("")}</div>`).join("")}</div>` : "");
  $$("[data-g]", el).forEach((b) => (b.onclick = () => { const x = L[+b.dataset.g]; markSeen(x.s.id); openGrade(x.s, x.r); renderGrades(el); }));
  $$("[data-sy]", el).forEach((b) => (b.onclick = () => { const x = saay.find((y) => y.k === b.dataset.sy); if (x) openSaay(x.c, x.R); }));
  $$("[data-seen]", el).forEach((a) => a.addEventListener("click", () => { markSeen(a.dataset.seen); setTimeout(() => renderGrades(el), 300); }));
}

function openSaay(c, R) {
  openSheet(`<div class="detail" data-noeli><p class="muted small" dir="ltr" style="text-align:right">${esc(c.name)}</p><h2>السعي الفصلي</h2>
    <div class="gr-ring" style="--p:${(R.got / R.total) * 100}"><div><b>${fmt(R.got)}</b><small>من ${fmt(R.total)}</small></div></div>
    <p class="muted small" style="text-align:center">محسوب من الامتحانات اللي نزلت نتيجتها (${fmt(R.decided)} من ${fmt(R.total)}). الباقي لسه ما نزل.</p>
    <div class="sy-parts">${R.parts.map(({ p, its, chosen, score, slots }) => `<div class="sy-p"><div class="sy-ph"><strong>${esc(p.label)}</strong><b>${its.length ? fmt(score) : "—"} <small>/ ${fmt(p.w)}</small></b></div>
      <small class="muted">${p.best ? `ينحسب أعلى ${p.best} من ${p.count || "?"}` : p.count > 1 ? `${p.count} امتحانات، ينحسب معدّلهن` : p.count === 1 ? "امتحان واحد" : "ينحسب معدّل كلهن"}</small>
      ${its.length ? `<ul>${its.map((x) => `<li class="${chosen.has(x.s.id) ? "in" : "out"}"><span>${esc(x.s.title)}</span><span>${fmt(x.r.mark)} / ${fmt(x.s.max)}${chosen.has(x.s.id) ? " ✓" : " · ما انحسب"}</span></li>`).join("")}</ul>` : `<p class="muted small">ما نزلت نتيجة بعد</p>`}</div>`).join("")}</div>
    <p class="pnote">هذا حساب تقديري حسب التقسيم المعلن. السعي الرسمي يصدر من الفرع.</p></div>`);
}

function openGrade(s, r) {
  const p = pctOf(s, r.mark), st = s.stats, [bt, bc] = p == null ? ["—", ""] : band(p);
  const fail = p != null && r.mark < (s.pass ?? s.max / 2);
  const bin = p == null ? -1 : Math.min(9, Math.floor(p / 10));
  const hmax = st && st.hist ? Math.max(1, ...st.hist) : 1;
  const extra = Object.entries(r.values || {}).filter(([, v]) => String(v).trim());
  const b = openSheet(`<div class="detail gr-d" data-noeli>
    <p class="muted small" dir="ltr" style="text-align:right">${esc(s.subject || "")}</p><h2>${esc(s.title)}</h2>
    <div class="gr-ring ${fail ? "fail" : bc}" style="--p:${p == null ? 0 : Math.min(100, p)}">
      <div><b>${r.mark != null ? fmt(r.mark) : esc(r.markText || "—")}</b>${r.mark != null ? `<small>من ${fmt(s.max)}</small>` : ""}</div></div>
    ${p != null ? `<p class="gr-band ${fail ? "fail" : bc}">${fail ? "راسب" : bt} · ${fmt(p)}%</p>` : ""}
    ${r.rank ? `<p class="gr-rank">ترتيبك <b>${r.rank}</b> من ${r.of}${r.of > 1 ? ` · أعلى من ${Math.round(((r.of - r.rank - (r.ties || 0)) / r.of) * 100)}% من الدفعة` : ""}</p>` : ""}
    ${st ? `<div class="gr-stats"><div><b>${fmt(st.avg)}</b><span>المعدّل</span></div><div><b>${fmt(st.med)}</b><span>الوسيط</span></div><div><b>${fmt(st.hi)}</b><span>أعلى درجة</span></div><div><b>${st.n ? Math.round((st.passN / st.n) * 100) : 0}%</b><span>نسبة النجاح</span></div></div>
      ${st.hist ? `<h3 class="mt">توزيع درجات الدفعة</h3><div class="gr-hist">${st.hist.map((n, i) => `<div class="${i === bin ? "me" : ""}"><i style="height:${(n / hmax) * 100}%"></i><small>${i * 10}</small></div>`).join("")}</div><p class="muted small">العمود المميّز هو مكانك. محد يشوف درجة غيره.</p>` : ""}` : ""}
    ${extra.length ? `<dl class="gr-x">${extra.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` : ""}
    ${r.src ? `<p class="gr-src">📋 اسمك بقائمة الدكتور: <b>${esc(r.src)}</b><small>إذا مو إنت، اضغط «اعتراض» حتى نصلّحها</small></p>` : ""}
    ${s.note ? `<p class="pnote">${esc(s.note)}</p>` : ""}
    ${s.url ? `<a class="btn primary block mt" href="${esc(safeHref(s.url))}" target="_blank" rel="noopener">📄 القائمة الرسمية (PDF)</a>` : ""}
    <button class="btn block mt" id="gr-obj">اعتراض على الدرجة</button></div>`);
  $("#gr-obj", b).onclick = async () => {
    closeSheet(); if (window.__goTab) window.__goTab("tickets");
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
// مطابقة تقريبية للأسماء اللي ما انطابقت: ترتيب مختلف، فراغ ناقص/زايد، حرف غلط، اسم ناقص/زايد
// تبديل حرفين متجاورين (ثمني/ثمين، عالء/علاء، كنداوي/كندواي) — يصير من نسخ بعض ملفات الـ PDF
const swap1 = (a, b) => { if (a.length !== b.length || a.length < 3) return false; const d = []; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d.push(i); return d.length === 2 && d[1] === d[0] + 1 && a[d[0]] === b[d[1]] && a[d[1]] === b[d[0]]; };
const lev = (a, b) => { if (Math.abs(a.length - b.length) > 2) return 9; const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
function fuzzyScore(a, b) {
  const A = nameTokens(a), B = nameTokens(b); if (!A.length || !B.length) return 0;
  if (A.join("") === B.join("")) return 0.98; // فراغ ناقص أو زايد
  if (A[0] !== B[0] && !swap1(A[0], B[0]) && !(A[0].length !== B[0].length && lev(A[0], B[0]) <= 1)) return 0; // الاسم الأول لازم يتطابق (أو حرف واحد غلط)
  const used = new Set(); let hit = 0;
  A.forEach((t) => {
    let bi = B.findIndex((u, i) => !used.has(i) && u === t);
    if (bi < 0) { bi = B.findIndex((u, i) => !used.has(i) && swap1(t, u)); if (bi >= 0) hit -= 0.08; }
    if (bi < 0) { bi = B.findIndex((u, i) => !used.has(i) && t.length > 2 && t.length !== u.length && lev(t, u) <= 1); if (bi >= 0) hit -= 0.25; } // حرف زايد/ناقص بس (مو تبديل: محمد≠احمد)
    if (bi >= 0) { used.add(bi); hit += 1; }
  });
  return hit / Math.max(A.length, B.length);
}
// 🧠 مطابقة ذكية للأسماء المخربطة بملفات الـ PDF — تشتغل داخل التلفون، ما ترسل أي اسم لبرا:
// حروف تتبدل بالخطوط (ق/ل/ك/ن/م)، «لا/ال»، ياء ضايعة (عل=علي، مصطف=مصطفى)، كلمات ملتصقة (سجادياسين)، واسم ثلاثي مقابل رباعي
const foldT = (t) => t.replace(/لا/g, "ال").replace(/[قلكنم]/g, "#").replace(/[يى]/g, "");
const fullLev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
function smartScore(a, b) {
  const A = nameTokens(a).map(foldT).filter(Boolean), B = nameTokens(b).map(foldT).filter(Boolean); if (A.length < 2 || !B.length) return 0;
  const eq = (x, y) => x === y || (x.length >= 2 && (y.startsWith(x) || x.startsWith(y)) && Math.abs(x.length - y.length) <= 1);
  let k = 0; while (k < A.length && k < B.length && eq(A[k], B[k])) k++;
  if (k === A.length) return A.length === B.length ? 0.93 : 0.9; // نفس الاسم بس أقصر (ثلاثي/رباعي)
  const ca = A.join(""), cb = B.join("");
  if (ca.length >= 6 && cb.startsWith(ca)) return 0.88; // كلمات ملتصقة أو فراغ زايد
  if (k >= 3) return 0.82;
  if (A[0] !== B[0] || ca.length < 6) return 0;
  const head = cb.slice(0, ca.length), r = 1 - fullLev(ca, head) / Math.max(ca.length, head.length);
  return r >= 0.85 ? +(r * 0.9).toFixed(3) : 0;
}
function fuzzyTop(id, roster, n = 3) {
  return roster.map((x) => ({ x, s: Math.max(fuzzyScore(id, x.name), smartScore(id, x.name)) })).filter((c) => c.s >= 0.5).sort((a, b) => b.s - a.s).slice(0, n);
}
const num = (v) => { const t = String(v ?? "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/٫/g, ".").replace(",", ".").trim(); return /^-?\d+(\.\d+)?$/.test(t) ? +t : null; };
function statsOf(marks, max, pass) {
  const m = marks.filter((x) => x != null).sort((a, b) => a - b), n = m.length; if (!n) return null;
  const avg = m.reduce((a, b) => a + b, 0) / n, med = n % 2 ? m[(n - 1) / 2] : (m[n / 2 - 1] + m[n / 2]) / 2;
  const hist = Array(10).fill(0); m.forEach((x) => hist[Math.max(0, Math.min(9, Math.floor((x / max) * 10)))]++);
  return { n, avg: +avg.toFixed(2), med, hi: m[n - 1], lo: m[0], passN: m.filter((x) => x >= pass).length, hist };
}
// تعديل يدوي لدرجة طالب واحد بنتيجة معينة (تصحيح خطأ، اعتراض مقبول، طالب ما انطابق)
function editOne(s, done) {
  const b = openSheet(`<div class="form" data-noeli><h2>✏️ تعديل درجة طالب</h2><p class="muted small">${esc(s.subject || "")} · ${esc(s.title)} · من ${fmt(s.max)}</p>
    <label class="field"><span>ابحث بالاسم أو الكود</span><input id="ge-q" placeholder="مثلاً: علي حسن أو A305" autocomplete="off"></label>
    <div id="ge-list" class="clist"></div><div id="ge-form"></div></div>`);
  const L = S.roster || [];
  const list = () => {
    const q = $("#ge-q", b).value.trim(); if (q.length < 2) return ($("#ge-list", b).innerHTML = "");
    const qc = q.toUpperCase().replace(/\s/g, "");
    const hits = L.filter((r) => r.code && (r.code.toUpperCase() === qc || nameScore(q, r.name) > 0 || nameTokens(r.name).join(" ").includes(nameTokens(q).join(" ")))).slice(0, 8);
    $("#ge-list", b).innerHTML = hits.map((r) => `<button class="crow ge-pick" data-c="${esc(r.code)}"><div><strong>${esc(r.name)}</strong><small>${esc(r.subgroup || "")} · <span dir="ltr">${esc(r.code)}</span></small></div></button>`).join("") || `<p class="muted small">ما لگيت أحد بهالاسم بالقائمة الرسمية.</p>`;
    $$(".ge-pick", b).forEach((x) => (x.onclick = () => pick(L.find((r) => r.code === x.dataset.c))));
  };
  const pick = async (r) => {
    $("#ge-list", b).innerHTML = "";
    const cur = await S.api.get(`personalInfo/${s.id}/rows/${r.code}`).catch(() => null);
    const was = cur ? (cur.mark != null ? fmt(cur.mark) : cur.markText || "—") : "ما عنده درجة بهالنتيجة";
    $("#ge-form", b).innerHTML = `<div class="note-card"><strong>${esc(r.name)}</strong> <small dir="ltr">${esc(r.code)}</small><br><small>الدرجة الحالية: <b>${esc(was)}</b></small></div>
      <label class="field"><span>الدرجة الجديدة (من ${fmt(s.max)}) — أو نص مثل «غائب»</span><input id="ge-m" inputmode="decimal" value="${cur && cur.mark != null ? fmt(cur.mark) : ""}"></label>
      <p class="muted small">معدل الدفعة والتوزيع يبقون مثل ما انحسبوا وكت الرفع.</p>
      <button class="btn primary block" id="ge-s">حفظ</button>${cur ? `<button class="btn ghost block mt" id="ge-d">شيل درجته من هالنتيجة</button>` : ""}`;
    $("#ge-s", b).onclick = async () => {
      const raw = $("#ge-m", b).value.trim(); if (!raw) return toast("اكتب الدرجة", "err");
      const n = Number(raw.replace(/[٫,]/, ".").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)));
      const isNum = raw !== "" && !isNaN(n);
      if (isNum && (n < 0 || n > s.max)) return toast(`الدرجة لازم بين 0 و ${fmt(s.max)}`, "err");
      if (!confirm(`${r.name}\n${was} ← ${isNum ? fmt(n) : raw}`)) return;
      try {
        await S.api.set(`personalInfo/${s.id}/rows/${r.code}`, { ...(cur || { values: {} }), mark: isNum ? n : null, markText: isNum ? "" : raw, edited: Date.now() });
        if (!cur) await S.api.update(`personalInfo/${s.id}`, { rowCount: (s.rowCount || 0) + 1 });
        audit("grade_edit", s.id, `${s.subject} · ${s.title} · ${r.code}: ${was} ← ${isNum ? fmt(n) : raw}`);
        closeSheet(); toast("انعدلت ✓ يشوفها الطالب من يحدّث الصفحة"); done && done();
      } catch (e) { console.error(e); toast("تعذر الحفظ", "err"); }
    };
    if (cur) confirmClick($("#ge-d", b), async () => {
      await S.api.del(`personalInfo/${s.id}/rows/${r.code}`); await S.api.update(`personalInfo/${s.id}`, { rowCount: Math.max(0, (s.rowCount || 1) - 1) });
      audit("grade_edit", s.id, `${s.subject} · ${s.title} · ${r.code}: ${was} ← حذف`); closeSheet(); toast("انشالت"); done && done();
    });
  };
  $("#ge-q", b).oninput = list; setTimeout(() => $("#ge-q", b).focus(), 100);
}

// ⏳ الدرجات المعلّقة: ربط كل اسم بطالب من القائمة الرسمية
async function openPending(s, done) {
  const P = await S.api.get(`personalInfo/${s.id}/rows/_pending`).catch(() => null), items = (P && P.items) || [];
  const b = openSheet(`<div class="form" data-noeli><h2>⏳ معلّقة — ${esc(s.subject || "")} · ${esc(s.title)}</h2>
    <p class="muted small">هذولة بملف الدكتور بس ما انطابقوا وكت الرفع. اربط كل واحد بالطالب الصحيح من القائمة الرسمية. إذا الطالب مو موجود بيها، صحّح القائمة الرسمية أول وارجع هنا.</p>
    <div id="pl">${items.map((x, i) => { const top = fuzzyTop(x.n, S.roster || [], 5);
      return `<div class="gr-mm"><span><b>${esc(x.n)}</b> ← ${esc(x.raw)}${x.why ? ` <em class="gr-nf">${esc(x.why)}</em>` : ""}</span>
        <input data-pq="${i}" placeholder="ابحث بالاسم أو الكود" autocomplete="off"><select data-ps="${i}"><option value="">— اختار الطالب —</option>${top.map((c) => `<option value="${esc(c.x.code)}">${esc(c.x.name)} · ${esc(c.x.subgroup || "")}</option>`).join("")}</select>
        <button class="btn sm primary" data-pl="${i}">ربط</button></div>`; }).join("") || `<p class="muted">ماكو شي معلّق ✓</p>`}</div></div>`);
  $$("[data-pq]", b).forEach((q) => (q.oninput = () => { const v = q.value.trim(), qc = v.toUpperCase().replace(/\s/g, ""); if (v.length < 2) return;
    const hits = (S.roster || []).filter((r) => r.code && (r.code.toUpperCase() === qc || nameScore(v, r.name) > 0 || nameTokens(r.name).join(" ").includes(nameTokens(v).join(" ")))).slice(0, 10);
    $(`[data-ps="${q.dataset.pq}"]`, b).innerHTML = `<option value="">— اختار الطالب —</option>` + hits.map((r) => `<option value="${esc(r.code)}">${esc(r.name)} · ${esc(r.subgroup || "")}</option>`).join(""); }));
  $$("[data-pl]", b).forEach((x) => (x.onclick = async () => {
    const i = +x.dataset.pl, it = items[i], code = $(`[data-ps="${i}"]`, b).value; if (!code) return toast("اختار الطالب", "err");
    if (it.mark != null && (it.mark < 0 || it.mark > s.max)) return toast(`الدرجة ${it.raw} خارج المدى — صحّحها من «✏️ تعديل درجة»`, "err");
    const r = (S.roster || []).find((y) => y.code === code), cur = await S.api.get(`personalInfo/${s.id}/rows/${code}`).catch(() => null);
    if (!confirm(`${it.n} ← ${r ? r.name : code}\nالدرجة: ${it.raw}${cur ? `\n⚠️ عنده درجة هسة: ${cur.mark != null ? fmt(cur.mark) : cur.markText} — راح تتبدل` : ""}`)) return;
    try {
      await S.api.set(`personalInfo/${s.id}/rows/${code}`, { mark: it.mark ?? null, markText: it.mark == null ? it.raw : "", values: {}, src: it.n, linked: Date.now() });
      items.splice(i, 1);
      await S.api.set(`personalInfo/${s.id}/rows/_pending`, { items, at: Date.now() });
      await S.api.update(`personalInfo/${s.id}`, { pending: items.length, rowCount: (s.rowCount || 0) + (cur ? 0 : 1) }); s.rowCount = (s.rowCount || 0) + (cur ? 0 : 1); s.pending = items.length;
      audit("grade_edit", s.id, `${s.subject} · ${s.title} · ربط معلّق «${it.n}» ← ${code}: ${it.raw}`); toast("انربطت ✓"); closeSheet(); openPending(s, done); done && done();
    } catch (e) { console.error(e); toast("تعذر الربط", "err"); }
  }));
}

// 📊 التغطية: منو من القائمة الرسمية ما وصلته نتيجة
async function coverage(sets) {
  const L = sets.filter((s) => s.rowCount > 0);
  const b = openSheet(`<div class="form" data-noeli><h2>📊 تغطية الدرجات</h2><p class="muted small">⏳ يحسب… (${L.length} نتيجة)</p></div>`);
  const have = new Map(); let pendAll = 0;
  for (const s of L) { const rows = await S.api.query(`personalInfo/${s.id}/rows`).catch(() => []); have.set(s.id, new Set(rows.filter((r) => r.id !== "_pending").map((r) => r.id))); pendAll += s.pending || 0; }
  const ro = (S.roster || []).filter((r) => r.code && r.role !== "staff");
  const miss = ro.map((r) => ({ r, m: L.filter((s) => !have.get(s.id).has(r.code)) })).filter((x) => x.m.length).sort((a, c) => c.m.length - a.m.length);
  const per = L.map((s) => ({ s, n: have.get(s.id).size }));
  const shown = miss.slice(0, 150);
  b.innerHTML = `<div class="form"><h2>📊 تغطية الدرجات</h2>
    <p class="muted small">${ro.length} طالب بالقائمة الرسمية · ${ro.filter((r) => r.claimedBy).length} عدهم حساب${pendAll ? ` · ⏳ ${pendAll} درجة معلّقة` : ""}</p>
    <div class="clist">${per.map(({ s, n }) => `<div class="crow"><div><strong>${esc(s.subject || "")} · ${esc(s.title)}</strong><small>${n} من ${ro.length} (${ro.length ? Math.round((n / ro.length) * 100) : 0}%)${s.pending ? ` · ⏳ ${s.pending} معلّق` : ""}</small></div></div>`).join("")}</div>
    <h3 class="mt">طلاب ناقصتهم نتيجة (${miss.length})</h3>
    <p class="muted small">«ناقصة» = ما إله سطر بالملف أصلاً، يعني ولا درجة ولا غائب. سببها: اسمه مو بقائمة الدكتور، أو اسمه بالقائمة الرسمية مختلف، أو درجته معلّقة.</p>
    <div class="clist">${shown.map(({ r, m }) => `<div class="crow"><div><strong>${esc(r.name)}</strong><small>${esc(r.subgroup || "")} · <span dir="ltr">${esc(r.code)}</span>${r.claimedBy ? " · 👤" : ""} · ناقصة: ${m.map((s) => esc(`${s.subject} ${s.title}`)).join("، ")}</small></div></div>`).join("")}</div>
    ${miss.length > shown.length ? `<p class="muted small">+ ${miss.length - shown.length} بعد…</p>` : ""}</div>`;
}

export async function secGrades(el, ensure) {
  await ensure();
  const sets = (await S.api.query("personalInfo", { where: [["kind", "==", "grade"]] }).catch(() => [])).sort((a, b) => b.createdAt - a.createdAt);
  el.innerHTML = `<div class="note-card"><strong>شلون تشتغل؟</strong> ترفع نتيجة امتحان (ملف Excel أو تلصق الجدول)، والمنصة تطابق كل سطر ويا الطالب بالكود أو بالاسم. كل طالب يشوف درجته بس بـ«دراستي ← درجاتي»، ويا معدل الدفعة والتوزيع بدون أسماء.</div>
    <div class="row-actions"><button class="btn primary" id="newg">+ رفع نتيجة</button><button class="btn" id="saayc">⚙️ تقسيم السعي</button><button class="btn" id="grimp">📥 نتائج جاهزة</button><button class="btn" id="grcov">📊 التغطية</button></div>
    <div class="clist">${sets.map((s) => `<div class="crow gsrow"><div><strong>${esc(s.subject || "")} · ${esc(s.title)}</strong><small>${fmtDate(s.createdAt)} · ${s.url ? "📄 PDF · " : ""}${s.rowCount ? `${s.rowCount} طالب` : "ملف بس"}${s.stats ? ` · المعدل ${fmt(s.stats.avg)}/${fmt(s.max)}` : ""}</small></div>
      <div class="u-side"><label class="switch sm"><input type="checkbox" data-gact="${esc(s.id)}" ${s.active ? "checked" : ""}><i></i></label><button class="btn sm" data-gpart="${esc(s.id)}">السعي</button><button class="btn sm" data-gedit="${esc(s.id)}">✏️ تعديل درجة</button>${s.pending ? `<button class="btn sm primary" data-gpend="${esc(s.id)}">⏳ ${s.pending} معلّق</button>` : ""}<button class="btn sm" data-gurl="${esc(s.id)}">رابط</button><button class="btn sm danger" data-gdel="${esc(s.id)}">حذف</button></div></div>`).join("") || `<div class="empty"><p>ما رفعت أي نتيجة بعد</p></div>`}</div>`;
  $("#newg", el).onclick = () => newGrade(() => secGrades(el, ensure));
  $("#saayc", el).onclick = () => editAssess();
  $("#grimp", el).onclick = () => { const v = prompt("الصق رابط النتائج الجاهزة (اللي يبدي بـ https://mucom50.github.io/#grimport=)"); const m = v && v.match(/grimport=([\w-]+)/); if (m) importGradesLink(m[1]); else if (v) toast("الرابط مو صحيح", "err"); };
  $$("[data-gpart]", el).forEach((x) => (x.onclick = async () => {
    const s = sets.find((y) => y.id === x.dataset.gpart), cfg = (await assessCfg())[skey(s.subject)];
    if (!cfg) return toast(`ماكو تقسيم سعي لمادة ${s.subject} — سوّيه من «⚙️ تقسيم السعي»`, "err");
    const b = openSheet(`<div class="form" data-noeli><h2>ينحسب ضمن</h2><p class="muted small">${esc(s.subject)} · ${esc(s.title)}</p>
      <select id="gpp"><option value="">— ما ينحسب بالسعي —</option>${cfg.parts.map((p) => `<option value="${esc(p.id)}" ${s.part === p.id ? "selected" : ""}>${esc(p.label)} (${fmt(p.w)})</option>`).join("")}</select>
      <button class="btn primary block mt" id="gps">حفظ</button></div>`);
    $("#gps", b).onclick = async () => { await S.api.update(`personalInfo/${s.id}`, { part: $("#gpp", b).value }); closeSheet(); toast("انحفظ"); secGrades(el, ensure); };
  }));
  $$("[data-gpend]", el).forEach((x) => (x.onclick = () => openPending(sets.find((y) => y.id === x.dataset.gpend), () => secGrades(el, ensure))));
  $("#grcov", el).onclick = () => coverage(sets);
  $$("[data-gedit]", el).forEach((x) => (x.onclick = () => editOne(sets.find((y) => y.id === x.dataset.gedit), () => secGrades(el, ensure))));
  $$("[data-gact]", el).forEach((x) => (x.onchange = async () => { await S.api.update(`personalInfo/${x.dataset.gact}`, { active: x.checked }); toast(x.checked ? "صارت ظاهرة للطلاب" : "انخفت عن الطلاب"); }));
  $$("[data-gurl]", el).forEach((x) => (x.onclick = () => {
    const s = sets.find((y) => y.id === x.dataset.gurl);
    const b = openSheet(`<div class="form" data-noeli><h2>رابط القائمة الرسمية</h2><p class="muted small">${esc(s.subject || "")} · ${esc(s.title)}</p>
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

async function newGrade(done, preset) {
  const subs = (await getSubjects().catch(() => [])).filter((x) => x.stage === currentStage()).map((x) => x.name);
  const b = openSheet(`<div class="form" data-noeli><h2>رفع نتيجة امتحان</h2>
    <div class="two"><label class="field"><span>المادة</span><input id="gs" list="gsl" maxlength="60" placeholder="Pathology"><datalist id="gsl">${subs.map((x) => `<option value="${esc(x)}">`).join("")}</datalist></label>
      <label class="field"><span>الامتحان</span><input id="gt" maxlength="80" placeholder="Midterm — نظري"></label></div>
    <div class="two"><label class="field"><span>الدرجة الكاملة</span><input id="gm" type="number" inputmode="decimal" value="100" min="1"></label>
      <label class="field"><span>درجة النجاح</span><input id="gp" type="number" inputmode="decimal" value="50" min="0"></label></div>
    <label class="field"><span>ينحسب ضمن السعي <em>(اختياري)</em></span><select id="gpart"><option value="">— اكتب المادة أول —</option></select></label>
    <label class="field"><span>رابط القائمة الرسمية PDF <em>(يشوفه كل الطلاب)</em></span><input id="gu" dir="ltr" placeholder="https://drive.google.com/..."></label>
    <label class="field"><span>ملاحظة للطلاب <em>(اختياري)</em></span><input id="gn" maxlength="200" placeholder="الاعتراضات لحد يوم الخميس"></label>
    <p class="muted small">تكدر تنشر الرابط بس، أو ترفع الجدول هم حتى كل طالب يشوف درجته ويا معدل الدفعة.</p>
    <button class="btn primary block" type="button" id="gonly">نشر الملف بس (بدون جدول)</button>
    <div class="two"><label class="btn file-btn block">📄 اختر ملف PDF / Excel / CSV<input type="file" id="gf" accept=".pdf,application/pdf,.csv,.xlsx,.xls,text/csv" multiple hidden></label>
      <button class="btn block" type="button" id="gpaste">📋 لصق الجدول</button></div>
    <div id="gpa" hidden><textarea id="gtxt" rows="6" dir="auto" placeholder="انسخ الأعمدة من Excel أو Google Sheets والصقها هنا (أول سطر = العناوين)&#10;مثال:&#10;الاسم	الدرجة&#10;علي حسين كاظم جبار	78"></textarea><button class="btn primary-soft block mt" id="gread">قراءة الجدول</button></div>
    <div id="gmap"></div></div>`);
  const cfgAll = await assessCfg();
  const fillParts = () => { const c = cfgAll[skey($("#gs", b).value)];
    $("#gpart", b).innerHTML = c ? `<option value="">— ما ينحسب بالسعي —</option>${c.parts.map((p) => `<option value="${esc(p.id)}">${esc(p.label)} (${fmt(p.w)} من ${fmt(c.total)})</option>`).join("")}` : `<option value="">ماكو تقسيم سعي لهالمادة</option>`; };
  $("#gs", b).addEventListener("input", fillParts); fillParts();
  if (preset) {
    $("#gs", b).value = preset.subject; $("#gt", b).value = preset.title; $("#gm", b).value = preset.max; $("#gp", b).value = preset.pass;
    fillParts(); if (preset.part) $("#gpart", b).value = preset.part;
    mapTable(b, preset.table, preset.title, done);
  }
  $("#gonly", b).onclick = async () => {
    const subject = $("#gs", b).value.trim(), title = $("#gt", b).value.trim(), url = $("#gu", b).value.trim();
    if (!subject || !title) return toast("اكتب المادة واسم الامتحان", "err");
    if (!/^https:\/\//.test(url)) return toast("حط رابط الـ PDF (يبدأ بـ https://)", "err");
    try { await S.api.add("personalInfo", { kind: "grade", title, subject, url, part: $("#gpart", b).value, max: +$("#gm", b).value || 100, pass: +$("#gp", b).value || 50, note: $("#gn", b).value.trim(), stats: null, showRank: false, columns: [], active: true, rowCount: 0, createdAt: NOW });
      audit("grade_create", "", `${subject} · ${title} · PDF`); closeSheet(); toast("انتشرت القائمة ✓"); done && done(); } catch (e) { console.error(e); toast("تعذر النشر", "err"); }
  };
  $("#gm", b).oninput = () => { const m = +$("#gm", b).value; if (m > 0) $("#gp", b).value = +(m / 2).toFixed(2); };
  $("#gpaste", b).onclick = () => { $("#gpa", b).hidden = false; $("#gtxt", b).focus(); };
  $("#gread", b).onclick = () => { const t = parseCSV($("#gtxt", b).value); if (t.length < 2) return toast("ما لكيت جدول — تأكد أول سطر بيه العناوين", "err"); mapTable(b, t, "لصق", done); };
  $("#gf", b).onchange = async (e) => {
    const files = [...e.target.files]; if (!files.length) return; const file = files[0];
    const pdfs = files.filter((f) => /\.pdf$/i.test(f.name) || f.type === "application/pdf");
    let t;
    if (pdfs.length) {
      // PDF: نقراه داخل التلفون نفسه — الأسماء والدرجات ما تطلع لأي خدمة خارجية
      const lab = e.target.closest("label"), tn = lab.firstChild, old = tn.textContent; tn.textContent = "⏳ يقرا الـ PDF… ";
      try { t = await (await import("./pdfgrades.js")).pdfTable(pdfs); } catch (err) { console.error(err); toast("تعذر قراءة الـ PDF — جرّب Excel أو لصق الجدول", "err"); return; }
      finally { tn.textContent = old; e.target.value = ""; }
      if (t.length < 2) return toast("ما لگيت جدول أسماء ودرجات بالـ PDF — إذا هو صورة (سكانر) لازم Excel أو لصق", "err");
      return mapTable(b, t, pdfs.length > 1 ? `${pdfs.length} ملفات PDF` : file.name, done);
    }
    try { t = await readTable(file); } catch { return toast("تعذر قراءة الملف", "err"); }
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
  let R = [], PEND = [];
  const pick = {}; // اختيار يدوي: الاسم بالملف ← كود الطالب ("-" = تجاهل)
  const run = () => {
    const ic = +$("#gid", b).value, mi = +$("#gmc", b).value, max = +$("#gm", b).value || 100;
    const xs = $$("[data-gx]", b).filter((x) => x.checked).map((x) => +x.dataset.gx);
    const byCode = /كود|code/i.test(head[ic]);
    const codes = new Map(S.roster.map((r) => [String(r.code || "").toUpperCase(), r]));
    const used = new Map(), miss = [], missNo = [], dup = [], over = [], fz = [];
    R = []; PEND = [];
    body.forEach((row) => {
      const id = String(row[ic] || "").trim(); if (!id) return;
      let r = null;
      if (byCode) r = codes.get(id.toUpperCase().replace(/\s|\//g, "")) || null;
      else {
        const exact = S.roster.filter((x) => nameScore(id, x.name) === 1);
        const near = exact.length ? exact : S.roster.filter((x) => nameScore(id, x.name) >= 0.75 || (nameKey(id) && nameKey(id) === nameKey(x.name)));
        r = near.length === 1 ? near[0] : null;
        if (!r && pick[id] && pick[id] !== "-") { r = codes.get(String(pick[id]).toUpperCase()) || null; if (r) fz.push({ id, r }); }
        if (!r && !pick[id]) { const top = fuzzyTop(id, S.roster); if (top[0] && top[0].s >= 0.88 && (!top[1] || top[0].s - top[1].s >= 0.15)) { r = top[0].x; fz.push({ id, r }); } }
      }
      if (!r || !r.code) { const rw = String(row[mi] ?? "").trim(); if (num(rw) != null) { miss.push(id); if (pick[id] !== "-") PEND.push({ n: id, raw: rw }); } else missNo.push(id); return; }
      if (used.has(r.code)) { dup.push(id); PEND.push({ n: id, raw: String(row[mi] ?? "").trim(), why: "مكرر على نفس الطالب" }); return; }
      const raw = String(row[mi] ?? "").trim(), mark = num(raw);
      if (mark != null && (mark < 0 || mark > max)) { over.push(`${id}: ${raw}`); PEND.push({ n: id, raw, why: "خارج المدى", code: r.code }); return; } // ما تنشر — صحّحها وارفعها بعدين
      used.set(r.code, 1);
      R.push({ code: r.code, name: r.name, src: id, claimedBy: r.claimedBy || "", mark, markText: mark == null ? raw : "", values: Object.fromEntries(xs.map((c) => [head[c], String(row[c] ?? "")])) });
    });
    const st = statsOf(R.map((x) => x.mark), max, +$("#gp", b).value || max / 2);
    $("#gprev", b).innerHTML = `<div class="preview">
      <p>✅ <strong>${R.length}</strong> طالب انطابق${R.filter((x) => x.mark == null).length ? ` · ${R.filter((x) => x.mark == null).length} بدون رقم (مثل «غائب»)` : ""}</p>
      ${(() => { const acc = R.filter((x) => x.claimedBy).length; return `<p class="muted small">👤 ${acc} منهم عدهم حساب بالمنصة · ${R.length - acc} بعدهم ما مسجلين (درجتهم تنحفظ على كودهم وتطلعلهم من يسجلون)</p>`; })()}
      ${st ? `<p class="muted small">المعدل ${fmt(st.avg)} · أعلى ${fmt(st.hi)} · أقل ${fmt(st.lo)} · نجاح ${Math.round((st.passN / st.n) * 100)}%</p>` : ""}
      ${fz.length ? `<details class="gr-fz"><summary>🔎 انطابقوا تقريبياً (${fz.length}) — تأكد منهم</summary>${fz.map((f) => `<div class="gr-mm"><span>${esc(f.id)}</span><b>← ${esc(f.r.name)}</b><button class="btn sm ghost" data-gno="${esc(f.id)}">مو هو</button></div>`).join("")}</details>` : ""}
      ${miss.length ? `<div class="gr-miss2"><p class="warn-t">⚠️ عدهم درجة بس ما انطابقوا (${miss.length}) — اختار الطالب الصحيح، واللي تتركه ينحفظ «معلّق» وتربطه بعدين:</p><p class="muted small">إذا ما إله اسم بالقائمة الرسمية: خليه. القائمة الرسمية تنعدل بس من «القائمة الرسمية» حسب قوائم الكلية، وبعدها تربط درجته من زر «⏳ معلّق».</p>${(() => { const n = miss.filter((id) => { const t = fuzzyTop(id, S.roster, 1)[0]; return t && t.s >= 0.75 && !used.has(t.x.code); }).length; return n ? `<button class="btn sm block" id="gallsug">🧠 اعتمد الاقتراح الأقوى لـ ${n} طالب (اقتراحه قوي) — وراجع الباقي</button>` : ""; })()}${miss.map((id) => { let top = fuzzyTop(id, S.roster, 4); const none = !top.length;
        if (none) { const f = nameTokens(id)[0]; top = S.roster.filter((x) => x.code && nameTokens(x.name)[0] === f).slice(0, 25).map((x) => ({ x })); }
        return `<label class="gr-mm"><span>${esc(id)}${none ? ` <em class="gr-nf">ماكو اسم قريب بالقائمة الرسمية${top.length ? " — هذولة نفس الاسم الأول" : ""}</em>` : ""}</span><select data-gpick="${esc(id)}"><option value="">— اختار —</option>${top.map((c) => `<option value="${esc(c.x.code)}" ${used.has(c.x.code) ? "disabled" : ""}>${esc(c.x.name)}${used.has(c.x.code) ? " (مستخدم)" : ""}</option>`).join("")}<option value="-" ${pick[id] === "-" ? "selected" : ""}>تجاهل</option></select></label>`; }).join("")}</div>` : ""}
      ${PEND.length ? `<p class="muted small">⏳ ${PEND.length} درجة ما انطابقت راح تنحفظ «معلّقة» (يشوفها الكادر بس) — تربطها بعدين بدون إعادة رفع.</p>` : ""}
      ${missNo.length ? `<details class="gr-fz"><summary>💤 ما انطابقوا وماعدهم درجة (${missNo.length}) — غائب/فارغ، يتجاهلون تلقائياً</summary><p class="muted small">${esc(missNo.join("، "))}</p></details>` : ""}
      ${dup.length ? `<p class="warn-t">⚠️ مكرر (${dup.length}): ${esc(dup.slice(0, 5).join("، "))}</p>` : ""}
      ${over.length ? `<p class="warn-t">⛔ درجات أكبر من الكاملة أو سالبة (${over.length}) — ما راح تنشر لهذولة: ${esc(over.slice(0, 5).join("، "))}. إذا الدرجة الكاملة غلط صحّحها فوك.</p>` : ""}
      ${R[0] ? `<p class="muted small">مثال: ${esc(R[0].name)} ← ${esc(R[0].mark != null ? fmt(R[0].mark) : R[0].markText)}</p>` : ""}</div>`;
    $$("[data-gpick]", b).forEach((x) => (x.onchange = () => { if (x.value) { pick[x.dataset.gpick] = x.value; run(); } }));
    const gall = $("#gallsug", b); if (gall) gall.onclick = (e) => { e.preventDefault(); const taken = new Set(used.keys());
      miss.forEach((id) => { const t = fuzzyTop(id, S.roster, 1)[0]; if (t && t.s >= 0.75 && !taken.has(t.x.code)) { pick[id] = t.x.code; taken.add(t.x.code); } }); run(); toast("انعتمدت الاقتراحات — تكدر تراجعها بـ«انطابقوا تقريبياً»"); };
    $$("[data-gno]", b).forEach((x) => (x.onclick = (e) => { e.preventDefault(); pick[x.dataset.gno] = "-"; run(); }));
    return { st, over, max };
  };
  $$("#gid, #gmc, [data-gx], #gm, #gp", b).forEach((x) => (x.onchange = run)); run();
  $("#gsave", b).onclick = async () => {
    const subject = $("#gs", b).value.trim(), title = $("#gt", b).value.trim();
    if (!subject || !title) return toast("اكتب المادة واسم الامتحان", "err");
    const url = $("#gu", b).value.trim(); if (url && !/^https:\/\//.test(url)) return toast("رابط الـ PDF لازم يبدأ بـ https://", "err");
    const { st, over, max } = run();
    if (!R.length) return toast("ماكو طلاب انطابقوا", "err");
    const pass = +$("#gp", b).value || max / 2, rank = $("#grk", b).checked;
    if (rank) { const ms = R.map((x) => x.mark).filter((x) => x != null).sort((a, c) => c - a);
      R.forEach((x) => { if (x.mark == null) return; x.rank = ms.indexOf(x.mark) + 1; x.of = ms.length; x.ties = ms.filter((m) => m === x.mark).length - 1; }); }
    const btn = $("#gsave", b); btn.disabled = true; btn.textContent = "جاري النشر…";
    try {
      const id = S.api.newId("personalInfo");
      await S.api.batch(R.map((x) => ({ op: "set", path: `personalInfo/${id}/rows/${x.code}`, data: { mark: x.mark, markText: x.markText, values: x.values, src: x.src, ...(x.rank ? { rank: x.rank, of: x.of, ties: x.ties } : {}) } })));
      // الأسماء اللي ما انطابقت ما تضيع: تنحفظ بمكان يشوفه الكادر بس (رقمه مو كود طالب)
      if (PEND.length) await S.api.set(`personalInfo/${id}/rows/_pending`, { items: PEND.map((x) => ({ ...x, mark: num(x.raw) })), at: Date.now() });
      await S.api.set(`personalInfo/${id}`, { kind: "grade", title, subject, url, part: $("#gpart", b).value, max, pass, note: $("#gn", b).value.trim(), stats: $("#gst", b).checked ? st : null, showRank: rank, columns: [], active: true, rowCount: R.length, pending: PEND.length, createdAt: NOW });
      audit("grade_create", id, `${subject} · ${title} · ${R.length}`); closeSheet(); toast(PEND.length ? `انتشرت ✓ · ${PEND.length} معلّقين تكدر تربطهم بعدين` : "انتشرت ✓ كل طالب يشوف درجته بس"); done && done();
    } catch (e) { console.error(e); toast("تعذر النشر", "err"); btn.disabled = false; btn.textContent = "نشر النتيجة"; }
  };
}

async function editAssess() {
  const cfg = await assessCfg();
  const subs = Object.values(cfg).map((c) => c.name);
  const b = openSheet(`<div class="form" data-noeli><h2>تقسيم السعي الفصلي</h2>
    <p class="muted small">لكل مادة: سطر لكل جزء بالشكل <b>الاسم | درجته | كم امتحان | ينحسب الأعلى</b> (آخر رقمين اختياريين).</p>
    <label class="field"><span>المادة</span><input id="as" list="asl" dir="ltr" value="${esc(subs[0] || "")}"><datalist id="asl">${subs.map((x) => `<option value="${esc(x)}">`).join("")}</datalist></label>
    <label class="field"><span>السعي الكلي</span><input id="at" type="number" inputmode="decimal" value="10"></label>
    <label class="field"><span>الأجزاء</span><textarea id="ap" rows="6" placeholder="امتحان فصلي أول | 3&#10;امتحان فصلي ثاني | 3&#10;كوزات عملي | 2 | 3 | 2&#10;كوزات نظري | 2"></textarea></label>
    <p class="muted small">مثال: «كوزات عملي | 2 | 3 | 2» = الكوزات العملية إلها درجتين، 3 كوزات وينحسب أعلى 2.</p>
    <button class="btn primary block" id="asv">حفظ</button></div>`);
  const load = () => { const c = cfg[skey($("#as", b).value)]; if (!c) { $("#ap", b).value = ""; return; }
    $("#at", b).value = c.total; $("#ap", b).value = c.parts.map((p) => [p.label, p.w, p.count || "", p.best || ""].join(" | ").replace(/( \| )+$/, "")).join("\n"); };
  $("#as", b).addEventListener("change", load); load();
  $("#asv", b).onclick = async () => {
    const name = $("#as", b).value.trim(), total = +$("#at", b).value; if (!name || !(total > 0)) return toast("اكتب المادة والسعي الكلي", "err");
    const old = cfg[skey(name)];
    const parts = $("#ap", b).value.split("\n").map((l) => l.split("|").map((x) => x.trim())).filter((x) => x[0]).map(([label, w, count, best], i) => {
      const prev = old && old.parts.find((p) => p.label === label);
      return { id: prev ? prev.id : "p" + Date.now().toString(36) + i, label, w: +w || 0, ...(+count ? { count: +count } : {}), ...(+best ? { best: +best } : {}) };
    });
    if (!parts.length || parts.some((p) => !p.w)) return toast("كل جزء لازم يكون إله درجة", "err");
    const sum = parts.reduce((a, p) => a + p.w, 0); if (Math.abs(sum - total) > 0.01) return toast(`مجموع الأجزاء ${sum} مو ${total}`, "err");
    const d = (await S.api.get("site/assess").catch(() => null)) || {};
    await S.api.set("site/assess", { subjects: { ...(d.subjects || {}), [skey(name)]: { name, total, parts } }, updatedAt: NOW });
    audit("assess_edit", skey(name), `${name} · ${parts.length} أجزاء`); closeSheet(); toast("انحفظ تقسيم السعي");
  };
}

// 📥 رفع جاهز من رابط الممثلية: #grimport=<مفتاح> — الملف مشفّر بالمستودع والمفتاح بالرابط بس
export async function importGradesLink(k) {
  if (!isStaff()) return toast("هذا الرابط للممثلية فقط", "err");
  let J;
  try {
    const b64 = (x) => Uint8Array.from(atob(x.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((x.length + 3) % 4)), (c) => c.charCodeAt(0));
    const raw = b64((await (await fetch(`data/gr-import.enc?v=${Date.now()}`, { cache: "no-store" })).text()).trim());
    const key = await crypto.subtle.importKey("raw", b64(k), "AES-GCM", false, ["decrypt"]);
    J = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: raw.slice(0, 12) }, key, raw.slice(12))));
  } catch (e) { console.error(e); return toast("تعذر فتح الرابط — ناقص أو انتهى", "err"); }
  await (await import("./admin.js")).ensure();
  const doneK = "mucom50.grimp.done", D = new Set(JSON.parse(localStorage.getItem(doneK) || "[]"));
  const show = async () => {
    const ex = await S.api.query("personalInfo", { where: [["kind", "==", "grade"]] }).catch(() => []);
    const same = (p) => ex.filter((x) => x.subject === p.subject && x.title === p.title);
    const b = openSheet(`<div class="form" data-noeli><h2>📥 نتائج جاهزة للنشر</h2><p class="muted small">${J.sets.length} نتائج · كل وحدة: تفتح المعاينة والمطابقة، وانت تتأكد وتضغط «نشر». الأسماء والدرجات ما تطلع لأي خدمة خارجية.</p>
      <div class="clist">${J.sets.map((p, i) => { const s2 = same(p); return `<div class="crow"><div><strong>${D.has(p.key) ? "✅ " : ""}${esc(p.subject)} · ${esc(p.title)}</strong><small>${p.table.length - 1} طالب · من ${fmt(p.max)}${p.note ? " · " + esc(p.note) : ""}</small>
        ${s2.length ? `<small class="warn-t">⚠️ أكو نتيجة منشورة بنفس الاسم — احذفها من «الدرجات والنتائج» قبل حتى ما تنحسب مرتين</small>` : ""}</div>
        <div class="u-side"><button class="btn sm ${D.has(p.key) ? "" : "primary"}" data-gi="${i}">${D.has(p.key) ? "إعادة" : "رفع"}</button></div></div>`; }).join("")}</div></div>`);
    $$("[data-gi]", b).forEach((x) => (x.onclick = () => { const p = J.sets[+x.dataset.gi]; closeSheet();
      newGrade(() => { D.add(p.key); localStorage.setItem(doneK, JSON.stringify([...D])); setTimeout(show, 300); }, p); }));
  };
  show();
}

// أدوات لصفحة «موادي» بدراستي
export const gradeKit = { allGrades: () => allGrades(), assessCfg, calcSaay, openSaay, openGrade, markSeen: (id) => markSeen(id), seen: () => seen(), skey, fmt, pctOf: (s, m) => pctOf(s, m), band };
