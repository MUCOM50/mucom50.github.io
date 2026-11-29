// ▶️ شرح يوتيوب لكل محاضرة: المساعد يبحث فعلياً بيوتيوب (Google Search) عن شرح للموضوع، ونتأكد من كل فيديو قبل ما نعرضه
// الكادر يقدر «يقرا الملف» (المساعد يطلع مواضيع الملزمة) و«يثبّت» أحسن الفيديوات حتى تطلع للكل بدون ما يصرف أحد من حصته
import { NOW } from "./data.js";
import { S, isStaff, audit } from "./state.js";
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

async function aiFind(l, subjName) {
  const { geminiRaw, aiReady, useQuota } = await import("./ai.js");
  if (!(await aiReady())) throw new Error("المساعد الذكي مو مفعّل بعد");
  if (!isStaff()) useQuota();
  const topic = [l.title, l.section, subjName].filter(Boolean).join(" — ");
  const prompt = `Find the best English YouTube videos that explain this medical school lecture for 3rd-year medical students (pathology, pharmacology, microbiology, etc.).
Lecture: ${topic}
${(l.topics || []).length ? "Main topics inside the lecture file: " + l.topics.join("; ") : ""}
Search YouTube now. Prefer well-known medical educators (Ninja Nerd, Osmosis, Armando Hasudungan, Dr. Najeeb, Dirty Medicine, Pathoma-style, MedCram, Khan Academy Medicine, Lecturio) and videos that match the exact topic, not just the general subject.
Return 4 to 6 videos, one per line, exactly in this format:
https://www.youtube.com/watch?v=VIDEO_ID | video title | channel | why it fits (Arabic, max 8 words)
Only real URLs you found in search results. No other text.`;
  const out = await geminiRaw([{ role: "user", parts: [{ text: prompt }] }], "You are a careful research assistant. Never invent YouTube links.", { search: true, max: 1500 });
  const seen = new Set(), vids = [];
  out.split("\n").forEach((line) => {
    const id = ytId(line); if (!id || seen.has(id)) return; seen.add(id);
    const p = line.split("|").map((x) => x.trim());
    vids.push({ id, t: (p[1] || "").slice(0, 140), ch: (p[2] || "").slice(0, 60), why: (p[3] || "").slice(0, 80) });
  });
  const ok = await Promise.all(vids.map((v) => checkVid(v.id)));
  return vids.filter((_, i) => ok[i]).slice(0, 6);
}

// المساعد يقرا ملف المحاضرة ويطلع مواضيعها وكلمات بحث دقيقة (للكادر — تنحفظ بالمحاضرة للكل)
async function readFile(l, blob) {
  const { geminiRaw, aiReady } = await import("./ai.js");
  if (!(await aiReady())) throw new Error("فعّل المساعد الذكي من الإعدادات أول");
  if (blob.size > 18 * 1048576) throw new Error("الملف أكبر من 18MB");
  const b64 = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(blob); });
  const out = await geminiRaw([{ role: "user", parts: [{ inlineData: { mimeType: "application/pdf", data: b64 } }, { text: `This is a medical lecture handout titled "${l.title}". List its 3-7 main topics (short English phrases as used in textbooks) and 3 precise YouTube search queries a student would use to find an explanation of exactly this content. JSON: {"topics":["..."],"queries":["..."]}` }] }],
    "Reply with JSON only.", { json: true, max: 600 });
  const j = JSON.parse(out.replace(/^```json|```$/g, "").trim());
  return { topics: (j.topics || []).map(String).slice(0, 7), yq: (j.queries || []).map(String).slice(0, 4) };
}

export async function openYouTube(l, ctx = {}) {
  const subjName = ctx.subjName || "";
  const official = (l.links || []).filter((x) => ytId(x.url)).map((x) => ({ id: ytId(x.url), t: x.label, ch: "من الكادر" }));
  let pinned = [...official, ...(l.ytv || []).filter((v) => !official.some((o) => o.id === v.id))];
  let found = (LS(KEY(l.id)) || {}).t > Date.now() - WEEK ? LS(KEY(l.id)).v : null;
  const b = openSheet(`<div class="yts"></div>`, "full");
  const card = (v, pin) => `<article class="ytc">
    <button class="yt" data-play="${esc(v.id)}" aria-label="تشغيل"><img src="https://i.ytimg.com/vi/${esc(v.id)}/mqdefault.jpg" alt="" loading="lazy"><i>▶</i></button>
    <div class="ytc-m"><strong dir="auto">${esc(v.t || "فيديو شرح")}</strong><small dir="auto">${esc(v.ch || "")}${v.why ? ` · ${esc(v.why)}` : ""}</small>
      <div class="ytc-a"><a class="lnk" href="https://www.youtube.com/watch?v=${esc(v.id)}" target="_blank" rel="noopener">افتح بيوتيوب ↗</a>
      ${isStaff() ? (pin ? `<button class="lnk danger-t" data-unpin="${esc(v.id)}">إلغاء التثبيت</button>` : `<button class="lnk" data-pin="${esc(v.id)}">📌 ثبّته للكل</button>`) : ""}</div></div></article>`;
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
      ${isStaff() ? `<div class="yt-staff"><h3>للكادر</h3><div class="row-actions"><button class="btn sm" id="yt-read">📄 خلي المساعد يقرا الملف</button><button class="btn sm ghost" id="yt-add">🔗 ثبّت رابط</button></div>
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
      const btn = e.currentTarget; btn.disabled = true; btn.textContent = "يدوّر… (ثواني)";
      try { found = await aiFind(l, subjName); LS(KEY(l.id), { t: Date.now(), v: found }); draw(); if (!found.length) toast("ما لگيت فيديوات مضمونة", "err"); }
      catch (err) { console.error(err); toast(err.message === "daily" ? "خلصت حصة المساعد اليوم 🌙" : String(err.message || "تعذر").slice(0, 100), "err"); btn.disabled = false; btn.textContent = "دوّر"; }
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
        const r = await readFile(l, blob); await save(r, "قرا الملف ✓ — هسة البحث أدق"); found = null; draw();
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
