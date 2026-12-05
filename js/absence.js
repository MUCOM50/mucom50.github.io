// غياباتي: متابعة شخصية لغيابات المختبرات والتدريب السريري، ويا حدود الإنذارات لكل مادة
import { NOW } from "./data.js";
import { S } from "./state.js";
import { $, $$, esc, toast, openSheet, closeSheet, confirmClick } from "./ui.js";

let R = null, A = null;
const path = () => `users/${S.user.uid}/meta/absences`;
export async function loadRules() { if (R) return R; try { R = await (await fetch("data/absence.json", { cache: "no-cache" })).json(); } catch { R = null; } return R; }
// الطالب بس يكتبها، فنحفظ نسخة بالتلفون (نتأكد من السيرفر كل 12 ساعة لو يستعمل أكثر من جهاز)
const lk = () => "mucom50.abs." + S.user.uid;
async function loadMine(force = false) {
  if (A && !force) return A;
  if (!force) { try { const c = JSON.parse(localStorage.getItem(lk()) || "null"); if (c && Date.now() - c.t < 12 * 36e5) return (A = c.d || {}); } catch {} }
  let d; try { d = await S.api.get(path()); } catch { return (A = A || {}); }
  A = (d && d.subj) || {};
  try { localStorage.setItem(lk(), JSON.stringify({ t: Date.now(), d: A })); } catch {}
  return A;
}
async function saveMine() { await S.api.set(path(), { subj: A, updatedAt: NOW }); try { localStorage.setItem(lk(), JSON.stringify({ t: Date.now(), d: A })); } catch {} }
export function statusOf(sub, n) {
  const passed = sub.levels.filter((l) => n >= l.n), cur = passed.at(-1) || null, next = sub.levels.find((l) => n < l.n) || null;
  const fail = sub.levels.find((l) => l.fail) || sub.levels.at(-1);
  return { cur, next, fail, left: next ? next.n - n : 0, leftFail: Math.max(0, fail.n - n), lvl: passed.length };
}
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const fmtD = (s) => { const [y, m, d] = s.split("-"); return `${+d}/${+m}`; };

/* ---------- بطاقة «غياباتي» بـ«دراستي» ---------- */
export async function renderAbsence(el) {
  if (!el) return;
  const [rules, mine] = await Promise.all([loadRules(), loadMine()]);
  if (!rules) { el.innerHTML = ""; return; }
  el.innerHTML = `<div class="ab-manual">✍️ <b>تسجيل يدوي منك.</b> المنصة ما تعرف غياباتك من الكلية — كل غياب لازم تسجّله إنت بزر «غبت»، والعدّاد يحسب الإنذارات حسب الضوابط.</div><div class="ab-grid">${rules.subjects.map((s) => {
    const n = (mine[s.id] || []).length, st = statusOf(s, n), pct = Math.min(100, (n / st.fail.n) * 100);
    const tone = st.cur && st.cur.fail ? "fail" : st.lvl >= s.levels.length - 1 ? "red" : st.lvl ? "warn" : "ok";
    return `<button class="ab ${tone}" data-s="${esc(s.id)}">
      <div class="ab-top"><strong>${esc(s.name)}</strong><b>${n}</b></div>
      <div class="ab-bar"><i style="width:${pct}%"></i>${s.levels.map((l) => `<em style="inset-inline-start:${(l.n / st.fail.n) * 100}%"></em>`).join("")}</div>
      <small>${st.cur ? esc(st.cur.t) : "سليم ✓"}${st.next ? ` · باقي ${st.left} لـ${esc(st.next.t)}` : ""}</small>
      ${s.tentative ? `<span class="ab-t">غير نهائي</span>` : ""}</button>`;
  }).join("")}</div>
  <p class="muted small">متابعة شخصية إلك بس، محد يشوفها غيرك، وما تغني عن سجل الفرع الرسمي — المعتمد هو سجل الفرع. ${esc(rules.note)}</p>`;
  $$("[data-s]", el).forEach((b) => (b.onclick = () => openSubject(b.dataset.s, () => renderAbsence(el))));
}

function openSubject(id, refresh) {
  const s = R.subjects.find((x) => x.id === id); if (!s) return;
  const b = openSheet(`<div class="ab-sheet"></div>`);
  const draw = () => {
    const list = (A[id] || []).slice().sort(), n = list.length, st = statusOf(s, n);
    $(".ab-sheet", b).innerHTML = `<h2>${esc(s.name)} <small dir="ltr">${esc(s.en)}</small></h2>
      ${s.tentative ? `<div class="note-card">⚠️ ${esc(s.tentative)}</div>` : ""}
      <div class="ab-big ${st.cur && st.cur.fail ? "fail" : st.lvl ? "warn" : "ok"}"><b>${n}</b><span>غياب</span><small>${st.cur ? esc(st.cur.t) : "سليم ✓"}</small></div>
      <ol class="ab-lv">${s.levels.map((l) => `<li class="${n >= l.n ? "hit" : ""} ${l.fail ? "fail" : ""}"><b>${l.n}</b><span>${esc(l.t)}</span>${n < l.n ? `<small>باقي ${l.n - n}</small>` : "<small>✓</small>"}</li>`).join("")}</ol>
      <div class="two"><label class="field"><span>تاريخ الغياب</span><input type="date" id="abd" value="${today()}" max="${today()}"></label>
        <button class="btn primary" id="abadd" style="align-self:end">+ سجّل غياب</button></div>
      ${list.length ? `<h3 class="mt">الغيابات المسجّلة</h3><ul class="ab-list">${list.map((d, i) => `<li><span>${fmtD(d)} · ${new Date(d + "T12:00").toLocaleDateString("ar-IQ", { weekday: "long" })}</span><button class="lnk danger-t" data-del="${i}">شيل</button></li>`).join("")}</ul>` : `<p class="muted small mt">ماكو غيابات مسجّلة 👏</p>`}`;
    $("#abadd", b).onclick = async () => {
      const d = $("#abd", b).value || today();
      if ((A[id] || []).includes(d)) return toast("هذا اليوم مسجّل من قبل");
      const before = statusOf(s, (A[id] || []).length);
      A[id] = [...(A[id] || []), d];
      try { await saveMine(); } catch (e) { console.error(e); A[id].pop(); return toast("تعذر الحفظ", "err"); }
      const after = statusOf(s, A[id].length);
      if (after.lvl > before.lvl) toast(`⚠️ وصلت ${after.cur.t} بـ${s.name}`, after.cur.fail ? "err" : "");
      else if (after.next && after.left === 1) toast(`انتبه: غياب واحد بعد ويصير ${after.next.t}`);
      draw(); refresh && refresh();
    };
    $$("[data-del]", b).forEach((x) => confirmClick(x, async () => {
      const sorted = (A[id] || []).slice().sort(); sorted.splice(+x.dataset.del, 1); const old = A[id]; A[id] = sorted;
      try { await saveMine(); } catch { A[id] = old; return toast("تعذر", "err"); }
      draw(); refresh && refresh();
    }, "متأكد؟"));
  };
  draw();
}

/* ---------- تنبيهات لـ«يحتاج انتباهك» + نص للمساعد ---------- */
export async function absenceAlerts() {
  const [rules, mine] = await Promise.all([loadRules(), loadMine()]); if (!rules) return [];
  return rules.subjects.map((s) => ({ s, n: (mine[s.id] || []).length })).map(({ s, n }) => ({ s, n, st: statusOf(s, n) }))
    .filter(({ st }) => st.lvl > 0 || (st.next && st.left === 1));
}
export async function absenceContext() {
  const [rules, mine] = await Promise.all([loadRules(), loadMine()]); if (!rules) return "";
  return `[غيابات الطالب بالمختبرات (تسجيله الشخصي)]\n${rules.subjects.map((s) => { const n = (mine[s.id] || []).length, st = statusOf(s, n); return `${s.name}: ${n} غياب — ${st.cur ? st.cur.t : "سليم"}${st.next ? `، باقي ${st.left} لـ${st.next.t}` : ""} | الحدود: ${s.levels.map((l) => `${l.n}=${l.t}`).join("، ")}${s.tentative ? " (غير نهائي)" : ""}`; }).join("\n")}`;
}
// زر «غبت» من بطاقة الجدول: يسجّل غياب لليوم بمادة المختبر
export async function quickAbsent(labSubj) {
  const rules = await loadRules(); const s = rules && rules.subjects.find((x) => x.lab === labSubj); if (!s) return;
  await loadMine(); openSubject(s.id, () => { const el = document.querySelector("#absence"); if (el) renderAbsence(el); });
}

// كل مواد الغياب ويا عدد غياباتي وحالتي — لصفحة «موادي»
export async function absenceAll() {
  const [rules, mine] = await Promise.all([loadRules(), loadMine()]); if (!rules) return [];
  return rules.subjects.map((s) => { const n = (mine[s.id] || []).length; return { s, n, st: statusOf(s, n) }; });
}
