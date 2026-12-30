import type { IconName } from '../components/Icon.astro';

export interface Service {
  id: string;
  icon: IconName;
  title: string;
  summary: string;
  detail: string;
  points: string[];
}

export const services: Service[] = [
  {
    id: 'tax-preparation',
    icon: 'file',
    title: 'Tax Preparation',
    summary:
      'Accurate federal and Illinois returns that capture every deduction and credit you are entitled to.',
    detail:
      'We prepare returns for individuals, corporations and partnerships, with particular depth in the service industry. We stay current on the tax codes and regulations that apply to you, so you take every available deduction and credit and your return is built to minimize your liability and maximize your refund.',
    points: [
      'Individual federal and Illinois returns',
      'Corporation and partnership returns',
      'Tipped-income and multi-job situations',
      'Careful review before anything is filed',
    ],
  },
  {
    id: 'tax-planning',
    icon: 'chart',
    title: 'Tax Planning & Strategy',
    summary:
      'A year-round plan that lowers what you owe next year, not just this year.',
    detail:
      'Planning goes beyond filing a return. We work with you to build a tax strategy that fits your financial goals and long-term plans. By being proactive, we help you reduce your tax liability and keep more of what you earn.',
    points: [
      'Customized strategy for your situation',
      'Estimated payments and withholding checkups',
      'Year-round guidance, not just in tax season',
    ],
  },
  {
    id: 'irs-representation',
    icon: 'shield',
    title: 'IRS Representation & Audit Support',
    summary:
      'Experienced help when a notice arrives, so you are not facing the IRS alone.',
    detail:
      'Dealing with the IRS is stressful and time-consuming. We represent you, work with the IRS on your behalf to resolve issues or disputes, and make sure your rights as a taxpayer are protected.',
    points: [
      'Responding to IRS notices and letters',
      'Audit support and representation',
      'Resolving balances and disputes',
    ],
  },
  {
    id: 'accounting',
    icon: 'book',
    title: 'Accounting & Bookkeeping',
    summary:
      'Clean, current books that give you peace of mind and free up your time.',
    detail:
      'Our professional bookkeepers keep your records accurate and up to date, so you always know where your business stands and tax time is straightforward.',
    points: [
      'Accurate, up-to-date records',
      'Support for small businesses and partnerships',
      'Books that make tax filing simple',
    ],
  },
  {
    id: 'consultation',
    icon: 'chat',
    title: 'Individual Consultation',
    summary:
      'One-on-one advice for your questions, whether you need planning, preparation or strategy.',
    detail:
      'Every client has unique tax needs and concerns. Individual consultations let you sit down with an experienced advisor and get clear answers about planning, preparation, or strategy.',
    points: [
      'Personal, one-on-one conversations',
      'Straight answers in plain language',
      'A clear next step before you leave',
    ],
  },
];

export interface Role {
  title: string;
  note: string;
}

export const serviceRoles: Role[] = [
  { title: 'Servers & Bartenders', note: 'Tip income, tip-outs and multiple employers.' },
  { title: 'Front of House', note: 'Hosts, bussers, food runners and support staff.' },
  { title: 'Bar Backs', note: 'Shared tips and variable pay.' },
  { title: 'Cooks & Kitchen Staff', note: 'Wages, overtime and side income.' },
  { title: 'Managers', note: 'Salaried, hourly and bonus income.' },
  { title: 'Owners & Operators', note: 'Corporation, LLC and partnership returns.' },
];

export interface Step {
  title: string;
  body: string;
}

export const steps: Step[] = [
  {
    title: 'Call to book',
    body: 'Call (312) 794-4100 and choose extension 4 to schedule your appointment.',
  },
  {
    title: 'Meet and share',
    body: 'Bring your W-2s, 1099s and tip records. We ask the right questions and find what others miss.',
  },
  {
    title: 'We prepare and review',
    body: 'Your return is prepared, reviewed, and explained to you before it is filed.',
  },
];

export const testimonial = {
  quote:
    'Absolutely great and welcoming service. Tony and his team will get more money back for you than if you do it on your own. He and his team will work tirelessly to get you a great refund. Highly recommend!',
  author: 'Joann Massillo',
};

export const faqs = [
  {
    q: 'Who do you prepare taxes for?',
    a: 'Individuals, corporations and partnerships. We also specialize in the service industry: servers, bartenders, front of house, bar backs, cooks and managers.',
  },
  {
    q: 'Why does tipped income make taxes harder?',
    a: 'Tips can come from several sources, in cash and on paychecks, across more than one job. The Illinois side can be especially challenging. We have been working with tipped workers for years and know how to document it properly.',
  },
  {
    q: 'How do I book an appointment?',
    a: 'Call (312) 794-4100 and choose extension 4. You can also send a message through our contact page and we will get back to you.',
  },
  {
    q: 'What should I bring to my appointment?',
    a: 'Photo ID, your W-2s and 1099s, any tip or income records you keep, last year’s return if you have it, and any IRS or state notices you have received.',
  },
  {
    q: 'Do you handle IRS notices and audits?',
    a: 'Yes. We offer IRS representation and audit support, working with the IRS on your behalf to resolve issues.',
  },
  {
    q: 'Where are you located?',
    a: 'Our office is at 2001 S. Michigan Ave, Suite 100, Chicago, IL 60616, in the Near South Side.',
  },
];

/**
 * What a visitor is interested in. Used to segment GA4 users and leads
 * (e.g. "service industry" vs "business" audiences).
 */
export type Interest =
  | 'service_industry'
  | 'individual'
  | 'business'
  | 'irs_help'
  | 'accounting'
  | 'general';

export const contactTopics: readonly { label: string; interest: Interest }[] = [
  { label: 'Personal tax return', interest: 'individual' },
  { label: 'Service industry / tipped income', interest: 'service_industry' },
  { label: 'Business, corporation or partnership', interest: 'business' },
  { label: 'IRS notice or audit', interest: 'irs_help' },
  { label: 'Accounting & bookkeeping', interest: 'accounting' },
  { label: 'Something else', interest: 'general' },
];
