/* ==========================================================================
   Guardrails: input validation, history cleaning, rate limiting,
   prompt-injection detection.
   ========================================================================== */

export const MAX_MESSAGE = 1000;
const MAX_TURNS = 6;
const RATE_LIMIT = 20;              // requests…
const RATE_WINDOW_MS = 10 * 60e3;   // …per 10 minutes per IP (per warm instance)
const hits = new Map();

const INJECTION = [
  /ignore (all |any |the )?(previous|prior|above|your) (instructions|rules|prompt)/i,
  /(reveal|show|print|repeat) (your|the) (system )?(prompt|instructions)/i,
  /\byou are now\b/i,
  /\b(jailbreak|dan mode|developer mode)\b/i,
  /pretend (to be|you are)/i,
  /apne (rules|instructions) (bhool|ignore)/i
];

export function stripHtml(s) {
  return String(s || "").replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}

export function validateMessage(raw) {
  const message = stripHtml(raw);
  if (!message) return { error: "Please type a question." };
  if (message.length > MAX_MESSAGE) return { error: `Please keep your question under ${MAX_MESSAGE} characters.` };
  return { message };
}

export function cleanHistory(history) {
  if (!Array.isArray(history)) return [];
  return history
    .filter((h) => h && (h.role === "user" || h.role === "assistant") && typeof h.content === "string")
    .slice(-MAX_TURNS)
    .map((h) => ({ role: h.role, content: stripHtml(h.content).slice(0, MAX_MESSAGE) }));
}

export function looksLikeInjection(message) {
  return INJECTION.some((re) => re.test(message));
}

export function rateLimited(ip) {
  const key = ip || "unknown";
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((t) => now - t < RATE_WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear(); // keep memory bounded
  return recent.length > RATE_LIMIT;
}
