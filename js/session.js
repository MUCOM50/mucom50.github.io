// 🔐 «ليش طلعت من حسابي؟» (طلب حسن 2026-12-09) — حماية الجلسة + كشف ضياعها
// 1) الجلسة نفسها صارت بـ localStorage أولاً (data.js) — ما ينمسح لما ذاكرة التلفون تضيق، بعكس IndexedDB.
// 2) علامة «هالجهاز چان داخل»: cookie + localStorage (data.js: sessMark). تنشال بس لما الطالب يطلع بنفسه.
//    إذا Firebase رجّع «ماكو مستخدم» والعلامة موجودة = الجلسة ضاعت بدون ما يطلع ← رسالة واضحة بصفحة الدخول،
//    وبعد ما يرجع يدخل نسجّل الحالة بـ diag (بدون أسماء) حتى نعرف السبب من الأرقام.
// 3) «تخزين دائم»: المتصفح ما يمسح بيانات المنصة («دفتري»، المحفوظ) لما الذاكرة تضيق. Chrome وSafari يقررون بدون ما يسألون.
import { sessMark } from "./data.js";
import { S } from "./state.js";

const LK = "mucom50.lost";
const hasCookie = () => { try { return /(?:^|;\s*)m50s=1/.test(document.cookie); } catch { return false; } };
const lsWas = () => { try { return +localStorage.getItem("mucom50.was") || 0; } catch { return 0; } };
const inApp = () => { try { return matchMedia("(display-mode: standalone)").matches || matchMedia("(display-mode: fullscreen)").matches || navigator.standalone === true || String(document.referrer).startsWith("android-app://"); } catch { return false; } };

// Firebase رجّع «ماكو مستخدم»: atBoot = أول حالة بهالفتحة (الجلسة ما انقرت من التخزين) · غيرها = Firebase طلّعه وهو فاتح (السيرفر رفض الجلسة)
export async function onSignedOut(atBoot) {
  const c = hasCookie(), w = lsWas();
  if (!c && !w) return null; // ما چان داخل، أو طلع بنفسه، أو كل بيانات المتصفح انمسحت (هنا ما نكدر نعرف)
  let p = -1;
  try { if (navigator.storage && navigator.storage.persisted) p = (await navigator.storage.persisted()) ? 1 : 0; } catch {}
  const x = { t: Date.now(), why: atBoot ? "boot" : "live", c: c ? 1 : 0, l: w ? 1 : 0, d: w ? Math.max(0, Math.round((Date.now() - w) / 864e5)) : -1, p, app: inApp() ? 1 : 0 };
  try { localStorage.setItem(LK, JSON.stringify(x)); } catch {}
  return x;
}

export function onSignedIn() {
  sessMark(true);
  keepStorage();
  let x = null;
  try { x = JSON.parse(localStorage.getItem(LK) || "null"); localStorage.removeItem(LK); } catch {}
  if (!x || Date.now() - x.t > 3 * 864e5) return;
  // نسجّل مرة وحدة بعد ما يتحمّل ملفه (diag يحتاجه)
  const msg = `lost:${x.why} cookie${x.c} ls${x.l} persisted${x.p} app${x.app} days${Math.min(x.d, 99)}`;
  let n = 0;
  const go = () => {
    if (S.profile) return import("./diag.js").then((m) => m.report("err", msg, "js/session.js")).catch(() => {}); // «err» لأن القواعد ترفض أي نوع ثاني
    if (++n < 20) setTimeout(go, 3000);
  };
  setTimeout(go, 3000);
}

// مرة باليوم بالكثير. فايرفوكس يسأل الطالب بنافذة — ما نزعجه
export function keepStorage() {
  try {
    if (!navigator.storage || !navigator.storage.persist || /Firefox\//.test(navigator.userAgent)) return;
    const k = "mucom50.persistAsk", last = +localStorage.getItem(k) || 0;
    if (Date.now() - last < 864e5) return;
    localStorage.setItem(k, String(Date.now()));
    navigator.storage.persisted().then((ok) => ok || navigator.storage.persist()).catch(() => {});
  } catch {}
}
