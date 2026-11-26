/* ==========================================================================
   RAG ingest: data/site-data.js  →  netlify/lib/index-data.mjs
   Builds text chunks (one per course, batch, trainer, FAQ + institute info)
   and BM25 statistics. No API key needed.
   Run:  npm run ingest      (also runs automatically on every Netlify deploy)
   ========================================================================== */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { tokenize } from "../netlify/lib/text.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const started = Date.now();

/* ---- Load the same data file the website uses ---- */
const src = readFileSync(join(root, "data/site-data.js"), "utf8");
const assign = src.search(/^window\.CS_DATA\s*=/m);   // the real assignment, not the mention in the header comment
const start = src.indexOf("{", assign);
const end = src.lastIndexOf("}");
let data;
try {
  data = JSON.parse(src.slice(start, end + 1));
} catch (err) {
  console.error("✖ data/site-data.js is not valid JSON inside window.CS_DATA = {...}.");
  console.error("  Check for trailing commas, single quotes or comments inside the braces.");
  console.error("  " + err.message);
  process.exit(1);
}

const inst = data.institute;
const money = (n) => (n ? `PKR ${Number(n).toLocaleString("en-US")}` : "Free");
const fmtDate = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const typeLabel = { paid: "paid certification course", free: "free course", government: "government-sponsored programme" };
const statusLabel = { open: "open for admission", upcoming: "upcoming (next batch to be announced)", closed: "closed", filling: "filling fast" };

const chunks = [];
const add = (id, title, text, meta) => chunks.push({ id, title, text: text.replace(/\s+/g, " ").trim(), meta });

/* ---- One chunk per course (everything a visitor might ask) ---- */
for (const c of data.courses) {
  const batches = data.batches.filter((b) => b.courseId === c.id);
  const batchText = batches.length
    ? "Upcoming batches: " + batches.map((b) => `${fmtDate(b.start)} (${b.days}, ${b.time}, ${b.kind}, ${statusLabel[b.status] || b.status})`).join("; ") + "."
    : "No batch date is scheduled yet; visitors can register interest to be notified.";
  const feeText = c.fee.amount
    ? `Course fee: ${money(c.fee.amount)}. One-time registration fee: ${money(inst.registrationFee)}, so the total to start is ${money(c.fee.amount + inst.registrationFee)}.${c.fee.note ? " " + c.fee.note + "." : ""}`
    : "Fee: free (no course fee and no registration fee).";
  add(`course:${c.id}`, c.title, `
    ${c.title} (course id: ${c.id}) is a ${typeLabel[c.type]} in the ${c.track} track at CS Technologies.
    Level: ${c.level}. Duration: ${c.duration}. Mode: ${c.mode}.
    ${feeText}
    ${c.trainer ? "Trainer: " + c.trainer + "." : ""}
    ${c.exam ? "Exam: " + c.exam + "." : "No vendor exam; students get a CS Technologies certificate of completion."}
    Status: ${statusLabel[c.status] || c.status}.
    Summary: ${c.short} ${c.description}
    What you'll learn: ${(c.highlights || []).join("; ")}.
    ${c.outline ? "Official course outline (modules): " + c.outline.map((m, i) => `Module ${i + 1}: ${m.module}${m.topics ? " (" + m.topics + ")" : ""}`).join("; ") + "." : ""}
    Who can join: ${c.eligibility}
    ${batchText}
    How to register: ${c.registration.details}
  `, { type: c.type, track: c.track, courseId: c.id, kind: "course", url: `course.html?id=${c.id}` });
}

/* ---- Overview chunk: answers "what courses do you offer?" and comparisons ---- */
const byType = (t) => data.courses.filter((c) => c.type === t);
const listLine = (c) => `${c.title} (${c.track}, ${c.level}, ${c.duration}, ${money(c.fee.amount)}${c.trainer ? ", trainer " + c.trainer : ""})`;
add("overview:courses", "All courses", `
  CS Technologies offers ${byType("paid").length} paid certification courses, ${byType("free").length} free courses and
  ${byType("government").length ? byType("government").length + " government-sponsored programmes" : "no government-sponsored programmes at the moment"}.
  Tracks: Networking, Cyber Security, Cloud Computing.
  Paid certification courses: ${byType("paid").map(listLine).join("; ")}.
  Free courses: ${byType("free").map(listLine).join("; ")}.
  Beginner-friendly starting points: ${data.courses.filter((c) => c.level === "Beginner" && c.type === "paid").map((c) => c.title).join(", ")}.
`, { type: "all", kind: "overview", url: "courses.html" });

/* ---- Government programmes (explicit, so the bot never invents one) ---- */
const gov = byType("government");
add("info:government", "Government-sponsored programmes", gov.length
  ? `Government-sponsored programmes currently listed: ${gov.map(listLine).join("; ")}.`
  : `CS Technologies currently has no government-sponsored, government-funded or sarkari programmes and no scholarships listed.
     When a sponsored programme opens it will be listed on the Courses page under Government-sponsored.
     Visitors can ask to be notified on WhatsApp ${inst.whatsappDisplay}. Free alternatives: ${byType("free").map((c) => c.title).join(", ")}.`,
  { type: "government", kind: "info", url: "courses.html?type=government" });

/* ---- Batches ---- */
add("info:schedule", "Upcoming batches", "Upcoming batch schedule: " + data.batches.map((b) => {
  const c = data.courses.find((x) => x.id === b.courseId);
  return `${b.label}: starts ${fmtDate(b.start)}, ${b.days}, ${b.time}, ${b.kind} batch, ${statusLabel[b.status] || b.status}${c ? ", fee " + money(c.fee.amount) : ""}`;
}).join("; ") + ". Other courses: next batch to be announced; most courses run a new batch every one to two months.",
{ type: "all", kind: "schedule", url: "schedule.html" });

/* ---- Trainers ---- */
for (const t of data.trainers) {
  const teaches = data.courses.filter((c) => c.trainer === t.name).map((c) => c.title);
  add(`trainer:${t.initials}`, t.name, `${t.name} is the ${t.role} (trainer, teacher) at CS Technologies for the ${t.track} track.
    Certifications held: ${t.certs.join(", ")}. Teaches: ${teaches.join(", ")}.`,
    { type: "all", track: t.track, kind: "trainer", url: "about.html" });
}

/* ---- Institute info ---- */
add("info:fees", "Fees and payment", `${inst.feePolicy} Registration fee: ${money(inst.registrationFee)} (one time, paid courses only). Free courses have no fees.`,
  { type: "all", kind: "info", url: "admissions.html" });
add("info:contact", "Contact and location", `CS Technologies is an ${inst.tagline} in ${inst.city}. ${inst.slogan}.
  Address (location, campus): ${inst.address}.
  Phone: ${inst.phone} (also ${inst.phone2}). WhatsApp: ${inst.whatsappDisplay}. Contact form on the Contact page. Weekday evening, weekend and online batches.`,
  { type: "all", kind: "info", url: "contact.html" });
add("info:admissions", "How to apply", `How to apply for admission (dakhla): ${inst.admissionSteps.map((s, i) => `${i + 1}. ${s}`).join(" ")}
  Apply online on the Admissions page or on WhatsApp ${inst.whatsappDisplay}, or call ${inst.phone}.`,
  { type: "all", kind: "info", url: "admissions.html" });
add("info:why", "Why CS Technologies", `Vision: ${inst.vision} Mission: ${inst.mission}
  Why study at CS Technologies: ${inst.features.join(". ")}.
  Results: ${inst.stats.students} students trained, ${inst.stats.passRate} exam pass rate, ${inst.stats.labAccess} online lab access. ${inst.freeSeminar}`,
  { type: "all", kind: "info", url: "about.html" });
for (const [i, f] of data.faq.entries()) {
  add(`faq:${i + 1}`, f.q, `Question: ${f.q} Answer: ${f.a}`, { type: "all", kind: "faq", url: "index.html" });
}

/* ---- BM25 statistics ---- */
const df = {};
let totalLen = 0;
for (const ch of chunks) {
  const toks = tokenize(ch.title + " " + ch.text);
  const tf = {};
  for (const t of toks) tf[t] = (tf[t] || 0) + 1;
  ch.tf = tf;
  ch.len = toks.length;
  totalLen += toks.length;
  for (const t of Object.keys(tf)) df[t] = (df[t] || 0) + 1;
}

const index = {
  builtAt: new Date().toISOString(),
  stats: { N: chunks.length, avgdl: totalLen / chunks.length, df },
  courseIds: data.courses.map((c) => c.id),
  chunks
};

const out = join(root, "netlify/lib/index-data.mjs");
writeFileSync(out,
  "// GENERATED by scripts/ingest.mjs from data/site-data.js. Do not edit by hand; run `npm run ingest`.\n" +
  "export default " + JSON.stringify(index) + ";\n");

console.log(`✔ RAG index built: ${chunks.length} chunks, ${Object.keys(df).length} terms, ${Date.now() - started} ms`);
console.log(`  → ${out.replace(root + "/", "")}`);
