// 📸 «صوّر سؤال وحلّه» (بنك الأسئلة): الطالب يصوّر سؤال MCQ من ورقة امتحان قديمة أو ملزمة أو دفتر ←
//    الذكاء الاصطناعي يقرا السؤال وخياراته، ويحلّه، و«ليش؟» لكل خيار، و🪤 فخ الامتحان ← «➕ ضيفه لـ📕 دفتر أغلاطي» (يرجعله MCQ بالمراجعة المتباعدة).
//    الصورة ما تنحفظ بأي مكان (لا Firebase ولا Drive): تنصغّر بالتلفون وتروح للذكاء الاصطناعي بس (ai.js: الطابور).
//    من حد المساعد اليومي (useQuota) — ويوكف بوضع الطوارئ. للمقبولين وبالنت. «صوّر السؤال بس، بدون أسماء أو درجات» (م3).
import { needMember } from "./state.js";
import { $, $$, esc, toast, openSheet } from "./ui.js";
import { needNet } from "./net.js";

const SYS = `You help a 3rd-year medical student (Mustansiriyah College of Medicine, Baghdad) with ONE multiple-choice question from a photo (a past exam paper, a handout or notes).
Read the question and its options exactly as printed (fix obvious reading noise only). If there are several questions, take the most complete and central one.
If there is no readable MCQ, reply {"none": true, "why": "<short reason in Iraqi Arabic>"}.
Solve it with standard medical textbook knowledge — never invent. Reply with JSON only:
{"q": "<question>", "o": ["<option>", ...], "a": <index of the correct option>, "conf": <0..1 your confidence>,
 "opts": ["<one short line per option in natural Iraqi Arabic, medical terms in English: why it is right / why it is wrong>", ...],
 "trap": "<the exam trap or common confusion in one line, or \\"\\">",
 "x": "<the key idea in one or two short lines of Iraqi Arabic>"}
If a printed answer key or a marked answer is visible and you disagree, say so in "x".`;
const L = "ABCDEFGH";
const bdi = async (t) => (await import("./eli.js")).bidiHTML(t);

// صورة ← JPEG أصغر (≤ 1600px) بالتلفون
function shrink(file) {
  return new Promise((res, rej) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      const s = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(im.naturalWidth * s)); c.height = Math.max(1, Math.round(im.naturalHeight * s));
      const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u); const d = c.toDataURL("image/jpeg", 0.85); c.width = c.height = 0; res(d);
    };
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error("img")); };
    im.src = u;
  });
}

// الطلب نفسه (dataUrl JPEG) ← { q, o, a, opts, trap, x, conf } أو { none, why }
export async function solve(dataUrl, onWait) {
  const ai = await import("./ai.js");
  if (!(await ai.aiReady().catch(() => false))) throw Object.assign(new Error("nokey"), { code: "nokey" });
  ai.useQuota();   // يرمي «off» (الطوارئ) أو «daily» (خلص الحد)
  const data = String(dataUrl).split(",")[1] || "";
  const raw = String(await ai.geminiRaw([{ role: "user", parts: [{ inlineData: { mimeType: "image/jpeg", data } }, { text: "Read and solve the MCQ in this photo." }] }], SYS, { json: true, max: 1800, think: 1024, onWait }));
  let j = null; try { j = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, "")); } catch { const m = raw.match(/\{[\s\S]*\}/); try { j = m ? JSON.parse(m[0]) : null; } catch {} }
  if (!j || typeof j !== "object") throw new Error("bad-json");
  if (j.none) return { none: true, why: String(j.why || "").slice(0, 200) };
  const o = Array.isArray(j.o) ? j.o.map((x) => String(x || "").trim()).filter(Boolean).slice(0, 8) : [];
  const a = Number.isInteger(j.a) ? j.a : parseInt(j.a, 10);
  if (!String(j.q || "").trim() || o.length < 2 || !(a >= 0 && a < o.length)) return { none: true, why: "ما كدرت أقرا السؤال وخياراته زين — صوّره أقرب وبضوء أحسن" };
  return { q: String(j.q).trim().slice(0, 1200), o, a, conf: +j.conf || 0, opts: Array.isArray(j.opts) ? j.opts.slice(0, o.length).map((x) => String(x || "").slice(0, 300)) : [],
    trap: String(j.trap || "").slice(0, 300), x: String(j.x || "").slice(0, 500) };
}

const MSG = { off: "⏸️ المساعد الذكي موقوف مؤقتاً بسبب ضغط على المنصة — جرّب بعد شوية", daily: "⏳ خلص حد المساعد اليوم — يرجع باچر", nokey: "الذكاء الاصطناعي مو مفعّل بعد — بلّغ الممثلية" };
export function openSnap() {
  if (needMember()) return;
  const b = openSheet(`<div class="qs"><h2>📸 صوّر سؤال وحلّه</h2>
    <p class="muted small">صوّر سؤال MCQ من ورقة امتحان قديمة أو ملزمة أو دفترك — يطلعلك الجواب، و«ليش؟» لكل خيار، وفخ الامتحان، وتكدر تضيفه لـ«📕 دفتر أغلاطي».</p>
    <label class="qs-pick"><input type="file" accept="image/*" hidden><b>📷 صوّر أو اختار صورة</b><small>سؤال واحد واضح · صوّر السؤال بس، بدون أسماء أو درجات</small></label>
    <div class="qs-out"></div></div>`);
  const inp = $("input[type=file]", b);
  inp.onchange = async () => { const f = inp.files && inp.files[0]; inp.value = ""; if (f) run(b, f); };
}
// يشتغل من ملف (الكاميرا/المعرض) أو dataUrl جاهز (التجربة)
export async function run(b, src) {
  const out = $(".qs-out", b);
  if (needNet("حل السؤال من الصورة")) return;
  let url; try { url = typeof src === "string" ? src : await shrink(src); } catch { return toast("ما كدرت أفتح الصورة", "err"); }
  out.innerHTML = `<img class="qs-img" src="${esc(url)}" alt=""><p class="eli-wait"><i></i><i></i><i></i><span>دا أقرا السؤال وأحلّه…</span></p>`;
  let r;
  try { r = await solve(url, ({ ms }) => { const w = $(".eli-wait span", out); if (w) w.textContent = `⏳ ضغط على الذكاء الاصطناعي — دورك بعد ~${Math.max(1, Math.round(ms / 1000))} ثانية…`; }); }
  catch (e) { out.innerHTML = `<img class="qs-img" src="${esc(url)}" alt=""><p class="qs-err">${esc(MSG[e.code] || MSG[e.message] || (e.offline ? "📶 يحتاج نت" : "ما كدرت أحلّه هسة — جرّب بعد شوية"))}</p>`; return; }
  if (!b.isConnected) return;
  if (r.none) { out.innerHTML = `<img class="qs-img" src="${esc(url)}" alt=""><p class="qs-err">🤔 ${esc(r.why || "ما لگيت سؤال MCQ واضح بالصورة")}</p>`; return; }
  const line = async (i) => `<p class="qz-ol ${i === r.a ? "ok" : "no"}"><b>${i === r.a ? "✓" : "✗"} <bdi dir="ltr">${esc(L[i])}</bdi></b> ${await bdi(r.opts[i] || (i === r.a ? "هذا الجواب الصح" : ""))}</p>`;
  const lines = (await Promise.all(r.o.map((_, i) => line(i)))).join("");
  out.innerHTML = `<img class="qs-img" src="${esc(url)}" alt="">
    <div class="qs-q" data-eli data-eli-kind="q" data-eli-text="${esc(`Q: ${r.q}\n${r.o.map((x, i) => `${L[i]}) ${x}`).join("\n")}\nCorrect answer: ${r.o[r.a]}`)}">
      <p class="qs-qt" dir="ltr">${esc(r.q)}</p>
      <ol class="qs-o" dir="ltr">${r.o.map((x, i) => `<li class="${i === r.a ? "ok" : ""}"><i>${L[i]}</i><span>${esc(x)}</span></li>`).join("")}</ol>
    </div>
    ${r.conf && r.conf < 0.6 ? `<p class="qz-obad">⚠️ الذكاء الاصطناعي مو متأكد من هالجواب — تأكد من الملزمة</p>` : ""}
    <div class="qz-ox"><p class="qz-oh">🔎 ليش؟</p>${lines}${r.trap ? `<p class="qz-otrap">🪤 <b>فخ الامتحان:</b> ${await bdi(r.trap)}</p>` : ""}${r.x ? `<p class="qs-x">💡 ${await bdi(r.x)}</p>` : ""}
      <small class="qz-oft">✨ ذكاء اصطناعي — إذا يختلف ويا الملزمة، الملزمة أصح</small></div>
    <div class="qs-act"><button class="btn primary" data-add>➕ ضيفه لـ«📕 دفتر أغلاطي»</button><button class="btn" data-again>📸 سؤال ثاني</button></div>`;
  $("[data-again]", out).onclick = () => $("input[type=file]", b).click();
  $("[data-add]", out).onclick = async (e) => {
    const MB = await import("./mistakes.js");
    MB.add({ id: "photo:" + MB.hid(r.q + "|" + r.o.join("|")), src: "photo", tag: "📸 سؤال مصوّر", q: r.q, o: r.o, ai: r.a, x: [r.x, r.trap && `🪤 ${r.trap}`].filter(Boolean).join("\n") });
    e.target.disabled = true; e.target.textContent = "✓ انضاف — يرجعلك بالمراجعة";
  };
}
