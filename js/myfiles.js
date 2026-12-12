// 📎 ملف الطالب بـ«ملاحظات الدفعة» (اقتراح طالب، وافق عليه حسن): PDF أو PowerPoint أو Word من تلفونه (لحد 50MB)
//   ينرفع على Google Drive مالته (فولدر «MUCOM 50 — ملفاتي») وينشارك بالرابط حتى الدفعة تفتحه — ورابطه ينحط بالملاحظة وحده.
//   صلاحية drive.file بس: المنصة تشوف الملفات اللي هي رفعتها بس. الملفات مو على Firebase، والملاحظة نفسها مثل قبل (نفس القواعد).
//   الإذن بنفس حساب الدخول (Firebase): بالتلفون الصفحة تروح لـ Google وترجع، وبالحاسبة نافذة صغيرة.
import { S } from "./state.js";
import { needNet, isOff } from "./net.js";
import { firebaseConfig } from "./config.js";

const SCOPE = "https://www.googleapis.com/auth/drive.file";
const API = "https://www.googleapis.com/drive/v3", UP = "https://www.googleapis.com/upload/drive/v3";
const FOLDER = "MUCOM 50 — ملفاتي";
const TK = "mucom50.gtok.me", RK = "mucom50.mfresume", OKK = "mucom50.mf.ok";
export const MAXB = 50 * 1048576;
// الأنواع المسموحة (حسن: PDF و PowerPoint و Word) — الصور إلها زر «📷 صور»
export const KINDS = {
  pdf: { n: "PDF", re: /\.pdf$/i, m: /^application\/pdf$/ },
  ppt: { n: "PowerPoint", re: /\.pptx?$/i, m: /powerpoint|presentationml/ },
  doc: { n: "Word", re: /\.docx?$/i, m: /msword|wordprocessingml/ },
};
export const ACCEPT = ".pdf,.ppt,.pptx,.doc,.docx,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
// بعض التلفونات ترسل الملف بدون نوع: نحدده من الامتداد حتى درايف يعرضه صح
const MIMES = { pdf: "application/pdf", ppt: "application/vnd.ms-powerpoint", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation", doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
const mimeOf = (name) => MIMES[(String(name).match(/\.([a-z]+)$/i) || [])[1]?.toLowerCase()] || "application/octet-stream";
export const kindOf = (f) => Object.keys(KINDS).find((k) => KINDS[k].re.test(f.name || "") || KINDS[k].m.test(f.type || "")) || "";
export const sizeTxt = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(b >= 10485760 ? 0 : 1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
const demo = () => !!(S.api && S.api.demo);
const uid = () => (S.user && S.user.uid) || "";

/* ---------- الرابط: نوع الملف وحجمه يمشون ويا الرابط (#f=pdf&s=كيلوبايت) — Drive يتجاهلهم، فما يحتاج حقل جديد بالقواعد ---------- */
//   &h=1 = «هذا ملف المحاضرة نفسها» (ملزمة ما نزلت بعد): تبين فوك بصفحة المحاضرة، والكادر يعتمدها
export const fileUrl = (id, kind, size, h = false) => `https://drive.google.com/file/d/${id}/view#f=${kind}&s=${Math.round(size / 1024)}${h ? "&h=1" : ""}`;
export function fileInfo(url) {
  const m = String(url || "").match(/^https:\/\/drive\.google\.com\/file\/d\/([\w-]{20,})\/view#f=(pdf|ppt|doc)(?:&s=(\d{1,9}))?(&h=1)?$/);
  return m ? { id: m[1], kind: m[2], n: KINDS[m[2]].n, size: m[3] ? +m[3] * 1024 : 0, h: !!m[4] } : null;
}
// 📥 نسخة من ملف عام بدرايف (الملزمة اللي رفعها طالب، حتى الكادر يعتمدها) — نفس طريقة «دفتري» (مفتاح Firebase العام)
export async function fetchPublic(id) {
  if (demo()) { await new Promise((r) => setTimeout(r, 200)); return new Blob([new Uint8Array(4096)], { type: "application/pdf" }); }
  const r = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?alt=media&key=${encodeURIComponent(firebaseConfig.apiKey)}`);
  if (!r.ok) throw new Error(r.status === 404 ? "gone" : "download");
  return r.blob();
}

/* ---------- الإذن (ساعة) ---------- */
function tok() {
  try { const o = JSON.parse(sessionStorage.getItem(TK) || "null"); if (o && o.t && o.uid === uid() && o.exp - Date.now() > 90e3) return o.t; } catch {}
  return null;
}
const drop = () => { try { sessionStorage.removeItem(TK); } catch {} };
export const ready = () => !!tok(); // التجريبي هم يمر بنفس الخطوات (توكن «demo»)
export const explained = () => { try { return !!localStorage.getItem(OKK); } catch { return false; } };
// يرجّع true إذا صار الإذن هنا (الحاسبة / التجريبي)، أو false إذا الصفحة راحت لـ Google (التلفون) — وقبلها نحفظ وين كان الطالب
export async function connect(resume) {
  if (needNet("ربط Google Drive")) return; // 📴
  try { localStorage.setItem(OKK, "1"); } catch {}
  if (demo()) { sessionStorage.setItem(TK, JSON.stringify({ t: "demo", exp: Date.now() + 55 * 6e4, uid: uid() })); return true; }
  try { sessionStorage.setItem(RK, JSON.stringify({ ...resume, at: Date.now() })); } catch {}
  const t = await S.api.googleToken(SCOPE);
  if (!t) return false; // رايح لـ Google وراجع
  try { sessionStorage.removeItem(RK); sessionStorage.setItem(TK, JSON.stringify({ t, exp: Date.now() + 55 * 6e4, uid: uid() })); } catch {}
  return true;
}
// بعد ما نرجع من Google: وين كان الطالب، وهل انربط (نستنى شوية لحد ما Firebase يخلص)
export async function takeResume() {
  let r = null; try { r = JSON.parse(sessionStorage.getItem(RK) || "null"); sessionStorage.removeItem(RK); } catch {}
  if (!r || !r.lec || Date.now() - (r.at || 0) > 30 * 6e4) return null;
  for (let i = 0; i < 40 && !tok() && sessionStorage.getItem("mucom50.gwant"); i++) await new Promise((res) => setTimeout(res, 150));
  let err = ""; try { err = sessionStorage.getItem("mucom50.gerr") || ""; sessionStorage.removeItem("mucom50.gerr"); } catch {}
  return { ...r, ok: ready(), err };
}

/* ---------- Drive ---------- */
async function gd(path, opt = {}) {
  const t = tok(); if (!t) throw new Error("auth");
  const r = await fetch(API + path, { ...opt, headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json", ...(opt.headers || {}) } });
  if (r.status === 401) { drop(); throw new Error("auth"); }
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(reason(e, r.status)); }
  return r.status === 204 ? {} : r.json();
}
const reason = (e, st) => { const x = (e && e.error) || {}, why = ((x.errors || [])[0] || {}).reason || ""; return /storageQuota|quotaExceeded/i.test(why + x.message) ? "full" : String(x.message || st); };
const FK = () => "mucom50.mffold." + uid();
async function folder() {
  let id = null; try { id = localStorage.getItem(FK()); } catch {}
  if (id) { try { const f = await gd(`/files/${id}?fields=id,trashed`); if (!f.trashed) return id; } catch (e) { if (e.message === "auth") throw e; } }
  const q = encodeURIComponent(`name='${FOLDER}' and mimeType='application/vnd.google-apps.folder' and trashed=false and 'root' in parents`);
  const L = await gd(`/files?q=${q}&fields=files(id)&spaces=drive`);
  id = (L.files && L.files[0] && L.files[0].id) || (await gd("/files?fields=id", { method: "POST", body: JSON.stringify({ name: FOLDER, mimeType: "application/vnd.google-apps.folder", description: "ملفات رفعتها لملاحظات الدفعة بمنصة MUCOM 50" }) })).id;
  try { localStorage.setItem(FK(), id); } catch {}
  return id;
}
// يرفع ويشارك بالرابط · onP(0..1) · يرجّع { id, url, kind, size } · cancel() يوكّف الرفع
export function upload(file, onP = () => {}) {
  if (isOff()) { needNet("رفع الملف"); const done = Promise.reject(new Error("offline")); done.catch(() => {}); return { done, cancel() {} }; } // 📴 نفس شكل الرد {done, cancel}
  let xhr = null, stop = false;
  const kind = kindOf(file);
  const p = (async () => {
    if (!kind) throw new Error("type");
    if (file.size > MAXB) throw new Error("big");
    if (demo()) {
      for (let i = 1; i <= 10 && !stop; i++) { await new Promise((r) => setTimeout(r, 70)); onP(i / 10); }
      if (stop) throw new Error("cancel");
      const id = "demo" + Array.from({ length: 24 }, () => "abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random() * 36)]).join("");
      return { id, url: fileUrl(id, kind, file.size), kind, size: file.size };
    }
    const parent = await folder(), t = tok(); if (!t) throw new Error("auth");
    const mime = file.type || mimeOf(file.name);
    const init = await fetch(`${UP}/files?uploadType=resumable&fields=id`, { method: "POST",
      headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": mime },
      body: JSON.stringify({ name: file.name, parents: [parent] }) });
    if (init.status === 401) { drop(); throw new Error("auth"); }
    if (!init.ok) { const e = await init.json().catch(() => ({})); throw new Error(reason(e, init.status)); }
    const loc = init.headers.get("Location"); if (!loc) throw new Error("upload");
    const id = await new Promise((res, rej) => {
      xhr = new XMLHttpRequest(); xhr.open("PUT", loc); xhr.setRequestHeader("Content-Type", mime);
      xhr.upload.onprogress = (e) => e.lengthComputable && onP(Math.min(0.97, e.loaded / e.total));
      xhr.onload = () => (xhr.status < 300 ? res(JSON.parse(xhr.responseText).id) : rej(new Error(xhr.status === 401 ? "auth" : "upload " + xhr.status)));
      xhr.onerror = () => rej(new Error("network")); xhr.onabort = () => rej(new Error("cancel"));
      if (stop) return xhr.abort();
      xhr.send(file);
    });
    // أي أحد عنده الرابط يفتحه (قراءة بس) — حتى الدفعة و«دفتري» يكدرون ينزّلوه
    try { await gd(`/files/${id}/permissions`, { method: "POST", body: JSON.stringify({ role: "reader", type: "anyone" }) }); }
    catch (e) { if (e.message === "auth") throw e; await gd(`/files/${id}`, { method: "DELETE" }).catch(() => {}); throw new Error("share"); } // مثلاً حساب جامعة يمنع المشاركة بالرابط
    onP(1);
    return { id, url: fileUrl(id, kind, file.size), kind, size: file.size };
  })();
  return { done: p, cancel: () => { stop = true; try { xhr && xhr.abort(); } catch {} } };
}
// الطالب شال الملف قبل ما ينشر الملاحظة: نمسحه من درايفه (المنصة تكدر تمسح بس اللي هي رفعته)
export async function remove(id) { if (demo() || !id || !tok()) return; try { await gd(`/files/${id}`, { method: "DELETE" }); } catch {} }
export const errText = (e) => {
  const m = String((e && e.message) || e || "");
  return m === "type" ? "بس PDF أو PowerPoint أو Word — والصور من «📷 صور»" : m === "big" ? "الملف أكبر من 50MB" : m === "auth" ? "انتهى إذن Google — اربط درايفك مرة ثانية"
    : m === "gone" ? "صاحب الملف مسحه من درايفه" : m === "download" ? "تعذر تنزيل الملف — جرّب مرة ثانية"
    : m === "full" ? "درايفك مليان — فضّي مكان وجرّب" : m === "share" ? "حساب Google مالتك ما يسمح بمشاركة الملفات بالرابط" : m === "network" ? "النت ضعيف — جرّب مرة ثانية" : m === "cancel" ? "" : "تعذر الرفع — جرّب مرة ثانية";
};
