// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { sitemapLastmod } from './src/data/pages.ts';

// Keep in sync with `site.url` in src/data/site.ts for production builds.
const githubPages = process.env.GITHUB_PAGES === 'true';
const SITE_URL = githubPages
  ? 'https://wholmes.github.io'
  : 'https://www.rivereastaccounting.com';
const BASE = githubPages ? '/rivereast' : '/';

/** @param {string} pathname */
function sitePath(pathname) {
  let path = pathname.replace(/\/$/, '') || '/';
  if (githubPages && (path === BASE || path.startsWith(`${BASE}/`))) {
    path = path.slice(BASE.length) || '/';
  }
  return path;
}

export default defineConfig({
  site: SITE_URL,
  base: BASE,
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'always' },
  integrations: [
    sitemap({
      // Keep conversion/error pages and machine files out of the HTML sitemap.
      filter: (page) =>
        !page.endsWith('/thank-you') &&
        !page.endsWith('/404') &&
        !page.endsWith('.md') &&
        !page.endsWith('.txt') &&
        !page.endsWith('.xml'),
      serialize(item) {
        item.lastmod = sitemapLastmod(sitePath(new URL(item.url).pathname));
        return item;
      },
    }),
  ],
  // Old Wix feed and search URLs. /blog, /post/*, and /blog-feed.xml are live again.
  redirects: {
    '/blog-feed': '/blog-feed.xml',
    '/search': '/',
  },
});
