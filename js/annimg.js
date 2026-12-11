// 🖼️ صور التبليغات: نضغط الصورة بالتلفون (أقل من ~700KB) وتنحفظ بـ annimg/{id} — بدون Drive وبدون ربط حساب
import { S, canLectures } from "./state.js";
import { NOW } from "./data.js";
import { $$, esc } from "./ui.js";
const imgSrc = (d) => { const s = String(d || ""); return /^data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(s) || /^(?:__|data)\/[\w./-]+\.(?:jpe?g|png|webp)$/.test(s) ? s : ""; }; // 🛡️ نسخة محلية (مو import) — حتى ui.js قديم بالكاش ما يوكّف التطبيق

const MAX = 700 * 1024;
export async function compressImage(file, max = MAX) {
  if (!/^image\//.test(file.type)) throw new Error("لازم صورة");
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error("ما گدرت أفتح الصورة")); i.src = url; });
    for (const [side, q] of [[1600, 0.85], [1400, 0.8], [1200, 0.75], [1000, 0.7], [800, 0.65]]) {
      const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      const d = c.toDataURL("image/jpeg", q);
      if (d.length < max) return d;
    }
    throw new Error("الصورة كبيرة كلش");
  } finally { URL.revokeObjectURL(url); }
}
const mem = new Map();
export async function getImg(id) {
  if (mem.has(id)) return mem.get(id);
  if (S.staticImg && S.staticImg.has(id)) { const u = Promise.resolve(imgSrc(`__/ai/${id}.jpg`)); mem.set(id, u); return u; } // من النسخة الثابتة: بدون قراءة
  const p = S.api.get(`annimg/${id}`).then((x) => imgSrc(x && x.d)).catch(() => "");
  mem.set(id, p); return p;
}
// صور ملاحظات الطلبة: nimg/{id} (أصغر — لحد ~300KB). الصورة ما تتغير أبداً (تنخلق وتنحذف بس)،
// فتنحفظ بكاش التلفون (mucom50-data): نفس الصورة = قراءة وحدة بالعمر، مو بكل فتحة
const nmem = new Map(), NC = "mucom50-data", nkey = (id) => `/__cache/nimg-${id}`, NMAX = 160;
const ncGet = async (id) => { try { const r = await (await caches.open(NC)).match(nkey(id)); return r ? imgSrc(await r.text()) : ""; } catch { return ""; } };
const ncPut = async (id, d) => {
  try {
    const c = await caches.open(NC); await c.put(nkey(id), new Response(d, { headers: { "content-type": "text/plain" } }));
    const ks = (await c.keys()).filter((r) => r.url.includes("/__cache/nimg-")); // الأقدم أول — نخلي آخر NMAX
    if (ks.length > NMAX) await Promise.all(ks.slice(0, ks.length - NMAX).map((r) => c.delete(r)));
  } catch {}
};
export function getNoteImg(id) {
  if (!nmem.has(id)) nmem.set(id, ncGet(id).then((d) => d || S.api.get(`nimg/${id}`).then((x) => { const v = imgSrc(x && x.d); if (v) ncPut(id, v); return v; })).catch(() => ""));
  return nmem.get(id);
}
export const setNoteImg = (id, d) => { const v = imgSrc(d); nmem.set(id, Promise.resolve(v)); if (v) ncPut(id, v); };
export const dropNoteImg = (id) => { nmem.delete(id); caches.open(NC).then((c) => c.delete(nkey(id))).catch(() => {}); };

// 📸 رفع صورة طالب (nimg / hubpicd): من قواعد v6.7 كل صورة لازم وياها عدّاد users/{uid}/rl/img بنفس الدفعة — 60 صورة باليوم
// (يحمي المساحة المجانية 1GB من حساب يرفع بلا حدود). الكادر وأصحاب صلاحية المحاضرات بدون عدّاد.
export const RLMAX = 60;
export const upFrozen = () => !!(S.pub && S.pub.emg && S.pub.emg.up) && !canLectures(); // 🚨 زر الطوارئ «رفع الطلاب»
const rlErr = (code) => Object.assign(new Error(code === "rl" ? `وصلت حد الصور اليوم (${RLMAX}) — كمّل باچر 🙏` : "رفع الطلاب موقوف مؤقتاً بسبب ضغط على المنصة 🙏"), { code });
export async function putImg(path, data) {
  if (canLectures()) return S.api.set(path, data);
  if (upFrozen()) throw rlErr("up");
  const [col, id] = path.split("/"), k = (col === "nimg" ? "n:" : "h:") + id, rp = `users/${S.user.uid}/rl/img`;
  const r = await S.api.get(rp).catch(() => null), t = r && +r.t, n = (r && r.n) || 0;
  const fresh = !r || !t || Date.now() - t > 864e5 + 12e4; // بعد 24 ساعة (ودقيقتين احتياط لفرق الساعة) يرجع من 1
  if (!fresh && n >= RLMAX) throw rlErr("rl");
  const go = (reset) => S.api.batch([reset ? { op: "set", path: rp, data: { t: NOW, n: 1, k } } : { op: "update", path: rp, data: { n: n + 1, k } }, { op: "set", path, data }]);
  try { await go(fresh); }
  catch (e) {
    if (!r || !e || e.code !== "permission-denied") throw e;
    if (fresh) { if (n >= RLMAX) throw rlErr("rl"); return go(false); } // ساعة التلفون مقدّمة: السيرفر يقول بعد ما مرّت 24 ساعة
    return go(true).catch(() => { throw e; });
  }
}
export const imgErrMsg = (e) => (e && (e.code === "rl" || e.code === "up") ? e.message : "");

// 🖼 معرض: سحب أو أسهم بين الصور، وزر الرجوع يسده (js/overlay.js) — نفس الشكل بكل المنصة
export function viewImages(srcs, k = 0) {
  srcs = (srcs || []).filter(Boolean); if (!srcs.length) return;
  k = Math.max(0, Math.min(srcs.length - 1, k | 0));
  const z = document.createElement("div"); z.className = "img-zoom gal"; z.setAttribute("role", "dialog"); z.setAttribute("aria-label", "الصور");
  let closeFn = null, ov = null;
  const draw = () => (z.innerHTML = `<img src="${srcs[k]}" alt="" draggable="false"><button class="zx" aria-label="إغلاق">✕</button>${srcs.length > 1 ? `<button class="zn zp" aria-label="السابقة">‹</button><button class="zn zf" aria-label="التالية">›</button><span class="zc" dir="ltr">${k + 1} / ${srcs.length}</span>` : ""}`);
  const go = (d) => { k = (k + d + srcs.length) % srcs.length; draw(); };
  const close = () => { if (ov) ov.back(closeFn); else closeFn(); };
  closeFn = () => { z.remove(); removeEventListener("keydown", key); };
  const key = (e) => { if (e.key === "Escape") close(); else if (e.key === "ArrowLeft") go(1); else if (e.key === "ArrowRight") go(-1); };
  z.onclick = (e) => { const t = e.target; if (t.classList.contains("zp")) return go(-1); if (t.classList.contains("zf")) return go(1); if (t.tagName === "IMG" && srcs.length > 1) return; close(); };
  let x0 = null; z.ontouchstart = (e) => (x0 = e.touches.length === 1 ? e.touches[0].clientX : null);
  z.ontouchend = (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) go(dx > 0 ? 1 : -1); };
  draw(); document.body.appendChild(z); addEventListener("keydown", key);
  import("./overlay.js").then((m) => { if (!z.isConnected) return; ov = m; m.overlay(closeFn); }).catch(() => {});
}
export const setImgCache = (id, d) => mem.set(id, Promise.resolve(imgSrc(d)));
// يحمّل الصور لما توصل للشاشة بس
let io = null;
export function hydrateImgs(root) {
  const els = $$("[data-aimg]:not([data-done])", root); if (!els.length) return;
  const load = async (el) => { el.dataset.done = "1"; const d = await getImg(el.dataset.aimg); if (d) { const sk = el.querySelector(".skel"); if (sk) sk.remove(); el.insertAdjacentHTML("afterbegin", `<img src="${d}" alt="">`); } else el.remove(); };
  if (!("IntersectionObserver" in window)) return els.forEach(load);
  io = io || new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); load(e.target); } }), { rootMargin: "300px" });
  els.forEach((el) => io.observe(el));
}
// زوم مع تنقّل بين كل صور التبليغ (سحب أو أسهم)
export function zoomable(root) {
  const els = $$(".ann-img.full", root);
  els.forEach((el) => (el.onclick = async () => {
    const srcs = (await Promise.all(els.map((x) => getImg(x.dataset.aimg)))).filter(Boolean); if (!srcs.length) return;
    viewImages(srcs, Math.max(0, srcs.indexOf(await getImg(el.dataset.aimg))));
  }));
}
// عدة صور: الأولى annimg/{id}، والباقي annimg/{id}__{k}
export const imgCount = (a) => (a && (a.imgs || (a.img ? 1 : 0))) || 0;
export const imgKey = (id, k) => (k ? `${id}__${k}` : id);
export const imgKeys = (a) => Array.from({ length: imgCount(a) }, (_, k) => imgKey(a.id, k));
export const imgSlot = (a, full = false) => (a.img ? `<div class="ann-img ${full ? "full" : ""}" data-aimg="${esc(a.id)}"><div class="skel"></div></div>` : "");
// معرض التفاصيل: كل الصور، كل وحدة تنفتح بالزوم
export const gallery = (a) => { const ks = imgKeys(a); if (!ks.length) return "";
  return `<div class="ann-gal ${ks.length > 1 ? "multi" : ""}">${ks.length > 1 ? `<p class="gal-h">🖼️ ${ks.length} صور — اضغط على أي صورة للتكبير</p>` : ""}${ks.map((k) => `<div class="ann-img full" data-aimg="${esc(k)}"><div class="skel"></div></div>`).join("")}</div>`; };
