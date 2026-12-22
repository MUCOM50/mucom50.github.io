// «مادة الامتحان»: كل امتحان مربوط بأقسامه، والطالب يشوف شكد خلص وشكد باقي إله، ويتدرّب على أسئلتها
import { NOW } from "./data.js";
import { S, isStaff, targetsMe, audit, getSubjects, getLecturesOf, doneSet, cachedDoc } from "./state.js";
import { $, $$, esc, toast, openSheet, closeSheet } from "./ui.js";

const KN = { theory: "نظري", practical: "عملي" };
export const examKey = (x) => `${x.start}|${x.title}`;
export async function getScopes() { return ((await cachedDoc("site/examScope")) || {}).scopes || {}; }

// قسم بمادة الامتحان: كل محاضراته، أو محاضرات معيّنة (ids)، أو الكل ناقص أرقام/عناوين (xn/xre)
//   الأخيرة «ذكية»: أي مختبر ينرفع بعدين يدخل وحده، والمستثنى (مثلاً Biosafety وNeisseria) يبقى برا حتى لو انرفع.
//   ويّا القاعدة تنكتب ids الحالية هم — للتلفونات اللي بعدها على نسخة قديمة (تقرا ids بس)
const rxOf = (s) => { try { return s ? new RegExp(String(s).slice(0, 80), "i") : null; } catch { return null; } };
const isRule = (g) => !!(g && ((g.xn || []).length || g.xre));
const ruleOut = (g) => { const rx = rxOf(g.xre), xn = g.xn || []; return (l) => xn.includes(l.number) || !!(rx && rx.test(l.title || "")); };
const secName = (g) => (g.k === "practical" && g.c === "عام" ? "المختبرات" : g.c);
// عرض بس: ذيل اسم الملف «(26-27)2 261101 103005» ما يفيد الطالب (العنوان الأصلي ما يتغيّر)
const tidy = (t) => String(t || "").replace(/\s*\(\d{2}-\d{2}\)[\s\d]*$/, "").replace(/\s+\d{6}\s+\d{6}$/, "").trim() || String(t || "");

// نجيب محاضرات مادة الامتحان + اللي خلصها الطالب
export async function scopeStatus(x) {
  const sc = (await getScopes())[examKey(x)];
  if (!sc || !(sc.secs || []).length) return null;
  const done = await doneSet(), subs = await getSubjects().catch(() => []);
  const groups = [];
  for (const g of sc.secs) {
    const out = ruleOut(g), rule = isRule(g);
    const lecs = (await getLecturesOf(g.s).catch(() => [])).filter((l) => l.kind === g.k && ((l.section || "").trim() || "عام") === g.c && (rule ? !out(l) : !g.ids || g.ids.includes(l.id)) && (isStaff() || targetsMe(l.target)))
      .sort((a, b) => (a.number || 999) - (b.number || 999));
    groups.push({ ...g, name: (subs.find((s) => s.id === g.s) || {}).name || "", lecs, done: lecs.filter((l) => done.has(l.id)).length });
  }
  const total = groups.reduce((a, g) => a + g.lecs.length, 0), fin = groups.reduce((a, g) => a + g.done, 0);
  return { sc, groups, total, fin, left: total - fin, unit: groups.every((g) => g.k === "practical") ? "مختبر" : "محاضرة" };
}

// شكل الامتحان (اختياري، من الاستيراد): [{i: إيموجي, t: سطر}] — المحطات، الشفهي، طريقة الدوران…
const fmtCard = (f) => (Array.isArray(f) && f.length ? `<section class="es-fmt"><h3>شكل الامتحان</h3><ul>${f.slice(0, 10).map((r) => `<li><span class="es-fi" aria-hidden="true">${esc(r.i || "•")}</span><span dir="auto">${esc(r.t || "")}</span></li>`).join("")}</ul></section>` : "");

export async function openExamScope(x, fmtWhen) {
  if (x.hub && x.endAt > Date.now()) return (await import("./examhub.js")).openHub("info");
  if (x.sem) return (await import("./seminars.js")).openSeminars(); // مناقشة السمنارات // امتحان إله «خانة» كاملة
  const b = openSheet(`<div class="es"><div class="skel"></div></div>`, "full");
  const st = await scopeStatus(x);
  const box = $(".es", b);
  const px = ((await getScopes().catch(() => ({})))[examKey(x)] || {}).px; // 🔬 تمرين الأمراض العملي (js/pathx.js) — يطلع حتى لو بعده ما تحددت المحاضرات
  const pc = px ? await import("./pathx.js").then((m) => m.cardOf(px)).catch(() => null) : null;   // 📚 اسم الخانة من محتواها (الأمراض العملي، الأدوية…)
  const pxBtn = px && pc ? `<button class="es-spot" id="es-px"><i>${esc(pc.i)}</i><span><b>${esc(pc.et)}</b><small>${esc(pc.es)}</small></span><em>‹</em></button>` : "";
  const head = `<p class="muted small">مادة الامتحان · Week ${x.week}</p><h2 dir="ltr" style="text-align:start">${esc(x.title)}</h2><p class="muted">${esc(fmtWhen(x))}</p>${pxBtn}`;
  if (!st) {
    box.innerHTML = `${head}<div class="attn-ok">الكادر بعده ما حدد مادة هالامتحان.</div>${isStaff() ? `<button class="btn primary block mt" id="es-edit">✏️ حدد مادة الامتحان</button>` : ""}`;
  } else {
    const pct = st.total ? Math.round((st.fin / st.total) * 100) : 0;
    box.innerHTML = `${head}
      ${st.sc.spot ? `<button class="es-spot" id="es-spot"><i>🧫</i><span><b>خانة الامتحان العملي</b><small>موعدك وتوزيع المجاميع · طرق الدراسة · امتحان تجريبي بـ 10 محطات</small></span><em>‹</em></button>` : ""}
      <div class="ring-row"><div class="ring" style="--p:${pct}"><b>${pct}%</b></div><div><strong>${st.left ? `باقيلك ${pl(st.left, st.unit)}` : "خلصت المادة كلها 👏"}</strong><small class="muted">خلصت ${st.fin} من ${st.total}</small></div></div>
      ${st.sc.note ? `<div class="note-card" dir="auto">${esc(st.sc.note)}</div>` : ""}
      ${fmtCard(st.sc.fmt)}
      ${st.groups.map((g, i) => `<section class="es-g"><header><div><strong dir="auto">${esc(secName(g))}</strong><small dir="auto">${esc(g.name)} · ${KN[g.k]} · ${g.done}/${g.lecs.length}</small></div>
          <div class="row-actions tight"><button class="btn sm" data-open="${i}">المحاضرات</button><button class="btn sm primary-soft" data-q="${i}">🧠 أسئلة</button></div></header>
          <ul>${g.lecs.map((l) => `<li class="${(st.doneIds || new Set()).has ? "" : ""}" data-l="${esc(l.id)}" dir="auto">${esc(tidy(l.title))}</li>`).join("") || `<li class="muted">ماكو محاضرات مضافة بهالقسم بعد</li>`}</ul></section>`).join("")}
      <button class="btn primary block mt" id="es-mock">⏱️ امتحان تجريبي على كل المادة</button>
      ${isStaff() ? `<button class="btn ghost block" id="es-edit">✏️ تعديل مادة الامتحان</button>` : ""}`;
    const done = await doneSet();
    $$("[data-l]", box).forEach((li) => li.classList.toggle("done", done.has(li.dataset.l)));
    $$("[data-open]", box).forEach((y) => (y.onclick = () => { const g = st.groups[+y.dataset.open]; location.hash = `#lec/${g.s}/${g.k}/${encodeURIComponent(g.c)}`; }));
    $$("[data-q]", box).forEach((y) => (y.onclick = async () => { const g = st.groups[+y.dataset.q]; (await import("./qbank.js")).openTopic(g.c, g.lecs, g.s, g.k); }));
    $("#es-mock", box).onclick = async () => (await import("./qbank.js")).mockFor(st.groups, x.title);
    const sp = $("#es-spot", box); if (sp) sp.onclick = async () => (await import("./spot.js")).openSpot(st.sc.spot); // 🧫 محاكي المحطات (js/spot.js)
    $$("[data-l]", box).forEach((li) => (li.onclick = async () => (await import("./lectures.js")).openLectureById(li.dataset.l)));
  }
  const ed = $("#es-edit", box); if (ed) ed.onclick = () => editScope(x, fmtWhen);
  const pb = $("#es-px", box); if (pb) pb.onclick = async () => (await import("./pathx.js")).open(px);
}

/* ---------- الكادر: تحديد الأقسام الداخلة بالامتحان ---------- */
async function editScope(x, fmtWhen) {
  const subs = await getSubjects().catch(() => []);
  const word = x.title.split(/\s+/)[0].toLowerCase();
  const guess = subs.find((s) => s.name.toLowerCase().startsWith(word)) || subs[0];
  const scopes = await getScopes(), cur = scopes[examKey(x)] || { secs: [], note: "" };
  const kindGuess = /practical|lab/i.test(x.title) ? "practical" : "";
  const b = openSheet(`<div class="form"><h2>مادة الامتحان: <span dir="ltr">${esc(x.title)}</span></h2>
    <label class="field"><span>المادة</span><select id="ess">${subs.map((s) => `<option value="${esc(s.id)}" ${guess && s.id === guess.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label>
    <div class="field"><span>الأقسام الداخلة بالامتحان</span><small class="muted">اختار القسم، وإذا الامتحان على محاضرات معيّنة منه بس، شيل الصح عن الباقي.</small><div id="esc" class="es-pick"></div></div>
    <label class="field"><span>ملاحظة للطلاب <em>(اختياري)</em></span><input id="esn" maxlength="300" value="${esc(cur.note || "")}" placeholder="مثلاً: من Lec 1 لحد Lec 3 بس"></label>
    <button class="btn primary block" id="esgo">حفظ</button></div>`);
  let picked = (cur.secs || []).map((g) => `${g.s}|${g.k}|${g.c}`);
  const only = {}; (cur.secs || []).forEach((g) => { if (g.ids) only[`${g.s}|${g.k}|${g.c}`] = new Set(g.ids); });
  const rule = {}, touched = new Set(); (cur.secs || []).forEach((g) => { if (isRule(g)) rule[`${g.s}|${g.k}|${g.c}`] = g; });
  let byKey = {};
  const draw = async () => {
    const s = $("#ess", b).value, lecs = await getLecturesOf(s).catch(() => []);
    const ord = (l) => l.order ?? l.createdAt ?? 0, keys = [];
    [...lecs].sort((a, c) => ord(a) - ord(c)).forEach((l) => { const k = `${s}|${l.kind}|${(l.section || "").trim() || "عام"}`; if (!keys.includes(k)) keys.push(k); });
    const list = kindGuess ? [...keys.filter((k) => k.split("|")[1] === kindGuess), ...keys.filter((k) => k.split("|")[1] !== kindGuess)] : keys;
    byKey = {}; [...lecs].sort((a, c) => (a.number || 999) - (c.number || 999) || ord(a) - ord(c)).forEach((l) => { const k = `${s}|${l.kind}|${(l.section || "").trim() || "عام"}`; (byKey[k] = byKey[k] || []).push(l); });
    Object.keys(rule).forEach((k) => { if (touched.has(k) || !byKey[k]) return; const out = ruleOut(rule[k]), L = byKey[k], set = new Set(L.filter((l) => !out(l)).map((l) => l.id)); if (set.size < L.length) only[k] = set; else delete only[k]; });
    const paint = () => {
      $("#esc", b).innerHTML = list.map((k) => { const [, kd, c] = k.split("|"), on = picked.includes(k), L = byKey[k] || [], set = only[k];
        return `<div class="es-sec ${on ? "on" : ""}"><label class="es-sh"><input type="checkbox" data-sec="${esc(k)}" ${on ? "checked" : ""}><span dir="auto">${esc(c)} · ${KN[kd]}</span><small>${on ? `${set ? set.size : L.length}/${L.length}` : L.length}</small></label>
          ${on && rule[k] && !touched.has(k) ? `<small class="muted es-auto">✨ تلقائي: أي محاضرة تنرفع بعدين تدخل وحدها (عدا المستثناة)</small>` : ""}
          ${on ? `<div class="es-lecs">${L.map((l) => `<label class="chip-check"><input type="checkbox" data-lec="${esc(l.id)}" data-k="${esc(k)}" ${!set || set.has(l.id) ? "checked" : ""}><span dir="auto">${esc(l.title)}</span></label>`).join("")}</div>` : ""}</div>`; }).join("") || `<p class="muted small">ماكو أقسام بهالمادة بعد — ضيف المحاضرات أول</p>`;
      $$("[data-sec]", b).forEach((i) => (i.onchange = () => { const k = i.dataset.sec; touched.add(k); picked = picked.filter((p) => p !== k); delete only[k]; if (i.checked) picked.push(k); paint(); }));
      $$("[data-lec]", b).forEach((i) => (i.onchange = () => { const k = i.dataset.k, L = byKey[k] || []; touched.add(k);
        const set = only[k] || new Set(L.map((l) => l.id)); i.checked ? set.add(i.dataset.lec) : set.delete(i.dataset.lec);
        if (set.size === L.length) delete only[k]; else only[k] = set;
        if (!set.size) { picked = picked.filter((p) => p !== k); delete only[k]; }
        paint(); }));
    };
    paint();
  };
  $("#ess", b).onchange = draw; draw();
  $("#esgo", b).onclick = async () => {
    const secs = picked.map((p) => { const [s, k, ...c] = p.split("|"), r = !touched.has(p) && rule[p];
      return { s, k, c: c.join("|"), ...(r ? { ...(r.xn ? { xn: r.xn } : {}), ...(r.xre ? { xre: r.xre } : {}) } : {}), ...(only[p] ? { ids: [...only[p]] } : {}) }; });
    try {
      const all = await getScopes();
      all[examKey(x)] = { secs, note: $("#esn", b).value.trim(), ...(Array.isArray(cur.fmt) && cur.fmt.length ? { fmt: cur.fmt } : {}), ...(cur.spot ? { spot: cur.spot } : {}), ...(cur.px ? { px: cur.px } : {}), by: S.profile.name }; // شكل الامتحان والمحاكي (من الاستيراد) يبقون
      await S.api.set("site/examScope", { scopes: all, updatedAt: NOW });
      audit("exam_scope", examKey(x), `${pl(secs.length, "قسم")}`); toast("انحفظت مادة الامتحان ✓"); closeSheet();
      setTimeout(() => openExamScope(x, fmtWhen), 300);
    } catch (e) { console.error(e); toast("تعذر الحفظ", "err"); }
  };
}
