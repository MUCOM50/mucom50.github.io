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
await t("council: parse check / fix / blind", () => {
  assert.deepEqual(B.parseCheck('```json\n{"ok":true,"issues":[]}\n```'), { ok: true, issues: [] });
  const c = B.parseCheck('noise {"ok":false,"issues":[{"wrong":"G6PD is AD","right":"X-linked recessive","why":"genetics"}]} tail');
  assert.equal(c.ok, false); assert.equal(c.issues[0].right, "X-linked recessive");
  assert.equal(B.parseCheck("not json"), null);
  const orig = "x".repeat(300);
  assert.equal(B.parseFix('{"answer":"short"}', orig), null, "fix that drops most of the answer is refused");
  assert.equal(B.parseFix(JSON.stringify({ answer: "y".repeat(280), fixed: ["a"] }), orig).fixed.length, 1);
  const qs = [{ q: "1", o: ["a", "b"], a: 0 }, { q: "2", o: ["a", "b"], a: 1 }];
  assert.deepEqual(B.blindDisagree(qs, '{"answers":[0,0]}'), [-1, 0]);
  assert.equal(B.blindDisagree(qs, '{"answers":[0]}'), null);
  assert.ok(B.worthCheck("study", "z".repeat(300)) && !B.worthCheck("plat", "z".repeat(300)) && !B.worthCheck("study", "short"));
});
await t("council: checker rotates between other families (Groq, Gemma), else another Gemini model", () => {
  const g = { id: "gemini", kind: "gemini", key: "K", model: "gemini-flash-latest", name: "Gemini" }, q = { id: "x0", kind: "openai", key: "Q", model: "llama", name: "Groq" };
  assert.equal(B.pickChecker([g, q], "gemini-flash-latest").name, "Groq");
  assert.equal(B.pickChecker([g, q], "gemini-flash-latest", () => false, { n: 1 }).name, "Gemma", "rotation spreads checks over providers");
  assert.equal(B.pickChecker([g, q], "gemini-flash-latest", () => false, { n: 1 }).model, "gemma-4-31b-it");
  assert.equal(B.pickChecker([g, q], "gemini-flash-latest", (p) => p.kind === "openai").name, "Gemma");
  assert.equal(B.pickChecker([g], "gemini-flash-latest", (p) => p.model === "gemma-4-31b-it").model, "gemma-4-26b-a4b-it", "cooled Gemma skipped");
  assert.equal(B.pickChecker([g, q], "gemini-flash-latest", (p) => p.kind === "openai", { gemma: false }).model, "gemini-3.6-flash", "Gemma switched off");   // (12/13) 2.5 انسحب (404) ← 3.6-flash
  assert.equal(B.pickChecker([g], "gemma-4-31b-it").model, "gemini-3.6-flash", "Gemma never checks its own answer");
  assert.equal(B.pickChecker([g, q], "llama").name, "Gemma", "Groq never checks its own answer");
  assert.equal(B.pickChecker([g], "gemini-3.6-flash", (p) => /gemma/.test(p.model)).model, "gemini-flash-lite-latest");
  assert.equal(B.pickChecker([], "x"), null);
});
await t("Gemma: body conversion (no system field, no JSON mode, no thinking, size cap)", () => {
  const b = B.gemmaBody({ contents: [{ role: "user", parts: [{ text: "Q" }] }], systemInstruction: { parts: [{ text: "SYS" }] }, generationConfig: { temperature: 0.1, maxOutputTokens: 5000, responseMimeType: "application/json", thinkingConfig: { thinkingBudget: 9 } } });
  assert.ok(!b.systemInstruction && !b.generationConfig.responseMimeType && !b.generationConfig.thinkingConfig);
  assert.match(b.contents[0].parts[0].text, /^\[INSTRUCTIONS\]\nSYS[\s\S]*JSON only[\s\S]*Q$/);
  assert.equal(b.generationConfig.maxOutputTokens, B.GEMMA_MAX_OUT);
  assert.equal(B.gemmaBody({ contents: [{ role: "user", parts: [{ text: "x" }] }], tools: [{ google_search: {} }] }), null, "search stays on Gemini");
  const big = "z".repeat(B.GEMMA_MAX_IN);
  const h = B.gemmaBody({ contents: [{ role: "user", parts: [{ text: big }] }, { role: "model", parts: [{ text: "old answer" }] }, { role: "user", parts: [{ text: "new Q" }] }] });
  assert.equal(h.contents.length, 1, "old history dropped to fit Gemma's per-minute cap"); assert.equal(h.contents[0].parts[0].text, "new Q");
  assert.equal(B.gemmaBody({ contents: [{ role: "user", parts: [{ text: big + "z" }] }] }), null, "too big for Gemma: skip, don't waste its quota");
});
await t("Gemma: gemGen walks Gemma ids, skips a missing one and one that refuses (400)", async () => {
  const urls = []; const f = async (url, opt) => { urls.push(url); const b = JSON.parse(opt.body);
    assert.ok(!b.systemInstruction && !b.generationConfig.thinkingConfig);
    if (url.includes("gemma-4-31b")) return { ok: false, status: 404, json: async () => ({ error: { message: "not found" } }) };
    if (url.includes("gemma-4-26b")) return { ok: false, status: 400, json: async () => ({ error: { message: "bad" } }) };
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: "مرحبا" }] }, finishReason: "STOP" }] }) }; };
  const r = await B.gemGen("GEMMAKEY0000", B.GEMMA[0], { contents: [{ role: "user", parts: [{ text: "hi" }] }], systemInstruction: { parts: [{ text: "S" }] }, generationConfig: {} }, { models: B.GEMMA, think: 1024, fetchImpl: f });
  assert.equal(r.model, "gemma-3-27b-it"); assert.equal(r.text, "مرحبا"); assert.equal(urls.length, 3);
  assert.ok(urls.every((u) => /gemma/.test(u)), "Gemma path never spends Gemini quota");
});
await t("council: daily budget per device", () => {
  const b = B.councilBudget(localStorage); const n = b.left;
  b.use(); assert.equal(B.councilBudget(localStorage).left, n - 1);
});
await t("م16: قاعدة «أمانة المصطلحات» بمكان واحد — تنضاف مرة وحدة، والمراجع يفحص المرادفات", () => {
  assert.match(B.withTerms("Reply with JSON only."), /TERM FIDELITY[\s\S]*basic stain ≠ simple stain/);
  assert.equal(B.withTerms(B.withTerms("X")), B.withTerms("X"));
  assert.equal(B.withTerms("Medical terms stay — never swap a term for a «similar» word"), "Medical terms stay — never swap a term for a «similar» word");   // 🧒 SYS بيها القاعدة أصلاً
  assert.equal(B.withTerms(""), B.TERMS_RULE);
  assert.match(B.TERMS_RULE, /qualifier/); assert.match(B.TERMS_RULE, /grading/);
  assert.match(B.CHECK_SYS, /basic stain/); assert.match(B.FIX_SYS, /handout's exact wording/);
});
await t("م3: الغيابات تنجاوب بالتلفون (مو للذكاء الاصطناعي)", () => {
  assert.equal(B.intentOf("كم غياب عندي بالمختبرات؟"), "abs");
  assert.equal(B.intentOf("شكد غياباتي بال pathology"), "abs");
  assert.notEqual(B.intentOf("اشرحلي ليش يصير غياب بالوعي"), "abs");
  assert.notEqual(B.intentOf("absence seizure mechanism"), "abs");
  const a = B.absAnswer("[غيابات الطالب]\nPathology: 2 غياب — سليم، باقي 1 لـإنذار | الحدود: 3=إنذار، 5=حرمان (غير نهائي)");
  assert.match(a, /\*\*Pathology\*\*: 2 غياب — سليم/); assert.match(a, /الحدود: 3=إنذار/); assert.match(a, /🔒/);
  assert.match(B.absAnswer(""), /ماكو غيابات[\s\S]*🔒/);
});
await t("أسئلة الذكاء الاصطناعي: اللي النموذج الثاني يختلف بجوابه ينشال", () => {
  const qs = [{ a: 0 }, { a: 1 }, { a: 2 }];
  const r = B.blindKeep(qs, [-1, 3, -1]); assert.deepEqual(r.keep, [qs[0], qs[2]]); assert.equal(r.drop, 1); assert.equal(r.checked, true);
  assert.equal(B.blindKeep(qs, null).checked, false); assert.equal(B.blindKeep(qs, [-1]).keep.length, 3);
  assert.deepEqual(B.blindDisagree(qs, '{"answers":[0,2,2]}'), [-1, 2, -1]);
});
await t("📄 صفحات الملزمة: الأقرب للسؤال بترتيبها، وضمن الحد", () => {
  const P = ["Cover page", "Inflammation: acute inflammation is the early response; vascular changes first. " + "x".repeat(40), "Chronic inflammation: granuloma forms; usually caused by TB. " + "y".repeat(40), "Unrelated text about lab rules. " + "z".repeat(40)];
  const r = B.pickPages(P, "شنو granuloma بال chronic inflammation؟");
  assert.equal(r[0].p, 2); assert.ok(r.some((x) => x.p === 3)); assert.ok(r.every((x, i) => !i || r[i - 1].p < x.p), "page order kept");
  assert.equal(B.pickPages(P, "pharmacokinetics").length, 0); assert.equal(B.pickPages(null, "x").length, 0);
  assert.ok(B.pickPages(["a ".repeat(3000) + "granuloma", "granuloma " + "b ".repeat(3000)], "granuloma", 4000).reduce((n, x) => n + x.t.length, 0) <= 4000 + 6000);
  assert.equal(B.pagesText(["One", "", "Three"]), "--- page 1 ---\nOne\n\n--- page 3 ---\nThree");
});
console.log(`\n${pass} فحص نجح`);
