# CS Technologies website

Modern course website for CS Technologies (Islamabad), "Indigo Orbit" theme, with an AI course advisor (RAG chatbot, added in a later phase).
Full specification: `CS_Technologies_Master_Prompt.md`.

## Progress

| Phase | Status |
|---|---|
| 1. Foundation (design tokens, header/footer, theme toggle, home page) | Done |
| 2. Graphics & motion (network canvas, terminal, marquee, counters, reveal, spotlight, magnetic buttons) | Done |
| 3. Data & courses pages (courses, course detail, schedule) | Done |
| 4. Admissions, about, contact, 404 (forms via Netlify Forms) | Done |
| 5. RAG backend (Groq, BM25 retrieval, model fallback chain, streaming) | Done |
| 6. Chat widget (streaming, markdown, sources, Urdu/RTL, page context) | Done |
| 7. QA & polish | Next |

## Run locally

Double-click `index.html` to open the site; every page works straight from disk.
For the chatbot (Phase 5+) you'll run `netlify dev`. A simple local server also works:

```bash
cd CS-Technologies
python3 -m http.server 5500
# open http://localhost:5500
```

## Structure

```
index.html · courses.html · course.html · schedule.html · admissions.html · about.html · contact.html · 404.html
data/site-data.js        all courses, batches, trainers, FAQ (edit courses here)
js/layout.js             shared header, menu, loader, footer, icons, logo
js/cs-core.js            shared helpers + the reusable course card
js/pages/*.js            page logic (courses filters, course detail, schedule, admissions/about/contact)
js/forms.js              form validation + Netlify Forms submit
js/chat/chat-widget.js   CS Assistant chat window (streams from /api/chat)
js/chat/markdown.js      safe markdown (marked + DOMPurify, built-in fallback)
css/   tokens.css · base.css · layout.css · components.css · animations.css · orbit.css (theme + loader)
js/    main.js · effects/network-canvas.js · effects/spotlight.js · effects/magnetic.js
assets/favicon.svg
```

Change colours, fonts and spacing only in `css/tokens.css`.

## Editing courses

All course content lives in `data/site-data.js`. Add, edit or remove a course there and every page
(and, later, the chatbot) updates. To add a government-sponsored programme, add a course with
`"type": "government"` once its details are confirmed.

## Forms

The admission and contact forms use Netlify Forms (no backend). After deploying, submissions appear in
Netlify > your site > Forms, where you can turn on email notifications. Opened from disk, forms run in
preview mode and nothing is sent.

## Chatbot backend (RAG)

```
netlify/functions/chat.mjs   POST /api/chat: validate → retrieve → prompt → Groq → stream (SSE)
netlify/lib/text.mjs         tokenizer, stop words, Roman Urdu synonyms, language detection
netlify/lib/retriever.mjs    BM25 search + boosts (named course, page course, free, government)
netlify/lib/prompt.mjs       system prompt: answer only from context, reply in the user's language
netlify/lib/llm.mjs          Groq fallback chain (timeout, 429 cooldown, static fallback)
netlify/lib/guardrails.mjs   input limits, history cleaning, rate limit, injection detection
netlify/lib/index-data.mjs   GENERATED search index (npm run ingest)
scripts/ingest.mjs           builds the index from data/site-data.js
scripts/test-rag.mjs         34 tests, no key needed (mock Groq server)
scripts/list-models.mjs      lists the Groq models your key can use
```

### Run it on your Mac

1. Install Node.js 20+ (https://nodejs.org) and the Netlify CLI: `npm install -g netlify-cli`
2. In this folder: `cp .env.example .env`, then open `.env` and paste your Groq key after `GROQ_API_KEY=`
3. Check models: `npm run models` (put 3 current ones in `GROQ_CHAT_MODELS`)
4. Run tests: `npm run test:rag`
5. Start the site with the chatbot: `npm run dev` → http://localhost:8888
6. Try the API directly:

```bash
curl -N -X POST http://localhost:8888/api/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"CCNA ki fee kitni hai?"}'
```

After editing `data/site-data.js`, run `npm run ingest` (Netlify does this automatically on deploy).
