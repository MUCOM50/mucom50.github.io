// صفحة المحاضرة الواحدة: ملف المحاضرة + ملاحظات الطلبة + فيديوات الشرح + ملاحظتي الخاصة
import { NOW } from "./data.js";
import { S, isStaff, canLectures, audit, getLecturesOf, needMember, noteGet, noteSet, noteDel, savedHas, savedSet, vcached, vcDrop } from "./state.js";
import { $, $$, esc, toast, openSheet, closeSheet, confirmClick, fmtDate, ago, icon, linkify , numLabel } from "./ui.js";
import * as MF from "./myfiles.js"; // 📎 ملف الطالب (درايفه هو)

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
// ctx: { subjName, done:Set, onDone(id), onEdit(l), onChange(), focus }
//  الترتيب: العنوان + خلصتها/حفظ ← الملزمة (تنفتح بـ«دفتري») ← أدوات المحاضرة ← ملاحظات الدفعة (صور، صفحة من دفتري، رابط) / فيديوات / ملاحظتي
const dId = (u) => (String(u || "").match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]{20,})/) || [])[1] || "";
const isRd = (x) => RD.test(x.url) && !/ppt|power|word|docx?|excel|xls/i.test(x.label || "");
const LSg = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const LSs = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const MAXI = 4, IMGMAX = 290 * 1024;
const nid = () => "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const imgsOf = (x) => (Array.isArray(x.imgs) && x.imgs.length ? x.imgs.slice(0, MAXI) : x.img ? [x.img] : []).filter((v) => typeof v === "string" && v);
// 📎 ملف رفعه طالب: نوعه وحجمه من الرابط — PDF ينفتح بـ«دفتري»، و PowerPoint و Word بدرايف
const noteLabel = (x) => { const f = MF.fileInfo(x.url); return f ? `${f.n}${f.size ? " · " + MF.sizeTxt(f.size) : ""}` : x.title ? "افتح المرفق" : ""; };
const NBIC = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H17a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6.5A1.5 1.5 0 0 1 5 19.5z"/><path d="M8.5 3v18"/><path d="M12 15.5l4.6-4.6a1.4 1.4 0 0 0-2-2L10 13.5 9.5 16z"/></svg>`;
export async function openLecturePage(l, ctx = {}) {
  const official = (l.links || []).filter((x) => safeUrl(x.url));
  const files = official.filter((x) => linkKind(x.url) !== "yt");
  const offVids = official.filter((x) => linkKind(x.url) === "yt");
  const main = files.find(isRd) || null, rest = files.filter((x) => x !== main);
  const nVid = (l.ytv || []).length + offVids.length;
  let tab = "notes", list = [], saved = await isSaved(l.id), mine = null, sort = LSg("mucom50.lp.sort") === "new" ? "new" : "top";
  const done = () => !!(ctx.done && ctx.done.has(l.id));
  const me = S.profile || {}, myName = me.officialName || me.name || "";

  const b = openSheet(`<article class="lpage v2">
    <header class="lp-head"${ctx.arc ? ` data-arc="FILE ${esc(ctx.arc)}"` : ""}>
      <div class="card-meta"><span class="tag ${l.kind === "practical" ? "exams" : "lectures"}">${KINDS[l.kind] || ""}</span>
        ${ctx.subjName ? `<span class="tgt" dir="auto">${esc(ctx.subjName)}</span>` : ""}${l.section ? `<span class="tgt" dir="auto">${esc(l.section)}</span>` : ""}${l.number ? `<span class="tgt">محاضرة ${esc(numLabel(l))}</span>` : ""}${l.date ? `<time>${fmtDate(l.date)}</time>` : ""}</div>
      <h2 dir="auto">${esc(l.title)}</h2>
      ${l.lecturer ? `<p class="muted lp-by" dir="auto">${esc(l.lecturer)}</p>` : ""}
      <div class="lp-st">
        <button class="lps ${done() ? "on" : ""}" id="lp-done" aria-pressed="${done()}">${icon.check}<span>${done() ? "خلصتها" : "خلصتها؟"}</span></button>
        <button class="lps ${saved ? "on" : ""}" id="lp-save" aria-pressed="${saved}"><i>${saved ? "★" : "☆"}</i><span>${saved ? "محفوظة" : "حفظ"}</span></button>
        ${canLectures() && ctx.onEdit ? `<button class="lps ghost" id="lp-edit">✎ <span>تعديل</span></button>` : ""}
      </div>
    </header>
    ${main ? `<button class="lp-hero" id="lp-hero" data-href="${esc(main.url)}" data-lb="${esc(main.label || "")}">
        <span class="lph-cov" id="lph-cov"><i>📖</i></span>
        <span class="lph-t"><small>الملزمة</small><strong dir="auto">${esc(main.label && !/^pdf$/i.test(main.label.trim()) ? main.label : "ملزمة المحاضرة")}</strong>
          <em id="lph-st">تنفتح هنا وتكتب عليها بالقلم · تنزل مرة وحدة وتبقى بتلفونك</em>${l.fileBy ? `<u class="lph-by">📤 من <bdi>${esc(l.fileBy)}</bdi> — شكراً</u>` : ""}</span>
        <span class="lph-go">افتح</span></button>` : ""}
    ${S.guest ? "" : `<div id="lp-dc" hidden></div>`}
    ${rest.length ? `<section class="lp-sec"><h3>${main ? "ملفات ثانية" : "ملف المحاضرة"}</h3>${!main && l.fileBy ? `<p class="lph-by2">📤 من <bdi>${esc(l.fileBy)}</bdi> — شكراً</p>` : ""}<div class="fbtns">${rest.map(fileBtn).join("")}</div></section>` : ""}
    ${!files.length ? `<div class="lp-sf" id="lp-sf"><p class="lp-nofile">⏳ الكادر بعدهم ما ضافوا ملف لهالمحاضرة.</p></div>` : ""}
    <div class="lp-tools">
      <button class="lpt" id="lp-nb"><i class="nb">${NBIC}</i><b>دفتري</b><small id="lp-nbs">دفتر للمحاضرة بالقلم</small></button>
      <button class="lpt" id="lp-q"><i>📝</i><b>أسئلة الموضوع</b><small id="lp-qn">MCQs من بنك الدفعة</small></button>
      <button class="lpt" id="lp-ai"><i>🧠</i><b>المساعد</b><small>${l.ai ? "جاهز ✓ · لخّص واسأل" : "لخّصلي واسألني"}</small></button>
      <button class="lpt" id="lp-yt"><i class="yt"><span class="yt-logo">▶</span></i><b>شرح يوتيوب</b><small>${nVid ? `${nVid} فيديو` : "فيديو يشرحها"}</small></button>
    </div>
    ${l.kind === "practical" && !S.guest ? `<section class="lp-sec" id="lp-slides"><div class="skel"></div></section>` : ""}
    ${S.guest ? `<div class="gh-lock"><b>🔒 ملاحظات الدفعة، الفيديوات، وملاحظتي</b><small>خاصة بطلبة الدفعة — سجّل دخول حتى تشوفها وتضيف.</small></div>` : `<section class="lp-comm">
      <div class="seg lp-tabs">
        <button class="seg-b on" data-t="notes">ملاحظات الدفعة<b id="n-notes"></b></button>
        <button class="seg-b" data-t="videos">فيديوات<b id="n-videos"></b></button>
        <button class="seg-b" data-t="mine">ملاحظتي</button>
      </div>
      <div id="lp-body"><div class="skel"></div></div></section>`}
  </article>`, "full");

  // 📖 الملزمة وباقي ملفات PDF تنفتح بـ«دفتري» (بالتلفون، بدون Firebase) — وإذا ما انفتح، Drive مثل قبل
  const openRd = (href, lb) => import("./reader.js").then((m) => m.openHandout(l, href, lb || "", { subjName: ctx.subjName, staff: isStaff() })).catch(() => { location.href = href; });
  b.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest(".fbtn[data-rd]"); if (!a) return;
    e.preventDefault(); openRd(a.getAttribute("href"), a.dataset.lb);
  });
  const hero = $("#lp-hero", b); if (hero) hero.onclick = () => openRd(hero.dataset.href, hero.dataset.lb);
  if (!S.guest) import("./decode.js").then((D) => D.mountLecture($("#lp-dc", b), l)).catch(() => {}); // 📘 DECODE
  // حالة الملزمة ودفتر المحاضرة: من التلفون (IndexedDB) — صفر قراءات، وتتحدّث لما تسد «دفتري»
  const fid = main ? dId(main.url) : "";
  const status = async () => {
    if (!document.body.contains(b)) return removeEventListener("ink:closed", status);
    const DB = await import("./inkdb.js").catch(() => null); if (!DB) return;
    const [h, nb] = await Promise.all([fid ? DB.get("docs", "d:" + fid).catch(() => null) : null, DB.get("docs", "nb:" + l.id).catch(() => null)]);
    const st = $("#lph-st", b), cov = $("#lph-cov", b);
    if (h && st) {
      const bits = [h.local ? "✓ بتلفونك" : "", h.ink ? "✎ بيها كتابتك" : "", h.au ? `🎧 ${h.au}` : "", h.op ? "آخر فتح " + ago(h.op) : ""].filter(Boolean);
      if (bits.length) st.textContent = bits.join(" · ");
      if (h.th && /^data:image\/jpeg;base64,/.test(h.th) && cov) cov.innerHTML = `<img src="${h.th}" alt="">`;
      hero.classList.toggle("ink", !!h.ink); const go = $(".lph-go", hero); if (go) go.textContent = h.ink ? "كمّل ✎" : "افتح";
    }
    const ns = $("#lp-nbs", b); if (ns) ns.textContent = nb && nb.pages ? `${nb.pages} ${nb.pages === 1 ? "صفحة" : "صفحات"}${nb.au ? ` · 🎧 ${nb.au}` : ""} · كمّل` : "دفتر للمحاضرة بالقلم";
  };
  status(); addEventListener("ink:closed", status);

  if (l.kind === "practical" && !S.guest) import("./slides.js").then((m) => {
    const box = $("#lp-slides", b); if (!box) return;
    m.lectureSlides(box, l, { subj: l.subject, reopen: () => openLecturePage(l, ctx) });
  });
  $("#lp-done", b).onclick = async () => {
    if (!ctx.onDone) return;
    await ctx.onDone(l.id);
    const x = $("#lp-done", b); x.classList.toggle("on", done()); x.setAttribute("aria-pressed", done()); x.querySelector("span").textContent = done() ? "خلصتها" : "خلصتها؟";
    if (done()) x.classList.add("pop"), setTimeout(() => x.classList.remove("pop"), 400);
  };
  $("#lp-save", b).onclick = async () => {
    if (needMember()) return;
    const x = $("#lp-save", b); x.disabled = true;
    try {
      await savedSet(l.id, saved ? null : { title: String(l.title).slice(0, 140), subject: ctx.subjName || "" });
      saved = !saved; x.classList.toggle("on", saved); x.setAttribute("aria-pressed", saved); x.innerHTML = `<i>${saved ? "★" : "☆"}</i><span>${saved ? "محفوظة" : "حفظ"}</span>`;
      toast(saved ? "انحفظت — تلگاها بـ«دراستي»" : "انشالت من المحفوظات"); ctx.onChange && ctx.onChange();
    } catch (e) { console.error(e); toast("تعذر", "err"); } finally { x.disabled = false; }
  };
  const ed = $("#lp-edit", b); if (ed) ed.onclick = () => ctx.onEdit(l);
  $("#lp-nb", b).onclick = () => import("./reader.js").then((m) => m.openNotebook(l, { subjName: ctx.subjName }));
  $("#lp-ai", b).onclick = () => import("./lecai.js").then((m) => m.openLectureAI(l, ctx));
  $("#lp-yt", b).onclick = () => import("./youtube.js").then((m) => m.openYouTube(l, ctx));
  import("./qbank.js").then(async ({ openTopic, lectureQCount }) => {
    const n = await lectureQCount(l).catch(() => 0); const el = $("#lp-qn", b); if (el && n) el.textContent = `${n} سؤال من الموضوع`;
    $("#lp-q", b).onclick = async () => {
      const sec = (l.section || "").trim() || "عام";
      const lecs = (await getLecturesOf(l.subject).catch(() => [l])).filter((x) => x.kind === l.kind && ((x.section || "").trim() || "عام") === sec);
      openTopic(sec, lecs, l.subject, l.kind, l.id);
    };
  });
  if (S.guest) return;
  $$("[data-t]", b).forEach((x) => (x.onclick = () => { tab = x.dataset.t; $$("[data-t]", b).forEach((y) => y.classList.toggle("on", y === x)); draw(); }));

  const load = async () => {
    // إضافات الطلاب: تنحفظ بالتلفون 20 دقيقة (فتح نفس المحاضرة مرة ثانية = صفر قراءات)، وتنمسح لما تضيف/تحذف/تعجب
    try { list = (await vcached("ct." + l.id, 0, 20 * 6e4, () => S.api.query(`lectures/${l.id}/contribs`))).slice(); } catch (e) { console.error(e); list = []; }
    const nN = list.filter((x) => x.type === "note").length, nV = list.filter((x) => x.type === "video").length + offVids.length;
    $("#n-notes", b).textContent = nN || ""; $("#n-videos", b).textContent = nV || "";
  };
  const ordered = (items) => items.slice().sort(sort === "new"
    ? (a, c) => (c.createdAt || 0) - (a.createdAt || 0)
    : (a, c) => (c.likes || []).length - (a.likes || []).length || (c.createdAt || 0) - (a.createdAt || 0));

  /* ---------- الكتابة: ملاحظة بنص، لحد 4 صور (كاميرا/استوديو أو صفحة من «دفتري»)، ورابط أو 📎 ملف من التلفون ---------- */
  let att = [], busy = false; // [{ d, from }]
  let curBox = null, curReady = () => {}, curShowMf = () => {}, curPick = () => false; // الكتابة الحالية (القائمة ممكن تنرسم من جديد والملف بعده يرفع)
  const noOff = !files.length; // المحاضرة بعدها بلا ملزمة رسمية: الطالب يكدر يرفعها (📄 ملزمة من طالب)
  const draft = { body: "", title: "", url: "", link: false, file: null, hand: false }; // file: { name, kind, size, p, st: up|ok, job, id, url } · hand: هذا ملف المحاضرة نفسها
  if (ctx.draft) { draft.body = String(ctx.draft.body || ""); draft.title = String(ctx.draft.title || ""); att = (ctx.draft.att || []).filter((x) => x && typeof x.d === "string").slice(0, MAXI); } // رجعنا من إذن Google
  const fileOn = () => !!draft.file;
  const mfCtl = () => MF.ready()
    ? `<label class="cmp-b" aria-label="ملف" id="cmp-pl">📎<span>ملف</span><input type="file" id="cmp-pf" accept="${MF.ACCEPT}" hidden></label>`
    : `<button class="cmp-b" aria-label="ملف" id="cmp-pb" type="button">📎<span>ملف</span></button>`;
  const fileChip = () => {
    const f = draft.file; if (!f) return "";
    const pc = Math.round((f.p || 0) * 100);
    return `<div class="cmp-fc k-${f.kind} ${f.st}"><i>${f.kind === "pdf" ? "PDF" : f.kind === "ppt" ? "PPT" : "DOC"}</i>
      <span><b dir="auto">${esc(f.name)}</b><small>${f.st === "ok" ? `✓ انرفع على درايفك · <bdi dir="ltr">${MF.sizeTxt(f.size)}</bdi>` : `يرفع… <bdi dir="ltr">${pc}%</bdi> · <bdi dir="ltr">${MF.sizeTxt(f.size)}</bdi>`}</small>${f.st === "up" ? `<em><s style="width:${pc}%"></s></em>` : ""}</span>
      <button type="button" class="cmp-x" id="cmp-fx" aria-label="شيل الملف">✕</button></div>
      ${noOff ? `<label class="cmp-hand"><input type="checkbox" id="cmp-h" ${draft.hand ? "checked" : ""}><span>📄 هذا ملف المحاضرة نفسها — الملزمة اللي بعدها ما نزلت</span></label>` : ""}`;
  };
  const composer = () => `<div class="cmp ${draft.body || draft.title || att.length || draft.link || fileOn() ? "open" : ""}" id="cmp">
      <div class="cmp-top"><span class="avatar xs">${esc((myName || "?").trim()[0] || "?")}</span>
        <textarea id="cmp-t" rows="1" maxlength="3000" dir="auto" placeholder="شارك ملاحظة، سؤال متوقع، أو صورة سلايد…">${esc(draft.body)}</textarea></div>
      <input id="cmp-ti" class="cmp-ti" maxlength="120" dir="auto" placeholder="عنوان قصير (اختياري) — مثلاً: أهم 10 نقاط" value="${esc(draft.title)}">
      <div class="cmp-att" id="cmp-att"></div>
      <div class="cmp-file" id="cmp-fi">${fileChip()}</div>
      <div class="cmp-lk" id="cmp-lk" ${draft.link ? "" : "hidden"}><input id="cmp-u" dir="ltr" inputmode="url" placeholder="https:// — ملخص على Drive أو تلگرام" value="${esc(draft.url)}"><button type="button" class="cmp-x" id="cmp-ux" aria-label="شيل الرابط">✕</button></div>
      <div class="cmp-mf" id="cmp-mf" hidden></div>
      <div class="cmp-pick" id="cmp-pick" hidden></div>
      <div class="cmp-bar">
        <label class="cmp-b" aria-label="صور" id="cmp-fl">📷<span>صور</span><input type="file" id="cmp-f" accept="image/*" multiple hidden></label>
        <button class="cmp-b" aria-label="من دفتري" id="cmp-nb" type="button">✍️<span>من دفتري</span></button>
        ${mfCtl()}
        <button class="cmp-b" aria-label="رابط" id="cmp-l" type="button">🔗<span>رابط</span></button>
        <button class="btn sm primary cmp-go" id="cmp-go" type="button">نشر</button>
      </div>
      <p class="cmp-who">تطلع باسمك (${esc(myName)}) لكل الدفعة · الكادر يحذف أي شي مو مناسب</p>
    </div>`;
  const bindComposer = (el) => {
    const box = $("#cmp", el), ta = $("#cmp-t", box), ti = $("#cmp-ti", box), uin = $("#cmp-u", box), go = $("#cmp-go", box);
    const grow = () => { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight, 320) + "px"; };
    const fUp = () => !!(draft.file && draft.file.st === "up"), fOk = () => !!(draft.file && draft.file.st === "ok");
    const ready = () => {
      const ok = !!(ta.value.trim() || att.length || (draft.link && uin.value.trim()) || fOk());
      go.disabled = busy || fUp() || !ok; if (!busy) go.textContent = fUp() ? "يرفع…" : "نشر";
      box.classList.toggle("open", ok || box.contains(document.activeElement) || draft.link || fileOn() || !!ti.value);
      $("#cmp-l", box).classList.toggle("off", fileOn());
    };
    curBox = box; curReady = ready;
    /* 📎 الملف: ينرفع أول ما ينختار (حتى النشر يصير فوري)، والرابط ينحط وحده */
    const bindHand = (F) => { const h = F && $("#cmp-h", F); if (h) h.onchange = () => { draft.hand = h.checked; }; };
    const drawFile = () => { const F = curBox && $("#cmp-fi", curBox); if (!F) return; F.innerHTML = fileChip(); const x = $("#cmp-fx", F); if (x) x.onclick = dropFile; bindHand(F); curReady(); };
    const dropFile = () => { const f = draft.file; draft.file = null; if (f) { f.job && f.job.cancel(); if (f.st === "ok") MF.remove(f.id); } drawFile(); };
    const pickFile = (inp) => {
      const f = inp.files && inp.files[0]; inp.value = ""; if (!f) return;
      if (!MF.kindOf(f)) return toast(MF.errText("type"), "err");
      if (f.size > MF.MAXB) return toast(MF.errText("big"), "err");
      if (draft.file) dropFile();
      if (draft.link) { draft.link = false; draft.url = uin.value = ""; $("#cmp-lk", box).hidden = true; } // الملاحظة: رابط واحد — الملف بداله
      const job = MF.upload(f, (p) => { if (draft.file && draft.file.job === job) { draft.file.p = p; const B = curBox || box, s = $("#cmp-fi s", B), sm = $("#cmp-fi small", B); if (s) s.style.width = Math.round(p * 100) + "%"; if (sm && draft.file.st === "up") sm.innerHTML = `يرفع… <bdi dir="ltr">${Math.round(p * 100)}%</bdi> · <bdi dir="ltr">${MF.sizeTxt(f.size)}</bdi>`; } });
      draft.file = { name: f.name, kind: MF.kindOf(f), size: f.size, p: 0, st: "up", job };
      box.classList.add("open"); drawFile();
      job.done.then((r) => { if (!draft.file || draft.file.job !== job) return MF.remove(r.id); Object.assign(draft.file, { st: "ok", p: 1, id: r.id, url: r.url }); drawFile(); })
        .catch((e) => {
          if (!draft.file || draft.file.job !== job) return;
          draft.file = null; drawFile(); const m = MF.errText(e); if (m) toast(m, "err");
          if (e && e.message === "auth") showMf();
        });
    };
    // أول مرة: نشرح وين ينحفظ الملف، وبعدها إذن Google (بالتلفون الصفحة تروح وترجع وانت بنفس المكان)
    const showMf = () => {
      const B = curBox || box, P = $("#cmp-mf", B); if (!P) return;
      if (!P.hidden) { P.hidden = true; P.innerHTML = ""; return; }
      P.hidden = false; B.classList.add("open");
      P.innerHTML = MF.explained() ? `<div class="mf-note short"><b>📎 اربط Google Drive مالتك</b><p>إذن Google ينتهي بعد ساعة، فنحتاجه مرة ثانية حتى نرفع الملف.</p>
          <div class="mf-acts"><button type="button" class="btn sm primary" id="mf-go">اربط درايفي</button><button type="button" class="btn sm ghost" id="mf-no">بعدين</button></div></div>`
        : `<div class="mf-note"><b>📎 ملفك ينرفع على Google Drive مالتك</b>
          <ul><li>بفولدر «MUCOM 50 — ملفاتي»، وينشارك بالرابط حتى الدفعة تفتحه. PDF أو PowerPoint أو Word، لحد 50MB.</li>
            <li>Google يطلب إذن مرة وحدة، والمنصة تشوف بس الملفات اللي ترفعها هي.</li>
            <li>اللي يفتح الملف بدرايف ممكن يشوف اسم حسابك، وإذا مسحته من درايفك يختفي من الملاحظة.</li></ul>
          <div class="mf-acts"><button type="button" class="btn sm primary" id="mf-go">متابعة مع Google</button><button type="button" class="btn sm ghost" id="mf-no">لا</button></div></div>`;
      $("#mf-no", P).onclick = () => { P.hidden = true; P.innerHTML = ""; };
      $("#mf-go", P).onclick = async (e) => {
        if (needMember()) return;
        const btn = e.currentTarget; btn.disabled = true; btn.textContent = "لحظة…";
        try {
          const ok = await MF.connect({ lec: l.id, d: { body: draft.body, title: draft.title, att: att.slice(0, MAXI) } });
          if (!ok) return; // الصفحة رايحة لـ Google وراجعة لنفس المحاضرة
          P.hidden = true; P.innerHTML = ""; draw(); toast("انربط درايفك ✓ هسة دوس «📎 ملف» واختار الملف");
          setTimeout(() => { const c = $("#cmp-pl", b); if (c) c.classList.add("pulse"); }, 120);
        } catch (err) {
          const c = (err && err.code) || "";
          btn.disabled = false; btn.textContent = MF.explained() ? "اربط درايفي" : "متابعة مع Google";
          toast(/user-mismatch/.test(c) ? "اختار نفس حساب Google اللي داخل بيه للمنصة" : /popup-closed|cancelled|popup-blocked/.test(c) ? "ما كمل إذن Google — جرّب مرة ثانية" : "تعذر الربط — جرّب مرة ثانية", "err");
        }
      };
    };
    const pf = $("#cmp-pf", box); if (pf) pf.onchange = (e) => (needMember() ? (e.target.value = "") : pickFile(e.target));
    const pb = $("#cmp-pb", box); if (pb) pb.onclick = () => { if (!needMember()) showMf(); };
    { const x = $("#cmp-fx", box); if (x) x.onclick = dropFile; bindHand($("#cmp-fi", box)); }
    curShowMf = showMf; curPick = () => { const i = $("#cmp-pf", box); if (i) i.click(); return !!i; };
    const drawAtt = () => {
      const A = $("#cmp-att", box);
      A.innerHTML = att.map((x, i) => `<span class="cmp-th"><img src="${x.d}" alt=""><button type="button" data-rm="${i}" aria-label="شيل الصورة">✕</button>${x.from ? `<small>${esc(x.from)}</small>` : ""}</span>`).join("")
        + (att.length && att.length < MAXI ? `<label class="cmp-th add">＋<input type="file" accept="image/*" multiple hidden></label>` : "");
      $$("[data-rm]", A).forEach((x) => (x.onclick = () => { att.splice(+x.dataset.rm, 1); drawAtt(); ready(); }));
      const more = $(".cmp-th.add input", A); if (more) more.onchange = () => addFiles(more);
      $("#cmp-fl", box).classList.toggle("off", att.length >= MAXI); $("#cmp-nb", box).classList.toggle("off", att.length >= MAXI);
    };
    const addFiles = async (inp) => {
      const fl = [...(inp.files || [])]; inp.value = ""; if (!fl.length) return;
      const room = MAXI - att.length; if (room <= 0) return toast(`لحد ${MAXI} صور بالملاحظة`, "err");
      if (fl.length > room) toast(`أخذت أول ${room} — لحد ${MAXI} صور`);
      const { compressImage } = await import("./annimg.js");
      for (const f of fl.slice(0, room)) { try { att.push({ d: await compressImage(f, IMGMAX), from: "" }); drawAtt(); ready(); } catch (err) { toast(err.message || "تعذر فتح الصورة", "err"); } }
    };
    ta.oninput = () => { draft.body = ta.value; grow(); ready(); };
    ti.oninput = () => { draft.title = ti.value; ready(); };
    uin.oninput = () => { draft.url = uin.value; ready(); };
    ta.onfocus = () => box.classList.add("open");
    ta.onblur = () => setTimeout(ready, 150);
    $("#cmp-f", box).onchange = (e) => addFiles(e.target);
    $("#cmp-l", box).onclick = () => { if (fileOn()) return toast("الملاحظة بيها ملف — شيله أول إذا تريد رابط"); draft.link = true; $("#cmp-lk", box).hidden = false; box.classList.add("open"); uin.focus(); ready(); };
    $("#cmp-ux", box).onclick = () => { draft.link = false; draft.url = uin.value = ""; $("#cmp-lk", box).hidden = true; ready(); };
    $("#cmp-nb", box).onclick = () => (att.length >= MAXI ? toast(`لحد ${MAXI} صور بالملاحظة`, "err") : picker(box, (d, from) => { att.push({ d, from }); drawAtt(); ready(); }));
    go.onclick = () => post(box);
    drawAtt(); grow(); ready();
  };
  // ✍️ صفحة من «دفتري»: الملزمة أو دفتر هالمحاضرة أول، وبعدها آخر اللي كتبت بيه — الصفحة تنرسم بكتابتك وتنضغط صورة
  const picker = async (box, add) => {
    const P = $("#cmp-pick", box);
    if (!P.hidden) { P.hidden = true; P.innerHTML = ""; return; }
    P.hidden = false; box.classList.add("open"); P.innerHTML = `<div class="skel"></div>`;
    let docs = [];
    try { docs = await (await import("./inkdb.js")).list(); } catch {}
    const mineFirst = (d) => (d.key === "d:" + fid ? 0 : d.key === "nb:" + l.id ? 1 : d.lecId === l.id ? 2 : 3);
    docs = docs.filter((d) => d.kind === "notebook" || d.local).sort((x, y) => mineFirst(x) - mineFirst(y) || (y.op || 0) - (x.op || 0)).slice(0, 8);
    if (!docs.length) { P.innerHTML = `<p class="cmp-pe">ماكو شي بـ«دفتري» بعد — افتح الملزمة واكتب عليها، أو افتح «دفتري» من الأدوات فوق، وبعدها ترجع تشارك أي صفحة.</p>`; return; }
    P.innerHTML = `<div class="cmp-docs">${docs.map((d, i) => `<button type="button" class="cmp-doc ${i ? "" : "on"}" data-k="${esc(d.key)}">${d.kind === "notebook" ? "✍️" : "📖"} <span dir="auto">${esc(String(d.title || "").slice(0, 40))}</span></button>`).join("")}</div><div class="cmp-pages" id="cmp-pg"></div>`;
    const show = async (key) => {
      $$(".cmp-doc", P).forEach((x) => x.classList.toggle("on", x.dataset.k === key));
      const G = $("#cmp-pg", P); G.innerHTML = `<div class="skel"></div>`;
      let th = null;
      try { th = await (await import("./reader.js")).pageThumbs(key, 200, 12); } catch (e) { console.error(e); }
      if (!$("#cmp-pg", P) || !P.isConnected) return;
      if (!th || !th.length) { G.innerHTML = `<p class="cmp-pe">${DBkind(key) === "handout" ? "هالملزمة مو بتلفونك هسة — افتحها مرة وحدة حتى تنزل." : "ماكو صفحات بعد."}</p>`; return; }
      G.innerHTML = `${th[0].inked ? `<small class="cmp-ph">الصفحات اللي كتبت عليها — اضغط على صفحة</small>` : `<small class="cmp-ph">اضغط على صفحة حتى تنضاف</small>`}<div class="cmp-strip"></div>`;
      const S2 = $(".cmp-strip", G);
      th.forEach((t) => { const btn = document.createElement("button"); btn.type = "button"; btn.className = "cmp-pp"; btn.appendChild(t.c); btn.insertAdjacentHTML("beforeend", `<small>ص ${t.pos + 1}</small>`); S2.appendChild(btn);
        btn.onclick = async () => {
          if (btn.classList.contains("wait")) return; btn.classList.add("wait");
          try {
            const R = await import("./reader.js"), c = await R.pageImage(key, t.pos, 1400); if (!c) throw new Error("page");
            const blob = await new Promise((res) => c.toBlob(res, "image/jpeg", 0.92)); c.width = c.height = 0;
            const d = await (await import("./annimg.js")).compressImage(blob, IMGMAX);
            add(d, `ص ${t.pos + 1}`); P.hidden = true; P.innerHTML = ""; toast("انضافت الصفحة ✓");
          } catch (err) { console.error(err); toast("تعذر تجهيز الصفحة", "err"); btn.classList.remove("wait"); }
        };
      });
    };
    $$(".cmp-doc", P).forEach((x) => (x.onclick = () => show(x.dataset.k)));
    show(docs[0].key);
  };
  const DBkind = (key) => (key.startsWith("nb:") ? "notebook" : key.startsWith("d:") ? "handout" : "file");
  const post = async (box) => {
    if (busy || needMember()) return;
    if (draft.file && draft.file.st !== "ok") return toast("لحظة — الملف بعده يرفع", "err");
    const fl = draft.file, body = (draft.body || "").trim();
    // 📎 بدون عنوان: اسم الملف يصير العنوان
    const title = ((draft.title || "").trim() || (fl ? fl.name.replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[_]+/g, " ").trim() : "")).slice(0, 120);
    const hand = !!(fl && noOff && draft.hand);
    const url = fl ? MF.fileUrl(fl.id, fl.kind, fl.size, hand) : draft.link ? (draft.url || "").trim() : "";
    if (url && !safeUrl(url)) return toast("الرابط لازم يبدأ بـ https://", "err");
    if (!body && !url && !att.length) return toast("اكتب الملاحظة أو حط صورة أو رابط", "err");
    busy = true; const go = $("#cmp-go", box); go.disabled = true; go.textContent = att.length ? `يرفع ${att.length === 1 ? "الصورة" : att.length + " صور"}…` : "ينشر…";
    const ids = att.map(nid), wrote = [];
    try {
      const { setNoteImg, putImg } = await import("./annimg.js");
      for (const [i, x] of att.entries()) { await putImg(`nimg/${ids[i]}`, { d: x.d, uid: S.user.uid, lec: l.id, at: NOW }); wrote.push(ids[i]); } // v6.7: وحدة وحدة (كل صورة وياها عدّاد)
      ids.forEach((id, i) => setNoteImg(id, att[i].d));
      vcDrop("ct." + l.id);
      await S.api.add(`lectures/${l.id}/contribs`, { type: "note", title, body, url, uid: S.user.uid, authorName: myName, subgroup: me.subgroup || "", likes: [], createdAt: NOW, ...(ids.length === 1 ? { img: ids[0] } : ids.length > 1 ? { imgs: ids } : {}) });
      att = []; Object.assign(draft, { body: "", title: "", url: "", link: false, file: null }); busy = false;
      sort = "new"; LSs("mucom50.lp.sort", "new"); await load(); draw();
      toast(hand ? "انتشرت ✓ والكادر وصله إشعار حتى يعتمدها — شكراً 🙏" : "انتشرت — شكراً 🙏");
      if (hand) askStaff(url, title);
    } catch (err) {
      console.error(err); busy = false; wrote.forEach((id) => S.api.del(`nimg/${id}`).catch(() => {}));
      const { imgErrMsg, upFrozen } = await import("./annimg.js");
      toast(imgErrMsg(err) || (upFrozen() ? "النشر موقوف مؤقتاً بسبب ضغط على المنصة 🙏" : "تعذر النشر — جرّب مرة ثانية"), "err"); go.textContent = "نشر"; go.disabled = false;
    }
  };

  /* ---------- 📄 ملزمة ما نزلت: الطالب يرفعها، تبين للكل فوراً «مو رسمية»، والكادر يعتمدها فتصير الرسمية ---------- */
  // إشعار للكادر: طلب بـ«الطلبات» (نفس إشعار الطلبات على تلفون الممثل) — مرة وحدة لكل محاضرة من نفس الطالب
  const SFK = "mucom50.sfasked";
  const askStaff = async (url, title) => {
    let asked = []; try { asked = JSON.parse(localStorage.getItem(SFK) || "[]"); } catch {}
    if (asked.includes(l.id)) return;
    const p = S.profile || {};
    try {
      await S.api.add("tickets", { uid: S.user.uid, name: p.officialName || p.name || "", code: p.code || "", subgroup: p.subgroup || "", type: "other",
        subject: `📤 ملزمة من طالب: ${l.title}`.slice(0, 120),
        body: `${ctx.subjName || ""} · ${KINDS[l.kind] || ""} · ${l.title}\nرفعت ملزمة هالمحاضرة (${title || "ملف"}) — بعدها ما نزلت بالمنصة.\n\nالملف: ${url.split("#")[0]}\nاعتمدها من صفحة المحاضرة: ${location.origin}/#lecture/${l.id}`.slice(0, 2000),
        anonymous: false, status: "open", reply: "", createdAt: NOW });
      vcDrop("tk." + S.user.uid);
      asked.push(l.id); localStorage.setItem(SFK, JSON.stringify(asked.slice(-200)));
    } catch (e) { console.warn("sf ticket", e); }
  };
  const canApprove = () => isStaff() || (canLectures() && !!(S.pub && S.pub.upRelay)); // نفس اللي يرفعون الملازم
  const shortN = (n) => String(n || "").trim().split(/\s+/).slice(0, 2).join(" ");
  const sfCands = () => list.filter((x) => x.type === "note" && (MF.fileInfo(x.url) || {}).h)
    .sort((a, c) => (c.likes || []).length - (a.likes || []).length || (a.createdAt || 0) - (c.createdAt || 0));
  const drawSF = () => {
    const el = $("#lp-sf", b); if (!el) return;
    const C = sfCands().slice(0, 3);
    if (C.length) {
      el.innerHTML = C.map((x) => { const f = MF.fileInfo(x.url), clean = x.url.split("#")[0];
        return `<div class="sf-card">
          <div class="sf-row"><i class="sf-ic k-${f.kind}">${f.kind === "pdf" ? "PDF" : f.kind === "ppt" ? "PPT" : "DOC"}</i>
            <span class="sf-t"><small>📄 ملزمة من طالب · مو رسمية بعد</small><b dir="auto">${esc(x.title || l.title)}</b><em>📤 <bdi>${esc(shortN(x.authorName))}</bdi>${x.createdAt ? " · " + ago(x.createdAt) : ""}${f.size ? ` · <bdi dir="ltr">${MF.sizeTxt(f.size)}</bdi>` : ""}</em></span>
            ${f.kind === "pdf" ? `<button class="sf-go" data-sfo="${esc(clean)}">افتح</button>` : `<a class="sf-go" href="${esc(clean)}" target="_blank" rel="noopener">افتح</a>`}</div>
          ${canApprove() ? `<button class="btn sm primary block sf-ok" data-apr="${esc(x.id)}">✓ اعتمدها كملزمة رسمية</button>` : `<p class="sf-hint">الكادر يراجعها وتصير هي الملزمة الرسمية</p>`}</div>`; }).join("")
        + (sfCands().length > 3 ? `<p class="sf-hint">وأكو ${sfCands().length - 3} ثانية بملاحظات الدفعة</p>` : "");
    } else {
      el.innerHTML = canApprove() ? `<p class="lp-nofile">⏳ ما بيها ملزمة بعد — ارفعها من «📤 رفع ملازم» بصفحة المادة، أو اعتمد ملف يرفعه طالب.</p>`
        : `<div class="sf-ask"><b>⏳ ملزمة هالمحاضرة بعدها ما نزلت</b><p>عندك ملفها؟ ارفعه وكل الدفعة تستفاد بنفس اللحظة، والكادر يعتمده فيصير هو الرسمي باسمك.</p>
          <button class="btn sm primary" id="sf-up">📤 ارفع الملزمة</button></div>`;
    }
    $$("[data-sfo]", el).forEach((x) => (x.onclick = () => openRd(x.dataset.sfo, "PDF")));
    $$("[data-apr]", el).forEach((x) => (x.onclick = () => approve(x.dataset.apr, x)));
    const up = $("#sf-up", el);
    if (up) up.onclick = () => {
      if (needMember()) return;
      draft.hand = true;
      if (tab !== "notes") { tab = "notes"; $$("[data-t]", b).forEach((y) => y.classList.toggle("on", y.dataset.t === "notes")); draw(); }
      const c = $("#cmp", b); if (c) c.scrollIntoView({ behavior: "smooth", block: "start" });
      if (MF.ready()) curPick(); else curShowMf(); // نفس الضغطة تفتح اختيار الملف (أو إذن Google أول مرة)
    };
  };
  // ✓ الاعتماد: ننسخ الملف لدرايف الدفعة (مو رابط الطالب) ← يصير ملف المحاضرة ويا اسمه ← نسد طلبه ونرد عليه
  const approve = async (cid, btn) => {
    const x = list.find((y) => y.id === cid), f = x && MF.fileInfo(x.url); if (!f || !canApprove()) return;
    const was = btn.textContent; btn.disabled = true; btn.textContent = "ينسخ الملف…";
    try {
      const UP = await import("./upload.js");
      if (!UP.canUploadAny()) { toast("أول شي نربط حساب رفع الملازم — وبعدها يكمل الاعتماد وحده"); return UP.connectDrive({ s: l.subject, k: l.kind, c: (l.section || "").trim(), apr: { l: l.id, n: cid } }); }
      const blob = await MF.fetchPublic(f.id);
      const ext = f.kind === "pdf" ? "pdf" : f.kind === "ppt" ? (/openxml/.test(blob.type) ? "pptx" : "ppt") : /openxml/.test(blob.type) ? "docx" : "doc";
      const name = `${String(l.title || x.title || "ملزمة").replace(/[\\/:*?"<>|]+/g, " ").trim().slice(0, 100)}.${ext}`;
      const url = await UP.uploadAny(new File([blob], name, { type: blob.type || "application/octet-stream" }), [ctx.subjName || "مواد", (l.section || "").trim() || "عام"],
        (p) => { btn.textContent = `ينسخ… ${Math.round(p * 100)}%`; });
      const by = shortN(x.authorName);
      const links = [{ label: f.n, url }, ...(l.links || []).filter((y) => y && y.url && y.url !== url)].slice(0, 8);
      await S.api.update(`lectures/${l.id}`, { links, fileAt: NOW, fileBy: by });
      audit("lecture_file_approve", l.id, `${by}: ${l.title}`.slice(0, 200));
      // طلب الطالب: ينسد ويوصله رد (الكادر بس يقرا الطلبات)
      if (isStaff()) try {
        const T = await S.api.query("tickets", { where: [["uid", "==", x.uid]] });
        for (const t of T.filter((t) => t.status !== "closed" && String(t.body || "").includes(`#lecture/${l.id}`)))
          await S.api.update(`tickets/${t.id}`, { status: "closed", reply: "✓ انعتمدت الملزمة اللي رفعتها وصارت هي الرسمية بالمنصة، وعليها اسمك — شكراً إلك 🙏", updatedAt: NOW, repliedAt: NOW, repliedBy: S.user.uid });
      } catch (e) { console.warn("sf close", e); }
      Object.assign(l, { links, fileBy: by, fileAt: Date.now() });
      toast("انعتمدت ✓ صارت الملزمة الرسمية"); ctx.onChange && ctx.onChange();
      openLecturePage(l, ctx); // الصفحة من جديد ويا الملزمة الرسمية
    } catch (e) {
      console.error(e); btn.disabled = false; btn.textContent = was;
      const m = String((e && e.message) || "");
      toast(m === "nodrive" ? "اربط حساب رفع الملازم أول" : /[\u0600-\u06FF]/.test(m) ? m : MF.errText(e) || "تعذر الاعتماد", "err"); // رسالة الوسيط (مثلاً أكبر من 24MB) تبين مثل ما هي
    }
  };

  /* ---------- العرض ---------- */
  const draw = async () => {
    const el = $("#lp-body", b); if (!el) return;
    if (tab === "mine") return drawMine(el);
    if (tab === "videos") return drawVideos(el);
    const items = ordered(list.filter((x) => x.type === "note"));
    el.innerHTML = `${composer()}
      ${canLectures() ? `<button class="btn ghost sm block tg-imp" id="tgimp">✈️ استيراد ملاحظات من التلگرام</button>` : ""}
      ${items.length ? `<div class="feed-h"><b>${items.length} ${items.length === 1 ? "ملاحظة" : "ملاحظات"}</b><div class="seg small feed-s"><button class="seg-b ${sort === "top" ? "on" : ""}" data-s="top">الأفضل</button><button class="seg-b ${sort === "new" ? "on" : ""}" data-s="new">الأحدث</button></div></div>` : ""}
      <div class="clist feed">${items.map(noteCard).join("")}</div>
      ${!items.length ? `<div class="empty lp-empty"><p>ماكو ملاحظات بعد — كون أول واحد يشارك 🙌</p><small>صورة سلايد مهم، صفحة من دفترك، أو أسئلة متوقعة</small></div>` : ""}`;
    bindComposer(el); drawSF();
    $$("[data-s]", el).forEach((x) => (x.onclick = () => { sort = x.dataset.s; LSs("mucom50.lp.sort", sort); draw(); }));
    const ti = $("#tgimp", el); if (ti) ti.onclick = () => import("./tgimport.js").then((m) => m.openTgImport(l, ctx, () => openLecturePage(l, { ...ctx, focus: "notes" })));
    bindCards(el);
  };
  const drawVideos = (el) => {
    const items = ordered(list.filter((x) => x.type === "video"));
    el.innerHTML = `<button class="btn primary-soft block" id="add">${icon.plus.replace(/24/g, "16")} ضيف فيديو شرح</button><div id="addf"></div>
      ${offVids.length ? `<div class="clist">${offVids.map((x) => vidCard({ title: x.label, url: x.url, official: true })).join("")}</div>` : ""}
      <div class="clist">${items.map(vidCard).join("")}</div>
      ${!items.length && !offVids.length ? `<div class="empty lp-empty"><p>ماكو فيديوات بعد</p><small>فيديو يشرحها بشكل حلو؟ ضيف رابطه حتى يستفاد منه الكل</small></div>` : ""}`;
    $("#add", el).onclick = () => openAddVideo(el);
    bindCards(el);
  };
  const noteCard = (x) => {
    const ims = imgsOf(x);
    return `<article class="contrib" data-c="${esc(x.id)}">
    <header><span class="avatar xs">${esc((x.authorName || "?").trim()[0] || "?")}</span><div><strong dir="auto">${esc(x.authorName || "")}</strong><small>${x.src === "telegram" ? "✈️ من التلگرام" : esc(x.subgroup || "")}${x.createdAt ? " · " + ago(x.createdAt) : ""}</small></div></header>
    ${(MF.fileInfo(x.url) || {}).h ? `<span class="c-hand">📄 ملزمة المحاضرة${files.length ? "" : " · مو رسمية بعد"}</span>` : ""}
    ${x.title ? `<h4 dir="auto">${esc(x.title)}</h4>` : ""}
    ${x.body ? `<div class="cbody clamp" dir="auto">${linkify(x.body)}</div>` : ""}
    ${x.media === "img" && safeUrl(x.url) && dId(x.url) ? `<a class="c-img" href="${esc(x.url)}" target="_blank" rel="noopener"><img src="https://drive.google.com/thumbnail?id=${esc(dId(x.url))}&sz=w1000" alt="" loading="lazy"></a>` : ""}
    ${ims.length ? `<div class="c-gal n${ims.length}">${ims.map((id, i) => `<button class="c-gi" data-gi="${i}" data-nimg="${esc(id)}" aria-label="صورة ${i + 1}"><span class="skel"></span></button>`).join("")}</div>` : ""}
    ${x.url && x.media !== "img" ? `<div class="fbtns">${fileBtn({ url: x.url, label: noteLabel(x) })}</div>` : ""}
    ${foot(x)}</article>`;
  };
  const vidCard = (x) => {
    const id = ytId(x.url);
    return `<article class="contrib vid" ${x.id ? `data-c="${esc(x.id)}"` : ""}>
      ${id ? `<button class="yt" data-yt="${esc(id)}" aria-label="تشغيل"><img src="https://i.ytimg.com/vi/${esc(id)}/hqdefault.jpg" alt="" loading="lazy"><i>▶</i></button>` : `<div class="fbtns">${fileBtn({ url: x.url, label: x.title })}</div>`}
      <h4 dir="auto">${esc(x.title || "فيديو شرح")}</h4>
      ${x.official ? `<p class="muted small">من الكادر</p>` : `<p class="muted small">${esc(x.authorName || "")} · ${esc(x.subgroup || "")}${x.body ? " — " + esc(x.body) : ""}</p>`}
      ${x.official ? "" : foot(x)}</article>`;
  };
  const foot = (x) => {
    const L = x.likes || [], mine = L.includes(S.user.uid);
    const canDel = canLectures() || x.uid === S.user.uid;
    return `<footer><button class="like ${mine ? "on" : ""}" data-like="${esc(x.id)}" aria-pressed="${mine}">👍 <span>مفيدة</span>${L.length ? ` · ${L.length}` : ""}</button>
      ${canDel ? `<button class="btn sm ghost danger-t" data-del="${esc(x.id)}">حذف</button>` : ""}</footer>`;
  };
  // الصور تنحمّل لما توصل للشاشة بس، والضغط يفتح المعرض (سحب بين صور نفس الملاحظة)
  let io = null;
  const hydrate = (el) => {
    const load1 = async (x) => {
      const { getNoteImg } = await import("./annimg.js"); const d = await getNoteImg(x.dataset.nimg);
      if (!d) { x.classList.add("gone"); x.innerHTML = `<span>🖼 انحذفت</span>`; return; }
      x.innerHTML = `<img src="${d}" alt="" loading="lazy">`; x.dataset.ok = "1";
    };
    const els = $$("[data-nimg]:not([data-seen])", el); els.forEach((x) => (x.dataset.seen = "1"));
    if (!("IntersectionObserver" in window)) return els.forEach(load1);
    io = io || new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); load1(e.target); } }), { rootMargin: "400px" });
    els.forEach((x) => io.observe(x));
  };
  const bindCards = (el) => {
    hydrate(el);
    $$(".c-gal", el).forEach((g) => (g.onclick = async (e) => {
      const t = e.target.closest(".c-gi"); if (!t) return;
      const { getNoteImg, viewImages } = await import("./annimg.js");
      const srcs = await Promise.all($$(".c-gi", g).map((x) => getNoteImg(x.dataset.nimg)));
      const ok = srcs.filter(Boolean); if (!ok.length) return;
      viewImages(ok, Math.max(0, ok.indexOf(srcs[+t.dataset.gi])));
    }));
    $$(".cbody.clamp", el).forEach((x) => { if (x.scrollHeight > x.clientHeight + 6) x.insertAdjacentHTML("afterend", `<button class="c-more" type="button">اقرأ الكل</button>`); else x.classList.remove("clamp"); });
    $$(".c-more", el).forEach((x) => (x.onclick = () => { x.previousElementSibling.classList.remove("clamp"); x.remove(); }));
    $$("[data-yt]", el).forEach((x) => (x.onclick = () => {
      x.outerHTML = `<div class="yt-frame"><iframe src="https://www.youtube-nocookie.com/embed/${esc(x.dataset.yt)}?autoplay=1&rel=0" title="فيديو" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
    }));
    $$("[data-like]", el).forEach((x) => (x.onclick = async () => {
      const c = list.find((y) => y.id === x.dataset.like); if (!c) return;
      const L = new Set(c.likes || []), had = L.has(S.user.uid);
      had ? L.delete(S.user.uid) : L.add(S.user.uid);
      const prev = c.likes; c.likes = [...L];
      x.classList.toggle("on", !had); x.setAttribute("aria-pressed", !had); x.innerHTML = `👍 <span>مفيدة</span>${c.likes.length ? ` · ${c.likes.length}` : ""}`; if (!had) x.classList.add("pop"), setTimeout(() => x.classList.remove("pop"), 400);
      try { await S.api.update(`lectures/${l.id}/contribs/${c.id}`, { likes: c.likes }); vcDrop("ct." + l.id); }
      catch (e) { console.error(e); c.likes = prev; draw(); toast("تعذر", "err"); }
    }));
    $$("[data-del]", el).forEach((x) => confirmClick(x, async () => {
      const c = list.find((y) => y.id === x.dataset.del);
      try {
        await S.api.del(`lectures/${l.id}/contribs/${x.dataset.del}`); vcDrop("ct." + l.id);
        if (c) { const { dropNoteImg } = await import("./annimg.js"); imgsOf(c).forEach((id) => { S.api.del(`nimg/${id}`).catch(() => {}); dropNoteImg(id); }); }
        if (c && c.uid !== S.user.uid) audit("contrib_delete", l.id, `${c.authorName}: ${c.title || c.body || ""}`.slice(0, 200));
        list = list.filter((y) => y.id !== x.dataset.del); await load(); draw(); toast("انحذف");
      } catch (e) { console.error(e); toast("تعذر الحذف", "err"); }
    }, "متأكد؟"));
  };
  const openAddVideo = (el) => {
    const box = $("#addf", el); if (!box) return;
    if (box.innerHTML) { box.innerHTML = ""; return; }
    box.innerHTML = `<form class="form addc" id="cf">
      <label class="field"><span>رابط الفيديو</span><input name="url" dir="ltr" inputmode="url" required placeholder="https://youtu.be/..."></label>
      <label class="field"><span>العنوان</span><input name="title" maxlength="120" required placeholder="شرح Acute inflammation — Dr. Najeeb"></label>
      <label class="field"><span>ليش تنصح بيه؟ <em>(اختياري)</em></span><input name="body" maxlength="300" placeholder="يشرح الآلية بشكل واضح"></label>
      <p class="muted small">يطلع باسمك (${esc(myName)}) لكل الدفعة. الكادر يحذف أي شي مو مناسب.</p>
      <button class="btn primary block" type="submit">نشر</button></form>`;
    const f = $("#cf", box);
    f.onsubmit = async (e) => {
      e.preventDefault();
      const title = (f.title.value || "").trim(), body = (f.body.value || "").trim(), url = (f.url.value || "").trim();
      if (url && !safeUrl(url)) return toast("الرابط لازم يبدأ بـ https://", "err");
      if (!url || !title) return toast("حط الرابط والعنوان", "err");
      const btn = f.querySelector("[type=submit]"); btn.disabled = true;
      try {
        vcDrop("ct." + l.id);
        await S.api.add(`lectures/${l.id}/contribs`, { type: "video", title, body, url, uid: S.user.uid, authorName: myName, subgroup: me.subgroup || "", likes: [], createdAt: NOW });
        box.innerHTML = ""; await load(); draw(); toast("انتشرت — شكراً 🙏");
      } catch (err) { console.error(err); toast("تعذر النشر", "err"); btn.disabled = false; }
    };
    f.url.focus();
  };
  // ملاحظتي الخاصة: وحدة لكل محاضرة، محد يشوفها غيري، وتنحفظ وحدها
  const drawMine = async (el) => {
    if (mine === null) { try { mine = (await noteGet(l.id)) || { text: "" }; } catch { mine = { text: "" }; } }
    el.innerHTML = `<p class="sec-hint">🔒 ملاحظة خاصة بيك — محد يشوفها غيرك، وتطلعلك بـ«دراستي».</p>
      <textarea id="myn" class="mynote" rows="9" maxlength="5000" dir="auto" placeholder="اكتب شنو تريد تتذكر من هالمحاضرة…">${esc(mine.text || "")}</textarea>
      <p class="muted small" id="mys">${mine.updatedAt ? "آخر حفظ " + ago(mine.updatedAt) : "تنحفظ تلقائياً وانت تكتب"}</p>
      <button class="nb-lib" id="my-lib">📚 مكتبتي — كل ملازمك ودفاترك اللي بتلفونك</button>`;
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

  await load(); draw();
  if (ctx.focus === "notes") setTimeout(() => { const t = $(".lp-comm", b); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); }, 150);
  if (ctx.fileHint) setTimeout(() => { const c = $("#cmp-pl", b); if (c) c.classList.add("pulse"); }, 400); // رجعنا من إذن Google: الزر ينبض
  if (ctx.approve) setTimeout(() => { const x = $(`[data-apr="${ctx.approve}"]`, b); if (x) approve(ctx.approve, x); }, 300); // رجعنا من ربط حساب الرفع: يكمل الاعتماد
}
