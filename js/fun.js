// فقرات الصفحة الرئيسية الممتعة: «معلومة اليوم» + «آخر الأخبار الطبية»
// كلها ملفات ثابتة — ما تستهلك ولا قراءة من Firebase
import { $, $$, esc, toast, openSheet } from "./ui.js";
import { S } from "./state.js";
const safeHref = (u) => { const s = String(u || "").trim(); return /^https:\/\/[^\s"'<>]+$/.test(s) ? s : "#"; }; // 🛡️ نسخة محلية (مو import) — حتى ui.js قديم بالكاش ما يوكّف التطبيق

const SUBJ = { patho: "Pathology", pharma: "Pharmacology", micro: "Microbiology", para: "Parasitology", community: "Community", internal: "Internal", "عامة": "عامة" };
let F = null, N = null, cur = -1;
const dayIdx = (n) => { const d = new Date(); return (Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5) * 7) % n; };
async function facts() { if (F) return F; try { F = (await (await fetch("data/facts.json")).json()).facts; } catch { F = []; } return F; }
async function news() { if (N) return N; try { N = await (await fetch("__/news.json", { cache: "no-cache" })).json(); } catch { N = { items: [] }; } return N; }
const ago = (ts) => { const m = Math.max(1, Math.round((Date.now() / 1000 - ts) / 60)); return m < 60 ? `قبل ${m} د` : m < 1440 ? `قبل ${Math.round(m / 60)} س` : `قبل ${Math.round(m / 1440)} يوم`; };

export function funShell() {
  return `<section class="fun"><div class="fact" id="fact"><div class="skel sm"></div></div>
    <div id="games-slot"></div>
    <div class="news-h"><h3>📰 آخر الأخبار الطبية</h3><button class="lnk" id="news-all">الكل ←</button></div>
    <div class="news-row" id="news-row"><div class="skel sm"></div></div></section>`;
}
export async function renderFun() {
  if (!S.guest) import("./games.js").then((m) => { const sl = $("#games-slot"); if (sl) { sl.innerHTML = m.gamesShell(); m.renderGames(); } }).catch((e) => console.error(e));
  const L = await facts(); const el = $("#fact");
  if (el && L.length) { if (cur < 0) cur = dayIdx(L.length); drawFact(el, L); } else if (el) el.remove();
  const n = await news(); const row = $("#news-row"); if (!row) return;
  const items = (n.items || []).slice(0, 6);
  if (!items.length) { $(".news-h")?.remove(); row.remove(); return; }
  row.innerHTML = items.map((x, i) => card(x, i)).join("");
  $$("[data-n]", row).forEach((b) => (b.onclick = () => openNews(items[+b.dataset.n])));
  $("#news-all").onclick = () => openAll(n);
}
function drawFact(el, L) {
  const f = L[cur], today = cur === dayIdx(L.length);
  const myth = f.k === "myth";
  el.className = "fact" + (myth ? " myth" : "");
  el.innerHTML = `<div class="fact-h"><span>${myth ? "🤔 خرافة لو حقيقة؟" : today ? "💡 معلومة اليوم" : "💡 معلومة"}</span><i>${esc(SUBJ[f.s] || f.s)}</i></div>
    <div class="fact-b"><b class="fact-e">${f.e || "💡"}</b>${myth ? `<div><p class="fact-q">«${esc(f.q)}»</p><div class="fact-a" hidden>${esc(f.a)}</div>
      <div class="fact-ch"><button class="btn sm" data-g="0">خرافة</button><button class="btn sm" data-g="1">حقيقة</button></div></div>` : `<p>${esc(f.t)}</p>`}</div>
    <div class="fact-f"><button class="lnk" id="f-next">معلومة ثانية ↻</button><button class="lnk" id="f-share">مشاركة</button></div>`;
  $$("[data-g]", el).forEach((b) => (b.onclick = () => {
    const truth = /^حقيقة/.test(f.a), right = (b.dataset.g === "1") === truth;
    $(".fact-ch", el).remove(); const a = $(".fact-a", el); a.hidden = false; a.classList.add(right ? "ok" : "no");
    a.insertAdjacentHTML("afterbegin", `<strong>${right ? "صح عليك 👏 " : "لا 😅 "}</strong>`);
  }));
  $("#f-next", el).onclick = () => { let j; do { j = Math.floor(Math.random() * L.length); } while (L.length > 1 && j === cur); cur = j; el.classList.remove("flip"); void el.offsetWidth; el.classList.add("flip"); drawFact(el, L); };
  $("#f-share", el).onclick = async () => {
    const text = (myth ? `🤔 خرافة لو حقيقة؟ «${f.q}»\n${f.a}` : `💡 ${f.t}`) + "\n\n— MUCOM 50 · mucom50.github.io";
    try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); toast("انتسخت ✓"); } } catch {}
  };
}
const card = (x, i) => `<button class="nw" data-n="${i}"><span class="nw-s">${esc(x.s)} · ${ago(x.d)}</span><span class="nw-t" dir="ltr">${esc(x.t)}</span>${(x.g || []).length ? `<span class="nw-g">${x.g.map((g) => `<i>${esc(SUBJ[g] || g)}</i>`).join("")}</span>` : ""}</button>`;

function openNews(x) {
  const b = openSheet(`<div class="detail news-d"><p class="muted small">${esc(x.s)} · ${ago(x.d)}</p><h2 dir="ltr" style="text-align:left">${esc(x.t)}</h2>
    ${x.x ? `<p dir="ltr" class="news-x">${esc(x.x)}</p>` : ""}
    <div class="row-btns"><a class="btn primary" href="${esc(safeHref(x.u))}" target="_blank" rel="noopener">اقرأ الخبر الأصلي ↗</a><button class="btn" id="nx-ai">✨ اشرحلي بالعراقي</button></div>
    <div id="nx-out"></div><p class="muted small mt">الأخبار تنجمع تلقائياً من مصادر طبية رسمية، والموقع ما يتبنى محتواها.</p></div>`);
  $("#nx-ai", b).onclick = async (e) => {
    const btn = e.currentTarget; btn.disabled = true; btn.textContent = "يفكّر…";
    try { const { explainNews } = await import("./ai.js"); $("#nx-out", b).innerHTML = `<div class="nx-ai">${await explainNews(x)}</div>`; btn.remove(); }
    catch (err) { btn.disabled = false; btn.textContent = "✨ اشرحلي بالعراقي"; toast(err.message === "daily" ? "خلصت محاولات المساعد اليوم 🌙" : err.message === "nokey" ? "المساعد مو مفعّل" : "تعذر، جرّب بعد شوية", "err"); }
  };
}
function openAll(n) {
  const all = n.items || []; let f = "all";
  const tags = [...new Set(all.flatMap((x) => x.g || []))];
  const b = openSheet(`<div class="detail"><h2>📰 آخر الأخبار الطبية</h2><p class="muted small">تتحدث تلقائياً مرتين باليوم${n.at ? ` · آخر تحديث ${ago(n.at)}` : ""}</p>
    <div class="cats">${[["all", "الكل"], ...tags.map((t) => [t, SUBJ[t] || t])].map(([k, v]) => `<button class="cat ${k === f ? "on" : ""}" data-f="${k}">${esc(v)}</button>`).join("")}</div><div class="news-list"></div></div>`);
  const draw = () => {
    const L = all.map((x, i) => [x, i]).filter(([x]) => f === "all" || (x.g || []).includes(f));
    $(".news-list", b).innerHTML = L.map(([x, i]) => card(x, i)).join("");
    $$(".news-list [data-n]", b).forEach((c) => (c.onclick = () => openNews(all[+c.dataset.n])));
  };
  $$("[data-f]", b).forEach((c) => (c.onclick = () => { f = c.dataset.f; $$("[data-f]", b).forEach((y) => y.classList.toggle("on", y === c)); draw(); }));
  draw();
}
