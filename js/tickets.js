// تبويب «الطلبات»: سؤال، اعتراض درجة، شكوى، اقتراح
import { TICKET_TYPES, TICKET_STATUS, NOW } from "./data.js";
import { S, isStaff, audit, vcached, vcDrop } from "./state.js";
import { $, $$, esc, toast, openSheet, closeSheet, ago, fmtDateTime, linkify, icon } from "./ui.js";

let filter = "open";
export async function renderTickets(v) {
  v.innerHTML = `<section class="tickets">
    <div class="sec-head"><h2>${isStaff() ? "طلبات الطلبة" : "طلباتي"}</h2><button class="btn sm primary-soft" id="new-t">${icon.plus.replace(/24/g, "16")} طلب جديد</button></div>
    ${isStaff() ? `<div class="seg small">${Object.entries({ open: "جديد", progress: "قيد المتابعة", closed: "منتهي", all: "الكل" }).map(([k, t]) => `<button class="seg-b ${filter === k ? "on" : ""}" data-tf="${k}">${t}</button>`).join("")}</div>` : ""}
    <div id="tlist"><div class="skel"></div></div></section>`;
  $("#new-t").onclick = openNew;
  $$("[data-tf]").forEach((b) => (b.onclick = () => { filter = b.dataset.tf; $$("[data-tf]").forEach((x) => x.classList.toggle("on", x === b)); load(); }));
  load();
}
async function load() {
  try { localStorage.setItem("mucom50.newReplies", "0"); } catch {}
  const el = $("#tlist"); if (!el) return;
  try {
    let list = isStaff()
      ? await S.api.query("tickets", { orderBy: [["createdAt", "desc"]], limit: 150 })
      : (await vcached("tk." + S.user.uid, 0, 3 * 6e4, () => S.api.query("tickets", { where: [["uid", "==", S.user.uid]] }))).slice();
    list.sort((a, b) => b.createdAt - a.createdAt);
    if (isStaff() && filter !== "all") list = list.filter((t) => t.status === filter);
    if (!list.length) { el.innerHTML = `<div class="empty"><p>${isStaff() ? "ماكو طلبات هنا" : "ما قدّمت أي طلب بعد. إذا عندك سؤال أو اعتراض أو شكوى، قدّمها من هنا وتوصلك الإجابة بنفس المكان."}</p></div>`; return; }
    el.innerHTML = list.map((t) => `<article class="tk ${t.status}" data-t="${esc(t.id)}">
      <div class="card-meta"><span class="tag general">${TICKET_TYPES[t.type] || "طلب"}</span><span class="st ${t.status}">${TICKET_STATUS[t.status]}</span>
        ${isStaff() ? `<span class="tgt">${t.anonymous ? "مجهول" : esc(t.name)} · ${esc(t.subgroup)}</span>` : ""}<time>${ago(t.createdAt)}</time></div>
      <h3>${esc(t.subject)}</h3>${t.reply && !isStaff() ? `<p class="has-reply">${icon.check} وصل رد</p>` : ""}</article>`).join("");
    $$("[data-t]", el).forEach((c) => (c.onclick = () => openTicket(list.find((t) => t.id === c.dataset.t))));
  } catch (e) { console.error(e); el.innerHTML = `<p class="muted small pad">تعذر تحميل الطلبات</p>`; }
}
export function openNew(pre = {}) {
  const b = openSheet(`<form id="tf" class="form"><h2>طلب جديد</h2>
    <div class="field"><span>النوع</span><div class="chips">${Object.entries(TICKET_TYPES).map(([k, t], i) => `<button type="button" class="chip ${i === 0 ? "on" : ""}" data-k="${k}">${t}</button>`).join("")}</div></div>
    <label class="field"><span>الموضوع</span><input name="subject" required maxlength="120" placeholder="مثلاً: اعتراض على درجة Microbiology العملي"></label>
    <label class="field"><span>التفاصيل</span><textarea name="body" rows="5" required maxlength="2000"></textarea></label>
    <label class="switch"><input type="checkbox" name="anon"><i></i><span>إخفاء اسمي عن الكادر <small class="muted">(يطلعلهم «مجهول»، بس الطلب يبقى مربوط بحسابك حتى يوصلك الرد)</small></span></label>
    <p class="muted small">مع الإخفاء ما يظهر اسمك ولا كودك بالواجهة، ويظهر بس كروبك. الطلب يبقى مربوط بحسابك حتى يوصلك الرد، فالإخفاء مو سرية مطلقة.</p>
    <input type="hidden" name="type" value="question">
    <button class="btn primary block" type="submit">إرسال</button></form>`);
  const f = $("#tf", b);
  $$("[data-k]", f).forEach((x) => (x.onclick = () => { $$("[data-k]", f).forEach((y) => y.classList.toggle("on", y === x)); f.type.value = x.dataset.k; }));
  if (pre.type) { const k = $(`[data-k="${pre.type}"]`, f); if (k) k.click(); }
  if (pre.subject) f.subject.value = pre.subject;
  f.onsubmit = async (e) => {
    e.preventDefault();
    const subject = f.subject.value.trim(), body = f.body.value.trim();
    if (!subject || !body) return toast("الموضوع والتفاصيل مطلوبة", "err");
    const anon = f.anon.checked, p = S.profile;
    try {
      await S.api.add("tickets", { uid: S.user.uid, name: anon ? "" : p.officialName || p.name, code: anon ? "" : p.code || "", subgroup: p.subgroup, type: f.type.value, subject, body, anonymous: anon, status: "open", reply: "", createdAt: NOW });
      vcDrop("tk." + S.user.uid); closeSheet(); toast("انرسل الطلب"); if ($("#tlist")) load();
    } catch (err) { console.error(err); toast("تعذر الإرسال", "err"); }
  };
}
function openTicket(t) {
  const b = openSheet(`<article class="detail">
    <div class="card-meta"><span class="tag general">${TICKET_TYPES[t.type] || "طلب"}</span><span class="st ${t.status}">${TICKET_STATUS[t.status]}</span></div>
    <h2>${esc(t.subject)}</h2>
    <p class="byline">${isStaff() ? `${t.anonymous ? "مجهول" : esc(t.name) + (t.code ? " · " + esc(t.code) : "")} · ${esc(t.subgroup)} · ` : ""}${fmtDateTime(t.createdAt)}</p>
    <div class="body">${linkify(t.body)}</div>
    ${t.reply ? `<div class="reply"><strong>رد الممثلية</strong><div>${linkify(t.reply)}</div>${t.repliedAt ? `<small>${fmtDateTime(t.repliedAt)}</small>` : ""}</div>` : ""}
    ${isStaff() ? `<form id="rf" class="form mt">
      <label class="field"><span>${t.reply ? "تعديل الرد" : "الرد"}</span><textarea name="reply" rows="4" maxlength="2000">${esc(t.reply || "")}</textarea></label>
      <div class="seg">${Object.entries(TICKET_STATUS).map(([k, s]) => `<button type="button" class="seg-b ${t.status === k ? "on" : ""}" data-s="${k}">${s}</button>`).join("")}</div>
      <input type="hidden" name="status" value="${t.status}">
      <button class="btn primary block" type="submit">حفظ</button></form>` : ""}
  </article>`);
  const f = $("#rf", b); if (!f) return;
  $$("[data-s]", f).forEach((x) => (x.onclick = () => { $$("[data-s]", f).forEach((y) => y.classList.toggle("on", y === x)); f.status.value = x.dataset.s; }));
  f.onsubmit = async (e) => {
    e.preventDefault();
    const reply = f.reply.value.trim();
    const patch = { status: f.status.value, reply, updatedAt: NOW };
    if (reply !== (t.reply || "")) Object.assign(patch, { repliedAt: NOW, repliedBy: S.user.uid });
    try { await S.api.update(`tickets/${t.id}`, patch); audit("ticket_update", t.id, `${t.subject} → ${patch.status}`); closeSheet(); toast("تم الحفظ"); load(); }
    catch (err) { console.error(err); toast("تعذر الحفظ", "err"); }
  };
}
