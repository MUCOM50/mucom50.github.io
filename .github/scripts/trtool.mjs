// 🌐 «ترجملي» بالتجهيز الليلي: نفس js/trcheck.js (تعليمات، تقطيع، فحص) اللي بالتلفون — aiprep.py يناديه بـ Node، بلا npm (م5) وبلا أسرار
//   echo '{"op":"check","items":[{"id","text"}],"raw":<جواب النموذج>}' | node trtool.mjs <مسار js/trcheck.js>
import { readFileSync } from "node:fs";
const T = await import("data:text/javascript;base64," + readFileSync(process.argv[2]).toString("base64"));
const q = JSON.parse(readFileSync(0, "utf8")), I = q.items || [], O = {};
if (q.op === "info") Object.assign(O, { tv: T.TV, sys: T.TSYS, rsys: T.RSYS, asys: T.ASYS });
else if (q.op === "segs") for (const x of I) { const s = T.segs(x.text); O[x.id] = { n: s.length, need: s.filter((y) => y.need).length }; }
else if (q.op === "ask") for (const x of I) O[x.id] = T.ask(x);
else if (q.op === "check") { const P = T.parse(q.raw, I.map((x) => x.id)); for (const x of I) O[x.id] = { ...T.check(x.text, P[x.id]), out: P[x.id] == null ? null : P[x.id] }; }
else if (q.op === "zinfo") Object.assign(O, { zv: T.ZV, sys: T.ZSYS, asys: T.ZASYS });   // 🧈 «الزبدة»
else if (q.op === "gist") for (const x of I) O[x.id] = T.gist(x.title, x.lines, x.z);
else throw new Error("op");
process.stdout.write(JSON.stringify(O));
