// Site copy for the repeated blocks. Every claim is quoted or condensed from source-materials/Pod Pricing Plans.html;
// nothing here is invented (no stats, clients or testimonials). Prices come from the generated pricing data.
import { MODELS } from './pricing.js';

const std = MODELS.std.prices;

// Main tagline (owner, round 3). Mirrored as static text in index.html (<title>, meta/OG/Twitter, JSON-LD, hero H1,
// footer) for crawlers and the no-JS page; render.js fills every [data-tagline] from here and qa/shoot.mjs asserts they match.
export const TAGLINE = 'Your 24/7 Agent Workforce';

// Positioning (owner): each business gets its own private AI agent with full access; the owner stays in control.
// The product name appears exactly once on the page (About caption).
export const AGENT_PRODUCT_NAME = 'Grok Bot'; // TODO(owner): rename if needed

// Hero card carousel (template "HeroCard")
export const heroCards = [
  { caption: 'Tier 1', title: 'Website with an AI chat agent' },
  { caption: 'Tier 2', title: 'Local SEO and Google Business Profile' },
  { caption: 'Tier 3', title: 'Paid ads on Meta and Google' },
];

// Black photo cards (template "Portfolio"): the three tiers + the trial
export const pods = [
  {
    img: 'pod-tier1.jpg', alt: 'A barber cutting a client’s hair in a small shop',
    meta: `Tier 1 — ${std[0]}/mo`, title: 'Website and front desk',
    desc: 'A website with an AI chat agent, an AI receptionist and a CRM, built in your own private account and run for you.',
    tags: ['Website with an AI chat agent', 'AI receptionist for calls', 'Online booking with reminders'],
  },
  {
    img: 'pod-tier2.jpg', alt: 'A busy neighbourhood café with customers at tables',
    meta: `Tier 2 — ${std[1]}/mo`, title: 'Content and reach',
    desc: 'Adds social media, local SEO, email and text campaigns and AI invoicing, which usually need separate agencies and software.',
    tags: ['Social media editing', 'Local SEO and Google Business Profile', 'Email and text campaigns'],
  },
  {
    img: 'pod-tier3.jpg', alt: 'Contractors at work on a building site, seen from above',
    meta: `Tier 3 — ${std[2]}/mo`, title: 'Ads and growth',
    desc: 'Adds managed Google and Meta ads and AI follow-up calls to old leads.',
    tags: ['Paid ads on Meta and Google', 'AI calls to old and missed leads', 'Weekly results report'],
  },
  {
    img: 'pod-trial.jpg', alt: 'A small clothing boutique with shelves and racks',
    meta: 'Free trial · 1 month', title: 'Free trial',
    desc: 'Try it for a month with no monthly fee and no setup fee. You only pay what the tools cost us to run your trial, with no markup and no profit for us. Most trials cost about $5–40 for the month.',
    tags: ['Tier 1 services', 'Tier 2 services'],
  },
];

// Hover-fill rows (template "Services")
export const services = [
  { title: 'Website with an AI chat agent', desc: 'Built, hosted and kept up to date' },
  { title: 'AI receptionist for calls', desc: 'Answers 24/7, books and qualifies' },
  { title: 'Social media editing', desc: 'Short clips and posts made from your videos' },
  { title: 'Email and text campaigns', desc: 'Promotions, follow-ups and win-backs' },
  { title: 'Paid ads on Meta and Google', desc: 'Set up and managed by AI' },
];

// How it works
export const steps = [
  { title: 'Try it for a month', body: 'Try it for a month with no monthly fee and no setup fee. You only pay what the tools cost us to run your trial, with no markup and no profit for us. Most trials cost about $5–40 for the month. Tier 3 has no trial.' },
  { title: 'One-time $1,000 setup', body: 'Builds your website, phone line, CRM and automations in your own account and registers your number for business texting.' },
  { title: 'Your agent gets to work', body: 'Your private AI agent has full access to your website, CRM and marketing, and makes the changes you ask for. You stay in control.' },
  { title: 'One flat monthly fee', body: 'One flat monthly fee per plan, with no share of your sales. Need just one piece? Each service runs on its own, in your own account, managed by us.' },
];

// Black stats panel: only numbers printed on the pricing page
export const stats = [
  { prefix: '$', value: 750, suffix: '/mo', label: 'Tier 1, a flat monthly fee' },
  { value: 1, suffix: ' month', label: 'Free trial on Tiers 1 and 2' },
  { prefix: '$', value: 50, suffix: '', label: 'Prepaid usage balance to start the trial' },
  { value: 0, suffix: '%', label: 'Markup on your ad spend' },
];
