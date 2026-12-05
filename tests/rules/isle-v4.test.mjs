// 🧪 جزيرة الكنز v4: التلفون ما يكدر يكتب تقدّمه، ويرسل أجوبة التحدي مرة وحدة وخلال 15 دقيقة — على محاكي Firestore الرسمي
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc, getDoc, updateDoc, serverTimestamp, Timestamp } from "firebase/firestore";
import { readFileSync } from "node:fs";

const DAY = "2026-12-06", NODAY = "2026-12-07";
const env = await initializeTestEnvironment({ projectId: "demo-isle-v4",
  firestore: { rules: readFileSync(new URL("./isle-v4.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 8080 } });
await env.clearFirestore();
const admin = async (fn) => env.withSecurityRulesDisabled(async (c) => fn(c.firestore()));
await admin(async (db) => {
  await setDoc(doc(db, "config/public"), { requireApproval: true });
  await setDoc(doc(db, "users/a3"), { role: "student", status: "approved", mainGroup: "A", subgroup: "A3" });
  await setDoc(doc(db, "users/b2"), { role: "student", status: "approved", mainGroup: "B", subgroup: "B2" });
  await setDoc(doc(db, "users/pend"), { role: "student", status: "pending", mainGroup: "A", subgroup: "A1" });
  await setDoc(doc(db, "users/boss"), { role: "admin", status: "approved", mainGroup: "A", subgroup: "A3" });
  await setDoc(doc(db, "isle/board"), { players: {} });
  await setDoc(doc(db, `isleQ/${DAY}`), { qs: [] });
  await setDoc(doc(db, `isleK/${DAY}`), { ans: [1, 2] });
  await setDoc(doc(db, "isleP/a3"), { stage: 3 });
  await setDoc(doc(db, "isleP/b2"), { stage: 9 });
});
const db = (u) => (u ? env.authenticatedContext(u, { email: `${u}@example.com` }) : env.unauthenticatedContext()).firestore();
const a3 = db("a3"), b2 = db("b2"), pend = db("pend"), anon = db(null), boss = db("boss");
const S = (u, d = DAY) => `isleS/${u}_${d}`;
const backdate = (u, mins) => admin((x) => setDoc(doc(x, S(u)), { uid: u, day: DAY, start: Timestamp.fromMillis(Date.now() - mins * 60e3) }));
const CASES = [
  ["طالب مقبول يقرا الترتيب", () => getDoc(doc(a3, "isle/board")), true],
  ["🚩 طالب ما مقبول يقرا الترتيب", () => getDoc(doc(pend, "isle/board")), false],
  ["🚩 بدون حساب يقرا الترتيب", () => getDoc(doc(anon, "isle/board")), false],
  ["طالب يقرا أسئلة اليوم (بدون أجوبة)", () => getDoc(doc(a3, `isleQ/${DAY}`)), true],
  ["🚩 طالب يقرا مفتاح الأجوبة", () => getDoc(doc(a3, `isleK/${DAY}`)), false],
  ["🚩 حتى الأدمن ما يقرا مفتاح الأجوبة من التطبيق", () => getDoc(doc(boss, `isleK/${DAY}`)), false],
  ["طالب يقرا تقدّمه", () => getDoc(doc(a3, "isleP/a3")), true],
  ["🚩 طالب يقرا تقدّم غيره", () => getDoc(doc(a3, "isleP/b2")), false],
  ["🚩 طالب يكتب مرحلته بنفسه", () => setDoc(doc(a3, "isleP/a3"), { stage: 500 }), false],
  ["🚩 طالب يكتب بالترتيب", () => setDoc(doc(a3, "isle/board"), { players: { x: 1 } }), false],
  ["🚩 طالب يكتب أسئلة اليوم", () => setDoc(doc(a3, `isleQ/${NODAY}`), { qs: [] }), false],
  ["طالب يختار لقب", () => setDoc(doc(a3, "isleU/a3"), { nm: "قرصان الباثو", at: serverTimestamp() }), true],
  ["🚩 يبدّل لقبه فوراً (أقل من دقيقة)", () => setDoc(doc(a3, "isleU/a3"), { nm: "لقب ثاني", at: serverTimestamp() }), false],
  ["🚩 لقب أطول من 24 حرف", () => setDoc(doc(b2, "isleU/b2"), { nm: "ا".repeat(25), at: serverTimestamp() }), false],
  ["🚩 لقب بحقل زايد", () => setDoc(doc(b2, "isleU/b2"), { nm: "بحار", at: serverTimestamp(), stage: 500 }), false],
  ["🚩 يكتب لقب طالب ثاني", () => setDoc(doc(a3, "isleU/b2"), { nm: "بحار", at: serverTimestamp() }), false],
  ["🚩 طالب ما مقبول يختار لقب", () => setDoc(doc(pend, "isleU/pend"), { nm: "بحار", at: serverTimestamp() }), false],
  ["يفتح تحدي اليوم", () => setDoc(doc(a3, S("a3")), { uid: "a3", day: DAY, start: serverTimestamp() }), true],
  ["يقرا محاولته", () => getDoc(doc(a3, S("a3"))), true],
  ["🚩 يقرا محاولة غيره", () => getDoc(doc(b2, S("a3"))), false],
  ["🚩 يعيد يفتح التحدي (يصفّر الوقت)", () => setDoc(doc(a3, S("a3")), { uid: "a3", day: DAY, start: serverTimestamp() }), false],
  ["🚩 طالب ثاني يرسل أجوبة بمحاولتي", () => updateDoc(doc(b2, S("a3")), { ans: [0, 1], sub: serverTimestamp() }), false],
  ["🚩 أكثر من 20 جواب", () => updateDoc(doc(a3, S("a3")), { ans: Array(21).fill(0), sub: serverTimestamp() }), false],
  ["🚩 يغيّر وقت البداية ويا الأجوبة", () => updateDoc(doc(a3, S("a3")), { ans: [0], sub: serverTimestamp(), start: serverTimestamp() }), false],
  ["يرسل أجوبته خلال الوقت", () => updateDoc(doc(a3, S("a3")), { ans: [2, 0, 3], sub: serverTimestamp() }), true],
  ["🚩 يرسل مرة ثانية", () => updateDoc(doc(a3, S("a3")), { ans: [1, 1, 1], sub: serverTimestamp() }), false],
  ["🚩 يفتح تحدي يوم ما موجود", () => setDoc(doc(b2, S("b2", NODAY)), { uid: "b2", day: NODAY, start: serverTimestamp() }), false],
  ["🚩 يفتح التحدي بوقت بداية قديم (يغش بالوقت)", () => setDoc(doc(b2, S("b2")), { uid: "b2", day: DAY, start: Timestamp.fromMillis(Date.now() - 3600e3) }), false],
  ["🚩 يفتح التحدي ويا أجوبة جاهزة", () => setDoc(doc(b2, S("b2")), { uid: "b2", day: DAY, start: serverTimestamp(), ans: [1] }), false],
  ["🚩 يفتح التحدي باسم طالب ثاني", () => setDoc(doc(b2, S("a3", "2026-12-08")), { uid: "a3", day: "2026-12-08", start: serverTimestamp() }), false],
  ["🚩 يرسل الأجوبة بعد 16 دقيقة", async () => { await backdate("b2", 16); return updateDoc(doc(b2, S("b2")), { ans: [1], sub: serverTimestamp() }); }, false],
  ["بعد 10 دقايق بعده ضمن الوقت", async () => { await backdate("b2", 10); return updateDoc(doc(b2, S("b2")), { ans: [1], sub: serverTimestamp() }); }, true],
  ["الكادر يطلب تصفير لقب", () => setDoc(doc(boss, "isleMod/p123"), { at: serverTimestamp() }), true],
  ["🚩 طالب يطلب تصفير لقب غيره", () => setDoc(doc(a3, "isleMod/p999"), { at: serverTimestamp() }), false],
];
let pass = 0, fail = 0;
for (const [name, fn, want] of CASES) {
  let ok; try { await fn(); ok = true; } catch (e) { ok = false; }
  const good = ok === want; good ? pass++ : fail++;
  console.log(`${good ? "✅" : "❌"} ${name} → ${ok ? "انقبل" : "انرفض"}${good ? "" : " (المتوقع: " + (want ? "يُقبل" : "يُرفض") + ")"}`);
}
console.log(`\nالنتيجة: ${pass} نجح، ${fail} فشل`);
await env.cleanup();
if (fail) process.exit(1);
