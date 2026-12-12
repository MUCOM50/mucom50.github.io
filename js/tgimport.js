// ✈️ استيراد ملاحظات الطلبة من التلگرام لمحاضرة: لصق رسائل، صور/فيديوات/ملفات، أو ملف تصدير التلگرام (result.json)
// المساعد يرتّبها لملاحظات مرتبة (بدون ما يخترع شي)، الكادر يراجع، وبعدها الملفات تنرفع على Drive الدفعة وتنشر بالمحاضرة
import { NOW } from "./data.js";
import { needNet, isOff } from "./net.js";
import { S, audit } from "./state.js";
import { $, $$, esc, toast, openSheet } from "./ui.js";

const MB = 1048576;
const isImg = (f) => /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|heic)$/i.test(f.name);
const isVid = (f) => /^video\//.test(f.type) || /\.(mp4|mov|mkv|webm)$/i.test(f.name);
const b64 = (f) => new Promise((r, j) => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(",")[1]); fr.onerror = j; fr.readAsDataURL(f); });
const plain = (t) => (Array.isArray(t) ? t.map((x) => (typeof x === "string" ? x : x.href ? `${x.text} (${x.href})` : x.text || "")).join("") : String(t || ""));

// تصدير التلگرام (Telegram Desktop ← Export chat history ← JSON)
function fromExport(j, files) {
  const byName = new Map(files.map((f, i) => [f.name.toLowerCase(), i]));
  return (j.messages || []).filter((m) => m.type === "message").map((m) => {
    const media = [m.photo, m.file, m.thumbnail].filter(Boolean).map((p) => byName.get(String(p).split("/").pop().toLowerCase())).filter((x) => x !== undefined);
    return { from: m.from || m.actor || "", at: m.date || "", text: plain(m.text).trim(), media };
  }).filter((m) => m.text || m.media.length);
}

export function openTgImport(l, ctx = {}, onDone = () => {}) {
  if (needNet("الاستيراد من تيليگرام")) return; // 📴
  let files = [], exp = null;
  const b = openSheet(`<div class="form tgi"><h2>✈️ استيراد من التلگرام</h2><p class="muted small" dir="auto">${esc(l.title)}${l.section ? " · " + esc(l.section) : ""}</p>
    <p class="muted small">انسخ رسائل الطلبة من التلگرام والصقها، وضيف الصور والفيديوات والملفات اللي بيها. المساعد يرتّبها لملاحظات مرتبة لهالمحاضرة — يحافظ على كلام الطلبة كما هو، وإنت تراجع قبل النشر.</p>
    <label class="field"><span>الرسائل <em>(اختياري — انسخ وحدة أو كلها من المحادثة)</em></span><textarea id="tg-t" rows="8" dir="auto" placeholder="أحمد علي, [30.11.26 18:40]&#10;ملخص المحاضرة: …&#10;&#10;زينب, [30.11.26 18:52]&#10;https://youtu.be/…"></textarea></label>
    <label class="btn file-btn block">🖼 صور / فيديوات / ملفات${" "}<input type="file" id="tg-f" multiple accept="image/*,video/*,application/pdf,.ppt,.pptx,.doc,.docx,.json" hidden></label>
    <p class="muted small" id="tg-fn"></p>
    <details class="si-paste"><summary>عندك تصدير كامل من التلگرام؟</summary><p class="muted small">من Telegram Desktop: المحادثة ← ⋮ ← Export chat history ← Format: <b>JSON</b>. بعدها اختار ملف <b>result.json</b> ويا الصور اللي بفولدر photos من زر الملفات فوك — المنصة تربط كل صورة برسالتها.</p></details>
    <button class="btn primary block" id="tg-go" disabled>✨ رتّبها بالمساعد</button>
    <div id="tg-res"></div></div>`, "full");
  const ready = () => { $("#tg-go", b).disabled = !($("#tg-t", b).value.trim() || files.length || exp); };
  $("#tg-t", b).oninput = ready;
  $("#tg-f", b).onchange = async (e) => {
    const add = [...e.target.files]; e.target.value = "";
    for (const f of add) {
      if (/\.json$/i.test(f.name)) { try { exp = JSON.parse(await f.text()); toast(`انقرا التصدير: ${(exp.messages || []).length} رسالة`); } catch { toast("ملف JSON مو صالح", "err"); } continue; }
      files.push(f);
    }
    const mb = files.reduce((a, f) => a + f.size, 0) / MB;
    $("#tg-fn", b).textContent = `${files.length} ملف (${files.filter(isImg).length} صورة · ${files.filter(isVid).length} فيديو) · ${mb.toFixed(1)} MB${exp ? " · + تصدير التلگرام" : ""}`;
    ready();
  };

  $("#tg-go", b).onclick = async () => {
    const btn = $("#tg-go", b); btn.disabled = true; btn.textContent = "المساعد يقرا ويرتّب…";
    try {
      const { geminiRaw, aiReady } = await import("./ai.js");
      if (!(await aiReady())) throw new Error("فعّل المساعد الذكي من الإعدادات أول");
      const msgs = exp ? fromExport(exp, files) : [];
      const used = new Set(msgs.flatMap((m) => m.media));
      const free = files.map((f, i) => i).filter((i) => !used.has(i));
      const list = files.map((f, i) => `[M${i}] ${isImg(f) ? "image" : isVid(f) ? "video" : "file"}: ${f.name}`).join("\n");
      const text = [
        $("#tg-t", b).value.trim() && `PASTED MESSAGES:\n${$("#tg-t", b).value.trim().slice(0, 30000)}`,
        msgs.length && `EXPORTED MESSAGES:\n${msgs.slice(-400).map((m) => `— ${m.from} [${m.at}]: ${m.text.slice(0, 1500)}${m.media.length ? " " + m.media.map((x) => `[M${x}]`).join(" ") : ""}`).join("\n").slice(0, 40000)}`,
        files.length && `ATTACHED FILES:\n${list}${free.length ? `\n(not linked to a message: ${free.map((x) => "M" + x).join(", ")})` : ""}`
      ].filter(Boolean).join("\n\n");
      // الصور نرسلها للمساعد حتى يفهم محتواها (لحد 8 صور صغيرة)
      const parts = [];
      let budget = 14 * MB;
      for (const [i, f] of files.entries()) {
        if (!isImg(f) || f.size > 4 * MB || budget - f.size < 0 || parts.length >= 8) continue;
        budget -= f.size; parts.push({ text: `[M${i}]` }, { inlineData: { mimeType: f.type || "image/jpeg", data: await b64(f) } });
      }
      parts.push({ text: `${text}\n\nLecture: "${l.title}"${l.section ? ` | section: ${l.section}` : ""} | subject: ${ctx.subjName || ""}.
Turn this Telegram content (shared by students) into clean study notes for THIS lecture only.
Rules:
- Keep the students' own content and wording (fix obvious typos only). NEVER add facts that are not in the messages/images.
- Merge consecutive messages from the same person on the same point into one note. Drop greetings, thanks, questions without answers, stickers and off-topic chat.
- A YouTube or video link → type "video" with that url. A shared file/image → attach it via "media": ["M3", ...]. Other links → put the main one in "url".
- "title": short (≤ 60 chars), Arabic or English as in the content. "body": ≤ 2500 chars, can be "" if the note is just a file/link. "author": the student's name if visible, else "".
- If an image is a handwritten/slide note, write a 1-line description of it in body.
JSON only: {"notes":[{"type":"note","title":"","body":"","url":"","author":"","media":[]}]}` });
      const out = await geminiRaw([{ role: "user", parts }], "You organise student-shared study material. Reply with JSON only.", { json: true, max: 9000 });
      let j; try { j = JSON.parse(out.replace(/^```(?:json)?|```$/g, "").trim()); } catch { const m = out.match(/\{[\s\S]*\}/); j = JSON.parse(m ? m[0] : "{}"); }
      const notes = (j.notes || []).map((n) => ({ type: n.type === "video" ? "video" : "note", title: String(n.title || "").slice(0, 110), body: String(n.body || "").slice(0, 2800), url: /^https:\/\/\S+$/.test(n.url || "") ? String(n.url).slice(0, 480) : "", author: String(n.author || "").slice(0, 60),
        media: [...new Set((n.media || []).map((x) => +String(x).replace(/\D/g, "")).filter((x) => files[x]))], on: true }))
        .filter((n) => n.body || n.url || n.media.length);
      // ملفات ما انربطت بأي ملاحظة → ملاحظة لكل ملف حتى ما تضيع
      const linked = new Set(notes.flatMap((n) => n.media));
      files.forEach((f, i) => { if (!linked.has(i)) notes.push({ type: isVid(f) ? "video" : "note", title: isVid(f) ? f.name.replace(/\.[^.]+$/, "").slice(0, 60) || "فيديو" : "", body: "", url: "", author: "", media: [i], on: true }); });
      if (!notes.length) throw new Error("ما طلعت ملاحظات — تأكد من المحتوى");
      review(notes);
    } catch (e) { console.error(e); toast(String(e.message || "تعذر").slice(0, 120), "err"); }
    finally { btn.disabled = false; btn.textContent = "✨ رتّبها مرة ثانية"; }
  };

  const urls = new Map();
  const thumb = (i) => { const f = files[i]; if (!f) return ""; if (isImg(f)) { if (!urls.has(i)) urls.set(i, URL.createObjectURL(f)); return `<img src="${urls.get(i)}" alt="">`; } return `<span class="tg-fi">${isVid(f) ? "🎬" : "📄"}<small>${esc(f.name.slice(0, 24))}</small></span>`; };
  const review = (notes) => {
    const R = $("#tg-res", b);
    const draw = () => {
      const n = notes.filter((x) => x.on).length;
      R.innerHTML = `<h3 class="mt">راجع (${n} من ${notes.length})</h3><p class="muted small">عدّل أي شي، وشيل العلامة عن اللي ما تريده. اسم الطالب يطلع على ملاحظته ويا شارة «من التلگرام».</p>
        ${notes.map((x, i) => `<div class="tg-n ${x.on ? "" : "off"}"><label class="tg-h"><input type="checkbox" data-on="${i}" ${x.on ? "checked" : ""}><b>${x.type === "video" ? "🎬 فيديو" : "📝 ملاحظة"}</b></label>
          <input data-k="title" data-i="${i}" value="${esc(x.title)}" maxlength="110" placeholder="العنوان${x.type === "video" ? " (مطلوب)" : " (اختياري)"}" dir="auto">
          <input data-k="author" data-i="${i}" value="${esc(x.author)}" maxlength="60" placeholder="اسم الطالب (اختياري)" dir="auto">
          <textarea data-k="body" data-i="${i}" rows="${Math.min(8, 2 + Math.ceil(x.body.length / 70))}" dir="auto" placeholder="النص">${esc(x.body)}</textarea>
          <input data-k="url" data-i="${i}" value="${esc(x.url)}" dir="ltr" placeholder="رابط (اختياري)">
          ${x.media.length ? `<div class="tg-m">${x.media.map(thumb).join("")}</div>` : ""}</div>`).join("")}
        <button class="btn primary block" id="tg-pub" ${n ? "" : "disabled"}>✓ انشر ${n} بالمحاضرة</button>`;
      $$("[data-on]", R).forEach((c) => (c.onchange = () => { notes[+c.dataset.on].on = c.checked; draw(); }));
      $$("[data-k]", R).forEach((x) => (x.oninput = () => { notes[+x.dataset.i][x.dataset.k] = x.value; }));
      $("#tg-pub", R).onclick = () => publish(notes.filter((x) => x.on));
    };
    draw(); R.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const publish = async (pick) => {
    const btn = $("#tg-pub", b); btn.disabled = true;
    const U = await import("./upload.js");
    if (pick.some((x) => x.media.length) && !U.canUploadAny()) { btn.disabled = false; return toast("حتى تنرفع الصور والملفات: اربط حساب الرفع من «📤 رفع ملازم» أو حط رابط وسيط الرفع بالإعدادات", "err"); }
    const path = [ctx.subjName || "مواد", "ملاحظات الطلبة"];
    const upd = new Map();
    let ok = 0, fail = 0;
    for (const [k, x] of pick.entries()) {
      if (x.done) continue;
      btn.textContent = `ينشر ${k + 1} من ${pick.length}…`;
      try {
        if (x.type === "video" && !x.title.trim()) x.title = "فيديو شرح";
        const links = [];
        for (const i of x.media) { if (!upd.has(i)) upd.set(i, await U.uploadAny(files[i], path)); links.push({ i, url: upd.get(i) }); }
        let url = x.url.trim(), body = x.body.trim(), media = "";
        if (!url && links.length) { url = links[0].url; media = isImg(files[links[0].i]) ? "img" : isVid(files[links[0].i]) ? "video" : "file"; links.shift(); }
        if (links.length) body = (body ? body + "\n\n" : "") + links.map((y, n) => `📎 ${isImg(files[y.i]) ? "صورة" : isVid(files[y.i]) ? "فيديو" : "ملف"} ${n + 2}: ${y.url}`).join("\n");
        if (url && !/^https:\/\/\S+$/.test(url)) throw new Error("رابط غير صالح");
        await S.api.add(`lectures/${l.id}/contribs`, { type: x.type, title: x.title.trim().slice(0, 120), body: body.slice(0, 3000), url: url.slice(0, 500), uid: S.user.uid,
          authorName: (x.author.trim() || "من التلگرام").slice(0, 80), subgroup: "", likes: [], createdAt: NOW, src: "telegram", media });
        x.done = true; ok++;
      } catch (e) { console.error(e); fail++; }
    }
    audit("contrib_import", l.id, `${l.title}: +${ok}`);
    toast(fail ? `انشر ${ok} · فشل ${fail}` : `انشرت ${ok} ✓`, fail ? "err" : "");
    if (!fail) { urls.forEach((u) => URL.revokeObjectURL(u)); onDone(); } else { btn.disabled = false; btn.textContent = "جرّب الباقي مرة ثانية"; }
  };
}
