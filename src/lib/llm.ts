/**
 * LLM-readable versions of the public site.
 * HTML stays the human surface; these markdown files give agents the same facts
 * without navigation chrome. Generated from the same data as the pages.
 */

import { articles, articleMarkdownPath, articlePath, formatArticleDate, type Article } from '../data/articles';
import { faqs, serviceRoles, services, steps, testimonial } from '../data/content';
import { markdownPath, pages, type PageKind } from '../data/pages';
import { site } from '../data/site';

const abs = (path: string) => (path === '/' ? `${site.url}/` : `${site.url}${path}`);

function napBlock(): string {
  const { address, hours } = site;
  return [
    `- Office: ${address.street}, ${address.suite}, ${address.city}, ${address.region} ${address.postalCode} (${address.neighborhood})`,
    `- Phone: ${site.phone.display} (appointments: extension ${site.phone.appointmentExt})`,
    `- Email: ${site.email}`,
    `- Fax: ${site.fax}`,
    `- Tax-season hours (${hours.seasonLabel}): Monday–Friday 9am–6pm, Saturday 10am–4pm, Sunday closed. Outside tax season, call to confirm availability.`,
    `- Website: ${site.url}/`,
  ].join('\n');
}

function articleMarkdown(article: Article): string {
  const lines = [
    `# ${article.title}`,
    '',
    `> ${article.description}`,
    '',
    `- Canonical: ${abs(articlePath(article.slug))}`,
    `- Published: ${formatArticleDate(article.published)}`,
  ];
  if (article.updated) lines.push(`- Updated: ${formatArticleDate(article.updated)}`);
  lines.push(`- Publisher: ${site.name}`, '');

  if (article.notice) {
    lines.push(`## ${article.notice.label}`, '', article.notice.body);
    if (article.notice.href && article.notice.hrefLabel) {
      lines.push('', `[${article.notice.hrefLabel}](${article.notice.href})`);
    }
    lines.push('');
  }

  lines.push('## Article', '');
  for (const block of article.body) {
    switch (block.type) {
      case 'p': {
        const extra =
          block.href && block.hrefLabel ? ` [${block.hrefLabel}](${block.href}).` : '';
        lines.push(`${block.text}${extra}`, '');
        break;
      }
      case 'ul':
        for (const item of block.items) lines.push(`- ${item}`);
        lines.push('');
        break;
      default: {
        const unreachable: never = block;
        return unreachable;
      }
    }
  }

  lines.push(
    '## Contact',
    '',
    `Questions about a return: call ${site.phone.display} and choose extension ${site.phone.appointmentExt}, or use ${abs('/contact-us')}.`,
    '',
    `[All articles](${abs('/blog.md')})`,
    '',
  );
  return lines.join('\n');
}

function homeMarkdown(): string {
  return [
    `# ${site.name}`,
    '',
    `> ${pages.home.description}`,
    '',
    pages.home.title,
    '',
    `${site.name} prepares federal and Illinois returns for individuals, corporations, and partnerships in Chicago, with a specialty in tipped and service-industry income.`,
    '',
    '## Contact',
    '',
    napBlock(),
    '',
    '## Services',
    '',
    ...services.map((s) => `- [${s.title}](${abs('/our-services.md')}): ${s.summary}`),
    '',
    '## How an appointment works',
    '',
    ...steps.map((step, i) => `${i + 1}. **${step.title}.** ${step.body}`),
    '',
    '## Client comment',
    '',
    `> ${testimonial.quote}`,
    `> — ${testimonial.author}`,
    '',
    '## Articles',
    '',
    ...articles.map(
      (article) =>
        `- [${article.title}](${abs(articleMarkdownPath(article.slug))}): ${article.excerpt}`,
    ),
    '',
    '## Frequently asked questions',
    '',
    ...faqs.flatMap((item) => [`### ${item.q}`, '', item.a, '']),
  ].join('\n');
}

function servicesMarkdown(): string {
  return [
    `# ${pages.services.title}`,
    '',
    `> ${pages.services.description}`,
    '',
    'River East Tax & Accounting offers tax preparation, planning, IRS representation, bookkeeping, and individual consultations in Chicago.',
    '',
    ...services.flatMap((s) => [
      `## ${s.title}`,
      '',
      s.detail,
      '',
      ...s.points.map((point) => `- ${point}`),
      '',
    ]),
    '## Contact',
    '',
    napBlock(),
    '',
  ].join('\n');
}

function serviceIndustryMarkdown(): string {
  return [
    `# ${pages.service_industry.title}`,
    '',
    `> ${pages.service_industry.description}`,
    '',
    `River East has served the service industry for ${site.yearsServing} years. The office helps servers, bartenders, front of house, bar backs, cooks, managers, and hospitality owners with tipped income and Illinois returns.`,
    '',
    '## Who we help',
    '',
    ...serviceRoles.map((role) => `- **${role.title}.** ${role.note}`),
    '',
    '## Service Industry Month',
    '',
    'In February 2025, service industry workers received a flat rate of $275 for tax services. Call to confirm the current offer.',
    '',
    '## Contact',
    '',
    napBlock(),
    '',
  ].join('\n');
}

function tipTrackerMarkdown(): string {
  return [
    `# ${pages.tip_tracker.title}`,
    '',
    `> ${pages.tip_tracker.description}`,
    '',
    'The River East tip tracker is a free browser tool. Shifts, tips, jobs, and notes stay in the visitor’s browser (`localStorage`). River East does not receive the log unless the visitor chooses to share an export.',
    '',
    'People can log cash tips, card tips, hours, tip-outs, tips due, wages, and notes; customize columns and jobs; and export CSV or print a year for tax records. The tracker is a personal record, not tax advice.',
    '',
    `Open the tool: ${abs('/tip-tracker')}`,
    '',
    '## Contact',
    '',
    napBlock(),
    '',
  ].join('\n');
}

function aboutMarkdown(): string {
  return [
    `# ${pages.about.title}`,
    '',
    `> ${pages.about.description}`,
    '',
    `${site.name} is a full-service tax preparer in Chicago specializing in the service industry. The firm has served Chicago for ${site.yearsServing} years.`,
    '',
    'The office prepares returns so clients can focus on their work. Advisors stay current on tax rules that affect tipped workers and small businesses, and they work one-on-one with each client.',
    '',
    '## Client comment',
    '',
    `> ${testimonial.quote}`,
    `> — ${testimonial.author}`,
    '',
    '## Contact',
    '',
    napBlock(),
    '',
  ].join('\n');
}

function contactMarkdown(): string {
  return [
    `# ${pages.contact.title}`,
    '',
    `> ${pages.contact.description}`,
    '',
    `Call ${site.phone.display} and choose extension ${site.phone.appointmentExt} to book. Messages can also be sent from ${abs('/contact-us')}.`,
    '',
    'Do not send Social Security numbers, account numbers, or tax documents through the website form.',
    '',
    '## Office',
    '',
    napBlock(),
    '',
    `[Directions](${site.address.mapsUrl})`,
    '',
  ].join('\n');
}

function privacyMarkdown(): string {
  return [
    `# ${pages.privacy.title}`,
    '',
    `> ${pages.privacy.description}`,
    '',
    `${site.name} is at ${site.address.street}, ${site.address.suite}, ${site.address.city}, ${site.address.region} ${site.address.postalCode}.`,
    '',
    'The contact form collects name, email, optional phone, topic, and message, and uses them only to respond. Do not send Social Security numbers, account numbers, or tax documents through the website.',
    '',
    'Google Analytics 4 is used to understand site use. Google signals and advertising features are off. Analytics never receives the name, email, phone, or message from the contact form.',
    '',
    'The tip tracker stores records only in the visitor’s browser. River East does not receive those records.',
    '',
    'If the browser sends Global Privacy Control or Do Not Track, analytics does not load.',
    '',
    `Privacy questions: ${site.email} or ${site.phone.display}.`,
    '',
    `Full policy: ${abs('/privacy')}`,
    '',
  ].join('\n');
}

function blogMarkdown(): string {
  return [
    `# ${pages.blog.title}`,
    '',
    `> ${pages.blog.description}`,
    '',
    'These notes are kept as office records. Older tax guidance may no longer be current; each article page says so when that applies.',
    '',
    ...articles.flatMap((article) => [
      `## [${article.title}](${abs(articleMarkdownPath(article.slug))})`,
      '',
      `- Published: ${formatArticleDate(article.published)}`,
      `- ${article.excerpt}`,
      '',
    ]),
    `RSS: ${abs('/blog-feed.xml')}`,
    '',
  ].join('\n');
}

export function markdownForKind(kind: PageKind): string | null {
  switch (kind) {
    case 'home':
      return homeMarkdown();
    case 'services':
      return servicesMarkdown();
    case 'service_industry':
      return serviceIndustryMarkdown();
    case 'tip_tracker':
      return tipTrackerMarkdown();
    case 'about':
      return aboutMarkdown();
    case 'contact':
      return contactMarkdown();
    case 'privacy':
      return privacyMarkdown();
    case 'blog':
      return blogMarkdown();
    case 'article':
    case 'thank_you':
    case 'not_found':
      return null;
    default: {
      const unreachable: never = kind;
      return unreachable;
    }
  }
}

export function markdownForArticle(slug: string): string | null {
  const article = articles.find((item) => item.slug === slug);
  return article ? articleMarkdown(article) : null;
}

export function llmsTxt(): string {
  const pageKinds: PageKind[] = [
    'home',
    'services',
    'service_industry',
    'tip_tracker',
    'about',
    'contact',
    'blog',
  ];

  return [
    `# ${site.name}`,
    '',
    `> ${site.description}`,
    '',
    `Base URL: ${site.url}/`,
    '',
    `${site.name} is a Chicago tax preparation and accounting firm at ${site.address.street}, ${site.address.suite}. Call ${site.phone.display}, extension ${site.phone.appointmentExt}, to book. The office specializes in servers, bartenders, and other tipped workers, and also prepares individual, corporate, and partnership returns.`,
    '',
    'Use the markdown links below. Each one is the LLM-readable version of the matching HTML page. Older articles include a dated notice when the original tax guidance is no longer current.',
    '',
    '### Facts agents should keep straight',
    '',
    napBlock(),
    '',
    '## Pages',
    '',
    ...pageKinds.map((kind) => {
      const page = pages[kind];
      return `- [${page.name}](${markdownPath(page.path)}): ${page.description}`;
    }),
    '',
    '## Articles',
    '',
    ...articles.map(
      (article) =>
        `- [${article.title}](${articleMarkdownPath(article.slug)}): ${article.excerpt}`,
    ),
    '',
    '## More',
    '',
    `- [Privacy policy](${markdownPath('/privacy')}): How the website handles contact-form data, analytics, and the tip tracker`,
    `- [Full markdown dump](/llms-full.txt): All public markdown pages in one file`,
    `- [Article RSS](/blog-feed.xml): Latest office articles`,
    `- [Sitemap](/sitemap-index.xml): Indexable HTML pages`,
    '',
  ].join('\n');
}

export function llmsFullTxt(): string {
  const kinds: PageKind[] = [
    'home',
    'services',
    'service_industry',
    'tip_tracker',
    'about',
    'contact',
    'blog',
    'privacy',
  ];
  const sections = [
    llmsTxt(),
    ...kinds.map((kind) => markdownForKind(kind) ?? ''),
    ...articles.map((article) => articleMarkdown(article)),
  ];
  return sections.filter(Boolean).join('\n---\n\n');
}

export function rssXml(): string {
  const items = articles
    .map((article) => {
      const url = abs(articlePath(article.slug));
      const date = new Date(`${article.published}T12:00:00Z`).toUTCString();
      return [
        '    <item>',
        `      <title>${escapeXml(article.title)}</title>`,
        `      <link>${url}</link>`,
        `      <guid>${url}</guid>`,
        `      <pubDate>${date}</pubDate>`,
        `      <description>${escapeXml(article.description)}</description>`,
        '    </item>',
      ].join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escapeXml(site.name)} articles</title>`,
    `    <link>${abs('/blog')}</link>`,
    `    <description>${escapeXml(pages.blog.description)}</description>`,
    '    <language>en-us</language>',
    `    <atom:link href="${abs('/blog-feed.xml')}" rel="self" type="application/rss+xml" />`,
    items,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function markdownResponse(body: string): Response {
  return new Response(body, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
}
