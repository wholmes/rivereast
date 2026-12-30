/**
 * Structured data (schema.org JSON-LD) for every page.
 *
 * Output is a single connected `@graph` per page. Nodes reference each other
 * by stable `@id` (business <- website <- webpage <- breadcrumb/services/faq)
 * so search engines resolve one coherent entity instead of loose fragments.
 *
 * Rules followed deliberately:
 *  - No aggregateRating / invented star ratings (self-serving ratings are
 *    against Google's guidelines and we have no verifiable count).
 *  - No fabricated facts: price data stays out until it is published on the site.
 *    geo and sameAs use only confirmed public listing values from src/data/site.ts.
 *  - No self-serving Review or aggregateRating markup.
 *  - Opening hours are scoped to the real January–April season rather than
 *    claimed as year-round.
 */

import { site } from '../data/site';
import { pages, isIndexable, type PageKind } from '../data/pages';
import { services } from '../data/content';
import { articles, articlePath } from '../data/articles';

export type JsonLd = Record<string, unknown>;

export interface SchemaImage {
  url: string;
  width: number;
  height: number;
  alt: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface SchemaArticle {
  headline: string;
  datePublished: string;
  dateModified: string;
}

export interface SchemaOptions {
  kind: PageKind;
  title: string;
  description: string;
  image: SchemaImage;
  faqs?: readonly FaqItem[];
  path?: string;
  pageName?: string;
  article?: SchemaArticle;
}

const LANGUAGE = 'en-US';

const ids = {
  business: `${site.url}/#business`,
  website: `${site.url}/#website`,
  logo: `${site.url}/#logo`,
  catalog: `${site.url}/our-services#catalog`,
  service: (serviceId: string) => `${site.url}/our-services#${serviceId}`,
  page: (url: string) => `${url}#webpage`,
  breadcrumb: (url: string) => `${url}#breadcrumb`,
  image: (url: string) => `${url}#primaryimage`,
  faq: (url: string) => `${url}#faq`,
} as const;

const ref = (id: string): JsonLd => ({ '@id': id });

export function pageUrl(kind: PageKind, path = pages[kind].path): string {
  return path === '/' ? `${site.url}/` : `${site.url}${path}`;
}

/**
 * Next tax-season window (Jan 1 – Apr 30). During the season it is the current
 * year; afterwards it rolls to next year, so Google never sees "open" hours for a
 * season that already ended. Refreshed on every build.
 */
export function taxSeasonWindow(now: Date = new Date()): { validFrom: string; validThrough: string } {
  const year = now.getUTCMonth() <= 3 ? now.getUTCFullYear() : now.getUTCFullYear() + 1;
  return { validFrom: `${year}-01-01`, validThrough: `${year}-04-30` };
}

const areaServed: JsonLd[] = [
  { '@type': 'City', name: 'Chicago', sameAs: 'https://en.wikipedia.org/wiki/Chicago' },
  { '@type': 'AdministrativeArea', name: 'Illinois', sameAs: 'https://en.wikipedia.org/wiki/Illinois' },
  { '@type': 'Place', name: `${site.address.neighborhood}, Chicago` },
];

const audience: JsonLd = {
  '@type': 'Audience',
  audienceType:
    'Individuals, corporations and partnerships, including servers, bartenders and other service industry workers',
};

function imageObject(image: SchemaImage, id: string): JsonLd {
  return {
    '@type': 'ImageObject',
    '@id': id,
    url: image.url,
    contentUrl: image.url,
    width: image.width,
    height: image.height,
    caption: image.alt,
    inLanguage: LANGUAGE,
  };
}

function businessNode(image: SchemaImage): JsonLd {
  const { address, hours } = site;
  const season = taxSeasonWindow();

  return {
    '@type': 'AccountingService',
    '@id': ids.business,
    name: site.name,
    alternateName: ['River East Accounting', 'River East Tax and Accounting'],
    url: `${site.url}/`,
    description: site.description,
    slogan: site.slogan,
    logo: ref(ids.logo),
    image: [image.url],
    telephone: site.phone.e164,
    faxNumber: site.fax,
    email: site.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: `${address.street}, ${address.suite}`,
      addressLocality: address.city,
      addressRegion: address.region,
      postalCode: address.postalCode,
      addressCountry: 'US',
    },
    ...(site.geo ? { geo: { '@type': 'GeoCoordinates', ...site.geo } } : {}),
    hasMap: address.mapsUrl,
    areaServed,
    audience,
    knowsAbout: site.knowsAbout,
    legalName: site.legalName,
    founder: { '@type': 'Person', name: site.founder },
    knowsLanguage: LANGUAGE,
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'customer service',
        telephone: site.phone.e164,
        email: site.email,
        areaServed: 'US',
        availableLanguage: ['English'],
      },
    ],
    // Published hours apply to tax season only; scoped so they are not claimed year-round.
    openingHoursSpecification: hours.rows
      .filter((row) => row.open && row.close)
      .map((row) => ({
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: row.schema,
        opens: row.open,
        closes: row.close,
        validFrom: season.validFrom,
        validThrough: season.validThrough,
      })),
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      '@id': ids.catalog,
      name: 'Tax and accounting services',
      itemListElement: services.map((s) => ({
        '@type': 'Offer',
        itemOffered: ref(ids.service(s.id)),
      })),
    },
    ...(site.sameAs.length ? { sameAs: site.sameAs } : {}),
  };
}

function serviceNodes(): JsonLd[] {
  return services.map((s) => ({
    '@type': 'Service',
    '@id': ids.service(s.id),
    name: s.title,
    serviceType: s.title,
    description: s.detail,
    url: `${site.url}/our-services#${s.id}`,
    provider: ref(ids.business),
    areaServed,
    audience,
  }));
}

function breadcrumbNode(kind: PageKind, url: string, pageName?: string): JsonLd {
  const trail: PageKind[] =
    kind === 'home'
      ? ['home']
      : kind === 'tip_tracker'
        ? ['home', 'service_industry', 'tip_tracker']
        : kind === 'article'
          ? ['home', 'blog']
          : ['home', kind];
  const items = trail.map((k, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: pages[k].name,
    item: pageUrl(k),
  }));
  if (kind === 'article') {
    items.push({
      '@type': 'ListItem',
      position: items.length + 1,
      name: pageName ?? pages.article.name,
      item: url,
    });
  }
  return {
    '@type': 'BreadcrumbList',
    '@id': ids.breadcrumb(url),
    itemListElement: items,
  };
}

/** Page-type specific properties merged into the WebPage node. */
function pageExtras(kind: PageKind): JsonLd {
  switch (kind) {
    case 'home':
      return {};
    case 'services':
      return {
        mainEntity: {
          '@type': 'ItemList',
          name: 'Tax and accounting services',
          itemListElement: services.map((s, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            item: ref(ids.service(s.id)),
          })),
        },
      };
    case 'service_industry':
      return {
        audience: {
          '@type': 'Audience',
          audienceType:
            'Servers, bartenders, front of house staff, bar backs, cooks, restaurant managers and tipped workers in Chicago and Illinois',
        },
        mentions: [{ '@type': 'Thing', name: 'Tipped income' }, { '@type': 'Thing', name: 'Illinois income tax' }],
      };
    case 'tip_tracker':
      return {
        audience: {
          '@type': 'Audience',
          audienceType: 'Servers, bartenders and other tipped hospitality workers',
        },
        mainEntity: {
          '@type': 'WebApplication',
          name: 'River East Tip Tracker',
          applicationCategory: 'FinanceApplication',
          operatingSystem: 'Any',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        },
      };
    case 'about':
    case 'contact':
      return { mainEntity: ref(ids.business) };
    case 'blog':
      return {
        mainEntity: {
          '@type': 'ItemList',
          name: 'River East articles',
          itemListElement: articles.map((article, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            url: `${site.url}${articlePath(article.slug)}`,
            name: article.title,
          })),
        },
      };
    case 'article':
    case 'privacy':
    case 'thank_you':
    case 'not_found':
      return {};
    default: {
      const unreachable: never = kind;
      return unreachable;
    }
  }
}

function faqNode(url: string, faqs: readonly FaqItem[]): JsonLd {
  return {
    '@type': 'FAQPage',
    '@id': ids.faq(url),
    url,
    inLanguage: LANGUAGE,
    isPartOf: ref(ids.page(url)),
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

/**
 * Build the JSON-LD document for a page. Returns `null` for pages that must not
 * be indexed (thank-you, 404).
 */
export function buildSchema(options: SchemaOptions): JsonLd | null {
  const { kind, title, description, image, faqs, path, pageName, article } = options;
  if (!isIndexable(kind)) return null;

  const url = pageUrl(kind, path);
  const meta = pages[kind];

  const graph: JsonLd[] = [
    businessNode(image),
    {
      '@type': 'ImageObject',
      '@id': ids.logo,
      url: `${site.url}/logo.png`,
      contentUrl: `${site.url}/logo.png`,
      width: 512,
      height: 512,
      caption: `${site.name} logo`,
    },
    {
      '@type': 'WebSite',
      '@id': ids.website,
      url: `${site.url}/`,
      name: site.name,
      description: site.description,
      inLanguage: LANGUAGE,
      publisher: ref(ids.business),
    },
    {
      '@type': meta.schemaType,
      '@id': ids.page(url),
      url,
      name: title,
      description,
      inLanguage: LANGUAGE,
      isPartOf: ref(ids.website),
      about: ref(ids.business),
      breadcrumb: ref(ids.breadcrumb(url)),
      primaryImageOfPage: ref(ids.image(url)),
      potentialAction: [{ '@type': 'ReadAction', target: [url] }],
      ...pageExtras(kind),
    },
    imageObject(image, ids.image(url)),
    breadcrumbNode(kind, url, pageName),
    ...serviceNodes(),
  ];

  if (kind === 'article' && article) {
    graph.push({
      '@type': 'BlogPosting',
      '@id': `${url}#article`,
      headline: article.headline,
      description,
      datePublished: article.datePublished,
      dateModified: article.dateModified,
      inLanguage: LANGUAGE,
      mainEntityOfPage: ref(ids.page(url)),
      url,
      author: { '@type': 'Person', name: site.founder, worksFor: ref(ids.business) },
      publisher: ref(ids.business),
      image: image.url,
      isPartOf: ref(ids.website),
    });
  }

  if (faqs?.length) graph.push(faqNode(url, faqs));

  return { '@context': 'https://schema.org', '@graph': graph };
}
