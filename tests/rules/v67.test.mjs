// 🧪 قواعد v6.7 = v6.6 + 🛡️ حماية من التخريب الداخلي: حد 60 صورة باليوم للطالب، زرّين طوارئ (up/reg)، الحساب المرفوض ينقطع — مقتطف حرفي (v67.rules)
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp, Timestamp } from "firebase/firestore";
import { readFileSync } from "node:fs";

const env = await initializeTestEnvironment({ projectId: "demo-v67",
  firestore: { rules: readFileSync(new URL("./v67.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 8080 } });
await env.clearFirestore();
const admin = async (fn) => env.withSecurityRulesDisabled(async (c) => fn(c.firestore()));
const U = (o) => ({ stage: 3, mainGroup: "A", subgroup: "A3", uniId: "", k3: "", email: "", role: "student", status: "approved", code: "", leaderOf: "", officialName: "", match: "", ...o });
const IMG = "data:image/jpeg;base64,AAAA";
const H = 3600e3;
await admin(async (db) => {
  await setDoc(doc(db, "config/public"), { requireApproval: true, emg: {} });
  await setDoc(doc(db, "users/real"), U({ name: "زينب علي حسين" }));
  await setDoc(doc(db, "users/pend"), U({ name: "طالب ينتظر الموافقة", status: "pending" }));
  await setDoc(doc(db, "users/rej"), U({ name: "طالب مرفوض نهائياً", status: "rejected" }));
  await setDoc(doc(db, "users/aca"), U({ name: "طالب عنده صلاحية المحاضرات", perms: ["lectures"] }));
  await setDoc(doc(db, "users/boss"), U({ name: "الممثل", role: "admin", code: "V1" }));
  for (const [c, u] of [["c1", "real"], ["c2", "rej"]])
    await setDoc(doc(db, `lectures/L1/contribs/${c}`), { type: "note", title: "", body: "ملاحظة", url: "", uid: u, authorName: "x", subgroup: "A3", likes: [], createdAt: Timestamp.now() });
});
const db = (u) => env.authenticatedContext(u, { email: `${u}@example.com`, email_verified: true }).firestore();
const RL = (u) => `users/${u}/rl/img`;
// صورة + عدّاد بنفس الدفعة (مثل putImg بالتلفون)
const shot = (u, path, rl, extra = []) => { const f = db(u), b = writeBatch(f); if (rl) rl.reset ? b.set(doc(f, RL(u)), { t: serverTimestamp(), n: 1, k: rl.k }) : b.update(doc(f, RL(u)), { n: rl.n, k: rl.k });
  b.set(doc(f, path), path.startsWith("nimg/") ? { d: IMG, uid: u, lec: "L1", at: serverTimestamp() } : { d: IMG, uid: u });
  for (const p of extra) b.set(doc(f, p), { d: IMG, uid: u, lec: "L1", at: serverTimestamp() });
  return b.commit(); };
const seedRL = (u, n, agoMs) => admin((x) => setDoc(doc(x, RL(u)), { t: Timestamp.fromMillis(Date.now() - agoMs), n, k: "seed" }));
const emg = (o) => admin((x) => setDoc(doc(x, "config/public"), { requireApproval: true, emg: o }));
const contrib = (u, id) => setDoc(doc(db(u), `lectures/L1/contribs/${id}`), { type: "note", title: "", body: "ملاحظة جديدة", url: "", uid: u, authorName: "زينب علي حسين", subgroup: "A3", likes: [], createdAt: serverTimestamp() });
const newUser = (u) => setDoc(doc(db(u), `users/${u}`), { name: "طالب جديد بالتسجيل", stage: 3, mainGroup: "A", subgroup: "A3", uniId: "", k3: "", email: `${u}@example.com`, role: "student", status: "pending", code: "", leaderOf: "", officialName: "", match: "", createdAt: serverTimestamp() });

const CASES = [
  ["📸 أول صورة للطالب (العدّاد يبدي من 1)", () => shot("real", "nimg/i1", { reset: true, k: "n:i1" }), true],
  ["📸 الصورة الثانية (العدّاد 2)", () => shot("real", "nimg/i2", { n: 2, k: "n:i2" }), true],
  ["🚩 صورة بدون عدّاد", () => setDoc(doc(db("real"), "nimg/i3"), { d: IMG, uid: "real", lec: "L1", at: serverTimestamp() }), false],
  ["🚩 العدّاد مكتوب لصورة ثانية", () => shot("real", "nimg/i4", { n: 3, k: "n:other" }), false],
  ["🚩 صورتين بعدّاد واحد", () => shot("real", "nimg/i5", { n: 3, k: "n:i5" }, ["nimg/i6"]), false],
  ["🚩 العدّاد يقفز (+2)", () => shot("real", "nimg/i7", { n: 4, k: "n:i7" }), false],
  ["📸 صورة سلايد/ملزمة (hubpicd)", () => shot("real", "hubpicd/h1", { n: 3, k: "h:h1" }), true],
  ["📸 الصورة رقم 60 باليوم", async () => { await seedRL("real", 59, H); return shot("real", "nimg/i60", { n: 60, k: "n:i60" }); }, true],
  ["🚩 الصورة رقم 61 بنفس اليوم", () => shot("real", "nimg/i61", { n: 61, k: "n:i61" }), false],
  ["🚩 تصفير العدّاد قبل ما تمر 24 ساعة", () => shot("real", "nimg/i62", { reset: true, k: "n:i62" }), false],
  ["📸 بعد 24 ساعة العدّاد يرجع 1", async () => { await seedRL("real", 60, 25 * H); return shot("real", "nimg/i63", { reset: true, k: "n:i63" }); }, true],
  ["🚩 طالب ينتظر الموافقة يكتب عدّاد", () => setDoc(doc(db("pend"), RL("pend")), { t: serverTimestamp(), n: 1, k: "n:p" }), false],
  ["صاحب صلاحية المحاضرات يرفع بدون عدّاد", () => setDoc(doc(db("aca"), "nimg/a1"), { d: IMG, uid: "aca", lec: "L1", at: serverTimestamp() }), true],
  ["الكادر يرفع بدون عدّاد", () => setDoc(doc(db("boss"), "hubpicd/b1"), { d: IMG, uid: "boss" }), true],
  ["📝 ملاحظة طالب عادية (كلشي شغّال)", () => contrib("real", "n1"), true],
  ["📝 ملاحظة طالب بيها 4 صور (مثل قبل)", async () => { await admin(async (x) => { for (const k of ["x1", "x2", "x3", "x4"]) await setDoc(doc(x, `nimg/${k}`), { d: IMG, uid: "real", lec: "L1", at: Timestamp.now() }); });
    return setDoc(doc(db("real"), "lectures/L1/contribs/n4"), { type: "note", title: "", body: "", url: "", uid: "real", authorName: "زينب علي حسين", subgroup: "A3", likes: [], createdAt: serverTimestamp(), imgs: ["x1", "x2", "x3", "x4"] }); }, true],
  ["🚨 زر «رفع الطلاب» مطفي: الطالب ما يرفع صورة", async () => { await emg({ up: true }); await seedRL("real", 1, H); return shot("real", "nimg/f1", { n: 2, k: "n:f1" }); }, false],
  ["🚨 زر «رفع الطلاب» مطفي: الطالب ما ينشر ملاحظة", () => contrib("real", "n2"), false],
  ["🚨 زر «رفع الطلاب» مطفي: الطالب ما يعدّل ملاحظته", () => updateDoc(doc(db("real"), "lectures/L1/contribs/c1"), { body: "تعديل" }), false],
  ["🚨 زر «رفع الطلاب» مطفي: الكادر يرفع عادي", () => setDoc(doc(db("boss"), "hubpicd/b2"), { d: IMG, uid: "boss" }), true],
  ["🚨 زر «التسجيل» مطفي: حساب جديد ما يسجّل", async () => { await emg({ up: false, reg: true }); return newUser("new1"); }, false],
  ["زر «التسجيل» رجع: حساب جديد يسجّل", async () => { await emg({ up: false, reg: false }); return newUser("new2"); }, true],
  ["✏️ الطالب المقبول يعدّل ملاحظته", () => updateDoc(doc(db("real"), "lectures/L1/contribs/c1"), { body: "تعديل" }), true],
  ["🔔 الطالب المقبول يسجّل جهازه للإشعارات", () => setDoc(doc(db("real"), "users/real/tokens/t1"), { at: serverTimestamp(), ua: "t" }), true],
  ["👀 الطالب المقبول يعلّم تبليغ مقروء", () => setDoc(doc(db("real"), "users/real/reads/a1"), { at: serverTimestamp(), ack: true }), true],
  ["🚫 المرفوض ما يسجّل جهاز للإشعارات", () => setDoc(doc(db("rej"), "users/rej/tokens/t1"), { at: serverTimestamp(), ua: "t" }), false],
  ["🚫 المرفوض ما يكتب «مقروء»", () => setDoc(doc(db("rej"), "users/rej/reads/a1"), { at: serverTimestamp() }), false],
  ["🚫 المرفوض ما يعدّل مساهماته القديمة", () => updateDoc(doc(db("rej"), "lectures/L1/contribs/c2"), { body: "تخريب" }), false],
  ["المرفوض يمسح مساهمته القديمة (مثل قبل)", () => deleteDoc(doc(db("rej"), "lectures/L1/contribs/c2")), true],
  ["🚫 المرفوض ما يمسح حسابه ويرجع طلب جديد", () => deleteDoc(doc(db("rej"), "users/rej")), false],
  ["الطالب العادي يمسح حسابه (مثل قبل)", () => deleteDoc(doc(db("pend"), "users/pend")), true],
];
let pass = 0, fail = 0;
for (const [name, fn, want] of CASES) {
  let got = true; try { await fn(); } catch (e) { got = false; if (want) console.log("   ↳", String(e.message || e).split("\n")[0].slice(0, 160)); }
  const ok = got === want; ok ? pass++ : fail++;
  console.log(`${ok ? "✅" : "❌"} ${name} — ${got ? "انقبل" : "انرفض"}`);
}
console.log(`\nv6.7: ${pass}/${CASES.length}`);
await env.cleanup();
if (fail) process.exit(1);
