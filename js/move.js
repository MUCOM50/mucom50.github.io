// 🚚 النقل للعنوان الجديد mucom50.whitecoatclub.org (19/12: whitecoatclub.org نفسه صار صفحة White Coat Club — موقع ثاني، فما ينوثق بيه هنا) (حسن 18/12: «حجز الدومين… أداة نقل بيانات الطلاب (دفتري، التقدّم، التحميلات بالتلفون)»)
//    بيانات الطالب اللي بالتلفون مربوطة بالعنوان — بالعنوان الجديد تبدي فارغة. هنا تنتقل كلها من القديم للجديد:
//      • القواعد المحلية IndexedDB «mucom50-*» (دفتري والدفاتر، صفحات الملازم، المنجم…)
//      • التقدّم والإعدادات localStorage «mucom50.*» (بلا جلسة الدخول ولا الرموز: SKIP)
//      • التحميلات Cache Storage «mucom50-*» (بلا ملفات المنصة نفسها ولا أي ملف ينفّذ: JS/HTML/CSS/SVG — الـ service worker يجيبها)
//    الطريق: صفحة ← صفحة بنفس التلفون (نافذة + postMessage): كل طرف يتأكد من عنوان الثاني (القديم ↔ الجديد بس) ورمز مرة وحدة.
//    وإذا ما زبط (تطبيق الشاشة الرئيسية بالآيفون مفصول عن سفاري) = ملف نسخة .wcc يحفظه ويفتحه بالجديد.
//    ولا شي ينرسل لـ Firebase أو لأي سيرفر (م2، م3)، وصفر قراءات (م10). ما يكتب فوق شي موجود بالجديد (add بس).
//    الصفحة المقابلة /move/ (بالقديم ترسل، بالجديد تستلم) · نايم لحد config/public.move.on (بعد 23/1) · الخطة .github/MOVE.md · رحلة `move`.
export const OLD = "https://mucom50.github.io";
export const NEW = "https://mucom50.whitecoatclub.org";
export const TEST = "https://test.whitecoatclub.org";
const TEST_OPEN = false;   // 🔒 التجربة مقفولة من 19/12 (طلب حسن — سجلها منشال من dns.json بـ MUCOM50/www) — true وقت التجهيز للنقل بعد 23/1
const NEWS = [NEW, TEST];   // عناويننا بس — بيانات الطالب ما تنرسل لغيرهن
// 🧪 بالجهاز بس (trial.py): 127.0.0.1 = القديم · localhost = الجديد (نفس السيرفر، عنوانين)
const H = location.hostname, LOOP = H === "127.0.0.1" || H === "localhost";
const dev = (h) => `http://${h}:${location.port}`;
export const onOld = () => location.origin === OLD || (LOOP && H === "127.0.0.1");
export const onNew = () => NEWS.includes(location.origin) || (LOOP && H === "localhost");
const isOldO = (o) => o === OLD || (LOOP && o === dev("127.0.0.1"));
const isNewO = (o) => NEWS.includes(o) || (LOOP && o === dev("localhost"));
export const oldBase = () => (LOOP ? dev("127.0.0.1") : OLD);
export const target = (to) => (LOOP ? dev("localhost") : isNewO(to) ? to : NEW);

const SKIP_LS = /^mucom50\.(gtok|gnonce|gerr|relogin|push|pushErr|aicfg|pub|diagq|moved|movedIn|mvNo|mvdev)$/;
const okLs = (k) => /^mucom50\./.test(k) && !SKIP_LS.test(k);
const okDb = (n) => /^mucom50/.test(n || "");
const okCache = (n) => /^mucom50/.test(n) && !/^mucom50-v\d+$/.test(n) && n !== "mucom50-xo-v1";   // xo = خطوط ومكتبة Firebase: تنجاب من جديد
const EXEC = /(java|ecma)script|text\/html|text\/css|svg|xml|wasm/i, EXEC_URL = /\.(m?js|html?|css|svg|wasm)(\?|#|$)/i;
const KNOWN_DB = ["mucom50-reader", "mucom50-ai", "mucom50-mine", "mucom50-trl"];
const MAGIC = "WCC1";
export const fmt = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB");
const iosApp = () => navigator.standalone === true;

// ── ترميز القيم (IndexedDB يخزن Blob وArrayBuffer وDate…) — الثنائي ينحط أجزاء بالملف، والباقي JSON ──
function mkEnc(P) {
  const enc = (v) => {
    if (v === null || typeof v === "boolean" || typeof v === "string") return v;
    if (typeof v === "number") return Number.isFinite(v) ? v : { $t: "n", v: String(v) };
    if (v === undefined) return { $t: "u" };
    if (typeof v === "bigint") return { $t: "bi", v: String(v) };
    if (v instanceof Date) return { $t: "d", v: v.getTime() };
    if (typeof File !== "undefined" && v instanceof File) return { $t: "f", i: P(v), m: v.type, n: v.name, lm: v.lastModified };
    if (v instanceof Blob) return { $t: "b", i: P(v), m: v.type };
    if (v instanceof ArrayBuffer) return { $t: "ab", i: P(new Blob([v])) };
    if (ArrayBuffer.isView(v)) return { $t: "ta", k: v.constructor.name, i: P(new Blob([new Uint8Array(v.buffer, v.byteOffset, v.byteLength)])) };
    if (Array.isArray(v)) return v.map(enc);
    if (v instanceof Map) return { $t: "map", v: [...v].map(([a, b]) => [enc(a), enc(b)]) };
    if (v instanceof Set) return { $t: "set", v: [...v].map(enc) };
    if (v instanceof RegExp) return { $t: "re", s: v.source, f: v.flags };
    const o = {}; for (const k of Object.keys(v)) o[k] = enc(v[k]);
    return "$t" in v ? { $t: "o", v: o } : o;
  };
  return enc;
}
async function mkDec(head, part) {
  const need = new Set(), walk = (v) => { if (!v || typeof v !== "object") return; if (Array.isArray(v)) return v.forEach(walk); if (v.$t === "ab" || v.$t === "ta") need.add(v.i); for (const k in v) walk(v[k]); };
  for (const d of head.idb || []) for (const s of d.stores) walk(s.rows);
  const bufs = new Map(); for (const i of need) bufs.set(i, await part(i).arrayBuffer());
  const TA = new Set(["Int8Array", "Uint8Array", "Uint8ClampedArray", "Int16Array", "Uint16Array", "Int32Array", "Uint32Array", "Float32Array", "Float64Array", "BigInt64Array", "BigUint64Array", "DataView"]);
  const dec = (v) => {
    if (v === null || typeof v !== "object") return v;
    if (Array.isArray(v)) return v.map(dec);
    switch (v.$t) {
      case "u": return undefined;
      case "n": return Number(v.v);
      case "bi": return BigInt(v.v);
      case "d": return new Date(v.v);
      case "b": return part(v.i, v.m || "");
      case "f": return new File([part(v.i, v.m || "")], v.n || "file", { type: v.m || "", lastModified: v.lm || 0 });
      case "ab": return bufs.get(v.i).slice(0);
      case "ta": { const b = bufs.get(v.i).slice(0), C = TA.has(v.k) ? globalThis[v.k] : Uint8Array; return new C(b); }
      case "map": return new Map(v.v.map(([a, b]) => [dec(a), dec(b)]));
      case "set": return new Set(v.v.map(dec));
      case "re": return new RegExp(v.s, v.f);
      case "o": { const o = {}; for (const k in v.v) o[k] = dec(v.v[k]); return o; }
    }
    const o = {}; for (const k in v) o[k] = dec(v[k]); return o;
  };
  return dec;
}

// ── IndexedDB ──
function openIf(name) {   // تفتحها إذا موجودة بس — ما تسوي قاعدة فارغة
  return new Promise((ok) => {
    let r; try { r = indexedDB.open(name); } catch { return ok(null); }
    r.onupgradeneeded = (e) => { if (e.oldVersion === 0) try { r.transaction.abort(); } catch {} };
    r.onsuccess = () => ok(r.result); r.onerror = (e) => { e.preventDefault && e.preventDefault(); ok(null); }; r.onblocked = () => {};
  });
}
async function dbNames() {
  let n = []; try { if (indexedDB.databases) n = (await indexedDB.databases()).map((d) => d.name); } catch {}
  for (const k of KNOWN_DB) if (!n.includes(k)) n.push(k);
  return [...new Set(n)].filter(okDb);
}
async function dumpDb(name, enc) {
  const db = await openIf(name); if (!db) return null;
  try {
    const stores = [];
    for (const n of Array.from(db.objectStoreNames)) stores.push(await new Promise((ok, no) => {
      const tx = db.transaction(n, "readonly"), st = tx.objectStore(n), rows = [];
      const s = { n, kp: st.keyPath, ai: st.autoIncrement, ix: Array.from(st.indexNames).map((x) => { const i = st.index(x); return { n: x, kp: i.keyPath, u: i.unique, m: i.multiEntry }; }), rows };
      st.openCursor().onsuccess = (e) => { const c = e.target.result; if (!c) return; rows.push([enc(c.primaryKey), enc(c.value)]); c.continue(); };
      tx.oncomplete = () => ok(s); tx.onerror = tx.onabort = () => no(tx.error);
    }));
    return { name, ver: db.version, stores };
  } finally { db.close(); }
}
async function loadDb(d, dec) {
  let db = await openIf(d.name);
  if (!db) db = await new Promise((ok, no) => {   // ماكو بالجديد: نسويها بنفس النسخة والشكل (والمنصة تكمل ترقيتها إذا نسختها أحدث)
    const r = indexedDB.open(d.name, d.ver);
    r.onupgradeneeded = () => { const x = r.result; for (const s of d.stores) { if (x.objectStoreNames.contains(s.n)) continue; const o = { autoIncrement: !!s.ai }; if (s.kp != null) o.keyPath = s.kp; const st = x.createObjectStore(s.n, o); for (const i of s.ix || []) st.createIndex(i.n, i.kp, { unique: !!i.u, multiEntry: !!i.m }); } };
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  let put = 0, have = 0, skip = 0;
  try {
    for (const s of d.stores) {   // موجودة بالجديد = نضيف اللي ناقص بس (add)، وما نرقّي نسختها (حتى المنصة ما تتعطل)
      if (!db.objectStoreNames.contains(s.n)) { skip += s.rows.length; continue; }
      await new Promise((ok, no) => {
        const tx = db.transaction(s.n, "readwrite"), st = tx.objectStore(s.n);
        for (const [k, v] of s.rows) {
          let r; try { r = st.keyPath != null ? st.add(dec(v)) : st.add(dec(v), dec(k)); } catch { skip++; continue; }
          r.onsuccess = () => put++;
          r.onerror = (e) => { e.preventDefault(); e.stopPropagation(); if (r.error && r.error.name === "ConstraintError") have++; else skip++; };   // موجود هناك = «چان موجود»، غيره = «ما ينفع»
        }
        tx.oncomplete = () => ok(); tx.onabort = () => no(tx.error);
      });
    }
  } finally { db.close(); }
  return { put, have, skip };
}

// ── التحميلات (Cache Storage) ──
async function cacheNames() { try { return self.caches ? (await caches.keys()).filter(okCache) : []; } catch { return []; } }
const execy = (u, t) => EXEC.test(t || "") || EXEC_URL.test(u);
async function dumpCache(name, P) {
  const c = await caches.open(name), items = [];
  for (const rq of await c.keys()) {
    const rs = await c.match(rq); if (!rs || rs.type === "opaque" || rs.status < 200 || rs.status > 299) continue;
    const t = rs.headers.get("content-type") || ""; if (execy(rq.url, t)) continue;
    const h = {}; for (const k of ["content-type", "last-modified", "etag", "date"]) { const x = rs.headers.get(k); if (x) h[k] = x; }
    items.push({ u: rq.url, s: rs.status, h, i: P(await rs.blob()) });
  }
  return items.length ? { n: name, items } : null;
}
async function loadCache(ch, part, from) {
  if (!okCache(ch.n)) return { put: 0, have: 0, skip: ch.items.length };
  const c = await caches.open(ch.n); let put = 0, have = 0, skip = 0;
  for (const it of ch.items) {
    let u = String(it.u || ""); const h = it.h || {};
    if (!/^https?:\/\//.test(u) || execy(u, h["content-type"])) { skip++; continue; }   // ملف ينفّذ ما يدخل أبداً (حتى من ملف نسخة)
    if (u.startsWith(from + "/")) u = location.origin + u.slice(from.length);           // من القديم نفسه ← نفس المسار بالجديد
    try { if (await c.match(u)) { have++; continue; } await c.put(u, new Response(part(it.i, h["content-type"] || ""), { status: it.s >= 200 && it.s < 300 ? it.s : 200, headers: h })); put++; }
    catch { skip++; }
  }
  return { put, have, skip };
}

// ── الحزمة: «WCC1» + طول الرأس + الرأس JSON + الأجزاء الثنائية وراه (بلا base64 — الملازم تبقى ملفات) ──
export async function pack() {
  const parts = [], P = (b) => (parts.push(b), parts.length - 1), enc = mkEnc(P);
  const ls = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && okLs(k)) ls[k] = localStorage.getItem(k); }
  const idb = []; for (const n of await dbNames()) { const d = await dumpDb(n, enc).catch(() => null); if (d) idb.push(d); }
  const ch = []; for (const n of await cacheNames()) { const c = await dumpCache(n, P).catch(() => null); if (c) ch.push(c); }
  const head = { v: 1, at: Date.now(), from: location.origin, ls, idb, ch, sz: parts.map((b) => b.size) };
  const hb = new TextEncoder().encode(JSON.stringify(head)), n = new Uint8Array(4);
  new DataView(n.buffer).setUint32(0, hb.length);
  const blob = new Blob([MAGIC, n, hb, ...parts], { type: "application/octet-stream" });
  return { blob, st: { ls: Object.keys(ls).length, rows: idb.reduce((a, d) => a + d.stores.reduce((b, s) => b + s.rows.length, 0), 0), files: ch.reduce((a, c) => a + c.items.length, 0), size: blob.size } };
}
export async function unpack(blob) {
  if (!(blob instanceof Blob) || blob.size < 8) throw new Error("bad");
  const pre = new Uint8Array(await blob.slice(0, 8).arrayBuffer());
  if (String.fromCharCode(...pre.slice(0, 4)) !== MAGIC) throw new Error("هذا مو ملف نسخة المنصة");
  const len = new DataView(pre.buffer).getUint32(4), head = JSON.parse(new TextDecoder().decode(await blob.slice(8, 8 + len).arrayBuffer()));
  if (!head || head.v !== 1 || !Array.isArray(head.sz)) throw new Error("نسخة ما نعرفها");
  const offs = []; let o = 8 + len; for (const s of head.sz) { offs.push(o); o += s; }
  if (o !== blob.size) throw new Error("ملف النسخة ناقص");
  return { head, part: (i, t = "") => blob.slice(offs[i], offs[i] + head.sz[i], t) };
}
export async function apply({ head, part }) {
  const dec = await mkDec(head, part), from = String(head.from || ""), c = { ls: 0, rows: 0, files: 0, have: 0, skip: 0 };
  for (const [k, v] of Object.entries(head.ls || {})) {
    if (!okLs(k) || typeof v !== "string") { c.skip++; continue; }
    if (localStorage.getItem(k) !== null) { c.have++; continue; }
    try { localStorage.setItem(k, v); c.ls++; } catch { c.skip++; }
  }
  for (const d of head.idb || []) { if (!okDb(d.name)) continue; const r = await loadDb(d, dec); c.rows += r.put; c.have += r.have; c.skip += r.skip; }
  if (self.caches) for (const ch of head.ch || []) { const r = await loadCache(ch, part, from); c.files += r.put; c.have += r.have; c.skip += r.skip; }
  try { localStorage.setItem("mucom50.movedIn", JSON.stringify({ from, at: Date.now(), c })); } catch {}
  return c;
}
const mark = (to, c) => { try { localStorage.setItem("mucom50.moved", JSON.stringify({ to, at: Date.now(), c })); } catch {} };
export const moved = () => { try { return JSON.parse(localStorage.getItem("mucom50.moved") || "null"); } catch { return null; } };

// ── الحچي بين الصفحتين ──
const rnd = () => { const a = new Uint8Array(16); crypto.getRandomValues(a); return btoa(String.fromCharCode(...a)).replace(/[+/=]/g, (x) => (x === "+" ? "-" : x === "/" ? "_" : "")); };
const err = (code, m) => Object.assign(new Error(m || code), { code });
// القديم ← الجديد (المبادر بالقديم). لازم من دوسة (النافذة تنفتح قبل أي انتظار)
export function send(to, { onStep } = {}) {
  to = target(to);
  return new Promise((ok, no) => {
    const n = rnd(), w = window.open(`${to}/move/#mv=${n}&r=in`, "_blank");
    if (!w) return no(err("popup"));
    const packing = pack();
    let t = setTimeout(() => end(err("no-reply")), 20000);
    const end = (e, c) => { clearTimeout(t); removeEventListener("message", on); e ? no(e) : ok(c); };
    const on = async (e) => {
      if (e.origin !== to || e.source !== w || !e.data || e.data.n !== n) return;
      if (e.data.t === "mv-hi") {
        clearTimeout(t); onStep && onStep("pack");
        let p; try { p = await packing; } catch (x) { return end(err("pack", x.message)); }
        onStep && onStep("send", p.st); w.postMessage({ t: "mv-data", n, blob: p.blob }, to);
        t = setTimeout(() => end(err("no-ack")), 120000);
      } else if (e.data.t === "mv-ok") { mark(to, e.data.c); try { w.close(); } catch {} end(null, e.data.c); }
      else if (e.data.t === "mv-err") end(err("far", e.data.m));
    };
    addEventListener("message", on);
  });
}
// الجديد ← القديم (المبادر بالجديد): يفتح صفحة القديم وهي ترسل
export function pull({ onStep } = {}) {
  const from = oldBase();
  return new Promise((ok, no) => {
    const n = rnd(), w = window.open(`${from}/move/#mv=${n}&r=out`, "_blank");
    if (!w) return no(err("popup"));
    let t = setTimeout(() => end(err("no-reply")), 20000);
    const end = (e, c) => { clearTimeout(t); removeEventListener("message", on); e ? no(e) : ok(c); };
    const on = async (e) => {
      if (e.origin !== from || e.source !== w || !e.data || e.data.n !== n) return;
      if (e.data.t === "mv-hi") { clearTimeout(t); onStep && onStep("pack"); w.postMessage({ t: "mv-go", n }, from); t = setTimeout(() => end(err("no-data")), 120000); }
      else if (e.data.t === "mv-data") {
        clearTimeout(t); onStep && onStep("save");
        try { const c = await apply(await unpack(e.data.blob)); w.postMessage({ t: "mv-ok", n, c }, from); end(null, c); }
        catch (x) { w.postMessage({ t: "mv-err", n, m: String(x.message || x) }, from); end(err("apply", x.message)); }
      } else if (e.data.t === "mv-err") end(err("far", e.data.m));
    };
    addEventListener("message", on);
  });
}
// الصفحة المقابلة (/move/): تجاوب المبادر — بالجديد تستلم (r=in) وبالقديم ترسل (r=out). كلش بس ويا عناوين المنصة
export function answer(ui) {
  const h = location.hash, m = /[#&]mv=([\w-]{16,})/.exec(h), r = /[#&]r=(in|out)/.exec(h), op = window.opener;
  if (!m || !r || !op) return false;
  const n = m[1], role = r[1];
  try { history.replaceState(null, "", location.pathname); } catch {}
  if (role === "in" && onNew()) {
    ui("wait", "⏳ دا نستلم بياناتك من النسخة القديمة…");
    addEventListener("message", async (e) => {
      if (!isOldO(e.origin) || e.source !== op || !e.data || e.data.n !== n || e.data.t !== "mv-data") return;
      try { const c = await apply(await unpack(e.data.blob)); op.postMessage({ t: "mv-ok", n, c }, e.origin); ui("in", c); }
      catch (x) { op.postMessage({ t: "mv-err", n, m: String(x.message || x) }, e.origin); ui("err", x.message || String(x)); }
    });
  } else if (role === "out" && onOld()) {
    ui("wait", "⏳ دا نجهّز بياناتك…");
    addEventListener("message", async (e) => {
      if (!isNewO(e.origin) || e.source !== op || !e.data || e.data.n !== n) return;
      if (e.data.t === "mv-go") {
        try { const p = await pack(); op.postMessage({ t: "mv-data", n, blob: p.blob }, e.origin); ui("wait", `📤 انرسلت (${fmt(p.st.size)}) — دا تنحفظ بالجديد…`); }
        catch (x) { op.postMessage({ t: "mv-err", n, m: String(x.message || x) }, e.origin); ui("err", x.message || String(x)); }
      } else if (e.data.t === "mv-ok") { mark(e.origin, e.data.c); ui("out", e.data.c); setTimeout(() => { try { window.close(); } catch {} }, 1800); }
    });
  } else return false;
  op.postMessage({ t: "mv-hi", n }, "*");   // بيه الرمز بس — البيانات تروح بعدين لعنوان متأكدين منه
  return true;
}

// ── ملف النسخة (البديل: تطبيق الآيفون، أو إذا النافذة ما انفتحت) ──
export async function makeFile() {
  const p = await pack(), d = new Date().toISOString().slice(0, 10);
  return { file: new File([p.blob], `whitecoatclub-${d}.wcc`, { type: "application/octet-stream" }), st: p.st };
}
export async function saveFile(file) {   // من دوسة ثانية (المشاركة تحتاج دوسة قريبة)
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "نسخة المنصة" }); return "share"; } }
  catch (e) { if (e && e.name === "AbortError") return "cancel"; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 6e4); return "download";
}
export const loadFile = async (file) => apply(await unpack(file));

// ── الواجهة ──
const esc = (s) => String(s).replace(/[&<>"']/g, (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[x]));
// النتيجة: اللي انضاف · اللي چان موجود هناك من قبل (ما ينكتب فوقه) · اللي ما ينفع ينتقل. نتيجة قبل 18/12 بلا `have` (`skip` چان الاثنين سوا)
export const said = (c) => {
  c = c || {}; const n = (c.rows || 0) + (c.ls || 0) + (c.files || 0), h = c.have || 0, s = c.skip || 0;
  const bad = s ? ` · ${s} ${c.have === undefined ? "چان موجود أو ما ينفع ينتقل" : "ما ينفع ينتقل"}` : "";
  if (!n && h) return `ماكو شي جديد — بياناتك كلها (${h}) موجودة هناك من قبل${bad}`;
  return `${c.rows || 0} سجل (دفتري والدفاتر) · ${c.ls || 0} من تقدّمك وإعداداتك · ${c.files || 0} ملف محمّل${h ? ` · ${h} چانت موجودة من قبل` : ""}${bad}`;
};
const why = (e) => ({ popup: "النافذة ما انفتحت — جرّب ملف النسخة", "no-reply": "الصفحة الجديدة ما ردّت — إذا المنصة عندك تطبيق بالشاشة الرئيسية، استعمل ملف النسخة", "no-ack": "النقل طوّل — جرّب مرة ثانية أو ملف النسخة", "no-data": "النسخة القديمة ما ردّت" }[e && e.code] || "ما زبط: " + ((e && e.message) || e));
function fileUI(box, st) {   // زر «جهّز» ثم «احفظ» (المشاركة لازم من دوسة قريبة)
  const b = box.querySelector("[data-mv=file]"); if (!b) return;
  b.onclick = async () => {
    b.disabled = true; st.textContent = "⏳ دا نجهّز الملف…";
    try {
      const { file, st: s } = await makeFile();
      st.textContent = `✓ جاهز (${fmt(s.size)}) — دوس «احفظ الملف» وخليه بالملفات`;
      b.disabled = false; b.textContent = "💾 احفظ الملف"; b.onclick = () => saveFile(file).then((how) => { if (how !== "cancel") st.textContent = "✓ انحفظ — افتح المنصة الجديدة ← «رجّع بياناتي» ← «من ملف نسخة»"; });
    } catch (e) { b.disabled = false; st.textContent = why(e); }
  };
}
function fileIn(box, st, after) {
  const b = box.querySelector("[data-mv=load]"); if (!b) return;
  const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".wcc,application/octet-stream"; inp.hidden = true; box.appendChild(inp);
  b.onclick = () => inp.click();
  inp.onchange = async () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    st.textContent = "⏳ دا نرجّع النسخة…";
    try { const c = await loadFile(f); st.textContent = "✓ رجعت: " + said(c); after && after(c); } catch (e) { st.textContent = why(e); }
    inp.value = "";
  };
}
// بالقديم بعد التفعيل: شاشة النقل (حسن يفعّلها بعد 23/1: config/public.move = {on: true, to})
export function bridge(m) {
  const to = target(m && m.to), mv = moved();
  if (mv && mv.to === to) { location.replace(to + location.pathname + location.search + location.hash); return; }
  if (document.querySelector(".mv-bridge")) return;
  const host = to.replace(/^https?:\/\//, ""), el = document.createElement("div");
  el.className = "mv-bridge"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
  el.innerHTML = `<div class="mv-box">
    <img src="icons/logo-160.webp" width="64" height="64" alt="">
    <h2>المنصة صار عنوانها الرسمي</h2>
    <p class="mv-dom" dir="ltr">${esc(host)}</p>
    <p>نفس المنصة ونفس حسابك. دوسة وحدة تنقل «دفتري» وتقدّمك وتحميلاتك من هالتلفون للعنوان الجديد — كلها تبقى بتلفونك، وما تنرسل لأي مكان.</p>
    ${iosApp() ? `<ol class="mv-steps"><li>دوس «جهّز ملف النسخة» وبعدها «احفظ الملف» (بالملفات).</li><li>افتح <b dir="ltr">${esc(host)}</b> بسفاري، وضيفه للشاشة الرئيسية.</li><li>افتحه ← «رجّع بياناتي» ← «من ملف نسخة».</li></ol>` : `<button class="btn primary block" data-mv="go">🚚 انقل وافتح المنصة الجديدة</button>`}
    <button class="btn block${iosApp() ? " primary" : ""}" data-mv="file"${iosApp() ? "" : " hidden"}>📦 جهّز ملف النسخة</button>
    <p class="mv-st small" aria-live="polite"></p>
    <p class="muted small">بالعنوان الجديد: فعّل الإشعارات مرة ثانية، وإذا المنصة عندك بالشاشة الرئيسية ضيف الجديدة واحذف القديمة.</p></div>`;
  document.body.appendChild(el);
  const st = el.querySelector(".mv-st"), go = el.querySelector("[data-mv=go]"), fb = el.querySelector("[data-mv=file]");
  fileUI(el, st);
  if (go) go.onclick = () => {
    go.disabled = true; st.textContent = "⏳ دا نفتح المنصة الجديدة…";
    send(to, { onStep: (s, p) => { st.textContent = s === "send" ? `📤 دا ننقل (${fmt(p.size)})…` : "⏳ دا نجهّز بياناتك…"; } })
      .then((c) => { st.textContent = "✓ انتقلت: " + said(c); setTimeout(() => location.replace(to + "/"), 1200); })
      .catch((e) => { go.disabled = false; st.textContent = why(e); fb.hidden = false; });
  };
}
// بالجديد: كارت صغير بالرئيسية لحد ما ينقل أو يگول «ما أحتاج»
export function card() {
  if (!onNew() || moved() || localStorage.getItem("mucom50.movedIn") || localStorage.getItem("mucom50.mvNo")) return;
  const feed = document.querySelector("#view .feed"); if (!feed || feed.querySelector(".mv-card")) return;
  const el = document.createElement("div"); el.className = "card mv-card";
  el.innerHTML = `<b>🚚 جاي من <span dir="ltr">mucom50.github.io</span>؟</b>
    <p class="small muted">رجّع «دفتري» وتقدّمك وتحميلاتك من النسخة القديمة لهالتلفون.</p>
    <div class="mv-row"><button class="btn primary" data-mv="pull">رجّع بياناتي</button><button class="btn" data-mv="load">من ملف نسخة</button><button class="btn ghost" data-mv="no">ما أحتاج</button></div>
    <p class="mv-st small" aria-live="polite"></p>`;
  feed.prepend(el);
  const st = el.querySelector(".mv-st"), done = () => setTimeout(() => location.reload(), 1500);
  fileIn(el, st, done);
  el.querySelector("[data-mv=no]").onclick = () => { try { localStorage.setItem("mucom50.mvNo", "1"); } catch {} el.remove(); };
  el.querySelector("[data-mv=pull]").onclick = () => {
    st.textContent = "⏳ دا نفتح النسخة القديمة…";
    pull({ onStep: (s) => { st.textContent = s === "save" ? "💾 دا تنحفظ هنا…" : "⏳ دا تتجهّز بالقديمة…"; } })
      .then((c) => { st.textContent = "✓ رجعت: " + said(c); done(); }).catch((e) => { st.textContent = why(e); });
  };
}
// 🧪 قسم «🚚 النقل» بالإدارة (حسن وأحمد بس): تجربة النقل للنسخة التجريبية بدون ما يحس أحد
export function secMove(el) {
  const old = onOld(), mv = moved(), mi = (() => { try { return JSON.parse(localStorage.getItem("mucom50.movedIn") || "null"); } catch { return null; } })();
  el.innerHTML = `<div class="card-pad">
    <p>العنوان الجديد <b dir="ltr">mucom50.whitecoatclub.org</b>. النقل الفعلي بعد 23/1 (الخطة: <span dir="ltr">.github/MOVE.md</span>). التجربة على <b dir="ltr">test.whitecoatclub.org</b> تنسخ بس، ما تمسح شي${TEST_OPEN ? "" : " — <b>مقفولة هسة</b> (طلبك 19/12)، وتنفتح وقت التجهيز للنقل"}.</p>
    ${old ? `<button class="btn primary block mt" data-mv="test"${TEST_OPEN ? "" : " disabled"}>🧪 جرّب النقل للنسخة التجريبية</button>
    <button class="btn block mt" data-mv="file">📦 جهّز ملف النسخة</button>` : `<button class="btn primary block mt" data-mv="pull">⬇️ اسحب من النسخة الحالية (mucom50.github.io)</button>
    <button class="btn block mt" data-mv="load">📁 رجّع من ملف نسخة</button>`}
    <p class="mv-st small mt" aria-live="polite">${old && mv ? "آخر تجربة: " + said(mv.c || { rows: 0, ls: 0, files: 0 }) : !old && mi ? "آخر استلام: " + said(mi.c || { rows: 0, ls: 0, files: 0 }) : ""}</p>
    <p class="muted small mt">ينتقل: دفتري والدفاتر، التقدّم والإعدادات، والتحميلات. ما ينتقل: جلسة الدخول (تدخل بـ Google بالجديد) والإشعارات (تتفعّل من جديد) وملفات المنصة نفسها.</p></div>`;
  const st = el.querySelector(".mv-st");
  fileUI(el, st); fileIn(el, st);
  const t = el.querySelector("[data-mv=test]");
  if (t) t.onclick = () => { t.disabled = true; st.textContent = "⏳ دا نفتح النسخة التجريبية…"; send(TEST, { onStep: (s, p) => { st.textContent = s === "send" ? `📤 دا ننقل (${fmt(p.size)})…` : "⏳ دا نجهّز…"; } }).then((c) => { t.disabled = false; st.textContent = "✓ تجربة النقل: " + said(c); }).catch((e) => { t.disabled = false; st.textContent = why(e); }); };
  const pl = el.querySelector("[data-mv=pull]");
  if (pl) pl.onclick = () => { st.textContent = "⏳ دا نفتح النسخة الحالية…"; pull().then((c) => { st.textContent = "✓ رجعت: " + said(c); }).catch((e) => { st.textContent = why(e); }); };
}
// المنصة تناديه بالرئيسية: بالقديم = شاشة النقل بس بعد التفعيل · بالجديد = كارت «رجّع بياناتي»
export function hook(m) { if (onOld()) { if (m && m.on) bridge(m); } else card(); }
