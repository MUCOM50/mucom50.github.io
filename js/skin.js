// 🎞️🏛️ شكل المنصة: «ذهبي» (الأصلي) أو «NORVIXO» (أسود وأبيض وأحمر قليل: مقدمة سينمائية وأرشيف 3D — nvx*.js) أو «بابِلِم» (بابل: لازورد مزجّج، وبوابة عشتار 3D بالدخول) أو «زجاج» (glass.css + glassfx.js — 26/12)
// («البنفسجي» انشال 15/12 بطلب حسن — اللي چان مختاره ينتقل لـ NORVIXO: frame.js وsetSkin)
// الاختيار ينحفظ بالتلفون بس (localStorage) — صفر قراءة/كتابة بالسيرفر. frame.js يطبّقه قبل ما الصفحة تنرسم حتى ما ترمش.
const K = "mucom50.skin", SEEN = "mucom50.skin.seen", SEEN_N = "mucom50.skin.seenG", GATE = "mucom50.bab.gate", NGATE = "mucom50.nvx.intro";
const FONTS = {
  norvixo: "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&display=swap",
  babylon: "https://fonts.googleapis.com/css2?family=Reem+Kufi:wght@500;600;700&display=swap",
};
const THEME = { glass: ["#E6EDF8", "#070B15"], norvixo: ["#F3F2EE", "#18181B"], babylon: ["#173575", "#0A1330"] };   // NORVIXO: نفس لون الهيدر (فاتح/فحمي — 15/12 «أفتح درجة»)
export const skinNow = () => { const v = document.documentElement.getAttribute("data-skin"); return v === "norvixo" || v === "babylon" || v === "glass" ? v : "gold"; };
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch {} return null; };

function font() {
  const want = FONTS[skinNow()]; if (!want) return;
  let l = document.getElementById("f-skin"); if (l && l.getAttribute("href") === want) return;
  l?.remove(); l = document.createElement("link"); l.rel = "stylesheet"; l.id = "f-skin"; l.href = want; document.head.appendChild(l);
}
// 🫧 «زجاج»: ألوانه ومادته بـ glass.css (كله تحت html[data-skin=glass])، والعدسة glassfx.js تتحمّل لمن ينختار بس
const fx = (go) => { if (go || window.__gfx) { window.__gfx = 1; import("./glassfx.js").then((m) => (skinNow() === "glass" ? m.start() : m.stop())).catch(() => {}); } };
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
  if (ls(SEEN_N)) document.querySelectorAll(".sk-new").forEach((x) => x.remove());
}
export function initSkin() { font(); meta(); if (skinNow() === "glass") fx(1); }

export function setSkin(v) {
  if (v === "plum") v = "norvixo";   // البنفسجي انشال (15/12)
  if (v !== "norvixo" && v !== "babylon" && v !== "glass") v = "gold";
  ls(SEEN, "1"); if (v === "glass") ls(SEEN_N, "1");
  if (v === skinNow()) return sync();
  const apply = () => {
    const d = document.documentElement;
    if (v === "gold") d.removeAttribute("data-skin"); else d.setAttribute("data-skin", v);
    ls(K, v);
    font(); meta(); sync(); fillArt(); fx(v === "glass");
    document.dispatchEvent(new CustomEvent("mucom50:skin", { detail: v }));
  };
  // انتقال ناعم بين الأشكال (إذا المتصفح يدعمه، وبدون حركة لمن مفعّل «تقليل الحركة»)
  if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(apply);
  else apply();
  // 🏛️ أول ما يختار «بابِلِم»: يدخل بابل من شارع الموكب وبوابة عشتار (مرة كاملة)
  if (v === "babylon") { ls(GATE, today()); enterGate("full"); }
  // 🎞️ أول ما يختار NORVIXO: المقدمة السينمائية كاملة (وتسأله عن الصوت)
  if (v === "norvixo") { ls(NGATE, today()); nvxIntro("full"); }
}
export function nvxIntro(mode = "full") { return import("./nvx.js").then((m) => m.intro(mode)).catch(() => {}); }
// 🗄️ زر «ادخل الأرشيف» (الرئيسية): أول مرة باليوم المقدمة القصيرة، وبعدها الأرشيف على طول
export async function enterArchive() {
  if (skinNow() !== "norvixo") return;
  const m = import("./nvx.js");
  if (ls(NGATE) !== today()) { ls(NGATE, today()); await nvxIntro("short"); }
  (await m).openArchive();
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
  const sk = skinNow(), G = sk === "babylon" ? GATE : sk === "norvixo" ? NGATE : null;   // 🎞️ NORVIXO: نفس القاعدة (مقدمة قصيرة مرة باليوم)
  if (!G || ls(G) === today()) return;
  try { if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; } catch {}
  try { const L = await (await import("./timetable.js")).examsFor(), now = Date.now(); if (L.some((x) => x.endAt > now && x.at - now < 3 * 864e5)) return; } catch {}
  if (skinNow() !== sk || ls(G) === today()) return;
  ls(G, today()); if (sk === "babylon") enterGate("short"); else nvxIntro("short");
}

// زر التبديل — نفس الشكل بالرئيسية وحسابي وصفحة الدخول
export function skinToggle(cls = "") {
  const v = skinNow(), fresh = !ls(SEEN_N);
  const b = (k, sw, tx, extra = "") => `<button type="button" role="radio" aria-checked="${v === k}" aria-label="${tx}" title="${tx}" data-skin="${k}" class="${v === k ? "on" : ""}"><i class="sw ${sw}"></i><span>${tx}</span>${extra}</button>`;
  return `<div class="sk-tog ${cls}" role="radiogroup" aria-label="شكل المنصة">`
    + b("gold", "g", "ذهبي") + b("norvixo", "n", "NORVIXO") + b("babylon", "b", "بابِلِم") + b("glass", "gl", "زجاج", fresh ? `<b class="sk-new">جديد</b>` : "") + `</div>`;
}
export function bindSkinToggle(root = document) {
  root.querySelectorAll(".sk-tog [data-skin]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); setSkin(b.dataset.skin); }));
  root.querySelectorAll("[data-gate]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); enterCity(); }));
  root.querySelectorAll("[data-nvx]").forEach((b) => (b.onclick = (e) => { e.stopPropagation(); enterArchive(); }));
}

// الرسومات تنحمل بس بالوضع اللي يحتاجها (الذهبي ما يحمّل ولا بايت زايد)
export async function fillArt(root = document) {
  const v = skinNow(); if (v === "gold" || v === "glass") return;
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
  const m = await import("./skinart.js").catch(() => null); if (!m) return;   // 🎞️ NORVIXO: علامة N وأرشيف فاضي
  els.forEach((el) => { const k = el.dataset.art; el.innerHTML = k === "landing" ? m.landingArt() : k === "spot" ? m.spotArt() : m.heroArt(); el.dataset.done = v; });
}
