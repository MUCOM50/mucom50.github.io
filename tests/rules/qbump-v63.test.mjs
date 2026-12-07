// 🧪 قواعد v6.3 (رقم نسخة الحزمة): الطالب والليدر يرفعون qVer/qv بس بنفس الدفعة اللي يكتبون بيها الحزمة نفسها — مقتطف حرفي من v6.3 (qbump-v63.rules)
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc, getDoc, writeBatch, serverTimestamp, Timestamp } from "firebase/firestore";
import { readFileSync } from "node:fs";

const env = await initializeTestEnvironment({ projectId: "demo-qbump-v63",
  firestore: { rules: readFileSync(new URL("./qbump-v63.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 8080 } });
await env.clearFirestore();
const admin = async (fn) => env.withSecurityRulesDisabled(async (c) => fn(c.firestore()));
const T0 = 1700000000000, NM = "زينب علي حسين محمد", LD = "ليدر كروب ثلاثة";
const Q = (o = {}) => ({ id: "q" + Math.random().toString(36).slice(2, 9), q: "Which cell predominates early?", o: ["Lymphocyte", "Neutrophil", "Plasma cell", "Macrophage"], a: 1, x: "", src: "student", lecId: "", lecTitle: "", by: NM, uid: "a3", ...o });
await admin(async (db) => {
  await setDoc(doc(db, "config/public"), { requireApproval: true, qVer: T0, qv: { b1: T0, b2: T0 }, lv: {}, contentVer: T0 });
  await setDoc(doc(db, "users/a3"), { name: NM, officialName: NM, role: "student", status: "approved", mainGroup: "A", subgroup: "A3" });
  await setDoc(doc(db, "users/pend"), { name: "طالب ينتظر", role: "student", status: "pending", mainGroup: "A", subgroup: "A1" });
  await setDoc(doc(db, "users/lead"), { name: LD, role: "leader", status: "approved", mainGroup: "A", subgroup: "A3", leaderOf: "A3" });
  await setDoc(doc(db, "users/lec"), { name: "طالب أكاديمي", role: "student", status: "approved", mainGroup: "A", subgroup: "A3", perms: ["lectures"] });
  await setDoc(doc(db, "users/boss"), { name: "الممثل", role: "admin", status: "approved", mainGroup: "A", subgroup: "A3" });
  await setDoc(doc(db, "qbank/b1"), { subject: "patho", kind: "theory", section: "S1", qs: [Q({ uid: "zz", by: "x" })], updatedAt: Timestamp.fromMillis(T0) });
  await setDoc(doc(db, "qbank/b2"), { subject: "patho", kind: "theory", section: "S2", qs: [], updatedAt: Timestamp.fromMillis(T0) });
  await setDoc(doc(db, "qbank/_index"), { subjects: {}, papers: {} });
});
const db = (u) => env.authenticatedContext(u, { email: `${u}@example.com`, email_verified: true }).firestore();
const a3 = db("a3"), pend = db("pend"), lead = db("lead"), lec = db("lec"), boss = db("boss");
const bump = (bid, extra = {}, v = Date.now()) => ({ qVer: v, qb: bid, qv: { [bid]: v, ...extra } });
// نفس ترتيب js/qbank.js: الحزمة + رقم نسختها بدفعة وحدة
async function append(c, bid, item, { bumpOf = bid, extra = {}, v, noBump = false } = {}) {
  let cur; await admin(async (x) => { cur = (await getDoc(doc(x, `qbank/${bid}`))).data(); }); // القراءة من فوق حتى الاختبار يفحص الكتابة بس
  const b = writeBatch(c);
  if (cur) b.update(doc(c, `qbank/${bid}`), { qs: [...cur.qs, item], updatedAt: serverTimestamp() });
  else b.set(doc(c, `qbank/${bid}`), { subject: "patho", kind: "theory", section: "S3", qs: [item], updatedAt: serverTimestamp() });
  if (!noBump) b.set(doc(c, "config/public"), bump(bumpOf, extra, v), { merge: true });
  await b.commit();
}
const CASES = [
  ["الطالب يضيف سؤال لحزمة موجودة + رقمها بنفس الدفعة", () => append(a3, "b1", Q()), true],
  ["الطالب يسوي حزمة جديدة + رقمها بنفس الدفعة (v6.2 چانت ترفضها)", () => append(a3, "b3", Q()), true],
  ["الطالب يضيف سؤال بدون رقم النسخة", () => append(a3, "b2", Q(), { noBump: true }), true],
  ["🚩 الطالب يرفع qVer لوحده", () => setDoc(doc(a3, "config/public"), { qVer: Date.now() }, { merge: true }), false],
  ["🚩 الطالب يرفع رقم حزمة لوحده (بدون ما يكتبها)", () => setDoc(doc(a3, "config/public"), bump("b1"), { merge: true }), false],
  ["🚩 الطالب يكتب حزمة b1 ويرفع رقم b2", () => append(a3, "b1", Q(), { bumpOf: "b2" }), false],
  ["🚩 الطالب يرفع رقم حزمتين بنفس الدفعة", () => append(a3, "b1", Q(), { extra: { b2: Date.now() } }), false],
  ["🚩 الطالب يرفع رقم بالمستقبل البعيد", () => append(a3, "b1", Q(), { v: Date.now() + 3 * 864e5 }), false],
  ["🚩 الطالب يرفع رقم حزمة مو موجودة", () => setDoc(doc(a3, "config/public"), bump("nope"), { merge: true }), false],
  ["🚩 طالب ينتظر الموافقة يضيف + يرفع", () => append(pend, "b1", Q({ by: "طالب ينتظر", uid: "pend" })), false],
  ["🚩 الطالب يمسح حزمة + رقمها بنفس الدفعة", async () => { const b = writeBatch(a3); b.delete(doc(a3, "qbank/b2")); b.set(doc(a3, "config/public"), bump("b2"), { merge: true }); await b.commit(); }, false],
  ["🚩 الطالب يكتب الفهرس", () => setDoc(doc(a3, "qbank/_index"), { subjects: { x: 1 } }), false],
  ["الليدر: الحزمة + الفهرس + رقمها بدفعة وحدة (saveBundle)", async () => {
    const b = writeBatch(lead), v = Date.now();
    b.set(doc(lead, "qbank/b2"), { subject: "patho", kind: "theory", section: "S2", qs: [Q({ by: LD, uid: "lead", src: "staff" })], updatedAt: serverTimestamp() });
    b.set(doc(lead, "qbank/_index"), { subjects: { patho: { b: { b2: { kind: "theory", section: "S2", n: 1 } } } }, papers: {}, updatedAt: serverTimestamp() });
    b.set(doc(lead, "config/public"), bump("b2", {}, v), { merge: true }); await b.commit(); }, true],
  ["🚩 الليدر يرفع الرقم لوحده", () => setDoc(doc(lead, "config/public"), bump("b2"), { merge: true }), false],
  ["الليدر يمسح ورقة + رقمها بنفس الدفعة (deletePaper)", async () => {
    await admin((x) => setDoc(doc(x, "qbank/pp__t1"), { subject: "patho", paper: true, qs: [], updatedAt: Timestamp.fromMillis(T0) }));
    const b = writeBatch(lead); b.delete(doc(lead, "qbank/pp__t1")); b.set(doc(lead, "config/public"), bump("pp__t1"), { merge: true }); await b.commit(); }, true],
  ["🚩 الليدر يرفع رقم ورقة ممسوحة من قبل (بدون ما يمسحها هسه)", () => setDoc(doc(lead, "config/public"), bump("pp__t1"), { merge: true }), false],
  ["صاحب صلاحية المحاضرات يرفع أرقام لوحده (مثل قبل)", () => setDoc(doc(lec, "config/public"), { qVer: Date.now(), qv: { b1: Date.now(), b2: Date.now() } }, { merge: true }), true],
  ["الكادر يرفع أرقام لوحده (مثل قبل)", () => setDoc(doc(boss, "config/public"), { qVer: Date.now(), qv: { b1: Date.now() } }, { merge: true }), true],
  ["ما تمسح أرقام الحزم الثانية (الدمج يحافظ عليها)", async () => {
    await append(a3, "b1", Q());
    const qv = (await getDoc(doc(a3, "config/public"))).data().qv || {};
    if (!("b2" in qv) || !("b3" in qv)) throw new Error("qv lost keys");
  }, true]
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
