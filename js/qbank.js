// بنك الأسئلة (MCQ فقط): مادة ← نظري/عملي ← موضوع ← ملزمة
// الأسئلة المعتمدة تنخزن «حزمة» وحدة لكل موضوع (قراءة وحدة مهما كثرت الأسئلة)، وفهرس واحد لكل البنك
import { NOW } from "./data.js";
import { S, needMember, isStaff, isLeader, canLectures, audit, getSubjects, getLecturesOf, currentStage, vcDrop } from "./state.js";
import { $, $$, esc, toast, openSheet, closeSheet, confirmClick, icon, ago } from "./ui.js";
import * as MB from "./mistakes.js";
import { isOff, needNet } from "./net.js";

const KN = { theory: "نظري", practical: "عملي" };
const SRC = { past: "من امتحان سابق", handout: "من الملزمة", student: "من طالب", ai: "مولّد بالمساعد الذكي", staff: "من الكادر" };
const L = ["A", "B", "C", "D", "E", "F"];
const LVN = { 1: "سهل", 2: "متوسط", 3: "صعب" }; // صعوبة السؤال (أسئلة الملازم)
const canReview = () => isStaff() || isLeader() || canLectures();
const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
const TTL = 3 * 36e5; // الحزم تنحفظ بالتلفون 3 ساعات

/* ---------- مفاتيح وتخزين ---------- */
export const bundleId = (subj, kind, sec) => `${subj}__${kind}__${String(sec || "عام").replace(/[^\p{L}\p{N}]+/gu, "_").slice(0, 60)}`;
// 📴 بدون نت: النسخة المحفوظة مهما قدمت؛ وإذا التحميل فشل ما نمسح المحفوظ بنسخة فارغة
export async function getIndex(force = false) {
  const c = LS("mucom50.qidx");
  if (c && (isOff() || (!force && Date.now() - c.t < TTL / 3))) return c.d;
  // ⚡ (حسن 17/12) النسخة المحفوظة تطلع فوراً، والجديدة تنجاب بالخلفية (نفس القراءة اللي چانت) وترسم إذا تغيّرت وهو بعده بواجهة البنك
  if (c && !force) { if (!IDXP) IDXP = fetchIndex(c, false).then((d) => { IDXP = null; if (JSON.stringify(d) !== JSON.stringify(c.d) && V && V.isConnected && S.tab === "qbank" && !nav.subj) renderBank(V); }).catch(() => (IDXP = null)); return c.d; }
  return fetchIndex(c, force);
}
let IDXP = null;
async function fetchIndex(c, force) {
  const d = (!force && (await import("./static.js").then((m) => m.staticQIndex()).catch(() => null))) || (await S.api.get("qbank/_index").catch(() => null));
  if (!d || !d.subjects) return c ? c.d : { subjects: {} };
  LS("mucom50.qidx", { t: Date.now(), d }); return d;
}
async function getBundle(id, force = false) {
  const c = LS("mucom50.qb." + id);
  if (c && (isOff() || (!force && Date.now() - c.t < TTL))) return c.d;
  const d = (!force && (await import("./static.js").then((m) => m.staticQDoc(id)).catch(() => null))) || (await S.api.get(`qbank/${id}`).catch(() => null));
  if (!d || !Array.isArray(d.qs)) return c ? c.d : { qs: [] };
  LS("mucom50.qb." + id, { t: Date.now(), d }); return d;
}
// 🔎 البحث العام (ai.js openSearch) يدوّر بأسئلة البنك (2026-12-13): الحزم المحفوظة بالتلفون أول — فوري، بدون نت وبدون قراءة —
//    و«دوّر بكل البنك» (all) ينزّل الباقي من النسخة الثابتة المشفّرة أول (static.js)، وبعدها Firestore. match(نص) ← درجة (0 = ما يطابق)
export async function searchQs(match, { all = false, limit = 8 } = {}) {
  const idx = await getIndex(), subs = (await getSubjects().catch(() => [])).filter((x) => x.stage === currentStage());
  const out = []; let miss = 0, seen = 0;
  const PT = { past: "نهائي", mid: "فصلي" }, plab = (p) => `📜 ${p.ti || PT[p.t] || "ورقة امتحان"}${p.y ? " " + p.y : ""}`.trim();
  const src = subs.flatMap((sub) => [...Object.entries(((idx.subjects || {})[sub.id] || {}).b || {}).map(([bid, meta]) => [sub, bid, meta]),
    ...Object.entries(idx.papers || {}).filter(([, p]) => p && p.s === sub.id).map(([bid, p]) => [sub, bid, { n: p.n, section: plab(p), kind: p.k }])]);   // + أوراق الامتحانات السابقة
  for (const [sub, bid, meta] of src) {
    if (!meta || !meta.n) continue;
    const c = LS("mucom50.qb." + bid); let bd = c && c.d;
    if (!bd) { if (!all || isOff()) { miss++; continue; } bd = await getBundle(bid).catch(() => null); }
    if (!bd || !Array.isArray(bd.qs)) continue; seen++;
    for (const q of bd.qs) {
      if (!q || !q.q || !Array.isArray(q.o)) continue;
      const sc = match(`${q.q} ${q.o.join(" ")} ${q.x || ""} ${q.lecTitle || ""}`);
      if (sc) out.push({ q: { ...q, b: bid }, s: sc, sub: sub.name || "", sec: meta.section || bd.section || "", kind: meta.kind || bd.kind || "" });
    }
  }
  out.sort((a, c) => c.s - a.s);
  return { hits: out.slice(0, limit), total: out.length, miss, seen };
}
// 📥 «جهّز الدراسة بدون نت» (offline.js): ينزّل الفهرس وكل حزم المواد المطلوبة بالتلفون. يرجّع {banks, qs, fail}
export async function prefetchAll(subjIds, onP = () => {}) {
  const idx = await getIndex(); const ids = [];                      // النسخة الثابتة أول (بلا قراءات Firestore)
  subjIds.forEach((s) => Object.entries((idx.subjects[s] || {}).b || {}).forEach(([id, x]) => (+x.n || 0) > 0 && ids.push(id)));
  let qs = 0, fail = 0;
  for (let i = 0; i < ids.length; i++) {
    const b = await getBundle(ids[i]).catch(() => null);
    if (b && b.qs && b.qs.length) qs += b.qs.length; else fail++;
    onP(i + 1, ids.length);
  }
  return { banks: ids.length - fail, qs, fail, ids };
}
export const cachedBanks = () => { try { return Object.keys(localStorage).filter((k) => k.startsWith("mucom50.qb.")).length; } catch { return 0; } };
export const dropCache = (id) => { try { localStorage.removeItem("mucom50.qb." + id); localStorage.removeItem("mucom50.qidx"); } catch {} };

/* ---------- تقدّم الطالب (بالتلفون بس، بدون قراءات) ---------- */
export const wrongCount = () => Object.values(prog().q).filter((x) => x.wrong).length;
const prog = () => LS("mucom50.qprog") || { q: {}, days: {} };
function record(qid, bid, ok) {
  const p = prog(), x = p.q[qid] || { n: 0, ok: 0, wrong: false, b: bid };
  if (!p.okSince) p.okSince = Date.now();   // 🎞️ من وكت نحسب الصح باليوم (قبلها «ملف الأسبوع» ما يعرض نسبة)
  x.n++; if (ok) x.ok++; x.wrong = !ok; x.b = bid; x.t = Date.now(); p.q[qid] = x;
  const d = new Date().toDateString(); p.days[d] = (p.days[d] || 0) + 1;
  if (ok) { p.okd = p.okd || {}; p.okd[d] = (p.okd[d] || 0) + 1; const ko = Object.keys(p.okd); if (ko.length > 60) delete p.okd[ko[0]]; }   // 🎞️ «ملف الأسبوع»: نسبة الصح
  const keys = Object.keys(p.days); if (keys.length > 60) delete p.days[keys[0]];
  LS("mucom50.qprog", p);
}
// لـ «لوحة الأدلة» (evidence.js): مراجعة غلطة من البنك تنحسب بالتقدّم مثل أي جواب
export const recordAnswer = (qid, bid, ok) => record(qid, bid, ok);
export const dayStats = () => { const p = prog(); return { days: p.days || {}, okd: p.okd || {}, okSince: p.okSince || 0 }; };
// 📕 دفتر أغلاطي: السؤال كامل (بخياراته وشرحه) ينحفظ وقت الغلط، فالمراجعة ما تحتاج تقرا الحزمة مرة ثانية
const mQ = (q, b) => ({ id: "qb:" + q.id, src: "qb", bid: String(b || ""), sid: String(b || "").split("__")[0], tag: q.lecTitle || q.sec || "", q: q.q, o: q.o, ai: q.a, x: [q.x || "", q.img ? "📷 السؤال بيه صورة — تشوفها ببنك الأسئلة" : ""].filter(Boolean).join("\n") });
// النقل مرة وحدة: الأسئلة الغلط اللي حزمتها بعدها محفوظة بالتلفون (صفر قراءات)
export function mistakesOf() {
  const p = prog(), out = [];
  for (const [qid, x] of Object.entries(p.q || {})) { if (!x || !x.wrong) continue; const c = LS("mucom50.qb." + x.b), q = c && c.d && (c.d.qs || []).find((y) => y.id === qid); if (q) out.push(mQ(q, x.b)); }
  return out;
}
const mastery = (qs) => { const p = prog().q; const seen = qs.filter((q) => p[q.id]); return { seen: seen.length, ok: seen.filter((q) => !p[q.id].wrong).length }; };

/* ---------- الشاشة الرئيسية ---------- */
let V = null, nav = { subj: null, kind: null };
export function bankHome() { nav = { subj: null, kind: null }; }
// زر الرجوع (بالتلفون وبالمنصة) يرجع مستوى وحد ببنك الأسئلة
const qLevel = () => (!nav.subj ? 0 : !nav.kind ? 1 : 2);
const goQ = (n) => { const deeper = (n.subj ? (n.kind ? 2 : 1) : 0) > qLevel(); nav = n; if (deeper) try { history.pushState({ qb: qLevel() }, ""); } catch {} renderBank(V); };
export const qbLevel = () => (V && document.body.contains(V) ? qLevel() : 0);
export function qbBack() { if (nav.kind) nav.kind = null; else nav.subj = null; renderBank(V); }
addEventListener("popstate", () => {
  if (window.__navHandled || window.__rdOpen || !V || !document.body.contains(V) || S.tab !== "qbank" || !qLevel()) return;
  if (document.querySelector("#sheet-root.open")) return;
  window.__navHandled = true; qbBack();
});
export async function renderBank(v) {
  V = v; setTimeout(() => dispatchEvent(new Event("navchange")), 0);
  v.innerHTML = `<div class="skel"></div>`;
  const [subs, idx] = await Promise.all([getSubjects().catch(() => []), getIndex()]);
  const cur = subs.filter((x) => x.stage === currentStage());
  if (!nav.subj) return drawHome(v, cur, idx);
  if (!nav.kind) return drawKinds(v, cur, idx);
  return drawTopics(v, cur, idx);
}
// 🤔 قائمة الأجوبة المشكوك بيها (للكادر): كل سؤال ← «✓ الجواب صح» (يشيل التحذير نهائياً) أو «✏️ صلّحه» (تختار الصح ← البنك يتحدّث للكل)
function doubtSheet(L, sec, gone) {
  const b = openSheet(`<div class="qb-dl"><h2>🤔 أجوبة تحتاج مراجعة</h2><p class="muted small">الذكاء الاصطناعي (وراه مراجعة ثانية) يشوف إن الجواب المأشّر بهالأسئلة ممكن غلط. هذا رأي مو حكم — الملزمة هي المرجع.</p>
    ${L.map((x, n) => `<article data-n="${n}"><small dir="auto">${esc(sec(x.b))}</small><p dir="auto">${esc(x.q)}</p>${Array.isArray(x.o) ? `<ul>${x.o.map((o, i) => `<li class="${i === x.a ? "mk" : ""}" data-i="${i}" dir="auto">${i === x.a ? "📌 " : ""}${esc(o)}</li>`).join("")}</ul>` : ""}<p class="qz-obad" dir="auto">🤖 ${esc(x.fix)}</p>
      <div class="qb-dla"><button class="btn sm" data-ok>✓ الجواب صح</button>${Array.isArray(x.o) ? `<button class="btn sm primary-soft" data-fix>✏️ صلّحه</button>` : ""}</div></article>`).join("")}
    <p class="muted small">📌 = الجواب المأشّر هسة بالبنك. التصليح يوصل للكل، و«ليش؟» مال السؤال يتجهّز من جديد بالليل.</p></div>`);
  $$("article[data-n]", b).forEach((ar) => {
    const x = L[+ar.dataset.n], done = (msg) => { ar.innerHTML = `<p class="qb-dlok">${msg}</p>`; gone(x); };
    $("[data-ok]", ar).onclick = async (e) => { e.target.disabled = true; try { await doubtAct(x, null); done("✓ تأكدت — التحذير انشال"); } catch (err) { e.target.disabled = false; toast(err.message || "ما كدرت أحفظ", "err"); } };
    const fx = $("[data-fix]", ar); if (fx) fx.onclick = () => {
      fx.textContent = "👇 اختار الجواب الصح"; fx.disabled = true; ar.classList.add("pick");
      $$("li[data-i]", ar).forEach((li) => (li.onclick = async () => {
        const i = +li.dataset.i; if (i === x.a) return toast("هذا هو المأشّر هسة — إذا صح اضغط «✓ الجواب صح»");
        if (li.dataset.c !== "1") { $$("li[data-i]", ar).forEach((y) => { delete y.dataset.c; y.classList.remove("sel"); }); li.dataset.c = "1"; li.classList.add("sel"); return toast("اضغط مرة ثانية للتأكيد"); }
        try { await doubtAct(x, i); done(`✏️ انصلح — الجواب الصح صار: ${esc(x.o[i])}`); } catch (err) { toast(err.message || "ما كدرت أحفظ", "err"); }
      }));
    };
  });
}
async function doubtAct(x, fix) {
  if (needNet("تصليح الأجوبة")) throw new Error("📶 يحتاج نت");
  if (fix != null) {   // الجواب نفسه بالحزمة (state.js يرفع رقم نسختها وحده) ← «ليش؟» القديم يختفي عند الكل لحد ما يتجهّز بالجواب الصح
    const bd = await S.api.get(`qbank/${x.b}`); if (!bd || !Array.isArray(bd.qs) || !bd.qs.some((q) => q.id === x.id)) throw new Error("السؤال ما موجود بالحزمة (يمكن انحذف)");
    const { id: _id, ...rest } = bd;
    await S.api.set(`qbank/${x.b}`, { ...rest, qs: bd.qs.map((q) => (q.id === x.id ? { ...q, a: fix } : q)), updatedAt: NOW }); dropCache(x.b);
  } else {   // ✓ صح: «ليش؟» يشيل التحذير (ويبقى شايله حتى لو ترقّى الشرح — aiprep.py يحترم ok)
    const ref = `qbank/_eli_qb.${x.b}`, d = await S.api.get(ref).catch(() => null);
    if (d && d.items && d.items[x.id]) { const { id: _i, ...dr } = d, it = { ...d.items[x.id], bad: 0, ok: 1 }; delete it.fix; await S.api.set(ref, { ...dr, v: Date.now(), items: { ...d.items, [x.id]: it } }); }
  }
  const dl = await S.api.get("qbank/_eli_doubt").catch(() => null);
  if (dl && Array.isArray(dl.items)) { const { id: _d, ...dr } = dl; await S.api.set("qbank/_eli_doubt", { ...dr, v: Date.now(), items: dl.items.filter((y) => !(y.b === x.b && y.id === x.id)) }); }
  // التلفونات تجيب الجديد: الممثل يرفع رقم النسخة هسه، وغيره ← تشغيلة الليل (aiprep.py يقرا v الوثيقة)
  const v = Date.now(), q = { doubt: v, ...(fix == null ? { [`qb~${x.b}`]: v } : {}) };
  try { await S.api.set("config/public", { eliq: q }, true); S.pub.eliq = { ...(S.pub.eliq || {}), ...q }; } catch {}
  vcDrop("eli.doubt"); vcDrop("eli.qb." + x.b);   // تلفونك يشوف التغيير هسه
  audit(fix != null ? "qbank_keyfix" : "qbank_keyok", x.b, `${x.id}${fix != null ? ` → ${fix}` : ""}`);
}
const total = (idx, subj, kind) => Object.values((idx.subjects[subj] || {}).b || {}).filter((b) => !kind || b.kind === kind).reduce((a, b) => a + b.n, 0);

// تقدّمك بمادة (من التلفون بس): كم سؤال حليت من حزمها، وكم منها صح بآخر محاولة
function subjProg(idx, sid) {
  const bs = new Set([...Object.keys(((idx.subjects || {})[sid] || {}).b || {}), ...Object.entries(idx.papers || {}).filter(([, p]) => p && p.s === sid).map(([b]) => b)]);
  let n = 0, ok = 0; for (const x of Object.values(prog().q || {})) if (x && bs.has(x.b)) { n++; if (!x.wrong) ok++; }
  return { n, ok };
}
// 🎯 أضعف مواضيعك (2026-12-13): من تقدّمك المحفوظ بالتلفون بس (صفر قراءات) — موضوع حليت بيه 3 أسئلة أو أكثر وأقل من 80% صح هسه
export function weakTopics(idx, cur, max = 3) {
  const p = prog(), by = {};
  for (const x of Object.values(p.q || {})) { if (!x || !x.b) continue; const t = (by[x.b] = by[x.b] || { n: 0, ok: 0 }); t.n++; if (!x.wrong) t.ok++; }
  const PT = { past: "نهائي", mid: "فصلي" };
  const name = (b) => { for (const s of cur) { const m = (((idx.subjects || {})[s.id] || {}).b || {})[b]; if (m) return { sub: s.name || "", sec: m.section || "عام" }; }
    const pp = (idx.papers || {})[b], s = pp && cur.find((c) => c.id === pp.s); return s ? { sub: s.name || "", sec: `📜 ${pp.ti || PT[pp.t] || "ورقة امتحان"}${pp.y ? " " + pp.y : ""}` } : null; };
  return Object.entries(by).map(([b, t]) => ({ b, ...t, m: t.ok / t.n, ...(name(b) || {}) })).filter((t) => t.sub != null && t.n >= 3 && t.m < 0.8)
    .sort((a, c) => a.m - c.m || c.n - a.n).slice(0, max);
}

function drawHome(v, cur, idx) {
  const p = prog(), wrong = Object.values(p.q).filter((x) => x.wrong).length;
  const today = p.days[new Date().toDateString()] || 0;
  let streak = 0; const d = new Date(); if (!p.days[d.toDateString()]) d.setDate(d.getDate() - 1);
  while (p.days[d.toDateString()]) { streak++; d.setDate(d.getDate() - 1); }
  const all = cur.reduce((a, s) => a + total(idx, s.id), 0);
  v.innerHTML = `<section class="qb">
    <header class="lv-head"><div><h2>بنك الأسئلة</h2><p class="muted small">${pl(all, "سؤال")} MCQ · اختار مادة، بعدها الموضوع والملزمة</p></div>
      <div class="lv-acts"><button class="btn sm" id="q-find" aria-label="ابحث بالأسئلة">🔎 ابحث</button><button class="btn sm primary-soft" id="q-contrib">➕ ساهم بسؤال</button>${canReview() ? `<button class="btn sm" id="q-review">المراجعة</button><button class="btn sm" id="q-cov">📊 التغطية</button>` : ""}</div></header>
    ${canReview() ? `<div id="q-doubt"></div>` : ""}
    ${(() => { const W = weakTopics(idx, cur); return W.length ? `<div class="qb-weak"><p class="qb-wh">🎯 ركّز هنا — أضعف مواضيعك</p>${W.map((t) => `<button class="qb-wk" type="button" data-wk="${esc(t.b)}" data-wks="${esc(t.sec)}"><span><b dir="auto">${esc(t.sec)}</b><small><bdi>${esc(t.sub)}</bdi> · ${t.ok} من ${pl(t.n, "سؤال")} صح هسه</small><i class="qb-wbar"><b style="width:${Math.round(t.m * 100)}%"></b></i></span><em>تمرّن ←</em></button>`).join("")}</div>` : ""; })()}
    ${canReview() ? `<button class="qb-ai imp" id="q-imp"><i>📥</i><span><strong>رفع أسئلة ذكي</strong><small>ارفع ورقة واكتب «فصلي أول باثو 2025» — المساعد يرتّبها بمكانها</small></span><b>←</b></button>` : ""}
    <button class="qb-ai" id="q-snap"><i>📸</i><span><strong>صوّر سؤال وحلّه</strong><small>من ورقة امتحان قديمة أو ملزمة — الجواب و«ليش؟» لكل خيار، وتضيفه لدفتر أغلاطي</small></span><b>←</b></button>
    <button class="qb-ai" id="q-ai"><i>🤖</i><span><strong>أسئلة بالذكاء الاصطناعي</strong><small>اختار المادة والملزمة، والمساعد يولّدلك MCQs منها هسة</small></span><b>←</b></button>
    <div class="qb-cards">
      <button class="qb-card daily" id="q-daily"><i>🔥</i><strong>تحدي اليوم</strong><small>5 أسئلة جديدة كل يوم${streak >= 2 ? ` · ${streak} أيام ورا بعض` : ""}</small></button>
      <button class="qb-card" id="q-mock"><i>⏱️</i><strong>امتحان تجريبي</strong><small>اختار المواضيع والوقت، والنتيجة بالآخر</small></button>
      <button class="qb-card" id="q-wrong" ${wrong ? "" : "disabled"}><i>🎯</i><strong>أخطائي</strong><small>${wrong ? `${pl(wrong, "سؤال")} غلطت بيه — عيدهن` : "ماكو أخطاء بعد"}</small></button>
      <button class="qb-card evb" id="q-ev"><i>🧵</i><strong>لوحة الأدلة</strong><small>أخطائك مربوطة بمحاضراتها — شوف وين ضعفك</small></button>
      <button class="qb-card arch" id="q-arch"><i>📜</i><strong>أرشيف الامتحانات</strong><small>${Object.keys(idx.papers || {}).length ? `${pl(Object.keys(idx.papers).length, "امتحان")} · سنوات سابقة، كوزات، فصلي` : "سنوات سابقة، كوزات، فصلي، تقييم"}</small></button>
      <div class="qb-card stat"><i>📊</i><strong>${today} اليوم</strong><small>${pl(Object.keys(p.q).length, "سؤال")} حليته بالمجموع</small></div>
    </div>
    <div class="subj-grid">${cur.map((s, i) => { const m = subjProg(idx, s.id); return `<button class="subj-card c${i % 8}" data-s="${esc(s.id)}"><strong dir="auto">${esc(s.name)}</strong><small>${total(idx, s.id) ? `${pl(total(idx, s.id), "سؤال")}` : "ماكو أسئلة بعد"}</small>${m.n ? `<small class="sc-prog">حليت ${m.n} · <b>${Math.round((m.ok / m.n) * 100)}%</b> صح هسه</small>` : ""}</button>`; }).join("")}</div>
  </section>`;
  $$("[data-s]", v).forEach((b) => (b.onclick = () => goQ({ subj: b.dataset.s, kind: null })));
  $$("[data-wk]", v).forEach((b) => (b.onclick = async () => { const bd = await getBundle(b.dataset.wk).catch(() => null); if (!bd || !(bd.qs || []).length) return toast("الموضوع ما بيه أسئلة هسه", "err");
    quiz(weakFirst(bd.qs).slice(0, 10), { title: "🎯 " + b.dataset.wks, bid: b.dataset.wk, practice: true }); }));
  const imp = $("#q-imp", v); if (imp) imp.onclick = () => import("./papers.js").then((m) => m.openSmartImport(cur, () => { if (S.tab === "qbank") renderBank($("#view")); }));
  // 🤔 للكادر: aiprep.py كل ليلة يفحص الجواب المأشّر لكل سؤال — اللي يشك بيه يطلع هنا حتى يتراجع ويا الملزمة
  const qd = $("#q-doubt", v); if (qd) import("./eli.js").then((m) => m.doubts()).then((L) => {
    if (!L.length || !qd.isConnected) return;
    const sec = (b) => { for (const sx of Object.values(idx.subjects || {})) { const x = ((sx || {}).b || {})[b]; if (x) return x.section || b; } return (idx.papers || {})[b] ? "📜 امتحان سابق" : String(b).split("__").pop().replace(/_/g, " "); };
    const ban = () => { qd.innerHTML = !L.length ? "" : `<button class="qb-doubt" id="q-dbt"><i>🤔</i><span><b>${pl(L.length, "سؤال")} الذكاء الاصطناعي يشك بجوابه المأشّر</b><small>راجعها ويا الملزمة — ✓ صح، أو ✏️ صلّحه بضغطة</small></span><em>←</em></button>`;
      const b = $("#q-dbt", qd); if (b) b.onclick = () => doubtSheet(L, sec, (x) => { L = L.filter((y) => y !== x); ban(); }); };
    ban();
  }).catch(() => {});
  $("#q-ai", v).onclick = () => needMember() || import("./aiq.js").then((m) => m.openAIQ(cur));
  $("#q-snap", v).onclick = () => import("./qsnap.js").then((m) => m.openSnap());
  $("#q-daily", v).onclick = () => needMember() || daily(cur, idx);
  $("#q-mock", v).onclick = () => needMember() || mockSetup(cur, idx);
  $("#q-arch", v).onclick = () => import("./papers.js").then((m) => m.openArchiveAll(cur, idx, (s) => goQ({ subj: s, kind: null })));
  const w = $("#q-wrong", v); if (w) w.onclick = () => reviewWrong();
  const ev = $("#q-ev", v); if (ev) ev.onclick = () => import("./evidence.js").then((m) => m.open());
  const r = $("#q-review", v); if (r) r.onclick = () => openReview();
  const cv = $("#q-cov", v); if (cv) cv.onclick = () => openCoverage();
  $("#q-contrib", v).onclick = () => needMember() || import("./contrib.js").then((m) => m.openContribute());
  const qf = $("#q-find", v); if (qf) qf.onclick = () => { const t = document.getElementById("t-search"); if (t) t.click(); };   // ❓ البحث العام يدوّر بالأسئلة هم
}
const crumbs = (cur) => `<nav class="crumbs"><button data-up="0">بنك الأسئلة</button><i>‹</i>${nav.kind ? `<button data-up="1" dir="auto">${esc((cur.find((s) => s.id === nav.subj) || {}).name || "")}</button><i>‹</i><span>${KN[nav.kind]}</span>` : `<span dir="auto">${esc((cur.find((s) => s.id === nav.subj) || {}).name || "")}</span>`}</nav>`;
const bindCrumbs = (v) => $$("[data-up]", v).forEach((b) => (b.onclick = () => { if (b.dataset.up === "0") nav = { subj: null, kind: null }; else nav.kind = null; renderBank(v); }));

function drawKinds(v, cur, idx) {
  v.innerHTML = `<section class="qb">${crumbs(cur)}<header class="lv-head"><h2 dir="auto">${esc((cur.find((s) => s.id === nav.subj) || {}).name || "")}</h2></header>
    <button class="qb-ai sm" id="q-ai2"><i>🤖</i><span><strong>ولّدلي أسئلة من ملازم هالمادة</strong></span><b>←</b></button>
    <div class="kinds">${["theory", "practical"].map((k) => `<button class="kind-card ${k}" data-k="${k}"><span class="kc-ic">${k === "theory" ? "📖" : "🔬"}</span><span class="kc-main"><strong>${KN[k]}</strong><small>${pl(total(idx, nav.subj, k), "سؤال")}</small></span><b>←</b></button>`).join("")}</div></section>`;
  v.querySelector("section.qb").insertAdjacentHTML("beforeend", `<div id="q-archive"></div>`);
  import("./papers.js").then((m) => m.drawArchive($("#q-archive", v), nav.subj, (cur.find((s) => s.id === nav.subj) || {}).name || "", idx));
  bindCrumbs(v);
  $$("[data-k]", v).forEach((b) => (b.onclick = () => goQ({ subj: nav.subj, kind: b.dataset.k })));
  $("#q-ai2", v).onclick = () => needMember() || import("./aiq.js").then((m) => m.openAIQ(cur, { subj: nav.subj }));
}

async function drawTopics(v, cur, idx) {
  const lecs = (await getLecturesOf(nav.subj).catch(() => [])).filter((l) => l.kind === nav.kind);
  const ord = (l) => l.order ?? l.createdAt ?? 0;
  const secs = []; [...lecs].sort((a, b) => ord(a) - ord(b)).forEach((l) => { const s = (l.section || "").trim() || "عام"; if (!secs.includes(s)) secs.push(s); });
  const info = (idx.subjects[nav.subj] || {}).b || {};
  Object.values(info).filter((b) => b.kind === nav.kind && !secs.includes(b.section)).forEach((b) => secs.push(b.section));
  v.innerHTML = `<section class="qb">${crumbs(cur)}<header class="lv-head"><h2><span dir="auto">${esc((cur.find((s) => s.id === nav.subj) || {}).name || "")}</span> · ${KN[nav.kind]}</h2></header>
    ${secs.length ? "" : `<div class="empty"><p>ماكو مواضيع بعد. أول ما تنضاف المحاضرات تطلع مواضيعها هنا.</p></div>`}
    <div class="qb-topics">${secs.map((s, i) => { const id = bundleId(nav.subj, nav.kind, s), n = +(info[id] || {}).n || 0;
      return `<button class="qb-topic" data-b="${esc(id)}" data-sec="${esc(s)}"><span class="lsec-n">${i + 1}</span><span class="lsec-t"><strong dir="auto">${esc(s)}</strong><small>${n ? `${pl(n, "سؤال")}` : "ماكو أسئلة بعد — كون أول واحد يضيف"}</small></span><span class="qb-m" data-m="${esc(id)}"></span><b>←</b></button>`; }).join("")}</div></section>`;
  bindCrumbs(v);
  $$("[data-b]", v).forEach((b) => (b.onclick = () => openTopic(b.dataset.sec, lecs.filter((l) => ((l.section || "").trim() || "عام") === b.dataset.sec))));
  // نسبة الإتقان من الحزم المحفوظة بالتلفون بس (ما نقرا شي جديد)
  $$("[data-m]", v).forEach((el) => { const c = LS("mucom50.qb." + el.dataset.m); if (c && c.d.qs.length) { const m = mastery(c.d.qs); if (m.seen) el.textContent = `${Math.round((m.ok / c.d.qs.length) * 100)}%`; } });
}

/* ---------- صفحة الموضوع: الملازم + تدرّب + أضف سؤال ---------- */
export async function openTopic(sec, lecs, subj = nav.subj, kind = nav.kind, onlyLec = null) {
  const id = bundleId(subj, kind, sec);
  const b = openSheet(`<div class="qt"><div class="skel"></div></div>`, "full");
  const bundle = await getBundle(id);
  const qs = bundle.qs || [];
  lecs = lecs.slice().sort((a, c) => (a.number || 999) - (c.number || 999));
  let pick = onlyLec || "all", lvp = 0;
  const draw = () => {
    const base = pick === "all" ? qs : qs.filter((q) => q.lecId === pick);
    const hasLv = base.some((q) => q.lv);
    const pool = lvp && hasLv ? base.filter((q) => q.lv === lvp) : base;
    const m = mastery(pool);
    $(".qt", b).innerHTML = `<p class="muted small" dir="auto">${esc(KN[kind])} · بنك الأسئلة</p><h2 dir="auto">${esc(sec)}</h2>
      <div class="chips qt-lecs"><button class="chip ${pick === "all" ? "on" : ""}" data-l="all">كل الموضوع (${qs.length})</button>
        ${lecs.map((l) => `<button class="chip ${pick === l.id ? "on" : ""}" data-l="${esc(l.id)}">${esc(l.title)} (${qs.filter((q) => q.lecId === l.id).length})</button>`).join("")}</div>
      ${hasLv ? `<div class="chips qt-lv">${[0, 1, 2, 3].map((l) => `<button class="chip ${(lvp && hasLv ? lvp : 0) === l ? "on" : ""}" data-lv="${l}">${l ? `<i class="lv-dot l${l}"></i>${LVN[l]}` : "كل المستويات"} (${l ? base.filter((q) => q.lv === l).length : base.length})</button>`).join("")}</div>` : ""}
      ${pool.length ? `<div class="qt-stat"><div><b>${pool.length}</b><small>سؤال</small></div><div><b>${m.seen}</b><small>حليت</small></div><div><b>${m.seen ? Math.round((m.ok / m.seen) * 100) : 0}%</b><small>صح</small></div></div>
        <div class="row-actions"><button class="btn primary" id="qt-go">▶ تدرّب (${pl(Math.min(pool.length, 10), "سؤال")})</button><button class="btn" id="qt-all">كل الأسئلة (${pool.length})</button><button class="btn" id="qt-new" ${pool.some((q) => !prog().q[q.id]) ? "" : "disabled"}>بس الجديدة</button></div>`
        : `<div class="empty"><p>ماكو أسئلة هنا بعد.</p></div>`}
      <div id="qt-past"></div>
      <button class="btn primary-soft block mt" id="qt-add">${icon.plus.replace(/24/g, "16")} أضف سؤال MCQ</button>
      ${canReview() ? `<div class="row-actions"><button class="btn sm" id="qt-ai">✨ ولّد أسئلة بالمساعد الذكي</button><button class="btn sm" id="qt-paste">📋 لصق أسئلة</button>${qs.length ? `<button class="btn sm ghost" id="qt-manage">إدارة الأسئلة</button>` : ""}</div>` : ""}`;
    $$("[data-l]", b).forEach((x) => (x.onclick = () => { pick = x.dataset.l; draw(); }));
    $$("[data-lv]", b).forEach((x) => (x.onclick = () => { lvp = +x.dataset.lv; draw(); }));
    const go = (list, n) => quiz(shuffle(list).slice(0, n), { title: sec, bid: id, practice: true });
    const g = $("#qt-go", b); if (g) g.onclick = () => go(pool, 10);
    const a = $("#qt-all", b); if (a) a.onclick = () => go(pool, pool.length);
    const nw = $("#qt-new", b); if (nw) nw.onclick = () => go(pool.filter((q) => !prog().q[q.id]), 10);
    $("#qt-add", b).onclick = () => import("./contrib.js").then((m) => m.openContribute({ subj, kind, sec, lecs, lec: pick !== "all" ? pick : "" }));
    const ai = $("#qt-ai", b); if (ai) ai.onclick = () => aiGenerate({ subj, kind, sec, lecs, lec: pick !== "all" ? pick : "" });
    const ps = $("#qt-paste", b); if (ps) ps.onclick = () => pasteQuestions({ subj, kind, sec, lecs, lec: pick !== "all" ? pick : "" });
    const mg = $("#qt-manage", b); if (mg) mg.onclick = () => manage(id, sec);
    import("./papers.js").then((m) => m.topicPast($("#qt-past", b), subj, kind, sec)).catch(() => {});
  };
  draw();
}
export const shuffle = (a) => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };

/* ---------- مشغّل الاختبار ---------- */
// practice: يبين الجواب بعد كل سؤال. exam: بدون تصحيح لحد النهاية، ويه وقت
// 🎞️ رقم «البكرة» = كم اختبار خلصت اليوم (بالتلفون)
function reelNo() { const d = new Date().toDateString(); let r = LS("mucom50.nvx.reel") || {}; r = r.d === d ? { d, n: (r.n || 0) + 1 } : { d, n: 1 }; LS("mucom50.nvx.reel", r); return r.n; }
// 🧠 «استرجع قبل لا تشوف» (15/12، من NORVIXO للمنصة كلها): بالتدريب الخيارات مغطّاة لحد ما تجاوب براسك وتكشفها — زر 🧠 يطفيها/يشغّلها.
//    الأصل: مطفية، وبوضع NORVIXO شغّالة (لحد ما الطالب يختار بنفسه). بالامتحان التجريبي (بوقت) ما تشتغل.
const RECALL = "mucom50.recall";
export const recallOn = () => { let v = null; try { v = localStorage.getItem(RECALL); } catch {} return v == null ? document.documentElement.getAttribute("data-skin") === "norvixo" : v === "1"; };
const setRecall = (on) => { try { localStorage.setItem(RECALL, on ? "1" : "0"); } catch {} };
export function quiz(list, { title, bid = "", practice = true, minutes = 0, onDone = null, track = true }) {
  if (needMember()) return;
  if (!list.length) return toast("ماكو أسئلة", "err");
  const items = list.map((q) => { const order = shuffle(q.o.map((_, i) => i)); return { q, order, pick: null }; });
  let i = 0, t0 = Date.now(), timer = null;
  const b = openSheet(`<div class="qz"${list.some((q) => q && q.src === "ai") ? " data-ai" : ""}></div>`, "full");   // م16: أسئلة الذكاء الاصطناعي ← سطر «الملزمة أصح» (styles.css [data-ai])
  // ⌨️ باللابتوب: A–E أو 1–5 = الخيار، Enter أو ← = التالي، → = السابق (يشتغل بس والاختبار مفتوح، ومو وكت الكتابة)
  const onKey = (e) => {
    if (!b.isConnected) return removeEventListener("keydown", onKey);   // الورقة انسدت أو انفتحت غيرها
    if (!document.querySelector("#sheet-root.open") || !b.querySelector(".qz-opts, #qz-fin, #qz-next")) return;
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target.closest && e.target.closest("input, textarea, select, [contenteditable], .eli-fbox"))) return;
    const k = String(e.key || "").toLowerCase(), j = "abcde".includes(k) && k ? "abcde".indexOf(k) : "12345".includes(k) && k ? "12345".indexOf(k) : -1;
    { const rv = b.querySelector("#qz-rev1"); if (rv && (k === "enter" || k === " ")) { e.preventDefault(); rv.click(); return; } }   // 🧠 مغطّاة: Enter يكشف
    if (j >= 0) { const o = b.querySelectorAll(".qz-opts [data-o]")[j]; if (o && !o.disabled) { e.preventDefault(); o.click(); } return; }
    if ((k === "enter" && !(e.target.closest && e.target.closest("button, a"))) || k === "arrowleft") { const n = b.querySelector("#qz-next:not([disabled]), #qz-fin:not([disabled])"); if (n) { e.preventDefault(); n.click(); } return; }
    if (k === "arrowright") { const pv = b.querySelector("#qz-prev:not([disabled])"); if (pv) { e.preventDefault(); pv.click(); } }
  };
  addEventListener("keydown", onKey);
  const end = minutes ? t0 + minutes * 6e4 : 0;
  const finish = () => {
    clearInterval(timer);
    const ok = items.filter((x) => x.pick === x.q.a).length;
    if (track) items.forEach((x) => x.pick !== null && record(x.q.id, x.q.b || bid, x.pick === x.q.a));
    if (track) items.forEach((x) => { if (x.pick === null) return; const good = x.pick === x.q.a; if (good && x.cf !== 0) MB.right("qb:" + x.q.id); else MB.add({ ...mQ(x.q, x.q.b || bid), ...(good ? { fl: "🍀", due: Date.now() + 864e5 } : x.cf === 2 ? { fl: "🚩" } : {}) }); });   // 🎯 «متأكد؟»: غلط وانت متأكد = 🚩 يتصدّر الدفتر · صح بالحظ = 🍀 يرجعلك باچر
    const pct = Math.round((ok / items.length) * 100), secs = Math.round((Date.now() - t0) / 1000);
    try { onDone && onDone({ ok, n: items.length, pct, items }); } catch (e) { console.error(e); }
    const nvx = document.documentElement.getAttribute("data-skin") === "norvixo", rn = nvx ? reelNo() : 0;
    const back = [...new Set(items.filter((x) => x.pick !== x.q.a).map((x) => String(x.q.lecTitle || x.q.sec || "").trim()).filter(Boolean))].slice(0, 3);
    $(".qz", b).innerHTML = `<div class="qz-end${nvx ? " reel" : ""}">${nvx ? `<div class="qz-reel" dir="ltr" data-noeli>
        <div class="qr-top"><span>END OF REEL</span><span>REEL ${String(rn).padStart(2, "0")} · ${new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit" }).replace("/", ".")}</span></div>
        <div class="qr-big"><b>${ok}</b><i>/</i><span>${items.length}</span></div>
        <div class="qr-meta"><span>TIME ${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}</span><span>ACC ${pct}%</span><span class="${pct >= 60 ? "ok" : "re"}">${pct >= 60 ? "RECOVERED" : "RE-EXAMINE"}</span></div>
      </div>${back.length ? `<div class="qr-back" data-noeli><b>ترجعله:</b>${back.map((t) => `<span dir="auto">${esc(t)}</span>`).join("")}</div>` : ""}` : ""}<div class="ring big" style="--p:${pct}"><b>${pct}%</b></div>
      <h2>${pct >= 85 ? "ممتاز! 🔥" : pct >= 60 ? "زين 👏 كمّل" : "راجع الموضوع وعيد 💪"}</h2>
      <p class="muted">${ok} صح من ${items.length}${items.some((x) => x.pick === null) ? ` · ${items.filter((x) => x.pick === null).length} بدون جواب` : ""} · ${Math.round((Date.now() - t0) / 60000)} دقيقة</p>
      <div class="row-actions"><button class="btn primary" id="qz-rev">مراجعة الأجوبة</button>${items.some((x) => x.pick !== x.q.a) ? `<button class="btn" id="qz-again">عيد الغلط بس</button>` : ""}</div></div>`;
    $("#qz-rev", b).onclick = () => review(items, title, bid);
    try { dispatchEvent(new CustomEvent("mucom:quizdone", { detail: { ok, n: items.length, pct, secs, title } })); } catch {}   // 🎞️ ختم RECOVERED (nvx.js)
    const ag = $("#qz-again", b); if (ag) ag.onclick = () => quiz(items.filter((x) => x.pick !== x.q.a).map((x) => x.q), { title, bid, practice: true, track });
  };
  const draw = () => {
    const it = items[i], q = it.q, answered = it.pick !== null, show = practice && answered, cover = practice && !answered && !it.rev && recallOn();
    $(".qz", b).innerHTML = `<div class="qz-top"><small dir="auto">${esc(title)}</small>${practice ? `<button type="button" class="qz-rc${recallOn() ? " on" : ""}" id="qz-rc" aria-pressed="${recallOn()}" title="استرجع قبل لا تشوف: الخيارات مغطّاة لحد ما تجاوب براسك" aria-label="استرجع قبل لا تشوف">🧠</button>` : ""}<span>${i + 1} / ${items.length}</span>${end ? `<b id="qz-t"></b>` : ""}</div>
      <div class="bar qz-bar"><i style="width:${((i + (answered ? 1 : 0)) / items.length) * 100}%"></i></div>
      ${q.lecTitle || q.paper || q.rep || q.lv || q.alt || (q.src === "student" && q.by) ? `<p class="muted small qz-src" dir="auto">${q.alt ? `<span class="lv-tag alt">🔁 صياغة ثانية · ذكاء اصطناعي</span> ` : ""}${esc(q.lecTitle || q.sec || "")}${LVN[q.lv] ? ` <span class="lv-tag l${q.lv}">${LVN[q.lv]}</span>` : ""}${q.paper ? ` <span class="pp-tag">📜 ${esc(q.paper)}</span>` : q.src === "past" && q.lecTitle ? " · من امتحان سابق" : ""}${+q.rep > 0 ? ` <span class="rep-tag">🔁 تكرر ×${(+q.rep | 0) + 1}</span>` : ""}${q.src === "student" && q.by ? ` <span class="by-tag">✍️ ${esc(String(q.by).trim().split(/\s+/).slice(0, 2).join(" "))}</span>` : ""}</p>` : ""}
      ${q.img ? `<div class="qz-img" data-qimg="${esc(q.img)}"><div class="skel"></div></div>` : ""}
      <h3 class="qz-q" dir="auto">${esc(q.q)}</h3>
      <div class="qz-opts${cover ? " qz-cov" : ""}">${it.order.map((oi, k) => {
        const cls = show ? (oi === q.a ? "ok" : oi === it.pick ? "bad" : "") : oi === it.pick ? "sel" : "";
        return `<button class="qz-o ${cls}" data-o="${oi}" ${show || cover ? "disabled" : ""}${cover ? ` tabindex="-1" aria-hidden="true"` : ""}><i>${L[k]}</i><span dir="auto">${esc(q.o[oi])}</span></button>`;
      }).join("")}${cover ? `<div class="qz-cover"><p>🧠 جاوب براسك أول — شنو الجواب؟</p><small class="qz-cfh">جاوبت؟ گول شگد متأكد وتنكشف الخيارات</small><div class="qz-cf"><button type="button" class="btn" data-cf="0">ما أعرف</button><button type="button" class="btn primary" id="qz-rev1" data-cf="1">أظن</button><button type="button" class="btn" data-cf="2">متأكد</button></div></div>` : ""}</div>
      ${show && q.x ? `<div class="qz-x" dir="auto"${QE(q, q.b || bid)}><b>${it.pick === q.a ? "✓ صح" : "✗ غلط"}</b> — ${esc(q.x)}</div>` : show ? `<div class="qz-x"${QE(q, q.b || bid)}><b>${it.pick === q.a ? "✓ صح" : "✗ غلط — الجواب: " + esc(q.o[q.a])}</b></div>` : ""}
      ${show ? `<div class="qz-ox" data-ox="${esc((q.b || bid) + "|" + q.id)}" data-pick="${it.pick == null ? -1 : it.pick}" data-a="${q.a}" data-opts="${esc(JSON.stringify(q.o || []))}"></div>` : ""}
      ${show && it.cf === 2 && it.pick !== q.a ? `<p class="qz-cfm bad">🚩 چنت متأكد وطلع غلط — هاي أثمن غلطة: ترجعلك قبل غيرها بدفتر أغلاطي</p>` : show && it.cf === 0 && it.pick === q.a ? `<p class="qz-cfm">🍀 صح بالحظ — ترجعلك باچر حتى تثبت</p>` : ""}
      <div class="qz-nav"><button class="btn" id="qz-prev" ${i ? "" : "disabled"}>→ السابق</button>
        ${q.alt ? `<span></span>` : `<button class="lnk" id="qz-rep">بلّغ عن خطأ بالسؤال</button>`}
        ${i < items.length - 1 ? `<button class="btn primary" id="qz-next" ${practice && !answered ? "disabled" : ""}>التالي ←</button>` : `<button class="btn primary" id="qz-fin">إنهاء</button>`}</div>`;
    if (q.img) import("./slides.js").then((m) => m.hydrateQImgs(b));
    if (show) import("./eli.js").then((m) => m.fillOx(b)).catch(() => {});   // 🔎 «ليش؟» من الجاهز للدفعة
    $$("[data-o]", b).forEach((x) => (x.onclick = () => { it.pick = +x.dataset.o; draw(); }));
    $$("[data-cf]", b).forEach((x) => (x.onclick = () => { it.rev = true; it.cf = +x.dataset.cf; draw(); }));   // 🎯 «متأكد؟» (محادثة MACH 17/12): ثقتك قبل لا تشوف الخيارات
    { const rc = $("#qz-rc", b); if (rc) rc.onclick = () => { const v = !recallOn(); setRecall(v); if (!v) it.rev = true; draw(); toast(v ? "🧠 استرجع قبل لا تشوف: شغّالة" : "الخيارات تبين على طول"); }; }
    $("#qz-prev", b).onclick = () => { i--; draw(); };
    const n = $("#qz-next", b); if (n) n.onclick = () => { i++; draw(); };
    const f = $("#qz-fin", b); if (f) f.onclick = () => { if (!practice && items.some((x) => x.pick === null) && f.dataset.c !== "1") { f.dataset.c = "1"; f.textContent = "بعدك ما جاوبت على كلشي — اضغط للتأكيد"; return; } finish(); };
    const rq = $("#qz-rep", b); if (rq) rq.onclick = () => reportQ(q, bid);
  };
  if (end) timer = setInterval(() => { const el = $("#qz-t", b); const ms = end - Date.now(); if (ms <= 0) { toast("خلص الوقت ⏱️"); return finish(); } if (el) el.textContent = `${Math.floor(ms / 6e4)}:${String(Math.floor((ms % 6e4) / 1000)).padStart(2, "0")}`; }, 1000);
  draw();
}
// 🧒 «اشرحلي ببساطة» (js/eli.js): السؤال وخياراته والجواب الصح والشرح — الزر يطلع بعد ما يبين الجواب
export const QE = (q, b = "") => ` data-eli data-eli-kind="q"${b && q.id ? ` data-eli-id="${esc(`qb.${b}:${q.id}`)}" data-eli-a="${+q.a || 0}"` : ""} data-eli-text="${esc(`Q: ${q.q}\n${q.o.map((o, i) => `${"ABCDEF"[i]}) ${o}`).join("\n")}\nCorrect answer: ${q.o[q.a]}${q.x ? `\nExplanation: ${q.x}` : ""}`)}"${q.lecTitle || q.sec ? ` data-eli-ctx="${esc(q.lecTitle || q.sec)}"` : ""}`;
function review(items, title, bid = "") {
  const b = openSheet(`<div class="qz-revw"><h2>مراجعة: <span dir="auto">${esc(title)}</span></h2>${items.map((x, n) => `<article class="qr ${x.pick === x.q.a ? "ok" : "bad"}"${QE(x.q, x.q.b || bid)}>
    <p class="muted small">${n + 1}. ${x.pick === x.q.a ? "✓ صح" : x.pick === null ? "بدون جواب" : "✗ غلط"}</p>${x.q.img ? `<div class="qz-img sm" data-qimg="${esc(x.q.img)}"></div>` : ""}<h4 dir="auto">${esc(x.q.q)}</h4>
    <ul>${x.q.o.map((o, i) => `<li class="${i === x.q.a ? "ok" : i === x.pick ? "bad" : ""}" dir="auto">${esc(o)}</li>`).join("")}</ul>
    ${x.q.x ? `<p class="qz-x" dir="auto">${esc(x.q.x)}</p>` : ""}<div class="qz-ox" data-ox="${esc((x.q.b || bid) + "|" + x.q.id)}" data-pick="${x.pick == null ? -1 : x.pick}" data-a="${x.q.a}" data-opts="${esc(JSON.stringify(x.q.o || []))}"></div>${x.pick !== x.q.a ? `<button class="btn sm ghost qr-ask" data-n="${n}">🤖 بعدك محتار؟ اسأل المساعد</button>` : ""}</article>`).join("")}</div>`, "full");
  if (items.some((x) => x.q.img)) import("./slides.js").then((m) => m.hydrateQImgs(b));
  import("./eli.js").then((m) => m.fillOx(b)).catch(() => {});
  // 🤖 الغلطة تنشرح: المساعد ياخذ السؤال وجوابه ويرجع لملزمة المحاضرة نفسها (إذا السؤال مربوط بمحاضرة)
  $$(".qr-ask", b).forEach((bt) => (bt.onclick = async () => {
    const x = items[+bt.dataset.n], L = "ABCDEFG";
    (await import("./ai.js")).openAssistant({ lec: x.q.lecId || "", q: `هذا سؤال من بنك أسئلة الدفعة:\n${x.q.q}\n${x.q.o.map((o, i) => `${L[i]}) ${o}`).join("\n")}\n${x.pick == null ? "ما جاوبت عليه." : `جوابي: ${L[x.pick]}.`} الصحيح: ${L[x.q.a]}.\nاشرحلي ليش الصحيح صح${x.pick == null ? "" : " وليش جوابي غلط"}، وشنو الفخ بالسؤال.` });
  }));
}

/* ---------- تحدي اليوم + أخطائي + امتحان تجريبي ---------- */
// تحدي اليوم: نفس الموضوع لكل الدفعة باليوم (حسب التاريخ) — قراءة وحدة بس
async function daily(cur, idx) {
  const ids = [];
  cur.forEach((s) => Object.entries((idx.subjects[s.id] || {}).b || {}).forEach(([id, x]) => x.n >= 5 && ids.push(id)));
  if (!ids.length) return toast("ماكو أسئلة كافية بعد — أول ما يصير بالبنك أسئلة يبدي التحدي");
  const day = Math.floor((Date.now() + 3 * 36e5) / 864e5), id = ids.sort()[day % ids.length];
  const bd = await getBundle(id);
  let seed = day; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const qs = bd.qs.slice().sort(() => rnd() - 0.5).slice(0, 5);
  const meta = Object.values(idx.subjects).flatMap((s) => Object.entries(s.b || {})).find(([k]) => k === id);
  quiz(qs, { title: `تحدي اليوم 🔥 · ${meta ? meta[1].section : ""}`, bid: id, practice: true });
}
export async function reviewWrong() {
  const p = prog(), w = Object.entries(p.q).filter(([, x]) => x.wrong), byB = {};
  w.forEach(([qid, x]) => (byB[x.b] = byB[x.b] || []).push(qid));
  const list = [];
  for (const [bid, qids] of Object.entries(byB)) { const bd = await getBundle(bid); bd.qs.filter((q) => qids.includes(q.id)).forEach((q) => list.push({ ...q, b: bid })); }
  if (!list.length) return toast("ماكو أخطاء محفوظة");
  const same = () => quiz(shuffle(list).slice(0, 20), { title: "أخطائي 🎯", practice: true });
  // 🔁 نفس الأفكار بأسئلة جديدة (aiprep.py يجهّزها بالليل) — قراءة وحدة لكل حزمة وتبقى بالتلفون
  const E = await import("./eli.js").catch(() => null), alts = [];
  if (E && E.preGet) for (const q of list) {
    const al = await E.preGet(`alt.${q.b}:${q.id}`).catch(() => null);
    if (al && al.a0 === q.a && Array.isArray(al.o) && al.o[al.a] != null) alts.push({ id: "alt_" + q.id, q: al.t, o: al.o, a: al.a, x: al.x || "", lecTitle: q.lecTitle || "", b: q.b, alt: 1 });
  }
  if (!alts.length) return same();
  const sh = openSheet(`<div class="qb-wm"><h2>🎯 أخطائي</h2><p class="muted small">${pl(list.length, "سؤال")} غلطت بيه — شلون تعيدها؟</p>
    <button class="qb-ai" id="wm-same"><i>🎯</i><span><strong>نفس الأسئلة</strong><small>تعيدها مثل ما هي</small></span><b>←</b></button>
    <button class="qb-ai" id="wm-alt"><i>🔁</i><span><strong>نفس الأفكار بأسئلة جديدة</strong><small>${pl(alts.length, "سؤال")} بصياغة ثانية — تتأكد إنك فهمت مو حافظ مكان الجواب</small></span><b>←</b></button></div>`);
  // الاختبار يفتح بنفس الورقة (بدون closeSheet: رجوع التاريخ يتأخر ويسد الورقة الجديدة)
  $("#wm-same", sh).onclick = () => same();
  $("#wm-alt", sh).onclick = () => quiz(shuffle(alts).slice(0, 20), { title: "🔁 أخطائي بصياغة ثانية", practice: true, track: false });
}
async function mockSetup(cur, idx) {
  const b = openSheet(`<form id="mk" class="form"><h2>امتحان تجريبي ⏱️</h2>
    <label class="field"><span>المادة</span><select name="s">${cur.map((s) => `<option value="${esc(s.id)}">${esc(s.name)} (${total(idx, s.id)})</option>`).join("")}</select></label>
    <div class="field"><span>المواضيع</span><div id="mk-secs" class="chips"></div></div>
    <div class="two"><label class="field"><span>عدد الأسئلة</span><select name="n">${[10, 20, 30, 50].map((n) => `<option>${n}</option>`).join("")}</select></label>
    <label class="field"><span>الوقت</span><select name="m"><option value="1">دقيقة لكل سؤال</option><option value="0.75">45 ثانية لكل سؤال</option><option value="0">بدون وقت</option></select></label></div>
    <p class="muted small">مثل الامتحان الحقيقي: ما يبين الصح والغلط إلا بالآخر.</p>
    <button class="btn primary block" type="submit">ابدأ</button></form>`);
  const f = $("#mk", b);
  const secs = () => { const bs = (idx.subjects[f.s.value] || {}).b || {}; $("#mk-secs", b).innerHTML = Object.entries(bs).filter(([, x]) => x.n).map(([id, x]) => `<label class="chip-check"><input type="checkbox" value="${esc(id)}" checked><span dir="auto">${esc(x.section)} · ${KN[x.kind] || ""} (${+x.n || 0})</span></label>`).join("") || `<p class="muted small">ماكو أسئلة بهالمادة بعد</p>`; };
  f.s.onchange = secs; secs();
  f.onsubmit = async (e) => {
    e.preventDefault();
    const ids = $$("#mk-secs input:checked", b).map((x) => x.value); if (!ids.length) return toast("اختار موضوع واحد على الأقل", "err");
    const pool = []; for (const id of ids) (await getBundle(id)).qs.forEach((q) => pool.push({ ...q, b: id }));
    const n = Math.min(+f.n.value, pool.length);
    quiz(shuffle(pool).slice(0, n), { title: "امتحان تجريبي", practice: false, minutes: Math.ceil(n * +f.m.value) });
  };
}

/* ---------- إضافة سؤال (طالب ← مراجعة، كادر ← مباشرة) ---------- */
function qForm(ctx, q = {}) {
  return `<label class="field"><span>الملزمة</span><select name="lec"><option value="">— الموضوع كله —</option>${ctx.lecs.map((l) => `<option value="${esc(l.id)}" ${(q.lecId || ctx.lec) === l.id ? "selected" : ""}>${esc(l.title)}</option>`).join("")}</select></label>
    <label class="field"><span>السؤال</span><textarea name="q" rows="3" maxlength="1000" dir="auto" required>${esc(q.q || "")}</textarea></label>
    ${[0, 1, 2, 3, 4].map((i) => `<label class="opt-in"><input type="radio" name="a" value="${i}" ${(q.a ?? 0) === i ? "checked" : ""}><i>${L[i]}</i><input name="o${i}" maxlength="300" dir="auto" placeholder="${i < 4 ? "خيار " + L[i] : "خيار E (اختياري)"}" value="${esc((q.o || [])[i] || "")}"></label>`).join("")}
    <p class="muted small">أشّر الدائرة يم الجواب الصحيح.</p>
    <label class="field"><span>الشرح <em>(اختياري بس مفيد كلش)</em></span><textarea name="x" rows="2" maxlength="1500" dir="auto">${esc(q.x || "")}</textarea></label>
    <label class="field"><span>المصدر</span><select name="src">${Object.entries(SRC).filter(([k]) => k !== "ai" && (k !== "staff" || isStaff())).map(([k, t]) => `<option value="${k}" ${(q.src || "student") === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>`;
}
function readQ(f, ctx) {
  const o = [0, 1, 2, 3, 4].map((i) => f["o" + i].value.trim()), a = +((f.querySelector("[name=a]:checked") || {}).value || 0);
  const opts = o.filter(Boolean);
  if (!f.q.value.trim()) throw new Error("اكتب السؤال");
  if (opts.length < 3) throw new Error("لازم 3 خيارات على الأقل");
  if (!o[a]) throw new Error("الجواب الصحيح لازم يكون خيار مكتوب");
  const lec = ctx.lecs.find((l) => l.id === f.lec.value);
  return { q: f.q.value.trim(), o: opts, a: opts.indexOf(o[a]), x: f.x.value.trim(), src: f.src.value, lecId: lec ? lec.id : "", lecTitle: lec ? lec.title : "" };
}
export function addQuestion(ctx) {
  if (needMember()) return;
  const b = openSheet(`<form id="qf" class="form"><h2>سؤال جديد · <span dir="auto">${esc(ctx.sec)}</span></h2>${qForm(ctx)}
    <p class="muted small">${canReview() ? "بما إنك من الكادر، السؤال ينضاف مباشرة." : "سؤالك ينضاف للبنك مباشرة ويطلع للدفعة كلها باسمك 🙏 — تأكد من الجواب قبل الإرسال. إذا اكو غلط، أي طالب يكدر يبلّغ عليه."}</p>
    <button class="btn primary block" type="submit">إضافة للبنك</button></form>`);
  $("#qf", b).onsubmit = async (e) => {
    e.preventDefault();
    let q; try { q = readQ(e.target, ctx); } catch (err) { return toast(err.message, "err"); }
    const btn = e.target.querySelector("[type=submit]"); btn.disabled = true;
    try {
      if (canReview()) { await addToBundle(ctx, [{ ...q, by: S.profile.officialName || S.profile.name }]); toast("انضاف ✓"); }
      else { await studentAppend(ctx, q); toast("انضاف للبنك ✓ شكراً 🙏"); }
      closeSheet();
    } catch (err) { console.error(err); toast("تعذر الإرسال", "err"); btn.disabled = false; }
  };
}

// رقم نسخة الحزمة (qv) ينكتب بنفس الدفعة ويا الحزمة نفسها — القواعد (v6.3) ما تقبل رفع الرقم بدون كتابة حقيقية على الحزمة
export const qvOp = (id, v) => ({ op: "set", path: "config/public", data: { qVer: v, qb: id, qv: { [id]: v } }, merge: true });
export const markQv = (id, v) => { if (S.pub) { S.pub.qVer = v; S.pub.qv = { ...(S.pub.qv || {}), [id]: v }; } };

// الطالب: يضيف سؤاله بآخر حزمة الموضوع مباشرة (القواعد تسمح بالإضافة بس، وما يغيّر أسئلة غيره)
export async function studentAppend(ctx, q) {
  const id = bundleId(ctx.subj, ctx.kind, ctx.sec);
  const item = { id: "q" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), q: q.q.slice(0, 1500), o: q.o.map((x) => String(x).slice(0, 300)), a: q.a, x: (q.x || "").slice(0, 1500),
    src: ["past", "handout", "student", "ai"].includes(q.src) ? q.src : "student", lecId: String(q.lecId || "").slice(0, 40), lecTitle: String(q.lecTitle || "").slice(0, 140), by: S.profile.officialName || S.profile.name, uid: S.user.uid, ...(q.img ? { img: String(q.img).slice(0, 40) } : {}) };
  for (let t = 0; ; t++) {
    const cur = await S.api.get(`qbank/${id}`), v = Date.now();
    if (cur && Array.isArray(cur.qs) && cur.qs.some((x) => x.id === item.id)) { dropCache(id); return id; } // انكتب فعلاً بالمحاولة اللي قبل (النت قطع وقت الرد)
    const main = cur && Array.isArray(cur.qs) ? { op: "update", path: `qbank/${id}`, data: { qs: [...cur.qs, item], updatedAt: NOW } }
      : { op: "set", path: `qbank/${id}`, data: { subject: ctx.subj, kind: ctx.kind, section: ctx.sec, qs: [item], updatedAt: NOW } };
    try {
      try { await S.api.batch([main, qvOp(id, v)]); markQv(id, v); }
      // القواعد القديمة (v6.2) ما تقبل رقم النسخة ويا حزمة جديدة بنفس الدفعة — نكتب الحزمة لوحدها والرقم وراها (state.js)
      catch (e) { if (main.op === "update") await S.api.update(main.path, main.data); else await S.api.set(main.path, main.data); }
      dropCache(id); return id;
    } catch (e) { if (t >= 2) throw e; await new Promise((r) => setTimeout(r, 400 + Math.random() * 600)); } // طالب ثاني ضاف بنفس اللحظة — نعيد
  }
}

// ➕ المساهمة (contrib.js): الكادر يكتب الحزمة كاملة مرة وحدة، والطالب سؤال سؤال (القواعد تسمح بسؤال وحد بكل كتابة)
export const bundleQs = async (id) => (await getBundle(id)).qs || [];
export async function contribAdd(ctx, list) {
  if (canReview()) { await addToBundle(ctx, list.map((q) => ({ ...q, by: S.profile.officialName || S.profile.name }))); return list.length; }
  let n = 0;
  for (const q of list) { try { await studentAppend(ctx, q); n++; } catch (e) { if (!n) throw e; console.warn("append", e); } }
  return n;
}

/* ---------- الحزمة والفهرس (الكادر والليدرية) ---------- */
async function addToBundle(ctx, list) {
  const id = bundleId(ctx.subj, ctx.kind, ctx.sec);
  const bd = await getBundle(id, true);
  const qs = [...(bd.qs || []), ...list.map((q) => ({ id: "q" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), q: q.q, o: q.o, a: q.a, x: q.x || "", src: q.src || "staff", lecId: q.lecId || "", lecTitle: q.lecTitle || "", by: q.by || "" }))];
  await saveBundle(id, ctx, qs);
  return id;
}
async function saveBundle(id, ctx, qs) {
  if (JSON.stringify(qs).length > 900000) throw new Error("الموضوع وصل الحد الأعلى للأسئلة");
  const idx = await getIndex(true);
  const subj = idx.subjects[ctx.subj] || { b: {} }; subj.b = subj.b || {};
  subj.b[id] = { kind: ctx.kind, section: ctx.sec, n: qs.length };
  idx.subjects[ctx.subj] = subj;
  const ops = [
    { op: "set", path: `qbank/${id}`, data: { subject: ctx.subj, kind: ctx.kind, section: ctx.sec, qs, updatedAt: NOW } },
    { op: "set", path: "qbank/_index", data: { subjects: idx.subjects, papers: idx.papers || {}, updatedAt: NOW } }
  ];
  // الليدر: رقم النسخة بنفس الدفعة (مثل الطالب). الكادر: يرفعه state.js لكل الحزم مرة وحدة
  const v = Date.now();
  if (isStaff()) await S.api.batch(ops);
  else { try { await S.api.batch([...ops, qvOp(id, v)]); markQv(id, v); } catch { await S.api.batch(ops); } }
  dropCache(id);
  audit("qbank_save", id, `${ctx.sec}: ${qs.length}`);
}
async function manage(id, sec) {
  const bd = await getBundle(id, true);
  const ctx = { subj: bd.subject, kind: bd.kind, sec: bd.section || sec };
  const b = openSheet(`<div><h2>إدارة أسئلة <span dir="auto">${esc(sec)}</span></h2><p class="muted small">${pl(bd.qs.length, "سؤال")}</p>
    <div class="clist">${bd.qs.map((q, i) => `<div class="crow"><div><strong dir="auto">${i + 1}. ${esc(q.q.slice(0, 120))}</strong><small dir="auto">${esc(q.o[q.a] || "")} · ${esc(SRC[q.src] || "")}${q.by ? " · " + esc(q.by) : ""}</small></div>
      <div class="u-side"><button class="btn sm danger" data-del="${esc(q.id)}">حذف</button></div></div>`).join("")}</div></div>`, "full");
  $$("[data-del]", b).forEach((x) => confirmClick(x, async () => {
    try { await saveBundle(id, ctx, bd.qs.filter((q) => q.id !== x.dataset.del)); bd.qs = bd.qs.filter((q) => q.id !== x.dataset.del); x.closest(".crow").remove(); toast("انحذف"); }
    catch (e) { toast(e.message || "تعذر", "err"); }
  }, "متأكد؟"));
}

/* ---------- لصق أسئلة جاهزة ---------- */
// الشكل: السؤال بسطر، وتحته الخيارات A) B) C) D)، وبعدها Answer: B (و Explanation: اختياري)
export function parseQs(txt) {
  const out = []; let cur = null;
  const push = () => { if (cur && cur.q && cur.o.length >= 3 && cur.a >= 0 && cur.a < cur.o.length) out.push(cur); };
  txt.split("\n").map((x) => x.trim()).forEach((line) => {
    if (!line) return;
    let m;
    if ((m = line.match(/^(?:answer|ans|الجواب|الاجابة|الإجابة)\s*[:：-]\s*\(?([A-Fa-f])\)?/i))) { if (cur) cur.a = "abcdef".indexOf(m[1].toLowerCase()); return; }
    if ((m = line.match(/^(?:explanation|exp|الشرح)\s*[:：-]\s*(.+)$/i))) { if (cur) cur.x = m[1]; return; }
    if ((m = line.match(/^\(?([A-Fa-f])[).:-]\s*(.+)$/)) && cur) { let t = m[2].trim(); if (/\*\s*$|✓\s*$/.test(t)) { cur.a = cur.o.length; t = t.replace(/\s*[*✓]\s*$/, ""); } cur.o.push(t); return; }
    push(); cur = { q: line.replace(/^\d+\s*[).:-]\s*/, ""), o: [], a: -1, x: "" };
  });
  push(); return out;
}
function pasteQuestions(ctx) {
  const b = openSheet(`<div class="form"><h2>📋 لصق أسئلة · <span dir="auto">${esc(ctx.sec)}</span></h2>
    <label class="field"><span>الملزمة</span><select id="pl"><option value="">— الموضوع كله —</option>${ctx.lecs.map((l) => `<option value="${esc(l.id)}" ${ctx.lec === l.id ? "selected" : ""}>${esc(l.title)}</option>`).join("")}</select></label>
    <textarea id="pt" rows="10" dir="ltr" class="mynote" placeholder="1. Which cell is the hallmark of acute inflammation?&#10;A) Lymphocyte&#10;B) Neutrophil&#10;C) Plasma cell&#10;D) Macrophage&#10;Answer: B&#10;Explanation: Neutrophils dominate the first 6–24 h."></textarea>
    <div id="pp"></div><button class="btn primary block" id="pgo" disabled>إضافة</button></div>`);
  let qs = [];
  $("#pt", b).oninput = () => { qs = parseQs($("#pt", b).value); $("#pp", b).innerHTML = `<p class="muted small">${pl(qs.length, "سؤال")} جاهز${qs.length ? ` · مثال: ${esc(qs[0].q.slice(0, 60))} ← ${esc(qs[0].o[qs[0].a])}` : ""}</p>`; $("#pgo", b).disabled = !qs.length; };
  $("#pgo", b).onclick = async () => {
    const lec = ctx.lecs.find((l) => l.id === $("#pl", b).value);
    try { await addToBundle(ctx, qs.map((q) => ({ ...q, src: "staff", lecId: lec ? lec.id : "", lecTitle: lec ? lec.title : "", by: S.profile.name }))); closeSheet(); toast(`انضافت ${qs.length} ✓`); }
    catch (e) { toast(e.message || "تعذر", "err"); }
  };
}

/* ---------- ✨ توليد أسئلة من ملف المحاضرة بالمساعد الذكي ---------- */
function aiGenerate(ctx) {
  const b = openSheet(`<div class="form"><h2>✨ ولّد أسئلة · <span dir="auto">${esc(ctx.sec)}</span></h2>
    <p class="muted small">اختار ملف المحاضرة (PDF) من تلفونك، أو الصق نصها. المساعد يكتب أسئلة MCQ، وإنت تراجعها وتختار اللي تعتمده.</p>
    <label class="field"><span>الملزمة</span><select id="gl"><option value="">— الموضوع كله —</option>${ctx.lecs.map((l) => `<option value="${esc(l.id)}" ${ctx.lec === l.id ? "selected" : ""}>${esc(l.title)}</option>`).join("")}</select></label>
    <label class="btn file-btn block">📄 اختار ملف PDF<input type="file" id="gf" accept="application/pdf" hidden></label><p class="muted small" id="gfn"></p>
    <textarea id="gt" rows="4" dir="ltr" class="mynote" placeholder="…أو الصق نص المحاضرة هنا"></textarea>
    <div class="two"><label class="field"><span>العدد</span><select id="gn">${[5, 10, 15, 20].map((n) => `<option ${n === 10 ? "selected" : ""}>${n}</option>`).join("")}</select></label>
    <label class="field"><span>المستوى</span><select id="gd"><option value="mixed">مخلوط</option><option value="easy">سهل</option><option value="hard">صعب (clinical vignettes)</option></select></label></div>
    <button class="btn primary block" id="ggo">ولّد</button><div id="gres"></div></div>`, "full");
  let file = null;
  $("#gf", b).onchange = (e) => { file = e.target.files[0] || null; $("#gfn", b).textContent = file ? `${file.name} · ${(file.size / 1048576).toFixed(1)} MB` : ""; if (file && file.size > 15 * 1048576) { toast("الملف كبير — لازم أقل من 15 MB", "err"); file = null; } };
  $("#ggo", b).onclick = async () => {
    const text = $("#gt", b).value.trim(); if (!file && text.length < 200) return toast("اختار ملف أو الصق نص أطول", "err");
    const btn = $("#ggo", b); btn.disabled = true; btn.textContent = "جاري التوليد… (ممكن ياخذ دقيقة)";
    try {
      const { geminiRaw, aiReady } = await import("./ai.js");
      if (!(await aiReady())) throw new Error("فعّل المساعد الذكي من الإعدادات أول");
      const parts = [];
      if (file) { const b64 = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(file); }); parts.push({ inlineData: { mimeType: "application/pdf", data: b64 } }); }
      if (text) parts.push({ text: text.slice(0, 60000) });
      parts.push({ text: `Write ${$("#gn", b).value} high-quality single-best-answer MCQs for 3rd-year medical students from this lecture (topic: ${ctx.sec}). Difficulty: ${$("#gd", b).value}. Use ONLY facts stated in the material. 4 options each, one correct, plausible distractors, no "all of the above". Short explanation (1–2 sentences) of why the answer is correct.` });
      const out = await geminiRaw([{ role: "user", parts }], `You are a medical exam writer. Reply with JSON only: {"questions":[{"q":"...","o":["...","...","...","..."],"a":0,"x":"..."}]} where a is the 0-based index of the correct option.`, { json: true, max: 8000 });
      const j = JSON.parse(out.replace(/^```json|```$/g, "").trim());
      const qs = (j.questions || []).filter((q) => q.q && Array.isArray(q.o) && q.o.length >= 3 && q.a >= 0 && q.a < q.o.length).slice(0, 25);
      if (!qs.length) throw new Error("ما طلعت أسئلة صالحة، جرّب مرة ثانية");
      $("#gres", b).innerHTML = `<h3 class="mt">راجع واختار (${qs.length})</h3><p class="muted small">⚠️ المساعد ممكن يغلط — اقرا كل سؤال وجوابه قبل الاعتماد.</p>
        ${qs.map((q, i) => `<label class="gq"><input type="checkbox" data-g="${i}" checked><div><strong dir="auto">${i + 1}. ${esc(q.q)}</strong>
          <ol type="A">${q.o.map((o, k) => `<li class="${k === q.a ? "ok" : ""}" dir="auto">${esc(o)}</li>`).join("")}</ol>${q.x ? `<small dir="auto">${esc(q.x)}</small>` : ""}</div></label>`).join("")}
        <p class="muted small" id="gchk">🧑‍⚕️ نموذج ثاني يحل الأسئلة بدون ما يشوف الأجوبة حتى يكشف أي جواب غلط…</p>
        <button class="btn primary block" id="gsave">اعتماد المحدد</button>`;
      // 🧑‍⚕️ مراجعة عمياء: إذا النموذج الثاني اختار جواب غير المفتاح، السؤال ينعلّم ويتشال تحديده
      import("./ai.js").then((A) => A.blindCheck(qs)).then((r) => {
        const el = $("#gchk", b); if (!el) return;
        if (!r) { el.textContent = "ما صارت مراجعة من نموذج ثاني هالمرة — راجع الأجوبة بنفسك."; return; }
        const bad = r.d.map((k, i) => [k, i]).filter(([k]) => k >= 0);
        el.textContent = bad.length ? `⚠️ ${r.by} اختلف وياه بـ ${pl(bad.length, "سؤال")} — شلت تحديدهن، راجعهن قبل الاعتماد.` : `✅ ${r.by} حل الأسئلة بدون ما يشوف الأجوبة واتفق ويا كل المفاتيح.`;
        bad.forEach(([k, i]) => { const cb = $(`[data-g="${i}"]`, b); if (!cb) return; cb.checked = false; cb.closest(".gq").classList.add("gq-doubt"); cb.parentElement.querySelector("div").insertAdjacentHTML("beforeend", `<p class="gq-warn">⚠️ ${esc(r.by)} يشوف الجواب الصحيح ${"ABCDEFG"[k] || "?"} مو ${"ABCDEFG"[qs[i].a]}</p>`); });
      }).catch(() => {});
      $("#gsave", b).onclick = async () => {
        const lec = ctx.lecs.find((l) => l.id === $("#gl", b).value);
        const pick = $$("[data-g]:checked", b).map((x) => qs[+x.dataset.g]);
        if (!pick.length) return toast("اختار سؤال واحد على الأقل", "err");
        try { await addToBundle(ctx, pick.map((q) => ({ ...q, src: "ai", lecId: lec ? lec.id : "", lecTitle: lec ? lec.title : "", by: S.profile.name }))); closeSheet(); toast(`انعتمدت ${pick.length} ✓`); }
        catch (e) { toast(e.message || "تعذر", "err"); }
      };
    } catch (e) { console.error(e); toast(String(e.message || "تعذر").slice(0, 120), "err"); }
    finally { btn.disabled = false; btn.textContent = "ولّد مرة ثانية"; }
  };
}

/* ---------- البلاغات والمراجعة ---------- */
async function reportQ(q, bid) {
  if (needMember()) return;
  const b = openSheet(`<form id="rq" class="form"><h2>بلّغ عن خطأ</h2><p class="muted small" dir="auto">${esc(q.q.slice(0, 160))}</p>
    <label class="field"><span>شنو المشكلة؟</span><textarea name="t" rows="3" maxlength="500" required placeholder="الجواب الصحيح هو C لأن…"></textarea></label>
    <button class="btn primary block" type="submit">إرسال</button></form>`);
  $("#rq", b).onsubmit = async (e) => {
    e.preventDefault();
    try { await S.api.add("questions", { kind: "report", report: e.target.t.value.trim().slice(0, 500), qid: q.id, bid: bid || q.b || "", q: q.q.slice(0, 300), uid: S.user.uid, authorName: S.profile.officialName || S.profile.name, status: "pending", createdAt: NOW }); closeSheet(); toast("وصل البلاغ ✓ شكراً"); }
    catch (err) { console.error(err); toast("تعذر", "err"); }
  };
}
// 📊 خريطة تغطية البنك (للكادر، 2026-12-13): كل مادة ← النظري والعملي ← المواضيع: كم سؤال، و«🔎 ليش؟» و«🔁» جاهزة لكم واحد،
//    وشكد منها لسه بالنموذج الخفيف، والمواضيع اللي بيها محاضرات وماكو بيها أسئلة (➕ مباشرة).
//    القراءات: الفهرس والمحاضرات (مخزونة بالتلفون) + qbank/_eli_stats (وثيقة وحدة — aiprep.py يحدّثها كل ليلة)
const secOf = (l) => (l.section || "").trim() || "عام";
export async function openCoverage() {
  if (!canReview()) return;
  const b = openSheet(`<div class="qcv"><h2>📊 تغطية البنك</h2><div id="qcv"><div class="skel"></div></div></div>`, "full");
  const [idx, subs, st] = await Promise.all([getIndex(), getSubjects().catch(() => []), isOff() ? null : S.api.get("qbank/_eli_stats").catch(() => null)]);
  const G = (st && st.g) || {}, cur = subs.filter((x) => x.stage === currentStage());
  const per = await Promise.all(cur.map(async (sub) => {
    const lecs = await getLecturesOf(sub.id).catch(() => []), info = (idx.subjects[sub.id] || {}).b || {};
    const kinds = ["theory", "practical"].map((kind) => {
      const L = lecs.filter((l) => l.kind === kind), ord = (l) => l.order ?? l.createdAt ?? 0, secs = [];
      [...L].sort((a, c) => ord(a) - ord(c)).forEach((l) => { const s = secOf(l); if (!secs.includes(s)) secs.push(s); });
      Object.values(info).filter((x) => x.kind === kind && x.section && !secs.includes(x.section)).forEach((x) => secs.push(x.section));
      const T = secs.map((sec) => { const id = bundleId(sub.id, kind, sec), k = id.replace(/\./g, "~"), ox = G["qb~" + k], al = G["alt~" + k];
        return { sec, id, kind, n: +(info[id] || {}).n || 0, lecs: L.filter((l) => secOf(l) === sec), ox, al }; });
      return { kind, T };
    }).filter((k) => k.T.length);
    // 📜 أوراق الامتحانات السابقة للمادة (حزم بالبنك هم — «ليش؟» إلها من نفس تشغيلة الليل)
    const PT = { past: "نهائي", mid: "فصلي" };
    const P = Object.entries(idx.papers || {}).filter(([, x]) => x && x.s === sub.id).map(([id, x]) => { const k = id.replace(/\./g, "~");
      return { sec: `${x.ti || PT[x.t] || "ورقة امتحان"}${x.y ? " " + x.y : ""}`, id, kind: x.k || "theory", n: +x.n || 0, lecs: [], ox: G["qb~" + k], al: G["alt~" + k], paper: true }; });
    if (P.length) kinds.push({ kind: "papers", T: P });
    return { sub, kinds };
  }));
  const all = per.flatMap((x) => x.kinds.flatMap((k) => k.T)), nq = all.reduce((a, t) => a + t.n, 0);
  const has = all.filter((t) => t.n && t.ox), ox = has.reduce((a, t) => a + Math.min(t.n, t.ox.t || 0), 0), lite = has.reduce((a, t) => a + (t.ox.lite || 0), 0);
  const gap = all.filter((t) => !t.n && t.lecs.length);
  const pc = (a, n) => (n ? Math.round((a / n) * 100) : 0);
  const row = (t) => { const o = t.ox ? Math.min(t.n, t.ox.t || 0) : null;
    return `<li class="qcv-t${t.n ? "" : " zero"}"><div class="qcv-tt"><b dir="auto">${esc(t.sec)}</b><span>${t.n ? pl(t.n, "سؤال") : t.lecs.length ? `⛔ ماكو أسئلة · ${pl(t.lecs.length, "ملزمة")}` : "ماكو أسئلة"}</span></div>
      ${t.n ? `<i class="qcv-bar" title="«ليش؟»"><b style="width:${o == null ? 0 : pc(o, t.n)}%"></b></i><small>${o == null ? "«🔎 ليش؟» تتجهّز بالليل" : `🔎 ${o}/${t.n}${t.al ? ` · 🔁 ${t.al.t || 0}` : ""}${t.ox.lite ? ` · ⚡ ${t.ox.lite} خفيف` : ""}${t.ox.bad ? ` · 🤔 ${t.ox.bad}` : ""}`}</small>`
        : t.lecs.length ? `<button class="btn sm" type="button" data-add="${esc(t.id)}">➕ سؤال</button>` : ""}</li>`; };
  const hasP = all.some((t) => t.paper);
  $("#qcv", b).innerHTML = `<div class="qcv-sum"><div><b>${nq}</b><small>سؤال${hasP ? " (ويا الأوراق السابقة)" : ""}</small></div><div><b>${st ? pc(ox, nq) + "%" : "—"}</b><small>بيها «🔎 ليش؟»</small></div>
      <div><b>${st && ox ? pc(ox - lite, ox) + "%" : "—"}</b><small>بالنموذج الأقوى</small></div><div class="${gap.length ? "warn" : ""}"><b>${gap.length}</b><small>موضوع بلا أسئلة</small></div></div>
    <p class="muted small">${st && st.at ? `أرقام «ليش؟» من تشغيلة الليل (${ago(st.at)}) — الخفيف ينعاد بالأقوى ويتراجع بالليالي الجاية وحده.` : "أرقام «ليش؟» تطلع بعد أول تشغيلة ليلية."} المواضيع من المحاضرات المرفوعة.</p>
    ${per.map(({ sub, kinds }) => { const n = kinds.reduce((a, k) => a + k.T.reduce((x, t) => x + t.n, 0), 0), z = kinds.reduce((a, k) => a + k.T.filter((t) => !t.n && t.lecs.length).length, 0);
      return `<details class="qcv-s"${z ? " open" : ""}><summary><b dir="auto">${esc(sub.name)}</b><small>${pl(n, "سؤال")}${z ? ` · <em>${pl(z, "موضوع")} ناقص</em>` : ""}</small></summary>
        ${kinds.map((k) => `<p class="qcv-k">${k.kind === "papers" ? "📜 أوراق الامتحانات السابقة" : KN[k.kind] || k.kind}</p><ul>${k.T.sort((a, c) => (!!a.n - !!c.n) || 0).map(row).join("")}</ul>`).join("")}</details>`; }).join("")
      || `<div class="empty"><p>ماكو مواد لهالمرحلة بعد.</p></div>`}`;
  $$("[data-add]", b).forEach((x) => (x.onclick = () => { const t = all.find((y) => y.id === x.dataset.add); if (t) addQuestion({ subj: t.id.split("__")[0], kind: t.kind, sec: t.sec, lecs: t.lecs }); }));
}

export async function openReview() {
  const b = openSheet(`<div><h2>مراجعة الأسئلة</h2><div id="rv"><div class="skel"></div></div></div>`, "full");
  const list = (await S.api.query("questions", { where: [["status", "==", "pending"]], limit: 60 }).catch(() => [])).sort((a, c) => (a.createdAt || 0) - (c.createdAt || 0));
  const E = await import("./eli.js").catch(() => null), isAI = (q) => /^(eli|ox|alt)$/.test(q.src || "");
  const draw = () => {
    $("#rv", b).innerHTML = list.length ? list.map((q) => q.kind === "report"
      ? `<article class="rvq rep"><p class="muted small">${isAI(q) ? "👎 بلاغ على شرح الذكاء الاصطناعي" : "🚩 بلاغ"} من ${esc(q.authorName)} · ${q.createdAt ? ago(q.createdAt) : ""}</p><strong dir="auto">${esc(q.q)}</strong><p dir="auto">${E ? E.bidiHTML(q.report) : esc(q.report)}</p>
          ${isAI(q) ? `<details class="rv-ai" data-pre="${esc(`${q.bid || ""}:${q.qid || ""}`)}"><summary>👀 شوف الشرح الحالي</summary><div class="rv-ai-b"><div class="skel sm"></div></div></details>
          <p class="muted small">إذا البلاغ صح: «♻️ امسح الشرح» يشيله من عند الكل هسه، ويتجهّز من جديد بالليل بالنموذج الأقوى ويتراجع. وإذا الجواب المأشّر نفسه غلط: «فتح السؤال» وصلّحه.</p>` : ""}
          <div class="row-actions">${isAI(q) ? `<button class="btn sm" data-wipe="${esc(q.id)}">♻️ امسح الشرح</button>` : ""}${String(q.bid || "").replace(/^(qb|alt)\./, "") && (!isAI(q) || /^(qb|alt)\./.test(q.bid || "")) ? `<button class="btn sm" data-fix="${esc(q.id)}">فتح السؤال</button>` : ""}<button class="btn sm ghost" data-done="${esc(q.id)}">تم</button></div></article>`
      : `<article class="rvq"><p class="muted small">${esc(q.authorName)} · <span dir="auto">${esc(q.section)}</span>${q.lecTitle ? " · " + esc(q.lecTitle) : ""} · ${esc(SRC[q.src] || "")}</p>
          <strong dir="auto">${esc(q.q)}</strong><ol type="A">${q.o.map((o, k) => `<li class="${k === q.a ? "ok" : ""}" dir="auto">${esc(o)}</li>`).join("")}</ol>${q.x ? `<small dir="auto">${esc(q.x)}</small>` : ""}
          <div class="row-actions"><button class="btn sm primary" data-ok="${esc(q.id)}">اعتماد</button><button class="btn sm danger" data-no="${esc(q.id)}">رفض</button></div></article>`).join("")
      : `<div class="empty"><p>ماكو شي ينتظر مراجعة 👌</p></div>`;
    $$("[data-ok]", b).forEach((x) => (x.onclick = async () => {
      const q = list.find((y) => y.id === x.dataset.ok); x.disabled = true;
      try { await addToBundle({ subj: q.subject, kind: q.kind, sec: q.section }, [{ ...q, by: q.authorName }]); await S.api.del(`questions/${q.id}`); list.splice(list.indexOf(q), 1); draw(); toast("انعتمد ✓"); }
      catch (e) { toast(e.message || "تعذر", "err"); x.disabled = false; }
    }));
    $$("[data-no], [data-done]", b).forEach((x) => (x.onclick = async () => { const id = x.dataset.no || x.dataset.done; try { await S.api.del(`questions/${id}`); list.splice(list.findIndex((y) => y.id === id), 1); draw(); } catch { toast("تعذر", "err"); } }));
    $$("[data-fix]", b).forEach((x) => (x.onclick = async () => { const q = list.find((y) => y.id === x.dataset.fix), bid = q && String(q.bid || "").replace(/^(qb|alt)\./, ""); if (bid) { const bd = await getBundle(bid, true).catch(() => null); if (!bd) return toast("الحزمة ما موجودة (يمكن انحذفت)", "err"); manage(bid, bd.section || ""); } }));
    // 👎 بلاغ على شرح الذكاء الاصطناعي: الشرح ينمسح ← aiprep.py يولّده من جديد بالليل (ويتراجع)
    // 👀 الشرح اللي انبلّغ عليه (من الجاهز للدفعة) — حتى القرار يكون على شي شايفه
    $$("details.rv-ai", b).forEach((d) => (d.ontoggle = async () => {
      if (!d.open || d.dataset.done || !E) return; d.dataset.done = "1";
      const box = $(".rv-ai-b", d), x = await E.preGet(d.dataset.pre).catch(() => null);
      if (!x) { box.innerHTML = `<p class="muted small">ماكو شرح جاهز هسه (يمكن انمسح أو لسه ما تجهّز).</p>`; return; }
      const L = "ABCDE";
      box.innerHTML = Array.isArray(x.o) && typeof x.a === "number" && x.a0 != null   // 🔁 سؤال ثاني
        ? `<p dir="ltr"><b>${esc(x.t)}</b></p>${x.o.map((o, i) => `<p dir="ltr" class="${i === x.a ? "ok" : ""}">${L[i]}) ${esc(o)}</p>`).join("")}${x.x ? E.bodyHTML(x.x) : ""}`
        : `${Array.isArray(x.t) ? x.t.filter(Boolean).map((l) => `<p>${E.bidiHTML(l)}</p>`).join("") /* 🌐 ترجمة: سطر لكل قطعة */ : E.bodyHTML(x.t || "")}${Array.isArray(x.o) ? x.o.map((o, i) => o ? `<p class="${i === x.a ? "ok" : ""}"><b>${L[i]}:</b> ${E.bidiHTML(o)}</p>` : "").join("") : ""}${x.k ? `<p>🪤 ${E.bidiHTML(x.k)}</p>` : ""}`;
    }));
    $$("[data-wipe]", b).forEach((x) => confirmClick(x, async () => {
      const q = list.find((y) => y.id === x.dataset.wipe); if (!q || needNet("مسح الشرح")) return;
      try {
        // bid جاي من الطالب: مسار وثيقة شرح بس (لا «/» ولا قائمة الشك)، والقطعة لازم تكون موجودة بخريطة items
        const gid = String(q.bid || ""), qid = String(q.qid || ""); if (!/^[\p{L}\p{N}_.~-]{1,200}$/u.test(gid) || gid === "doubt" || !qid) throw new Error("البلاغ ما بيه مكان شرح واضح — اضغط «تم»");
        const ref = `qbank/_eli_${gid}`, d = await S.api.get(ref).catch(() => null);
        if (d && d.items && !Array.isArray(d.items) && typeof d.items === "object" && d.items[qid]) { const { id: _i, ...dr } = d, items = { ...d.items }; delete items[qid]; await S.api.set(ref, { ...dr, v: Date.now(), items }); vcDrop("eli." + gid); }
        try { const v = Date.now(), k = gid.replace(/\./g, "~"); await S.api.set("config/public", { eliq: { [k]: v } }, true); S.pub.eliq = { ...(S.pub.eliq || {}), [k]: v }; } catch {}
        await S.api.del(`questions/${q.id}`); list.splice(list.indexOf(q), 1); draw(); toast("♻️ انمسح — يتجهّز من جديد بالليل");
        audit("eli_wipe", gid, qid);
      } catch (e) { toast(e.message || "تعذر", "err"); }
    }, "متأكد؟ اضغط مرة ثانية"));
  };
  draw();
}

/* ---------- للصفحات الثانية: كم سؤال للمحاضرة ---------- */
export async function lectureQCount(l) {
  const idx = await getIndex().catch(() => null); if (!idx) return 0;
  const b = ((idx.subjects[l.subject] || {}).b || {})[bundleId(l.subject, l.kind, (l.section || "").trim() || "عام")];
  return b ? b.n : 0;
}

// كم سؤال بالبنك لمواضيع معيّنة (من الفهرس بس — بدون قراءة الحزم)
export async function countFor(groups) {
  const idx = await getIndex().catch(() => null); if (!idx) return 0;
  return [...new Set(groups.map((g) => bundleId(g.s, g.k, g.c)))].reduce((a, id) => { const sj = id.split("__")[0], b = ((idx.subjects[sj] || {}).b || {})[id]; return a + (b ? +b.n || 0 : 0); }, 0);
}
// 🎯 الأضعف أول (من تقدّمك بالتلفون): اللي غلطت بيه ← اللي ما حليته ← الصح بنسبة واطية ← الصح الأقدم
export function weakFirst(pool) {
  const p = prog().q, rank = (q) => { const x = p[q.id]; return !x ? 1 : x.wrong ? 0 : x.ok / Math.max(1, x.n) < 0.7 ? 2 : 3; };
  return shuffle(pool).map((q) => [rank(q), (p[q.id] || {}).t || 0, q]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
}
// ⚡ أسئلة سريعة (تدريب: يبين الجواب بعد كل سؤال) على مواضيع امتحان — لوضع ليلة الامتحان
export async function quickFor(groups, title, n = 10, onDone = null) {
  const pool = [], seen = new Set();
  for (const g of groups) { const id = bundleId(g.s, g.k, g.c); if (seen.has(id)) continue; seen.add(id); (await getBundle(id)).qs.forEach((q) => pool.push({ ...q, b: id })); }
  if (!pool.length) { toast("ماكو أسئلة لهالمواضيع بالبنك بعد"); return false; }
  quiz(shuffle(weakFirst(pool).slice(0, Math.min(n, pool.length))), { title, practice: true, onDone });
  return true;
}
// امتحان تجريبي على «مادة الامتحان» كلها (من صفحة الامتحان)
export async function mockFor(groups, title) {
  const pool = [];
  for (const g of groups) { const id = bundleId(g.s, g.k, g.c); (await getBundle(id)).qs.forEach((q) => pool.push({ ...q, b: id })); }
  if (!pool.length) return toast("ماكو أسئلة لمواضيع هالامتحان بعد — ضيفوا أسئلة من بنك الأسئلة");
  const n = Math.min(30, pool.length);
  quiz(shuffle(pool).slice(0, n), { title: `امتحان تجريبي · ${title}`, practice: false, minutes: n });
}
