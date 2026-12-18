// 🎧 وضع الدراسة: شاشة تركيز كاملة لمادة الامتحان — طفيلي بكل شاشة، استذكار نشط، مؤقت بومودورو،
// ضوضاء هادئة، ملاحظاتك، أسئلة سريعة، ومساعد يشرح بالعراقي. كل التقدّم ينحفظ بتلفون الطالب.
import { S } from "./state.js";
import { $, $$, esc, toast, touchScroll } from "./ui.js";
import * as SND from "./soundscape.js";
import { hubKit as K, studyAuto } from "./examhub.js";
import * as ZC from "./zonecore.js";
import * as NP from "./notepad.js";   // ✏️ «ورقة الملاحظات» من «دفتري»
import { current as focusRun } from "./focus.js";
import * as FS from "./fullscreen.js";   // ⛶ «الشاشة الكاملة»
const imgSrc = (d) => { const s = String(d || ""); return /^data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(s) || /^(?:__|data)\/[\w./-]+\.(?:jpe?g|png|webp)$/.test(s) ? s : ""; }; // 🛡️ نسخة محلية (مو import) — حتى ui.js قديم بالكاش ما يوكّف التطبيق

const DAY = 864e5;
const pl = (n, w) => (window.pl ? window.pl(n, w) : `${n} ${w}`);
const LK = () => `mucom50.study.${K.HUB.id}.${S.user ? S.user.uid : "x"}`;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
function ld() { try { return { cur: "", rec: {}, notes: {}, flag: {}, secs: 0, days: {}, pom: 25, brk: 5, font: 1, theme: "dark", recall: false, sound: false, ...(JSON.parse(localStorage.getItem(LK()) || "{}")) }; } catch { return { rec: {}, notes: {}, flag: {}, days: {}, secs: 0, pom: 25, brk: 5, font: 1, theme: "dark" }; } }
function sv() { try { localStorage.setItem(LK(), JSON.stringify(D)); } catch {} }
let SMM = {}, SN = 0, D = null, R = null, V = "home", CUR = "", T = null, RUN = false, CYC = 0, BRK = 0, SESS = null, AIC = {}, WL = null, AUD = null;

const fmtT = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const fmtM = (s) => { const m = Math.round(s / 60); return m < 60 ? `${m} د` : `${Math.floor(m / 60)}س ${m % 60}د`; };
const acc = (i) => { const r = D.rec[i] || {}, v = Object.values(r); return v.length ? v.filter((x) => x === 1).length / v.length : null; };
const done = (i) => !!K.st().done[i];
const streak = () => { let n = 0; for (let k = 0; k < 60; k++) { const d = new Date(Date.now() - k * DAY), key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; if ((D.days[key] || 0) >= 600) n++; else if (k) break; } return n; };
const status = (i) => (done(i) ? (D.flag[i] ? "rv" : "ok") : D.flag[i] ? "rv" : acc(i) != null ? "go" : "new");

/* ---------- الفتح والإغلاق ---------- */
export async function openStudy(id = "") {
  if (R) return id && read(id);
  SMM = {}; D = ld(); CUR = id || D.cur || K.IDS.find((i) => !done(i)) || K.IDS[0];
  SESS = { t0: Date.now(), secs: 0, seen: new Set(), done: new Set(), rk: 0, rn: 0 };
  R = document.createElement("div"); R.id = "study"; R.className = `sm th-${D.theme}`; R.style.setProperty("--fs", D.font);
  R.innerHTML = `<header class="sm-top">
      <button class="sm-ib" id="sm-x" aria-label="خروج">✕</button>
      <button class="sm-tm" id="sm-tm" aria-label="المؤقت"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5" class="bg"/><circle cx="18" cy="18" r="15.5" class="fg" id="sm-ring"/></svg><b id="sm-tt">▶</b></button>
      <span class="sm-pg" id="sm-pg"></span>
      <button class="sm-ib" id="sm-snd" data-sndbtn aria-label="موسيقى وأصوات الدراسة">🎵</button>
      <button class="sm-ib" id="sm-np" aria-label="ورقة الملاحظات">✏️</button>
      <button class="sm-ib" id="sm-fs" aria-label="شاشة كاملة">${FS.ICON}</button>
      <button class="sm-ib" id="sm-set" aria-label="الإعدادات">⚙️</button></header>
    <main class="sm-stage" id="sm-st"></main>
    <nav class="sm-dock" id="sm-dk"></nav>`;
  document.body.appendChild(R); document.body.classList.add("study-on"); document.documentElement.classList.add("locked");
  try { history.pushState({ study: 1 }, ""); } catch {}
  $("#sm-x", R).onclick = () => close(true);
  $("#sm-tm", R).onclick = () => toggleRun();
  $("#sm-snd", R).onclick = () => SND.picker(R, { cur: SND.playing() || "", vol: D.vol ?? 0.6, onChange: (k, v) => { D.sound = k || false; D.vol = v; sv(); sndBtn(); } });
  $("#sm-set", R).onclick = settings;
  $("#sm-fs", R).onclick = () => FS.toggle(R, { pen: () => $("#sm-np", R).click() });
  $("#sm-np", R).onclick = () => NP.toggle({ id: "sm." + ((K.HUB && (K.HUB.id || K.HUB.title)) || "study"), title: (K.HUB && K.HUB.title) || "وضع الدراسة" });
  swipe($("#sm-st", R)); touchScroll($("#sm-st", R));
  addEventListener("keydown", keys);
  document.addEventListener("visibilitychange", vis);
  wake(true); if (D.sound) sound(true);
  T = setInterval(tick, 1000);
  requestAnimationFrame(() => R.classList.add("in"));
  if (id) read(id); else home();
}
function close(fromBtn) {
  if (!R) return;
  NP.hide();
  persist(); clearInterval(T); T = null; RUN = false; wake(false); sound(false);
  removeEventListener("keydown", keys); document.removeEventListener("visibilitychange", vis);
  const s = SESS; R.classList.remove("in"); const r = R; R = null; setTimeout(() => r.remove(), 220);
  document.body.classList.remove("study-on"); if (!document.body.classList.contains("locked")) document.documentElement.classList.remove("locked");
  import("./ambient.js").then((m) => m.resume()).catch(() => {}); // ترجع موسيقى المنصة
  if (fromBtn && history.state && history.state.study) { window.__navHandled = true; try { history.back(); } catch {} }
  if (s && s.secs >= 60) toast(`📊 درست ${fmtM(s.secs)}${s.done.size ? ` · خلصت ${pl(s.done.size, "طفيلي")}` : ""}${s.rn ? ` · تذكّرت ${Math.round((s.rk / s.rn) * 100)}%` : ""}`, "ok");
  K.refresh();
}
addEventListener("popstate", () => {
  if (!R || window.__navHandled) return;
  if (document.querySelector("#sheet-root.open") || document.querySelector(".img-zoom") || document.querySelector("#slab")) return;
  window.__navHandled = true; close(false);
});
const keys = (e) => { if (!R || document.querySelector("#sheet-root.open") || /input|textarea/i.test(e.target.tagName)) return;
  if (e.key === "ArrowLeft") nav(1); else if (e.key === "ArrowRight") nav(-1); else if (e.key === " ") { e.preventDefault(); toggleRun(); } };
const vis = () => { if (document.visibilityState === "visible") wake(true); persist(); };
async function wake(on) { try { if (on && "wakeLock" in navigator && !WL) { WL = await navigator.wakeLock.request("screen"); WL.addEventListener("release", () => (WL = null)); } else if (!on && WL) { WL.release(); WL = null; } } catch {} }

/* ---------- المؤقت (بومودورو) والوقت ---------- */
function tick() {
  if (!R) return;
  const active = document.visibilityState === "visible";
  if (BRK > 0) { BRK--; if (V === "break") { const e = $("#sm-bt", R); if (e) e.textContent = fmtT(BRK); } if (!BRK) { chime(2); breakEnd(); } return drawTimer(); }
  if (active && (RUN || !D.pom)) { SESS.secs++; D.secs++; D.days[today()] = (D.days[today()] || 0) + 1; if (!focusRun()) ZC.addTime(1, "parasitology"); if (RUN) CYC++; if (D.secs % 30 === 0) persist(); }
  if (RUN && D.pom && CYC >= D.pom * 60) { RUN = false; CYC = 0; chime(3); try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch {} brk(); }
  drawTimer();
}
function drawTimer() {
  if (!R) return;
  const ring = $("#sm-ring", R), t = $("#sm-tt", R), C = 97.4;
  if (BRK > 0) { t.textContent = fmtT(BRK); ring.style.strokeDashoffset = C * (BRK / (D.brk * 60)); R.classList.add("brk"); return; }
  R.classList.remove("brk");
  if (!D.pom) { t.textContent = fmtM(SESS.secs); ring.style.strokeDashoffset = 0; return; }
  const left = D.pom * 60 - CYC; t.textContent = RUN || CYC ? fmtT(left) : "▶"; ring.style.strokeDashoffset = C * (1 - CYC / (D.pom * 60));
  R.classList.toggle("run", RUN);
}
function toggleRun() { if (BRK > 0) return; if (!D.pom) return settings(); RUN = !RUN; if (RUN) chime(1); drawTimer(); toast(RUN ? `⏱️ ركّز ${D.pom} دقيقة — بالتوفيق` : "⏸️ وكّفت المؤقت"); }
function persist() { if (D) { D.cur = CUR; sv(); } }
function brk() {
  BRK = D.brk * 60; V = "break"; persist();
  const tips = ["اشرب مي 💧", "قوم تمشّى دقيقتين 🚶", "باوع لبعيد 20 ثانية حتى ترتاح عيونك 👀", "تنفّس بعمق: 4 شهيق · 4 حبس · 4 زفير 🌬️", "لا تفتح السوشيال — تخرّب التركيز 📵"];
  st(`<section class="sm-brk"><div class="sm-bi">☕</div><h2>وقت الاستراحة</h2><p class="sm-bt" id="sm-bt">${fmtT(BRK)}</p>
    <p class="sm-muted">خلصت ${D.pom} دقيقة تركيز 👏 · ${esc(tips[Math.floor(Math.random() * tips.length)])}</p>
    <div class="sm-kv"><div><b>${fmtM(SESS.secs)}</b><small>هالجلسة</small></div><div><b>${SESS.seen.size}</b><small>طفيلي شفته</small></div><div><b>${SESS.rn ? Math.round((SESS.rk / SESS.rn) * 100) + "%" : "—"}</b><small>تذكّرت</small></div></div>
    <button class="sm-btn" id="sm-skip">تخطّى الاستراحة وكمّل</button></section>`, "");
  $("#sm-skip", R).onclick = () => { BRK = 0; breakEnd(); };
}
function breakEnd() { V = "read"; read(CUR); toast("يلا نرجع 💪 — اضغط المؤقت حتى تبدي جولة جديدة"); }

/* ---------- الصوت: ضوضاء هادئة (بدون ملفات) + تنبيه ---------- */
function sound(on) {
  if (on) { if (D.sound === true) D.sound = "rain"; if (D.sound) SND.play(D.sound, D.vol ?? 0.6); } else SND.stop();
  sndBtn();
}
function sndBtn() { const b = R && $("#sm-snd", R); if (!b) return; const k = SND.playing(), it = SND.SOUNDS.find((x) => x.k === k); b.textContent = it ? it.i : "🎵"; b.classList.toggle("on", !!k); }
function chime(n = 1) {
  try { const ac = new (window.AudioContext || window.webkitAudioContext)(); [0, 1, 2].slice(0, n).forEach((k) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = [660, 880, 990][k]; o.connect(g).connect(ac.destination);
    const t = ac.currentTime + k * 0.22; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.start(t); o.stop(t + 0.55); }); setTimeout(() => ac.close(), 1500); } catch {}
}

/* ---------- الرسم ---------- */
// المكان يثبت لحد ما الشاشة تستقر: الصور تنحمّل كلها (حتى اللي فوگ المكان) ونرجّعه بعد كل صورة — إلا إذا الطالب لمس أو تبدّلت الشاشة
function hold(s, top) {
  const n = SN, t0 = performance.now(), U = ["touchstart", "wheel", "pointerdown"]; let user = false;
  s.querySelectorAll('img[loading="lazy"]').forEach((i) => (i.loading = "eager"));
  const mark = () => { user = true; }, off = () => { s.removeEventListener("load", fix, true); U.forEach((e) => s.removeEventListener(e, mark)); };
  const fix = () => { if (n !== SN || user || !R) return off(); s.scrollTop = top; if (performance.now() - t0 > 3000) off(); };
  s.addEventListener("load", fix, true); U.forEach((e) => s.addEventListener(e, mark, { passive: true }));
  requestAnimationFrame(fix); setTimeout(fix, 400); setTimeout(off, 3100);
}
// 🔙 مكان التمرير لكل شاشة (الطفيلي «r:<id>»، المسار «home»): الرجوع لنفس الشاشة (بعد الاستراحة، من المختبر، «🗺️ المسار»، أو تبديل بنفس الطفيلي) يرجّعك لنفس المكان
function st(html, dock, k = "", bk = false) {
  const s = $("#sm-st", R); if (s.dataset.k) SMM[s.dataset.k] = s.scrollTop;
  const top = bk && k ? SMM[k] || 0 : 0; SN++;
  s.innerHTML = html; s.dataset.k = k; s.scrollTop = top; if (top) hold(s, top); s.classList.remove("fx"); void s.offsetWidth; s.classList.add("fx");
  $("#sm-dk", R).innerHTML = dock; $("#sm-dk", R).hidden = !dock;
  const n = K.IDS.filter(done).length; $("#sm-pg", R).innerHTML = `<b>${n}</b>/${K.IDS.length}`;
}
function swipe(el) {
  let x0 = null, y0 = 0;
  el.addEventListener("touchstart", (e) => { if (V !== "read" || e.target.closest("textarea,.sm-strip")) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  el.addEventListener("touchend", (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) nav(dx < 0 ? 1 : -1); }, { passive: true });
}
const nav = (d) => { if (V !== "read") return; const k = K.IDS.indexOf(CUR) + d; if (k >= 0 && k < K.IDS.length) read(K.IDS[k]); else if (k >= K.IDS.length) finish(); };

/* ---------- الواجهة الرئيسية للجلسة ---------- */
async function home(bk = false) {
  V = "home";
  const x = await K.mySlot().catch(() => null), at = x ? K.atOf(x, x.s) : 0, dl0 = at ? Math.round((new Date(at).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / DAY) : null, dl = dl0 == null ? null : Math.max(0, dl0); // أيام تقويم (مو ساعات/24)
  const left = K.IDS.filter((i) => !done(i)), per = dl ? Math.ceil(left.length / Math.max(1, dl - 1)) : left.length;
  const weak = K.IDS.filter((i) => D.flag[i] || (acc(i) != null && acc(i) < 0.6));
  const p = K.pct(), td = D.days[today()] || 0, sk = streak(), nx = CUR || left[0] || K.IDS[0];
  st(`<section class="sm-home">
    <p class="sm-k">🎧 وضع الدراسة</p>
    <h1>${esc(K.HUB.title)}</h1>
    ${x ? `<p class="sm-when">📍 ${K.whenTxt(x)} ${dl0 != null ? `<span class="sm-chip ${dl0 >= 0 && dl0 <= 1 ? "hot" : ""}">${dl0 < 0 ? "خلص" : dl0 === 0 ? "اليوم" : dl0 === 1 ? "باچر" : `باقي ${pl(dl0, "يوم")}`}</span>` : ""}</p>` : ""}
    <div class="sm-ready"><div class="sm-big" style="--p:${p}"><span><b>${p}%</b><small>جاهزيتك</small></span></div>
      <div class="sm-kv col"><div><b>${fmtM(td)}</b><small>درست اليوم</small></div><div><b>${fmtM(D.secs)}</b><small>المجموع</small></div><div><b>${sk ? `🔥 ${sk}` : "—"}</b><small>أيام متتالية</small></div></div></div>
    ${left.length ? `<div class="sm-plan">🗓️ <b>خطتك:</b> باقيلك ${pl(left.length, "طفيلي")}${dl ? ` — يعني <b>${per} باليوم</b>${dl > 1 ? " وآخر يوم للمراجعة والتجريبي" : ""}` : ""}.</div>` : `<div class="sm-plan ok">🎉 خلصت كل الطفيليات — هسة وقت الامتحان التجريبي ومراجعة الأخطاء.</div>`}
    <button class="sm-cta" id="sm-go">▶ ${D.cur || SESS.seen.size ? "كمّل من" : "ابدأ بـ"} <span dir="ltr">${esc(K.P(nx).n)}</span></button>
    ${weak.length ? `<button class="sm-btn" id="sm-weak">⭐ راجع الأضعف أول (${weak.length})</button>` : ""}
    <div class="sm-pom"><span>⏱️ جلسة التركيز</span><div class="sm-seg">${[[25, "25 د"], [45, "45 د"], [60, "60 د"], [0, "بدون"]].map(([v, t]) => `<button data-pom="${v}" class="${D.pom === v ? "on" : ""}">${t}</button>`).join("")}</div></div>
    <h3 class="sm-h">🧪 مختبر الدراسة <small>جديد</small></h3>
    <div class="sm-lab4">${[["mic", "🔬", "المايكروسكوب الحي", "امتحان حقيقي: جرس، فوكس، عدسات، وعمق 3D"], ["cycle", "🧬", "ركّب دورة الحياة", "رتّب المراحل + infective/diagnostic"], ["twin", "👯", "التوأم المخادع", "سلايدين يتشابهون — ميّز"], ["plan", "⏳", "خطتي لحد الموعد", "جلسات على وقت امتحانك وضعفك"]].map(([k, i, t, d]) => `<button data-lab="${k}"><span>${i}</span><b>${t}</b><small>${d}</small></button>`).join("")}</div>
    <h3 class="sm-h">🗺️ المسار</h3>${path()}
    <h3 class="sm-h">🧰 الأدوات</h3>
    <div class="sm-tools">${[["mock", "🎯", "امتحان تجريبي"], ["cards", "🃏", "بطاقات"], ["quick", "⚡", "أسئلة سريعة"], ["pics", "🖼️", "صور السلايدات"], ["ask", "🤖", "اسأل المساعد"], ["info", "📋", "تفاصيل الامتحان"]].map(([k, i, t]) => `<button data-tool="${k}"><i>${i}</i><span>${t}</span></button>`).join("")}</div>
  </section>`, "", "home", bk === true);
  $("#sm-go", R).onclick = () => { if (!RUN && D.pom && !CYC) toggleRun(); read(nx); };
  const w = $("#sm-weak", R); if (w) w.onclick = () => read(weak[0]);
  $$("[data-pom]", R).forEach((b) => (b.onclick = () => { D.pom = +b.dataset.pom; CYC = 0; RUN = false; sv(); $$("[data-pom]", R).forEach((x) => x.classList.toggle("on", x === b)); drawTimer(); }));
  bindPath();
  $$("[data-lab]", R).forEach((b) => (b.onclick = () => import("./studylab.js").then((m) => m.openLab(b.dataset.lab, K, { sd: D, read: (i) => read(i), onExit: () => { if (R && V === "home") home(true); } }))));
  $$("[data-tool]", R).forEach((b) => (b.onclick = () => { const t = b.dataset.tool; ({ mock: () => K.open("train", "mock"), cards: () => K.open("train", "cards"), quick: () => K.open("train", "quick"), pics: () => K.open("pics"), ask: () => K.open("ask"), info: () => K.open("info") })[t](); }));
}
function path() {
  return K.HUB.labs.map((l) => `<div class="sm-lab"><p dir="ltr">Lab ${l.n} · ${esc(l.t)}</p><div class="sm-dots">${l.ids.map((i) => { const a = acc(i);
    return `<button class="sm-pt ${status(i)} ${i === CUR ? "cur" : ""}" data-rd="${i}" title="${esc(K.P(i).n)}"><i>${done(i) ? "✓" : D.flag[i] ? "⭐" : ""}</i><span dir="ltr">${esc(K.P(i).n.split(" ").map((w, k) => (k ? w : w[0] + ".")).join(" "))}</span>${a != null ? `<em>${Math.round(a * 100)}%</em>` : ""}</button>`; }).join("")}</div></div>`).join("");
}
const bindPath = () => $$("[data-rd]", R).forEach((b) => (b.onclick = () => read(b.dataset.rd)));

/* ---------- قراءة طفيلي ---------- */
function read(i) {
  if (!R) return; const bk = CUR === i && (V === "read" || V === "break"); V = "read"; CUR = i; SESS.seen.add(i); persist();
  const p = K.P(i), lab = K.labOf(i), k = K.IDS.indexOf(i), rc = D.recall, r = D.rec[i] || {};
  st(`<article class="sm-rd">
    <div class="sm-rh"><span class="sm-chip" dir="ltr">Lab ${lab.n} · ${esc(lab.t)}</span><span class="sm-muted">${k + 1} من ${K.IDS.length}</span></div>
    <h1 class="sm-name" dir="ltr">${K.sci(p.n)}</h1>
    <p class="sm-cls" dir="ltr">${esc(p.c)}</p>
    <div class="sm-tags">${done(i) ? `<span class="ok">✓ خلصته</span>` : ""}${D.flag[i] ? `<span class="rv">⭐ للمراجعة</span>` : ""}${acc(i) != null ? `<span>🧠 تذكّرت ${Math.round(acc(i) * 100)}%</span>` : ""}</div>
    <div class="sm-strip" id="sm-strip"><div class="sm-ph">🖼️ يحمّل صور السلايدات…</div></div>
    <div class="sm-mode"><button class="${rc ? "" : "on"}" data-rc="0">📖 قراءة</button><button class="${rc ? "on" : ""}" data-rc="1">🧠 استذكار</button></div>
    ${rc ? `<p class="sm-hint">غطّينا الأجوبة: حاول تتذكر كل فرع براسك، اضغط عليه حتى ينكشف، وبعدين قيّم نفسك بصراحة.</p>` : ""}
    <div class="sm-brs">${K.HUB.branches.map(([bk, bv], n) => `<section class="sm-br ${rc ? "hid" : ""} ${r[bk] === 1 ? "k1" : r[bk] === 0 ? "k0" : ""}" data-br="${bk}">
      <h4 dir="ltr"><i>${n + 1}</i>${esc(bv)}${r[bk] === 1 ? " ✓" : r[bk] === 0 ? " ✗" : ""}</h4>
      <div class="sm-bx" dir="ltr">${K.nl(p.f[bk])}</div>${rc ? `<div class="sm-cv">👆 اضغط حتى تكشف</div><div class="sm-self"><button data-sf="1">✓ تذكّرتها</button><button data-sf="0">✗ ما تذكّرتها</button></div>` : ""}</section>`).join("")}
      <section class="sm-br"><h4>🧫 سلايدات الملزمة</h4><ul class="sm-bx" dir="ltr">${p.sp.map((x) => `<li><b>${esc(x.gen ? x.n + " (" + p.n.split(" ")[0] + " spp.)" : x.n)}:</b> ${esc(x.d)}</li>`).join("")}</ul></section></div>
    <section class="sm-ai"><h3>🤖 المساعد</h3><div class="sm-aib">${[["exp", "اشرحلي بالعراقي"], ["mn", "🧠 حيلة حفظ"], ["id", "🔬 شلون أميّزه بالمحطة"], ["q", "❓ اسألني سؤال محطة"]].map(([kk, t]) => `<button data-ai="${kk}">${t}</button>`).join("")}</div><div id="sm-aio">${AIC[i] ? AIC[i] : ""}</div></section>
    <section class="sm-qz"><h3>⚡ اختبر نفسك</h3><div id="sm-qz"><button class="sm-btn" id="sm-qs">3 أسئلة سريعة على ${esc(p.n)}</button><button class="sm-btn" id="sm-q18">🗂️ الأسئلة الـ18 (مصحّحة)</button></div></section>
    <section class="sm-note"><h3>📝 ملاحظتي</h3><textarea id="sm-nt" rows="3" maxlength="2000" placeholder="اكتب اللي تريد تتذكره — حيلة، مقارنة، شي غلطت بيه…" dir="auto">${esc(D.notes[i] || "")}</textarea></section>
    <div class="sm-end"><button class="sm-btn ${D.flag[i] ? "on" : ""}" id="sm-fl">⭐ ${D.flag[i] ? "شيلها من المراجعة" : "خليها للمراجعة"}</button>
      <button class="sm-cta" id="sm-dn">${done(i) ? (k + 1 < K.IDS.length ? "التالي ‹" : "إنهاء الجلسة") : `✓ خلصته${k + 1 < K.IDS.length ? " — التالي ‹" : ""}`}</button></div>
  </article>`,
  `<button id="sm-pv" ${k ? "" : "disabled"}>›<small>السابق</small></button><button id="sm-hm">🗺️<small>المسار</small></button><button id="sm-rc" class="${rc ? "on" : ""}">🧠<small>استذكار</small></button><button id="sm-ask">🤖<small>اسأل</small></button><button id="sm-nx">‹<small>${k + 1 < K.IDS.length ? "التالي" : "إنهاء"}</small></button>`, "r:" + i, bk);
  strip(i);
  const setRc = (v) => { D.recall = v; sv(); read(i); };
  $$("[data-rc]", R).forEach((b) => (b.onclick = () => setRc(b.dataset.rc === "1")));
  $("#sm-rc", R).onclick = () => setRc(!D.recall);
  $$(".sm-br.hid", R).forEach((s) => s.addEventListener("click", (e) => { if (e.target.closest("[data-sf]")) return; s.classList.remove("hid"); s.classList.add("rev"); }));
  $$("[data-sf]", R).forEach((b) => (b.onclick = (e) => { e.stopPropagation(); const s = b.closest("[data-br]"), v = +b.dataset.sf; (D.rec[i] = D.rec[i] || {})[s.dataset.br] = v; SESS.rn++; if (v) SESS.rk++; sv();
    s.classList.remove("rev", "k0", "k1"); s.classList.add(v ? "k1" : "k0"); const nxt = s.nextElementSibling; if (nxt && nxt.classList.contains("hid")) nxt.scrollIntoView({ behavior: "smooth", block: "center" });
    if (K.HUB.branches.every(([bk]) => D.rec[i][bk] != null)) { const a = acc(i); toast(a >= 0.8 ? `🔥 تذكّرت ${Math.round(a * 100)}% — ممتاز` : `📚 تذكّرت ${Math.round(a * 100)}% — خليته للمراجعة`); if (a < 0.6) { D.flag[i] = true; sv(); } } }));
  $("#sm-nt", R).oninput = (e) => { D.notes[i] = e.target.value; clearTimeout(read.nt); read.nt = setTimeout(sv, 400); };
  $("#sm-fl", R).onclick = () => { D.flag[i] = !D.flag[i]; sv(); read(i); };
  $("#sm-dn", R).onclick = () => { if (!done(i)) { K.upd((s) => { s.done[i] = true; }); SESS.done.add(i); K.refresh(); if (K.IDS.every(done)) toast("🎉 خلصت كل الطفيليات! هسة وقت التجريبي"); } nav(1); };
  $("#sm-pv", R).onclick = () => nav(-1); $("#sm-nx", R).onclick = () => nav(1); $("#sm-hm", R).onclick = () => home(true);
  $("#sm-ask", R).onclick = () => $(".sm-ai", R).scrollIntoView({ behavior: "smooth", block: "start" });
  $$("[data-ai]", R).forEach((b) => (b.onclick = () => aiAsk(i, b.dataset.ai, b)));
  $("#sm-qs", R).onclick = () => miniQuiz(i);
  $("#sm-q18", R).onclick = () => K.q18For([i]);
}
async function strip(i, net = false) {
  const el = $("#sm-strip", R); if (!el) return;
  // 1) صور الملف الشامل: ملفات ثابتة (ما تصرف أي قراءة من السيرفر) — تطلع فوراً
  const M = await K.fileImgs().catch(() => ({}));
  const order = ["adult", "scolex", "mature", "gravid", "cyst", "sand", "cercaria", "egg", "life", "card"];
  const F = (M[i] || []).filter((x) => !x.crop).sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k)).map((x) => ({ ...x, cap: `${K.P(i).n} — ${K.kName(i, x.k)}` }));
  // 2) صور الطلاب من المختبر: من السيرفر بس إذا ضغط (أو إذا موجودة بالكاش)
  const A = await K.loadPics(false, !net).catch(() => []);
  if (!R || CUR !== i) return;
  const L = A ? A.filter((x) => x.para === i) : [];
  const fh = F.map((x, k) => `<button class="sm-th" data-fz="${k}"><img src="data/para2/img/${x.f}" alt="" loading="lazy"><span dir="ltr">${esc(K.kName(i, x.k))}</span></button>`).join("");
  const sh = L.slice(0, 12).map((x, k) => `<button class="sm-th" data-z="${k}"><img src="${imgSrc(x.t)}" alt=""><span dir="ltr">📸 ${esc(x.sp || "")}</span></button>`).join("");
  const more = !A ? `<button class="sm-th sm-more" id="sm-ld">📸<br>صور الطلاب<br>من المختبر</button>`
    : !L.length ? `<button class="sm-th sm-more" id="sm-up">📸<br>ارفع صورة<br>من المختبر</button>` : "";
  el.innerHTML = fh + sh + more || `<div class="sm-ph">ماكو صور لهذا الطفيلي بعد</div>`;
  $$("[data-fz]", el).forEach((b) => (b.onclick = () => K.zoomList(F, +b.dataset.fz)));
  $$("[data-z]", el).forEach((b) => (b.onclick = () => import("./slides.js").then((m) => m.zoomSlides(L, +b.dataset.z))));
  const ld = $("#sm-ld", el); if (ld) ld.onclick = () => { ld.textContent = "…"; strip(i, true); };
  const u = $("#sm-up", el); if (u) u.onclick = () => import("./slides.js").then((m) => m.openSmartSlides({ para: i, onDone: () => K.loadPics(true).then(() => strip(i)) }));
}

/* ---------- المساعد ---------- */
async function aiAsk(i, kind, btn) {
  const p = K.P(i), out = $("#sm-aio", R);
  const Q = { exp: `اشرحلي ${p.n} بطريقة تثبت بالراس (مختصر ومرتب): الـ life cycle خطوة بخطوة، الـ infective و diagnostic stages، الـ habitat، والمرض. بالعراقي.`,
    mn: `سويلي حيل حفظ (mnemonics) قصيرة وذكية بالعراقي حتى أتذكر أهم معلومات ${p.n} للامتحان: الـ infective stage، الـ diagnostic stage، الـ habitat، والميزة اللي تميّز سلايداته. لا تخترع معلومة مو بالمادة.`,
    id: `شلون أميّز سلايدات ${p.n} بمحطة الامتحان (Identify)؟ شنو الصفات اللي أباوع عليها، وشنو الطفيليات اللي تتشابه وياه وشلون أفرّقها. بنقاط قصيرة.`,
    q: `اسألني سؤال محطة واحد (مثل الامتحان: Q A Identify + Q B من الفروع) على ${p.n}، وحط الجواب النموذجي مخفي بآخر الرسالة بعد سطر «— الجواب —».` }[kind];
  $$("[data-ai]", R).forEach((b) => (b.disabled = true)); btn.classList.add("busy");
  out.innerHTML = `<div class="sm-aiout wait">🤖 يكتب…</div>`;
  try {
    const t = await K.ai([{ role: "user", parts: [{ text: Q }] }], K.SYS(), { max: 1200 });
    const md = (x) => esc(x).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/^\s*[-*•]\s+(.+)$/gm, "• $1").replace(/\n/g, "<br>");
    let html = md(t);
    if (kind === "q" && t.includes("— الجواب —")) { const [a, b] = t.split("— الجواب —"); html = `${md(a)}<details class="sm-ans"><summary>👁️ اكشف الجواب</summary>${md(b)}</details>`; }
    AIC[i] = `<div class="sm-aiout" dir="auto">${html}<p class="sm-muted">المساعد ممكن يغلط — المرجع الملزمة.</p></div>`;
    if (R && CUR === i) $("#sm-aio", R).innerHTML = AIC[i];
  } catch (e) { if (R && CUR === i) out.innerHTML = `<div class="sm-aiout err">${esc(K.aiErr(e))}</div>`; }
  if (R) { $$("[data-ai]", R).forEach((b) => (b.disabled = false)); btn.classList.remove("busy"); }
}

/* ---------- أسئلة سريعة داخل الصفحة ---------- */
function miniQuiz(i) {
  const Q = K.makeQuick([i], 3), el = $("#sm-qz", R); let k = 0, sc = 0;
  const draw = () => {
    if (!R || CUR !== i) return;
    if (k >= Q.length) {
      K.upd((s) => { s.quick.push({ t: Date.now(), sc, n: Q.length }); s.quick = s.quick.slice(-20); }); K.refresh();
      if (sc < Q.length - 1) { D.flag[i] = true; sv(); }
      el.innerHTML = `<div class="sm-qr ${sc === Q.length ? "ok" : sc ? "" : "no"}"><b dir="ltr">${sc}/${Q.length}</b><span>${sc === Q.length ? "🔥 كلها صح" : sc ? "👍 زين — راجع الغلط" : "📚 خليته للمراجعة ⭐"}</span><button class="sm-btn" id="sm-qa">عيد</button></div>`;
      $("#sm-qa", R).onclick = () => miniQuiz(i); return;
    }
    const q = Q[k];
    el.innerHTML = `<div class="sm-q"><p class="sm-muted">${k + 1}/${Q.length}</p><h4 dir="ltr">${esc(q.q)}</h4><div class="sm-opts">${q.o.map((o, n) => `<button data-o="${n}" dir="ltr">${q.sci ? K.sci(o) : esc(o)}</button>`).join("")}</div><div id="sm-qe"></div></div>`;
    $$("[data-o]", el).forEach((b) => (b.onclick = () => {
      const ok = q.o[+b.dataset.o] === q.a; if (ok) sc++;
      else K.upd((s) => { if (!s.wrong.some((w) => w.q === q.q)) s.wrong.push({ q: q.q, a: q.a, ex: q.ex || "" }); s.wrong = s.wrong.slice(-60); });
      $$("[data-o]", el).forEach((x) => { x.disabled = true; if (q.o[+x.dataset.o] === q.a) x.classList.add("ok"); else if (x === b) x.classList.add("no"); });
      $("#sm-qe", el).innerHTML = `${q.ex ? `<p class="sm-qx" dir="ltr">${esc(q.ex)}</p>` : ""}<button class="sm-btn" id="sm-qn">${k + 1 < Q.length ? "التالي" : "النتيجة"}</button>`;
      $("#sm-qn", el).onclick = () => { k++; draw(); };
    }));
  };
  draw(); el.scrollIntoView({ behavior: "smooth", block: "center" });
}

/* ---------- نهاية الجلسة ---------- */
function finish() {
  V = "end"; persist();
  const weak = K.IDS.filter((i) => D.flag[i]);
  st(`<section class="sm-brk"><div class="sm-bi">🏁</div><h2>خلصت المسار!</h2>
    <div class="sm-kv"><div><b>${fmtM(SESS.secs)}</b><small>هالجلسة</small></div><div><b>${K.IDS.filter(done).length}/${K.IDS.length}</b><small>طفيليات</small></div><div><b>${SESS.rn ? Math.round((SESS.rk / SESS.rn) * 100) + "%" : "—"}</b><small>تذكّرت</small></div></div>
    ${weak.length ? `<p class="sm-muted">⭐ للمراجعة: <span dir="ltr">${weak.map((i) => esc(K.P(i).n)).join(" · ")}</span></p><button class="sm-cta" id="sm-wc">🃏 بطاقات للطفيليات الضعيفة</button>` : ""}
    <button class="sm-cta" id="sm-mk">🎯 الامتحان التجريبي</button><button class="sm-btn" id="sm-bk">🗺️ رجوع للمسار</button></section>`, "");
  const wc = $("#sm-wc", R); if (wc) wc.onclick = () => K.cardsFor(weak);
  $("#sm-mk", R).onclick = () => K.open("train", "mock"); $("#sm-bk", R).onclick = () => home(true);
}

/* ---------- الإعدادات ---------- */
function settings() {
  const old = $(".sm-pop", R); if (old) return old.remove();
  const pop = document.createElement("div"); pop.className = "sm-pop";
  pop.innerHTML = `<h4>⚙️ وضع الدراسة</h4>
    <label>الخلفية</label><div class="sm-seg">${[["dark", "🌙 داكن"], ["sepia", "📜 ورقي"], ["light", "☀️ فاتح"]].map(([k, t]) => `<button data-th="${k}" class="${D.theme === k ? "on" : ""}">${t}</button>`).join("")}</div>
    <label>حجم الخط</label><div class="sm-seg">${[[0.9, "أصغر"], [1, "عادي"], [1.15, "أكبر"], [1.3, "كبير"]].map(([k, t]) => `<button data-fs="${k}" class="${D.font === k ? "on" : ""}">${t}</button>`).join("")}</div>
    <label>التركيز / الاستراحة</label><div class="sm-seg">${[[25, 5], [45, 10], [60, 10], [0, 0]].map(([a, b]) => `<button data-pb="${a},${b}" class="${D.pom === a ? "on" : ""}">${a ? `${a}/${b}` : "بدون"}</button>`).join("")}</div>
    <label class="sm-sw"><input type="checkbox" id="sm-auto" ${studyAuto() ? "checked" : ""}><span>يفتح تلقائياً من أدخل للمادة</span></label>
    <button class="sm-btn" id="sm-classic">الواجهة العادية للخانة</button>`;
  R.appendChild(pop);
  $$("[data-th]", pop).forEach((b) => (b.onclick = () => { D.theme = b.dataset.th; sv(); R.className = `sm in th-${D.theme}`; $$("[data-th]", pop).forEach((x) => x.classList.toggle("on", x === b)); }));
  $$("[data-fs]", pop).forEach((b) => (b.onclick = () => { D.font = +b.dataset.fs; sv(); R.style.setProperty("--fs", D.font); $$("[data-fs]", pop).forEach((x) => x.classList.toggle("on", x === b)); }));
  $$("[data-pb]", pop).forEach((b) => (b.onclick = () => { const [a, c] = b.dataset.pb.split(",").map(Number); D.pom = a; D.brk = c || 5; CYC = 0; RUN = false; sv(); drawTimer(); $$("[data-pb]", pop).forEach((x) => x.classList.toggle("on", x === b)); }));
  $("#sm-auto", pop).onchange = (e) => { try { localStorage.setItem("mucom50.study.auto", e.target.checked ? "1" : "0"); } catch {} };
  $("#sm-classic", pop).onclick = () => { pop.remove(); K.open("mat"); };
  setTimeout(() => { const off = (e) => { if (!pop.contains(e.target) && e.target.id !== "sm-set") { pop.remove(); document.removeEventListener("pointerdown", off); } }; document.addEventListener("pointerdown", off); }, 0);
}
