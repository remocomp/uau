// AI providers (reused from Personal Discovery). Every provider exposes the same call:
//   llm.complete({ system, user }) -> { text, tokensIn, tokensOut }
// JSON output is requested where the provider supports it.
// A QuotaError means "free allowance used up": the run stops and resumes later.

export class QuotaError extends Error {}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class OverloadedError extends Error {}

export async function withRetry(fn, label) {
  // Short waits for per-minute limits; give up (QuotaError) on daily limits.
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      return await fn();
    } catch (e) {
      const status = e.status ?? e.statusCode;
      if (!status && attempt < 2 && !(e instanceof QuotaError)) {
        // Network hiccup ("fetch failed", timeout): wait and try again.
        await sleep(10_000 * (attempt + 1));
        continue;
      }
      if (status === 429 && /limit:\s*0\b/.test(String(e.message))) {
        e.noFreeTier = true; // this model has no free allowance on this key
        throw e;
      }
      if (status === 503 || status === 500) {
        // Provider overloaded: a short pause, then give up on this model for now.
        if (attempt >= 1) throw new OverloadedError(`${label}: overloaded (${status})`);
        await sleep(10_000);
        continue;
      }
      if (status === 429) {
        const wait = Number(e.retryAfter ?? 0);
        const daily = /per.?day|daily|RPD|PerDay/i.test(String(e.message));
        if (daily || wait > 120 || attempt === 3) throw new QuotaError(`${label}: ${String(e.message).slice(0, 300)}`);
        await sleep(Math.max(wait, 15 * (attempt + 1)) * 1000);
        continue;
      }
      throw e;
    }
  }
}

class HttpError extends Error {
  constructor(status, message, retryAfter) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

export async function postJSON(url, headers, body) {
  // No request may hang the morning run: give up after 3 minutes (the retry logic treats it as a network hiccup).
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(180_000) });
  const text = await r.text();
  if (!r.ok) {
    const ra = r.headers.get("retry-after");
    let retryAfter = ra ? Number(ra) : undefined;
    const m = text.match(/retry in ([\d.]+)s/i) || text.match(/"retryDelay":\s*"(\d+)s"/);
    if (!retryAfter && m) retryAfter = Number(m[1]);
    throw new HttpError(r.status, `${r.status} ${text.slice(0, 1500)}`, retryAfter);
  }
  return JSON.parse(text);
}

// ---------------- Gemini ----------------

const GEMINI = "https://generativelanguage.googleapis.com/v1beta";

export async function geminiModels(key) {
  const r = await fetch(`${GEMINI}/models?pageSize=200`, { headers: { "x-goog-api-key": key }, signal: AbortSignal.timeout(60_000) });
  if (!r.ok) throw new Error(`Gemini: could not list models (${r.status}). Check the GEMINI_API_KEY secret.`);
  const data = await r.json();
  return (data.models || [])
    .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
    .map((m) => m.name.replace(/^models\//, ""));
}

// Pick a text model automatically: prefer "flash" class (best free-tier value),
// newest version first, skip image/audio/embedding/preview-only variants.
function rankGeminiModels(names) {
  const skip = /(image|tts|audio|live|embed|vision|robotics|computer|learnlm|aqa|veo|imagen|lyria)/i;
  const version = (n) => {
    const m = n.match(/(\d+(?:\.\d+)?)/);
    return m ? Number(m[1]) : 0;
  };
  const score = (n) =>
    (/flash/i.test(n) ? 100 : 0) + (/lite/i.test(n) ? -30 : 0) + (/preview|exp/i.test(n) ? -10 : 0) + version(n);
  return names.filter((n) => !skip.test(n)).sort((a, b) => score(b) - score(a));
}

function makeGemini(key, chosenModel, detectedModel) {
  let model = chosenModel || null;
  let candidates = null;
  const tried = [];
  // Some free models (Gemma) take neither a system instruction nor JSON mode:
  // the instructions then go at the top of the user message.
  const plain = new Set();
  const call = async (m, system, user) => {
    const compat = plain.has(m) || /gemma/i.test(m);
    const body = compat
      ? { contents: [{ role: "user", parts: [{ text: `${system}\n\n---\n\n${user}\n\nReply with the JSON only.` }] }] }
      : {
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: user }] }],
          generationConfig: { responseMimeType: "application/json" },
        };
    let data;
    try {
      data = await postJSON(`${GEMINI}/models/${m}:generateContent`, { "x-goog-api-key": key }, body);
    } catch (e) {
      if (!compat && e.status === 400 && /instruction is not enabled|not supported|JSON mode/i.test(String(e.message))) {
        plain.add(m);
        return call(m, system, user);
      }
      throw e;
    }
    const parts = data.candidates?.[0]?.content?.parts || [];
    const text = parts.filter((p) => !p.thought).map((p) => p.text || "").join("");
    if (!text) throw new Error(`Gemini returned no text (${data.candidates?.[0]?.finishReason || "unknown"})`);
    return {
      text,
      tokensIn: data.usageMetadata?.promptTokenCount ?? 0,
      tokensOut: (data.usageMetadata?.candidatesTokenCount ?? 0) + (data.usageMetadata?.thoughtsTokenCount ?? 0),
    };
  };
  const shortErr = (e) => {
    const m = String(e.message);
    const metric = (m.match(/Quota exceeded for metric: [^\s,]+/) || [])[0];
    if (metric) return metric.replace("Quota exceeded for metric: generativelanguage.googleapis.com/", "quota ");
    if (e instanceof OverloadedError) return "busy";
    return m.replace(/\s+/g, " ").slice(0, 100);
  };
  const llm = {
    name: "gemini",
    model,
    detected: null,
    tried,
    // The model the next call will try first (lets the caller size its requests).
    get next() {
      return chosenModel || candidates?.[0] || detectedModel || "";
    },
    maxInputChars: 400_000,
    async complete({ system, user }) {
      if (chosenModel) return withRetry(() => call(chosenModel, system, user), `gemini/${chosenModel}`);
      // Free allowances are per model (about 20 requests a day each), so we
      // rotate: start with the last model that worked, and when one runs out
      // or is overloaded, move on to the next model.
      if (!candidates) {
        candidates = rankGeminiModels(await geminiModels(key));
        if (detectedModel && candidates.includes(detectedModel)) candidates = [detectedModel, ...candidates.filter((c) => c !== detectedModel)];
      }
      let lastErr;
      while (candidates.length) {
        const m = candidates[0];
        try {
          const res = await withRetry(() => call(m, system, user), `gemini/${m}`);
          if (!llm.detected) llm.detected = m;
          llm.model = m;
          return res;
        } catch (e) {
          lastErr = e;
          tried.push(`${m}: ${shortErr(e)}`);
          const status = e.status ?? e.statusCode;
          const modelSpecific = status === 400 && /model|not enabled|not supported/i.test(String(e.message));
          const skip = e instanceof QuotaError || e instanceof OverloadedError || e.noFreeTier || status === 404 || status === 403 || modelSpecific;
          if (!skip) throw e; // a real error (bad request etc.)
          candidates.shift();
        }
      }
      throw new QuotaError(`Gemini: every free model is used up or busy for now (${lastErr ? shortErr(lastErr) : "none"})`);
    },
  };
  return llm;
}

// ---------------- OpenAI-compatible (Groq, OpenRouter, etc.) ----------------

function makeOpenAICompatible({ name, baseUrl, key, model, maxInputChars }) {
  if (!model) throw new Error(`${name}: choose a model in Settings`);
  return {
    name,
    model,
    maxInputChars,
    async complete({ system, user }) {
      return withRetry(async () => {
        const data = await postJSON(
          `${baseUrl.replace(/\/$/, "")}/chat/completions`,
          { authorization: `Bearer ${key}` },
          {
            model,
            messages: [
              { role: "system", content: system },
              { role: "user", content: user },
            ],
            response_format: { type: "json_object" },
          },
        );
        return {
          text: data.choices?.[0]?.message?.content ?? "",
          tokensIn: data.usage?.prompt_tokens ?? 0,
          tokensOut: data.usage?.completion_tokens ?? 0,
        };
      }, `${name}/${model}`);
    },
  };
}

// ---------------- factory ----------------

// Gemini first (free, rotates through models as each one's daily allowance runs out),
// then Groq if a GROQ_API_KEY is set. Both are free; nothing here ever pays.
export function makeLLM(env = process.env) {
  const chain = [];
  if (env.GEMINI_API_KEY) chain.push(makeGemini(env.GEMINI_API_KEY, (env.GEMINI_MODEL || "").trim(), null));
  if (env.GROQ_API_KEY)
    chain.push(
      makeOpenAICompatible({ name: "groq", baseUrl: "https://api.groq.com/openai/v1", key: env.GROQ_API_KEY, model: env.GROQ_MODEL || "openai/gpt-oss-120b", maxInputChars: 20_000 }),
    );
  if (!chain.length) return null;
  const used = [];
  return {
    get name() {
      return used.join(", ");
    },
    calls: 0,
    async complete(req) {
      let last;
      for (const p of chain) {
        if (p.dead) continue;
        try {
          const r = await p.complete(req);
          this.calls++;
          const label = `${p.name}/${p.model || "auto"}`;
          if (!used.includes(label)) used.push(label);
          return r;
        } catch (e) {
          last = e;
          if (e instanceof QuotaError) {
            p.dead = true;
            continue;
          }
          throw e;
        }
      }
      throw last instanceof QuotaError ? last : new QuotaError(String(last?.message || "no AI provider available"));
    },
  };
}
