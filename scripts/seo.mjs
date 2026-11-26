/* ==========================================================================
   SEO files, built on Netlify at deploy time (the real site address is only
   known then): sitemap.xml, robots.txt, and in every page a canonical link
   plus absolute og:url / og:image (WhatsApp and Facebook need absolute links).
   Runs as part of `npm run build`. Safe to run again: it replaces its own tags.
   Netlify sets URL (main address); SITE_URL overrides it, e.g. for a custom domain.
   ========================================================================== */
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const site = (process.env.SITE_URL || process.env.URL || "").replace(/\/$/, "");

if (!site) {
  console.log("ℹ SEO step skipped: no site address yet (Netlify provides URL when deploying).");
  process.exit(0);
}

const pages = readdirSync(root).filter((f) => f.endsWith(".html") && f !== "404.html").sort();
const today = new Date().toISOString().slice(0, 10);
const loc = (p) => (p === "index.html" ? `${site}/` : `${site}/${p}`);

/* sitemap.xml: course detail pages are listed by id too */
const src = readFileSync(join(root, "data/site-data.js"), "utf8");
const assign = src.search(/^window\.CS_DATA\s*=/m);
const data = JSON.parse(src.slice(src.indexOf("{", assign), src.lastIndexOf("}") + 1));
const urls = [
  ...pages.filter((p) => p !== "course.html").map((p) => ({ loc: loc(p), priority: p === "index.html" ? "1.0" : "0.8" })),
  ...data.courses.map((c) => ({ loc: `${site}/course.html?id=${encodeURIComponent(c.id)}`, priority: "0.7" }))
];
writeFileSync(join(root, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map((u) => `  <url><loc>${u.loc.replace(/&/g, "&amp;")}</loc><lastmod>${today}</lastmod><priority>${u.priority}</priority></url>`).join("\n") +
  `\n</urlset>\n`);

writeFileSync(join(root, "robots.txt"),
  `User-agent: *\nAllow: /\nDisallow: /netlify/\nDisallow: /scripts/\n\nSitemap: ${site}/sitemap.xml\n`);

/* canonical + absolute og tags in each page (between markers, so re-runs replace them) */
for (const p of [...pages, "404.html"]) {
  const file = join(root, p);
  let html = readFileSync(file, "utf8").replace(/\s*<!-- seo:start -->[\s\S]*?<!-- seo:end -->/, "");
  const tags = [
    p === "404.html" ? "" : `<link rel="canonical" href="${loc(p)}" />`,
    p === "404.html" ? "" : `<meta property="og:url" content="${loc(p)}" />`,
    `<meta property="og:image" content="${site}/assets/og-image.png" />`,
    `<meta name="twitter:image" content="${site}/assets/og-image.png" />`
  ].filter(Boolean).join("\n  ");
  html = html.replace(/\s*<meta property="og:image" content="assets\/og-image\.png" \/>/, "");
  html = html.replace("</head>", `  <!-- seo:start -->\n  ${tags}\n  <!-- seo:end -->\n</head>`);
  writeFileSync(file, html);
}

console.log(`✔ SEO: sitemap.xml (${urls.length} URLs), robots.txt, canonical + og tags for ${site}`);
