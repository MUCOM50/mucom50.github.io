// 🎅 Secret Santa — فعالية الأعياد (طلب حسن 2026-12-11):
//  التسجيل + قائمة أمنيات ← السحب بالسيرفر وحده (santa.yml، دائرة بكل مجموعة عملية) ← ظرف «منو طلعلك» + أسئلة جاهزة بدون اسم (بدون كتابة حرة) + «اشتريت الهدية»
//  ← يوم الكشف: «سانتا مالتك كان…» + جدار الذكريات (كلمة شكر + صورة)
//  القواعد v6.8: كل واحد يقرا سحبته بس، والكشف ينفتح وحده بوقته. القراءات قليلة: وثيقة الفعالية بكاش، والباقي بالمعرّف (ماكو قوائم).
import { S, isStaff, goneAt } from "./state.js";
import { needNet, isOff } from "./net.js";
import { NOW, INC, ts } from "./data.js";
import { $, $$, esc, toast, openSheet, pl, confirmClick } from "./ui.js";

const EV = "santa/main", GS = ["A1", "A2", "A3", "A4", "A5", "A6", "B1", "B2", "B3", "B4", "B5", "B6"];
const DEF = { title: "Secret Santa 🎅", budget: "5–7 آلاف", draw: "2026-12-15T14:00", reveal: "2026-12-21T12:00" };
// 🤫 السانتا (المجهول) يسأل من هالقائمة بس — بدون كتابة حرة (حسن 17:57: الكتابة الحرة من شخص مجهول ممكن تنستغل).
//   المستلم ما يشوف أي رسالة من السانتا إلا إذا نصها يطابق سؤال من القائمة حرفياً — حتى لو أحد تلاعب بالتطبيق.
//   ⚠️ القائمة تنضاف بس: لا تعدّل نص سؤال موجود (الأسئلة المرسلة قبل تختفي).
//   المستلم يجاوب بجملة قصيرة (هو مو مجهول — السانتا يعرف منو هو).
const QA = ["شنو لونك المفضل؟ 🎨", "قهوة لو شاي؟ ☕", "حلو لو مالح؟ 🍫", "شنو أكلتك المفضلة؟ 🍕", "شنو مشروبك المفضل؟ 🥤", "العطور: نعم لو لا؟ 🌸",
  "كتاب لو فلم؟ 📚", "شنو هوايتك؟ 🎯", "عندك شي تجمعه؟ 🧸", "شي مفيد للدراسة لو شي للترفيه؟ 📖", "قرطاسية لو إكسسوارات؟ ✏️",
  "شنو مادتك المفضلة هالسنة؟ 🩺", "شنو الشي اللي يفيدك بالكلية هالفترة؟ 🎒", "شي ما يعجبك أبداً؟ 🚫", "شنو آخر شي فرّحك؟ 😊",
  // أسئلة مفتوحة (حسن 18:04: «لو الهدية غير ذني الشغلات؟») — الجواب حر من المستلم نفسه
  "إذا الهدية على كيفك، شنو تكون؟ 🎁", "عندك تلميحة للهدية؟ 💡", "شنو الشي اللي ما يفارقك كل يوم؟ 📱", "شي نفسك تجربه؟ ✨", "هدية عملية لو هدية للذكرى؟ 🎀"];
// 🎁 «شرايك بـ…؟» — السانتا يسأل عن هدية معيّنة بدون كتابة
const QB = ["شرايك بالكتب؟ 📚", "شرايك بالشوكولاتة؟ 🍫", "شرايك بالحلويات؟ 🍬", "شرايك بالمكسرات؟ 🥜", "شرايك بالأكواب؟ ☕", "شرايك بالشموع المعطرة؟ 🕯️",
  "شرايك بمنتجات العناية؟ 🧴", "شرايك بالدفاتر؟ 📓", "شرايك بالأقلام الملونة؟ 🖍️", "شرايك بالستيكرات؟ ✨", "شرايك بأدوات طبية صغيرة؟ 🩺", "شرايك بالميداليات؟ 🔑",
  "شرايك بالإكسسوارات؟ 💍", "شرايك بالساعات؟ ⌚", "شرايك بالسماعات؟ 🎧", "شرايك بباور بانك؟ 🔋", "شرايك بالجواريب الشتوية؟ 🧦", "شرايك بالشالات؟ 🧣",
  "شرايك بالدمى الصغيرة؟ 🧸", "شرايك بالنباتات الصغيرة؟ 🪴", "شرايك بإطار صورة؟ 🖼️", "شرايك بالبازل؟ 🧩"];
const QS = [...QA, ...QB], QSET = new Set(QS), RMAX = 100;
const okM = (m) => !!m && (m.f === "s" ? QSET.has(m.t) : m.f === "r" && typeof m.t === "string" && !!m.t.trim());
const uid = () => (S.user && S.user.uid) || "";
const KEY = () => "mucom50.santa." + uid();
const C = () => { try { return JSON.parse(localStorage.getItem(KEY()) || "{}") || {}; } catch { return {}; } };
const put = (o) => { try { localStorage.setItem(KEY(), JSON.stringify({ ...C(), ...o })); } catch {} };
const ms = (v) => (v == null ? 0 : typeof v === "number" ? v : v.toMillis ? v.toMillis() : +new Date(v));
const myName = () => { const p = S.profile || {}; return String(p.officialName || "").trim() || String(p.name || "").trim(); };
const myG = () => String((S.profile || {}).subgroup || "");
const f2 = (n) => { const w = String(n || "").trim().split(/ +/); return w.length > 1 ? `${w[0]} ${w[1]}` : w[0] || ""; };
const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
function dayLbl(t, withTime = true) {
  const d = new Date(t), h = d.getHours(), hh = h % 12 || 12, mm = d.getMinutes();
  const part = h < 12 ? "الصبح" : h < 15 ? "الظهر" : h < 18 ? "العصر" : "بالليل";
  return `${DAYS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}${withTime ? ` الساعة ${hh}${mm ? ":" + String(mm).padStart(2, "0") : ""} ${part}` : ""}`;
}
function left(t) {
  const s = Math.max(0, t - Date.now()), d = Math.floor(s / 864e5), h = Math.floor((s % 864e5) / 36e5), m = Math.ceil((s % 36e5) / 6e4);
  if (d) return `${pl(d, "يوم")}${h ? ` و${pl(h, "ساعة")}` : ""}`;
  if (h) return `${pl(h, "ساعة")}${m && m < 60 ? ` و${pl(m, "دقيقة")}` : ""}`;
  return m > 1 ? pl(m, "دقيقة") : "أقل من دقيقة";
}

/* ---------- البيانات (بكاش حتى القراءات تبقى قليلة) ---------- */
export async function getEv(force = false) {
  const c = C(), now = Date.now(), e = c.ev;
  const ttl = e && e.on && !e.drawn && now >= e.drawAt ? 60e3 : 15 * 60e3;
  if (!force && c.evAt && now - c.evAt < ttl) return e || null;
  let d; try { d = await S.api.get(EV); } catch { return e || null; }
  const ev = mapEv(d); put({ ev, evAt: now }); return ev;
}
const mapEv = (d) => (d && d.on != null ? { on: !!d.on, title: d.title || DEF.title, budget: d.budget || DEF.budget, drawAt: ms(d.drawAt), revealAt: ms(d.revealAt), drawn: !!d.drawn, pc: d.pc || {}, skip: d.skip || {} } : null);
// 🔴 متابعة حيّة لوثيقة الفعالية (قراءة وحدة بفتح التطبيق + وحدة لكل تعديل): الكادر يغيّر الموعد أو الميزانية أو يوقّفها
//   ← البطاقة بالرئيسية ومربع الأعياد والصفحة المفتوحة يتحدّثون هسة، بدل ما تبقى نسخة قديمة على الشاشة (حسن 18:42: «يطلع يوم الثلاثاء»)
let LIVE = null;
function live() {
  if (LIVE || S.guest || !S.user || !S.api.watchDoc) return;
  LIVE = S.api.watchDoc(EV, (d) => {
    const ev = mapEv(d), before = JSON.stringify(C().ev || null);
    put({ ev, evAt: Date.now() });
    if (JSON.stringify(ev) === before) return;
    sync();
    if (alive() && !shut() && !unsub) draw(ev);   // صفحة Santa مفتوحة (مو بالمحادثة)
  }, () => {});
}
// الرئيسية (شارة كارت الأعياد أو بطاقة Santa — app.js يرسمها ويحترم مفتاح المتحكم) + زر Santa بصفحة الأعياد
function sync() {
  dispatchEvent(new Event("season"));
  const xm = document.querySelector("#xm-page"); if (xm) { const tl = xm.querySelector("#xf-santa"); if (tl) tl.remove(); xmTile(xm); }
}
// 🎅 شنو يحتاج من الطالب هسة؟ (حسن 17/12: شارة «وقت يحتاج من الطالب شي») — من نسخة التلفون، صفر قراءات زايدة
function needOf(ev, ph, p, a) {
  if (ph === "open") return p ? null : { t: "سجّل" };
  if (!p) return null;
  if (ph === "drawn" && a) return !C().op ? { t: "ظرفك وصل" } : !a.got ? { t: "الهدية؟" } : null;
  if (ph === "reveal" && !C().rv && Date.now() < goneAt(ev.revealAt, ev.revealAt + 3 * 864e5)) return { t: "اكشف" };
  return null;
}
export function phase(ev, now = Date.now()) {
  if (!ev || !ev.on || !ev.drawAt) return "off";
  if (now < ev.drawAt) return "open";
  if (!ev.drawn) return "drawing";
  if (now < ev.revealAt) return "drawn";
  return now < ev.revealAt + 6 * 864e5 ? "reveal" : "over";
}
async function getMe(force = false) {
  const c = C(); if (!force && "p" in c) return c.p;
  let d; try { d = await S.api.get(`${EV}/p/${uid()}`); } catch { return c.p ?? null; }
  const p = d ? { n: d.n, g: d.g, like: d.like || "", dislike: d.dislike || "", hint: d.hint || "" } : null; put({ p }); return p;
}
async function getDoc(k, path, keep = true) {
  const c = C(); if (keep && c[k]) return c[k];
  let d; try { d = await S.api.get(path); } catch { return c[k] || null; }
  if (d) { const { id, ...v } = d; put({ [k]: v }); return v; }
  return null;
}
const getA = (force) => getDoc("a", `${EV}/a/${uid()}`, !force);
const getR = () => getDoc("r", `${EV}/r/${uid()}`);
const getX = () => getDoc("x", `${EV}/x/${uid()}`);
async function cnt(g) { if (!g) return null; try { return await S.api.get(`${EV}/k/${g}`); } catch { return null; } }

/* ---------- 🎨 رسومات صغيرة (أصلية) ---------- */
const HAT = `<svg viewBox="0 0 120 90" aria-hidden="true"><path d="M18 70C26 34 50 10 80 12c14 1 22 10 24 22-8-6-16-6-20 2-4 9 2 22 4 34z" fill="#D7263D"/><path d="M38 40c10-16 26-24 42-22" stroke="#fff" stroke-opacity=".25" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="104" cy="36" r="11" fill="#fff"/><rect x="8" y="62" width="88" height="20" rx="10" fill="#fff"/><rect x="8" y="62" width="88" height="7" rx="3.5" fill="#E9E4DA"/></svg>`;
const GIFT = (c = "#D7263D", r = "#F4C95D") => `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="26" width="48" height="32" rx="5" fill="${c}"/><rect x="4" y="18" width="56" height="12" rx="4" fill="${c}" opacity=".85"/><rect x="28" y="18" width="8" height="40" fill="${r}"/><path d="M32 18c-6-10-18-10-16-2 1 4 9 4 16 2zm0 0c6-10 18-10 16-2-1 4-9 4-16 2z" fill="${r}"/></svg>`;

/* ---------- 🎉 كونفيتي ---------- */
function burst(host) {
  if (!host || reduce()) return;
  const cv = document.createElement("canvas"); cv.className = "sn-conf"; host.appendChild(cv);
  const g = cv.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth || host.clientWidth, H = cv.clientHeight || host.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const COL = ["#F4C95D", "#D7263D", "#FFFFFF", "#2F9E6E", "#F28C8C", "#FFE29A"];
  const P = Array.from({ length: 110 }, () => ({ x: W / 2, y: H * 0.42, vx: (Math.random() - 0.5) * 10, vy: -4 - Math.random() * 8, r: 3 + Math.random() * 4, c: COL[(Math.random() * COL.length) | 0], a: Math.random() * 6, s: Math.random() < 0.5 }));
  const t0 = performance.now();
  const tick = (t) => {
    const e = (t - t0) / 1000; g.clearRect(0, 0, W, H);
    if (e > 2.8 || !cv.isConnected) return cv.remove();
    for (const p of P) { p.vy += 0.22; p.x += p.vx; p.y += p.vy; p.a += 0.16; g.globalAlpha = Math.max(0, 1 - e / 2.8); g.fillStyle = p.c; g.save(); g.translate(p.x, p.y); g.rotate(p.a); p.s ? g.fillRect(-p.r, -p.r / 2, p.r * 2, p.r) : (g.beginPath(), g.arc(0, 0, p.r / 1.4, 0, 7), g.fill()); g.restore(); }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ---------- الصفحة ---------- */
let B = null, tick = 0, unsub = null, fresh = false;
export async function openSanta() {
  if (needNet("Secret Santa")) return; // 📴
  if (S.guest || !S.user) return toast("سجّل دخول بحسابك حتى تشارك 🎅");
  fresh = true;
  B = openSheet(`<div class="sn-page" id="sn-page"><div class="sn-load">🎅</div></div>`, "full sn-sheet");
  const ev = await getEv(true);
  await draw(ev);
}
function stop() { clearInterval(tick); tick = 0; if (unsub) { try { unsub(); } catch {} unsub = null; } }
const alive = () => B && B.isConnected;
const shut = () => !alive() || !B.closest("#sheet-root.open"); // الورقة انسدّت؟ نوقف العداد والمحادثة الحية

async function draw(ev) {
  stop(); if (!alive()) return;
  const ph = phase(ev), page = $("#sn-page", B), staff = isStaff();
  const p = ph === "off" ? null : await getMe(fresh); fresh = false;
  const head = `<header class="sn-h"><div class="sn-hat">${HAT}</div><small dir="ltr">MUCOM 50 · SECRET SANTA</small><h2>Secret Santa</h2>
    <p>هدية صغيرة لشخص من مجموعتك… بدون ما يعرف منو 🤫</p>
    ${ev && ev.on ? `<div class="sn-pills"><span>💰 ${esc(ev.budget)} دينار</span><span>🎉 الكشف ${esc(dayLbl(ev.revealAt, false))}</span></div>` : ""}</header>`;
  let body = "";
  if (ph === "off") body = `<div class="sn-card sn-c"><b>ماكو Secret Santa هسة</b><p>أول ما تنفتح يوصلك تبليغ 🎅</p></div>`;
  else if (ph === "over") body = `<div class="sn-card sn-c"><b>خلصت الفعالية 🎄</b><p>شكراً لكل اللي شاركوا 🤍</p></div>` + (await wallHtml(null));
  else if (ph === "open") body = await openView(ev, p);
  else if (ph === "drawing") body = `<div class="sn-card sn-c"><div class="sn-spin">🎲</div><b>${p ? "جاري السحب…" : "التسجيل سكّر"}</b><p>${p ? "الظرف مالتك يوصل قريباً — ارجع بعد شوية 🎁" : "هالمرة فاتتك — تكدر تتابع جدار الذكريات يوم الكشف 💌"}</p></div>`;
  else body = await drawnView(ev, p, ph);
  page.innerHTML = head + body + (staff ? await adminBox(ev) : "");
  bind(ev, p, ph);
  if (staff && ph === "drawing") kick();
  // عدّاد حي (كل 30 ثانية) — ويقلب المرحلة وحده
  tick = setInterval(() => {
    if (shut()) return stop();
    $$("[data-left]", page).forEach((el) => (el.textContent = left(+el.dataset.left)));
    if (phase(ev) !== ph) getEv(true).then(draw);
  }, 30000);
}

async function openView(ev, p) {
  const k = await cnt(myG()), n = (k && k.n) || 0, g = myG();
  const top = `<div class="sn-card sn-cd"><small>⏳ السحب بعد</small><b data-left="${ev.drawAt}">${left(ev.drawAt)}</b><span>${esc(dayLbl(ev.drawAt))}</span>
    ${g ? `<em>👥 بمجموعتك ${esc(g)}: <strong>${pl(n, "مشارك")}</strong></em>` : ""}</div>`;
  if (!g) return top + `<div class="sn-card sn-c"><b>مجموعتك العملية مو محددة بحسابك</b><p>حدّثها من «حسابي» ← بياناتي، وبعدين سجّل 🎅</p></div>`;
  if (p) return top + `<div class="sn-card sn-in"><div class="sn-ok">✓</div><b>أنت مشارك 🎅</b><p>السحب يصير وحده ${esc(dayLbl(ev.drawAt))}، ويطلعلك ظرف بيه اسم الشخص.</p></div>
    <form class="sn-card sn-form" id="sn-wish"><h3>🎁 قائمة أمنياتك</h3><p class="sn-note">تطلع للي يسحبك حتى يعرف شنو يجيبلك</p>${wishFields(p)}
      <button class="sn-btn" type="submit">حفظ التعديل</button></form>
    <button class="sn-link" id="sn-leave">انسحب من الفعالية</button>`;
  return top + `<div class="sn-card sn-how"><h3>شلون تمشي؟</h3><ol>
      <li><i>📝</i><span><b>سجّل</b> واكتب قائمة أمنياتك</span></li>
      <li><i>🎲</i><span><b>السحب</b> ${esc(dayLbl(ev.drawAt))} — يطلعلك شخص من مجموعتك</span></li>
      <li><i>🤫</i><span><b>اشتري هدية</b> (💰 ${esc(ev.budget)} دينار)، واسأله من أسئلة جاهزة بدون ما يعرف منو انت</span></li>
      <li><i>🎉</i><span><b>يوم الكشف</b> ${esc(dayLbl(ev.revealAt, false))} — تتبادلون الهدايا وينكشف كل سانتا</span></li></ol></div>
    <form class="sn-card sn-form" id="sn-join"><h3>🎁 قائمة أمنياتك</h3><p class="sn-note">اختيارية — بس تساعد السانتا مالتك يختار صح</p>${wishFields({})}
      <p class="sn-me">اسمك يطلع للي يسحبك: <b>${esc(myName())}</b> · ${esc(g)}</p>
      <button class="sn-btn big" type="submit">🎅 أشارك</button></form>`;
}
const wishFields = (p) => `<label><span>💚 أشياء أحبها</span><input name="like" maxlength="200" placeholder="قهوة، كتب، شوكولاتة…" value="${esc(p.like || "")}"></label>
  <label><span>🚫 أشياء ما أحبها</span><input name="dislike" maxlength="200" placeholder="عطور قوية، حلويات…" value="${esc(p.dislike || "")}"></label>
  <label><span>💡 تلميحة</span><input name="hint" maxlength="200" placeholder="لوني المفضل الأزرق 💙" value="${esc(p.hint || "")}"></label>`;

async function drawnView(ev, p, ph) {
  if (!p) return `<div class="sn-card sn-c"><b>ما شاركت هالمرة 🎄</b><p>${ph === "reveal" ? "شوف جدار الذكريات تحت 💌" : `الكشف ${esc(dayLbl(ev.revealAt))} — تابع جدار الذكريات وقتها 💌`}</p></div>` + (ph === "reveal" ? await wallHtml(null) : "");
  const a = await getA(), c = C();
  if (!a) return `<div class="sn-card sn-c"><b>ما طلعلك أحد 😕</b><p>${ev.skip && ev.skip[p.g] ? "مجموعتك ما بيها مشاركين كافيين للسحب (لازم 3 على الأقل)." : "إذا السحب صار هسة، ارجع بعد دقيقة."}</p></div>`;
  let h = "";
  if (ph === "reveal") h += await revealHtml();
  if (!c.op) h += `<div class="sn-card sn-envw"><button class="sn-env" id="sn-env" aria-label="افتح الظرف"><span class="sn-env-b"></span><span class="sn-letter"><b>🎅</b></span><span class="sn-env-f"></span><span class="sn-env-t"></span><span class="sn-seal">🎅</span></button>
      <b>ظرفك وصل! 🎁</b><p>اضغط وشوف منو طلعلك</p></div>`;
  else h += await giftHtml(a, ev, ph);
  const r = await getR();
  if (r && r.pair) h += `<button class="sn-card sn-thread" data-chat="r"><i>💌</i><span><b>سانتا مالتك</b><small>يسألك أسئلة جاهزة بدون اسمه — جاوبه من هنا</small></span><em class="sn-dot" id="sn-dot-r" hidden></em></button>`;
  if (ph !== "reveal") h += `<div class="sn-card sn-cd sm"><small>🎉 الكشف بعد</small><b data-left="${ev.revealAt}">${left(ev.revealAt)}</b><span>${esc(dayLbl(ev.revealAt))}</span></div>`;
  if (ph === "reveal") h += await wallHtml(p);
  return h;
}
async function giftHtml(a, ev, ph) {
  const w = await S.api.get(`${EV}/p/${a.to}`).catch(() => null), k = await cnt(a.mg), n = (ev.pc && ev.pc[a.mg]) || (k && k.n) || 0, got = (k && k.got) || 0;
  const li = (i, t, v) => (v ? `<li><i>${i}</i><span><small>${t}</small>${esc(v)}</span></li>` : "");
  return `<div class="sn-card sn-gift"><small>🎁 طلعلك</small><h3>${esc(a.n)}</h3><span class="sn-g">${esc(a.g)}</span>
      ${w && (w.like || w.dislike || w.hint) ? `<ul class="sn-wl">${li("💚", "يحب", w.like)}${li("🚫", "ما يحب", w.dislike)}${li("💡", "تلميحة", w.hint)}</ul>` : `<p class="sn-note">ما كتب قائمة أمنيات — اسأله سؤال من الأسئلة الجاهزة 👇</p>`}
      <div class="sn-acts"><button class="sn-btn" data-chat="s">🤫 اسأله سؤال (بدون اسمك)<em class="sn-dot" id="sn-dot-s" hidden></em></button>
      ${ph !== "reveal" ? `<button class="sn-tog ${a.got ? "on" : ""}" id="sn-got" aria-pressed="${!!a.got}">${a.got ? "✓ اشتريت الهدية" : "🎁 اشتريت الهدية؟"}</button>` : ""}</div>
      ${n ? `<div class="sn-prog"><span style="width:${Math.min(100, Math.round((got / n) * 100))}%"></span></div><small class="sn-pt">🎁 ${got}/${n} سانتا بمجموعتك جاهزين</small>` : ""}</div>`;
}
async function revealHtml() {
  const x = await getX(), c = C();
  if (!x) return `<div class="sn-card sn-c"><b>🎉 الكشف بدأ</b><p>إذا ما طلع، حدّث الصفحة بعد دقيقة.</p></div>`;
  if (!c.rv) return `<div class="sn-card sn-boxw"><button class="sn-box" id="sn-box" aria-label="اكشف سانتا مالتك"><span class="sn-lid"></span><span class="sn-body"></span><span class="sn-rib"></span></button><b>اضغط واكشف سانتا مالتك 🎅</b></div>`;
  return `<div class="sn-card sn-rev"><small>🎅 سانتا مالتك كان</small><h3>${esc(x.n)}</h3><span class="sn-g">${esc(x.g || "")}</span><p>لا تنسى تشكره بجدار الذكريات 💌</p></div>`;
}

/* ---------- 💌 جدار الذكريات ---------- */
async function wallHtml(p) {
  const list = await S.api.query(`${EV}/w`, { orderBy: [["at", "desc"]], limit: 30 }).catch(() => []), mine = list.find((x) => x.id === uid());
  const form = p ? `<form class="sn-card sn-form" id="sn-post"><h3>💌 ${mine ? "عدّل بوستك" : "اكتب كلمة شكر"}</h3>
      <textarea name="t" maxlength="280" rows="3" placeholder="شكراً سانتا! الهدية عجبتني كلش 🤍">${esc((mine && mine.t) || "")}</textarea>
      <label class="sn-file"><input type="file" accept="image/*" name="img" hidden><span>📸 ${mine && mine.img ? "بدّل الصورة" : "ضيف صورة (اختياري)"}</span></label>
      <button class="sn-btn" type="submit">انشر 💌</button></form>` : "";
  const items = list.map((w) => `<article class="sn-post" data-w="${esc(w.id)}"><header><b>${esc(f2(w.n))}</b><span>${esc(w.g || "")}</span>${isStaff() || w.id === uid() ? `<button class="sn-del" data-del="${esc(w.id)}" aria-label="حذف">✕</button>` : ""}</header>
      <p>${esc(w.t)}</p>${w.img ? `<div class="sn-pimg" data-img="${esc(w.img)}"><div class="skel"></div></div>` : ""}</article>`).join("");
  return `<section class="sn-wall"><h3 class="sn-wh">💌 جدار الذكريات <small>${list.length ? pl(list.length, "بوست") : ""}</small></h3>${form}${items || `<p class="sn-note c">أول بوست يكون منك؟ 🤍</p>`}</section>`;
}

/* ---------- 💬 الرسائل المجهولة ---------- */
async function openChat(role) {
  stop();
  const a = role === "s" ? await getA() : null, r = role === "r" ? await getR() : null, pid = (a && a.pair) || (r && r.pair);
  if (!pid) return toast("المحادثة بعدها ما جاهزة", "err");
  const page = $("#sn-page", B), title = role === "s" ? `🎁 ${esc(f2(a.n))}` : "🎅 سانتا مالتك";
  const sub = role === "s" ? "اختار سؤال — يوصله بدون اسمك 🤫" : "ما تعرف منو هو لحد يوم الكشف 🤫";
  page.innerHTML = `<div class="sn-chat"><header><button class="sn-back" id="sn-back">› رجوع</button><span><b>${title}</b><small>${sub}</small></span></header>
    <div class="sn-msgs" id="sn-msgs"><div class="sn-load sm">💬</div></div>
    ${role === "s" ? `<div class="sn-pick"><div class="sn-seg" role="tablist"><button type="button" data-seg="a" class="on">❓ أسئلة</button><button type="button" data-seg="b">🎁 شرايك بـ…؟</button></div><div class="sn-qs sn-qgrid" id="sn-qs"></div></div>`
      : `<form class="sn-send" id="sn-send"><input name="t" maxlength="${RMAX}" placeholder="جاوب سانتا مالتك…" autocomplete="off" disabled><button type="submit" aria-label="إرسال" disabled>➤</button></form>
         <p class="sn-note c sn-acc">ردّك يوصل لسانتا مالتك — وهو يعرف منو انت 🙂</p>`}</div>`;
  let RAW = [], seg = "a";   // RAW: المصفوفة مثل ما هي بالقاعدة (القواعد تقبل بس إضافة بآخرها)
  const box = $("#sn-msgs", page);
  const show = (doc) => {
    RAW = (doc && Array.isArray(doc.m) && doc.m) || [];
    const V = RAW.filter(okM), asked = V.filter((m) => m.f === "s");
    box.innerHTML = V.length ? V.map((m) => `<div class="sn-m ${m.f === role ? "me" : ""}"><span>${esc(String(m.t).slice(0, 300))}</span><small>${m.f === role ? "أنت" : role === "s" ? "الرد" : "🎅 سانتا"}</small></div>`).join("")
      : `<p class="sn-note c">${role === "s" ? "اختار سؤال من تحت — يوصله بدون اسمك 🤫" : "لما سانتا مالتك يسألك، السؤال يطلع هنا وتجاوبه 🎅"}</p>`;
    box.scrollTop = box.scrollHeight;
    if (role === "s") {
      const used = new Set(asked.map((m) => m.t)), left = (seg === "a" ? QA : QB).filter((q) => !used.has(q)), qs = $("#sn-qs", page);
      if (qs) qs.innerHTML = left.length ? left.map((q) => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join("") : `<p class="sn-note c">سألت كل هالأسئلة 🙂</p>`;
      $$("[data-q]", page).forEach((b) => (b.onclick = async () => { $$("[data-q]", page).forEach((x) => (x.disabled = true)); await send(b.dataset.q); $$("[data-q]", page).forEach((x) => (x.disabled = false)); }));
    } else {
      const f = $("#sn-send", page); if (f) { const on = asked.length > 0; f.t.disabled = !on; f.querySelector("button").disabled = !on; }
    }
    const st = C().seen || {}; put({ seen: { ...st, [role]: V.filter((m) => m.f !== role).length } });
  };
  unsub = S.api.watchDoc(`${EV}/c/${pid}`, show, () => toast("ما گدرت أفتح المحادثة", "err"));
  tick = setInterval(() => { if (shut()) stop(); }, 3000);
  $$("[data-seg]", page).forEach((b) => (b.onclick = () => { seg = b.dataset.seg; $$("[data-seg]", page).forEach((x) => x.classList.toggle("on", x === b)); show({ m: RAW }); }));
  const send = async (t) => {
    t = String(t || "").trim(); if (!t) return;
    if (role === "s" && !QSET.has(t)) return;              // السانتا: أسئلة القائمة بس
    if (role === "r") t = t.slice(0, RMAX);
    const msg = { f: role, t, at: Date.now() };
    const go = () => S.api.update(`${EV}/c/${pid}`, { m: [...RAW, msg], la: NOW });
    try { await go(); }
    catch { await new Promise((res) => setTimeout(res, 2300)); try { await go(); } catch { return toast("ما انرسلت — جرّب بعد ثواني", "err"); } }
  };
  const f = $("#sn-send", page);
  if (f) f.onsubmit = async (e) => { e.preventDefault(); const i = f.t, v = i.value; if (!v.trim()) return; i.value = ""; i.disabled = true; await send(v); i.disabled = false; i.focus(); };
  $("#sn-back", page).onclick = () => getEv().then(draw);
}

/* ---------- الربط ---------- */
function bind(ev, p, ph) {
  const page = $("#sn-page", B);
  const wish = (f) => ({ like: f.like.value.trim().slice(0, 200), dislike: f.dislike.value.trim().slice(0, 200), hint: f.hint.value.trim().slice(0, 200) });
  const jf = $("#sn-join", page);
  if (jf) jf.onsubmit = async (e) => {
    e.preventDefault(); const btn = jf.querySelector("[type=submit]"); btn.disabled = true;
    const g = myG(), d = { n: myName(), g, ...wish(jf), at: NOW };
    try {
      await S.api.batch([{ op: "set", path: `${EV}/p/${uid()}`, data: d }, { op: "update", path: `${EV}/k/${g}`, data: { n: INC(1) } }]);
      put({ p: { n: d.n, g, like: d.like, dislike: d.dislike, hint: d.hint } }); sync(); toast("🎅 صرت مشارك! السحب يطلعلك ظرف");
      burst(page); getEv().then(draw);
    } catch (err) { console.warn(err); btn.disabled = false; toast(Date.now() >= ev.drawAt ? "التسجيل سكّر 🎄" : "ما گدرت أسجلك — جرّب مرة ثانية", "err"); }
  };
  const wf = $("#sn-wish", page);
  if (wf) wf.onsubmit = async (e) => {
    e.preventDefault(); const v = wish(wf);
    try { await S.api.update(`${EV}/p/${uid()}`, { ...v, at: NOW }); put({ p: { ...p, ...v } }); toast("انحفظت قائمة أمنياتك ✓"); } catch { toast("ما انحفظت", "err"); }
  };
  confirmClick($("#sn-leave", page), async () => {
    try { await S.api.batch([{ op: "delete", path: `${EV}/p/${uid()}` }, { op: "update", path: `${EV}/k/${p.g}`, data: { n: INC(-1) } }]); put({ p: null }); sync(); toast("انسحبت من الفعالية"); getEv().then(draw); }
    catch { toast("ما گدرت — يمكن السحب صار", "err"); }
  }, "متأكد؟ اضغط مرة ثانية");
  const env = $("#sn-env", page);
  if (env) env.onclick = () => {
    env.classList.add("open"); env.disabled = true;
    setTimeout(async () => { put({ op: 1 }); sync(); burst(page); await draw(ev); }, reduce() ? 50 : 1200);
  };
  const box = $("#sn-box", page);
  if (box) box.onclick = () => {
    box.classList.add("open"); box.disabled = true;
    setTimeout(async () => { put({ rv: 1 }); sync(); burst(page); await draw(ev); }, reduce() ? 50 : 1100);
  };
  const got = $("#sn-got", page);
  if (got) got.onclick = async () => {
    const a = await getA(), v = !a.got; got.disabled = true;
    try { await S.api.batch([{ op: "update", path: `${EV}/a/${uid()}`, data: { got: v } }, { op: "update", path: `${EV}/k/${a.mg}`, data: { got: INC(v ? 1 : -1) } }]); put({ a: { ...a, got: v } }); sync(); if (v) { toast("🎁 عاشت إيدك! هديتك جاهزة"); burst(page); } draw(ev); }
    catch { got.disabled = false; toast("ما انحفظت — جرّب مرة ثانية", "err"); }
  };
  $$("[data-chat]", page).forEach((b) => (b.onclick = () => openChat(b.dataset.chat)));
  // رسائل جديدة؟ (قراءة وحدة لكل محادثة، بس لما الصفحة مفتوحة)
  if (ph === "drawn" || ph === "reveal") (async () => {
    const seen = C().seen || {}, a = C().a, r = C().r;
    for (const [role, pid] of [["s", a && a.pair], ["r", r && r.pair]]) {
      if (!pid) continue; const d = await S.api.get(`${EV}/c/${pid}`).catch(() => null), theirs = ((d && Array.isArray(d.m) && d.m) || []).filter((m) => okM(m) && m.f !== role).length;
      const dot = $(`#sn-dot-${role}`, page); if (dot && theirs > (seen[role] || 0)) { dot.hidden = false; dot.textContent = String(theirs - (seen[role] || 0)); }
    }
  })();
  // الجدار
  const pf = $("#sn-post", page);
  if (pf) pf.onsubmit = async (e) => {
    e.preventDefault(); const t = pf.t.value.trim().slice(0, 280); if (!t) return toast("اكتب كلمة 🤍");
    const btn = pf.querySelector("[type=submit]"); btn.disabled = true;
    try {
      let img = "";
      const file = pf.img.files && pf.img.files[0];
      if (file) {
        const IM = await import("./annimg.js"), d = await IM.compressImage(file); img = `ss_${uid().slice(0, 12)}_${Date.now().toString(36)}`;
        await IM.putImg(`nimg/${img}`, { d, uid: uid(), lec: "santa", at: NOW }); IM.setNoteImg(img, d);
      } else { const old = await S.api.get(`${EV}/w/${uid()}`).catch(() => null); img = (old && old.img) || ""; }
      const me = await getMe();
      await S.api.set(`${EV}/w/${uid()}`, { n: me.n, g: me.g, t, ...(img ? { img } : {}), at: NOW });
      toast("💌 انتشر بالجدار"); draw(ev);
    } catch (err) { console.warn(err); btn.disabled = false; import("./annimg.js").then((IM) => toast(IM.imgErrMsg(err) || "ما انتشر — جرّب مرة ثانية", "err")); }
  };
  const fl = pf && pf.querySelector(".sn-file input"); if (fl) fl.onchange = () => { const s = pf.querySelector(".sn-file span"); if (s && fl.files[0]) s.textContent = "📸 " + fl.files[0].name.slice(0, 24); };
  $$("[data-del]", page).forEach((b) => confirmClick(b, async () => { try { await S.api.del(`${EV}/w/${b.dataset.del}`); toast("انشال"); draw(ev); } catch { toast("ما انشال", "err"); } }, "شيل؟"));
  const imgs = $$("[data-img]", page);
  if (imgs.length) import("./annimg.js").then((IM) => imgs.forEach(async (el) => { const src = await IM.getNoteImg(el.dataset.img); el.innerHTML = src ? `<img src="${src}" alt="" loading="lazy">` : ""; }));
  // الكادر
  bindAdmin(ev);
}

/* ---------- ⚙️ الكادر: تشغيل الفعالية والأرقام ---------- */
const toLocal = (t) => { const d = new Date(t - new Date(t).getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };
async function adminBox(ev) {
  return `<section class="sn-card sn-adm" id="sn-adm"><h3>⚙️ إدارة الفعالية <small>للكادر بس</small></h3>
    <form id="sn-cfg" class="sn-form">
      <label><span>العنوان</span><input name="title" maxlength="60" value="${esc((ev && ev.title) || DEF.title)}"></label>
      <label><span>الميزانية (دينار)</span><input name="budget" maxlength="40" placeholder="مثلاً: لحد 20 ألف" value="${esc((ev && ev.budget) || DEF.budget)}"></label>
      <label><span>🎲 السحب (آخر التسجيل)</span><input name="draw" type="datetime-local" value="${ev ? toLocal(ev.drawAt) : DEF.draw}" ${ev && ev.drawn ? "disabled" : ""}></label>
      <label><span>🎉 الكشف وتبادل الهدايا</span><input name="reveal" type="datetime-local" value="${ev ? toLocal(ev.revealAt) : DEF.reveal}"></label>
      <div class="sn-acts"><button class="sn-btn" type="submit">${ev ? "حفظ" : "🚀 شغّل الفعالية"}</button>
      ${ev ? `<button class="sn-tog ${ev.on ? "on" : ""}" type="button" id="sn-onoff">${ev.on ? "⏸️ وقّفها" : "▶️ رجّعها"}</button><button class="sn-tog" type="button" id="sn-nums">📊 الأرقام</button>` : ""}</div>
    </form><div id="sn-stats"></div>
    <p class="sn-note">السحب يصير وحده من السيرفر بوقته (عادةً خلال ربع ساعة، وأحياناً لحد ساعة)، والتبليغات تطلع وحدها: التسجيل، السحب، يوم الكشف. محد — ولا الكادر — يشوف منو طلع لمنو.${ev && ev.drawn ? " ✓ السحب صار." : ""}</p></section>`;
}
async function kick() {
  try {
    if (S.api.demo) return;
    const cfg = (await S.api.get("config/private")) || {}, t = (cfg.ghDispatch || "").trim(); if (!t) return;
    await fetch("https://api.github.com/repos/MUCOM50/mucom50.github.io/actions/workflows/santa.yml/dispatches", { method: "POST", headers: { Authorization: `Bearer ${t}`, Accept: "application/vnd.github+json" }, body: JSON.stringify({ ref: "main" }) });
  } catch (e) { console.warn("santa kick", e); }
}
function bindAdmin(ev) {
  const page = $("#sn-page", B), f = $("#sn-cfg", page); if (!f) return;
  f.onsubmit = async (e) => {
    e.preventDefault();
    const drawAt = ev && ev.drawn ? ev.drawAt : new Date(f.draw.value).getTime(), revealAt = new Date(f.reveal.value).getTime();
    if (!drawAt || !revealAt || revealAt <= drawAt) return toast("وقت الكشف لازم يكون بعد السحب", "err");
    if (!ev && drawAt < Date.now()) return toast("وقت السحب لازم يكون بالمستقبل", "err");
    const data = { on: ev ? ev.on : true, title: f.title.value.trim().slice(0, 60) || DEF.title, budget: f.budget.value.trim().slice(0, 40) || DEF.budget, drawAt: ts(drawAt), revealAt: ts(revealAt), by: uid(), at: NOW };
    try {
      if (ev) await S.api.update(EV, data);
      else await S.api.batch([{ op: "set", path: EV, data }, ...GS.map((g) => ({ op: "set", path: `${EV}/k/${g}`, data: { n: 0, got: 0 } }))]);
      toast(ev ? "انحفظ ✓" : "🚀 الفعالية اشتغلت! التبليغ يطلع خلال دقايق"); kick();
      draw(await getEv(true));
    } catch (err) { console.warn(err); toast("ما انحفظ", "err"); }
  };
  const oo = $("#sn-onoff", page);
  if (oo) oo.onclick = async () => { try { await S.api.update(EV, { on: !ev.on, by: uid(), at: NOW }); toast(ev.on ? "⏸️ توقّفت" : "▶️ رجعت — التبليغ يطلع خلال دقايق"); kick(); draw(await getEv(true)); } catch { toast("ما انحفظ", "err"); } };
  const nb = $("#sn-nums", page);
  if (nb) nb.onclick = async () => {
    nb.disabled = true; const ks = await Promise.all(GS.map((g) => cnt(g))), el = $("#sn-stats", page);
    const tot = ks.reduce((s, k) => s + ((k && k.n) || 0), 0), tg = ks.reduce((s, k) => s + ((k && k.got) || 0), 0);
    el.innerHTML = `<div class="sn-stat"><b>${pl(tot, "مشارك")}</b>${ev.drawn ? ` · 🎁 ${tg} جاهزين` : ""}</div><div class="sn-grid">${GS.map((g, i) => `<span><b>${g}</b>${(ks[i] && ks[i].n) || 0}${ev.drawn ? `<small>🎁 ${(ks[i] && ks[i].got) || 0}</small>` : ""}</span>`).join("")}</div>`;
  };
}

/* ---------- 🏠 الرئيسية (تحت «مهم هسة»، حسن 17/12) + زر صفحة الأعياد ----------
   كارت الأعياد موجود ← شارة عليه بس وقت Santa يحتاج من الطالب شي (سجّل · ظرفك وصل · الهدية؟ · اكشف)، والباقي جوّا صفحة الأعياد.
   الكارت ماكو (مطفي بالمتحكم أو الطالب خفّاه) ← بطاقة Santa نفسها بمكانه (#season). */
export async function homeCard(view) {
  if (!view || S.guest || !S.user) return;
  live();
  const gone = () => { for (const s of ["#sn-card", "#xm-sn"]) { const o = $(s, view); if (o) o.remove(); } };
  const ev = await getEv(), ph = phase(ev); if (ph === "off" || ph === "over") return gone();
  const p = await getMe();
  const xm = $("#xm-card", view);
  if (xm) {
    const n = needOf(ev, ph, p, ph === "drawn" && p ? await getA() : null); gone(); if (!n || !xm.isConnected) return;
    let bx = $(".xm-bdgs", xm); if (!bx) { xm.insertAdjacentHTML("beforeend", `<div class="xm-bdgs"></div>`); bx = $(".xm-bdgs", xm); }
    bx.insertAdjacentHTML("afterbegin", `<button class="xm-bdg sn" id="xm-sn" type="button" aria-label="Secret Santa: ${esc(n.t)}">🎅 ${esc(n.t)}</button>`);
    $("#xm-sn", xm).onclick = () => openSanta(); return;
  }
  let ic = "🎅", t = "", s = "", cta = "افتح";
  if (ph === "open") { if (p) { ic = "✓"; t = "أنت مشارك بالـ Secret Santa"; s = `السحب بعد ${left(ev.drawAt)}`; } else { t = "Secret Santa — سجّل هسة!"; s = `التسجيل لحد ${dayLbl(ev.drawAt)} · هدية لشخص من مجموعتك 🤫`; cta = "سجّل"; } }
  else if (!p) { if (ph !== "reveal" || Date.now() > ev.revealAt + 3 * 864e5) return gone(); t = "💌 جدار ذكريات Secret Santa"; s = "شوف شنو كتبوا الدفعة"; }
  else if (ph === "drawing") { ic = "🎲"; t = "جاري السحب…"; s = "الظرف مالتك يوصل قريباً"; }
  else if (ph === "drawn") { const a = await getA(); if (!a) return gone(); if (!C().op) { ic = "🎁"; t = "ظرفك وصل!"; s = "افتحه وشوف منو طلعلك 🤫"; cta = "افتح"; } else { t = "مهمتك السرّية 🤫"; s = `${a.got ? "✓ الهدية جاهزة" : "اشتريت الهدية؟"} · الكشف بعد ${left(ev.revealAt)}`; } }
  else {
    if (Date.now() > goneAt(ev.revealAt, ev.revealAt + 3 * 864e5)) return gone();
    const today = new Date().toDateString() === new Date(ev.revealAt).toDateString();
    ic = "🎉"; t = C().rv ? "💌 جدار الذكريات" : today ? "اليوم الكشف! شوف سانتا مالتك" : "الكشف صار! شوف سانتا مالتك";
    s = C().rv ? "اكتب كلمة شكر لسانتا مالتك" : "اضغط واكشف منو كان سانتا مالتك 🎅"; cta = C().rv ? "افتح" : "اكشف";
  }
  const box = $("#season", view); if (!box) return;
  const old = $("#sn-card", view); if (old) old.remove();
  box.insertAdjacentHTML("beforeend", `<button class="sn-home" id="sn-card" type="button"><i>${ic}</i><span><b>${esc(t)}</b><small>${esc(s)}</small></span><em>${esc(cta)} ‹</em></button>`);
  $("#sn-card", view).onclick = () => openSanta();
}
export async function xmTile(card) {
  if (!card || S.guest || card.querySelector("#xf-santa")) return;
  live();
  const ev = await getEv(), ph = phase(ev), staff = isStaff();
  if ((ph === "off" && !staff) || ph === "over") return;
  const row = card.querySelector(".xf-row"); if (!row || card.querySelector("#xf-santa")) return;
  const p = C().p, n = ph === "off" ? null : needOf(ev, ph, p, C().a);
  const sub = ph === "off" ? (ev ? "⏸️ موقّفة · للكادر" : "⚙️ شغّل الفعالية (للكادر)")
    : ph === "open" ? (p ? "✓ مشارك · السحب " + dayLbl(ev.drawAt, false) : `سجّل لحد ${dayLbl(ev.drawAt, false)}`)
    : ph === "reveal" ? "🎉 الكشف + جدار الذكريات" : p ? "ظرفك + أسئلة بدون اسمك 🤫" : "التسجيل سكّر";
  // يحتاج منك شي ← أول زر بالصفحة ويا نفس كلمة الشارة
  row.insertAdjacentHTML(n ? "afterbegin" : "beforeend", `<button class="xf-b wide xf-ss${n ? " need" : ""}" id="xf-santa"><i>🎅</i><span><b>Secret Santa</b><small>${esc(sub)}</small></span>${n ? `<em class="xf-new">${esc(n.t)}</em>` : ""}</button>`);
  card.querySelector("#xf-santa").onclick = () => openSanta();
}

/* ---------- ⚙️ قسم بالإدارة (للكادر): حالة الفعالية + فتح الإدارة ---------- */
export async function secSanta(el) {
  if (!el) return;
  const ev = await getEv(true), ph = phase(ev);
  const st = { off: ev ? "⏸️ موقّفة" : "ما اشتغلت بعد", open: "📝 التسجيل مفتوح", drawing: "🎲 جاري السحب", drawn: "🎁 السحب صار", reveal: "🎉 الكشف", over: "🎄 خلصت" }[ph];
  el.innerHTML = `<div class="card sn-sec"><div class="sn-sec-h"><span>${HAT}</span><div><b>Secret Santa</b><small>${esc(st)}</small></div></div>
    ${ev ? `<ul class="sn-sec-l"><li>🎲 السحب: <b>${esc(dayLbl(ev.drawAt))}</b></li><li>🎉 الكشف: <b>${esc(dayLbl(ev.revealAt))}</b></li><li>💰 الميزانية: <b>${esc(ev.budget)} دينار</b></li></ul>` : `<p class="muted">كل مجموعة عملية دائرة لوحدها. السحب والتبليغات تصير وحدها من السيرفر، ومحد (ولا الكادر) يشوف منو طلع لمنو.</p>`}
    <button class="btn primary" id="sn-open-adm">${ev ? "⚙️ افتح الإدارة والأرقام" : "🚀 شغّل الفعالية"}</button></div>`;
  $("#sn-open-adm", el).onclick = async () => { await openSanta(); setTimeout(() => { const a = B && $("#sn-adm", B); if (a) a.scrollIntoView({ block: "start", behavior: reduce() ? "auto" : "smooth" }); }, 400); };
}
