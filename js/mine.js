// 📄 ملازمي — أي طالب يرفع أي ملف PDF (مو بس ملازم المنصة) ومحرّك الزون يشتغل عليه:
// خلاصة منظمة ← قراءة أو استذكار نشط ← «اشرحلي هالقسم» ← أدوات المساعد ← مراجعة متباعدة
//  • الملف نفسه يبقى بتلفون الطالب (IndexedDB) — ما يترفع على Firebase. ينبعث بس للمساعد الذكي حتى يقراه مرة وحدة.
//  • الخلاصة تنحفظ بنفس مكان «الملف اللي اخترته» (mucom50.mdg.<id>) فكل أدوات المساعد تشتغل عليها مباشرة.
//  • الملف الصغير (≤ 18MB و ≤ 40 صفحة) ينقرا كامل حتى لو مصوّر. الكبير يتقسّم لأجزاء (~30 صفحة) من نصّه.
//  • الكبير المصوّر (سكانر، بدون نص): نرسم صفحاته صور بالتلفون (15 صفحة لكل جزء) والمساعد يقراها مثل الصور.
import { $, $$, esc, toast, openSheet, closeSheet } from "./ui.js";
import * as Z from "./zonecore.js";
import { SUBJ } from "./mysubjects.js";

const PDFJS = new URL("../vendor/pdfjs/pdf.min.mjs", import.meta.url).href;
const WORKER = new URL("../vendor/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
const MB = 1048576, INLINE_MAX = 18 * MB, INLINE_PAGES = 40, PART_PAGES = 30, PART_CHARS = 60000, MAX_PARTS = 10, MAX_ITEMS = 60, SCAN_PAGES = 15, MAX_SCAN_PARTS = 16;
const LSK = (id) => "mucom50.mdg." + id;
const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return v === undefined ? null : false; } };
const SUBJS = SUBJ.filter((s) => s.k !== "surgery");

// نخمّن المادة من اسم الملف (الطالب يكدر يغيّرها وهي تشتغل)
const RX = { pharmacology: /pharm|ادوي|أدوي|دوائ/i, pathology: /patho|امراض|أمراض|باثو/i, microbiology: /micro|bacter|viro|immun|مايكرو|احياء|أحياء/i, parasitology: /parasit|طفيل|بارا/i, "community medicine": /commun|epidem|مجتمع|كوميونتي/i, "internal medicine": /internal|medicine|باطني/i };
const guessSubj = (n) => (Object.keys(RX).find((k) => RX[k].test(n || "")) || "");
const chipsHtml = (on) => `<div class="chips" id="mn-s">${SUBJS.map((x) => `<button type="button" class="chip ${x.k === on ? "on" : ""}" data-s="${x.k}">${x.ic} ${esc(x.en)}</button>`).join("")}<button type="button" class="chip ${on ? "" : "on"}" data-s="">📎 غير ذلك</button></div>`;
// الاسم والمادة ينعدلون وقت المعالجة — ونثبّتهم بالأخير
const finalize = (made, b, title0, subj) => { const t = ($("#mn-t", b) || {}).value; const title = (t && t.trim().slice(0, 90)) || title0; made.forEach((m) => { m.subj = subj; m.base = title; m.title = m.n > 1 ? `${title} — ${m.k}/${m.n}` : title; }); Z.save(); };

/* ---------- البيانات ---------- */
export const items = () => (Z.zone().mine = Z.zone().mine || []);
export const get = (id) => items().find((m) => m.id === id);
const subjOf = (m) => SUBJ.find((s) => s.k === m.subj);
// شكل «محاضرة» حتى شاشة الدراسة والمساعد يتعاملون وياها مثل أي محاضرة
export const asLecture = (m) => ({ id: m.id, title: m.title, kind: "theory", section: m.n > 1 ? `جزء ${m.k} من ${m.n}` : "", subject: "_mine", links: [], mine: true, topics: m.topics || [] });
export const lectures = () => items().filter((m) => m.ok).map(asLecture);
export async function doneSet() { return new Set(items().filter((m) => m.done).map((m) => m.id)); }
export function markDone(id) { const m = get(id); if (!m) return; m.done = Date.now(); Z.enroll({ [id]: m.done }); Z.save(); }
// «مادة» افتراضية للزون: أجزاء نفس الملف سوا
export function subjectFor(id) {
  const m = get(id); if (!m) return null;
  const grp = items().filter((x) => x.g === m.g && x.ok).sort((a, b) => a.k - b.k), s = subjOf(m);
  return { c: { k: "_mine", en: s ? s.en : "ملازمي", ar: m.base || m.title, ic: "📄", hue: s ? s.hue : 42 }, lec: grp.map(asLecture), fin: grp.filter((x) => x.done).length, mine: true };
}
export const planFor = (d) => ({ order: d.lec.map((l) => ({ id: l.id, mins: 25 })), how: { t: "", s: [] }, mins: 60, mine: true });

/* ---------- تخزين الملف الأصلي بالتلفون (IndexedDB) ---------- */
const idb = () => new Promise((res, rej) => { const r = indexedDB.open("mucom50-mine", 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const tx = async (mode, fn) => { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction("f", mode), q = fn(t.objectStore("f")); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); };
const putFile = (g, blob) => tx("readwrite", (s) => s.put(blob, g)).catch(() => null);
const getFile = (g) => tx("readonly", (s) => s.get(g)).catch(() => null);
const delFile = (g) => tx("readwrite", (s) => s.delete(g)).catch(() => null);
export async function openOriginal(id) {
  const m = get(id), f = m && (await getFile(m.g));
  if (!f) return toast(m && m.photos ? "الصور ما تنحفظ — الخلاصة بس" : "الملف الأصلي مو محفوظ بهالتلفون", "err");
  const u = URL.createObjectURL(f); window.open(u, "_blank", "noopener"); setTimeout(() => URL.revokeObjectURL(u), 60000);
}

/* ---------- قراءة الـ PDF بالتلفون ---------- */
async function pdfInfo(file, wantText) {
  try {
    const pdfjs = await import(PDFJS); pdfjs.GlobalWorkerOptions.workerSrc = WORKER;
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), cMapUrl: "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/cmaps/", cMapPacked: true }).promise;
    const pages = [];
    if (wantText) for (let i = 1; i <= doc.numPages; i++) { const c = await (await doc.getPage(i)).getTextContent(); pages.push(c.items.map((x) => x.str).join(" ").replace(/\s+/g, " ").trim()); }
    const n = doc.numPages; try { doc.destroy(); } catch {}
    return { n, pages };
  } catch (e) { console.warn("pdf", e); return { n: 0, pages: [] }; }
}
// الأجزاء: كل جزء لحد 30 صفحة أو 60 ألف حرف
function partsOf(pages) {
  const out = []; let cur = null;
  pages.forEach((t, i) => {
    if (!cur || cur.to - cur.from + 1 >= PART_PAGES || cur.chars + t.length > PART_CHARS) { cur = { from: i + 1, to: i + 1, chars: 0, text: [] }; out.push(cur); }
    cur.to = i + 1; cur.chars += t.length; cur.text.push(`[page ${i + 1}] ${t}`);
  });
  return out;
}

/* ---------- الخلاصة بالمساعد ---------- */
const ASK = (title) => `This is study material a medical student uploaded: "${title}".
1) "digest": turn ALL of its educational content into engaging, exam-focused study notes in English that are a pleasure to read on a phone:
 - One "# " heading per topic/organism/drug/disease (numbered like the material if it is numbered).
 - Right under each heading, ONE line starting with "> " = the single most important idea of that section in plain words (the hook).
 - Then short bullets (max ~14 words each). Use "- Label: value" for facts (e.g. "- Infective stage: **metacercaria**"). **Bold** the words an examiner looks for (names, stages, drugs, numbers, key signs).
 - Comparisons/classifications as tables ("| a | b |" rows with a header row).
 - If the material implies a classic exam trap or confusion, add a line "> ⚠️ Trap: ..." at the end of that section.
 - NEVER write lines like "Not mentioned", "Not applicable" or "N/A" — just leave that point out. No filler, no decoration, no repeating.
 - Keep every real fact, number, drug name, mechanism and clinical point from the material. Do not add facts that are not in the material. Max ~2500 words.
2) "topics": 3-7 main topics (short textbook phrases).
JSON only: {"digest":"...","topics":["..."]}`;
// الملف المصوّر الكبير: نرسم الصفحات المطلوبة بس (وقت المعالجة، مو كلها مرة وحدة — حتى الذاكرة ما تنفجر)
let DOC = null;
async function scanImgs(file, from, to) {
  if (!DOC || DOC.f !== file) {
    const pdfjs = await import(PDFJS); pdfjs.GlobalWorkerOptions.workerSrc = WORKER;
    DOC = { f: file, d: await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise };
  }
  const out = [], c = document.createElement("canvas"), g = c.getContext("2d");
  for (let i = from; i <= Math.min(to, DOC.d.numPages); i++) {
    const pg = await DOC.d.getPage(i), v0 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: Math.min(2.5, 1150 / Math.max(v0.width, v0.height)) });
    c.width = Math.round(v.width); c.height = Math.round(v.height); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    await pg.render({ canvasContext: g, viewport: v }).promise; pg.cleanup();
    out.push(c.toDataURL("image/jpeg", 0.72).split(",")[1]);
  }
  c.width = c.height = 0;
  return out;
}
const scanParts = (n, file) => { const out = []; for (let f = 1; f <= n; f += SCAN_PAGES) out.push({ from: f, to: Math.min(n, f + SCAN_PAGES - 1), scan: file }); return out; };
async function digest(title, part) {
  const ai = await import("./ai.js");
  if (!(await ai.aiReady())) throw new Error("off");
  ai.useQuota();
  if (part.scan && !part.imgs) part = { ...part, imgs: await scanImgs(part.scan, part.from, part.to) };
  const parts = part.imgs ? [...part.imgs.map((x) => ({ inlineData: { mimeType: "image/jpeg", data: x } })), { text: ASK(title) + "\nThese are photos of pages (handout, notes or book) in order; read handwriting carefully." }]
    : part.blob ? [{ inlineData: { mimeType: "application/pdf", data: await b64(part.blob) } }, { text: ASK(title) }] : [{ text: `${ASK(title)}\n\nMATERIAL (pages ${part.from}-${part.to}):\n${part.text.join("\n").slice(0, PART_CHARS + 4000)}` }];
  const out = await ai.geminiRaw([{ role: "user", parts }], "Reply with JSON only.", { json: true, max: 9000 });
  const j = JSON.parse(String(out).replace(/^```json|```$/g, "").trim());
  if (!j.digest || j.digest.length < 150) throw new Error("empty");
  return { text: String(j.digest).slice(0, 30000), topics: (j.topics || []).map(String).slice(0, 7) };
}
const b64 = (blob) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(blob); });
const errMsg = (e) => (e && e.message === "off" ? "المساعد الذكي مو مفعّل هسة" : e && e.message === "daily" ? "خلصت طاقة المساعد اليوم — الباقي يكمل باچر من «ملازمي»" : e && e.message === "empty" ? "ما گدر يطلع محتوى من الملف — يمكن محمي أو فارغ" : e && e.message === "space" ? "ذاكرة التلفون للمنصة امتلت — احذف ملزمة قديمة من «ملازمي»" : "صار خطأ بالقراءة — جرّب مرة ثانية");

/* ---------- صوّر وادرس: صور صفحات (ملزمة، دفتر، كتاب) ---------- */
const MAX_PHOTOS = 10;
const pickFiles = () => new Promise((res) => {
  const i = document.createElement("input"); i.type = "file"; i.accept = "application/pdf,image/*"; i.multiple = true;
  // بدون مهلة "focus": بالأندرويد الملف (خصوصاً من Drive/واتساب) يوصل متأخر وكان ينضيع
  i.onchange = () => res([...(i.files || [])]); i.oncancel = () => res([]); i.click();
});
// نصغّر الصورة (أطول ضلع 1600) حتى الطلب يكون خفيف
async function shrink(f) {
  const url = URL.createObjectURL(f);
  try {
    const im = await new Promise((res, rej) => { const x = new Image(); x.onload = () => res(x); x.onerror = rej; x.src = url; });
    const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.82).split(",")[1];
  } finally { URL.revokeObjectURL(url); }
}
async function uploadPhotos(imgs, onDone) {
  const d = new Date(), base = `صفحات مصوّرة ${d.getDate()}/${d.getMonth() + 1}`;
  let subj = guessSubj(base);
  const b = openSheet(`<div class="form mn-up"><h2>⚡ الزون يقرا صفحاتك…</h2><p class="muted small">${imgs.length} ${imgs.length === 1 ? "صورة" : "صور"} · أول ما تخلص تنفتح بالزون مباشرة</p>
    <div class="mn-prog" id="mn-p"></div>
    <label class="field"><span>الاسم</span><input id="mn-t" value="${esc(base)}" maxlength="90" dir="auto"></label>
    <label class="field"><span>المادة <small class="muted">(اختياري — تكدر تغيّرها هسه)</small></span>${chipsHtml(subj)}</label>
    <p class="muted small">🔒 الصور ما تنحفظ ولا تترفع للمنصة — المساعد يقراها مرة وحدة (حتى خط الإيد) ويطلّع منها خلاصة.</p></div>`);
  $$("#mn-s [data-s]", b).forEach((x) => (x.onclick = () => { subj = x.dataset.s; $$("#mn-s .chip", b).forEach((y) => y.classList.toggle("on", y === x)); }));
  const pr = $("#mn-p", b);
  const step = (t) => { pr.innerHTML = `<div class="mn-step"><i class="spin-d"></i><span>${t}</span></div>`; };
  try {
    step("يجهّز الصور…");
    const data = []; for (const f of imgs) data.push(await shrink(f));
    const g = "my_" + Date.now().toString(36), m = { id: g, g, k: 1, n: 1, base, title: base, subj, at: Date.now(), size: 0, pages: [1, imgs.length], ok: false, photos: imgs.length };
    items().push(m); Z.save();
    await process([m], [{ from: 1, to: imgs.length, imgs: data }], base, (t) => step(t.replace("الملزمة", "الصفحات")));
    if (!m.ok) { const e = m.err; await remove(g); throw new Error(e || "empty"); }
    finalize([m], b, base, subj);
    closeSheet(); toast("⚡ جاهزة — داخل الزون", "ok"); if (onDone) onDone(m);
  } catch (e) { console.error(e); pr.innerHTML = `<p class="err-t">${errMsg(e)}</p>`; }
}

/* ---------- الرفع ---------- */
export async function upload(onDone) {
  if (items().length >= MAX_ITEMS) return toast("وصلت الحد (60 جزء) — احذف ملازم قديمة أول", "err");
  const files = await pickFiles(); if (!files.length) return;
  const imgs = files.filter((f) => /^image\//.test(f.type));
  if (imgs.length) return uploadPhotos(imgs.slice(0, MAX_PHOTOS), onDone);
  const file = files[0];
  if (!/pdf$/i.test(file.type) && !/\.pdf$/i.test(file.name)) return toast("لازم يكون ملف PDF أو صور", "err");
  const base = file.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim().slice(0, 90) || "ملزمتي";
  let subj = guessSubj(file.name);
  const b = openSheet(`<div class="form mn-up">
    <h2>⚡ الزون يشتغل على ملزمتك…</h2>
    <p class="muted small" dir="auto">${esc(file.name)} · ${file.size < MB ? Math.max(1, Math.round(file.size / 1024)) + " KB" : (file.size / MB).toFixed(1) + " MB"} · أول ما تخلص تنفتح بالزون مباشرة</p>
    <div class="mn-prog" id="mn-p"></div>
    <label class="field"><span>الاسم</span><input id="mn-t" value="${esc(base)}" maxlength="90" dir="auto"></label>
    <label class="field"><span>المادة <small class="muted">(اختياري — تكدر تغيّرها هسه)</small></span>${chipsHtml(subj)}</label>
    <p class="muted small">🔒 الملف يبقى بتلفونك وما يترفع للمنصة. المساعد يقراه مرة وحدة ويطلّع منه خلاصة تدرس منها بالزون.</p></div>`);
  $$("#mn-s [data-s]", b).forEach((x) => (x.onclick = () => { subj = x.dataset.s; $$("#mn-s .chip", b).forEach((y) => y.classList.toggle("on", y === x)); }));
  const pr = $("#mn-p", b), title = base;
  const step = (t) => { pr.innerHTML = `<div class="mn-step"><i class="spin-d"></i><span>${t}</span></div>`; };
  try {
    step("يفحص الملف…");
    const small = file.size <= INLINE_MAX;
    let info = await pdfInfo(file, false);
    let plan;
    if (small && (!info.n || info.n <= INLINE_PAGES)) plan = [{ from: 1, to: info.n || 0, blob: file }];
    else {
      step(`الملف ${info.n ? info.n + " صفحة" : "كبير"} — يقرا النص حتى يقسّمه لأجزاء…`);
      info = await pdfInfo(file, true);
      const chars = info.pages.reduce((a, t) => a + t.length, 0);
      if (info.n && chars < info.n * 80) {
        if (small) plan = [{ from: 1, to: info.n, blob: file }];
        else { plan = scanParts(info.n, file); if (plan.length > MAX_SCAN_PARTS) throw new Error("bigscan"); step(`ملزمة مصوّرة (${info.n} صفحة) — يقراها كصور على ${plan.length} أجزاء…`); }
      } else if (!info.n) throw new Error("bad");
      else { plan = partsOf(info.pages); if (plan.length > MAX_PARTS) throw new Error("big"); }
    }
    const g = "my_" + Date.now().toString(36), n = plan.length, made = [];
    if (file.size <= 160 * MB) await putFile(g, file);
    for (let k = 0; k < n; k++) {
      const p = plan[k], id = n > 1 ? `${g}_${k + 1}` : g;
      const m = { id, g, k: k + 1, n, base: title, title: n > 1 ? `${title} — ${k + 1}/${n}` : title, subj, at: Date.now(), size: file.size, pages: p.to ? [p.from, p.to] : null, ok: false };
      items().push(m); made.push(m);
      if (!p.blob) m.pend = { from: p.from, to: p.to }; if (p.scan) m.scan = 1;
    }
    Z.save();
    // الجزء الأول أول — أول ما يجهز تنفتح الزون، والباقي يكمل من «ملازمي»
    await process(made.slice(0, 1), plan.slice(0, 1), title, step);
    finalize(made, b, title, subj);
    if (!made[0].ok) { const e = made[0].err; await remove(g); throw new Error(e || "empty"); }
    closeSheet();
    toast(n > 1 ? `⚡ الجزء 1 جاهز — داخل الزون · الباقي (${n - 1}) يكمل بالخلفية` : "⚡ جاهزة — داخل الزون", "ok");
    if (onDone) onDone(made[0]);
    if (n > 1) { // باقي الأجزاء بالخلفية وانت تدرس
      await process(made.slice(1), plan.slice(1), made[0].base, () => {});
      made.forEach((m) => (m.subj = made[0].subj)); Z.save();
      if (DOC) { try { DOC.d.destroy(); } catch {} DOC = null; }
      const left = made.filter((m) => !m.ok).length;
      toast(left ? `ملزمتك: باقي ${left} أجزاء — اضغطها من «ملازمي» حتى تكمل` : `✓ كل أجزاء «${made[0].base}» جاهزة`, left ? "err" : "ok");
    }
  } catch (e) {
    console.error(e);
    pr.innerHTML = `<p class="err-t">${e.message === "scan" ? "الملف مصوّر (صور بدون نص) وأكبر من 18MB — قسّمه لملفات أصغر وارفعها." : e.message === "big" ? "الملف كلش كبير (أكثر من 300 صفحة تقريباً) — ارفع الفصل اللي تحتاجه بس." : e.message === "bigscan" ? `الملزمة المصوّرة أكثر من ${SCAN_PAGES * MAX_SCAN_PARTS} صفحة — ارفع الفصل اللي تحتاجه بس.` : e.message === "bad" ? "ما كدرت أفتح الملف — يمكن تالف أو محمي بباسورد." : errMsg(e)}</p>`;
  }
}
// يقرا الأجزاء وحدة وحدة. إذا خلصت الطاقة بالنص، الباقي يبقى «يكمل» ويرجع يشتغل من الملف المحفوظ
async function process(made, plan, title, step) {
  for (let k = 0; k < made.length; k++) {
    const m = made[k], p = plan[k];
    step(made.length > 1 || m.n > 1 ? `يقرا الجزء ${m.k} من ${m.n} (صفحات ${p.from}–${p.to})${p.scan ? " — يحوّل الصفحات لصور" : ""}… (دقيقة تقريباً)` : "المساعد يقرا الملزمة ويطلّع الخلاصة… (دقيقة تقريباً)");
    try {
      const d = await digest(title, p);
      if (!LS(LSK(m.id), { text: d.text })) throw new Error("space");
      Object.assign(m, { ok: true, topics: d.topics }); delete m.pend; delete m.err; Z.save();
    } catch (e) { m.err = e.message; Z.save(); if (e.message === "daily" || e.message === "off" || e.message === "space") break; }
  }
}
// إكمال الأجزاء اللي ما خلصت (من الملف المحفوظ بالتلفون)
export async function resume(g, onDone) {
  const grp = items().filter((m) => m.g === g && !m.ok); if (!grp.length) return;
  const f = await getFile(g); if (!f) return toast("الملف الأصلي مو محفوظ — احذفها وارفعها من جديد", "err");
  const b = openSheet(`<div class="form"><h2>⚡ يكمل الملزمة</h2><div class="mn-prog" id="mn-p"></div></div>`);
  const step = (t) => { const pr = $("#mn-p", b); if (pr) pr.innerHTML = `<div class="mn-step"><i class="spin-d"></i><span>${t}</span></div>`; };
  try {
    let plan;
    if (grp.length === 1 && grp[0].n === 1 && !grp[0].scan) plan = [{ from: 1, to: 0, blob: f }];
    else { step("يقرا النص…"); const info = grp.every((m) => m.scan) ? { pages: [] } : await pdfInfo(f, true); plan = grp.map((m) => { if (m.scan) { const pg = m.pend || { from: m.pages[0], to: m.pages[1] }; return { from: pg.from, to: pg.to, scan: f }; } const pg = m.pend || (m.pages ? { from: m.pages[0], to: m.pages[1] } : { from: 1, to: info.n }); return { from: pg.from, to: pg.to, text: info.pages.slice(pg.from - 1, pg.to).map((t, i) => `[page ${pg.from + i}] ${t}`) }; }); }
    await process(grp, plan, grp[0].base || grp[0].title, step);
  } catch (e) { console.error(e); }
  closeSheet();
  const left = grp.filter((m) => !m.ok).length;
  toast(left ? `باقي ${left} — ${errMsg({ message: grp.find((m) => !m.ok).err })}` : "⚡ كملت", left ? "err" : "ok");
  if (onDone) onDone();
}
// ✨ يعيد صياغة الخلاصة بالشكل الجديد (من الملف المحفوظ بالتلفون). إذا فشل، الخلاصة القديمة تبقى
export async function regen(g, onDone) {
  const grp = items().filter((m) => m.g === g && m.ok); if (!grp.length) return;
  if (!(await getFile(g))) return toast("الملف الأصلي مو محفوظ بهالتلفون — ارفعها من جديد", "err");
  grp.forEach((m) => { m.ok = false; if (m.pages && !m.pend && (m.n > 1 || m.scan)) m.pend = { from: m.pages[0], to: m.pages[1] }; });
  Z.save();
  await resume(g, () => {});
  let kept = 0; grp.forEach((m) => { if (!m.ok && LS(LSK(m.id))) { m.ok = true; delete m.pend; delete m.err; kept++; } });
  Z.save(); if (kept) toast(`${kept} جزء بقى بالشكل القديم — جرّب بعدين`, "err");
  if (onDone) onDone();
}
export async function remove(g) {
  const ids = items().filter((m) => m.g === g).map((m) => m.id), z = Z.zone();
  ids.forEach((id) => { LS(LSK(id), null); delete z.rec[id]; });
  z.mine = items().filter((m) => m.g !== g); if (z.last && ids.includes(z.last.id)) z.last = null;
  Z.save(); await delFile(g);
}

/* ---------- القسم داخل خانة الزون ---------- */
export function render(el, open) {
  if (!el) return;
  const groups = []; items().forEach((m) => { let gr = groups.find((x) => x.g === m.g); if (!gr) groups.push((gr = { g: m.g, base: m.base || m.title, subj: m.subj, at: m.at, parts: [] })); gr.parts.push(m); });
  groups.sort((a, b) => b.at - a.at);
  const z = Z.zone();
  el.innerHTML = `<div class="mn-row">
    <button class="mn-add" id="mn-add"><b>＋</b><span>ارفع ملزمة أو صوّر</span><small>PDF أو صور صفحات</small></button>
    ${groups.map((gr) => { const s = SUBJ.find((x) => x.k === gr.subj), ok = gr.parts.filter((m) => m.ok), dn = gr.parts.filter((m) => m.done).length, ps = ok.map((m) => z.rec[m.id] && z.rec[m.id].p).filter((p) => p != null), rc = ps.length ? Math.round((ps.reduce((a, x) => a + x, 0) / ps.length) * 100) : null, pend = gr.parts.length - ok.length;
      return `<div class="mn-card" style="--h:${s ? s.hue : 42}"><button class="mn-open" data-g="${esc(gr.g)}"><span class="mn-ic">${s ? s.ic : "📄"}</span><b dir="auto">${esc(gr.base)}</b><small>${s ? esc(s.en) : "ملزمتي"}${gr.parts.length > 1 ? ` · ${gr.parts.length} أجزاء` : ""}</small>
        <div class="sx-bar"><i style="width:${Math.round((dn / Math.max(1, gr.parts.length)) * 100)}%"></i></div><em>${pend ? `⏳ باقي ${pend} — اضغط حتى يكمل` : `${dn}/${gr.parts.length} خلصت${rc != null ? ` · 🧠 ${rc}%` : ""}`}</em></button>
        <button class="mn-more" data-more="${esc(gr.g)}" aria-label="خيارات">⋯</button></div>`; }).join("")}
  </div>`;
  const rerender = () => render(el, open);
  $("#mn-add", el).onclick = () => upload((m) => { rerender(); if (m) open({ mine: m.id }); });
  $$("[data-g]", el).forEach((b) => (b.onclick = () => {
    const parts = items().filter((m) => m.g === b.dataset.g), ok = parts.filter((m) => m.ok);
    if (ok.length < parts.length && (!ok.length || confirm("باقي أجزاء ما انقرت — تريد يكمل قراءتها هسه؟"))) return resume(b.dataset.g, rerender);
    const nx = ok.find((m) => !m.done) || ok[0]; if (nx) open({ mine: nx.id });
  }));
  $$("[data-more]", el).forEach((b) => (b.onclick = () => {
    const g = b.dataset.more, m = items().find((x) => x.g === g);
    const s = openSheet(`<div class="form"><h2 dir="auto">${esc(m.base || m.title)}</h2>
      <button class="btn block" id="mn-of">📄 افتح الملف الأصلي</button>
      ${m.photos ? "" : `<button class="btn block" id="mn-rg">✨ أعد صياغة الخلاصة <small class="muted">(بالشكل الجديد الأوضح)</small></button>`}
      <button class="btn block" id="mn-rn">✏️ غيّر الاسم</button>
      <button class="btn block danger" id="mn-rm">🗑️ احذفها من تلفوني</button></div>`);
    $("#mn-of", s).onclick = () => openOriginal(m.id);
    const rg = $("#mn-rg", s); if (rg) rg.onclick = () => { const n = items().filter((x) => x.g === g && x.ok).length; if (!confirm(`تنعاد صياغة الخلاصة بالشكل الجديد — تستهلك ${n} من طاقة المساعد اليومية. نكمل؟`)) return; closeSheet(); regen(g, rerender); };
    $("#mn-rn", s).onclick = () => { const t = prompt("الاسم الجديد", m.base || m.title); if (!t) return; items().filter((x) => x.g === g).forEach((x) => { x.base = t.trim().slice(0, 90); x.title = x.n > 1 ? `${x.base} — ${x.k}/${x.n}` : x.base; }); Z.save(); closeSheet(); rerender(); };
    $("#mn-rm", s).onclick = async () => { if (!confirm("تنحذف الملزمة وخلاصتها وتقدّمك بيها من هالتلفون. متأكد؟")) return; await remove(g); closeSheet(); rerender(); toast("انحذفت"); };
  }));
}
