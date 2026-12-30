# SEO and LLM setup

Technical SEO for the static Astro site. Page titles and descriptions live in
`src/data/pages.ts`. Business facts live in `src/data/site.ts`. Structured data is
built in `src/lib/schema.ts`.

## What search engines get

- Unique title, description, canonical, Open Graph, and Twitter tags on every page
- `index, follow` on public pages; `noindex` on `/thank-you` and `/404`
- One JSON-LD `@graph` per indexable page: `AccountingService`, `WebSite`, page type,
  breadcrumbs, services, FAQs where they appear, and `BlogPosting` on articles
- XML sitemap with `lastmod`
- `robots.txt` that allows search and AI crawlers and points at the sitemap
- Local signals: NAP, geo coordinates, tax-season hours, and confirmed `sameAs` profiles

Do not add star ratings or review counts unless they are collected and shown on this site.

## What LLMs and agents get

- `/llms.txt` — curated overview and links, following the llms.txt v2.1 format
- `/llms-full.txt` — the same overview plus every public markdown page
- Markdown versions of public pages, for example `/index.md`, `/our-services.md`,
  `/post/<slug>.md`
- HTML `<link rel="describedby">` to `/llms.txt` and `<link rel="alternate" type="text/markdown">`
- `/blog-feed.xml` RSS for the office articles

Markdown is generated from the same data as the HTML pages, so a content edit updates both.

## After deploy

1. Confirm `https://www.rivereastaccounting.com/llms.txt` and `/blog-feed.xml` load.
2. Submit the sitemap in Google Search Console and Bing Webmaster Tools.
3. Validate a few URLs in the Rich Results Test and validator.schema.org.
4. Keep NAP identical on the website, Google Business Profile, Yelp, and Facebook.
