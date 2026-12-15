// 🎞️ «NORVIXO» — الطبقة السينمائية للمنصة (من عالم NORVIXO، مشروع حسن): RECOVER. RECONSTRUCT. REVEAL.
//   • المنصة نفسها بنظامها المعتاد، واسم القسم الأرشيفي صغير تحت اسمها (السجل · LOG، الاسترجاع · RECOVER…).
//   • قطع من الأسود بين الأقسام، وحبيبات فلم خفيفة (CSS + صورة ضجّة تتولّد هنا مرة وحدة).
//   • المقدمة: الحلقة تنرسم، N تطلع، والكلمات الثلاث — كاملة أول مرة، وقصيرة مرة باليوم (بس مو بأيام الامتحانات — skin.js).
//   • الرئيسية: «اللحظة الأولى» (قصص الطب الحقيقية بمصادرها — nvxdata.js) و«ملفّك ينكشف» (تقدّمك، من التلفون بس).
//   • صفر قراءات من السيرفر، وكله يشتغل بدون نت. «تقليل الحركة» = بلا حركة.
import { TERMS, MOMENTS, REELS, momentToday, momentById } from "./nvxdata.js";
import * as FX from "./nvxfx.js";

const on = () => document.documentElement.getAttribute("data-skin") === "norvixo";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const calm = () => FX.calm();
// علامة N (شعار NORVIXO — من حسن، 15/12): حلقة بيضة، قرص أسود، N
export const MARK = (cls = "") => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><circle class="nm-ring" cx="50" cy="50" r="48" fill="#000" stroke="currentColor" stroke-width="2.4"/><path class="nm-n" fill="currentColor" d="M27.05 23.15V73.17L35.35 66.17V42.4L73.45 76.58V24.53L65.1 31.9V56.31Z"/></svg>`;
let CTX = null, LAST = null;

/** تتنادى من app.js كل ما يتبدّل القسم (قبل ما يترسم) */
export function sync(ctx) {
  CTX = ctx;
  if (!on() || ctx.guest) return teardown();
  grain(); head(ctx.tab, LAST !== null && LAST !== ctx.tab);
  if (LAST !== null && LAST !== ctx.tab) cut(ctx.tab);
  LAST = ctx.tab;
}
// اسم القسم الأرشيفي تحت اسم المنصة — ينكتب بآلة كاتبة (بلا صوت) كل ما يتبدّل القسم
let TW = 0;
function head(tab, type = false) {
  const sm = document.querySelector(".shell > .top .top-center small"); if (!sm) return;
  if (sm.dataset.orig == null) sm.dataset.orig = sm.textContent;
  const t = TERMS[tab]; clearInterval(TW);
  if (!t) { sm.textContent = sm.dataset.orig; sm.classList.remove("nvx-sub", "typing"); return; }
  const full = `${esc(t[0])} · <em dir="ltr">${esc(t[1])}</em>`; sm.classList.add("nvx-sub"); sm.setAttribute("aria-label", `${t[0]} · ${t[1]}`);
  if (!type || calm()) { sm.innerHTML = full; sm.classList.remove("typing"); return; }
  const ar = [...t[0]], en = [...t[1]], n = ar.length + 3 + en.length; let k = 0;
  sm.classList.add("typing"); sm.innerHTML = `<i class="nvx-caret"></i>`;
  TW = setInterval(() => {
    k++;
    const a = ar.slice(0, Math.min(k, ar.length)).join(""), e = k > ar.length + 3 ? en.slice(0, k - ar.length - 3).join("") : "";
    sm.innerHTML = `${esc(a)}${k > ar.length + 1 ? " ·" : ""}${k > ar.length + 2 ? " " : ""}${e ? `<em dir="ltr">${esc(e)}</em>` : ""}<i class="nvx-caret"></i>`;
    if (k >= n) { clearInterval(TW); setTimeout(() => { if (sm.classList.contains("typing")) { sm.innerHTML = full; sm.classList.remove("typing"); } }, 520); }
  }, Math.max(16, Math.min(34, 520 / n)));
}
// شريط الفلم بين الأقسام: أشرطة سود تنسد وتنفتح، وفوكها رقم البكرة واللقطة
let FR = Math.floor(Math.random() * 900) + 100;
function cut(tab) {
  if (calm()) return;
  let c = document.getElementById("nvx-cut");
  if (!c) { c = document.createElement("div"); c.id = "nvx-cut"; c.setAttribute("aria-hidden", "true"); c.innerHTML = `<i class="t"><span dir="ltr"></span></i><i class="b"><span dir="ltr"></span></i>`; document.body.appendChild(c); }
  const t = TERMS[tab] || ["", ""], r = Math.max(1, REELS.indexOf(tab) + 1); FR = (FR + 24 + Math.floor(Math.random() * 72)) % 10000;
  c.querySelector(".t span").textContent = `REEL ${String(r).padStart(2, "0")} · ${t[1] || "MUCOM 50"}`;
  c.querySelector(".b span").textContent = `FR ${String(FR).padStart(4, "0")} · ${new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`;
  c.classList.remove("on"); void c.offsetWidth; c.classList.add("on");
}
// حبيبات الفلم: مربع ضجّة صغير يتولّد مرة وحدة (بلا ملف)
function grain() {
  const R = document.documentElement; if (R.style.getPropertyValue("--nvx-grain")) return;
  try {
    const c = document.createElement("canvas"); c.width = c.height = 140; const x = c.getContext("2d"), im = x.createImageData(140, 140), d = im.data;
    for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 46 + Math.random() * 60; }
    x.putImageData(im, 0, 0); R.style.setProperty("--nvx-grain", `url(${c.toDataURL("image/png")})`);
  } catch {}
}
function teardown() {
  clearInterval(TW); const sm = document.querySelector(".shell > .top .top-center small.nvx-sub");
  if (sm) { sm.textContent = sm.dataset.orig || sm.textContent; sm.classList.remove("nvx-sub", "typing"); sm.removeAttribute("aria-label"); }
  document.querySelectorAll(".nvx-stamp").forEach((x) => x.remove());
  document.getElementById("nvx-cut")?.remove(); document.querySelectorAll(".nvx-home").forEach((x) => x.remove());
  LAST = null;
}
// 🔴 ختم RECOVERED: لما تخلص محاضرة («خلصتها» — state.setDone) أو تكمّل اختبار (qbank)
addEventListener("mucom:done", (e) => { if (on() && e.detail && e.detail.on) import("./nvxfile.js").then((m) => m.stamp("RECOVERED", "FILE CLOSED · MUCOM 50")).catch(() => {}); });
addEventListener("mucom:quizdone", (e) => { const d = e.detail || {}; if (on() && d.n) setTimeout(() => import("./nvxfile.js").then((m) => m.stamp(d.pct >= 60 ? "RECOVERED" : "RE-EXAMINE", `${d.ok} / ${d.n} · ${d.pct}%`)).catch(() => {}), 180); });
document.addEventListener("mucom50:skin", (e) => { if (e.detail !== "norvixo") { teardown(); import("./nvxarch.js").then((m) => m.close(true)).catch(() => {}); } else if (CTX) sync(CTX); });

/* ---------- 🏠 الرئيسية: «اللحظة الأولى» و«ملفّك ينكشف» ---------- */
export async function home(view) {
  if (!on() || !view) return;
  const hello = view.querySelector(".hello"); if (!hello || view.querySelector(".nvx-home")) return;
  const m = momentToday();
  const sec = document.createElement("section"); sec.className = "nvx-home";
  sec.innerHTML = `<button type="button" class="nvx-frag" data-nvx-m="${esc(m.id)}" aria-label="اللحظة الأولى: ${esc(m.t)}">
      <span class="nvx-k" dir="ltr"><span>NORVIXO · FRAGMENT ${String(MOMENTS.indexOf(m) + 1).padStart(2, "0")}</span><b>${esc(m.sub)}</b></span>
      <span class="nvx-yr"><strong dir="ltr">${esc(m.y)}</strong><span>اللحظة الأولى · ${esc(m.where)}</span></span>
      <span class="nvx-t">${esc(m.t)}</span>
      <span class="nvx-row"><span class="nvx-tag">موثّق بمصدره</span><span class="nvx-go">اقرا اللحظة ‹</span></span>
    </button>
    <div class="nvx-file" aria-label="ملفّك ينكشف — تقدّمك بكل مادة">
      <div class="nvx-k" dir="ltr"><span>YOUR FILE · REVEAL</span><b>ملفّك ينكشف</b></div>
      <div class="nvx-docs"><span class="nvx-wait">…</span></div>
    </div>`;
  hello.after(sec);
  // بطاقات ثانية (الأعياد…) تنضاف بعد التحية بنفس الوقت: «اللحظة الأولى» تبقى أول شي بعد التحية
  for (const ms of [350, 1200, 2600]) setTimeout(() => { if (sec.isConnected && hello.isConnected && sec.previousElementSibling !== hello) hello.after(sec); }, ms);
  sec.querySelector(".nvx-frag").onclick = () => openMoment(m.id);
  fileDocs(sec.querySelector(".nvx-docs")).catch(() => {});
  // 📋 ملف اليوم، و✉️ ظرف الأسبوع (الجمعة لحد ما ينفتح)
  import("./nvxfile.js").then((F) => Promise.all([F.briefCard(sec), F.weekCard(sec)])).catch((e) => console.warn("[NORVIXO] ملف اليوم:", e && e.message));
}
// «ملفّك ينكشف»: كل مادة وثيقة مشطوبة؛ كل ما تخلص محاضرات وتحل أسئلة تنكشف سطور (نفس حساب «زقّورتك» — من التلفون بس)
const ROWS = [100, 84, 92, 68, 88, 60];
export async function fileDocs(el) {
  if (!el) return;
  let P = { subs: [] }; try { P = await (await import("./babui.js")).progress(); } catch {}
  if (!el.isConnected) return;
  if (!P.subs.length) { el.innerHTML = `<p class="nvx-empty">ماكو مواد بعد لهالمرحلة.</p>`; return; }
  el.innerHTML = P.subs.map((s) => {
    const n = Math.round(Math.max(0, Math.min(1, s.f)) * ROWS.length), pc = Math.round(s.f * 100);
    return `<button type="button" class="nvx-doc" data-tab-go="lectures" aria-label="${esc(s.name)}: ${pc}٪ منكشف">${ROWS.map((w, i) => `<i class="${i < n ? "" : "x"}" style="width:${w}%"></i>`).join("")}<b dir="auto">${esc(short(s.name))}</b><small>${pc}٪ منكشف</small></button>`;
  }).join("");
  el.onclick = (e) => { if (e.target.closest(".nvx-doc")) document.querySelector('.tabs [data-tab="lectures"]')?.click(); };
}
const short = (n) => { const s = String(n || "").trim(); return s.length > 12 ? s.split(/\s+/)[0] : s; };

/* ---------- 📜 ورقة اللحظة ---------- */
export async function openMoment(id) {
  const m = momentById(id) || momentToday(), i = MOMENTS.indexOf(m);
  const { openSheet, closeSheet } = await import("./ui.js");
  FX.play("paper");
  const b = openSheet(`<article class="nvx-sh" dir="rtl">
    <div class="nvx-k" dir="ltr"><span>NORVIXO · FRAGMENT ${String(i + 1).padStart(2, "0")} · RECOVERED</span><b>${esc(m.sub)}</b></div>
    <div class="nvx-yr big"><strong dir="ltr">${esc(m.y)}</strong><span>${esc(m.where)}</span></div>
    <h2>${esc(m.t)}</h2>
    <p class="nvx-lab"><span class="nvx-tag">موثّق</span></p><p class="nvx-p">${esc(m.doc)}</p>
    <p class="nvx-lab"><span class="nvx-tag im">متخيَّل</span></p><p class="nvx-p nvx-im">${esc(m.im)}</p>
    <div class="nvx-rev"><em dir="ltr">REVEAL</em><p data-eli data-eli-ctx="${esc(m.sub)}">${esc(m.rev)}</p></div>
    <div class="nvx-src"><b>المصادر</b>${m.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener" dir="ltr">${esc(t)}</a>`).join("")}</div>
    <div class="nvx-nav"><button type="button" class="btn" data-mv="${(i + MOMENTS.length - 1) % MOMENTS.length}">› السابقة</button><button type="button" class="btn" data-all>كل اللحظات (${MOMENTS.length})</button><button type="button" class="btn" data-mv="${(i + 1) % MOMENTS.length}">التالية ‹</button></div>
  </article>`, "full nvx-sheet");
  b.addEventListener("click", (e) => {
    const mv = e.target.closest("[data-mv]"); if (mv) { closeSheet(); setTimeout(() => openMoment(MOMENTS[+mv.dataset.mv].id), 240); return; }
    if (e.target.closest("[data-all]")) { closeSheet(); setTimeout(openIndex, 240); }
  });
}
export async function openIndex() {
  const { openSheet, closeSheet } = await import("./ui.js");
  const b = openSheet(`<div class="nvx-sh" dir="rtl"><div class="nvx-k" dir="ltr"><span>NORVIXO · THE ARCHIVE</span><b>${MOMENTS.length} FRAGMENTS</b></div>
    <h2>اللحظات الأولى</h2><p class="nvx-p">قصص حقيقية من تاريخ الطب: شنو صار (بمصدره)، وشنو تدرس منها هسّه. لحظة جديدة كل يوم بالرئيسية.</p>
    <div class="nvx-idx">${MOMENTS.map((m, i) => `<button type="button" data-m="${esc(m.id)}"><span dir="ltr">${String(i + 1).padStart(2, "0")}</span><b dir="ltr">${esc(m.y)}</b><span>${esc(m.t)}</span><small dir="ltr">${esc(m.sub)}</small></button>`).join("")}</div></div>`, "full nvx-sheet");
  b.addEventListener("click", (e) => { const x = e.target.closest("[data-m]"); if (x) { closeSheet(); setTimeout(() => openMoment(x.dataset.m), 240); } });
}

/* ---------- 🎬 المقدمة ---------- */
let OPEN = null;
/** mode: full (أول مرة: يسأل عن الصوت) | short (مرة باليوم) — ترجع وعد يخلص لمن تسد */
export function intro(mode = "full") {
  if (OPEN) return OPEN.done;
  let res; const done = new Promise((r) => (res = r));
  const el = document.createElement("div"); el.className = "nvx-intro" + (mode === "short" ? " short" : ""); el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "NORVIXO");
  el.innerHTML = `<div class="ni-bar t"></div><div class="ni-bar b"></div>
    <div class="ni-c">${MARK("ni-mark")}<p class="ni-w" dir="ltr">NORVIXO</p>
      <p class="ni-x" dir="ltr"><span>RECOVER.</span><span>RECONSTRUCT.</span><span>REVEAL.</span></p>
      <p class="ni-ar">استرجع. أعِد البناء. اكشف.</p>
      <p class="ni-sub" dir="ltr">MUCOM 50 · THE ARCHIVE</p></div>
    <button type="button" class="ni-skip">تخطّي</button>`;
  document.body.appendChild(el); document.body.classList.add("nvx-intro-on");
  let closed = false;
  const close = () => { if (closed) return; closed = true; el.classList.add("out"); document.removeEventListener("keydown", key); setTimeout(() => { el.remove(); document.body.classList.remove("nvx-intro-on"); OPEN = null; res(); }, calm() ? 0 : 650); };
  const key = (e) => { if (e.key === "Escape") close(); };
  document.addEventListener("keydown", key);
  el.querySelector(".ni-skip").onclick = (e) => { e.stopPropagation(); close(); };
  OPEN = { done, close };
  const run = () => {
    if (closed) return;
    if (calm()) { el.classList.add("still"); setTimeout(close, 1400); return; }
    el.classList.add("go"); FX.introScore(mode);
    setTimeout(close, mode === "short" ? 2900 : 6600);
    el.onclick = () => close();
  };
  // أول مرة: يسأل عن الصوت (الدوسة نفسها تسمح للمتصفح يشغّل الصوت)
  if (mode === "full" && !FX.asked()) {
    const q = document.createElement("div"); q.className = "ni-ask";
    q.innerHTML = `<p>NORVIXO فيه موسيقى ومؤثرات بالمقدمة وبالأرشيف بس، والدراسة تبقى صامتة.</p><div><button type="button" data-a="1">▶ ادخل بالصوت</button><button type="button" data-a="0">بصمت</button></div>`;
    el.querySelector(".ni-c").after(q); el.classList.add("asking");
    q.onclick = (e) => { const b = e.target.closest("[data-a]"); if (!b) return; e.stopPropagation(); FX.set(b.dataset.a === "1"); q.remove(); el.classList.remove("asking"); run(); };
  } else run();
  return done;
}

/* ---------- 🗄️ قاعة الأرشيف 3D ---------- */
export async function openArchive() {
  if (!on()) return;
  const m = await import("./nvxarch.js");
  return m.open({ staff: !!(CTX && CTX.staff), hx: !!(CTX && CTX.hx), moment: momentToday(), openMoment });
}
