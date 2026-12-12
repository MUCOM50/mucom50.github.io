// ▶️ شرح يوتيوب لكل محاضرة: المساعد يبحث فعلياً بيوتيوب (Google Search) عن شرح للموضوع، ونتأكد من كل فيديو قبل ما نعرضه
// الكادر يقدر «يقرا الملف» (المساعد يطلع مواضيع الملزمة) و«يثبّت» أحسن الفيديوات حتى تطلع للكل بدون ما يصرف أحد من حصته
import { NOW } from "./data.js";
import { needNet, isOff } from "./net.js";
import { S, isStaff, audit, needMember } from "./state.js";
import { $, $$, esc, toast, openSheet, numLabel } from "./ui.js";
import { ytId } from "./lecture.js";

const KEY = (id) => "mucom50.yt." + id;
const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
const WEEK = 7 * 864e5;
const ytSearch = (q) => "https://www.youtube.com/results?search_query=" + encodeURIComponent(q);

// كلمات البحث: من مواضيع الملزمة (إذا الكادر خلّى المساعد يقراها) أو من العنوان والقسم
export function queriesFor(l, subjName = "") {
  const base = String(l.title || "").replace(/\b(lec(ture)?|lab|محاضرة|مختبر)\s*\d+(\s*[+–-]\s*\d+)?\b/gi, "").replace(/\s+/g, " ").trim();
  const sec = (l.section || "").trim();
  const eng = /[a-z]/i.test(subjName) ? subjName : "";
  const out = [];
  (l.yq || []).forEach((x) => out.push(x));
  if (!out.length) {
    out.push([base, sec && !base.toLowerCase().includes(sec.toLowerCase()) ? sec : "", eng].filter(Boolean).join(" ").trim());
    (l.topics || []).slice(0, 3).forEach((t) => out.push(`${t} ${eng}`.trim()));
    if (base) out.push(`${base} lecture explained`);
  }
  return [...new Set(out.filter((x) => x && x.length > 2))].slice(0, 5);
}

// نتأكد إن الفيديو موجود فعلاً: صورة الفيديو المصغرة ترجع خطأ (أو صورة رمادية 120px) إذا الرابط وهمي
const checkVid = (id) => new Promise((res) => {
  const im = new Image(); const t = setTimeout(() => res(false), 6000);
  im.onload = () => { clearTimeout(t); res(im.naturalWidth > 120); };
  im.onerror = () => { clearTimeout(t); res(false); };
  im.src = `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
});

// البحث: (1) YouTube Data API إذا اكو مفتاح — نتائج حقيقية 100% ويرتبها المساعد  (2) بحث Google داخل Gemini  (3) إذا ما زبط: نبين السبب
async function ytApi(key, q) {
  const u = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoCategoryId=27&maxResults=12&videoEmbeddable=true&relevanceLanguage=en&safeSearch=strict&q=${encodeURIComponent(q)}&key=${encodeURIComponent(key)}`;
  const r = await fetch(u); const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error("yt:" + ((j.error && j.error.message) || r.status));
  return (j.items || []).map((x) => ({ id: x.id && x.id.videoId, t: (x.snippet.title || "").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").slice(0, 140), ch: (x.snippet.channelTitle || "").slice(0, 60) })).filter((v) => v.id);
}
async function aiFind(l, subjName) {
  const m = await import("./ai.js");
  if (!(await m.aiReady())) throw new Error("المساعد الذكي مو مفعّل بعد");
  if (!isStaff()) m.useQuota();
  const topic = [l.title, l.section, subjName].filter(Boolean).join(" — ");
  const key = await m.ytKey();
  if (key) {
    const qs = queriesFor(l, subjName).slice(0, 1); // بحث واحد = 100 وحدة من حصة YouTube اليومية (10,000)
    const lists = await Promise.all(qs.map((q) => ytApi(key, q).catch((e) => { console.error(e); return null; })));
    if (lists.every((x) => x === null)) throw new Error("مفتاح YouTube ما اشتغل — تأكد إن YouTube Data API v3 مفعّل وإن المفتاح مقيّد على موقع المنصة");
    const seen = new Set(), all = [];
    lists.flat().filter(Boolean).forEach((v) => { if (!seen.has(v.id)) { seen.add(v.id); all.push(v); } });
    if (!all.length) return [];
    // المساعد يختار الأنسب للموضوع (بدون ما يخترع — يختار من القائمة بس)
    try {
      const out = await m.geminiRaw([{ role: "user", parts: [{ text: `Lecture for 3rd-year medical students: ${topic}${(l.topics || []).length ? "\nTopics: " + l.topics.join("; ") : ""}
Candidate YouTube videos:\n${all.map((v, i) => `${i}. ${v.t} — ${v.ch}`).join("\n")}
Pick the 3-6 best that explain exactly this lecture (prefer reputable medical educators, skip unrelated/short/clickbait). JSON: {"pick":[{"i":0,"why":"سبب قصير بالعراقي"}]}` }] }], "Reply with JSON only.", { json: true, max: 600 });
      const p = JSON.parse(out.replace(/^```json|```$/g, "").trim()).pick || [];
      const res = p.filter((x) => all[x.i]).map((x) => ({ ...all[x.i], why: String(x.why || "").slice(0, 80) }));
      if (res.length) return res.slice(0, 6);
    } catch (e) { console.error(e); }
    return all.slice(0, 6);
  }
  let out;
  try {
    out = await m.geminiRaw([{ role: "user", parts: [{ text: `Find the best English YouTube videos that explain this medical school lecture for 3rd-year medical students.
Lecture: ${topic}
${(l.topics || []).length ? "Main topics inside the lecture file: " + l.topics.join("; ") : ""}
Search YouTube now. Prefer well-known medical educators (Ninja Nerd, Osmosis, Armando Hasudungan, Dr. Najeeb, Dirty Medicine, MedCram, Khan Academy Medicine, Lecturio) and videos that match the exact topic.
Return 4 to 6 videos, one per line, exactly:
https://www.youtube.com/watch?v=VIDEO_ID | video title | channel | why it fits (Arabic, max 8 words)
Only real URLs you found in search results. No other text.` }] }], "You are a careful research assistant. Never invent YouTube links.", { search: true, max: 1500 });
  } catch (e) {
    console.error(e);
    const err = new Error("nosearch"); err.detail = e.message; throw err;
  }
  const seen = new Set(), vids = [];
  out.split("\n").forEach((line) => {
    const id = ytId(line); if (!id || seen.has(id)) return; seen.add(id);
    const p = line.split("|").map((x) => x.trim());
    vids.push({ id, t: (p[1] || "").slice(0, 140), ch: (p[2] || "").slice(0, 60), why: (p[3] || "").slice(0, 80) });
  });
  const ok = await Promise.all(vids.map((v) => checkVid(v.id)));
  return vids.filter((_, i) => ok[i]).slice(0, 6);
}

export async function openYouTube(l, ctx = {}) {
  if (needNet("يوتيوب")) return; // 📴
  const subjName = ctx.subjName || "";
  const official = (l.links || []).filter((x) => ytId(x.url)).map((x) => ({ id: ytId(x.url), t: x.label, ch: "من الكادر" }));
  let pinned = [...official, ...(l.ytv || []).filter((v) => !official.some((o) => o.id === v.id))];
  let found = (LS(KEY(l.id)) || {}).t > Date.now() - WEEK ? LS(KEY(l.id)).v : null;
  const b = openSheet(`<div class="yts"></div>`, "full");
  const card = (v, pin) => `<article class="ytc">
    <button class="yt" data-play="${esc(v.id)}" aria-label="تشغيل"><img src="https://i.ytimg.com/vi/${esc(v.id)}/mqdefault.jpg" alt="" loading="lazy"><i>▶</i></button>
    <div class="ytc-m"><strong dir="auto">${esc(v.t || "فيديو شرح")}</strong><small dir="auto">${esc(v.ch || "")}${v.why ? ` · ${esc(v.why)}` : ""}</small>
      <div class="ytc-a"><a class="lnk" href="https://www.youtube.com/watch?v=${esc(v.id)}" target="_blank" rel="noopener">افتح بيوتيوب ↗</a>
      ${isStaff() && !l.virtual ? (pin ? `<button class="lnk danger-t" data-unpin="${esc(v.id)}">إلغاء التثبيت</button>` : `<button class="lnk" data-pin="${esc(v.id)}">📌 ثبّته للكل</button>`) : ""}</div></div></article>`;
  const draw = () => {
    const qs = queriesFor(l, subjName);
    $(".yts", b).innerHTML = `<p class="muted small" dir="auto">${esc(subjName)}${l.section ? " · " + esc(l.section) : ""}${l.number ? " · محاضرة " + esc(numLabel(l)) : ""}</p>
      <h2 class="yts-h"><span class="yt-logo">▶</span> شرح يوتيوب</h2><p class="muted" dir="auto">${esc(l.title)}</p>
      ${pinned.length ? `<h3 class="mt">📌 مختارة لهالمحاضرة</h3><div class="ytl">${pinned.map((v) => card(v, !official.some((o) => o.id === v.id))).join("")}</div>` : ""}
      <div class="yt-ai"><div><strong>✨ خلي المساعد يدوّر</strong><small>يبحث بيوتيوب عن شرح لنفس موضوع الملزمة${(l.topics || []).length ? " (قاري الملف ✓)" : ""}، ويتأكد إن الفيديوات موجودة فعلاً</small></div>
        <button class="btn primary" id="yt-ai">${found ? "دوّر مرة ثانية" : "دوّر"}</button></div>
      <div id="yt-found">${found ? (found.length ? `<div class="ytl">${found.filter((v) => !pinned.some((p) => p.id === v.id)).map((v) => card(v, false)).join("")}</div>` : `<p class="muted small">ما لگيت فيديوات مضمونة — جرّب البحث المباشر تحت.</p>`) : ""}</div>
      ${(l.topics || []).length ? `<div class="yt-topics"><small>مواضيع الملزمة:</small>${l.topics.map((t) => `<span dir="ltr">${esc(t)}</span>`).join("")}</div>` : ""}
      <h3 class="mt">🔎 بحث مباشر بيوتيوب</h3><div class="yt-q">${qs.map((q) => `<a href="${esc(ytSearch(q))}" target="_blank" rel="noopener" dir="ltr">${esc(q)} ↗</a>`).join("")}</div>
      ${isStaff() && !l.virtual ? `<div class="yt-staff"><h3>للكادر</h3><div class="row-actions"><button class="btn sm" id="yt-read">📄 خلي المساعد يقرا الملف</button><button class="btn sm ghost" id="yt-add">🔗 ثبّت رابط</button></div>
        <p class="muted small">قراءة الملف تطلع مواضيع الملزمة وكلمات بحث دقيقة وتنحفظ للكل. التثبيت يخلي الفيديو يطلع لكل الطلبة بدون بحث.</p></div>` : ""}
      <p class="muted small mt">الفيديوات من يوتيوب ومو بديل عن الملزمة — المرجع هو محاضرة الدكتور.</p>`;
    bind();
  };
  const save = async (patch, msg) => {
    await S.api.update(`lectures/${l.id}`, { ...patch, updatedAt: NOW });
    Object.assign(l, patch); ctx.onChange && ctx.onChange(l); toast(msg);
  };
  const bind = () => {
    $$("[data-play]", b).forEach((x) => (x.onclick = () => { x.outerHTML = `<div class="yt-frame"><iframe src="https://www.youtube-nocookie.com/embed/${esc(x.dataset.play)}?autoplay=1&rel=0" title="فيديو" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`; }));
    $("#yt-ai", b).onclick = async (e) => {
      if (needMember()) return;
      const btn = e.currentTarget; btn.disabled = true; btn.textContent = "يدوّر… (ثواني)";
      try { found = await aiFind(l, subjName); LS(KEY(l.id), { t: Date.now(), v: found }); draw(); if (!found.length) toast("ما لگيت فيديوات مضمونة", "err"); }
      catch (err) {
        console.error(err);
        if (err.message === "nosearch") {
          $("#yt-found", b).innerHTML = `<div class="yt-note"><b>البحث التلقائي بعده مو متاح</b><p class="small">${isStaff() ? "مفتاح Gemini المجاني ما يسمح بالبحث بـ Google. الحل: ضيف «مفتاح YouTube Data API» بالإدارة ← الإعدادات ← المساعد الذكي (مجاني، ~100 بحث باليوم، والنتائج تنحفظ). لحد ذاك استخدم البحث المباشر تحت، وثبّت الفيديو الحلو بـ «🔗 ثبّت رابط»." : "الكادر راح يفعّله قريباً. هسة استخدم البحث المباشر تحت 👇"}</p>${isStaff() ? `<small dir="ltr">${esc(String(err.detail || "").slice(0, 140))}</small>` : ""}</div>`;
        } else toast(err.message === "daily" ? "خلصت حصة المساعد اليوم 🌙" : String(err.message || "تعذر").slice(0, 140), "err");
        btn.disabled = false; btn.textContent = "دوّر";
      }
    };
    $$("[data-pin]", b).forEach((x) => (x.onclick = async () => {
      const v = (found || []).find((y) => y.id === x.dataset.pin); if (!v) return;
      try { const ytv = [...(l.ytv || []).filter((y) => y.id !== v.id), { id: v.id, t: v.t, ch: v.ch }].slice(-8); await save({ ytv }, "انثبّت للكل 📌"); pinned = [...official, ...ytv]; audit("yt_pin", l.id, v.t); draw(); }
      catch (err) { console.error(err); toast("تعذر", "err"); }
    }));
    $$("[data-unpin]", b).forEach((x) => (x.onclick = async () => {
      try { const ytv = (l.ytv || []).filter((y) => y.id !== x.dataset.unpin); await save({ ytv }, "انشال"); pinned = [...official, ...ytv]; draw(); }
      catch { toast("تعذر", "err"); }
    }));
    const rd = $("#yt-read", b); if (rd) rd.onclick = async () => {
      rd.disabled = true; rd.textContent = "جاري القراءة…";
      try {
        const up = await import("./upload.js");
        const fid = (l.links || []).map((x) => up.driveFileId(x.url)).find(Boolean);
        let blob = null;
        if (fid && up.driveReady()) blob = await up.driveFetch(fid).catch(() => null);
        if (!blob) blob = await pickPdf();
        if (!blob) { rd.disabled = false; rd.textContent = "📄 خلي المساعد يقرا الملف"; return; }
        const ax = await import("./lecai.js"); const d = await ax.digestPdf(l, blob); await ax.saveDigest(l, d);
        toast("قرا الملف ✓ — البحث أدق، والمساعد الدراسي صار جاهز"); ctx.onChange && ctx.onChange(l); found = null; draw();
      } catch (err) { console.error(err); toast(String(err.message || "تعذر").slice(0, 100), "err"); rd.disabled = false; rd.textContent = "📄 خلي المساعد يقرا الملف"; }
    };
    const ad = $("#yt-add", b); if (ad) ad.onclick = async () => {
      const u = prompt("رابط فيديو يوتيوب"); const id = ytId(u); if (!id) return u && toast("مو رابط يوتيوب", "err");
      const t = prompt("عنوان الفيديو (اختياري)") || "فيديو شرح";
      try { const ytv = [...(l.ytv || []).filter((y) => y.id !== id), { id, t: t.slice(0, 140), ch: "" }].slice(-8); await save({ ytv }, "انثبّت 📌"); pinned = [...official, ...ytv]; draw(); } catch { toast("تعذر", "err"); }
    };
  };
  draw();
}
const pickPdf = () => new Promise((res) => {
  toast("الملف مو مرفوع من المنصة بهالجلسة — اختاره من تلفونك");
  const i = document.createElement("input"); i.type = "file"; i.accept = "application/pdf";
  i.onchange = () => res(i.files[0] || null); addEventListener("focus", () => setTimeout(() => !i.files.length && res(null), 800), { once: true }); i.click();
});

/* ---------- 🔎 بحث يوتيوب من الصفحة الرئيسية — بس مواضيع الملازم ---------- */
// الطالب يكتب، ونطابق كلامه ويه عناوين المحاضرات وأقسامها ومواضيع الملف. البحث بيوتيوب ينفتح بس إذا اكو تطابق
// (ما نبحث عن أغاني 😄) — وبيوتيوب نفسه نقيّد على فئة Education
const nz = (x) => String(x || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export async function openYtSearch() {
  if (needNet("بحث يوتيوب")) return; // 📴
  const { getSubjects, getLecturesIn, currentStage } = await import("./state.js");
  const b = openSheet(`<div class="yss"><h2 class="yts-h"><span class="yt-logo">▶</span> شرح يوتيوب</h2>
    <p class="muted small">ابحث عن أي موضوع من ملازمك — Cell injury، Beta blockers، Malaria…</p>
    <div class="search">${'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'}<input id="ys-q" type="search" placeholder="اكتب موضوع من الملازم…" dir="auto" autocomplete="off"></div>
    <div id="ys-r"><div class="skel"></div></div></div>`, "full");
  const subs = (await getSubjects().catch(() => [])).filter((x) => x.stage === currentStage());
  const name = (id) => (subs.find((x) => x.id === id) || {}).name || "";
  const lecs = (await getLecturesIn(subs.map((x) => x.id)).catch(() => [])).map((l) => ({ l, hay: nz(`${l.title} ${l.section || ""} ${(l.topics || []).join(" ")} ${name(l.subject)}`) }));
  const R = $("#ys-r", b), inp = $("#ys-q", b);
  const draw = () => {
    const q = nz(inp.value), ws = q.split(" ").filter((w) => w.length > 1);
    if (!ws.length) {
      const pinned = lecs.filter((x) => (x.l.ytv || []).length).slice(0, 8);
      R.innerHTML = `<div class="ys-hint"><b>🎓 بس مواضيع المنهج</b><small>البحث مربوط بملازم الدفعة، حتى تطلع فيديوات شرح مضمونة للمحاضرة نفسها.</small></div>
        ${pinned.length ? `<h3 class="mt">📌 فيديوات مثبتة من الكادر</h3>${pinned.map(row).join("")}` : ""}
        <h3 class="mt">المواد</h3><div class="chips">${subs.map((s) => `<button class="chip" data-sub="${esc(s.name)}" dir="auto">${esc(s.name)}</button>`).join("")}</div>`;
    } else {
      const hits = lecs.map((x) => ({ ...x, sc: ws.filter((w) => x.hay.includes(w)).length })).filter((x) => x.sc === ws.length || (ws.length > 2 && x.sc >= ws.length - 1))
        .sort((a, c) => c.sc - a.sc || ((c.l.ytv || []).length - (a.l.ytv || []).length)).slice(0, 25);
      const best = hits[0];
      R.innerHTML = hits.length ? `${best && best.sc === ws.length && !nz(best.l.title).includes(q) ? `<button class="ys-free" id="ys-free"><span class="yt-logo">▶</span><span><strong dir="auto">ابحث «${esc(inp.value.trim())}»</strong><small dir="auto">ضمن ${esc(best.l.section || best.l.title)} · ${esc(name(best.l.subject))}</small></span></button>` : ""}
        <h3 class="mt">محاضرات بهالموضوع (${hits.length})</h3>${hits.map(row).join("")}`
        : `<div class="empty"><p>ما لگيت هالموضوع بملازم الدفعة 🤔</p><p class="muted small">جرّب اسم الموضوع بالإنكليزي مثل اللي بالملزمة. إذا تبحث عن شي برا المنهج، هذا المكان مو إله 😄</p></div>`;
      const fr = $("#ys-free", R); if (fr) fr.onclick = () => {
        const l = best.l, text = inp.value.trim().slice(0, 80);
        openYouTube({ id: "q_" + nz(text).replace(/ /g, "_").slice(0, 40), virtual: true, title: text, section: l.section || "", subject: l.subject, links: [], ytv: [] }, { subjName: name(l.subject) });
      };
    }
    $$("[data-yl]", R).forEach((x) => (x.onclick = () => { const it = lecs.find((y) => y.l.id === x.dataset.yl); if (it) openYouTube(it.l, { subjName: name(it.l.subject) }); }));
    $$("[data-sub]", R).forEach((x) => (x.onclick = () => { inp.value = x.dataset.sub; draw(); }));
  };
  const row = (x) => `<button class="ys-row" data-yl="${esc(x.l.id)}"><span class="yt-logo">▶</span><span class="ys-m"><strong dir="auto">${esc(x.l.title)}</strong><small dir="auto">${esc(name(x.l.subject))}${x.l.section ? " · " + esc(x.l.section) : ""}${x.l.number ? " · " + esc(numLabel(x.l)) : ""}</small></span>${(x.l.ytv || []).length ? `<em>📌 ${(x.l.ytv || []).length}</em>` : ""}</button>`;
  let t; inp.oninput = () => { clearTimeout(t); t = setTimeout(draw, 150); };
  draw(); setTimeout(() => inp.focus(), 250);
}
