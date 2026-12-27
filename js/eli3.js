// 🧒×3 «ثلاث شروحات جاهزة لكل فقرة» (📚 27/12، حسن: «اريدهن تجهزلي ٣ شروحات لكل فقرة… متترك شي او نقطة بدون متشرحها… ما اريد الكلام مخربط او متداخل»
//   — م26 أصغر تجربة: خانة امتحان الأدوية، مراجعة 31/12). تتجهّز بالليل (.github/scripts/aiprep.py ← x3_group) وتطلع فوراً بزر 🧒 (eli.js ← fill).
//   ١ نقطة نقطة · ٢ بالتشبيه · ٣ بعين الامتحان — كل نقطة: سطر إنگليزي حرفي من الفقرة (م16) لحاله، وتحته شرح عراقي والمصطلح إنگليزي (بلا تعريب) معزول حتى الترتيب ما ينقلب.
//   حسن 27/12: «سويهن هنا الشروحات وارفعهن ميحتاج استخدام الذكاء الاصطناعي» — مكتوبة بالمحادثة وتنرفع بـ qimport (x3).
//   م10: ولا قراءة لحد ما المحادثة تراجعها (رقمها بـ config/public.eliq) — بعدها قراءة وحدة لكل جزء (6 أجزاء) وتبقى بالتلفون.
import { S } from "./state.js";
import { esc } from "./ui.js";

const N = 6;
export const shard = (k) => { let h = 0; for (const ch of String(k)) h = (h * 31 + ch.charCodeAt(0)) % 1000003; return h % N; };   // = x3_shard بـ aiprep.py
const TABS = [["a", "١ نقطة نقطة"], ["b", "٢ بالتشبيه"], ["c", "٣ بعين الامتحان"]];
const KEY = "mucom50.eli3";
const pick = () => { try { const k = localStorage.getItem(KEY); return TABS.some((t) => t[0] === k) ? k : "a"; } catch { return "a"; } };

export async function get(id) {   // id = "px.ph1:i:<بطاقة>" ← {a, b, c} أو null
  const i = String(id || "").indexOf(":"); if (i < 1) return null;
  const g = "x3." + id.slice(0, i), k = id.slice(i + 1), s = shard(k);
  if (!((S.pub && S.pub.eliq) || {})[`${g}.${s}`.replace(/\./g, "~")]) return null;   // ما انراجعت بعد = ولا قراءة
  const E = await import("./eli.js"); B = E.bidiHTML; const d = await E.preDoc(`${g}.${s}`).catch(() => null); const x = d && d.items && d.items[k];
  return x && x.a && x.b && x.c ? x : null;
}
let B = esc;   // eli.bidiHTML بعد أول get (يعزل كل مصطلح إنگليزي)
const rows = (t) => String(t || "").split("\n").map((l) => l.split("\t")).filter((r) => r.length === 3 && r[1] && r[2]);
const body = (x, k) => rows(x[k]).map(([, en, ar]) => `<div class="e3-p"><p class="e3-en" dir="ltr">${esc(en)}</p><p class="e3-ar">${B(ar)}</p></div>`).join("");
export const text = (x, k = pick()) => rows(x[k]).map(([, en, ar]) => `${en}\n${ar}`).join("\n");
export function paint(b, x) {
  const k = pick();
  b.innerHTML = `<div class="e3-tabs" role="tablist" aria-label="ثلاث شروحات">${TABS.map(([t, l]) => `<button type="button" role="tab" class="e3-t" data-k="${t}" aria-selected="${t === k}">${l}</button>`).join("")}</div><div class="e3-b" role="tabpanel">${body(x, k)}</div>`;
  b.querySelectorAll(".e3-t").forEach((btn) => btn.onclick = () => {
    const t = btn.dataset.k; try { localStorage.setItem(KEY, t); } catch {}
    b.querySelectorAll(".e3-t").forEach((z) => z.setAttribute("aria-selected", String(z === btn)));
    b.querySelector(".e3-b").innerHTML = body(x, t);
    const card = b.closest(".eli-card"); if (card) card._text = text(x, t);
  });
}
