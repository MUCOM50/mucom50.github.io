// صفحة المحاضرة الواحدة: ملف المحاضرة + ملاحظات الطلبة + فيديوات الشرح + ملاحظتي الخاصة
import { NOW } from "./data.js";
import { S, isStaff, canLectures, audit, getLecturesOf, needMember, noteGet, noteSet, noteDel, savedHas, savedSet, vcached, vcDrop } from "./state.js";
import { $, $$, esc, toast, openSheet, closeSheet, confirmClick, fmtDate, ago, icon, linkify , numLabel } from "./ui.js";

const KINDS = { theory: "نظري", practical: "عملي" };

/* ---------- الروابط: نتعرف على نوعها حتى نعرضها بشكل مرتب ---------- */
export const ytId = (u) => {
  const m = String(u || "").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/);
  return m ? m[1] : "";
};
export function linkKind(u) {
  if (ytId(u)) return "yt";
  if (/\.pdf(\?|#|$)/i.test(u)) return "pdf";
  if (/(drive|docs)\.google\.com/i.test(u)) return "drive";
  if (/(^|\/\/)(t\.me|telegram\.me)\//i.test(u)) return "tg";
  return "link";
}
const KIND_NAME = { yt: "YouTube", pdf: "PDF", drive: "Google Drive", tg: "Telegram", link: "رابط" };
const KIND_ICON = {
  pdf: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 14h6M9 17h4"/></svg>`,
  drive: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 4h7l5.5 9.5-3.5 6h-11L3 13.5z"/><path d="M8.5 4l5.5 9.5M15.5 4L10 13.5M3 13.5h18"/></svg>`,
  tg: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M21 4L3 11l6 2 2 6 3-4 5 4z"/><path d="M9 13l12-9"/></svg>`,
  yt: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="3.5"/><path d="M10 9.5v5l4.5-2.5z" fill="currentColor"/></svg>`,
  link: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>`
};
const safeUrl = (u) => /^https:\/\/\S+$/.test(String(u || "").trim());
// ملف PDF على Drive ← ينفتح بقارئ المنصة (js/reader.js) ويا الأقلام. PPT و Word يبقون بدرايف
const RD = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)[\w-]{20,}/;
export function fileBtn(x) {
  if (!safeUrl(x.url)) return "";
  const k = linkKind(x.url), rd = RD.test(x.url) && !/ppt|power|word|docx?|excel|xls/i.test(x.label || "");
  return `<a class="fbtn k-${k}" href="${esc(x.url)}" target="_blank" rel="noopener"${rd ? ` data-rd="1" data-lb="${esc(x.label || "")}"` : ""}><i>${rd ? "📖" : KIND_ICON[k]}</i>
    <span><strong>${esc(x.label || KIND_NAME[k])}</strong><small>${rd ? "تنفتح هنا · بيها أقلام وتنحفظ بتلفونك" : `${KIND_NAME[k]} · يفتح بصفحة جديدة`}</small></span></a>`;
}

/* ---------- المحفوظات (المحاضرات اللي حفظها الطالب) ---------- */
export async function isSaved(id) { try { return await savedHas(id); } catch { return false; } } // بالتلفون — بدون قراءة

/* ---------- فتح صفحة المحاضرة ---------- */
// ctx: { subjName, done:Set, onDone(id), onEdit(l), onChange() }
const dId = (u) => (String(u || "").match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]{20,})/) || [])[1] || "";
export async function openLecturePage(l, ctx = {}) {
  const official = (l.links || []).filter((x) => safeUrl(x.url));
  const files = official.filter((x) => linkKind(x.url) !== "yt");
  const offVids = official.filter((x) => linkKind(x.url) === "yt");
  let tab = "notes", list = [], saved = await isSaved(l.id), mine = null;
  const done = () => !!(ctx.done && ctx.done.has(l.id));

  const b = openSheet(`<article class="lpage">
    <header class="lp-head">
      <div class="card-meta"><span class="tag ${l.kind === "practical" ? "exams" : "lectures"}">${KINDS[l.kind] || ""}</span>
        ${ctx.subjName ? `<span class="tgt" dir="auto">${esc(ctx.subjName)}</span>` : ""}${l.section ? `<span class="tgt" dir="auto">${esc(l.section)}</span>` : ""}${l.number ? `<span class="tgt">محاضرة ${esc(numLabel(l))}</span>` : ""}${l.date ? `<time>${fmtDate(l.date)}</time>` : ""}</div>
      <h2 dir="auto">${esc(l.title)}</h2>
      ${l.lecturer ? `<p class="muted">${esc(l.lecturer)}</p>` : ""}
      <div class="lp-actions">
        <button class="btn sm ${done() ? "primary" : ""}" id="lp-done">${icon.check}<span>${done() ? "خلصتها" : "علّمها خلصتها"}</span></button>
        <button class="btn sm ${saved ? "primary-soft" : ""}" id="lp-save">${saved ? "★ محفوظة" : "☆ حفظ"}</button>
        <button class="btn sm lp-ai" id="lp-ai">🧠 المساعد الدراسي${l.ai ? " ✓" : ""}</button>
        <button class="btn sm yt-btn" id="lp-yt"><span class="yt-logo">▶</span> شرح يوتيوب${(l.ytv || []).length + offVids.length ? ` <b>(${(l.ytv || []).length + offVids.length})</b>` : ""}</button>
        <button class="btn sm" id="lp-q">🧠 أسئلة الموضوع <b id="lp-qn"></b></button>
        ${canLectures() && ctx.onEdit ? `<button class="btn sm ghost" id="lp-edit">تعديل</button>` : ""}
      </div>
    </header>
    <section class="lp-sec"><h3>ملف المحاضرة</h3>
      ${files.length ? `<div class="fbtns">${files.map(fileBtn).join("")}</div>` : `<p class="muted small">الكادر بعدهم ما ضافوا ملف لهالمحاضرة.</p>`}
    </section>
    ${l.kind === "practical" && !S.guest ? `<section class="lp-sec" id="lp-slides"><div class="skel"></div></section>` : ""}
    ${S.guest ? `<div class="gh-lock"><b>🔒 ملاحظات الطلبة، الفيديوات المضافة، وملاحظتي</b><small>خاصة بطلبة الدفعة — سجّل دخول حتى تشوفها وتضيف.</small></div>` : `<div class="seg lp-tabs">
      <button class="seg-b on" data-t="notes">ملاحظات الطلبة<b id="n-notes"></b></button>
      <button class="seg-b" data-t="videos">فيديوات<b id="n-videos"></b></button>
      <button class="seg-b" data-t="mine">ملاحظتي</button>
    </div>
    <div id="lp-body"><div class="skel"></div></div>`}
  </article>`, "full");

  // 📖 الملزمة تنفتح بقارئ المنصة (بالتلفون، بدون Firebase) — وإذا ما انفتح القارئ، Drive مثل قبل
  b.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest(".fbtn[data-rd]"); if (!a) return;
    e.preventDefault();
    import("./reader.js").then((m) => m.openHandout(l, a.getAttribute("href"), a.dataset.lb || "", { subjName: ctx.subjName, staff: isStaff() })).catch(() => { location.href = a.href; });
  });
  if (l.kind === "practical" && !S.guest) import("./slides.js").then((m) => {
    const box = $("#lp-slides", b); if (!box) return;
    m.lectureSlides(box, l, { subj: l.subject, reopen: () => openLecturePage(l, ctx) });
  });
  $("#lp-done", b).onclick = async () => {
    if (!ctx.onDone) return;
    await ctx.onDone(l.id);
    const x = $("#lp-done", b); x.classList.toggle("primary", done()); x.querySelector("span").textContent = done() ? "خلصتها" : "علّمها خلصتها";
  };
  $("#lp-save", b).onclick = async () => {
    if (needMember()) return;
    const x = $("#lp-save", b); x.disabled = true;
    try {
      await savedSet(l.id, saved ? null : { title: String(l.title).slice(0, 140), subject: ctx.subjName || "" });
      saved = !saved; x.className = "btn sm " + (saved ? "primary-soft" : ""); x.textContent = saved ? "★ محفوظة" : "☆ حفظ";
      toast(saved ? "انحفظت — تلگاها بـ«دراستي»" : "انشالت من المحفوظات"); ctx.onChange && ctx.onChange();
    } catch (e) { console.error(e); toast("تعذر", "err"); } finally { x.disabled = false; }
  };
  const ed = $("#lp-edit", b); if (ed) ed.onclick = () => ctx.onEdit(l);
  $("#lp-ai", b).onclick = () => import("./lecai.js").then((m) => m.openLectureAI(l, ctx));
  $("#lp-yt", b).onclick = () => import("./youtube.js").then((m) => m.openYouTube(l, ctx));
  import("./qbank.js").then(async ({ openTopic, lectureQCount }) => {
    const n = await lectureQCount(l).catch(() => 0); const el = $("#lp-qn", b); if (el && n) el.textContent = `(${n})`;
    $("#lp-q", b).onclick = async () => {
      const sec = (l.section || "").trim() || "عام";
      const lecs = (await getLecturesOf(l.subject).catch(() => [l])).filter((x) => x.kind === l.kind && ((x.section || "").trim() || "عام") === sec);
      openTopic(sec, lecs, l.subject, l.kind, l.id);
    };
  });
  $$("[data-t]", b).forEach((x) => (x.onclick = () => { tab = x.dataset.t; $$("[data-t]", b).forEach((y) => y.classList.toggle("on", y === x)); draw(); }));

  const load = async () => {
    // إضافات الطلاب: تنحفظ بالتلفون 20 دقيقة (فتح نفس المحاضرة مرة ثانية = صفر قراءات)، وتنمسح لما تضيف/تحذف/تعجب
    try { list = (await vcached("ct." + l.id, 0, 20 * 6e4, () => S.api.query(`lectures/${l.id}/contribs`))).slice(); } catch (e) { console.error(e); list = []; }
    list.sort((a, c) => (c.likes || []).length - (a.likes || []).length || (c.createdAt || 0) - (a.createdAt || 0));
    const nN = list.filter((x) => x.type === "note").length, nV = list.filter((x) => x.type === "video").length + offVids.length;
    $("#n-notes", b).textContent = nN || ""; $("#n-videos", b).textContent = nV || "";
  };
  const draw = async () => {
    const el = $("#lp-body", b); if (!el) return;
    if (tab === "mine") return drawMine(el);
    const items = list.filter((x) => x.type === (tab === "notes" ? "note" : "video"));
    const intro = tab === "notes"
      ? `<p class="sec-hint">ملخصات، نقاط مهمة، أسئلة متوقعة، أو رابط لملفك… اللي تكتبه يشوفه كل طلاب الدفعة باسمك.</p>`
      : `<p class="sec-hint">فيديو يشرح هالمحاضرة بشكل حلو؟ ضيف رابطه هنا حتى يستفاد منه الكل.</p>`;
    el.innerHTML = `${intro}<button class="btn primary-soft block" id="add">${icon.plus.replace(/24/g, "16")} ${tab === "notes" ? "أضف ملاحظة" : "أضف فيديو شرح"}</button>
      ${canLectures() && tab !== "mine" ? `<button class="btn ghost block tg-imp" id="tgimp">✈️ 🤖 استيراد ملاحظات من التلگرام</button>` : ""}
      <div id="addf"></div>
      ${tab === "videos" && offVids.length ? `<div class="clist">${offVids.map((x) => vidCard({ title: x.label, url: x.url, official: true })).join("")}</div>` : ""}
      <div class="clist">${items.map((x) => (x.type === "video" ? vidCard(x) : noteCard(x))).join("")}</div>
      ${!items.length && !(tab === "videos" && offVids.length) ? `<div class="empty"><p>${tab === "notes" ? "ماكو ملاحظات بعد — كون أول واحد يضيف 🙌" : "ماكو فيديوات بعد"}</p></div>` : ""}`;
    $("#add", el).onclick = () => openAdd(tab === "notes" ? "note" : "video");
    $$("[data-nimg]", el).forEach(async (x) => {
      const { getNoteImg } = await import("./annimg.js"); const d = await getNoteImg(x.dataset.nimg);
      if (!d) { x.remove(); return; }
      x.innerHTML = `<img src="${d}" alt="" loading="lazy">`;
      x.onclick = () => { const z = document.createElement("div"); z.className = "img-zoom"; z.innerHTML = `<img src="${d}" alt=""><button aria-label="إغلاق">✕</button>`; z.onclick = () => z.remove(); document.body.appendChild(z); };
    });
    const ti = $("#tgimp", el); if (ti) ti.onclick = () => import("./tgimport.js").then((m) => m.openTgImport(l, ctx, () => openLecturePage(l, { ...ctx, focus: "notes" })));
    bindCards(el);
  };
  const noteCard = (x) => `<article class="contrib" data-c="${esc(x.id)}">
    <header><span class="avatar xs">${esc((x.authorName || "?").trim()[0])}</span><div><strong>${esc(x.authorName || "")}</strong><small>${x.src === "telegram" ? "✈️ من التلگرام" : esc(x.subgroup || "")} · ${x.createdAt ? ago(x.createdAt) : ""}</small></div></header>
    ${x.title ? `<h4 dir="auto">${esc(x.title)}</h4>` : ""}
    ${x.media === "img" && safeUrl(x.url) && dId(x.url) ? `<a class="c-img" href="${esc(x.url)}" target="_blank" rel="noopener"><img src="https://drive.google.com/thumbnail?id=${esc(dId(x.url))}&sz=w1000" alt="" loading="lazy"></a>` : ""}
    ${x.img ? `<div class="c-img nimg" data-nimg="${esc(x.img)}"><div class="skel"></div></div>` : ""}
    ${x.body ? `<div class="cbody" dir="auto">${linkify(x.body)}</div>` : ""}
    ${x.url && x.media !== "img" ? `<div class="fbtns">${fileBtn({ url: x.url, label: x.title ? "افتح المرفق" : "" })}</div>` : ""}
    ${foot(x)}</article>`;
  const vidCard = (x) => {
    const id = ytId(x.url);
    return `<article class="contrib vid" ${x.id ? `data-c="${esc(x.id)}"` : ""}>
      ${id ? `<button class="yt" data-yt="${esc(id)}" aria-label="تشغيل"><img src="https://i.ytimg.com/vi/${esc(id)}/hqdefault.jpg" alt="" loading="lazy"><i>▶</i></button>` : `<div class="fbtns">${fileBtn({ url: x.url, label: x.title })}</div>`}
      <h4 dir="auto">${esc(x.title || "فيديو شرح")}</h4>
      ${x.official ? `<p class="muted small">من الكادر</p>` : `<p class="muted small">${esc(x.authorName || "")} · ${esc(x.subgroup || "")}${x.body ? " — " + esc(x.body) : ""}</p>`}
      ${x.official ? "" : foot(x)}</article>`;
  };
  const foot = (x) => {
    const L = x.likes || [], me = L.includes(S.user.uid);
    const canDel = canLectures() || x.uid === S.user.uid;
    return `<footer><button class="like ${me ? "on" : ""}" data-like="${esc(x.id)}">👍 <span>مفيدة</span>${L.length ? ` · ${L.length}` : ""}</button>
      ${canDel ? `<button class="btn sm ghost danger-t" data-del="${esc(x.id)}">حذف</button>` : ""}</footer>`;
  };
  const bindCards = (el) => {
    $$("[data-yt]", el).forEach((x) => (x.onclick = () => {
      x.outerHTML = `<div class="yt-frame"><iframe src="https://www.youtube-nocookie.com/embed/${esc(x.dataset.yt)}?autoplay=1&rel=0" title="فيديو" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
    }));
    $$("[data-like]", el).forEach((x) => (x.onclick = async () => {
      const c = list.find((y) => y.id === x.dataset.like); if (!c) return;
      const L = new Set(c.likes || []), had = L.has(S.user.uid);
      had ? L.delete(S.user.uid) : L.add(S.user.uid);
      const prev = c.likes; c.likes = [...L]; draw();
      try { await S.api.update(`lectures/${l.id}/contribs/${c.id}`, { likes: c.likes }); vcDrop("ct." + l.id); }
      catch (e) { console.error(e); c.likes = prev; draw(); toast("تعذر", "err"); }
    }));
    $$("[data-del]", el).forEach((x) => confirmClick(x, async () => {
      const c = list.find((y) => y.id === x.dataset.del);
      try {
        const cx = (list || []).find((y) => y.id === x.dataset.del);
        await S.api.del(`lectures/${l.id}/contribs/${x.dataset.del}`); vcDrop("ct." + l.id);
        if (cx && cx.img) S.api.del(`nimg/${cx.img}`).catch(() => {});
        if (c && c.uid !== S.user.uid) audit("contrib_delete", l.id, `${c.authorName}: ${c.title || c.body || ""}`.slice(0, 200));
        list = list.filter((y) => y.id !== x.dataset.del); await load(); draw(); toast("انحذف");
      } catch (e) { console.error(e); toast("تعذر الحذف", "err"); }
    }, "متأكد؟"));
  };
  const openAdd = (type) => {
    const box = $("#addf", b); if (!box) return;
    if (box.innerHTML) { box.innerHTML = ""; return; }
    box.innerHTML = `<form class="form addc" id="cf">
      ${type === "note"
        ? `<label class="field"><span>عنوان قصير <em>(اختياري)</em></span><input name="title" maxlength="120" placeholder="أهم 10 نقاط للامتحان"></label>
           <label class="field"><span>الملاحظة</span><textarea name="body" rows="5" maxlength="3000" placeholder="اكتب ملاحظتك هنا… مثلاً: هذا السلايد مهم للامتحان"></textarea></label>
           <div class="field"><span>صورة <em>(اختياري — سلايد، صفحة ملزمة، أسئلة…)</em></span>
             <label class="btn ghost block file-btn" id="cimg-l">🖼 إرفاق صورة من الاستوديو<input type="file" id="cimg" accept="image/*" hidden></label>
             <div id="cimg-p" class="cimg-p" hidden><img alt=""><button type="button" class="btn sm ghost" id="cimg-x">✕ شيل الصورة</button></div></div>
           <label class="field"><span>رابط ملف <em>(اختياري — ملخص على Drive أو تلگرام)</em></span><input name="url" dir="ltr" inputmode="url" placeholder="https://"></label>`
        : `<label class="field"><span>رابط الفيديو</span><input name="url" dir="ltr" inputmode="url" required placeholder="https://youtu.be/..."></label>
           <label class="field"><span>العنوان</span><input name="title" maxlength="120" required placeholder="شرح Acute inflammation — Dr. Najeeb"></label>
           <label class="field"><span>ليش تنصح بيه؟ <em>(اختياري)</em></span><input name="body" maxlength="300" placeholder="يشرح الآلية بشكل واضح"></label>`}
      <p class="muted small">يطلع باسمك (${esc(S.profile.officialName || S.profile.name)}) لكل الدفعة. الكادر يحذف أي شي مو مناسب.</p>
      <button class="btn primary block" type="submit">نشر</button></form>`;
    const f = $("#cf", box);
    let imgD = "";
    const ci = $("#cimg", f);
    if (ci) {
      ci.onchange = async () => {
        const file = ci.files[0]; ci.value = ""; if (!file) return;
        try { const { compressImage } = await import("./annimg.js"); imgD = await compressImage(file, 290 * 1024); $("img", $("#cimg-p", f)).src = imgD; $("#cimg-p", f).hidden = false; $("#cimg-l", f).hidden = true; }
        catch (err) { toast(err.message || "تعذر فتح الصورة", "err"); }
      };
      $("#cimg-x", f).onclick = () => { imgD = ""; $("#cimg-p", f).hidden = true; $("#cimg-l", f).hidden = false; };
    }
    f.onsubmit = async (e) => {
      e.preventDefault();
      const title = (f.title.value || "").trim(), body = (f.body ? f.body.value : "").trim(), url = (f.url.value || "").trim();
      if (url && !safeUrl(url)) return toast("الرابط لازم يبدأ بـ https://", "err");
      if (type === "note" && !body && !url && !imgD) return toast("اكتب الملاحظة أو حط صورة أو رابط", "err");
      if (type === "video" && (!url || !title)) return toast("حط الرابط والعنوان", "err");
      const btn = f.querySelector("[type=submit]"); btn.disabled = true;
      try {
        let img = "";
        if (imgD) {
          img = "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
          await S.api.set(`nimg/${img}`, { d: imgD, uid: S.user.uid, lec: l.id, at: NOW });
          (await import("./annimg.js")).setNoteImg(img, imgD);
        }
        vcDrop("ct." + l.id);
        await S.api.add(`lectures/${l.id}/contribs`, { type, title: title || "", body, url, uid: S.user.uid, authorName: S.profile.officialName || S.profile.name, subgroup: S.profile.subgroup, likes: [], createdAt: NOW, ...(img ? { img } : {}) });
        box.innerHTML = ""; await load(); draw(); toast("انتشرت — شكراً 🙏");
      } catch (err) { console.error(err); toast("تعذر النشر", "err"); btn.disabled = false; }
    };
    f.querySelector("input,textarea").focus();
  };
  // ملاحظتي الخاصة: وحدة لكل محاضرة، محد يشوفها غيري، وتنحفظ وحدها
  const drawMine = async (el) => {
    if (mine === null) { try { mine = (await noteGet(l.id)) || { text: "" }; } catch { mine = { text: "" }; } }
    el.innerHTML = `<button class="btn block nb-open" id="my-nb">✍️ دفتري — صفحات تكتب بيها بالقلم أو بإصبعك <small>(بتلفونك بس)</small></button>
      <button class="nb-lib" id="my-lib">📚 مكتبتي — كل ملازمك ودفاترك اللي بتلفونك</button>
      <p class="sec-hint">ملاحظة خاصة بيك — محد يشوفها غيرك، وتطلعلك بـ«دراستي».</p>
      <textarea id="myn" class="mynote" rows="9" maxlength="5000" dir="auto" placeholder="اكتب شنو تريد تتذكر من هالمحاضرة…">${esc(mine.text || "")}</textarea>
      <p class="muted small" id="mys">${mine.updatedAt ? "آخر حفظ " + ago(mine.updatedAt) : "تنحفظ تلقائياً بتلفونك وانت تكتب"}</p>`;
    $("#my-nb", el).onclick = () => import("./reader.js").then((m) => m.openNotebook(l, { subjName: ctx.subjName }));
    $("#my-lib", el).onclick = () => import("./reader.js").then((m) => m.openLibrary());
    const ta = $("#myn", el), st = $("#mys", el); let t;
    const save = async () => {
      const text = ta.value.trim();
      try {
        if (!text) { if (mine.text) await noteDel(l.id); mine = { text: "" }; st.textContent = "فارغة"; return; }
        await noteSet(l.id, { text, lecId: l.id, lecTitle: String(l.title).slice(0, 140), subject: ctx.subjName || "" });
        mine = { text, updatedAt: Date.now() }; st.textContent = "انحفظت ✓"; ctx.onChange && ctx.onChange();
      } catch (e) { console.error(e); st.textContent = "تعذر الحفظ"; }
    };
    ta.oninput = () => { st.textContent = "…"; clearTimeout(t); t = setTimeout(save, 500); };
    ta.onblur = () => { clearTimeout(t); save(); };
  };

  if (S.guest) return;
  await load(); draw();
  if (ctx.focus === "notes") setTimeout(() => { const t = $(".lp-tabs, #lp-body", b); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); }, 150);
}
