// 🧪 قواعد v6.10 = v6.9 − 🧱 لوحة الدفعة (pix/main انشالت — لازم تكون مسكّرة) + 🎆 ألعاب نارية رأس السنة (fw/{y}) مثل ما هي
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, getDocs, setDoc, updateDoc, writeBatch, serverTimestamp, Timestamp, collection, query, orderBy, limit, deleteField, getAggregateFromServer, sum, count } from "firebase/firestore";
import { readFileSync } from "node:fs";

const env = await initializeTestEnvironment({ projectId: "demo-v610",
  firestore: { rules: readFileSync(new URL("./v610.rules", import.meta.url), "utf8"), host: "127.0.0.1", port: 8080 } });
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

let who = null, total = null;
// 👎 (2026-12-13) بلاغ «غلط؟» على شرح الذكاء الاصطناعي — نفس شكل «بلّغ عن خطأ» (questions، kind: report) ويا src
const FLAG = (o = {}) => ({ kind: "report", src: "ox", report: "👎 «🔎 ليش؟» غلط: Trial note", qid: "tq1", bid: "qb.path__theory__T", q: "Trial question 1",
  uid: "s1", authorName: "زينب علي حسين", status: "pending", createdAt: serverTimestamp(), ...o });
const ask = (u, o) => setDoc(doc(collection(db(u), "questions")), FLAG(o));

const CASES = [
  // 🧱 اللوحة انشالت: محد يقرا أو يكتب (ولا الممثل) — والبيانات القديمة تنمسح بحساب الخدمة بس
  ["— بيانات قديمة باللوحة —", () => admin(async (x) => { await setDoc(doc(x, EV), { on: true, lim: 3, cd: 2, until: Timestamp.fromMillis(Date.now() + H), by: "boss", at: Timestamp.now() }); await setDoc(doc(x, BOARD), { c: { "5_5": 6 }, lk: "5_5", at: Timestamp.now() }); await setDoc(doc(x, ME("s1")), { d: bday(), n: 1, t: Timestamp.now(), p: {} }); }), true],
  ["🚩 الممثل يفتح اللوحة", () => setDoc(doc(db("boss"), EV), settings()), false],
  ["🚩 طالب يلوّن", () => updateDoc(doc(db("s1"), BOARD), { "c.5_6": 6, lk: "5_6", at: serverTimestamp() }), false],
  ["🚩 طالب يشوف اللوحة", () => getDoc(doc(db("s1"), BOARD)), false],
  ["🚩 طالب يشوف عدّاده القديم", () => getDoc(doc(db("s1"), ME("s1"))), false],
  ["🚩 الممثل يشوف منو لوّن", () => getDocs(collection(db("boss"), `${EV}/u`)), false],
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
  // 👎 «غلط؟» (eli.js flagOpen) ← «المراجعة» ← «♻️ امسح الشرح» (qbank.js) — بدون أي تغيير بالقواعد
  ["👎 الطالب يبلّغ على «ليش؟»", () => ask("s1"), true],
  ["👎 بلاغ على 🧒 محطة (src: eli، المجموعة mp1)", () => ask("s1", { src: "eli", bid: "mp1", qid: "st3" }), true],
  ["👎 بلاغ على «🔁 السؤال الثاني» (src: alt)", () => ask("s1", { src: "alt", bid: "alt.path__theory__T" }), true],
  ["🚩 بلاغ باسم طالب ثاني", () => ask("s1", { authorName: "علي كريم جاسم" }), false],
  ["🚩 بلاغ بحقل زايد", () => ask("s1", { extra: 1 }), false],
  ["🚩 بلاغ أطول من 500 حرف", () => ask("s1", { report: "x".repeat(501) }), false],
  ["🚩 طالب ينتظر الموافقة يبلّغ", () => ask("pend", { uid: "pend", authorName: "طالب ينتظر الموافقة" }), false],
  ["— شرح جاهز بالليل —", () => admin((x) => setDoc(doc(x, "qbank/_eli_qb.path__theory__T"), { v: 1, items: { tq1: { t: "x", h: "h" }, tq2: { t: "y", h: "h" } } })), true],
  ["♻️ الممثل يمسح القطعة من الشرح", () => setDoc(doc(db("boss"), "qbank/_eli_qb.path__theory__T"), { v: 2, items: { tq2: { t: "y", h: "h" } } }), true],
  ["♻️ الممثل يرفع رقم نسخة المجموعة", () => setDoc(doc(db("boss"), "config/public"), { eliq: { "qb~path__theory__T": 2 } }, { merge: true }), true],
  ["🚩 الطالب يمسح شرح الدفعة", () => setDoc(doc(db("s1"), "qbank/_eli_qb.path__theory__T"), { v: 3, items: {} }), false],
  ["📊 الطالب يقرا أرقام التغطية (qbank/_eli_stats)", () => getDoc(doc(db("s1"), "qbank/_eli_stats")), true],
];

let pass = 0, fail = 0;
for (const [name, fn, want] of CASES) {
  let got = true; try { await fn(); } catch (e) { got = false; if (want) console.log("   ↳", String(e.message || e).split("\n")[0].slice(0, 160)); }
  const ok = got === want; ok ? pass++ : fail++;
  console.log(`${ok ? "✅" : "❌"} ${name} — ${got ? "انقبل" : "انرفض"}`);
}
console.log(`\nv6.10: ${pass}/${CASES.length}`);
await env.cleanup();
if (fail) process.exit(1);
