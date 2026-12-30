/**
 * Single source of truth for business facts used across the site
 * (header, footer, contact page, structured data).
 * Update here and every page follows.
 */

export const site = {
  name: 'River East Tax & Accounting',
  shortName: 'River East',
  url: 'https://www.rivereastaccounting.com',
  tagline: 'Tax preparation for individuals, businesses and the service industry.',
  description:
    'Full-service tax preparation for individuals, corporations and partnerships in Chicago. Specialists in taxes for servers, bartenders, and hospitality workers. Near South Side, 60616.',

  phone: {
    display: '(312) 794-4100',
    href: 'tel:+13127944100',
    appointmentExt: '4',
    e164: '+13127944100',
  },
  fax: '312-268-7498',
  email: 'support@rivereastaccounting.com',

  address: {
    street: '2001 S. Michigan Ave',
    suite: 'Suite 100',
    city: 'Chicago',
    region: 'IL',
    postalCode: '60616',
    neighborhood: 'Near South Side',
    mapsUrl:
      'https://www.google.com/maps/search/?api=1&query=2001+S+Michigan+Ave+Suite+100+Chicago+IL+60616',
  },

  /** Years in business. Shown as "28+" so it stays true without yearly edits. */
  yearsServing: '28+',

  /**
   * Official profiles for `sameAs`. Only URLs confirmed to be this firm
   * (matching name, phone, address, or website) are listed.
   */
  sameAs: [
    'https://www.facebook.com/RiverEastAccounting',
    'https://www.facebook.com/rivereasttax',
    'https://www.instagram.com/rivereastaccounting',
    'https://www.linkedin.com/company/rivereast-tax-and-accounting-incorporated',
    'https://www.yelp.com/biz/river-east-chicago',
  ] as readonly string[],

  /**
   * Office coordinates from the public listing for 2001 S Michigan Ave Ste 100.
   * Google asks for at least 5 decimal places.
   */
  geo: { latitude: 41.855221, longitude: -87.623311 },

  /** Public name used on the firm's social profiles and directory listings. */
  legalName: 'River East Tax And Accounting Incorporated',

  /** Named on the restored office articles and client testimonials. */
  founder: 'Tony Hancock',

  slogan: 'Tax preparation that works as hard as you do.',

  /** Topics the business is an authority on (structured data `knowsAbout`). */
  knowsAbout: [
    'Individual income tax preparation',
    'Corporation and partnership tax returns',
    'Tipped income and tip reporting',
    'Illinois income tax',
    'IRS representation and audit support',
    'Tax planning',
    'Bookkeeping',
  ] as readonly string[],

  /** GA4 Measurement ID (G-XXXXXXXXXX). Analytics is fully off when unset. */
  ga4MeasurementId: import.meta.env.PUBLIC_GA4_MEASUREMENT_ID as string | undefined,

  /** Published tax-season hours (January – April). */
  hours: {
    seasonLabel: 'January – April',
    rows: [
      { days: 'Monday – Friday', time: '9am – 6pm', open: '09:00', close: '18:00', schema: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] },
      { days: 'Saturday', time: '10am – 4pm', open: '10:00', close: '16:00', schema: ['Saturday'] },
      { days: 'Sunday', time: 'Closed', open: null, close: null, schema: [] },
    ],
  },

  /**
   * Contact form delivery. Set PUBLIC_FORM_ENDPOINT (e.g. a Formspree / Basin /
   * Getform URL) at build time to POST submissions there. When unset, the form
   * falls back to opening the visitor's email app addressed to `email` above.
   */
  formEndpoint: import.meta.env.PUBLIC_FORM_ENDPOINT as string | undefined,
} as const;

export const nav = [
  { label: 'Home', href: '/' },
  { label: 'Services', href: '/our-services' },
  { label: 'Service Industry', href: '/service-industry' },
  { label: 'Tip Tracker', href: '/tip-tracker' },
  { label: 'About', href: '/about-us' },
  { label: 'Contact', href: '/contact-us' },
] as const;

export type NavItem = (typeof nav)[number];
