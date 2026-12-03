// مزوّدين الذكاء الاصطناعي: Gemini + أي عدد من المزوّدين الإضافيين (config/ai → extra)
// كل مزوّد: { id, name, kind: "gemini" | "openai" | "anthropic", url, key, model, vision }
export const PRESETS = {
  groq: { name: "Groq", kind: "openai", url: "https://api.groq.com/openai/v1/chat/completions", model: "llama-3.3-70b-versatile", site: "https://console.groq.com/keys", free: true },
  openrouter: { name: "OpenRouter", kind: "openai", url: "https://openrouter.ai/api/v1/chat/completions", model: "openrouter/free", site: "https://openrouter.ai/keys", free: true },
  cerebras: { name: "Cerebras", kind: "openai", url: "https://api.cerebras.ai/v1/chat/completions", model: "llama-3.3-70b", site: "https://cloud.cerebras.ai", free: true },
  mistral: { name: "Mistral", kind: "openai", url: "https://api.mistral.ai/v1/chat/completions", model: "mistral-small-latest", site: "https://console.mistral.ai/api-keys", free: true },
  openai: { name: "OpenAI (ChatGPT)", kind: "openai", url: "https://api.openai.com/v1/chat/completions", model: "gpt-4o-mini", site: "https://platform.openai.com/api-keys", free: false },
  deepseek: { name: "DeepSeek", kind: "openai", url: "https://api.deepseek.com/chat/completions", model: "deepseek-chat", site: "https://platform.deepseek.com/api_keys", free: false },
  claude: { name: "Claude (Anthropic)", kind: "anthropic", url: "https://api.anthropic.com/v1/messages", model: "claude-haiku-5-5", site: "https://console.anthropic.com/settings/keys", free: false },
  custom: { name: "مخصص (OpenAI-compatible)", kind: "openai", url: "", model: "", site: "", free: false }
};

const GEM_FALLBACK = ["gemini-flash-latest", "gemini-flash-lite-latest", "gemini-2.5-flash"];

// قائمة المزوّدين حسب الترتيب: Gemini، الاحتياطي القديم، بعدين الإضافيين
export function providersOf(c) {
  const out = [];
  if (c && c.key) out.push({ id: "gemini", name: "Gemini", kind: "gemini", key: c.key, model: c.model || "gemini-flash-latest", vision: true });
  if (c && c.fbKey) out.push({ id: "fb", name: (Object.values(PRESETS).find((p) => p.url === c.fbUrl) || PRESETS.groq).name, kind: "openai", url: c.fbUrl || PRESETS.groq.url, key: c.fbKey, model: c.fbModel || PRESETS.groq.model, vision: false });
  for (const [i, x] of (Array.isArray(c && c.extra) ? c.extra : []).entries()) {
    if (!x || !x.key || x.off) continue;
    const pr = PRESETS[x.preset] || PRESETS.custom;
    out.push({ id: x.id || "x" + i, name: x.name || pr.name, kind: x.kind || pr.kind, url: x.url || pr.url, key: x.key, model: x.model || pr.model, vision: !!x.vision });
  }
  return out;
}

const err = (status, message) => { const e = new Error(message); e.status = status; e.code = status === 429 ? "rate_limited" : "error"; return e; };
const retryable = (e) => !e.status || e.status === 429 || e.status >= 500 || e.status === 404 || /demand|overload|unavailable|not found|quota|rate|Failed to fetch|NetworkError/i.test(e.message);

// req: { text, system, images: [{mime, data(base64)}], json, max, temperature, history: [{role:"user"|"assistant", text}] }
export async function callProvider(p, req) {
  const { text, system = "", images = [], json = false, max = 1400, temperature = 0.4, history = [], fast = false } = req;
  if (p.kind === "gemini") {
    const parts = [{ text }, ...images.map((im) => ({ inlineData: { mimeType: im.mime, data: im.data } }))];
    const body = { contents: [...history.map((h) => ({ role: h.role === "assistant" ? "model" : "user", parts: [{ text: h.text }] })), { role: "user", parts }], generationConfig: { temperature, maxOutputTokens: max, ...(json ? { responseMimeType: "application/json" } : {}) }, ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}) };
    // fast: نطفي «التفكير» حتى الجواب يجي أسرع (المحادثة ويا المريض الافتراضي). إذا الموديل ما يقبل، نعيد بدونه
    const fastBody = fast ? { ...body, generationConfig: { ...body.generationConfig, thinkingConfig: { thinkingBudget: 0 } } } : null;
    let first;
    for (const m of [p.model, ...GEM_FALLBACK.filter((x) => x !== p.model)]) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent?key=${encodeURIComponent(p.key)}`;
      const post = (b) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
      let r = await post(fastBody || body);
      let j = await r.json().catch(() => ({}));
      if (!r.ok && fastBody && r.status === 400) { r = await post(body); j = await r.json().catch(() => ({})); }
      if (r.ok) return ((j.candidates || [])[0]?.content?.parts || []).map((x) => x.text || "").join("").trim();
      const e = err(r.status, String((j.error && j.error.message) || r.status)); if (!first) first = e;
      if (!retryable(e)) throw e;
    }
    throw first;
  }
  if (p.kind === "anthropic") {
    const content = [...images.map((im) => ({ type: "image", source: { type: "base64", media_type: im.mime, data: im.data } })), { type: "text", text }];
    const r = await fetch(p.url || PRESETS.claude.url, { method: "POST", headers: { "content-type": "application/json", "x-api-key": p.key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
      body: JSON.stringify({ model: p.model, max_tokens: max, temperature, ...(system ? { system } : {}), messages: [...history.map((h) => ({ role: h.role === "assistant" ? "assistant" : "user", content: h.text })), { role: "user", content }] }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw err(r.status, String((j.error && (j.error.message || j.error.type)) || r.status));
    const t = (j.content || []).map((x) => x.text || "").join("").trim();
    return json ? t.replace(/^```(?:json)?\s*|\s*```$/g, "") : t;
  }
  // OpenAI-compatible
  const user = images.length && p.vision ? [{ type: "text", text }, ...images.map((im) => ({ type: "image_url", image_url: { url: `data:${im.mime};base64,${im.data}` } }))] : text;
  const messages = [...(system ? [{ role: "system", content: system }] : []), ...history.map((h) => ({ role: h.role === "assistant" ? "assistant" : "user", content: h.text })), { role: "user", content: user }];
  const call = async (rf) => {
    const r = await fetch(p.url, { method: "POST", headers: { Authorization: `Bearer ${p.key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: p.model, messages, temperature, max_tokens: max, ...(rf ? { response_format: { type: "json_object" } } : {}) }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw err(r.status, String((j.error && (j.error.message || j.error)) || r.status));
    return ((j.choices || [])[0]?.message?.content || "").trim();
  };
  let t; try { t = await call(json); } catch (e) { if (json && e.status === 400) t = await call(false); else throw e; }
  return json ? t.replace(/^```(?:json)?\s*|\s*```$/g, "") : t;
}

// يجرب المزوّدين بالترتيب؛ إذا واحد مضغوط أو خلص حده ينتقل للي بعده
export async function callChain(list, req, onUsed) {
  const need = (req.images || []).length > 0;
  const L = list.filter((p) => !need || p.vision);
  if (!L.length) throw err(0, need ? "no-vision" : "no-provider");
  let first;
  for (const p of L) {
    try { const t = await callProvider(p, req); if (onUsed) onUsed(p); return t; }
    catch (e) { if (!first) first = e; if (!retryable(e) && L.length === 1) throw e; console.warn(`${p.name} فشل:`, e.message); }
  }
  throw first;
}
