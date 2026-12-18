// ⛶ «الشاشة الكاملة» (حسن 18/12: «لازم نضيف full screen mode» — الاثنين سوا، بكل الأماكن؛ م26 أصغر تجربة: أماكن القراءة
//    — خانة الامتحان، وضع الدراسة، «دفتري» — والمراجعة 23/1). دوسة وحدة:
//    ① شريط المتصفح يختفي (Fullscreen API بنفس الدوسة) — الآيباد والأندرويد والحاسبة. الآيفون: آبل ما تسمح بيها إلا للفيديو،
//       فهناك أشرطة المنصة بس، وسطر مرة وحدة يدله على «إضافة إلى الشاشة الرئيسية» (المنصة هناك بلا شريط Safari).
//    ② أشرطة المكان تختفي: `data-fs` على صاحب الشاشة (#pxapp · #study · .rdr) والـ CSS بـ styles.css.
//    ③ يبقى زر صغير بالزاوية #fs-pill: خروج (+ ✏️ الورقة أو ↶ تراجع حسب المكان) — الطالب ما يضيع أبداً.
//    يطلع وحده إذا انسد المكان، أو طلع الطالب من شاشة الجهاز الكاملة (سحبة الآيباد، Esc، رجوع الأندرويد). صفر قراءات، وبلا نت.
import { toast } from "./ui.js";

let CUR = null, PILL = null, OBS = null, REAL = false;
const DE = () => document.documentElement;
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;
const IC = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const ICON = IC('<path d="M4 9V4h5"/><path d="M20 9V4h-5"/><path d="M4 15v5h5"/><path d="M20 15v5h-5"/>');
const OUT = IC('<path d="M9 4v5H4"/><path d="M15 4v5h5"/><path d="M9 20v-5H4"/><path d="M15 20v-5h5"/>');
const PEN = IC('<path d="M4 20l4-1L19 8l-3-3L5 16l-1 4z"/><path d="M14 7l3 3"/>');
const UNDO = IC('<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>');

export const active = (el) => (el ? CUR === el : !!CUR);
export function toggle(owner, o = {}) { if (CUR === owner) off(); else on(owner, o); }

// o = { pen?: () => void (✏️ الورقة), undo?: () => void (↶), bottom?: true (الزر تحت — «دفتري» أدواته فوك) }
export function on(owner, o = {}) {
  if (!owner) return;
  const was = REAL && !!fsEl();   // من مكان لمكان: شاشة الجهاز الكاملة تبقى
  if (CUR) off(true);
  CUR = owner; owner.setAttribute("data-fs", ""); DE().classList.add("fs-on");
  const rq = DE().requestFullscreen || DE().webkitRequestFullscreen;
  if (was) REAL = true;
  else if (rq && !fsEl()) {   // لازم بنفس الدوسة
    try { const p = DE().requestFullscreen ? DE().requestFullscreen({ navigationUI: "hide" }) : DE().webkitRequestFullscreen(); REAL = true; if (p && p.catch) p.catch(() => { REAL = false; }); } catch { REAL = false; }
  } else if (!rq) tip();
  PILL = document.createElement("div"); PILL.id = "fs-pill"; if (o.bottom) PILL.className = "bottom";
  PILL.setAttribute("role", "toolbar"); PILL.setAttribute("aria-label", "الشاشة الكاملة");
  PILL.innerHTML = `${o.pen ? `<button type="button" data-f="pen" aria-label="ورقة الملاحظات">${PEN}</button>` : ""}${o.undo ? `<button type="button" data-f="undo" aria-label="تراجع">${UNDO}</button>` : ""}<button type="button" data-f="out" aria-label="اطلع من الشاشة الكاملة">${OUT}</button>`;
  PILL.addEventListener("click", (e) => { const b = e.target.closest("[data-f]"), f = b && b.dataset.f; if (f === "out") off(); else if (f === "pen" && o.pen) o.pen(); else if (f === "undo" && o.undo) o.undo(); });
  document.body.appendChild(PILL);
  OBS = new MutationObserver(() => { if (CUR && !CUR.isConnected) off(); });   // انسد المكان ← نطلع
  OBS.observe(document.body, { childList: true, subtree: owner.parentNode !== document.body });
}

export function off(keep = false) {
  if (OBS) { OBS.disconnect(); OBS = null; }
  if (PILL) { PILL.remove(); PILL = null; }
  if (CUR) CUR.removeAttribute("data-fs");
  CUR = null; DE().classList.remove("fs-on");
  if (keep) return;
  if (REAL && fsEl()) { const ex = document.exitFullscreen || document.webkitExitFullscreen; try { const p = ex && ex.call(document); if (p && p.catch) p.catch(() => {}); } catch {} }
  REAL = false;
}

const sync = () => { if (CUR && REAL && !fsEl()) { REAL = false; off(); } };
document.addEventListener("fullscreenchange", sync);
document.addEventListener("webkitfullscreenchange", sync);

function tip() {   // الآيفون بـ Safari (مو من الشاشة الرئيسية): سطر مرة وحدة
  const sa = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone;
  if (sa) return;
  try { if (localStorage.getItem("mucom50.fsTip")) return; localStorage.setItem("mucom50.fsTip", "1"); } catch {}
  toast("بالآيفون شريط Safari يختفي إذا ضفت المنصة للشاشة الرئيسية: زر المشاركة ← «إضافة إلى الشاشة الرئيسية»");
}
