// كتابة / تعديل تبليغ، مسودات، قوالب، جدولة
import { GROUPS, TARGETS, CATEGORIES, NOW, ts } from "./data.js";
import { S, isStaff, audit } from "./state.js";
import { $, $$, esc, toast, openSheet, closeSheet, targetLabel, toLocalInput, parseLink, isInternal } from "./ui.js";
import { getSubjects, getLecturesOf } from "./state.js";

// mode: new | edit (ann) | draft (draft doc) | template (template doc → new)
export async function openCompose({ ann = null, draft = null } = {}) {
  const src = ann || draft || {};
  const editing = !!ann, fromDraft = draft && !draft.isTemplate;
  const targets = isStaff() ? [...TARGETS, "D"] : [S.profile.leaderOf]; // D = 🧪 تجربة: ما ينتمي إلها أي طالب، وتروح لقناة التجربة
  const title = editing ? "تعديل التبليغ" : fromDraft ? "مسودة" : "تبليغ جديد";
  const body = openSheet(`<form id="cmp" class="form">
    <h2>${title}</h2>
    ${!editing && isStaff() ? `<button type="button" class="btn sm ghost tpl-btn" id="tpls">من قالب…</button>` : ""}
    <label class="field"><span>العنوان</span><input name="title" required maxlength="120" value="${esc(src.title || "")}"></label>
    <label class="field"><span>النص</span><textarea name="body" required rows="6" maxlength="4000">${esc(src.body || "")}</textarea></label>
    ${isStaff() ? `<button type="button" class="btn sm ghost" id="polish">✨ رتّب النص بالمساعد الذكي</button>` : ""}
    ${isStaff() ? `<div class="field"><span>🖼️ صور <em>(اختياري — لحد 10 صور: بوستر، جدول، إعلان… الأولى تطلع غلاف بالقائمة)</em></span>
      <div id="imgbox" class="imgbox gal-ed"></div>
      <div class="row-actions tight"><label class="btn sm primary-soft file-btn" id="imgadd">🖼️ إضافة صور<input type="file" id="imgf" accept="image/*" multiple hidden></label><span class="muted small" id="imgn"></span></div></div>` : ""}
    <div class="field"><span>التصنيف</span><div class="chips">${Object.entries(CATEGORIES).map(([k, v]) => `<button type="button" class="chip ${k} ${(src.category || "general") === k ? "on" : ""}" data-c="${k}">${v}</button>`).join("")}</div></div>
    <label class="field"><span>موجّه إلى</span><select name="target" ${editing ? "disabled" : ""}>${targets.map((t) => `<option value="${t}" ${src.target === t ? "selected" : ""}>${targetLabel(t)}</option>`).join("")}</select></label>
    <div class="field"><span>📎 مرفقات <em>(ملف PDF/صورة، استمارة، فيديو… تطلع كأزرار منفصلة تحت النص)</em></span>
      <div id="lrows" class="lrows"></div>
      <div class="row-actions tight"><button type="button" class="btn sm primary-soft" id="add-link">🔗 إرفاق رابط</button>
      ${isStaff() ? `<label class="btn sm primary-soft file-btn">📎 إرفاق ملف<input type="file" id="attf" hidden></label>` : ""}
      <button type="button" class="btn sm ghost" id="add-lec-btn">📚 زر يودي للمحاضرات</button></div>
      <div id="lecpick"></div></div>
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
  // الصورة: null = بدون تغيير، "" = انشالت، "data:..." = جديدة
  // الصور: قائمة {k: مفتاح موجود} أو {d: صورة جديدة}. imgChanged = لازم نعيد كتابة المفاتيح
  const IM = await import("./annimg.js");
  const MAXI = 10;
  let imgs = editing ? IM.imgKeys(ann).map((k) => ({ k })) : [], imgChanged = false;
  const imgf = $("#imgf", f);
  const drawImgs = () => {
    const box = $("#imgbox", f); if (!box) return;
    box.innerHTML = imgs.map((it, i) => `<div class="gthumb" data-i="${i}">${it.d ? `<img src="${it.d}" alt="">` : `<div class="ann-img" data-aimg="${esc(it.k)}"><div class="skel"></div></div>`}
      ${i === 0 ? `<b class="gcover">غلاف</b>` : ""}<button type="button" class="gx" data-x="${i}" aria-label="شيل">✕</button>
      ${i ? `<button type="button" class="gup" data-up="${i}" aria-label="قدّم">⇧</button>` : ""}</div>`).join("") + (imgs.length ? "" : "");
    $("#imgn", f).textContent = imgs.length ? `${imgs.length} / ${MAXI}` : "";
    $("#imgadd", f).hidden = imgs.length >= MAXI;
    IM.hydrateImgs(box);
    $$("[data-x]", box).forEach((b) => (b.onclick = () => { imgs.splice(+b.dataset.x, 1); imgChanged = true; drawImgs(); }));
    $$("[data-up]", box).forEach((b) => (b.onclick = () => { const i = +b.dataset.up; [imgs[i - 1], imgs[i]] = [imgs[i], imgs[i - 1]]; imgChanged = true; drawImgs(); }));
  };
  if (imgf) {
    drawImgs();
    imgf.onchange = async () => {
      const files = [...imgf.files].slice(0, MAXI - imgs.length); imgf.value = ""; if (!files.length) return;
      if (imgf.files && imgf.files.length > files.length) toast(`الحد ${MAXI} صور — أخذت أول ${files.length}`);
      $("#imgn", f).textContent = "جاري الضغط…";
      for (const file of files) {
        try { imgs.push({ d: await IM.compressImage(file, 600 * 1024) }); imgChanged = true; }
        catch (e) { toast(e.message || "تعذر", "err"); }
      }
      drawImgs();
    };
  }
  // تكتب الصور بمفاتيح مرتبة وتمسح الزايد. ترجع العدد
  const saveImgs = async (id, oldN) => {
    const out = [];
    for (const it of imgs) out.push(it.d || ((await S.api.get(`annimg/${it.k}`).catch(() => null)) || {}).d || "");
    const ok = out.filter(Boolean);
    for (let k = 0; k < ok.length; k++) { await S.api.set(`annimg/${IM.imgKey(id, k)}`, { d: ok[k], at: NOW }); IM.setImgCache(IM.imgKey(id, k), ok[k]); }
    for (let k = ok.length; k < oldN; k++) await S.api.del(`annimg/${IM.imgKey(id, k)}`).catch(() => {});
    return ok.length;
  };
  $$("[data-c]", f).forEach((b) => (b.onclick = () => {
    $$("[data-c]", f).forEach((x) => x.classList.toggle("on", x === b)); f.category.value = b.dataset.c;
    // الغياب والنتائج: بيها أسماء/درجات → ما تطلع بالصفحة العامة. الإنذار يحتاج «تأكدت» حتى نعرف منو شافه
    if (b.dataset.c === "absence" || b.dataset.c === "results") {
      if (f.pub && f.pub.checked) { f.pub.checked = false; toast("انطفى «يظهر بالصفحة العامة» — بيه بيانات طلبة"); }
      if (b.dataset.c === "absence" && f.ack) f.ack.checked = true;
    }
  }));

  const read = () => {
    const title = f.title.value.trim(), text = f.body.value.trim();
    if (!title || !text) { toast("العنوان والنص مطلوبين", "err"); return null; }
    const links = [];
    for (const r of $$(".lrow", f)) {
      const raw = $(".lr-u", r).value.trim(); if (!raw) continue;
      const url = normUrl(raw);
      if (!parseLink(url)) { toast("الرابط مو صحيح: " + raw.slice(0, 40), "err"); $(".lr-u", r).focus(); return null; }
      const label = ($(".lr-t", r).value.trim() || autoLabel(url)).replace(/\|/g, "/");
      links.push(`${label} | ${url}`);
    }
    return {
      title, body: text, category: f.category.value, target: f.target.value, pinned: f.pinned.checked, requireAck: f.ack.checked, public: !!(f.pub && f.pub.checked),
      links: links.slice(0, 10), expiresAt: f.exp.value ? new Date(f.exp.value + "T23:59:59").getTime() : null
    };
  };

  const tp = $("#tpls", f); if (tp) tp.onclick = () => pickTemplate();
  const po = $("#polish", f); if (po) po.onclick = async () => {
    if (!f.body.value.trim()) return toast("اكتب النص أول، حتى لو مختصر", "err");
    po.disabled = true; const old = po.textContent; po.textContent = "جاري الترتيب…";
    try {
      const { polishAnnouncement, aiReady } = await import("./ai.js");
      if (!(await aiReady())) throw new Error("فعّل المساعد الذكي من الإعدادات أول");
      const prevT = f.title.value, prevB = f.body.value;
      const r = await polishAnnouncement(prevT, prevB);
      f.title.value = r.title; f.body.value = r.body;
      po.textContent = "↩︎ رجّع النص الأصلي"; po.disabled = false;
      po.onclick = () => { f.title.value = prevT; f.body.value = prevB; po.textContent = old; po.onclick = null; po.remove(); };
      toast("راجع النص قبل النشر ✓");
    } catch (e) { toast(e.message || "تعذر", "err"); po.textContent = old; po.disabled = false; }
  };
  const lrows = $("#lrows", f);
  const addRow = (label = "", url = "") => {
    if ($$(".lrow", f).length >= 10) return toast("أقصى شي 10 روابط", "err");
    const r = document.createElement("div"); r.className = "lrow";
    r.innerHTML = `<input class="lr-u" type="text" inputmode="url" autocapitalize="off" spellcheck="false" dir="ltr" placeholder="الصق الرابط هنا https://…" value="${esc(url)}">
      <input class="lr-t" maxlength="60" placeholder="نص الزر (اختياري)" value="${esc(label)}">
      <button type="button" class="btn sm ghost danger-t lr-x" aria-label="حذف">✕</button>`;
    const u = $(".lr-u", r), t = $(".lr-t", r);
    const hint = () => { t.placeholder = u.value.trim() ? `تلقائياً: ${autoLabel(normUrl(u.value.trim()))}` : "نص الزر (اختياري)"; };
    u.oninput = hint; hint();
    $(".lr-x", r).onclick = () => r.remove();
    lrows.appendChild(r); return r;
  };
  (src.links || []).forEach((l) => { const p = parseLink(l); if (p) addRow(p.label, p.url); });
  $("#add-link", f).onclick = () => { const r = addRow(); if (r) $(".lr-u", r).focus(); };
  // إرفاق ملف: ينرفع على Drive حساب الرفع، وينضاف كزر «📄 اسم الملف»
  const attf = $("#attf", f);
  if (attf) attf.onchange = async () => {
    const file = attf.files[0]; attf.value = ""; if (!file) return;
    if (file.size > 50 * 1024 * 1024) return toast("الملف أكبر من 50MB", "err");
    const U = await import("./upload.js");
    if (!U.driveReady()) {
      if (!confirm("لازم تربط حساب الرفع (Google Drive) أول — مرة كل ساعة.\nراح نحفظ التبليغ اللي كاتبه ونرجعلك عليه.\nتربطه هسة؟")) return;
      const keep = { title: f.title.value, body: f.body.value, category: f.category.value, target: f.target.value, pinned: f.pinned.checked, requireAck: f.ack.checked,
        links: $$(".lrow", f).map((r) => { const u = $(".lr-u", r).value.trim(); return u ? `${$(".lr-t", r).value.trim().replace(/\|/g, "/")} | ${normUrl(u)}` : ""; }).filter(Boolean) };
      try { sessionStorage.setItem("mucom50.cmpsave", JSON.stringify(keep)); } catch {}
      return U.connectDrive({ cmp: 1 });
    }
    const r = addRow("", ""); if (!r) return;
    const u = $(".lr-u", r), t = $(".lr-t", r); u.value = `جاري الرفع… 0%`; u.disabled = true;
    const sub = f.querySelector('button[type=submit]'); sub.disabled = true;
    try {
      const nl = await U.uploadFileTo(file, "التبليغات", new Date().toISOString().slice(0, 7), (p) => { u.value = `جاري الرفع… ${Math.round(p * 100)}%`; });
      u.value = nl.url; u.disabled = false;
      if (!t.value) t.value = "📄 " + file.name.replace(/\.[^.]+$/, "").replace(/[_]+/g, " ").slice(0, 50);
      toast("انرفع الملف ✓");
    } catch (e) { console.error(e); r.remove(); toast(e.message === "auth" ? "انتهى ربط حساب الرفع — اربطه من جديد" : String(e.message || "").startsWith("wrongacct") ? "الحساب مو حساب الرفع المحدد بالإعدادات" : "فشل الرفع: " + (e.message || ""), "err"); }
    finally { sub.disabled = false; }
  };
  $("#add-lec-btn", f).onclick = () => lecturePicker($("#lecpick", f), (line) => { const p = parseLink(line); if (p) addRow(p.label, p.url); });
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
        let ip = {};
        if (imgChanged) { const n = await saveImgs(ann.id, IM.imgCount(ann)); ip = { img: n > 0, imgs: n }; }
        await S.api.update(`announcements/${ann.id}`, { ...patch, ...ip, expiresAt: ts(patch.expiresAt), updatedAt: NOW });
        audit("ann_edit", ann.id, d.title); toast("تم الحفظ"); tgSync(ann.id, "edit");
      } else {
        await publish({ ...d, saveImgs: imgs.length ? saveImgs : null }, fromDraft ? draft.id : null, f.tg && f.tg.checked);
      }
      closeSheet();
    } catch (err) { console.error(err); toast("تعذر النشر — تأكد من صلاحياتك", "err"); btn.disabled = false; }
  };
}

export async function publish(d, draftId = null, mirror = true) {
  const data = { title: d.title, body: d.body, category: d.category, target: d.target, pinned: !!d.pinned, requireAck: !!d.requireAck, public: !!d.public && isStaff(),
    links: d.links || [], expiresAt: ts(d.expiresAt), createdBy: S.user.uid, authorName: S.profile.name, createdAt: NOW };
  const id = S.api.newId("announcements");
  // الصورة تنحفظ قبل التبليغ حتى الإشعار والتلگرام يلگونها جاهزة
  if (d.saveImgs && isStaff()) { const n = await d.saveImgs(id, 0); if (n) { data.img = true; data.imgs = n; } }
  await S.api.set(`announcements/${id}`, data);
  if (draftId) await S.api.del(`drafts/${draftId}`).catch(() => {});
  audit("ann_create", id, `${d.title} → ${d.target}`);
  toast("تم النشر");
  if (mirror && isStaff()) mirrorToTelegram({ ...d, id });
  if (isStaff()) kickPush();
  return id;
}

async function pickTemplate() {
  const list = await S.api.query("drafts", { where: [["isTemplate", "==", true]] }).catch(() => []);
  if (!list.length) return toast("ماكو قوالب بعد — احفظ تبليغ كقالب");
  const b = openSheet(`<div class="form"><h2>اختر قالب</h2><div class="pick">${list.map((t) => `<button class="pick-row" data-t="${esc(t.id)}"><strong>${esc(t.title)}</strong><small>${esc(t.body.slice(0, 80))}</small></button>`).join("")}</div></div>`);
  $$("[data-t]", b).forEach((x) => (x.onclick = () => openCompose({ draft: list.find((t) => t.id === x.dataset.t) })));
}

// يشغّل مرسل الإشعارات (GitHub Actions) فوراً بدل ما ينتظر دورته كل 5 دقايق
export async function kickPush() {
  try {
    if (S.api.demo) return;
    const cfg = (await S.api.get("config/private")) || {}, t = (cfg.ghDispatch || "").trim(); if (!t) return;
    // workflow_dispatch يحتاج صلاحية Actions بس (ما يكدر يغيّر الكود) — أأمن من repository_dispatch
    const run = (wf) => fetch(`https://api.github.com/repos/MUCOM50/mucom50.github.io/actions/workflows/${wf}/dispatches`, { method: "POST", headers: { Authorization: `Bearer ${t}`, Accept: "application/vnd.github+json" }, body: JSON.stringify({ ref: "main" }) });
    const r = await run("push.yml"); if (!r.ok) console.warn("kickPush", r.status);
    setTimeout(() => run("anns.yml").catch(() => {}), 20000); // بعد ما ينحفظ التبليغ: نحدّث النسخة الثابتة هم
  } catch (e) { console.warn("kickPush", e); }
}
// النشر بقناة التلگرام صار من سيرفر GitHub (لأن api.telegram.org محجوب على بعض شبكات العراق):
// المنصة تحط التبليغ بطابور «tgq»، والمرسل ينشره بالقناة خلال دقايق
export async function mirrorToTelegram(a, loud = false) {
  try {
    if (S.api.demo) { if (loud) toast("(تجريبي) انضاف لطابور التلگرام"); return true; }
    const id = a.id || "_test";
    await S.api.set(`tgq/${id}`, { at: NOW, by: S.user.uid, ...(a.id ? {} : { test: true, title: a.title, body: a.body }) });
    kickPush();
    if (loud) toast(a.id ? "انضاف للإرسال ✓ يوصل القناة خلال 5–15 دقيقة" : "انرسلت رسالة التجربة للطابور ✓ تطلع بالقناة خلال 5–15 دقيقة");
    return true;
  } catch (e) { console.warn(e); if (loud) toast("فشل: " + (e.message || "").slice(0, 80), "err"); return false; }
}

// تعديل/حذف تبليغ بالمنصة ← نفس الرسالة بالقناة تتعدّل/تنحذف (عن طريق نفس الطابور)
export async function tgSync(id, op) {
  try { if (S.api.demo || !isStaff()) return; await S.api.set(`tgq/${id}`, { at: NOW, by: S.user.uid, op }); kickPush(); } catch (e) { console.warn("tgSync", e); }
}

/* ---------- اختيار مكان بالمحاضرات حتى نسويله زر ---------- */
const KN = { theory: "نظري", practical: "عملي" };
// رابط بدون https → نضيفها؛ http → https
function normUrl(u) { u = u.trim(); if (/^http:\/\//i.test(u)) u = "https://" + u.slice(7); if (!/^https:\/\//i.test(u) && !u.startsWith(location.origin)) u = "https://" + u.replace(/^\/+/, ""); return u; }
// نص الزر التلقائي حسب نوع الرابط
export function autoLabel(u) {
  if (/forms\.gle|docs\.google\.com\/forms|forms\.office\.com/i.test(u)) return "📝 فتح الاستمارة";
  if (/youtu\.?be/i.test(u)) return "▶️ مشاهدة الفيديو";
  if (/drive\.google\.com|docs\.google\.com|\.pdf(\?|$)/i.test(u)) return "📄 فتح الملف";
  if (/t\.me\//i.test(u)) return "✈️ فتح بالتلگرام";
  if (/meet\.google|zoom\.us|teams\.microsoft/i.test(u)) return "🎥 دخول الاجتماع";
  return "🔗 فتح الرابط";
}

async function lecturePicker(box, onPick) {
  if (box.innerHTML) { box.innerHTML = ""; return; }
  box.innerHTML = `<div class="skel sm"></div>`;
  const subs = await getSubjects().catch(() => []);
  const cur = +(S.pub && S.pub.currentStage) || 3;
  const list = subs.filter((x) => x.stage === cur).length ? subs.filter((x) => x.stage === cur) : subs;
  let lecs = [];
  box.innerHTML = `<div class="lpick">
    <label class="field"><span>المادة</span><select id="pk-s"><option value="">—</option>${list.map((x) => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join("")}</select></label>
    <div class="two"><label class="field"><span>النوع</span><select id="pk-k"><option value="">الاثنين</option><option value="theory">نظري</option><option value="practical">عملي</option></select></label>
    <label class="field"><span>القسم <em>(اختياري)</em></span><select id="pk-c"><option value="">كل الأقسام</option></select></label></div>
    <label class="field"><span>محاضرة معيّنة <em>(اختياري)</em></span><select id="pk-l"><option value="">—</option></select></label>
    <label class="field"><span>نص الزر</span><input id="pk-t" maxlength="60" placeholder="اضغط هنا لعرض مادة الامتحان"></label>
    <button type="button" class="btn primary block" id="pk-go">إضافة الزر</button></div>`;
  const [sS, sK, sC, sL, sT] = ["#pk-s", "#pk-k", "#pk-c", "#pk-l", "#pk-t"].map((q) => $(q, box));
  const fill = () => {
    const L = lecs.filter((l) => !sK.value || l.kind === sK.value);
    const secs = [...new Set(L.map((l) => (l.section || "").trim()).filter(Boolean))];
    const keepC = sC.value; sC.innerHTML = `<option value="">كل الأقسام</option>` + secs.map((x) => `<option ${x === keepC ? "selected" : ""}>${esc(x)}</option>`).join("");
    const L2 = L.filter((l) => !sC.value || (l.section || "").trim() === sC.value).sort((a, b) => (a.number || 999) - (b.number || 999));
    sL.innerHTML = `<option value="">—</option>` + L2.map((l) => `<option value="${esc(l.id)}">${esc((l.section ? l.section + " · " : "") + l.title)}</option>`).join("");
    const name = (list.find((x) => x.id === sS.value) || {}).name || "";
    sT.placeholder = name ? `📚 ${name}${sC.value ? " — " + sC.value : ""}` : "اضغط هنا لعرض مادة الامتحان";
  };
  sS.onchange = async () => { lecs = sS.value ? await getLecturesOf(sS.value).catch(() => []) : []; fill(); };
  sK.onchange = fill; sC.onchange = fill;
  $("#pk-go", box).onclick = () => {
    if (!sS.value) return toast("اختار المادة", "err");
    const base = location.origin + location.pathname;
    let url;
    if (sL.value) url = `${base}#lecture/${sL.value}`;
    else { const k = sK.value || (sC.value ? (lecs.find((l) => (l.section || "").trim() === sC.value) || {}).kind : ""); url = `${base}#lec/${sS.value}${k ? "/" + k : ""}${k && sC.value ? "/" + encodeURIComponent(sC.value) : ""}`; }
    const label = (sT.value.trim() || sT.placeholder).replace(/\|/g, "／");
    onPick(`${label} | ${url}`); box.innerHTML = ""; toast("انضاف الزر ✓");
  };
}
