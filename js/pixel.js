// 🧱 لوحة الدفعة 3D (طلب حسن 2026-12-11: «نسويها ممتعة أكثر و 3D» ← اختار «نبني طوابق»):
//  لوحة 40×40، كل مربع عمود مكعبات لحد 10 طوابق — الدفعة تبني سوية: ➕ مكعب فوق، 🎨 لون الفوق، ➖ شيل الفوق.
//  تدوّرها بإصبعك وتكبّرها، والمكعب ينزل بحركة وصوت، وشغل الدفعة يبين قدامك (كل 10 ثواني)، و«⏪ شلون انبنت» من أول مكعب.
//  كلها بـ Realtime Database (js/rt.js) — ما تصرف ولا قراءة من حصة Firestore. الحدود بالقواعد (.github/rtdb/fun.rules.json):
//  حركات باليوم، فاصل بين حركتين، القفل؛ وكل حركة بنفس الكتابة: العمود + سطر بالسجل (بدون أسماء) + «منو» (الكادر بس يقراها).
import { S, isStaff } from "./state.js";
import { $, $$, esc, toast, openSheet, pl, confirmClick } from "./ui.js";
import { rt, SV, denied } from "./rt.js";

export const N = 40;
// 16 لون (حرف hex لكل لون بالعمود): 0 أبيض … f بنفسجي
export const PAL = ["#FFFFFF", "#D4D7DC", "#6B7280", "#1A1A1A", "#F4A6C8", "#D7263D", "#8E1124", "#F08A24", "#D6B46C", "#F4E04D", "#7BC96F", "#2F9E6E", "#0B4D33", "#7FB8E6", "#1F5F8B", "#7B4FC4"];
const PN = ["أبيض", "رمادي فاتح", "رمادي", "أسود", "وردي", "أحمر", "عنّابي", "برتقالي", "ذهبي", "أصفر", "أخضر فاتح", "زمردي", "أخضر غامق", "سمائي", "أزرق", "بنفسجي"];
const HX = "0123456789abcdef";
const B0 = "pix/main";
const uid = () => (S.user && S.user.uid) || "";
const yNow = () => { const d = new Date(); return d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear(); };
const DEF = () => ({ on: true, lim: 20, cd: 30, until: Date.UTC(yNow(), 11, 31, 20, 59), H: 10 }); // 31/12 الساعة 11:59 بالليل (بغداد)
const bday = (t) => Math.floor((t + 108e5) / 864e5); // يوم بغداد (نفس حساب القواعد)
const KEY = () => "mucom50.pix3." + uid();
const C = () => { try { return JSON.parse(localStorage.getItem(KEY()) || "{}") || {}; } catch { return {}; } };
const put = (o) => { try { localStorage.setItem(KEY(), JSON.stringify({ ...C(), ...o })); } catch {} };
const reduce = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
const DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const nf = (n) => Number(n || 0).toLocaleString("en-US");
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8); // معرّف سطر السجل (بدون أي شي عن الطالب)
export function dayLbl(t, withTime = true) {
  const d = new Date(t), h = d.getHours(), hh = h % 12 || 12, mm = d.getMinutes();
  const part = h < 12 ? "الصبح" : h < 15 ? "الظهر" : h < 18 ? "العصر" : "بالليل";
  return `${DAYS[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}${withTime ? ` الساعة ${hh}${mm ? ":" + String(mm).padStart(2, "0") : ""} ${part}` : ""}`;
}

/* ---------- البيانات ---------- */
const mapCfg = (d) => (d && d.on != null ? { on: !!d.on, lim: +d.lim || 20, cd: d.cd == null ? 30 : +d.cd, until: +d.until || DEF().until, H: +d.H || 10 } : null);
// none = بعد ما انفتحت، off = موقّفة، open = تنبني هسة، locked = انقفلت (ذكرى)
export function phase(cfg, now = Date.now()) { return !cfg ? "none" : now >= cfg.until ? "locked" : !cfg.on ? "off" : "open"; }
export async function getCfg(force = false) {
  const c = C(), now = Date.now();
  if (!force && c.cfgAt && now - c.cfgAt < 10 * 6e4) return { cfg: c.cfg || null, pub: c.pub || {}, ok: c.ok !== false };
  try {
    const [cfg, pub] = await Promise.all([rt.get(`${B0}/cfg`), rt.get(`${B0}/pub`)]);
    const o = { cfg: mapCfg(cfg), pub: pub || {}, ok: true }; put({ cfg: o.cfg, pub: o.pub, ok: true, cfgAt: now }); return o;
  } catch (e) {
    if (denied(e)) { put({ ok: false, cfgAt: now - 8 * 6e4 }); return { cfg: null, pub: {}, ok: false }; } // مو بقائمة اللاعبين (بعد)
    return { cfg: c.cfg || null, pub: c.pub || {}, ok: c.ok !== false };
  }
}
// اللوحة كاملة (للسما بالألعاب النارية) — قراءة وحدة صغيرة من Realtime Database
let BRD = null;
export async function getBoard(maxAge = 0) {
  if (BRD && maxAge && Date.now() - BRD.got < maxAge) return BRD;
  const c = (await rt.get(`${B0}/c`)) || {}; BRD = { c, got: Date.now() }; return BRD;
}
const used = (m, now) => (m && m.d === bday(now) ? m.n : 0);
let VoxF = null;
async function loadVox() { if (!VoxF) { try { VoxF = (await import("./vox.js")).Vox; } catch { VoxF = null; } } return VoxF; }

/* ---------- 🔊 أصوات صغيرة (تتولّد بالمتصفح) ---------- */
let AC = null;
const sndOn = () => { try { return localStorage.getItem("mucom50.pix.snd") !== "0"; } catch { return true; } };
function ac() { if (!sndOn()) return null; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === "suspended") AC.resume(); } catch { return null; } return AC; }
function tone(f0, f1, dur, type = "sine", vol = 0.12) {
  const a = ac(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
const sfx = {
  add: (h) => { tone(330 * Math.pow(2, h / 12), 660 * Math.pow(2, h / 12), 0.16, "triangle", 0.14); setTimeout(() => tone(180, 90, 0.08, "sine", 0.18), 300); },
  paint: () => tone(1250, 1550, 0.06, "square", 0.04),
  del: () => tone(520, 140, 0.22, "sawtooth", 0.05),
  pick: () => tone(880, 990, 0.03, "sine", 0.03),
};

/* ---------- عرض بديل بدون WebGL (نادر): من فوق ---------- */
function Flat(cv, o) {
  let cols = {}, sel = null, ghost = null;
  const draw = () => {
    const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2), W = Math.round(r.width * d); if (!W) return;
    cv.width = cv.height = W; const g = cv.getContext("2d"), s = W / N;
    g.fillStyle = "#EEE9DF"; g.fillRect(0, 0, W, W);
    for (const k in cols) { const v = cols[k], [y, x] = k.split("_").map(Number); g.fillStyle = PAL[HX.indexOf(v[v.length - 1])]; g.fillRect(x * s, y * s, s, s); g.fillStyle = `rgba(0,0,0,${(0.25 - 0.25 * Math.min(1, v.length / 6)).toFixed(2)})`; g.fillRect(x * s, y * s, s, s); }
    if (sel) { const [y, x] = sel.split("_").map(Number); g.lineWidth = Math.max(2, s * 0.14); g.strokeStyle = "#0E1116"; g.strokeRect(x * s, y * s, s, s); if (ghost) { g.fillStyle = PAL[ghost.c]; g.globalAlpha = 0.6; g.fillRect(x * s + s * 0.25, y * s + s * 0.25, s * 0.5, s * 0.5); g.globalAlpha = 1; } }
  };
  cv.addEventListener("click", (e) => { const r = cv.getBoundingClientRect(), x = Math.floor(((e.clientX - r.left) / r.width) * N), y = Math.floor(((e.clientY - r.top) / r.height) * N); if (x >= 0 && y >= 0 && x < N && y < N) o.onPick({ k: `${y}_${x}`, x, z: y, y: 0 }); });
  return { setAll(c) { cols = { ...c }; draw(); }, setCol(k, v) { if (v) cols[k] = v; else delete cols[k]; draw(); }, sel(k) { sel = k; draw(); }, ghost(g) { ghost = g; draw(); }, view() {}, jump() {}, size: draw, spin() {}, setCam() {}, cam: () => ({ d: 20 }), screen: () => null, busy: () => false, destroy() {} };
}

/* ---------- الصفحة ---------- */
const ICON = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 6 40 15v18L24 42 8 33V15z" fill="#F4E04D"/><path d="M24 24 40 15v18L24 42z" fill="#D6B46C"/><path d="M24 24 8 15v18l16 9z" fill="#F08A24"/><path d="M24 6 40 15 24 24 8 15z" fill="#FFF3A8"/><path d="M24 6 40 15v18L24 42 8 33V15zM8 15l16 9 16-9M24 24v18" fill="none" stroke="#0E1116" stroke-opacity=".28" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
let B = null, st = null, V = null, iv = 0, tick = 0;
const alive = () => B && B.isConnected;
const shut = () => !alive() || !B.closest("#sheet-root.open");
function stop() { clearInterval(iv); clearInterval(tick); iv = tick = 0; if (st && st.rp) st.rp.stop = true; }
function done() { stop(); if (V) { try { V.destroy(); } catch {} V = null; } }

export async function openPix() {
  if (S.guest || !S.user) return toast("سجّل دخول بحسابك حتى تبني ويا الدفعة 🧱");
  done();
  B = openSheet(`<div class="pz-page" id="pz-page"><div class="pz-load">🧱</div></div>`, "full pz-sheet");
  const [{ cfg, pub, ok }, mine, c, last] = await Promise.all([
    getCfg(true),
    rt.get(`${B0}/u/${uid()}`).catch(() => null),
    rt.get(`${B0}/c`).catch(() => null),
    rt.get(`${B0}/l`, { orderBy: '"at"', limitToLast: "1" }).catch(() => null),
    loadVox(),
  ]);
  if (!alive()) return;
  const la = Object.values(last || {}).reduce((a, e) => Math.max(a, +e.at || 0), 0);
  st = { cfg, pub, ok, c: c || {}, mine: mine ? { d: +mine.d, n: +mine.n, t: +mine.t } : null, skew: 0, sel: null, col: Math.min(15, Math.max(0, C().col == null ? 9 : +C().col)), seen: new Set(), lastAt: la || Date.now() - 60e3, got: Date.now(), busy: false, rp: null };
  put({ seen: 1 });
  render();
}

function render() {
  stop(); if (V) { try { V.destroy(); } catch {} V = null; }
  const ph = phase(st.cfg), staff = isStaff(), page = $("#pz-page", B); if (!page) return;
  const head = `<header class="pz-hd"><span class="pz-ic">${ICON}</span><div><h2>لوحة الدفعة <small>3D</small></h2><p>كل مربع عمود مكعبات — نبني سوية شي يبقى ذكرى ✨</p></div></header>`;
  if (!st.ok || ph === "none" || (ph === "off" && !staff)) {
    page.innerHTML = `${head}<div class="pz-empty"><div class="pz-big">${ICON}</div>
      <b>${!st.ok ? "حسابك بعده ما انضاف للعبة ⏳" : ph === "none" ? "اللوحة بعدها ما انفتحت" : "اللوحة موقّفة هسة ⏸️"}</b>
      <p>${!st.ok ? "قائمة اللاعبين تتحدّث وحدها كل كم ساعة — ارجع بعد شوية." : ph === "none" ? "لوحة 40×40 كل مربع بيها عمود مكعبات لحد 10 طوابق — الدفعة تبني سوية لحد ليلة رأس السنة ✨" : "ترجع قريباً — والبناء محفوظ مثل ما هو."}</p></div>
      <div id="pz-adm"></div>`;
    if (staff) adminBox();
    return;
  }
  const lk = ph === "locked", ch = String((st.pub && st.pub.ch) || "").trim();
  page.innerHTML = `${head}
    ${ch && !lk ? `<div class="pz-ch"><b>🎯 تحدي اليوم</b><span>${esc(ch)}</span></div>` : ""}
    <div class="pz-st" id="pz-st" aria-live="polite"></div>
    <div class="pz-3d${lk ? " lk" : ""}" id="pz-3d">
      <canvas id="pz-cv" data-touch role="img" aria-label="لوحة الدفعة 3D — إصبع يدوّر، إصبعين يكبّر، ضغطة تختار"></canvas>
      <div class="pz-ov pz-ov-t"><button type="button" data-v="all" aria-label="شوف اللوحة كلها">🔭</button><button type="button" data-v="top" aria-label="من فوق">⬆️</button><button type="button" id="pz-snd" aria-label="الصوت">${sndOn() ? "🔊" : "🔇"}</button></div>
      <div class="pz-ov pz-ov-b"><button type="button" data-z="-1" aria-label="بعّد">−</button><button type="button" data-z="1" aria-label="قرّب">+</button></div>
      <div class="pz-hint" id="pz-hint">${C().hinted ? "" : "👆 اضغط على مكان · إصبع يدوّر · إصبعين يكبّر"}</div>
      <div class="pz-live" id="pz-live" aria-live="polite"></div>
      <div class="pz-rp" id="pz-rp" hidden><div class="pz-rp-h"><b>⏪ شلون انبنت</b><span id="pz-rp-d"></span><button type="button" id="pz-rp-x">⏹ وقّف</button></div><i><u id="pz-rp-bar"></u></i></div>
    </div>
    <div class="pz-pick" id="pz-pick"></div>
    ${lk ? "" : `<div class="pz-pal" id="pz-pal" role="radiogroup" aria-label="الألوان">${PAL.map((c, i) => `<button type="button" class="pz-sw" data-c="${i}" style="--c:${c}" role="radio" aria-checked="${i === st.col}" aria-label="${PN[i]}" title="${PN[i]}"></button>`).join("")}</div>
    <div class="pz-acts"><button class="btn pz-go" id="pz-add" type="button"></button><div class="pz-acts2"><button class="btn" id="pz-paint" type="button">🎨 لوّن الفوق</button><button class="btn" id="pz-del" type="button">➖ شيل الفوق</button></div></div>`}
    <div class="pz-meta" id="pz-meta"></div>
    <div class="pz-row2"><button class="btn" type="button" id="pz-replay">⏪ شلون انبنت</button><button class="btn" type="button" id="pz-shot">📸 صورة 3D</button></div>
    <details class="pz-how"${C().how ? "" : " open"}><summary>شلون تلعب؟</summary><ul>
      <li>اضغط على مكان باللوحة (تقرّب وحدها)، اختار لون، واضغط <b>«➕ ضيف مكعب»</b> — المكعب ينزل فوق العمود 🧱</li>
      <li>تكدر تعلّي العمود لحد ${pl(st.cfg.H, "طابق")}، وتلوّن المكعب اللي فوق أو تشيله.</li>
      <li>كل واحد عنده <b>${pl(st.cfg.lim, "حركة")} باليوم</b>، وبين حركة وحركة ${st.cfg.cd ? pl(st.cfg.cd, "ثانية") : "ماكو انتظار"} — حتى الكل يلحك.</li>
      <li>إصبع وحد يدوّر اللوحة، إصبعين يقرّبون ويحرّكون، و🔭 يرجّعك للوحة كلها.</li>
      <li>اسمك ما يطلع للطلاب. الكادر بس يكدر يشوف منو حط آخر مكعب (حتى ينشال أي شي مو لطيف).</li>
      <li>اللوحة تنقفل <b>${esc(dayLbl(st.cfg.until))}</b> وتصير ذكرى للدفعة — وتطلع بالسما ليلة رأس السنة 🎆</li>
    </ul></details>
    <div id="pz-adm"></div>`;
  const cv = $("#pz-cv", page), o = { N, H: st.cfg.H, pal: PAL, onPick, onLost: () => toast("الرسم وقف — سد اللوحة وافتحها مرة ثانية", "err") };
  let v = null; try { v = VoxF ? VoxF(cv, o) : null; } catch (e) { console.warn("vox", e); }
  V = v || Flat(cv, o);
  V.setAll(st.c); V.view("front"); V.jump();
  bind(page);
  ui();
  if (staff) adminBox();
  if (!lk) startPoll();
}

function onPick(h) {
  if (!st || (st.rp && !st.rp.stop)) return;
  st.sel = h.k; V.sel(h.k); V.ghost(phase(st.cfg) === "open" ? { c: st.col, mode: "add" } : null);
  if (V.cam().d > 32) V.view("focus", h.k);
  sfx.pick();
  if (!C().hinted) { put({ hinted: 1 }); const x = $("#pz-hint", B); if (x) x.textContent = ""; }
  ui();
}
const now = () => Date.now() + (st ? st.skew : 0);
function cdLeft() { const m = st.mine; return m && m.t ? Math.max(0, m.t + st.cfg.cd * 1000 + 800 - now()) : 0; }
function ui() {
  if (!alive() || !st) return;
  const ph = phase(st.cfg, now()), cfg = st.cfg; if (!cfg) return;
  const rem = Math.max(0, cfg.lim - used(st.mine, now())), cd = cdLeft();
  const sEl = $("#pz-st", B);
  if (sEl) {
    sEl.className = "pz-st" + (ph !== "open" ? " lk" : rem ? "" : " done");
    sEl.innerHTML = ph === "locked" ? `<span class="pz-msg">🔒 <b>اللوحة انقفلت</b> — هاي بناية الدفعة ✨</span>`
      : ph === "off" ? `<span class="pz-msg">⏸️ <b>اللوحة موقّفة هسة</b> <small>(للكادر: تشوفها وتعدّلها)</small></span>`
      : `<span class="pz-left"><b>${rem}</b><small>/${cfg.lim}</small></span><span>${rem ? "حركة باقيلك اليوم" : "خلصت حركات اليوم — ارجع باچر 🌙"}<small>تنقفل ${esc(dayLbl(cfg.until))}</small></span>`;
  }
  const pick = $("#pz-pick", B);
  if (pick) {
    if (!st.sel) pick.innerHTML = ph === "open" ? `<span class="muted">👆 اضغط على مكان باللوحة حتى تبني</span>` : "";
    else { const [y, x] = st.sel.split("_").map(Number), v = st.c[st.sel] || ""; pick.innerHTML = `<b>العمود ${x + 1} · ${y + 1}</b><span>${v ? `${pl(v.length, "طابق")} · الفوق ${PN[HX.indexOf(v[v.length - 1])]}` : "فارغ"}</span>`; }
  }
  const add = $("#pz-add", B), paint = $("#pz-paint", B), del = $("#pz-del", B);
  if (add) {
    const v = st.sel ? st.c[st.sel] || "" : "", top = v ? HX.indexOf(v[v.length - 1]) : -1, rp = st.rp && !st.rp.stop;
    let t = "➕ ضيف مكعب", off = false;
    if (st.busy) { t = "…"; off = true; }
    else if (rp) { t = "⏪ دا يعرض شلون انبنت"; off = true; }
    else if (ph !== "open") { t = ph === "off" ? "⏸️ موقّفة" : "🔒 انقفلت"; off = true; }
    else if (!rem) { t = "✓ خلصت حركات اليوم"; off = true; }
    else if (!st.sel) { t = "اختار مكان باللوحة 👆"; off = true; }
    else if (cd) { t = `⏳ الحركة الجاية بعد ${Math.max(1, Math.ceil((cd - 800) / 1000))} ث`; off = true; }
    else if (v.length >= cfg.H) { t = `العمود وصل ${pl(cfg.H, "طابق")} (الحد)`; off = true; }
    add.textContent = t; add.disabled = off; add.style.setProperty("--c", PAL[st.col]);
    add.classList.toggle("dark", [2, 3, 6, 12, 14, 15].includes(st.col));
    const blocked = st.busy || rp || ph !== "open" || !rem || !st.sel || cd;
    if (paint) paint.disabled = !!(blocked || !v || top === st.col);
    if (del) del.disabled = !!(blocked || !v);
  }
  const meta = $("#pz-meta", B);
  if (meta) {
    const p = st.pub || {}, blocks = Object.values(st.c).reduce((a, v) => a + String(v).length, 0), age = Math.round((Date.now() - st.got) / 1000);
    meta.innerHTML = `<span>🧱 ${nf(blocks)} مكعب${p.p ? ` · 👥 ${nf(p.p)} بنوا` : ""}</span>${ph === "locked" ? "" : `<button type="button" id="pz-re" aria-label="حدّث">↻ ${age < 12 ? "حيّة" : `قبل ${age < 60 ? pl(age, "ثانية") : pl(Math.round(age / 60), "دقيقة")}`}</button>`}`;
    const re = $("#pz-re", meta); if (re) re.onclick = () => poll(true);
  }
}
function bind(page) {
  $$(".pz-ov [data-v]", page).forEach((b) => { b.onclick = () => V.view(b.dataset.v); });
  $$(".pz-ov [data-z]", page).forEach((b) => { b.onclick = () => { const c = V.cam(); V.setCam({ d: Math.max(7, Math.min(140, c.d * (+b.dataset.z > 0 ? 0.72 : 1.38))) }); }; });
  $("#pz-snd", page).onclick = (e) => { const on = !sndOn(); try { localStorage.setItem("mucom50.pix.snd", on ? "1" : "0"); } catch {} e.currentTarget.textContent = on ? "🔊" : "🔇"; };
  $$(".pz-sw", page).forEach((b) => { b.onclick = () => { st.col = +b.dataset.c; put({ col: st.col }); $$(".pz-sw", page).forEach((x) => x.setAttribute("aria-checked", String(x === b))); if (st.sel && phase(st.cfg) === "open") V.ghost({ c: st.col, mode: "add" }); ui(); }; });
  const a = $("#pz-add", page), p = $("#pz-paint", page), d = $("#pz-del", page);
  if (a) a.onclick = () => move("add");
  if (p) p.onclick = () => move("paint");
  if (d) d.onclick = () => move("del");
  $("#pz-replay", page).onclick = replay;
  $("#pz-shot", page).onclick = (e) => savePng(e.currentTarget);
  const how = $(".pz-how", page); if (how) how.addEventListener("toggle", () => { if (!how.open) put({ how: 1 }); });
}
let rzT = 0;
addEventListener("resize", () => { if (!alive() || !V) return; clearTimeout(rzT); rzT = setTimeout(() => V && V.size(), 120); });
document.addEventListener("visibilitychange", () => { if (iv && alive() && st && !document.hidden && Date.now() - st.got > 10e3) poll(); });

/* ---------- الحركة: ➕ مكعب فوق · 🎨 لون الفوق · ➖ شيل الفوق ---------- */
async function move(kind) {
  const k = st.sel; if (!k || st.busy || phase(st.cfg, now()) !== "open") return;
  const old = st.c[k] || "", col = HX[st.col], t = now(), m = st.mine, n = used(m, t);
  if (n >= st.cfg.lim || cdLeft()) return ui();
  let v = old, pre;
  if (kind === "add") { if (old.length >= st.cfg.H) return; v = old + col; }
  else if (kind === "paint") { if (!old || old[old.length - 1] === col) return; v = old.slice(0, -1) + col; pre = "_" + old.slice(0, -1); }
  else { if (!old) return; v = old.slice(0, -1); pre = "_" + old.slice(0, -1); }
  const lid = rid(), me = uid();
  const up = { [`c/${k}`]: v || null, [`w/${k}`]: me, [`l/${lid}`]: { k, ...(v ? { v } : {}), at: SV.ts }, "pub/m": SV.inc(1),
    [`u/${me}`]: { d: bday(t), n: n + 1, t: SV.ts, k, lid, ...(pre != null ? { pre } : {}) } };
  if (!m) up["pub/p"] = SV.inc(1);
  // نبينها هسة (بدون انتظار السيرفر) — وإذا انرفضت ترجع مثل ما چانت
  st.busy = true; st.seen.add(lid); if (v) st.c[k] = v; else delete st.c[k];
  V.setCol(k, v, kind); if (kind === "add") sfx.add(v.length); else if (kind === "paint") sfx.paint(); else sfx.del();
  try { navigator.vibrate && navigator.vibrate(12); } catch {}
  if (kind === "add") pop(k, v.length);
  ui();
  try {
    const r = await rt.patch(B0, up);
    const srv = r && r[`u/${me}`] && +r[`u/${me}`].t; if (srv) st.skew = srv - Date.now();
    st.mine = { d: bday(srv || t), n: n + 1, t: srv || t }; put({ built: 1 });
    st.pub = { ...st.pub, m: (+((st.pub || {}).m) || 0) + 1, ...(!m ? { p: (+((st.pub || {}).p) || 0) + 1 } : {}) };
    if (kind === "add" && v.length === st.cfg.H) toast(`🏆 العمود وصل ${pl(st.cfg.H, "طابق")}!`);
  } catch (e) {
    if (old) st.c[k] = old; else delete st.c[k];
    V.setCol(k, old, "");
    if (denied(e)) {
      const [cf, mine, colNow, mem] = await Promise.all([getCfg(true), rt.get(`${B0}/u/${me}`).catch(() => null), rt.get(`${B0}/c/${k}`).catch(() => undefined), rt.get(`mem/${me}`).catch(() => null)]);
      st.cfg = cf.cfg || st.cfg; st.pub = cf.pub || st.pub; st.mine = mine ? { d: +mine.d, n: +mine.n, t: +mine.t } : st.mine;
      const ph = phase(st.cfg, now());
      let msg = "ما انحسبت — جرّب مرة ثانية";
      if (!cf.ok || (!mem && !isStaff())) msg = "حسابك بعده ما انضاف للعبة ⏳ — ينضاف خلال ساعات";
      else if (ph !== "open") msg = ph === "locked" ? "🔒 اللوحة انقفلت" : "⏸️ اللوحة موقّفة هسة";
      else if (used(st.mine, now()) >= st.cfg.lim) msg = "✓ خلصت حركات اليوم — ارجع باچر 🌙";
      else if (cdLeft()) msg = "⏳ استنى شوية بين حركة وحركة";
      else if (colNow !== undefined && (colNow || "") !== old) { msg = "واحد من الدفعة غيّر هذا العمود هسة — شوفه وجرّب مرة ثانية"; if (colNow) st.c[k] = colNow; else delete st.c[k]; V.setCol(k, colNow || "", "paint"); }
      toast(msg, "err");
      if (ph !== "open") { st.busy = false; return render(); }
    } else toast("النت ضعيف وما وصلت — جرّب مرة ثانية", "err");
  }
  st.busy = false; ui();
}
function pop(k, h) { // فقاعة «+1» فوق المكعب
  if (reduce() || !V.screen) return;
  const [z, x] = k.split("_").map(Number), p = V.screen(x, h + 0.6, z), box = $("#pz-3d", B); if (!p || !box) return;
  const r = box.getBoundingClientRect(), d = document.createElement("i");
  d.className = "pz-plus"; d.textContent = "+1"; d.style.cssText = `left:${p.x - r.left}px;top:${p.y - r.top}px`;
  box.appendChild(d); setTimeout(() => d.remove(), 900);
}

/* ---------- حيّة: حركات الدفعة كل 10 ثواني (السجل من آخر وقت بس) + الأرقام كل دقيقة + اللوحة كاملة كل 10 دقايق ---------- */
async function poll(manual = false) {
  if (!alive() || !st || (st.rp && !st.rp.stop)) return;
  if (manual && Date.now() - st.got < 3000) return;
  try {
    const L = (await rt.get(`${B0}/l`, { orderBy: '"at"', startAt: String(Math.max(0, st.lastAt - 2500)) })) || {};
    const E = Object.entries(L).filter(([id]) => !st.seen.has(id)).map(([id, e]) => ({ id, ...e })).sort((a, b) => a.at - b.at);
    let n = 0;
    for (const e of E) {
      st.seen.add(e.id); st.lastAt = Math.max(st.lastAt, +e.at || 0);
      if (!e.k || typeof e.k !== "string") continue;
      const old = st.c[e.k] || "", v = e.v || ""; if (old === v) continue;
      if (v) st.c[e.k] = v; else delete st.c[e.k];
      V.setCol(e.k, v, v.length > old.length ? "add" : v.length < old.length ? "del" : "paint"); n++;
    }
    if (n) { const el = $("#pz-live", B); if (el) { el.textContent = `🧱 +${n} من الدفعة`; el.classList.remove("on"); void el.offsetWidth; el.classList.add("on"); } }
    st.got = Date.now();
    if (manual || Date.now() - (st.pubAt || 0) > 60e3) { st.pubAt = Date.now(); const o = await getCfg(true); if (o.cfg) { const ph0 = phase(st.cfg); st.cfg = o.cfg; st.pub = o.pub; if (phase(st.cfg) !== ph0) return render(); } }
    if (!st.fullAt) st.fullAt = Date.now();
    else if (Date.now() - st.fullAt > 10 * 6e4) {
      st.fullAt = Date.now(); const c = (await rt.get(`${B0}/c`)) || {};
      if (JSON.stringify(c) !== JSON.stringify(st.c)) { st.c = c; V.setAll(c); }
    }
  } catch {}
  ui();
}
function startPoll() {
  stop();
  iv = setInterval(() => { if (shut()) return done(); if (!document.hidden) poll(); }, 10e3);
  tick = setInterval(() => { if (shut()) return done(); if (st && phase(st.cfg) === "open" && now() >= st.cfg.until) return render(); ui(); }, 1000);
}

/* ---------- ⏪ شلون انبنت: من أول مكعب لهسة (السجل كله مرة وحدة) ---------- */
async function replay() {
  if (!st || (st.rp && !st.rp.stop)) return;
  const btn = $("#pz-replay", B); if (btn) { btn.disabled = true; btn.textContent = "…"; }
  let L = {}; try { L = (await rt.get(`${B0}/l`)) || {}; } catch { toast("ما گدرت أجيب السجل — جرّب بعد شوية", "err"); }
  if (btn) { btn.disabled = false; btn.textContent = "⏪ شلون انبنت"; }
  const E = Object.values(L).filter((e) => e && typeof e.k === "string").sort((a, b) => a.at - b.at);
  if (!E.length) return toast("بعد ماكو حركات حتى نعرضها 🙂");
  const virt = {}; for (const e of E) virt[e.k] = e.v || "";
  const base = {}; for (const k in st.c) if (!(k in virt)) base[k] = st.c[k]; // اللي قبل السجل (اللوحة القديمة)
  const rp = (st.rp = { stop: false }), box = $("#pz-rp", B), bar = $("#pz-rp-bar", B), dl = $("#pz-rp-d", B);
  box.hidden = false; $("#pz-3d", B).classList.add("rp"); V.sel(null); V.ghost(null); st.sel = null; ui();
  V.setAll(base); V.view("all"); V.spin(0.16);
  const T = Math.max(6000, Math.min(45000, E.length * 70)), t0 = performance.now(), cur = { ...base };
  let i = 0;
  await new Promise((res) => {
    $("#pz-rp-x", B).onclick = () => { rp.stop = true; rp.cut = true; };
    const step = () => {
      if (rp.stop || !alive()) return res();
      const k = Math.min(1, (performance.now() - t0) / T), upto = Math.floor(k * E.length);
      let n = 0;
      while (i < upto) { const e = E[i++], old = cur[e.k] || "", v = e.v || ""; if (v) cur[e.k] = v; else delete cur[e.k]; V.setCol(e.k, v, n < 6 ? (v.length > old.length ? "add" : v.length < old.length ? "del" : "paint") : ""); n++; }
      if (n && i % 7 === 0) tone(500 + (i % 12) * 40, 700 + (i % 12) * 40, 0.04, "triangle", 0.035);
      bar.style.width = `${(k * 100).toFixed(1)}%`; const e = E[Math.max(0, i - 1)]; dl.textContent = e ? dayLbl(e.at) : "";
      if (k >= 1) return setTimeout(res, 900);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
  rp.stop = true; if (!alive()) return;
  box.hidden = true; $("#pz-3d", B).classList.remove("rp"); V.spin(0); V.setAll(st.c); V.view("front");
  if (!rp.cut) toast("هاي لوحتنا لهسة 🤍");
  ui();
}

/* ---------- 📸 صورة 3D للذكرى ---------- */
export async function savePng(btn) {
  const t0 = btn ? btn.textContent : ""; if (btn) { btn.disabled = true; btn.textContent = "…"; }
  let vx = null;
  try {
    const c = st && st.c ? st.c : (await getBoard()).c;
    const W = 1080, Hh = 1350, S3 = 1080, cv3 = document.createElement("canvas"), VoxM = await loadVox();
    vx = VoxM ? VoxM(cv3, { N, H: (st && st.cfg && st.cfg.H) || 10, pal: PAL, w: S3, h: S3, keep: true, still: true }) : null;
    if (!vx) throw new Error("webgl");
    vx.setAll(c); vx.view("front"); vx.jump(); vx.render();
    const out = document.createElement("canvas"); out.width = W; out.height = Hh; const g = out.getContext("2d");
    try { await Promise.all([document.fonts.load('700 64px "IBM Plex Sans Arabic"'), document.fonts.load('500 28px "IBM Plex Sans Arabic"')]); } catch {}
    const gr = g.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, "#DCEAF4"); gr.addColorStop(1, "#F6F1E8"); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
    g.drawImage(cv3, 0, 150, S3, S3);
    g.textAlign = "center"; g.direction = "rtl"; g.fillStyle = "#0E1116"; g.font = '700 66px "IBM Plex Sans Arabic", sans-serif'; g.fillText("لوحة الدفعة", W / 2, 112);
    g.direction = "ltr"; g.fillStyle = "#7A808A"; g.font = "500 26px Georgia, serif"; g.fillText(`M U C O M   5 0   ·   ${yNow()}`, W / 2, 160);
    const blocks = Object.values(c).reduce((a, v) => a + String(v).length, 0);
    g.direction = "rtl"; g.fillStyle = "#3A404A"; g.font = '500 32px "IBM Plex Sans Arabic", sans-serif'; g.fillText(`🧱 ${nf(blocks)} مكعب · بنتها دفعتنا سوية 🤍`, W / 2, Hh - 70);
    const blob = await new Promise((r) => out.toBlob(r, "image/png"));
    const f = new File([blob], "MUCOM50-Batch-Build-3D.png", { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: "لوحة الدفعة — MUCOM 50" }); return; } catch (e) { if (e && e.name === "AbortError") return; } }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = f.name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  } catch { toast("ما گدرت أسوّي الصورة — جرّب مرة ثانية", "err"); }
  finally { if (vx) vx.destroy(); if (btn) { btn.disabled = false; btn.textContent = t0; } }
}

/* ---------- 🛠️ الكادر: الفتح والإعدادات، تحدي اليوم، منو حط آخر مكعب، تفريغ عمود، تحديث قائمة اللاعبين ---------- */
const toLocal = (t) => { const d = new Date(t - new Date(t).getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };
async function kickSync() {
  try {
    if (S.api.demo) return true;
    const cfg = (await S.api.get("config/private")) || {}, t = (cfg.ghDispatch || "").trim(); if (!t) return false;
    const r = await fetch("https://api.github.com/repos/MUCOM50/mucom50.github.io/actions/workflows/fun-sync.yml/dispatches", { method: "POST", headers: { Authorization: `Bearer ${t}`, Accept: "application/vnd.github+json" }, body: JSON.stringify({ ref: "main", inputs: { force: true } }) });
    return r.ok;
  } catch { return false; }
}
function adminBox() {
  const el = $("#pz-adm", B); if (!el) return;
  const cfg = st.cfg, d = cfg || DEF(), ch = String((st.pub && st.pub.ch) || "");
  el.innerHTML = `<div class="pz-adm"><b class="pz-adm-h">🛠️ للكادر</b>
    ${cfg ? `<div class="pz-adm-row"><button class="btn" type="button" id="pz-who">👀 منو حط آخر مكعب بالعمود المختار؟</button><button class="btn danger" type="button" id="pz-wipe">🧽 فرّغ العمود المختار</button></div>
      <p class="pz-who" id="pz-who-o" aria-live="polite"></p>
      <form class="pz-set" id="pz-chf"><label><span>🎯 تحدي اليوم</span><input name="ch" maxlength="140" value="${esc(ch)}" placeholder="مثلاً: ابنوا شجرة كريسماس 🎄"></label><button class="btn" type="submit">نشر التحدي</button></form>` : ""}
    <form class="pz-set" id="pz-set">
      <label class="pz-on"><input type="checkbox" name="on" ${d.on ? "checked" : ""}> <span>اللوحة مفتوحة للبناء</span></label>
      <label><span>🧱 حركات كل طالب باليوم</span><input name="lim" type="number" min="1" max="500" value="${d.lim}"></label>
      <label><span>⏳ ثواني بين حركة وحركة</span><input name="cd" type="number" min="0" max="3600" value="${d.cd}"></label>
      <label><span>🏢 أعلى عمود (طوابق)</span><input name="H" type="number" min="1" max="16" value="${d.H}"></label>
      <label><span>🔒 تنقفل</span><input name="until" type="datetime-local" value="${toLocal(d.until)}"></label>
      <button class="btn primary" type="submit">${cfg ? "💾 احفظ" : "🚀 افتح اللوحة للدفعة"}</button>
    </form>
    <button class="btn" type="button" id="pz-sync">🔄 حدّث قائمة اللاعبين هسة</button>
    <p class="muted small">اللاعبين = طلاب الدفعة المقبولين، تتحدّث وحدها كل 3 ساعات. اللوحة كلها بـ Realtime Database — ما تصرف من حصة Firestore.</p></div>`;
  $("#pz-set", el).onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target, btn = f.querySelector("button[type=submit]"), until = new Date(f.until.value).getTime();
    if (!(until > 0)) return toast("اختار وقت القفل", "err");
    const o = { on: f.on.checked, lim: Math.max(1, Math.min(500, Math.round(+f.lim.value || 20))), cd: Math.max(0, Math.min(3600, Math.round(+f.cd.value || 0))), H: Math.max(1, Math.min(16, Math.round(+f.H.value || 10))), until, by: uid(), at: SV.ts };
    btn.disabled = true;
    try { await rt.put(`${B0}/cfg`, o); toast(cfg ? "انحفظ ✓" : "انفتحت اللوحة للدفعة 🧱"); const x = await getCfg(true); st.cfg = x.cfg; st.pub = x.pub; st.ok = x.ok; render(); }
    catch (er) { toast(denied(er) ? "ما انحفظ — حسابك بعده ما بقائمة الكادر باللعبة (اضغط 🔄 وانتظر دقيقة)" : "ما انحفظ — تأكد من النت", "err"); btn.disabled = false; }
  };
  const chf = $("#pz-chf", el);
  if (chf) chf.onsubmit = async (e) => {
    e.preventDefault(); const v = e.target.ch.value.trim().slice(0, 140);
    try { await rt.patch(`${B0}/pub`, { ch: v || null, chAt: SV.ts }); st.pub = { ...st.pub, ch: v }; toast(v ? "التحدي انشر 🎯" : "التحدي انشال"); render(); } catch { toast("ما انحفظ", "err"); }
  };
  const who = $("#pz-who", el);
  if (who) who.onclick = async () => {
    const o = $("#pz-who-o", el); if (!st.sel) { o.textContent = "اختار عمود من اللوحة أول 👆"; return; }
    o.textContent = "…";
    try {
      const w = await rt.get(`${B0}/w/${st.sel}`); if (!w) { o.textContent = "محد بنى بهذا العمود بعد"; return; }
      const p = await S.api.get(`users/${w}`).catch(() => null), nm = p ? String(p.officialName || p.name || "").trim() : "";
      o.innerHTML = `آخر واحد غيّره: <b>${esc(nm || "حساب ما ينقرا")}</b>${p && p.subgroup ? ` · ${esc(p.subgroup)}` : ""}`;
    } catch (er) { o.textContent = denied(er) ? "حسابك بعده ما بقائمة الكادر باللعبة" : "ما گدرت أجيب الاسم هسة"; }
  };
  const wipe = $("#pz-wipe", el);
  if (wipe) confirmClick(wipe, async () => {
    const k = st.sel; if (!k || !st.c[k]) return toast("اختار عمود بيه مكعبات", "err");
    const lid = rid();
    try { await rt.patch(B0, { [`c/${k}`]: null, [`l/${lid}`]: { k, at: SV.ts } }); st.seen.add(lid); delete st.c[k]; V.setCol(k, "", "del"); toast("العمود تفرّغ ✓"); ui(); }
    catch { toast("ما انمسح — تأكد من النت", "err"); }
  }, "متأكد؟ كل مكعبات العمود تنشال");
  $("#pz-sync", el).onclick = async (e) => { const b = e.currentTarget; b.disabled = true; const ok = await kickSync(); toast(ok ? "انطلب التحديث — خلال دقيقة أو دقيقتين ✓" : "ما گدرت أطلب التحديث (رمز التشغيل الفوري مو موجود)", ok ? "" : "err"); setTimeout(() => { b.disabled = false; }, 60e3); };
}

/* ---------- 🎄 مربع ببطاقة الأعياد + قسم بالإدارة ---------- */
export async function xmTile(card) {
  if (!card || S.guest || card.querySelector("#xf-pix")) return;
  const { cfg, ok } = await getCfg(), ph = phase(cfg), staff = isStaff();
  if ((!ok || ph === "none" || ph === "off") && !staff) return;
  const row = card.querySelector(".xf-row"); if (!row || card.querySelector("#xf-pix")) return;
  const last = cfg && ph === "open" && cfg.until - Date.now() < 864e5;
  const sub = !ok ? "⏳ قائمة اللاعبين تتحدّث" : ph === "none" ? "⚙️ افتح اللوحة (للكادر)" : ph === "off" ? "⏸️ موقّفة · للكادر" : ph === "locked" ? "🖼️ انقفلت — شوف بناية الدفعة"
    : last ? "⏰ آخر يوم! تنقفل الليلة" : !C().built ? "ابني ويا الدفعة 3D · جديد ✨" : "كمّل البناء ويا الدفعة 🧱";
  row.insertAdjacentHTML("beforeend", `<button class="xf-b xf-pz" id="xf-pix" type="button"><i>🧱</i><span><b>لوحة الدفعة 3D</b><small>${esc(sub)}</small></span>${ph === "open" && !C().seen ? `<b class="xf-dot" aria-hidden="true"></b>` : ""}</button>`);
  card.querySelector("#xf-pix").onclick = () => openPix();
}
export async function secPix(el) {
  if (!el) return;
  const { cfg, pub, ok } = await getCfg(true), ph = phase(cfg);
  const stt = !ok ? "⏳ حسابك بعده ما بقائمة اللعبة" : { none: "ما انفتحت بعد", off: "⏸️ موقّفة", open: "🧱 مفتوحة للبناء", locked: "🔒 انقفلت — ذكرى" }[ph];
  el.innerHTML = `<div class="card pz-sec"><div class="pz-sec-h"><span class="pz-ic">${ICON}</span><div><b>لوحة الدفعة 3D</b><small>${esc(stt)}</small></div></div>
    ${cfg ? `<ul class="pz-sec-l"><li>🧱 كل طالب: <b>${pl(cfg.lim, "حركة")} باليوم</b> · ${cfg.cd ? `${pl(cfg.cd, "ثانية")} بين حركة وحركة` : "بدون انتظار"} · لحد ${pl(cfg.H, "طابق")}</li><li>🔒 تنقفل: <b>${esc(dayLbl(cfg.until))}</b></li>
      <li>📊 ${nf((pub || {}).m)} حركة من ${nf((pub || {}).p)} طالب${(pub || {}).ch ? ` · 🎯 ${esc(pub.ch)}` : ""}</li></ul>` : `<p class="muted">لوحة 40×40 كل مربع عمود مكعبات — الدفعة تبني سوية لحد ليلة رأس السنة. ما تصرف من حصة Firestore.</p>`}
    <button class="btn primary" id="pz-open-adm" type="button">${cfg ? "🧱 افتح اللوحة وأدوات الكادر" : "🚀 افتح اللوحة للدفعة"}</button></div>`;
  $("#pz-open-adm", el).onclick = async () => { await openPix(); setTimeout(() => { const a = B && $("#pz-adm", B); if (a) a.scrollIntoView({ block: "start", behavior: reduce() ? "auto" : "smooth" }); }, 500); };
}
export const _t = { phase, bday, mapCfg, DEF };
