// 🧪 فحص قواعد دوري الكروبات على محاكي Firestore الرسمي — القواعد الحالية مقابل المشدّدة
// كل حالة إلها النتيجة المتوقعة للنسختين؛ أي اختلاف بالنسخة المشدّدة = فشل
import { initializeTestEnvironment, assertSucceeds, assertFails } from "@firebase/rules-unit-testing";
import { doc, setDoc, getDoc, increment } from "firebase/firestore";
import { readFileSync } from "node:fs";

const WK = "league/2026-11-29";
const CASES = [
  // [الوصف, الدالة, المتوقع بالحالية, المتوقع بالمشدّدة]
  ["طالب A3 يضيف وقته لكروبه (نفس كتابة التطبيق: merge + increment)", (u) => setDoc(doc(u.a3, WK), { A3: increment(600), A: increment(600) }, { merge: true }), true, true],
  ["نفس الطالب يضيف مرة ثانية", (u) => setDoc(doc(u.a3, WK), { A3: increment(900), A: increment(900) }, { merge: true }), true, true],
  ["طالب B2 يضيف لكروبه", (u) => setDoc(doc(u.b2, WK), { B2: increment(1200), B: increment(1200) }, { merge: true }), true, true],
  ["🚩 طالب A3 يزيد وقت كروب غيره (B2)", (u) => setDoc(doc(u.a3, WK), { B2: increment(600), B: increment(600) }, { merge: true }), true, false],
  ["🚩 طالب A3 يمسح مجموع الكروبات الثانية (كتابة بدون merge)", async (u) => { const d = (await getDoc(doc(u.a3, WK))).data(); return setDoc(doc(u.a3, WK), { A3: d.A3 + 60, A: d.A + 60 }); }, true, false],
  ["🚩 يزيد الكروب الفرعي بس بدون الرئيسي (أرقام متناقضة)", (u) => setDoc(doc(u.a3, WK), { A3: increment(300) }, { merge: true }), true, false],
  ["زيادة أكثر من 4 ساعات بكتابة وحدة", (u) => setDoc(doc(u.a3, WK), { A3: increment(20000), A: increment(20000) }, { merge: true }), false, false],
  ["ينقّص وقت", (u) => setDoc(doc(u.a3, WK), { A3: increment(-100), A: increment(-100) }, { merge: true }), false, false],
  ["طالب غير مقبول (pending) يكتب", (u) => setDoc(doc(u.pend, WK), { A1: increment(60), A: increment(60) }, { merge: true }), false, false],
  ["اسم أسبوع غلط", (u) => setDoc(doc(u.a3, "league/week-49"), { A3: increment(60), A: increment(60) }, { merge: true }), false, false],
  ["طالب مقبول يقرأ الدوري", (u) => getDoc(doc(u.a3, WK)), true, true],
  ["📈 نص الأسبوع: كل الـ 14 كروب بيها وقت، وطالب A3 يضيف وقته", async (u, env) => {
    await env.withSecurityRulesDisabled(async (c) => { const all = {}; for (const k of ["A","B","A1","A2","A3","A4","A5","A6","B1","B2","B3","B4","B5","B6"]) all[k] = 50000; await setDoc(doc(c.firestore(), WK), all); });
    return setDoc(doc(u.a3, WK), { A3: increment(600), A: increment(600) }, { merge: true }); }, true, true],
  ["📈 نفس الحالة، طالب B2 يضيف", (u) => setDoc(doc(u.b2, WK), { B2: increment(600), B: increment(600) }, { merge: true }), true, true],
  ["زائر بدون دخول يقرأ", (u) => getDoc(doc(u.anon, WK)), false, false],
];

let bad = 0;
for (const variant of ["current", "fixed"]) {
  const env = await initializeTestEnvironment({
    projectId: `demo-league-${variant}`,
    firestore: { rules: readFileSync(new URL(`./league-${variant}.rules`, import.meta.url), "utf8"), host: "127.0.0.1", port: 8080 },
  });
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    await setDoc(doc(db, "config/public"), { requireApproval: true });
    await setDoc(doc(db, "users/a3"), { role: "student", status: "approved", mainGroup: "A", subgroup: "A3" });
    await setDoc(doc(db, "users/b2"), { role: "student", status: "approved", mainGroup: "B", subgroup: "B2" });
    await setDoc(doc(db, "users/pend"), { role: "student", status: "pending", mainGroup: "A", subgroup: "A1" });
  });
  const u = {
    a3: env.authenticatedContext("a3", { email: "a3@example.com" }).firestore(),
    b2: env.authenticatedContext("b2", { email: "b2@example.com" }).firestore(),
    pend: env.authenticatedContext("pend", { email: "p@example.com" }).firestore(),
    anon: env.unauthenticatedContext().firestore(),
  };
  console.log(`\n=== قواعد ${variant === "current" ? "الحالية (المنشورة)" : "المشدّدة"} ===`);
  for (const [name, fn, expCur, expFix] of CASES) {
    const exp = variant === "current" ? expCur : expFix;
    let allowed;
    try { await fn(u, env); allowed = true; } catch (e) { allowed = false; if (!/PERMISSION_DENIED|permission/i.test(String(e))) console.log("   (خطأ غير متوقع)", String(e).slice(0, 160)); }
    const okRes = allowed === exp;
    if (variant === "fixed" && !okRes) bad++;
    console.log(`${okRes ? "✅" : variant === "fixed" ? "❌" : "⚠️"} ${allowed ? "مسموح" : "مرفوض"}  ← ${name}`);
  }
  await env.cleanup();
}
console.log(bad ? `\n⛔ ${bad} حالة بالقواعد المشدّدة ما طابقت المتوقع` : "\n🛡️ القواعد المشدّدة طابقت كل الحالات");
process.exit(bad ? 1 : 0);
