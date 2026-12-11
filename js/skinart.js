// 💜 رسومات «الوضع البنفسجي»: أشخاص مسطّحين بمربعات ملوّنة (رسم أصلي للمنصة) — SVG بس، بدون صور ولا مكتبات
// كل شخص مرسوم بمربع 100×100 ونصغّره/نكبّره بـ transform
let uid = 0;
const C = {
  plum: "#4A1850", plum2: "#3B1140", yellow: "#F3B83B", white: "#FFFFFF",
  peach: "#FFD3BE", orange: "#FFA62B", coral: "#F4736F", teal: "#7CD3DA", lilac: "#CDB2F2", mint: "#9BE0BC",
  ink: "#24141F", line: "#E7DFEA",
};

// 🧕 طالبة بحجاب وصدرية بيضاء وسماعة، شايلة كتاب
function girl(bg = C.peach) {
  const k = "g" + ++uid;
  return `<clipPath id="${k}"><rect width="100" height="100" rx="20"/></clipPath>
  <g clip-path="url(#${k})">
    <rect width="100" height="100" fill="${bg}"/>
    <circle cx="82" cy="18" r="22" fill="#fff" opacity=".22"/>
    <path d="M6 106C8 84 26 72 50 72s42 12 44 34z" fill="#fff"/>
    <path d="M17 88l4 18M83 88l-4 18" stroke="${C.line}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M30 52c-1-19 9-32 20-32s21 13 20 32c0 8 2 16 8 23 5 6 3 15-6 20-7 4-14 6-22 6s-15-2-22-6c-9-5-11-14-6-20 6-7 8-15 8-23z" fill="#2E3271"/>
    <path d="M36 70c4 6 9 9 14 9s10-3 14-9" stroke="#262A5E" stroke-width="2" fill="none" stroke-linecap="round"/>
    <ellipse cx="50" cy="50" rx="12.6" ry="14.6" fill="#EDBE9C"/>
    <path d="M37.2 46c1-9 6-13.5 12.8-13.5S61.8 37 62.8 46c-4-5-8-6.6-12.8-6.6S41.2 41 37.2 46z" fill="#2E3271"/>
    <path d="M43 45.6l4.2-.6M53 45l4.2.6" stroke="#3A241B" stroke-width="1.5" stroke-linecap="round"/>
    <ellipse cx="45.3" cy="49.6" rx="1.35" ry="1.75" fill="#24141F"/><ellipse cx="54.7" cy="49.6" rx="1.35" ry="1.75" fill="#24141F"/>
    <circle cx="42.6" cy="54.4" r="2.3" fill="#F29C86" opacity=".55"/><circle cx="57.4" cy="54.4" r="2.3" fill="#F29C86" opacity=".55"/>
    <path d="M50 51l-1.2 3.6h2.2" stroke="#C98D6E" stroke-width="1.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M46.6 58.2q3.4 3 6.8 0" stroke="#A2483F" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M38 76c-4 8-2 15 4 17M62 76c3 7 2 12-2 15" stroke="#C9CED6" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <circle cx="44" cy="94" r="3.8" fill="#E9ECF1" stroke="#8C93A1" stroke-width="1.3"/>
    <g transform="rotate(-12 70 92)"><rect x="56" y="80" width="27" height="22" rx="3" fill="${C.plum}"/><rect x="58.5" y="82.5" width="22" height="3" rx="1.5" fill="${C.yellow}"/><rect x="56" y="98" width="27" height="4" fill="#F3EEF5"/></g>
    <ellipse cx="57" cy="96" rx="4.6" ry="3.6" fill="#EDBE9C"/>
  </g>`;
}

// 👋 طالب بشعر كيرلي وسكراب، يأشّر سلام
function boy(bg = C.orange) {
  const k = "b" + ++uid;
  return `<clipPath id="${k}"><rect width="100" height="100" rx="20"/></clipPath>
  <g clip-path="url(#${k})">
    <rect width="100" height="100" fill="${bg}"/>
    <circle cx="16" cy="86" r="24" fill="#fff" opacity=".18"/>
    <path d="M70 80c4-10 6-22 9-33" stroke="#2C9C97" stroke-width="11" stroke-linecap="round" fill="none"/>
    <path d="M77.5 52c1.5-6 2.6-11 3.6-15" stroke="#C68A62" stroke-width="8" stroke-linecap="round" fill="none"/>
    <g fill="#C68A62"><rect x="74.5" y="20" width="4.2" height="13" rx="2.1"/><rect x="79" y="18" width="4.2" height="14" rx="2.1"/><rect x="83.4" y="20" width="4" height="13" rx="2"/><rect x="87.4" y="24" width="3.6" height="11" rx="1.8"/><rect x="70.4" y="30" width="4" height="9" rx="2" transform="rotate(-38 72.4 34.5)"/><ellipse cx="81.5" cy="35" rx="8" ry="6.6"/></g>
    <path d="M10 104c2-21 18-32 40-32s38 11 40 32z" fill="#2FA6A1"/>
    <path d="M41 72l9 13 9-13z" fill="#1F8A86"/>
    <path d="M44 64h12v9c-2 3-4 4-6 4s-4-1-6-4z" fill="#AE7550"/>
    <ellipse cx="36.8" cy="47.5" rx="2.6" ry="3.6" fill="#B87D57"/><ellipse cx="63.2" cy="47.5" rx="2.6" ry="3.6" fill="#B87D57"/>
    <ellipse cx="50" cy="47" rx="13.4" ry="15.6" fill="#C68A62"/>
    <g fill="#1E1512"><circle cx="40" cy="35" r="6.4"/><circle cx="46.5" cy="30.6" r="7.2"/><circle cx="54.6" cy="30.8" r="7.2"/><circle cx="61" cy="35.6" r="6.2"/><circle cx="36.8" cy="41" r="4.2"/><circle cx="63.4" cy="41.4" r="4"/><path d="M36.4 42c2-6 7-9.6 13.6-9.6S61.6 36 63.6 42c-4.2-2.6-8.4-3.6-13.6-3.6S40.6 39.4 36.4 42z"/></g>
    <path d="M42.6 44.4l4.6-.9M52.8 43.5l4.6.9" stroke="#1E1512" stroke-width="1.9" stroke-linecap="round"/>
    <path d="M42.8 48.6q2.4-2.2 4.8 0M52.4 48.6q2.4-2.2 4.8 0" stroke="#24141F" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <path d="M50 49.6l-1.3 3.8h2.4" stroke="#9C6646" stroke-width="1.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M44.8 55.4q5.2 6.2 10.4 0z" fill="#7A2E2A"/><path d="M46 55.6q4 1.4 8 0v.9q-4 1.3-8 0z" fill="#fff"/>
  </g>`;
}

// 🔬 مجهر
function scope(bg = C.teal) {
  const k = "s" + ++uid;
  return `<clipPath id="${k}"><rect width="100" height="100" rx="20"/></clipPath>
  <g clip-path="url(#${k})">
    <rect width="100" height="100" fill="${bg}"/>
    <circle cx="80" cy="80" r="26" fill="#fff" opacity=".2"/>
    <rect x="24" y="78" width="52" height="9" rx="4.5" fill="${C.plum2}"/>
    <path d="M56 78c10-6 13-17 9-28-3-8-9-12-16-14" stroke="${C.plum}" stroke-width="9" fill="none" stroke-linecap="round"/>
    <rect x="30" y="58" width="34" height="6" rx="3" fill="${C.plum2}"/>
    <rect x="40" y="52" width="16" height="3" rx="1.5" fill="#fff" opacity=".9"/>
    <g transform="rotate(-28 42 36)"><rect x="35" y="16" width="14" height="34" rx="5" fill="#fff"/><rect x="33" y="12" width="18" height="8" rx="3" fill="${C.yellow}"/><rect x="37.5" y="48" width="9" height="8" rx="2" fill="#8C93A1"/></g>
    <circle cx="66" cy="50" r="4" fill="${C.yellow}"/>
  </g>`;
}

// 💬 فقاعة ملف (محاضرة)، و❤️ تفاعل
const bubble = (x, y, w = 120) => `<g transform="translate(${x} ${y})">
  <rect width="${w}" height="36" rx="18" fill="#fff"/><rect x="${w - 34}" y="7" width="22" height="22" rx="6" fill="${C.plum}"/>
  <path d="M${w - 28} 14h10M${w - 28} 18.5h10M${w - 28} 23h6" stroke="${C.yellow}" stroke-width="2" stroke-linecap="round"/>
  <rect x="14" y="11" width="${w - 58}" height="5" rx="2.5" fill="#E8E3EC"/><rect x="${14 + (w - 58) * 0.35}" y="21" width="${(w - 58) * 0.65}" height="5" rx="2.5" fill="#E8E3EC"/></g>`;
const heart = (x, y) => `<g transform="translate(${x} ${y})"><rect width="50" height="24" rx="12" fill="#fff"/>
  <path d="M34 8.2c1.6-2.4 5.6-2 5.6 1.4 0 3-3.4 5-5.6 6.8-2.2-1.8-5.6-3.8-5.6-6.8 0-3.4 4-3.8 5.6-1.4z" fill="#E0245E"/>
  <text x="17" y="16.6" text-anchor="middle" font-size="11" font-weight="800" fill="${C.ink}" font-family="inherit">50</text></g>`;
const spark = (x, y, r = 6, f = C.yellow) => `<path d="M${x} ${y - r}C${x + r * 0.16} ${y - r * 0.16} ${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y}C${x + r * 0.16} ${y + r * 0.16} ${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r}C${x - r * 0.16} ${y + r * 0.16} ${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y}C${x - r * 0.16} ${y - r * 0.16} ${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r}z" fill="${f}"/>`;
const at = (x, y, s, art) => `<g transform="translate(${x} ${y}) scale(${s / 100})">${art}</g>`;

// الرئيسية (صغيرة، يم التحية)
export function heroArt() {
  return `<svg viewBox="0 0 190 150" class="sk-art" aria-hidden="true" focusable="false">
    ${at(98, 6, 84, girl())}${at(8, 58, 78, boy())}
    ${heart(104, 112)}${spark(92, 22, 6)}${spark(20, 40, 4, "#fff")}${spark(176, 104, 4.5, "#fff")}</svg>`;
}
// صفحة الدخول (كبيرة)
export function landingArt() {
  return `<svg viewBox="0 0 360 300" class="sk-art" aria-hidden="true" focusable="false">
    ${at(196, 14, 132, girl())}${bubble(36, 52, 150)}
    ${at(30, 120, 116, scope())}${at(206, 158, 118, boy())}
    ${heart(150, 150)}${bubble(150, 254, 150)}
    ${spark(182, 30, 8)}${spark(22, 30, 5, "#fff")}${spark(342, 170, 6, "#fff")}${spark(170, 226, 5)}${spark(30, 266, 4, "#fff")}</svg>`;
}
// مربع صغير وحده (سطر «ماكو تبليغات جديدة»)
export function spotArt() {
  return `<svg viewBox="0 0 100 100" class="sk-spot" aria-hidden="true" focusable="false">${boy(C.yellow)}</svg>`;
}
