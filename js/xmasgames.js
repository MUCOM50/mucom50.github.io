// 🎮 ألعاب الكريسماس (محادثة المنصة) — بعيدة عن الدراسة، طلب حسن 00:53:
//   🎁 كدّس الهدايا: الهدية تتمرجح، اضغط حتى تنزل فوق اللي قبلها — اللي يطلع برّا ينقص، وكلما كدّست أكثر تسرع
//   🛷 لقّف الهدايا: حرّك الزلّاجة بإصبعك، لقّف الهدايا (الذهبية = 5)، وابتعد عن الفحم — 3 قلوب
//   🧠 طابق الزينة: 8 أزواج من كرات الشجرة — بأقل وقت وحركات
// كلشي بالتلفون (أفضل نتيجة بـ localStorage) — صفر Firebase. والنتيجة تتشارك صورة ستوري.
import { needMember } from "./state.js";
import { $, $$, esc, toast, openSheet } from "./ui.js";
import { ornSvg, storyCanvas } from "./xmasfun.js";

const LSK = "mucom50.xg";
const best = () => { try { return JSON.parse(localStorage.getItem(LSK) || "{}"); } catch { return {}; } };
const setBest = (k, v) => { try { localStorage.setItem(LSK, JSON.stringify({ ...best(), [k]: v })); } catch {} };
const buzz = (ms = 12) => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };
const GAMES = [
  { k: "stack", e: "🎁", t: "كدّس الهدايا", s: "اضغط بالوقت الصح وابني أطول برج هدايا", unit: "هدية", hi: true },
  { k: "catch", e: "🛷", t: "لقّف الهدايا", s: "حرّك الزلّاجة، لقّف الهدايا وابتعد عن الفحم", unit: "نقطة", hi: true },
  { k: "mem", e: "🧠", t: "طابق الزينة", s: "8 أزواج من كرات الشجرة — بأقل وقت", unit: "ثانية", hi: false }
];
const fmtBest = (g) => { const b = best()[g.k]; return b == null ? "ما لعبتها بعد" : g.k === "mem" ? `أفضل وقت ${b} ث` : `أفضل نتيجة ${b}`; };

/* ---------- القائمة ---------- */
export function openGames() {
  if (needMember()) return;
  const b = openSheet(`<div class="xf-page xg-hub">
      <canvas class="xf-snow" aria-hidden="true"></canvas>
      <header class="xf-h"><small dir="ltr">MUCOM 50 · CHRISTMAS GAMES</small><h2>ألعاب الكريسماس</h2><p>استراحة من الدراسة 🎄 — دقيقة وحدة وترجع</p></header>
      <div class="xg-list">${GAMES.map((g, i) => `<button class="xg-g" data-g="${g.k}" style="--i:${i}"><i>${g.e}</i><span><b>${g.t}</b><small>${g.s}</small><em>${fmtBest(g)}</em></span><b class="xg-play">العب</b></button>`).join("")}</div>
    </div>`, "full xf-sheet");
  snow($(".xf-snow", b));
  $$("[data-g]", b).forEach((x) => (x.onclick = () => play(x.dataset.g)));
}
function play(k) { if (k === "stack") return stackGame(); if (k === "catch") return catchGame(); if (k === "mem") return memGame(); }

/* ---------- غلاف اللعبة: مسرح + شاشة بداية/نهاية ---------- */
function shell(g) {
  const b = openSheet(`<div class="xf-page xg-page">
      <header class="xg-top"><button class="xg-back" aria-label="الألعاب">‹ الألعاب</button><b>${g.e} ${g.t}</b><span class="xg-sc" id="xg-sc"></span></header>
      <div class="xg-stage" id="xg-st"><canvas id="xg-c" aria-label="${esc(g.t)}"></canvas><div class="xg-ov" id="xg-ov"></div></div>
    </div>`, "full xf-sheet");
  $(".xg-back", b).onclick = () => openGames();
  const st = $("#xg-st", b), cv = $("#xg-c", b), ov = $("#xg-ov", b);
  const fit = () => { const r = st.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); cv.style.width = r.width + "px"; cv.style.height = r.height + "px"; const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); return { W: r.width, H: r.height, c }; };
  const intro = (start) => {
    ov.hidden = false;
    ov.innerHTML = `<div class="xg-card"><i>${g.e}</i><b>${g.t}</b><p>${g.s}</p><small>${fmtBest(g)}</small><button class="xf-go" id="xg-go">ابدأ</button></div>`;
    $("#xg-go", ov).onclick = () => { ov.hidden = true; ov.innerHTML = ""; start(); };
  };
  const end = (score, again, extra = "") => {
    const prev = best()[g.k], rec = prev == null || (g.k === "mem" ? score < prev : score > prev);
    if (rec && (g.k === "mem" || score > 0)) setBest(g.k, score);
    ov.hidden = false; buzz(rec ? 30 : 15);
    ov.innerHTML = `<div class="xg-card end"><i>${rec && prev != null ? "🏆" : g.e}</i><b class="xg-n">${score}</b><small>${g.unit}${extra}</small>
      <p>${rec && prev != null ? "رقم قياسي جديد! 🎉" : prev != null ? `أفضل نتيجة: ${prev}${g.k === "mem" ? " ث" : ""}` : "أول محاولة — كمّل وكسّر رقمك"}</p>
      <div class="xg-row"><button class="xf-go" id="xg-ag">🔁 مرة ثانية</button><button class="xf-sec" id="xg-sh">📤 شارك</button></div></div>`;
    $("#xg-ag", ov).onclick = () => { ov.hidden = true; ov.innerHTML = ""; again(); };
    $("#xg-sh", ov).onclick = () => share(g, score, best()[g.k]);
  };
  return { b, st, cv, ov, fit, intro, end, score: (t) => ($("#xg-sc", b).textContent = t) };
}

/* ---------- 🎁 كدّس الهدايا ---------- */
const WRAP = ["#C8374D", "#2FA37A", "#D6B46C", "#3B6FB6", "#8B6FD1", "#E78FB3", "#C2773C", "#5FB49E"];
const RIB = ["#F4E2B0", "#F4E2B0", "#C8374D", "#F4E2B0", "#F4E2B0", "#FFFFFF", "#F4E2B0", "#C8374D"];
function giftBox(c, x, y, w, h, i, bow) {
  const col = WRAP[i % 8], rib = RIB[i % 8], r = Math.min(5, h * 0.18);
  c.fillStyle = col; rr(c, x, y, w, h, r); c.fill();
  c.fillStyle = "rgba(0,0,0,.16)"; rr(c, x, y + h * 0.72, w, h * 0.28, r); c.fill();
  c.fillStyle = "rgba(255,255,255,.18)"; c.fillRect(x + 3, y + 3, Math.max(0, w - 6), 3);
  if (w > 10) { c.fillStyle = rib; c.fillRect(x + w / 2 - Math.min(6, w * 0.08), y, Math.min(12, w * 0.16), h); }
  if (bow && w > 24) { c.fillStyle = rib; const bx = x + w / 2, by = y; c.beginPath(); c.ellipse(bx - 8, by - 5, 9, 5, -0.5, 0, 6.2832); c.ellipse(bx + 8, by - 5, 9, 5, 0.5, 0, 6.2832); c.fill(); c.beginPath(); c.arc(bx, by - 3, 3.4, 0, 6.2832); c.fill(); }
}
function rr(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, Math.max(0, w), h, r); else c.rect(x, y, Math.max(0, w), h); }
function stackGame() {
  const g = GAMES[0], S = shell(g);
  let W, H, c, raf = 0, st = null;
  const reset = () => {
    ({ W, H, c } = S.fit());
    const bh = Math.max(26, Math.min(40, H / 15)), base = Math.min(W * 0.6, 250), gy = H - 46;
    st = { bh, base, gy, boxes: [{ x: (W - base) / 2, w: base, i: -1 }], mov: null, cam: 0, camT: 0, deb: [], fx: [], over: false, perfect: 0, t0: performance.now(), fall: null };
    spawn(); S.score("0");
  };
  const spawn = () => { const top = st.boxes[st.boxes.length - 1], n = st.boxes.length - 1, left = n % 2 === 0; st.mov = { x: left ? -top.w : W, w: top.w, i: n, dir: left ? 1 : -1, v: Math.min(150 + n * 10, 430) * Math.max(0.8, W / 390) }; };
  const yOf = (lvl) => st.gy - (lvl + 1) * st.bh; // المستوى 0 = القاعدة
  const drop = () => {
    if (!st || st.over || !st.mov) return;
    const m = st.mov, top = st.boxes[st.boxes.length - 1], d = m.x - top.x, tol = Math.max(4, W * 0.012);
    if (Math.abs(d) <= tol) {
      st.perfect++; m.x = top.x; let w = top.w; if (st.perfect >= 3) w = Math.min(st.base, w + 8);
      st.boxes.push({ x: m.x - (w - top.w) / 2, w, i: m.i }); buzz(8);
      st.fx.push({ t: 0, txt: st.perfect >= 2 ? `ممتاز ×${st.perfect}` : "ممتاز!", y: yOf(st.boxes.length - 1) });
    } else if (Math.abs(d) >= top.w) {
      st.over = true; st.fall = { x: m.x, y: yOf(st.boxes.length), w: m.w, i: m.i, vy: 0, r: 0, vr: (d > 0 ? 1 : -1) * 2 }; st.mov = null; buzz(25);
      setTimeout(() => S.end(st.boxes.length - 1, run), 900); return;
    } else {
      st.perfect = 0; const w = top.w - Math.abs(d), x = d > 0 ? m.x : top.x, y = yOf(st.boxes.length);
      st.deb.push({ x: d > 0 ? top.x + top.w : m.x, y, w: Math.abs(d), i: m.i, vy: 0, vx: d > 0 ? 40 : -40, r: 0, vr: d > 0 ? 3 : -3 });
      st.boxes.push({ x, w, i: m.i });
    }
    const n = st.boxes.length - 1; S.score(String(n)); st.camT = Math.max(0, (n + 2) * st.bh - H * 0.5); spawn();
  };
  let last = 0;
  const run = () => { cancelAnimationFrame(raf); reset(); last = 0; raf = requestAnimationFrame(loop); };
  const loop = (t) => {
    if (!S.cv.isConnected) return cancelAnimationFrame(raf);
    const dt = Math.min(0.033, (t - (last || t)) / 1000); last = t;
    if (st.mov) { const m = st.mov; m.x += m.dir * m.v * dt; if (m.x > W - m.w * 0.15 && m.dir > 0) m.dir = -1; if (m.x < -m.w * 0.85 && m.dir < 0) m.dir = 1; }
    st.cam += (st.camT - st.cam) * Math.min(1, dt * 6);
    for (const p of st.deb) { p.vy += 1400 * dt; p.y += p.vy * dt; p.x += p.vx * dt; p.r += p.vr * dt; }
    st.deb = st.deb.filter((p) => p.y + st.cam < H + 80);
    if (st.fall) { const f = st.fall; f.vy += 1400 * dt; f.y += f.vy * dt; f.r += f.vr * dt; }
    st.fx.forEach((f) => (f.t += dt)); st.fx = st.fx.filter((f) => f.t < 1);
    draw(); raf = requestAnimationFrame(loop);
  };
  const draw = () => {
    c.clearRect(0, 0, W, H);
    c.save(); c.translate(0, st.cam);
    // الأرض: تل ثلج
    c.fillStyle = "rgba(255,255,255,.9)"; c.beginPath(); c.moveTo(-20, st.gy + 14); c.quadraticCurveTo(W / 2, st.gy - 8, W + 20, st.gy + 14); c.lineTo(W + 20, H + st.cam + 40); c.lineTo(-20, H + st.cam + 40); c.fill();
    const b0 = st.boxes[0]; c.fillStyle = "#8C6A2E"; rr(c, b0.x - 6, yOf(0) + st.bh * 0.25, b0.w + 12, st.bh * 0.85, 6); c.fill(); c.fillStyle = "#D6B46C"; rr(c, b0.x, yOf(0), b0.w, st.bh * 0.5, 5); c.fill();
    st.boxes.forEach((bx, lvl) => { if (lvl) giftBox(c, bx.x, yOf(lvl), bx.w, st.bh - 2, bx.i, lvl === st.boxes.length - 1 && !st.mov); });
    if (st.mov) giftBox(c, st.mov.x, yOf(st.boxes.length), st.mov.w, st.bh - 2, st.mov.i, true);
    for (const p of st.deb) { c.save(); c.translate(p.x + p.w / 2, p.y + st.bh / 2); c.rotate(p.r); c.globalAlpha = 0.9; giftBox(c, -p.w / 2, -st.bh / 2, p.w, st.bh - 2, p.i, false); c.restore(); }
    if (st.fall) { const f = st.fall; c.save(); c.translate(f.x + f.w / 2, f.y + st.bh / 2); c.rotate(f.r); giftBox(c, -f.w / 2, -st.bh / 2, f.w, st.bh - 2, f.i, true); c.restore(); }
    for (const f of st.fx) { c.globalAlpha = 1 - f.t; c.fillStyle = "#F4E2B0"; c.font = "800 20px 'IBM Plex Sans Arabic', sans-serif"; c.textAlign = "center"; c.fillText(f.txt, W / 2, f.y - 14 - f.t * 30); c.globalAlpha = 1; }
    c.restore();
  };
  S.st.addEventListener("pointerdown", (e) => { if (e.target.closest(".xg-ov") && !S.ov.hidden) return; e.preventDefault(); drop(); });
  addEventListener("keydown", function k(e) { if (!S.cv.isConnected) return removeEventListener("keydown", k); if (e.code === "Space") { e.preventDefault(); drop(); } });
  S.cv.__st = () => st; // للاختبار الآلي بس
  reset(); draw(); S.intro(run);
}

/* ---------- 🛷 لقّف الهدايا ---------- */
function catchGame() {
  const g = GAMES[1], S = shell(g);
  let W, H, c, raf = 0, st = null, tx = null;
  const reset = () => { ({ W, H, c } = S.fit()); st = { x: W / 2, y: H - 74, items: [], t: 0, next: 0.6, score: 0, lives: 3, over: false, shake: 0, flash: 0, fx: [] }; tx = null; hud(); };
  const hud = () => S.score(`${"❤️".repeat(st.lives)}${"🤍".repeat(3 - st.lives)}  ${st.score}`);
  const spawn = () => {
    const tt = st.t, r = Math.random(), coal = Math.min(0.32, 0.16 + tt / 300);
    const kind = st.lives < 3 && r < 0.025 ? "heart" : r < 0.025 + 0.07 ? "gold" : r < 0.095 + coal ? "coal" : "gift";
    const sp = (150 + Math.min(270, tt * 6)) * Math.max(0.85, H / 700) * (0.9 + Math.random() * 0.25);
    st.items.push({ k: kind, x: 24 + Math.random() * (W - 48), y: -30, v: sp, r: (Math.random() - 0.5) * 0.6, i: (Math.random() * 8) | 0 });
  };
  let last = 0;
  const run = () => { cancelAnimationFrame(raf); reset(); last = 0; raf = requestAnimationFrame(loop); };
  const loop = (t) => {
    if (!S.cv.isConnected) return cancelAnimationFrame(raf);
    const dt = Math.min(0.033, (t - (last || t)) / 1000); last = t;
    if (!st.over) {
      st.t += dt; st.next -= dt; if (st.next <= 0) { spawn(); st.next = Math.max(0.3, 0.85 - st.t / 90) * (0.7 + Math.random() * 0.6); }
      if (tx != null) st.x += (tx - st.x) * Math.min(1, dt * 14);
      st.x = Math.max(44, Math.min(W - 44, st.x));
      for (const it of st.items) {
        it.y += it.v * dt;
        if (!it.done && it.y > st.y - 14 && it.y < st.y + 16 && Math.abs(it.x - st.x) < 50) {
          it.done = true;
          if (it.k === "coal") { st.lives--; st.shake = 0.35; st.flash = 0.3; buzz(40); if (st.lives <= 0) { st.over = true; setTimeout(() => S.end(st.score, run), 700); } }
          else if (it.k === "heart") { st.lives = Math.min(3, st.lives + 1); st.fx.push({ x: it.x, y: st.y - 30, txt: "+❤️", t: 0 }); }
          else { const p = it.k === "gold" ? 5 : 1; st.score += p; st.fx.push({ x: it.x, y: st.y - 30, txt: `+${p}`, t: 0, gold: p > 1 }); buzz(p > 1 ? 18 : 6); }
          hud();
        }
      }
      st.items = st.items.filter((it) => !it.done && it.y < H + 40);
    }
    st.shake = Math.max(0, st.shake - dt); st.flash = Math.max(0, st.flash - dt);
    st.fx.forEach((f) => (f.t += dt)); st.fx = st.fx.filter((f) => f.t < 0.9);
    draw(); raf = requestAnimationFrame(loop);
  };
  const item = (it) => {
    c.save(); c.translate(it.x, it.y); c.rotate(it.r);
    if (it.k === "coal") { c.fillStyle = "#26231F"; c.beginPath(); c.moveTo(-14, 4); c.lineTo(-9, -10); c.lineTo(4, -13); c.lineTo(14, -3); c.lineTo(10, 10); c.lineTo(-6, 12); c.closePath(); c.fill(); c.fillStyle = "rgba(255,255,255,.25)"; c.fillRect(-5, -7, 5, 2.5); }
    else if (it.k === "heart") { c.fillStyle = "#E0475A"; c.beginPath(); c.moveTo(0, 12); c.bezierCurveTo(-18, 0, -12, -16, 0, -6); c.bezierCurveTo(12, -16, 18, 0, 0, 12); c.fill(); }
    else { if (it.k === "gold") { c.shadowColor = "rgba(244,226,176,.95)"; c.shadowBlur = 18; } giftBox(c, -15, -13, 30, 26, it.k === "gold" ? 2 : it.i, true); c.shadowBlur = 0; }
    c.restore();
  };
  const sleigh = () => {
    const x = st.x + (st.shake ? Math.sin(st.shake * 60) * 6 : 0), y = st.y;
    c.save(); c.translate(x, y);
    c.strokeStyle = "#D6B46C"; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.moveTo(-46, 22); c.lineTo(38, 22); c.quadraticCurveTo(54, 22, 52, 8); c.stroke();
    c.beginPath(); c.moveTo(-30, 12); c.lineTo(-30, 22); c.moveTo(24, 12); c.lineTo(24, 22); c.stroke();
    c.fillStyle = "#B42335"; c.beginPath(); c.moveTo(-44, -12); c.lineTo(34, -12); c.quadraticCurveTo(46, -12, 46, 0); c.quadraticCurveTo(44, 14, 30, 14); c.lineTo(-38, 14); c.quadraticCurveTo(-48, 14, -48, 2); c.closePath(); c.fill();
    c.fillStyle = "#D6B46C"; c.fillRect(-44, -12, 78, 4); c.fillStyle = "rgba(255,255,255,.16)"; c.fillRect(-40, -6, 60, 3);
    c.restore();
  };
  const draw = () => {
    c.clearRect(0, 0, W, H);
    c.fillStyle = "rgba(255,255,255,.92)"; c.beginPath(); c.moveTo(0, H - 30); c.quadraticCurveTo(W / 2, H - 52, W, H - 30); c.lineTo(W, H); c.lineTo(0, H); c.fill();
    st.items.forEach(item); sleigh();
    for (const f of st.fx) { c.globalAlpha = 1 - f.t / 0.9; c.fillStyle = f.gold ? "#F4E2B0" : "#FFFFFF"; c.font = `800 ${f.gold ? 24 : 18}px 'IBM Plex Sans Arabic', sans-serif`; c.textAlign = "center"; c.fillText(f.txt, f.x, f.y - f.t * 40); c.globalAlpha = 1; }
    if (st.flash) { c.fillStyle = `rgba(200,55,77,${st.flash})`; c.fillRect(0, 0, W, H); }
  };
  const move = (e) => { const r = S.st.getBoundingClientRect(); tx = e.clientX - r.left; };
  S.st.addEventListener("pointerdown", (e) => { if (!S.ov.hidden) return; e.preventDefault(); move(e); });
  S.st.addEventListener("pointermove", (e) => { if (!S.ov.hidden) return; if (e.pointerType === "mouse" || e.buttons || e.pressure) move(e); });
  addEventListener("keydown", function k(e) { if (!S.cv.isConnected) return removeEventListener("keydown", k); if (e.key === "ArrowLeft") tx = (tx ?? st.x) - 60; if (e.key === "ArrowRight") tx = (tx ?? st.x) + 60; });
  reset(); draw(); S.intro(run);
}

/* ---------- 🧠 طابق الزينة ---------- */
function memGame() {
  const g = GAMES[2], S = shell(g);
  S.cv.remove();
  const PAIRS = [[0, 1], [1, 0], [2, 2], [3, 4], [4, 3], [5, 6], [6, 7], [7, 5]]; // [شكل، لون]
  let open = [], done = 0, moves = 0, t0 = 0, tm = 0, lock = false;
  const start = () => {
    const deck = PAIRS.flatMap((p, i) => [{ i, p }, { i, p }]).map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    open = []; done = 0; moves = 0; t0 = 0; lock = false; clearInterval(tm); S.score("0 ث · 0 حركة");
    const grid = document.createElement("div"); grid.className = "xg-mem";
    grid.innerHTML = deck.map((x, n) => `<button class="xg-m" data-i="${x.i}" style="--n:${n}" aria-label="بطاقة"><span class="bk"></span><span class="fr">${ornSvg(x.p[0], x.p[1], 56)}</span></button>`).join("");
    $$(".xg-mem", S.st).forEach((e) => e.remove()); S.st.prepend(grid);
    $$(".xg-m", grid).forEach((m) => (m.onclick = () => flip(m)));
  };
  const flip = (m) => {
    if (lock || m.classList.contains("on") || m.classList.contains("ok")) return;
    if (!t0) { t0 = Date.now(); tm = setInterval(() => { if (!S.st.isConnected) return clearInterval(tm); S.score(`${Math.round((Date.now() - t0) / 1000)} ث · ${moves} حركة`); }, 500); }
    m.classList.add("on"); open.push(m); buzz(5);
    if (open.length < 2) return;
    moves++; const [a, b] = open; open = []; S.score(`${Math.round((Date.now() - t0) / 1000)} ث · ${moves} حركة`);
    if (a.dataset.i === b.dataset.i) {
      setTimeout(() => { a.classList.add("ok"); b.classList.add("ok"); buzz(14); }, 260); done++;
      if (done === PAIRS.length) { clearInterval(tm); const secs = Math.max(1, Math.round((Date.now() - t0) / 1000)); setTimeout(() => S.end(secs, start, ` · ${moves} حركة`), 900); }
    } else { lock = true; setTimeout(() => { a.classList.remove("on"); b.classList.remove("on"); lock = false; }, 720); }
  };
  start(); S.intro(() => {});
}

/* ---------- ثلج خفيف بالخلفية + المشاركة ---------- */
function snow(cv) {
  if (!cv) return; try { if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; } catch {}
  const g = cv.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const F = Array.from({ length: 30 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 0.8 + Math.random() * 2, v: 0.3 + Math.random() * 0.8, s: Math.random() * 6 })), t0 = performance.now();
  const tick = (t) => { if (!cv.isConnected) return; const k = Math.max(0, 1 - Math.max(0, (t - t0) / 1000 - 22) / 4); g.clearRect(0, 0, W, H); if (!k) return; g.fillStyle = "#fff"; F.forEach((f) => { f.y += f.v; f.x += Math.sin(t / 900 + f.s) * 0.3; if (f.y > H) { f.y = -4; f.x = Math.random() * W; } g.globalAlpha = 0.5 * k; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.2832); g.fill(); }); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
async function share(g, score, b) {
  toast("🎨 تتسوّى الصورة…");
  try {
    const cv = await storyCanvas({ kind: "game", e: g.e, t: g.t, score, unit: g.unit, best: b, mem: g.k === "mem" }), blob = await new Promise((r) => cv.toBlob(r, "image/png")); if (!blob) throw new Error("blob");
    const name = `MUCOM50-${g.k}.png`, f = new File([blob], name, { type: "image/png" });
    const dl = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); toast("انحفظت الصورة ✓"); };
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: "MUCOM 50", text: `${g.e} ${g.t}: ${score} — تگدر تكسر رقمي؟` }); } catch (e) { if (e && e.name !== "AbortError") dl(); } }
    else dl();
  } catch (e) { console.error(e); toast("تعذر تسوية الصورة", "err"); }
}
export const _t = { GAMES };
