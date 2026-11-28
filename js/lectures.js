// تبويب «المحاضرات»: مكتبة المحاضرات حسب المادة + تقدّم الطالب
import { GROUPS, TARGETS, NOW, ts, STAGE_NAMES } from "./data.js";
import { S, isStaff, targetsMe, audit, currentStage, getSubjects } from "./state.js";
import { $, $$, esc, toast, openSheet, closeSheet, confirmClick, fmtDate, toLocalInput, targetLabel, icon, readTable, guessCol, today } from "./ui.js";
import { publish } from "./compose.js";
import { openLecturePage, linkKind } from "./lecture.js";

const KINDS = { theory: "نظري", practical: "عملي" };
const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
let stage = null, subj = LS("mucom50.subj");
let kind = "all", q = "", cache = {}, done = new Set(), checked = new Set();
let SUBJ = []; // مواد المرحلة المختارة
// يستخدمها «مساحتي» حتى يفتح المحاضرات على مادة معينة
export function setSubject(id) { subj = id; LS("mucom50.subj", id); }
const subjName = (id) => (SUBJ.find((x) => x.id === id) || {}).name || "";
export async function openLectureById(id) {
  const l = await S.api.get(`lectures/${id}`).catch(() => null);
  if (!l) return toast("هالمحاضرة انحذفت أو ما متاحة", "err");
  const all = await getSubjects().catch(() => []);
  const sn = (all.find((x) => x.id === l.subject) || {}).name || "";
  const d = new Set(); if (await S.api.get(`users/${S.user.uid}/done/${id}`).catch(() => null)) d.add(id);
  openLecturePage(l, { subjName: sn, done: d, onDone: async () => { const was = d.has(id); was ? d.delete(id) : d.add(id); try { was ? await S.api.del(`users/${S.user.uid}/done/${id}`) : await S.api.set(`users/${S.user.uid}/done/${id}`, { at: NOW }); done[was ? "delete" : "add"](id); } catch { toast("تعذر الحفظ", "err"); } } });
}

export async function renderLectures(v) {
  v.innerHTML = `<div class="skel"></div>`;
  let all = [];
  try { all = await getSubjects(); } catch (e) { console.error(e); }
  const stages = [...new Set(all.map((s) => s.stage))].sort((a, b) => a - b);
  if (stage == null || !stages.includes(stage)) stage = stages.includes(currentStage()) ? currentStage() : stages.at(-1) ?? currentStage();
  SUBJ = all.filter((s) => s.stage === stage);
  if (!SUBJ.some((s) => s.id === subj)) subj = SUBJ[0] ? SUBJ[0].id : null;
  if (!SUBJ.length) {
    v.innerHTML = `<div class="empty"><p>${isStaff() ? "ماكو مواد بعد. ضيف مواد المرحلة من الإدارة ← المواد." : "ماكو محاضرات منشورة بعد."}</p></div>`;
    return;
  }
  v.innerHTML = `<section class="lectures">
    ${stages.length > 1 ? `<div class="seg small stage-seg">${stages.map((st) => `<button class="seg-b ${st === stage ? "on" : ""}" data-st="${st}">${STAGE_NAMES[st] || st}${st < currentStage() ? " · أرشيف" : ""}</button>`).join("")}</div>` : ""}
    <div class="cats subj">${SUBJ.map((s) => `<button class="cat ${s.id === subj ? "on" : ""}" data-s="${esc(s.id)}">${esc(s.name)}<i class="cnt" data-c="${esc(s.id)}"></i></button>`).join("")}</div>
    <div class="lec-head"><div id="prog"></div>${isStaff() ? `<div class="row-actions tight"><button class="btn sm" id="lec-import">استيراد</button><button class="btn sm primary-soft" id="lec-add">${icon.plus.replace(/24/g, "16")} محاضرة</button></div>` : ""}</div>
    <div class="admin-tools">
      <div class="search">${icon.search}<input id="lq" type="search" placeholder="ابحث بالعنوان أو المحاضِر" value="${esc(q)}"></div>
      <div class="seg small">${[["all", "الكل"], ["theory", "نظري"], ["practical", "عملي"], ["todo", "ما خلصتها"]].map(([k, t]) => `<button class="seg-b ${kind === k ? "on" : ""}" data-k="${k}">${t}</button>`).join("")}</div>
    </div>
    <div id="llist"><div class="skel"></div></div></section>`;
  $$("[data-st]", v).forEach((b) => (b.onclick = () => { stage = +b.dataset.st; subj = null; renderLectures(v); }));
  $$("[data-s]", v).forEach((b) => (b.onclick = () => {
    subj = b.dataset.s; LS("mucom50.subj", subj);
    $$("[data-s]", v).forEach((x) => x.classList.toggle("on", x === b)); load();
  }));
  $$("[data-k]", v).forEach((b) => (b.onclick = () => { kind = b.dataset.k; $$("[data-k]", v).forEach((x) => x.classList.toggle("on", x === b)); draw(); }));
  $("#lq", v).oninput = (e) => { q = e.target.value.trim(); draw(); };
  const add = $("#lec-add", v); if (add) add.onclick = () => openLecture();
  const imp = $("#lec-import", v); if (imp) imp.onclick = openImport;
  counts(); load();
}

// عدد المحاضرات بكل مادة (عدّ رخيص بدون تحميل)
async function counts() {
  await Promise.all(SUBJ.map(async (s) => {
    try { const n = await S.api.count("lectures", { where: [["subject", "==", s.id]] }); const el = $(`[data-c="${CSS.escape(s.id)}"]`); if (el) el.textContent = n || ""; } catch {}
  }));
}
async function load(force = false) {
  const el = $("#llist"); if (!el) return;
  if (!cache[subj] || force) {
    el.innerHTML = `<div class="skel"></div><div class="skel"></div>`;
    try { cache[subj] = await S.api.query("lectures", { where: [["subject", "==", subj]] }); }
    catch (e) { console.error(e); el.innerHTML = `<p class="muted small pad">تعذر تحميل المحاضرات</p>`; return; }
    const ids = cache[subj].map((l) => l.id).filter((id) => !checked.has(id));
    for (let i = 0; i < ids.length; i += 30) {
      const chunk = ids.slice(i, i + 30);
      try { (await S.api.query(`users/${S.user.uid}/done`, { where: [["__id__", "in", chunk]] })).forEach((d) => done.add(d.id)); chunk.forEach((id) => checked.add(id)); } catch {}
    }
  }
  draw();
}
const visible = () => (cache[subj] || []).filter((l) => isStaff() || targetsMe(l.target));
function draw() {
  const el = $("#llist"); if (!el || !cache[subj]) return;
  const all = visible();
  const n = all.length, d = all.filter((l) => done.has(l.id)).length, pct = n ? Math.round((d / n) * 100) : 0;
  const s = SUBJ.find((x) => x.id === subj) || { name: "" };
  $("#prog").innerHTML = n ? `<div class="prog"><strong>${esc(s.name)}</strong><span>خلصت ${d} من ${n}</span><div class="bar"><i style="width:${pct}%"></i></div></div>` : `<div class="prog"><strong>${esc(s.name)}</strong></div>`;
  let list = all;
  if (kind === "theory" || kind === "practical") list = list.filter((l) => l.kind === kind);
  if (kind === "todo") list = list.filter((l) => !done.has(l.id));
  if (q) list = list.filter((l) => `${l.title} ${l.lecturer || ""} ${l.number || ""}`.toLowerCase().includes(q.toLowerCase()));
  list.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "theory" ? -1 : 1) || (a.number || 999) - (b.number || 999) || (a.date || 0) - (b.date || 0) || a.title.localeCompare(b.title));
  if (!list.length) { el.innerHTML = `<div class="empty"><p>${n ? "ماكو نتائج" : "ماكو محاضرات منشورة بهالمادة بعد"}</p></div>`; return; }
  el.innerHTML = list.map((l) => `<article class="lec ${done.has(l.id) ? "done" : ""}" data-l="${esc(l.id)}">
    <button class="chk" data-done="${esc(l.id)}" aria-label="${done.has(l.id) ? "إلغاء" : "خلصتها"}">${done.has(l.id) ? icon.check : ""}</button>
    <div class="lec-main">
      <div class="card-meta"><span class="tag ${l.kind === "practical" ? "exams" : "lectures"}">${KINDS[l.kind] || ""}</span>${l.number ? `<span class="tgt">محاضرة ${esc(l.number)}</span>` : ""}${l.target !== "all" ? `<span class="tgt">${esc(targetLabel(l.target))}</span>` : ""}${l.date ? `<time>${fmtDate(l.date)}</time>` : ""}</div>
      <h3>${esc(l.title)}</h3>
      ${l.lecturer ? `<p class="muted small">${esc(l.lecturer)}</p>` : ""}
      <div class="lec-tags">${(l.links || []).some((x) => linkKind(x.url) !== "yt") ? `<span>📄 ملف</span>` : ""}${(l.links || []).some((x) => linkKind(x.url) === "yt") ? `<span>▶ فيديو</span>` : ""}<span class="open">افتح المحاضرة ←</span></div>
    </div>
    ${isStaff() ? `<button class="btn sm ghost" data-edit="${esc(l.id)}">تعديل</button>` : ""}
  </article>`).join("");
  $$("[data-done]", el).forEach((b) => (b.onclick = (e) => { e.stopPropagation(); toggleDone(b.dataset.done); }));
  $$("[data-l]", el).forEach((card) => (card.onclick = (e) => {
    if (e.target.closest("a,button")) return;
    const l = cache[subj].find((x) => x.id === card.dataset.l); if (!l) return;
    openLecturePage(l, { subjName: subjName(l.subject), done, onDone: (id) => toggleDone(id), onEdit: (x) => openLecture(x) });
  }));
  $$("[data-edit]", el).forEach((b) => (b.onclick = (e) => openLecture(cache[subj].find((x) => x.id === b.dataset.edit))));
}
async function toggleDone(id) {
  const was = done.has(id);
  was ? done.delete(id) : done.add(id); draw();
  try {
    if (was) await S.api.del(`users/${S.user.uid}/done/${id}`);
    else await S.api.set(`users/${S.user.uid}/done/${id}`, { at: NOW });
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
function openLecture(l = null) {
  const b = openSheet(`<form id="lf" class="form"><h2>${l ? "تعديل محاضرة" : "محاضرة جديدة"}</h2>
    <div class="two">
      <label class="field"><span>المادة</span><select name="subject">${SUBJ.map((s) => `<option value="${esc(s.id)}" ${(l?.subject || subj) === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label>
      <label class="field"><span>النوع</span><select name="kind">${Object.entries(KINDS).map(([k, t]) => `<option value="${k}" ${l?.kind === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>
    </div>
    <label class="field"><span>العنوان</span><input name="title" required maxlength="140" value="${esc(l?.title || "")}" placeholder="Acute inflammation"></label>
    <div class="two">
      <label class="field"><span>رقم المحاضرة <em>(اختياري)</em></span><input name="number" type="number" min="1" max="200" inputmode="numeric" value="${esc(l?.number || "")}"></label>
      <label class="field"><span>التاريخ <em>(اختياري)</em></span><input name="date" type="date" value="${toLocalInput(l?.date)}"></label>
    </div>
    <label class="field"><span>المحاضِر <em>(اختياري)</em></span><input name="lecturer" maxlength="80" value="${esc(l?.lecturer || "")}"></label>
    <label class="field"><span>الروابط <em>(سطر لكل رابط: الاسم | الرابط)</em></span><textarea name="links" rows="3" dir="ltr" placeholder="PDF | https://drive.google.com/...&#10;تسجيل | https://youtu.be/...">${esc((l?.links || []).map((x) => `${x.label} | ${x.url}`).join("\n"))}</textarea></label>
    <label class="field"><span>تخص</span><select name="target">${TARGETS.map((t) => `<option value="${t}" ${(l?.target || "all") === t ? "selected" : ""}>${targetLabel(t)}</option>`).join("")}</select></label>
    ${l ? "" : `<label class="switch"><input type="checkbox" name="announce"><i></i><span>انشر تبليغ عنها بنفس الوقت</span></label>`}
    <button class="btn primary block" type="submit">حفظ</button>
    ${l ? `<button class="btn danger block" type="button" id="ldel">حذف</button>` : ""}</form>`);
  const f = $("#lf", b);
  f.onsubmit = async (e) => {
    e.preventDefault();
    const links = parseLinks(f.links.value);
    if (links.some((x) => !/^https:\/\/\S+$/.test(x.url))) return toast("كل رابط لازم يبدأ بـ https://", "err");
    const data = { subject: f.subject.value, kind: f.kind.value, title: f.title.value.trim(), number: f.number.value ? +f.number.value : null,
      date: ts(f.date.value ? new Date(f.date.value + "T09:00:00").getTime() : null), lecturer: f.lecturer.value.trim(), links: links.slice(0, 8), target: f.target.value };
    if (!data.title) return toast("اكتب العنوان", "err");
    try {
      if (l) { await S.api.update(`lectures/${l.id}`, { ...data, updatedAt: NOW }); audit("lecture_edit", l.id, data.title); }
      else {
        const id = await S.api.add("lectures", { ...data, createdBy: S.user.uid, createdAt: NOW });
        audit("lecture_create", id, data.title);
        if (f.announce.checked) {
          const sName = (SUBJ.find((s) => s.id === data.subject) || {}).name || "";
          await publish({ title: `${sName}: ${data.title}`, body: `انضافت محاضرة جديدة (${KINDS[data.kind]}${data.number ? ` · رقم ${data.number}` : ""}) — تلكاها بتبويب «المحاضرات».`, category: "lectures", target: data.target, links: links.map((x) => x.url), pinned: false, requireAck: false });
        }
      }
      cache = {}; closeSheet(); toast("تم الحفظ"); subj = data.subject; renderLectures($("#view"));
    } catch (err) { console.error(err); toast("تعذر الحفظ", "err"); }
  };
  confirmClick($("#ldel", b), async () => { await S.api.del(`lectures/${l.id}`); audit("lecture_delete", l.id, l.title); cache = {}; closeSheet(); renderLectures($("#view")); });
}

/* ---------- استيراد جماعي من Excel / CSV ---------- */
function openImport() {
  const b = openSheet(`<div class="form"><h2>استيراد محاضرات</h2>
    <p class="muted small">ملف بيه أعمدة: العنوان (مطلوب)، والرقم، والمحاضِر، والتاريخ (YYYY-MM-DD)، والنوع (نظري/عملي)، والرابط. كلها لنفس المادة.</p>
    <label class="field"><span>المادة</span><select id="isub">${SUBJ.map((s) => `<option value="${esc(s.id)}" ${s.id === subj ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label>
    <label class="btn file-btn block">اختر الملف<input type="file" id="ifile" accept=".csv,.xlsx,.xls,text/csv" hidden></label>
    <div id="iprev"></div></div>`);
  $("#ifile", b).onchange = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    let t; try { t = await readTable(file); } catch { return toast("تعذر قراءة الملف", "err"); }
    if (t.length < 2) return toast("الملف فارغ", "err");
    const h = t[0], rows = t.slice(1);
    const c = { title: guessCol(h, ["العنوان", "عنوان", "الموضوع", "title", "topic"]), number: guessCol(h, ["الرقم", "رقم", "no", "number", "#"]), lecturer: guessCol(h, ["المحاضر", "الاستاذ", "الدكتور", "lecturer", "dr"]), date: guessCol(h, ["التاريخ", "date"]), kind: guessCol(h, ["النوع", "type", "kind"]), link: guessCol(h, ["الرابط", "رابط", "link", "url"]) };
    if (c.title < 0) return toast("ما لكيت عمود العنوان", "err");
    const recs = rows.map((r) => {
      const g = (k) => (c[k] >= 0 ? String(r[c[k]] || "").trim() : "");
      const d = g("date"), url = g("link"), k = g("kind");
      return { title: g("title"), number: parseInt(g("number"), 10) || null, lecturer: g("lecturer"),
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
        audit("lecture_import", subject, `${recs.length} محاضرة`); cache = {}; subj = subject; closeSheet(); toast(`انستوردت ${recs.length}`); renderLectures($("#view"));
      } catch (err) { console.error(err); toast("تعذر الاستيراد", "err"); btn.disabled = false; }
    };
  };
}
