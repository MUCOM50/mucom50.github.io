// ⚡ الزون — المرحلة 3: التحفيز (كله محسوب بالتلفون من بيانات الزون — صفر قراءات)
//  • نقاط الزون XP: من التركيز الفعلي والاستذكار الصح والإتقان — مو من فتح التطبيق
//  • الرتب الطبية: Intern → Resident → Registrar → Specialist → Consultant → Professor
//  • بطاقة تجميد وحدة بالأسبوع: يوم مرض ما يكسر السلسلة
//  • الأوسمة: مخفية لحد ما تنفتح
//  • ملخص الأسبوع: بطاقة فخمة تنحفظ صورة وتنشر ستوري
import { $, $$, esc, toast, openSheet } from "./ui.js";
import * as Z from "./zonecore.js";
import { zi } from "./zicons.js";
import { S } from "./state.js";

const DAY = 864e5;
export const RANKS = [
  { k: "intern", n: "Intern", ar: "طبيب مقيم دوري", xp: 0 },
  { k: "resident", n: "Resident", ar: "مقيم", xp: 300 },
  { k: "registrar", n: "Registrar", ar: "مقيم أقدم", xp: 1200 },
  { k: "specialist", n: "Specialist", ar: "اختصاص", xp: 3000 },
  { k: "consultant", n: "Consultant", ar: "استشاري", xp: 6000 },
  { k: "professor", n: "Professor", ar: "بروفيسور", xp: 12000, streak: 30 }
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
export function profile() {
  const z = Z.zone(), x = xpOf(z), r = rankOf(x.total), st = Z.streak(), wk = weekKey(), fr = z.freezeWk !== wk;
  const b = openSheet(`<div class="zc zg">
    <div class="zg-hero"><div class="zx-rg big" style="--p:${r.pct}"><b>${zi("rank", 30)}</b></div><h2>${r.cur.n}</h2><p>${esc(r.cur.ar)} · ${x.total} XP</p>
      ${r.nx ? `<div class="zg-bar"><i style="width:${r.pct}%"></i></div><small>${r.nx.xp - x.total > 0 ? `باقي ${r.nx.xp - x.total} XP لـ ${r.nx.n}` : ""}${r.nx.streak && st < r.nx.streak ? ` · ويحتاج سلسلة ${r.nx.streak} يوم` : ""}</small>` : `<small>أعلى رتبة 👑</small>`}</div>
    <div class="zg-kv"><div><b>${st ? "🔥 " + st : "—"}</b><small>سلسلة</small></div><div><b>${fr ? "❄️ 1" : "—"}</b><small>تجميد هالأسبوع</small></div><div><b>${Object.keys(z.badges || {}).length}/${BADGES.length}</b><small>أوسمة</small></div></div>
    <h3 class="sx-h">منين تجي النقاط</h3>
    <div class="zg-xp">${[["focus", "دقايق تركيز", "1 لكل دقيقة"], ["graded", "أقسام قيّمتها", "2 لكل قسم"], ["recalled", "أقسام تذكّرتها", "3 لكل قسم"], ["mastered", "محاضرات متقنة", "25 لكل وحدة"], ["viva", "الفايفا", "النتيجة ÷ 10"]].map(([k, t, s]) => `<div><span>${t}<small>${s}</small></span><b>${x.parts[k]}</b></div>`).join("")}</div>
    <h3 class="sx-h">الأوسمة</h3>
    <div class="zg-bd">${BADGES.map((bd) => { const on = z.badges && z.badges[bd.k]; return `<div class="${on ? "on" : ""}" title="${esc(bd.d)}"><i>${on ? bd.i : "?"}</i><b>${on ? esc(bd.n) : "مخفي"}</b><small>${esc(bd.d)}</small></div>`; }).join("")}</div>
    <h3 class="sx-h">الرتب</h3>
    <ol class="zg-rk">${RANKS.map((k, i) => `<li class="${i < r.i ? "past" : i === r.i ? "cur" : ""}"><b>${k.n}</b><small>${esc(k.ar)} · ${k.xp} XP${k.streak ? ` + سلسلة ${k.streak}` : ""}</small></li>`).join("")}</ol>
    <button class="zx-go zg-wr" id="zg-wr">${zi("streak", 18)}<span>ملخص أسبوعي — صورة للستوري</span></button>
    <p class="zc-s small">النقاط تنحسب من الدراسة الحقيقية: التركيز الفعلي بالزون والاستذكار — مو من فتح التطبيق. كلها بتلفونك، ومحد يشوفها غيرك.</p></div>`, "full");
  $("#zg-wr", b).onclick = () => wrapped();
}

/* ---------- ملخص الأسبوع: صورة 1080×1920 للستوري ---------- */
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
  const tile = (x, y, v, l) => { g.fillStyle = "rgba(255,255,255,.05)"; g.beginPath(); g.roundRect(x, y, 440, 220, 36); g.fill(); T(v, x + 220, y + 115, "800 76px 'IBM Plex Sans Arabic'", "#ECE6D8"); T(l, x + 220, y + 175, "500 34px 'IBM Plex Sans Arabic'", "#8D9C93"); };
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
