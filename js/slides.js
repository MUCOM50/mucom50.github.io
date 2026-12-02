// 🔬 بنك سلايدات المختبر: صورة وحدة ← تطلع بالمحاضرة + خانة الامتحان + سؤال Identify ببنك الأسئلة
// «رفع ذكي»: الطالب يختار صور (ويكتب الاسم إذا يعرفه) → الذكاء يتعرّف على السلايد ويختار المحاضرة والمكان → مراجعة → نشر
// التخزين: hubpics/{id} (معلومات + صورة مصغرة) و hubpicd/{id} (الصورة الكاملة)
import { S, canLectures, needMember, getSubjects, getLecturesOf } from "./state.js";
import { $, $$, esc, toast, openSheet } from "./ui.js";
import { NOW } from "./data.js";
import { HUB } from "./hub-para2.js";

const pl = (n, w) => (window.pl ? window.pl(n, w) : `${n} ${w}`);
const IDS = HUB.labs.flatMap((l) => l.ids);
const P = (id) => HUB.P[id];
const labOf = (id) => HUB.labs.find((l) => l.ids.includes(id));
const hubOn = () => Date.now() < new Date(HUB.ends).getTime();
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sci = (n) => `<span class="sci" dir="ltr">${esc(n).split(" ").map((w) => `<u>${w}</u>`).join(" ")}</span>`;

/* ---------- الصور ---------- */
const full = new Map();
export const slideSrc = (id) => { if (!full.has(id)) full.set(id, S.api.get(`hubpicd/${id}`).then((x) => (x && x.d) || "").catch(() => "")); return full.get(id); };
export async function thumb(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, 360 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    for (const q of [0.7, 0.55, 0.4]) { const d = c.toDataURL("image/jpeg", q); if (d.length < 38000) return d; }
    return c.toDataURL("image/jpeg", 0.3);
  } finally { URL.revokeObjectURL(url); }
}
export function zoomSlides(L, k = 0, hideAns = false) {
  const z = document.createElement("div"); z.className = "img-zoom";
  const draw = async () => {
    const x = L[k];
    z.innerHTML = `<img src="${x.t}" alt=""><button class="zx" aria-label="إغلاق">✕</button>${L.length > 1 ? `<button class="zn zp">‹</button><button class="zn zf">›</button>` : ""}
      ${hideAns ? "" : `<span class="zc" dir="ltr">${esc(nameOf(x))}${x.sp ? " · " + esc(x.sp) : ""} — ${k + 1}/${L.length}</span>`}`;
    const d = await slideSrc(x.id); const im = z.querySelector("img"); if (d && im && L[k] === x) im.src = d;
  };
  z.onclick = (e) => { const t = e.target; if (t.classList.contains("zp")) { k = (k - 1 + L.length) % L.length; return draw(); } if (t.classList.contains("zf")) { k = (k + 1) % L.length; return draw(); } if (t.tagName === "IMG") return; z.remove(); };
  draw(); document.body.appendChild(z);
}
export const nameOf = (x) => { const p = x.para && HUB.P[x.para]; if (!p) return x.nm || x.cap || ""; const sp = p.sp.find((s) => s.n === x.sp); return sp && sp.gen ? `${p.n.split(" ")[0]} spp.` : p.n; };

/* ---------- شبكة السلايدات (للمحاضرة والخانة) ---------- */
export function slideGrid(L, onChange) {
  if (!L.length) return { html: "", bind() {} };
  return {
    html: `<div class="hb-grid">${L.map((x) => `<figure data-pic="${esc(x.id)}"><img src="${x.t}" alt="" loading="lazy"><figcaption><b dir="ltr">${esc(nameOf(x))}</b>${x.sp ? `<small dir="ltr">${esc(x.sp)}</small>` : ""}${x.cap && x.cap !== nameOf(x) ? `<small dir="auto">${esc(x.cap)}</small>` : ""}<em>📤 ${esc(x.by || "")}</em></figcaption>
      ${x.uid === (S.user && S.user.uid) || canLectures() ? `<button class="hb-del" data-del="${esc(x.id)}" aria-label="حذف">🗑</button>` : ""}</figure>`).join("")}</div>`,
    bind(root) {
      $$("[data-pic]", root).forEach((fg) => (fg.onclick = (e) => { if (e.target.closest("[data-del]")) return; zoomSlides(L, L.findIndex((x) => x.id === fg.dataset.pic)); }));
      $$("[data-del]", root).forEach((b) => (b.onclick = async () => {
        if (!confirm("تحذف السلايد؟ (ينشال من المحاضرة وخانة الامتحان)")) return;
        try { await S.api.del(`hubpics/${b.dataset.del}`); await S.api.del(`hubpicd/${b.dataset.del}`).catch(() => {}); toast("انحذف"); onChange && onChange(); } catch { toast("تعذر الحذف", "err"); }
      }));
    }
  };
}

// قسم «سلايدات المختبر» داخل صفحة المحاضرة العملية
export async function lectureSlides(el, l, ctx = {}) {
  if (!el) return;
  const L = (await S.api.query("hubpics", { where: [["lec", "==", l.id]] }).catch(() => [])).sort((a, b) => (b.at || 0) - (a.at || 0));
  const g = slideGrid(L, () => lectureSlides(el, l, ctx));
  el.innerHTML = `<div class="lp-sl-h"><h3>🔬 سلايدات المختبر ${L.length ? `<b>${L.length}</b>` : ""}</h3><button class="btn sm primary" id="sl-up">🤖 رفع سلايد ذكي</button></div>
    ${L.length ? g.html : `<p class="muted small">ماكو سلايدات لهالمختبر بعد — صوّر السلايد بالمختبر وارفعه، المساعد يتعرّف عليه ويرتّبه.</p>`}`;
  g.bind(el);
  $("#sl-up", el).onclick = () => openSmartSlides({ lec: l, subj: ctx.subj || l.subject || l.subj, onDone: ctx.reopen || (() => lectureSlides(el, l, ctx)) });
}

/* ---------- 🤖 الرفع الذكي ---------- */
async function paraSubject() {
  const subs = await getSubjects().catch(() => []);
  return subs.find((s) => /parasit|طفيلي/i.test(s.name)) || null;
}
const labNum = (l) => { const m = String(l.title || "").match(/lab\s*0?(\d{1,2})/i); return +(l.number || (m && m[1]) || 0); };

export async function openSmartSlides({ lec = null, subj = null, para = "", onDone = null } = {}) {
  if (needMember()) return;
  const b = openSheet(`<div class="ss"><div class="ss-hero"><span>🤖🔬</span><h2>رفع سلايد ذكي</h2><p>صوّر السلايدات بالمختبر واختارها هنا. <b>ما لازم تكتب أي شي</b> — المساعد يحلل الصورة ويكتب الاسم ونوع العيّنة والوصف، ويوديها للمكان الصحيح:</p>
      <div class="ss-dst"><span>📚 محاضرة المختبر</span><span>🔬 خانة الامتحان</span><span>❓ بنك الأسئلة</span></div></div>
    <label class="btn primary block file-btn">📸 اختار الصور (لحد 8)<input type="file" id="ss-f" accept="image/*" multiple hidden></label>
    <label class="field"><span>الاسم العام <em>(اختياري — ينطبق على كل الصور إذا ما كتبت اسم لكل وحدة)</em></span><input id="ss-all" dir="ltr" placeholder="e.g. Lab 7 — Schistosoma mansoni egg"></label>
    <div id="ss-list" class="ss-list"></div>
    <button class="btn primary block" id="ss-go" hidden>🤖 رتّبها</button>
    <p class="hb-mini">لا تصوّر وجوه أو أسماء — بس السلايد. المساعد ممكن يغلط، فراجع قبل النشر.</p></div>`, "full");
  const subj0 = subj || (await paraSubject())?.id || "";
  let items = [];
  const list = $("#ss-list", b);
  const drawPick = () => {
    list.innerHTML = items.map((x, i) => `<div class="ss-it"><img src="${x.t}" alt=""><input data-nm="${i}" dir="ltr" placeholder="الاسم إذا تعرفه — مو شرط" value="${esc(x.nm)}"><button class="hb-del s" data-rm="${i}">✕</button></div>`).join("");
    $$("[data-nm]", list).forEach((n) => (n.oninput = () => (items[+n.dataset.nm].nm = n.value)));
    $$("[data-rm]", list).forEach((r) => (r.onclick = () => { items.splice(+r.dataset.rm, 1); drawPick(); }));
    $("#ss-go", b).hidden = !items.length;
  };
  $("#ss-f", b).onchange = async (e) => {
    const fs = [...e.target.files].slice(0, 8 - items.length); e.target.value = "";
    const { compressImage } = await import("./annimg.js");
    for (const f of fs) { try { const [d, t] = await Promise.all([compressImage(f, 300000), thumb(f)]); items.push({ d, t, nm: "" }); } catch (er) { toast(er.message || "تعذر فتح صورة", "err"); } }
    drawPick();
  };

  $("#ss-go", b).onclick = async () => {
    const all = $("#ss-all", b).value.trim();
    items.forEach((x) => (x.typed = (x.nm || all).trim()));
    const go = $("#ss-go", b); go.disabled = true; go.textContent = "🤖 يتعرّف على السلايدات…";
    // المحاضرات العملية للمادة (حتى يختار المساعد المحاضرة الصحيحة)
    const lecs = subj0 ? (await getLecturesOf(subj0).catch(() => [])).filter((l) => l.kind === "practical") : [];
    if (lec && !lecs.some((l) => l.id === lec.id)) lecs.push(lec);
    const isPara = !subj0 || lecs.some((l) => /trematod|cestod|schisto|taenia|parasit/i.test(l.title || "")) || !!(await paraSubject().then((s) => s && s.id === subj0));
    let res = [];
    try { res = await classify(items, lecs, isPara, lec); }
    catch (e) { toast(e.message === "off" ? "المساعد الذكي مو مفعّل — حدّد يدوياً" : e.message === "daily" ? "خلص حدّك اليومي من المساعد — حدّد يدوياً" : "تعذر التعرّف التلقائي — حدّد يدوياً", "err"); }
    items.forEach((x, i) => {
      const r = res[i] || {};
      let pid = IDS.includes(r.para) ? r.para : guessPara(x.typed);
      if (!pid && IDS.includes(guessPara(r.name || ""))) pid = guessPara(r.name);
      x.para = isPara ? pid || "" : "";
      x.sp = x.para ? matchSp(x.para, r.sp || x.typed) : r.sp || "";
      x.nm = x.para ? P(x.para).n : (r.name || x.typed || "");
      x.conf = typeof r.conf === "number" ? r.conf : x.typed ? 0.7 : 0;
      x.why = r.why || "";
      x.desc = String(r.desc || (x.para ? (P(x.para).sp.find((s) => s.n === x.sp) || {}).d || "" : "")).slice(0, 160);
      x.aiSp = !!r.sp; x.aiDesc = !!r.desc;
      x.warn = r.mismatch ? (r.why || "الاسم المكتوب ما يطابق الصورة") : "";
      x.lec = pickLec(lecs, x, r, lec);
      x.toHub = !!(x.para && hubOn() && x.conf >= 0.5);
      x.toLec = !!x.lec && x.conf >= 0.4;
      x.toQ = !!x.lec && x.conf >= 0.7;
      x.aiq = r.q;
    });
    review(b, items, lecs, isPara, subj0, onDone);
  };
  if (para) $("#ss-all", b).value = P(para) ? P(para).n : "";
}
// نوع العيّنة من كلام المساعد → اسمها بالملزمة (Egg = Ovum، Male = Adult male…)
function matchSp(pid, t) {
  const L = P(pid).sp, v = String(t || "").toLowerCase();
  const ex = L.find((s) => s.n.toLowerCase() === v); if (ex) return ex.n;
  const syn = [["egg", ["egg", "ovum", "ova", "ova "]], ["capsule", ["capsule", "packet"]], ["scolex", ["scolex", "head"]], ["gravid", ["gravid"]], ["mature", ["mature"]], ["female", ["female"]], ["male", ["male"]], ["cercaria", ["cercaria"]], ["cyst", ["cysticercus", "section", "cyst wall"]], ["sand", ["sand", "protoscol"]], ["gross", ["gross", "strobila", "whole"]], ["adult", ["adult", "copula", "worm", "whole mount"]]];
  for (const [, keys] of syn) if (keys.some((k) => v.includes(k))) { const m = L.find((s) => keys.some((k) => s.n.toLowerCase().includes(k.trim()))); if (m) return m.n; }
  return L[0].n;
}
// تخمين الطفيلي من الاسم المكتوب
function guessPara(t) {
  const s = String(t || "").toLowerCase(); if (!s) return "";
  let best = "", sc = 0;
  for (const i of IDS) {
    const [g, sp] = P(i).n.toLowerCase().split(" ");
    const v = (s.includes(g) ? 2 : s.includes(g.slice(0, 5)) ? 1 : 0) + (s.includes(sp) ? 2 : s.includes(sp.slice(0, 4)) ? 1 : 0) + (s.includes(g[0] + ". " + sp) || s.includes(g[0] + "." + sp) ? 3 : 0);
    if (v > sc) { sc = v; best = i; }
  }
  return sc >= 2 ? best : "";
}
function pickLec(lecs, x, r, cur) {
  if (r.lec && lecs.some((l) => l.id === r.lec)) return r.lec;
  if (x.para) { const n = labOf(x.para).n; const m = lecs.find((l) => labNum(l) === n); if (m) return m.id; }
  return cur ? cur.id : "";
}
async function classify(items, lecs, isPara, cur) {
  const m = await import("./ai.js");
  if (!(await m.aiReady())) throw new Error("off");
  m.useQuota();
  const cat = isPara ? IDS.map((i) => `${i} = ${P(i).n} (Lab ${labOf(i).n}) — specimens: ${P(i).sp.map((s) => s.n).join(" / ")}`).join("\n") : "";
  const L = lecs.map((l) => `${l.id} | ${l.number ? "Lab " + l.number + " | " : ""}${l.section || ""} | ${l.title}`).join("\n");
  const parts = [];
  items.forEach((x, i) => { parts.push({ text: `[IMAGE ${i + 1}] student typed name: "${x.typed || "-"}"` }); parts.push({ inlineData: { mimeType: "image/jpeg", data: x.d.split(",")[1] } }); });
  parts.push({ text: `These are photos of practical lab slides / specimens taken by 3rd-year medical students${cur ? ` from the lecture "${cur.title}"` : ""}.
For EACH image, identify the specimen and route it.
${isPara ? `Parasite catalog (use the id):\n${cat}\nIf the specimen is clearly a parasite NOT in this catalog, set para "" and give its name.` : ""}
Practical lectures (id | lab | section | title):
${L || "-"}
Rules:
- If the student typed a name, it is usually right: use it unless the image clearly contradicts it (then set mismatch true and explain).
- conf = your confidence 0..1 (be honest; blurry photo → low).
- lec = the lecture id where this slide belongs (by lab number/topic), or "".
- q = one identification MCQ for this exact image: {"q":"Identify the specimen shown in the image.","o":[4 options like "Egg of Schistosoma mansoni"],"a":index,"x":"one-line key features that identify it"}.
- desc = one short English line (max 140 chars) describing what is VISIBLE in this photo that identifies it (shape, spine/operculum, suckers, hooks, stain, magnification) — like a lab demonstrator's label.
Return a JSON array in image order: [{"para":"id or empty","name":"Genus species","sp":"specimen name from the catalog list","desc":"...","lec":"","conf":0.9,"mismatch":false,"why":"short reason in Iraqi Arabic","q":{...}}]` });
  const out = await m.geminiRaw([{ role: "user", parts }], "You are an expert medical parasitology & pathology lab demonstrator. Return only valid JSON.", { json: true, max: 3000 });
  let j = JSON.parse(out); if (!Array.isArray(j)) j = j.items || j.results || [];
  return j;
}
// سؤال Identify من الكتالوج (المشتتات من نفس نوع العيّنة)
function makeQ(x) {
  const lbl = (i, s) => (s.gen ? `${s.n} — ${P(i).n.split(" ")[0]} spp.` : `${s.n} of ${P(i).n}`);
  if (x.para) {
    const sp = P(x.para).sp.find((s) => s.n === x.sp) || P(x.para).sp[0];
    const lab = labOf(x.para).ids, same = [...shuffle(lab.filter((i) => i !== x.para)), ...shuffle(IDS.filter((i) => i !== x.para && !lab.includes(i)))].map((i) => { const s2 = P(i).sp.find((s) => s.k === sp.k); return s2 && lbl(i, s2); }).filter(Boolean);
    const others = same.length >= 3 ? same : [...same, ...shuffle(IDS.filter((i) => i !== x.para)).map((i) => lbl(i, P(i).sp[0]))];
    const right = lbl(x.para, sp), o = shuffle([right, ...[...new Set(others)].filter((v) => v !== right).slice(0, 3)]);
    return { q: "Identify the specimen shown in the image.", o, a: o.indexOf(right), x: sp.d };
  }
  const q = x.aiq;
  if (q && Array.isArray(q.o) && q.o.length >= 3 && q.o[q.a] != null) return { q: String(q.q || "Identify the specimen shown in the image."), o: q.o.map(String).slice(0, 6), a: +q.a, x: String(q.x || "") };
  return null;
}

function review(b, items, lecs, isPara, subj, onDone) {
  const box = $(".ss", b);
  const lecName = (id) => { const l = lecs.find((x) => x.id === id); return l ? `${l.number ? "Lab " + l.number + " · " : ""}${l.title}` : ""; };
  const draw = () => {
    box.innerHTML = `<div class="ss-top"><h2>🤖 راجع وانشر</h2><p class="muted small">تأكد من الاسم والمكان. تكدر تغيّر أي شي قبل النشر.</p></div>
    ${items.map((x, i) => `<article class="ss-card ${x.conf < 0.5 ? "low" : ""}">
      <img src="${x.t}" alt="" data-z="${i}">
      <div class="ss-body">
        <div class="ss-conf">${x.conf >= 0.75 ? `<span class="ok">🤖 متأكد ${Math.round(x.conf * 100)}%</span>` : x.conf >= 0.5 ? `<span class="mid">🤖 تقريباً ${Math.round(x.conf * 100)}%</span>` : `<span class="no">⚠️ مو متأكد — حدّد بنفسك</span>`}${x.typed ? `<small dir="ltr">كتبت: ${esc(x.typed)}</small>` : ""}</div>
        ${x.warn ? `<p class="ss-warn">⚠️ ${esc(x.warn)}</p>` : x.why ? `<p class="ss-why">${esc(x.why)}</p>` : ""}
        ${isPara ? `<label class="field"><span>الطفيلي</span><select data-k="para" data-i="${i}"><option value="">— غيره / مو من المادة —</option>${IDS.map((p) => `<option value="${p}" ${x.para === p ? "selected" : ""}>${esc(P(p).n)}</option>`).join("")}</select></label>` : ""}
        ${x.para ? `<label class="field"><span>${x.aiSp ? "🤖 نوع العيّنة <em>(حدّده المساعد — غيّره بس إذا غلط)</em>" : "نوع العيّنة"}</span><select data-k="sp" data-i="${i}">${P(x.para).sp.map((s) => `<option ${x.sp === s.n ? "selected" : ""}>${esc(s.n)}</option>`).join("")}<option ${P(x.para).sp.some((s) => s.n === x.sp) ? "" : "selected"}>Other</option></select></label>`
          : `<label class="field"><span>الاسم</span><input data-k="nm" data-i="${i}" dir="ltr" value="${esc(x.nm)}"></label><label class="field"><span>نوع العيّنة</span><input data-k="sp" data-i="${i}" dir="ltr" value="${esc(x.sp)}" placeholder="e.g. Egg / Adult / Section"></label>`}
        <label class="field"><span>${x.desc ? "🤖 وصف السلايد <em>(كتبه المساعد — تكدر تعدّله)</em>" : "وصف السلايد <em>(اختياري)</em>"}</span><textarea data-k="desc" data-i="${i}" rows="2" dir="ltr" maxlength="160" placeholder="e.g. Oval eggs with a lateral spine">${esc(x.desc || "")}</textarea></label>
        <label class="field"><span>المحاضرة</span><select data-k="lec" data-i="${i}"><option value="">— بدون —</option>${lecs.map((l) => `<option value="${esc(l.id)}" ${x.lec === l.id ? "selected" : ""}>${esc(lecName(l.id))}</option>`).join("")}</select></label>
        <div class="ss-to">
          <label class="${x.lec ? "" : "off"}"><input type="checkbox" data-t="toLec" data-i="${i}" ${x.toLec && x.lec ? "checked" : ""} ${x.lec ? "" : "disabled"}> 📚 بالمحاضرة</label>
          <label class="${x.para && hubOn() ? "" : "off"}"><input type="checkbox" data-t="toHub" data-i="${i}" ${x.toHub ? "checked" : ""} ${x.para && hubOn() ? "" : "disabled"}> 🔬 خانة الامتحان + التجريبي</label>
          <label class="${x.lec ? "" : "off"}"><input type="checkbox" data-t="toQ" data-i="${i}" ${x.toQ && x.lec ? "checked" : ""} ${x.lec ? "" : "disabled"}> ❓ سؤال Identify ببنك الأسئلة</label>
        </div>
      </div></article>`).join("")}
    <button class="btn primary block" id="ss-pub">نشر ${pl(items.length, "سلايد")}</button>`;
    $$("textarea[data-k]", box).forEach((el) => (el.oninput = () => (items[+el.dataset.i].desc = el.value)));
    $$("select[data-k], input[data-k]", box).forEach((el) => (el.onchange = () => {
      const x = items[+el.dataset.i], k = el.dataset.k; x[k] = el.value;
      if (k === "sp" && x.para && !x.descEdited) { const d = (P(x.para).sp.find((s) => s.n === x.sp) || {}).d; if (d && !x.aiDesc) x.desc = d; draw(); }
      if (k === "para") { x.sp = x.para ? P(x.para).sp[0].n : ""; x.desc = (P(x.para) && P(x.para).sp[0].d) || x.desc; x.nm = x.para ? P(x.para).n : x.typed; x.conf = Math.max(x.conf, 0.9); x.toHub = !!(x.para && hubOn()); if (x.para) { const m = lecs.find((l) => labNum(l) === labOf(x.para).n); if (m) x.lec = m.id; } x.toLec = !!x.lec; draw(); }
      if (k === "lec") { x.toLec = !!x.lec; draw(); }
    }));
    $$("[data-t]", box).forEach((c) => (c.onchange = () => (items[+c.dataset.i][c.dataset.t] = c.checked)));
    $$("[data-z]", box).forEach((im) => (im.onclick = () => { const z = document.createElement("div"); z.className = "img-zoom"; z.innerHTML = `<img src="${items[+im.dataset.z].d}"><button class="zx">✕</button>`; z.onclick = () => z.remove(); document.body.appendChild(z); }));
    $("#ss-pub", box).onclick = publish;
  };
  const publish = async () => {
    const btn = $("#ss-pub", box); btn.disabled = true;
    const qb = await import("./qbank.js"); let ok = 0, qn = 0;
    for (const [n, x] of items.entries()) {
      if (!x.toLec && !x.toHub && !x.toQ) continue;
      btn.textContent = `جاري النشر ${n + 1}/${items.length}…`;
      try {
        const id = S.api.newId("hubpics"), uid = S.user.uid, l = lecs.find((y) => y.id === x.lec);
        await S.api.set(`hubpicd/${id}`, { d: x.d, uid });
        await S.api.set(`hubpics/${id}`, { hub: x.toHub ? HUB.id : "", para: x.para || "", sp: String(x.sp || "").slice(0, 60), nm: String(x.nm || "").slice(0, 80), cap: String(x.desc || x.typed || "").slice(0, 160),
          lec: x.toLec && l ? l.id : "", subj: String(subj || "").slice(0, 40), uid, by: String((S.profile.officialName || S.profile.name || "").split(" ").slice(0, 2).join(" ")).slice(0, 60), at: NOW, t: x.t });
        full.set(id, Promise.resolve(x.d)); ok++;
        if (x.toQ && l) {
          const q = makeQ(x);
          if (q) { await qb.studentAppend({ subj: subj || l.subject, kind: "practical", sec: (l.section || "").trim() || "عام" }, { ...q, src: "student", lecId: l.id, lecTitle: l.title, img: id }); qn++; }
        }
      } catch (e) { console.error(e); toast("تعذر نشر سلايد " + (n + 1), "err"); }
    }
    if (ok) { toast(`انشر ${pl(ok, "سلايد")}${qn ? ` + ${pl(qn, "سؤال")} بالبنك` : ""} ✓ شكراً 🤍`); }
    else toast("ما اخترت مكان لأي سلايد", "err");
    btn.disabled = false; btn.textContent = "نشر";
    if (ok) { try { (await import("./ui.js")).closeSheet(); } catch {} onDone && setTimeout(onDone, 250); }
  };
  draw();
}

// صورة السؤال ببنك الأسئلة
export async function hydrateQImgs(root) {
  for (const el of $$("[data-qimg]", root)) {
    const id = el.dataset.qimg; el.removeAttribute("data-qimg");
    const d = await slideSrc(id); if (d) { el.innerHTML = `<img src="${d}" alt="">`; el.onclick = () => { const z = document.createElement("div"); z.className = "img-zoom"; z.innerHTML = `<img src="${d}"><button class="zx">✕</button>`; z.onclick = () => z.remove(); document.body.appendChild(z); }; } else el.remove();
  }
}
