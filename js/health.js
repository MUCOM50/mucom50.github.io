// 🩺 لوحة «صحة المنصة» للكادر: هل كلشي شغال؟ شكد استهلكنا اليوم؟ شنو الأخطاء اللي صارت بتلفونات الطلبة؟
import { pressureKind } from "./data.js";
import { S, isAdmin } from "./state.js";
import { $, esc, ago, toast } from "./ui.js";

const KIND = { err: "خطأ", rej: "خطأ", quota: "⚡ ضغط" };
const n = (x) => (x == null ? "—" : Number(x).toLocaleString("en"));
const bar = (v, max) => { const p = Math.min(100, Math.round(((v || 0) / max) * 100)); return `<div class="hl-bar ${p >= 90 ? "bad" : p >= 70 ? "warn" : ""}"><i style="width:${p}%"></i></div><small class="muted">${n(v)} من ${n(max)} · ${p}%</small>`; };

export async function secHealth(el) {
  el.innerHTML = `<div class="hl">
    <div class="hl-card"><h3>الحالة هسة</h3><div id="hl-live" class="hl-live"><div class="skel sm"></div></div></div>
    <div class="hl-card"><h3>🛡️ المراقبة الآلية (كل ساعة)</h3><div id="hl-chk"><div class="skel sm"></div></div></div>
    <div class="hl-card"><h3>🚨 وضع الطوارئ</h3><div id="hl-emg"></div></div>
    <div class="hl-card"><h3>📊 استهلاك Firestore اليوم</h3><div id="hl-use"><div class="skel sm"></div></div></div>
    <div class="hl-card"><h3>🐞 أخطاء بتلفونات الطلبة</h3><div id="hl-err"><div class="skel sm"></div></div></div>
  </div>`;
  let H = null, denied = false;
  try { H = await S.api.get("config/health"); } catch (e) { denied = /permission/.test(e.code || ""); }
  live($("#hl-live", el), H);
  if (H === null && !denied) { try { await S.api.query("diag", { limit: 1 }); } catch (e) { denied = /permission/.test(e.code || ""); } }
  if (denied) return needRules(el);
  use($("#hl-use", el), H || {});
  checksView($("#hl-chk", el), H || {});
  emergency($("#hl-emg", el));
  errs($("#hl-err", el));
}

function checksView(box, H) {
  const C = H.checks || [];
  if (!C.length) { box.innerHTML = `<p class="muted small">أول فحص يصير خلال ساعة.</p>`; return; }
  const A = H.alerts || {};
  box.innerHTML = C.map((c) => `<div class="hl-row"><span>${c.ok ? "✅" : "🔴"}</span><div><b>${esc(c.msg.split(":")[0])}</b><small>${esc(c.msg.split(":").slice(1).join(":") || (c.ok ? "شغّال" : ""))}${!c.ok && A[c.k] ? " · من " + ago(new Date(A[c.k].since).getTime()) : ""}</small></div></div>`).join("")
    + `<small class="muted">آخر فحص ${H.at ? ago(H.at) : "—"} · أي مشكلة أو رجوع للطبيعي يوصلك إشعار على تلفونك</small>`;
}

// 🚨 أزرار تطفّي الأشياء الثقيلة فوراً إذا صار ضغط (توصل لكل الأجهزة خلال دقايق)
const EMG = [["league", "🏆 الدوري + 🏝️ الجزيرة", "كتابات الدوري (كل ساعتين من كل طالب) وتحدي الجزيرة"],
             ["ai", "✨ المساعد الذكي", "يوقف طلبات الذكاء الاصطناعي للطلاب"],
             ["council", "🧑‍⚕️ مراجعة النماذج لبعضها", "يوقف النموذج الثاني اللي يراجع أجوبة المساعد ويصحّحها (المساعد يبقى يجاوب بنموذج واحد) — إذا حصة المزوّدين المجانية قربت تخلص"],
             ["gemma", "🧠 نموذج Gemma الإضافي", "يوقف Gemma (نموذج Google الثاني على نفس مفتاح Gemini، يجاوب لمن Gemini يخلص حده ويراجع الأجوبة) — المساعد يرجع يشتغل بـ Gemini والمزوّدين الإضافيين بس"],
             ["up", "📤 رفع الطلاب", "يوقف رفع الصور والملاحظات والأسئلة من الطلاب (الكادر وأصحاب الصلاحيات يرفعون عادي) — إذا أحد يخرّب أو المساحة قربت تخلص"],
             ["reg", "📝 التسجيل الجديد", "يوقف طلبات التسجيل الجديدة (الحسابات الموجودة ما تتأثر) — إذا صارت طلبات وهمية بالجملة"]];
function emergency(box) {
  const E = (S.pub && S.pub.emg) || {}, admin = isAdmin(), on = EMG.filter(([k]) => E[k]).length;
  box.innerHTML = `<p class="small ${on ? "warn" : "muted"}">${on ? `مفعّل: ${on} من ${EMG.length} مطفية هسة` : "كلشي شغّال طبيعي"}. استعمله بس إذا المنصة تحت ضغط أو الحصة قربت تخلص.</p>
    ${EMG.map(([k, t, d]) => `<label class="hl-row hl-sw"><span><input type="checkbox" data-emg="${k}" ${E[k] ? "checked" : ""} ${admin ? "" : "disabled"}></span><div><b>إطفاء ${t}</b><small>${d}</small></div></label>`).join("")}
    ${admin ? "" : `<small class="muted">بس الأدمن يكدر يغيّرها.</small>`}`;
  box.querySelectorAll("[data-emg]").forEach((cb) => (cb.onchange = async () => {
    const emg = { ...((S.pub && S.pub.emg) || {}), [cb.dataset.emg]: cb.checked }; // false صريح (الدمج ما يمسح المفاتيح)
    try { await S.api.set("config/public", { emg }, true); S.pub = { ...(S.pub || {}), emg }; toast(cb.checked ? "انطفى ✓ — يوصل لكل الأجهزة خلال دقايق" : "رجع يشتغل ✓"); emergency(box); }
    catch (e) { cb.checked = !cb.checked; toast("ما انحفظ: " + (e.code || e.message), "err"); }
  }));
}

async function live(box, H) {
  const rows = [];
  const t0 = performance.now();
  let fsOk = true; try { await S.api.get("config/public"); } catch { fsOk = false; }
  const ms = Math.round(performance.now() - t0);
  rows.push([fsOk ? "✅" : "⚠️", "قاعدة البيانات (Firestore)", fsOk ? `ترد خلال ${ms}ms` : "ما ترد هسة — الطلاب يشوفون المحفوظ بتلفوناتهم"]);
  const pk = pressureKind();
  if (pk) rows.push(["⚡", "وضع الضغط", pk === "quota" ? "حصة القراءة اليومية خلصت — تتجدد 11:00 صباحاً" : "اتصال ضعيف"]);
  try {
    const j = await (await fetch(`__/anns.json?v=${Date.now()}`, { cache: "no-store" })).json();
    const age = Date.now() - (j.at || 0), min = Math.round(age / 6e4);
    rows.push([age < 40 * 6e4 ? "✅" : "⚠️", "النسخة الثابتة للتبليغات", `آخر تحديث قبل ${min < 1 ? "أقل من دقيقة" : min + " دقيقة"} — ${j.list ? j.list.length : 0} تبليغ (بدون أي قراءة من Firestore)`]);
  } catch { rows.push(["⚠️", "النسخة الثابتة للتبليغات", "ما گدرت أقراها"]); }
  let ver = ""; try { ver = ((await caches.keys()).find((k) => /^mucom50-v\d+$/.test(k)) || "").replace("mucom50-", ""); } catch {}
  rows.push(["ℹ️", "نسخة التطبيق بهذا الجهاز", ver || "—"]);
  box.innerHTML = rows.map(([i, t, d]) => `<div class="hl-row"><span>${i}</span><div><b>${t}</b><small>${d}</small></div></div>`).join("");
}

function use(box, H) {
  const U = H.usage, L = H.limits || { read: 50000, write: 20000, delete: 20000 };
  if (!H.at) { box.innerHTML = `<p class="muted small">أول فحص يصير خلال ساعة (GitHub يشغّله وحده).</p>`; return; }
  if (!U && /billing/i.test(H.usageErr || "")) {
    box.innerHTML = `<p class="muted small">Google يطلب تفعيل الفوترة (Blaze) حتى يعطي هالأرقام آلياً — ما نحتاجه. الاستهلاك الحقيقي تشوفه من
      <a href="https://console.firebase.google.com/project/mucom50/firestore/usage" target="_blank" rel="noopener">Firebase ← Firestore ← Usage</a>.
      وإذا الحصة خلصت فعلاً، المنصة تكشفها وحدها من تلفونات الطلبة ويوصلك إشعار على تلفونك.</p>`;
    return;
  }
  if (!U) {
    box.innerHTML = `<p class="muted small">الأرقام الدقيقة تحتاج صلاحية قراءة الإحصائيات لحساب الخدمة.</p>
      <details class="hl-how"><summary>شلون أفعّلها؟ (دقيقة وحدة)</summary><ol>
      <li>افتح <a href="https://console.cloud.google.com/iam-admin/iam" target="_blank" rel="noopener">Google Cloud ← IAM</a> لنفس مشروع Firebase.</li>
      <li>لگي الحساب اللي ينتهي بـ <code>firebase-adminsdk</code> ← ✏️ ← Add another role ← <b>Monitoring Viewer</b> ← Save.</li>
      <li>خلال ساعة تبين الأرقام هنا، ويوصلك تنبيه إذا قربنا من الحد.</li></ol>
      ${H.usageErr ? `<small class="muted">${/403|PERMISSION/.test(H.usageErr) ? "⛔ الصلاحية بعدها ما انضافت — آخر محاولة " + (H.at ? ago(H.at) : "") : esc(H.usageErr.slice(0, 120))}</small>` : ""}</details>`;
    return;
  }
  box.innerHTML = `<div class="hl-use">
    <div><b>قراءة</b>${bar(U.read, L.read)}</div>
    <div><b>كتابة</b>${bar(U.write, L.write)}</div>
    <div><b>حذف</b>${bar(U.delete, L.delete)}</div></div>
    <small class="muted">من 11:00 صباحاً ببغداد (بداية يوم Firestore) · آخر فحص ${H.at ? ago(H.at) : "—"} · إذا وصل 70% أو 90% يوصلك إشعار على تلفونك</small>`;
}

// 🗣️ الخطأ بالعربي: شنو صار، شنو معناه، ومنو يصلّحه (تقرير 16/12) — نفس التصنيف بـ health.py
export function explain(e) {
  const m = String(e.msg || ""), src = String(e.src || ""), tab = e.tab && e.tab !== "login" ? ` (خانة ${e.tab})` : "";
  let r;
  if (e.kind === "quota") r = ["⚡ ضغط على السيرفر", "السيرفر ما رد أو الحصة اليومية خلصت. المنصة كمّلت تعرض المحفوظ بتلفونه.", "auto"];
  else if (/^lost:/.test(m) || /session\.js/.test(src)) {
    const f = (k) => (m.match(new RegExp(k + "(-?\\d+)")) || [])[1];
    const why = f("persisted") === "0" ? "المتصفح مسح بيانات المنصة (ذاكرة التلفون ضاقت، أو آيفون يمسح موقع ما انفتح أسبوع)" : /live/.test(m) ? "Google طلب تأكيد الحساب من جديد" : "بيانات الدخول انمسحت من المتصفح";
    r = ["🔐 طالب طلع من حسابه وحده ورجع دخل", `${why}${f("app") === "1" ? " · من التطبيق المثبّت" : ""}. حسابه رجع مثل ما هو، والمنصة هسة تطلب من المتصفح يحفظ بياناتها دائماً.`, "auto"];
  }
  else if (/^login:slow/.test(m)) r = [`🐢 تسجيل الدخول طوّل ${(m.match(/slow (\S+)s/) || [])[1] || ""} ثانية`, "النت ضعيف أو Google بطيء عنده. المنصة صارت تنفتح من المحفوظ بدون ما تنطر السيرفر.", "auto"];
  else if (/^login:redirect-lost inapp/.test(m)) r = ["🌐 حاول يدخل من داخل تلگرام/انستا", "Google يمنع الدخول بالمتصفح اللي داخل التطبيقات. هسة تطلعله رسالة «افتح بـ Chrome» بزر واحد.", "fixed"];
  else if (/^login:redirect-lost/.test(m)) r = ["↩️ رجع من Google بدون ما يكمل الدخول", "ضغط رجوع أو المتصفح منع حفظ الدخول. هسة تطلعله رسالة تشرحله شيسوي.", "auto"];
  else if (/^login:.*network/.test(m)) r = ["📶 الدخول فشل لأن النت انقطع", "النت عنده ضعيف وقت الدخول. يعيد المحاولة وينجح.", "auto"];
  else if (/^login:.*(web-storage|operation-not-supported)/.test(m)) r = ["🧱 المتصفح مانع الحفظ", "فاتح بوضع خاص (Incognito) أو مسكّر الحفظ بالإعدادات — لازم يفتح بالوضع العادي.", "auto"];
  else if (/^login:.*(unauthorized-domain|invalid-api-key|internal-error|configuration|app-not-authorized)/.test(m)) r = ["🚨 خلل بإعدادات الدخول", "هذا علينا مو على الطالب — گلّي حتى أصلّحه.", "bug"];
  else if (/^login:/.test(m)) r = ["🔑 تسجيل دخول ما كمل", "حاول يدخل وما ظبط. التفاصيل تحت.", "watch"];
  else if (/dynamically imported module|Importing a module script failed|ChunkLoad|Loading chunk/i.test(m)) r = [`📦 جزء من المنصة ما تحمّل${tab}`, "نت ضعيف أو نزل تحديث وهو فاتح. المنصة تعيد التحميل وحدها.", "auto"];
  else if (/QuotaExceeded|exceeded the quota|storage.*full/i.test(m)) r = ["💾 ذاكرة تلفونه ممتلية", "المتصفح رفض يحفظ نسخة. المنصة تشتغل بس أبطأ.", "auto"];
  else if (/Failed to fetch|NetworkError|Load failed|network/i.test(m)) r = [`📶 النت انقطع أثناء طلب${tab}`, "مو خلل بالمنصة — نت الطالب.", "auto"];
  else if (/permission|insufficient permissions/i.test(m)) r = [`🔒 السيرفر رفض عملية${tab}`, "يا إما الحساب مو مفعّل بعد، أو خلل بالصلاحيات — إذا تكرر عند أكثر من طالب گلّي.", "watch"];
  else if (/is not defined|is not a function|Cannot read|Cannot set|undefined|null|TypeError|ReferenceError|SyntaxError|RangeError/.test(m)) r = [`🐞 خلل برمجي${tab}`, "هذا علينا مو على الطالب — ينصلّح بالكود.", "bug"];
  else r = [`❔ خطأ${tab}`, "التفاصيل تحت.", "watch"];
  return { t: r[0], d: r[1], lvl: r[2] };
}
const LVL = { auto: "يتعالج وحده", fixed: "انعالج", watch: "نراقبه", bug: "يحتاج تصليح" };

async function errs(box) {
  let L = [];
  try { L = await S.api.query("diag", { orderBy: [["at", "desc"]], limit: 150 }); } catch {}
  if (!L.length) { box.innerHTML = `<p class="muted small">ماكو أخطاء مسجّلة بآخر 7 أيام 👌</p>`; return; }
  const g = new Map(), all = new Set();
  L.forEach((e) => {
    const x0 = explain(e); const k = x0.t + "|" + (x0.lvl === "bug" || x0.lvl === "watch" ? (e.msg || "").slice(0, 120) : "");
    const x = g.get(k) || { ...e, ...x0, n: 0, u: new Set(), last: 0, first: Infinity, raw: new Set() };
    x.n++; x.u.add(e.uid); all.add(e.uid); x.last = Math.max(x.last, e.at || 0); x.first = Math.min(x.first, e.at || Infinity); if (x.raw.size < 4) x.raw.add(`${e.msg}${e.src ? " @ " + e.src : ""}${e.ua ? " · " + e.ua : ""}${e.ver ? " · " + e.ver : ""}`);
    g.set(k, x);
  });
  const ord = { bug: 0, watch: 1, fixed: 2, auto: 3 };
  box.innerHTML = `<p class="small">آخر 7 أيام: <b>${all.size}</b> طالب صارتله مشكلة وحدة على الأقل.</p><div class="hl-errs">${[...g.values()].sort((a, b) => ord[a.lvl] - ord[b.lvl] || b.u.size - a.u.size).map((e) => `<div class="hl-e ${e.kind} lv-${e.lvl}">
      <div><span class="tag">${LVL[e.lvl]}</span> <b>${esc(e.t)}</b></div>
      <p class="small hl-d">${esc(e.d)}</p>
      <small class="muted">${e.u.size} طالب · ${e.n} مرة · من ${ago(e.first)} · آخر مرة ${ago(e.last)}</small>
      <details class="hl-raw"><summary class="muted small">التفاصيل التقنية</summary>${[...e.raw].map((r) => `<div dir="ltr">${esc(r)}</div>`).join("")}</details></div>`).join("")}</div>
    <p class="muted small mt">تنحذف وحدها بعد 7 أيام. «يحتاج تصليح» يوصلك عنه إشعار.</p>`;
}

function needRules(el) {
  $("#hl-use", el).innerHTML = `<p class="muted small">السيرفر ما سمح بقراءة الصحة لهالحساب.</p>`;
  $("#hl-err", el).innerHTML = `<p class="muted small">قواعد السيرفر ما تسمح لهالحساب يشوف الأخطاء — بلّغني وأصلّحها (ما تحتاج تلصق شي).</p>`;
}
