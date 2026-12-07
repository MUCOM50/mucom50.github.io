// 📐 هندسة الكتابة (بدون أي واجهة): تمييز الأشكال، اللاسو، الممحاة الجزئية، التحريك والتكبير
//  النقاط: مصفوفة مسطّحة [x, y, ضغط, x, y, ضغط, …] بوحدات الصفحة (نقاط PDF)

export const pts = (d) => { const o = []; for (let i = 0; i < d.length; i += 3) o.push([d[i], d[i + 1]]); return o; };
const flat = (P, p = 0.5) => P.flatMap(([x, y]) => [round(x), round(y), p]);
const round = (v) => Math.round(v * 100) / 100;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
  const t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0;
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}
export function bbox(d) {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < d.length; i += 3) { b[0] = Math.min(b[0], d[i]); b[1] = Math.min(b[1], d[i + 1]); b[2] = Math.max(b[2], d[i]); b[3] = Math.max(b[3], d[i + 1]); }
  return b;
}
// Ramer–Douglas–Peucker
export function rdp(P, eps) {
  if (P.length < 3) return P.slice();
  let idx = 0, mx = 0;
  for (let i = 1; i < P.length - 1; i++) { const d = segDist(P[i], P[0], P[P.length - 1]); if (d > mx) { mx = d; idx = i; } }
  if (mx <= eps) return [P[0], P[P.length - 1]];
  return [...rdp(P.slice(0, idx + 1), eps).slice(0, -1), ...rdp(P.slice(idx), eps)];
}
const angle = (a, b, c) => { const v1 = [a[0] - b[0], a[1] - b[1]], v2 = [c[0] - b[0], c[1] - b[1]]; const m = Math.hypot(...v1) * Math.hypot(...v2) || 1; return (Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / m))) * 180) / Math.PI; };

/* ---------- ارسم وانطر: الخط يصير شكل مضبوط ---------- */
// يرجّع { kind, d } أو null إذا الخط مو شكل واضح
export function recognize(d) {
  const P = pts(d); if (P.length < 4) return null;
  const b = bbox(d), diag = Math.hypot(b[2] - b[0], b[3] - b[1]); if (diag < 14) return null;
  let len = 0; for (let i = 1; i < P.length; i++) len += dist(P[i - 1], P[i]);
  const a = P[0], z = P[P.length - 1], chord = dist(a, z);
  // خط مستقيم: كل النقاط قريبة من الخط بين البداية والنهاية
  if (chord > 0.85 * len || (chord > 18 && Math.max(...P.map((p) => segDist(p, a, z))) < Math.max(4, 0.055 * chord))) return { kind: "line", d: flat([a, z]) };
  if (chord > Math.max(0.22 * len, 0.3 * diag)) return null; // مو مسكّر ← ما نغيّره
  const C = P.slice(); if (dist(C[0], C[C.length - 1]) > 0.5) C.push(C[0]);
  let S = rdp(C, 0.075 * diag);
  if (S.length > 2 && dist(S[0], S[S.length - 1]) < 0.2 * diag) S = S.slice(0, -1); // نشيل نقطة الإغلاق
  // الزوايا الحادة بس (نشيل النقاط اللي على خط تقريباً)
  S = S.filter((p, i) => { const pr = S[(i - 1 + S.length) % S.length], nx = S[(i + 1) % S.length]; return angle(pr, p, nx) < 160; });
  if (S.length === 3) return { kind: "tri", d: flat([...S, S[0]]) };
  if (S.length === 4) {
    const ang = S.map((p, i) => angle(S[(i + 3) % 4], p, S[(i + 1) % 4]));
    if (ang.every((x) => Math.abs(x - 90) < 25)) {
      const tilt = Math.abs(((Math.atan2(S[1][1] - S[0][1], S[1][0] - S[0][0]) * 180) / Math.PI) % 90);
      if (Math.min(tilt, 90 - tilt) < 12) return { kind: "rect", d: flat([[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]], [b[0], b[1]]]) };
    }
    return { kind: "quad", d: flat([...S, S[0]]) };
  }
  // بيضوي/دائرة: النقاط على حافة البيضوي اللي يحوطها
  const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2; let rx = (b[2] - b[0]) / 2, ry = (b[3] - b[1]) / 2;
  if (rx < 4 || ry < 4) return null;
  const err = P.reduce((s, p) => s + Math.abs(Math.hypot((p[0] - cx) / rx, (p[1] - cy) / ry) - 1), 0) / P.length;
  if (err > 0.22) return null;
  if (Math.abs(rx - ry) / Math.max(rx, ry) < 0.14) rx = ry = (rx + ry) / 2;
  const E = []; for (let i = 0; i <= 64; i++) { const t = (i / 64) * Math.PI * 2; E.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)]); }
  return { kind: rx === ry ? "circle" : "ellipse", d: flat(E) };
}

/* ---------- اللاسو ---------- */
export function inPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-9) + xi) inside = !inside;
  }
  return inside;
}
const RECT = (it) => it.t === "tp" || it.t === "im"; // شريط الإخفاء والصورة: مستطيل { x, y, w, h }
export function picked(it, poly) {
  if (it.t === "x") return inPoly(it.x + it.w / 2, it.y + textH(it) / 2, poly);
  if (RECT(it)) return inPoly(it.x + it.w / 2, it.y + it.h / 2, poly);
  const n = it.d.length / 3; let k = 0;
  for (let i = 0; i < it.d.length; i += 3) if (inPoly(it.d[i], it.d[i + 1], poly)) k++;
  return n <= 2 ? k > 0 : k / n >= 0.5;
}
// ارتفاع النص: المقاس وقت الكتابة (h)، وإذا ماكو نحسبه من عدد الأسطر
export const textH = (it) => it.h || it.s * 1.35 * Math.max(1, String(it.v || "").split("\n").length);
export function box(it) {
  if (it.t === "x") return [it.x, it.y, it.x + it.w, it.y + textH(it)];
  if (RECT(it)) return [it.x, it.y, it.x + it.w, it.y + it.h];
  const b = bbox(it.d), m = it.w / 2; return [b[0] - m, b[1] - m, b[2] + m, b[3] + m];
}
export function boxes(items) { const b = [Infinity, Infinity, -Infinity, -Infinity]; for (const it of items) { const x = box(it); b[0] = Math.min(b[0], x[0]); b[1] = Math.min(b[1], x[1]); b[2] = Math.max(b[2], x[2]); b[3] = Math.max(b[3], x[3]); } return b; }
// نسخة متحركة/مكبّرة (حول النقطة ox,oy)
export function moved(it, dx, dy) {
  const c = JSON.parse(JSON.stringify(it));
  if (c.t === "x" || RECT(c)) { c.x = round(c.x + dx); c.y = round(c.y + dy); return c; }
  for (let i = 0; i < c.d.length; i += 3) { c.d[i] = round(c.d[i] + dx); c.d[i + 1] = round(c.d[i + 1] + dy); }
  return c;
}
export function scaled(it, ox, oy, s) {
  const c = JSON.parse(JSON.stringify(it));
  if (c.t === "x") { c.x = round(ox + (c.x - ox) * s); c.y = round(oy + (c.y - oy) * s); c.w = round(c.w * s); c.s = round(Math.max(5, c.s * s)); if (c.h) c.h = round(c.h * s); return c; }
  if (RECT(c)) { c.x = round(ox + (c.x - ox) * s); c.y = round(oy + (c.y - oy) * s); c.w = round(Math.max(4, c.w * s)); c.h = round(Math.max(4, c.h * s)); return c; }
  for (let i = 0; i < c.d.length; i += 3) { c.d[i] = round(ox + (c.d[i] - ox) * s); c.d[i + 1] = round(oy + (c.d[i + 1] - oy) * s); }
  c.w = round(Math.max(0.3, c.w * s)); return c;
}

/* ---------- الممحاة ---------- */
export function touches(it, x, y, r) {
  if (it.t === "x" || RECT(it)) { const b = box(it); return x > b[0] - r && x < b[2] + r && y > b[1] - r && y < b[3] + r; }
  const rr = r + it.w / 2, b = bbox(it.d);
  if (x < b[0] - rr || x > b[2] + rr || y < b[1] - rr || y > b[3] + rr) return false;
  const d = it.d;
  if (d.length === 3) return Math.hypot(x - d[0], y - d[1]) <= rr;
  for (let i = 0; i + 3 < d.length; i += 3) if (segDist([x, y], [d[i], d[i + 1]], [d[i + 3], d[i + 4]]) <= rr) return true;
  return false;
}
// الممحاة الجزئية: نشيل النقاط اللي جوّا الدائرة والخط ينقسم لقطع. يرجّع null إذا ما لمسته
export function cut(it, x, y, r) {
  if (it.t !== "s" || !touches(it, x, y, r)) return null;
  const rr = r + it.w / 2, step = Math.max(0.8, rr / 2), parts = []; let cur = [], gone = 0;
  const d = dense(it.d, step);
  for (let i = 0; i < d.length; i += 3) {
    if (Math.hypot(d[i] - x, d[i + 1] - y) <= rr) { gone++; if (cur.length) parts.push(cur); cur = []; }
    else cur.push(d[i], d[i + 1], d[i + 2]);
  }
  if (!gone) return null;
  if (cur.length) parts.push(cur);
  return parts.filter((p) => p.length >= 6).map((p) => ({ ...it, d: p }));
}
// نقاط إضافية على المقاطع الطويلة (خط مستقيم أو شكل) حتى الممحاة الجزئية تقصّه بمكانه
function dense(d, step) {
  const o = [d[0], d[1], d[2]];
  for (let i = 3; i < d.length; i += 3) {
    const x0 = d[i - 3], y0 = d[i - 2], p0 = d[i - 1], x1 = d[i], y1 = d[i + 1], p1 = d[i + 2], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step);
    for (let k = 1; k < n; k++) { const t = k / n; o.push(round(x0 + (x1 - x0) * t), round(y0 + (y1 - y0) * t), p0 + (p1 - p0) * t); }
    o.push(x1, y1, p1);
  }
  return o;
}

// النقطة على عنصر؟ (ضغطة على شريط إخفاء أو صورة)
export const hitRect = (it, x, y, pad = 0) => RECT(it) && x >= it.x - pad && x <= it.x + it.w + pad && y >= it.y - pad && y <= it.y + it.h + pad;
