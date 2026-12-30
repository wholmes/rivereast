import { articleLastmod, articles, articlePath } from './articles';

/**
 * Registry of every page. Analytics (content groups), SEO schema (WebPage
 * subtype, breadcrumbs) and the sitemap filter all read from here, so adding
 * a page means adding one entry.
 */

export type PageKind =
  | 'home'
  | 'services'
  | 'service_industry'
  | 'tip_tracker'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'blog'
  | 'article'
  | 'thank_you'
  | 'not_found';

export type WebPageType = 'WebPage' | 'AboutPage' | 'ContactPage' | 'CollectionPage';

export interface PageMeta {
  path: string;
  /** Short name used in breadcrumbs. */
  name: string;
  /** Document title. Home uses this as-is; other pages append the short name. */
  title: string;
  description: string;
  /** GA4 `content_group` value (used to segment reports by site section). */
  contentGroup: string;
  schemaType: WebPageType;
  /** ISO date used for sitemap lastmod. */
  updated: string;
}

export const pages: Record<PageKind, PageMeta> = {
  home: {
    path: '/',
    name: 'Home',
    title: 'Chicago Tax Preparer | Service Industry Specialists | River East',
    description:
      'Full-service Chicago tax preparation for individuals, corporations and partnerships. Specialists in taxes for servers, bartenders and hospitality workers.',
    contentGroup: 'Home',
    schemaType: 'WebPage',
    updated: '2026-12-30',
  },
  services: {
    path: '/our-services',
    name: 'Services',
    title: 'Tax Preparation & IRS Help in Chicago',
    description:
      'Tax preparation, tax planning, IRS representation and audit support, and bookkeeping for individuals and businesses in Chicago’s Near South Side.',
    contentGroup: 'Services',
    schemaType: 'CollectionPage',
    updated: '2026-12-30',
  },
  service_industry: {
    path: '/service-industry',
    name: 'Service Industry',
    title: 'Taxes for Servers, Bartenders & Tipped Workers',
    description:
      'Tax preparation for servers, bartenders, front of house, cooks and managers. Chicago specialists in tipped income and Illinois returns for 28+ years.',
    contentGroup: 'Service Industry',
    schemaType: 'WebPage',
    updated: '2026-12-30',
  },
  tip_tracker: {
    path: '/tip-tracker',
    name: 'Tip Tracker',
    title: 'Free Tip Tracker for Servers and Bartenders',
    description:
      'A free online tip tracker for servers, bartenders, and hospitality workers. Log daily cash and card tips, hours, and tip-outs. Customize the columns and keep records on your device.',
    contentGroup: 'Tip Tracker',
    schemaType: 'WebPage',
    updated: '2026-12-30',
  },
  about: {
    path: '/about-us',
    name: 'About',
    title: 'About Our Chicago Tax Preparers',
    description:
      'River East is a full-service Chicago tax preparer with 28+ years of experience, specializing in taxes for the service industry. Learn how we work.',
    contentGroup: 'About',
    schemaType: 'AboutPage',
    updated: '2026-12-30',
  },
  contact: {
    path: '/contact-us',
    name: 'Contact',
    title: 'Contact & Book an Appointment',
    description:
      'Book a tax appointment at 2001 S. Michigan Ave, Suite 100, Chicago. Call (312) 794-4100 ext. 4 or send a message. Tax-season hours listed.',
    contentGroup: 'Contact',
    schemaType: 'ContactPage',
    updated: '2026-12-30',
  },
  privacy: {
    path: '/privacy',
    name: 'Privacy',
    title: 'Privacy Policy',
    description:
      'How River East Tax & Accounting handles information collected through this website: the contact form, privacy-conscious analytics, and your choices.',
    contentGroup: 'Legal',
    schemaType: 'WebPage',
    updated: '2026-11-01',
  },
  blog: {
    path: '/blog',
    name: 'Articles',
    title: 'Tax Articles and Office Notes',
    description:
      'Tax notes and office updates from River East Tax & Accounting in Chicago, including service industry notices and archived filing-season guidance.',
    contentGroup: 'Articles',
    schemaType: 'CollectionPage',
    updated: '2026-12-30',
  },
  article: {
    path: '/blog',
    name: 'Article',
    title: 'Article',
    description: 'An article from River East Tax & Accounting in Chicago.',
    contentGroup: 'Articles',
    schemaType: 'WebPage',
    updated: '2026-12-30',
  },
  thank_you: {
    path: '/thank-you',
    name: 'Thank you',
    title: 'Thank you',
    description: 'Your message was sent to River East Tax & Accounting.',
    contentGroup: 'Conversion',
    schemaType: 'WebPage',
    updated: '2026-12-30',
  },
  not_found: {
    path: '/404',
    name: 'Page not found',
    title: 'Page not found',
    description: 'That page is not on the River East Tax & Accounting website.',
    contentGroup: 'Error',
    schemaType: 'WebPage',
    updated: '2026-12-30',
  },
};

/** Pages that should never be indexed or listed in the sitemap. */
export const unindexedKinds: readonly PageKind[] = ['thank_you', 'not_found'];

export function isIndexable(kind: PageKind): boolean {
  return !unindexedKinds.includes(kind);
}

/** Markdown alternate for an HTML path. Home is `/index.md`. */
export function markdownPath(path: string): string {
  return path === '/' ? '/index.md' : `${path}.md`;
}

export function sitemapLastmod(pathname: string): string {
  const path = pathname === '/' ? '/' : pathname.replace(/\/$/, '');
  const article = articles.find((item) => articlePath(item.slug) === path);
  if (article) return articleLastmod(article);
  const match = (Object.values(pages) as PageMeta[]).find((page) => page.path === path);
  return match?.updated ?? pages.home.updated;
}
