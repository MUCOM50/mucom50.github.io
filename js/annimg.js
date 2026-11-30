// 🖼️ صور التبليغات: نضغط الصورة بالتلفون (أقل من ~700KB) وتنحفظ بـ annimg/{id} — بدون Drive وبدون ربط حساب
import { S } from "./state.js";
import { $$, esc } from "./ui.js";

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
  if (S.staticImg && S.staticImg.has(id)) { const u = Promise.resolve(`__/ai/${id}.jpg`); mem.set(id, u); return u; } // من النسخة الثابتة: بدون قراءة
  const p = S.api.get(`annimg/${id}`).then((x) => (x && x.d) || "").catch(() => "");
  mem.set(id, p); return p;
}
// صور ملاحظات الطلبة: nimg/{id} (أصغر — لحد ~300KB)
const nmem = new Map();
export function getNoteImg(id) { if (!nmem.has(id)) nmem.set(id, S.api.get(`nimg/${id}`).then((x) => (x && x.d) || "").catch(() => "")); return nmem.get(id); }
export const setNoteImg = (id, d) => nmem.set(id, Promise.resolve(d));
export const setImgCache = (id, d) => mem.set(id, Promise.resolve(d));
// يحمّل الصور لما توصل للشاشة بس
let io = null;
export function hydrateImgs(root) {
  const els = $$("[data-aimg]:not([data-done])", root); if (!els.length) return;
  const load = async (el) => { el.dataset.done = "1"; const d = await getImg(el.dataset.aimg); if (d) el.innerHTML = `<img src="${d}" alt="">`; else el.remove(); };
  if (!("IntersectionObserver" in window)) return els.forEach(load);
  io = io || new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); load(e.target); } }), { rootMargin: "300px" });
  els.forEach((el) => io.observe(el));
}
export function zoomable(root) {
  $$(".ann-img.full", root).forEach((el) => (el.onclick = () => {
    const im = el.querySelector("img"); if (!im) return;
    const z = document.createElement("div"); z.className = "img-zoom"; z.innerHTML = `<img src="${im.src}" alt=""><button aria-label="إغلاق">✕</button>`;
    z.onclick = () => z.remove(); document.body.appendChild(z);
  }));
}
export const imgSlot = (a, full = false) => (a.img ? `<div class="ann-img ${full ? "full" : ""}" data-aimg="${esc(a.id)}"><div class="skel"></div></div>` : "");
