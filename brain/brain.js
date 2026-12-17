// 🧠 مجسم «العقل» — صفحة مستقلة (مو بـ SHELL، وsw.js يتركها). بالمفتاح (حسن وأحمد): كلشي. بلا مفتاح = 👀 «مشاهدة بس» لأي طالب
//   (قرار حسن 17/12 — م26 بـ FEASIBILITY.md): العقل يشتغل وخطوط الضوء وحلقة الدستور، بلا كلام ولا أرقام ولا ألوان حالة (p.json).
//   الكامل:
//   ما تحمّل شي من المنصة ولا تقرا من Firebase — تقرا ملف الحالة المشفّر s.enc من فرع brain (العقل يكتبه كل نص ساعة: .github/scripts/brain.py)
//   وتفكّه (AES-256-GCM بـ WebCrypto) بمفتاح محفوظ بهالتلفون. المفتاح يوصل برابط بإشعار «🧠 العقل جاهز» (#k=…): ينحفظ ويختفي من الرابط.
//   المجسم: العقل بالنص، الأجزاء الستة حواليه بألوان (أخضر زين · أصفر يراقبه · أحمر يحتاج حسن)، خطوط ضوء للأحداث،
//   والدستور حلقة ذهبية تضوي وقت الفحص. Canvas 2D بإسقاط 3D (يشتغل بكل تلفون بلا WebGL)، و«تقليل الحركة» يوقف الدوران.
const SRC = "https://raw.githubusercontent.com/MUCOM50/mucom50.github.io/brain/s.enc", PUB = SRC.replace("s.enc", "p.json");
const KK = "mucom50.brainKey", KS = "mucom50.brainS";
const PARTS = [["deploy", "النشر"], ["phones", "التلفونات"], ["ai", "الذكاء الاصطناعي"], ["exams", "الامتحانات"], ["req", "الطلبات"], ["usage", "الاستهلاك"]];
const RGB = { ok: [63, 210, 155], watch: [245, 189, 60], red: [244, 114, 114], off: [120, 132, 156], calm: [214, 178, 110] };   // calm = المشاهدة (لون واحد)
const LVL = { ok: "كلشي زين", watch: "يراقب", red: "يحتاجك" };
const WHO = [["👤", "إلك"], ["🏛️", "المنصة"], ["📚", "الدراسة"], ["📝", "المحتوى"], ["🧠", "AI"]];
const TAU = Math.PI * 2, RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const mix = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
const bgd = (ms) => new Date(ms + 3 * 3600e3);   // بغداد +3 طول السنة
const hm = (ms) => bgd(ms).toISOString().slice(11, 16);
const dmy = (ms) => { const d = bgd(ms); return `${d.getUTCDate()}/${d.getUTCMonth() + 1}`; };
const ago = (ms) => { const m = Math.max(0, Math.round((Date.now() - ms) / 6e4)); return m < 1 ? "هسه" : m < 60 ? `قبل ${m} دقيقة` : m < 1440 ? `قبل ${Math.floor(m / 60)} ساعة` : `قبل ${Math.floor(m / 1440)} يوم`; };
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }, del: (k) => { try { localStorage.removeItem(k); } catch {} } };
const partName = (p) => (PARTS.find((x) => x[0] === p) || [0, p === "law" ? "الدستور" : "العقل"])[1];

// ---------- 🔒 المفتاح والفك ----------
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const unb64u = (s) => unb64(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4));
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
function takeKey() {   // من الرابط (مرة وحدة) ← التلفون، والرابط ينمسح من الشريط والتاريخ
  const m = location.hash.match(/[#&]k=([A-Za-z0-9_-]{43})(?:&|$)/);
  if (m) store.set(KK, m[1]);
  if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  return store.get(KK);
}
async function unseal(blob, k) {
  const d = JSON.parse(blob), raw = unb64u(k);
  const kid = hex(await crypto.subtle.digest("SHA-256", raw)).slice(0, 8);
  if (d.kid !== kid) throw Object.assign(new Error("kid"), { kid: true });
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(d.iv), additionalData: new TextEncoder().encode(kid) }, key, unb64(d.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}
async function pull() {
  const r = await fetch(`${SRC}?t=${Math.floor(Date.now() / 6e4)}`, { cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" });
  if (r.status === 404) throw Object.assign(new Error("new"), { fresh: true });
  if (!r.ok) throw new Error("http " + r.status);
  return r.text();
}

// ---------- 🧊 المجسم ----------
function rnd(seed) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
function cloud(N) {   // سحابة نقاط بشكل دماغ: نصفين بتلافيف + المخيخ + جذع الدماغ (ثابتة: نفس الشكل كل مرة)
  const R = rnd(50), P = new Float32Array(N * 4);
  const fold = (x, y, z) => 0.075 * Math.sin(9.5 * y + 4 * Math.sin(5 * z)) * Math.cos(7.5 * z + 2.2 * x) + 0.025 * Math.sin(17 * z + 11 * y);
  for (let i = 0; i < N; i++) {
    const u = R() * 2 - 1, t = R() * TAU, r = Math.sqrt(1 - u * u), dx = r * Math.cos(t), dy = u, dz = r * Math.sin(t), part = R();
    let x, y, z, k = 0;
    if (part < 0.85) {
      const h = dx >= 0 ? 1 : -1;
      x = h * (Math.abs(dx) * 0.57 + 0.04); y = dy * 0.5; z = dz * 0.8;
      if (y < -0.16) y = -0.16 + (y + 0.16) * 0.5;
      x *= 1 - 0.12 * Math.max(0, z);
      const f = 1 + fold(x, y, z); x *= f; y = y * f + 0.07; z *= f;
    } else if (part < 0.96) { x = dx * 0.4; y = dy * 0.15 - 0.33; z = dz * 0.24 - 0.52; k = 1; }
    else { const s = R(), a = R() * TAU; x = Math.cos(a) * 0.07; y = -0.3 - s * 0.42; z = -0.22 + s * 0.08 + Math.sin(a) * 0.07; k = 2; }
    P.set([x * 1.14, y * 1.14, z * 1.14, k], i * 4);
  }
  return P;
}
function sprite(c) {
  const s = document.createElement("canvas"); s.width = s.height = 64;
  const g = s.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, rgb(c, 1)); gr.addColorStop(0.16, rgb(c, 0.6)); gr.addColorStop(0.45, rgb(c, 0.13)); gr.addColorStop(1, rgb(c, 0));
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return s;
}
function Scene(cv, labels, onPick) {
  const ctx = cv.getContext("2d"), D = 4.8, NB = 5;
  const B = cloud(1500), NP = B.length / 4, bx = Array.from({ length: NB }, () => new Float32Array(NP * 2)), bn = new Int32Array(NB);
  const SP = Object.fromEntries(Object.entries({ ...RGB, white: [236, 244, 255], gold: [214, 178, 110] }).map(([k, c]) => [k, sprite(c)]));
  const NODES = PARTS.map(([id], i) => { const a = -Math.PI / 2 + (i / PARTS.length) * TAU; return { id, x: Math.cos(a) * 1.62, y: i % 2 ? 0.34 : -0.24, z: Math.sin(a) * 1.62, lvl: "off", sx: 0, sy: 0, sz: 0, f: 1 }; });
  const CURV = NODES.map((n) => Array.from({ length: 22 }, (_, j) => { const t = j / 21, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;
    return [a * n.x + b * n.x * 0.42, a * n.y + b * (n.y + 0.8) + c * 0.08, a * n.z + b * n.z * 0.42]; }));
  const RING = Array.from({ length: 200 }, (_, i) => { const a = (i / 200) * TAU, x = Math.cos(a) * 1.13, z0 = Math.sin(a) * 1.13;   // مايلة شوية حول العقل
    const y = -z0 * Math.sin(0.3), z = z0 * Math.cos(0.3), c = Math.cos(-0.16), s = Math.sin(-0.16); return [x * c - y * s, x * s + y * c - 0.02, z, a]; });
  const STARS = (() => { const R = rnd(7); return Array.from({ length: 80 }, () => [R(), R(), 0.3 + R() * 0.9, R() * TAU]); })();
  const LB = NODES.map((n, i) => { const e = document.createElement("button"); e.className = "lb"; e.type = "button"; e.dataset.p = n.id;
    e.innerHTML = `<i></i><b>${esc(PARTS[i][1])}</b>`; e.onclick = (ev) => { ev.stopPropagation(); onPick(n.id); }; labels.appendChild(e); return e; });
  let W = 0, H = 0, DPR = 1, ps = 90, raf = 0, last = 0, ry = 0.9, rx = 0.24, vel = 0, drag = null, st = null, sel = null, flash = 0, sweep = -1, slow = 0, low = false, mood = RGB.off, lawBad = false, nextAmb = 0;
  const pulses = [], fires = [], o = { x: 0, y: 0, z: 0, f: 1 };
  let cy = 1, sy = 0, cx = 1, sx = 0;
  const P = (x, y, z) => { const X = x * cy + z * sy, Z0 = -x * sy + z * cy, Y = y * cx - Z0 * sx, Z = y * sx + Z0 * cx, f = D / (D - Z);
    o.x = W / 2 + X * f * ps; o.y = H * 0.47 - Y * f * ps; o.z = Z; o.f = f; return o; };
  function size() { const r = cv.getBoundingClientRect(); DPR = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height;
    cv.width = Math.max(1, Math.round(W * DPR)); cv.height = Math.max(1, Math.round(H * DPR)); ps = Math.min(W * 0.27, H * 0.3); LB.forEach((e) => (e._w = 0)); req(); }
  function pulse(n, a, c) { pulses.push({ n, t0: performance.now(), dur: 1700 + 500 * Math.random(), a, c }); req(); }
  function draw(t) {
    cy = Math.cos(ry); sy = Math.sin(ry); cx = Math.cos(rx); sx = Math.sin(rx);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.globalCompositeOperation = "source-over";
    const g0 = ctx.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, Math.max(W, H) * 0.75);
    g0.addColorStop(0, "#0c1322"); g0.addColorStop(1, "#05070d"); ctx.fillStyle = g0; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    for (const [u, v, s, ph] of STARS) { ctx.fillStyle = `rgba(200,215,255,${0.08 + 0.1 * Math.sin(t / 1300 + ph) ** 2})`; ctx.fillRect(u * W, v * H, s, s); }
    // الخطوط: من كل جزء للعقل
    NODES.forEach((n, i) => { const c = RGB[n.lvl] || RGB.off; ctx.strokeStyle = rgb(c, sel === n.id ? 0.55 : 0.16); ctx.lineWidth = sel === n.id ? 1.4 : 1; ctx.beginPath();
      CURV[i].forEach(([x, y, z], j) => { P(x, y, z); j ? ctx.lineTo(o.x, o.y) : ctx.moveTo(o.x, o.y); }); ctx.stroke(); });
    // العقل: نقاط بحسب العمق (القريب أوضح) — والإضافة (lighter) ما تحتاج ترتيب
    const col = mix([200, 222, 255], mood, st ? 0.32 : 0.1); bn.fill(0);
    for (let i = 0; i < NP; i += low ? 2 : 1) { P(B[i * 4], B[i * 4 + 1], B[i * 4 + 2]); const b = Math.min(NB - 1, Math.max(0, Math.floor(((o.z + 0.85) / 1.7) * NB))); bx[b][bn[b] * 2] = o.x; bx[b][bn[b] * 2 + 1] = o.y; bn[b]++; }
    for (let b = 0; b < NB; b++) { const s = (0.9 + 0.32 * b), a = 0.07 + 0.13 * b; ctx.fillStyle = rgb(col, a); const A = bx[b];
      for (let j = 0; j < bn[b]; j++) ctx.fillRect(A[j * 2] - s / 2, A[j * 2 + 1] - s / 2, s, s); }
    // نبض العقل من الداخل
    P(0, 0.06, 0); const cr = ps * (0.95 + 0.25 * flash), gc = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, cr);
    gc.addColorStop(0, rgb(mood, 0.13 + 0.3 * flash)); gc.addColorStop(1, rgb(mood, 0)); ctx.fillStyle = gc; ctx.fillRect(o.x - cr, o.y - cr, cr * 2, cr * 2);
    // خلايا تضوي (أكثر وقت الأحداث)
    if (!RM && Math.random() < (st ? 0.35 : 0.12) + flash) fires.push({ i: (Math.random() * NP) | 0, t0: t, d: 380 + Math.random() * 420 });
    for (let k = fires.length - 1; k >= 0; k--) { const f = fires[k], q = (t - f.t0) / f.d; if (q >= 1) { fires.splice(k, 1); continue; }
      P(B[f.i * 4], B[f.i * 4 + 1], B[f.i * 4 + 2]); const s = (7 + 5 * o.f) * (1 - q); ctx.globalAlpha = 0.9 * (1 - q); ctx.drawImage(SP.white, o.x - s, o.y - s, s * 2, s * 2); }
    ctx.globalAlpha = 1;
    // 📜 الدستور: حلقة ذهبية — تضوي وقت الفحص (sweep)
    const rc = lawBad ? RGB.red : [214, 178, 110], ang = sweep >= 0 ? sweep * TAU : -9;
    for (const [x, y, z, a] of RING) { P(x, y, z); let d = Math.abs(a - ang); d = Math.min(d, TAU - d); const k = sweep >= 0 ? Math.exp(-((d / 0.32) ** 2)) : 0;
      const al = 0.16 + 0.12 * ((o.z + 1.2) / 2.4) + (lawBad ? 0.12 * Math.sin(t / 420) ** 2 : 0);
      ctx.fillStyle = rgb(rc, Math.min(1, al)); ctx.fillRect(o.x - 0.9, o.y - 0.9, 1.8, 1.8);
      if (k > 0.04) { const s = 2 + 9 * k * o.f; ctx.globalAlpha = k; ctx.drawImage(lawBad ? SP.red : SP.gold, o.x - s, o.y - s, s * 2, s * 2); ctx.globalAlpha = 1; } }
    // نبضات الضوء: من الجزء للعقل
    for (let k = pulses.length - 1; k >= 0; k--) { const p = pulses[k], q = (t - p.t0) / p.dur; if (q >= 1) { pulses.splice(k, 1); flash = Math.min(1, flash + 0.45 * p.a);
        for (let m = 0; m < 6 * p.a; m++) fires.push({ i: (Math.random() * NP) | 0, t0: t, d: 500 + Math.random() * 400 }); continue; }
      const C = CURV[p.n], e = q * q * (3 - 2 * q);
      for (let m = 4; m >= 0; m--) { const s = Math.max(0, e - m * 0.035), j = Math.min(20.999, s * 21), j0 = j | 0, w = j - j0, A = C[j0], Bq = C[j0 + 1];
        P(A[0] + (Bq[0] - A[0]) * w, A[1] + (Bq[1] - A[1]) * w, A[2] + (Bq[2] - A[2]) * w); const r = (m ? 4 - m * 0.6 : 9) * o.f * (0.6 + 0.4 * p.a);
        ctx.globalAlpha = (m ? 0.5 - m * 0.09 : 1) * p.a; ctx.drawImage(SP[p.c] || SP.white, o.x - r, o.y - r, r * 2, r * 2); }
      ctx.globalAlpha = 1; }
    // الأجزاء الستة
    NODES.forEach((n) => { P(n.x, n.y, n.z); n.sx = o.x; n.sy = o.y; n.sz = o.z; n.f = o.f; const c = RGB[n.lvl] || RGB.off, on = sel === n.id;
      const s = (on ? 30 : 23) * o.f * (n.lvl === "red" ? 1 + 0.12 * Math.sin(t / 260) : 1); ctx.drawImage(SP[n.lvl] || SP.off, o.x - s, o.y - s, s * 2, s * 2);
      ctx.fillStyle = rgb(mix(c, [255, 255, 255], 0.55)); ctx.beginPath(); ctx.arc(o.x, o.y, 3.1 * o.f, 0, TAU); ctx.fill();
      if (n.lvl === "red" && !RM) { const q = (t % 1600) / 1600; ctx.strokeStyle = rgb(c, 0.55 * (1 - q)); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(o.x, o.y, (6 + 20 * q) * o.f, 0, TAU); ctx.stroke(); }
      if (on) { ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(o.x, o.y, 11 * o.f, 0, TAU); ctx.stroke(); } });
    // الأسماء (DOM — النص العربي واضح): بعيد عن العقل (فوك الجزء اللي ورا، وتحت اللي گدام)، وما تطلع برّا الشاشة
    NODES.forEach((n, i) => { const e = LB[i]; if (!e._w) e._w = e.offsetWidth || 70; const d = (n.sz + 1.6) / 3.2, above = n.y > 0;   // الجيران: واحد اسمه فوك والثاني جوّا
      const x = Math.min(W - e._w - 4, Math.max(4, n.sx - e._w / 2 + (n.sx - W / 2) * 0.08)), y = Math.max(2, Math.min(H - 30, above ? n.sy - 34 * n.f : n.sy + 12 * n.f));
      e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; e.style.opacity = (0.3 + 0.7 * d).toFixed(2); e.style.zIndex = String(Math.round(d * 10)); });
  }
  function frame(t) {
    raf = 0; const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016); last = t;
    if (!drag) { ry += ((RM ? 0 : 0.065) + vel) * dt; vel *= Math.pow(0.05, dt); }
    flash *= Math.pow(0.3, dt);
    if (sweep >= 0) { sweep += dt / 2.6; if (sweep > 1) sweep = -1; }
    if (!RM && st && t > nextAmb) { const w = NODES.map((n) => (n.lvl === "red" ? 3 : n.lvl === "watch" ? 2 : 1)), sum = w.reduce((a, b) => a + b, 0); let r = Math.random() * sum, i = 0;
      while ((r -= w[i]) > 0) i++; pulse(i, 0.35, NODES[i].lvl === "off" ? "white" : NODES[i].lvl); nextAmb = t + 2200 + Math.random() * 2600; }
    const a = performance.now(); draw(t); slow = slow * 0.95 + (performance.now() - a) * 0.05; if (slow > 22 && !low) low = true;
    if (!RM || drag || pulses.length || sweep >= 0 || fires.length) req();
  }
  let seen = true;   // ⚡ المجسم يوگف إذا نزلت للقوائم وطلع برّا الشاشة، ويرجع وقت يبين
  if ("IntersectionObserver" in window) new IntersectionObserver((L) => { seen = L[0].isIntersecting; if (seen) req(); }).observe(cv);
  function req() { if (!raf && !document.hidden && seen) raf = requestAnimationFrame(frame); }
  cv.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() }; vel = 0; });
  addEventListener("pointermove", (e) => { if (!drag) return; const dx = e.clientX - drag.x; drag.x = e.clientX; ry -= dx * 0.0075; vel = -dx * 0.25; req(); });
  const up = (e) => { if (!drag) return; const moved = Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0); drag = null;
    if (moved < 8) { const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
      let best = null, bd = 30; NODES.forEach((n) => { const d = Math.hypot(n.sx - px, n.sy - py); if (d < bd) { bd = d; best = n.id; } }); onPick(best); }
    req(); };
  addEventListener("pointerup", up); addEventListener("pointercancel", () => { drag = null; });
  addEventListener("resize", size); document.addEventListener("visibilitychange", req); size();
  return {
    set(s, prev) {
      st = s; mood = s ? RGB[s.mood] || RGB.off : RGB.off; lawBad = !!(s && s.law && s.law.ok === false);
      NODES.forEach((n, i) => { n.lvl = (s && s.parts && s.parts[n.id] && s.parts[n.id].lvl) || "off"; LB[i].style.setProperty("--c", rgb(RGB[n.lvl] || RGB.off)); LB[i].dataset.lvl = n.lvl; });
      if (s) {   // الدستور يضوي (فحص هالنسخة)، والأحداث الجديدة تطلع خطوط ضوء
        sweep = 0; const since = prev ? prev.at : s.at - 6 * 3600e3;
        (s.ev || []).filter((e) => e.at > since).slice(0, 8).reverse().forEach((e, k) => setTimeout(() => {
          const i = NODES.findIndex((n) => n.id === e.p); if (e.p === "law") sweep = 0; else if (i < 0) flash = 1;
          else pulse(i, 1, e.k === "red" ? "red" : e.k === "fix" ? "ok" : "white"); }, 900 + k * 800));
      }
      req();
    },
    select(id) { sel = id; LB.forEach((e) => e.classList.toggle("on", e.dataset.p === id)); req(); },
  };
}

// ---------- الصفحة ----------
let S = null, V = null, lastPull = 0;   // S = الحالة الكاملة (بالمفتاح) · V = المشاهدة
const scene = Scene($("#cv"), $("#labels"), (id) => pick(id));
function mood(l) { const m = $("#mood"); m.dataset.lvl = l || ""; m.textContent = l ? LVL[l] || l : "—"; }
function pick(id, fromList) {
  if (document.body.dataset.st === "watch") return;   // المشاهد يتفرّج بس
  scene.select(id); document.querySelectorAll(".pt").forEach((b) => b.classList.toggle("on", b.dataset.p === id));
  const p = id && S && S.parts && S.parts[id], h = $("#hint");
  if (!p) { h.textContent = "اسحب حتى تدوّره · دوس على أي جزء"; return; }
  h.textContent = `${partName(id)}: ${p.msg}`;
  if (fromList) $("#stage").scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "start" });
}
function msg(st, t, b, btns = "") {
  document.body.dataset.st = st; mood(null); $("#sub").textContent = t;
  $("#note").innerHTML = `<div class="msg"><b>${esc(t)}</b>${esc(b)}${btns}</div>`;
  const r = $("#retry"); if (r) r.onclick = () => load();
  const f = $("#note #forget"); if (f) f.onclick = forget;
  $("#foot").textContent = ""; scene.set(null);
}
function forget() { store.del(KK); store.del(KS); S = null; spectate(); }
async function spectate() {   // 👀 بلا مفتاح: العقل يشتغل بس — أي جزء نبض ومتى (p.json)، بلا كلام ولا أرقام ولا ألوان حالة
  document.body.dataset.st = "watch"; mood(null); S = null;
  $("#sub").textContent = "يشوف المنصة كل نص ساعة ويصلّح وحده"; $("#note").innerHTML = ""; $("#hint").textContent = "اسحب حتى تدوّره";
  $("#foot").textContent = "👀 مشاهدة بس";
  let p = null;
  try { const r = await fetch(`${PUB}?t=${Math.floor(Date.now() / 6e4)}`, { cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" }); if (r.ok) p = await r.json(); } catch {}
  lastPull = Date.now();
  const st = { at: +(p && p.at) || 0, mood: "calm", parts: Object.fromEntries(PARTS.map(([id]) => [id, { lvl: "calm" }])), law: {},
    ev: (p && Array.isArray(p.ev) ? p.ev : []).map((e) => ({ at: +e.at || 0, p: String(e.p || "") })) };
  if (!V || st.at !== V.at) { const prev = V; V = st; scene.set(st, prev && prev.at ? prev : null); }
}
function stamp() { if (!S) return; const late = Date.now() - S.at > 2 * 3600e3; $("#sub").textContent = `آخر تحديث ${ago(S.at)} · يتحدّث كل نص ساعة` + (late ? " · ⚠️ متأخر" : ""); }
function show(st, stale) {
  const prev = S; S = st; document.body.dataset.st = "live"; mood(st.mood); stamp();
  $("#note").innerHTML = stale ? `<div class="msg">📴 ماكو نت — هاي آخر حالة محفوظة بهالتلفون.</div>` : "";
  const L = st.last;
  $("#last").innerHTML = `<h3>آخر شي سوّاه</h3>` + (L ? `<p>${esc(L.t)}</p><small>${esc(hm(L.at))} · ${esc(ago(L.at))} · ${esc(partName(L.p))}</small>` : `<p>يراقب كلشي — ماكو شي احتاج يصلّحه.</p><small>آخر فحص ${esc(ago(st.at))}</small>`);
  const d = st.day || {}, same = d.d === bgd(Date.now()).toISOString().slice(0, 10);
  $("#today").innerHTML = `<div class="f"><b>${same ? +d.fix || 0 : 0}</b><span>صلّح وحده اليوم</span></div><div class="n"><b>${same ? +d.need || 0 : 0}</b><span>احتاجك اليوم</span></div>`;
  $("#parts").innerHTML = `<h3>الأجزاء</h3>` + PARTS.map(([id, nm]) => { const p = (st.parts || {})[id] || { lvl: "off", msg: "—" };
    return `<button class="pt" type="button" data-p="${id}" data-lvl="${esc(p.lvl)}" style="--c:${rgb(RGB[p.lvl] || RGB.off)}"><i class="dot"></i><b>${esc(nm)}</b><span>${esc(p.msg)}</span></button>`; }).join("");
  const T = st.todo || [];
  $("#todo").innerHTML = `<h3>قائمة التطوير · مرتّبة بالبيانات</h3>` + (T.length ? WHO.map(([w, nm]) => { const G = T.filter((t) => t.to === w); if (!G.length) return "";
    return `<div class="grp"><h4>${w} ${esc(nm)} <em>(${G.length})</em></h4><ol>${G.slice(0, 8).map((t) => `<li data-to="${w}">${esc(t.t)}<small>${esc(t.why || "")} · من ${esc(dmy(t.first || st.at))}</small></li>`).join("")}</ol></div>`; }).join("")
    : `<p class="muted">ماكو شي بالقائمة — العقل ما شاف شي يحتاج تطوير.</p>`);
  const W = st.law || {}; $("#law").classList.toggle("no", W.ok === false);
  $("#law").innerHTML = `<h3>📜 الدستور</h3><div class="ring"><i></i><div>${W.ok == null ? "فحص الدستور ما وصل بعد" : W.ok ? `كل المواد 🤖 عبرت (${+W.n || 0})` : `انكسرت ${(W.fail || []).length}`}<br><small class="muted">${W.at ? "آخر فحص " + esc(ago(W.at)) + " · " : ""}يفحصه ويقترح بس — ما يعدّله</small></div></div>`
    + ((W.fail || []).length ? `<ul>${W.fail.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "")
    + ((W.sug || []).length ? `<h3 style="margin-top:12px">مقترحات مواد (القرار إلك)</h3><ul>${W.sug.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "");
  const E = (st.ev || []).slice(0, 10);
  $("#ev").innerHTML = `<h3>الأحداث</h3>` + (E.length ? `<ul>${E.map((e) => `<li data-k="${esc(e.k)}"><time>${esc(hm(e.at))}</time><span>${esc(e.t)}</span></li>`).join("")}</ul>` : `<p class="muted">ماكو أحداث بعد.</p>`);
  $("#foot").innerHTML = `🔒 الملف مشفّر، ومفتاحه بهالتلفون بس · <button type="button" id="forget">انسَ المفتاح</button>`;
  $("#foot #forget").onclick = forget;
  document.querySelectorAll(".pt").forEach((b) => (b.onclick = () => pick(b.dataset.p, true)));
  scene.set(st, prev);
}
async function load() {
  const k = takeKey(); if (!k) return spectate();
  let blob = null, stale = false;
  try { blob = await pull(); store.set(KS, blob); lastPull = Date.now(); }
  catch (e) { if (e.fresh) return msg("new", "العقل بعده ما كتب أول حالة", "يكتبها خلال نص ساعة من أول تشغيل — ارجع بعدين."); blob = store.get(KS); stale = true; lastPull = Date.now(); }
  if (!blob) return msg("err", "ما وصلت حالة العقل", "تأكد من النت وجرّب.", `<br><button class="btn" type="button" id="retry">جرّب مرة ثانية</button>`);
  let st;
  try { st = await unseal(blob, k); }
  catch (e) { return msg("kid", e.kid ? "المفتاح تبدّل" : "ما انفك الملف", "اطلب رابط جديد من المنصة: الإدارة ← 🧠 العقل ← «ابعثلي الرابط».", `<br><button class="btn" type="button" id="forget">انسَ المفتاح</button>`); }
  if (!S || st.at !== S.at || stale) show(st, stale); else stamp();
}
setInterval(() => { stamp(); if (!document.hidden && (S || V) && Date.now() - lastPull > 4.5 * 6e4) load(); }, 6e4);
document.addEventListener("visibilitychange", () => { if (!document.hidden && (S || V) && Date.now() - lastPull > 2 * 6e4) load(); });
addEventListener("hashchange", () => { if (/[#&]k=/.test(location.hash)) load(); });   // الرابط انفتح بنفس الصفحة المفتوحة
load();
