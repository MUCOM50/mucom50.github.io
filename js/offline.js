// 📴 «الدراسة بدون نت»: شنو يشتغل بدون نت + «📥 جهّز» (مرة وحدة بالنت) — طلب حسن 12/12
//  • ملفات المنصة كلها تنحفظ وحدها (sw.js — SHELL)، فالمنصة تفتح بدون نت بعد أول فتحة
//  • «📥 جهّز» ينزّل: قوائم المحاضرات + بنك الأسئلة لمواد مرحلتك (النسخة الثابتة أول — بلا قراءات Firestore)،
//    صور العملي (data/ ← مخزن OFF بـ sw.js)، والأصوات الصافية HD اختياري (snd/ ← مخزن XCACHE)
//  • قائمة الملفات وأحجامها: __/offline.json (يتولّد وقت النشر — .github/scripts/offline_manifest.py)
import { getSubjects, getLecturesOf, currentStage, cachedLectures } from "./state.js";
import { openSheet, $, toast } from "./ui.js";
import { isOff, onNet } from "./net.js";
const KEY = "mucom50.off";
const OFF = "mucom50-off-v1", XCACHE = "mucom50-xo-v1";
const SND = ["snd/piano-v1.mp3", "snd/guitar-v1.mp3", "snd/strings-v1.mp3", "snd/lofi-clean-v1.mp3", "snd/brook-v1.mp3", "snd/birds-v1.mp3", "snd/night-v1.mp3", "snd/bowls-v1.mp3"];
const st = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { return {}; } };
const save = (x) => { try { localStorage.setItem(KEY, JSON.stringify({ ...st(), ...x })); } catch {} };
const MB = (b) => (b >= 1e6 ? `${(b / 1e6).toFixed(b >= 1e7 ? 0 : 1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);
const ago = (t) => { const d = Math.floor((Date.now() - t) / 864e5); return d <= 0 ? "اليوم" : d === 1 ? "البارحة" : `قبل ${d} أيام`; };
let MAN = null;
async function manifest() {
  if (MAN) return MAN;
  try { const r = await fetch("/__/offline.json", { cache: "no-cache" }); if (r.ok) MAN = await r.json(); } catch {}
  return MAN;
}
async function have(urls, cacheName) {
  try { const c = await caches.open(cacheName); let n = 0; for (const u of urls) if (await c.match(new URL(u, location.href).href, { ignoreSearch: true })) n++; return n; } catch { return 0; }
}
async function appSaved() {
  try { const k = (await caches.keys()).find((x) => /^mucom50-v\d+$/.test(x)); if (!k) return 0; return (await (await caches.open(k)).keys()).length; } catch { return 0; }
}
const mySubs = async () => (await getSubjects().catch(() => [])).filter((s) => +s.stage === currentStage());

// سطر قصير لـ«حسابي»
export async function summary() {
  const s = st();
  if (!s.at) return isOff() ? "📴 بدون نت — اللي فتحته قبل يشتغل" : "جهّز بنك الأسئلة والمحاضرات وصور العملي مرة وحدة";
  return `✅ جاهزة (${ago(s.at)}) · ${s.qs || 0} سؤال · ${s.lecs || 0} مادة${s.labs ? ` · ${s.labs} صورة عملي` : ""}`;
}

export async function panel() {
  const s = st(), off = isOff();
  const b = openSheet(`<div class="form offp">
    <h2>📴 الدراسة بدون نت</h2>
    <p class="muted small">${off ? "انت هسة بدون نت — وضع الدراسة شغّال. أول ما يرجع النت كلشي يتزامن وحده." : "المنصة تفتح بدون نت بعد أول فتحة. جهّز المحتوى مرة وحدة هسة، وبعدها تدرس بأي مكان بلا نت."}</p>
    <h3 class="offp-h">✅ يشتغل بدون نت</h3>
    <div class="offp-chips"><span>🌀 الزون ووضع الدراسة</span><span>📝 بنك الأسئلة وأخطائي</span><span>📚 المحاضرات (القوائم)</span><span>✍️ دفتري ومكتبتي</span><span>🗓️ دراستي والجدول والامتحانات</span><span>🔬 المختبرات والمجهر والعملي</span><span>⏱️ المؤقت</span><span>🎵 أصوات الدراسة</span><span>📣 التبليغات اللي وصلتك</span></div>
    <h3 class="offp-h">📥 جهّز مرة وحدة (بالنت)</h3>
    <div class="offp-list">
      <div class="offp-row" data-r="app"><i>📲</i><span><b>ملفات المنصة</b><small>…</small></span></div>
      <div class="offp-row" data-r="lecs"><i>🗂️</i><span><b>قوائم المحاضرات</b><small>…</small></span></div>
      <div class="offp-row" data-r="banks"><i>📝</i><span><b>بنك الأسئلة لمواد مرحلتك</b><small>…</small></span></div>
      <div class="offp-row" data-r="labs"><i>🔬</i><span><b>صور العملي وملفاته</b><small>…</small></span></div>
      <label class="offp-row" data-r="snd"><i>🎧</i><span><b>الأصوات الصافية HD</b><small>…</small></span><input type="checkbox" id="offp-snd"></label>
    </div>
    <div class="offp-prog" hidden><div class="offp-bar"><i></i></div><small id="offp-pt">…</small></div>
    <button class="btn primary block" id="offp-go" ${off ? "disabled" : ""}>📥 جهّز الدراسة بدون نت</button>
    <p class="muted tiny" id="offp-last">${s.at ? `آخر تجهيز: ${ago(s.at)}` : ""}</p>
    <h3 class="offp-h">📶 يحتاج نت</h3>
    <p class="muted small">المساعد الذكي · رفع الملازم و Drive · يوتيوب · الإدارة · Secret Santa · التبليغات الجديدة. الملازم: اللي بـ«مكتبتي» (دفتري) تفتح بدون نت.</p>
  </div>`);
  const row = (k, t, ok) => { const r = $(`[data-r="${k}"] small`, b); if (r) { r.textContent = t; r.className = ok ? "ok" : ""; } };
  let man = null, labBytes = 0, sndBytes = 0;
  const paint = async () => {
    const n = await appSaved(); row("app", n > 100 ? `✅ محفوظة (${n} ملف) — تتحدّث وحدها` : "⏳ تنحفظ وحدها أول ما تفتح المنصة بالنت", n > 100);
    const subs = await mySubs(), withLec = subs.filter((x) => cachedLectures(x.id)).length;
    row("lecs", subs.length ? `${withLec} من ${subs.length} مادة محفوظة` : "—", subs.length && withLec === subs.length);
    const qb = await import("./qbank.js"), nb = qb.cachedBanks();
    row("banks", nb ? `${nb} حزمة محفوظة${st().qs ? ` (${st().qs} سؤال)` : ""}` : "ما محفوظ بعد", nb && st().qs);
    man = await manifest();
    const labs = (man && man.groups && man.groups.labs) || null, snd = (man && man.groups && man.groups.sounds) || null;
    if (labs) { labBytes = labs.bytes; const h = await have(labs.files, OFF); row("labs", `${h} من ${labs.files.length} · ${MB(labs.bytes)}`, h === labs.files.length); }
    else row("labs", "تنحفظ وانت تفتحها", false);
    const sf = (snd && snd.files) || SND; sndBytes = (snd && snd.bytes) || 13e6;
    const hs = await have(sf, XCACHE); row("snd", `${hs} من ${sf.length} · ${MB(sndBytes)} — اختياري`, hs === sf.length);
    const cb = $("#offp-snd", b); if (cb && hs === sf.length) { cb.checked = true; cb.disabled = true; }
    const gb = $("#offp-go", b); if (gb && !isOff()) gb.textContent = `📥 جهّز الدراسة بدون نت (≈ ${MB(labBytes + ($("#offp-snd", b).checked && !$("#offp-snd", b).disabled ? sndBytes : 0) + 4e5)})`;
  };
  paint();
  $("#offp-snd", b).onchange = () => paint();
  const un = onNet((o) => { if (!b.isConnected) return un(); const gb = $("#offp-go", b); if (gb) gb.disabled = o; });
  $("#offp-go", b).onclick = async (e) => {
    const btn = e.currentTarget; if (isOff()) return toast("📶 التجهيز يحتاج نت");
    btn.disabled = true; const pr = $(".offp-prog", b); pr.hidden = false;
    const bar = $(".offp-bar i", b), pt = $("#offp-pt", b);
    const step = (t, f) => { pt.textContent = t; bar.style.width = `${Math.round(f * 100)}%`; };
    const res = { lecs: 0, banks: 0, qs: 0, labs: 0, snd: 0, fail: 0 };
    try {
      // 1) قوائم المحاضرات
      const subs = await mySubs();
      for (let i = 0; i < subs.length; i++) { step(`🗂️ المحاضرات: ${subs[i].name || ""}`, .05 + .15 * (i / Math.max(1, subs.length))); try { await getLecturesOf(subs[i].id); res.lecs++; } catch { res.fail++; } }
      // 2) بنك الأسئلة
      const qb = await import("./qbank.js");
      const q = await qb.prefetchAll(subs.map((x) => x.id), (k, n) => step(`📝 بنك الأسئلة: ${k} من ${n}`, .2 + .2 * (k / Math.max(1, n))));
      res.banks = q.banks; res.qs = q.qs; res.fail += q.fail;
      // 2أ) خانات الامتحان العملي + شرح «🧒» الجاهز للدفعة (يفتح بدون نت)
      try {
        step("🧒 الشرح الجاهز لخانات الامتحان", .4);
        const SP = await import("./spot.js"), A = await SP.activeSpots().catch(() => []);
        if (A.length) res.eli = await (await import("./eli.js")).prefetch(A.map((x) => x.id));
      } catch {}
      // 2أأ) 🔬 خانة امتحان الأمراض العملي (المحتوى كله بقراءة وحدة — بعدها كلها بالتلفون)
      try { const PX = await import("./pathx.js"), a = await PX.activeExam().catch(() => null); if (a) { step("🎓 خانة الامتحان", .4); await PX.load(a.px); res.eli = (res.eli || 0) + (await (await import("./eli.js")).prefetch(["px." + a.px])); await (await import("./trl.js")).prefetch([a.px]); await (await import("./zbda.js")).prefetch([a.px]); } } catch {}   // و🧒 الجاهز مالها (aiprep.py)
      // 2ب) «🔎 ليش؟» و🧒 الجاهز لأسئلة البنك (قراءة وحدة لكل حزمة، وبس اللي تغيّر من آخر مرة)
      try {
        const ids = q.ids || [];
        for (let i = 0; i < ids.length; i++) { step(`🔎 شرح أسئلة البنك: ${i + 1} من ${ids.length}`, .4); res.eli = (res.eli || 0) + (await (await import("./eli.js")).prefetch(["qb." + ids[i], "alt." + ids[i]])); }   // «ليش؟» + «🔁 السؤال الثاني»
      } catch {}
      // 3) صور العملي + 4) الأصوات (اختياري)
      const files = [], m = await manifest();
      ((m && m.groups && m.groups.labs && m.groups.labs.files) || []).forEach((u) => files.push([u, OFF, "labs"]));
      const cb = $("#offp-snd", b); if (cb && cb.checked && !cb.disabled) ((m && m.groups && m.groups.sounds && m.groups.sounds.files) || SND).forEach((u) => files.push([u, XCACHE, "snd"]));
      let done = 0;
      const one = async ([u, cn, g]) => {
        try {
          const c = await caches.open(cn), url = new URL(u, location.origin + "/").href;
          if (!(await c.match(url, { ignoreSearch: true }))) { const r = await fetch(url); if (!r.ok) throw 0; await c.put(url, r); }
          res[g]++;
        } catch { res.fail++; }
        done++; step(`${g === "snd" ? "🎧 الأصوات" : "🔬 صور العملي"}: ${done} من ${files.length}`, .4 + .58 * (done / Math.max(1, files.length)));
      };
      for (let i = 0; i < files.length; i += 4) await Promise.all(files.slice(i, i + 4).map(one));
      save({ at: Date.now(), lecs: res.lecs, qs: res.qs, banks: res.banks, labs: res.labs || st().labs || 0 });
      step(res.fail ? `✅ خلص — ${res.fail} شي ما نزل (جرّب مرة ثانية بنت أحسن)` : "✅ جاهز! تكدر تدرس بدون نت", 1);
      toast("📴 الدراسة بدون نت جاهزة ✓");
    } catch (err) { console.warn(err); step("⚠️ انگطع التجهيز — جرّب مرة ثانية", 1); }
    btn.disabled = false; const l = $("#offp-last", b); if (l) l.textContent = `آخر تجهيز: ${ago(Date.now())}`; paint();
  };
}
