// Plans and pricing. Every number and feature name here comes from
// source-materials/Pod Pricing Plans.html. Do not add numbers that are not in that file.

export const SETUP_FEE = 1000;

// Same services in both payment models.
export const models = {
  standard: {
    id: 'standard',
    label: 'Standard',
    note: 'A flat monthly fee. No share of your sales.',
    prices: { 1: { monthly: 750, share: null, code: 'STD-T1' }, 2: { monthly: 1250, share: null, code: 'STD-T2' }, 3: { monthly: 1750, share: null, code: 'STD-T3' } },
  },
  payPerClose: {
    id: 'payPerClose',
    label: 'Pay Per Close',
    note: 'A lower monthly fee, plus a share of each deal we help you close. The rate goes up with the tier because higher tiers bring in more leads through social, SEO and paid ads.',
    prices: { 1: { monthly: 550, share: 8, code: 'PPC-T1' }, 2: { monthly: 850, share: 10, code: 'PPC-T2' }, 3: { monthly: 1150, share: 12, code: 'PPC-T3' } },
  },
};

// Service groups; `from` = lowest tier that includes it.
export const serviceGroups = [
  {
    name: 'Website and front desk',
    from: 1,
    items: [
      { name: 'Website with an AI chat agent', detail: 'Built, hosted and kept up to date' },
      { name: 'Domain, hosting and SSL', detail: '' },
      { name: 'AI receptionist for calls', detail: 'Answers 24/7, books and qualifies' },
      { name: 'AI replies to texts, email and web chat', detail: '' },
      { name: 'Online booking with reminders', detail: '' },
      { name: 'CRM with every call, text and email logged', detail: '' },
      { name: 'Review requests and AI review replies', detail: '' },
    ],
  },
  {
    name: 'Content and reach',
    from: 2,
    items: [
      { name: 'Social media editing', detail: 'Short clips and posts made from your videos' },
      { name: 'Posting to multiple platforms', detail: 'Facebook, Instagram, TikTok, LinkedIn, Google' },
      { name: 'Local SEO and Google Business Profile', detail: '' },
      { name: 'Email and text campaigns', detail: 'Promotions, follow-ups and win-backs' },
    ],
  },
  {
    name: 'Ads and growth',
    from: 3,
    items: [
      { name: 'Paid ads on Meta and Google', detail: 'Set up and managed by AI' },
      { name: 'AI ad creative and testing', detail: '' },
      { name: 'AI calls to old and missed leads', detail: '' },
      { name: 'Weekly results report', detail: 'Monthly report on Tiers 1 and 2' },
      { name: 'Priority support', detail: '' },
    ],
  },
];

export const tiers = [
  { tier: 1, name: 'Tier 1', group: 'Website and front desk', summary: 'A website, an AI receptionist that answers every call, text and chat, and a CRM, all run for you.' },
  { tier: 2, name: 'Tier 2', group: 'Content and reach', summary: 'Everything in Tier 1, plus social media, local SEO and email and text campaigns.' },
  { tier: 3, name: 'Tier 3', group: 'Ads and growth', summary: 'Everything in Tier 2, plus fully managed Google and Meta ads and AI calls that follow up old leads.' },
];

export const trial = {
  title: 'Free trial · 1 month',
  headline: 'Try it for a month with no monthly fee and no setup fee',
  body: 'You only pay a share of the deals we help you close during the trial.',
  plans: [
    { code: 'TRIAL-T1', tier: 1, label: 'Tier 1 services', monthly: 0, share: 20 },
    { code: 'TRIAL-T2', tier: 2, label: 'Tier 2 services', monthly: 0, share: 25 },
  ],
  notes: [
    'Trials run on a shared account with shared resources. Paid plans run on your own isolated account.',
    'Tier 3 has no trial.',
    'To continue after the trial, choose any paid plan. The $1,000 setup fee covers moving everything from the shared trial account to your own isolated account.',
  ],
};

// Monthly closed revenue above which Standard costs less than Pay Per Close.
export const breakEven = {
  intro: 'Pay Per Close costs less until your closed revenue from our leads passes the point below. Past that point, Standard is cheaper.',
  rows: [
    { tier: 1, standard: '$750', payPerClose: '$550 + 8%', breakEven: '$2,500 /mo' },
    { tier: 2, standard: '$1,250', payPerClose: '$850 + 10%', breakEven: '$4,000 /mo' },
    { tier: 3, standard: '$1,750', payPerClose: '$1,150 + 12%', breakEven: '$5,000 /mo' },
  ],
};

// "What every paid plan includes" in the source.
export const planFacts = [
  'A one-time $1,000 setup fee on every paid plan, including when you move up from the free trial.',
  'Your own isolated account: separate CRM, phone numbers, data and AI manager.',
  "A closed deal is a paying customer who came through a lead, call, chat or booking we handled, tracked in your CRM for 90 days. The percentage applies to that customer's first purchase and is billed monthly. Refunded deals are credited back.",
  'Ad spend is paid by you, straight to Meta and Google. It is never marked up.',
];

export const setupDescription = 'This covers building your website, phone line, CRM and automations in your own private account, and registering your number for business texting.';

export const formatUSD = (n) => '$' + n.toLocaleString('en-US');
