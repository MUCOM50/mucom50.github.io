// 🏛️ «بابِلِم» — (حسن 14/12: «اريدها أوضح للطلاب، يستعملوها كل يوم») المنصة بنظامها المعتاد (الهيدر، الرئيسية، الشريط) بشكل بابل،
//   واسم كل قسم البابلي صغير تحت اسم المنصة (لوح طين؛ دوسته = معناه بالأكدي ومصادره). مدينة بابل 3D صارت مكان استكشاف:
//   تدخلها من زر «🏛️ ادخل مدينة بابل» بالرئيسية، وأي مكان تدوسه يسدّها ويفتح قسمه، و«رجوع للمنصة» يسدّها.
//   app.js ينادي sync() ويا كل تبديل قسم.
import * as City from "./babcity.js";
import { IC, PLACES } from "./babcity.js";
import { cune } from "./babcal.js";
import { CITY as CC, CARDS, MED, medToday } from "./babdata.js";
import { cardHTML } from "./babylon.js";
import { TERMS, worldMap, openProgress, progress, tiersOf, zigSVG, openSeal } from "./babui.js";
import { skyCards } from "./babsky.js";
import * as FX from "./babfx.js";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const $ = (s, r = document) => r.querySelector(s);
// اسم كل قسم ببابل: [الاسم، القسم بالمنصة، أيقونة] — واسمه بالأكدي من TERMS
const ROOMS = {
  feed: ["المنادي", "التبليغات", "gate"], lectures: ["بيت الألواح", "المحاضرات", "tablet"],
  qbank: ["المسلّة", "بنك الأسئلة", "stele"], study: ["الزقّورة", "برج بابل · الزون", "zig"], info: ["بيتك", "دراستي", "house"],
  tickets: ["السوق", "طلباتي للممثلية", "market"], admin: ["القصر الجنوبي", "الإدارة", "palace"], me: ["ختمك", "حسابي وإعداداتك", "house"],
};
let CITY_ON = false, CTX = null;
const on = () => document.documentElement.dataset.skin === "babylon";

/**
 * يتنادى من app.js ويا كل تبديل قسم (وبعد الدخول). ctx = { tab, name, full, uid, staff, hx, guest }.
 */
export async function sync(ctx) {
  CTX = ctx;
  if (!on() || ctx.guest) return teardown();
  head(ctx.tab);
  if (CITY_ON) await City.show(cityCtx());   // المدينة مفتوحة: تبقى فوك
}
const cityCtx = () => ({ name: CTX.name, staff: CTX.staff, hx: CTX.hx, uid: CTX.uid, go, badge });
/** 🏛️ تفتح مدينة بابل 3D فوك المنصة (من زر الرئيسية) */
export async function openCity() {
  if (!on() || !CTX || CTX.guest || CITY_ON) return;
  CITY_ON = true; document.body.classList.add("bab-on", "bab-city");
  await City.show(cityCtx());
}
/** ترجع للمنصة (وبعدها next إذا اكو: القسم اللي انداس) */
function closeCity(next) {
  if (CITY_ON) { CITY_ON = false; City.hide(); document.body.classList.remove("bab-on", "bab-city", "bab-in"); }
  if (next) next();
}
export const cityOpen = () => CITY_ON;
// 🏺 اسم القسم البابلي صغير تحت اسم المنصة (لوح طين) — دوسته = معنى الكلمة الأكدية ومصادرها
function head(tab) {
  const sm = document.querySelector(".shell > .top .top-center small"); if (!sm) return;
  if (sm.dataset.orig == null) sm.dataset.orig = sm.textContent;
  const r = ROOMS[tab], t = TERMS[tab];
  if (!r) { sm.textContent = sm.dataset.orig; sm.classList.remove("bab-sub"); sm.removeAttribute("role"); sm.removeAttribute("tabindex"); delete sm.dataset.card; return; }
  sm.innerHTML = `${esc(r[0])}${t ? ` · <em dir="ltr">${esc(t[0])}</em>` : ""}`; sm.classList.add("bab-sub");
  if (t) { sm.dataset.card = t[1]; sm.setAttribute("role", "button"); sm.setAttribute("tabindex", "0"); sm.setAttribute("aria-label", `${r[0]} — ${t[0]}: شنو معناها؟`); }
  else { delete sm.dataset.card; sm.removeAttribute("role"); sm.removeAttribute("tabindex"); }
}
document.addEventListener("click", (e) => {
  const sm = on() && e.target.closest(".top-center small.bab-sub[data-card]"); if (!sm) return;
  e.preventDefault(); e.stopPropagation(); cardSheet(sm.dataset.card);
}, true);
const click = (sel) => { const el = document.querySelector(sel); if (el) el.click(); return !!el; };
// الطلعة لمكان أو أداة (أو فعل: "search:كلمة"، "card:مفتاح")
function go(k) {
  if (k.startsWith("search:")) { const q = k.slice(7); if (window.__search) window.__search(q); else click("#t-search"); return; }
  if (k.startsWith("card:")) return cardSheet(k.slice(5));
  switch (k) {
    case "exit": FX.doors(() => closeCity(), { back: true }); break;
    case "gate": closeCity(() => window.__goTab && window.__goTab("feed")); break;
    case "lectures": case "qbank": case "info": closeCity(() => click(`.tabs [data-tab="${k}"]`) || window.__goTab(k)); break;
    case "tickets": closeCity(() => window.__goTab && window.__goTab("tickets")); break;
    case "study": closeCity(() => (window.__enterZone ? window.__enterZone() : window.__goTab("study"))); break;
    case "admin": closeCity(() => click('.top-admin[data-tab="admin"]') || window.__goTab("admin")); break;
    case "me": closeCity(() => click("#t-me")); break;
    case "entry": import("./skin.js").then((m) => m.enterGate("full")); break;
    case "seal": openSeal({ uid: CTX.uid || CTX.name || "x", name: CTX.full || CTX.name, onMe: () => go("me"), play: () => FX.play("seal") }); break;
    case "progress": FX.play("seal"); openProgress({ go }); break;
    case "med": cardSheet(medToday().k, true); break;
    case "hx": closeCity(() => click("#t-hx")); break;
    case "music": click("#t-mu") || import("./ambient.js").then((m) => m.panel()); break;
    case "search": click("#t-search"); break;
    case "ai": click("#t-ai"); break;
    case "ink": closeCity(() => click("#t-ink")); break;
    case "menu": menu(); break;
  }
}
const badge = () => { const b = document.getElementById("badge"); const n = parseInt(b && b.textContent, 10); return Number.isFinite(n) ? n : 0; };
// كل البطاقات بمكان واحد (المدينة + البوابة + طب بابل)
const SKYC = skyCards(), allCards = () => ({ ...CC, ...CARDS, ...SKYC, ...Object.fromEntries(MED.map((m) => ["med_" + m.k, m])) });
/** بطاقة بورقة (برّه المدينة): بطاقة الكلمة الأكدية، طب بابل اليومي… */
async function cardSheet(k, med = false) {
  const { openSheet, closeSheet } = await import("./ui.js"), all = allCards(), key = med ? "med_" + k : k;
  if (!all[key]) return;
  FX.play("seal");
  const b = openSheet(`<div class="bab-cs" dir="rtl">${cardHTML(key, all)}</div>`, "bab-cs-sheet");
  b.addEventListener("click", (e) => {
    if (e.target.closest(".bg-x")) return closeSheet();
    const a = e.target.closest("[data-act]"); if (a) { closeSheet(); setTimeout(() => go(a.dataset.act), 80); }
  });
}

/* ---------- 📜 «الألواح»: خريطة العالم البابلية، وكل الأماكن والأدوات ---------- */
async function menu() {
  const { openSheet, closeSheet } = await import("./ui.js"), sk = await import("./skin.js");
  const ok = (p) => !p.need || (p.need === "staff" ? CTX.staff : CTX.hx);
  const md = medToday(), nLm = City.GUIDE.reduce((a, [, ks]) => a + ks.length, 0), AC = allCards();
  const tools = [["search", IC.seer, "العرّاف", "البحث"], ["ai", IC.scribe, "الأخ الكبير", "المساعد الذكي"], ["ink", IC.stylus, "لوحك", "دفتري"],
    ["me", IC.seal, "ختمك", "حسابي"], ["help", IC.book, "الدليل", "التعليمات"], ["yt", IC.play, "يوتيوب", "شرح"], ["g", IC.globe, "كوكل", "بحث"], ["ref", IC.refresh, "تحديث", "آخر نسخة"],
    ["entry", IC.gate, "بوابة عشتار", "شوف الدخول لبابل"]];   // الثمانية الأولى بالخريطة
  const places = PLACES.filter(ok).map((p) => ({ k: p.k, n: p.f, ic: IC[p.ic] }));   // الخريطة: الاسم الواضح
  // 🕊️ صفوف هادئة: أيقونة، اسم، وظيفته، وسهم
  const row = (attr, ic, n, sm, cls = "") => `<button type="button" ${attr}${cls ? ` class="${cls}"` : ""}><i aria-hidden="true">${ic}</i><span><b>${n}</b>${sm ? `<small>${sm}</small>` : ""}</span><em class="bm-ch" aria-hidden="true">${IC.chev}</em></button>`;
  FX.play("seal");
  const body = openSheet(`<div class="bm">
    <h2>الألواح</h2>
    <div class="bm-wm">${worldMap(places, tools.map(([k, i, n]) => [k, i, n]))}
      <details class="bm-wmi"><summary>شنو هاي الخريطة؟</summary><p>${esc(CC.worldmap.p.join(" "))}</p><p class="muted small">${esc(CC.worldmap.now)}</p>${CC.worldmap.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join("")}</details></div>
    <div class="bm-two">
      <button type="button" class="bm-zig" data-go="progress"><span class="bm-zs"></span><span><b>زقّورتك</b><small>تقدّمك بكل مادة</small></span></button>
      <button type="button" class="bm-med" data-go="med"><i aria-hidden="true">${IC.jar}</i><span><b>طب بابل اليوم</b><small dir="rtl">${esc(md.t)}</small></span></button>
    </div>
    <h3>الأقسام</h3><div class="bm-list">${PLACES.filter(ok).map((p) => row(`data-go="${p.k}"`, IC[p.ic], esc(p.f), esc(p.n))).join("")}${row(`data-go="city"`, IC.map, "مدينة بابل", "3D من الجو")}</div>
    <h3>الأدوات</h3><div class="bm-list t">${tools.map(([k, i, n, sm]) => row(`data-tool="${k}"`, i, n, sm)).join("")}</div>
    <h3>معالم بابل <small><span class="bm-cn">${cune(nLm, String(nLm))}</span> ${nLm} · كلها بمصادرها</small></h3><div class="bm-lm">${City.GUIDE.map(([g, ks]) => `<details><summary><b>${esc(g)}</b><span>${ks.length}</span><em class="bm-ch" aria-hidden="true">${IC.chev}</em></summary><div class="bm-lg">${ks.map((k) => { const c = AC[k]; return c ? `<button type="button" data-lm="${k}">${esc(c.t)}</button>` : ""; }).join("")}</div></details>`).join("")}</div>
    <h3>أصوات بابل</h3><button type="button" class="bm-snd" data-snd aria-pressed="${FX.isOn()}"><i aria-hidden="true">${FX.isOn() ? IC.snd : IC.mute}</i><span><b>${FX.isOn() ? "شغّالة" : "مطفية"}</b><small>نهر وطيور وصراصير، وأوتار قيثارة وأبواب أرز بالتنقّل — تتولّد بالتلفون، بلا نت</small></span><em class="bm-sw" aria-hidden="true"></em></button>
    <h3>شكل المنصة</h3><div class="bm-sk">${sk.skinToggle("in-menu")}</div>
    <p class="bm-n">بابل هنا بمقياسها الحقيقي ومن مصادر (Pleiades، حفريات كولدفاي، لوح إيساگيلا، نص تِنتِر): البوابات الثمانية، القصور، المعابد، الزقّورة (برج بابل)، إيساگيلا، الجسر والأسوار بأماكنها وقياساتها، والأحياء العشرة؛ وبيتك والمسلّة وبيت الآسو والسوق رمزية. دوس على أي بناية تطير الكاميرا إلها وتطلعلك قصتها ومصادرها، وزر الخريطة يبيّن أسماء الأحياء والبوابات، وزر السما بالليل يبيّن الكواكب والأبراج بأسمائها البابلية.</p>
  </div>`, "bm-sheet");
  sk.bindSkinToggle(body);
  progress().then((P) => { const z = body.querySelector(".bm-zs"); if (z) z.innerHTML = zigSVG(P.all, `زقّورتك: ${tiersOf(P.all)} من 7`); }).catch(() => {});
  body.addEventListener("click", (e) => {
    const g = e.target.closest("[data-go]"), t = e.target.closest("[data-tool]"), lm = e.target.closest("[data-lm]");
    if (lm) { closeSheet(); City.focusOn(lm.dataset.lm); if (!City.isOn()) FX.doors(() => openCity(), { back: true }); return; }
    if (e.target.closest("[data-snd]")) { const on = !FX.isOn(); FX.set(on); const b = body.querySelector("[data-snd]"); b.setAttribute("aria-pressed", on); b.querySelector("i").innerHTML = on ? IC.snd : IC.mute; b.querySelector("b").textContent = on ? "شغّالة" : "مطفية"; return; }
    if (g) {
      closeSheet(); const k = g.dataset.go;
      if (k === "city") { if (!City.isOn()) FX.doors(() => openCity(), { back: true }); } else if (k === "progress" || k === "med") setTimeout(() => go(k), 60); else setTimeout(() => FX.doors(() => go(k)), 60);
    }
    if (t) {
      closeSheet(); const k = t.dataset.tool;
      setTimeout(() => {
        if (k === "help") click("#t-help"); else if (k === "yt") click("#t-yt"); else if (k === "g") click("#t-g"); else if (k === "ref") click("#t-ref"); else go(k);
      }, 60);
    }
  });
  // الخريطة: الكيبورد (Enter/مسافة) مثل الدوسة
  body.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.closest(".wm [role=button]")) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent("click", { bubbles: true })); } });
}

/** يرجّع المنصة لنظامها العادي (تبديل الشكل أو خروج). */
export function teardown() {
  document.body.classList.remove("bab-on", "bab-city", "bab-in");
  const el = document.getElementById("bab-bar"); if (el) el.remove();
  const sm = document.querySelector(".shell > .top .top-center small.bab-sub");
  if (sm) { sm.textContent = sm.dataset.orig || ""; sm.classList.remove("bab-sub"); sm.removeAttribute("role"); sm.removeAttribute("tabindex"); sm.removeAttribute("aria-label"); delete sm.dataset.card; }
  City.destroy(); CITY_ON = false;
}
// تبديل الشكل من أي مكان (حسابي، «الألواح»، صفحة الدخول)
document.addEventListener("mucom50:skin", (e) => { if (e.detail !== "babylon") teardown(); else if (CTX) sync(CTX); });
// تحديث العدّاد والتاريخ كل دقيقة
setInterval(() => { if (City.isOn()) City.refresh(); }, 60000);
