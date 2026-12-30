/**
 * Analytics for River East Tax & Accounting: one GA4 path (gtag.js), no GTM.
 *
 * What this does
 *  - Loads GA4 with privacy-safe settings (no Google Signals, no ad personalization).
 *  - Honors Global Privacy Control / Do Not Track: if either is on, nothing loads and
 *    nothing is stored.
 *  - Captures first-touch and last-touch attribution (UTMs, ad click IDs, referrer) so a
 *    lead can be tied to the campaign that produced it, independent of GA's own model.
 *  - Sends a small, typed set of events (see EventMap) tagged with a placement taken
 *    from the nearest `data-location` attribute in the markup.
 *  - Adds segmentation: `content_group`, `tax_season` and a user-scoped
 *    `audience_interest` (service industry vs business vs individual ...).
 *
 * Never sends: names, emails, phone numbers or message text. Only the chosen topic.
 *
 * Internal/staff traffic: visit any page with `?internal=1` once to be tagged
 * `traffic_type=internal` (and `?internal=0` to undo). Pair with a GA4 data filter.
 * Debugging: add `?ga_debug=1` to see events in GA4 DebugView.
 */

import type { PageKind } from '../data/pages';
import type { Interest } from '../data/content';

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

interface AnalyticsConfig {
  measurementId: string | null;
  pageKind: PageKind;
  contentGroup: string;
}

interface Touch {
  source: string;
  medium: string;
  campaign: string;
  content: string;
  term: string;
  clickId: string;
  landing: string;
  referrer: string;
  ts: number;
}

export type ScrollPercent = 25 | 50 | 75;

/** Every event this site sends, with its parameters. Add new events here first. */
export interface EventMap {
  click_to_call: { link_location: string; link_text: string };
  click_email: { link_location: string; link_text: string };
  get_directions: { link_location: string; link_text: string };
  cta_click: { link_location: string; link_text: string; link_url: string };
  select_content: { content_type: 'service'; content_id: string; link_location: string };
  faq_open: { faq_question: string };
  scroll_depth: { scroll_percent: ScrollPercent };
  contact_form_start: { form_id: string };
  contact_form_error: { form_id: string; error_type: 'validation' | 'network'; field?: string };
  contact_email_app_open: { form_id: string; lead_topic: string };
  generate_lead: {
    form_id: string;
    lead_topic: string;
    lead_interest: Interest;
    has_phone: boolean;
    lead_source: string;
    lead_medium: string;
    lead_campaign: string;
  };
}

export type EventName = keyof EventMap;

type LinkKind = 'phone' | 'email' | 'directions' | 'service' | 'cta' | 'other';

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */

const STORAGE = {
  firstTouch: 're_ft',
  lastTouch: 're_lt',
  interest: 're_interest',
  internal: 're_internal',
} as const;

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const;
const SCROLL_PAGES: readonly PageKind[] = [
  'home',
  'services',
  'service_industry',
  'tip_tracker',
  'about',
  'blog',
  'article',
];
const SCROLL_STEPS: readonly ScrollPercent[] = [25, 50, 75];
const MAX_VALUE_LENGTH = 100;

const SEARCH_ENGINES = /(?:^|\.)(google|bing|duckduckgo|yahoo|ecosia|brave)\.[a-z.]+$/i;
const SOCIAL_NETWORKS =
  /(?:^|\.)(?:facebook|instagram|linkedin|tiktok|reddit|pinterest|youtube|twitter|x)\.com$|^t\.co$|^lnkd\.in$/i;

/* ------------------------------------------------------------------ */
/* State                                                               */
/* ------------------------------------------------------------------ */

let config: AnalyticsConfig | null = null;
let initialised = false;
let allowed = false;
let gaReady = false;

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

function clean(value: string | null | undefined): string {
  return (value ?? '').trim().replace(/\s+/g, ' ').slice(0, MAX_VALUE_LENGTH);
}

function readStore<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeStore(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable (private mode); attribution simply won't persist */
  }
}

function removeStore(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

function readConfig(): AnalyticsConfig | null {
  const el = document.getElementById('analytics-config');
  if (!el?.textContent) return null;
  try {
    return JSON.parse(el.textContent) as AnalyticsConfig;
  } catch {
    return null;
  }
}

/** True when the browser asks not to be tracked (Global Privacy Control or Do Not Track). */
function privacySignalDeniesTracking(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean; doNotTrack?: string | null };
  const win = window as Window & { doNotTrack?: string };
  return nav.globalPrivacyControl === true || nav.doNotTrack === '1' || win.doNotTrack === '1';
}

function isTaxSeason(now = new Date()): boolean {
  return now.getMonth() <= 3; // January – April
}

/* ------------------------------------------------------------------ */
/* Attribution (first touch / last touch)                              */
/* ------------------------------------------------------------------ */

function stripWww(host: string): string {
  return host.replace(/^www\./, '');
}

/** Referrer host if it is a different site, else empty. */
function externalReferrerHost(): string {
  if (!document.referrer) return '';
  try {
    const host = stripWww(new URL(document.referrer).hostname);
    return host === stripWww(location.hostname) ? '' : host;
  } catch {
    return '';
  }
}

function touchFromReferrer(host: string): Pick<Touch, 'source' | 'medium'> {
  const engine = SEARCH_ENGINES.exec(host);
  if (engine?.[1]) {
    return { source: engine[1].toLowerCase(), medium: 'organic' };
  }
  if (SOCIAL_NETWORKS.test(host)) {
    return { source: host, medium: 'social' };
  }
  return { source: host, medium: 'referral' };
}

/** Click IDs imply a paid source even when no UTMs are present (auto-tagging). */
function touchFromClickId(params: URLSearchParams): Pick<Touch, 'source' | 'medium' | 'clickId'> | null {
  const gclid = params.get('gclid') ?? params.get('gbraid') ?? params.get('wbraid');
  if (gclid) return { source: 'google', medium: 'cpc', clickId: clean(gclid) };
  const msclkid = params.get('msclkid');
  if (msclkid) return { source: 'bing', medium: 'cpc', clickId: clean(msclkid) };
  const fbclid = params.get('fbclid');
  if (fbclid) return { source: 'facebook', medium: 'social', clickId: clean(fbclid) };
  return null;
}

function buildTouch(): Touch | null {
  const params = new URLSearchParams(location.search);
  const base = {
    landing: `${location.pathname}`,
    referrer: externalReferrerHost(),
    ts: Date.now(),
  };

  const utm = Object.fromEntries(UTM_KEYS.map((key) => [key, clean(params.get(key))])) as Record<
    (typeof UTM_KEYS)[number],
    string
  >;
  const fromClickId = touchFromClickId(params);

  if (utm.utm_source || fromClickId) {
    return {
      source: utm.utm_source || fromClickId?.source || '',
      medium: utm.utm_medium || fromClickId?.medium || '',
      campaign: utm.utm_campaign,
      content: utm.utm_content,
      term: utm.utm_term,
      clickId: fromClickId?.clickId ?? '',
      ...base,
    };
  }

  if (base.referrer) {
    const { source, medium } = touchFromReferrer(base.referrer);
    return { source, medium, campaign: '', content: '', term: '', clickId: '', ...base };
  }

  return null;
}

const DIRECT_TOUCH = (): Touch => ({
  source: '(direct)',
  medium: '(none)',
  campaign: '',
  content: '',
  term: '',
  clickId: '',
  landing: location.pathname,
  referrer: '',
  ts: Date.now(),
});

function captureAttribution(): void {
  const incoming = buildTouch();
  const hasFirst = readStore<Touch>(STORAGE.firstTouch) !== null;

  if (incoming) {
    writeStore(STORAGE.lastTouch, incoming);
    if (!hasFirst) writeStore(STORAGE.firstTouch, incoming);
    return;
  }
  if (!hasFirst) writeStore(STORAGE.firstTouch, DIRECT_TOUCH());
}

/**
 * Flat key/value attribution for forms and lead emails. Empty when the visitor's
 * browser signals "do not track".
 */
export function getAttribution(): Record<string, string> {
  if (!allowed) return {};
  const first = readStore<Touch>(STORAGE.firstTouch) ?? DIRECT_TOUCH();
  const last = readStore<Touch>(STORAGE.lastTouch) ?? first;
  return {
    ft_source: first.source,
    ft_medium: first.medium,
    ft_campaign: first.campaign,
    ft_content: first.content,
    ft_term: first.term,
    lt_source: last.source,
    lt_medium: last.medium,
    lt_campaign: last.campaign,
    lt_content: last.content,
    lt_term: last.term,
    click_id: last.clickId || first.clickId,
    landing_page: first.landing,
    referrer: first.referrer,
  };
}

/** One readable line, e.g. "google / organic" or "newsletter / email / spring-promo". */
export function attributionSummary(): string {
  const a = getAttribution();
  if (!a.ft_source) return '';
  const first = [a.ft_source, a.ft_medium, a.ft_campaign].filter(Boolean).join(' / ');
  const last = [a.lt_source, a.lt_medium, a.lt_campaign].filter(Boolean).join(' / ');
  return first === last ? first : `first: ${first}; last: ${last}`;
}

/* ------------------------------------------------------------------ */
/* Audience interest (user-scoped segment)                             */
/* ------------------------------------------------------------------ */

export function noteInterest(interest: Interest): void {
  if (!allowed) return;
  writeStore(STORAGE.interest, interest);
  window.gtag?.('set', 'user_properties', { audience_interest: interest });
}

function currentInterest(): Interest | null {
  return readStore<Interest>(STORAGE.interest);
}

/* ------------------------------------------------------------------ */
/* GA4                                                                 */
/* ------------------------------------------------------------------ */

function bootGtag(measurementId: string, cfg: AnalyticsConfig): void {
  const params = new URLSearchParams(location.search);
  const internalParam = params.get('internal');
  if (internalParam === '1') writeStore(STORAGE.internal, true);
  if (internalParam === '0') removeStore(STORAGE.internal);

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // gtag.js requires the `arguments` object itself, not an array.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer.push(arguments);
  };
  const gtag = window.gtag;

  // Analytics only. Ad storage stays denied until an ads program (and consent UX) exists.
  gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  gtag('js', new Date());

  const interest = currentInterest();
  if (interest) gtag('set', 'user_properties', { audience_interest: interest });

  // Sent with every event; register as event-scoped custom dimensions in GA4.
  gtag('set', {
    tax_season: isTaxSeason() ? 'tax_season' : 'off_season',
    page_kind: cfg.pageKind,
  });

  gtag('config', measurementId, {
    content_group: cfg.contentGroup,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    ...(readStore<boolean>(STORAGE.internal) ? { traffic_type: 'internal' } : {}),
    ...(params.get('ga_debug') === '1' ? { debug_mode: true } : {}),
  });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.append(script);
  gaReady = true;
}

/** Send a typed event. Safe to call anywhere: no-ops when analytics is off. */
export function track<N extends EventName>(name: N, params: EventMap[N]): void {
  if (!allowed) return;
  const payload = { ...params, transport_type: 'beacon' };
  if (gaReady && window.gtag) {
    window.gtag('event', name, payload);
  } else if (import.meta.env.DEV) {
    console.debug('[analytics]', name, payload);
  }
}

/* ------------------------------------------------------------------ */
/* Click, FAQ and scroll tracking                                      */
/* ------------------------------------------------------------------ */

function placementOf(el: Element): string {
  return el.closest<HTMLElement>('[data-location]')?.dataset.location ?? 'content';
}

function classifyLink(a: HTMLAnchorElement): LinkKind {
  const href = a.getAttribute('href') ?? '';
  if (href.startsWith('tel:')) return 'phone';
  if (href.startsWith('mailto:')) return 'email';
  if (href.includes('google.com/maps')) return 'directions';
  if (a.dataset.contentId) return 'service';
  if (a.classList.contains('btn') || a.hasAttribute('data-cta')) return 'cta';
  return 'other';
}

function handleLinkClick(a: HTMLAnchorElement): void {
  const kind = classifyLink(a);
  const link_location = placementOf(a);
  const link_text = clean(a.textContent);

  switch (kind) {
    case 'phone':
      track('click_to_call', { link_location, link_text });
      return;
    case 'email':
      track('click_email', { link_location, link_text });
      return;
    case 'directions':
      track('get_directions', { link_location, link_text });
      return;
    case 'service':
      track('select_content', {
        content_type: 'service',
        content_id: a.dataset.contentId ?? '',
        link_location,
      });
      return;
    case 'cta':
      track('cta_click', { link_location, link_text, link_url: `${a.pathname}${a.hash}` });
      return;
    case 'other':
      return;
    default: {
      const unreachable: never = kind;
      return unreachable;
    }
  }
}

function bindClicks(): void {
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const anchor = target.closest('a');
    if (anchor) handleLinkClick(anchor);
  });
}

function bindFaq(): void {
  // `toggle` does not bubble, so listen in the capture phase.
  document.addEventListener(
    'toggle',
    (event) => {
      const details = event.target;
      if (!(details instanceof HTMLDetailsElement) || !details.open || !details.closest('.faq')) return;
      track('faq_open', { faq_question: clean(details.querySelector('summary')?.textContent) });
    },
    true,
  );
}

function bindScroll(kind: PageKind): void {
  if (!SCROLL_PAGES.includes(kind)) return;
  const fired = new Set<ScrollPercent>();
  let queued = false;

  const check = () => {
    queued = false;
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    if (scrollable <= 0) return;
    const percent = (window.scrollY / scrollable) * 100;
    for (const step of SCROLL_STEPS) {
      if (percent >= step && !fired.has(step)) {
        fired.add(step);
        track('scroll_depth', { scroll_percent: step });
      }
    }
  };

  window.addEventListener(
    'scroll',
    () => {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(check);
    },
    { passive: true },
  );
}

/* ------------------------------------------------------------------ */
/* Init                                                                */
/* ------------------------------------------------------------------ */

export function initAnalytics(): void {
  if (initialised) return;
  initialised = true;

  config = readConfig();
  if (!config) return;

  allowed = !privacySignalDeniesTracking();
  if (!allowed) return;

  captureAttribution();
  if (config.pageKind === 'service_industry' || config.pageKind === 'tip_tracker') {
    noteInterest('service_industry');
  }
  if (config.measurementId) bootGtag(config.measurementId, config);

  bindClicks();
  bindFaq();
  bindScroll(config.pageKind);
}
