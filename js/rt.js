// 🔌 Realtime Database بـ REST (بدون اتصال مباشر — الخطة المجانية تتحمل 100 اتصال بس، واحنا أكثر):
//  اللعبتين (🧱 لوحة الدفعة 3D + 🎆 ألعاب رأس السنة) تشتغل هنا بالكامل، فما تصرف ولا قراءة من حصة Firestore.
//  القراءة والكتابة طلبات صغيرة بالـ fetch، والصلاحيات بقواعد RTDB (.github/rtdb/fun.rules.json).
import { S } from "./state.js";

export const SV = { ts: { ".sv": "timestamp" }, inc: (n) => ({ ".sv": { increment: n } }) };
const base = () => String((S.pub && S.pub.rtdbUrl) || "https://mucom50-default-rtdb.firebaseio.com").replace(/\/+$/, "");
let tok = "", tokAt = 0;
async function token(force) { if (force || !tok || Date.now() - tokAt > 40 * 6e4) { tok = await S.api.idToken(); tokAt = Date.now(); } return tok; }
const err = (status, body) => { const e = new Error(`rtdb ${status}`); e.status = status; e.code = status === 401 || status === 403 ? "permission-denied" : status === 0 ? "network" : "rtdb"; e.body = String(body || "").slice(0, 200); return e; };
// 🛡️ كل طلب له مهلة (السيرفر إذا انضغط ما يعلّق اللعبة)، و print=silent للكتابات اللي ما نحتاج ردها (أقل نت)
async function call(method, path, body, q) {
  if (S.api && S.api.demo) return demo(method, path, body, q);
  for (let i = 0; i < 2; i++) {
    const qs = new URLSearchParams({ ...(q || {}), auth: await token(i > 0) });
    const ac = typeof AbortController === "function" ? new AbortController() : null, to = ac ? setTimeout(() => ac.abort(), method === "GET" ? 12e3 : 15e3) : 0;
    let r;
    try { r = await fetch(`${base()}/${path}.json?${qs}`, { method, ...(body === undefined ? {} : { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }), ...(ac ? { signal: ac.signal } : {}) }); }
    catch { throw err(0); }
    finally { clearTimeout(to); }
    if (r.status === 204) return null;
    if (r.ok) return r.json();
    const t = await r.text().catch(() => "");
    if (r.status === 401 && i === 0 && /expired|invalid auth|could not parse auth/i.test(t)) continue; // التوكن خلص: نجدده مرة
    throw err(r.status, t);
  }
}
export const rt = {
  get: (p, q) => call("GET", p, undefined, q),
  patch: (p, d, q) => call("PATCH", p, d, q),
  put: (p, d) => call("PUT", p, d),
  del: (p) => call("DELETE", p),
};
export const denied = (e) => !!e && e.code === "permission-denied";

/* ---------- الوضع التجريبي (?demo): نفس الشي بالذاكرة ---------- */
const DT = (globalThis.__rtDemo = globalThis.__rtDemo || { root: null });
function demoRoot() {
  if (DT.root) return DT.root;
  const now = Date.now(), d = new Date(), y = d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear(), Y = y + 1;
  const mid = Date.UTC(Y, 0, 1) - 108e5, c = {};
  // نموذج صغير حتى اللوحة ما تبين فارغة بالتجربة: شجرة + «50» + قلب
  for (let z = 6; z < 15; z++) for (let x = 5; x < 14; x++) { const r = Math.max(Math.abs(x - 9), Math.abs(z - 10)); if (r <= 4) c[`${z}_${x}`] = "b".repeat(Math.max(1, 7 - r * 2)); }
  c["10_9"] = "6bbbbbbb9";
  const F = ["11111 01110", "10000 10001", "11110 10001", "00001 10001", "11110 01110"];
  F.forEach((r, i) => [...r.replace(" ", "0")].forEach((v, j) => { if (v === "1") c[`${24 + i}_${21 + j}`] = "555"; }));
  [[1, 0], [2, 0], [4, 0], [5, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [2, 3], [3, 3], [4, 3], [3, 4]].forEach(([x, z]) => { c[`${8 + z}_${25 + x}`] = "4"; });
  DT.root = {
    pix: { main: { cfg: { on: true, lim: 20, cd: 30, until: Date.UTC(y, 11, 31, 20, 59), H: 10, by: "demo", at: now }, c, pub: { ch: "ابنوا شجرة كريسماس سوية 🎄", chAt: now, m: 64, p: 9 }, l: {}, u: {}, w: {} } },
    fw: { [Y]: { cfg: { on: true, start: mid - 30 * 6e4, end: mid + 30 * 6e4, by: "demo", at: now }, s: { n: 0, p: 0 }, u: {} } },
  };
  return DT.root;
}
const segs = (p) => String(p || "").split("/").filter(Boolean);
function node(p, make) { let o = demoRoot(); for (const k of segs(p)) { if (o[k] == null || typeof o[k] !== "object") { if (!make) return undefined; o[k] = {}; } o = o[k]; } return o; }
function getAt(p) { let o = demoRoot(); for (const k of segs(p)) { if (o == null || typeof o !== "object") return null; o = o[k]; } return o === undefined ? null : o; }
function resolve(v, old) {
  if (v && typeof v === "object") {
    if (v[".sv"] === "timestamp") return Date.now();
    if (v[".sv"] && typeof v[".sv"] === "object" && "increment" in v[".sv"]) return (+old || 0) + v[".sv"].increment;
    const o = {}; for (const k in v) { const r = resolve(v[k], old && old[k]); if (r !== null && r !== undefined) o[k] = r; } return Object.keys(o).length ? o : null;
  }
  return v;
}
function setAt(p, v) {
  const s = segs(p); if (!s.length) { DT.root = v || {}; return; }
  const parent = node(s.slice(0, -1).join("/"), true), k = s[s.length - 1];
  const r = resolve(v, parent[k]); if (r === null || r === undefined) delete parent[k]; else parent[k] = r;
}
const clone = (x) => (x == null ? null : JSON.parse(JSON.stringify(x)));
async function demo(method, path, body, q) {
  await new Promise((r) => setTimeout(r, 40));
  if (method === "GET") {
    let v = clone(getAt(path));
    if (v && q && q.orderBy) {
      const f = JSON.parse(q.orderBy), lo = q.startAt != null ? +q.startAt : -Infinity;
      let e = Object.entries(v).filter(([, x]) => x && x[f] >= lo).sort((a, b) => a[1][f] - b[1][f]);
      if (q.limitToLast) e = e.slice(-+q.limitToLast);
      v = Object.fromEntries(e);
    }
    return v;
  }
  if (method === "PUT") { setAt(path, body); return clone(getAt(path)); }
  if (method === "DELETE") { setAt(path, null); return null; }
  if (method === "PATCH") { const out = {}; for (const k in body) { setAt(`${path}/${k}`, body[k]); out[k] = clone(getAt(`${path}/${k}`)); } return out; }
  return null;
}
