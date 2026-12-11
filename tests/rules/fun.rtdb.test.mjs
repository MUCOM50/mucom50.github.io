// 🧪 قواعد Realtime Database: 🎆 ألعاب رأس السنة (fw/{y}) + قوائم staff/mem — نفس البلوك المنشور (.github/rtdb/fun.rules.json)
// 🧱 لوحة الدفعة (pix) و🟢 عدّاد المتصلين (presence) انشالوا (حسن 2026-12-11): لازم يكونون مسكّرين
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { readFileSync } from "node:fs";

// البلوك نفسه حرفياً، والجذر مسكّر (مثل المنشور)
const BLOCK = JSON.parse(readFileSync(new URL("../../.github/rtdb/fun.rules.json", import.meta.url), "utf8"));
const RULES = JSON.stringify({ rules: { ".read": false, ".write": false, ...BLOCK } });
const env = await initializeTestEnvironment({ projectId: "demo-fun", database: { rules: RULES, host: "127.0.0.1", port: 9000 } });
await env.clearDatabase();
const admin = (fn) => env.withSecurityRulesDisabled(async (c) => fn(c.database()));
const db = (u) => (u ? env.authenticatedContext(u, { email: `${u}@example.com` }) : env.unauthenticatedContext()).database();
const TS = { ".sv": "timestamp" }, INC = (n) => ({ ".sv": { increment: n } });
const H = 3600e3, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await admin(async (x) => {
  await x.ref("staff/boss").set(true);
  for (const u of ["s1", "s2"]) await x.ref(`mem/${u}`).set(true);
  await x.ref("fw/2027/cfg").set({ on: true, start: Date.now() - 60e3, end: Date.now() + H, by: "boss", at: Date.now() });
});
const val = async (p) => { let v; await admin(async (x) => { v = (await x.ref(p).get()).val(); }); return v; }; // withSecurityRulesDisabled ما يرجّع قيمة
const fwPut = (u, t, add, { p = false } = {}) => db(u).ref("fw/2027").update({ [`u/${u}`]: { t, at: TS }, "s/n": INC(add), ...(p ? { "s/p": INC(1) } : {}) });
let got = null;

const CASES = [
  // 🧱 + 🟢 انشالوا: محد يكتب أو يقرا بيهم (ولا الكادر)
  ["🚩 الكادر يكتب باللوحة القديمة", () => db("boss").ref("pix/main/c/5_5").set("5"), false],
  ["🚩 طالب يكتب باللوحة القديمة", () => db("s1").ref("pix/main/c/5_5").set("5"), false],
  ["🚩 طالب يقرا اللوحة القديمة", () => db("s1").ref("pix/main/c").get(), false],
  ["🚩 عدّاد المتصلين (كتابة)", () => db("s1").ref("presence/s1/abcdefgh").set(TS), false],
  ["🚩 عدّاد المتصلين (قراءة)", () => db("s1").ref("presence").get(), false],
  // 🎆
  ["🎆 أول صواريخه (10) + المجموع + المشاركين", () => fwPut("s1", 10, 10, { p: true }), true],
  ["🚩 تحديث قبل 12 ثانية", () => fwPut("s1", 20, 10), false],
  ["🚩 101 صاروخ بمرة", () => fwPut("s2", 101, 101, { p: true }), false],
  ["🎆 100 صاروخ", () => fwPut("s2", 100, 100, { p: true }), true],
  ["🚩 يكتب صواريخ غيره", () => db("s2").ref("fw/2027").update({ "u/s1": { t: 50, at: TS }, "s/n": INC(40) }), false],
  ["— فاتت 12 ثانية —", () => admin((x) => x.ref("fw/2027/u/s1/at").set(Date.now() - 13e3)), true],
  ["🚩 المجموع ما يطابق", () => fwPut("s1", 30, 5), false],
  ["🚩 بدون المجموع", () => db("s1").ref("fw/2027").update({ "u/s1": { t: 30, at: TS } }), false],
  ["🚩 العدد ينزل", () => fwPut("s1", 5, -5), false],
  ["🚩 يحسب نفسه مشارك مرتين", () => fwPut("s1", 30, 20, { p: true }), false],
  ["🎆 تحديث (30)", () => fwPut("s1", 30, 20), true],
  ["👀 مجموع الدفعة (قراءة صغيرة)", async () => { got = (await db("s2").ref("fw/2027/s").get()).val(); }, true],
  ["   ↳ 130 صاروخ من 2", () => { if (!got || got.n !== 130 || got.p !== 2) throw new Error(JSON.stringify(got)); }, true],
  ["🚩 برّه الدفعة يشوف المجموع", () => db("s3").ref("fw/2027/s").get(), false],
  ["🚩 طالب يغيّر وقت الألعاب", () => db("s1").ref("fw/2027/cfg/end").set(Date.now() + 9 * H), false],
  ["🛠️ الكادر يغيّر وقت الألعاب", () => db("boss").ref("fw/2027/cfg").update({ end: Date.now() - 1000, by: "boss", at: Date.now() }), true],
  ["🚩 إطلاق بعد ما خلص الوقت", () => admin((x) => x.ref("fw/2027/u/s2/at").set(Date.now() - 13e3)).then(() => fwPut("s2", 110, 10)), false],
  ["🚩 مفتاح غريب بالألعاب", () => db("boss").ref("fw/2027/x").set(1), false],
  ["🚩 أحد يكتب قائمة الدفعة", () => db("s1").ref("mem/s3").set(true), false],
];

let pass = 0, fail = 0;
for (const [name, fn, want] of CASES) {
  let ok1 = true; try { await fn(); } catch (e) { ok1 = false; if (want) console.log("   ↳", String(e.message || e).split("\n")[0].slice(0, 160)); }
  const ok = ok1 === want; ok ? pass++ : fail++;
  console.log(`${ok ? "✅" : "❌"} ${name} — ${ok1 ? "انقبل" : "انرفض"}`);
}
console.log(`\nRTDB fun: ${pass}/${CASES.length}`);
await env.cleanup();
if (fail) process.exit(1);
