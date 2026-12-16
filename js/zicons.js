// ⚡ أيقونات الزون — مجموعة هندسية خطية بنفس روح النجمة الثمانية (بدل الإيموجي داخل الزون)
// كلها 24×24، خط 1.5، لونها currentColor — تتلوّن من CSS (ذهبي، لون المادة، أو رمادي)
const P = {
  // الغرف الخمس
  focus: '<circle cx="12" cy="12" r="9" stroke-dasharray="3.2 2.6"/><circle cx="12" cy="12" r="5"/><path d="M12.8 9.2l-2 3.1h2.4l-2 3.1"/>',
  review: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v3.8h-3.8"/><path d="M12 8.5l3.5 3.5-3.5 3.5-3.5-3.5z"/>',
  lab: '<path d="M9.5 3h5M10.5 3v6.2L5.6 17.6A2 2 0 0 0 7.3 20.6h9.4a2 2 0 0 0 1.7-3L13.5 9.2V3"/><path d="M7.6 14.5h8.8"/>',
  arena: '<path d="M12 3l9 9-9 9-9-9z"/><path d="M12 7.5l4.5 4.5-4.5 4.5-4.5-4.5z"/><path d="M12 3v4.5M21 12h-4.5M12 21v-4.5M3 12h4.5"/>',
  coach: '<rect x="6" y="6" width="12" height="12"/><rect x="6" y="6" width="12" height="12" transform="rotate(45 12 12)"/><circle cx="12" cy="12" r="2.2"/>',
  // حالة الطالب
  streak: '<path d="M12 3s5.5 4.3 5.5 10a5.5 5.5 0 0 1-11 0c0-2.8 1.7-4.6 2.8-5.7.2 2.1 1.1 3.2 2.4 3.5C11.1 8 12 3 12 3z"/>',
  rank: '<path d="M12 2.8l7.8 4.5v9.4L12 21.2l-7.8-4.5V7.3z"/><path d="M12 7.5l3.9 2.25v4.5L12 16.5l-3.9-2.25v-4.5z"/>',
  energy: '<rect x="3.5" y="7" width="15" height="10" rx="2"/><path d="M20.5 10.5v3"/><path d="M11.5 8.8l-2.2 3.4h2.8l-2.2 3.4"/>',
  // المهام والامتحانات
  mission: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/><path d="M17 7l3.5-3.5M18 3.5h2.5V6"/>',
  exam: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 9.5h16M8.5 3v4M15.5 3v4"/><path d="M12 12l2 2-2 2-2-2z"/>',
  map: '<rect x="4" y="4" width="7" height="7"/><rect x="13" y="4" width="7" height="7"/><rect x="4" y="13" width="7" height="7"/><path d="M13 13h7v7h-7z" fill="currentColor" fill-opacity=".25"/>',
  // أدوات
  voice: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
  camera: '<path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z"/><circle cx="12" cy="13.2" r="3.4"/>',
  chain: '<rect x="3" y="9" width="6" height="6" rx="1.5"/><rect x="15" y="9" width="6" height="6" rx="1.5"/><path d="M9 12h6M13 10l2 2-2 2"/>',
  link: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.3 11l7.4-3.8M8.3 13l7.4 3.8"/>',
  file: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 15.5h5"/>',
  play: '<path d="M8 5.5l11 6.5-11 6.5z"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  // دفتر أغلاطي · «أدوات أكثر»
  book: '<path d="M6 3.5h11.5v17H6a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 6 3.5z"/><path d="M4.5 17.5A1.5 1.5 0 0 1 6 16h11.5"/><path d="M9 3.5v6l2-1.4 2 1.4v-6"/>',
  more: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><path d="M16.75 13.8v6M13.75 16.8h6"/>'
};
// zi("focus") → نص SVG جاهز يندمج بالـ HTML
export function zi(name, size = 22, cls = "") {
  const d = P[name]; if (!d) return "";
  return `<svg class="zi ${cls}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
}
export const ZI_NAMES = Object.keys(P);
