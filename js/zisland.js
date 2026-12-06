// 🏝️ جزيرة الكنز — 500 مرحلة يلعبها كل الطلاب سوه (موسم لكل سنة دراسية)
//  • التلفون ما يقرر التقدّم: السفينة يحرّكها السيرفر بس (.github/scripts/isle.py) والقواعد تمنع أي تلفون يكتب مرحلته
//  • تحدي اليوم: كل طالب ياخذ 10 أسئلة مختلفة والخيارات بترتيب مختلف — نفس الحساب بالسيرفر (h32/subset/perm لازم تطابق isle.py)
//  • الخطوات: كل جواب صح بالتحدي = خطوة (لحد 10 باليوم) + كل نص ساعة تركيز متحقق منه = خطوة (لحد 4 باليوم)
//  • القراءات: لوحة الترتيب وثيقة وحدة + تقدّمك + محاولة اليوم (وتنحفظ 5 دقايق بالتلفون)
import { $, $$, esc, toast, openSheet, closeSheet } from "./ui.js";
import { S, isStaff } from "./state.js";
import { NOW } from "./data.js";

const PER_ISLAND = 50, TOTAL = 500, LIMIT_MS = 15 * 60e3;
export const ISLES = [
  { n: "جزيرة البداية", s: "خليط", c: "#7FC3A8" },
  { n: "جزيرة الباثو", s: "Pathology", c: "#E07A6B" },
  { n: "خليج الفارما", s: "Pharmacology", c: "#7AA7E0" },
  { n: "غابة المايكرو", s: "Microbiology", c: "#8BC57A" },
  { n: "مستنقع البارا", s: "Parasitology", c: "#B7A15E" },
  { n: "جزيرة المجتمع", s: "Community Medicine", c: "#6FC0C0" },
  { n: "جزيرة الباطنية", s: "Internal Medicine", c: "#C08BE0" },
  { n: "جزيرة الجراحة", s: "Surgery", c: "#E0A05E" },
  { n: "بركان الامتحانات", s: "خليط صعب", c: "#E35D4F" },
  { n: "جزيرة الكنز", s: "النهاية", c: "#E9C46A" },
];
// ---- نفس حسابات isle.py حرفياً ----
const enc = new TextEncoder();
export const h32 = (s) => { let h = 0x811c9dc5; for (const b of enc.encode(s)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; };
const order = (keys) => keys.map((k, i) => [k, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[1]);
export const subset = (uid, day, ids, n = 10) => order(ids.map((id) => h32(`${uid}|${day}|${id}`))).slice(0, n);
export const perm = (uid, day, qid, n) => order(Array.from({ length: n }, (_, j) => h32(`${uid}|${day}|${qid}|${j}`)));
const cost = (st) => Math.floor((st - 1) / PER_ISLAND) + 1;
const CUM = [0]; for (let s = 1; s <= TOTAL; s++) CUM[s] = CUM[s - 1] + cost(s);
export const stageOf = (steps) => { let lo = 0, hi = TOTAL; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (CUM[m] <= steps) lo = m; else hi = m - 1; } return lo; };
export const bagDay = (t = Date.now()) => new Date(t + 3 * 3600e3).toISOString().slice(0, 10); // بغداد UTC+3 (بدون توقيت صيفي)
const islandOf = (st) => Math.min(ISLES.length - 1, Math.floor(Math.max(0, st - 1) / PER_ISLAND));

const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
const ck = () => `mucom50.isle.${S.user && S.user.uid}`;
async function load(force = false) {
  const c = LS(ck());
  if (!force && c && c.d && c.d.day === bagDay() && Date.now() - c.t < 5 * 60e3) return c.d;
  const uid = S.user.uid, day = bagDay();
  const [board, me, att] = await Promise.all([S.api.get("isle/board").catch(() => null), S.api.get(`isleP/${uid}`).catch(() => null), S.api.get(`isleS/${uid}_${day}`).catch(() => null)]);
  const d = { board, me, att, day }; if (board) LS(ck(), { t: Date.now(), d }); return d;
}
const players = (B) => Object.entries((B && B.p) || {}).map(([pid, v]) => ({ pid, nm: v[0] || "", sg: v[1] || "", steps: +v[2] || 0, stage: +v[3] || 0, wk: +v[4] || 0, flag: v[5] || "" }));
const nameOf = (p) => (p.nm ? esc(p.nm) : `<span class="isl-anon">بحّار مجهول</span>`);
const todayQuiz = (me, day) => ((me && me.log) || []).find((e) => e.d === day && e.why === "quiz");

export async function renderIsle(root) {
  if (!root) return;
  if (S.guest) { root.innerHTML = `<p class="muted small">الجزيرة لطلاب الدفعة بس.</p>`; return; }
  if (S.pub && S.pub.emg && S.pub.emg.league) { root.innerHTML = `<div class="isl-off">🏝️ الجزيرة موقوفة مؤقتاً (وضع الطوارئ) — تقدّمك محفوظ.</div>`; return; }
  root.innerHTML = `<div class="skel" style="height:220px"></div>`;
  const D = await load();
  if (!D.board) { root.innerHTML = `<div class="isl-off"><b>🏝️ جزيرة الكنز</b><p>السفن تتجهز… أول تحدي يوصل خلال ساعة تقريباً.</p></div>`; return; }
  draw(root, D);
}

function draw(root, D) {
  const { board: B, me, day } = D, P = players(B), uid = S.user.uid;
  const steps = (me && me.steps) || 0, st = stageOf(steps), isl = islandOf(st + 1), mine = me && me.pid;
  const next = Math.min(TOTAL, st + 1), need = st >= TOTAL ? 0 : CUM[next] - steps, pct = st >= TOTAL ? 100 : Math.round(((steps - CUM[st]) / cost(next)) * 100);
  const all = [...P].sort((a, b) => b.steps - a.steps || a.pid.localeCompare(b.pid)), wkL = [...P].filter((p) => p.wk > 0).sort((a, b) => b.wk - a.wk);
  const rank = mine ? all.findIndex((p) => p.pid === mine) + 1 : 0, wrank = mine ? wkL.findIndex((p) => p.pid === mine) + 1 : 0;
  const myWk = (P.find((p) => p.pid === mine) || {}).wk || 0;
  const view = LS("mucom50.isle.view") || {};
  let shown = view.isl != null ? view.isl : isl, lb = view.lb || "wk";
  root.innerHTML = `<div class="isl">
    <div class="isl-hero" style="--ic:${ISLES[isl].c}">
      <small class="isl-k">جزيرة الكنز · موسم <bdi dir="ltr">${esc(B.season || "")}</bdi></small>
      <div class="isl-hero-r"><span class="isl-ship">⛵</span><div><b>${esc(ISLES[isl].n)}</b><span>المرحلة ${st} من ${TOTAL}${me && me.hold ? ` · <em class="isl-hold">⚠️ ${me.hold} خطوة قيد المراجعة</em>` : ""}</span></div></div>
      <div class="isl-bar"><i style="width:${pct}%"></i></div>
      <small class="isl-sub">${st >= TOTAL ? "وصلت الكنز 👑" : `باقي ${need} ${need === 1 ? "خطوة" : "خطوات"} للمرحلة ${next}`} · رصيدك ${steps} خطوة</small>
      <div class="isl-kv"><div><b>${rank ? "#" + rank : "—"}</b><small>من ${all.length} بحّار</small></div><div><b>${wrank ? "#" + wrank : "—"}</b><small>سباق الأسبوع</small></div><div><b>${myWk}</b><small>خطواتك هالأسبوع</small></div></div>
    </div>
    <div id="isl-ch"></div>
    <div id="isl-nick"></div>
    <h3 class="sx-h">الخريطة <small class="sx-hs">10 جزر × 50 مرحلة · 🎁 كل 10 · 👑 بآخر كل جزيرة</small></h3>
    <div class="isl-tabs" id="isl-it">${ISLES.map((x, i) => `<button data-i="${i}" class="${i === shown ? "on" : ""} ${i === isl ? "me" : ""}" style="--ic:${x.c}">${i + 1}</button>`).join("")}</div>
    <div class="isl-map" id="isl-map"></div>
    <h3 class="sx-h">الترتيب</h3>
    <div class="isl-seg" id="isl-seg">${[["wk", "سباق الأسبوع"], ["all", "الكل"], ["g", "الكروبات"]].map(([k, t]) => `<button data-k="${k}" class="${k === lb ? "on" : ""}">${t}</button>`).join("")}</div>
    <div id="isl-lb"></div>
    <details class="isl-how"><summary>شلون أتقدّم؟ وشلون نتأكد إن التقدّم حقيقي؟</summary>
      <ul>
        <li><b>تحدي اليوم:</b> 10 أسئلة، 45 ثانية لكل سؤال. كل جواب صح = خطوة (لحد 10 باليوم). عندك محاولة وحدة باليوم.</li>
        <li><b>التركيز:</b> كل نص ساعة تركيز بالزون = خطوة (لحد 4 باليوم). يتحسب من سجل الدوري، والقواعد ما تقبل وقت أكثر من الحقيقي. يوصل ويّا إرسال الدوري (كل 6 ساعات تقريباً)، فطبيعي يتأخر شوية.</li>
        <li><b>كل جزيرة أغلى:</b> المرحلة بالجزيرة الأولى بخطوة، وبالعاشرة بـ 10. حتى الـ 500 تاخذ سنة دراسية.</li>
        <li><b>التحقق:</b> السفينة يحرّكها السيرفر بس. أسئلتك وترتيب خياراتك غير عن أي طالب ثاني، فما يفيد أحد يدز «الجواب B». والأجوبة الصحيحة تنكشف باچر حتى تتعلم منها.</li>
        <li><b>كشف الغش:</b> النتائج الغريبة (كلها صح بثواني) تنحجز وتراجعها الإدارة.</li>
      </ul></details>
  </div>`;
  challengeCard($("#isl-ch", root), D, root);
  nickCard($("#isl-nick", root), D, root);
  const drawMap = () => { $("#isl-map", root).innerHTML = mapSvg(shown, st, P, mine); };
  const drawLb = () => { $("#isl-lb", root).innerHTML = lbHtml(lb, all, wkL, B, mine); bindMod(root); };
  drawMap(); drawLb();
  $$("#isl-it button", root).forEach((b) => (b.onclick = () => { shown = +b.dataset.i; LS("mucom50.isle.view", { ...view, isl: shown, lb }); $$("#isl-it button", root).forEach((x) => x.classList.toggle("on", x === b)); drawMap(); }));
  $$("#isl-seg button", root).forEach((b) => (b.onclick = () => { lb = b.dataset.k; LS("mucom50.isle.view", { ...view, isl: shown, lb }); $$("#isl-seg button", root).forEach((x) => x.classList.toggle("on", x === b)); drawLb(); }));
}

// ---------- الخريطة: 50 مرحلة للجزيرة المختارة، بشكل أفعى ----------
function mapSvg(i, myStage, P, mine) {
  const X = ISLES[i], W = 340, cols = 5, rowH = 62, rows = PER_ISLAND / cols, H = rows * rowH + 40;
  const crowd = {}; P.forEach((p) => { if (p.stage > i * PER_ISLAND && p.stage <= (i + 1) * PER_ISLAND && p.pid !== mine) crowd[p.stage] = (crowd[p.stage] || 0) + 1; });
  const pos = (k) => { const r = Math.floor(k / cols), c = k % cols, cc = r % 2 ? cols - 1 - c : c; return [36 + cc * ((W - 72) / (cols - 1)), H - 34 - r * rowH]; };
  let path = "", dots = "";
  for (let k = 0; k < PER_ISLAND; k++) {
    const [x, y] = pos(k), g = i * PER_ISLAND + k + 1;
    path += (k ? " L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
    const done = g <= myStage, cur = g === myStage + 1, boss = (k + 1) % PER_ISLAND === 0, chest = !boss && (k + 1) % 10 === 0;
    dots += `<g class="isl-n ${done ? "done" : ""} ${cur ? "cur" : ""} ${boss ? "boss" : chest ? "chest" : ""}"><circle cx="${x}" cy="${y}" r="${boss ? 17 : chest ? 14 : 11}"/>
      <text x="${x}" y="${y + (boss || chest ? 6 : 4)}" text-anchor="middle">${boss ? "👑" : chest ? (done ? "✨" : "🎁") : g}</text>
      ${crowd[g] ? `<text class="isl-cr" x="${x + 13}" y="${y - 11}">${crowd[g]}</text>` : ""}${g === myStage ? `<text class="isl-me" x="${x}" y="${y - 18}" text-anchor="middle">⛵</text>` : ""}</g>`;
  }
  const here = !myStage && !i ? `<text class="isl-me" x="36" y="${H - 6}" text-anchor="middle">⛵ الميناء</text>` : "";
  const locked = myStage < i * PER_ISLAND;
  return `<div class="isl-ih" style="--ic:${X.c}"><b>${i + 1}. ${esc(X.n)}</b><small>${esc(X.s)} · المرحلة ${i * PER_ISLAND + 1}–${(i + 1) * PER_ISLAND} · كل مرحلة بـ ${i + 1} ${i ? "خطوات" : "خطوة"}${locked ? " · 🔒 بعدك ما وصلت" : ""}</small></div>
    <svg class="isl-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="خريطة ${esc(X.n)}" style="--ic:${X.c}"><path d="${path}" class="isl-p"/>${dots}${here}</svg>`;
}

// ---------- الترتيب ----------
function lbHtml(k, all, wkL, B, mine) {
  if (k === "g") {
    const g = B.g || {}, a = g.A || 0, b = g.B || 0, t = a + b;
    const subs = Object.entries(g).filter(([x]) => x.length === 2).sort((x, y) => y[1] - x[1]);
    return `<div class="isl-ab"><b class="${a >= b ? "lead" : ""}">A<small>${a}</small></b><div class="isl-abbar"><i style="width:${t ? (a / t) * 100 : 50}%"></i></div><b class="${b > a ? "lead" : ""}">B<small>${b}</small></b></div>
      ${subs.length ? `<ol class="isl-gl">${subs.map(([x, v], n) => `<li class="${x === (S.profile && S.profile.subgroup) ? "me" : ""}"><span>${n + 1}</span><b>${x}</b><em>${v} خطوة</em></li>`).join("")}</ol>` : `<p class="muted small">ماكو خطوات هالأسبوع بعد — أول كروب يتحرك ياخذ الصدارة.</p>`}
      <p class="muted small">خطوات الأسبوع لكل كروب (يتصفّر كل جمعة).</p>`;
  }
  const L = k === "wk" ? wkL : all, val = (p) => (k === "wk" ? `${p.wk} خطوة` : `مرحلة ${p.stage}`);
  if (!L.length) return `<p class="muted small">${k === "wk" ? "سباق هالأسبوع بعده ما بدا — أول واحد يحل التحدي يتصدّر." : "بعد ماكو بحّارة."}</p>`;
  const top = L.slice(0, 20), mi = L.findIndex((p) => p.pid === mine);
  const row = (p, n) => `<li class="${p.pid === mine ? "me" : ""}"><span class="isl-r">${n <= 3 ? ["🥇", "🥈", "🥉"][n - 1] : n}</span><b>${nameOf(p)}${p.flag && isStaff() ? ` <em class="isl-flag" title="نتيجة مشبوهة قيد المراجعة">⚠️</em>` : ""}</b><small>${esc(p.sg)}</small><em>${val(p)}</em>${isStaff() && p.nm ? `<button class="isl-mod" data-pid="${esc(p.pid)}" title="صفّر اللقب">🚫</button>` : ""}</li>`;
  return `<ol class="isl-lb">${top.map((p, n) => row(p, n + 1)).join("")}${mi >= 20 ? `<li class="isl-gap">…</li>${row(L[mi], mi + 1)}` : ""}</ol>`;
}
function bindMod(root) {
  $$(".isl-mod", root).forEach((b) => (b.onclick = async () => {
    if (!confirm("تصفّر لقب هالبحّار؟ (يرجع «بحّار مجهول»)")) return;
    try { await S.api.set(`isleMod/${b.dataset.pid}`, { at: NOW }); b.disabled = true; toast("انطلب ✓ يتصفّر خلال ساعة"); } catch { toast("تعذر", "err"); }
  }));
}

// ---------- اللقب ----------
function nickCard(el, D, root) {
  const nm = (D.me && D.me.nm) || "", seen = LS("mucom50.isle.nickOpen");
  if (nm && !seen) { el.innerHTML = `<button class="isl-nk-ed" id="isl-nke">✏️ لقبك: <b>${esc(nm)}</b></button>`; $("#isl-nke", el).onclick = () => { LS("mucom50.isle.nickOpen", 1); nickCard(el, D, root); }; return; }
  el.innerHTML = `<form class="isl-nk" id="isl-nkf"><label><span>${nm ? "بدّل لقبك" : "اختار لقبك بالترتيب"} <small>(يبين للكل بدل اسمك · اختياري)</small></span>
    <div><input name="nm" maxlength="24" minlength="2" dir="auto" placeholder="مثلاً: قرصان الباثو" value="${esc(nm)}"><button class="zx-go" type="submit">حفظ</button></div></label></form>`;
  $("#isl-nkf", el).onsubmit = async (e) => {
    e.preventDefault();
    const v = e.target.nm.value.replace(/\s+/g, " ").trim();
    if (v.length < 2 || v.length > 24) return toast("اللقب من 2 لـ 24 حرف", "err");
    try { await S.api.set(`isleU/${S.user.uid}`, { nm: v, at: NOW }); LS(ck(), null); LS("mucom50.isle.nickOpen", null); toast("انحفظ ✓ يبين بالترتيب خلال ساعة"); el.innerHTML = `<p class="muted small">لقبك الجديد «${esc(v)}» يبين بالترتيب خلال ساعة.</p>`; }
    catch { toast("ما انحفظ — إذا بدّلته قبل شوي انتظر دقيقة", "err"); }
  };
}

// ---------- تحدي اليوم ----------
function challengeCard(el, D, root) {
  const { att, me, day } = D, done = todayQuiz(me, day);
  const startMs = att && att.start, expired = att && !att.sub && startMs && Date.now() - startMs > LIMIT_MS;
  let body;
  if (done) body = done.held ? `<b>⚠️ تحدي اليوم قيد المراجعة</b><p>جاوبت ${done.ok}/${done.of} بسرعة غير طبيعية — الإدارة تراجعها.</p>`
    : `<b>✅ تحدي اليوم: ${done.ok}/${done.of}</b><p>${done.n ? `+${done.n} ${done.n === 1 ? "خطوة" : "خطوات"} لسفينتك.` : "ولا جواب صح هالمرة — باچر تحدي جديد."} الأجوبة الصحيحة تنكشف باچر.</p>`;
  else if (att && att.sub) body = `<b>⏳ أجوبتك وصلت</b><p>السيرفر يتحقق منها خلال ساعة تقريباً، وبعدها تتحرك سفينتك.</p>`;
  else if (expired) body = `<b>⌛ انتهى وقت محاولة اليوم</b><p>فتحت التحدي وما أرسلته خلال 15 دقيقة. باچر تحدي جديد.</p>`;
  else body = `<b>${att ? "كمّل تحدي اليوم" : "تحدي اليوم"}</b><p>10 أسئلة · 45 ثانية لكل سؤال · كل جواب صح يحرّك سفينتك خطوة. محاولة وحدة باليوم.</p><button class="zx-go" id="isl-go">${att ? "كمّل" : "ابدأ التحدي"}</button>`;
  el.innerHTML = `<div class="isl-ch">${body}<button class="zx-alt" id="isl-yd">أجوبة تحدي البارحة</button></div>`;
  const go = $("#isl-go", el); if (go) go.onclick = () => openChallenge(root);
  $("#isl-yd", el).onclick = () => openReview();
}

async function openChallenge(root) {
  const uid = S.user.uid, day = bagDay();
  const Q = await S.api.get(`isleQ/${day}`).catch(() => null);
  if (!Q || !Array.isArray(Q.qs) || !Q.qs.length) return toast("تحدي اليوم بعده يتجهز — جرّب بعد شوي");
  let att = await S.api.get(`isleS/${uid}_${day}`).catch(() => null);
  if (att && att.sub) { LS(ck(), null); return renderIsle(root); }
  if (!att) {
    try { await S.api.set(`isleS/${uid}_${day}`, { uid, day, start: NOW }); att = { start: Date.now() }; LS(ck(), null); }
    catch { return toast("ما گدرت أبدي التحدي — تأكد من النت وجرّب", "err"); }
  }
  const start = att.start || Date.now();
  if (Date.now() - start > LIMIT_MS) { LS(ck(), null); return renderIsle(root); }
  const per = Q.per || 45, mine = subset(uid, day, Q.qs.map((q) => q.id), Q.me || 10).map((i) => Q.qs[i]);
  const k = `mucom50.isle.ans.${uid}.${day}`, st = LS(k) || { i: 0, ans: [] };
  let timer = null;
  const b = openSheet(`<div class="isl-q" id="isl-q"></div>`, "isl-sheet");
  const box = $("#isl-q", b);
  const stop = () => { if (timer) clearInterval(timer); timer = null; };
  const send = async () => {
    stop(); box.innerHTML = `<div class="isl-sent"><b>يرسل…</b></div>`;
    const ans = mine.map((_, n) => (Number.isInteger(st.ans[n]) ? st.ans[n] : -1));
    try { await S.api.update(`isleS/${uid}_${day}`, { ans, sub: NOW }); }
    catch { stop(); box.innerHTML = `<div class="isl-sent"><b>⚠️ ما وصلت</b><p>إذا خلصت الـ 15 دقيقة، المحاولة انتهت. إذا لا، جرّب مرة ثانية.</p><button class="zx-go" id="isl-rt">إعادة الإرسال</button></div>`; $("#isl-rt", box).onclick = send; return; }
    LS(k, null); LS(ck(), null);
    box.innerHTML = `<div class="isl-sent"><span>⛵</span><b>وصلت أجوبتك ✓</b><p>السيرفر يتحقق منها خلال ساعة تقريباً وتتحرك سفينتك. الأجوبة الصحيحة والشرح تنكشف باچر.</p><button class="zx-go" id="isl-ok">تمام</button></div>`;
    $("#isl-ok", box).onclick = () => { closeSheet(); renderIsle(root); };
  };
  const show = () => {
    if (!document.body.contains(box)) return stop();
    if (st.i >= mine.length || Date.now() - start > LIMIT_MS - 20e3) return send();
    const q = mine[st.i], pm = perm(uid, day, q.id, q.o.length);
    let left = per;
    box.innerHTML = `<div class="isl-qh"><b>سؤال ${st.i + 1} من ${mine.length}</b><span class="isl-t" id="isl-t">${left}</span></div>
      <div class="isl-tb"><i id="isl-tb"></i></div>
      <p class="isl-qq" dir="auto">${esc(q.q)}</p>
      <div class="isl-opts">${pm.map((orig, p) => `<button data-p="${p}" dir="auto">${esc(q.o[orig])}</button>`).join("")}</div>
      <div class="isl-qf"><button class="zx-alt" id="isl-sk">ما أعرف — التالي</button><small>${q.s ? esc(q.s) : ""}</small></div>`;
    const next = (p) => { stop(); st.ans[st.i] = p; st.i++; LS(k, st); show(); };
    $$(".isl-opts button", box).forEach((x) => (x.onclick = () => next(+x.dataset.p)));
    $("#isl-sk", box).onclick = () => next(-1);
    stop(); const t0 = Date.now();
    timer = setInterval(() => {
      if (!document.body.contains(box)) return stop();
      left = Math.max(0, per - Math.floor((Date.now() - t0) / 1000));
      const t = $("#isl-t", box), bar = $("#isl-tb", box); if (t) t.textContent = left; if (bar) bar.style.width = `${(left / per) * 100}%`;
      if (!left) next(-1);
    }, 250);
  };
  show();
}

async function openReview() {
  const uid = S.user.uid, yd = bagDay(Date.now() - 864e5);
  const [Q, A] = await Promise.all([S.api.get(`isleQ/${yd}`).catch(() => null), S.api.get(`isleS/${uid}_${yd}`).catch(() => null)]);
  if (!Q || !Q.rev) return toast("أجوبة البارحة بعدها ما انكشفت — تنكشف بعد نص الليل بشوي");
  const mine = subset(uid, yd, Q.qs.map((q) => q.id), Q.me || 10).map((i) => Q.qs[i]);
  const ans = (A && A.ans) || [];
  openSheet(`<div class="isl-rv"><h2>أجوبة تحدي البارحة</h2>${A ? "" : `<p class="muted small">ما حليت تحدي البارحة — هاي الأسئلة اللي چانت إلك.</p>`}
    ${mine.map((q, n) => { const pm = perm(uid, yd, q.id, q.o.length), right = Q.rev.ans[q.id], pick = Number.isInteger(ans[n]) && ans[n] >= 0 ? pm[ans[n]] : null, x = Q.rev.x && Q.rev.x[q.id];
      return `<article class="${pick === right ? "ok" : "bad"}"><p class="muted small">${n + 1}. ${pick === right ? "✓ صح" : pick === null ? "بدون جواب" : "✗ غلط"}</p><p dir="auto"><b>${esc(q.q)}</b></p>
        <ul>${pm.map((o) => `<li class="${o === right ? "r" : o === pick ? "w" : ""}" dir="auto">${esc(q.o[o])}</li>`).join("")}</ul>${x ? `<p class="isl-x" dir="auto">${esc(x)}</p>` : ""}</article>`; }).join("")}</div>`, "isl-sheet");
}
