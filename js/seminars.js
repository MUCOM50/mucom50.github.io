// 🎤 سمنارات المواد: كل طالب يشوف سمناره (الموضوع، القاعة، زملاءه) + جدول كل الكروبات
// البيانات بـ Firestore: personalInfo/seminars-pathology (يرفعها الممثل من ملف JSON — ما تنحفظ بملف عام لأن بيها أسماء الطلبة)
import { S, isStaff, needMember, vcached, vcDrop, pv, isGone } from "./state.js";
import { $, $$, esc, toast, openSheet, nameTokens } from "./ui.js";
import { NOW } from "./data.js";

// نخزنه بـ personalInfo (القواعد الموجودة: يقراه الطالب المقبول، يكتبه الكادر) — ما يحتاج تعديل قواعد
const DOC = "personalInfo/seminars-pathology";
const PICK = () => `mucom50.sem.${DOC}.${S.user ? S.user.uid : "x"}`;
const pl = (n, w) => (window.pl ? window.pl(n, w) : `${n} ${w}`);
let DATA = null, DT = 0;
// وثيقة كبيرة وحدة = قراءة وحدة؛ تنحفظ بالتلفون وما تنعاد إلا إذا الكادر حدّثها (piVer) أو مرّت 6 ساعات
async function load(force = false) {
  if (!force && DT && Date.now() - DT < 10 * 6e4) return DATA;
  if (force) vcDrop("sem");
  try { DATA = await vcached("sem", pv("piVer"), 6 * 36e5, () => S.api.get(DOC)); DT = Date.now(); } catch { DATA = DATA || null; }
  return DATA;
}
const key3 = (s) => nameTokens(s).slice(0, 3).join(" ");
// سمناري: بالاسم الرسمي ضمن كروبي، وإذا ما طابق → اللي اختاره الطالب بنفسه
function findMine(d) {
  if (!d || !S.profile) return null;
  const sub = S.profile.subgroup || "", rows = d.rows || [];
  try { const p = localStorage.getItem(PICK()); if (p) { const r = rows.find((x) => x.c === p.split("|")[0]); if (r) return { row: r, me: p.split("|")[1] || "", picked: true }; } } catch {}
  const nm = S.profile.officialName || S.profile.name || "", k = key3(nm), full = nameTokens(nm).join(" ");
  if (nameTokens(nm).length < 3) return null;
  const pool = rows.filter((r) => !sub || grp(r) === sub);
  for (const r of pool) for (const n of r.n) if (nameTokens(n).join(" ") === full) return { row: r, me: n };
  const hits = []; for (const r of pool) for (const n of r.n) if (key3(n) === k) hits.push({ row: r, me: n });
  return hits.length === 1 ? hits[0] : null;
}
const grp = (r) => r.g || r.c.split("-")[0];
const DAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const hh = (h) => `${h > 12 ? h - 12 : h}:00`;
let TT = null;
// موعد المناقشة لكروب: وقت مختبر المادة بالأسبوع المحدد، والخميس ينتقل حسب التبليغ
async function slotOf(d, g) {
  const w = d && d.when; if (!w || !g) return null;
  if (!TT) { const m = await import("./timetable.js"); TT = await m.loadTT().catch(() => null); }
  const sl = TT && TT.slots.find((x) => x.k === "lab" && x.subj === w.lab && x.tgt === g);
  if (!sl) return null;
  const [y, mo, da] = w.weekStart.split("-").map(Number); let date = new Date(y, mo - 1, da + sl.day), moved = false;
  const mv = (w.moved || {})[String(sl.day)]; if (mv) { const [a, b2, c] = mv.split("-").map(Number); date = new Date(a, b2 - 1, c); moved = true; }
  const end = new Date(date); end.setHours(sl.e, 0, 0, 0);
  return { date, s: sl.s, e: sl.e, moved, end: end.getTime(), past: Date.now() > end.getTime() };
}
// كل الكروبات ناقشت ويومها خلص؟ (إذا ماكو موعد لأي كروب ما نخمّن — تبقى)
async function allGone(d) {
  const gs = [...new Set((d.rows || []).map(grp))]; if (!gs.length) return false;
  const ts = await Promise.all(gs.map((g) => slotOf(d, g).catch(() => null)));
  return ts.every((t) => t && isGone(t.date, t.end));
}
const whenTxt = (x) => `${DAYS[x.date.getDay()]} <bdi dir="ltr">${x.date.getDate()}/${x.date.getMonth() + 1}</bdi> · <bdi dir="ltr">${hh(x.s)}–${hh(x.e)}</bdi>`;
const roomIcon = (r) => (/مختبر/.test(r) ? "🔬" : "🏛️");

/* ---------- بطاقة الرئيسية ---------- */
export async function semCard(el) {
  if (!el || S.guest || !S.profile) return;
  const d = await load();
  if (!d || !(d.rows || []).length) {
    el.innerHTML = isStaff() ? `<article class="sem-card lite" id="sem-open" tabindex="0"><span class="sem-badge">🎤 للممثلية فقط</span><p>📥 <b>ركّب جدول سمنارات الأمراض</b> — اضغط هنا واختار ملف الجدول (JSON)</p></article>` : "";
    const o = $("#sem-open", el); if (o) o.onclick = () => openSeminars(); return;
  }
  const m = findMine(d);
  // ⏰ (طلب حسن 2026-12-09) سمنارك يختفي 2 الظهر من يوم مناقشته (أو بعد ما تخلص إذا بعدها)؛
  //   و«نزل جدول السمنارات» يختفي بعد آخر يوم مناقشات لكل الكروبات. الجدول الكامل يبقى بـ «كل السمنارات»
  if (m) { const t = await slotOf(d, grp(m.row)); if (t && isGone(t.date, t.end)) { el.innerHTML = ""; return; } }
  else if (await allGone(d)) { el.innerHTML = ""; return; }
  el.innerHTML = m ? `<article class="sem-card" id="sem-open" tabindex="0">
      <div class="sem-top"><span class="sem-badge">🎤 سمنارك · ${esc(d.title || "")}</span><b dir="ltr">${esc(m.row.c)}</b></div>
      <h3 dir="ltr">${esc(m.row.t)}</h3>
      ${await (async () => { const t = await slotOf(d, grp(m.row)); return t ? `<p class="sem-when ${t.moved ? "mv" : ""}">🗓️ المناقشة: <b>${whenTxt(t)}</b>${t.moved ? " · ⚠️ مؤجّل (الخميس عطلة)" : ""}${t.past ? " · ✓ خلصت" : ""}</p>` : ""; })()}
      <p class="sem-meta">${m.row.r ? `<span>${roomIcon(m.row.r)} ${esc(m.row.r)}</span>` : ""}<span>👥 ${pl(m.row.n.length, "طالب")}</span><span>⏱️ حصتك ${share(m.row.n.length)} دقايق</span></p>
      <p class="sem-team">${m.row.n.map((n) => `<i class="${n === m.me ? "me" : ""}">${esc(n.split(" ").slice(0, 2).join(" "))}</i>`).join("")}</p>
      <span class="sem-go">كل السمنارات ‹</span></article>`
    : `<article class="sem-card lite" id="sem-open" tabindex="0"><span class="sem-badge">🎤 ${esc(d.title || "السمنارات")}</span>
      <p>نزل جدول السمنارات — <b>شوف سمنارك وزملاءك</b> ‹</p></article>`;
  $("#sem-open", el).onclick = () => openSeminars();
}

/* ---------- مدة العرض وعدد الصفحات (حسب تبليغ الفرع) ---------- */
const FMT = { min: 15, max: 20, p1: 12, p2: 20 };
const half = (x) => { const v = Math.round(x * 2) / 2; return String(v).replace(".5", "½"); };
const share = (n) => { const a = half(FMT.min / n), b = half(FMT.max / n); return a === b ? a : `${a} إلى ${b}`; };
const FMT_RULES = () => [`مدة عرض الكروب من ${FMT.min} إلى ${FMT.max} دقيقة، تتقسم على أعضاء الكروب بالتساوي (مثلاً ${FMT.min} دقيقة و5 طلاب = كل واحد 3 دقايق).`, `عدد الصفحات الموصى به من ${FMT.p1} إلى ${FMT.p2} صفحة.`];

/* ---------- الصفحة الكاملة ---------- */
export async function openSeminars() {
  if (needMember()) return;
  const b = openSheet(`<div class="sem"><div class="skel"></div></div>`, "full");
  const d = await load(true), box = $(".sem", b);
  if (!d || !(d.rows || []).length) {
    box.innerHTML = `<div class="sem-empty"><span>🎤</span><h3>ماكو جدول سمنارات بعد</h3>${isStaff() ? importUI() : `<p class="muted">من ينزل الجدول يطلع هنا.</p>`}</div>`;
    bindImport(box); return;
  }
  const rows = d.rows, groups = [...new Set(rows.map(grp))].sort();
  const SL = {}; for (const g of groups) SL[g] = await slotOf(d, g);
  let G = (S.profile && groups.includes(S.profile.subgroup) ? S.profile.subgroup : "all"), Q = "";
  const draw = () => {
    const m = findMine(d);
    const q = Q.trim(), qn = nameTokens(q).join(" ");
    const L = rows.filter((r) => (G === "all" || grp(r) === G) && (!q || r.t.toLowerCase().includes(q.toLowerCase()) || r.c.toLowerCase().includes(q.toLowerCase()) || r.n.some((n) => nameTokens(n).join(" ").includes(qn))));
    const topics = [...new Set(rows.map((r) => r.t))];
    box.innerHTML = `<div class="sem-hero"><span>🎤</span><h2>${esc(d.title || "السمنارات")}</h2><p>${pl(rows.length, "سمنار")} · ${pl(groups.length, "كروب")} · ${pl(topics.length, "موضوع")}</p></div>
      ${m ? `<section class="sem-mine"><small>سمنارك${m.picked ? " (اخترته انت)" : ""}</small><b dir="ltr">${esc(m.row.c)}</b><h3 dir="ltr">${esc(m.row.t)}</h3>
          ${SL[grp(m.row)] ? `<p class="sem-when ${SL[grp(m.row)].moved ? "mv" : ""}">🗓️ ${esc((d.when && d.when.label) || "الموعد")}: <b>${whenTxt(SL[grp(m.row)])}</b>${SL[grp(m.row)].moved ? " · ⚠️ مؤجّل لأن الخميس عطلة" : ""}</p>` : ""}
          ${m.row.r ? `<p>${roomIcon(m.row.r)} ${esc(m.row.r)}</p>` : ""}<p class="sem-fmt">⏱️ وقت الكروب ${FMT.min} إلى ${FMT.max} دقيقة يتقسم على ${m.row.n.length}، يعني <b>حصتك ${share(m.row.n.length)} دقايق</b><br>📄 الصفحات الموصى بها: ${FMT.p1} إلى ${FMT.p2} صفحة</p>${m.row.note ? `<p class="sem-note">📌 ${esc(m.row.note)}</p>` : ""}<ol>${m.row.n.map((n) => `<li class="${n === m.me ? "me" : ""}">${esc(n)}${n === m.me ? " <em>انت</em>" : ""}</li>`).join("")}</ol>
          <div class="sem-row"><button class="btn sm ghost" id="sem-ai">🤖 ساعدني أحضّر</button>${m.picked ? `<button class="btn sm ghost" id="sem-unpick">مو هذا سمناري</button>` : ""}</div></section>`
        : `<section class="sem-mine none"><b>ما لگيت اسمك تلقائياً</b><p>دوّر على اسمك بالجدول واضغط «هذا آني» حتى يطلعلك سمنارك بالرئيسية.</p></section>`}
      ${(() => { const R = [...(d.rules || []), ...FMT_RULES()]; return `<details class="sem-rules" ${m ? "" : "open"}><summary>📌 تعليمات المناقشة (${R.length + (d.notes || []).length})</summary>
        <ol>${R.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>${(d.notes || []).map((x) => `<p class="sem-note">💡 ${esc(x)}</p>`).join("")}</details>`; })()}
      ${d.when ? `<details class="sem-sched"><summary>🗓️ مواعيد كل الكروبات</summary><div class="sem-tt">${groups.filter((g) => SL[g]).sort((a, b) => SL[a].date - SL[b].date || SL[a].s - SL[b].s).map((g) => `<div class="${S.profile && S.profile.subgroup === g ? "me" : ""} ${SL[g].moved ? "mv" : ""}"><b dir="ltr">${g}</b><span>${whenTxt(SL[g])}</span></div>`).join("")}</div><p class="hb-mini">حسب وقت مختبر الأمراض بالجدول الأسبوعي للمنصة.</p></details>` : ""}
      <input class="sem-q" id="sem-q" placeholder="🔍 دوّر باسم طالب أو موضوع أو رمز (مثلاً A3-S05)" value="${esc(Q)}" dir="auto">
      ${G !== "all" && SL[G] ? `<p class="sem-gw">🗓️ موعد كروب <b dir="ltr">${G}</b>: ${whenTxt(SL[G])}${SL[G].moved ? " · ⚠️ مؤجّل" : ""}</p>` : ""}
      <div class="cats sem-g"><button class="cat ${G === "all" ? "on" : ""}" data-g="all">الكل</button>${groups.map((g) => `<button class="cat ${G === g ? "on" : ""}" data-g="${g}" dir="ltr">${g}</button>`).join("")}</div>
      <div class="sem-list">${L.map((r) => `<article class="sem-it ${m && m.row === r ? "mine" : ""}"><header><b dir="ltr">${esc(r.c)}</b>${r.r ? `<span class="rm">${roomIcon(r.r)} ${esc(r.r)}</span>` : `<span class="rm">👥 كروب ${esc(grp(r))}</span>`}</header>${r.note ? `<p class="sem-note">📌 ${esc(r.note)}</p>` : ""}
        <h4 dir="ltr">${esc(r.t)}</h4><ol>${r.n.map((n) => `<li>${esc(n)}${!m || m.picked ? ` <button class="sem-me" data-me="${esc(r.c)}|${esc(n)}">هذا آني</button>` : ""}</li>`).join("")}</ol></article>`).join("") || `<p class="muted center">ماكو نتائج.</p>`}</div>
      <details class="sem-topics"><summary>📚 المواضيع (${topics.length}) — وكم كروب ياخذ كل موضوع</summary><ul>${topics.map((t) => `<li dir="ltr"><span>${esc(t)}</span><b>${rows.filter((r) => r.t === t).length}</b></li>`).join("")}</ul></details>
      <p class="hb-mini">المصدر: ${esc(d.src || "جدول الفرع")}.</p>
      ${isStaff() ? `<details class="sem-adm"><summary>⚙️ إدارة الجدول</summary>${importUI()}</details>` : ""}`;
    const qi = $("#sem-q", box); qi.oninput = () => { Q = qi.value; const pos = qi.selectionStart; draw(); const n = $("#sem-q", box); n.focus(); n.setSelectionRange(pos, pos); };
    $$("[data-g]", box).forEach((x) => (x.onclick = () => { G = x.dataset.g; draw(); }));
    $$("[data-me]", box).forEach((x) => (x.onclick = () => { try { localStorage.setItem(PICK(), x.dataset.me); } catch {} toast("تمام ✓ صار هذا سمنارك"); draw(); refresh(); }));
    const up = $("#sem-unpick", box); if (up) up.onclick = () => { try { localStorage.removeItem(PICK()); } catch {} draw(); refresh(); };
    const ai = $("#sem-ai", box); if (ai) ai.onclick = () => aiHelp(m.row);
    bindImport(box);
  };
  draw();
}
const refresh = () => { const c = $("#semcard"); if (c) semCard(c); };

// 🤖 خطة تحضير السمنار
async function aiHelp(r) {
  const b = openSheet(`<div class="sem-aih"><h3>🤖 تحضير السمنار</h3><p dir="ltr"><b>${esc(r.t)}</b></p><div id="sem-out" class="ai-out" data-ai>⏳ يكتب خطة…</div></div>`);
  try {
    const m = await import("./ai.js");
    if (!(await m.aiReady())) throw new Error("off");
    m.useQuota();
    const t = await m.geminiRaw([{ role: "user", parts: [{ text: `سمنار مادة Pathology للمرحلة الثالثة طب، الموضوع: "${r.t}"، عدد الطلبة ${r.n.length}.\nاكتب باللهجة العراقية (والمصطلحات بالإنكليزي):\nمدة عرض الكروب كاملة ${FMT.min}–${FMT.max} دقيقة تتقسم بالتساوي (حصة كل طالب ${share(r.n.length)} دقيقة تقريباً)، وعدد الصفحات ${FMT.p1}–${FMT.p2} صفحة.\n1) هيكل العرض (عناوين الصفحات بالترتيب، ضمن ${FMT.p1}–${FMT.p2} صفحة).\n2) تقسيم الصفحات على ${r.n.length} طلبة بالتساوي (طالب 1، طالب 2…) مع وقت كل واحد بالدقايق.\n3) أهم النقاط اللي لازم تنذكر (high-yield) وصورة/مخطط مقترح لكل جزء.\n4) 5 أسئلة متوقعة من الأستاذ مع جواب مختصر.\n5) مصادر موثوقة يرجعون إلها (Robbins وغيرها).\nلا تخترع أرقام أو إرشادات؛ إذا شي يحتاج تحقق قول.` }] }], "انت مساعد أكاديمي لطلبة طب. دقيق وما تخترع.", { max: 1800 });
    const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/^#+\s*(.+)$/gm, "<b>$1</b>").replace(/\n/g, "<br>");
    $("#sem-out", b).innerHTML = md(t);
  } catch (e) { $("#sem-out", b).textContent = e.message === "off" ? "المساعد الذكي مو مفعّل هسة." : e.message === "daily" ? "خلص حدّك اليومي من المساعد." : "صار خطأ، جرّب مرة ثانية."; }
}

/* ---------- الإدارة: رفع ملف الجدول ---------- */
const cleanRow = (r) => ({ c: String(r.c).slice(0, 24), t: String(r.t).slice(0, 200), r: String(r.r || "").slice(0, 60), n: r.n.map((x) => String(x).slice(0, 80)).slice(0, 8), ...(r.g ? { g: String(r.g).slice(0, 6) } : {}), ...(r.note ? { note: String(r.note).slice(0, 240) } : {}) });
const docOf = (j, rows) => ({ kind: "seminars", active: false, title: String(j.title || "السمنارات").slice(0, 80), subj: String(j.subj || "").slice(0, 40), src: String(j.src || "").slice(0, 160),
  rules: (j.rules || []).map((x) => String(x).slice(0, 300)).slice(0, 12), notes: (j.notes || []).map((x) => String(x).slice(0, 300)).slice(0, 8),
  ...(j.when ? { when: { weekStart: String(j.when.weekStart || ""), lab: String(j.when.lab || ""), moved: j.when.moved || {}, label: String(j.when.label || "").slice(0, 60) } } : {}), rows, at: NOW, by: S.user.uid });
const importUI = () => `<div class="sem-imp"><label class="btn sm primary file-btn">📥 رفع ملف الجدول (JSON)<input type="file" id="sem-file" accept="application/json,.json" hidden></label>
  <p class="hb-mini">الصيغة: {title, src, rows:[{c: رمز, t: موضوع, r: قاعة, n: [أسماء]}]}. الرفع يستبدل الجدول الحالي.</p></div>`;
function bindImport(box) {
  const f = $("#sem-file", box); if (!f) return;
  f.onchange = async () => {
    try {
      const j = JSON.parse(await f.files[0].text());
      const rows = (j.rows || []).filter((r) => r && r.c && r.t && Array.isArray(r.n)).map(cleanRow);
      if (!rows.length) throw new Error("الملف ما بيه صفوف");
      if (!confirm(`رفع ${rows.length} سمنار (${rows.reduce((a, r) => a + r.n.length, 0)} طالب)؟ يستبدل الجدول الحالي.`)) return;
      await S.api.set(DOC, docOf(j, rows));
      DATA = null; toast("انرفع الجدول ✓"); refresh(); openSeminars();
    } catch (e) { toast(e.message || "الملف مو صحيح", "err"); }
  };
}

// 📥 رابط التركيب السريع للممثلية: #semimport=<مفتاح> — الملف مشفّر بالمستودع، والمفتاح بالرابط بس (ما يوصل للسيرفر)
export async function importFromLink(k) {
  if (!isStaff()) return toast("هذا الرابط للممثلية فقط", "err");
  try {
    const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
    const raw = b64((await (await fetch(`data/sem-import.enc?v=${Date.now()}`, { cache: "no-store" })).text()).trim());
    const key = await crypto.subtle.importKey("raw", b64(k), "AES-GCM", false, ["decrypt"]);
    const j = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: raw.slice(0, 12) }, key, raw.slice(12))));
    const rows = (j.rows || []).filter((r) => r && r.c && r.t && Array.isArray(r.n)).map(cleanRow);
    await S.api.set(DOC, docOf(j, rows));
    DATA = null; toast(`✓ انرفع جدول السمنارات (${rows.length} سمنار)`); refresh(); openSeminars();
  } catch (e) { console.error(e); toast("تعذر التركيب — الرابط ناقص أو انتهى", "err"); }
}
