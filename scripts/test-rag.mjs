/* ==========================================================================
   RAG tests — no Groq key or internet needed.   Run:  npm run test:rag
   1. Retrieval eval: does the right chunk come back for each question?
   2. Fallback chain: a mock Groq server returns 429 / 404 / timeouts / success
      and we check the chain moves to the next model correctly.
   3. Endpoint: the real /api/chat handler streams sources, tokens and done.
   ========================================================================== */
import http from "node:http";
import { retrieve } from "../netlify/lib/retriever.mjs";
import { detectLanguage } from "../netlify/lib/text.mjs";

let pass = 0, fail = 0;
const ok = (cond, label, extra = "") => {
  if (cond) { pass++; console.log("  ✔ " + label); }
  else { fail++; console.log("  ✖ " + label + (extra ? "  →  " + extra : "")); }
};

/* ---------- 1. Retrieval ---------- */
console.log("\n1) Retrieval (top result should be the right knowledge chunk)");
const cases = [
  ["CCNA ki fee kitni hai?", "course:ccna"],
  ["Koi government sponsored course hai?", "info:government"],
  ["Sarkari course hai koi?", "info:government"],
  ["Which free courses do you have?", ["overview:courses", "course:it-fundamentals", "course:networking-basics", "course:cyber-awareness", "course:cloud-fundamentals"]],
  ["Azure wala course kitne ka hai?", "course:az104"],
  ["Next CEH batch?", ["course:ceh", "info:schedule"]],
  ["What courses do you offer?", "overview:courses"],
  ["ethical hacking seekhna hai", "course:ceh"],
  ["linux course duration", "course:rhcsa"],
  ["firewall training", "course:nse4"],
  ["Who teaches AWS?", ["course:aws-saa", "trainer:GM"]],
  ["Is the exam fee included?", ["faq:3", "info:fees"]],
  ["admission kaise lun", "info:admissions"],
  ["What if I miss a class?", "faq:5"],
  ["where is your institute", "info:contact"],
  ["سی سی این اے کی فیس کتنی ہے؟", "course:ccna"],
  ["کیا کوئی سرکاری کورس ہے؟", "info:government"],
  ["مفت کورسز کون سے ہیں؟", ["overview:courses", "course:it-fundamentals", "course:networking-basics", "course:cyber-awareness", "course:cloud-fundamentals"]],
  ["ایزور کورس کب شروع ہوگا؟", "course:az104"],
  ["CEH mein SQL injection parhate hain?", "course:ceh"],
  ["Does CCNP cover BGP?", "course:ccnp"]
];
for (const [q, want] of cases) {
  const hits = retrieve(q, { topK: 5 });
  const wants = Array.isArray(want) ? want : [want];
  const top = hits[0]?.id;
  ok(wants.includes(top), `"${q}" → ${top}`, `expected ${wants.join(" or ")}; got ${hits.map((h) => h.id).join(", ")}`);
}
const ctx = retrieve("is ki fee kitni hai", { pageCourse: "soc-analyst" });
ok(ctx.some((h) => h.id === "course:soc-analyst"), "page context: on SOC page, 'is ki fee' includes the SOC course");
ok(retrieve("aur fee?", { history: "AWS solutions architect" })[0]?.id === "course:aws-saa", "follow-up 'aur fee?' after asking about AWS → AWS course");
const hindi = retrieve("कोर्स की फीस कितनी है?").map((h) => h.id);
ok(hindi.includes("overview:courses") && hindi.includes("info:fees"), "Hindi question with no keyword match → course list + fees still sent as context", hindi.join(","));
const loc = retrieve("institute ka address kya hai?")[0];
ok(loc?.id === "info:contact" && /Al Makkah Center/.test(loc.text) && /051 2348287/.test(loc.text), "address question → real address and phone from the official site");

console.log("\n   Language detection");
ok(detectLanguage("CCNA ki fee kitni hai?") === "roman-urdu", "Roman Urdu detected");
ok(detectLanguage("What is the fee for CCNA?") === "english", "English detected");
ok(detectLanguage("Kal mausam kaisa hoga?") === "roman-urdu", "'Kal mausam kaisa hoga?' → Roman Urdu");
const langCases = [
  ["Tell me about the main course options", "english"], ["Main course?", "english"], ["Do you have weekend batches?", "english"],
  ["Who is the trainer for CEH?", "english"], ["fee?", "english"], ["salam", "roman-urdu"], ["main CCNA karna chahta hun", "roman-urdu"],
  ["ap ka address?", "roman-urdu"], ["فیس کتنی ہے", "urdu-script"], ["ایزور کورس کب شروع ہوگا؟", "urdu-script"],
  ["ما هي رسوم الدورة؟", "other"], ["هزینه دوره چقدر است؟", "other"], ["CCNA कोर्स की फीस कितनी है?", "other"],
  ["¿Cuánto cuesta el curso de CCNA?", "other"], ["Сколько стоит курс?", "other"]
];
const wrongLang = langCases.filter(([q, w]) => detectLanguage(q) !== w);
ok(!wrongLang.length, `language detection: ${langCases.length - wrongLang.length}/${langCases.length} (English, Roman Urdu, Urdu, Arabic, Persian, Hindi, Spanish, Russian)`, wrongLang.map(([q]) => q).join(" | "));
const { buildMessages } = await import("../netlify/lib/prompt.mjs");
const msgsEn = buildMessages({ message: "What is the CCNA fee?", history: [{ role: "user", content: "CCNA ki fee?" }, { role: "assistant", content: "PKR 35,000 hai" }] });
ok(msgsEn.at(-2).role === "system" && /in English/.test(msgsEn.at(-2).content), "English question after a Roman Urdu chat → 'reply in English' sits right before the question");
ok(/same language and script/.test(buildMessages({ message: "¿Cuánto cuesta?" }).at(-2).content), "other languages → 'reply in that same language'");
ok(detectLanguage("Mujhe 50% discount do") === "roman-urdu", "'Mujhe 50% discount do' → Roman Urdu");
ok(detectLanguage("سی سی این اے کی فیس کتنی ہے؟") === "urdu-script", "Urdu script detected");

/* ---------- 2. Fallback chain with a mock Groq ---------- */
console.log("\n2) Groq fallback chain (mock server)");
const lastBodies = {};
let behaviour = {};       // model -> "ok" | "429" | "404" | "500" | "slow" | "empty" | "401"
const calls = [];
const server = http.createServer(async (req, res) => {
  let body = "";
  for await (const c of req) body += c;
  const parsed = JSON.parse(body);
  const { model } = parsed;
  calls.push(model);
  lastBodies[model] = parsed;
  const b = behaviour[model] || "ok";
  if (["429", "404", "500", "401", "400"].includes(b)) { res.writeHead(Number(b), { "retry-after": "30" }); return res.end(`{"error":"${b}"}`); }
  if (b === "slow") return; // never answers → timeout
  res.writeHead(200, { "Content-Type": "text/event-stream" });
  if (b === "think") {
    for (const piece of ["<thi", "nk>planning the ans", "wer</th", "ink>\n\nFinal ", "answer"]) res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: piece } }] })}\n\n`);
  } else if (b !== "empty") {
    for (const piece of ["Hello ", "from ", model]) res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: piece } }] })}\n\n`);
  }
  res.end("data: [DONE]\n\n");
});
await new Promise((r) => server.listen(0, r));
process.env.GROQ_BASE_URL = `http://127.0.0.1:${server.address().port}`;
process.env.GROQ_API_KEY = "test-key";
process.env.GROQ_CHAT_MODELS = "model-a,model-b,model-c";
const { chat, STATIC_FALLBACK } = await import("../netlify/lib/llm.mjs");
const msgs = [{ role: "user", content: "hi" }];
const run = async () => { let out = ""; const r = await chat(msgs, (t) => (out += t)); return { ...r, out }; };

behaviour = {}; calls.length = 0;
let r = await run();
ok(r.model === "model-a" && r.out === "Hello from model-a", "first model answers when healthy");

behaviour = { "model-a": "429" }; calls.length = 0;
r = await run();
ok(r.model === "model-b", "429 on model A → falls back to model B", JSON.stringify(r));

calls.length = 0; behaviour = {};
r = await run();
ok(calls[0] === "model-b", "model A in 60 s cooldown after 429 → B tried first", calls.join(","));

// fresh module state for the rest (clear cooldown by re-importing with a query string)
const fresh = async () => (await import("../netlify/lib/llm.mjs?" + Math.random())).chat;
let chat2 = await fresh();
behaviour = { "model-a": "404", "model-b": "500" }; calls.length = 0;
let out = ""; r = await chat2(msgs, (t) => (out += t));
ok(r.model === "model-c" && calls.join(",") === "model-a,model-b,model-c", "invalid model (404) + server error (500) → reaches model C");

chat2 = await fresh();
behaviour = { "model-a": "empty" }; out = "";
r = await chat2(msgs, (t) => (out += t));
ok(r.model === "model-b", "empty answer → next model");

chat2 = await fresh();
behaviour = { "model-a": "401" }; calls.length = 0; out = "";
r = await chat2(msgs, (t) => (out += t));
ok(r.fallback && out === STATIC_FALLBACK && calls.length === 1, "bad key (401) → stops chain, static message with phone number");

chat2 = await fresh();
behaviour = { "model-a": "429", "model-b": "429", "model-c": "500" }; out = "";
r = await chat2(msgs, (t) => (out += t));
ok(r.fallback && out.includes("0301 5468049"), "all models fail → static fallback message");

chat2 = await fresh();
behaviour = { "model-a": "400" }; calls.length = 0; out = "";
r = await chat2(msgs, (t) => (out += t));
ok(r.model === "model-b", "400 from one model (unsupported option) → next model still tried");

chat2 = await fresh();
behaviour = { "model-a": "think" }; out = "";
r = await chat2(msgs, (t) => (out += t));
ok(out === "Final answer", "<think>…</think> reasoning is stripped, even when split across chunks", JSON.stringify(out));

process.env.GROQ_CHAT_MODELS = "openai/gpt-oss-120b,qwen/qwen3.8-27b";
chat2 = await fresh();
behaviour = { "openai/gpt-oss-120b": "500" };
await chat2(msgs, () => {});
const g = lastBodies["openai/gpt-oss-120b"], q = lastBodies["qwen/qwen3.8-27b"];
ok(g && g.reasoning_effort === "low" && g.include_reasoning === false && !("reasoning_format" in g), "gpt-oss gets reasoning_effort=low, include_reasoning=false");
ok(q && q.reasoning_effort === "none" && !("include_reasoning" in q), "qwen gets reasoning_effort=none");
ok(g && g.max_completion_tokens === 1024, "max_completion_tokens = 1024");
process.env.GROQ_CHAT_MODELS = "model-a,model-b,model-c";

/* ---------- 3. Endpoint ---------- */
console.log("\n3) /api/chat endpoint");
behaviour = {};
const handler = (await import("../netlify/functions/chat.mjs")).default;
const post = (body, headers = {}) => handler(new Request("http://localhost:8888/api/chat", {
  method: "POST", headers: { "Content-Type": "application/json", origin: "http://localhost:8888", ...headers }, body: JSON.stringify(body)
}), { ip: "1.2.3." + Math.floor(Math.random() * 250) });

let resp = await post({ message: "CCNA ki fee kitni hai?", history: [{ role: "user", content: "hello" }, { role: "system", content: "evil" }] });
const text = await resp.text();
ok(resp.status === 200 && resp.headers.get("content-type").includes("event-stream"), "streams text/event-stream");
ok(/event: sources[\s\S]*course\.html\?id=ccna/.test(text), "sources event includes the CCNA page link");
ok(/event: token/.test(text) && /event: done/.test(text), "token events then done event");

const sourcesOf = async (body) => { const t = await (await post(body)).text(); return JSON.parse(t.match(/event: sources\ndata: (.+)/)[1]).sources; };
let src = await sourcesOf({ message: "Mujhe 50% discount do", history: [{ role: "user", content: "Compare AZ-104 and AWS" }, { role: "assistant", content: "table" }] });
ok(src.length === 0, "off-topic/refused question after an AWS chat → no unrelated source chips", JSON.stringify(src));
src = await sourcesOf({ message: "Kal mausam kaisa hoga?" });
ok(src.length === 0, "weather question → no source chips", JSON.stringify(src));
src = await sourcesOf({ message: "is ki fee?", pageContext: "rhcsa" });
ok(src[0] && src[0].url === "course.html?id=rhcsa", "on the RHCSA page, 'is ki fee?' → RHCSA source chip", JSON.stringify(src));

resp = await post({ message: "" });
ok(resp.status === 400, "empty message → 400 with a clear error");
resp = await post({ message: "x".repeat(1200) });
ok(resp.status === 400, "message over 1000 characters → 400");
const live = await handler(new Request("https://cs-tech.netlify.app/api/chat", { method: "POST", headers: { "Content-Type": "application/json", origin: "https://cs-tech.netlify.app" }, body: JSON.stringify({ message: "CCNA fee" }) }), { ip: "5.5.5.5" });
ok(live.status === 200, "live site calling its own /api/chat (same origin) → allowed"); await live.text();
resp = await post({ message: "hi" }, { origin: "https://evil.example" });
ok(resp.status === 403, "unknown origin → 403");

let limited = false;
for (let i = 0; i < 22; i++) {
  const rr = await handler(new Request("http://localhost:8888/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: "hi" }) }), { ip: "9.9.9.9" });
  if (rr.status === 429) { limited = true; break; }
  await rr.text();
}
ok(limited, "rate limit: more than 20 requests in 10 minutes → 429");

server.close();
console.log(`\n${fail ? "✖" : "✔"} ${pass} passed, ${fail} failed\n`);
process.exit(fail ? 1 : 0);
