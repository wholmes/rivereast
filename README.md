# River East Tax & Accounting

Static website for River East Tax & Accounting in Chicago.

## Review locally

```bash
npm install
npm run dev
```

Then open `http://127.0.0.1:4321`.

## Build

```bash
npm run check
npm run build
```

The production files are written to `dist/`.

## Notes

- Pages live in `src/pages/`. Shared business facts live in `src/data/site.ts`.
- Articles are listed at `/blog` and keep their original `/post/...` URLs. Articles are linked from the footer and homepage, not the top menu.
- SEO and LLM files are generated at build time, including `/llms.txt`, markdown page versions, the sitemap, and `/blog-feed.xml`.
- Copy `.env.example` to `.env` only if you need GA4 or a contact-form endpoint. Leave those values empty to keep analytics off and use the email fallback.
