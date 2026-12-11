// 🎨 لوحة الدفعة (طلب حسن 2026-12-11 «1 + 7»): لوحة 40×40 تلوّنها الدفعة سوية مربع مربع لحد ليلة رأس السنة،
//  وبعدها تنقفل وتصير صورة ذكرى (تتحمّل، وتطلع بالسما بالألعاب النارية الساعة 12 — fireworks.js).
//  القواعد v6.9: كل كتابة = مربع واحد (حقل c.y_x — محد يكتب فوق شغل غيره)، وبنفس الدفعة وثيقة الطالب u/{uid}
//  (عدّاده اليومي + وقت كل مربع لوّنه — منها الكادر بس يعرف منو لوّن أي مربع). الطلاب يشوفون الرسمة بس.
//  القراءات: اللوحة كلها وثيقة وحدة (≈15 KB)، تتحدّث كل 20 ثانية والصفحة مفتوحة وظاهرة بس.
import { S, isStaff } from "./state.js";
import { NOW, DEL, ts } from "./data.js";
import { $, $$, esc, toast, openSheet, pl, confirmClick } from "./ui.js";

export const N = 40;
// 16 لون: 0 = أبيض (المربع اللي محد لوّنه)
export const PAL = ["#FFFFFF", "#D4D7DC", "#6B7280", "#1A1A1A", "#F4A6C8", "#D7263D", "#8E1124", "#F08A24", "#D6B46C", "#F4E04D", "#7BC96F", "#2F9E6E", "#0B4D33", "#7FB8E6", "#1F5F8B", "#7B4FC4"];
const PN = ["أبيض", "رمادي فاتح", "رمادي", "أسود", "وردي", "أحمر", "عنّابي", "برتقالي", "ذهبي", "أصفر", "أخضر فاتح", "زمردي", "أخضر غامق", "سمائي", "أزرق", "بنفسجي"];
const EV = "pix/main", BOARD = `${EV}/b/board`;
const uid = () => (S.user && S.user.uid) || "";
const MINE = () => `${EV}/u/${uid()}`;
const yNow = () => { const d = new Date(); return d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear(); };
const DEF = () => ({ lim: 20, cd: 30, until: Date.UTC(yNow(), 11, 31, 20, 59) }); // 31/12 الساعة 11:59 بالليل (بغداد)
const bday = (t = Date.now()) => Math.floor((t + 108e5) / 864e5); // يوم بغداد (نفس حساب القواعد)
const KEY = () => "mucom50.pix." + uid();
const C = () => { try { return JSON.parse(localStorage.getItem(KEY()) || "{}") || {}; } catch { return {}; } };
const put = (o) => { try { localStorage.setItem(KEY(), JSON.stringify({ ...C(), ...o })); } catch {} };
const ms = (v) => (v == null ? 0 : typeof v === "number" ? v : v.toMillis ? v.toMillis() : +new Date(v));
const reduce = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
const DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const nf = (n) => Number(n || 0).toLocaleString("en-US");
export function dayLbl(t, withTime = true) {
  const d = new Date(t), h = d.getHours(), hh = h % 12 || 12, mm = d.getMinutes();
  const part = h < 12 ? "الصبح" : h < 15 ? "الظهر" : h < 18 ? "العصر" : "بالليل";
  return `${DAYS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}${withTime ? ` الساعة ${hh}${mm ? ":" + String(mm).padStart(2, "0") : ""} ${part}` : ""}`;
}
function ago(t) {
  const s = Math.max(0, Date.now() - t) / 1000;
  return s < 45 ? "هسة" : s < 3600 ? `قبل ${pl(Math.round(s / 60) || 1, "دقيقة")}` : s < 864e2 ? `قبل ${pl(Math.round(s / 3600), "ساعة")}` : `قبل ${pl(Math.round(s / 864e2), "يوم")}`;
}

/* ---------- البيانات ---------- */
const mapEv = (d) => (d && d.on != null ? { on: !!d.on, lim: +d.lim || DEF().lim, cd: d.cd == null ? DEF().cd : +d.cd, until: ms(d.until) || DEF().until } : null);
export async function getEv(force = false) {
  const c = C(), now = Date.now();
  if (!force && c.evAt && now - c.evAt < 10 * 6e4) return c.ev || null;
  let d; try { d = await S.api.get(EV); } catch { return c.ev || null; }
  const ev = mapEv(d); put({ ev, evAt: now }); return ev;
}
// none = بعد ما انفتحت، off = موقّفة، open = تتلوّن هسة، locked = انقفلت (صورة ذكرى)
export function phase(ev, now = Date.now()) { return !ev ? "none" : now >= ev.until ? "locked" : !ev.on ? "off" : "open"; }
let BRD = null; // آخر نسخة من اللوحة {c, at, got}
export async function getBoard(maxAge = 0) {
  if (BRD && maxAge && Date.now() - BRD.got < maxAge) return BRD;
  const d = await S.api.get(BOARD);
  BRD = d ? { c: { ...(d.c || {}) }, at: ms(d.at), got: Date.now() } : null;
  return BRD;
}
async function getMine() {
  let d = null; try { d = await S.api.get(MINE()); } catch { return C().mine || null; }
  const m = d ? { ok: 1, d: +d.d || 0, n: +d.n || 0, t: ms(d.t) } : null; put({ mine: m }); return m;
}
const usedToday = (m) => (m && m.d === bday() ? m.n : 0);
const filled = (c) => Object.values(c || {}).filter((v) => v > 0).length;

/* ---------- الصفحة ---------- */
const HEART = [".x.x.", "xxxxx", "xxxxx", ".xxx.", "..x.."];
const ICON = `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="3" y="3" width="42" height="42" rx="11" fill="#fff" stroke="#0E1116" stroke-opacity=".14"/>${HEART.map((r, y) => [...r].map((v, x) => (v === "x" ? `<rect x="${9 + x * 6}" y="${10 + y * 6}" width="6.2" height="6.2" fill="${x === 1 && y === 1 ? PAL[4] : PAL[5]}"/>` : "")).join("")).join("")}</svg>`;
let B = null, st = null, poll = 0, tick = 0, busy = false;
const LOC = new Map(); // مربعاتي آخر دقيقة (حتى تحديث قديم ما يرجّعها)
const alive = () => B && B.isConnected;
const shut = () => !alive() || !B.closest("#sheet-root.open");
function stop() { clearInterval(poll); clearInterval(tick); poll = tick = 0; }

export async function openPix() {
  if (S.guest || !S.user) return toast("سجّل دخول بحسابك حتى تلوّن 🎨");
  stop();
  B = openSheet(`<div class="pz-page" id="pz-page"><div class="pz-load">🎨</div></div>`, "full pz-sheet");
  const [ev, board, mine] = await Promise.all([getEv(true), getBoard().catch(() => null), getMine()]);
  if (!alive()) return;
  st = { ev, c: board ? board.c : {}, at: board ? board.at : 0, seen: Date.now(), mine, sel: null, col: Math.min(15, Math.max(0, +C().col || 5)), Z: 1, mode: "", a: null, b: null };
  put({ seen: 1 });
  render();
}

function render() {
  stop();
  const ph = phase(st.ev), staff = isStaff();
  const page = $("#pz-page", B); if (!page) return;
  if (ph === "none" || (ph === "off" && !staff)) {
    page.innerHTML = `${head()}<div class="pz-empty"><div class="pz-big">${ICON}</div>
      <b>${ph === "none" ? "اللوحة بعدها ما انفتحت" : "اللوحة موقّفة هسة ⏸️"}</b>
      <p>${ph === "none" ? "لوحة 40×40 مربع تلوّنها الدفعة سوية، مربع مربع، لحد ليلة رأس السنة — وبعدها تصير صورة ذكرى ✨" : "ترجع قريباً — والرسمة محفوظة مثل ما هي."}</p></div>
      <div id="pz-adm"></div>`;
    if (staff) adminBox();
    return;
  }
  const lk = ph === "locked";
  page.innerHTML = `${head()}
    <div class="pz-st" id="pz-st" aria-live="polite"></div>
    <div class="pz-frame${lk ? " lk" : ""}"><div class="pz-wrap" id="pz-wrap"><canvas id="pz-cv" role="img" aria-label="لوحة الدفعة 40 × 40 مربع"></canvas></div></div>
    <div class="pz-tools">
      <div class="pz-zoom"><button type="button" data-z="-1" aria-label="صغّر">−</button><button type="button" data-z="1" aria-label="كبّر">+</button></div>
      <span class="pz-pos" id="pz-pos"></span>
      ${lk ? "" : `<div class="pz-nav" dir="ltr"><button type="button" data-d="-1,0" aria-label="يسار">◀</button><button type="button" data-d="0,-1" aria-label="فوق">▲</button><button type="button" data-d="0,1" aria-label="جوّه">▼</button><button type="button" data-d="1,0" aria-label="يمين">▶</button></div>`}
    </div>
    ${lk ? "" : `<div class="pz-pal" id="pz-pal" role="radiogroup" aria-label="الألوان">${PAL.map((c, i) => `<button type="button" class="pz-sw${i === 0 ? " w" : ""}" data-c="${i}" style="--c:${c}" role="radio" aria-checked="${i === st.col}" aria-label="${PN[i]}" title="${PN[i]}"></button>`).join("")}</div>
    <button class="btn pz-go" id="pz-go" type="button" disabled></button>`}
    ${lk ? `<button class="btn primary pz-dlb" id="pz-dl" type="button">⬇️ حمّل صورة اللوحة</button>` : ""}
    <div class="pz-meta" id="pz-meta"></div>
    <details class="pz-how"${C().how ? "" : " open"}><summary>شلون تشتغل؟</summary><ul>
      <li>اختار مربع من اللوحة، وبعدين اختار لون واضغط «لوّن» 🎨</li>
      <li>كل واحد عنده <b>${pl(st.ev.lim, "مربع")} باليوم</b>، وبين مربع ومربع ${st.ev.cd ? pl(st.ev.cd, "ثانية") : "ماكو انتظار"} — حتى الكل يلحك يلوّن.</li>
      <li>تكدر تلوّن فوق أي مربع، حتى لو أحد لوّنه قبلك — فخلّوا الرسمة حلوة سوية 🤝</li>
      <li>اسمك ما يطلع للطلاب. الكادر بس يكدر يشوف منو لوّن أي مربع (حتى ينمسح أي شي مو لطيف).</li>
      <li>اللوحة تنقفل <b>${esc(dayLbl(st.ev.until))}</b> وتصير صورة ذكرى للدفعة — وتطلع بالسما ليلة رأس السنة 🎆</li>
    </ul></details>
    ${lk ? "" : `<button class="pz-dl2" id="pz-dl" type="button">⬇️ حمّل صورة اللوحة مثل ما هي هسة</button>`}
    <div id="pz-adm"></div>`;
  bind();
  requestAnimationFrame(() => { draw(); ui(); });
  if (staff) adminBox();
  if (!lk) startPoll();
}
const head = () => `<header class="pz-hd"><span class="pz-ic">${ICON}</span><div><h2>لوحة الدفعة</h2><p>كل واحد يلوّن مربعاته، وسوية نرسم شي يبقى ذكرى ✨</p></div></header>`;

/* ---------- الرسم ---------- */
function view() { // اللوحة + مربعاتي الأخيرة
  const c = { ...st.c }, now = Date.now();
  for (const [k, v] of LOC) { if (now - v.at > 6e4) LOC.delete(k); else c[k] = v.c; }
  return c;
}
function draw() {
  const cv = $("#pz-cv", B), wrap = $("#pz-wrap", B); if (!cv || !wrap) return;
  const base = wrap.clientWidth || 320, css = Math.round(base * st.Z);
  const k = Math.max(1, Math.min(window.devicePixelRatio || 1, 2048 / css)), px = Math.round(css * k);
  if (cv.width !== px) { cv.width = cv.height = px; }
  cv.style.width = cv.style.height = css + "px";
  const g = cv.getContext("2d"), s = px / N, R = (i) => Math.round(i * s);
  g.fillStyle = PAL[0]; g.fillRect(0, 0, px, px);
  const c = view();
  for (const key in c) {
    const v = c[key] | 0; if (!v) continue;
    const [y, x] = key.split("_").map(Number); if (!(x >= 0 && x < N && y >= 0 && y < N)) continue;
    g.fillStyle = PAL[v] || PAL[0]; g.fillRect(R(x), R(y), R(x + 1) - R(x), R(y + 1) - R(y));
  }
  if (phase(st.ev) !== "locked" && (st.Z >= 2 || s >= 14)) { // خطوط خفيفة لما المربعات كبار (والصورة المقفولة بدونها)
    g.strokeStyle = "rgba(14,17,22,.08)"; g.lineWidth = Math.max(1, k * .6); g.beginPath();
    for (let i = 1; i < N; i++) { g.moveTo(R(i) + .5, 0); g.lineTo(R(i) + .5, px); g.moveTo(0, R(i) + .5); g.lineTo(px, R(i) + .5); }
    g.stroke();
  }
  if (st.mode === "erase" && st.a) { // مستطيل المسح (الكادر)
    const b = st.b || st.a, x0 = Math.min(st.a.x, b.x), y0 = Math.min(st.a.y, b.y), x1 = Math.max(st.a.x, b.x), y1 = Math.max(st.a.y, b.y);
    g.fillStyle = "rgba(215,38,61,.18)"; g.fillRect(R(x0), R(y0), R(x1 + 1) - R(x0), R(y1 + 1) - R(y0));
    g.setLineDash([6 * k, 4 * k]); g.strokeStyle = "#D7263D"; g.lineWidth = 2 * k; g.strokeRect(R(x0) + k, R(y0) + k, R(x1 + 1) - R(x0) - 2 * k, R(y1 + 1) - R(y0) - 2 * k); g.setLineDash([]);
  }
  if (st.sel && st.mode !== "erase") {
    const { x, y } = st.sel, w = R(x + 1) - R(x), lw = Math.max(2 * k, s * .12);
    if (phase(st.ev) === "open") { g.fillStyle = PAL[st.col]; const i = Math.max(lw, s * .18); g.fillRect(R(x) + i, R(y) + i, w - 2 * i, w - 2 * i); }
    g.lineWidth = lw; g.strokeStyle = "#0E1116"; g.strokeRect(R(x) + lw / 2, R(y) + lw / 2, w - lw, w - lw);
    g.lineWidth = Math.max(1, lw * .45); g.strokeStyle = "#FFFFFF"; g.strokeRect(R(x) + lw * 1.2, R(y) + lw * 1.2, w - lw * 2.4, w - lw * 2.4);
  }
}
function zoomTo(z, cx, cy) {
  const wrap = $("#pz-wrap", B); if (!wrap) return;
  const oldW = wrap.scrollWidth || 1;
  const fx = cx != null ? (cx + .5) / N : (wrap.scrollLeft + wrap.clientWidth / 2) / oldW, fy = cy != null ? (cy + .5) / N : (wrap.scrollTop + wrap.clientHeight / 2) / oldW;
  st.Z = Math.max(1, Math.min(4, z)); draw();
  const w = wrap.scrollWidth; wrap.scrollLeft = fx * w - wrap.clientWidth / 2; wrap.scrollTop = fy * w - wrap.clientHeight / 2;
  ui();
}
function seeCell(x, y) { // المربع المختار يبقى بالصورة لما ندزه بالأسهم
  const wrap = $("#pz-wrap", B); if (!wrap || st.Z === 1) return;
  const s = wrap.scrollWidth / N, l = x * s, t = y * s, m = s * 1.5;
  if (l < wrap.scrollLeft + m || l + s > wrap.scrollLeft + wrap.clientWidth - m) wrap.scrollLeft = l + s / 2 - wrap.clientWidth / 2;
  if (t < wrap.scrollTop + m || t + s > wrap.scrollTop + wrap.clientHeight - m) wrap.scrollTop = t + s / 2 - wrap.clientHeight / 2;
}

/* ---------- الحالة والأزرار ---------- */
function cdLeft() { const m = st.mine; return m && m.t ? Math.max(0, m.t + st.ev.cd * 1000 + 1200 - Date.now()) : 0; }
function ui() {
  if (!alive() || !st) return;
  const ph = phase(st.ev), ev = st.ev, used = usedToday(st.mine), rem = Math.max(0, ev.lim - used), cd = cdLeft();
  const sEl = $("#pz-st", B), pos = $("#pz-pos", B), go = $("#pz-go", B), meta = $("#pz-meta", B);
  if (sEl) {
    sEl.className = "pz-st" + (ph !== "open" ? " lk" : rem ? "" : " done");
    sEl.innerHTML = ph === "locked" ? `<span class="pz-msg">🔒 <b>اللوحة انقفلت</b> — هاي رسمة الدفعة ✨</span>`
      : ph === "off" ? `<span class="pz-msg">⏸️ <b>اللوحة موقّفة هسة</b> <small>(للكادر: تشوفها وتعدّلها)</small></span>`
      : `<span class="pz-left"><b>${rem}</b><small>/${ev.lim}</small></span><span>${rem ? `مربع باقيلك اليوم` : `خلصت مربعات اليوم — ارجع باچر 🌙`}<small>تنقفل ${esc(dayLbl(ev.until))}</small></span>`;
  }
  if (pos) pos.textContent = st.mode === "erase" ? (st.a ? (st.b ? "المستطيل جاهز 👇" : "هسة اضغط على الزاوية الثانية") : "اضغط على أول زاوية") : st.sel ? `المربع ${st.sel.x + 1} · ${st.sel.y + 1}` : ph === "open" ? "اضغط على مربع 👆" : "";
  $$(".pz-zoom button", B).forEach((b) => { b.disabled = b.dataset.z === "-1" ? st.Z <= 1 : st.Z >= 4; });
  $$(".pz-nav button", B).forEach((b) => { b.disabled = !st.sel || st.mode === "erase"; });
  if (go) {
    const same = st.sel && (view()[`${st.sel.y}_${st.sel.x}`] | 0) === st.col;
    let t = "🎨 لوّن المربع", off = false;
    if (busy) { t = "…"; off = true; }
    else if (ph !== "open") { t = ph === "off" ? "⏸️ موقّفة" : "🔒 انقفلت"; off = true; }
    else if (!rem) { t = "✓ خلصت مربعات اليوم"; off = true; }
    else if (!st.sel) { t = "اختار مربع من اللوحة 👆"; off = true; }
    else if (cd) { t = `⏳ المربع الجاي بعد ${Math.max(1, Math.ceil((cd - 1200) / 1000))} ث`; off = true; }
    else if (same) { t = "هذا المربع نفس اللون أصلاً"; off = true; }
    go.textContent = t; go.disabled = off; go.style.setProperty("--c", PAL[st.col]);
    go.classList.toggle("dark", [3, 6, 12, 14, 15, 2].includes(st.col));
  }
  if (meta) {
    const f = filled(view()), age = Math.round((Date.now() - st.seen) / 1000);
    meta.innerHTML = `<span>🟩 ${nf(f)} مربع ملوّن من 1,600</span>${ph === "locked" ? "" : `<button type="button" id="pz-re" aria-label="حدّث اللوحة">↻ ${age < 8 ? "محدّثة" : `قبل ${age < 60 ? pl(age, "ثانية") : pl(Math.round(age / 60), "دقيقة")}`}</button>`}`;
    const re = $("#pz-re", meta); if (re) re.onclick = () => refresh(true);
  }
}
function bind() {
  const cv = $("#pz-cv", B), wrap = $("#pz-wrap", B);
  cv.addEventListener("click", (e) => {
    const r = cv.getBoundingClientRect(), x = Math.floor(((e.clientX - r.left) / r.width) * N), y = Math.floor(((e.clientY - r.top) / r.height) * N);
    if (!(x >= 0 && x < N && y >= 0 && y < N)) return;
    if (st.mode === "erase") { if (!st.a || st.b) { st.a = { x, y }; st.b = null; } else st.b = { x, y }; draw(); ui(); eraseUi(); return; }
    st.sel = { x, y };
    if (st.Z === 1 && (wrap.clientWidth || 0) < 480) zoomTo(3, x, y); else { draw(); ui(); }
  });
  $$(".pz-zoom button", B).forEach((b) => { b.onclick = () => zoomTo(st.Z + +b.dataset.z, st.sel && st.sel.x, st.sel && st.sel.y); });
  $$(".pz-nav button", B).forEach((b) => {
    b.onclick = () => { if (!st.sel) return; const [dx, dy] = b.dataset.d.split(",").map(Number); st.sel = { x: Math.max(0, Math.min(N - 1, st.sel.x + dx)), y: Math.max(0, Math.min(N - 1, st.sel.y + dy)) }; seeCell(st.sel.x, st.sel.y); draw(); ui(); };
  });
  $$(".pz-sw", B).forEach((b) => {
    b.onclick = () => { st.col = +b.dataset.c; put({ col: st.col }); $$(".pz-sw", B).forEach((x) => x.setAttribute("aria-checked", String(x === b))); draw(); ui(); };
  });
  const go = $("#pz-go", B); if (go) go.onclick = paint;
  $$("#pz-dl", B).forEach((b) => { b.onclick = () => savePng(b); });
  const how = $(".pz-how", B); if (how) how.addEventListener("toggle", () => { if (!how.open) put({ how: 1 }); });
}
// مستمع واحد للصفحة كلها (مو بكل رسم)
let rz = 0;
addEventListener("resize", () => { if (!alive() || !st) return; cancelAnimationFrame(rz); rz = requestAnimationFrame(draw); });
document.addEventListener("visibilitychange", () => { if (poll && alive() && st && !document.hidden && Date.now() - st.seen > 20e3) refresh(); });

/* ---------- التلوين ---------- */
async function paint() {
  const s = st.sel; if (!s || busy || phase(st.ev) !== "open") return;
  const k = `${s.y}_${s.x}`, col = st.col, today = bday(), m = st.mine, used = usedToday(m);
  if (used >= st.ev.lim || cdLeft()) return ui();
  const next = { d: today, n: used + 1, t: NOW };
  const ops = [{ op: "update", path: BOARD, data: { [`c.${k}`]: col, lk: k, at: NOW } },
    m && m.ok ? { op: "update", path: MINE(), data: { ...next, [`p.${k}`]: NOW } } : { op: "set", path: MINE(), data: { ...next, p: { [k]: NOW } } }];
  busy = true; ui();
  try {
    await S.api.batch(ops);
    st.mine = { ok: 1, d: today, n: used + 1, t: Date.now() }; put({ mine: st.mine, painted: 1 });
    LOC.set(k, { c: col, at: Date.now() }); st.c[k] = col; if (BRD) BRD.c[k] = col;
    try { navigator.vibrate && navigator.vibrate(12); } catch {}
    pop(s.x, s.y, col);
  } catch (e) {
    const code = String((e && (e.code || e.message)) || "");
    if (/permission|denied/i.test(code)) {
      const [ev, mine] = await Promise.all([getEv(true), getMine()]); st.ev = ev || st.ev; st.mine = mine;
      const ph = phase(st.ev);
      toast(ph === "locked" ? "🔒 اللوحة انقفلت" : ph !== "open" ? "⏸️ اللوحة موقّفة هسة" : usedToday(mine) >= st.ev.lim ? "✓ خلصت مربعات اليوم — ارجع باچر 🌙" : cdLeft() ? "⏳ استنى شوية بين مربع ومربع" : "ما انحسب — جرّب مرة ثانية", "err");
      if (ph !== "open") { busy = false; return render(); }
    } else toast("النت ضعيف وما وصل — جرّب مرة ثانية", "err");
  }
  busy = false; draw(); ui();
}
function pop(x, y, col) { // لمعة صغيرة على المربع
  if (reduce()) return;
  const cv = $("#pz-cv", B), wrap = $("#pz-wrap", B); if (!cv || !wrap) return;
  const s = cv.clientWidth / N, d = document.createElement("i");
  d.className = "pz-pop"; d.style.cssText = `left:${x * s}px;top:${y * s}px;width:${s}px;height:${s}px;--c:${PAL[col]}`;
  wrap.appendChild(d); setTimeout(() => d.remove(), 700);
}

/* ---------- التحديث (كل 20 ثانية والصفحة ظاهرة) ---------- */
async function refresh(manual = false) {
  if (!alive() || busy) return;
  if (manual && Date.now() - st.seen < 4000) return;
  try {
    const b = await getBoard();
    if (b) { const ch = b.at !== st.at; st.c = b.c; st.at = b.at; if (ch) draw(); }
    st.seen = Date.now();
  } catch {}
  if (manual) { const ev = await getEv(true); if (ev) { const ph0 = phase(st.ev); st.ev = ev; if (phase(ev) !== ph0) return render(); } }
  ui();
}
function startPoll() {
  stop();
  poll = setInterval(() => { if (shut()) return stop(); if (!document.hidden) refresh(); }, 20e3);
  tick = setInterval(() => {
    if (shut()) return stop();
    if (st && phase(st.ev) === "open" && Date.now() >= st.ev.until) { st.ev = { ...st.ev }; return render(); } // وقت القفل وصل والصفحة مفتوحة
    ui();
  }, 1000);
}

/* ---------- 🖼️ الصورة (للكل) ---------- */
export async function savePng(btn) {
  const t0 = btn ? btn.textContent : ""; if (btn) { btn.disabled = true; btn.textContent = "…"; }
  try {
    const b = st && st.c ? { c: view() } : await getBoard(); const c = (b && b.c) || {};
    const W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g = cv.getContext("2d");
    try { await Promise.all([document.fonts.load('700 64px "IBM Plex Sans Arabic"'), document.fonts.load('500 28px "IBM Plex Sans Arabic"')]); } catch {}
    g.fillStyle = "#F6F5F1"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#0E1116"; g.textAlign = "center"; g.direction = "rtl";
    g.font = '700 66px "IBM Plex Sans Arabic", sans-serif'; g.fillText("لوحة الدفعة", W / 2, 118);
    g.font = '500 26px Georgia, serif'; g.fillStyle = "#7A808A"; g.direction = "ltr"; g.fillText(`M U C O M   5 0   ·   ${yNow()}`, W / 2, 166);
    const A = 960, x0 = (W - A) / 2, y0 = 206, s = A / N;
    g.fillStyle = "rgba(14,17,22,.10)"; g.fillRect(x0 + 6, y0 + 10, A, A);
    g.fillStyle = PAL[0]; g.fillRect(x0, y0, A, A);
    for (const key in c) { const v = c[key] | 0; if (!v) continue; const [y, x] = key.split("_").map(Number); if (x >= 0 && x < N && y >= 0 && y < N) { g.fillStyle = PAL[v]; g.fillRect(x0 + x * s, y0 + y * s, s, s); } }
    g.strokeStyle = "rgba(14,17,22,.18)"; g.lineWidth = 2; g.strokeRect(x0, y0, A, A);
    g.direction = "rtl"; g.fillStyle = "#3A404A"; g.font = '500 30px "IBM Plex Sans Arabic", sans-serif';
    g.fillText(`${nf(filled(c))} مربع ملوّن · رسمتها دفعتنا سوية 🤍`, W / 2, y0 + A + 74);
    const blob = await new Promise((r) => cv.toBlob(r, "image/png"));
    const f = new File([blob], "MUCOM50-Batch-Canvas.png", { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      try { await navigator.share({ files: [f], title: "لوحة الدفعة — MUCOM 50" }); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = f.name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  } catch { toast("ما گدرت أسوّي الصورة — جرّب مرة ثانية", "err"); }
  finally { if (btn) { btn.disabled = false; btn.textContent = t0; } }
}

/* ---------- 🛠️ الكادر: فتح اللوحة، الإعدادات، منو لوّن، مسح مستطيل ---------- */
const toLocal = (t) => { const d = new Date(t - new Date(t).getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };
function adminBox() {
  const el = $("#pz-adm", B); if (!el) return;
  const ev = st.ev, d = ev || { ...DEF(), on: true }, ph = phase(ev);
  el.innerHTML = `<div class="pz-adm"><b class="pz-adm-h">🛠️ للكادر</b>
    ${ev ? `<div class="pz-adm-row"><button class="btn" type="button" id="pz-who">👀 منو لوّن المربع المختار؟</button><button class="btn" type="button" id="pz-er">🧽 امسح مستطيل</button></div>
      <p class="pz-who" id="pz-who-o" aria-live="polite"></p><div id="pz-er-o"></div>` : ""}
    <form class="pz-set" id="pz-set">
      <label class="pz-on"><input type="checkbox" name="on" ${d.on ? "checked" : ""}> <span>اللوحة مفتوحة للتلوين</span></label>
      <label><span>🎨 مربعات كل طالب باليوم</span><input name="lim" type="number" min="1" max="500" value="${d.lim}"></label>
      <label><span>⏳ ثواني بين مربع ومربع</span><input name="cd" type="number" min="0" max="3600" value="${d.cd}"></label>
      <label><span>🔒 تنقفل</span><input name="until" type="datetime-local" value="${toLocal(d.until)}"></label>
      <button class="btn primary" type="submit">${ev ? "💾 احفظ" : "🚀 افتح اللوحة للدفعة"}</button>
    </form>
    <p class="muted small" id="pz-cnt"></p></div>`;
  $("#pz-set", el).onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target, btn = f.querySelector("button[type=submit]"), until = new Date(f.until.value).getTime();
    const o = { on: f.on.checked, lim: Math.max(1, Math.min(500, Math.round(+f.lim.value || 20))), cd: Math.max(0, Math.min(3600, Math.round(+f.cd.value || 0))), until: ts(until), by: uid(), at: NOW };
    if (!(until > 0)) return toast("اختار وقت القفل", "err");
    btn.disabled = true;
    try {
      const ops = [{ op: "set", path: EV, data: o }];
      if (!ev && !(await getBoard().catch(() => null))) ops.push({ op: "set", path: BOARD, data: { c: {}, lk: "", at: NOW } });
      await S.api.batch(ops);
      toast(ev ? "انحفظ ✓" : "انفتحت اللوحة للدفعة 🎨"); st.ev = await getEv(true);
      if (!ev) { const b = await getBoard().catch(() => null); st.c = b ? b.c : {}; st.at = b ? b.at : 0; }
      render();
    } catch (er) { toast(/permission|denied/i.test(String((er && (er.code || er.message)) || "")) ? "ما انحفظ — قواعد المنصة الجديدة (v6.9) بعدها ما انتشرت" : "ما انحفظ — تأكد من النت", "err"); btn.disabled = false; }
  };
  const who = $("#pz-who", el); if (who) who.onclick = whoPainted;
  const er = $("#pz-er", el); if (er) er.onclick = () => { st.mode = st.mode === "erase" ? "" : "erase"; st.a = st.b = null; er.classList.toggle("on", !!st.mode); draw(); ui(); eraseUi(); };
  if (ev) S.api.count(`${EV}/u`).then((n) => { const c = $("#pz-cnt", el); if (c) c.textContent = `👥 ${pl(n, "طالب")} شاركوا بالتلوين لهسة`; }).catch(() => {});
}
async function whoPainted() {
  const o = $("#pz-who-o", B); if (!o) return;
  if (!st.sel) { o.textContent = "اختار مربع من اللوحة أول 👆"; return; }
  const k = `${st.sel.y}_${st.sel.x}`; o.textContent = "…";
  try {
    const r = await S.api.query(`${EV}/u`, { orderBy: [[`p.${k}`, "desc"]], limit: 1 });
    if (!r.length) { o.textContent = "محد لوّن هذا المربع بعد"; return; }
    const at = ms((r[0].p || {})[k]), p = await S.api.get(`users/${r[0].id}`).catch(() => null);
    const nm = p ? String(p.officialName || p.name || "").trim() : "";
    o.innerHTML = `آخر واحد لوّنه: <b>${esc(nm || "حساب ما ينقرا")}</b>${p && p.subgroup ? ` · ${esc(p.subgroup)}` : ""} <small>(${esc(ago(at))})</small>`;
  } catch { o.textContent = "ما گدرت أجيب الاسم هسة — جرّب بعد شوية"; }
}
function eraseUi() {
  const o = $("#pz-er-o", B); if (!o) return;
  if (st.mode !== "erase") { o.innerHTML = ""; return; }
  if (!st.a || !st.b) { o.innerHTML = `<p class="muted small">🧽 اضغط على زاويتين من اللوحة (المستطيل بيناتهم ينمسح ويرجع أبيض).</p>`; return; }
  const x0 = Math.min(st.a.x, st.b.x), y0 = Math.min(st.a.y, st.b.y), x1 = Math.max(st.a.x, st.b.x), y1 = Math.max(st.a.y, st.b.y);
  const keys = Object.keys(st.c).filter((k) => { const [y, x] = k.split("_").map(Number); return x >= x0 && x <= x1 && y >= y0 && y <= y1; });
  o.innerHTML = `<div class="pz-adm-row"><button class="btn danger" type="button" id="pz-er-go" ${keys.length ? "" : "disabled"}>${keys.length ? `🧽 امسح ${pl(keys.length, "مربع")}` : "ماكو مربعات ملوّنة هنا"}</button><button class="btn" type="button" id="pz-er-x">إلغاء</button></div>`;
  $("#pz-er-x", o).onclick = () => { st.mode = ""; st.a = st.b = null; const er = $("#pz-er", B); if (er) er.classList.remove("on"); draw(); ui(); eraseUi(); };
  const go = $("#pz-er-go", o);
  if (keys.length) confirmClick(go, async () => {
    const data = { at: NOW }; keys.forEach((k) => { data[`c.${k}`] = DEL; });
    try {
      await S.api.update(BOARD, data); keys.forEach((k) => { delete st.c[k]; LOC.delete(k); if (BRD) delete BRD.c[k]; });
      toast(`انمسح ${pl(keys.length, "مربع")} ✓`); st.mode = ""; st.a = st.b = null; const er = $("#pz-er", B); if (er) er.classList.remove("on");
    } catch { toast("ما انمسح — تأكد من النت", "err"); }
    draw(); ui(); eraseUi();
  }, `متأكد؟ ${pl(keys.length, "مربع")} يرجع أبيض`);
}

/* ---------- 🎄 مربع ببطاقة الأعياد + قسم بالإدارة ---------- */
export async function xmTile(card) {
  if (!card || S.guest || card.querySelector("#xf-pix")) return;
  const ev = await getEv(), ph = phase(ev), staff = isStaff();
  if ((ph === "none" || ph === "off") && !staff) return;
  const row = card.querySelector(".xf-row"); if (!row || card.querySelector("#xf-pix")) return;
  const m = C().mine, rem = ev ? Math.max(0, ev.lim - usedToday(m)) : 0;
  const last = ev && ph === "open" && ev.until - Date.now() < 864e5;
  const sub = ph === "none" ? "⚙️ افتح اللوحة (للكادر)" : ph === "off" ? "⏸️ موقّفة · للكادر" : ph === "locked" ? "🖼️ انقفلت — شوف رسمة الدفعة"
    : last ? "⏰ آخر يوم! تنقفل الليلة" : !C().painted ? "لوّن ويا الدفعة · جديد ✨" : rem ? `باقيلك ${pl(rem, "مربع")} اليوم` : "✓ لوّنت مربعات اليوم";
  row.insertAdjacentHTML("beforeend", `<button class="xf-b xf-pz" id="xf-pix" type="button"><i>🎨</i><span><b>لوحة الدفعة</b><small>${esc(sub)}</small></span>${ph === "open" && !C().seen ? `<b class="xf-dot" aria-hidden="true"></b>` : ""}</button>`);
  card.querySelector("#xf-pix").onclick = () => openPix();
}
export async function secPix(el) {
  if (!el) return;
  const ev = await getEv(true), ph = phase(ev);
  const b = ev ? await getBoard().catch(() => null) : null;
  const n = ev ? await S.api.count(`${EV}/u`).catch(() => null) : null;
  const stt = { none: "ما انفتحت بعد", off: "⏸️ موقّفة", open: "🎨 مفتوحة للتلوين", locked: "🔒 انقفلت — صورة ذكرى" }[ph];
  el.innerHTML = `<div class="card pz-sec"><div class="pz-sec-h"><span class="pz-ic">${ICON}</span><div><b>لوحة الدفعة</b><small>${esc(stt)}</small></div></div>
    ${ev ? `<ul class="pz-sec-l"><li>🎨 كل طالب: <b>${pl(ev.lim, "مربع")} باليوم</b> · ${ev.cd ? `${pl(ev.cd, "ثانية")} بين مربع ومربع` : "بدون انتظار"}</li><li>🔒 تنقفل: <b>${esc(dayLbl(ev.until))}</b></li>
      <li>🟩 <b>${nf(filled(b && b.c))}</b> مربع ملوّن من 1,600${n != null ? ` · 👥 ${pl(n, "طالب")} شاركوا` : ""}</li></ul>` : `<p class="muted">لوحة 40×40 تلوّنها الدفعة سوية لحد ليلة رأس السنة. الكادر بس يشوف منو لوّن أي مربع ويكدر يمسح.</p>`}
    <button class="btn primary" id="pz-open-adm" type="button">${ev ? "🎨 افتح اللوحة وأدوات الكادر" : "🚀 افتح اللوحة للدفعة"}</button></div>`;
  $("#pz-open-adm", el).onclick = async () => { await openPix(); setTimeout(() => { const a = B && $("#pz-adm", B); if (a) a.scrollIntoView({ block: "start", behavior: reduce() ? "auto" : "smooth" }); }, 400); };
}
export const _t = { phase, bday, mapEv, DEF, filled };
