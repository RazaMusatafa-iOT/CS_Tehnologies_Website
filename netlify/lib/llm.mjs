/* ==========================================================================
   Groq fallback chain (free API, OpenAI-compatible, streaming).
   Tries each model in GROQ_CHAT_MODELS in order. Moves to the next model on
   timeout, 429 (rate limit), 404 (model gone), 5xx, network error or an
   empty answer. A model that returned 429 is skipped for 60 s.
   If every model fails, the caller sends a static fallback message.
   ========================================================================== */

const DEFAULT_MODELS = "openai/gpt-oss-120b,qwen/qwen3.8-27b,openai/gpt-oss-20b";

/* Reasoning models think before answering. For a course advisor we want quick,
   short answers, so keep thinking low and keep the thinking out of the reply.
   Options differ per model family (see Groq "Reasoning" docs). */
function modelOptions(model) {
  if (/^openai\/gpt-oss/.test(model)) return { reasoning_effort: "low", include_reasoning: false };
  if (/^qwen\//.test(model)) return { reasoning_effort: "none" };
  return {};
}
const FIRST_BYTE_TIMEOUT_MS = 12000;
const COOLDOWN_MS = 60000;
const cooldown = new Map(); // model -> timestamp until which it is skipped (per warm instance)

export const STATIC_FALLBACK =
  "Our assistant is busy right now. Please call **051 2348287** or WhatsApp **0301 5468049**, we're happy to help!";

class ModelError extends Error {
  constructor(msg, { retryable = true, status = 0 } = {}) {
    super(msg);
    this.retryable = retryable;
    this.status = status;
  }
}

function models() {
  return (process.env.GROQ_CHAT_MODELS || DEFAULT_MODELS).split(",").map((m) => m.trim()).filter(Boolean);
}

function baseUrl() {
  return (process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1").replace(/\/$/, "");
}

/* Stream one model. Calls onToken(text) for each piece. Resolves with the full text. */
async function streamModel(model, messages, onToken, log) {
  const ctrl = new AbortController();
  let timer = setTimeout(() => ctrl.abort(), FIRST_BYTE_TIMEOUT_MS);
  let res;
  try {
    res = await fetch(baseUrl() + "/chat/completions", {
      method: "POST",
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({ model, messages, stream: true, temperature: 0.3, max_completion_tokens: 1024, ...modelOptions(model) })
    });
  } catch (err) {
    clearTimeout(timer);
    throw new ModelError(err.name === "AbortError" ? "timeout" : "network: " + err.message);
  }

  if (!res.ok) {
    clearTimeout(timer);
    const body = await res.text().catch(() => "");
    log({ model, status: res.status, ratelimitReset: res.headers.get("retry-after") || res.headers.get("x-ratelimit-reset-requests") });
    if (res.status === 429) cooldown.set(model, Date.now() + COOLDOWN_MS);
    // 401/403 = bad key: every model will fail the same way, stop the chain.
    // 400 can be one model rejecting an option, so the next model still gets a try.
    const retryable = ![401, 403].includes(res.status);
    throw new ModelError(`HTTP ${res.status} ${body.slice(0, 160)}`, { retryable, status: res.status });
  }

  // Parse the server-sent event stream: lines of "data: {json}"
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let full = "";
  let first = true;
  let inThink = false;     // drop <think>…</think> blocks if a model streams its reasoning as content
  let pending = "";
  const emit = (piece) => {
    pending += piece;
    let out = "";
    for (;;) {
      if (inThink) {
        const end = pending.indexOf("</think>");
        if (end === -1) { pending = pending.slice(-8); break; }
        pending = pending.slice(end + 8); inThink = false;
      } else {
        const startTag = pending.indexOf("<think>");
        if (startTag === -1) {
          // keep a few chars back in case a tag is split across chunks
          const safe = pending.length - 7;
          if (safe > 0) { out += pending.slice(0, safe); pending = pending.slice(safe); }
          break;
        }
        out += pending.slice(0, startTag); pending = pending.slice(startTag + 7); inThink = true;
      }
    }
    if (out) { if (!full) out = out.replace(/^\s+/, ""); if (out) { full += out; onToken(out); } }
  };
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    if (first) { clearTimeout(timer); first = false; }
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop();
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (payload === "[DONE]") continue;
      try {
        const piece = JSON.parse(payload).choices?.[0]?.delta?.content;
        if (piece) emit(piece);
      } catch { /* ignore keep-alive or partial lines */ }
    }
  }
  clearTimeout(timer);
  if (!inThink && pending) { const rest = full ? pending : pending.replace(/^\s+/, ""); if (rest) { full += rest; onToken(rest); } }
  if (!full.trim()) throw new ModelError("empty response");
  return full;
}

/**
 * Run the fallback chain.
 * @returns {Promise<{model: string|null, text: string, fallback: boolean}>}
 */
export async function chat(messages, onToken, log = () => {}) {
  if (!process.env.GROQ_API_KEY) {
    log({ error: "GROQ_API_KEY is not set" });
    onToken(STATIC_FALLBACK);
    return { model: null, text: STATIC_FALLBACK, fallback: true };
  }

  const list = models();
  const now = Date.now();
  // Models in cooldown go to the back of the line rather than being dropped
  const ordered = [...list.filter((m) => !(cooldown.get(m) > now)), ...list.filter((m) => cooldown.get(m) > now)];

  for (const model of ordered) {
    let sentAny = false;
    const t0 = Date.now();
    try {
      const text = await streamModel(model, messages, (p) => { sentAny = true; onToken(p); }, log);
      log({ model, ok: true, ms: Date.now() - t0 });
      return { model, text, fallback: false };
    } catch (err) {
      log({ model, ok: false, ms: Date.now() - t0, error: err.message });
      if (sentAny) {
        // Stream broke mid-answer: don't start a second answer, close politely
        const tail = "\n\n_(The answer was cut off. Please ask again or WhatsApp 0301 5468049.)_";
        onToken(tail);
        return { model, text: tail, fallback: true };
      }
      if (!err.retryable) break;
    }
  }

  onToken(STATIC_FALLBACK);
  return { model: null, text: STATIC_FALLBACK, fallback: true };
}
