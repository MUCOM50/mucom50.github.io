// مزوّدين الذكاء الاصطناعي: Gemini + أي عدد من المزوّدين الإضافيين (config/ai → extra)
// كل مزوّد: { id, name, kind: "gemini" | "openai" | "anthropic", url, key, model, vision }
export const PRESETS = {
  groq: { name: "Groq", kind: "openai", url: "https://api.groq.com/openai/v1/chat/completions", model: "openai/gpt-oss-120b", site: "https://console.groq.com/keys", free: true },
  openrouter: { name: "OpenRouter", kind: "openai", url: "https://openrouter.ai/api/v1/chat/completions", model: "openrouter/free", site: "https://openrouter.ai/keys", free: true },
  cerebras: { name: "Cerebras", kind: "openai", url: "https://api.cerebras.ai/v1/chat/completions", model: "gpt-oss-120b", site: "https://cloud.cerebras.ai", free: true },
  mistral: { name: "Mistral", kind: "openai", url: "https://api.mistral.ai/v1/chat/completions", model: "mistral-small-latest", site: "https://console.mistral.ai/api-keys", free: true },
  openai: { name: "OpenAI (ChatGPT)", kind: "openai", url: "https://api.openai.com/v1/chat/completions", model: "gpt-4o-mini", site: "https://platform.openai.com/api-keys", free: false },
  deepseek: { name: "DeepSeek", kind: "openai", url: "https://api.deepseek.com/chat/completions", model: "deepseek-chat", site: "https://platform.deepseek.com/api_keys", free: false },
  claude: { name: "Claude (Anthropic)", kind: "anthropic", url: "https://api.anthropic.com/v1/messages", model: "claude-haiku-5-5", site: "https://console.anthropic.com/settings/keys", free: false },
  custom: { name: "مخصص (OpenAI-compatible)", kind: "openai", url: "", model: "", site: "", free: false }
};

// نماذج سحبها المزوّد ← بديلها الرسمي: الإعدادات القديمة (المساعد و Hx50) تبقى تشتغل بدون ما أحد يغيّرها
// Groq سحب llama-3.3-70b-versatile و llama-3.1-8b-instant (16 آب 2026)، و Cerebras سحب llama-3.3-70b (شباط 2026)
export const RETIRED = { "llama-3.3-70b-versatile": "openai/gpt-oss-120b", "llama-3.1-8b-instant": "openai/gpt-oss-20b", "qwen/qwen3-32b": "openai/gpt-oss-120b",
  "meta-llama/llama-4-scout-17b-16e-instruct": "openai/gpt-oss-120b", "moonshotai/kimi-k2-instruct-0905": "openai/gpt-oss-120b", "llama-3.3-70b": "gpt-oss-120b", "llama3.3-70b": "gpt-oss-120b",
  "meta-llama/llama-3.3-70b-instruct:free": "openrouter/free" };
export const liveModel = (m) => RETIRED[m] || m;
// gpt-oss «يفكر» قبل الجواب وتفكيره ينحسب من max_tokens: نخلّيه تفكير قليل ونضيف مجال فوق حد الجواب (حتى الجواب ما يطلع فارغ)
export const oaiBody = (url, model, max) => { const m = liveModel(model), oss = /gpt-oss/.test(m) && /groq\.com|cerebras\.ai/.test(String(url)); return { model: m, max_tokens: max + (oss ? 512 : 0), ...(oss ? { reasoning_effort: "low" } : {}) }; };

export const GEM_FALLBACK = ["gemini-flash-latest", "gemini-flash-lite-latest", "gemini-3.6-flash"];   // (12/13) 2.5 صار للمشاريع القديمة بس — يرجّع 404 لمفتاحنا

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

export const httpErr = (status, message) => err(status, message);
// 🔎 تفاصيل الـ 429 من Google (QuotaFailure + RetryInfo): خلص حد الدقيقة لو حد اليوم، وبعد كم ثانية يرجع — حتى ننتظر بالضبط، لا أكثر ولا أقل
export function q429(j, hdr) {
  const E = (j && j.error) || {}, D = Array.isArray(E.details) ? E.details : [], msg = String(E.message || (typeof j?.error === "string" ? j.error : "") || "");
  const ids = D.flatMap((d) => (d.violations || []).map((v) => `${v.quotaId || ""} ${v.quotaMetric || ""}`)).join(" ");
  const ri = D.find((d) => /RetryInfo/.test(d["@type"] || "") && d.retryDelay);
  let sec = ri ? parseFloat(ri.retryDelay) : NaN;
  if (!(sec >= 0)) { const m = msg.match(/retry (?:in|after) ([\d.]+)\s*s/i); if (m) sec = +m[1]; }
  if (!(sec >= 0) && hdr) { const h = parseFloat(hdr); if (h >= 0) sec = h; }   // retry-after (Groq/OpenRouter…)
  return { day: /PerDay/i.test(ids) || /per ?day|perday|daily|RPD/i.test(msg), sec: sec >= 0 ? sec : null };
}
const err = (status, message) => { const e = new Error(message); e.status = status; e.code = status === 429 ? "rate_limited" : "error"; return e; };
export const retryable = (e) => !e.status || /timeout/.test(e.message) || e.status === 429 || e.status >= 500 || e.status === 404 || /demand|overload|unavailable|not found|quota|rate|Failed to fetch|NetworkError/i.test(e.message);

// ذاكرة «الضغط»: إذا نموذج رجّع 429 نأجّله (دقيقة، أو لحد تصفير الحد اليومي) ونجرب غيره أول، حتى ما نضيع وقت الطالب على نموذج خلصان
const CK = "mucom50.aicool"; let COOL = {};
try { COOL = JSON.parse(localStorage.getItem(CK) || "{}") || {}; } catch {}
const ckey = (key, model) => String(key || "").slice(-8) + "|" + model;
export const cooled = (key, model) => (COOL[ckey(key, model)] || 0) > Date.now();
const nextPT = () => { const d = new Date(); const t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 8, 5); return t > Date.now() ? t : t + 864e5; };  // منتصف ليل كاليفورنيا تقريباً
export function cool(key, model, e) {
  const q = (e && e.q) || {}, day = q.day || /per ?day|perday|daily|RPD/i.test(String(e && e.message || ""));
  COOL[ckey(key, model)] = day ? nextPT() : Date.now() + Math.round(Math.min(90, Math.max(5, (q.sec != null ? q.sec : 60) + 1.5)) * 1000);
  for (const k in COOL) if (COOL[k] < Date.now()) delete COOL[k];
  try { localStorage.setItem(CK, JSON.stringify(COOL)); } catch {}
}
// كم باقي (ms) لحد ما النموذج يرجع (0 = جاهز)
export const coolLeft = (key, model) => Math.max(0, (COOL[ckey(key, model)] || 0) - Date.now());
export const byCool = (arr, isC) => [...arr.filter((x) => !isC(x)), ...arr.filter((x) => isC(x))];   // المؤجّل يروح للآخر، ما ينحذف

// كل محاولة إلها وقت: إذا الموديل علگ، ننتقل للي بعده بدل ما الطالب يبقى ينتظر
export const tfetch = (url, opt, ms) => { const c = new AbortController(); const t = setTimeout(() => c.abort(), ms); return fetch(url, { ...opt, signal: c.signal }).finally(() => clearTimeout(t)).catch((e) => { throw err(0, e.name === "AbortError" ? "timeout" : (e.message || "Failed to fetch")); }); };

// req: { text, system, images: [{mime, data(base64)}], json, max, temperature, history: [{role:"user"|"assistant", text}] }
export async function callProvider(p, req) {
  const { text, system = "", images = [], json = false, max = 1400, temperature = 0.4, history = [], fast = false, onText = null } = req;
  const MS = json ? 70000 : fast ? 12000 : 45000;
  if (p.kind === "gemini") {
    const parts = [{ text }, ...images.map((im) => ({ inlineData: { mimeType: im.mime, data: im.data } }))];
    const body = { contents: [...history.map((h) => ({ role: h.role === "assistant" ? "model" : "user", parts: [{ text: h.text }] })), { role: "user", parts }], generationConfig: { temperature, maxOutputTokens: max, ...(json ? { responseMimeType: "application/json" } : {}) }, ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}) };
    // fast: نطفي «التفكير» حتى الجواب يجي أسرع (المحادثة ويا المريض الافتراضي). إذا الموديل ما يقبل، نعيد بدونه
    const fastBody = fast ? { ...body, generationConfig: { ...body.generationConfig, thinkingConfig: { thinkingBudget: 0 } } } : null;
    let first;
    for (const m of byCool([p.model, ...GEM_FALLBACK.filter((x) => x !== p.model)], (m) => cooled(p.key, m))) {
      // onText: نبث الجواب كلمة كلمة (stream) حتى الطالب يشوف رد المريض يطلع فوراً
      const st = !!onText && !json;
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:${st ? "streamGenerateContent?alt=sse&" : "generateContent?"}key=${encodeURIComponent(p.key)}`;
      const post = (b) => tfetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }, MS);
      let r, j = {};
      try {
        r = await post(fastBody || body);
        if (!r.ok && fastBody && r.status === 400) r = await post(body);
        if (r.ok && st && r.body) {
          const rd = r.body.getReader(), dec = new TextDecoder(); let buf = "", out = "";
          const stall = () => new Promise((_, rej) => setTimeout(() => rej(err(0, "timeout")), 15000));
          for (;;) {
            const { done, value } = await Promise.race([rd.read(), stall()]);
            if (done) break;
            buf += dec.decode(value, { stream: true });
            let i; while ((i = buf.indexOf("\n")) >= 0) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
              if (!line.startsWith("data:")) continue;
              try { const d = JSON.parse(line.slice(5)); const t = ((d.candidates || [])[0]?.content?.parts || []).map((x) => x.text || "").join(""); if (t) { out += t; try { onText(out); } catch {} } } catch {} }
          }
          if (out.trim()) return out.trim();
          throw err(0, "empty stream");
        }
        j = await r.json().catch(() => ({}));
      } catch (e) { if (!first) first = e; if (!retryable(e)) throw e; if (e.status === 429) cool(p.key, m, e); continue; }
      if (r.ok) return ((j.candidates || [])[0]?.content?.parts || []).map((x) => x.text || "").join("").trim();
      const e = err(r.status, String((j.error && j.error.message) || r.status)); if (!first) first = e;
      if (r.status === 429) { e.q = q429(j); cool(p.key, m, e); }
      else if (r.status === 404) cool(p.key, m, { q: { day: true } });   // النموذج مو متوفر لهالمفتاح: لا نعيده لحد باچر
      if (!retryable(e)) throw e;
    }
    throw first;
  }
  if (p.kind === "anthropic") {
    const content = [...images.map((im) => ({ type: "image", source: { type: "base64", media_type: im.mime, data: im.data } })), { type: "text", text }];
    const r = await tfetch(p.url || PRESETS.claude.url, { method: "POST", headers: { "content-type": "application/json", "x-api-key": p.key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
      body: JSON.stringify({ model: p.model, max_tokens: max, temperature, ...(system ? { system } : {}), messages: [...history.map((h) => ({ role: h.role === "assistant" ? "assistant" : "user", content: h.text })), { role: "user", content }] })  }, MS);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = err(r.status, String((j.error && (j.error.message || j.error.type)) || r.status)); if (r.status === 429) e.q = q429(j, r.headers.get("retry-after")); throw e; }
    const t = (j.content || []).map((x) => x.text || "").join("").trim();
    return json ? t.replace(/^```(?:json)?\s*|\s*```$/g, "") : t;
  }
  // OpenAI-compatible
  const user = images.length && p.vision ? [{ type: "text", text }, ...images.map((im) => ({ type: "image_url", image_url: { url: `data:${im.mime};base64,${im.data}` } }))] : text;
  const messages = [...(system ? [{ role: "system", content: system }] : []), ...history.map((h) => ({ role: h.role === "assistant" ? "assistant" : "user", content: h.text })), { role: "user", content: user }];
  const call = async (rf) => {
    const r = await tfetch(p.url, { method: "POST", headers: { Authorization: `Bearer ${p.key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ ...oaiBody(p.url, p.model, max), messages, temperature, ...(rf ? { response_format: { type: "json_object" } } : {}) })  }, MS);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = err(r.status, String((j.error && (j.error.message || j.error)) || r.status)); if (r.status === 429) e.q = q429(j, r.headers.get("retry-after")); throw e; }
    return ((j.choices || [])[0]?.message?.content || "").trim();
  };
  let t; try { t = await call(json); } catch (e) { if (json && e.status === 400) t = await call(false); else throw e; }
  return json ? t.replace(/^```(?:json)?\s*|\s*```$/g, "") : t;
}

// 🚦 ضغط؟ (حد، مشغول، مهلة، شبكة متقطعة) — هذا ينتظر ويعيد؛ غيره (مفتاح غلط، طلب مرفوض) يفشل فوراً
export const busyErr = (e) => !!e && !e.offline && (e.status === 429 || e.status === 503 || e.status === 500 || e.status === 529 || (!e.status && /timeout|Failed to fetch|NetworkError|empty/i.test(String(e.message || ""))) || /overload|unavailable|demand|exhausted|rate.?limit|quota|high load|busy/i.test(String(e.message || "")));
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// fn تنعاد لحد ما تنجح أو يخلص الوقت: الانتظار = أقرب نموذج يرجع (soon) لو تضاعف (3، 6، 12…) + شوية عشوائي حتى الطلبة ما يرجعون كلهم بنفس اللحظة
export async function withWait(fn, { maxWait = 60000, onWait = null, soon = null, offline = () => false } = {}) {
  const t0 = Date.now();
  for (let n = 1; ; n++) {
    try { return await fn(n); }
    catch (e) {
      if (!busyErr(e) || offline()) throw e;
      const left = maxWait - (Date.now() - t0); if (left < 2500) throw e;
      const s = soon ? await Promise.resolve(soon()).catch(() => null) : null;
      const ms = Math.min(left - 800, Math.max(2000, s ? s + 300 : Math.min(30000, 3000 * 2 ** (n - 1))) + Math.random() * 1600);
      try { onWait && onWait({ n, ms: Math.round(ms) }); } catch {}
      await sleep(ms);
    }
  }
}

// يجرب المزوّدين بالترتيب؛ إذا واحد مضغوط أو خلص حده ينتقل للي بعده
export async function callChain(list, req, onUsed) {
  return withWait(() => callChain0(list, req, onUsed), { maxWait: req.maxWait ?? (req.json ? 45000 : 40000), onWait: req.onWait,
    soon: () => { const L = list.filter((p) => !(req.images || []).length || p.vision); const v = L.map((p) => (p.kind === "gemini" ? Math.min(...[p.model, ...GEM_FALLBACK].map((m) => coolLeft(p.key, m))) : coolLeft(p.key, p.model))); return v.length && v.every((x) => x > 0) ? Math.min(...v) : null; } });
}
async function callChain0(list, req, onUsed) {
  const need = (req.images || []).length > 0;
  const L = list.filter((p) => !need || p.vision);
  if (!L.length) throw err(0, need ? "no-vision" : "no-provider");
  let first;
  for (const p of byCool(L, (p) => p.kind === "gemini" ? [p.model, ...GEM_FALLBACK].every((m) => cooled(p.key, m)) : cooled(p.key, p.model))) {
    try { const t = await callProvider(p, req); if (onUsed) onUsed(p); return t; }
    catch (e) { if (!first || (!busyErr(first) && busyErr(e))) first = e; if (e.status === 429 && p.kind !== "gemini") cool(p.key, p.model, e); if (!retryable(e) && L.length === 1) throw e; console.warn(`${p.name} فشل:`, e.message); }
  }
  throw first;
}
