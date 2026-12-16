// الصفحة الرئيسية العامة (بدون تسجيل دخول) + محرر محتواها للممثل
import { CATEGORIES, NOW, DEMO, MAIN_GROUPS, inAppBrowser } from "./data.js";
import { APP } from "./config.js";
import { S, audit, isExpired } from "./state.js";
import { $, $$, esc, linkify, fmtDate, toast, icon, openSheet, linkButtons } from "./ui.js";
import { skinToggle, bindSkinToggle, fillArt } from "./skin.js"; // 💜 شكل المنصة
const safeHref = (u) => { const s = String(u || "").trim(); return /^https:\/\/[^\s"'<>]+$/.test(s) ? s : "#"; }; // 🛡️ نسخة محلية (مو import) — حتى ui.js قديم بالكاش ما يوكّف التطبيق

export const DEFAULT_SITE = {
  tagline: "المنصة الرسمية لطلبة كلية الطب — الجامعة المستنصرية، الدفعة 50",
  about: "منصة تديرها ممثلية الدفعة لإيصال التبليغات والمحاضرات والمعلومات الشخصية لكل طالب بمكان واحد.",
  notice: "",
  team: [],
  contacts: []
};
// الواجهة والتبليغات العامة من النسخة الثابتة (__/) أول — الزائر واللي يفتح الرابط من الإنستا ما يصرف قراءات
const stat = (f) => fetch(`__/${f}?v=${Math.floor(Date.now() / 60000)}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
export async function loadSite(fresh = false) {
  const st = fresh ? null : await stat("site.json");
  if (st && Object.keys(st).length) return { ...DEFAULT_SITE, ...st };
  const s = await S.api.get("site/home").catch(() => null);
  return { ...DEFAULT_SITE, ...(s || {}) };
}
async function loadPublicAnns() {
  const st = await stat("anns.json");
  if (st && Array.isArray(st.list)) return st.list.filter((a) => a.public && !isExpired(a)).slice(0, 8);
  // بدون ترتيب بالسيرفر حتى ما نحتاج فهرس مركّب — نرتّب هنا
  return S.api.query("announcements", { where: [["public", "==", true]], limit: 40 })
    .then((l) => l.sort((a, b) => b.createdAt - a.createdAt).slice(0, 8)).catch((e) => { console.warn(e); return []; });
}

const FEATS = [
  ["التبليغات", "كل تبليغ يوصلك حسب مجموعتك وكروبك، ويا إشعار فوري."],
  ["المحاضرات", "كل مادة نظري وعملي، مقسّمة أقسام، ويا ملاحظات الطلبة وفيديوات الشرح."],
  ["بنك الأسئلة", "MCQ لكل موضوع، وامتحان تجريبي، وتحدّي يومي، ومراجعة أغلاطك."],
  ["دراستي", "جدولك الأسبوعي، والامتحانات الفصلية ومادتها، وتقدّمك، وغياباتك."],
  ["المساعد الذكي", "اسأله عن أي محاضرة أو موعد أو مفهوم، ويجاوبك باللهجة العراقية."],
  ["الطلبات", "اعتراض أو سؤال أو اقتراح يوصل للممثلية، وتوصلك الإجابة."]
];
// 🌐 فاتح المنصة من داخل تلگرام/انستا/فيسبوك…: Google يمنع الدخول هناك، وحتى لو دخل يطلع وحده (تخزين منفصل)
const SITE_URL = "https://mucom50.github.io/";
function inAppHtml() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent || "");
  return `<div class="lx-lost lx-inapp" role="alert"><b>⚠️ انت فاتح المنصة من داخل تطبيق (تلگرام، انستا…)</b><br>
    هنا Google ما يخلّيك تسجل دخول، وإذا دخلت تطلع وحدك. افتحها بـ ${ios ? "Safari" : "Chrome"} وتبقى داخل دائماً.
    <div class="lx-inapp-b">${ios ? "" : `<a class="btn primary" href="intent://mucom50.github.io/#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(SITE_URL)};end">افتح بـ Chrome</a>`}
    <button class="btn" id="g-copy" type="button">انسخ الرابط</button></div>
    ${ios ? `<small>أو اضغط ⋯ فوگ وبعدها «Open in Safari»</small>` : `<small>أو اضغط ⋮ فوگ وبعدها «Open in Chrome / فتح بالمتصفح»</small>`}</div>`;
}
export function landingHtml(site, anns, preview = false) {
  const team = (site.team || []).filter((t) => t.name);
  const contacts = (site.contacts || []).filter((c) => /^https:\/\//.test(c.url || ""));
  const cta = preview ? "" : DEMO ? `<button class="lx-cta" id="g">${icon.google}<span>دخول تجريبي كممثل</span></button>
      <button class="lx-cta ghost" id="g-new">${icon.me}<span>تجربة التسجيل كطالب جديد</span></button>
      <button class="lx-cta ghost" id="g-guest">👀<span>قراءة التبليغات كزائر</span></button>
      <p class="lx-fine">نسخة تجريبية ببيانات وهمية — ما ينحفظ شي.</p>`
    : `${inAppBrowser() ? inAppHtml() : S.api && S.api.lostRedirect && S.api.lostRedirect() ? `<p class="lx-lost" role="status">↩️ رجعت من Google قبل ما يكمل الدخول. اضغط الزر مرة ثانية واختار حسابك — وإذا تكرر افتح المنصة بـ Chrome أو Safari مباشرة.</p>` : S.lostSession ? `<p class="lx-lost" role="status">🔐 طلعت من حسابك على هالجهاز. ادخل بنفس إيميل Google وحسابك يرجع مثل ما هو.</p>` : ""}
      <button class="lx-cta" id="g">${icon.google}<span>الدخول بحساب Google</span></button>
      <button class="lx-cta ghost" id="g-guest">👀<span>قراءة التبليغات كزائر</span></button>
      <p class="lx-fine">الاستخدام الكامل خاص بطلبة الدفعة 50 · حسابك يتفعّل بعد موافقة الممثلية</p>`;
  return `<div class="landing lx">
    <header class="lx-top">
      <div class="lx-brand"><img src="icons/logo-160.webp" alt="" width="34" height="34"><span>MUCOM 50</span></div>
      ${preview ? "" : `${skinToggle("in-lx")}<button class="lx-in" id="g-top">دخول</button>`}
    </header>
    ${site.notice ? `<div class="lx-notice">${esc(site.notice)}</div>` : ""}
    <section class="lx-hero">
      <div class="lx-pat" aria-hidden="true"></div>
      <div class="lx-pl"><p class="lx-pl-k" dir="ltr">MUCOM 50 · BATCH 50</p><h1 class="lx-pl-h">دفعتك كلها،<br><em>بمكان واحد.</em></h1><div class="lx-pl-art" data-art="landing" aria-hidden="true"></div></div>
      <div class="lx-crest"><span class="lx-ring"></span><img src="icons/logo-320.webp" alt="شعار الدفعة 50 — كلية الطب، الجامعة المستنصرية" width="320" height="320"></div>
      <p class="lx-eyebrow" dir="ltr">AL-MUSTANSIRIYAH UNIVERSITY · COLLEGE OF MEDICINE</p>
      <h1 dir="ltr">MUCOM <em>50</em></h1>
      <div class="lx-rule"><i></i><b>✦</b><i></i></div>
      <p class="lx-lead">${esc(site.tagline)}</p>
      <div class="lx-act">${cta}</div>
      <div class="lx-facts"><div><b dir="ltr">EST. 1975</b><span>كلية الطب</span></div><div><b>50</b><span>الدفعة</span></div><div><b dir="ltr">${MAIN_GROUPS.length > 1 ? MAIN_GROUPS[0] + " · " + MAIN_GROUPS[MAIN_GROUPS.length - 1] : MAIN_GROUPS[0]}</b><span>المجموعات</span></div></div>
    </section>
    <section class="lx-sec l-sec">
      <p class="lx-k">المنصة</p>
      <h2>كل شي يخص دراستك، بمكان واحد.</h2>
      <p class="lx-about">${linkify(site.about)}</p>
      <ol class="lx-feats">${FEATS.map(([t, d], i) => `<li><span class="n" dir="ltr">${String(i + 1).padStart(2, "0")}</span><div><strong>${t}</strong><p>${d}</p></div></li>`).join("")}</ol>
    </section>
    <section class="lx-sec l-sec">
      <p class="lx-k">التبليغات العامة</p>
      ${anns.length ? `<div class="l-anns lx-anns">${anns.map((a) => `<details class="l-ann ${esc(a.category)}">
        <summary><span class="tag ${esc(a.category)}">${CATEGORIES[a.category] || "عام"}</span><strong>${esc(a.title)}</strong><time>${fmtDate(a.createdAt)}</time></summary>
        <div class="body">${linkify(a.body)}</div>
        ${linkButtons(a.links)}
      </details>`).join("")}</div>` : `<p class="lx-empty">ماكو تبليغات عامة هسه. تبليغات مجموعتك وكروبك تطلعلك بعد الدخول.</p>`}
    </section>
    ${team.length ? `<section class="lx-sec l-sec"><p class="lx-k">الممثلية</p><div class="lx-team">${team.map((t) => `<div class="lx-person"><span>${esc(t.name.trim()[0])}</span><div><strong>${esc(t.name)}</strong><small>${esc(t.role || "")}</small></div></div>`).join("")}</div></section>` : ""}
    ${contacts.length ? `<section class="lx-sec l-sec"><p class="lx-k">التواصل</p><div class="lx-contacts">${contacts.map((c) => `<a href="${esc(safeHref(c.url))}" target="_blank" rel="noopener">${icon.link}<span>${esc(c.label || c.url)}</span></a>`).join("")}</div></section>` : ""}
    <footer class="lx-foot"><img src="icons/logo-160.webp" alt="" width="44" height="44"><span dir="ltr">MUCOM 50 · Batch of Al-Mustansiriyah College of Medicine</span><a href="privacy.html" target="_blank" rel="noopener">سياسة الخصوصية</a></footer>
  </div>`;
}

let onGuest = null;
export async function renderLanding(app, onLogin, guest) {
  onGuest = guest || null;
  app.innerHTML = landingHtml(await loadSite().catch(() => DEFAULT_SITE), []);
  bind(app, onLogin);
  const anns = await loadPublicAnns();
  if (!S.user && anns.length) { app.innerHTML = landingHtml(await loadSite().catch(() => DEFAULT_SITE), anns); bind(app, onLogin); }
}
function bind(app, onLogin) {
  import("./xmas.js").then((m) => m.landing(app)).catch(() => {}); // 🎄 ثلج الأعياد
  bindSkinToggle(app); fillArt(app); // 💜 شكل المنصة
  ["#g", "#g-top", "#g-new"].forEach((id) => { const b = $(id, app); if (b) b.onclick = onLogin; });
  const gg = $("#g-guest", app); if (gg) gg.onclick = () => onGuest && onGuest();
  const gc = $("#g-copy", app); if (gc) gc.onclick = () => { (navigator.clipboard ? navigator.clipboard.writeText(SITE_URL) : Promise.reject()).then(() => toast("انتسخ ✅ الصقه بـ Chrome أو Safari")).catch(() => toast(SITE_URL)); };
  // الأقسام تطلع بهدوء وانت تنزل بالصفحة
  const secs = app.querySelectorAll(".l-sec");
  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 });
  secs.forEach((x) => { x.classList.add("reveal"); io.observe(x); });
}

/* ---------- محرر المحتوى (الممثل) ---------- */
const lines = (arr, a, b) => (arr || []).map((x) => (x[b] ? `${x[a]} | ${x[b]}` : x[a])).join("\n");
const parse = (txt, a, b) => txt.split("\n").map((s) => s.trim()).filter(Boolean).map((l) => { const p = l.split("|").map((x) => x.trim()); return { [a]: p[0], [b]: p.slice(1).join(" | ") }; });

export async function secSite(el) {
  const site = await loadSite(true); // المحرر يقرا الأصل من Firestore (مو النسخة الثابتة)
  el.innerHTML = `<form id="sitef" class="form card-pad">
    <p class="muted small">هذا محتوى الصفحة الرئيسية اللي يشوفها أي أحد يفتح الرابط بدون تسجيل دخول.</p>
    <label class="field"><span>الوصف تحت الاسم</span><input name="tagline" maxlength="120" value="${esc(site.tagline)}"></label>
    <label class="field"><span>عن المنصة</span><textarea name="about" rows="4" maxlength="1200">${esc(site.about)}</textarea></label>
    <label class="field"><span>شريط تنبيه بأعلى الصفحة <em>(اختياري — اتركه فارغ لإخفائه)</em></span><input name="notice" maxlength="200" value="${esc(site.notice)}" placeholder="التسجيل مفتوح لحد يوم الخميس"></label>
    <label class="field"><span>الممثلية <em>(سطر لكل شخص: الاسم | الصفة)</em></span><textarea name="team" rows="4" placeholder="حسن رائد سعدون جمعة | ممثل الدفعة · V1&#10;أحمد جاسم محمد | مساعد — المجموعة A">${esc(lines(site.team, "name", "role"))}</textarea></label>
    <label class="field"><span>التواصل <em>(سطر لكل رابط: الاسم | الرابط)</em></span><textarea name="contacts" rows="3" dir="ltr" placeholder="قناة التلگرام | https://t.me/...&#10;بوت الدفعة | https://t.me/mucom50_bot">${esc(lines(site.contacts, "label", "url"))}</textarea></label>
    <p class="muted small">التبليغات العامة: عند كتابة تبليغ، شغّل «يظهر بالصفحة العامة».</p>
    <div class="row-actions"><button class="btn primary" type="submit">حفظ ونشر</button><button class="btn" type="button" id="prev">معاينة</button></div></form>`;
  const f = $("#sitef", el);
  const read = () => {
    const contacts = parse(f.contacts.value, "label", "url").map((c) => (c.url ? c : { label: c.label, url: c.label }));
    return { tagline: f.tagline.value.trim(), about: f.about.value.trim(), notice: f.notice.value.trim(), team: parse(f.team.value, "name", "role").slice(0, 20), contacts: contacts.slice(0, 10) };
  };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const d = read();
    if (d.contacts.some((c) => !/^https:\/\//.test(c.url))) return toast("كل رابط تواصل لازم يبدأ بـ https://", "err");
    try { await S.api.set("site/home", { ...d, updatedAt: NOW }); audit("site_edit", "home", ""); toast("انحفظت الصفحة الرئيسية"); }
    catch (err) { console.error(err); toast("تعذر الحفظ", "err"); }
  };
  $("#prev", el).onclick = async () => {
    const anns = await loadPublicAnns();
    openSheet(`<div class="preview-frame">${landingHtml({ ...DEFAULT_SITE, ...read() }, anns, true)}</div>`, "wide");
  };
}
