// كتابة / تعديل تبليغ، مسودات، قوالب، جدولة
import { GROUPS, TARGETS, CATEGORIES, NOW, ts } from "./data.js";
import { S, isStaff, audit } from "./state.js";
import { $, $$, esc, toast, openSheet, closeSheet, targetLabel, toLocalInput } from "./ui.js";

// mode: new | edit (ann) | draft (draft doc) | template (template doc → new)
export function openCompose({ ann = null, draft = null } = {}) {
  const src = ann || draft || {};
  const editing = !!ann, fromDraft = draft && !draft.isTemplate;
  const targets = isStaff() ? TARGETS : [S.profile.leaderOf];
  const title = editing ? "تعديل التبليغ" : fromDraft ? "مسودة" : "تبليغ جديد";
  const body = openSheet(`<form id="cmp" class="form">
    <h2>${title}</h2>
    ${!editing && isStaff() ? `<button type="button" class="btn sm ghost tpl-btn" id="tpls">من قالب…</button>` : ""}
    <label class="field"><span>العنوان</span><input name="title" required maxlength="120" value="${esc(src.title || "")}"></label>
    <label class="field"><span>النص</span><textarea name="body" required rows="6" maxlength="4000">${esc(src.body || "")}</textarea></label>
    <div class="field"><span>التصنيف</span><div class="chips">${Object.entries(CATEGORIES).map(([k, v]) => `<button type="button" class="chip ${k} ${(src.category || "general") === k ? "on" : ""}" data-c="${k}">${v}</button>`).join("")}</div></div>
    <label class="field"><span>موجّه إلى</span><select name="target" ${editing ? "disabled" : ""}>${targets.map((t) => `<option value="${t}" ${src.target === t ? "selected" : ""}>${targetLabel(t)}</option>`).join("")}</select></label>
    <label class="field"><span>روابط مرفقة <em>(رابط بكل سطر، يبدأ بـ https)</em></span><textarea name="links" rows="2" dir="ltr" placeholder="https://drive.google.com/...">${esc((src.links || []).join("\n"))}</textarea></label>
    <div class="two">
      <label class="field"><span>ينتهي بتاريخ <em>(اختياري)</em></span><input type="date" name="exp" value="${toLocalInput(src.expiresAt)}"></label>
      <div class="stack-sw">
        <label class="switch"><input type="checkbox" name="pinned" ${src.pinned ? "checked" : ""}><i></i><span>تثبيت بالأعلى</span></label>
        <label class="switch"><input type="checkbox" name="ack" ${src.requireAck ? "checked" : ""}><i></i><span>يتطلب «تأكدت»</span></label>
        ${isStaff() ? `<label class="switch"><input type="checkbox" name="pub" ${src.public ? "checked" : ""}><i></i><span>يظهر بالصفحة العامة</span></label>` : ""}
      </div>
    </div>
    ${!editing && isStaff() ? `
      <label class="switch"><input type="checkbox" name="tg" checked><i></i><span>إرسال للتلگرام (إذا مربوط)</span></label>
      <details class="more" ${fromDraft && draft.publishAt ? "open" : ""}><summary>جدولة / حفظ</summary>
        <label class="field"><span>نشر بموعد <em>(يحتاج الإعدادات المتقدمة)</em></span><input type="datetime-local" name="at" value="${toLocalInput(fromDraft ? draft.publishAt : null, true)}"></label>
        <div class="row-actions">
          <button type="button" class="btn" id="save-draft">${fromDraft ? "حفظ المسودة" : "حفظ كمسودة"}</button>
          <button type="button" class="btn" id="save-tpl">حفظ كقالب</button>
        </div>
      </details>` : ""}
    <input type="hidden" name="category" value="${src.category || "general"}">
    <button class="btn primary block" type="submit">${editing ? "حفظ التعديل" : "نشر الآن"}</button>
  </form>`);
  const f = $("#cmp", body);
  $$("[data-c]", f).forEach((b) => (b.onclick = () => { $$("[data-c]", f).forEach((x) => x.classList.toggle("on", x === b)); f.category.value = b.dataset.c; }));

  const read = () => {
    const title = f.title.value.trim(), text = f.body.value.trim();
    if (!title || !text) { toast("العنوان والنص مطلوبين", "err"); return null; }
    const links = f.links.value.split("\n").map((s) => s.trim()).filter(Boolean);
    if (links.some((l) => !/^https:\/\/\S+$/.test(l))) { toast("كل رابط لازم يبدأ بـ https://", "err"); return null; }
    return {
      title, body: text, category: f.category.value, target: f.target.value, pinned: f.pinned.checked, requireAck: f.ack.checked, public: !!(f.pub && f.pub.checked),
      links: links.slice(0, 10), expiresAt: f.exp.value ? new Date(f.exp.value + "T23:59:59").getTime() : null
    };
  };

  const tp = $("#tpls", f); if (tp) tp.onclick = () => pickTemplate();
  const saveDraft = async (isTemplate) => {
    const d = read(); if (!d) return;
    const publishAt = !isTemplate && f.at && f.at.value ? new Date(f.at.value).getTime() : null;
    if (publishAt && publishAt < Date.now()) return toast("موعد النشر لازم يكون بالمستقبل", "err");
    const data = { ...d, expiresAt: ts(d.expiresAt), publishAt: ts(publishAt), isTemplate, createdBy: S.user.uid, authorName: S.profile.name, createdAt: NOW };
    try {
      if (fromDraft && !isTemplate) await S.api.set(`drafts/${draft.id}`, data);
      else await S.api.add("drafts", data);
      closeSheet(); toast(isTemplate ? "انحفظ القالب" : publishAt ? "انجدول التبليغ" : "انحفظت المسودة");
    } catch (e) { console.error(e); toast("تعذر الحفظ", "err"); }
  };
  const sd = $("#save-draft", f); if (sd) sd.onclick = () => saveDraft(false);
  const st = $("#save-tpl", f); if (st) st.onclick = () => saveDraft(true);

  f.onsubmit = async (e) => {
    e.preventDefault();
    const d = read(); if (!d) return;
    const btn = f.querySelector("[type=submit]"); btn.disabled = true;
    try {
      if (editing) {
        const { target, ...patch } = d;
        await S.api.update(`announcements/${ann.id}`, { ...patch, expiresAt: ts(patch.expiresAt), updatedAt: NOW });
        audit("ann_edit", ann.id, d.title); toast("تم الحفظ");
      } else {
        await publish(d, fromDraft ? draft.id : null, f.tg && f.tg.checked);
      }
      closeSheet();
    } catch (err) { console.error(err); toast("تعذر النشر — تأكد من صلاحياتك", "err"); btn.disabled = false; }
  };
}

export async function publish(d, draftId = null, mirror = true) {
  const data = { title: d.title, body: d.body, category: d.category, target: d.target, pinned: !!d.pinned, requireAck: !!d.requireAck, public: !!d.public && isStaff(),
    links: d.links || [], expiresAt: ts(d.expiresAt), createdBy: S.user.uid, authorName: S.profile.name, createdAt: NOW };
  const id = await S.api.add("announcements", data);
  if (draftId) await S.api.del(`drafts/${draftId}`).catch(() => {});
  audit("ann_create", id, `${d.title} → ${d.target}`);
  toast("تم النشر");
  if (mirror && isStaff()) mirrorToTelegram({ ...d, id });
  return id;
}

async function pickTemplate() {
  const list = await S.api.query("drafts", { where: [["isTemplate", "==", true]] }).catch(() => []);
  if (!list.length) return toast("ماكو قوالب بعد — احفظ تبليغ كقالب");
  const b = openSheet(`<div class="form"><h2>اختر قالب</h2><div class="pick">${list.map((t) => `<button class="pick-row" data-t="${esc(t.id)}"><strong>${esc(t.title)}</strong><small>${esc(t.body.slice(0, 80))}</small></button>`).join("")}</div></div>`);
  $$("[data-t]", b).forEach((x) => (x.onclick = () => openCompose({ draft: list.find((t) => t.id === x.dataset.t) })));
}

export async function mirrorToTelegram(a, loud = false) {
  try {
    const cfg = (await S.api.get("config/private")) || {};
    const tok = (cfg.tgToken || "").trim(), chat = (cfg.tgChat || "").trim(), url = cfg.webhookUrl;
    if (!(tok && chat) && !url) { if (loud) toast("التلگرام مو مربوط — اضبطه من الإدارة ← الإعدادات", "err"); return false; }
    if (S.api.demo) { if (loud) toast("(تجريبي) انرسل للتلگرام"); return true; }
    const site = location.origin + location.pathname;
    if (tok && chat) {
      // إرسال مباشر لقناة التلگرام عن طريق البوت (بدون سيرفر)
      const h = (t) => String(t || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const icon = { urgent: "🔴", exams: "📝", lectures: "📚", general: "📢" }[a.category] || "📢";
      const links = (a.links || []).filter((x) => /^https:\/\//.test(x)).map((x) => `🔗 ${h(x)}`).join("\n");
      const text = `${icon} <b>${h(a.title)}</b>\n<i>${h(CATEGORIES[a.category] || "")} · ${h(targetLabel(a.target))}</i>\n\n${h(a.body)}${links ? "\n\n" + links : ""}${a.requireAck ? "\n\n✋ <b>هذا التبليغ يحتاج تأكيد اطّلاع بالمنصة</b>" : ""}\n\n🌐 ${h(site)}`;
      const body = new URLSearchParams({ chat_id: chat, text: text.slice(0, 4000), parse_mode: "HTML", disable_web_page_preview: "true" });
      const r = await fetch(`https://api.telegram.org/bot${encodeURIComponent(tok).replace(/%3A/g, ":")}/sendMessage`, { method: "POST", body });
      const j = await r.json().catch(() => ({}));
      if (!j.ok) throw new Error(j.description || "telegram");
    } else {
      await fetch(url, {
        method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ id: a.id || "", title: a.title, body: a.body, category: CATEGORIES[a.category], categoryKey: a.category, target: targetLabel(a.target), targetCode: a.target, requireAck: !!a.requireAck, links: a.links || [], author: a.authorName || S.profile.name, url: site })
      });
    }
    if (loud) toast("انرسل للتلگرام ✓");
    return true;
  } catch (e) { console.warn(e); if (loud) toast("فشل الإرسال: " + (e.message || "").slice(0, 80), "err"); return false; }
}
