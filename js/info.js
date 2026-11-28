// تبويب «مساحتي»: المواعيد القادمة + معلومات تخصّك + الاستبيانات
import { GROUPS, TARGETS, EVENT_TYPES, NOW, ts } from "./data.js";
import { S, isStaff, targetsMe, audienceOf, audit, getUsers } from "./state.js";
import { $, $$, esc, toast, openSheet, closeSheet, confirmClick, fmtDay, fmtDateTime, fmtDate, targetLabel, toLocalInput, icon, downloadCSV, today } from "./ui.js";

const DAY = 864e5;
export async function renderInfo(v) {
  v.innerHTML = `<section class="info">
    <div class="sec-head"><h2>المواعيد القادمة</h2>${isStaff() ? `<button class="btn sm" id="add-ev">${icon.plus.replace(/24/g, "16")} موعد</button>` : ""}</div>
    <div id="events"><div class="skel sm"></div></div>
    <div class="sec-head"><h2>معلومات تخصّك</h2></div>
    <p class="sec-hint">قاعتك، مجموعتك، درجاتك… كل واحد يشوف معلوماته بس.</p>
    <div id="cards"><div class="skel"></div></div>
    <div class="sec-head"><h2>الاستبيانات</h2>${isStaff() ? `<button class="btn sm" id="add-poll">${icon.plus.replace(/24/g, "16")} استبيان</button>` : ""}</div>
    <div id="polls"><div class="skel sm"></div></div>
  </section>`;
  const ae = $("#add-ev"); if (ae) ae.onclick = () => openEvent();
  const ap = $("#add-poll"); if (ap) ap.onclick = () => openPollEditor();
  loadEvents(); loadCards(); loadPolls();
}

/* ---------- المواعيد ---------- */
async function loadEvents() {
  const el = $("#events"); if (!el) return;
  try {
    const list = (await S.api.query("events", { where: [["date", ">=", { __ts: Date.now() - DAY }]], orderBy: [["date", "asc"]], limit: 30 }))
      .filter((e) => isStaff() || targetsMe(e.target));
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
  } catch (e) { console.error(e); el.innerHTML = `<p class="muted small pad">تعذر تحميل المواعيد</p>`; }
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
    const sets = (await S.api.query("personalInfo", { where: [["active", "==", true]] })).sort((a, b) => b.createdAt - a.createdAt);
    if (!sets.length) { el.innerHTML = `<p class="muted small pad">ماكو شي منشور إلك حالياً.</p>`; return; }
    if (!code) { el.innerHTML = `<div class="note-card">معلوماتك الشخصية (القاعة، السمنار، الدوام…) تطلع بعد ما ياخذ حسابك الكود من الممثلية.</div>`; return; }
    const rows = await Promise.all(sets.map((s) => S.api.get(`personalInfo/${s.id}/rows/${code}`).catch(() => null)));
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
async function loadPolls() {
  const el = $("#polls"); if (!el) return;
  try {
    const list = (await S.api.query("polls", { orderBy: [["createdAt", "desc"]], limit: 10 })).filter((p) => isStaff() || targetsMe(p.target));
    if (!list.length) { el.innerHTML = `<p class="muted small pad">ماكو استبيانات.</p>`; return; }
    const mine = await Promise.all(list.map((p) => S.api.get(`polls/${p.id}/votes/${S.user.uid}`).catch(() => null)));
    el.innerHTML = list.map((p, i) => pollCard(p, mine[i])).join("");
    list.forEach((p, i) => bindPoll(p, mine[i]));
  } catch (e) { console.error(e); el.innerHTML = `<p class="muted small pad">تعذر تحميل الاستبيانات</p>`; }
}
const isOpen = (p) => !p.closesAt || p.closesAt > Date.now();
function pollCard(p, vote) {
  const open = isOpen(p), canVote = open && !vote && S.profile.status !== "rejected";
  return `<article class="poll" id="poll-${esc(p.id)}">
    <header><h3>${esc(p.question)}</h3><small>${open ? (p.closesAt ? "يسد " + fmtDateTime(p.closesAt) : "مفتوح") : "مسدود"}${p.target !== "all" ? " · " + esc(targetLabel(p.target)) : ""}</small></header>
    <div class="opts">${p.options.map((o, i) => `<button class="opt ${vote && vote.choice === i ? "mine" : ""}" data-o="${i}" ${canVote ? "" : "disabled"}><span>${esc(o)}</span><i class="pbar"></i><b class="pct"></b></button>`).join("")}</div>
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
      toast("تم التصويت"); loadPolls();
    } catch (e) { console.error(e); toast("تعذر التصويت", "err"); }
  }));
  const m = $("[data-manage]", card); if (m) m.onclick = () => openPollAdmin(p);
}
async function fillResults(p, card) {
  try {
    const counts = await Promise.all(p.options.map((_, i) => S.api.count(`polls/${p.id}/votes`, { where: [["choice", "==", i]] })));
    const total = counts.reduce((a, b) => a + b, 0);
    $$("[data-o]", card).forEach((b, i) => {
      const pc = total ? Math.round((counts[i] / total) * 100) : 0;
      b.querySelector(".pbar").style.width = pc + "%"; b.querySelector(".pct").textContent = pc + "%"; b.classList.add("shown");
    });
    const res = $(".res", card); res.textContent = `${res.textContent ? res.textContent + " · " : ""}${total} صوت`;
  } catch (e) { console.warn(e); }
}
function openPollEditor() {
  const b = openSheet(`<form id="pf" class="form"><h2>استبيان جديد</h2>
    <label class="field"><span>السؤال</span><input name="q" required maxlength="160"></label>
    <label class="field"><span>الخيارات <em>(خيار بكل سطر، 2–8)</em></span><textarea name="opts" rows="4" required></textarea></label>
    <div class="two">
      <label class="field"><span>موجّه إلى</span><select name="target">${TARGETS.map((t) => `<option value="${t}">${targetLabel(t)}</option>`).join("")}</select></label>
      <label class="field"><span>يسد بتاريخ</span><input type="datetime-local" name="closes" value="${toLocalInput(Date.now() + 3 * DAY, true)}"></label>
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
