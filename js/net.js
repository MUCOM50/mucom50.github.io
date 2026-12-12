// 📴 حالة النت + «وضع الدراسة بدون نت» (طلب حسن 12/12: «تشتغل بدون انترنت بس تقل الخصائص، عدا امور الدراسة»)
//  • isOff(): ماكو نت — أي قسم يسأل منه قبل ما ينطر السيرفر (بدل ما يعلگ 10 ثواني)
//  • شريط «📴 بدون نت · وضع الدراسة» فوق؛ ومن يرجع النت: «✅ رجع النت» والتقدّم يتزامن وحده (Firestore يرسل اللي انحفظ)
//  • needNet("المساعد الذكي"): للخصائص اللي تحتاج نت — رسالة واضحة بدل ما تعلگ أو تطلع خطأ
//  • المتاح بدون نت + تجهيز المحتوى: js/offline.js
const subs = new Set();
let off = typeof navigator !== "undefined" && navigator.onLine === false;
export const isOff = () => off;
export function onNet(f) { subs.add(f); return () => subs.delete(f); }
const say = (m, k) => import("./ui.js").then((u) => u.toast(m, k)).catch(() => {});
let lastNeed = 0;
export function needNet(what = "هذي") {
  if (!off) return false;
  if (Date.now() - lastNeed > 1500) { lastNeed = Date.now(); say(`📶 ${what} تحتاج نت — وانت بدون نت تكدر تدرس: الزون، بنك الأسئلة، المحاضرات، دفتري`, "err"); }
  return true;
}
// وعد يخلص بالقيمة الاحتياطية إذا ماكو نت أو تأخر أكثر من ms (نت ضعيف): للقراءات اللي عدنا إلها نسخة بالتلفون
export function orLocal(p, ms = 3500, fallback = null) {
  if (off) { Promise.resolve(p).catch(() => {}); return Promise.resolve(fallback); }
  let t; return Promise.race([Promise.resolve(p).catch(() => fallback), new Promise((r) => (t = setTimeout(() => r(fallback), ms)))]).finally(() => clearTimeout(t));
}
function set(v) {
  if (v === off) return;
  off = v; mark(); paint();
  subs.forEach((f) => { try { f(off); } catch {} });
  if (!off) say("✅ رجع النت — اللي سويته بدون نت يتزامن وحده");
}
// الشريط نفسه جزء من واجهة المنصة (.net-bar تحت الرأس بـ app.js) ويبين بس لما html.is-off — ما يغطي شي
const mark = () => { try { document.documentElement.classList.toggle("is-off", off); if (off) document.getElementById("press")?.remove(); } catch {} };
const paint = () => {};
export function initNet() {
  mark();
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("[data-off-what]")) import("./offline.js").then((m) => m.panel()).catch(() => {}); });
  addEventListener("online", () => set(false));
  addEventListener("offline", () => set(true));
}
