// 🧪 قواعد v5 (خزنة الطالب): السيرفر يقبل بس قطع النسخة الاحتياطية _vault0..39، والمسارات القديمة قراءة/حذف بس — على محاكي Firestore الرسمي
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc, getDoc, getDocs, deleteDoc, collection, writeBatch, serverTimestamp, Timestamp } from "firebase/firestore";
import { readFileSync } from "node:fs";

const env = await initializeTestEnvironment({ projectId: "demo-vault-v5",
  firestore: { rules: readFileSync(new URL("./vault-v5.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 8080 } });
await env.clearFirestore();
const admin = async (fn) => env.withSecurityRulesDisabled(async (c) => fn(c.firestore()));
const ago = (m) => Timestamp.fromMillis(Date.now() - m * 60e3);
const chunk = (i, extra = {}) => ({ text: "H4sIAAAAAAAAA6tWKkktLlGyUlAqS8wpTVWqBQBk4LjqEwAAAA==", lecId: "", lecTitle: `m1abc|${i}|3|gz`, subject: "__vault", updatedAt: serverTimestamp(), ...extra });
await admin(async (db) => {
  await setDoc(doc(db, "config/public"), { requireApproval: true });
  await setDoc(doc(db, "users/a3"), { role: "student", status: "approved", mainGroup: "A", subgroup: "A3" });
  await setDoc(doc(db, "users/b2"), { role: "student", status: "approved", mainGroup: "B", subgroup: "B2" });
  await setDoc(doc(db, "users/pend"), { role: "student", status: "pending", mainGroup: "A", subgroup: "A1" });
  await setDoc(doc(db, "users/rej"), { role: "student", status: "rejected", mainGroup: "A", subgroup: "A1" });
  await setDoc(doc(db, "users/boss"), { role: "admin", status: "approved", mainGroup: "A", subgroup: "A3" });
  // بيانات قديمة (قبل الخزنة) — تنقرا مرة وحدة للنقل
  await setDoc(doc(db, "users/a3/notes/n1"), { text: "ملاحظة قديمة", lecId: "l1", lecTitle: "Lec 1", subject: "Pathology", updatedAt: ago(600) });
  await setDoc(doc(db, "users/a3/saved/l1"), { at: ago(600), title: "Lec 1", subject: "Pathology" });
  await setDoc(doc(db, "users/a3/done/l1"), { at: ago(600) });
  await setDoc(doc(db, "users/a3/meta/absences"), { subj: { Pathology: 1 }, updatedAt: ago(600) });
  // قطع نسخة سابقة
  await setDoc(doc(db, "users/a3/notes/_vault1"), { ...chunk(1), updatedAt: ago(5) });
  await setDoc(doc(db, "users/a3/notes/_vault2"), { ...chunk(2), updatedAt: Timestamp.now() });
  await setDoc(doc(db, "users/a3/notes/_vault5"), { ...chunk(5), updatedAt: ago(30) });
});
const db = (u) => (u ? env.authenticatedContext(u, { email: `${u}@example.com` }) : env.unauthenticatedContext()).firestore();
const a3 = db("a3"), b2 = db("b2"), pend = db("pend"), rej = db("rej"), boss = db("boss"), ghost = db("ghost"), anon = db(null);
const CASES = [
  // القراءة (نقل البيانات القديمة لأول مرة بكل تلفون)
  ["الطالب يقرا ملاحظته القديمة", () => getDoc(doc(a3, "users/a3/notes/n1")), true],
  ["الطالب يقرا كل ملاحظاته (نقل + استرجاع النسخة)", () => getDocs(collection(a3, "users/a3/notes")), true],
  ["الطالب يقرا محفوظاته القديمة", () => getDocs(collection(a3, "users/a3/saved")), true],
  ["الطالب يقرا «خلصتها» القديمة", () => getDocs(collection(a3, "users/a3/done")), true],
  ["الطالب يقرا غياباته القديمة", () => getDoc(doc(a3, "users/a3/meta/absences")), true],
  ["🚩 طالب ثاني يقرا نسخة غيره", () => getDoc(doc(b2, "users/a3/notes/_vault1")), false],
  ["🚩 طالب ثاني يقرا ملاحظات غيره", () => getDocs(collection(b2, "users/a3/notes")), false],
  ["🚩 الأدمن يقرا ملاحظات طالب", () => getDocs(collection(boss, "users/a3/notes")), false],
  // النسخة الاحتياطية
  ["الطالب يكتب قطعة نسخة _vault0", () => setDoc(doc(a3, "users/a3/notes/_vault0"), chunk(0)), true],
  ["الطالب يكتب آخر قطعة مسموحة _vault39", () => setDoc(doc(a3, "users/a3/notes/_vault39"), chunk(39)), true],
  ["الطالب يحدّث قطعة صارلها أكثر من دقيقة", () => setDoc(doc(a3, "users/a3/notes/_vault1"), chunk(1)), true],
  ["دفعة النسخة: قطعتين + حذف قطعة زايدة", async () => { const b = writeBatch(a3); b.set(doc(a3, "users/a3/notes/_vault3"), chunk(3)); b.set(doc(a3, "users/a3/notes/_vault4"), chunk(4)); b.delete(doc(a3, "users/a3/notes/_vault5")); await b.commit(); }, true],
  ["الأدمن يسوي نسخة لنفسه", () => setDoc(doc(boss, "users/boss/notes/_vault0"), chunk(0)), true],
  ["🚩 يعيد نفس القطعة بأقل من دقيقة (تكرار سريع)", () => setDoc(doc(a3, "users/a3/notes/_vault2"), chunk(2)), false],
  ["🚩 قطعة رقم 40 (فوق الحد)", () => setDoc(doc(a3, "users/a3/notes/_vault40"), chunk(40)), false],
  ["🚩 اسم قطعة غلط", () => setDoc(doc(a3, "users/a3/notes/_vaultX"), chunk(9)), false],
  ["🚩 ملاحظة عادية جديدة على السيرفر", () => setDoc(doc(a3, "users/a3/notes/n2"), { text: "x", lecId: "l1", lecTitle: "", subject: "", updatedAt: serverTimestamp() }), false],
  ["🚩 تعديل ملاحظة قديمة على السيرفر", () => setDoc(doc(a3, "users/a3/notes/n1"), { text: "y", lecId: "l1", lecTitle: "", subject: "", updatedAt: serverTimestamp() }), false],
  ["🚩 قطعة subject غلط", () => setDoc(doc(a3, "users/a3/notes/_vault6"), chunk(6, { subject: "Pathology" })), false],
  ["🚩 قطعة بيها lecId", () => setDoc(doc(a3, "users/a3/notes/_vault6"), chunk(6, { lecId: "l1" })), false],
  ["🚩 قطعة أطول من 5000 حرف", () => setDoc(doc(a3, "users/a3/notes/_vault6"), chunk(6, { text: "A".repeat(5001) })), false],
  ["🚩 قطعة بيها حقل زايد", () => setDoc(doc(a3, "users/a3/notes/_vault6"), chunk(6, { x: 1 })), false],
  ["🚩 قطعة بوقت التلفون مو السيرفر", () => setDoc(doc(a3, "users/a3/notes/_vault6"), chunk(6, { updatedAt: Timestamp.now() })), false],
  ["🚩 طالب ثاني يكتب بنسخة غيره", () => setDoc(doc(b2, "users/a3/notes/_vault7"), chunk(7)), false],
  ["🚩 طالب معلّق (الموافقة شغالة) يكتب نسخة", () => setDoc(doc(pend, "users/pend/notes/_vault0"), chunk(0)), false],
  ["🚩 طالب مرفوض يكتب نسخة", () => setDoc(doc(rej, "users/rej/notes/_vault0"), chunk(0)), false],
  ["🚩 حساب بدون ملف بالمنصة يكتب نسخة", () => setDoc(doc(ghost, "users/ghost/notes/_vault0"), chunk(0)), false],
  ["🚩 بدون تسجيل دخول", () => setDoc(doc(anon, "users/a3/notes/_vault8"), chunk(8)), false],
  // المسارات القديمة: ما تنكتب بعد
  ["🚩 «خلصتها» على السيرفر", () => setDoc(doc(a3, "users/a3/done/l9"), { at: serverTimestamp() }), false],
  ["🚩 حفظ محاضرة على السيرفر", () => setDoc(doc(a3, "users/a3/saved/l9"), { at: serverTimestamp(), title: "Lec 9", subject: "" }), false],
  ["🚩 الغيابات على السيرفر", () => setDoc(doc(a3, "users/a3/meta/absences"), { subj: {}, updatedAt: serverTimestamp() }), false],
  // الحذف (تنظيف) يبقى مسموح لصاحبها
  ["الطالب يحذف محفوظ قديم", () => deleteDoc(doc(a3, "users/a3/saved/l1")), true],
  ["الطالب يحذف «خلصتها» قديمة", () => deleteDoc(doc(a3, "users/a3/done/l1")), true],
  ["الطالب يحذف ملاحظة قديمة", () => deleteDoc(doc(a3, "users/a3/notes/n1")), true],
  ["🚩 طالب ثاني يحذف نسخة غيره", () => deleteDoc(doc(b2, "users/a3/notes/_vault0")), false],
  // لما الممثل يطفي الموافقة: المعلّق يستخدم التطبيق، فنسخته تنقبل
  ["الموافقة مطفية: الطالب المعلّق يكتب نسخة", async () => { await admin((x) => setDoc(doc(x, "config/public"), { requireApproval: false })); await setDoc(doc(pend, "users/pend/notes/_vault0"), chunk(0)); }, true],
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
