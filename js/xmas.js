// 🎄 تحديث الأعياد — للمنصة كلها (بطلب حسن):
//  • الزينة من 1/12 لحد 6/1: أضواء تومض تحت الهيدر + غصن هولي على الشعار · زر «الرئيسية» عليه ثلج
//  • الفعاليات من 25/12 لحد 1/1: التهاني («Merry Christmas» ← «Happy New Year») + «🎁 بطاقة تهنئة» تتسوّى صورة وتتشارك.
//    قبل 25/12 بطاقة الرئيسية بس عد تنازلي، وزر البطاقات مقفول لحد يوم الكريسماس. وكل نص ليل تتحدث وحدها (حتى لو التطبيق مفتوح)
//  • (المنصة، حسن 17/12: «مال الكريسماس صايرة جبيرة حيل وضايعة بسببها خانة امتحان الامراض»): بالرئيسية كارت بسطر واحد
//    تحت «مهم هسة» (#season — app.js يرتّبه) ← صفحة الأعياد الكاملة #xmhub: البطاقة نفسها + الشجرة والباب والألعاب وSanta ورأس السنة (xmasfun.hook)
//  • صفحة الدخول والزون: ثلج يتساقط على الخلفية الداكنة ثواني ويوقف (حتى ما يشتت ولا يصرف بطارية)
// بدون أصوات (موسم امتحانات). كلشي بالتلفون — صفر Firebase.
// الطالب يطفيها من «⋯» بالبطاقة، والممثل يطفيها للكل: config/public.xmas = false
import { S } from "./state.js";
import { $, $$, esc, toast, openSheet } from "./ui.js";

const KEY = "mucom50.xmas";
const pl = (n, w) => (window.pl ? window.pl(n, w) : `${n} ${w}`);
const pref = () => { try { return { off: false, snow: true, hide: "", ...(JSON.parse(localStorage.getItem(KEY) || "{}")) }; } catch { return { off: false, snow: true, hide: "" }; } };
const setPref = (p) => { try { localStorage.setItem(KEY, JSON.stringify({ ...pref(), ...p })); } catch {} };
const reduce = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };

/* ---------- الموسم: شنو نگول اليوم ---------- */
// ev = الفعاليات شغّالة (25/12 → 1/1)؛ بدونها زينة بس
export function phase(now = new Date()) {
  const m = now.getMonth(), d = now.getDate(), y = now.getFullYear(), today = new Date(y, m, d);
  const days = (to) => Math.round((to - today) / 864e5);
  if (m === 11 && d < 25) return { k: "pre", days: days(new Date(y, 11, 25)), y: y + 1, ev: false };
  if (m === 11 && d === 25) return { k: "day", y: y + 1, ev: true };
  if (m === 11) return { k: "ny", days: days(new Date(y + 1, 0, 1)), y: y + 1, ev: true };
  if (m === 0 && d === 1) return { k: "nyd", y, ev: true };
  if (m === 0 && d <= 6) return { k: "post", y, ev: false };
  return null;
}
export const active = () => !!phase() && !pref().off && !(S.pub && S.pub.xmas === false);
const words = (P) => ({
  pre: { t: "Season's Greetings", s: P.days === 1 ? "باچر الكريسماس 🎄 — علّق كرتك قبل لا يجي" : `الكريسماس بعد ${pl(P.days, "يوم")} · علّق كرتك وافتح باب اليوم 🎁` }, // (المنصة) الشجرة والأبواب شغّالة من هسه — البطاقات بس تنتظر 25/12
  day: { t: "Merry Christmas", s: "عيد ميلاد مجيد، وكل عام وانتم بخير 🤍" },
  ny: { t: `Happy New Year ${P.y}`, s: P.days === 1 ? "باچر السنة الجديدة ✨" : `سنة جديدة سعيدة · باقي ${pl(P.days, "يوم")}` },
  nyd: { t: `Happy New Year ${P.y}`, s: "سنة سعيدة، وكل عام وانتم بخير ✨" },
  post: { t: `Happy New Year ${P.y}`, s: "سنة سعيدة، وكلها نجاح ✨" }
})[P.k];

/* ---------- ❄️ ثلج على canvas: خفيف، يوقف وحده بعد ثواني، ويوقف إذا الصفحة مخفية أو ما تبين ---------- */
function snow(cv, { n = 24, secs = 30, max = 2.6 } = {}) {
  if (!cv || reduce() || !pref().snow) return () => {};
  const c = cv.getContext("2d"); let W = 0, H = 0, raf = 0, last = 0, alive = true, vis = true;
  const fit = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.max(1, Math.round(W * d)); cv.height = Math.max(1, Math.round(H * d)); c.setTransform(d, 0, 0, d, 0, 0); };
  fit();
  const mk = (top) => ({ x: Math.random() * W, y: top ? -6 : Math.random() * H, r: 0.8 + Math.random() * (max - 0.8), v: 0.3 + Math.random() * 0.55, p: Math.random() * 6.28, a: 0.35 + Math.random() * 0.55 });
  const F = Array.from({ length: n }, () => mk(false)), end = performance.now() + secs * 1000;
  const frame = (t) => {
    raf = 0; if (!alive || !cv.isConnected) return stop();
    if (last && t - last < 32) return req();
    const dt = last ? Math.min(3, (t - last) / 16.7) : 1; last = t;
    const fade = Math.max(0, Math.min(1, (end - t) / 2500)); // آخر ثانيتين ونص: يختفي بهدوء
    c.clearRect(0, 0, W, H); c.fillStyle = "#fff";
    for (const f of F) {
      f.y += f.v * dt; f.p += 0.02 * dt; f.x += Math.sin(f.p) * 0.35 * dt;
      if (f.y > H + 6) Object.assign(f, mk(true));
      c.globalAlpha = f.a * fade; c.beginPath(); c.arc(f.x, f.y, f.r, 0, 6.2832); c.fill();
    }
    c.globalAlpha = 1;
    if (t >= end) return stop();
    req();
  };
  const req = () => { if (!raf && alive && vis && !document.hidden) raf = requestAnimationFrame(frame); };
  const io = "IntersectionObserver" in window ? new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) req(); }) : null; if (io) io.observe(cv);
  const ro = "ResizeObserver" in window ? new ResizeObserver(fit) : null; if (ro) ro.observe(cv);
  const onVis = () => { last = 0; req(); }; document.addEventListener("visibilitychange", onVis);
  function stop() { alive = false; if (raf) cancelAnimationFrame(raf); if (io) io.disconnect(); if (ro) ro.disconnect(); document.removeEventListener("visibilitychange", onVis); try { c.clearRect(0, 0, W, H); } catch {} }
  req(); return stop;
}

/* ---------- الرسوم (SVG) ---------- */
const star = (cx, cy, R, r) => `M${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r : R; return `${(cx + q * Math.cos(a)).toFixed(2)} ${(cy + q * Math.sin(a)).toFixed(2)}`; }).join(" L")}Z`;
const TREE = `<svg viewBox="0 0 80 100" width="62" height="78" aria-hidden="true"><defs><linearGradient id="xmG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4E2B0"/><stop offset=".55" stop-color="#D6B46C"/><stop offset="1" stop-color="#8C6A2E"/></linearGradient></defs>
  <path d="M40 16 L57 38 H48 L65 61 H54 L73 87 H7 L26 61 H15 L32 38 H23 Z" fill="rgba(214,180,108,.09)" stroke="url(#xmG)" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M27 47 Q40 55 53 47 M19 71 Q40 81 61 71" fill="none" stroke="#D6B46C" stroke-width="1.3" stroke-dasharray=".1 4.2" stroke-linecap="round"/>
  <circle cx="34" cy="52" r="2.6" fill="#C8374D"/><circle cx="48" cy="55" r="2.6" fill="#F4EBD9"/><circle cx="27" cy="76" r="2.8" fill="#F4EBD9"/><circle cx="43" cy="79" r="2.8" fill="#C8374D"/><circle cx="57" cy="74" r="2.8" fill="#E9C46A"/><circle cx="40" cy="32" r="2.2" fill="#E9C46A"/>
  <rect x="35" y="87" width="10" height="8" rx="1.5" fill="url(#xmG)"/>
  <path class="xm-star" d="${star(40, 9, 8, 3.4)}" fill="url(#xmG)"/></svg>`;
const HOLLY = `<i class="xm-holly" aria-hidden="true"><svg viewBox="0 0 40 26" width="32" height="21"><path d="M20 15C15 6 6 5 1 9c4 1 5 4 3 7 4-2 7 0 8 4 2-3 5-3 8-5Z" fill="#2F6B4F" stroke="#1B4532" stroke-width=".8"/><path d="M20 15c5-9 14-10 19-6-4 1-5 4-3 7-4-2-7 0-8 4-2-3-5-3-8-5Z" fill="#3B805E" stroke="#1B4532" stroke-width=".8"/><circle cx="16.8" cy="16.5" r="3.3" fill="#B3263B"/><circle cx="23" cy="17.3" r="3.3" fill="#C8374D"/><circle cx="19.8" cy="12.2" r="3.3" fill="#A32034"/><circle cx="18.7" cy="11.2" r=".9" fill="#fff" opacity=".75"/><circle cx="15.7" cy="15.5" r=".9" fill="#fff" opacity=".6"/></svg></i>`;
// سلك بأقواس ومصابيح عليه (3 بكل قوس) — ألوان الموسم: ذهبي، أحمر توتي، أخضر صنوبري، عاجي
function lightsHtml(w) {
  const n = Math.max(4, Math.min(12, Math.round(w / 100))), C = ["#E9C46A", "#C8374D", "#3B9C6E", "#F4EBD9"];
  let bulbs = "", k = 0;
  for (let s = 0; s < n; s++) for (const t of [0.25, 0.5, 0.75]) { bulbs += `<i style="left:${(((s + t) / n) * 100).toFixed(2)}%;top:${t === 0.5 ? 9 : 7.2}px;--c:${C[k % 4]};--d:${((k * 0.41) % 2.6).toFixed(2)}s"></i>`; k++; }
  const d = `M0 2 ${Array.from({ length: n }, (_, s) => `Q${s * 75 + 37.5} 16 ${(s + 1) * 75} 2`).join(" ")}`;
  return `<div class="xm-lights" aria-hidden="true"><svg viewBox="0 0 ${n * 75} 20" preserveAspectRatio="none"><path d="${d}"/></svg>${bulbs}</div>`;
}

/* ---------- 1) الهيدر وزر الرئيسية (بعد كل رسم للواجهة) ---------- */
let MID = 0;
// كل نص ليل بالموسم (وليلة 30/11) نحدّث الزينة والبطاقة — حتى لو التطبيق مفتوح: تبدي الفعاليات 25/12، تتبدّل التهنئة 26/12 و1/1، وتطفى 7/1
function armMidnight() {
  const n = new Date(); if (MID || (!phase(n) && !(n.getMonth() === 10 && n.getDate() === 30))) return;
  MID = setTimeout(() => {
    MID = 0; shell(); dispatchEvent(new Event("season")); // app.js يعيد رسم كارت الرئيسية وشاراته
  }, Math.max(1000, new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1, 0, 0, 1) - n));
}
export function shell() {
  const on = active(); document.body.classList.toggle("xmas", on);
  armMidnight();
  if (!on) return clear();
  const top = $(".top"); if (!top) return;
  if (!$(".xm-lights", top)) { top.insertAdjacentHTML("beforeend", lightsHtml(top.clientWidth || innerWidth)); offscreen($(".xm-lights", top)); }
  const c = $(".top-center", top), img = c && $(".logo-img", c);
  if (img && !$(".xm-holly", c)) {
    c.insertAdjacentHTML("beforeend", HOLLY);
    const h = $(".xm-holly", c), place = () => { h.style.left = `${img.offsetLeft - 9}px`; h.style.top = `${img.offsetTop - 7}px`; };
    if (img.complete) place(); else img.addEventListener("load", place, { once: true });
    if ("ResizeObserver" in window) new ResizeObserver(place).observe(c);
  }
}
// ⚡ (حسن 17/12) الزينة المتحركة توگف إذا طلعت برّا الشاشة (نزل للتحت) وترجع وقت ترجع تبين
let IO = null;
function offscreen(el) {
  if (!el || !("IntersectionObserver" in window)) return;
  IO = IO || new IntersectionObserver((L) => L.forEach((e) => e.target.classList.toggle("xm-off", !e.isIntersecting)));
  IO.observe(el);
}
function clear() { document.body.classList.remove("xmas"); $$(".xm-lights, .xm-holly, #xm-card, .xm-zsnow, .xm-lsnow, .xm-lg").forEach((e) => e.remove()); }

/* ---------- 2) كارت الرئيسية: سطر واحد (العد التنازلي + باب اليوم + «افتح») تحت «مهم هسة» ---------- */
// يرجّع الكارت (حتى شارات Santa ورأس السنة تنحط عليه) أو null. مكانه #season من app.js.
const line = (P) => ({ pre: P.days === 1 ? "باچر الكريسماس" : `الكريسماس بعد ${pl(P.days, "يوم")}`, day: "عيد ميلاد مجيد", ny: P.days === 1 ? "باچر السنة الجديدة" : `السنة الجديدة بعد ${pl(P.days, "يوم")}`, nyd: `سنة سعيدة ${P.y}` })[P.k] || "";
export function feed(view) {
  if (!view || !active()) return null;
  const P = phase(), p = pref();
  const wave = $(".hello .wave", view); if (wave) { wave.textContent = P.k === "pre" || P.k === "day" ? "🎄" : "✨"; wave.classList.add("xm-w"); }
  if (p.hide === P.k || P.k === "post") return null; // بعد 1/1: خلصت الفعاليات — الزينة بس
  const old = $("#xm-card", view); if (old) return old;
  const box = $("#season", view); if (!box) return null;
  box.insertAdjacentHTML("afterbegin", `<div class="xm-mini" id="xm-card"><button class="xm-mb" id="xm-open" type="button" aria-label="صفحة الأعياد"><i aria-hidden="true">${P.k === "ny" || P.k === "nyd" ? "✨" : "🎄"}</i><span class="xm-ml"><b>${esc(line(P))}</b><small id="xm-door"></small></span><em>افتح ‹</em></button></div>`);
  const card = $("#xm-card", view);
  $("#xm-open", card).onclick = () => openPage();
  import("./xmasfun.js").then((m) => { const d = $("#xm-door", card); if (d) d.textContent = m.doorLine(P); }).catch(() => {}); // (المنصة) 🎁 باب اليوم — من التلفون
  return card;
}

/* ---------- 3) صفحة الأعياد الكاملة: طبقة فوق المنصة (الأوراق — الشجرة، الباب، Santa… — تنفتح فوقها، والرجوع يرجّعك إلها) ---------- */
let HUB = null;
export function openPage() {
  const P = phase(); if (!P || HUB) return;
  const w = words(P);
  HUB = document.createElement("div"); HUB.id = "xmhub"; HUB.className = "xmhub"; HUB.setAttribute("role", "dialog"); HUB.setAttribute("aria-modal", "true"); HUB.setAttribute("aria-label", "الأعياد");
  HUB.innerHTML = `<button class="xmh-x" id="xmh-x" type="button" aria-label="رجوع">✕</button><div class="xmh-sc">
    <section class="xm-card xm-pg" id="xm-page">
      <canvas class="xm-snow" aria-hidden="true"></canvas>
      <div class="xm-tree">${TREE}</div>
      <div class="xm-tx"><small dir="ltr">MUCOM 50 · HOLIDAY SEASON</small><b dir="ltr">${esc(w.t)}</b><span>${esc(w.s)}</span>
        <div class="xm-act">${P.ev ? `<button class="xm-mk" id="xm-make">🎁 سوّي بطاقة تهنئة</button>` : `<button class="xm-mk lock" id="xm-make">🔒 بطاقات التهنئة تنفتح 25/12</button>`}<button class="xm-more" id="xm-set" aria-label="إعدادات زينة الأعياد">⋯</button></div></div>
    </section></div>`;
  document.body.appendChild(HUB); document.body.classList.add("xmhub-on");
  try { history.pushState({ xmhub: 1 }, ""); } catch {}
  requestAnimationFrame(() => HUB && HUB.classList.add("on"));
  const card = $("#xm-page", HUB);
  snow($(".xm-snow", card), { n: 30, secs: 45, max: 2.4 });
  $("#xm-make", card).onclick = () => (P.ev ? maker() : toast(`🎄 بطاقات التهنئة تنفتح يوم الكريسماس (25/12)${P.days ? ` — باقي ${pl(P.days, "يوم")}` : ""}`));
  $("#xm-set", card).onclick = () => settings();
  $("#xmh-x", HUB).onclick = () => closePage(true);
  import("./xmasfun.js").then((m) => m.hook(card, P)).catch(() => {}); // (المنصة) 🎄 الشجرة + 🎁 الباب + 🎮 الألعاب + 🎅 Santa + 🎆 رأس السنة
}
function closePage(fromBtn) {
  if (!HUB) return; const r = HUB; HUB = null;
  r.classList.remove("on"); setTimeout(() => r.remove(), 220); document.body.classList.remove("xmhub-on");
  if (fromBtn && history.state && history.state.xmhub) { window.__navHandled = true; try { history.back(); } catch {} }
}
addEventListener("popstate", () => { // زر الرجوع بالتلفون: الورقة اللي فوق تنسد أول (ui.js)، وبعدها الصفحة
  if (!HUB || window.__navHandled || window.__rdOpen || document.querySelector("#sheet-root.open, .img-zoom")) return;
  window.__navHandled = true; closePage(false);
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && HUB && !document.querySelector("#sheet-root.open") && !window.__rdOpen) closePage(true); });

/* ---------- 4) صفحة الدخول والزون: ثلج على الخلفية الداكنة ---------- */
export function landing(app) {
  if (!app || !phase() || pref().off) return;
  const hero = $(".lx-hero", app); if (!hero || $(".xm-lsnow", hero)) return;
  const w = words(phase()), rule = $(".lx-rule", hero);
  if (rule) rule.insertAdjacentHTML("afterend", `<p class="xm-lg" dir="ltr">✦ ${esc(w.t)} ✦</p>`); armMidnight();
  hero.insertAdjacentHTML("afterbegin", `<canvas class="xm-lsnow" aria-hidden="true"></canvas>`);
  snow($(".xm-lsnow", hero), { n: 46, secs: 40, max: 2.8 });
}
export function zone(v) {
  if (!v || !active()) return;
  if ($(".xm-zsnow", v)) return;
  v.insertAdjacentHTML("afterbegin", `<canvas class="xm-zsnow" aria-hidden="true"></canvas>`);
  snow($(".xm-zsnow", v), { n: 26, secs: 25, max: 2.4 });
}

/* ---------- ⚙️ الإعدادات ---------- */
function settings() {
  const p = pref();
  const b = openSheet(`<div class="form amb xm-set"><h2>🎄 زينة الأعياد</h2>
    <p class="muted small">الزينة لحد 6 كانون الثاني، وفعاليات الأعياد (التهاني وبطاقات التهنئة) من 25/12 لحد 1/1. بدون أصوات 🤍</p>
    <label class="amb-row"><span><b>الزينة</b><small>الأضواء، الهولي، وبطاقة الرئيسية</small></span><input type="checkbox" id="xm-on" ${p.off ? "" : "checked"}></label>
    <label class="amb-row"><span><b>الثلج</b><small>يتساقط ثواني بالواجهات الداكنة وبعدين يوقف</small></span><input type="checkbox" id="xm-sn" ${p.snow ? "checked" : ""}></label>
    <button class="btn block" id="xm-hide">إخفاء بطاقة الرئيسية بس</button></div>`);
  $("#xm-on", b).onchange = (e) => { setPref({ off: !e.target.checked }); shell(); dispatchEvent(new Event("season")); toast(e.target.checked ? "رجعت الزينة 🎄" : "انطفت الزينة"); };
  $("#xm-sn", b).onchange = (e) => { setPref({ snow: e.target.checked }); if (!e.target.checked) $$(".xm-snow, .xm-zsnow, .xm-lsnow").forEach((c) => { try { c.getContext("2d").clearRect(0, 0, c.width, c.height); } catch {} }); };
  $("#xm-hide", b).onclick = () => { setPref({ hide: (phase() || {}).k || "" }); dispatchEvent(new Event("season")); toast("انخفت البطاقة — ترجع ويا المرحلة الجاية"); };
}

/* ---------- 🎁 بطاقة التهنئة: صورة 1080×1920 تتسوّى بالتلفون وتتشارك (ستوري/حالة) ---------- */
const rng = (seed) => () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
let SEAL = null;
const seal = () => (SEAL = SEAL || new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = "icons/logo-320.webp"; }));
async function fonts() {
  if (!document.fonts || !document.fonts.load) return;
  await Promise.race([Promise.all(["700 100px Cinzel", "600 70px 'IBM Plex Sans Arabic'", "500 40px 'IBM Plex Sans Arabic'"].map((f) => document.fonts.load(f).catch(() => {}))), new Promise((r) => setTimeout(r, 1500))]);
}
const AR = "'IBM Plex Sans Arabic', 'Segoe UI', Tahoma, sans-serif", LAT = "Cinzel, Georgia, 'Times New Roman', serif";
function goldFill(c, y0, y1) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, "#F4E2B0"); g.addColorStop(0.55, "#D6B46C"); g.addColorStop(1, "#9C7633"); return g; }
function spaced(c, t, x, y, sp) { if ("letterSpacing" in c) { c.letterSpacing = `${sp}px`; c.fillText(t, x, y); c.letterSpacing = "0px"; } else c.fillText(t, x, y); }
function star8(c, x, y, r) { c.beginPath(); for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, q = i % 2 ? r * 0.55 : r; c.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } c.closePath(); c.stroke(); }
function treeArt(c, cx, top) {
  const T = [[top + 40, top + 175, 150], [top + 150, top + 330, 235], [top + 285, top + 500, 330]]; // [القمة، القاعدة، نص العرض عند القاعدة]
  for (let i = T.length - 1; i >= 0; i--) {
    const [a, b, hw] = T[i], g = c.createLinearGradient(0, a, 0, b); g.addColorStop(0, "#2a6a52"); g.addColorStop(1, "#123b2d");
    c.beginPath(); c.moveTo(cx, a); c.lineTo(cx + hw, b); c.lineTo(cx - hw, b); c.closePath();
    c.fillStyle = g; c.fill(); c.lineWidth = 7; c.lineJoin = "round"; c.strokeStyle = goldFill(c, a, b); c.stroke();
  }
  // شريط ذهبي منقّط ينزل بكل طبقة، والزينة عليه
  const G = T.map(([a, b, hw]) => { const y0 = a + (b - a) * 0.5, w = hw * 0.5 * 0.9; return { x0: cx - w, x1: cx + w, y0, cy: y0 + (b - y0) * 0.6 }; });
  c.save(); c.setLineDash([2, 22]); c.lineCap = "round"; c.lineWidth = 9; c.strokeStyle = "#E9C46A";
  G.forEach((g) => { c.beginPath(); c.moveTo(g.x0, g.y0); c.quadraticCurveTo(cx, g.cy, g.x1, g.y0); c.stroke(); });
  c.restore();
  const cols = ["#C8374D", "#F4EBD9", "#E9C46A"]; let k = 0;
  const orn = (x, y, col) => { c.beginPath(); c.arc(x, y, 17, 0, 6.2832); c.fillStyle = col; c.fill(); c.beginPath(); c.arc(x - 5, y - 6, 5, 0, 6.2832); c.fillStyle = "rgba(255,255,255,.55)"; c.fill(); };
  G.forEach((g) => [0.2, 0.5, 0.8].forEach((t) => { const u = 1 - t; orn(u * u * g.x0 + 2 * u * t * cx + t * t * g.x1, u * u * g.y0 + 2 * u * t * g.cy + t * t * g.y0, cols[k++ % 3]); }));
  T.forEach(([, b, hw], i) => { orn(cx - hw * 0.74, b - 16, cols[(i + 1) % 3]); orn(cx + hw * 0.74, b - 16, cols[(i + 2) % 3]); });
  c.fillStyle = goldFill(c, top + 500, top + 560); c.fillRect(cx - 34, top + 502, 68, 52);
  // النجمة
  c.save(); c.shadowColor = "rgba(244,226,176,.9)"; c.shadowBlur = 40; c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? 24 : 58; c.lineTo(cx + q * Math.cos(a), top + 22 + q * Math.sin(a)); }
  c.closePath(); c.fillStyle = goldFill(c, top - 40, top + 80); c.fill(); c.restore();
}
// يصغّر الخط لحد ما الجملة تدخل بالعرض
function fitText(c, t, x, y, maxW, size, font, sp = 0) {
  let s = size; c.font = font(s);
  const w = () => c.measureText(t).width + (("letterSpacing" in c) ? sp * t.length : 0);
  while (s > 10 && w() > maxW) { s -= 2; c.font = font(s); }
  sp ? spaced(c, t, x, y, sp) : c.fillText(t, x, y);
}
function burst(c, x, y, r, col) {
  c.save(); c.strokeStyle = col; c.lineCap = "round"; c.globalAlpha = 0.85;
  for (let i = 0; i < 18; i++) { const a = (i * Math.PI * 2) / 18, r0 = r * 0.25; c.lineWidth = i % 2 ? 3 : 5; c.beginPath(); c.moveTo(x + r0 * Math.cos(a), y + r0 * Math.sin(a)); c.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); c.stroke(); c.beginPath(); c.arc(x + (r + 10) * Math.cos(a), y + (r + 10) * Math.sin(a), 4, 0, 6.2832); c.fillStyle = col; c.fill(); }
  c.restore();
}
async function paint(cv, o) {
  const c = cv.getContext("2d"), W = 1080, H = 1920, R = rng(o.seed || 7), ny = o.kind === "ny";
  await fonts();
  // الخلفية: أخضر صنوبري غامق + توهّج ذهبي + نقش نجوم ثمانية خفيف (مثل صفحة الدخول)
  let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, ny ? "#141b2e" : "#123629"); g.addColorStop(0.55, ny ? "#0c1222" : "#0b231b"); g.addColorStop(1, ny ? "#070a14" : "#06130f");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const rg = c.createRadialGradient(540, 640, 30, 540, 640, 720); rg.addColorStop(0, "rgba(214,180,108,.30)"); rg.addColorStop(1, "rgba(214,180,108,0)"); c.fillStyle = rg; c.fillRect(0, 0, W, H);
  c.save(); c.globalAlpha = 0.07; c.strokeStyle = "#D6B46C"; c.lineWidth = 2;
  for (let y = 90, row = 0; y < H; y += 170, row++) for (let x = row % 2 ? 175 : 90; x < W; x += 170) star8(c, x, y, 30);
  c.restore();
  // ثلج
  for (let i = 0; i < 150; i++) { const r = 1.5 + R() * 5; c.globalAlpha = 0.2 + R() * 0.6; c.beginPath(); c.arc(R() * W, R() * H, r, 0, 6.2832); c.fillStyle = "#fff"; c.fill(); }
  c.globalAlpha = 1;
  // إطار ذهبي رفيع
  c.strokeStyle = "rgba(214,180,108,.6)"; c.lineWidth = 3; c.beginPath(); c.roundRect ? c.roundRect(44, 44, W - 88, H - 88, 38) : c.rect(44, 44, W - 88, H - 88); c.stroke();
  c.textAlign = "center"; c.textBaseline = "alphabetic";
  if (ny) {
    burst(c, 260, 330, 120, "#E9C46A"); burst(c, 820, 260, 95, "#F4EBD9"); burst(c, 760, 560, 70, "#C8374D");
    c.direction = "ltr"; c.fillStyle = goldFill(c, 560, 860); fitText(c, String(o.y), 540, 860, 900, 300, (z) => `700 ${z}px ${LAT}`);
  } else treeArt(c, 540, 250);
  // الكتابة
  c.direction = "ltr"; c.fillStyle = "rgba(214,180,108,.9)"; fitText(c, "SEASON'S GREETINGS", 540, 1000, 900, 34, (z) => `600 ${z}px ${LAT}`, 10);
  c.fillStyle = goldFill(c, 1030, 1140); fitText(c, ny ? "Happy New Year" : "Merry Christmas", 540, 1125, 930, 110, (z) => `700 ${z}px ${LAT}`);
  c.direction = "rtl"; c.fillStyle = "#F4EBD9"; c.font = `600 78px ${AR}`; c.fillText(ny ? "سنة جديدة سعيدة" : "عيد ميلاد مجيد", 540, 1250);
  c.fillStyle = "rgba(244,235,217,.82)"; c.font = `500 46px ${AR}`; c.fillText("وكل عام وأنتم بخير", 540, 1330);
  const to = String(o.to || "").trim(), from = String(o.from || "").trim();
  if (to || from) {
    c.strokeStyle = "rgba(214,180,108,.45)"; c.lineWidth = 2; c.beginPath(); c.moveTo(380, 1400); c.lineTo(700, 1400); c.stroke();
    c.font = `500 44px ${AR}`; c.fillStyle = "#E9D3A0";
    if (to) c.fillText(`إلى: ${to}`, 540, 1475);
    if (from) c.fillText(`من: ${from}`, 540, to ? 1545 : 1475);
  }
  const im = await seal(); if (im) { c.save(); c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = 24; c.drawImage(im, 540 - 78, 1622, 156, 156); c.restore(); }
  c.direction = "ltr"; c.fillStyle = "rgba(214,180,108,.75)"; fitText(c, "MUCOM 50 · COLLEGE OF MEDICINE · MUSTANSIRIYAH UNIVERSITY", 540, 1832, 900, 22, (z) => `600 ${z}px ${LAT}`, 4);
}
async function maker() {
  const P = phase() || { k: "pre", y: new Date().getFullYear() + 1 };
  let kind = /^(ny|nyd|post)$/.test(P.k) ? "ny" : "xmas";
  const first = String((S.profile && (S.profile.officialName || S.profile.name)) || "").trim().split(/\s+/)[0] || "";
  const b = openSheet(`<div class="form xm-mkr"><p class="zx-mk">🎁 <span>بطاقة تهنئة</span></p><h2>سوّي بطاقة وشاركها</h2>
    <div class="xm-prev"><canvas id="xm-cv" width="1080" height="1920" aria-label="معاينة البطاقة"></canvas></div>
    <div class="xm-kind"><button data-k="xmas" class="${kind === "xmas" ? "on" : ""}">🎄 الكريسماس</button><button data-k="ny" class="${kind === "ny" ? "on" : ""}">🎆 رأس السنة</button></div>
    <label class="field"><span>إلى <em>(اختياري)</em></span><input id="xm-to" maxlength="32" dir="auto" placeholder="مثلاً: أصدقائي بالدفعة"></label>
    <label class="field"><span>من <em>(اختياري)</em></span><input id="xm-from" maxlength="32" dir="auto" value="${esc(first)}"></label>
    <div class="xm-row"><button class="btn primary" id="xm-share">📤 شارك</button><button class="btn" id="xm-save">⬇️ حفظ الصورة</button></div>
    <p class="muted small">البطاقة تتسوّى بتلفونك — ما ينرفع شي. قياسها مناسب للستوري والحالة.</p></div>`, "full");
  const cv = $("#xm-cv", b), seed = Math.floor(Math.random() * 1e5);
  let tm = 0, busy = Promise.resolve();
  const draw = () => { busy = paint(cv, { kind, y: P.y, to: $("#xm-to", b).value, from: $("#xm-from", b).value, seed }).catch((e) => console.warn("xmas card", e)); return busy; };
  const soon = () => { clearTimeout(tm); tm = setTimeout(draw, 160); };
  $$(".xm-kind button", b).forEach((x) => (x.onclick = () => { kind = x.dataset.k; $$(".xm-kind button", b).forEach((y) => y.classList.toggle("on", y === x)); draw(); }));
  $("#xm-to", b).oninput = soon; $("#xm-from", b).oninput = soon;
  const blob = async () => { await draw(); return new Promise((r) => cv.toBlob(r, "image/png")); };
  const name = () => `MUCOM50-${kind === "ny" ? `NewYear-${P.y}` : "Christmas"}.png`;
  const save = (bl) => { const a = document.createElement("a"); a.href = URL.createObjectURL(bl); a.download = name(); document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); toast("انحفظت الصورة ✓"); };
  $("#xm-save", b).onclick = async () => { const bl = await blob(); if (bl) save(bl); };
  $("#xm-share", b).onclick = async () => {
    const bl = await blob(); if (!bl) return;
    const f = new File([bl], name(), { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: "MUCOM 50", text: kind === "ny" ? "سنة جديدة سعيدة ✨" : "عيد ميلاد مجيد 🎄" }); } catch (e) { if (e && e.name !== "AbortError") save(bl); } }
    else save(bl);
  };
  draw();
}
