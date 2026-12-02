// Site copy. Facts only from source-materials/Pod Pricing Plans.html.
// No testimonials, stats, client names or results: none were provided.

export const nav = [
  { label: 'Services', href: '#services' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'How it works', href: '#how' },
];

// Story slides shown over the 3D logo. Slide 0 (the hero) is static in index.html
// so it is readable even when JavaScript fails; these are slides 1..3.
// `\n` in a title = line break. Keep each line short (huge display type).
export const slides = [
  {
    id: 'slide-1',
    title: 'Front desk,\nalways on',
    body: 'An AI receptionist answers every call 24/7, books and qualifies. Texts, email and web chat get replies too, and your CRM logs every call, text and email.',
  },
  {
    id: 'slide-2',
    title: 'Content\nand reach',
    body: 'Short clips and posts made from your videos, posted to Facebook, Instagram, TikTok, LinkedIn and Google. Local SEO, your Google Business Profile, and email and text campaigns.',
  },
  {
    id: 'slide-3',
    title: 'Ads that\nfollow up',
    body: 'Paid ads on Meta and Google, set up and managed by AI, plus AI calls to old and missed leads. Ad spend goes straight from you to Meta and Google, never marked up.',
  },
];

export const services = {
  title: 'One pod. Everything in it.',
  lede: 'Every plan runs your website, AI receptionist, CRM and marketing as one managed system. Each tier adds a layer on top of the one before.',
  tierLabel: (n) => `Included from Tier ${n}`,
};

export const pricing = {
  title: 'Plans and pricing',
  lede: 'Pick how you want to pay: a flat monthly fee, or a lower monthly fee plus a share of the deals we help you close. Same services in both models.',
  switchLabel: 'Payment model',
  per: '/mo',
  plusShare: (pct) => `+ ${pct}% per closed deal`,
  setup: (fee) => `+ ${fee} one-time setup`,
  everythingIn: (n) => `Everything in Tier ${n}, plus:`,
  factsTitle: 'What every paid plan includes',
  breakEvenTitle: 'Which model fits you',
  breakEvenCaption: 'Monthly closed revenue at which Standard costs less than Pay Per Close',
  breakEvenHead: ['Tier', 'Standard', 'Pay Per Close', 'Break-even'],
};

export const how = {
  title: 'How it works',
  steps: [
    { title: 'Book a free strategy call', body: 'Tell us about your business. We help you pick a tier and a payment model, or start with the free trial.' },
    { title: 'We build your pod', body: 'We build your website, phone line, CRM and automations in your own private account, and register your number for business texting.' },
    { title: 'Your front desk goes live', body: 'The AI receptionist answers calls, texts and chat around the clock, books appointments and logs everything in your CRM.' },
    { title: 'We run it and report back', body: 'We manage and improve the system for you, with a monthly results report, or weekly on Tier 3.' },
  ],
};

export const finalCta = {
  title: 'Let your pod take the calls.',
  body: 'On a free call we find the tier that fits your business and the way you would rather pay.',
};

export const footer = {
  tagline: 'AI growth pods for local businesses.',
};
