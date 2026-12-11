// 🧪 قواعد v6.9 = v6.8 + 🎨 لوحة الدفعة (pix/main) + 🎆 ألعاب نارية رأس السنة (fw/{y})
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, getDocs, setDoc, updateDoc, writeBatch, serverTimestamp, Timestamp, collection, query, orderBy, limit, deleteField, getAggregateFromServer, sum, count } from "firebase/firestore";
import { readFileSync } from "node:fs";

const env = await initializeTestEnvironment({ projectId: "demo-v69",
  firestore: { rules: readFileSync(new URL("./v69.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 8080 } });
await env.clearFirestore();
const admin = async (fn) => env.withSecurityRulesDisabled(async (c) => fn(c.firestore()));
const U = (o) => ({ stage: 3, mainGroup: "A", subgroup: "A3", uniId: "", k3: "", email: "", role: "student", status: "approved", code: "", leaderOf: "", officialName: "", match: "", ...o });
const H = 3600e3, EV = "pix/main", BOARD = `${EV}/b/board`, ME = (u) => `${EV}/u/${u}`, FW = "fw/2027";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const bday = () => Math.floor((Date.now() + 10800000) / 86400000);
await admin(async (x) => {
  await setDoc(doc(x, "config/public"), { requireApproval: true, emg: {} });
  await setDoc(doc(x, "users/s1"), U({ name: "زينب علي حسين" }));
  await setDoc(doc(x, "users/s2"), U({ name: "علي كريم جاسم" }));
  await setDoc(doc(x, "users/pend"), U({ name: "طالب ينتظر الموافقة", status: "pending" }));
  await setDoc(doc(x, "users/rej"), U({ name: "طالب مرفوض نهائياً", status: "rejected" }));
  await setDoc(doc(x, "users/boss"), U({ name: "الممثل", role: "admin", code: "V1" }));
});
const db = (u) => env.authenticatedContext(u, { email: `${u}@example.com`, email_verified: true }).firestore();
const settings = (o = {}) => ({ on: true, lim: 3, cd: 2, until: Timestamp.fromMillis(Date.now() + H), by: "boss", at: serverTimestamp(), ...o });

// تلوين مربع: اللوحة (حقل واحد) + وثيقة الطالب (العدّاد + وقت المربع) بنفس الدفعة
const paint = (u, k, col, { create = false, n = 1, d, board = true, mine = true, pk, extra } = {}) => {
  const f = db(u), b = writeBatch(f);
  if (board) b.update(doc(f, BOARD), { [`c.${k}`]: col, lk: k, at: serverTimestamp(), ...(extra || {}) });
  if (mine) {
    const up = { d: d ?? bday(), n, t: serverTimestamp() };
    if (create) b.set(doc(f, ME(u)), { ...up, p: { [pk || k]: serverTimestamp() } });
    else b.update(doc(f, ME(u)), { ...up, [`p.${pk || k}`]: serverTimestamp() });
  }
  return b.commit();
};
let who = null, total = null;

const CASES = [
  ["🛠️ الممثل يفتح اللوحة (الإعدادات)", () => setDoc(doc(db("boss"), EV), settings()), true],
  ["🛠️ الممثل يجهّز اللوحة البيضاء", () => setDoc(doc(db("boss"), BOARD), { c: {}, lk: "", at: serverTimestamp() }), true],
  ["🚩 طالب يغيّر الإعدادات", () => setDoc(doc(db("s1"), EV), settings({ lim: 500, by: "s1" })), false],
  ["🚩 طالب يصفّر اللوحة", () => setDoc(doc(db("s1"), BOARD), { c: {}, lk: "", at: serverTimestamp() }), false],
  ["🎨 أول مربع (اللوحة + وثيقته بنفس الدفعة)", () => paint("s1", "5_5", 6, { create: true }), true],
  ["🚩 مربع ثاني قبل ما تخلص الثانيتين", () => paint("s1", "5_6", 6, { n: 2 }), false],
  ["— ننتظر الفاصل —", () => sleep(2300), true],
  ["🚩 مربعين بكتابة وحدة", () => paint("s1", "5_6", 6, { n: 2, extra: { "c.5_7": 6 } }), false],
  ["🚩 اللوحة بدون وثيقته", () => paint("s1", "5_6", 6, { n: 2, mine: false }), false],
  ["🚩 وثيقته بدون اللوحة", () => paint("s1", "5_6", 6, { n: 2, board: false }), false],
  ["🚩 لون 16 (ماكو)", () => paint("s1", "5_6", 16, { n: 2 }), false],
  ["🚩 لون مو رقم", () => paint("s1", "5_6", "red", { n: 2 }), false],
  ["🚩 مربع برّه اللوحة (40_1)", () => paint("s1", "40_1", 3, { n: 2 }), false],
  ["🚩 يسجّل مربع غير اللي لوّنه", () => paint("s1", "5_6", 6, { n: 2, pk: "9_9" }), false],
  ["🚩 العدّاد ما يزيد", () => paint("s1", "5_6", 6, { n: 1 }), false],
  ["🚩 يوم غير اليوم", () => paint("s1", "5_6", 6, { n: 1, d: bday() - 1 }), false],
  ["🎨 مربع ثاني", () => paint("s1", "5_6", 6, { n: 2 }), true],
  ["— ننتظر الفاصل —", () => sleep(2300), true],
  ["🎨 مربع ثالث (آخر مربع اليوم)", () => paint("s1", "6_5", 11, { n: 3 }), true],
  ["— ننتظر الفاصل —", () => sleep(2300), true],
  ["🚩 مربع رابع (الحد 3 باليوم)", () => paint("s1", "6_6", 11, { n: 4 }), false],
  ["— يوم جديد (عدّاد البارحة) —", () => admin((x) => updateDoc(doc(x, ME("s1")), { d: bday() - 1, t: Timestamp.fromMillis(Date.now() - H) })), true],
  ["🎨 أول مربع باليوم الجديد", () => paint("s1", "6_6", 11, { n: 1 }), true],
  ["🎨 طالب ثاني يلوّن فوق مربع الأول", () => paint("s2", "5_5", 2, { create: true }), true],
  ["🚩 طالب ينتظر الموافقة", () => paint("pend", "1_1", 3, { create: true }), false],
  ["🚩 حساب مرفوض", () => paint("rej", "1_1", 3, { create: true }), false],
  ["🚩 يمسح مربع (حذف الحقل)", () => updateDoc(doc(db("s2"), BOARD), { "c.6_6": deleteField(), lk: "6_6", at: serverTimestamp() }), false],
  ["👀 الطالب يشوف اللوحة", () => getDoc(doc(db("s1"), BOARD)), true],
  ["🚩 ينتظر الموافقة يشوف اللوحة", () => getDoc(doc(db("pend"), BOARD)), false],
  ["👀 يشوف عدّاده", () => getDoc(doc(db("s1"), ME("s1"))), true],
  ["🚩 يشوف وثيقة غيره (منو لوّن شنو)", () => getDoc(doc(db("s1"), ME("s2"))), false],
  ["🚩 قائمة الرسّامين", () => getDocs(collection(db("s1"), `${EV}/u`)), false],
  ["👮 الكادر: منو لوّن 5_5؟ (آخر واحد)", async () => { const s = await getDocs(query(collection(db("boss"), `${EV}/u`), orderBy("p.5_5", "desc"), limit(1))); who = s.docs[0]?.id; }, true],
  ["   ↳ الجواب: الطالب الثاني", () => { if (who !== "s2") throw new Error("got " + who); }, true],
  ["🧽 الكادر يمسح مربع", () => updateDoc(doc(db("boss"), BOARD), { "c.5_5": deleteField(), at: serverTimestamp() }), true],
  ["🛠️ الكادر يغيّر الحد اليومي", () => setDoc(doc(db("boss"), EV), settings({ lim: 20 })), true],
  ["— اللوحة تنقفل (until فات) —", () => admin((x) => updateDoc(doc(x, EV), { until: Timestamp.fromMillis(Date.now() - 1000) })), true],
  ["🚩 تلوين بعد ما انقفلت", () => paint("s2", "7_7", 4, { n: 2 }), false],
  ["🧽 الكادر يصلّح بعد القفل", () => updateDoc(doc(db("boss"), BOARD), { "c.7_7": 0, at: serverTimestamp() }), true],
  ["— الألعاب النارية: الوقت مفتوح —", () => admin((x) => setDoc(doc(x, FW), { on: true, start: Timestamp.fromMillis(Date.now() - 60e3), end: Timestamp.fromMillis(Date.now() + H), by: "boss", at: Timestamp.now() })), true],
  ["🚩 طالب يغيّر وقت الألعاب", () => setDoc(doc(db("s1"), FW), { on: true, start: Timestamp.now(), end: Timestamp.fromMillis(Date.now() + 9 * H), by: "s1", at: serverTimestamp() }), false],
  ["🛠️ الممثل يعدّل وقت الألعاب", () => setDoc(doc(db("boss"), FW), { on: true, start: Timestamp.fromMillis(Date.now() - 60e3), end: Timestamp.fromMillis(Date.now() + H), by: "boss", at: serverTimestamp() }), true],
  ["🎆 أول صواريخه (10)", () => setDoc(doc(db("s1"), `${FW}/u/s1`), { t: 10, at: serverTimestamp() }), true],
  ["🚩 تحديث قبل 50 ثانية", () => updateDoc(doc(db("s1"), `${FW}/u/s1`), { t: 20, at: serverTimestamp() }), false],
  ["🚩 301 صاروخ بمرة", () => setDoc(doc(db("s2"), `${FW}/u/s2`), { t: 301, at: serverTimestamp() }), false],
  ["🎆 300 صاروخ", () => setDoc(doc(db("s2"), `${FW}/u/s2`), { t: 300, at: serverTimestamp() }), true],
  ["🚩 يكتب صواريخ غيره", () => updateDoc(doc(db("s2"), `${FW}/u/s1`), { t: 99, at: serverTimestamp() }), false],
  ["— فاتت 50 ثانية —", () => admin((x) => updateDoc(doc(x, `${FW}/u/s1`), { at: Timestamp.fromMillis(Date.now() - 60e3) })), true],
  ["🚩 العدد ينزل", () => updateDoc(doc(db("s1"), `${FW}/u/s1`), { t: 5, at: serverTimestamp() }), false],
  ["🚩 يقفز أكثر من 300", () => updateDoc(doc(db("s1"), `${FW}/u/s1`), { t: 311, at: serverTimestamp() }), false],
  ["🎆 تحديث (40)", () => updateDoc(doc(db("s1"), `${FW}/u/s1`), { t: 40, at: serverTimestamp() }), true],
  ["👀 مجموع الدفعة بقراءة وحدة", async () => { const s = await getAggregateFromServer(collection(db("s2"), `${FW}/u`), { n: sum("t"), c: count() }); total = s.data(); }, true],
  ["   ↳ المجموع 340 من 2", () => { if (total?.n !== 340 || total?.c !== 2) throw new Error(JSON.stringify(total)); }, true],
  ["🚩 ينتظر الموافقة يطلق", () => setDoc(doc(db("pend"), `${FW}/u/pend`), { t: 5, at: serverTimestamp() }), false],
  ["— الوقت خلص —", () => admin((x) => updateDoc(doc(x, FW), { end: Timestamp.fromMillis(Date.now() - 1000) })), true],
  ["🚩 إطلاق بعد ما خلص الوقت", () => setDoc(doc(db("boss"), `${FW}/u/boss`), { t: 5, at: serverTimestamp() }), false],
];

let pass = 0, fail = 0;
for (const [name, fn, want] of CASES) {
  let got = true; try { await fn(); } catch (e) { got = false; if (want) console.log("   ↳", String(e.message || e).split("\n")[0].slice(0, 160)); }
  const ok = got === want; ok ? pass++ : fail++;
  console.log(`${ok ? "✅" : "❌"} ${name} — ${got ? "انقبل" : "انرفض"}`);
}
console.log(`\nv6.9: ${pass}/${CASES.length}`);
await env.cleanup();
if (fail) process.exit(1);
