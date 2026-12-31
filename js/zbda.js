// 🧈 «الزبدة» — شنو أحفظ من الأخير (🏛️ المنصة، حسن 23/12: «سويلي زر الزبدة وشنو احفظ من الاخير» — م26 أصغر تجربة:
//    المادة النظرية بوضع الامتحان بس (الأدوية ph1)، والمراجعة بعد امتحان 30/12: كم سؤال جوابه چان بالزبدة؟)
//  • زر بصف «ترجملي» و«اشرحلي ببساطة» وبطاقته تحتهم مثلهم (حسن 23/12: «تصير زر مثل الترجمة واشرحلي ببساطة») ← جملة «من الأخير» + 2–4 أسطر تنحفظ أول · وصفحة لكل قسم بأهم أسطره (ليلة الامتحان).
//  • 🔒 م16: الأسطر من البطاقة نفسها حرفياً — التجهيز (aiprep.py وضع zb) يخزن رقم السطر وبدايته بس، والتلفون يعرض السطر من المحتوى؛
//    سطر تبدّل بعد التجهيز ما يطلع. الجملة وحدها من الذكاء الاصطناعي، وتعبر من gist() بـ trcheck.js قبل ما تنخزن.
//  • الترتيب: اللي جاوب سؤال سنوات أول (🔁)، بعدين اللي عليه سؤال بنمط الدكاترة. وما نگول «راح تجي» — ولا مكان.
//  • الجاهز: qbank/_eli_zb.px.<id> — قراءة وحدة لكل مادة وتنحفظ بالتلفون (نفس تخزين trl.js، يشتغل بدون نت). مادة ما تجهّزت = لا زر ولا قراءة.
import { esc } from "./ui.js";
import { flagHTML } from "./eli.js";
import { group, peek, ver } from "./trl.js";

let FL = () => [], RICH = esc;   // حقول البطاقة وترتيب النص — من pathx.js (use) حتى الأسطر تطلع بنفس شكلها بالبطاقة
export const use = (o) => { FL = o.fl; RICH = o.rich; };
const G = (D) => "zb.px." + D.id;
export const has = (id) => !!ver("zb.px." + id);
export const on = (D) => !!(D && D.kind === "mcq" && has(D.id));   // المادة تجهّزت؟ (رقمها بـ config/public.eliq)
export const ready = (D) => !!peek(G(D));
export const load = (D) => (on(D) ? group(G(D)).catch(() => null) : Promise.resolve(null));
export const prefetch = async (ids) => { for (const id of ids || []) if (has(id)) await group("zb.px." + id).catch(() => null); };

// أسطر البطاقة بأرقامها = zb_lines بـ aiprep.py (نفس الترتيب بالضبط)
const linesOf = (it) => [...FL().flatMap(([f, l]) => (it[f] ? (Array.isArray(it[f]) ? it[f] : [it[f]]).map((x) => [l, String(x)]) : [])), ...(it.q || []).filter((q) => Array.isArray(q) && q.length >= 3).map((q) => [q[0], `${q[1]} ${q[2]}`])];
const rows = (it, K) => { const L = linesOf(it), at = (n) => (n ? (L[n - 1] || [])[1] : it.n);   // 0 = العنوان نفسه جواب («شنو من هالصنف؟»)
  return (K || []).map((x) => { try { return typeof x === "string" ? JSON.parse(x) : x; } catch { return null; } }).filter((x) => x && String(at(x[0]) || "").startsWith(x[1])).map(([n, , h]) => ({ n, t: at(n), h: h || 0 })); };
// 🔁 الأسئلة نفسها (حسن 27/12: «من نكول اجه باسئلة السنوات غير لازم نذكر السؤال»): المخزون q = {رقم سؤال: رقم سطر} ← السؤال من D.mcq حرفياً (م16)
let MQ = null;
const qsOf = (D, id, n) => { const x = ((peek(G(D)) || {}).items || {})[id], Q = (x && x.q) || {}; if (!MQ || MQ.D !== D) MQ = { D, m: new Map((D.mcq || []).map((q) => [String(q.id), q])) };
  return Object.keys(Q).filter((k) => Q[k] === n).map((k) => MQ.m.get(k)).filter(Boolean); };
const srcN = (D, q) => ((D.mps || {})[q.src] || {}).n || "";
const QS = (D, qs) => (qs && qs.length ? `<ol class="zb-qs" data-noeli>${qs.map((q) => `<li><p class="zb-qq" dir="ltr">${esc(q.q)}</p><ol class="zb-qo" dir="ltr" type="a">${(q.o || []).map((o, i) => `<li${i === q.a ? ' class="zb-qa px-ans"' : ""}>${esc(o)}${i === q.a ? " ✓" : ""}</li>`).join("")}</ol>${srcN(D, q) ? `<small>${esc(srcN(D, q))}</small>` : ""}</li>`).join("")}</ol>` : "");
export function of(D, it) {   // زبدة البطاقة (من اللي بالذاكرة)، أو null
  const d = peek(G(D)), x = d && d.items && d.items[it.id]; if (!x) return null;
  const R = rows(it, x.k).map((r) => ({ ...r, qs: qsOf(D, it.id, r.n) })); return R.length ? { R } : null;   // الجملة (z) ما تطلع — حسن 24/12: «ما يعجبني تداخل العربي والإنگليزي»
}
export function top(D, k) {   // أهم أسطر القسم: [{it, n, t, h}]
  const d = peek(G(D)), by = new Map(D.items.map((it) => [it.id, it]));
  return ((d && d.top && d.top[k]) || []).map((s) => { try { const [id, ...x] = JSON.parse(s), it = by.get(id), r = it && rows(it, [x])[0]; return r ? { it, ...r, qs: qsOf(D, id, r.n) } : null; } catch { return null; } }).filter(Boolean);
}

const BADGE = (h, n = 1, D = null, qs = null) => { if (!h && !(qs && qs.length)) return "";
  const t = `🔁 إجت بأسئلة السنوات${h > 1 ? ` <bdi dir="ltr">×${h}</bdi>` : ""}${n ? "" : " — العنوان نفسه جواب"}`;
  return qs && qs.length ? `<details class="zb-qd"><summary class="zb-h1">${t} · شوف ${qs.length > 1 ? "الأسئلة" : "السؤال"}</summary>${QS(D, qs)}</details>` : `<small class="zb-h1">${t}</small>`; };
// الزر: الجاهز بالذاكرة = البطاقات اللي إلها زبدة بس؛ بعده ما وصل = البطاقات بـ 3 أسطر أو أكثر (كلها إلها)
export const pill = (D, it) => (on(D) && (peek(G(D)) ? of(D, it) : linesOf(it).length >= 3) ? `<button type="button" class="zb-go" aria-expanded="false"><span aria-hidden="true">🧈</span>الزبدة وشنو أحفظ</button>` : "");
// بصف 🔊 🌐 🧒 مال البطاقة (trl.js extra)
export const addTo = (row, D, it) => { if (it && !row.querySelector(":scope > .zb-go")) row.insertAdjacentHTML("beforeend", pill(D, it)); };
const cardHTML = (D, it, x) => `<div class="zb-hd"><b class="zb-t">🧈 من الأخير</b><button type="button" class="zb-x" aria-label="سد الزبدة">✕</button></div>
    ${x.R.length ? `<ol class="zb-l">${x.R.map((r) => `<li><div><div class="zb-v px-ans" dir="ltr">${RICH(r.t)}</div>${BADGE(r.h, r.n, D, r.qs)}</div></li>`).join("")}</ol>` : ""}
    <div class="zb-f"><span>الأسطر من البطاقة حرفياً. ابدي بيهن، والباقي بالبطاقة.</span>${flagHTML("eli", G(D), it.id, x.R.map((r) => r.t).join(" ‖ "))}</div>`;
// 🎯 «أسئلة ممكنة من هالبطاقة» (حسن 31/12: «الزبدة يتفسخ لي الصفحة تفسيخ… شكو سؤال ممكن يجي من هاي الصفحة») — مكتوبة بالمحادثة بنمط أسئلة السنوات
//   (qimport zq ← qbank/_eli_zq.px.<id>.<0-5>، نفس تقسيم eli3 shard)، جوابها سطر من البطاقة. م10: قراءة وحدة لكل جزء وبس إذا رقمه بـ eliq. ولا «راح تجي».
const zsh = (k) => { let h = 0; for (const ch of String(k)) h = (h * 31 + ch.charCodeAt(0)) % 1000003; return h % 6; };   // = _sh بـ qimport.py
const zqG = (D, it) => `zq.px.${D.id}.${zsh(it.id)}`;
export const zqHas = (D, it) => !!(D && it && ver(zqG(D, it)));
async function zqOf(D, it) { if (!zqHas(D, it)) return null; const d = await group(zqG(D, it)).catch(() => null), x = d && d.items && d.items[it.id];
  return x && Array.isArray(x.qs) ? x.qs.filter((q) => q && q.q && Array.isArray(q.o) && q.o.length >= 2 && Number.isInteger(q.a) && q.o[q.a] != null) : null; }
const ZQ = (it, qs) => { const L = linesOf(it);
  return `<div class="zb-zq"><b class="zb-zt">🎯 أسئلة ممكنة من هالبطاقة</b><small class="zb-zn">من عندنا بنمط أسئلة السنوات، مو أسئلة سنوات — جرّب قبل لا تكشف</small><ol class="zb-qs" data-noeli>${qs.map((q) => `<li><p class="zb-qq" dir="ltr">${esc(q.q)}</p><ol class="zb-qo" dir="ltr" type="a">${q.o.map((o) => `<li>${esc(o)}</li>`).join("")}</ol><details class="zb-za"><summary>اكشف الجواب</summary><p class="zb-qa px-ans" dir="ltr">${"abcde"[q.a]}. ${esc(q.o[q.a])} ✓</p>${(L[(q.ln || 0) - 1] || [])[1] ? `<p class="zb-zl" dir="ltr">📄 ${RICH((L[q.ln - 1] || [])[1])}</p>` : ""}</details></li>`).join("")}</ol></div>`; };
export async function toggle(b, D, it) {   // دوسة تفتح ودوسة تسد — والبطاقة تحتها تبقى مثل ما هي
  const art = b.closest("article"), h = art && art.querySelector(":scope > .eli-row"); if (!h || !it) return;
  const ex = art.querySelector(":scope > .zb"); if (ex) { ex.remove(); b = h.querySelector(".zb-go") || b; b.classList.remove("on"); b.setAttribute("aria-expanded", "false"); return; }
  const el = document.createElement("div"); el.className = "zb"; el.setAttribute("role", "region"); el.setAttribute("aria-label", "الزبدة"); el.dataset.eliSkip = "";
  h.insertAdjacentElement("afterend", el); b.classList.add("on"); b.setAttribute("aria-expanded", "true");
  if (!peek(G(D))) { el.innerHTML = `<p class="eli-wait"><i></i><i></i><i></i><span>دا أجيبها…</span></p>`; await load(D); if (!el.isConnected) return; }
  const x = of(D, it);
  el.innerHTML = x ? cardHTML(D, it, x) : `<p class="zb-u">${peek(G(D)) ? "هاي البطاقة قصيرة — كلها زبدة 🙂" : "📶 الزبدة تحتاج نت أول مرة، وبعدها تبقى بتلفونك."}</p>`;
  if (!x || !zqHas(D, it)) return;
  const qs = await zqOf(D, it); if (!qs || !qs.length || !el.isConnected) return;
  const f = el.querySelector(":scope > .zb-f"); (f || el).insertAdjacentHTML(f ? "beforebegin" : "beforeend", ZQ(it, qs));
}
// صفحة القسم: السطر ينقرا (أو ينضغط إذا «خبّي الأسطر»)، واسم البطاقة يفتحها
export const list = (L, D = null) => `<ol class="zb-l zb-p">${L.map((r) => `<li><div><button type="button" class="zb-n" data-go="zi:${esc(r.it.id)}" dir="ltr">${esc(r.it.n)}</button>${r.n ? `<div class="zb-v px-ans" dir="ltr">${RICH(r.t)}</div>` : ""}${BADGE(r.h, r.n, D, r.qs)}</div></li>`).join("")}</ol>`;
