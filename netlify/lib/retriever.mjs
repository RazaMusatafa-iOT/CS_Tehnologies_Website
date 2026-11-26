/* ==========================================================================
   Retriever: BM25 keyword search + synonym expansion + metadata boosts.
   Free, fast and accurate for a small, structured knowledge base.
   ========================================================================== */
import INDEX from "./index-data.mjs";
import { expandQuery, rawTokens } from "./text.mjs";

const K1 = 1.5;
const B = 0.75;

function idf(term) {
  const { N, df } = INDEX.stats;
  const n = df[term] || 0;
  return Math.log(1 + (N - n + 0.5) / (n + 0.5));
}

function bm25(chunk, terms) {
  const { avgdl } = INDEX.stats;
  let score = 0;
  for (const t of terms) {
    const f = chunk.tf[t];
    if (!f) continue;
    score += idf(t) * (f * (K1 + 1)) / (f + K1 * (1 - B + B * (chunk.len / avgdl)));
  }
  return score;
}

/* Which course ids does the query mention directly? ("ccna", "az-104", "az104", "ceh") */
function mentionedCourses(query) {
  const toks = new Set(rawTokens(query).flatMap((t) => [t, t.replace(/-/g, "")]));
  const expanded = new Set(expandQuery(query));
  return INDEX.courseIds.filter((id) => toks.has(id) || toks.has(id.replace(/-/g, "")) || expanded.has(id));
}

/**
 * @param {string} query            user message
 * @param {object} opts
 * @param {number} opts.topK        how many chunks to return
 * @param {number} opts.minScore    drop weak matches
 * @param {string} [opts.pageCourse] course id of the page the user is on
 * @param {string} [opts.history]   recent user turns, to resolve "is ki fee?"
 */
export function retrieve(query, { topK = 5, minScore = 1.0, pageCourse = "", history = "" } = {}) {
  const terms = [...new Set(expandQuery(query))];          // count each query term once (standard BM25)
  // Light use of recent turns so follow-ups like "aur fee?" keep their subject
  const histTerms = history ? [...new Set(expandQuery(history))] : [];
  const q = new Set(terms);
  const lower = " " + query.toLowerCase() + " ";

  const wantsFree = q.has("free");
  const wantsGov = q.has("government");
  const wantsList = /\b(courses|offer|list|all|kaun ?se|konse|kon se|kaunse|options)\b/i.test(lower);
  const named = mentionedCourses(query);
  const urdu = /[\u0600-\u06FF]/.test(query);

  const scored = INDEX.chunks.map((ch) => {
    const qs = bm25(ch, terms);                              // relevance to THIS question only
    let s = qs + 0.35 * bm25(ch, histTerms);
    const m = ch.meta;
    if (m.courseId && named.includes(m.courseId)) s += 6;          // course named explicitly
    if (m.courseId && m.courseId === pageCourse) s += 4;            // user is on this course page
    if (wantsFree && m.type === "free") s += 2;
    if (wantsGov && ch.id === "info:government") s += 8;
    if (!wantsGov && /government/i.test(ch.title)) s -= 6;       // don't surface the government note for unrelated questions
    if (wantsList && m.kind === "overview") s += 9;
    if (urdu && m.kind === "overview") s += 3;                    // Urdu matching is fuzzier: keep the full course list handy
    const direct = qs + (m.courseId && named.includes(m.courseId) ? 6 : 0) + (wantsGov && ch.id === "info:government" ? 8 : 0);
    return { ch, s, direct };
  });

  scored.sort((a, b) => b.s - a.s);
  let hits = scored.filter((x) => x.s >= minScore).slice(0, topK);

  // A question in another language/script (Hindi, Arabic, Persian…) may match no English keyword:
  // give the model the course list, fees and contact info so it can still answer in that language
  if (!hits.length && /[^\u0000-\u024F\s\d.,!?'"()\-]/.test(query)) {
    hits = ["overview:courses", "info:fees", "info:contact"].map((id) => scored.find((x) => x.ch.id === id)).filter(Boolean);
  }

  // Always include the current page's course
  if (pageCourse && !hits.some((h) => h.ch.meta.courseId === pageCourse)) {
    const pc = scored.find((x) => x.ch.meta.courseId === pageCourse);
    if (pc) hits = [pc, ...hits].slice(0, topK);
  }

  return hits.map(({ ch, s, direct }) => ({
    id: ch.id, title: ch.title, text: ch.text, url: ch.meta.url,
    score: Math.round(s * 100) / 100,
    direct: Math.round(direct * 100) / 100,              // used to decide which sources to show
    page: !!pageCourse && ch.meta.courseId === pageCourse
  }));
}
