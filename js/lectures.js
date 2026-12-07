// تبويب «المحاضرات»: مكتبة المحاضرات حسب المادة + تقدّم الطالب
import { GROUPS, TARGETS, NOW, ts, STAGE_NAMES } from "./data.js";
import { S, needMember, isStaff, canLectures, targetsMe, audit, currentStage, getSubjects, getLecturesOf, cachedLectures, doneSet, setDone } from "./state.js";
import { $, $$, esc, toast, openSheet, closeSheet, confirmClick, fmtDate, toLocalInput, targetLabel, icon, readTable, guessCol, today, parseNum, numLabel } from "./ui.js";
const publish = (...a) => import("./compose.js").then((m) => m.publish(...a)); // كود النشر ينزل بس للكادر وقت النشر
import { openLecturePage, linkKind } from "./lecture.js";
const safeHref = (u) => { const s = String(u || "").trim(); return /^https:\/\/[^\s"'<>]+$/.test(s) ? s : "#"; }; // 🛡️ نسخة محلية (مو import) — حتى ui.js قديم بالكاش ما يوكّف التطبيق

const KINDS = { theory: "نظري", practical: "عملي" };
const rdFid = (u) => (String(u || "").match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([\w-]{20,})/) || [])[1] || "";
// علامات «دفتري» على بطاقات المحاضرات: الملزمة اللي بيها كتابتك تبين ✎ — قائمة التلفون تنقرا مرة كل 4 ثواني بالكثير
let inkList = null, inkAt = 0;
async function inkMarks(el) {
  if (!el.querySelector("[data-rdl]")) return;
  try {
    if (!inkList || Date.now() - inkAt > 4000) { inkAt = Date.now(); inkList = import("./inkdb.js").then((DB) => DB.list()).then((L) => new Map(L.map((d) => [d.key, d]))).catch(() => new Map()); }
    const m = await inkList;
    $$("[data-rdl]", el).forEach((b) => { const d = m.get("d:" + b.dataset.fid); if (d && d.ink) { b.classList.add("ink"); b.innerHTML = `✎ <span>ملزمتي</span>`; } });
  } catch {}
}
addEventListener("ink:closed", () => { inkList = null; if (document.querySelector("[data-rdl]")) inkMarks(document); });
const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
// التنقّل بثلاث مستويات: المواد ← (نظري / عملي) ← المحاضرات ← صفحة المحاضرة
let stage = null, subj = null, kind = null;
let q = "", todo = false, cache = {}, done = new Set(), checked = new Set(), totals = {};
let SUBJ = []; // مواد المرحلة المختارة
let V = null, openSecs = new Set();
// يستخدمها «دراستي» حتى يفتح المحاضرات على مادة معينة
export function setSubject(id) { subj = id; kind = null; }
let focusSec = "";
export function openPath(s, k, sec) { subj = s; kind = k; q = ""; todo = false; focusSec = sec || ""; if (k && sec) openSecs.add(s + k + sec); }
const subjName = (id) => (SUBJ.find((x) => x.id === id) || {}).name || "";
const level = () => (!subj ? 0 : !kind ? 1 : 2);
// زر الرجوع بالتلفون يرجع مستوى وحد بدل ما يطلع من الموقع
function goTo(s, k) {
  const deeper = (s ? (k ? 2 : 1) : 0) > level();
  subj = s; kind = k; q = "";
  if (deeper) try { history.pushState({ lec: level() }, ""); } catch {}
  renderLectures(V);
}
export const lecLevel = () => (V && document.body.contains(V) ? level() : 0);
export function lecBack() { if (kind) kind = null; else subj = null; q = ""; renderLectures(V); }
addEventListener("popstate", (e) => {
  if (window.__navHandled || window.__rdOpen || !V || !document.body.contains(V) || S.tab !== "lectures" || !level()) return; // __rdOpen: «دفتري» فوق — هو يتعامل ويا الرجوع
  if (document.querySelector("#sheet-root.open")) return;
  window.__navHandled = true;
  if (kind) kind = null; else subj = null;
  renderLectures(V);
});
export async function openLectureById(id) {
  const all0 = await getSubjects().catch(() => []);
  let l = null;
  for (const s0 of all0) { const c = cachedLectures(s0.id); if (c) { l = c.find((x) => x.id === id); if (l) break; } }
  if (!l) l = await S.api.get(`lectures/${id}`).catch(() => null);
  if (!l) return toast("هالمحاضرة انحذفت أو ما متاحة", "err");
  const all = await getSubjects().catch(() => []);
  const sn = (all.find((x) => x.id === l.subject) || {}).name || "";
  const d = await doneSet();
  openLecturePage(l, { subjName: sn, done: d, onDone: async () => { const was = d.has(id); was ? d.delete(id) : d.add(id); try { await setDone(id, !was); done[was ? "delete" : "add"](id); } catch { was ? d.add(id) : d.delete(id); toast("تعذر الحفظ", "err"); } } });
}

export async function renderLectures(v) {
  V = v; setTimeout(() => dispatchEvent(new Event("navchange")), 0);
  v.innerHTML = `<div class="skel"></div>`;
  let all = [];
  try { all = await getSubjects(); } catch (e) { console.error(e); }
  const stages = [...new Set(all.map((s) => s.stage))].sort((a, b) => a - b);
  if (stage == null || !stages.includes(stage)) stage = stages.includes(currentStage()) ? currentStage() : stages.at(-1) ?? currentStage();
  SUBJ = all.filter((s) => s.stage === stage);
  if (subj && !SUBJ.some((s) => s.id === subj)) {
    const other = all.find((s) => s.id === subj);
    if (other) { stage = other.stage; SUBJ = all.filter((s) => s.stage === stage); } else { subj = null; kind = null; }
  }
  if (!SUBJ.length) {
    v.innerHTML = `<div class="empty"><p>${isStaff() ? "ماكو مواد بعد. ضيف مواد المرحلة من الإدارة ← المواد." : "ماكو محاضرات منشورة بعد."}</p></div>`;
    return;
  }
  if (!subj) return drawSubjects(v, stages);
  await load();
  if (!kind) return drawKinds(v);
  drawList(v);
}

/* ---------- المستوى 1: المواد ---------- */
function drawSubjects(v, stages) {
  v.innerHTML = `<section class="lectures lv">
    <header class="lv-head"><div><h2>المواد</h2><p class="muted small">اختار المادة، بعدها نظري أو عملي.</p></div>${canUp() ? `<button class="btn sm primary" id="lec-up0">📤 رفع ملازم</button>` : ""}</header>
    ${stages.length > 1 ? `<div class="seg small stage-seg">${stages.map((st) => `<button class="seg-b ${st === stage ? "on" : ""}" data-st="${st}">${STAGE_NAMES[st] || st}${st < currentStage() ? " · أرشيف" : ""}</button>`).join("")}</div>` : ""}
    <div class="subj-grid">${SUBJ.map((s, i) => `<button class="subj-card c${i % 8}" data-s="${esc(s.id)}">
      <span class="sc-ab" dir="ltr">${esc(abbr(s.name))}</span>
      <strong dir="auto">${esc(s.name)}</strong>
      <small data-c="${esc(s.id)}">${totals[s.id] != null ? `${pl(totals[s.id], "محاضرة")}` : "…"}</small></button>`).join("")}</div></section>`;
  $$("[data-st]", v).forEach((b) => (b.onclick = () => { stage = +b.dataset.st; renderLectures(v); }));
  $$("[data-s]", v).forEach((b) => (b.onclick = () => goTo(b.dataset.s, null)));
  const up0 = $("#lec-up0", v); if (up0) up0.onclick = async () => (await import("./upload.js")).openUpload({ ...upOpts(""), subj: null, kind: "theory" }); // من هنا المنصة تعرف المادة وحدها
  SUBJ.forEach(async (s) => {
    try {
      // الكادر يشوف نسبة المرفوع لكل المواد (يحمّل القائمة مرة وتنحفظ بالكاش)، والطلاب يشوفوها للمواد اللي فتحوها
      const c = cachedLectures(s.id) || (isStaff() ? await getLecturesOf(s.id).catch(() => null) : null);
      const n = c ? c.filter((l) => isStaff() || targetsMe(l.target)).length : await S.api.count("lectures", { where: [["subject", "==", s.id]] }); totals[s.id] = n;
      const el = $(`[data-c="${CSS.escape(s.id)}"]`, v);
      if (el) el.innerHTML = n ? `${pl(n, "محاضرة")}${c ? " " + upChip(c.filter((l) => isStaff() || targetsMe(l.target)), true) : ""}` : "ماكو بعد";
    } catch {}
  });
}
// كم محاضرة بيها ملف فعلاً (مو بس عنوان من القائمة)
const hasFile = (l) => (l.links || []).some((x) => linkKind(x.url) !== "yt");
const upStat = (L) => { const n = L.filter(hasFile).length; return { n, t: L.length, pc: L.length ? Math.round((n / L.length) * 100) : 0 }; };
const upChip = (L, short = false) => { const u = upStat(L); return u.t ? `<span class="up-chip ${u.pc === 100 ? "full" : u.pc < 50 ? "low" : ""}">📄 ${short ? `${u.pc}%` : `مرفوع ${u.n}/${u.t}`}</span>` : ""; };
const abbr = (name) => { const w = String(name).replace(/[^\p{L}\s]/gu, " ").trim().split(/\s+/); return /[a-z]/i.test(name) ? (w.length > 1 ? w.map((x) => x[0]).join("").slice(0, 3) : w[0].slice(0, 3)).toUpperCase() : w[0].slice(0, 2); };

/* ---------- تحميل محاضرات المادة + اللي خلصها الطالب ---------- */
async function load(force = false) {
  if (cache[subj] && !force) return;
  try { cache[subj] = await getLecturesOf(subj, force); }
  catch (e) { console.error(e); cache[subj] = []; toast("تعذر تحميل المحاضرات", "err"); }
  (await doneSet()).forEach((id) => done.add(id));
}
const visible = () => (cache[subj] || []).filter((l) => isStaff() || targetsMe(l.target));
const crumbs = () => `<nav class="crumbs">
  <button data-up="0">المواد</button>${kind ? `<i>‹</i><button data-up="1" dir="auto">${esc(subjName(subj))}</button><i>‹</i><span>${KINDS[kind]}</span>` : `<i>‹</i><span dir="auto">${esc(subjName(subj))}</span>`}</nav>`;
const bindCrumbs = (v) => $$("[data-up]", v).forEach((b) => (b.onclick = () => { if (b.dataset.up === "0") { subj = null; kind = null; } else kind = null; renderLectures(v); }));
const canUp = () => isStaff() || (canLectures() && !!(S.pub && S.pub.upRelay));
const staffBtns = () => canLectures() ? `<div class="row-actions tight">${canUp() ? `<button class="btn sm primary" id="lec-up">📤 رفع ملازم</button>` : ""}${isStaff() ? `<button class="btn sm" id="lec-import">استيراد</button>` : ""}<button class="btn sm" id="menu-paste">📋 لصق قائمة المادة</button>${kind ? `<button class="btn sm primary-soft" id="links-paste">🔗 لصق الروابط</button>` : ""}${kind ? `<button class="btn sm" id="sec-add">${pl(icon.plus.replace(/24/g, "16"), "قسم")}</button>` : ""}<button class="btn sm primary-soft" id="lec-add">${pl(icon.plus.replace(/24/g, "16"), "محاضرة")}</button></div>` : "";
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
const bindStaff = (v) => { const up = $("#lec-up", v); if (up) up.onclick = () => openUp(""); const a = $("#lec-add", v); if (a) a.onclick = () => openLecture(); const i = $("#lec-import", v); if (i) i.onclick = openImport; const sa = $("#sec-add", v); if (sa) sa.onclick = openSectionAdd; const mp = $("#menu-paste", v); if (mp) mp.onclick = openMenuPaste; const lp = $("#links-paste", v); if (lp) lp.onclick = openLinksPaste; };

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
      return { op: "update", path: `lectures/${l.id}`, data: { links: links.slice(0, 8), updatedAt: NOW } };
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
        if (e.url && !hasFile(old)) data.links = [...link, ...(old.links || [])].slice(0, 8);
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
      ops.push({ op: "update", path: `lectures/${l.id}`, data: { links: url ? [{ label: "ملف المحاضرة", url }, ...others] : others, updatedAt: NOW } });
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

/* ---------- المستوى 2: نظري / عملي ---------- */
function drawKinds(v) {
  const all = visible();
  const box = (k, ic) => {
    const L = all.filter((l) => l.kind === k), d = L.filter((l) => done.has(l.id)).length, pc = L.length ? Math.round((d / L.length) * 100) : 0;
    return `<button class="kind-card ${k}" data-k="${k}"><span class="kc-ic">${ic}</span>
      <span class="kc-main"><strong>${KINDS[k]}</strong><small>${L.length ? `${pl(L.length, "محاضرة")} · خلصت ${d}` : "ماكو محاضرات بعد"}</small>${L.length ? upChip(L) : ""}
      <span class="bar"><i style="width:${pc}%"></i></span></span><b>←</b></button>`;
  };
  v.innerHTML = `<section class="lectures lv">${crumbs()}
    <header class="lv-head"><h2 dir="auto">${esc(subjName(subj))}</h2>${staffBtns()}</header>
    <div class="kinds">${box("theory", "📖")}${box("practical", "🔬")}</div></section>`;
  bindCrumbs(v); bindStaff(v);
  $$("[data-k]", v).forEach((b) => (b.onclick = () => goTo(subj, b.dataset.k)));
}

/* ---------- المستوى 3: قائمة المحاضرات ---------- */
function drawList(v) {
  v.innerHTML = `<section class="lectures lv">${crumbs()}
    <header class="lv-head"><h2><span dir="auto">${esc(subjName(subj))}</span> · ${KINDS[kind]}</h2>${staffBtns()}</header>
    <div id="prog"></div>
    <div class="admin-tools">
      <div class="search">${icon.search}<input id="lq" type="search" placeholder="ابحث بالقسم أو العنوان أو الرقم (مثل: WBC 2)" value="${esc(q)}"></div>
      <label class="switch"><input type="checkbox" id="todo" ${todo ? "checked" : ""}><i></i><span>بس اللي ما خلصتها</span></label>
    </div>
    <div id="llist"></div></section>`;
  bindCrumbs(v); bindStaff(v);
  $("#lq", v).oninput = (e) => { q = e.target.value.trim(); draw(); };
  $("#todo", v).onchange = (e) => { todo = e.target.checked; draw(); };
  draw();
}
function draw() {
  const el = $("#llist"); if (!el || !cache[subj] || !kind) return;
  const all = visible().filter((l) => l.kind === kind);
  const n = all.length, d = all.filter((l) => done.has(l.id)).length, pct = n ? Math.round((d / n) * 100) : 0;
  const ordA = (l) => l.order ?? l.createdAt ?? 0;
  const secOrd = []; [...all].sort((x, y) => ordA(x) - ordA(y)).forEach((l) => { const k = (l.section || "").trim(); if (!secOrd.includes(k)) secOrd.push(k); });
  const next = [...all].sort((x, y) => secOrd.indexOf((x.section || "").trim()) - secOrd.indexOf((y.section || "").trim()) || (x.number || 999) - (y.number || 999)).find((l) => !done.has(l.id) && hasFile(l));
  const pr = $("#prog"); if (pr) pr.innerHTML = n ? `<div class="prog v2"><div class="ring sm" style="--p:${pct}"><b>${pct}%</b></div><div class="prog-t"><strong>تقدّمك</strong><span>خلصت ${d} من ${n}${d === n ? " — كفو 🔥" : ""}</span></div>
    ${next ? `<button class="prog-next" data-next="${esc(next.id)}"><small>كمّل من هنا</small><b dir="auto">${next.number ? esc(numLabel(next)) + " · " : ""}${esc(next.title.slice(0, 38))}</b></button>` : ""}</div>` : "";
  const nx = pr && $("[data-next]", pr); if (nx) nx.onclick = () => { const l = cache[subj].find((x) => x.id === nx.dataset.next); if (l) openLecturePage(l, { subjName: subjName(l.subject), done, onDone: (id) => toggleDone(id), onEdit: (x) => openLecture(x) }); };
  let list = all;
  if (todo) list = list.filter((l) => !done.has(l.id));
  // البحث يشمل اسم القسم، وكل كلمة لوحدها (wbc disorder ← WBC Disorders)
  if (q) {
    const nz = (x) => String(x || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    const ws = nz(q).split(" ").filter(Boolean);
    list = list.filter((l) => { const hay = nz(`${l.section || ""} ${l.title} ${l.lecturer || ""} lec ${l.number || ""} ${l.numTo || ""}`); return ws.every((w) => hay.includes(w)); });
  }
  if (!list.length) { el.innerHTML = `<div class="empty"><p>${n ? "ماكو نتائج" : `ماكو محاضرات ${KINDS[kind]} بهالمادة بعد`}</p></div>`; return; }
  // الأقسام (Cell Injury، Inflammation…): ترتيبها حسب أول محاضرة انضافت بيها
  const ord = (l) => l.order ?? l.createdAt ?? 0;
  const groups = new Map();
  [...list].sort((x, y) => ord(x) - ord(y)).forEach((l) => { const k = (l.section || "").trim(); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(l); });
  const keys = [...groups.keys()].sort((x, y) => (x === "" ? 1 : y === "" ? -1 : 0));
  const open = q || todo || keys.length === 1;
  const fileLink = (l) => (l.links || []).find((x) => linkKind(x.url) !== "yt" && /^https:\/\//.test(x.url)) || null;
  const fileOf = (l) => (fileLink(l) || {}).url || "";
  const rdOk = (l) => { const f = fileLink(l); return !!f && !!rdFid(f.url) && !/ppt|power|word|docx?|excel|xls/i.test(f.label || ""); };
  const nVid = (l) => (l.links || []).filter((x) => linkKind(x.url) === "yt").length + (l.ytv || []).length;
  const card = (l) => `<article class="lec v2 ${done.has(l.id) ? "done" : ""}" data-l="${esc(l.id)}">
    <span class="lnum ${l.numTo ? "wide" : ""}">${l.number ? esc(numLabel(l)) : "•"}</span>
    <div class="lec-main">
      <div class="card-meta">${l.target !== "all" ? `<span class="tgt">${esc(targetLabel(l.target))}</span>` : ""}${l.date ? `<time>${fmtDate(l.date)}</time>` : ""}</div>
      <h3 dir="auto">${esc(l.title)}</h3>
      ${l.lecturer ? `<p class="muted small">${esc(l.lecturer)}</p>` : ""}
      <div class="lec-act">${rdOk(l) ? `<button class="qa file" data-rdl="${esc(l.id)}" data-fid="${esc(rdFid(fileOf(l)))}">📖 <span>الملزمة</span></button>` : fileOf(l) ? `<a class="qa file" href="${esc(fileOf(l))}" target="_blank" rel="noopener">📄 الملزمة</a>` : `<span class="qa none">⏳ الملف بعده</span>`}
        <button class="qa ytq" data-yt="${esc(l.id)}"><span class="yt-logo">▶</span> شرح${nVid(l) ? ` · ${nVid(l)}` : ""}</button>
        <button class="qa aiq" data-ai="${esc(l.id)}">🧠 لخّصلي${l.ai ? " ✓" : ""}</button>
        <button class="qa nts" data-notes="${esc(l.id)}">💬 ملاحظات الطلبة</button></div>
    </div>
    <button class="chk" data-done="${esc(l.id)}" aria-label="${done.has(l.id) ? "إلغاء" : "خلصتها"}">${done.has(l.id) ? icon.check : ""}</button>
  </article>`;
  el.innerHTML = keys.map((k, gi) => {
    const L = groups.get(k).sort((x, y) => (x.number || 999) - (y.number || 999) || ord(x) - ord(y) || x.title.localeCompare(y.title));
    const dn = L.filter((l) => done.has(l.id)).length;
    const isOpen = open || openSecs.has(subj + kind + k);
    return `<section class="lsec ${isOpen ? "open" : ""}" style="--d:${gi * 0.04}s">
      <button class="lsec-h" data-sec="${esc(k)}"><span class="lsec-n">${gi + 1}</span><span class="lsec-t"><strong dir="auto">${esc(k || (kind === "practical" ? (keys.length > 1 ? "مختبرات أخرى" : "المختبرات") : "محاضرات أخرى"))}</strong><small>${pl(L.length, "محاضرة")}${dn ? ` · خلصت ${dn}` : ""} ${upChip(L)}</small></span>
        <span class="lsec-p"><i style="width:${L.length ? Math.round((dn / L.length) * 100) : 0}%"></i></span><b>⌄</b></button>
      ${canLectures() && k ? `<div class="lsec-staff">${dupNums(L).length ? `<button class="btn sm danger-soft" data-merge="${esc(k)}">🧹 دمج المكرر (${dupNums(L).length})</button>` : ""}<button class="btn sm primary-soft" data-prep="${esc(k)}">🧠 جهّز المساعد (${L.filter((l) => l.ai).length}/${L.length})</button><button class="btn sm ghost" data-links="${esc(k)}">🔗 روابط القسم</button><button class="btn sm ghost" data-ren="${esc(k)}">تغيير الاسم</button>${canUp() ? `<button class="btn sm ghost" data-upto="${esc(k)}">📤 رفع لهالقسم</button>` : ""}<button class="btn sm ghost" data-addto="${esc(k)}">${pl(icon.plus.replace(/24/g, "14"), "محاضرة")} لهالقسم</button></div>` : ""}
      <div class="lsec-b">${L.map(card).join("")}</div></section>`;
  }).join("");
  if (focusSec) { const t = [...$$(".lsec-h", el)].find((x) => x.dataset.sec === focusSec); focusSec = ""; if (t) { t.parentElement.classList.add("open", "flash"); setTimeout(() => t.scrollIntoView({ behavior: "smooth", block: "start" }), 120); } }
  $$("[data-sec]", el).forEach((h) => (h.onclick = () => {
    const key = subj + kind + h.dataset.sec, sec = h.parentElement;
    sec.classList.toggle("open"); sec.classList.contains("open") ? openSecs.add(key) : openSecs.delete(key);
  }));
  $$("[data-addto]", el).forEach((x) => (x.onclick = () => openLecture(null, x.dataset.addto)));
  $$("[data-upto]", el).forEach((x) => (x.onclick = () => openUp(x.dataset.upto)));
  $$("[data-merge]", el).forEach((x) => confirmClick(x, () => mergeDups(groups.get(x.dataset.merge) || []), "يدمج المحاضرات اللي إلها نفس الرقم — متأكد؟"));
  $$("[data-ren]", el).forEach((x) => (x.onclick = () => renameSection(x.dataset.ren)));
  $$("[data-links]", el).forEach((x) => (x.onclick = () => openSectionLinks(x.dataset.links)));
  $$("[data-done]", el).forEach((b) => (b.onclick = (e) => { e.stopPropagation(); toggleDone(b.dataset.done); }));
  // 📖 الملزمة تنفتح مباشرة بـ«دفتري» — واللي كتب عليها تبين عنده ✎ (من التلفون، بدون قراءات)
  $$("[data-rdl]", el).forEach((b) => (b.onclick = (e) => {
    e.stopPropagation(); const l = cache[subj].find((x) => x.id === b.dataset.rdl), f = l && fileLink(l); if (!f) return;
    import("./reader.js").then((m) => m.openHandout(l, f.url, f.label || "", { subjName: subjName(l.subject), staff: isStaff() })).catch(() => window.open(f.url, "_blank", "noopener"));
  }));
  inkMarks(el);
  $$("[data-ai]", el).forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const l = cache[subj].find((x) => x.id === b.dataset.ai); if (l) import("./lecai.js").then((m) => m.openLectureAI(l, { subjName: subjName(l.subject), onChange: () => draw() })); }));
  $$("[data-prep]", el).forEach((x) => (x.onclick = () => import("./lecai.js").then((m) => m.prepSection(groups.get(x.dataset.prep) || [], () => draw()))));
  $$("[data-notes]", el).forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const l = cache[subj].find((x) => x.id === b.dataset.notes); if (l) openLecturePage(l, { subjName: subjName(l.subject), done, onDone: (id) => toggleDone(id), onEdit: (x) => openLecture(x), focus: "notes" }); }));
  $$("[data-yt]", el).forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const l = cache[subj].find((x) => x.id === b.dataset.yt); if (l) import("./youtube.js").then((m) => m.openYouTube(l, { subjName: subjName(l.subject), onChange: () => draw() })); }));
  $$("[data-l]", el).forEach((card) => (card.onclick = (e) => {
    if (e.target.closest("a,button")) return;
    const l = cache[subj].find((x) => x.id === card.dataset.l); if (!l) return;
    openLecturePage(l, { subjName: subjName(l.subject), done, onDone: (id) => toggleDone(id), onEdit: (x) => openLecture(x) });
  }));
}
async function toggleDone(id) {
  if (needMember()) return;
  const was = done.has(id);
  was ? done.delete(id) : done.add(id); draw();
  try {
    await setDone(id, !was);
  } catch { was ? done.add(id) : done.delete(id); draw(); toast("تعذر الحفظ", "err"); }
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
      if (l) { await S.api.update(`lectures/${l.id}`, { ...data, updatedAt: NOW }); audit("lecture_edit", l.id, data.title); }
      else {
        const id = await S.api.add("lectures", { ...data, createdBy: S.user.uid, createdAt: NOW });
        audit("lecture_create", id, data.title);
        if (f.announce && f.announce.checked) {
          const sName = (SUBJ.find((s) => s.id === data.subject) || {}).name || "";
          await publish({ title: `${sName}: ${data.title}`, body: `انضافت محاضرة جديدة (${KINDS[data.kind]}${data.number ? ` · رقم ${numLabel(data)}` : ""}) — تلكاها بتبويب «المحاضرات».`, category: "lectures", target: data.target, links: links.map((x) => x.url), pinned: false, requireAck: false });
        }
      }
      cache = {}; totals = {}; closeSheet(); toast("تم الحفظ"); subj = data.subject; kind = data.kind; renderLectures($("#view"));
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
