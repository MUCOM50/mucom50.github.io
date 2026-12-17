// ✍️ رسم خطوط «دفتري» (بلا واجهة) — نفس الرسم بـ«دفتري» (reader.js) و«ورقة الملاحظات» (notepad.js) والمصغّرات.
//  الخط: { t: "s", k: "fp"|"pen"|"hl", c, w, d: [x, y, ضغط…], shape? } بنقاط الصفحة · k = بكسل لكل نقطة
// خط كامل (للصفحة، المصغّرات، والإعادة). ox/oy = إزاحة (للطبقة الحية بإحداثيات الشاشة)
export function strokeTo(g, s, k, ox = 0, oy = 0) {
  const d = s.d, n = d.length / 3; if (!n) return;
  const X_ = (i) => d[i * 3] * k + ox, Y_ = (i) => d[i * 3 + 1] * k + oy;
  g.strokeStyle = s.c; g.fillStyle = s.c; g.lineCap = "round"; g.lineJoin = "round";
  if (n === 1) { g.beginPath(); g.arc(X_(0), Y_(0), Math.max(0.6, (s.w * k) / 2), 0, 7); g.fill(); return; }
  if (s.k !== "fp" || s.shape) { // عرض ثابت (الجاف والهايلايتر والأشكال)
    g.lineWidth = Math.max(0.6, s.w * k); g.beginPath(); g.moveTo(X_(0), Y_(0));
    if (s.shape) for (let i = 1; i < n; i++) g.lineTo(X_(i), Y_(i));
    else { for (let i = 1; i < n - 1; i++) g.quadraticCurveTo(X_(i), Y_(i), (X_(i) + X_(i + 1)) / 2, (Y_(i) + Y_(i + 1)) / 2); g.lineTo(X_(n - 1), Y_(n - 1)); }
    g.stroke(); return;
  }
  segs(g, s, k, ox, oy, 1); tail(g, s, k, ox, oy);
}
export const segW = (s, k, i) => (s.k === "fp" && !s.shape ? Math.max(0.6, s.w * k * (0.5 + Math.min(1.2, s.d[i * 3 + 2] || 0.5))) : Math.max(0.6, s.w * k));
// الرسم الحي مقطع مقطع: كل إطار يرسم بس المقاطع الجديدة (مو الخط كله من جديد)
export function segs(g, s, k, ox, oy, from) {
  const d = s.d, n = d.length / 3; let i = Math.max(1, from);
  g.strokeStyle = s.c; g.lineCap = "round"; g.lineJoin = "round";
  for (; i < n - 1; i++) {
    const px = d[(i - 1) * 3] * k + ox, py = d[(i - 1) * 3 + 1] * k + oy, cx = d[i * 3] * k + ox, cy = d[i * 3 + 1] * k + oy, nx = d[(i + 1) * 3] * k + ox, ny = d[(i + 1) * 3 + 1] * k + oy;
    g.lineWidth = segW(s, k, i); g.beginPath(); g.moveTo(i === 1 ? px : (px + cx) / 2, i === 1 ? py : (py + cy) / 2); g.quadraticCurveTo(cx, cy, (cx + nx) / 2, (cy + ny) / 2); g.stroke();
  }
  return i;
}
export function tail(g, s, k, ox, oy) { // من آخر نص لآخر نقطة
  const d = s.d, n = d.length / 3; if (n < 2) return;
  const a = n - 2, b = n - 1, ax = d[a * 3] * k + ox, ay = d[a * 3 + 1] * k + oy, bx = d[b * 3] * k + ox, by = d[b * 3 + 1] * k + oy;
  g.strokeStyle = s.c; g.lineCap = "round"; g.lineWidth = segW(s, k, b); g.beginPath(); g.moveTo(n === 2 ? ax : (ax + bx) / 2, n === 2 ? ay : (ay + by) / 2); g.lineTo(bx, by); g.stroke();
}
