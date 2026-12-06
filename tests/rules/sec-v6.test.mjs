// 🧪 قواعد v6 (أمان): تنبني وقت الاختبار من القواعد المنشورة نفسها (v5) + .github/rules/sec-v6.json — فالاختبار على النص الكامل الحقيقي.
//    RULES_FILE = النص المبني (الإيميل متبدّل بإيميل اختبار؛ ما ينحفظ بالمستودع وما ينطبع)
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc, getDoc, getDocs, updateDoc, collection, query, where, writeBatch, serverTimestamp, Timestamp, arrayUnion } from "firebase/firestore";
import { readFileSync } from "node:fs";

const env = await initializeTestEnvironment({ projectId: "demo-sec-v6",
  firestore: { rules: readFileSync(process.env.RULES_FILE, "utf8"), host: "127.0.0.1", port: 8080 } });
await env.clearFirestore();
const admin = async (fn) => env.withSecurityRulesDisabled(async (c) => fn(c.firestore()));
const NOWMS = Date.now(), T0 = 1700000000000;
const JPG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==";
const BIG = "data:image/jpeg;base64," + "A".repeat(299000);
const XSS = 'x" onerror="alert(1)"><iframe srcdoc="<script src=https://www.gstatic.com/x.js></script>"></iframe><img src="x';
const NM = "زينب علي حسين محمد";
await admin(async (db) => {
  await setDoc(doc(db, "config/public"), { requireApproval: true, qVer: T0, qv: { b1: T0, b2: T0 }, lv: {}, contentVer: T0, currentStage: 3 });
  await setDoc(doc(db, "users/a3"), { name: NM, officialName: NM, role: "student", status: "approved", mainGroup: "A", subgroup: "A3", code: "A01", stage: 3 });
  await setDoc(doc(db, "users/lead"), { name: "ليدر كروب ثلاثة", role: "leader", status: "approved", mainGroup: "A", subgroup: "A3", leaderOf: "A3", code: "A02", stage: 3 });
  await setDoc(doc(db, "users/lec"), { name: "طالب أكاديمي هنا", role: "student", status: "approved", mainGroup: "A", subgroup: "A3", perms: ["lectures"], stage: 3 });
  await setDoc(doc(db, "users/pend"), { name: "طالب ينتظر الموافقة", role: "student", status: "pending", mainGroup: "A", subgroup: "A1", stage: 3 });
  await setDoc(doc(db, "users/boss"), { name: "الممثل", role: "admin", status: "approved", mainGroup: "A", subgroup: "A3", code: "V1", email: "owner@test.local", stage: 3 });
  await setDoc(doc(db, "announcements/pub"), { title: "عام", body: "للكل", category: "general", target: "all", public: true, links: [], pinned: false, requireAck: false });
  await setDoc(doc(db, "announcements/all"), { title: "للدفعة", body: "اسم طالب ودرجته", category: "results", target: "all", public: false, links: [], pinned: false, requireAck: false });
  await setDoc(doc(db, "announcements/grp"), { title: "كروب", body: "x", category: "general", target: "A3", links: [], pinned: false, requireAck: false });
  await setDoc(doc(db, "annimg/pub"), { d: JPG, at: Timestamp.now() });
  await setDoc(doc(db, "annimg/all"), { d: JPG, at: Timestamp.now() });
  await setDoc(doc(db, "qbank/b1"), { subject: "patho", kind: "theory", section: "S1", qs: [], updatedAt: Timestamp.now() });
  await setDoc(doc(db, "lectures/l1"), { title: "Lec", kind: "theory", subject: "patho", target: "all", links: [] });
  await setDoc(doc(db, "nimg/ok1"), { d: JPG, uid: "a3", lec: "l1", at: Timestamp.now() });
});
const db = (u, email) => (u ? env.authenticatedContext(u, { email: email || `${u}@example.com`, email_verified: true }) : env.unauthenticatedContext()).firestore();
const a3 = db("a3"), lead = db("lead"), lec = db("lec"), pend = db("pend"), boss = db("boss", "owner@test.local"), anon = db(null), newb = db("newb");
const Q = (o = {}) => ({ id: "q" + Math.random().toString(36).slice(2, 9), q: "Which cell type is typical?", o: ["A", "B", "C", "D"], a: 1, x: "شرح", src: "student", lecId: "l1", lecTitle: "Lec", by: NM, uid: "a3", ...o });
const prof = (o = {}) => ({ name: "طالب جديد بالدفعة", stage: 3, mainGroup: "A", subgroup: "A2", uniId: "", k3: "طالب جديد بالدفعة", email: "newb@example.com", role: "student", status: "pending", code: "", leaderOf: "", officialName: "", match: "", createdAt: serverTimestamp(), ...o });
// نفس ترتيب التطبيق (examhub.js): الصورة الكاملة أول، بعدين المعلومات + المصغّرة (القاعدة تتأكد إن الكاملة موجودة)
const pic = async (c, id, t) => { await setDoc(doc(c, `hubpicd/${id}`), { d: JPG, uid: "a3" }); await setDoc(doc(c, `hubpics/${id}`), { hub: "para2", para: "p1", sp: "Ascaris", cap: "", uid: "a3", by: "زينب علي", at: serverTimestamp(), t }); };
const CASES = [
  // التبليغات: الزائر يشوف «العامة» بس
  ["الزائر يقرا تبليغ عام", () => getDoc(doc(anon, "announcements/pub")), true],
  ["🚩 الزائر يقرا تبليغ «كل الدفعة» غير عام", () => getDoc(doc(anon, "announcements/all")), false],
  ["🚩 حساب معلّق يقرا تبليغ «كل الدفعة» غير عام", () => getDoc(doc(pend, "announcements/all")), false],
  ["الطالب المقبول يقرا تبليغ «كل الدفعة»", () => getDoc(doc(a3, "announcements/all")), true],
  ["الطالب المقبول يقرا تبليغ كروبه", () => getDoc(doc(a3, "announcements/grp")), true],
  ["الزائر يجيب التبليغات العامة (استعلام)", () => getDocs(query(collection(anon, "announcements"), where("public", "==", true))), true],
  ["🚩 الزائر يجيب كل تبليغات الدفعة (استعلام)", () => getDocs(query(collection(anon, "announcements"), where("target", "==", "all"))), false],
  ["الطالب يجيب تبليغات all + كروبه (استعلام)", () => getDocs(query(collection(a3, "announcements"), where("target", "in", ["all", "A", "A3"]))), true],
  ["الزائر يشوف صورة تبليغ عام", () => getDoc(doc(anon, "annimg/pub")), true],
  ["🚩 الزائر يشوف صورة تبليغ غير عام", () => getDoc(doc(anon, "annimg/all")), false],
  ["الطالب يشوف صورة تبليغ «كل الدفعة»", () => getDoc(doc(a3, "annimg/all")), true],
  ["الكادر يرفع صورة تبليغ jpeg", () => setDoc(doc(boss, "annimg/new1"), { d: JPG, at: serverTimestamp() }), true],
  ["🚩 الكادر يرفع «صورة» بيها كود", () => setDoc(doc(boss, "annimg/new2"), { d: XSS, at: serverTimestamp() }), false],
  // صور الطلبة: data:image حقيقية بس
  ["الطالب يرفع صورة ملاحظة jpeg", () => setDoc(doc(a3, "nimg/n1"), { d: JPG, uid: "a3", lec: "l1", at: serverTimestamp() }), true],
  ["الطالب يرفع صورة ملاحظة كبيرة (~300KB)", () => setDoc(doc(a3, "nimg/n2"), { d: BIG, uid: "a3", lec: "l1", at: serverTimestamp() }), true],
  ["🚩 صورة ملاحظة بيها كود HTML", () => setDoc(doc(a3, "nimg/n3"), { d: XSS, uid: "a3", lec: "l1", at: serverTimestamp() }), false],
  ["🚩 صورة ملاحظة صحيحة + نص بعدها", () => setDoc(doc(a3, "nimg/n4"), { d: JPG + '"><b>', uid: "a3", lec: "l1", at: serverTimestamp() }), false],
  ["🚩 صورة ملاحظة SVG", () => setDoc(doc(a3, "nimg/n5"), { d: "data:image/svg+xml;base64,PHN2Zz4=", uid: "a3", lec: "l1", at: serverTimestamp() }), false],
  ["🚩 صورة ملاحظة أكبر من الحد", () => setDoc(doc(a3, "nimg/n6"), { d: "data:image/jpeg;base64," + "A".repeat(310000), uid: "a3", lec: "l1", at: serverTimestamp() }), false],
  ["🚩 صورة ملاحظة باسم طالب ثاني", () => setDoc(doc(a3, "nimg/n7"), { d: JPG, uid: "lec", lec: "l1", at: serverTimestamp() }), false],
  ["سلايد مختبر (مصغّرة + كاملة) صحيح", () => pic(a3, "p1", JPG), true],
  ["🚩 سلايد مختبر مصغّرتها بيها كود", () => pic(a3, "p2", XSS), false],
  ["🚩 صورة سلايد كاملة بيها كود", () => setDoc(doc(a3, "hubpicd/p3"), { d: XSS, uid: "a3" }), false],
  ["ملاحظة الطالب مربوطة بصورته", () => setDoc(doc(a3, "lectures/l1/contribs/c1"), { type: "note", title: "", body: "ملخص", url: "", uid: "a3", authorName: NM, subgroup: "A3", likes: [], createdAt: serverTimestamp(), img: "ok1" }), true],
  // config/public: الطالب يرفع رقم حزمة وحدة بس
  ["الطالب يرفع رقم حزمته (qb)", () => setDoc(doc(a3, "config/public"), { qVer: NOWMS, qb: "b1", qv: { b1: NOWMS } }, { merge: true }), true],
  ["الطالب يرفع الرقم العام بس", () => setDoc(doc(a3, "config/public"), { qVer: NOWMS + 1 }, { merge: true }), true],
  ["الطالب يرفع رقم حزمة جديدة سواها", () => setDoc(doc(a3, "config/public"), { qVer: NOWMS + 2, qb: "s_new", qv: { s_new: NOWMS + 2 } }, { merge: true }), true],
  ["الليدر يرفع رقم حزمته", () => setDoc(doc(lead, "config/public"), { qVer: NOWMS + 3, qb: "b2", qv: { b2: NOWMS + 3 } }, { merge: true }), true],
  ["🚩 الطالب يغيّر حزمتين بنفس الكتابة", () => setDoc(doc(a3, "config/public"), { qVer: NOWMS + 4, qb: "b1", qv: { b1: NOWMS + 4, b2: NOWMS + 4 } }, { merge: true }), false],
  ["🚩 الطالب يرفع رقم بدون qb (الشكل القديم)", () => setDoc(doc(a3, "config/public"), { qVer: NOWMS + 5, qv: { b1: NOWMS + 5 } }, { merge: true }), false],
  ["🚩 الطالب يحط نص كبير بدل الرقم", () => setDoc(doc(a3, "config/public"), { qVer: NOWMS + 6, qb: "b1", qv: { b1: "x".repeat(5000) } }, { merge: true }), false],
  ["🚩 الطالب يحط qVer نص", () => setDoc(doc(a3, "config/public"), { qVer: "boom" }, { merge: true }), false],
  ["🚩 الطالب يحط رقم بالمستقبل البعيد", () => setDoc(doc(a3, "config/public"), { qVer: NOWMS + 9e9 }, { merge: true }), false],
  ["🚩 الطالب يمسح كل أرقام الحزم", () => updateDoc(doc(a3, "config/public"), { qv: {}, qVer: NOWMS + 7, qb: "b1" }), false],
  ["🚩 الطالب يطفي الموافقة", () => setDoc(doc(a3, "config/public"), { requireApproval: false }, { merge: true }), false],
  ["🚩 حساب معلّق يرفع رقم", () => setDoc(doc(pend, "config/public"), { qVer: NOWMS + 8 }, { merge: true }), false],
  ["🚩 زائر يرفع رقم", () => setDoc(doc(anon, "config/public"), { qVer: NOWMS + 9 }, { merge: true }), false],
  ["الأكاديمي يرفع رقم مادة (lv)", () => setDoc(doc(lec, "config/public"), { lv: { patho: NOWMS }, contentVer: NOWMS }, { merge: true }), true],
  ["الأكاديمي يرفع رقم حزمة (qb)", () => setDoc(doc(lec, "config/public"), { qVer: NOWMS + 10, qb: "b1", qv: { b1: NOWMS + 10 } }, { merge: true }), true],
  ["الممثل يعدّل الإعدادات", () => setDoc(doc(boss, "config/public"), { requireApproval: true }, { merge: true }), true],
  // التسجيل: k3 محدود
  ["تسجيل جديد طبيعي", () => setDoc(doc(newb, "users/newb"), prof()), true],
  ["🚩 تسجيل جديد k3 طويل كلش", () => setDoc(doc(newb, "users/newb"), prof({ k3: "x".repeat(200) })), false],
  ["🚩 تسجيل جديد k3 مو نص", () => setDoc(doc(newb, "users/newb"), prof({ k3: { a: 1 } })), false],
  ["🚩 تسجيل جديد كأدمن", () => setDoc(doc(newb, "users/newb"), prof({ role: "admin", status: "approved", code: "V1" })), false],
  ["🚩 الطالب يرقّي نفسه أدمن", () => updateDoc(doc(a3, "users/a3"), { role: "admin" }), false],
  // بنك الأسئلة: الخيارات والحقول محدودة
  ["الطالب يسوي حزمة بسؤال صحيح", () => setDoc(doc(a3, "qbank/s_a3x"), { subject: "patho", kind: "theory", section: "S1", qs: [Q()], updatedAt: serverTimestamp() }), true],
  ["الطالب يضيف سؤال لحزمة موجودة", () => updateDoc(doc(a3, "qbank/b1"), { qs: arrayUnion(Q()), updatedAt: serverTimestamp() }), true],
  ["الطالب يضيف سؤال بخيارين بس", () => updateDoc(doc(a3, "qbank/b1"), { qs: arrayUnion(Q({ o: ["نعم", "لا"], a: 0 })), updatedAt: serverTimestamp() }), true],
  ["🚩 خيار أطول من 500 حرف", () => setDoc(doc(a3, "qbank/s_a3y"), { subject: "patho", kind: "theory", section: "S1", qs: [Q({ o: ["A", "B", "x".repeat(600)] })], updatedAt: serverTimestamp() }), false],
  ["🚩 خيار مو نص", () => setDoc(doc(a3, "qbank/s_a3z"), { subject: "patho", kind: "theory", section: "S1", qs: [Q({ o: ["A", { evil: 1 }, "C"] })], updatedAt: serverTimestamp() }), false],
  ["🚩 مادة الحزمة طويلة", () => setDoc(doc(a3, "qbank/s_a3w"), { subject: "p".repeat(100), kind: "theory", section: "S1", qs: [Q()], updatedAt: serverTimestamp() }), false],
  ["🚩 الطالب يكتب على الفهرس", () => setDoc(doc(a3, "qbank/_index"), { subjects: {} }), false],
  // البلاغات والسجل
  ["الطالب يبلّغ عن سؤال", () => setDoc(doc(a3, "questions/r1"), { kind: "report", report: "الجواب غلط", qid: "q1", bid: "b1", q: "Which cell?", uid: "a3", authorName: NM, status: "pending", createdAt: serverTimestamp() }), true],
  ["🚩 بلاغ بحقل شرح ضخم", () => setDoc(doc(a3, "questions/r2"), { kind: "report", report: "x", qid: "q1", bid: "b1", q: "Which cell?", x: "y".repeat(5000), uid: "a3", authorName: NM, status: "pending", createdAt: serverTimestamp() }), false],
  ["الممثل يكتب بالسجل", () => setDoc(doc(boss, "audit/a1"), { actor: "boss", actorName: "الممثل", action: "approve", target: "u1", detail: "قبول", at: serverTimestamp() }), true],
  ["🚩 سجل بتفاصيل ضخمة", () => setDoc(doc(boss, "audit/a2"), { actor: "boss", actorName: "الممثل", action: "approve", target: "u1", detail: "d".repeat(2000), at: serverTimestamp() }), false],
  // ما تغيّر (للتأكد)
  ["الطالب يقرا المحاضرات", () => getDoc(doc(a3, "lectures/l1")), true],
  ["الطالب يرسل طلب للممثلية", () => setDoc(doc(a3, "tickets/t1"), { uid: "a3", name: NM, code: "A01", subgroup: "A3", type: "question", subject: "سؤال", body: "نص", anonymous: false, status: "open", reply: "", createdAt: serverTimestamp() }), true],
  ["الطالب يكتب قطعة خزنة", () => setDoc(doc(a3, "users/a3/notes/_vault0"), { text: "H4sI", lecId: "", lecTitle: "m|0|1|gz", subject: "__vault", updatedAt: serverTimestamp() }), true],
  ["🚩 الطالب يقرا الإعدادات الخاصة", () => getDoc(doc(a3, "config/private")), false],
  ["🚩 الزائر يقرا مفتاح المحتوى", () => getDoc(doc(anon, "config/ckey")), false],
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
