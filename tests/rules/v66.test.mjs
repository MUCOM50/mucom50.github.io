// 🧪 قواعد v6.6 = v6.5 + 🔒 الدرجة لصاحب الحجز بس + الكود المحجوز ما ينربط بحساب ثاني + diag/subq/tokens لأصحاب الحسابات — مقتطف حرفي (v66.rules)
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc, getDoc, updateDoc, addDoc, collection, serverTimestamp } from "firebase/firestore";
import { readFileSync } from "node:fs";

const env = await initializeTestEnvironment({ projectId: "demo-v66",
  firestore: { rules: readFileSync(new URL("./v66.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 8080 } });
await env.clearFirestore();
const admin = async (fn) => env.withSecurityRulesDisabled(async (c) => fn(c.firestore()));
const U = (o) => ({ stage: 3, mainGroup: "A", subgroup: "A3", uniId: "", k3: "", email: "", role: "student", status: "approved", code: "", leaderOf: "", officialName: "", match: "", ...o });
await admin(async (db) => {
  await setDoc(doc(db, "config/public"), { requireApproval: true });
  // القائمة الرسمية
  await setDoc(doc(db, "roster/A01"), { name: "زينب علي حسين", k3: "زينب علي حسين", subgroup: "A3", role: "student", claimedBy: "real" });
  await setDoc(doc(db, "roster/A02"), { name: "حسين كاظم جواد", k3: "حسين كاظم جواد", subgroup: "A3", role: "student", claimedBy: "" });
  await setDoc(doc(db, "roster/A03"), { name: "مريم سعد عباس", k3: "مريم سعد عباس", subgroup: "A3", role: "student", claimedBy: "ghost" });
  await setDoc(doc(db, "roster/A04"), { name: "علي حسن كريم", k3: "علي حسن كريم", subgroup: "A3", role: "student", claimedBy: "" });
  // الحسابات
  await setDoc(doc(db, "users/real"), U({ name: "زينب علي حسين", code: "A01", officialName: "زينب علي حسين", match: "auto" }));
  await setDoc(doc(db, "users/fake"), U({ name: "زينب علي حسين", code: "A01", officialName: "زينب علي حسين", match: "auto" })); // منتحل انقبل بالغلط
  await setDoc(doc(db, "users/free"), U({ name: "حسين كاظم جواد", code: "A02", officialName: "حسين كاظم جواد", match: "auto" })); // كوده ما محجوز بعد
  await setDoc(doc(db, "users/old"), U({ name: "طالب قديم كوده برّا القائمة", code: "Z99" }));
  await setDoc(doc(db, "users/pend"), U({ name: "طالب ينتظر الموافقة", status: "pending" }));
  await setDoc(doc(db, "users/rej"), U({ name: "طالب مرفوض نهائياً", status: "rejected" }));
  await setDoc(doc(db, "users/boss"), U({ name: "الممثل", role: "admin", code: "V1" }));
  await setDoc(doc(db, "personalInfo/g1"), { kind: "grade", title: "Midterm", active: true });
  for (const c of ["A01", "A02", "Z99"]) await setDoc(doc(db, `personalInfo/g1/rows/${c}`), { mark: 70, values: {} });
});
const db = (u) => env.authenticatedContext(u, { email: `${u}@example.com`, email_verified: true }).firestore();
const G = (u, c) => getDoc(doc(db(u), `personalInfo/g1/rows/${c}`));
const claim = (u, code, name) => updateDoc(doc(db(u), `users/${u}`), { code, officialName: name, k3: name, match: "auto", updatedAt: serverTimestamp() });
const diag = (u) => addDoc(collection(db(u), "diag"), { at: serverTimestamp(), uid: u, kind: "err", msg: "x", src: "js/app.js", tab: "feed", ver: "1", ua: "t" });

const CASES = [
  ["🎓 صاحب الكود (الحاجز) يشوف درجته", () => G("real", "A01"), true],
  ["🚩 منتحل انقبل بنفس الكود ما يشوف درجة غيره", () => G("fake", "A01"), false],
  ["🎓 كود مو محجوز لأحد بعد (مثل قبل)", () => G("free", "A02"), true],
  ["🎓 كود برّا القائمة (حسابات قديمة، مثل قبل)", () => G("old", "Z99"), true],
  ["🚩 طالب يقرا درجة كود غيره", () => G("real", "A02"), false],
  ["🚩 طالب ينتظر الموافقة", () => G("pend", "A02"), false],
  ["الكادر يقرا أي درجة", () => G("boss", "A01"), true],
  ["الطالب اللي ينتظر يربط نفسه بكود فاضي", () => claim("pend", "A04", "علي حسن كريم"), true],
  ["الطالب اللي ينتظر يربط نفسه بكود حاجزه حساب انمسح", async () => { await admin(async (x) => setDoc(doc(x, "users/pend"), U({ name: "طالب ينتظر الموافقة", status: "pending" }))); return claim("pend", "A03", "مريم سعد عباس"); }, true],
  ["🚩 الطالب اللي ينتظر يربط نفسه بكود محجوز لحساب موجود", async () => { await admin(async (x) => setDoc(doc(x, "users/pend"), U({ name: "طالب ينتظر الموافقة", status: "pending" }))); return claim("pend", "A01", "زينب علي حسين"); }, false],
  ["🩺 طالب مقبول يسجّل خطأ", () => diag("real"), true],
  ["🩺 طالب ينتظر يسجّل خطأ", () => diag("pend"), true],
  ["🚩 حساب Google بدون حساب بالمنصة يملي سجل الأخطاء", () => diag("stranger"), false],
  ["🚩 حساب مرفوض يملي سجل الأخطاء", () => diag("rej"), false],
  ["🔔 طالب مقبول يشترك بالإشعارات", () => setDoc(doc(db("real"), "subq/tokREAL"), { uid: "real", at: serverTimestamp(), ua: "t" }), true],
  ["🚩 حساب Google بدون حساب بالمنصة يملي طابور الإشعارات", () => setDoc(doc(db("stranger"), "subq/tokX"), { uid: "stranger", at: serverTimestamp(), ua: "t" }), false],
  ["🚩 طالب ينتظر يملي طابور الإشعارات", () => setDoc(doc(db("pend"), "subq/tokP"), { uid: "pend", at: serverTimestamp(), ua: "t" }), false],
  ["tokens: صاحب الحساب", () => setDoc(doc(db("real"), "users/real/tokens/t1"), { at: serverTimestamp(), ua: "t" }), true],
  ["🚩 tokens: حساب Google بدون حساب بالمنصة", () => setDoc(doc(db("stranger"), "users/stranger/tokens/t1"), { at: serverTimestamp(), ua: "t" }), false],
];
let pass = 0, fail = 0;
for (const [name, fn, want] of CASES) {
  let got = true; try { await fn(); } catch (e) { got = false; if (want) console.log("   ↳", String(e.message || e).split("\n")[0].slice(0, 160)); }
  const ok = got === want; ok ? pass++ : fail++;
  console.log(`${ok ? "✅" : "❌"} ${name} — ${got ? "انقبل" : "انرفض"}`);
}
console.log(`\nv6.6: ${pass}/${CASES.length}`);
await env.cleanup();
if (fail) process.exit(1);
