// ⚡ الزون — المرحلة 3: التحفيز (كله محسوب بالتلفون من بيانات الزون — صفر قراءات)
//  • نقاط الزون XP: من التركيز الفعلي والاستذكار الصح والإتقان — مو من فتح التطبيق
//  • الرتب بمصطلحات الطلاب: توّه بلّش → مداوم → بصّام → دافور → سچاچ → السچاچ الأعظم
//  • بطاقة تجميد وحدة بالأسبوع: يوم مرض ما يكسر السلسلة
//  • الأوسمة: مخفية لحد ما تنفتح
//  • ملخص الأسبوع: بطاقة فخمة تنحفظ صورة وتنشر ستوري
import { $, $$, esc, toast, openSheet } from "./ui.js";
import * as Z from "./zonecore.js";
import { zi } from "./zicons.js";
import { S } from "./state.js";
import { INC, NOW } from "./data.js";

const DAY = 864e5;
export const RANKS = [
  { k: "intern", n: "توّه بلّش", ar: "أول الطريق", xp: 0 },
  { k: "resident", n: "مداوم", ar: "صار يجي للزون", xp: 300 },
  { k: "registrar", n: "بصّام", ar: "يحفظ ويطلّع", xp: 1200 },
  { k: "specialist", n: "دافور", ar: "الملزمة ما تطلع من إيده", xp: 3000 },
  { k: "consultant", n: "سچاچ", ar: "مستوى ثاني", xp: 6000 },
  { k: "professor", n: "السچاچ الأعظم", ar: "ماكو فوگه", xp: 12000, streak: 30 }   // k ثابتة (حتى ما تتأثر البيانات المحفوظة) — الاسم بس تغيّر
];
// XP = دقيقة تركيز (1) + كل قسم قيّمته بالاستذكار (2) + كل قسم تذكّرته (3) + كل محاضرة متقنة ≥80% (25) + نتيجة الفايفا (÷10)
export function xpOf(z = Z.zone()) {
  let sec = 0, ok = 0, mast = 0, viva = 0;
  for (const r of Object.values(z.rec || {})) {
    if (!r) continue;
    const v = Object.values(r.s || {}); sec += v.length; ok += v.filter((x) => x === 1).length;
    if (r.p != null && r.p >= 0.8) mast++;
    if (r.viva) viva += r.viva / 10;
  }
  const parts = { focus: Math.floor((z.secs || 0) / 60), graded: sec * 2, recalled: ok * 3, mastered: mast * 25, viva: Math.round(viva) };
  return { total: Object.values(parts).reduce((a, b) => a + b, 0), parts, mast, sec, ok };
}
export function rankOf(xp, streak = Z.streak()) {
  let i = 0; RANKS.forEach((r, n) => { if (xp >= r.xp && (!r.streak || streak >= r.streak)) i = n; });
  const cur = RANKS[i], nx = RANKS[i + 1] || null;
  const pct = nx ? Math.min(100, Math.round(((xp - cur.xp) / (nx.xp - cur.xp)) * 100)) : 100;
  return { i, cur, nx, pct };
}

/* ---------- الأسبوع (يبدي الجمعة) وبطاقة التجميد ---------- */
export function weekStart(t = Date.now()) { const d = new Date(Z.sod(t)); const back = (d.getDay() - 5 + 7) % 7; return Z.sod(d.getTime() - back * DAY); }
export const weekKey = (t) => Z.dayKey(weekStart(t));
// إذا البارحة ما درست بس اللي قبلها چان يوم دراسة: نستخدم بطاقة التجميد تلقائياً (وحدة بالأسبوع)
export function autoFreeze() {
  const z = Z.zone(), y = Z.sod() - DAY, k = Z.dayKey(y), wk = weekKey();
  z.frozen = z.frozen || {};
  if (z.frozen[k] || Z.daySecs(y) >= Z.STREAK_SECS || z.freezeWk === wk) return false;
  const before = y - DAY;
  if (Z.daySecs(before) < Z.STREAK_SECS && !z.frozen[Z.dayKey(before)]) return false;
  z.frozen[k] = 1; z.freezeWk = wk; Z.save();
  return true;
}

/* ---------- الأوسمة ---------- */
const BADGES = [
  { k: "first", i: "⚡", n: "أول جلسة", d: "درست 25 دقيقة بيوم واحد", ok: (c) => Object.values(c.z.days).some((s) => s >= 1500) },
  { k: "week", i: "🔥", n: "أسبوع نار", d: "سلسلة 7 أيام", ok: (c) => c.streak >= 7 },
  { k: "month", i: "🛡️", n: "شهر حديد", d: "سلسلة 30 يوم", ok: (c) => c.streak >= 30 },
  { k: "s100", i: "🧠", n: "100 قسم", d: "قيّمت 100 قسم بالاستذكار", ok: (c) => c.x.sec >= 100 },
  { k: "s500", i: "🧬", n: "ماكينة استذكار", d: "500 قسم بالاستذكار", ok: (c) => c.x.sec >= 500 },
  { k: "m10", i: "🏅", n: "المتقن", d: "10 محاضرات متقنة (≥80%)", ok: (c) => c.x.mast >= 10 },
  { k: "viva", i: "🎙️", n: "صوت الفايفا", d: "80% أو أكثر بفايفا", ok: (c) => Object.values(c.z.rec).some((r) => r && r.viva >= 80) },
  { k: "mine", i: "📄", n: "ملزمتي", d: "رفعت أول ملزمة لـ«ملازمي»", ok: (c) => (c.z.mine || []).some((m) => m.ok) },
  { k: "h10", i: "⏳", n: "10 ساعات", d: "10 ساعات تركيز بالمجموع", ok: (c) => c.z.secs >= 36000 },
  { k: "h50", i: "⌛", n: "50 ساعة", d: "50 ساعة تركيز بالمجموع", ok: (c) => c.z.secs >= 180000 },
  { k: "marathon", i: "🏃", n: "ماراثون", d: "4 ساعات بيوم واحد", ok: (c) => Object.values(c.z.days).some((s) => s >= 14400) },
  { k: "eve", i: "🌙", n: "ليلة الامتحان", d: "ساعة دراسة باليوم اللي قبل امتحان", ok: (c) => !!c.eve }
];
// يتحقق من الأوسمة الجديدة ويرجع اللي انفتحت هسه
export function checkBadges(extra = {}) {
  const z = Z.zone(); z.badges = z.badges || {};
  const c = { z, x: xpOf(z), streak: Z.streak(), ...extra }, fresh = [];
  for (const b of BADGES) if (!z.badges[b.k] && b.ok(c)) { z.badges[b.k] = Date.now(); fresh.push(b); }
  if (fresh.length) Z.save();
  return fresh;
}

/* ---------- الشارة بالهيدر + الترقية ---------- */
export function rankChip() {
  const x = xpOf(), r = rankOf(x.total);
  return `<button class="zx-rank" id="zx-rank" style="--p:${r.pct}" aria-label="ملفي ورتبتي">${zi("rank", 18)}<span><b>${r.cur.n}</b><small>${x.total} XP</small></span></button>`;
}
// إذا الرتبة صعدت من آخر مرة شافها: احتفال بالختم الذهبي
export function celebrate() {
  const z = Z.zone(), x = xpOf(z), r = rankOf(x.total);
  if (z.rankSeen == null) { z.rankSeen = r.i; Z.save(); return; }
  if (r.i <= z.rankSeen) return;
  z.rankSeen = r.i; Z.save();
  const el = document.createElement("div"); el.className = "zp zup"; el.style.setProperty("--x", "50vw"); el.style.setProperty("--y", "40vh");
  el.innerHTML = `<div class="zp-stage"><svg class="zp-seal" viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="zpg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4E2B0"/><stop offset=".5" stop-color="#C9A35C"/><stop offset="1" stop-color="#7E5F2A"/></linearGradient></defs><circle class="d1" cx="100" cy="100" r="96" pathLength="1"/><circle class="d2" cx="100" cy="100" r="90" pathLength="1"/><g class="zp-star"><rect class="d3" x="38" y="38" width="124" height="124" pathLength="1"/><rect class="d3 b" x="38" y="38" width="124" height="124" pathLength="1" transform="rotate(45 100 100)"/></g></svg>
    <div class="zp-mark"><small>ترقية</small><b>${r.cur.n}</b><span class="zp-rule"><i></i><em>✦</em><i></i></span><small>${esc(r.cur.ar)}</small></div></div><p class="zp-foot">TAP TO CONTINUE</p>`;
  document.body.appendChild(el);
  try { navigator.vibrate && navigator.vibrate([30, 60, 30, 60, 60]); } catch {}
  const end = () => { el.classList.add("out"); setTimeout(() => el.remove(), 500); };
  el.onclick = end; setTimeout(end, 4200);
}

/* ---------- ملفي: الرتبة، XP، الأوسمة، ملخص الأسبوع ---------- */
// ملفي ورتبتي: نفس المحتوى بنافذة (profile) أو داخل قسم «أنا» بالزون (profileInto)
export function profile() { const b = openSheet(`<div class="zc zg">${profileBody()}</div>`, "full"); $("#zg-wr", b).onclick = () => wrapped(); }
// part (شاشة «أنا» بالزون): "head" = الرتبة والسلسلة والأوسمة فوق · "rest" = منين تجي النقاط، الأوسمة، الرتب، ملخص الأسبوع
export function profileInto(el, part = "") { if (!el) return; el.innerHTML = part ? profileBody(part) : `<div class="zg zg-in">${profileBody()}</div>`; const w = $("#zg-wr", el); if (w) w.onclick = () => wrapped(); }
function profileBody(part = "") {
  const z = Z.zone(), x = xpOf(z), r = rankOf(x.total), st = Z.streak(), wk = weekKey(), fr = z.freezeWk !== wk;
  const head = `
    <div class="zg-hero"><div class="zx-rg big" style="--p:${r.pct}"><b>${zi("rank", 30)}</b></div><h2>${r.cur.n}</h2><p>${esc(r.cur.ar)} · ${x.total} XP</p>
      ${r.nx ? `<div class="zg-bar"><i style="width:${r.pct}%"></i></div><small>${r.nx.xp - x.total > 0 ? `باقي ${r.nx.xp - x.total} XP لـ ${r.nx.n}` : ""}${r.nx.streak && st < r.nx.streak ? ` · ويحتاج سلسلة ${r.nx.streak} يوم` : ""}</small>` : `<small>أعلى رتبة 👑</small>`}</div>
    <div class="zg-kv"><div><b>${st ? "🔥 " + st : "—"}</b><small>سلسلة</small></div><div><b>${fr ? "❄️ 1" : "—"}</b><small>تجميد هالأسبوع</small></div><div><b>${Object.keys(z.badges || {}).length}/${BADGES.length}</b><small>أوسمة</small></div></div>`;
  const rest = `
    <h3 class="sx-h">منين تجي النقاط</h3>
    <div class="zg-xp">${[["focus", "دقايق تركيز", "1 لكل دقيقة"], ["graded", "أقسام قيّمتها", "2 لكل قسم"], ["recalled", "أقسام تذكّرتها", "3 لكل قسم"], ["mastered", "محاضرات متقنة", "25 لكل وحدة"], ["viva", "الفايفا", "النتيجة ÷ 10"]].map(([k, t, s]) => `<div><span>${t}<small>${s}</small></span><b>${x.parts[k]}</b></div>`).join("")}</div>
    <h3 class="sx-h">الأوسمة</h3>
    <div class="zg-bd">${BADGES.map((bd) => { const on = z.badges && z.badges[bd.k]; return `<div class="${on ? "on" : ""}" title="${esc(bd.d)}"><i>${on ? bd.i : "?"}</i><b>${on ? esc(bd.n) : "مخفي"}</b><small>${esc(bd.d)}</small></div>`; }).join("")}</div>
    <h3 class="sx-h">الرتب</h3>
    <ol class="zg-rk">${RANKS.map((k, i) => `<li class="${i < r.i ? "past" : i === r.i ? "cur" : ""}"><b>${k.n}</b><small>${esc(k.ar)} · ${k.xp} XP${k.streak ? ` + سلسلة ${k.streak}` : ""}</small></li>`).join("")}</ol>
    <button class="zx-go zg-wr" id="zg-wr">${zi("streak", 18)}<span>ملخص أسبوعي — صورة للستوري</span></button>
    <p class="zc-s small">النقاط تنحسب من الدراسة الحقيقية: التركيز الفعلي بالزون والاستذكار — مو من فتح التطبيق. كلها بتلفونك، ومحد يشوفها غيرك.</p>`;
  return part === "head" ? head : part === "rest" ? rest : head + rest;
}

/* ---------- ملخص الأسبوع: صورة 1080×1920 للستوري ---------- */
// roundRect للمتصفحات القديمة
if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
export async function wrapped() {
  const z = Z.zone(), ws = weekStart(), days = Array.from({ length: 7 }, (_, i) => ws + i * DAY).filter((t) => t <= Date.now());
  const secs = days.reduce((a, t) => a + Z.daySecs(t), 0), x = xpOf(z), r = rankOf(x.total), st = Z.streak();
  const subj = {}; days.forEach((t) => Object.entries(z.sd[Z.dayKey(t)] || {}).forEach(([k, v]) => (subj[k] = (subj[k] || 0) + v)));
  const best = Object.entries(subj).sort((a, b) => b[1] - a[1])[0];
  const graded = Object.values(z.rec).filter((q) => q && q.at && q.at >= ws), rc = graded.filter((q) => q.p != null);
  const rcp = rc.length ? Math.round((rc.reduce((a, q) => a + q.p, 0) / rc.length) * 100) : null;
  const name = (S.profile && (S.profile.officialName || S.profile.name)) || "";
  const W = 1080, H = 1920, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  try { await document.fonts.load("700 80px 'IBM Plex Sans Arabic'"); await document.fonts.load("700 40px Cinzel"); } catch {}
  const bg = g.createRadialGradient(W / 2, 700, 50, W / 2, 900, 1300); bg.addColorStop(0, "#1b3a31"); bg.addColorStop(0.55, "#0d1916"); bg.addColorStop(1, "#050a08"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const gold = g.createLinearGradient(200, 0, 880, 0); gold.addColorStop(0, "#8C6A2E"); gold.addColorStop(0.45, "#F4E2B0"); gold.addColorStop(1, "#C9A35C");
  // الختم
  g.save(); g.translate(W / 2, 640); g.strokeStyle = "rgba(214,180,108,.75)"; g.lineWidth = 3;
  g.beginPath(); g.arc(0, 0, 300, 0, Math.PI * 2); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 282, 0, Math.PI * 2); g.stroke();
  for (const a of [0, Math.PI / 4]) { g.save(); g.rotate(a); g.strokeRect(-196, -196, 392, 392); g.restore(); }
  g.restore();
  const T = (t, x, y, f, col, al = "center", dir = "rtl") => { g.font = f; g.fillStyle = col; g.textAlign = al; g.direction = dir; g.fillText(t, x, y); };
  T("THE ZONE", W / 2, 160, "700 34px Cinzel", "#CDB27A", "center", "ltr"); T("أسبوعي بالزون", W / 2, 250, "700 56px 'IBM Plex Sans Arabic'", "#ECE6D8");
  T(`${Math.floor(secs / 3600)}:${String(Math.round((secs % 3600) / 60)).padStart(2, "0")}`, W / 2, 680, "800 150px 'IBM Plex Sans Arabic'", gold, "center", "ltr");
  T("ساعة تركيز هالأسبوع", W / 2, 760, "500 40px 'IBM Plex Sans Arabic'", "#8D9C93");
  const fit = (t, px) => { g.font = `800 ${px}px 'IBM Plex Sans Arabic'`; while (px > 36 && g.measureText(String(t)).width > 400) { px -= 4; g.font = `800 ${px}px 'IBM Plex Sans Arabic'`; } return px; }; // اسم الرتبة الطويل يصغر حتى يدخل بالبطاقة
  const tile = (x, y, v, l) => { g.fillStyle = "rgba(255,255,255,.05)"; g.beginPath(); g.roundRect(x, y, 440, 220, 36); g.fill(); T(v, x + 220, y + 115, `800 ${fit(v, 76)}px 'IBM Plex Sans Arabic'`, "#ECE6D8"); T(l, x + 220, y + 175, "500 34px 'IBM Plex Sans Arabic'", "#8D9C93"); };
  tile(80, 1000, st ? `🔥 ${st}` : "—", "سلسلة أيام"); tile(560, 1000, rcp != null ? `${rcp}%` : "—", "نسبة التذكّر");
  tile(80, 1260, best ? best[0].replace(/(^|\s)\S/g, (m) => m.toUpperCase()).split(" ")[0] : "—", "أقوى مادة"); tile(560, 1260, r.cur.n, `${x.total} XP`);
  // أعمدة الأسبوع
  const mx = Math.max(1, ...days.map((t) => Z.daySecs(t)));
  // الجمعة يمين (نفس اتجاه القراءة)
  Array.from({ length: 7 }, (_, i) => ws + i * DAY).forEach((t, i) => { const x0 = 170 + (6 - i) * 110, h = t <= Date.now() ? Math.max(8, (Z.daySecs(t) / mx) * 150) : 8; g.fillStyle = Z.daySecs(t) >= Z.STREAK_SECS ? "#D6B46C" : "rgba(255,255,255,.12)"; g.beginPath(); g.roundRect(x0, 1700 - h, 70, h, 14); g.fill(); T(["ج", "س", "ح", "ن", "ث", "ر", "خ"][i], x0 + 35, 1760, "500 30px 'IBM Plex Sans Arabic'", "#8D9C93"); });
  T(name ? `${name} · MUCOM 50` : "MUCOM 50", W / 2, 1860, "600 32px 'IBM Plex Sans Arabic'", "rgba(205,178,122,.7)");
  const blob = await new Promise((res) => c.toBlob(res, "image/png"));
  const file = new File([blob], "zone-week.png", { type: "image/png" });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "أسبوعي بالزون" }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
  const u = URL.createObjectURL(blob), b = openSheet(`<div class="zc"><h2>ملخص أسبوعك</h2><img src="${u}" alt="ملخص الأسبوع" style="width:100%;border-radius:18px"><a class="zx-go" style="margin-top:12px;justify-content:center" href="${u}" download="zone-week.png">احفظ الصورة</a></div>`, "full");
}

/* ================= دوري الكروبات (أسبوعي — يتصفّر كل جمعة) =================
   مستند واحد league/<أول يوم بالأسبوع> بيه مجموع ثواني التركيز لكل كروب (A, B, A1…B6)
   الكتابة: كل طالب يضيف وقته الجديد لكروبه (مرة كل 6 ساعات على الأكثر، ≥ 5 دقايق)
   القراءة: مرة كل 3 ساعات (كاش بالتلفون) — تخفيف حمل Firebase (قبل: ساعتين/ساعة) */
const LG_KEYS = ["A", "B", ...["A", "B"].flatMap((g) => [1, 2, 3, 4, 5, 6].map((n) => g + n))];
const mySub = () => { const s = String((S.profile && S.profile.subgroup) || "").toUpperCase().replace(/\s/g, ""); return /^[AB][1-6]$/.test(s) ? s : ""; };
export async function leagueSync() {
  const z = Z.zone(), wk = weekKey(), sub = mySub(); if (!sub || S.guest || !S.api) return null;
  if (S.pub && S.pub.emg && S.pub.emg.league) return null; // 🚨 وضع الطوارئ: الدوري موقوف مؤقتاً
  const perm = (e) => /permission/i.test(String(e && (e.code || e.message)));
  // v3: الكروب + سجل الطالب بنفس الدفعة — القواعد ترفض التكرار السريع والأرقام الوهمية
  const push = async (wkK, delta) => {
    const g = { op: "set", path: `league/${wkK}`, data: { [sub]: INC(delta), [sub[0]]: INC(delta) }, merge: true };
    try { await S.api.batch([g, { op: "set", path: `league/${wkK}/m/${S.user.uid}`, data: { t: INC(delta), at: NOW }, merge: true }]); }
    catch (e) { if (!perm(e)) throw e; await S.api.set(g.path, g.data, true); } // قواعد أقدم (قبل v3) ما تعرف السجل
  };
  // تبديل الأسبوع (الجمعة): الوقت اللي ما انرسل من الأسبوع السابق يروح لأسبوعه قبل التصفير (حتى ما يضيع من الدوري والجزيرة)
  if (z.lg && z.lg.wk && z.lg.wk !== wk && !z.lg.off && z.lg.wk === weekKey(Date.now() - 7 * DAY)) {
    const o = z.lg, ows = weekStart(Date.now() - 7 * DAY), oSecs = Array.from({ length: 7 }, (_, i) => ows + i * DAY).reduce((a, t) => a + Z.daySecs(t), 0);
    const d = Math.min(14400, o.at ? Math.floor((Date.now() - o.at) / 1000) + 240 : 14400, Math.floor(oSecs - (o.pushed || 0)));
    if (d >= 60) await push(o.wk, d).catch((e) => console.warn("league flush", e));
  }
  z.lg = z.lg && z.lg.wk === wk ? z.lg : { wk, pushed: 0, at: 0 };
  if (z.lg.off && Date.now() - z.lg.off < DAY) return { off: true };
  const ws = weekStart(), weekSecs = Array.from({ length: 7 }, (_, i) => ws + i * DAY).reduce((a, t) => a + Z.daySecs(t), 0);
  // ما نرسل أكثر من الوقت اللي مضى فعلاً من آخر إرسال (نفس حد القواعد v3) — حتى ما ينرفض الإرسال
  const since = z.lg.at ? Math.floor((Date.now() - z.lg.at) / 1000) + 240 : 14400;
  let delta = Math.min(14400, since, Math.floor(weekSecs - z.lg.pushed));
  if (delta >= 300 && Date.now() - (z.lg.at || 0) > 6 * 36e5) {
    try {
      await push(wk, delta);
      z.lg.pushed += delta; z.lg.at = Date.now(); z.lg.ok = 1; delete z.lg.off; z.lgc = null; Z.save();
    } catch (e) {
      console.warn("league", e);
      if (perm(e)) {
        // رفض مؤقت (مثلاً جهاز ثاني لنفس الطالب أرسل قبل شوي) ≠ الدوري مطفي: نعيد بعد ساعتين
        const live = z.lg.ok || (await S.api.get(`league/${wk}`).catch(() => null));
        if (live) { z.lg.at = Date.now(); Z.save(); }
        else { z.lg.off = Date.now(); Z.save(); return { off: true }; }
      }
    }
  }
  if (z.lgc && z.lgc.wk === wk && Date.now() - z.lgc.t < 3 * 36e5) return { d: z.lgc.d, sub };
  const d = await S.api.get(`league/${wk}`).catch(() => null);
  z.lgc = { wk, t: Date.now(), d: d || {} }; Z.save();
  return { d: d || {}, sub };
}
export function leagueHtml(L) {
  if (!L || L.off || !L.d) return "";
  const d = L.d, a = +d.A || 0, b = +d.B || 0, tot = a + b, subs = LG_KEYS.slice(2).map((k) => ({ k, s: +d[k] || 0 })).filter((x) => x.s > 0).sort((x, y) => y.s - x.s);
  const left = Math.max(0, Math.ceil((weekStart() + 7 * DAY - Date.now()) / DAY)), h = (s) => (s >= 3600 ? `${Math.round(s / 360) / 10} س` : `${Math.round(s / 60)} د`);
  return `<h3 class="sx-h">دوري الكروبات <small class="sx-hs">ساعات التركيز هالأسبوع · يتصفّر بعد ${left} ${left === 1 ? "يوم" : "أيام"}</small></h3>
    <div class="zl"><div class="zl-ab"><b class="${a >= b ? "lead" : ""}">A<small>${h(a)}</small></b><div class="zl-bar"><i style="width:${tot ? (a / tot) * 100 : 50}%"></i></div><b class="${b > a ? "lead" : ""}">B<small>${h(b)}</small></b></div>
      ${subs.length ? `<ol class="zl-sub">${subs.map((x, i) => `<li class="${x.k === L.sub ? "me" : ""}"><span>${i + 1}</span><b>${x.k}</b><i><u style="width:${(x.s / subs[0].s) * 100}%"></u></i><em>${h(x.s)}</em></li>`).join("")}</ol>` : `<p class="zc-s small">بعد محد سجّل وقت هالأسبوع — كن أول واحد لكروبك.</p>`}
      <p class="zl-n">وقتك ينضاف لكروب ${L.sub} تلقائياً من تدرس بالزون. ماكو أسماء — بس مجموع كل كروب.</p></div>`;
}
// للكادر: قاعدة Firestore اللازمة حتى يشتغل الدوري
export const LEAGUE_RULES = `    // ⚡ الزون — دوري الكروبات (v3 مشدّد)
    // 🛡️ الطالب يكتب بس على كروبه (الرئيسي + الفرعي) وبنفس المقدار، وما يكدر يمسح أو يزيد كروب غيره.
    //    وكل زيادة لازم تنسجل بنفس الكتابة بسجله league/{wk}/m/{uid}: ما تتجاوز الوقت الحقيقي اللي مضى من آخر مرة،
    //    و4 ساعات كحد أقصى بالمرة، و70 ساعة بالأسبوع. (التكرار السريع والأرقام الوهمية ترفض)
    function lgKeys() { return ['A','B','A1','A2','A3','A4','A5','A6','B1','B2','B3','B4','B5','B6']; }
    function lgOld(k) { return resource != null && k in resource.data ? resource.data[k] : 0; }
    function lgOk(k) { return !(k in nd()) || (nd()[k] is int && nd()[k] >= lgOld(k) && nd()[k] <= lgOld(k) + 14400); }
    function lgMine() { return [me().mainGroup, me().subgroup]; }
    function lgFair() {
      return (resource == null ? nd().keys() : nd().diff(resource.data).affectedKeys()).hasOnly(lgMine())
        && (resource == null || nd().keys().hasAll(resource.data.keys()))
        && nd().get(me().subgroup, 0) - lgOld(me().subgroup) == nd().get(me().mainGroup, 0) - lgOld(me().mainGroup);
    }
    function lgG(wk) { return /databases/$(database)/documents/league/$(wk); }
    function lgM(wk) { return /databases/$(database)/documents/league/$(wk)/m/$(request.auth.uid); }
    function lgMDelta(wk) { return getAfter(lgM(wk)).data.t - (exists(lgM(wk)) ? get(lgM(wk)).data.t : 0); }
    function lgGDelta(wk) { return getAfter(lgG(wk)).data.get(me().subgroup, 0) - (exists(lgG(wk)) ? get(lgG(wk)).data.get(me().subgroup, 0) : 0); }
    match /league/{wk} {
      allow read: if canRead();
      allow create, update: if canRead() && wk.matches('[0-9]{4}-[0-9]{2}-[0-9]{2}') && nd().keys().hasOnly(lgKeys())
        && lgFair() && lgOk(me().mainGroup) && lgOk(me().subgroup)
        && existsAfter(lgM(wk)) && getAfter(lgM(wk)).data.at == request.time
        && lgMDelta(wk) == nd().get(me().subgroup, 0) - lgOld(me().subgroup);
      match /m/{u} {
        allow read: if signedIn() && u == uid();
        allow create, update: if canRead() && u == uid() && wk.matches('[0-9]{4}-[0-9]{2}-[0-9]{2}')
          && nd().keys().hasOnly(['t', 'at']) && nd().at == request.time && nd().t is int && nd().t <= 252000
          && (resource == null
              ? (nd().t > 0 && nd().t <= 14400)
              : (nd().t > resource.data.t && nd().t - resource.data.t <= 14400
                 && (nd().t - resource.data.t) * 1000 <= request.time.toMillis() - resource.data.at.toMillis() + 300000))
          && lgGDelta(wk) == nd().t - (resource == null ? 0 : resource.data.t);
      }
    }`;

/* ================= المبارزة 1 ضد 1 (بالرابط — صفر قراءات) =================
   المتحدّي يولّد 6 أسئلة من محاضرة (طاقة وحدة)، يحلها، ويرسل رابط فيه نفس الأسئلة ونتيجته.
   صديقه يفتح الرابط، يحل نفس الأسئلة، ويطلع منو فاز — ويكدر يرجّع الرابط بالنتيجتين. */
const b64e = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64d = (s) => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/")))));
const me = () => ((S.profile && (S.profile.officialName || S.profile.name)) || "طالب").split(" ").slice(0, 2).join(" ");
export async function duelNew(l, dg) {
  if (!dg || !dg.text) return toast("المبارزة تحتاج خلاصة المحاضرة أول", "err");
  const b = openSheet(`<div class="zc" data-ai><div class="zc-h"><p class="zx-mk">${zi("arena", 16)} <span>مبارزة</span></p><h2 dir="auto">${esc(l.title)}</h2></div><div id="zd-b"><div class="zv-wait"><i class="spin-d"></i> يجهّز 6 أسئلة…</div></div></div>`, "full");
  try {
    const m = await import("./ai.js"); if (!(await m.aiReady())) throw new Error("off"); m.useQuota();
    const out = await m.geminiRaw([{ role: "user", parts: [{ text: `Write 8 high-yield single-best-answer MCQs (4 options each) for 3rd-year medical students, ONLY from this lecture material. Short stems (max 25 words), short options. Mix recall, mechanism and clinical application.
MATERIAL:
${dg.text.slice(0, 12000)}
JSON only: {"q":[{"q":"stem","o":["A","B","C","D"],"a":0}]}` }] }], "Reply with valid JSON only.", { json: true, max: 1600 });
    const j = JSON.parse(String(out).replace(/^```json|```$/g, "").trim());
    const Q0 = (j.q || []).filter((x) => x && x.q && Array.isArray(x.o) && x.o.length === 4 && x.a >= 0 && x.a < 4).slice(0, 8).map((x) => ({ q: String(x.q).slice(0, 220), o: x.o.map((y) => String(y).slice(0, 90)), a: +x.a }));
    const ck = await m.checkMCQs(Q0).catch(() => null), Q = (ck ? ck.keep : Q0).slice(0, 6);   // 🧑‍⚕️ نموذج ثاني يحلها أعمى: المختلف عليه ينشال (ai.js)
    if (Q.length < 4) throw new Error("empty");
    play(b, { t: l.title, q: Q }, null);
  } catch (e) { $("#zd-b", b).innerHTML = `<p class="zc-s">${e.message === "off" ? "المساعد الذكي مو مفعّل هسة" : e.message === "daily" ? "خلصت طاقتك اليوم ⚡" : "ما گدر يجهّز الأسئلة — جرّب مرة ثانية"}</p>`; }
}
const dNum = (v, max) => Math.min(max, Math.max(0, Math.floor(+v) || 0));
const dSide = (x, n) => ({ n: String((x && x.n) || "").slice(0, 40), s: dNum(x && x.s, n), ms: dNum(x && x.ms, 36e5) });
function duelClean(D) {
  const q = D.q.filter((x) => x && typeof x.q === "string" && Array.isArray(x.o) && x.o.length >= 2 && x.o.length <= 6)
    .slice(0, 10).map((x) => ({ q: x.q.slice(0, 220), o: x.o.map((y) => String(y).slice(0, 90)), a: dNum(x.a, x.o.length - 1) }));
  const out = { v: 1, t: String(D.t || "").slice(0, 140), q, ...dSide(D, q.length) };
  if (D.r) out.r = dSide(D.r, q.length);
  return out;
}
// يفتح من الرابط #duel/...
export function duelOpen(code) {
  let D; try { D = b64d(code); } catch { return toast("رابط المبارزة مو صحيح", "err"); }
  if (!D || !Array.isArray(D.q)) return toast("رابط المبارزة مو صحيح", "err");
  D = duelClean(D); // 🛡️ الرابط يكتبه أي واحد: كل رقم يصير رقم، وكل سؤال لازم شكله صحيح (چانت النتيجة تنحط بالصفحة بدون فحص)
  if (!D.q.length) return toast("رابط المبارزة مو صحيح", "err");
  const b = openSheet(`<div class="zc" data-ai><div class="zc-h"><p class="zx-mk">${zi("arena", 16)} <span>مبارزة</span></p><h2 dir="auto">${esc(D.t || "")}</h2></div><div id="zd-b"></div></div>`, "full");
  if (D.r) return result(b, D); // رابط فيه النتيجتين
  $("#zd-b", b).innerHTML = `<div class="zd-intro"><p class="zc-s"><b>${esc(D.n || "صديقك")}</b> يتحداك: ${D.q.length} أسئلة من نفس المحاضرة. جاوب بأسرع وقت — الأصح يفوز، وإذا تعادلتوا الأسرع.</p><button class="zx-go" id="zd-go">${zi("arena", 18)}<span>اقبل التحدي</span></button></div>`;
  $("#zd-go", b).onclick = () => play(b, D, D);
}
function play(b, D, rival) {
  let i = 0, ok = 0; const t0 = Date.now(), box = () => $("#zd-b", b);
  const draw = () => {
    if (i >= D.q.length) return done();
    const q = D.q[i];
    box().innerHTML = `<div class="zd-pr"><span>${i + 1}/${D.q.length}</span><i><u style="width:${(i / D.q.length) * 100}%"></u></i></div>
      <p class="zd-q" dir="ltr">${esc(q.q)}</p><div class="zd-o">${q.o.map((o, n) => `<button data-o="${n}" dir="ltr">${esc(o)}</button>`).join("")}</div>`;
    $$("[data-o]", b).forEach((x) => (x.onclick = () => {
      const n = +x.dataset.o, right = n === q.a; if (right) ok++;
      $$("[data-o]", b).forEach((y) => { y.disabled = true; if (+y.dataset.o === q.a) y.classList.add("ok"); });
      if (!right) x.classList.add("no");
      try { navigator.vibrate && navigator.vibrate(right ? 12 : 40); } catch {}
      setTimeout(() => { i++; draw(); }, 650);
    }));
  };
  const done = () => {
    const mine = { n: me(), s: ok, ms: Date.now() - t0 };
    if (!rival) { const link = `${location.origin}${location.pathname}#duel/${b64e({ v: 1, t: D.t, q: D.q, n: mine.n, s: mine.s, ms: mine.ms })}`; return share(b, mine, link, D.q.length); }
    result(b, { ...D, r: mine });
  };
  draw();
}
const sec = (ms) => `${Math.round(ms / 1000)} ث`;
function share(b, mine, link, n) {
  $("#zd-b", b).innerHTML = `<div class="zv-end"><div class="zx-rg" style="--p:${Math.round((mine.s / n) * 100)}"><b>${mine.s}<small>/${n}</small></b></div><p>خلصت بـ ${sec(mine.ms)} — هسه دز الرابط لصديقك يحل نفس الأسئلة.</p>
    <button class="zx-go" id="zd-sh">${zi("link", 18)}<span>دز التحدي</span></button></div>`;
  $("#zd-sh", b).onclick = async () => {
    const text = `⚔️ أتحداك بمبارزة الزون — جبت ${mine.s}/${n} بـ ${sec(mine.ms)}. اقدر تغلبني؟`;
    try { if (navigator.share) { await navigator.share({ title: "مبارزة الزون", text, url: link }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(`${text}\n${link}`); toast("انسخ الرابط ✓ دزه لصديقك"); } catch { prompt("انسخ الرابط", link); }
  };
}
function result(b, D) {
  const n = D.q.length, a = { n: D.n, s: D.s, ms: D.ms }, r = D.r;
  const win = r.s > a.s || (r.s === a.s && r.ms < a.ms), tie = r.s === a.s && Math.abs(r.ms - a.ms) < 1000;
  $("#zd-b", b).innerHTML = `<div class="zd-res"><p class="zd-v">${tie ? "تعادل 🤝" : win ? `${esc(r.n)} فاز 🏆` : `${esc(a.n)} فاز 🏆`}</p>
    <div class="zd-vs"><div class="${!win && !tie ? "w" : ""}"><b>${esc(a.n)}</b><span>${a.s}/${n}</span><small>${sec(a.ms)}</small></div><i>VS</i><div class="${win && !tie ? "w" : ""}"><b>${esc(r.n)}</b><span>${r.s}/${n}</span><small>${sec(r.ms)}</small></div></div>
    <details class="zd-ans"><summary>شوف الأجوبة</summary>${D.q.map((q, i) => `<p dir="ltr"><b>${i + 1}.</b> ${esc(q.q)}<br>✓ ${esc(q.o[q.a])}</p>`).join("")}</details>
    <button class="zx-go" id="zd-back">${zi("link", 18)}<span>رجّع النتيجة</span></button></div>`;
  $("#zd-back", b).onclick = async () => {
    const link = `${location.origin}${location.pathname}#duel/${b64e({ v: 1, t: D.t, q: D.q, n: a.n, s: a.s, ms: a.ms, r })}`;
    const text = `⚔️ نتيجة المبارزة: ${a.n} ${a.s}/${n} — ${r.n} ${r.s}/${n}`;
    try { if (navigator.share) { await navigator.share({ title: "مبارزة الزون", text, url: link }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(`${text}\n${link}`); toast("انسخ الرابط ✓"); } catch { prompt("انسخ الرابط", link); }
  };
}
