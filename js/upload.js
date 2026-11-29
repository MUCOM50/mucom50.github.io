// رفع الملازم مباشرة من الموقع: تختار الملفات من التلفون ← تنرفع على Google Drive مالتك ← تنضاف كمحاضرات بروابطها
// يحتاج: Google Drive API مفعّل بمشروع Firebase + Client ID وإيميل حساب الرفع بالإعدادات. صلاحية drive.file (المنصة تشوف بس الملفات اللي هي رفعتها)
import { S, audit } from "./state.js";
import { NOW } from "./data.js";
import { $, $$, esc, toast, openSheet, closeSheet } from "./ui.js";

const SCOPE = "https://www.googleapis.com/auth/drive.file";
const API = "https://www.googleapis.com/drive/v3", UP = "https://www.googleapis.com/upload/drive/v3";
const ROOT = "MUCOM 50 — ملازم المنصة";
let TOK = null, TOK_AT = 0;
const demo = () => S.api.demo;

// نطلب صلاحية Drive من حساب الرفع المحدد بالإعدادات (Google Identity Services) — مو بالضرورة حساب الدخول
let CFG = null;
async function cfg() { if (!CFG) CFG = (await S.api.get("config/private").catch(() => null)) || {}; return CFG; }
function loadGIS() {
  if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
  return new Promise((res, rej) => { const s = document.createElement("script"); s.src = "https://accounts.google.com/gsi/client"; s.onload = res; s.onerror = () => rej(new Error("gis")); document.head.appendChild(s); });
}
// نافذة Google لازم تنفتح مباشرة ويا الضغطة (بدون انتظار قبلها) وإلا المتصفح يسدها — فنجهّز كلشي قبل
let TC = null, PEND = null, PICK = false;
export async function prepare() {
  const c = await cfg(); if (!c.driveClientId) return false;
  await loadGIS();
  if (!TC) TC = google.accounts.oauth2.initTokenClient({ client_id: c.driveClientId, scope: SCOPE, hint: c.driveEmail || undefined,
    callback: (r) => { const p = PEND; PEND = null; if (!p) return; r && r.access_token ? p.res(r.access_token) : p.rej(new Error((r && r.error) || "denied")); },
    error_callback: (e) => { const p = PEND; PEND = null; if (p) p.rej(new Error((e && e.type) || "popup")); } });
  return true;
}
const valid = () => TOK && Date.now() - TOK_AT < 50 * 60e3;
// تنادى مباشرة داخل الضغطة
function askNow() {
  if (valid()) return Promise.resolve(TOK);
  if (!TC) return Promise.reject(new Error(CFG && !CFG.driveClientId ? "noclient" : "notready"));
  return new Promise((res, rej) => { PEND = { res, rej }; TC.requestAccessToken({ prompt: PICK ? "select_account" : "" }); });
}
async function token() {
  if (valid()) return TOK;
  throw new Error("auth");
}
async function checkAccount(t) {
  const c = await cfg(); if (!c.driveEmail) return;
  const who = await fetch(`${API}/about?fields=user(emailAddress)`, { headers: { Authorization: `Bearer ${t}` } }).then((r) => r.json()).catch(() => ({}));
  const em = who.user && who.user.emailAddress;
  if (em && em.toLowerCase() !== c.driveEmail.toLowerCase()) { TOK = null; PICK = true; throw new Error("wrongacct:" + em); }
}
async function gd(path, opt = {}) {
  const t = await token();
  const r = await fetch(API + path, { ...opt, headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json", ...(opt.headers || {}) } });
  if (r.status === 401) { TOK = null; throw new Error("auth"); }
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
  const base = name.replace(/\.[a-z0-9]+$/i, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
  const m = base.match(/(?:^|\b)(?:lec(?:ture)?|l|محاضرة|lab)\s*[-.#]?\s*(\d{1,3})\b/i) || base.match(/^(\d{1,3})\b/);
  const n = m ? +m[1] : null;
  return { title: base.slice(0, 140), number: n };
}
const kindOf = (f) => (/\.pptx?$/i.test(f.name) ? "PPT" : /\.pdf$/i.test(f.name) ? "PDF" : /\.docx?$/i.test(f.name) ? "Word" : "ملف");
const mb = (n) => (n / 1048576).toFixed(1);

/* opts: {SUBJ, subj, kind, section, sections, KINDS, existing(subj,kind,section)->lectures, done()} */
export function openUpload(o) {
  let files = [];
  const b = openSheet(`<div class="form"><h2>📤 رفع ملازم</h2>
    <p class="muted small">اختار الملفات من تلفونك. كل ملف ينرفع على Google Drive حساب الرفع (المحدد بالإعدادات) وينضاف محاضرة بالقسم ويا رابطه. أول مرة يطلب منك Google إذن.</p>
    <div class="two"><label class="field"><span>المادة</span><select id="us">${o.SUBJ.map((s) => `<option value="${esc(s.id)}" ${s.id === o.subj ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label>
      <label class="field"><span>النوع</span><select id="uk">${Object.entries(o.KINDS).map(([k, t]) => `<option value="${k}" ${(o.kind || "theory") === k ? "selected" : ""}>${t}</option>`).join("")}</select></label></div>
    <label class="field"><span>القسم</span><input id="usec" list="usecl" dir="auto" maxlength="80" value="${esc(o.section || "")}" placeholder="مثل Pharmacokinetics"><datalist id="usecl"></datalist></label>
    <label class="btn file-btn block">📎 اختار الملفات (PDF / PPT)<input type="file" id="uf" multiple accept=".pdf,.ppt,.pptx,.doc,.docx,application/pdf" hidden></label>
    <div id="ul"></div>
    <label class="switch"><input type="checkbox" id="uann"><i></i><span>انشر تبليغ للطلاب بعد الرفع (ويا زر يوديهم للقسم)</span></label>
    <button class="btn primary block" id="ugo" disabled>رفع وإضافة</button></div>`);
  const secList = () => { $("#usecl", b).innerHTML = o.sections($("#us", b).value, $("#uk", b).value).map((x) => `<option value="${esc(x)}">`).join(""); };
  $("#us", b).onchange = secList; $("#uk", b).onchange = secList; secList();
  const draw = () => {
    $("#ul", b).innerHTML = files.length ? `<div class="up-list">${files.map((f, i) => `<div class="up-it" data-i="${i}"><div class="up-r"><input data-t="${i}" value="${esc(f.title)}" dir="auto"><input data-n="${i}" type="number" min="1" inputmode="numeric" value="${f.number || ""}" placeholder="#"><button class="lnk danger-t" data-x="${i}">✕</button></div>
      <small class="muted">${esc(f.file.name)} · ${mb(f.file.size)} MB · ${kindOf(f.file)}</small><div class="up-bar"><i style="width:${(f.p || 0) * 100}%"></i></div>${f.err ? `<small class="danger-t">${esc(f.err)}</small>` : ""}</div>`).join("")}</div>` : "";
    $$("[data-t]", b).forEach((x) => (x.oninput = () => (files[+x.dataset.t].title = x.value)));
    $$("[data-n]", b).forEach((x) => (x.oninput = () => (files[+x.dataset.n].number = +x.value || null)));
    $$("[data-x]", b).forEach((x) => (x.onclick = () => { files.splice(+x.dataset.x, 1); draw(); }));
    $("#ugo", b).disabled = !files.length;
  };
  $("#uf", b).onchange = (e) => {
    const add = [...e.target.files].map((file) => ({ file, ...guessTitle(file.name) }));
    files = [...files, ...add].sort((a, c) => (a.number || 999) - (c.number || 999)); e.target.value = ""; draw();
  };
  if (!demo()) prepare().then((ok) => { if (!ok) $("#ugo", b).insertAdjacentHTML("beforebegin", `<p class="warn-t">⚠️ حساب الرفع مو مضبوط — حط Client ID بالإدارة ← الإعدادات.</p>`); }).catch((e) => console.error(e));
  $("#ugo", b).onclick = async () => {
    const subj = $("#us", b).value, kind = $("#uk", b).value, section = $("#usec", b).value.trim();
    if (!section) return toast("اكتب اسم القسم", "err");
    if (files.some((f) => !String(f.title || "").trim())) return toast("كل ملف يحتاج عنوان", "err");
    // قبل أي انتظار نفتح نافذة Google، حتى المتصفح ما يسدها
    const tp = demo() ? null : askNow(); if (tp) tp.catch(() => {});
    const btn = $("#ugo", b); btn.disabled = true; btn.textContent = "يطلب إذن Google…";
    try { if (!demo()) { const t = await tp; TOK = t; TOK_AT = Date.now(); await checkAccount(t); } }
    catch (e) { console.error(e); btn.disabled = false; btn.textContent = "رفع وإضافة";
      const m = String(e.message || "");
      return toast(m === "noclient" ? "حط Client ID حساب الرفع بالإدارة ← الإعدادات" : m.startsWith("wrongacct:") ? `اخترت ${m.slice(10)} — اختار حساب الرفع المحدد بالإعدادات` : m === "notready" ? "ثواني وحدة… جاري التجهيز، دوس مرة ثانية" : /popup/i.test(m) ? "انسدت نافذة Google — اسمح بالنوافذ المنبثقة وحاول مرة ثانية" : "ما انطى Google إذن: " + m, "err"); }
    const subjName = (o.SUBJ.find((s) => s.id === subj) || {}).name || subj;
    let parent = null;
    try { if (!demo()) { const r = await folder(ROOT, null), sf = await folder(subjName, r); parent = await folder(section, sf); } }
    catch (e) { console.error(e); btn.disabled = false; btn.textContent = "رفع وإضافة"; return toast("تعذر إنشاء الفولدر: " + e.message, "err"); }
    const same = o.existing(subj, kind, section);
    let next = Math.max(0, ...same.map((x) => x.number || 0)) + 1;
    const made = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i]; if (f.done) continue;
      btn.textContent = `جاري الرفع ${i + 1} من ${files.length}…`;
      try {
        const id = demo() ? (await new Promise((r) => { let p = 0; const t = setInterval(() => { p += 0.25; f.p = p; draw(); if (p >= 1) { clearInterval(t); r("demo" + i); } }, 120); }))
          : await uploadOne(f.file, parent, (p) => { f.p = p; const bar = $(`[data-i="${i}"] .up-bar i`, b); if (bar) bar.style.width = p * 100 + "%"; });
        const url = `https://drive.google.com/file/d/${id}/view`;
        const number = f.number || next++;
        const lid = await S.api.add("lectures", { subject: subj, kind, section, title: f.title.trim().slice(0, 140), number, date: null, lecturer: "", links: [{ label: kindOf(f.file), url }], target: "all", order: Date.now() + i, createdBy: S.user.uid, createdAt: NOW });
        audit("lecture_upload", lid, f.title); f.done = true; f.p = 1; f.err = ""; made.push(f.title);
      } catch (e) { console.error(e); f.err = "فشل: " + (e.message || e); }
      draw();
    }
    if (made.length && $("#uann", b).checked) {
      const { publish } = await import("./compose.js");
      const base = location.origin + location.pathname;
      await publish({ title: `${subjName}: ملازم جديدة — ${section}`, body: `انرفعت ${made.length} ${made.length === 1 ? "ملزمة" : "ملازم"}:\n${made.map((t) => "• " + t).join("\n")}`, category: "lectures", target: "all",
        links: [`📚 افتح القسم | ${base}#lec/${subj}/${kind}/${encodeURIComponent(section)}`], pinned: false, requireAck: false }).catch((e) => console.error(e));
    }
    const failed = files.filter((f) => !f.done).length;
    if (!failed) { closeSheet(); toast(`انرفعت ${made.length} ✓`); o.done && o.done(subj, kind); }
    else { btn.disabled = false; btn.textContent = `أعد رفع الفاشلة (${failed})`; toast(`${made.length} انرفعت، ${failed} فشلت`, "err"); o.done && o.done(subj, kind, true); }
  };
}
