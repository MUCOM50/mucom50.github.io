// 📚 «مكتبتي» — كل الملازم والدفاتر والملفات اللي بتلفون الطالب: تنفتح بدون نت وبدون حساب، ولا شي يروح لـ Firebase.
//  • ترتيب حسب آخر فتح، وفلاتر (الملازم حسب المادة، الدفاتر، ملفاتي)، وبحث بالعناوين.
//  • دفتر جديد بأي ورقة، فتح PDF من التلفون، شير (ويا الكتابة أو الأصل)، تغيير اسم، حذف.
//  • نسخة احتياطية: ملف وحد بيه كل الكتابة والدفاتر والملفات المستوردة (الملازم تنزل من جديد من Drive) — للتلفون الجديد.
import { esc, toast } from "./ui.js";
import * as DB from "./inkdb.js";
import * as X from "./inkpdf.js";
import { css, overlay, swap, back, openDoc, newNotebook, openFile, cached, shareFile, imgResolver } from "./reader.js";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const KIND = { handout: ["📖", "ملزمة"], notebook: ["✍️", "دفتر"], file: ["📎", "ملف"] };
const TABS = [["all", "الكل"], ["handout", "الملازم"], ["notebook", "الدفاتر"], ["file", "ملفاتي"]];
const MB = (n) => (n >= 1048576 ? (n / 1048576).toFixed(n >= 1048576 * 10 ? 0 : 1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB");
const rtf = new Intl.RelativeTimeFormat("ar-u-nu-latn", { numeric: "auto" });
function ago(ms) {
  if (!ms) return ""; const s = (ms - Date.now()) / 1000, a = Math.abs(s);
  if (a < 60) return "هسه"; if (a < 3600) return rtf.format(Math.round(s / 60), "minute"); if (a < 86400) return rtf.format(Math.round(s / 3600), "hour");
  if (a < 86400 * 30) return rtf.format(Math.round(s / 86400), "day");
  return new Date(ms).toLocaleDateString("ar-u-nu-latn", { day: "numeric", month: "short" });
}
const norm = (s) => String(s || "").toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");

let L = null;
export const isOpen = () => !!L;
// opts.standalone: صفحة «دفتري» المستقلة (هي الصفحة نفسها، بدون سد) · opts.replace: تاخذ مكان طبقة (الملزمة) بدون خطوة رجوع جديدة
export async function openLibrary(opts = {}) {
  await css();
  if (L) { L.el.hidden = false; return draw(); }
  const el = document.createElement("div"); el.className = "rdl" + (opts.standalone ? " solo" : ""); // مو «lib»: Hx50 يستخدمه el.setAttribute("role", opts.standalone ? "main" : "dialog"); el.setAttribute("aria-label", "مكتبتي");
  el.innerHTML = `<header class="lib-top">
      ${opts.standalone ? `<span class="lib-logo" aria-hidden="true">✍️</span>` : `<button class="rd-i" data-a="x" aria-label="سد"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>`}
      <div class="lib-tt"><b>${opts.standalone ? "دفتري" : "📚 مكتبتي"}</b><small>كلشي هنا بتلفونك — يشتغل بدون نت</small></div>
      <button class="rd-i" data-a="more" aria-label="المزيد"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/><circle cx="5" cy="12" r="1.2"/></svg></button></header>
    <div class="lib-sc">
      <div class="lib-acts"><button class="lib-new" data-a="nb"><b>➕</b><span>دفتر جديد</span></button><label class="lib-new"><b>📎</b><span>افتح ملف PDF</span><input type="file" accept="application/pdf,.pdf" multiple hidden></label></div>
      <div class="lib-bar"><div class="lib-tabs" role="tablist"></div><input class="lib-q" type="search" dir="auto" placeholder="دوّر…" aria-label="دوّر بالعناوين" hidden></div>
      <div class="lib-list" aria-live="polite"></div>
      <p class="lib-foot"></p>
    </div>
    <div class="rd-pop" hidden></div>`;
  document.body.appendChild(el); document.body.classList.add("locked");
  L = { el, opts, tab: "all", q: "", items: [] };
  const me = L;
  me.closeFn = (popped) => close(popped, me);
  if (!opts.standalone) { if (opts.replace) swap(opts.replace, me.closeFn); else overlay(me.closeFn); }
  bind(me);
  addEventListener("ink:closed", (me.onClosed = () => L === me && draw()));
  await draw();
}
function close(popped, me = L) {
  if (!me || me.closing) return; me.closing = true;
  removeEventListener("ink:closed", me.onClosed); if (me.popOff) removeEventListener("pointerdown", me.popOff, true);
  me.el.remove(); if (L === me) L = null;
  if (!document.querySelector(".rdr") && !document.querySelector("#sheet-root.open")) document.body.classList.remove("locked");
}

function bind(me) {
  const el = me.el;
  const x = $("[data-a=x]", el); if (x) x.onclick = () => back(me.closeFn);
  $("[data-a=nb]", el).onclick = (e) => newPop(e.currentTarget);
  $("[data-a=more]", el).onclick = (e) => morePop(e.currentTarget);
  const f = $(".lib-acts input[type=file]", el);
  f.onchange = async () => {
    const files = [...f.files]; f.value = ""; if (!files.length) return;
    if (files.length === 1) return openFile(files[0]);
    let n = 0; for (const file of files) { const b = new Uint8Array(await file.arrayBuffer()); if (!X.isPdf(b)) continue; const key = `f:${file.name}:${file.size}`; await DB.put("pdf", key, { b: new Blob([b], { type: "application/pdf" }), n: b.length, t: file.name.replace(/\.pdf$/i, ""), at: Date.now() }); await DB.touch(key, { kind: "file", title: file.name.replace(/\.pdf$/i, ""), sub: "من تلفوني", local: true, size: b.length }); n++; }
    DB.persist(); toast(n ? `انضافت ${n} ملفات ✓` : "ولا ملف PDF", n ? "" : "err"); draw();
  };
  const q = $(".lib-q", el); let t = 0;
  q.oninput = () => { clearTimeout(t); t = setTimeout(() => { me.q = q.value; list(); }, 150); };
  $(".lib-list", el).addEventListener("click", (e) => {
    const m = e.target.closest("[data-m]"); if (m) { e.stopPropagation(); return cardPop(m.dataset.m, m); }
    const c = e.target.closest("[data-k]"); if (c) openDoc(c.dataset.k);
  });
  $(".lib-list", el).addEventListener("keydown", (e) => { const c = e.target.closest && e.target.closest(".lib-c"); if (c && e.target === c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openDoc(c.dataset.k); } });
  me.key = (e) => { if (e.key === "Escape" && L === me && !document.querySelector(".rdr")) { if (!$(".rd-pop", el).hidden) return closePop(); if (!me.opts.standalone) back(me.closeFn); } };
  addEventListener("keydown", me.key);
}

async function draw() {
  const me = L; if (!me) return;
  const items = await DB.list().catch(() => []);
  if (L !== me) return;
  me.items = items;
  const n = (k) => (k === "all" ? items.length : items.filter((d) => d.kind === k).length);
  if (me.tab !== "all" && !n(me.tab)) me.tab = "all";
  $(".lib-tabs", me.el).innerHTML = items.length ? TABS.filter(([k]) => k === "all" || n(k)).map(([k, t]) => `<button role="tab" class="rd-chip ${me.tab === k ? "on" : ""}" data-tab="${k}" aria-selected="${me.tab === k}">${t} <small>${n(k)}</small></button>`).join("") : "";
  $$(".lib-tabs [data-tab]", me.el).forEach((b) => (b.onclick = () => { me.tab = b.dataset.tab; draw(); }));
  $(".lib-q", me.el).hidden = items.length < 7;
  list();
  DB.usage().then((u) => { if (L !== me) return; $(".lib-foot", me.el).innerHTML = `${u ? `مستخدم ${MB(u)} من تلفونك · ` : ""}<button class="lnk" data-a="bk">💾 نسخة احتياطية</button>`; $(".lib-foot [data-a=bk]", me.el).onclick = (e) => backupPop(e.currentTarget); });
}
function card(d) {
  const [ic, kn] = KIND[d.kind] || KIND.file;
  const meta = [d.kind === "handout" ? (d.subj || kn) : d.kind === "notebook" ? (d.subj || (d.lecId ? "دفتر محاضرة" : kn)) : kn, d.pages ? `${d.pages} ص` : "", d.au ? `🎧 ${d.au}` : "", d.kind !== "notebook" && d.local === false ? "مو نازلة" : "", ago(d.op)].filter(Boolean).join(" · ");
  return `<div class="lib-c" data-k="${esc(d.key)}" role="button" tabindex="0" aria-label="${esc(d.title || kn)}">
    <div class="lib-th ${d.th ? "" : "none"}">${d.th ? `<img src="${esc(d.th)}" alt="" loading="lazy">` : `<span>${ic}</span>`}<i>${ic}</i>${d.ink ? `<em title="عليها كتابة">✎</em>` : ""}<button class="lib-m" data-m="${esc(d.key)}" aria-label="خيارات ${esc(d.title || kn)}">⋯</button></div>
    <b dir="auto">${esc(d.title || kn)}</b><small>${esc(meta)}</small></div>`;
}
function list() {
  const me = L; if (!me) return;
  const box = $(".lib-list", me.el), q = norm(me.q.trim());
  let items = me.items.filter((d) => me.tab === "all" || d.kind === me.tab);
  if (q) items = items.filter((d) => norm(`${d.title} ${d.sub || ""} ${d.subj || ""}`).includes(q));
  if (!me.items.length) {
    box.innerHTML = `<div class="lib-empty"><b>ماكو شي بعد</b><p>افتح أي ملزمة (📖) من صفحة المحاضرة بالمنصة وتنحفظ هنا ويا كتابتك، أو سوّي دفتر جديد، أو افتح PDF من تلفونك.</p>
      ${me.opts.standalone && IOS && navigator.standalone ? `<p class="lib-warn">📱 بالآيفون والآيباد، «دفتري» المثبّت لوحده إله تخزين منفصل عن المنصة — الملازم اللي تفتحها بالمنصة تبقى بيها.</p>` : ""}
      ${me.opts.standalone ? `<a class="btn primary" href="../">افتح منصة MUCOM 50 ↗</a>` : ""}</div>`;
    return;
  }
  if (!items.length) { box.innerHTML = `<p class="lib-none">ماكو نتيجة</p>`; return; }
  if (me.tab === "handout" && !q) { // الملازم: كل مادة لحالها
    const by = new Map(); for (const d of items) { const s = d.subj || "بدون مادة"; if (!by.has(s)) by.set(s, []); by.get(s).push(d); }
    box.innerHTML = [...by].map(([s, ds]) => `<h3 class="lib-h">${esc(s)} <small>${ds.length}</small></h3><div class="lib-grid">${ds.map(card).join("")}</div>`).join("");
  } else box.innerHTML = `<div class="lib-grid">${items.map(card).join("")}</div>`;
}

/* ---------- القوائم ---------- */
function pop(html, bindFn, anchor) {
  const P = $(".rd-pop", L.el); P.innerHTML = html; P.hidden = false;
  const W = L.el.clientWidth, pw = Math.min(330, W - 16);
  if (anchor) { const r = anchor.getBoundingClientRect(), H = L.el.clientHeight; P.style.left = Math.max(8, Math.min(W - pw - 8, r.left + r.width / 2 - pw / 2)) + "px"; P.style.top = Math.max(8, Math.min(r.bottom + 6, H - P.offsetHeight - 12)) + "px"; }
  else { P.style.left = (W - pw) / 2 + "px"; P.style.top = ""; }
  bindFn && bindFn(P);
  const me = L; if (me.popOff) removeEventListener("pointerdown", me.popOff, true);
  setTimeout(() => L === me && addEventListener("pointerdown", (me.popOff = (e) => { if (!P.contains(e.target)) closePop(); }), true), 0);
}
function closePop() { if (!L) return; const P = $(".rd-pop", L.el); P.hidden = true; P.innerHTML = ""; if (L.popOff) removeEventListener("pointerdown", L.popOff, true); L.popOff = null; }
function newPop(anchor) {
  let paper = "lined";
  pop(`<b class="rd-ph">دفتر جديد</b><input class="lib-in" type="text" dir="auto" maxlength="80" placeholder="اسم الدفتر (مثلاً: ملخص الباثو)" aria-label="اسم الدفتر">
    <div class="rd-papers">${Object.entries(X.PAPERS).map(([k, n]) => `<button data-p="${k}" class="${k === paper ? "on" : ""}"><canvas width="66" height="92"></canvas><span>${n}</span></button>`).join("")}</div>
    <button class="btn primary block" data-go>سوّي الدفتر</button>`, (P) => {
    $$("[data-p]", P).forEach((b) => { X.paper(b.firstChild.getContext("2d"), b.dataset.p, 595.28, 841.89, 66 / 595.28); b.onclick = () => { paper = b.dataset.p; $$("[data-p]", P).forEach((y) => y.classList.toggle("on", y === b)); }; });
    const inp = $(".lib-in", P), go = () => { const t = inp.value; closePop(); newNotebook(t, paper); };
    $("[data-go]", P).onclick = go; inp.onkeydown = (e) => { if (e.key === "Enter") go(); };
    setTimeout(() => inp.focus(), 60);
  }, anchor);
}
function morePop(anchor) {
  const solo = L.opts.standalone;
  pop(`<button class="rd-mi" data-x="bk"><b>💾 نسخة احتياطية</b><small>ملف وحد بيه كل كتابتك ودفاترك — للتلفون الجديد</small></button>
    <label class="rd-mi"><b>♻️ رجّع من نسخة احتياطية</b><small>اختار ملف النسخة</small><input type="file" accept=".json,application/json" hidden></label>
    ${solo ? `<a class="rd-mi" href="../"><b>↗ منصة MUCOM 50</b><small>منها تفتح الملازم أول مرة</small></a>` : !IOS ? `<a class="rd-mi" href="/write/"><b>✍️ «دفتري» لوحده</b><small>يفتح أسرع بدون المنصة، وتكدر تثبّته كتطبيق</small></a>` : ""}`, (P) => {
    $("[data-x=bk]", P).onclick = () => { closePop(); backup(); };
    const f = $("input[type=file]", P); f.onchange = () => { const file = f.files[0]; closePop(); if (file) restore(file); };
  }, anchor);
}
function backupPop(anchor) {
  pop(`<p class="rd-ph rd-tip">كلشي هنا بتلفونك بس. إذا راح تبدّل التلفون أو تمسح المتصفح، سوّي نسخة احتياطية واحفظها (Files أو Drive أو أرسلها لنفسك).</p>
    <button class="btn primary block" data-x="bk">💾 سوّي نسخة هسه</button>
    <label class="btn block">♻️ رجّع من نسخة<input type="file" accept=".json,application/json" hidden></label>`, (P) => {
    $("[data-x=bk]", P).onclick = () => { closePop(); backup(); };
    const f = $("input[type=file]", P); f.onchange = () => { const file = f.files[0]; closePop(); if (file) restore(file); };
  }, anchor);
}
async function cardPop(key, anchor) {
  const d = L.items.find((x) => x.key === key); if (!d) return;
  const has = d.kind === "notebook" || (await cached(key).then((b) => !!b).catch(() => false)), free = d.kind === "file" || key.startsWith("nb:f");
  pop(`<b class="rd-ph" dir="auto">${esc(d.title || "")}</b>
    ${has ? `<button class="rd-mi" data-x="ink"><b>📤 ${d.kind === "notebook" ? "شارك الدفتر (PDF)" : "شارك ويا كتابتي"}</b></button>` : ""}
    ${has && d.kind !== "notebook" ? `<button class="rd-mi" data-x="org"><b>📄 شارك الأصل</b></button>` : ""}
    ${!has ? `<p class="rd-ph rd-tip">الملزمة مو نازلة على تلفونك هسه — افتحها مرة وحدة وتنزل.</p>` : ""}
    ${free ? `<button class="rd-mi" data-x="ren"><b>✏️ غيّر الاسم</b></button>` : ""}
    ${d.kind === "handout" && d.local !== false && has ? `<button class="rd-mi sub" data-x="rm"><b>🧹 شيل الملزمة بس</b><small>توفّر مساحة — كتابتك تبقى، والملزمة تنزل من جديد لما تفتحها</small></button>` : ""}
    <button class="rd-mi sub danger" data-x="del"><b>🗑 احذف ${d.kind === "handout" ? "الملزمة وكتابتك" : "نهائياً"}</b><small>ما تكدر ترجعها</small></button>`, (P) => {
    $$("[data-x]", P).forEach((b) => (b.onclick = async () => {
      const k = b.dataset.x;
      if (k === "del" && b.dataset.sure !== "1") { b.dataset.sure = "1"; $("b", b).textContent = "متأكد؟ اضغط مرة ثانية"; return; }
      if (k === "ren") return renamePop(d, anchor);
      closePop();
      if (k === "ink" || k === "org") return exportDoc(d, k === "ink");
      if (k === "rm") { await DB.remove(key, false); toast("انشالت الملزمة — كتابتك محفوظة ✓"); return draw(); }
      if (k === "del") { await DB.remove(key, true); toast("انحذفت ✓"); return draw(); }
    }));
  }, anchor);
}
function renamePop(d, anchor) {
  pop(`<b class="rd-ph">الاسم الجديد</b><input class="lib-in" type="text" dir="auto" maxlength="80" value="${esc(d.title || "")}" aria-label="الاسم"><button class="btn primary block" data-go>حفظ</button>`, (P) => {
    const inp = $(".lib-in", P), go = async () => { const t = inp.value.trim().slice(0, 80); closePop(); if (!t) return; await DB.setMeta(d.key, { title: t }); draw(); };
    $("[data-go]", P).onclick = go; inp.onkeydown = (e) => e.key === "Enter" && go(); setTimeout(() => inp.select(), 60);
  }, anchor);
}

/* ---------- الشير من المكتبة (بدون ما ينفتح الملف) ---------- */
async function exportDoc(d, withInk) {
  toast("⏳ دا أجهّز الملف…");
  try {
    const base = d.kind === "notebook" ? null : await cached(d.key);
    if (d.kind !== "notebook" && !base) return toast("الملزمة مو نازلة — افتحها مرة وحدة", "err");
    let bytes = base;
    if (withInk) {
      const rec = DB.migrate(await DB.get("ink", d.key).catch(() => null), d.kind);
      if (base) { const o = await X.open(base); DB.fixOrder(rec, o.doc.numPages); await o.task.destroy(); }
      else if (!rec.order.length) { const id = "x" + DB.newId(); rec.order.push(id); rec.xp[id] = { t: d.paper || "lined", w: DB.A4[0], h: DB.A4[1] }; }
      bytes = await X.exportPdf(base, rec, (id) => { const x = rec.xp[id] || {}; return [x.w || DB.A4[0], x.h || DB.A4[1]]; }, { img: imgResolver(d.key) });
    }
    const name = String(d.title || "دفتري").replace(/[\\/:*?"<>|#%]+/g, " ").trim().slice(0, 80) + (withInk && d.kind !== "notebook" ? " — كتابتي" : "") + ".pdf";
    await shareFile(new File([bytes], name, { type: "application/pdf" }), (go) => L && pop(`<p class="rd-ph">الملف جاهز ✓</p><button class="btn primary block" data-now>📤 شارك هسه</button>`, (P) => ($("[data-now]", P).onclick = () => { closePop(); go(); })));
  } catch (e) { console.error(e); toast("ما كدرت أجهّز الملف", "err"); }
}

/* ---------- النسخة الاحتياطية ---------- */
const b64 = async (blob) => { const b = new Uint8Array(await blob.arrayBuffer()); let s = ""; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (s) => { const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; };
async function backup() {
  try {
    const docs = await DB.list(), ink = {}, pdf = {}, img = {};
    for (const d of docs) {
      const r = await DB.get("ink", d.key).catch(() => null); if (r) ink[d.key] = r;
      if (d.kind === "file") { const p = await DB.get("pdf", d.key).catch(() => null); if (p && p.b) pdf[d.key] = { t: p.t, d: await b64(p.b) }; } // الملازم ما نحطها — تنزل من Drive
      for (const k of await DB.keysOf("img", d.key).catch(() => [])) { const x = await DB.get("img", k).catch(() => null); if (x && x.b) img[k] = { w: x.w, h: x.h, d: await b64(x.b) }; } // صورك اللي لصقتها
    }
    const n = Object.keys(ink).length;
    if (!docs.length) return toast("ماكو شي تسويله نسخة بعد", "err");
    const day = new Date().toISOString().slice(0, 10), body = JSON.stringify({ app: "mucom50-ink", v: 1, at: Date.now(), docs, ink, pdf, img }); // التسجيلات الصوتية ما تدخل (كبيرة) — تتشارك من المشغّل
    await shareFile(new File([body], `دفتري-${day}.json`, { type: "application/json" }), (go) => L && pop(`<p class="rd-ph">النسخة جاهزة ✓</p><button class="btn primary block" data-now>💾 احفظها هسه</button>`, (P) => ($("[data-now]", P).onclick = () => { closePop(); go(); })));
    toast(`💾 النسخة بيها ${docs.length} ملف و${n} كتابة`);
  } catch (e) { console.error(e); toast("ما كدرت أسوي النسخة", "err"); }
}
async function restore(file) {
  try {
    const o = JSON.parse(await file.text());
    if (!o || o.app !== "mucom50-ink" || !Array.isArray(o.docs)) return toast("هذا مو ملف نسخة «دفتري»", "err");
    let n = 0, kept = 0;
    for (const d of o.docs) {
      if (!d || typeof d.key !== "string" || !/^(d:|nb:|f:)/.test(d.key)) continue;
      const mine = await DB.get("ink", d.key).catch(() => null), theirs = o.ink && o.ink[d.key];
      if (theirs && (!mine || (theirs.at || 0) >= (mine.at || 0))) await DB.put("ink", d.key, theirs); else if (mine && theirs) kept++;
      const cur = await DB.get("docs", d.key).catch(() => null), p = o.pdf && o.pdf[d.key];
      if (p && p.d) { const b = unb64(p.d); if (X.isPdf(b)) await DB.put("pdf", d.key, { b: new Blob([b], { type: "application/pdf" }), n: b.length, t: p.t || d.title, at: Date.now() }); }
      const hasPdf = !!(await DB.get("pdf", d.key).catch(() => null));
      await DB.put("docs", d.key, { ...d, ...(cur || {}), title: (cur && cur.title) || d.title, local: d.kind === "notebook" ? undefined : hasPdf, op: Math.max((cur && cur.op) || 0, d.op || 0) });
      n++;
    }
    for (const [k, x] of Object.entries(o.img || {})) if (/^(d:|nb:|f:).+\|[\w]+$/.test(k) && x && x.d && !(await DB.get("img", k).catch(() => null))) await DB.put("img", k, { b: new Blob([unb64(x.d)], { type: "image/jpeg" }), w: x.w, h: x.h });
    DB.persist(); toast(`♻️ رجعت ${n} ملف${kept ? ` (${kept} عندك أحدث وبقت مثل ما هي)` : ""}`); draw();
  } catch (e) { console.error(e); toast("الملف خربان أو مو نسخة «دفتري»", "err"); }
}
