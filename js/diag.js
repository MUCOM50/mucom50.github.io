// 🩺 كشف المشاكل تلقائياً: أي خطأ يصير بتلفون طالب ينسجل (بدون أسماء أو بيانات شخصية)،
// وكل ساعة يوصل ملخص للممثل كإشعار على تلفونه (health.yml). حدود: 6 تقارير باليوم لكل جهاز، وكل خطأ مرة وحدة باليوم.
import { NOW } from "./data.js";
import { S } from "./state.js";

const K = "mucom50.diag";
const LOG = "mucom50.diaglog";
const Q = "mucom50.diagq";
let VER = "";
const st = () => { try { return JSON.parse(localStorage.getItem(K) || "{}"); } catch { return {}; } };
const save = (x) => { try { localStorage.setItem(K, JSON.stringify(x)); } catch {} };
const short = (s, n) => String(s || "").replace(/\s+/g, " ").trim().slice(0, n);
function ua() {
  const u = navigator.userAgent || "";
  const os = (u.match(/Android [\d.]+|iPhone OS [\d_]+|iPad; CPU OS [\d_]+|Windows NT [\d.]+|Mac OS X [\d_]+/) || [""])[0].replace(/_/g, ".");
  const br = (u.match(/SamsungBrowser\/\d+|EdgA?\/\d+|Firefox\/\d+|CriOS\/\d+|Chrome\/\d+|Version\/[\d.]+(?=.*Safari)/) || [""])[0];
  const pwa = matchMedia && matchMedia("(display-mode: standalone)").matches ? " · تطبيق" : "";
  return short(`${os} · ${br}${pwa}`, 90);
}
// سطر من الـ stack يخص ملفاتنا بس
function where(err, file, line, col) {
  const s = (err && err.stack) || "";
  const L = [...s.matchAll(/\/(js\/[\w-]+\.js|[\w-]+\.js):(\d+):(\d+)/g)], m = L.find((x) => x[1] !== "js/ui.js") || L[0]; // منو نادى أداة ui.js = مكان الخلل الحقيقي
  if (m) return `${m[1]}:${m[2]}`;
  return file ? `${String(file).split("/").slice(-2).join("/")}:${line || 0}` : "";
}
// سجل محلي (آخر 30) — ينفع إذا الطالب بلّغ عن مشكلة
export function localLog() { try { return JSON.parse(localStorage.getItem(LOG) || "[]"); } catch { return []; } }

export function report(kind, msg, src = "") {
  msg = short(msg, 300); src = short(src, 200);
  if (!msg) return;
  // أخطاء مو منّا: إضافات المتصفح، سكربتات خارجية، أخطاء عامة بلا تفاصيل
  // «Script error.» = خطأ من سكربت خارجي (مكتبات Google/Firebase) والمتصفح يخفي تفاصيله — ما نكدر نسوي بيه شي
  if (/^Script error\.?$/i.test(msg) || /ResizeObserver loop|extension:\/\/|chrome-extension|moz-extension|safari-extension|gstatic\.com\/recaptcha/.test(msg + " " + src)) return;
  if (kind !== "quota" && src && !/^(js\/|[\w-]+\.js|sw\.js|hx\/)/.test(src) && !/mucom50/.test(src)) return;
  try { const L = localLog(); L.unshift({ t: Date.now(), kind, msg, src, tab: S.tab || "" }); localStorage.setItem(LOG, JSON.stringify(L.slice(0, 30))); } catch {}
  const day = new Date().toDateString(), x = st();
  if (x.day !== day) { x.day = day; x.n = 0; x.sig = {}; x.off = 0; }
  if (kind !== "err" && kind !== "rej" && kind !== "quota") kind = "err"; // القواعد تقبل هذني بس (قبل: «session» ينرفض ويوقف التقارير يوم كامل)
  const sig = `${kind}|${msg.slice(0, 80)}|${src}`;
  if (x.off > Date.now() || x.sig[sig] || x.n >= 6) return save(x);
  // قبل ما يتحمّل ملفه (صفحة الدخول مثلاً): نخزنه وينرسل أول ما يدخل
  if (!S.api || S.api.demo || !S.user || S.guest || !S.profile) { if (!S.guest && !(S.api && S.api.demo)) later(msg, src); return save(x); }
  x.sig[sig] = 1; x.n++; save(x);
  S.api.add("diag", { at: NOW, uid: S.user.uid, kind, msg, src, tab: short(tabOf(), 20), ver: VER, ua: ua() })
    .catch((e) => { if (e && e.code === "permission-denied") { const y = st(); y.off = Date.now() + 3 * 36e5; save(y); } }); // رفض؟ نوقف 3 ساعات بس (قبل: يوم كامل)
}
let FLUSHING = false;
const tabOf = () => (FLUSHING ? "login" : S.tab || "");
function later(msg, src) {
  try { const q = JSON.parse(localStorage.getItem(Q) || "[]"); if (!q.some((e) => e.msg === msg)) q.push({ t: Date.now(), msg, src }); localStorage.setItem(Q, JSON.stringify(q.slice(-6))); } catch {}
}
// اللي انخزن قبل الدخول (data.js: diagNote) — ينرسل أول ما يتحمّل ملف الطالب
export function flush() {
  if (!S.api || S.api.demo || !S.user || S.guest || !S.profile) return;
  let q = []; try { q = JSON.parse(localStorage.getItem(Q) || "[]"); localStorage.removeItem(Q); } catch {}
  FLUSHING = true;
  try { q.filter((e) => Date.now() - (e.t || 0) < 7 * 864e5).forEach((e) => report("err", e.msg, e.src || "js/data.js")); } finally { FLUSHING = false; }
}

export function initDiag() {
  addEventListener("error", (e) => {
    if (e.target && e.target !== window && (e.target.src || e.target.href)) return; // صورة/ملف ما تحمّل
    report("err", e.message || (e.error && e.error.message), where(e.error, e.filename, e.lineno, e.colno));
  });
  addEventListener("unhandledrejection", (e) => {
    const r = e.reason; if (!r) return;
    const code = r.code || "";
    if (/permission-denied|unavailable|failed-precondition|cancelled|abort/i.test(code + " " + (r.name || ""))) return; // متوقعة ومعالجة بمكانها
    report("rej", r.message || String(r), where(r));
  });
  addEventListener("mucom:pressure", (e) => { if (e.detail && e.detail.kind === "quota") report("quota", "resource-exhausted", ""); });
  addEventListener("mucom:diagq", () => flush());
  let n = 0; const tick = () => { if (S.profile) return flush(); if (++n < 40) setTimeout(tick, 3000); }; setTimeout(tick, 2000); // أول ما يتحمّل ملفه
  try { caches.keys().then((ks) => { VER = (ks.find((k) => /^mucom50-v\d+$/.test(k)) || "").replace("mucom50-", ""); }).catch(() => {}); } catch {}
}
