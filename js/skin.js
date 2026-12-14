// 💜🏛️ شكل المنصة: «ذهبي» (الأصلي) أو «بنفسجي» (رسومات مسطّحة) أو «بابِلِم» (بابل: لازورد مزجّج، وبوابة عشتار 3D بالدخول)
// الاختيار ينحفظ بالتلفون بس (localStorage) — صفر قراءة/كتابة بالسيرفر. frame.js يطبّقه قبل ما الصفحة تنرسم حتى ما ترمش.
const K = "mucom50.skin", SEEN = "mucom50.skin.seen", SEEN_B = "mucom50.skin.seenB", GATE = "mucom50.bab.gate";
const FONTS = {
  plum: "https://fonts.googleapis.com/css2?family=Cairo:wght@600;700;800;900&display=swap",
  babylon: "https://fonts.googleapis.com/css2?family=Reem+Kufi:wght@500;600;700&display=swap",
};
const THEME = { plum: ["#3F0E40", "#1C0B1F"], babylon: ["#173575", "#0A1330"] };
export const skinNow = () => { const v = document.documentElement.getAttribute("data-skin"); return v === "plum" || v === "babylon" ? v : "gold"; };
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch {} return null; };

function font() {
  const want = FONTS[skinNow()]; if (!want) return;
  let l = document.getElementById("f-skin"); if (l && l.getAttribute("href") === want) return;
  l?.remove(); l = document.createElement("link"); l.rel = "stylesheet"; l.id = "f-skin"; l.href = want; document.head.appendChild(l);
}
// لون شريط التلفون (فوك) يمشي ويا الشكل
function meta() {
  const t = THEME[skinNow()];
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    if (!m.dataset.orig) m.dataset.orig = m.content;
    m.content = t ? (/dark/.test(m.media || "") ? t[1] : t[0]) : m.dataset.orig;
  });
}
function sync() {
  const v = skinNow();
  document.querySelectorAll(".sk-tog [data-skin]").forEach((b) => { const on = b.dataset.skin === v; b.classList.toggle("on", on); b.setAttribute("aria-checked", String(on)); });
  if (ls(SEEN_B)) document.querySelectorAll(".sk-new").forEach((x) => x.remove());
}
export function initSkin() { font(); meta(); }

export function setSkin(v) {
  if (v !== "plum" && v !== "babylon") v = "gold";
  ls(SEEN, "1"); if (v === "babylon") ls(SEEN_B, "1");
  if (v === skinNow()) return sync();
  const apply = () => {
    const d = document.documentElement;
    if (v === "gold") d.removeAttribute("data-skin"); else d.setAttribute("data-skin", v);
    ls(K, v);
    font(); meta(); sync(); fillArt();
    document.dispatchEvent(new CustomEvent("mucom50:skin", { detail: v }));
  };
  // انتقال ناعم بين الأشكال (إذا المتصفح يدعمه، وبدون حركة لمن مفعّل «تقليل الحركة»)
  if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(apply);
  else apply();
  // 🏛️ أول ما يختار «بابِلِم»: يدخل بابل من شارع الموكب وبوابة عشتار (مرة كاملة)
  if (v === "babylon") { ls(GATE, today()); enterGate("full"); }
}
const today = () => new Date().toLocaleDateString("en-CA");
export function enterGate(mode = "full") { return import("./babylon.js").then((m) => m.enterGate({ mode })).catch(() => {}); }
// 🏛️ زر «ادخل مدينة بابل» (الرئيسية): أول مرة باليوم من بوابة عشتار (دخول قصير)، وبعدها للمدينة على طول
export async function enterCity() {
  if (skinNow() !== "babylon") return;
  const sh = import("./babshell.js");
  if (ls(GATE) !== today()) { ls(GATE, today()); await enterGate("short"); }
  (await sh).openCity();
}
// كل يوم مرة (أول فتحة): دخول قصير من البوابة — بوضع «بابِلِم» بس، وما يطلع لمن مفعّل «تقليل الحركة»
// 📚 بأيام الامتحانات (امتحان خلال 3 أيام أو هسه) ما يطلع وحده — حتى ما يلهي (الزر يبقى يشتغل)
export async function maybeGate() {
  if (skinNow() !== "babylon" || ls(GATE) === today()) return;
  try { if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; } catch {}
  try { const L = await (await import("./timetable.js")).examsFor(), now = Date.now(); if (L.some((x) => x.endAt > now && x.at - now < 3 * 864e5)) return; } catch {}
  if (skinNow() !== "babylon" || ls(GATE) === today()) return;
  ls(GATE, today()); enterGate("short");
}

// زر التبديل — نفس الشكل بالرئيسية وحسابي وصفحة الدخول
export function skinToggle(cls = "") {
  const v = skinNow(), fresh = !ls(SEEN_B);
  const b = (k, sw, tx, extra = "") => `<button type="button" role="radio" aria-checked="${v === k}" aria-label="${tx}" title="${tx}" data-skin="${k}" class="${v === k ? "on" : ""}"><i class="sw ${sw}"></i><span>${tx}</span>${extra}</button>`;
  return `<div class="sk-tog ${cls}" role="radiogroup" aria-label="شكل المنصة">`
    + b("gold", "g", "ذهبي") + b("plum", "p", "بنفسجي") + b("babylon", "b", "بابِلِم", fresh ? `<b class="sk-new">جديد</b>` : "") + `</div>`;
}
export function bindSkinToggle(root = document) {
  root.querySelectorAll(".sk-tog [data-skin]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); setSkin(b.dataset.skin); }));
  root.querySelectorAll("[data-gate]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); enterCity(); }));
}

// الرسومات تنحمل بس بالوضع اللي يحتاجها (الذهبي ما يحمّل ولا بايت زايد)
export async function fillArt(root = document) {
  const v = skinNow(); if (v === "gold") return;
  const els = [...root.querySelectorAll("[data-art]")].filter((el) => el.dataset.done !== v); if (!els.length) return;
  if (v === "babylon") {
    // 📷 صور حقيقية: صفحة الدخول = بوابة عشتار (Raimond Spekking، CC BY-SA 4.0)، «ماكو تبليغات» = لوح تمرين بابلي (المتروبوليتان، CC0).
    //    التحية: صورة الأسد خلفية بالـ CSS. وإذا الصورة ما نزلت (بدون نت أول مرة) ترجع الرسمة.
    const PH = { landing: "gatef-v1", spot: "tablet-v1" };
    els.forEach((el) => {
      const k = el.dataset.art; el.dataset.done = v;
      if (!PH[k]) { el.textContent = ""; return; }
      const im = new Image(); im.alt = ""; im.decoding = "async"; im.className = "bab-ph"; im.src = `img/bab/${PH[k]}.webp`;
      im.onerror = () => import("./babdata.js").then((m) => { el.innerHTML = m.gateArt(k); }).catch(() => {});
      el.replaceChildren(im);
    });
    return;
  }
  const m = await import("./skinart.js").catch(() => null); if (!m) return;
  els.forEach((el) => { const k = el.dataset.art; el.innerHTML = k === "landing" ? m.landingArt() : k === "spot" ? m.spotArt() : m.heroArt(); el.dataset.done = v; });
}
