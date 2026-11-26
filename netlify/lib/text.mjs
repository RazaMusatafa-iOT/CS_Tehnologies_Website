/* ==========================================================================
   Text tools shared by the ingest script and the retriever.
   Same tokenizer on both sides = consistent BM25 matching.
   ========================================================================== */

/* English + common Roman Urdu filler words that carry no search meaning */
const STOPWORDS = new Set((
  "a an the and or but if of to in on at by for with from as is are was were be been being am do does did " +
  "have has had i me my we our you your he she it its they them their this that these those there here " +
  "what which who whom when where why how can could would should will shall may might must about into " +
  "please tell know want need like just also any some all more most very so than then too " +
  "hai hain ka ki ke ko se mein me main mai kya koi aur ya bhi tha thi the ho hota hoti hon " +
  "mujhe mujhko hum ham aap ap ap ko yeh ye woh wo is us un kuch zara bata batao btao btayen bataein " +
  "chahiye chahye karna krna karo kro kar kr sakta sakti sakte skta"
).split(/\s+/));

/* Words people use → words that appear in our data.
   Expansion ADDS the target terms; the original word is kept too. */
const SYNONYMS = {
  // money
  fee: "fee price", fees: "fee price", price: "fee", cost: "fee", kharcha: "fee", kharch: "fee",
  paise: "fee", paisay: "fee", paisa: "fee", rupees: "fee pkr", rs: "fee pkr", kitni: "fee", kitna: "fee",
  kitne: "fee", charges: "fee", payment: "fee registration",
  // free / government / paid
  muft: "free", bilamuawza: "free", free: "free",
  govt: "government", government: "government", sarkari: "government", hukoomat: "government",
  hukumat: "government", sponsored: "government", scholarship: "government",
  paid: "paid certification",
  // courses
  azure: "az-104 az104 azure", microsoft: "az-104 azure",
  aws: "aws-saa aws", amazon: "aws-saa aws",
  hacking: "ceh hacker hacking", hacker: "ceh hacker", ethical: "ceh ethical",
  linux: "rhcsa linux", redhat: "rhcsa", "red-hat": "rhcsa",
  firewall: "nse4 fortigate firewall", fortigate: "nse4 fortigate", fortinet: "nse4 fortinet",
  automation: "python-netauto automation", python: "python-netauto python", programming: "python-netauto",
  cisco: "ccna ccnp cisco", networking: "networking ccna", network: "networking",
  security: "security", cyber: "cyber security", soc: "soc-analyst soc",
  cloud: "cloud", comptia: "security-plus comptia",
  "security+": "security-plus comptia", securityplus: "security-plus",
  // schedule / admissions / people
  batch: "batch starts", batches: "batch starts", class: "batch", classes: "batch",
  kab: "batch starts", shuru: "batch starts", start: "batch starts", timing: "batch time", time: "batch time",
  weekend: "weekend sat sun", weekday: "weekday",
  apply: "admission apply register", admission: "admission apply", dakhla: "admission apply",
  register: "registration admission", registration: "registration",
  teacher: "trainer", trainer: "trainer", ustad: "trainer", sir: "trainer", instructor: "trainer", teaches: "trainer",
  online: "online", campus: "campus on-campus", location: "location address islamabad", address: "location address",
  kahan: "location address", phone: "phone contact whatsapp", contact: "contact phone whatsapp",
  number: "phone contact", whatsapp: "whatsapp phone",
  certificate: "certificate", degree: "degree eligibility", eligibility: "eligibility",
  job: "jobs career", jobs: "jobs career", naukri: "jobs career",
  beginner: "beginner", naya: "beginner", new: "beginner", start_from_zero: "beginner",
  exam: "exam voucher", voucher: "voucher exam",
  duration: "weeks duration", weeks: "weeks", hafte: "weeks", mahine: "weeks",
  courses: "courses offer", course: "course", offer: "courses offer"
};

/* Urdu-script words and course names → English terms used in our data.
   Checked as substrings, so multi-word names like "سی سی این اے" work. */
const URDU_PHRASES = [
  ["سی سی این اے", "ccna"], ["سی سی این پی", "ccnp"], ["سی ای ایچ", "ceh"], ["ایتھیکل ہیکنگ", "ceh ethical hacking"],
  ["ہیکنگ", "ceh hacking"], ["ہیکر", "ceh hacker"], ["سیکیورٹی پلس", "security-plus"], ["سیکورٹی پلس", "security-plus"],
  ["ایزور", "az-104 azure"], ["ازور", "az-104 azure"], ["آزور", "az-104 azure"], ["اے ڈبلیو ایس", "aws-saa aws"],
  ["لینکس", "rhcsa linux"], ["ریڈ ہیٹ", "rhcsa"], ["فورٹی گیٹ", "nse4 fortigate"], ["فائر وال", "nse4 firewall"],
  ["پائتھن", "python-netauto python"], ["آٹومیشن", "python-netauto automation"], ["ایس او سی", "soc-analyst soc"],
  ["نیٹ ورکنگ", "networking"], ["نیٹ ورک", "networking"], ["سائبر", "cyber security"], ["سیکیورٹی", "security"], ["کلاؤڈ", "cloud"],
  ["فیس", "fee"], ["قیمت", "fee price"], ["خرچ", "fee"], ["پیسے", "fee"], ["کتنی", "fee"], ["کتنے", "fee"],
  ["مفت", "free"], ["فری", "free"], ["سرکاری", "government"], ["حکومت", "government"], ["اسکالرشپ", "government scholarship"],
  ["کورسز", "courses offer"], ["کورس", "course"], ["داخلہ", "admission apply"], ["اپلائی", "admission apply"], ["رجسٹریشن", "registration"],
  ["بیچ", "batch starts"], ["کلاس", "batch"], ["کب", "batch starts"], ["شروع", "batch starts"], ["ویک اینڈ", "weekend"],
  ["ٹرینر", "trainer"], ["استاد", "trainer"], ["ٹیچر", "trainer"], ["کہاں", "location address"], ["پتہ", "location address"],
  ["فون", "phone contact"], ["واٹس ایپ", "whatsapp phone"], ["سرٹیفکیٹ", "certificate"], ["ڈگری", "degree eligibility"],
  ["نوکری", "jobs career"], ["جاب", "jobs career"], ["امتحان", "exam voucher"], ["ایگزام", "exam voucher"], ["ووچر", "voucher exam"],
  ["آن لائن", "online"], ["دورانیہ", "weeks duration"], ["ہفتے", "weeks"], ["مہینے", "weeks"]
];

/* Lowercase, keep letters/digits/+/-, split on everything else */
export function rawTokens(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}+\-]+/gu, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^-+|-+$/g, ""))
    .filter(Boolean);
}

/* Tokens for indexing/searching: drop stopwords, also add a hyphen-less
   variant ("az-104" → "az104") and the parts of hyphenated words. */
export function tokenize(text) {
  const out = [];
  for (const t of rawTokens(text)) {
    if (STOPWORDS.has(t) || t.length < 2 && !/\d/.test(t)) continue;
    out.push(t);
    if (t.includes("-")) {
      out.push(t.replace(/-/g, ""));
      for (const part of t.split("-")) if (part.length > 1 && !STOPWORDS.has(part)) out.push(part);
    }
  }
  return out;
}

/* Query-side expansion with the synonym map */
export function expandQuery(text) {
  const base = tokenize(text);
  const extra = [];
  const str = String(text || "");
  if (/[\u0600-\u06FF]/.test(str)) {
    for (const [ur, en] of URDU_PHRASES) if (str.includes(ur)) extra.push(...tokenize(en));
  }
  for (const t of base) {
    const syn = SYNONYMS[t] || SYNONYMS[t.replace(/s$/, "")];
    if (syn) extra.push(...tokenize(syn));
  }
  return [...base, ...extra];
}

/* Language detection, used to tell the model which language to answer in.
   Returns: "english" | "roman-urdu" | "urdu-script" | "other"
   "other" = any other language (Arabic, Persian, Pashto, Hindi, Spanish…): the model is told
   to answer in the same language and script as the question. */
const URDU_ONLY_LETTERS = /[\u0679\u0688\u0691\u06BA\u06BE\u06C1\u06C3\u06D2\u06D3]/; // ٹ ڈ ڑ ں ھ ہ ۃ ے ۓ
const ARABIC_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;
const OTHER_SCRIPTS = /[\u0900-\u0DFF\u0E00-\u0FFF\u0400-\u04FF\u0370-\u03FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF\u0590-\u05FF]/; // Indic, Thai, Cyrillic, Greek, CJK, Korean, Hebrew
const NON_ENGLISH_LATIN = /[¿¡ñçßœæøåäöüáéíóúàèìòùâêîôûãõ]/i;
const ROMAN_STRONG = new Set(("hai hain kya kia kitni kitna kitne kaun kon konsa kaunsa kab kahan kidhar kaise kaisa kaisi kyun kyon " +
  "mujhe mjhe mera meri mere aap ap apka apki tum mein koi kuch chahiye chahye batao btao bataen bataein karo krna karna " +
  "nahi nhi nahin haan acha accha theek thik bhai yaar yar sakta sakti sakte wala wali wale yeh woh hoga hogi honge tha thi " +
  "aaj kal abhi bhi aur lekin agar seekhna sikhna seekhni parhna dena lena milega milegi hota hoti raha rahi gaya gayi " +
  "salam salaam assalam assalamualaikum aoa walaikum shukriya meherbani janab jee ji hun hoon hu karta karti chahta chahti").split(" "));
const ROMAN_WEAK = new Set("main ka ki ke ko se ye wo han hay hy kr".split(" ")); // also common in English or too short to trust alone

export function detectLanguage(text) {
  const s = String(text || "");
  // Urdu has letters Arabic and Persian don't use (ے ہ ں ھ ٹ ڈ ڑ); without them the model is told
  // "same language as the user", which still gives an Urdu answer to Urdu text.
  if (ARABIC_SCRIPT.test(s)) return URDU_ONLY_LETTERS.test(s) ? "urdu-script" : "other";
  if (OTHER_SCRIPTS.test(s)) return "other";
  const words = rawTokens(s);
  let score = 0;
  for (const w of words) score += ROMAN_STRONG.has(w) ? 1 : ROMAN_WEAK.has(w) ? 0.5 : 0;
  if (score >= 1.5 || (score >= 1 && words.length <= 4)) return "roman-urdu";
  if (NON_ENGLISH_LATIN.test(s)) return "other";
  return "english";
}
