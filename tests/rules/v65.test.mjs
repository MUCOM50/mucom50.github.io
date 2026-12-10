// 🧪 قواعد v6.5 = v6.4 + 🎄 الكرة باسم الطالب الحقيقي بس («مجهول» انشال) — مقتطف حرفي (v65.rules)
//    نفس حالات v6.4، والكرات صارت بأسماء أصحابها، وحالات جديدة للاسم.
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc, getDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp, arrayUnion, collection, addDoc } from "firebase/firestore";
import { readFileSync } from "node:fs";

const env = await initializeTestEnvironment({ projectId: "demo-v65",
  firestore: { rules: readFileSync(new URL("./v65.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 8080 } });
await env.clearFirestore();
const admin = async (fn) => env.withSecurityRulesDisabled(async (c) => fn(c.firestore()));
const NM = "زينب علي حسين", IMG = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD";
await admin(async (db) => {
  await setDoc(doc(db, "config/public"), { requireApproval: true });
  await setDoc(doc(db, "users/a3"), { name: NM, officialName: NM, role: "student", status: "approved", mainGroup: "A", subgroup: "A3" });
  await setDoc(doc(db, "users/b1"), { name: "حسين كاظم", role: "student", status: "approved", mainGroup: "B", subgroup: "B1" });
  await setDoc(doc(db, "users/pend"), { name: "طالب ينتظر", role: "student", status: "pending", mainGroup: "A", subgroup: "A1" });
  await setDoc(doc(db, "users/boss"), { name: "الممثل", role: "admin", status: "approved", mainGroup: "A", subgroup: "A3" });
  await setDoc(doc(db, "lectures/L1"), { title: "Acute inflammation", kind: "theory", subject: "patho", target: "all", links: [] });
  for (const i of [1, 2, 3, 4, 5]) await setDoc(doc(db, `nimg/i${i}`), { d: IMG, uid: "a3", lec: "L1", at: new Date() });
});
const db = (u) => env.authenticatedContext(u, { email: `${u}@example.com`, email_verified: true }).firestore();
const a3 = db("a3"), b1 = db("b1"), pend = db("pend"), boss = db("boss");
const note = (o = {}) => ({ type: "note", title: "", body: "", url: "", uid: "a3", authorName: NM, subgroup: "A3", likes: [], createdAt: serverTimestamp(), ...o });
const C = (c, d) => addDoc(collection(c, "lectures/L1/contribs"), d);
const orn = (u, o = {}) => ({ u, n: "", w: "عيد سعيد للدفعة 🎄", k: 2, c: 3, at: Date.now(), ...o });
async function hang(c, u, e, { marker = true, union = true } = {}) {
  let cur; await admin(async (x) => { const s = await getDoc(doc(x, "xmas/tree")); cur = s.exists() ? s.data().o : null; });
  const b = writeBatch(c);
  b.set(doc(c, "xmas/tree"), { o: union ? arrayUnion(e) : [...(cur || []), e] }, { merge: true });
  if (marker) b.set(doc(c, `xmas/tree/by/${u}`), { at: serverTimestamp() });
  await b.commit();
}
const CASES = [
  ["ملاحظة نص بس (مثل قبل)", () => C(a3, note({ body: "Vascular changes أول شي" })), true],
  ["ملاحظة بصورة وحدة img (مثل قبل) — وبدون نص صارت مقبولة", () => C(a3, note({ img: "i1" })), true],
  ["ملاحظة بأربع صور imgs بدون نص", () => C(a3, note({ imgs: ["i1", "i2", "i3", "i4"] })), true],
  ["ملاحظة بصورتين + نص", () => C(a3, note({ imgs: ["i1", "i2"], body: "ركز على هالسلايدين" })), true],
  ["🚩 خمس صور", () => C(a3, note({ imgs: ["i1", "i2", "i3", "i4", "i5"] })), false],
  ["🚩 صورة مو موجودة بـ nimg", () => C(a3, note({ imgs: ["i1", "zzz"] })), false],
  ["🚩 img و imgs سوا", () => C(a3, note({ img: "i1", imgs: ["i2"] })), false],
  ["🚩 imgs فارغة", () => C(a3, note({ imgs: [] })), false],
  ["🚩 ملاحظة فارغة (لا نص ولا رابط ولا صورة)", () => C(a3, note()), false],
  ["🚩 طالب ينتظر الموافقة يضيف ملاحظة بصور", () => C(pend, note({ uid: "pend", authorName: "طالب ينتظر", subgroup: "A1", imgs: ["i1"] })), false],
  ["🚩 باسم طالب ثاني", () => C(a3, note({ authorName: "حسين كاظم", imgs: ["i1"] })), false],
  ["🎄 أول كرة على الشجرة (تنخلق) ويا العلامة — بأول اسمين", () => hang(a3, "a3", orn("a3", { n: "زينب علي" })), true],
  ["🎄 كرة طالب ثاني (arrayUnion) باسمه", () => hang(b1, "b1", orn("b1", { n: "حسين كاظم" })), true],
  ["🚩 كرة مجهولة (بدون اسم)", async () => { await admin(async (x) => setDoc(doc(x, "users/e6"), { name: "رقية ماجد", role: "student", status: "approved", mainGroup: "B", subgroup: "B3" })); return hang(db("e6"), "e6", orn("e6")); }, false],
  ["🚩 اسم فراغ بس", () => hang(db("e6"), "e6", orn("e6", { n: " " })), false],
  ["🚩 ثلاث أسماء (مو أول اسم ولا أول اسمين)", () => hang(db("e6"), "e6", orn("e6", { n: "رقية ماجد كاظم" })), false],
  ["🎄 نفس الطالب بأول اسمين بعد ما انرفض", () => hang(db("e6"), "e6", orn("e6", { n: "رقية ماجد" })), true],
  ["🎄 أول اسمين من الاسم الرسمي (والمكتوب كلمة وحدة)", async () => { await admin(async (x) => setDoc(doc(x, "users/f7"), { name: "مصطفى", officialName: "مصطفى حيدر عباس", role: "student", status: "approved", mainGroup: "A", subgroup: "A6" })); return hang(db("f7"), "f7", orn("f7", { n: "مصطفى حيدر" })); }, true],
  ["🎄 اسم بيه فراغات زايدة", async () => { await admin(async (x) => setDoc(doc(x, "users/g8"), { name: "  نور   هادي  كريم ", role: "student", status: "approved", mainGroup: "B", subgroup: "B5" })); return hang(db("g8"), "g8", orn("g8", { n: "نور هادي" })); }, true],
  ["🚩 نفس الطالب يعلّق كرة ثانية", () => hang(a3, "a3", orn("a3", { n: "زينب علي", w: "مرة ثانية" })), false],
  ["🚩 كرة بدون العلامة", async () => { await admin(async (x) => setDoc(doc(x, "users/e5"), { name: "مريم", role: "student", status: "approved", mainGroup: "B", subgroup: "B2" })); return hang(db("e5"), "e5", orn("e5", { n: "مريم" }), { marker: false }); }, false],
  ["🚩 طالب ينتظر الموافقة يعلّق (حتى باسمه)", () => hang(pend, "pend", orn("pend", { n: "طالب ينتظر" })), false],
  ["🚩 كرة باسم مو اسمه", async () => { await admin(async (x) => setDoc(doc(x, "users/c2"), { name: "علي حسن", role: "student", status: "approved", mainGroup: "C", subgroup: "C2" })); return hang(db("c2"), "c2", orn("c2", { n: "زينب" })); }, false],
  ["🎄 كرة باسمه الأول", () => hang(db("c2"), "c2", orn("c2", { n: "علي" })), true],
  ["🚩 كرة بـ uid غيره", async () => { await admin(async (x) => setDoc(doc(x, "users/d4"), { name: "سارة", role: "student", status: "approved", mainGroup: "D", subgroup: "D4" })); return hang(db("d4"), "d4", orn("a3", { n: "سارة" })); }, false],
  ["🚩 أمنية أطول من 90 حرف", () => hang(db("d4"), "d4", orn("d4", { n: "سارة", w: "ا".repeat(91) })), false],
  ["🚩 شكل كرة غلط (k=9)", () => hang(db("d4"), "d4", orn("d4", { n: "سارة", k: 9 })), false],
  ["🚩 وقت قديم (أكثر من ربع ساعة)", () => hang(db("d4"), "d4", orn("d4", { n: "سارة", at: Date.now() - 3600e3 })), false],
  ["🚩 حقل زايد بالكرة", () => hang(db("d4"), "d4", { ...orn("d4", { n: "سارة" }), x: 1 }), false],
  ["🚩 طالب يمسح كرة غيره (يكتب القائمة من جديد)", async () => { let o; await admin(async (x) => { o = (await getDoc(doc(x, "xmas/tree"))).data().o; }); const b = writeBatch(db("d4")); b.set(doc(db("d4"), "xmas/tree"), { o: [...o.slice(1), orn("d4", { n: "سارة" })] }); b.set(doc(db("d4"), "xmas/tree/by/d4"), { at: serverTimestamp() }); return b.commit(); }, false],
  ["🚩 علامة بدون كرة", () => setDoc(doc(db("d4"), "xmas/tree/by/d4"), { at: serverTimestamp() }), false],
  ["🚩 طالب يمسح الشجرة", () => deleteDoc(doc(a3, "xmas/tree")), false],
  ["الطالب يقرا الشجرة", () => getDoc(doc(a3, "xmas/tree")), true],
  ["🚩 زائر (طالب ينتظر) يقرا الشجرة", () => getDoc(doc(pend, "xmas/tree")), false],
  ["الكادر يشيل كرة", async () => { let o; await admin(async (x) => { o = (await getDoc(doc(x, "xmas/tree"))).data().o; }); return updateDoc(doc(boss, "xmas/tree"), { o: o.filter((e) => e.u !== "b1") }); }, true],
  ["الكادر يمسح العلامة حتى يرجع يعلّق", () => deleteDoc(doc(boss, "xmas/tree/by/b1")), true],
  ["🎄 بعدها الطالب يرجع يعلّق", () => hang(b1, "b1", orn("b1", { n: "حسين كاظم", w: "أمنية جديدة" })), true],
  ["🚩 الطالب يمسح علامته", () => deleteDoc(doc(a3, "xmas/tree/by/a3")), false],
];
let pass = 0, fail = 0;
for (const [name, fn, want] of CASES) {
  let got = true; try { await fn(); } catch (e) { got = false; if (want) console.log("   ↳", String(e.message || e).split("\n")[0].slice(0, 160)); }
  const ok = got === want; ok ? pass++ : fail++;
  console.log(`${ok ? "✅" : "❌"} ${name} — ${got ? "انقبل" : "انرفض"}`);
}
let size; await admin(async (x) => { size = (await getDoc(doc(x, "xmas/tree"))).data().o.length; });
console.log(`الشجرة بيها ${size} كرات`);
console.log(`\nv6.5: ${pass}/${CASES.length}`);
await env.cleanup();
if (fail) process.exit(1);
