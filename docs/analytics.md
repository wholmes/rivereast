# Analytics & SEO setup

How tracking works on this site, what to configure in GA4 so the data is usable, and how to
tag campaign links. Code lives in `src/scripts/analytics.ts` (events), `src/lib/schema.ts`
(structured data) and `src/data/pages.ts` (page registry).

## 1. Turn it on

1. In GA4: Admin → Data streams → Web → copy the **Measurement ID** (`G-XXXXXXXXXX`).
2. Set `PUBLIC_GA4_MEASUREMENT_ID` in the host's build environment (see `.env.example`) and rebuild.
3. Leave it unset locally. Events then print to the browser console in dev instead of sending.
4. Verify: open any page with `?ga_debug=1`, then GA4 → Admin → DebugView.

There is exactly one GA4 path (gtag.js). Do not also add GTM or a second snippet for this property.

## 2. Privacy behavior (by design)

- Browsers sending **Global Privacy Control** or **Do Not Track**: nothing loads, nothing is stored.
- Google signals and ad personalization are off; ad storage consent is denied.
- No names, emails, phone numbers or message text are ever sent to GA4 (only the chosen topic).
- The privacy policy page (`/privacy`) describes this. Have it reviewed before launch.

## 3. Events

| Event | When | Key parameters |
|---|---|---|
| `page_view` | every page (automatic) | `content_group` (Home, Services, Service Industry, Tip Tracker, About, Contact, Articles, Legal, Conversion) |
| `click_to_call` | any `tel:` link | `link_location`, `link_text` |
| `click_email` | any `mailto:` link | `link_location`, `link_text` |
| `get_directions` | Google Maps link | `link_location` |
| `cta_click` | any `.btn` or `data-cta` link | `link_location`, `link_text`, `link_url` |
| `select_content` | service card click | `content_type=service`, `content_id`, `link_location` |
| `faq_open` | FAQ question expanded | `faq_question` |
| `scroll_depth` | 25 / 50 / 75% on content pages | `scroll_percent` |
| `contact_form_start` | first focus in the form | `form_id` |
| `contact_form_error` | validation or network failure | `form_id`, `error_type`, `field` |
| `contact_email_app_open` | form used with no form service (email fallback) | `form_id`, `lead_topic` |
| **`generate_lead`** | form accepted by the form service | `lead_topic`, `lead_interest`, `has_phone`, `lead_source`, `lead_medium`, `lead_campaign` |

`generate_lead` fires only when the submission is accepted, then the visitor lands on
`/thank-you` (noindex), which is the conversion URL for Google Ads or funnels. The email fallback
is deliberately **not** a lead: opening an email app does not mean a message was sent.

Sent with every event (via `gtag('set')`): `tax_season` (`tax_season` Jan–Apr, else `off_season`)
and `page_kind`. User property: `audience_interest`
(`service_industry` | `individual` | `business` | `irs_help` | `accounting` | `general`),
set when someone views the Service Industry page or picks a form topic.

### Placement (`link_location`)

Taken from the nearest `data-location` attribute. Current values: `nav`, `hero`, `page_hero`,
`services_grid`, `service_industry_section`, `service_industry_month`, `faq`, `cta_section`,
`contact_form`, `contact_info`, `call_bar`, `footer`, `thank_you`, `articles_list`, `home_articles`; anything else reports as `content`.
To track a new button: give its section a `data-location` and make the link a `.btn` (or add `data-cta`).

## 4. GA4 Admin checklist

**Enhanced measurement** (Data streams → Web → gear): keep Page views, Scrolls, Outbound clicks,
File downloads. Turn **off** Form interactions (we track our own), Site search and Video.

**Key events** (Admin → Events → mark as key event): `generate_lead`, `click_to_call`,
`get_directions`. Optionally `click_email`.

**Custom dimensions** (Admin → Custom definitions → Create). Without these the parameters are
collected but not reportable.

| Scope | Dimension name | Event parameter / user property |
|---|---|---|
| Event | Link location | `link_location` |
| Event | Link text | `link_text` |
| Event | Lead topic | `lead_topic` |
| Event | Lead interest | `lead_interest` |
| Event | Lead source | `lead_source` |
| Event | Lead medium | `lead_medium` |
| Event | Lead campaign | `lead_campaign` |
| Event | Tax season | `tax_season` |
| Event | Page kind | `page_kind` |
| Event | Service | `content_id` |
| Event | FAQ question | `faq_question` |
| Event | Scroll percent | `scroll_percent` |
| Event | Form ID | `form_id` |
| Event | Form error type | `error_type` |
| Event | Has phone | `has_phone` |
| User | Audience interest | `audience_interest` |

**Internal traffic:** Admin → Data streams → Configure tag settings → Define internal traffic,
create a rule with `traffic_type` = `internal`, then activate the "Internal Traffic" data filter
(Admin → Data filters). Staff visit any page once with `?internal=1` (undo with `?internal=0`).

**Audiences** (Admin → Audiences) worth creating:

- Service industry interest: `audience_interest` = `service_industry`
- Leads: event `generate_lead`
- Phone-intent, not yet converted: `click_to_call` and no `generate_lead`
- Engaged non-converters: `scroll_depth` ≥ 50 and no key events
- Business owners: `audience_interest` = `business`
- IRS help: `audience_interest` = `irs_help`

**Other:** data retention to 14 months; link Search Console (Admin → Product links) so organic
queries sit beside behavior; consider assigning a `value` to `generate_lead` once average client
value is known.

**Useful explorations**

- Funnel: `page_view` → `contact_form_start` → `generate_lead` (segment by Lead interest and Tax season).
- Leads by campaign: rows `Lead source / Lead medium / Lead campaign`, values `generate_lead` count.
- Phone vs form: compare `click_to_call` and `generate_lead` by Link location.

## 5. UTM tagging for links you place elsewhere

GA4 reads UTMs from the landing URL automatically, and the site also stores first and last touch
and sends them with every contact-form lead (`ft_*` and `lt_*` fields plus `click_id`, `landing_page`,
`referrer`), so leads can be tied to a campaign even if GA4's attribution model changes.

Conventions: lowercase, underscores, no spaces.

| Parameter | Meaning | Examples |
|---|---|---|
| `utm_source` | where the link lives | `google`, `facebook`, `newsletter`, `flyer`, `yelp` |
| `utm_medium` | type of channel | `cpc`, `organic`, `email`, `social`, `qr` |
| `utm_campaign` | the initiative | `service_industry_month_2027`, `tax_season_2027`, `gbp_listing` |
| `utm_content` | the specific link or creative | `website_button`, `appointment_button`, `restaurant_name` |
| `utm_term` | paid keyword, if any | `tax_preparer_chicago` |

Examples:

```text
Google Business Profile website link
  https://www.rivereastaccounting.com/?utm_source=google&utm_medium=organic&utm_campaign=gbp_listing&utm_content=website_button

Flyer QR code for a restaurant
  https://www.rivereastaccounting.com/service-industry?utm_source=flyer&utm_medium=qr&utm_campaign=service_industry_month_2027&utm_content=<restaurant_name>

Email newsletter
  https://www.rivereastaccounting.com/contact-us?utm_source=newsletter&utm_medium=email&utm_campaign=tax_season_2027&utm_content=book_button
```

**Do not put UTMs on links inside the site.** They overwrite the visitor's real source in GA4.
On-site placement is tracked with `link_location` instead.

## 6. SEO structured data

Every indexable page emits one connected JSON-LD `@graph` (`src/lib/schema.ts`):
`AccountingService` (the business) ← `WebSite` ← `WebPage` / `AboutPage` / `ContactPage` /
`CollectionPage`, plus `BreadcrumbList`, `Service` nodes for each offering, `FAQPage` where FAQs
are shown, and `ImageObject` for the logo and page image. Nodes reference each other by stable `@id`.

Deliberate choices:

- No `aggregateRating` (no verifiable review count; self-serving ratings violate Google's guidelines).
- Opening hours are scoped to the real **January–April** window and roll forward on each build, so
  they are never claimed year-round. Rebuild the site at least once a year (before January).
- `geo` and `sameAs` use confirmed public listing values in `src/data/site.ts`. Add a Google
  Business Profile URL there when the stable Maps CID or g.page link is known.
- LLM discovery lives at `/llms.txt`, with markdown versions of each public page and `/llms-full.txt`.
  See `docs/seo.md`.
- `/thank-you` and `/404` carry no schema and are `noindex`, `nofollow`, and out of the sitemap.

Validate after deploy: Google Rich Results Test and validator.schema.org on the live URLs.
