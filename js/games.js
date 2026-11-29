// تحديات الرئيسية اليومية: «كلمة اليوم» (Wordle طبي) + «شخّص الحالة» — كلها بالتلفون، صفر قراءات
import { S } from "./state.js";
import { $, $$, esc, toast, openSheet } from "./ui.js";

let G = null;
async function data() { if (G) return G; try { G = await (await fetch("data/games.json")).json(); } catch { G = { words: [], cases: [] }; } return G; }
const day = () => Math.floor((Date.now() + 3 * 3600e3) / 864e5); // يوم بغداد
const dk = () => String(day());
const K = (n) => `mucom50.g.${n}.${S.user && S.user.uid}`;
const load = (n) => { try { return JSON.parse(localStorage.getItem(K(n)) || "{}"); } catch { return {}; } };
const save = (n, v) => { try { localStorage.setItem(K(n), JSON.stringify(v)); } catch {} };
// ترتيب ثابت ومخلوط حتى الكل ياخذ نفس الكلمة/الحالة بنفس اليوم
const pick = (arr, salt) => arr.length ? arr[(day() * 7 + salt * 13) % arr.length] : null;
function streakOf(st, ok) { let d = st[day()] ? day() : day() - 1, n = 0; while (st[d] && ok(st[d])) { n++; d--; } return n; }

/* ---------- البطاقات بالرئيسية ---------- */
export function gamesShell() {
  return `<div class="gm-h"><h3>🎮 تحديات اليوم</h3><small>تتجدد كل يوم</small></div><div class="gm-row" id="gm-row"><div class="skel sm"></div></div>`;
}
export async function renderGames() {
  const el = $("#gm-row"); if (!el) return;
  const D = await data(); if (!D.words.length && !D.cases.length) { el.previousElementSibling?.remove(); el.remove(); return; }
  const w = load("w"), c = load("c"), tw = w[dk()], tc = c[dk()];
  const wS = streakOf(w, (x) => x.win), cS = streakOf(c, (x) => x.ok);
  const cs = pick(D.cases, 1);
  el.innerHTML = `<button class="gm" id="gm-w"><span class="gm-i">🔤</span><strong>كلمة اليوم</strong><small>${tw && tw.done ? (tw.win ? `حليتها بـ ${tw.g.length}/6 ✓` : "ما انحلت اليوم 😅") : tw && tw.g.length ? `${tw.g.length}/6 محاولات` : "خمّن المصطلح الطبي"}</small>${wS > 1 ? `<i>🔥 ${wS}</i>` : ""}</button>
    <button class="gm case" id="gm-c"><span class="gm-i">🩺</span><strong>شخّص الحالة</strong><small>${tc ? (tc.ok ? "شخّصتها صح ✓" : "غلطت اليوم — اقرا الشرح") : esc(subjName(cs && cs.s))}</small>${cS > 1 ? `<i>🔥 ${cS}</i>` : ""}</button>`;
  $("#gm-w", el).onclick = () => openWordle(() => renderGames());
  $("#gm-c", el).onclick = () => openCase(() => renderGames());
}
const subjName = (s) => ({ patho: "Pathology", pharma: "Pharmacology", micro: "Microbiology", para: "Parasitology", internal: "Internal Medicine", community: "Community Medicine" }[s] || "حالة سريرية");

/* ---------- كلمة اليوم (Wordle) ---------- */
async function openWordle(after) {
  const D = await data(), W = pick(D.words, 0); if (!W) return;
  const ans = W.w.toUpperCase(), st = load("w");
  const me = st[dk()] || (st[dk()] = { g: [], done: false, win: false });
  let cur = "";
  const b = openSheet(`<div class="wd"><h2>🔤 كلمة اليوم</h2><p class="muted small">مصطلح طبي إنكليزي من 5 حروف. عندك 6 محاولات.<br>🟩 حرف بمكانه · 🟨 موجود بمكان ثاني · ⬛ مو موجود</p>
    <div class="wd-grid" dir="ltr"></div><div class="wd-msg"></div><div class="wd-kb" dir="ltr"></div></div>`);
  const score = (g) => { const r = Array(5).fill("x"), a = ans.split(""), used = Array(5).fill(false);
    g.split("").forEach((ch, i) => { if (ch === a[i]) { r[i] = "g"; used[i] = true; } });
    g.split("").forEach((ch, i) => { if (r[i] === "g") return; const j = a.findIndex((x, k) => x === ch && !used[k]); if (j >= 0) { r[i] = "y"; used[j] = true; } });
    return r; };
  const RK = { g: 3, y: 2, x: 1 };
  const keyState = () => { const m = {}; me.g.forEach((g) => score(g).forEach((r, i) => { const ch = g[i]; if (!m[ch] || RK[r] > RK[m[ch]]) m[ch] = r; })); return m; };
  const draw = (shake = false) => {
    const rows = [...me.g.map((g) => ({ g, r: score(g) })), ...(me.done ? [] : [{ g: cur.padEnd(5), r: null, cur: true }])];
    while (rows.length < 6) rows.push({ g: "     ", r: null });
    $(".wd-grid", b).innerHTML = rows.slice(0, 6).map((x) => `<div class="wd-row ${x.cur && shake ? "shake" : ""}">${x.g.split("").map((ch, i) => `<span class="${x.r ? x.r[i] : ch.trim() ? "t" : ""}" style="${x.r ? `animation-delay:${i * 0.12}s` : ""}">${ch.trim()}</span>`).join("")}</div>`).join("");
    const ks = keyState();
    $(".wd-kb", b).innerHTML = ["QWERTYUIOP", "ASDFGHJKL", "↵ZXCVBNM⌫"].map((r) => `<div>${r.split("").map((k) => `<button data-k="${k}" class="${ks[k] || ""} ${k === "↵" || k === "⌫" ? "wide" : ""}">${k === "↵" ? "إدخال" : k}</button>`).join("")}</div>`).join("");
    $$("[data-k]", b).forEach((x) => (x.onclick = () => press(x.dataset.k)));
    $(".wd-msg", b).innerHTML = me.done ? `<div class="wd-end ${me.win ? "win" : ""}"><strong>${me.win ? ["عبقري 🤯", "رهيب 🔥", "عاشت ايدك 👏", "زين 👍", "لحكتها 😅", "على الحافة 😮‍💨"][me.g.length - 1] : "خلصت المحاولات 😔"}</strong>
      <p><b dir="ltr">${ans}</b> = ${esc(W.m)}</p><button class="btn sm" id="wd-sh">مشاركة النتيجة</button><small class="muted">كلمة جديدة باجر</small></div>` : "";
    const sh = $("#wd-sh", b); if (sh) sh.onclick = share;
  };
  const press = (k) => {
    if (me.done) return;
    if (k === "⌫") cur = cur.slice(0, -1);
    else if (k === "↵") {
      if (cur.length < 5) { draw(true); return toast("لازم 5 حروف"); }
      me.g.push(cur); cur = "";
      if (me.g[me.g.length - 1] === ans) { me.done = true; me.win = true; } else if (me.g.length >= 6) me.done = true;
      save("w", st); after && after();
      if (me.done && me.win) try { navigator.vibrate && navigator.vibrate(80); } catch {}
    } else if (/^[A-Z]$/.test(k) && cur.length < 5) cur += k;
    draw();
  };
  const share = async () => {
    const grid = me.g.map((g) => score(g).map((r) => (r === "g" ? "🟩" : r === "y" ? "🟨" : "⬛")).join("")).join("\n");
    const text = `🔤 كلمة اليوم — MUCOM 50\n${me.win ? me.g.length : "X"}/6\n${grid}\nmucom50.github.io`;
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast("انتسخت ✓"); } } catch {}
  };
  const onKey = (e) => { if (!document.body.contains(b)) return document.removeEventListener("keydown", onKey); if (e.key === "Enter") press("↵"); else if (e.key === "Backspace") press("⌫"); else if (/^[a-z]$/i.test(e.key)) press(e.key.toUpperCase()); };
  document.addEventListener("keydown", onKey);
  draw();
}

/* ---------- شخّص الحالة ---------- */
async function openCase(after) {
  const D = await data(), C = pick(D.cases, 1); if (!C) return;
  const st = load("c"); const me = st[dk()];
  const b = openSheet(`<div class="cs"><div class="cs-h"><span>🩺 حالة اليوم</span><i dir="ltr">${esc(subjName(C.s))}</i></div>
    <p class="cs-v" dir="ltr">${esc(C.v)}</p><p class="cs-q" dir="ltr">${esc(C.q)}</p>
    <div class="cs-o">${C.o.map((o, i) => `<button class="opt" data-o="${i}" dir="ltr">${String.fromCharCode(65 + i)}. ${esc(o)}</button>`).join("")}</div><div class="cs-x"></div></div>`);
  const reveal = (pk) => {
    $$("[data-o]", b).forEach((x) => { const i = +x.dataset.o; x.disabled = true; x.classList.toggle("ok", i === C.a); x.classList.toggle("bad", i === pk && pk !== C.a); });
    const all = Object.values(st), right = all.filter((x) => x.ok).length;
    $(".cs-x", b).innerHTML = `<div class="cs-ex ${pk === C.a ? "win" : ""}"><strong>${pk === C.a ? "تشخيص صحيح 👨‍⚕️" : "مو هذا 😅"}</strong><p>${esc(C.x)}</p><small class="muted">جاوبت صح ${right} من ${all.length} حالة · حالة جديدة باجر</small></div>`;
  };
  if (me) reveal(me.pick);
  else $$("[data-o]", b).forEach((x) => (x.onclick = () => { const pk = +x.dataset.o; st[dk()] = { pick: pk, ok: pk === C.a }; save("c", st); reveal(pk); after && after(); try { navigator.vibrate && navigator.vibrate(pk === C.a ? 60 : [40, 60, 40]); } catch {} }));
}
