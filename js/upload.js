// رفع الملازم مباشرة من الموقع: تختار الملفات من التلفون ← تنرفع على Google Drive مالتك ← تنضاف كمحاضرات بروابطها
// يحتاج: Google Drive API مفعّل بمشروع Firebase + Client ID وإيميل حساب الرفع بالإعدادات. صلاحية drive.file (المنصة تشوف بس الملفات اللي هي رفعتها)
import { S, audit, getLecturesOf } from "./state.js";
import { needNet, isOff } from "./net.js";
import { NOW } from "./data.js";
import { $, $$, esc, toast, openSheet, closeSheet, parseNum, numLabel } from "./ui.js";

const SCOPE = "https://www.googleapis.com/auth/drive.file";
const API = "https://www.googleapis.com/drive/v3", UP = "https://www.googleapis.com/upload/drive/v3";
const ROOT = "MUCOM 50 — ملازم المنصة";
const demo = () => S.api.demo;

// نطلب صلاحية Drive من حساب الرفع المحدد بالإعدادات (Google Identity Services) — مو بالضرورة حساب الدخول
let CFG = null;
async function cfg() { if (!CFG) CFG = (await S.api.get("config/private").catch(() => null)) || {}; return CFG; }
// إذن Google بطريقة «التحويل» (تروح لصفحة Google وترجع) — تشتغل على كل المتصفحات بدون نوافذ منبثقة
const GK = "mucom50.gtok";
function stored() { try { const o = JSON.parse(sessionStorage.getItem(GK) || "null"); if (o && o.t && o.exp - Date.now() > 60e3) return o; } catch {} return null; }
const valid = () => !!stored();
async function token() { const o = stored(); if (o) return o.t; throw new Error("auth"); }
export async function connectDrive(state) {
  if (needNet("ربط Google Drive")) throw new Error("offline"); // 📴
  const c = await cfg(); if (!c.driveClientId) throw new Error("noclient");
  // 🛡️ رقم عشوائي يرجع ويا الإذن: الرجوع يتقبل بس إذا هذا الجهاز هو اللي طلب (رابط مزوّر بيه access_token وstate ما يسوي شي)
  const nonce = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  try { sessionStorage.setItem("mucom50.gnonce", nonce); } catch {}
  const q = new URLSearchParams({ client_id: c.driveClientId, redirect_uri: location.origin + "/", response_type: "token", scope: SCOPE, include_granted_scopes: "true", state: "up:" + JSON.stringify({ ...state, _n: nonce }) });
  if (c.driveEmail) q.set("login_hint", c.driveEmail);
  location.href = "https://accounts.google.com/o/oauth2/v2/auth?" + q.toString();
}
async function checkAccount(t) {
  const c = await cfg(); if (!c.driveEmail) return;
  const who = await fetch(`${API}/about?fields=user(emailAddress)`, { headers: { Authorization: `Bearer ${t}` } }).then((r) => r.json()).catch(() => ({}));
  const em = who.user && who.user.emailAddress;
  if (em && em.toLowerCase() !== c.driveEmail.toLowerCase()) { sessionStorage.removeItem(GK); throw new Error("wrongacct:" + em); }
}
async function gd(path, opt = {}) {
  const t = await token();
  const r = await fetch(API + path, { ...opt, headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json", ...(opt.headers || {}) } });
  if (r.status === 401) { sessionStorage.removeItem(GK); throw new Error("auth"); }
  if (!r.ok) { const e = await r.json().catch(() => ({})); const m = (e.error && e.error.message) || r.status; throw new Error(String(m)); }
  return r.status === 204 ? {} : r.json();
}
const FKEY = "mucom50.dfold2";
const fcache = () => { try { return JSON.parse(localStorage.getItem(FKEY) || "{}"); } catch { return {}; } };
async function folder(name, parent) {
  const key = `${parent || "root"}/${name}`, C = fcache();
  if (C[key]) { try { const f = await gd(`/files/${C[key]}?fields=id,trashed`); if (!f.trashed) return f.id; } catch {} }
  const q = encodeURIComponent(`name='${name.replace(/'/g, "\\'")}' and mimeType='application/vnd.google-apps.folder' and trashed=false and '${parent || "root"}' in parents`);
  const L = await gd(`/files?q=${q}&fields=files(id)`);
  let id = L.files && L.files[0] && L.files[0].id;
  if (!id) {
    id = (await gd("/files?fields=id", { method: "POST", body: JSON.stringify({ name, mimeType: "application/vnd.google-apps.folder", parents: parent ? [parent] : [] }) })).id;
    // أي أحد عنده الرابط يكدر يفتح (نفس طريقة ملازم التلگرام) — الملفات جوّا تورث الصلاحية
    if (!parent) await gd(`/files/${id}/permissions`, { method: "POST", body: JSON.stringify({ role: "reader", type: "anyone" }) });
  }
  C[key] = id; localStorage.setItem(FKEY, JSON.stringify(C));
  return id;
}
function uploadOne(file, parent, onP) {
  return new Promise(async (res, rej) => {
    try {
      const t = await token();
      const init = await fetch(`${UP}/files?uploadType=resumable&fields=id`, { method: "POST", headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": file.type || "application/octet-stream" }, body: JSON.stringify({ name: file.name, parents: [parent] }) });
      if (!init.ok) { const e = await init.json().catch(() => ({})); throw new Error((e.error && e.error.message) || init.status); }
      const loc = init.headers.get("Location");
      const x = new XMLHttpRequest(); x.open("PUT", loc); x.setRequestHeader("Content-Type", file.type || "application/octet-stream");
      x.upload.onprogress = (e) => e.lengthComputable && onP(e.loaded / e.total);
      x.onload = () => (x.status < 300 ? res(JSON.parse(x.responseText).id) : rej(new Error("upload " + x.status)));
      x.onerror = () => rej(new Error("network")); x.send(file);
    } catch (e) { rej(e); }
  });
}

// اسم الملف ← عنوان ورقم: «Pharmacokinetics_lec_3_.pdf» ← «Lec 3» + 3
export function guessTitle(name) {
  const base = name.replace(/\.[a-z0-9]+$/i, "").replace(/\s*\(\d+\)\s*$/, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
  const m = base.match(/(?:^|\b)(?:lec(?:ture)?s?|l|محاضرة|lab)s?\s*[-.#]?\s*(\d{1,3}(?:\s*(?:\+|&|and|و|-|–|,)\s*\d{1,3})*)\b/i) || base.match(/^(\d{1,3}(?:\s*[+&-]\s*\d{1,3})*)\b/);
  const p = m ? parseNum(m[1]) : { number: null, numTo: null };
  return { title: base.slice(0, 140), ...p };
}
const kindOf = (f) => (/\.pptx?$/i.test(f.name) ? "PPT" : /\.pdf$/i.test(f.name) ? "PDF" : /\.docx?$/i.test(f.name) ? "Word" : "ملف");
const mb = (n) => (n / 1048576).toFixed(1);

/* ---------- 📤 رفع ملازم ذكي (الكادر ورافعي الملازم) ----------
   تختار الملفات بس ← المنصة تقرا الصفحة الأولى من كل ملزمة (نص، أو صورة إذا مصوّرة) ← المساعد يعرف المادة والنوع والقسم والرقم والعنوان
   ← تتأكد (والمشكوك بيه ينفتح وحده) ← «ارفع»: Drive + المحاضرة (أو تنضاف لمحاضرة موجودة بنفس الرقم) + تبليغ اختياري.
   بدون مساعد: نفس الشي بس من اسم الملف والمكان اللي فتحت منه. المساعد ما يشوف غير الملزمة وأسماء المواد والأقسام. */
const PDFJS = new URL("../vendor/pdfjs/pdf.min.mjs", import.meta.url).href;
const WORKER = new URL("../vendor/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
const CMAPS = "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/cmaps/";
async function firstPage(file) {
  if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") return { text: "", pages: 0, img: "" };
  try {
    const pdfjs = await import(PDFJS); pdfjs.GlobalWorkerOptions.workerSrc = WORKER;
    const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), cMapUrl: CMAPS, cMapPacked: true }), doc = await task.promise;
    let text = "", img = "";
    for (let i = 1; i <= Math.min(2, doc.numPages) && text.length < 1200; i++) { const c = await (await doc.getPage(i)).getTextContent(); text += " " + c.items.map((x) => x.str).join(" "); }
    text = text.replace(/\s+/g, " ").trim().slice(0, 1200);
    if (text.length < 40) { // مصوّرة (سكانر): الصفحة الأولى صورة صغيرة
      const pg = await doc.getPage(1), v0 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: Math.min(2, 1100 / Math.max(v0.width, v0.height)) });
      const c = document.createElement("canvas"); c.width = Math.round(v.width); c.height = Math.round(v.height);
      await pg.render({ canvasContext: c.getContext("2d"), viewport: v }).promise; pg.cleanup();
      img = c.toDataURL("image/jpeg", 0.7).split(",")[1];
    }
    const pages = doc.numPages; task.destroy().catch(() => {});
    return { text, pages, img };
  } catch (e) { console.warn("pdf", e); return { text: "", pages: 0, img: "" }; }
}
const UP_SYS = `You file lecture handouts (PDF/PPT) uploaded by the class admins of a medical college. For each file decide where it belongs and how to name it. Reply with JSON only:
{"files":[{"i":0,"subject":"","kind":"theory","section":"","number":null,"numTo":null,"title":"","conf":0.9}]}
Rules:
- "subject": one subject id from the COURSE MAP. "kind": "theory" for lectures, "practical" for labs/practicals.
- "section": copy an existing section name from the map exactly when the topic fits. If that subject+kind keeps its lectures under "" (no section), use "". Only if nothing fits, give a short new English section name in the same style as the existing ones.
- "number": the lecture/lab number written in the file name or first page ("lec 3", "Lab 10", "محاضرة 4", "L3"); "Lec 4 + 5" → number 4, numTo 5. Not written → null. Never count or guess it.
- "title": the handout's real topic as written on its first page or in the file name (e.g. "Antiarrhythmic Drugs", "Diseases of the Immune System"), in its original language, without the number, year, doctor's name, file extension or junk like IDs and dates. No topic written → "".
- "conf": 0–1, how sure you are of subject + section.
- Use only what the files show. Don't invent topics.`;

/* opts: {SUBJ, subj, kind, section, sections, KINDS, existing(subj,kind,section)->lectures, all(subj)->lectures|null, done()} */
export async function openUpload(o) {
  if (needNet("رفع الملازم")) return; // 📴
  if (!demo()) await cfg().catch(() => {});
  let files = [];
  const LEC = {}, ANN = "mucom50.upann";
  const sName = (id) => (o.SUBJ.find((s) => s.id === id) || {}).name || "";
  const lecs = (sb) => LEC[sb] || (o.all && o.all(sb)) || [];
  const need = async (sb) => { if (sb && !LEC[sb]) LEC[sb] = (o.all && o.all(sb)) || (await getLecturesOf(sb).catch(() => [])); }; // الأقسام والأرقام للمطابقة
  const secsOf = (sb, k) => [...new Set(lecs(sb).filter((l) => l.kind === k).map((l) => (l.section || "").trim()))];
  const match = (f) => (f.number ? lecs(f.subj).find((x) => x.kind === f.kind && (x.section || "").trim() === (f.section || "").trim() && +x.number === +f.number) || null : null);
  const ready = demo() || valid() || useRelay();
  let annOn = false; try { annOn = localStorage.getItem(ANN) === "1"; } catch {}
  const b = openSheet(`<div class="form up"><h2>📤 رفع ملازم</h2>
    <p class="muted small">اختار الملفات بس — المنصة تقرا الصفحة الأولى من كل ملزمة وتعرف مادتها وقسمها ورقمها وعنوانها. انت تتأكد وتضغط «ارفع».${useRelay() ? "" : " أول مرة يطلب منك Google إذن."}</p>
    ${ready ? `<label class="btn file-btn block">📎 اختار الملفات (PDF / PPT)<input type="file" id="uf" multiple accept=".pdf,.ppt,.pptx,.doc,.docx,application/pdf" hidden></label>`
      : `<div class="note-card">أول شي اربط حساب الرفع (مرة كل ساعة): تروح لصفحة Google، تختار <b>${esc((CFG && CFG.driveEmail) || "حساب الرفع")}</b> وتوافق، وترجع هنا بروحك.</div><button class="btn primary block" id="ucon">🔑 ربط حساب الرفع</button>`}
    <div id="ul"></div>
    ${isStaffNow() ? `<label class="switch"><input type="checkbox" id="uann" ${annOn ? "checked" : ""}><i></i><span>انشر تبليغ للطلاب بعد الرفع (ويا زر يوديهم للقسم)</span></label>` : ""}
    <button class="btn primary block" id="ugo" disabled>ارفع</button></div>`);
  const opt = (v, t, on) => `<option value="${esc(v)}" ${on ? "selected" : ""}>${esc(t)}</option>`;
  const row = (f, i) => {
    const ex = match(f);
    const place = f.st === "ai" ? `<span class="muted">⏳ دا أقرا الملزمة…</span>`
      : `📍 <span><bdi>${esc(sName(f.subj) || "—")}</bdi> · ${esc(o.KINDS[f.kind] || "")}${f.section ? ` · <bdi>${esc(f.section)}</bdi>` : ""} · ${f.number ? `رقم ${esc(numLabel(f))}` : "رقم تلقائي"}</span>${f.done ? "" : `<button type="button" class="ct-link" data-pl="${i}">${f.open ? "تم" : "تغيير"}</button>`}`;
    return `<div class="up-it ${f.done ? "ok" : ""}" data-i="${i}">
      <div class="up-r"><input data-t="${i}" value="${esc(f.title)}" dir="auto" placeholder="عنوان الملزمة" ${f.done ? "disabled" : ""}>${f.done ? "✅" : `<button class="lnk danger-t" data-x="${i}" aria-label="شيل">✕</button>`}</div>
      <div class="up-place">${place}</div>
      ${f.warn && !f.done ? `<small class="up-warn">⚠️ ${esc(f.warn)}</small>` : ""}
      ${f.open && !f.done ? `<div class="up-pick"><select data-us="${i}">${f.subj ? "" : opt("", "— المادة —", true)}${o.SUBJ.map((s) => opt(s.id, s.name, s.id === f.subj)).join("")}</select>
        <select data-uk="${i}">${Object.entries(o.KINDS).map(([k, t]) => opt(k, t, k === f.kind)).join("")}</select>
        <input data-usec="${i}" list="usl${i}" dir="auto" maxlength="80" value="${esc(f.section)}" placeholder="القسم (العملي غالباً بدون)"><datalist id="usl${i}">${secsOf(f.subj, f.kind).filter(Boolean).map((x) => `<option value="${esc(x)}">`).join("")}</datalist>
        <input data-n="${i}" type="text" maxlength="9" dir="ltr" value="${esc(numLabel(f) || "")}" placeholder="الرقم: 3 أو 2+3 (فارغ = التالي)"></div>` : ""}
      <small class="muted">${esc(f.file.name)} · ${mb(f.file.size)} MB · ${kindOf(f.file)}</small>
      ${ex && !f.done ? `<small class="up-m">↪ ينضاف للمحاضرة الموجودة «${esc(ex.title)}» (رقم ${ex.number})</small>` : ""}
      <div class="up-bar"><i style="width:${(f.p || 0) * 100}%"></i></div>${f.err ? `<small class="danger-t">${esc(f.err)}</small>` : ""}</div>`;
  };
  const draw = () => {
    $("#ul", b).innerHTML = files.length ? `<div class="up-list">${files.map(row).join("")}</div>` : "";
    const fix = async (i, fn) => { const f = files[i]; fn(f); await need(f.subj); f.isNew = !!f.section && !secsOf(f.subj, f.kind).includes(f.section); f.warn = !f.subj ? "اختار المادة" : f.isNew ? "قسم جديد — تأكد من الاسم" : ""; draw(); };
    $$("[data-t]", b).forEach((x) => (x.oninput = () => (files[+x.dataset.t].title = x.value)));
    $$("[data-x]", b).forEach((x) => (x.onclick = () => { files.splice(+x.dataset.x, 1); draw(); }));
    $$("[data-pl]", b).forEach((x) => (x.onclick = () => { const f = files[+x.dataset.pl]; f.open = !f.open; draw(); }));
    $$("[data-us]", b).forEach((x) => (x.onchange = () => fix(+x.dataset.us, (f) => (f.subj = x.value))));
    $$("[data-uk]", b).forEach((x) => (x.onchange = () => fix(+x.dataset.uk, (f) => (f.kind = x.value))));
    $$("[data-usec]", b).forEach((x) => (x.onchange = () => fix(+x.dataset.usec, (f) => (f.section = x.value.trim().slice(0, 80)))));
    $$("[data-n]", b).forEach((x) => (x.onchange = () => fix(+x.dataset.n, (f) => Object.assign(f, parseNum(x.value)))));
    const go = $("#ugo", b), left = files.filter((f) => !f.done).length;
    go.disabled = !left || files.some((f) => f.st === "ai"); if (!go.dataset.busy) go.textContent = left > 1 ? `ارفع (${left})` : "ارفع";
  };
  // المساعد: كل 6 ملفات بطلب واحد
  const apply = (f, r) => {
    const subj = o.SUBJ.some((s) => s.id === r.subject) ? r.subject : f.subj;
    const kind = r.kind === "practical" || r.kind === "theory" ? r.kind : f.kind;
    const secs = secsOf(subj, kind);
    let section = typeof r.section === "string" ? r.section.trim().slice(0, 80) : f.section;
    const hit = secs.find((x) => x.toLowerCase() === section.toLowerCase()); if (hit !== undefined) section = hit;
    const n = Number.isInteger(r.number) && r.number > 0 && r.number < 1000 ? r.number : f.number;
    const nt = Number.isInteger(r.numTo) && n && r.numTo > n && r.numTo < 1000 ? r.numTo : n === f.number ? f.numTo : null;
    const title = String(r.title || "").replace(/\s+/g, " ").trim().slice(0, 140) || (n ? `${kind === "practical" ? "Lab" : "Lec"} ${n}` : f.title);
    Object.assign(f, { subj, kind, section, number: n || null, numTo: nt || null, title, isNew: !!section && !secs.includes(section) });
    f.warn = !subj ? "اختار المادة" : f.isNew ? "قسم جديد — تأكد من الاسم" : (+r.conf || 0) < 0.6 ? "مو متأكد من المكان — تأكد" : "";
    f.open = !!f.warn;
  };
  async function detect(add) {
    const A = await import("./ai.js");
    if ((S.pub && S.pub.emg && S.pub.emg.ai && !isStaffNow()) || !(await A.aiReady().catch(() => false))) return false;
    await Promise.all(o.SUBJ.map(async (s) => { if (!LEC[s.id]) LEC[s.id] = (o.all && o.all(s.id)) || (await getLecturesOf(s.id).catch(() => [])); }));
    const map = {};
    o.SUBJ.forEach((s) => { map[s.id] = { name: s.name, theory: {}, practical: {} };
      lecs(s.id).forEach((l) => { if (l.kind !== "theory" && l.kind !== "practical") return; const k = (l.section || "").trim(), m = map[s.id][l.kind]; (m[k] = m[k] || []).length < 25 && m[k].push(`${l.number ? numLabel(l) + ". " : ""}${String(l.title || "").slice(0, 60)}`); }); });
    for (let k = 0; k < add.length; k += 6) {
      const chunk = add.slice(k, k + 6), info = await Promise.all(chunk.map((f) => firstPage(f.file)));
      const parts = [{ text: `COURSE MAP — subject id → {name, theory: {section: [existing "number. title"]}, practical: {...}}:\n${JSON.stringify(map)}\n${o.subj ? `The admin opened the uploader from subject "${o.subj}", kind "${o.kind || "theory"}"${o.section ? `, section "${o.section}"` : ""} — prefer it when the files fit.\n` : ""}FILES:` }];
      chunk.forEach((f, j) => {
        parts.push({ text: `FILE i=${j}: name «${f.file.name}», ${info[j].pages || "?"} pages. First-page text: «${info[j].text || (info[j].img ? "(scanned — see the image after this line)" : "(none)")}»` });
        if (info[j].img) parts.push({ inlineData: { mimeType: "image/jpeg", data: info[j].img } });
      });
      try {
        const out = String(await A.geminiRaw([{ role: "user", parts }], UP_SYS, { json: true, max: 3000 }));
        const j = JSON.parse(out.slice(out.indexOf("{"), out.lastIndexOf("}") + 1));
        (Array.isArray(j.files) ? j.files : []).forEach((r) => { const f = chunk[r.i]; if (f && f.st === "ai") { apply(f, r); f.st = ""; } });
      } catch (e) { console.warn("upload ai", e); }
      chunk.forEach((f) => { if (f.st === "ai") { f.st = ""; f.open = !f.subj; f.warn = f.subj ? "" : "اختار المادة"; } });
      draw();
    }
    return true;
  }
  const ufi = $("#uf", b); if (ufi) ufi.onchange = async (e) => {
    const add = [...e.target.files].map((file) => { const g = guessTitle(file.name); return { file, title: g.title, number: g.number, numTo: g.numTo, subj: o.subj || "", kind: o.kind || "theory", section: o.section || "", st: "ai" }; });
    e.target.value = ""; if (!add.length) return;
    await need(o.subj); files = [...files, ...add]; draw();
    let ok = false; try { ok = await detect(add); } catch (err) { console.warn("detect", err); }
    if (!ok) add.forEach((f) => { f.st = ""; f.open = !f.subj; f.warn = f.subj ? "" : "اختار المادة"; });
    await Promise.all([...new Set(files.map((f) => f.subj))].map(need));
    files.sort((a, c) => (a.subj + a.kind + a.section).localeCompare(c.subj + c.kind + c.section) || (a.number || 999) - (c.number || 999)); draw();
  };
  const con = $("#ucon", b);
  if (con) con.onclick = async () => { con.disabled = true; con.textContent = "يحوّلك لـ Google…";
    try { await connectDrive({ s: o.subj || "", k: o.kind || "theory", c: o.section || "" }); }
    catch (e) { con.disabled = false; con.textContent = "🔑 ربط حساب الرفع"; toast(e.message === "noclient" ? "حط Client ID حساب الرفع بالإدارة ← الإعدادات" : "تعذر: " + e.message, "err"); } };
  $("#ugo", b).onclick = async () => {
    const todo = files.filter((f) => !f.done);
    const bad = todo.find((f) => !f.subj || !String(f.title || "").trim());
    if (bad) { bad.open = true; bad.warn = !bad.subj ? "اختار المادة" : "اكتب عنوان"; draw(); return toast(!bad.subj ? "اختار المادة لكل ملف" : "كل ملف يحتاج عنوان", "err"); }
    const btn = $("#ugo", b); btn.disabled = true; btn.dataset.busy = "1"; btn.textContent = "يطلب إذن Google…";
    const stop = (m) => { delete btn.dataset.busy; btn.disabled = false; draw(); if (m) toast(m, "err"); };
    try { if (!demo() && !useRelay()) await checkAccount(await token()); }
    catch (e) { console.error(e); const m = String(e.message || "");
      return stop(m === "noclient" ? "حط Client ID حساب الرفع بالإدارة ← الإعدادات" : m.startsWith("wrongacct:") ? `اخترت ${m.slice(10)} — اختار حساب الرفع المحدد بالإعدادات` : m === "auth" ? "انتهت صلاحية الربط — اربط حساب الرفع مرة ثانية" : /popup/i.test(m) ? "انسدت نافذة Google — اسمح بالنوافذ المنبثقة وحاول مرة ثانية" : "ما انطى Google إذن: " + m); }
    // المحاضرات الحالية (جديدة من الخادم) حتى الأرقام والمطابقة تكون صحيحة
    for (const sb of new Set(todo.map((f) => f.subj))) LEC[sb] = (await getLecturesOf(sb, true).catch(() => null)) || lecs(sb);
    let root = null; const next = {}, made = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i]; if (f.done) continue;
      const subjName = sName(f.subj) || f.subj, section = (f.section || "").trim(), key = `${f.subj}|${f.kind}|${section}`, fold = section || (f.kind === "practical" ? "عملي" : "نظري");
      const same = lecs(f.subj).filter((x) => x.kind === f.kind && (x.section || "").trim() === section);
      if (!(key in next)) next[key] = Math.max(0, ...same.map((x) => x.numTo || x.number || 0)) + 1;
      btn.textContent = `جاري الرفع ${made.length + 1} من ${todo.length}…`;
      const bar = (p) => { f.p = p; const el = $(`[data-i="${i}"] .up-bar i`, b); if (el) el.style.width = p * 100 + "%"; };
      try {
        let id;
        if (demo()) id = await new Promise((r) => { let p = 0; const t = setInterval(() => { p += 0.25; bar(p); if (p >= 1) { clearInterval(t); r("demo" + i + Date.now()); } }, 120); });
        else if (useRelay()) id = await relayUpload(f.file, [subjName, fold], bar);
        else { root = root || (await folder(ROOT, null)); id = await uploadOne(f.file, await folder(fold, await folder(subjName, root)), bar); }
        const url = `https://drive.google.com/file/d/${id}/view`, ex = match(f);
        if (ex) {
          const links = [...(ex.links || []).filter((x) => x.url !== url), { label: kindOf(f.file), url }].slice(-8);
          const rename = /^(lec(ture)?|lab|محاضرة)\s*\d+$/i.test((ex.title || "").trim()) && f.title.trim() && !/^(lec(ture)?|lab|محاضرة)?\s*\d+$/i.test(f.title.trim());
          await S.api.update(`lectures/${ex.id}`, { links, fileAt: NOW, ...(rename ? { title: f.title.trim().slice(0, 140) } : {}) }); // fileAt: «جديد» عند الطلاب
          ex.links = links; if (rename) ex.title = f.title.trim().slice(0, 140); audit("lecture_upload", ex.id, f.title);
          made.push({ f, title: ex.title, section });
        } else {
          const number = f.number || next[key]++;
          next[key] = Math.max(next[key], (f.numTo || number) + 1);
          const data = { numTo: f.numTo || null, subject: f.subj, kind: f.kind, section, title: f.title.trim().slice(0, 140), number, date: null, lecturer: "", links: [{ label: kindOf(f.file), url }], target: "all", order: Date.now() + i, createdBy: S.user.uid, createdAt: NOW };
          const lid = await S.api.add("lectures", data);
          LEC[f.subj] = [...lecs(f.subj), { id: lid, ...data }]; audit("lecture_upload", lid, f.title);
          made.push({ f, title: data.title, section });
        }
        f.done = true; f.p = 1; f.err = "";
      } catch (e) { console.error(e); f.err = "فشل: " + (e.message || e); }
      draw();
    }
    const ann = $("#uann", b); if (ann) try { localStorage.setItem(ANN, ann.checked ? "1" : "0"); } catch {}
    if (made.length && ann && ann.checked) {
      const { publish } = await import("./compose.js");
      const base = location.origin + location.pathname, groups = {};
      made.forEach((m) => { const k = `${m.f.subj}/${m.f.kind}/${m.section}`; (groups[k] = groups[k] || { m: m.f, section: m.section, t: [] }).t.push(m.title); });
      const G = Object.values(groups), subs = [...new Set(G.map((g) => sName(g.m.subj)))];
      const where = (g) => `${sName(g.m.subj)}${g.section ? ` — ${g.section}` : g.m.kind === "practical" ? " — عملي" : ""}`;
      await publish({ title: G.length === 1 ? `${where(G[0])}: ملازم جديدة` : `ملازم جديدة: ${subs.join("، ")}`.slice(0, 120),
        body: G.map((g) => `${G.length > 1 ? where(g) + ":\n" : ""}${g.t.map((t) => "• " + t).join("\n")}`).join("\n\n").slice(0, 3800), category: "lectures", target: "all",
        links: G.slice(0, 4).map((g) => `📚 ${G.length > 1 ? where(g) : "افتح القسم"} | ${base}#lec/${g.m.subj}/${g.m.kind}/${encodeURIComponent(g.section)}`), pinned: false, requireAck: false }).catch((e) => console.error(e));
    }
    const failed = files.filter((f) => !f.done).length, first = (made.find((m) => m.f.subj === o.subj) || made[0] || {}).f || {};
    delete btn.dataset.busy;
    if (!failed) { closeSheet(); toast(`انرفعت ${made.length} ✓`); o.done && o.done(first.subj || o.subj, first.kind || o.kind); }
    else { btn.disabled = false; btn.textContent = `أعد رفع الفاشلة (${failed})`; toast(`${made.length} انرفعت، ${failed} فشلت`, "err"); o.done && o.done(first.subj || o.subj, first.kind || o.kind, true); }
  };
}

/* ---------- لزر «تعديل» بالمحاضرة: رفع ملف واحد (إضافة أو استبدال) ---------- */
// نجيب ملف من Drive (بس الملفات اللي رفعتها المنصة، بصلاحية drive.file) حتى يقراه المساعد
export const driveFileId = (u) => (String(u || "").match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([\w-]{20,})/) || [])[1] || "";
export async function driveFetch(fileId) {
  const r = await fetch(`${API}/files/${encodeURIComponent(fileId)}?alt=media`, { headers: { Authorization: "Bearer " + (await token()) } });
  if (!r.ok) throw new Error("drive " + r.status);
  return r.blob();
}
// 🛰 رفع عن طريق وسيط (Google Apps Script بحساب الرفع): لرافعي الملازم — بدون ما يحتاجون ربط Google أو معلومات سرية
// الوسيط يتأكد من هوية الطالب وصلاحيته من Firestore نفسها بالتوكن مالته، ويحفظ الملف بنفس فولدرات Drive الدفعة
export const useRelay = () => !demo() && !!(S.pub && S.pub.upRelay) && !isStaffNow();
const isStaffNow = () => !!(S.profile && ["admin", "assistant"].includes(S.profile.role));
export function relayUpload(file, path, onP = () => {}) {
  return new Promise(async (res, rej) => {
    try {
      if (file.size > 24 * 1048576) throw new Error("الملف أكبر من 24MB — قسّمه أو اطلب من الكادر يرفعه");
      const data = await new Promise((r, j) => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(",")[1]); fr.onerror = j; fr.readAsDataURL(file); });
      const token = await S.api.idToken();
      const x = new XMLHttpRequest(); x.open("POST", S.pub.upRelay); x.setRequestHeader("Content-Type", "text/plain;charset=utf-8");
      x.upload.onprogress = (e) => e.lengthComputable && onP(Math.min(0.95, e.loaded / e.total));
      x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText); } catch {} if (j.id) { onP(1); res(j.id); } else rej(new Error(j.error === "perm" ? "ما عندك صلاحية رفع الملازم" : j.error === "auth" ? "سجّل خروج ودخول وجرّب مرة ثانية" : j.error || "فشل الرفع (" + x.status + ")")); };
      x.onerror = () => rej(new Error("network"));
      x.send(JSON.stringify({ token, name: file.name, mime: file.type || "application/octet-stream", data, path }));
    } catch (e) { rej(e); }
  });
}
export const driveReady = () => demo() || valid() || useRelay();
// أي رفع من المنصة: الوسيط إذا موجود (يشتغل للكل اللي عنده صلاحية)، وإلا ربط Drive المباشر للكادر
export const canUploadAny = () => demo() || !!(S.pub && S.pub.upRelay) || valid();
export async function uploadAny(file, path, onP = () => {}) {
  if (!demo() && isOff()) throw new Error("📶 الرفع يحتاج نت"); // 📴
  if (demo()) { onP(1); return `https://drive.google.com/file/d/demo${Date.now()}${Math.random().toString(36).slice(2, 6)}/view`; }
  if (S.pub && S.pub.upRelay) return `https://drive.google.com/file/d/${await relayUpload(file, path, onP)}/view`;
  if (!valid()) throw new Error("nodrive");
  return (await uploadFileTo(file, path[0], path[1], onP)).url;
}
export async function uploadFileTo(file, subjName, section, onP = () => {}) {
  if (demo()) { onP(1); return { label: kindOf(file), url: "https://drive.google.com/file/d/demo" + Date.now() + "/view" }; }
  if (useRelay()) { const id = await relayUpload(file, [subjName || "مواد", section || "عام"], onP); return { label: kindOf(file), url: `https://drive.google.com/file/d/${id}/view` }; }
  await checkAccount(await token());
  const parent = await folder(section || "عام", await folder(subjName || "مواد", await folder(ROOT, null)));
  const id = await uploadOne(file, parent, onP);
  return { label: kindOf(file), url: `https://drive.google.com/file/d/${id}/view` };
}
