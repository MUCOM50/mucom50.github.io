// 🧪 قواعد v6.8 = v6.7 + 🎅 Secret Santa (santa/main): التسجيل والعدّاد، السرية، الكشف بوقته، الرسائل المجهولة، «اشتريت الهدية»، والجدار
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp, Timestamp, increment, collection, query, limit } from "firebase/firestore";
import { readFileSync } from "node:fs";

const env = await initializeTestEnvironment({ projectId: "demo-v68",
  firestore: { rules: readFileSync(new URL("./v68.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 8080 } });
await env.clearFirestore();
const admin = async (fn) => env.withSecurityRulesDisabled(async (c) => fn(c.firestore()));
const U = (o) => ({ stage: 3, mainGroup: "A", subgroup: "A3", uniId: "", k3: "", email: "", role: "student", status: "approved", code: "", leaderOf: "", officialName: "", match: "", ...o });
const H = 3600e3, T0 = Date.now(), EV = "santa/main";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const setEv = (o) => admin((x) => setDoc(doc(x, EV), { on: true, title: "Secret Santa", budget: "5–7 آلاف", drawAt: Timestamp.fromMillis(T0 + H), revealAt: Timestamp.fromMillis(T0 + 2 * H), by: "boss", at: Timestamp.now(), ...o }));
await admin(async (x) => {
  await setDoc(doc(x, "config/public"), { requireApproval: true, emg: {} });
  await setDoc(doc(x, "users/s1"), U({ name: "زينب علي حسين" }));
  await setDoc(doc(x, "users/s2"), U({ name: "علي كريم جاسم" }));
  await setDoc(doc(x, "users/s3"), U({ name: "مريم حسن", officialName: "مريم حسن عباس محمد" }));
  await setDoc(doc(x, "users/s4"), U({ name: "متأخر عن التسجيل" }));
  await setDoc(doc(x, "users/b1"), U({ name: "حسين علي ناصر", mainGroup: "B", subgroup: "B2" }));
  await setDoc(doc(x, "users/pend"), U({ name: "طالب ينتظر الموافقة", status: "pending" }));
  await setDoc(doc(x, "users/rej"), U({ name: "طالب مرفوض نهائياً", status: "rejected" }));
  await setDoc(doc(x, "users/boss"), U({ name: "الممثل", role: "admin", code: "V1" }));
  for (const g of ["A3", "B2"]) await setDoc(doc(x, `${EV}/k/${g}`), { n: 0, got: 0 });
});
await setEv({});
const db = (u) => env.authenticatedContext(u, { email: `${u}@example.com`, email_verified: true }).firestore();
const P = (u) => `${EV}/p/${u}`, K = (g) => `${EV}/k/${g}`;
const join = (u, n, { g = "A3", pg, inc = 1, counter = true } = {}) => {
  const f = db(u), b = writeBatch(f);
  b.set(doc(f, P(u)), { n, g: pg || g, like: "قهوة وكتب", dislike: "", hint: "أحب اللون الأزرق", at: serverTimestamp() });
  if (counter) b.update(doc(f, K(g)), { n: increment(inc) });
  return b.commit();
};
const leave = (u, g, counter = true) => { const f = db(u), b = writeBatch(f); b.delete(doc(f, P(u))); if (counter) b.update(doc(f, K(g)), { n: increment(-1) }); return b.commit(); };
// المحادثة: نحفظ الرسائل المقبولة حتى نبني القائمة الصحيحة
const M = [];
const send = async (u, f, t, { keep = true, rewrite = false } = {}) => {
  const m = { f, t, at: Date.now() };
  const list = rewrite ? [{ ...M[0], t: "رسالة متعدّلة" }, ...M.slice(1), m] : [...M, m];
  await updateDoc(doc(db(u), `${EV}/c/P1`), { m: list, la: serverTimestamp() });
  if (keep) M.push(m);
};
const draw = () => admin(async (x) => {
  await setDoc(doc(x, `${EV}/a/s1`), { to: "s2", n: "علي كريم جاسم", g: "A3", mg: "A3", pair: "P1", got: false });
  await setDoc(doc(x, `${EV}/r/s2`), { pair: "P1" });
  await setDoc(doc(x, `${EV}/x/s2`), { from: "s1", n: "زينب علي حسين" });
  await setDoc(doc(x, `${EV}/c/P1`), { m: [], la: Timestamp.fromMillis(Date.now() - H) });
  await setDoc(doc(x, EV), { on: true, title: "Secret Santa", budget: "5–7 آلاف", drawAt: Timestamp.fromMillis(Date.now() - 60e3), revealAt: Timestamp.fromMillis(Date.now() + H), by: "boss", at: Timestamp.now(), drawn: true });
});
const reveal = () => admin((x) => updateDoc(doc(x, EV), { revealAt: Timestamp.fromMillis(Date.now() - 1000) }));

const CASES = [
  ["🎅 تسجيل (المشارك + عدّاد مجموعته بنفس الدفعة)", () => join("s1", "زينب علي حسين"), true],
  ["🚩 تسجيل بدون العدّاد", () => join("s2", "علي كريم جاسم", { counter: false }), false],
  ["🚩 تسجيل بمجموعة مو مجموعته", () => join("s2", "علي كريم جاسم", { g: "B2" }), false],
  ["🚩 تسجيل باسم مو اسمه", () => join("s2", "اسم مزوّر"), false],
  ["🎅 تسجيل بالاسم الرسمي", () => join("s3", "مريم حسن عباس محمد"), true],
  ["🎅 تسجيل ثالث", () => join("s2", "علي كريم جاسم"), true],
  ["🚩 العدّاد يزيد 2 بتسجيل واحد", () => join("b1", "حسين علي ناصر", { g: "B2", inc: 2 }), false],
  ["🎅 تسجيل بمجموعة B2", () => join("b1", "حسين علي ناصر", { g: "B2" }), true],
  ["🚩 طالب ينتظر الموافقة", () => join("pend", "طالب ينتظر الموافقة"), false],
  ["🚩 حساب مرفوض", () => join("rej", "طالب مرفوض نهائياً"), false],
  ["🚩 يلعب بالعدّاد بدون تسجيل", () => updateDoc(doc(db("s4"), K("A3")), { n: increment(1) }), false],
  ["📝 يعدّل قائمة أمنياته", () => updateDoc(doc(db("s1"), P("s1")), { like: "عطور وقهوة", at: serverTimestamp() }), true],
  ["🚩 يغيّر مجموعته بعد التسجيل", () => updateDoc(doc(db("s1"), P("s1")), { g: "B2", at: serverTimestamp() }), false],
  ["🚩 قائمة كل المشاركين", () => getDocs(collection(db("s1"), `${EV}/p`)), false],
  ["👀 يقرا أمنيات مشارك بالمعرّف", () => getDoc(doc(db("s1"), P("s2"))), true],
  ["🚪 انسحاب (حذف + العدّاد ينقص)", () => leave("b1", "B2"), true],
  ["🚩 انسحاب بدون العدّاد", () => leave("s3", "A3", false), false],
  ["🚩 طالب يكتب حدث السانتا", () => setDoc(doc(db("s1"), EV), { on: true, title: "x", budget: "x", drawAt: Timestamp.fromMillis(T0), revealAt: Timestamp.fromMillis(T0 + H), by: "s1", at: serverTimestamp() }), false],
  ["🛠️ الممثل يعدّل وقت الكشف", () => updateDoc(doc(db("boss"), EV), { revealAt: Timestamp.fromMillis(T0 + 3 * H), by: "boss", at: serverTimestamp() }), true],
  ["🚩 الممثل يأشّر «انسحب» بنفسه", () => updateDoc(doc(db("boss"), EV), { drawn: true, by: "boss", at: serverTimestamp() }), false],
  ["🛠️ الممثل يجهّز عدّاد مجموعة", () => setDoc(doc(db("boss"), K("B4")), { n: 0, got: 0 }), true],
  ["🚩 طالب يجهّز عدّاد", () => setDoc(doc(db("s1"), K("B5")), { n: 0, got: 0 }), false],
  ["— السحب (السيرفر) —", () => draw(), true],
  ["🚩 تسجيل بعد السحب", () => join("s4", "متأخر عن التسجيل"), false],
  ["🚩 انسحاب بعد السحب", () => leave("s2", "A3"), false],
  ["🎁 السانتا يشوف الشخص اللي طلعله", () => getDoc(doc(db("s1"), `${EV}/a/s1`)), true],
  ["🚩 واحد يشوف سحبة غيره", () => getDoc(doc(db("s2"), `${EV}/a/s1`)), false],
  ["🚩 قائمة السحبات", () => getDocs(collection(db("s1"), `${EV}/a`)), false],
  ["🚩 الشخص يعرف سانتا مالته قبل الكشف", () => getDoc(doc(db("s2"), `${EV}/x/s2`)), false],
  ["🔗 الشخص يشوف رقم محادثته", () => getDoc(doc(db("s2"), `${EV}/r/s2`)), true],
  ["💬 السانتا يرسل رسالة مجهولة", () => send("s1", "s", "شنو لونك المفضل؟"), true],
  ["🚩 رسالتين ورا بعض بأقل من ثانيتين", () => send("s1", "s", "وشنو تحب تاكل؟", { keep: false }), false],
  ["⏳", () => sleep(2300), true],
  ["🚩 السانتا يكتب باسم الشخص", () => send("s1", "r", "أنا الشخص", { keep: false }), false],
  ["💬 الشخص يجاوب (بدون ما يعرف منو)", () => send("s2", "r", "الأزرق 💙"), true],
  ["⏳", () => sleep(2300), true],
  ["🚩 تعديل رسالة قديمة", () => send("s1", "s", "تمام", { keep: false, rewrite: true }), false],
  ["🚩 رسالة أطول من 300 حرف", () => send("s1", "s", "ا".repeat(301), { keep: false }), false],
  ["🚩 شخص ثالث يقرا المحادثة", () => getDoc(doc(db("s3"), `${EV}/c/P1`)), false],
  ["🚩 شخص ثالث يكتب بالمحادثة", () => send("s3", "s", "هلو", { keep: false }), false],
  ["🎁 «اشتريت الهدية» (السحبة + العدّاد)", () => { const f = db("s1"), b = writeBatch(f); b.update(doc(f, `${EV}/a/s1`), { got: true }); b.update(doc(f, K("A3")), { got: increment(1) }); return b.commit(); }, true],
  ["🚩 العدّاد بدون سحبة", () => updateDoc(doc(db("s2"), K("A3")), { got: increment(1) }), false],
  ["🚩 السحبة بدون العدّاد", () => updateDoc(doc(db("s1"), `${EV}/a/s1`), { got: false }), false],
  ["🚩 يغيّر الشخص اللي طلعله", () => updateDoc(doc(db("s1"), `${EV}/a/s1`), { to: "s3" }), false],
  ["🚩 الجدار قبل الكشف", () => setDoc(doc(db("s1"), `${EV}/w/s1`), { n: "زينب علي حسين", g: "A3", t: "شكراً", at: serverTimestamp() }), false],
  ["— وقت الكشف —", () => reveal(), true],
  ["🎉 الكشف: الشخص يعرف سانتا مالته", () => getDoc(doc(db("s2"), `${EV}/x/s2`)), true],
  ["🚩 الكشف لواحد ثاني", () => getDoc(doc(db("s3"), `${EV}/x/s2`)), false],
  ["📸 بوست شكر بالجدار", () => setDoc(doc(db("s1"), `${EV}/w/s1`), { n: "زينب علي حسين", g: "A3", t: "شكراً سانتا 💌", img: "w_s1_1", at: serverTimestamp() }), true],
  ["🚩 بوست باسم غيره", () => setDoc(doc(db("s2"), `${EV}/w/s2`), { n: "اسم ثاني", g: "A3", t: "شكراً", at: serverTimestamp() }), false],
  ["🚩 بوست من غير مشارك", () => setDoc(doc(db("s4"), `${EV}/w/s4`), { n: "متأخر عن التسجيل", g: "A3", t: "شكراً", at: serverTimestamp() }), false],
  ["👀 الجدار (20 بوست)", () => getDocs(query(collection(db("s3"), `${EV}/w`), limit(20))), true],
  ["🚩 الجدار كله بدون حد", () => getDocs(collection(db("s3"), `${EV}/w`)), false],
  ["🧹 الكادر يشيل بوست", () => deleteDoc(doc(db("boss"), `${EV}/w/s1`)), true],
];

let pass = 0, fail = 0;
for (const [name, fn, want] of CASES) {
  let got = true; try { await fn(); } catch (e) { got = false; if (want) console.log("   ↳", String(e.message || e).split("\n")[0].slice(0, 160)); }
  const ok = got === want; ok ? pass++ : fail++;
  console.log(`${ok ? "✅" : "❌"} ${name} — ${got ? "انقبل" : "انرفض"}`);
}
console.log(`\nv6.8: ${pass}/${CASES.length}`);
await env.cleanup();
if (fail) process.exit(1);
