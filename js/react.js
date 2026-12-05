// 👍🔥❤️ تفاعلات التبليغات: كل طالب تفاعل واحد لكل تبليغ (يكدر يبدله أو يشيله)
// العدّاد كله بوثيقة وحدة stats/rx (قراءة وحدة للصفحة كلها)، وتفاعلي بـ announcements/{id}/reacts/{uid}
// القواعد تتأكد إن كل تغيير بالعداد ±1 ويه تغيير حقيقي بتفاعلك — ماكو تلاعب بالأرقام
import { NOW, INC } from "./data.js";
import { S, isStaff } from "./state.js";
import { $$, toast } from "./ui.js";

export const RX = [["like", "👍"], ["fire", "🔥"], ["heart", "❤️"]];
let ST = null, stT = 0, loading = null;
const mineKey = () => "mucom50.rx." + (S.user?.uid || "x");
const mine = () => { try { return JSON.parse(localStorage.getItem(mineKey()) || "{}"); } catch { return {}; } };
const setMine = (m) => { try { localStorage.setItem(mineKey(), JSON.stringify(m)); } catch {} };

export async function loadRx(force = false) {
  if (!force && ST && Date.now() - stT < 5 * 60e3) return ST; // كل 5 دقايق بدل كل دقيقة
  if (loading) return loading;
  loading = (async () => {
    let d = isStaff() ? null : await import("./static.js").then((m) => m.staticRx()).catch(() => null); // النسخة الثابتة (تتحدث كل ~ساعة)
    if (!d) d = await S.api.get("stats/rx").catch(() => null);
    if (!d && isStaff()) { try { await S.api.set("stats/rx", { a: {}, last: "" }); d = { a: {}, last: "" }; } catch (e) { console.warn(e); } }
    ST = d || { a: {} }; stT = Date.now(); loading = null; return ST;
  })();
  return loading;
}
export function rxBar(id) {
  const c = (ST && ST.a && ST.a[id]) || {}, my = mine()[id] || "";
  return `<div class="rxb" data-rx="${id}">${RX.map(([k, e]) => `<button class="rx ${my === k ? "on" : ""}" data-e="${k}" aria-label="${k}"><i>${e}</i>${c[k] > 0 ? `<b>${c[k]}</b>` : ""}</button>`).join("")}</div>`;
}
// يرسم الأشرطة الموجودة بالصفحة (بعد ما توصل الأرقام)
export async function hydrateRx(root) {
  await loadRx().catch(() => null);
  $$("[data-rx]", root).forEach((el) => { el.outerHTML = rxBar(el.dataset.rx); });
  bindRx(root);
}
function bindRx(root) {
  $$("[data-rx]", root).forEach((bar) => $$("[data-e]", bar).forEach((b) => (b.onclick = (ev) => { ev.stopPropagation(); react(bar.dataset.rx, b.dataset.e, root); })));
}
let busy = false;
async function react(id, e, root) {
  if (busy || !S.user) return; busy = true;
  const uid = S.user.uid, m = mine();
  try {
    // إذا ما نعرف تفاعلك بهالتلفون (تلفون جديد)، نقراه مرة وحدة
    let old = m[id];
    if (old === undefined) { const d = await S.api.get(`announcements/${id}/reacts/${uid}`).catch(() => null); old = (d && d.e) || ""; }
    const nw = old === e ? "" : e;
    if (navigator.vibrate) try { navigator.vibrate(12); } catch {}
    // نحدّث الشاشة فوراً، والحفظ وراها
    ST = ST || { a: {} }; ST.a = ST.a || {}; const c = { ...(ST.a[id] || {}) };
    if (old) c[old] = Math.max(0, (c[old] || 0) - 1); if (nw) c[nw] = (c[nw] || 0) + 1; ST.a[id] = c;
    m[id] = nw; setMine(m); redraw(id, root);
    const last = `${id}_${uid}_${Date.now().toString(36)}`;
    if (S.api.demo) { const cur = (await S.api.get("stats/rx")) || { a: {} }; cur.a = { ...(cur.a || {}), [id]: c }; await S.api.set("stats/rx", { a: cur.a, last }); }
    else {
      const inc = {}; if (old) inc[old] = INC(-1); if (nw) inc[nw] = INC(1);
      const ops = [
        nw ? { op: "set", path: `announcements/${id}/reacts/${uid}`, data: { e: nw, at: NOW } } : { op: "delete", path: `announcements/${id}/reacts/${uid}` },
        { op: "set", path: "stats/rx", data: { a: { [id]: inc }, last }, merge: true }
      ];
      // وثيقة العداد وحدة للكل: إذا مئات تفاعلوا بنفس الثانية (بعد تبليغ مهم) ممكن السيرفر يرفض مؤقتاً — نعيد وحدنا بفواصل عشوائية
      for (let k = 0; ; k++) {
        try { await S.api.batch(ops); break; }
        catch (e) { if (k >= 2 || !/aborted|unavailable|deadline|resource-exhausted/.test(e.code || "")) throw e; await new Promise((r) => setTimeout(r, 500 * 3 ** k + Math.random() * 700)); }
      }
    }
  } catch (err) {
    console.error(err);
    // الكادر يشوف السبب الحقيقي حتى نعرف وين المشكلة
    let why = "";
    if (isStaff()) {
      const st = await S.api.get("stats/rx").catch((e) => ({ __err: e.code || e.message }));
      why = !st ? " · وثيقة العداد مو موجودة (القواعد الجديدة منشورة؟)" : st.__err ? " · ما گدرت أقرا العداد: " + st.__err : " · " + (err.code || err.message || "").slice(0, 60);
      if (!st) { try { await S.api.set("stats/rx", { a: {}, last: "" }); why += " — سويتها هسة، جرّب مرة ثانية"; } catch (e2) { why += " — وما گدرت أسويها: " + (e2.code || e2.message || "").slice(0, 40); } }
    }
    toast("ما انحفظ التفاعل" + (why || " — جرّب مرة ثانية"), "err");
    const mm = mine(); delete mm[id]; setMine(mm); ST = null; await loadRx(true).catch(() => {}); redraw(id, root);
  } finally { busy = false; }
}
function redraw(id, root) {
  $$(`[data-rx="${id}"]`, document).forEach((el) => { el.outerHTML = rxBar(id); });
  $$(`[data-rx="${id}"]`, document).forEach((bar) => $$("[data-e]", bar).forEach((b) => (b.onclick = (ev) => { ev.stopPropagation(); react(id, b.dataset.e, root); })));
}
