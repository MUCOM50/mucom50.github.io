// الصفحة الرئيسية العامة (بدون تسجيل دخول) + محرر محتواها للممثل
import { CATEGORIES, NOW, DEMO } from "./data.js";
import { APP } from "./config.js";
import { S, audit } from "./state.js";
import { $, $$, esc, linkify, fmtDate, toast, icon, openSheet } from "./ui.js";

export const DEFAULT_SITE = {
  tagline: "المنصة الرسمية لطلبة كلية الطب — الجامعة المستنصرية، الدفعة 50",
  about: "منصة تديرها ممثلية الدفعة لإيصال التبليغات والمحاضرات والمعلومات الشخصية لكل طالب بمكان واحد.",
  notice: "",
  team: [],
  contacts: []
};
export async function loadSite() {
  const s = await S.api.get("site/home").catch(() => null);
  return { ...DEFAULT_SITE, ...(s || {}) };
}
async function loadPublicAnns() {
  // بدون ترتيب بالسيرفر حتى ما نحتاج فهرس مركّب — نرتّب هنا
  return S.api.query("announcements", { where: [["public", "==", true]], limit: 40 })
    .then((l) => l.sort((a, b) => b.createdAt - a.createdAt).slice(0, 8)).catch((e) => { console.warn(e); return []; });
}

export function landingHtml(site, anns, preview = false) {
  const team = (site.team || []).filter((t) => t.name);
  const contacts = (site.contacts || []).filter((c) => /^https:\/\//.test(c.url || ""));
  return `<div class="landing">
    <header class="l-top">
      <div class="top-brand"><span class="mini-mark"><img class="logo-img" src="icons/logo-160.webp" alt="" width="160" height="160"></span><div><strong>${esc(APP.name)}</strong><small>${esc(APP.college)}</small></div></div>
      ${preview ? "" : `<button class="btn sm" id="g-top">دخول</button>`}
    </header>
    ${site.notice ? `<div class="l-notice">${esc(site.notice)}</div>` : ""}
    <section class="l-hero">
      <img class="hero-logo" src="icons/logo-320.webp" alt="شعار الدفعة 50 — كلية الطب، الجامعة المستنصرية" width="320" height="320">
      <p class="eyebrow">${esc(APP.college)}</p>
      <h1>${esc(APP.name)}</h1>
      <p class="lead">${esc(site.tagline)}</p>
      ${preview ? "" : DEMO ? `<button class="btn-google" id="g">${icon.google}<span>دخول تجريبي كممثل</span></button>
      <button class="btn-google" id="g-new" data-mode="new">${icon.me}<span>تجربة التسجيل كطالب جديد</span></button>
      <p class="demo-note">نسخة تجريبية ببيانات وهمية — جرّب براحتك، ما ينحفظ شي. التبديل بين الأدوار من الشريط الأصفر بعد الدخول.</p>`
      : `<button class="btn-google" id="g">${icon.google}<span>الدخول بحساب Google</span></button>
      <p class="fine">المنصة خاصة بطلبة الدفعة 50. سجّل باسمك الرباعي ومجموعتك، وحسابك يتفعّل بعد موافقة الممثلية.</p>`}
    </section>
    <section class="l-sec">
      <h2>آخر التبليغات العامة</h2>
      ${anns.length ? `<div class="l-anns">${anns.map((a) => `<details class="l-ann ${esc(a.category)}">
        <summary><span class="tag ${esc(a.category)}">${CATEGORIES[a.category] || "عام"}</span><strong>${esc(a.title)}</strong><time>${fmtDate(a.createdAt)}</time></summary>
        <div class="body">${linkify(a.body)}</div>
        ${(a.links || []).filter((l) => /^https:\/\//.test(l)).map((l) => `<a class="l-link" href="${esc(l)}" target="_blank" rel="noopener">${icon.link}<span>${esc(l.replace(/^https:\/\//, ""))}</span></a>`).join("")}
      </details>`).join("")}</div>` : `<p class="muted small">ماكو تبليغات عامة حالياً. التبليغات الخاصة بكل مجموعة وكروب تظهر بعد تسجيل الدخول.</p>`}
    </section>
    <section class="l-sec">
      <h2>عن المنصة</h2>
      <p class="l-about">${linkify(site.about)}</p>
      <ul class="l-feats">
        <li>${icon.feed}<span>تبليغات حسب مجموعتك وكروبك</span></li>
        <li>${icon.lec}<span>المحاضرات مرتبة حسب المادة</span></li>
        <li>${icon.info}<span>قاعتك وسمنارك ودوامك الشخصي</span></li>
        <li>${icon.ticket}<span>طلبات واعتراضات توصلك إجابتها</span></li>
      </ul>
    </section>
    ${team.length ? `<section class="l-sec"><h2>الممثلية</h2><div class="l-team">${team.map((t) => `<div class="l-person"><div class="avatar sm">${esc(t.name.trim()[0])}</div><div><strong>${esc(t.name)}</strong><small>${esc(t.role || "")}</small></div></div>`).join("")}</div></section>` : ""}
    ${contacts.length ? `<section class="l-sec"><h2>التواصل</h2><div class="l-contacts">${contacts.map((c) => `<a href="${esc(c.url)}" target="_blank" rel="noopener">${icon.link}<span>${esc(c.label || c.url)}</span></a>`).join("")}</div></section>` : ""}
    <footer class="l-foot"><span>${esc(APP.name)} · ${esc(APP.college)}</span><a href="privacy.html" target="_blank" rel="noopener">سياسة الخصوصية</a></footer>
  </div>`;
}

export async function renderLanding(app, onLogin) {
  app.innerHTML = landingHtml(await loadSite().catch(() => DEFAULT_SITE), []);
  bind(app, onLogin);
  const anns = await loadPublicAnns();
  if (!S.user && anns.length) { app.innerHTML = landingHtml(await loadSite().catch(() => DEFAULT_SITE), anns); bind(app, onLogin); }
}
function bind(app, onLogin) {
  ["#g", "#g-top", "#g-new"].forEach((id) => { const b = $(id, app); if (b) b.onclick = onLogin; });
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
  const site = await loadSite();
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
