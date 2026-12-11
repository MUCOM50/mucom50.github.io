// فحص «دماغ» المساعد الذكي (js/aibrain.js) بدون نت: node tests/ai/brain.test.mjs
import assert from "node:assert/strict";
const mem = {}; globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => (mem[k] = String(v)), removeItem: (k) => delete mem[k] };
const B = await import("../../js/aibrain.js");
let pass = 0; const t = async (n, f) => { await f(); pass++; console.log("✓", n); };

await t("intent", () => {
  assert.equal(B.intentOf("شوكت امتحاني الجاي؟"), "plat");
  assert.equal(B.intentOf("اشرحلي mechanism of inflammation ببساطة"), "study");
  assert.equal(B.intentOf("شكد درجتي بالفارما؟"), "grades");
  assert.equal(B.intentOf("درجاتي بال pathology"), "grades");
  assert.equal(B.intentOf("سويلي 5 أسئلة MCQ عن hemolytic anemia"), "study");
  assert.equal(B.intentOf("شنو الفرق بين type 1 و type 2 hypersensitivity"), "study");
  assert.equal(B.intentOf("وين محاضرات Hematology؟"), "mix");
});
const lecs = [
  { id: "a1", title: "Hemolytic anemia I", section: "Hematology", subjName: "Pathology", kind: "theory", number: 3, topics: ["hereditary spherocytosis", "G6PD"] },
  { id: "a2", title: "Acute inflammation", section: "Inflammation", subjName: "Pathology", kind: "theory", number: 1 },
  { id: "a3", title: "Beta blockers", section: "ANS", subjName: "Pharmacology", kind: "theory", number: 5 },
  { id: "a4", title: "Iron deficiency anemia", section: "Hematology", subjName: "Pathology", kind: "theory", number: 2 }
];
await t("pickLecs ranks by title/topics", () => {
  const r = B.pickLecs(lecs, "اشرحلي G6PD deficiency hemolytic");
  assert.equal(r[0].id, "a1");
  assert.ok(!r.find((x) => x.id === "a3"));
  assert.equal(B.pickLecs(lecs, "Hematology lec 2")[0].id, "a4");
  assert.deepEqual(B.pickLecs(lecs, "شنو"), []);
});
await t("excerpt keeps relevant parts within budget", () => {
  const txt = "# Intro\nanemia basics\n\n" + Array.from({ length: 40 }, (_, i) => `# Part ${i}\n${i === 33 ? "G6PD deficiency causes Heinz bodies and bite cells" : "filler text ".repeat(30)}`).join("\n");
  const x = B.excerpt(txt, "G6PD bite cells", 1500);
  assert.ok(x.length <= 1600 && x.includes("Heinz") && x.startsWith("# Intro"));
});
await t("answer cache", () => {
  const k = B.ansKey("اشرحلي  G6PD!", "a1");
  assert.equal(B.ansGet(localStorage, k), null);
  B.ansPut(localStorage, k, "x".repeat(60));
  assert.equal(B.ansGet(localStorage, B.ansKey("اشرحلي g6pd", "a1")), "x".repeat(60));
  assert.equal(B.ansGet(localStorage, B.ansKey("اشرحلي g6pd", "a2")), null);
});
const J = (o, s = 200) => ({ ok: s < 300, status: s, json: async () => o, body: null });
await t("gemGen: falls to next model on 503, sends thinking on top of max", async () => {
  const seen = [];
  const f = async (url, opt) => { const b = JSON.parse(opt.body); seen.push([url.match(/models\/([^:]+)/)[1], b.generationConfig]); return seen.length === 1 ? J({ error: { message: "overloaded" } }, 503) : J({ candidates: [{ content: { parts: [{ text: "thinking…", thought: true }, { text: "الجواب" }] }, finishReason: "STOP" }] }); };
  const r = await B.gemGen("KEY12345678", "gemini-flash-latest", { contents: [], generationConfig: { maxOutputTokens: 1000 } }, { think: 500, fetchImpl: f });
  assert.equal(r.text, "الجواب"); assert.equal(r.model, "gemini-flash-lite-latest"); assert.equal(r.cut, false);
  assert.equal(seen[0][1].maxOutputTokens, 1500); assert.equal(seen[0][1].thinkingConfig.thinkingBudget, 500);
});
await t("gemGen: retries without thinking on 400, flags MAX_TOKENS", async () => {
  const seen = [];
  const f = async (url, opt) => { const b = JSON.parse(opt.body); seen.push(b.generationConfig); return b.generationConfig.thinkingConfig ? J({ error: { message: "bad thinking" } }, 400) : J({ candidates: [{ content: { parts: [{ text: "نص" }] }, finishReason: "MAX_TOKENS" }] }); };
  const r = await B.gemGen("KEYxyz000000", "gemini-2.5-flash", { contents: [], generationConfig: { maxOutputTokens: 800 } }, { think: 0, fetchImpl: f });
  assert.equal(r.text, "نص"); assert.equal(r.cut, true); assert.equal(seen.length, 2); assert.equal(seen[1].maxOutputTokens, 800);
});
await t("gemGen: bad key stops at once (no model loop)", async () => {
  let n = 0; const f = async () => { n++; return J({ error: { message: "API key not valid" } }, 400); };
  await assert.rejects(B.gemGen("BADKEY000000", "gemini-flash-latest", { contents: [], generationConfig: {} }, { fetchImpl: f }), /API key/);
  assert.equal(n, 1);
});
await t("gemGen: 429 cools the model so next call skips it", async () => {
  const order = [];
  const f = async (url) => { const m = url.match(/models\/([^:]+)/)[1]; order.push(m); return m === "gemini-flash-latest" ? J({ error: { message: "quota exceeded" } }, 429) : J({ candidates: [{ content: { parts: [{ text: "ok" }] } }] }); };
  await B.gemGen("COOLKEY11111", "gemini-flash-latest", { contents: [], generationConfig: {} }, { fetchImpl: f });
  order.length = 0;
  await B.gemGen("COOLKEY11111", "gemini-flash-latest", { contents: [], generationConfig: {} }, { fetchImpl: f });
  assert.equal(order[0], "gemini-flash-lite-latest");
});
await t("gemGen: streaming shows text as it comes and skips thoughts", async () => {
  const enc = new TextEncoder(), chunks = [
    `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: "plan", thought: true }] } }] })}\n`,
    `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: "هلا " }] } }] })}\n`,
    `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text: "بيك" }] }, finishReason: "STOP" }] })}\n`];
  const f = async () => ({ ok: true, status: 200, body: new ReadableStream({ start(c) { chunks.forEach((x) => c.enqueue(enc.encode(x))); c.close(); } }) });
  const seen = []; const r = await B.gemGen("STREAMKEY000", "gemini-flash-latest", { contents: [], generationConfig: {} }, { onText: (x) => seen.push(x), fetchImpl: f });
  assert.equal(r.text, "هلا بيك"); assert.deepEqual(seen, ["هلا ", "هلا بيك"]);
});
await t("gemGen: hung request times out and moves on", async () => {
  const P = await import("../../js/aiproviders.js");
  const real = globalThis.fetch; let n = 0;
  globalThis.fetch = (url, opt) => { n++; if (n === 1) return new Promise((_, rej) => opt.signal.addEventListener("abort", () => rej(Object.assign(new Error("aborted"), { name: "AbortError" })))); return Promise.resolve(J({ candidates: [{ content: { parts: [{ text: "وصل" }] } }] })); };
  try { const r = await B.gemGen("TIMEKEY00000", "gemini-flash-latest", { contents: [], generationConfig: {} }, { ms: 300 }); assert.equal(r.text, "وصل"); assert.equal(n, 2); }
  finally { globalThis.fetch = real; }
  assert.ok(P.tfetch);
});
console.log(`\n${pass} فحص نجح`);
