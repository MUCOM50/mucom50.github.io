// 💜 شكل المنصة: «ذهبي» (الأصلي) أو «بنفسجي» (رسومات مسطّحة، ألوان باذنجانية وأصفر)
// الاختيار ينحفظ بالتلفون بس (localStorage) — صفر قراءة/كتابة بالسيرفر. frame.js يطبّقه قبل ما الصفحة تنرسم حتى ما ترمش.
const K = "mucom50.skin", SEEN = "mucom50.skin.seen";
const FONT = "https://fonts.googleapis.com/css2?family=Cairo:wght@600;700;800;900&display=swap";
export const skinNow = () => (document.documentElement.getAttribute("data-skin") === "plum" ? "plum" : "gold");

function font() {
  if (skinNow() !== "plum" || document.getElementById("f-skin")) return;
  const l = document.createElement("link"); l.rel = "stylesheet"; l.id = "f-skin"; l.href = FONT; document.head.appendChild(l);
}
// لون شريط التلفون (فوك) يمشي ويا الشكل
function meta() {
  const plum = skinNow() === "plum";
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    if (!m.dataset.orig) m.dataset.orig = m.content;
    m.content = plum ? (/dark/.test(m.media || "") ? "#1C0B1F" : "#3F0E40") : m.dataset.orig;
  });
}
function sync() {
  const v = skinNow();
  document.querySelectorAll(".sk-tog [data-skin]").forEach((b) => { const on = b.dataset.skin === v; b.classList.toggle("on", on); b.setAttribute("aria-checked", String(on)); });
  let seen = false; try { seen = !!localStorage.getItem(SEEN); } catch {}
  if (seen) document.querySelectorAll(".sk-new").forEach((x) => x.remove());
}
export function initSkin() { font(); meta(); }

export function setSkin(v) {
  if (v !== "plum") v = "gold";
  try { localStorage.setItem(SEEN, "1"); } catch {}
  if (v === skinNow()) return sync();
  const apply = () => {
    const d = document.documentElement;
    if (v === "plum") d.setAttribute("data-skin", "plum"); else d.removeAttribute("data-skin");
    try { localStorage.setItem(K, v); } catch {}
    font(); meta(); sync(); fillArt();
    document.dispatchEvent(new CustomEvent("mucom50:skin", { detail: v }));
  };
  // انتقال ناعم بين الشكلين (إذا المتصفح يدعمه، وبدون حركة لمن مفعّل «تقليل الحركة»)
  if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(apply);
  else apply();
}

// زر التبديل — نفس الشكل بالرئيسية وحسابي وصفحة الدخول
export function skinToggle(cls = "") {
  const p = skinNow() === "plum";
  let fresh = false; try { fresh = !localStorage.getItem(SEEN); } catch {}
  return `<div class="sk-tog ${cls}" role="radiogroup" aria-label="شكل المنصة">`
    + `<button type="button" role="radio" aria-checked="${!p}" data-skin="gold" class="${p ? "" : "on"}"><i class="sw g"></i><span>ذهبي</span></button>`
    + `<button type="button" role="radio" aria-checked="${p}" data-skin="plum" class="${p ? "on" : ""}"><i class="sw p"></i><span>بنفسجي</span>${fresh ? `<b class="sk-new">جديد</b>` : ""}</button></div>`;
}
export function bindSkinToggle(root = document) {
  root.querySelectorAll(".sk-tog [data-skin]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); setSkin(b.dataset.skin); }));
}

// الرسومات تنحمل بس بالوضع البنفسجي (الذهبي ما يحمّل ولا بايت زايد)
export async function fillArt(root = document) {
  if (skinNow() !== "plum") return;
  const els = [...root.querySelectorAll("[data-art]")].filter((el) => !el.dataset.done); if (!els.length) return;
  const m = await import("./skinart.js").catch(() => null); if (!m) return;
  els.forEach((el) => { const k = el.dataset.art; el.innerHTML = k === "landing" ? m.landingArt() : k === "spot" ? m.spotArt() : m.heroArt(); el.dataset.done = "1"; });
}
