// 🔊 «اقرالي» (📚 الدراسة، حسن 17/12 — م26 أصغر تجربة، استثناء من التجميد: بوضع الامتحان بس)
// زر جنب «🧒 اشرحلي ببساطة» يقرا نفس الكلام الإنگليزي بصوت الجهاز (speechSynthesis): بلا ذكاء اصطناعي ولا قراءات
// Firebase، ويشتغل بدون نت إذا الصوت بالجهاز. يقرا جملة جملة ويضوّي الجملة اللي دا يقراها (CSS Highlight)،
// والرموز تنقرا كلام (→ leads to · ↑ increased · e.g. for example) — المصطلحات والاختصارات الطبية تبقى مثل ما هي (م16).
// يختفي وين يختفي 🧒 (الجواب اللي بعده مخفي، و«خبّي الأجوبة»). اللفظ تقريبي — ينكتب للطالب أول مرة.
// ملف 🧒 (eli.js) ما يتغيّر: الزر ينحط قبل كل .eli-go داخل الخانة بمراقب خاص بهذا الملف.
import { toast } from "./ui.js";

const SCOPE = ".pxapp";
const SKIP = ".eli-go, .eli-card, .trl-card, .zb, .zb-go, .eli-row, .spk-go, [data-eli-skip], button, svg, script, style, figure, img, input, textarea, select, audio, video, [hidden], [aria-hidden=true]";
const BLOCK = /^(P|LI|DIV|H[1-6]|OL|UL|ARTICLE|SECTION|DETAILS|SUMMARY|TABLE|TR|TD|TH|BLOCKQUOTE|FIGCAPTION|DD|DT)$/;
const PLAY = `<span aria-hidden="true">🔊</span><em>اقرالي</em>`, STOP = `<span aria-hidden="true">⏹</span><em>وگّف</em>`;   // بالتلفون أيقونة بس (الكلمة لقارئ الشاشة) حتى الصف يساع «🌐 ترجملي» — وبالتابلت الكلمة تبين
const HL = () => typeof CSS !== "undefined" && CSS.highlights && typeof Highlight === "function";
let MO = null, CUR = null;

export const can = () => typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance === "function";

// الرموز ← كلام (بس الرموز العامة؛ الكلمات والاختصارات تبقى حرفياً)
const SYM = [
  [/\s*(?:→|⟶|⇒|->)\s*/g, " leads to "], [/\s*(?:←|<-)\s*/g, " from "], [/\s*↔\s*/g, " versus "],
  [/↑/g, " increased "], [/↓/g, " decreased "],
  [/\be\.g\.,?/gi, "for example,"], [/\bi\.e\.,?/gi, "that is,"], [/\betc\./gi, "etcetera."], [/\bvs\.?(?=\s)/gi, "versus"], [/\band\/or\b/gi, "and or"],
  [/(\d)\s*[–-]\s*(?=\d)/g, "$1 to "], [/(\d\s*[a-zµμ]+)\/([a-z]+)\b/gi, "$1 per $2"],
  [/\s*[·•|]\s*/g, ", "], [/\s+[—–-]\s+/g, ", "], [/\s*—\s*/g, ", "], [/\s+\/\s+/g, " or "],
  [/±/g, " plus or minus "], [/≥\s*/g, " more than or equal to "], [/≤\s*/g, " less than or equal to "],
  [/>\s*(?=\d)/g, " more than "], [/<\s*(?=\d)/g, " less than "], [/~\s*(?=\d)/g, " about "], [/×\s*/g, " times "], [/%/g, " percent"],
  [/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]+/g, " "],   // العربي يطلع (الصوت إنگليزي)
  [/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\uFE0F\u200D\u2139«»"“”]/gu, " "],
];
export function clean(t) {
  let s = String(t || "");
  for (const [a, b] of SYM) s = s.replace(a, b);
  return s.replace(/\s+/g, " ").replace(/\s+([,.;:!?])/g, "$1").replace(/([,;:])(?:\s*[,;:])+/g, "$1").replace(/^[\s,;:.]+/, "").trim();
}

// الجمل بمواقعها بالنص (نقطة/؟/!/; وبعدها فراغ، أو سطر جديد) — e.g. و E. coli و 2.5 ما تقطع
const ABBR = /(?:\b(?:e\.g|i\.e|etc|vs|dr|fig|no|approx|cf|al)|(?:^|[\s(])[A-Z])\.$/i;
function chunks(t) {
  const out = []; let a = 0;
  const push = (b) => { const s = t.slice(a, b), w = s.trim(); if (w) { const i = a + (s.length - s.trimStart().length); out.push({ t: w, a: i, b: i + w.length }); } a = b; };
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === "\n") { push(i); a = i + 1; }
    else if (".!?;".includes(c) && (i + 1 === t.length || /\s/.test(t[i + 1])) && !(c === "." && ABBR.test(t.slice(Math.max(0, i - 7), i + 1)))) push(i + 1);
  }
  push(t.length);
  return out;
}
const blockOf = (n, el) => { for (let x = n.parentElement; x && x !== el; x = x.parentElement) if (BLOCK.test(x.tagName)) return x; return el; };
function rangeOf(segs, a, b) {
  try {
    const S = segs.find((x) => a >= x.a && a < x.a + x.n.data.length), E = segs.find((x) => b > x.a && b <= x.a + x.n.data.length);
    if (!S || !E) return null;
    const r = document.createRange(); r.setStart(S.n, a - S.a); r.setEnd(E.n, b - E.a); return r;
  } catch { return null; }
}
// شنو ينقرا: النص اللي على الشاشة (بلا الأزرار والمخفي) — كل جملة ويا مكانها حتى تضوي؛ وإذا ماكو، نص 🧒 (data-eli-text)
export function parts(el) {
  const ok = (p) => /[a-z]/i.test(p.say);
  const segs = []; let txt = "", last = null;
  const W = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (n) => { const s = n.parentElement && n.parentElement.closest(SKIP); return s && el.contains(s) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } });
  for (let n = W.nextNode(); n; n = W.nextNode()) {
    const b = blockOf(n, el); if (txt && b !== last) txt += "\n"; last = b;
    segs.push({ n, a: txt.length }); txt += n.data;
  }
  const P = chunks(txt).map((c) => ({ say: clean(c.t), r: rangeOf(segs, c.a, c.b) })).filter(ok);
  return P.length || !el.dataset.eliText ? P : chunks(el.dataset.eliText).map((c) => ({ say: clean(c.t), r: null })).filter(ok);
}

// الصوت (حسن 17/12: «اما ولد او بنية وما اريده British»): أمريكي، صوت شاب طبيعي — ولد أول (حسن: «ولد» — Aaron/Alex/Evan…)، وإذا ماكو بنية؛
// البريطاني بس إذا ماكو غيره، والأصوات الغريبة والكبار (Grandpa، Rocko، Bubbles، Fred…) تنشال
const ODD = /\b(?:albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|princess|deranged|hysterical|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;
const GIRL = /\b(?:samantha|ava|allison|susan|zoe|nicky|joelle|noelle|aria|jenny|michelle|zira|google us english)\b/i, BOY = /\b(?:evan|aaron|nathan|tom|alex|guy|david|mark|eric|christopher|roger|steffan)\b/i;
export function pick(V) {
  const sc = (v) => (/^en[-_]US/i.test(v.lang) ? 10 : /^en[-_]GB/i.test(v.lang) ? -10 : 0) + (/natural|neural/i.test(v.name) ? 6 : /enhanced|premium/i.test(v.name) ? 4 : 0) + (BOY.test(v.name) ? 3 : GIRL.test(v.name) ? 2 : 0) + (v.localService ? 1 : 0);
  return (V || []).filter((v) => /^en(?:[-_]|$)/i.test(v.lang || "") && !ODD.test(v.name || "")).sort((a, b) => sc(b) - sc(a))[0] || null;
}
function voice() { let V = []; try { V = speechSynthesis.getVoices() || []; } catch {} return { all: V.length, v: pick(V) }; }
function mark(el, r) {
  unmark();
  if (r && HL()) { try { CSS.highlights.set("spk", new Highlight(r)); return; } catch {} }
  el.classList.add("spk-on");
}
function unmark() { try { if (HL()) CSS.highlights.delete("spk"); } catch {} document.querySelectorAll(".spk-on").forEach((x) => x.classList.remove("spk-on")); }
function tip() {
  try { if (localStorage.getItem("mucom50.spk.tip")) return; localStorage.setItem("mucom50.spk.tip", "1"); } catch {}
  toast("🔊 صوت جهازك — لفظ المصطلحات تقريبي، والأستاذ والملزمة أصح");
}

export function stop() {
  const c = CUR; CUR = null;
  try { if (c || speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel(); } catch {}
  unmark();
  if (c && c.btn) { c.btn.classList.remove("on"); c.btn.innerHTML = PLAY; c.btn.setAttribute("aria-pressed", "false"); }
}
function play(btn) {
  const r = btn.parentElement, el = r && r.classList.contains("eli-row") ? r.parentElement : r; if (!el) return;
  stop();
  const P = parts(el); if (!P.length) return toast("ماكو كلام إنگليزي هنا أقراه");
  const { all, v } = voice(); if (all && !v) return toast("🔊 جهازك ما بيه صوت إنگليزي");
  tip();
  const me = (CUR = { btn, el });
  btn.classList.add("on"); btn.innerHTML = STOP; btn.setAttribute("aria-pressed", "true");
  P.forEach((p, i) => {
    const u = new SpeechSynthesisUtterance(p.say);
    try { if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "en-US"; } catch { u.lang = "en-US"; }
    u.rate = 0.95;
    u.onstart = () => { if (CUR === me) mark(el, p.r); };
    u.onend = () => { if (CUR === me && i === P.length - 1) stop(); };
    u.onerror = (e) => { if (CUR === me && !/interrupted|canceled/.test((e && e.error) || "")) { stop(); toast("🔊 الصوت ما اشتغل بجهازك"); } };
    try { speechSynthesis.speak(u); } catch {}
  });
}

// الخانات عمود (flex column)، فـ 🧒 ينلف بصف (.eli-row) و🔊 قبله بنفس الصف — eli.js يعرف الصف (toggle والكارت بعده)
function add(go) {
  if (!go.closest(SCOPE) || !go.parentElement) return;
  let row = go.parentElement; if (row.querySelector(":scope > .spk-go")) return;
  if (!row.classList.contains("eli-row")) { row = document.createElement("div"); row.className = "eli-row"; go.replaceWith(row); row.appendChild(go); }
  const b = document.createElement("button"); b.type = "button"; b.className = "spk-go"; b.setAttribute("aria-pressed", "false"); b.innerHTML = PLAY;
  row.insertBefore(b, row.firstChild);
}
function css() {
  if (document.getElementById("spk-css")) return;
  const s = document.createElement("style"); s.id = "spk-css";
  s.textContent = `.spk-go{display:inline-flex;width:auto;max-width:max-content;justify-self:start;align-self:flex-start;align-items:center;gap:6px;margin:10px 0 2px;padding:5px 12px 5px 11px;border:1px solid color-mix(in srgb,currentColor 24%,transparent);border-radius:999px;background:transparent;color:inherit;font:inherit;font-size:.8rem;font-weight:800;line-height:1.2;cursor:pointer;direction:rtl;-webkit-tap-highlight-color:transparent;transition:transform .12s,background .15s}
.spk-go>span{font-size:1.02rem;line-height:1}.spk-go>em{font-style:normal}
@media (max-width:699px){.spk-go{gap:0;min-width:42px;justify-content:center}.spk-go>em{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}}
.spk-go:active{transform:scale(.96)}
.spk-go.on{background:color-mix(in srgb,var(--pa-acc,#c9a227) 22%,transparent);border-color:var(--pa-acc,#c9a227)}
::highlight(spk){background-color:color-mix(in srgb,var(--pa-acc,#c9a227) 32%,transparent);color:inherit}
.spk-on{background:color-mix(in srgb,var(--pa-acc,#c9a227) 12%,transparent);border-radius:8px}`;
  document.head.appendChild(s);
}
// يشتغل من تنفتح الخانة (pathx) — مرة وحدة
export function init() {
  if (MO || !can() || !document.body) return;
  css();
  MO = new MutationObserver((ms) => {
    if (CUR && !CUR.el.isConnected) stop();
    for (const m of ms) for (const n of m.addedNodes) {
      if (n.nodeType !== 1) continue;
      if (n.classList.contains("eli-go")) add(n); else if (n.firstElementChild) n.querySelectorAll(".eli-go").forEach(add);
    }
  });
  MO.observe(document.body, { childList: true, subtree: true });
  document.querySelectorAll(".eli-go").forEach(add);
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest(".spk-go"); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (CUR && CUR.btn === b) stop(); else play(b);
  }, true);
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
  try { speechSynthesis.getVoices(); } catch {}   // يحمّل الأصوات من وكت
}
