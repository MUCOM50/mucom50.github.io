// 📅 «بابِلِم» — التقويم البابلي والأرقام المسمارية.
//   • الشهر يبدي بأول هلال يبين بالغروب بعد المحاق، واليوم البابلي يبدي من غروب الشمس (مو من نص الليل).
//   • «نيسانو» أول شهر: أول هلال بعد الاعتدال الربيعي (تقريب قاعدة الكبس البابلية — بدون الأشهر المضافة).
//   • المحاق بطريقة Meeus (دقة دقائق)، والهلال يُحسب يبين إذا عمره بالغروب ≥ 30 ساعة (تقريب: الرؤية الحقيقية تختلف يوم).
//   كل الحساب بالتلفون: صفر قراءات، يشتغل بدون نت.
const RAD = Math.PI / 180, LAT = 32.5425, LON = 44.4211, DAY = 864e5;
// أسماء الأشهر: [عربي، أكدي، الشهر العراقي اللي اسمه جاي منه (إذا اكو)]
export const MONTHS = [
  ["نيسانو", "Nisannu", "نيسان"], ["أيّارو", "Ayyaru", "أيار"], ["سِيمانو", "Simanu", ""], ["دُوزو", "Duʾuzu", "تموز"],
  ["آبو", "Abu", "آب"], ["أولولو", "Ululu", "أيلول"], ["تَشريتو", "Tašritu", "تشرين"], ["أرَخسَمنو", "Araḫsamnu", ""],
  ["كِسليمو", "Kislimu", ""], ["طيبيتو", "Ṭebetu", ""], ["شَباطو", "Šabaṭu", "شباط"], ["أدّارو", "Addaru", "آذار"],
];
const jd = (t) => t / DAY + 2440587.5, tOf = (j) => (j - 2440587.5) * DAY;
// 🌑 المحاق رقم k (k=0 ≈ 6 كانون الثاني 2000) — Meeus، Astronomical Algorithms، الفصل 49
function newMoon(k) {
  const T = k / 1236.85, s = (x) => Math.sin(x * RAD);
  let J = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T - 0.00000015 * T ** 3;
  const E = 1 - 0.002516 * T - 0.0000074 * T * T;
  const M = 2.5534 + 29.1053567 * k - 0.0000014 * T * T, Mp = 201.5643 + 385.81693528 * k + 0.0107582 * T * T;
  const F = 160.7108 + 390.67050284 * k - 0.0016118 * T * T, O = 124.7746 - 1.56375588 * k + 0.0020672 * T * T;
  J += -0.4072 * s(Mp) + 0.17241 * E * s(M) + 0.01608 * s(2 * Mp) + 0.01039 * s(2 * F) + 0.00739 * E * s(Mp - M) - 0.00514 * E * s(Mp + M)
    + 0.00208 * E * E * s(2 * M) - 0.00111 * s(Mp - 2 * F) - 0.00057 * s(Mp + 2 * F) + 0.00056 * E * s(2 * Mp + M) - 0.00042 * s(3 * Mp)
    + 0.00042 * E * s(M + 2 * F) + 0.00038 * E * s(M - 2 * F) - 0.00024 * E * s(2 * Mp - M) - 0.00017 * s(O);
  return tOf(J - 69 / 86400);   // TT ← UTC تقريباً
}
// 🌇 غروب الشمس ببابل لنفس اليوم المحلي (UTC ms) — معادلة الشروق والغروب (NOAA) المختصرة
export function sunset(t) {
  const n = Math.floor((t + 3 * 36e5) / DAY) - 10957 + 0.0008, Js = n - LON / 360;   // اليوم المحلي (بغداد UTC+3)
  const M = (357.5291 + 0.98560028 * Js) % 360, C = 1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) + 0.0003 * Math.sin(3 * M * RAD);
  const L = (M + C + 180 + 102.9372) % 360, Jt = 2451545 + Js + 0.0053 * Math.sin(M * RAD) - 0.0069 * Math.sin(2 * L * RAD);
  const dec = Math.asin(Math.sin(L * RAD) * Math.sin(23.44 * RAD));
  const w = Math.acos((Math.sin(-0.833 * RAD) - Math.sin(LAT * RAD) * Math.sin(dec)) / (Math.cos(LAT * RAD) * Math.cos(dec)));
  return tOf(Jt + w / (2 * Math.PI));
}
// أول غروب يبين بيه الهلال بعد هالمحاق = بداية اليوم 1 من الشهر
function firstCrescent(nm) {
  let s = sunset(nm); if (s < nm) s = sunset(nm + DAY);
  while (s - nm < 30 * 36e5) s = sunset(s + DAY);
  return s;
}
// 🌸 الاعتدال الربيعي (Meeus جدول 27.a، دقة دقائق)
function equinox(y) { const Y = (y - 2000) / 1000; return tOf(2451623.80984 + 365242.37404 * Y + 0.05169 * Y * Y - 0.00411 * Y ** 3 - 0.00057 * Y ** 4); }
const kNear = (t) => Math.round((jd(t) - 2451550.09766) / 29.530588861);
// بداية آخر شهر بدا قبل t
function monthStart(t) { let k = kNear(t) + 1; for (;;) { const s = firstCrescent(newMoon(k)); if (s <= t) return { s, k }; k--; } }
function nisannu(t) {   // أول هلال بعد الاعتدال، لهالسنة البابلية
  let y = new Date(t).getUTCFullYear();
  for (;;) { const e = equinox(y); let k = kNear(e) - 1, s; do { s = firstCrescent(newMoon(k)); k++; } while (s < e); if (s <= t) return s; y--; }
}
/** التاريخ البابلي هسه: { day (1–30)، m (0–11)، leap (أدّارو الثاني)، name، ak، iq، start (بداية الشهر)، night (بعد الغروب = اليوم الجاي) } */
export function babDate(t = Date.now()) {
  const { s } = monthStart(t), n0 = nisannu(t);
  // الشهر الـ13 (قبل نيسانو الجاي، اللي لازم يبدي بعد الاعتدال) = «أدّارو الثاني»: الشهر المضاف بسنين الكبس البابلية
  const raw = Math.round((s - n0) / (29.530588861 * DAY)), leap = raw >= 12, m = leap ? 11 : ((raw % 12) + 12) % 12;
  const day = Math.floor((t - s) / DAY) + 1;
  return { day, m, leap, name: MONTHS[m][0] + (leap ? " الثاني" : ""), ak: MONTHS[m][1] + (leap ? " II" : ""), iq: MONTHS[m][2], start: s, night: t > sunset(t) };
}

/* ---------- 𒐕 الأرقام المسمارية (ستيني: إسفين عمودي = 1، زاوية = 10) — SVG حتى تطلع بكل تلفون ---------- */
const V = (x, y) => `<path d="M${x - 2.6} ${y}h5.2l-2.6 3.6z"/><path d="M${x} ${y + 3}v9.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>`;
const W = (x, y) => `<path d="M${x + 6} ${y}L${x} ${y + 5}L${x + 6} ${y + 10}L${x + 4.2} ${y + 5}z"/>`;
function digit(n) {      // n من 1 لـ 59 ← [svg داخلي، عرض]
  const tens = Math.floor(n / 10), ones = n % 10; let g = "", x = 1;
  for (let i = 0; i < tens; i++) { const r = tens > 3 && i >= Math.ceil(tens / 2) ? 1 : 0, c = r ? i - Math.ceil(tens / 2) : i; g += W(x + c * 6.5, 2 + r * 8); }
  if (tens) x += Math.min(tens > 3 ? Math.ceil(tens / 2) : tens, 3) * 6.5 + 2;
  const rows = ones <= 3 ? [ones] : ones === 4 ? [2, 2] : ones <= 6 ? [3, ones - 3] : ones === 7 ? [4, 3] : ones === 8 ? [4, 4] : [3, 3, 3];   // الأشكال المعروفة (4 = اثنين فوك اثنين)
  const per = Math.max(...rows, 0), h = rows.length > 2 ? 4.4 : rows.length > 1 ? 6 : 0;
  rows.forEach((k, r) => { for (let i = 0; i < k; i++) g += V(x + 2.6 + i * 4.6, 1 + r * h + (rows.length === 1 ? 1 : 0)); });
  return [g, x + (ones ? per * 4.6 + 1 : 0)];
}
/** رقم مسماري (SVG) — للأرقام الصغيرة (عدد، يوم، تاريخ). */
export function cune(n, label = "") {
  n = Math.max(0, Math.floor(+n || 0));
  if (!n) return `<svg class="cn" viewBox="0 0 10 16" width="7" height="14" aria-hidden="true"><path d="M2 8l4-4 2 2-4 4z" fill="currentColor"/></svg>`;   // صفر = فاصلة مائلة
  const places = []; while (n) { places.unshift(n % 60); n = Math.floor(n / 60); }
  let g = "", x = 0;
  for (const p of places) { if (p) { const [s, w] = digit(p); g += `<g transform="translate(${x} 0)">${s}</g>`; x += w + 3; } else x += 6; }
  const w = Math.max(6, x - 2);
  return `<svg class="cn" viewBox="0 0 ${w} 16" width="${w * 0.95}" height="15" fill="currentColor" role="img" aria-label="${label || "رقم مسماري"}">${g}</svg>`;
}
