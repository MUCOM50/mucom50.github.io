// 🧪 قواعد Realtime Database للعبتين: 🧱 لوحة الدفعة 3D (pix/main) + 🎆 ألعاب رأس السنة (fw/{y}) — نفس البلوك اللي ينضاف للمنشور (.github/rtdb/fun.rules.json)
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { readFileSync } from "node:fs";

// البلوك نفسه حرفياً + «presence» تقريبي (القواعد المنشورة بيها presence — هذا البلوك ينضاف جنبه بس)
const BLOCK = JSON.parse(readFileSync(new URL("../../.github/rtdb/fun.rules.json", import.meta.url), "utf8"));
const RULES = JSON.stringify({ rules: { ...BLOCK, presence: { $uid: { ".read": "auth != null", $dev: { ".write": "auth != null && auth.uid === $uid" } } } } });
const env = await initializeTestEnvironment({ projectId: "demo-fun", database: { rules: RULES, host: "127.0.0.1", port: 9000 } });
await env.clearDatabase();
const admin = (fn) => env.withSecurityRulesDisabled(async (c) => fn(c.database()));
const db = (u) => (u ? env.authenticatedContext(u, { email: `${u}@example.com` }) : env.unauthenticatedContext()).database();
const TS = { ".sv": "timestamp" }, INC = (n) => ({ ".sv": { increment: n } });
const H = 3600e3, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const bday = () => Math.floor((Date.now() + 108e5) / 864e5);
let seq = 0; const rid = () => "t" + Date.now().toString(36) + (seq++).toString(36).padStart(3, "0");
await admin(async (x) => {
  await x.ref("staff/boss").set(true);
  for (const u of ["s1", "s2"]) await x.ref(`mem/${u}`).set(true);
  await x.ref("pix/main/cfg").set({ on: true, lim: 3, cd: 1, until: Date.now() + H, H: 4, by: "boss", at: Date.now() });
  await x.ref("fw/2027/cfg").set({ on: true, start: Date.now() - 60e3, end: Date.now() + H, by: "boss", at: Date.now() });
});
// حركة باللوحة: العمود + منو + وثيقة الطالب + سطر السجل + العدّادات — كلها بكتابة وحدة
const move = (u, k, v, { n = 1, d, pre, first = false, log = true, mine = true, lid, uk, extra } = {}) => {
  const id = rid(), up = { [`c/${k}`]: v, [`w/${k}`]: u, "pub/m": INC(1) };
  if (first) up["pub/p"] = INC(1);
  if (mine) up[`u/${u}`] = { d: d ?? bday(), n, t: TS, k: uk || k, lid: lid || id, ...(pre != null ? { pre } : {}) };
  if (log) up[`l/${id}`] = { k, ...(v ? { v } : {}), at: TS };
  return db(u).ref("pix/main").update({ ...up, ...(extra || {}) });
};
const resetMe = (u, o = {}) => admin((x) => x.ref(`pix/main/u/${u}`).update({ t: Date.now() - H, ...o }));
const val = async (p) => { let v; await admin(async (x) => { v = (await x.ref(p).get()).val(); }); return v; }; // withSecurityRulesDisabled ما يرجّع قيمة
const fwPut = (u, t, add, { p = false } = {}) => db(u).ref("fw/2027").update({ [`u/${u}`]: { t, at: TS }, "s/n": INC(add), ...(p ? { "s/p": INC(1) } : {}) });
let got = null;

const CASES = [
  ["🧱 أول مكعب (العمود + السجل + منو + العدّادات)", () => move("s1", "5_5", "5", { first: true }), true],
  ["   ↳ العمود 5_5 = «5» والمشاركين 1", async () => { const c = await val("pix/main/c/5_5"), p = await val("pix/main/pub/p"); if (c !== "5" || p !== 1) throw new Error(`${c} ${p}`); }, true],
  ["🚩 مكعب ثاني قبل الفاصل (1 ثانية)", () => move("s1", "5_5", "53", { n: 2 }), false],
  ["— ننتظر الفاصل —", () => sleep(1150), true],
  ["🚩 مكعبين بحركة وحدة", () => move("s1", "5_5", "533", { n: 2 }), false],
  ["🚩 بدون سطر السجل", () => move("s1", "5_5", "53", { n: 2, log: false }), false],
  ["🚩 بدون وثيقته (الحد اليومي)", () => move("s1", "5_5", "53", { n: 2, mine: false }), false],
  ["🚩 وثيقته لعمود ثاني", () => move("s1", "5_5", "53", { n: 2, uk: "6_6" }), false],
  ["🚩 معرّف السجل مو نفسه", () => move("s1", "5_5", "53", { n: 2, lid: "zzzzzzzzzz" }), false],
  ["🚩 العدّاد ما يزيد", () => move("s1", "5_5", "53", { n: 1 }), false],
  ["🚩 يوم غير اليوم", () => move("s1", "5_5", "53", { n: 1, d: bday() - 1 }), false],
  ["🚩 لون مو موجود (g)", () => move("s1", "5_5", "5g", { n: 2 }), false],
  ["🚩 عمود برّه اللوحة (40_1)", () => move("s1", "40_1", "5", { n: 2 }), false],
  ["🧱 مكعب فوقه", () => move("s1", "5_5", "53", { n: 2 }), true],
  ["— ننتظر الفاصل —", () => sleep(1150), true],
  ["🚩 يغيّر لون مكعب تحت (مو الفوق)", () => move("s1", "5_5", "63", { n: 3, pre: "_6" }), false],
  ["🚩 لون الفوق بس pre غلط", () => move("s1", "5_5", "59", { n: 3, pre: "_7" }), false],
  ["🎨 يلوّن الفوق", () => move("s1", "5_5", "59", { n: 3, pre: "_5" }), true],
  ["— ننتظر الفاصل —", () => sleep(1150), true],
  ["🚩 حركة رابعة (الحد 3 باليوم)", () => move("s1", "6_6", "1", { n: 4 }), false],
  ["— يوم جديد —", () => resetMe("s1", { d: bday() - 1 }), true],
  ["➖ يشيل الفوق", () => move("s1", "5_5", "5", { n: 1, pre: "_5" }), true],
  ["   ↳ العمود رجع «5»", async () => { const c = await val("pix/main/c/5_5"); if (c !== "5") throw new Error(c); }, true],
  ["— ننتظر الفاصل —", () => sleep(1150), true],
  ["➖ يشيل آخر مكعب (العمود يفرغ)", () => move("s1", "5_5", null, { n: 2, pre: "_" }), true],
  ["   ↳ العمود صار فارغ", async () => { const c = await val("pix/main/c/5_5"); if (c !== null) throw new Error(c); }, true],
  ["— نبني لحد الطابق 4 —", () => admin((x) => x.ref("pix/main/c/7_7").set("1234")), true],
  ["🚩 فوق الحد (طابق 5)", () => resetMe("s1", { d: bday() - 1 }).then(() => move("s1", "7_7", "12345", { n: 1 })), false],
  ["➖ طالب ثاني يشيل الفوق من شغل غيره", () => move("s2", "7_7", "123", { first: true, pre: "_123" }), true],
  ["🚩 يشيل اثنين سوية", () => resetMe("s2", { d: bday() - 1 }).then(() => move("s2", "7_7", "1", { n: 1, pre: "_1" })), false],
  ["🚩 مو من الدفعة (ما بالقائمة)", () => move("s3", "1_1", "5", { first: true }), false],
  ["🚩 بدون حساب", () => move(null, "1_1", "5"), false],
  ["🚩 يزوّر «منو» باسم غيره", () => resetMe("s1", { d: bday() - 1 }).then(() => move("s1", "2_2", "5", { n: 1, extra: { "w/2_2": "s2" } })), false],
  ["👀 الطالب يشوف اللوحة", () => db("s1").ref("pix/main/c").get(), true],
  ["👀 التحديث الحي (السجل من وقت)", async () => { const s = await db("s2").ref("pix/main/l").orderByChild("at").startAt(Date.now() - 60e3).get(); got = s.numChildren(); }, true],
  ["   ↳ السجل بيه الحركات", () => { if (!(got >= 5)) throw new Error(String(got)); }, true],
  ["🚩 برّه الدفعة يشوف اللوحة", () => db("s3").ref("pix/main/c").get(), false],
  ["🚩 الطالب يشوف «منو» لوّن", () => db("s1").ref("pix/main/w/7_7").get(), false],
  ["👮 الكادر يشوف «منو»", async () => { const s = await db("boss").ref("pix/main/w/7_7").get(); if (s.val() !== "s2") throw new Error(s.val()); }, true],
  ["🚩 الطالب يشوف وثيقة غيره", () => db("s1").ref("pix/main/u/s2").get(), false],
  ["👀 الطالب يشوف وثيقته", () => db("s1").ref("pix/main/u/s1").get(), true],
  ["🚩 طالب يغيّر الإعدادات", () => db("s1").ref("pix/main/cfg/lim").set(500), false],
  ["🚩 طالب يكتب تحدي اليوم", () => db("s1").ref("pix/main/pub/ch").set("x"), false],
  ["🚩 طالب يلعب بعدّاد الحركات", () => db("s1").ref("pix/main/pub/m").set(9999), false],
  ["🛠️ الكادر: تحدي اليوم", () => db("boss").ref("pix/main/pub").update({ ch: "ابنوا شجرة 🎄", chAt: Date.now() }), true],
  ["🧽 الكادر يمسح عمود (+ سطر بالسجل)", () => db("boss").ref("pix/main").update({ "c/7_7": null, [`l/${rid()}`]: { k: "7_7", at: TS } }), true],
  ["🛠️ الكادر يقفل اللوحة", () => db("boss").ref("pix/main/cfg/until").set(Date.now() - 1000), true],
  ["🚩 حركة بعد القفل", () => resetMe("s2", { d: bday() - 1 }).then(() => move("s2", "3_3", "5", { n: 1 })), false],
  ["🧽 الكادر يصلّح بعد القفل", () => db("boss").ref("pix/main/c/3_3").set("5"), true],
  ["🚩 الكادر يكتب لون غلط", () => db("boss").ref("pix/main/c/3_3").set("zz"), false],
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
