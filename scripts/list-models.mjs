/* ==========================================================================
   Lists the chat models your Groq key can use right now, so you can pick
   current ones for GROQ_CHAT_MODELS in .env.   Run:  npm run models
   ========================================================================== */
import { readFileSync, existsSync } from "node:fs";

// Minimal .env reader (no dependencies)
if (existsSync(".env")) {
  for (const line of readFileSync(".env", "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

if (!process.env.GROQ_API_KEY) {
  console.error("✖ GROQ_API_KEY is missing. Copy .env.example to .env and paste your key.");
  process.exit(1);
}

const res = await fetch("https://api.groq.com/openai/v1/models", {
  headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` }
});
if (!res.ok) {
  console.error(`✖ Groq answered HTTP ${res.status}. ${res.status === 401 ? "The key looks wrong." : await res.text()}`);
  process.exit(1);
}
const { data } = await res.json();
const chat = data
  .filter((m) => m.active !== false && !/whisper|tts|guard|embed|playai|distil|orpheus|safeguard/i.test(m.id) && (m.context_window || 0) >= 8000)
  .sort((a, b) => (b.context_window || 0) - (a.context_window || 0));

console.log("Chat models available to your key:\n");
for (const m of chat) console.log(`  ${m.id.padEnd(46)} ${m.owned_by || ""}  ctx ${m.context_window || "?"}`);
console.log("\nPick 3 (large → small) for GROQ_CHAT_MODELS in .env.");
console.log("Currently set:", process.env.GROQ_CHAT_MODELS || "(not set: using the built-in defaults)");
