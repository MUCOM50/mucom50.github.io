// فحص نماذج المزوّدين المسحوبة (Groq / Cerebras) بدون نت: node tests/ai/providers.test.mjs
import assert from "node:assert/strict";
const mem = {}; globalThis.localStorage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => (mem[k] = String(v)), removeItem: (k) => delete mem[k] };
const P = await import("../../js/aiproviders.js");
const G = "https://api.groq.com/openai/v1/chat/completions";
assert.equal(P.liveModel("llama-3.3-70b-versatile"), "openai/gpt-oss-120b");
assert.equal(P.liveModel("openai/gpt-oss-120b"), "openai/gpt-oss-120b");
assert.deepEqual(P.oaiBody(G, "llama-3.3-70b-versatile", 20), { model: "openai/gpt-oss-120b", max_tokens: 532, reasoning_effort: "low" });
assert.deepEqual(P.oaiBody("https://api.cerebras.ai/v1/chat/completions", "llama-3.3-70b", 700), { model: "gpt-oss-120b", max_tokens: 1212, reasoning_effort: "low" });
assert.deepEqual(P.oaiBody("https://api.mistral.ai/v1/chat/completions", "mistral-small-latest", 700), { model: "mistral-small-latest", max_tokens: 700 });
assert.equal(P.PRESETS.groq.model, "openai/gpt-oss-120b");
let sent; globalThis.fetch = async (u, o) => { sent = JSON.parse(o.body); return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: '{"ok":true}', reasoning: "thinking…" } }] }) }; };
const t = await P.callProvider({ kind: "openai", url: G, key: "K", model: "llama-3.3-70b-versatile" }, { text: "x", json: true, max: 700 });
assert.equal(t, '{"ok":true}'); assert.equal(sent.model, "openai/gpt-oss-120b"); assert.equal(sent.reasoning_effort, "low"); assert.equal(sent.max_tokens, 1212);
console.log("✓ retired Groq/Cerebras models map to their replacement; gpt-oss gets low reasoning and room for the answer");
