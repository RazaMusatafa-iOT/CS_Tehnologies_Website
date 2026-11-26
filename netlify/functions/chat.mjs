/* ==========================================================================
   POST /api/chat  — CS Technologies RAG chatbot endpoint (Netlify Function)

   Request JSON:  { "message": "...", "history": [{role, content}], "pageContext": "ccna" }
   Response:      text/event-stream with events
                    sources  {"sources":[{title,url}]}
                    token    {"t":"..."}            (many)
                    done     {"model":"...","fallback":false}
                    error    {"error":"..."}

   Flow: validate → retrieve (BM25) → build prompt → Groq fallback chain → stream
   ========================================================================== */
import { retrieve } from "../lib/retriever.mjs";
import { buildMessages } from "../lib/prompt.mjs";
import { chat } from "../lib/llm.mjs";
import { validateMessage, cleanHistory, looksLikeInjection, rateLimited } from "../lib/guardrails.mjs";
import INDEX from "../lib/index-data.mjs";

const json = (status, body, headers) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });

function corsHeaders(req) {
  const origin = req.headers.get("origin") || "";
  const allowed = (process.env.ALLOWED_ORIGIN || "").split(",").map((s) => s.trim()).filter(Boolean);
  let self = "";
  try { self = new URL(req.url).origin; } catch { /* keep empty */ }
  // Allowed: the site itself (browsers send Origin even on same-site POSTs), listed origins, localhost for `netlify dev`
  const ok = !origin || origin === self || allowed.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  return ok ? { "Access-Control-Allow-Origin": origin || "*", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Allow-Methods": "POST, OPTIONS", Vary: "Origin" } : null;
}

export default async (req, context) => {
  const cors = corsHeaders(req);
  if (!cors) return json(403, { error: "Origin not allowed." });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json(405, { error: "Use POST." }, cors);

  let body;
  try { body = await req.json(); } catch { return json(400, { error: "Send JSON: {\"message\": \"...\"}" }, cors); }

  const v = validateMessage(body.message);
  if (v.error) return json(400, { error: v.error }, cors);

  const ip = context?.ip || req.headers.get("x-nf-client-connection-ip") || "unknown";
  if (rateLimited(ip)) {
    return json(429, { error: "You've sent a lot of questions. Please wait a few minutes, or WhatsApp 0301 5468049." }, cors);
  }

  const message = v.message;
  const history = cleanHistory(body.history);
  const pageCourse = typeof body.pageContext === "string" && INDEX.courseIds.includes(body.pageContext) ? body.pageContext : "";
  const pageChunk = pageCourse ? INDEX.chunks.find((c) => c.id === "course:" + pageCourse) : null;

  const hits = retrieve(message, {
    topK: Number(process.env.RAG_TOP_K) || 5,
    minScore: Number(process.env.RAG_MIN_SCORE) || 1.0,
    pageCourse,
    history: history.filter((h) => h.role === "user").slice(-2).map((h) => h.content).join(" ")
  });

  const messages = buildMessages({
    message,
    history,
    hits,
    pageCourseTitle: pageChunk ? pageChunk.title : "",
    injectionSuspected: looksLikeInjection(message)
  });

  // Unique, linkable sources for the chips under the answer
  const seen = new Set();
  // Only chunks that match THIS question (not just earlier turns) become source chips,
  // so off-topic or refused questions don't show unrelated links.
  const sources = hits.filter((h) => (h.direct >= 2.5 || h.page) && h.url && !seen.has(h.url) && seen.add(h.url))
    .slice(0, 3).map((h) => ({ title: h.title, url: h.url }));

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event, data) => controller.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      try {
        send("sources", { sources });
        const result = await chat(messages, (t) => send("token", { t }), (entry) => console.log("[chat]", JSON.stringify(entry)));
        send("done", { model: result.model, fallback: result.fallback });
      } catch (err) {
        console.error("[chat] unexpected", err);
        send("error", { error: "Something went wrong. Please try again, or WhatsApp 0301 5468049." });
      } finally {
        controller.close();
      }
    }
  });

  return new Response(stream, {
    status: 200,
    headers: { ...cors, "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive" }
  });
};

export const config = { path: "/api/chat" };
