/**
 * Office articles restored from the previous River East site.
 * Original URLs stay at /post/[slug] so existing links keep working.
 */

export interface ArticleNotice {
  label: string;
  body: string;
  href?: string;
  hrefLabel?: string;
}

export type ArticleBlock =
  | { type: 'p'; text: string; href?: string; hrefLabel?: string }
  | { type: 'ul'; items: readonly string[] };

export interface Article {
  slug: string;
  title: string;
  description: string;
  excerpt: string;
  published: string;
  updated?: string;
  notice?: ArticleNotice;
  body: readonly ArticleBlock[];
}

export const articles: readonly Article[] = [
  {
    slug: 'beneficial-ownership-information-report-b-o-i-r',
    title: 'Beneficial Ownership Information Report (B.O.I.R)',
    description:
      'River East Tax & Accounting on Beneficial Ownership Information Reports and what business owners should know now.',
    excerpt:
      'A note for LLC and corporation owners about Beneficial Ownership Information Reports, with the current FinCEN rule.',
    published: '2024-12-12',
    updated: '2026-08-14',
    notice: {
      label: 'Updated August 2026',
      body: 'U.S. companies are now exempt from FinCEN beneficial ownership reporting. Domestic corporations and LLCs no longer need to file, update, or correct a BOI report. Certain foreign companies registered to do business in the United States may still have a filing duty. Confirm your situation with FinCEN or call the office before you file.',
      href: 'https://www.fincen.gov/boi',
      hrefLabel: 'FinCEN BOI guidance',
    },
    body: [
      {
        type: 'p',
        text: 'Do you have an incorporated business, LLC or Corporation? You may need to fill out a Beneficial Ownership Information Report (B.O.I.R) by January 1st 2025! You can file this report through the Financial Crimes Enforcement Network (FINCEN). Failure to file can result in daily penalties up to $592 and/or criminal charges. You can find out more information from',
        href: 'https://www.fincen.gov/boi',
        hrefLabel: 'FinCEN',
      },
    ],
  },
  {
    slug: 'february-is-service-industry-month-at-river-east-tax-and-accounting',
    title: 'February is Service Industry Month at River East Tax and Accounting',
    description:
      'River East Tax & Accounting’s February service industry offer for servers, bartenders, cooks, and other tipped workers.',
    excerpt:
      'The February service industry offer for servers, bartenders, front of house, bar backs, cooks, and managers.',
    published: '2024-01-23',
    updated: '2024-01-24',
    notice: {
      label: 'Past offer',
      body: 'This note describes the February 2024 service industry rate. Call the office to confirm the current fee before you book.',
    },
    body: [
      {
        type: 'p',
        text: 'For the month of February 2024, all service industry workers will receive a flat rate charge of $275 for tax services. This includes, servers and bartenders, front of the house, bar backs, cooks and managers.',
      },
      {
        type: 'p',
        text: 'River East Accounting specializes in the service industry needs as it relates to tips. Contact us and you may see your tax liability go down. The State of Illinois tax liability can be especially challenging. We have been serving the industry for 28 years and we know the ins and out of the tax laws for tipped workers.',
      },
    ],
  },
  {
    slug: 'taxpayers-may-want-to-wait',
    title: 'Taxpayers may want to wait to file their 2023 taxes.',
    description:
      'A January 2024 note from River East Tax & Accounting about possible IRS changes for the 2023 tax year.',
    excerpt:
      'A January 2024 note on possible IRS changes that had some taxpayers waiting to file their 2023 returns.',
    published: '2024-01-18',
    updated: '2024-01-26',
    notice: {
      label: 'Archive',
      body: 'This article was written for the 2023 filing season. It is kept here as a record of that year’s guidance.',
    },
    body: [
      {
        type: 'p',
        text: 'Taxpayers may want to wait to file their 2023 taxes as the IRS are planning to make upcoming changes for the 2023 tax year.',
      },
      {
        type: 'p',
        text: 'What are some of the possible changes:',
      },
      {
        type: 'ul',
        items: [
          'Expansion of the child tax credit, including a larger refundable portion of the credit',
          'Election of using prior year income for determining earned income for purposes of the child tax credit',
          'Extension of the disaster-related personal casualty losses',
          'Increases in threshold reporting for forms 1099-NEC and 1099 MISC',
          'Deduction for research and experimental expenditures',
          'Extension of 100% bonus depreciation',
          'End of employee retention credit program as well increase in due diligence requirements and penalties for ERTC promoters/material advisors',
        ],
      },
    ],
  },
];

export function articlePath(slug: string): string {
  return `/post/${slug}`;
}

export function articleMarkdownPath(slug: string): string {
  return `${articlePath(slug)}.md`;
}

export function articleLastmod(article: Article): string {
  return article.updated ?? article.published;
}

export function getArticle(slug: string): Article | undefined {
  return articles.find((article) => article.slug === slug);
}

export function formatArticleDate(iso: string): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
