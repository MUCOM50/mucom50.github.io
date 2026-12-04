// قراءة قوائم الدرجات من PDF داخل المتصفح — بدون إرسال أي اسم أو درجة لأي خدمة خارجية
// يطلّع جدول [الاسم، الدرجة، الكروب] يدخل لنفس خطوات الرفع والمطابقة
const PDFJS = new URL("../vendor/pdfjs/pdf.min.mjs", import.meta.url).href;
const WORKER = new URL("../vendor/pdfjs/pdf.worker.min.mjs", import.meta.url).href;

const AR = /[ء-ي]/;
const NUM = /^\d+(?:\.\d+)?$/;
const GRP = /^(?:[AB]\s?[1-6]|[1-6]\s?[AB])(?:\s*\/\s*(?:[AB]\s?[1-6]|[1-6]\s?[AB]))*$/i;
const JUNK = /(المرحلة|العام الدراسي|درجات الكوز|درجات الطلاب|درجات الطالب|مرتبة|مرتبه|ابجديا|أبجدياً|الالوان|الألوان|االلوان|الخانات|العدد:|الدرجة من|غير مذكور)/;
const HEAD = /^(?:ت|التسلسل|الاسم|الاسماء|اسم الطالب|الاسم الثلاثي|الاسم الرباعي|الدرجة|المجموع)$/;

export function cleanCell(s) {
  return String(s || "").normalize("NFKC")
    .replace(/ ?\u064C/g, "ي").replace(/\s*\u064B\s*/g, "ي ").replace(/هللا/g, "الله").replace(/(^|\s)اال/g, "$1الا").replace(/(^|\s)دمحم(?=\s|$)/g, "$1محمد")
    .replace(/[ی]/g, "ي").replace(/[ھہ]/g, "ه").replace(/ک/g, "ك").replace(/ۀ/g, "ة")
    .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/[٫,](?=\d)/g, ".").replace(/[ً-ْـ‌-‏‪-‮]/g, "")
    .replace(/\s+/g, " ").trim();
}
const normGrp = (s) => s.toUpperCase().split("/").map((g) => { g = g.replace(/\s/g, ""); return /^\d/.test(g) ? g[1] + g[0] : g; }).join(" / ");

// صفوف الصفحة: نجمع العناصر حسب الارتفاع
export function pageRows(items) {
  const it = items.map((i) => ({ s: cleanCell(i.str), raw: String(i.str || ""), x: i.transform[4], w: i.width || 0, y: i.transform[5] })).filter((i) => i.s || /[\u064B\u064C]/.test(i.raw));
  if (!it.length) return [];
  const ys = [...new Set(it.map((i) => Math.round(i.y * 2) / 2))].sort((a, b) => b - a);
  const gaps = ys.slice(1).map((y, i) => ys[i] - y).filter((g) => g > 0.8).sort((a, b) => a - b);
  const med = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 10, tol = Math.max(0.8, Math.min(3.2, med * 0.36));
  it.sort((a, b) => b.y - a.y);
  const rows = [];
  for (const i of it) { const r = rows.find((r) => r.c.some((c) => Math.abs(c.y - i.y) <= tol)); if (r) r.c.push(i); else rows.push({ y: i.y, c: [i] }); }
  return rows.map((r) => r.c.sort((a, b) => b.x - a.x));
}

export async function pdfTable(files) {
  const pdfjs = await import(PDFJS);
  pdfjs.GlobalWorkerOptions.workerSrc = WORKER;
  const all = [];
  for (const f of files) {
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await f.arrayBuffer()), cMapUrl: "https://cdn.jsdelivr.net/npm/pdfjs-dist@6.2.108/cmaps/", cMapPacked: true }).promise;
    for (let p = 1; p <= doc.numPages; p++) { const tc = await (await doc.getPage(p)).getTextContent(); all.push(...pageRows(tc.items).map((c) => ({ c, file: f.name }))); }
  }
  return rowsToTable(all);
}

// من الصفوف للجدول: نعرف عمود التسلسل (أرقام متتالية) ونفصله عن الدرجة
export function rowsToTable(all) {
  // كل ملف إله ترتيب أعمدة خاص بيه
  const byF = new Map(); all.forEach((r) => { if (!byF.has(r.file)) byF.set(r.file, []); byF.get(r.file).push(r); });
  const out = [...byF.values()].flatMap(fileRows);
  const files = new Set(out.map((r) => r.file)), withG = out.some((r) => r.grp);
  const head = ["الاسم", "الدرجة", ...(withG ? ["الكروب"] : []), ...(files.size > 1 ? ["الملف"] : [])];
  return [head, ...out.map((r) => [r.name, r.g, ...(withG ? [r.grp] : []), ...(files.size > 1 ? [r.file] : [])])];
}
function fileRows(all) {
  // عمود التسلسل = أرقام صحيحة متتالية بنفس الموقع الأفقي
  const ints = []; all.forEach((r, ri) => r.c.forEach((c) => { if (/^\d{1,3}$/.test(c.s)) ints.push({ ri, x: c.x + c.w / 2, v: +c.s }); }));
  const bins = {}; ints.forEach((n) => { const k = Math.round(n.x / 8); (bins[k] = bins[k] || []).push(n); });
  let seqX = null, best = 0;
  for (const k in bins) { const L = bins[k]; if (L.length < 5) continue; let inc = 0; for (let i = 1; i < L.length; i++) if (L[i].v === L[i - 1].v + 1) inc++; const f = inc / (L.length - 1); if (f > 0.6 && L.length > best) { best = L.length; seqX = +k * 8; } }
  const isSeq = (c) => seqX != null && /^\d{1,3}$/.test(c.s) && Math.abs(c.x + c.w / 2 - seqX) <= 10;

  // موقع عمود الدرجة = وسيط مواقع الأرقام (غير التسلسل)
  const gx = (() => { const xs = []; all.forEach((r) => r.c.forEach((c) => { if (NUM.test(c.s) && !isSeq(c)) xs.push(c.x + c.w / 2); })); xs.sort((a, b) => a - b); return xs.length ? xs[Math.floor(xs.length / 2)] : null; })();
  const atG = (c) => gx != null && Math.abs(c.x + c.w / 2 - gx) <= 22;
  const P = all.map(({ c, file }) => {
    const seq = c.find(isSeq), rest = c.filter((x) => x !== seq);
    const grp = rest.find((x) => GRP.test(x.s));
    const nums = rest.filter((x) => NUM.test(x.s) && x !== grp);
    const ar = rest.filter((x) => AR.test(x.s) && x !== grp);
    const gt = ar.filter((x) => atG(x) && x.s.split(" ").length <= 3), nm = ar.filter((x) => !gt.includes(x)).sort((a, b) => b.x - a.x);
    // نجمع قطع الاسم حسب مكانها: القطع الملتصقة بدون فراغ (مثل «مصطف» + «ى»)
    let name = ""; nm.forEach((x, i) => { const prev = nm[i - 1]; name += !prev ? x.raw : (prev.x - (x.x + x.w) < 1.2 && !/\s$/.test(prev.raw) && !/^\s/.test(x.raw) && /[\u064B\u064C]|^.$/.test(x.raw + prev.raw.slice(-1)) ? "" : " ") + x.raw; });
    name = cleanCell(name);
    let gtext = !nums.length && gt.length ? gt.map((x) => x.s).join(" ") : "";
    if (/^غ$/.test(gtext)) gtext = "غائب";
    return { seq: seq ? +seq.s : null, name, grade: nums.length ? nums.slice().sort((a, b) => Math.abs(a.x + a.w / 2 - (gx ?? 0)) - Math.abs(b.x + b.w / 2 - (gx ?? 0)))[0].s : "", gtext, grp: grp ? normGrp(grp.s) : "", file };
  });
  const hasSeq = seqX != null, out = [];
  for (let i = 0; i < P.length; i++) {
    let r = { ...P[i] };
    if (!r.name && r.seq == null) continue;
    if (HEAD.test(r.name) || /^(اسم|الاسم)/.test(r.name) && !r.grade) continue;
    // تسلسل بدون اسم: الاسم بالسطر الجاي (خلية طويلة)
    if (!r.name && r.seq != null && P[i + 1] && P[i + 1].seq == null && P[i + 1].name) { const n = P[++i]; r = { ...n, seq: r.seq, grade: r.grade || n.grade, grp: r.grp || n.grp }; }
    // اسم انكسر لسطرين: السطر الثاني كلمة أو كلمتين وبيه الدرجة
    const nx = P[i + 1];
    if (r.name && !r.grade && !r.gtext && nx && nx.seq == null && nx.name && nx.name.split(" ").length <= 2 && (nx.grade || nx.gtext)) { r.name += " " + nx.name; r.grade = nx.grade; r.gtext = nx.gtext; r.grp = r.grp || nx.grp; i++; }
    if (!r.name || !AR.test(r.name) || JUNK.test(r.name + " " + r.gtext) || /(^|\s)(الاسم|الاسماء|اسم الطالب)$/.test(r.name)) continue;
    if (r.name.split(" ").length < 2 && !r.grade) continue;
    const g = r.grade || r.gtext || (hasSeq && r.seq != null ? "لا توجد درجة" : "");
    if (!g) continue; // سطر نصي (عنوان أو ملاحظة)
    out.push({ name: r.name, g, grp: r.grp, file: r.file });
  }
  return out;
}
