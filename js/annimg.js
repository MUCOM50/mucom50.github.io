// 🖼️ صور التبليغات: نضغط الصورة بالتلفون (أقل من ~700KB) وتنحفظ بـ annimg/{id} — بدون Drive وبدون ربط حساب
import { S } from "./state.js";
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
// صور ملاحظات الطلبة: nimg/{id} (أصغر — لحد ~300KB)
const nmem = new Map();
export function getNoteImg(id) { if (!nmem.has(id)) nmem.set(id, S.api.get(`nimg/${id}`).then((x) => imgSrc(x && x.d)).catch(() => "")); return nmem.get(id); }
export const setNoteImg = (id, d) => nmem.set(id, Promise.resolve(imgSrc(d)));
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
  els.forEach((el, i) => (el.onclick = async () => {
    const srcs = (await Promise.all(els.map((x) => getImg(x.dataset.aimg)))).filter(Boolean); if (!srcs.length) return;
    const mine = await getImg(el.dataset.aimg);
    let k = Math.max(0, srcs.indexOf(mine));
    const z = document.createElement("div"); z.className = "img-zoom";
    const draw = () => (z.innerHTML = `<img src="${srcs[k]}" alt=""><button class="zx" aria-label="إغلاق">✕</button>${srcs.length > 1 ? `<button class="zn zp" aria-label="السابقة">‹</button><button class="zn zf" aria-label="التالية">›</button><span class="zc" dir="ltr">${k + 1} / ${srcs.length}</span>` : ""}`);
    const go = (d) => { k = (k + d + srcs.length) % srcs.length; draw(); };
    z.onclick = (e) => { const t = e.target; if (t.classList.contains("zp")) return go(-1); if (t.classList.contains("zf")) return go(1); if (t.tagName === "IMG" && srcs.length > 1) return; z.remove(); };
    let x0 = null; z.ontouchstart = (e) => (x0 = e.touches[0].clientX);
    z.ontouchend = (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) go(dx > 0 ? 1 : -1); };
    draw(); document.body.appendChild(z);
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
