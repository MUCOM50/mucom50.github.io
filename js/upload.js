// رفع الملازم مباشرة من الموقع: تختار الملفات من التلفون ← تنرفع على Google Drive مالتك ← تنضاف كمحاضرات بروابطها
// يحتاج: Google Drive API مفعّل بمشروع Firebase + Client ID وإيميل حساب الرفع بالإعدادات. صلاحية drive.file (المنصة تشوف بس الملفات اللي هي رفعتها)
import { S, audit } from "./state.js";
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
  const c = await cfg(); if (!c.driveClientId) throw new Error("noclient");
  const q = new URLSearchParams({ client_id: c.driveClientId, redirect_uri: location.origin + "/", response_type: "token", scope: SCOPE, include_granted_scopes: "true", state: "up:" + JSON.stringify(state) });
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

/* opts: {SUBJ, subj, kind, section, sections, KINDS, existing(subj,kind,section)->lectures, done()} */
export async function openUpload(o) {
  if (!demo()) await cfg().catch(() => {});
  let files = [];
  const b = openSheet(`<div class="form"><h2>📤 رفع ملازم</h2>
    <p class="muted small">اختار الملفات من تلفونك. كل ملف ينرفع على Google Drive الدفعة وينضاف محاضرة بالقسم ويا رابطه.${useRelay() ? "" : " أول مرة يطلب منك Google إذن."}</p>
    <div class="two"><label class="field"><span>المادة</span><select id="us">${o.SUBJ.map((s) => `<option value="${esc(s.id)}" ${s.id === o.subj ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label>
      <label class="field"><span>النوع</span><select id="uk">${Object.entries(o.KINDS).map(([k, t]) => `<option value="${k}" ${(o.kind || "theory") === k ? "selected" : ""}>${t}</option>`).join("")}</select></label></div>
    <label class="field"><span>القسم <em>(اختياري — العملي غالباً بدون قسم)</em></span><input id="usec" list="usecl" dir="auto" maxlength="80" value="${esc(o.section || "")}" placeholder="مثل Pharmacokinetics"><datalist id="usecl"></datalist></label>
    ${demo() || valid() || useRelay() ? `<label class="btn file-btn block">📎 اختار الملفات (PDF / PPT)<input type="file" id="uf" multiple accept=".pdf,.ppt,.pptx,.doc,.docx,application/pdf" hidden></label>`
      : `<div class="note-card">أول شي اربط حساب الرفع (مرة كل ساعة): تروح لصفحة Google، تختار <b>${esc((CFG && CFG.driveEmail) || "حساب الرفع")}</b> وتوافق، وترجع هنا بروحك.</div><button class="btn primary block" id="ucon">🔑 ربط حساب الرفع</button>`}
    <div id="ul"></div>
    ${isStaffNow() ? `<label class="switch"><input type="checkbox" id="uann"><i></i><span>انشر تبليغ للطلاب بعد الرفع (ويا زر يوديهم للقسم)</span></label>` : ""}
    <button class="btn primary block" id="ugo" disabled>رفع وإضافة</button></div>`);
  const secList = () => { $("#usecl", b).innerHTML = o.sections($("#us", b).value, $("#uk", b).value).map((x) => `<option value="${esc(x)}">`).join(""); };
  $("#us", b).onchange = secList; $("#uk", b).onchange = secList; secList();
  // ملف رقمه نفس رقم محاضرة موجودة بنفس القسم ← ينضاف إلها بدل ما يسوي محاضرة جديدة
  const match = (f) => { const sec = $("#usec", b).value.trim(); if (!f.number) return null; return o.existing($("#us", b).value, $("#uk", b).value, sec).find((x) => +x.number === +f.number) || null; };
  $("#usec", b).addEventListener("input", () => draw());
  const draw = () => {
    $("#ul", b).innerHTML = files.length ? `<div class="up-list">${files.map((f, i) => `<div class="up-it" data-i="${i}"><div class="up-r"><input data-t="${i}" value="${esc(f.title)}" dir="auto"><input data-n="${i}" type="text" maxlength="9" dir="ltr" value="${esc(numLabel(f) || "")}" placeholder="# أو 2+3"><button class="lnk danger-t" data-x="${i}">✕</button></div>
      <small class="muted">${esc(f.file.name)} · ${mb(f.file.size)} MB · ${kindOf(f.file)}</small>${(() => { const ex = match(f); return ex ? `<small class="up-m">↪ ينضاف للمحاضرة الموجودة «${esc(ex.title)}» (رقم ${ex.number})</small>` : ""; })()}<div class="up-bar"><i style="width:${(f.p || 0) * 100}%"></i></div>${f.err ? `<small class="danger-t">${esc(f.err)}</small>` : ""}</div>`).join("")}</div>` : "";
    $$("[data-t]", b).forEach((x) => (x.oninput = () => (files[+x.dataset.t].title = x.value)));
    $$("[data-n]", b).forEach((x) => (x.oninput = () => Object.assign(files[+x.dataset.n], parseNum(x.value))));
    $$("[data-x]", b).forEach((x) => (x.onclick = () => { files.splice(+x.dataset.x, 1); draw(); }));
    $("#ugo", b).disabled = !files.length;
  };
  const ufi = $("#uf", b); if (ufi) ufi.onchange = (e) => {
    const add = [...e.target.files].map((file) => ({ file, ...guessTitle(file.name) }));
    files = [...files, ...add].sort((a, c) => (a.number || 999) - (c.number || 999)); e.target.value = ""; draw();
  };
  const con = $("#ucon", b);
  if (con) con.onclick = async () => { con.disabled = true; con.textContent = "يحوّلك لـ Google…";
    try { await connectDrive({ s: $("#us", b).value, k: $("#uk", b).value, c: $("#usec", b).value.trim() }); }
    catch (e) { con.disabled = false; con.textContent = "🔑 ربط حساب الرفع"; toast(e.message === "noclient" ? "حط Client ID حساب الرفع بالإدارة ← الإعدادات" : "تعذر: " + e.message, "err"); } };
  $("#ugo", b).onclick = async () => {
    const subj = $("#us", b).value, kind = $("#uk", b).value, section = $("#usec", b).value.trim();
    if (files.some((f) => !String(f.title || "").trim())) return toast("كل ملف يحتاج عنوان", "err");

    const btn = $("#ugo", b); btn.disabled = true; btn.textContent = "يطلب إذن Google…";
    try { if (!demo() && !useRelay()) await checkAccount(await token()); }
    catch (e) { console.error(e); btn.disabled = false; btn.textContent = "رفع وإضافة";
      const m = String(e.message || "");
      return toast(m === "noclient" ? "حط Client ID حساب الرفع بالإدارة ← الإعدادات" : m.startsWith("wrongacct:") ? `اخترت ${m.slice(10)} — اختار حساب الرفع المحدد بالإعدادات` : m === "auth" ? "انتهت صلاحية الربط — اربط حساب الرفع مرة ثانية" : /popup/i.test(m) ? "انسدت نافذة Google — اسمح بالنوافذ المنبثقة وحاول مرة ثانية" : "ما انطى Google إذن: " + m, "err"); }
    const subjName = (o.SUBJ.find((s) => s.id === subj) || {}).name || subj;
    let parent = null;
    const rpath = [subjName, section || (kind === "practical" ? "عملي" : "نظري")];
    try { if (!demo() && !useRelay()) { const r = await folder(ROOT, null), sf = await folder(subjName, r); parent = await folder(section || (kind === "practical" ? "عملي" : "نظري"), sf); } }
    catch (e) { console.error(e); btn.disabled = false; btn.textContent = "رفع وإضافة"; return toast("تعذر إنشاء الفولدر: " + e.message, "err"); }
    const same = o.existing(subj, kind, section);
    let next = Math.max(0, ...same.map((x) => x.number || 0)) + 1;
    const made = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i]; if (f.done) continue;
      btn.textContent = `جاري الرفع ${i + 1} من ${files.length}…`;
      try {
        const id = demo() ? (await new Promise((r) => { let p = 0; const t = setInterval(() => { p += 0.25; f.p = p; draw(); if (p >= 1) { clearInterval(t); r("demo" + i); } }, 120); }))
          : useRelay() ? await relayUpload(f.file, rpath, (p) => { f.p = p; const bar = $(`[data-i="${i}"] .up-bar i`, b); if (bar) bar.style.width = p * 100 + "%"; })
          : await uploadOne(f.file, parent, (p) => { f.p = p; const bar = $(`[data-i="${i}"] .up-bar i`, b); if (bar) bar.style.width = p * 100 + "%"; });
        const url = `https://drive.google.com/file/d/${id}/view`;
        const ex = match(f);
        if (ex) {
          const links = [...(ex.links || []).filter((x) => x.url !== url), { label: kindOf(f.file), url }].slice(-8);
          await S.api.update(`lectures/${ex.id}`, { links, ...(/^(lec(ture)?|محاضرة)\s*\d+$/i.test((ex.title || "").trim()) && f.title.trim() && !/^(lec(ture)?|محاضرة)?\s*\d+$/i.test(f.title.trim()) ? { title: f.title.trim().slice(0, 140) } : {}) });
          ex.links = links; audit("lecture_upload", ex.id, f.title); f.done = true; f.p = 1; f.err = ""; made.push(ex.title); draw(); continue;
        }
        const number = f.number || next++;
        if (f.numTo) next = Math.max(next, f.numTo + 1);
        const lid = await S.api.add("lectures", { numTo: f.numTo || null, subject: subj, kind, section, title: f.title.trim().slice(0, 140), number, date: null, lecturer: "", links: [{ label: kindOf(f.file), url }], target: "all", order: Date.now() + i, createdBy: S.user.uid, createdAt: NOW });
        audit("lecture_upload", lid, f.title); f.done = true; f.p = 1; f.err = ""; made.push(f.title);
      } catch (e) { console.error(e); f.err = "فشل: " + (e.message || e); }
      draw();
    }
    if (made.length && $("#uann", b) && $("#uann", b).checked) {
      const { publish } = await import("./compose.js");
      const base = location.origin + location.pathname;
      await publish({ title: `${subjName}: ملازم جديدة${section ? ` — ${section}` : kind === "practical" ? " — عملي" : ""}`, body: `انرفعت ${made.length} ${made.length === 1 ? "ملزمة" : "ملازم"}:\n${made.map((t) => "• " + t).join("\n")}`, category: "lectures", target: "all",
        links: [`📚 افتح القسم | ${base}#lec/${subj}/${kind}/${encodeURIComponent(section)}`], pinned: false, requireAck: false }).catch((e) => console.error(e));
    }
    const failed = files.filter((f) => !f.done).length;
    if (!failed) { closeSheet(); toast(`انرفعت ${made.length} ✓`); o.done && o.done(subj, kind); }
    else { btn.disabled = false; btn.textContent = `أعد رفع الفاشلة (${failed})`; toast(`${made.length} انرفعت، ${failed} فشلت`, "err"); o.done && o.done(subj, kind, true); }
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
