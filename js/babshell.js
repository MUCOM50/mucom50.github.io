// 🏛️ «بابِلِم» — نظام المنصة بوضع بابل (مو بس شكل): ينشال الهيدر وشريط الأقسام، والرئيسية تصير مدينة بابل 3D،
//   وكل قسم مكان: تدخله من المدينة وفوكه شريط باسمه البابلي (وزر يرجّعك للمدينة)، والأدوات بـ«الألواح».
//   الأقسام نفسها ما تغيّرت (نفس الكود والبيانات) — هذا الملف بس يربط التنقّل. app.js ينادي sync() ويا كل تبديل قسم.
import * as City from "./babcity.js";
import { IC, PLACES } from "./babcity.js";
import { babDate, cune } from "./babcal.js";
import { CITY as CC, CARDS } from "./babdata.js";
import * as FX from "./babfx.js";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const $ = (s, r = document) => r.querySelector(s);
// اسم كل قسم بابل: [الاسم، تحته، أيقونة]
const ROOMS = {
  feed: ["المنادي", "بوابة عشتار · التبليغات", "gate"], lectures: ["بيت الألواح", "المحاضرات · é-dub-ba-a", "tablet"],
  qbank: ["المسلّة", "بنك الأسئلة", "stele"], study: ["الزقّورة", "الزون · é-temen-an-ki", "zig"], info: ["بيتك", "دراستي", "house"],
  tickets: ["رسائلك", "طلباتي للممثلية", "house"], admin: ["القصر الجنوبي", "الإدارة", "palace"], me: ["ختمك", "حسابي وإعداداتك", "house"],
};
let inGate = false, CTX = null;
const on = () => document.documentElement.dataset.skin === "babylon";

/**
 * يتنادى من app.js ويا كل تبديل قسم (وبعد الدخول). ctx = { tab, name, staff, hx, guest }.
 */
export async function sync(ctx) {
  CTX = ctx;
  if (!on() || ctx.guest) return teardown();
  document.body.classList.add("bab-on");
  const city = ctx.tab === "feed" && !inGate;
  document.body.classList.toggle("bab-city", city); document.body.classList.toggle("bab-in", !city);
  if (city) { bar(null); await City.show({ name: ctx.name, staff: ctx.staff, hx: ctx.hx, go, badge }); }
  else { City.hide(); bar(ctx.tab); }
}
// رجعت من مكان للمدينة
function toCity() {
  inGate = false;
  if (CTX && CTX.tab === "feed") sync(CTX); else window.__goTab && window.__goTab("feed");
}
const click = (sel) => { const el = document.querySelector(sel); if (el) el.click(); return !!el; };
// الطلعة لمكان أو أداة
function go(k) {
  switch (k) {
    case "gate": inGate = true; if (CTX.tab === "feed") sync(CTX); else window.__goTab("feed"); break;
    case "lectures": case "qbank": case "info": click(`.tabs [data-tab="${k}"]`) || window.__goTab(k); break;
    case "study": window.__enterZone ? window.__enterZone() : window.__goTab("study"); break;
    case "admin": click('.top-admin[data-tab="admin"]') || window.__goTab("admin"); break;
    case "me": click("#t-me"); break;
    case "hx": click("#t-hx"); break;
    case "music": click("#t-mu") || import("./ambient.js").then((m) => m.panel()); break;
    case "search": click("#t-search"); break;
    case "ai": click("#t-ai"); break;
    case "ink": click("#t-ink"); break;
    case "menu": menu(); break;
  }
}
const badge = () => { const b = document.getElementById("badge"); const n = parseInt(b && b.textContent, 10); return Number.isFinite(n) ? n : 0; };

/* ---------- 🏷️ شريط المكان (بدل الهيدر) ---------- */
function bar(tab) {
  let el = document.getElementById("bab-bar");
  if (!tab) { if (el) el.hidden = true; return; }
  if (!el) {
    el = document.createElement("header"); el.id = "bab-bar"; el.className = "bb"; el.dir = "rtl";
    el.addEventListener("click", (e) => { const b = e.target.closest("[data-bb]"); if (!b) return; if (b.dataset.bb === "city") FX.doors(() => toCity(), { back: true }); else if (b.dataset.bb === "menu") menu(); });
    document.body.appendChild(el);
  }
  const [n, s, ic] = ROOMS[tab] || ["بابل", "", "gate"];
  el.innerHTML = `<button type="button" class="bb-city" data-bb="city" aria-label="رجوع للمدينة">${IC.gate}<span>المدينة</span></button>
    <div class="bb-t"><i>${IC[ic] || IC.gate}</i><div><b>${esc(n)}</b><small dir="auto">${esc(s)}</small></div></div>
    <button type="button" class="bb-menu" data-bb="menu" aria-label="الألواح — كل الأماكن والأدوات">${IC.tablets}</button>`;
  el.hidden = false;
}

/* ---------- 📜 «الألواح»: كل الأماكن والأدوات بمكان واحد ---------- */
async function menu() {
  const { openSheet, closeSheet } = await import("./ui.js"), sk = await import("./skin.js");
  const ok = (p) => !p.need || (p.need === "staff" ? CTX.staff : CTX.hx);
  const b = babDate();
  const tools = [["search", IC.seer, "العرّاف", "البحث"], ["ai", IC.scribe, "الأخ الكبير", "المساعد الذكي"], ["ink", IC.stylus, "لوحك", "دفتري"],
    ["me", IC.house, "ختمك", "حسابي"], ["help", IC.tablet, "الدليل", "التعليمات"], ["yt", IC.seer, "يوتيوب", "شرح"], ["g", IC.seer, "كوكل", "بحث"], ["ref", IC.river, "تحديث", "آخر نسخة"]];
  FX.play("seal");
  const body = openSheet(`<div class="bm">
    <h2>الألواح</h2><p class="bm-d">${cune(b.day)} <b>${b.day} ${esc(b.name)}</b> <span>(${esc(b.ak)})</span></p>
    <h3>أماكن بابل</h3><div class="bm-g">${PLACES.filter(ok).map((p) => `<button type="button" data-go="${p.k}"><i>${IC[p.ic]}</i><b>${esc(p.n)}</b><small>${esc(p.s)}</small></button>`).join("")}
      <button type="button" data-go="city"><i>${IC.zig}</i><b>المدينة</b><small>من الجو</small></button></div>
    <h3>معالم بابل <small>(${City.GUIDE.reduce((a, [, ks]) => a + ks.length, 0)} — كلها بمصادرها)</small></h3><div class="bm-lm">${City.GUIDE.map(([g, ks]) => `<details><summary>${esc(g)} <span>${ks.length}</span></summary><div class="bm-lg">${ks.map((k) => { const c = CC[k] || CARDS[k]; return c ? `<button type="button" data-lm="${k}"><i>${c.i}</i><b>${esc(c.t)}</b></button>` : ""; }).join("")}</div></details>`).join("")}</div>
    <h3>الأدوات</h3><div class="bm-g t">${tools.map(([k, i, n, s]) => `<button type="button" data-tool="${k}"><i>${i}</i><b>${n}</b><small>${s}</small></button>`).join("")}</div>
    <h3>أصوات بابل</h3><button type="button" class="bm-snd" data-snd aria-pressed="${FX.isOn()}"><i>${FX.isOn() ? IC.snd : IC.mute}</i><b>${FX.isOn() ? "شغّالة" : "مطفية"}</b><small>نهر وطيور وصراصير، وأوتار قيثارة وأبواب أرز بالتنقّل — تتولّد بالتلفون، بلا نت</small></button>
    <h3>شكل المنصة</h3><div class="bm-sk">${sk.skinToggle("in-menu")}</div>
    <p class="bm-n">بابل هنا بمقياسها الحقيقي ومن مصادر (Pleiades، حفريات كولدفاي، لوح إيساگيلا، نص تِنتِر): البوابات الثمانية، القصور، المعابد، الزقّورة، إيساگيلا، الجسر والأسوار بأماكنها وقياساتها، والأحياء العشرة؛ وبيتك والمسلّة وبيت الآسو رمزية. دوس على أي بناية تطير الكاميرا إلها وتطلعلك قصتها ومصادرها، و🗺️ يبيّن أسماء الأحياء والبوابات.</p>
  </div>`, "bm-sheet");
  sk.bindSkinToggle(body);
  body.addEventListener("click", (e) => {
    const g = e.target.closest("[data-go]"), t = e.target.closest("[data-tool]"), lm = e.target.closest("[data-lm]");
    if (lm) { closeSheet(); City.focusOn(lm.dataset.lm); if (!City.isOn()) FX.doors(() => toCity(), { back: true }); return; }
    if (e.target.closest("[data-snd]")) { const on = !FX.isOn(); FX.set(on); const b = body.querySelector("[data-snd]"); b.setAttribute("aria-pressed", on); b.querySelector("i").innerHTML = on ? IC.snd : IC.mute; b.querySelector("b").textContent = on ? "شغّالة" : "مطفية"; return; }
    if (g) { closeSheet(); const k = g.dataset.go; if (k === "city") FX.doors(() => toCity(), { back: true }); else setTimeout(() => FX.doors(() => go(k)), 60); }
    if (t) {
      closeSheet(); const k = t.dataset.tool;
      setTimeout(() => {
        if (k === "help") click("#t-help"); else if (k === "yt") click("#t-yt"); else if (k === "g") click("#t-g"); else if (k === "ref") click("#t-ref"); else go(k);
      }, 60);
    }
  });
}

/** يرجّع المنصة لنظامها العادي (تبديل الشكل أو خروج). */
export function teardown() {
  document.body.classList.remove("bab-on", "bab-city", "bab-in");
  const el = document.getElementById("bab-bar"); if (el) el.remove();
  City.destroy(); inGate = false;
}
// تبديل الشكل من أي مكان (حسابي، «الألواح»، صفحة الدخول)
document.addEventListener("mucom50:skin", (e) => { if (e.detail !== "babylon") teardown(); else if (CTX) sync(CTX); });
// تحديث العدّاد والتاريخ كل دقيقة
setInterval(() => { if (City.isOn()) City.refresh(); }, 60000);
