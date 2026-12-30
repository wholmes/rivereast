// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { sitemapLastmod } from './src/data/pages.ts';

// Keep in sync with `site.url` in src/data/site.ts.
const SITE_URL = 'https://www.rivereastaccounting.com';

export default defineConfig({
  site: SITE_URL,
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
        const pathname = new URL(item.url).pathname.replace(/\/$/, '') || '/';
        item.lastmod = sitemapLastmod(pathname);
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
