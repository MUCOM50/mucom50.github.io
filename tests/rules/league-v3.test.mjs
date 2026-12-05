// 🧪 دوري الكروبات v3: سجل لكل طالب + حد حسب الوقت الحقيقي — على محاكي Firestore الرسمي
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc, getDoc, increment, serverTimestamp, writeBatch, Timestamp } from "firebase/firestore";
import { readFileSync } from "node:fs";

const WK = "2026-11-29", G = `league/${WK}`, M = (u) => `league/${WK}/m/${u}`;
const env = await initializeTestEnvironment({ projectId: "demo-league-v3",
  firestore: { rules: readFileSync(new URL("./league-v3.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 8080 } });
await env.clearFirestore();
const admin = async (fn) => env.withSecurityRulesDisabled(async (c) => fn(c.firestore()));
await admin(async (db) => {
  await setDoc(doc(db, "config/public"), { requireApproval: true });
  await setDoc(doc(db, "users/a3"), { role: "student", status: "approved", mainGroup: "A", subgroup: "A3" });
  await setDoc(doc(db, "users/b2"), { role: "student", status: "approved", mainGroup: "B", subgroup: "B2" });
  await setDoc(doc(db, "users/pend"), { role: "student", status: "pending", mainGroup: "A", subgroup: "A1" });
});
const db = (u) => (u ? env.authenticatedContext(u, { email: `${u}@example.com` }) : env.unauthenticatedContext()).firestore();
const a3 = db("a3"), b2 = db("b2"), pend = db("pend"), anon = db(null);
// نفس كتابة التطبيق: الكروب + سجل الطالب بنفس الدفعة
const push = (d, uid, sub, n, gN = n) => { const b = writeBatch(d);
  b.set(doc(d, G), { [sub]: increment(gN), [sub[0]]: increment(gN) }, { merge: true });
  b.set(doc(d, M(uid)), { t: increment(n), at: serverTimestamp() }, { merge: true }); return b.commit(); };
const backdate = (uid, t, mins) => admin((x) => setDoc(doc(x, M(uid)), { t, at: Timestamp.fromMillis(Date.now() - mins * 60e3) }));
const mT = async (uid) => (await admin(async (x) => (await getDoc(doc(x, M(uid)))).data()?.t)) ?? 0;
let tA = 0;
const CASES = [
  ["أول مرة بالأسبوع: طالب A3 يضيف 10 دقايق", () => push(a3, "a3", "A3", 600), true],
  ["🚩 يعيدها فوراً (+10 دقايق بعد ثانية)", () => push(a3, "a3", "A3", 600), false],
  ["بعد ساعتين: يضيف ساعة", async () => { tA = await mT("a3"); await backdate("a3", tA, 120); return push(a3, "a3", "A3", 3600); }, true],
  ["🚩 بعد ساعتين يحاول يضيف 3 ساعات (أكثر من الوقت الحقيقي)", async () => { tA = await mT("a3"); await backdate("a3", tA, 120); return push(a3, "a3", "A3", 10800); }, false],
  ["🚩 أرقام متناقضة: الكروب +20 دقيقة والسجل +10", async () => { tA = await mT("a3"); await backdate("a3", tA, 120); return push(a3, "a3", "A3", 600, 1200); }, false],
  ["🚩 يكتب على الكروب بدون سجله", () => setDoc(doc(a3, G), { A3: increment(60), A: increment(60) }, { merge: true }), false],
  ["🚩 يكتب سجله بدون الكروب", async () => { tA = await mT("a3"); await backdate("a3", tA, 120); return setDoc(doc(a3, M("a3")), { t: increment(60), at: serverTimestamp() }, { merge: true }); }, false],
  ["🚩 A3 يكتب بسجل طالب ثاني", () => { const b = writeBatch(a3); b.set(doc(a3, G), { B2: increment(60), B: increment(60) }, { merge: true }); b.set(doc(a3, M("b2")), { t: increment(60), at: serverTimestamp() }, { merge: true }); return b.commit(); }, false],
  ["🚩 A3 يزيد كروب غيره (B2) ويا سجله", async () => { tA = await mT("a3"); await backdate("a3", tA, 120); const b = writeBatch(a3); b.set(doc(a3, G), { B2: increment(600), B: increment(600) }, { merge: true }); b.set(doc(a3, M("a3")), { t: increment(600), at: serverTimestamp() }, { merge: true }); return b.commit(); }, false],
  ["طالب B2 أول مرة", () => push(b2, "b2", "B2", 1200), true],
  ["🚩 A3 يمسح مجموع الكروبات الثانية", async () => { tA = await mT("a3"); await backdate("a3", tA, 120); const g = await admin(async (x) => (await getDoc(doc(x, G))).data()); const b = writeBatch(a3); b.set(doc(a3, G), { A3: g.A3 + 60, A: g.A + 60 }); b.set(doc(a3, M("a3")), { t: increment(60), at: serverTimestamp() }, { merge: true }); return b.commit(); }, false],
  ["🚩 سقف الأسبوع (أكثر من 70 ساعة)", async () => { await backdate("a3", 250000, 300); return push(a3, "a3", "A3", 3600); }, false],
  ["📈 نص الأسبوع: كل الـ 14 كروب بيها وقت، وطالب يضيف", async () => {
    await admin(async (x) => { const all = {}; for (const k of ["A","B","A1","A2","A3","A4","A5","A6","B1","B2","B3","B4","B5","B6"]) all[k] = 50000; await setDoc(doc(x, G), all); });
    await backdate("a3", 7200, 120); return push(a3, "a3", "A3", 1800); }, true],
  ["طالب غير مقبول (pending)", () => push(pend, "pend", "A1", 60), false],
  ["🔁 نسخة التطبيق القديمة (الكروب بس) — ترفض بعد القواعد الجديدة", () => setDoc(doc(b2, G), { B2: increment(60), B: increment(60) }, { merge: true }), false],
  ["طالب مقبول يقرأ الدوري", () => getDoc(doc(a3, G)), true],
  ["زائر يقرأ الدوري", () => getDoc(doc(anon, G)), false],
  ["الطالب يقرأ سجله", () => getDoc(doc(a3, M("a3"))), true],
  ["🚩 الطالب يقرأ سجل غيره", () => getDoc(doc(a3, M("b2"))), false],
];
let bad = 0;
for (const [name, fn, exp] of CASES) {
  let ok; try { await fn(); ok = true; } catch (e) { ok = false; if (!/PERMISSION_DENIED|permission/i.test(String(e))) console.log("   (خطأ غير متوقع)", String(e).slice(0, 200)); }
  const pass = ok === exp; if (!pass) bad++;
  console.log(`${pass ? "✅" : "❌"} ${ok ? "مسموح" : "مرفوض"}  ← ${name}`);
}
await env.cleanup();
console.log(bad ? `\n⛔ ${bad} حالة ما طابقت` : "\n🛡️ v3 طابقت كل الحالات");
process.exit(bad ? 1 : 0);
