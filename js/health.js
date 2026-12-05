// 🩺 لوحة «صحة المنصة» للكادر: هل كلشي شغال؟ شكد استهلكنا اليوم؟ شنو الأخطاء اللي صارت بتلفونات الطلبة؟
import { pressureKind } from "./data.js";
import { S } from "./state.js";
import { $, esc, ago, toast } from "./ui.js";

const RULES = `    // 🩺 صحة المنصة: أخطاء تلفونات الطلبة (بدون بيانات شخصية) + ملخص GitHub
    match /diag/{id} {
      allow create: if signedIn() && nd().uid == uid() && nd().at == request.time
        && nd().keys().hasOnly(['at','uid','kind','msg','src','tab','ver','ua'])
        && nd().kind in ['err','rej','quota'] && okStr(nd().msg, 1, 300) && okStr(nd().src, 0, 200)
        && okStr(nd().tab, 0, 20) && okStr(nd().ver, 0, 20) && okStr(nd().ua, 0, 90);
      allow read, delete: if isStaff();
    }
    match /config/health { allow read: if isStaff(); allow write: if false; }`;
const KIND = { err: "خطأ", rej: "خطأ", quota: "⚡ ضغط" };
const n = (x) => (x == null ? "—" : Number(x).toLocaleString("en"));
const bar = (v, max) => { const p = Math.min(100, Math.round(((v || 0) / max) * 100)); return `<div class="hl-bar ${p >= 90 ? "bad" : p >= 70 ? "warn" : ""}"><i style="width:${p}%"></i></div><small class="muted">${n(v)} من ${n(max)} · ${p}%</small>`; };

export async function secHealth(el) {
  el.innerHTML = `<div class="hl">
    <div class="hl-card"><h3>الحالة هسة</h3><div id="hl-live" class="hl-live"><div class="skel sm"></div></div></div>
    <div class="hl-card"><h3>📊 استهلاك Firestore اليوم</h3><div id="hl-use"><div class="skel sm"></div></div></div>
    <div class="hl-card"><h3>🐞 أخطاء بتلفونات الطلبة</h3><div id="hl-err"><div class="skel sm"></div></div></div>
  </div>`;
  let H = null, denied = false;
  try { H = await S.api.get("config/health"); } catch (e) { denied = /permission/.test(e.code || ""); }
  live($("#hl-live", el), H);
  if (H === null && !denied) { try { await S.api.query("diag", { limit: 1 }); } catch (e) { denied = /permission/.test(e.code || ""); } }
  if (denied) return needRules(el);
  use($("#hl-use", el), H || {});
  errs($("#hl-err", el));
}

const TGERR = (e) => /chat not found/i.test(e) ? "القناة ما انلگت: رقم القناة بالإعدادات غلط أو البوت مو أدمن بيها" : /bot was kicked|not enough rights|need administrator/i.test(e) ? "البوت مو أدمن بالقناة أو انشال منها" : /Unauthorized/i.test(e) ? "توكن البوت غلط أو انلغى" : e;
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
  const T = H && H.tg;
  if (T && T.last) rows.push([T.ok ? "✅" : "⚠️", "آخر نشر للتلگرام", `${ago(T.last)}${!T.ok && T.err ? " — " + esc(TGERR(T.err)) : " — وصل"}`]);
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
      وإذا الحصة خلصت فعلاً، المنصة تكشفها وحدها من تلفونات الطلبة ويوصلك تنبيه بالتلگرام.</p>`;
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
    <small class="muted">من 11:00 صباحاً ببغداد (بداية يوم Firestore) · آخر فحص ${H.at ? ago(H.at) : "—"} · إذا وصل 70% أو 90% يوصلك تنبيه بالتلگرام</small>`;
}

async function errs(box) {
  let L = [];
  try { L = await S.api.query("diag", { orderBy: [["at", "desc"]], limit: 60 }); } catch {}
  if (!L.length) { box.innerHTML = `<p class="muted small">ماكو أخطاء مسجّلة بآخر 7 أيام 👌</p>`; return; }
  const g = new Map();
  L.forEach((e) => { const k = e.kind + "|" + (e.msg || "").slice(0, 120); const x = g.get(k) || { ...e, n: 0, u: new Set(), last: 0 }; x.n++; x.u.add(e.uid); x.last = Math.max(x.last, e.at || 0); g.set(k, x); });
  box.innerHTML = `<div class="hl-errs">${[...g.values()].sort((a, b) => b.last - a.last).map((e) => `<div class="hl-e ${e.kind}">
      <div><span class="tag">${KIND[e.kind] || e.kind}</span> <b dir="auto">${esc(e.msg)}</b></div>
      <small class="muted">${e.n}× · ${e.u.size} طالب · ${ago(e.last)}${e.tab ? " · خانة " + esc(e.tab) : ""}${e.src ? ` · <span dir="ltr">${esc(e.src)}</span>` : ""}${e.ua ? ` · <span dir="ltr">${esc(e.ua)}</span>` : ""}${e.ver ? " · " + esc(e.ver) : ""}</small></div>`).join("")}</div>
    <p class="muted small mt">تنحذف وحدها بعد 7 أيام. ملخص كل ساعة يوصلك بالتلگرام إذا صار شي جديد.</p>`;
}

function needRules(el) {
  $("#hl-use", el).innerHTML = `<p class="muted small">يحتاج إضافة صغيرة لقواعد Firestore (تحت).</p>`;
  $("#hl-err", el).innerHTML = `<div class="note-card">
    <b>خطوة وحدة حتى يشتغل كشف الأخطاء التلقائي:</b>
    <ol class="small"><li>Firebase Console ← Firestore Database ← Rules</li>
    <li>الصق هالجزء <b>قبل آخر قوسين</b> <code>}</code> <code>}</code> (لا تمسح أي شي ثاني)</li><li>Publish</li></ol>
    <pre class="hl-pre" dir="ltr">${esc(RULES)}</pre><button class="btn sm" id="hl-cp">📋 انسخ</button>
</div>`;
  $("#hl-cp", el).onclick = () => navigator.clipboard.writeText(RULES).then(() => toast("انسخ ✓"), () => toast("ما گدرت أنسخ", "err"));
}
