// Fills every [data-render] container from site/data. DOM is built with createElement +
// textContent only (no innerHTML), so data can never inject markup.
import { BOOKING_URL, CTA_LABEL, CONTACT_EMAIL, CONTACT_PHONE, LOGO_MARK_URL } from '../config.js';
import { slides, services, pricing, how, finalCta } from '../../data/copy.js';
import {
  SETUP_FEE, models, serviceGroups, tiers, trial, breakEven, planFacts, formatUSD,
} from '../../data/pricing.js';

let d; // document being rendered

function el(tag, attrs = {}, ...children) {
  const node = d.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c != null) node.append(c);
  return node;
}

function cta(className, srSuffix) {
  return el('a', { class: className, href: BOOKING_URL, 'data-cta': true },
    CTA_LABEL,
    srSuffix ? el('span', { class: 'sr-only', text: ` (${srSuffix})` }) : null,
    ' ',
    el('span', { class: 'btn__dot', 'aria-hidden': 'true' }));
}

function shell(section, id, title, lede, eyebrow) {
  const inner = el('div', { class: 'section__inner' },
    el('header', { class: 'section__head' },
      eyebrow ? el('p', { class: 'section__eyebrow', text: eyebrow }) : null,
      el('h2', { class: 'section__title', id: `${id}-title`, text: title }),
      lede ? el('p', { class: 'section__lede', text: lede }) : null));
  section.replaceChildren(inner);
  return inner;
}

// Title with "\n" -> text + <br> nodes (splitTitle handles the rest).
function setLines(node, text) {
  text.split('\n').forEach((line, i) => { if (i) node.append(el('br')); node.append(line); });
}

/** Split a .slide-title into per-char spans; keeps <br>, keeps words unbreakable, adds sr-only text. */
export function splitTitle(title) {
  if (title.dataset.split) return;
  const lines = [[]];
  for (const n of title.childNodes) {
    if (n.nodeName === 'BR') lines.push([]);
    else lines[lines.length - 1].push(n.textContent);
  }
  const lineText = lines.map((l) => l.join('').replace(/\s+/g, ' ').trim());
  const visual = el('span', { 'aria-hidden': 'true' });
  let i = 0;
  lineText.forEach((line, li) => {
    if (li) visual.append(el('br'));
    line.split(' ').filter(Boolean).forEach((word, wi) => {
      if (wi) visual.append(' ');
      const w = el('span', { class: 'word' });
      for (const ch of word) w.append(el('span', { class: 'char', style: `--i:${i++}`, text: ch }));
      visual.append(w);
    });
  });
  title.replaceChildren(visual, el('span', { class: 'sr-only', text: lineText.filter(Boolean).join(' ') }));
  title.dataset.split = 'true';
}

function renderSlides(container) {
  container.replaceChildren(...slides.map((s, idx) => {
    const n = idx + 1;
    const h = el('h2', { class: 'slide-title' });
    setLines(h, s.title);
    return el('article', { class: `slide slide--${n}`, 'data-slide': n, id: s.id }, h,
      el('p', { class: 'slide-desc', text: s.body }));
  }));
}

function renderServices(section) {
  const inner = shell(section, 'services', services.title, services.lede, services.eyebrow);
  inner.append(el('div', { class: 'services-grid' }, serviceGroups.map((g) =>
    el('article', { class: 'service-group', 'data-tier': g.from },
      el('header', { class: 'service-group__head' },
        el('h3', { class: 'service-group__title', text: g.name }),
        el('p', { class: 'service-group__tier', text: services.tierLabel(g.from) })),
      el('ul', { class: 'service-list' }, g.items.map((it) =>
        el('li', { class: 'service-item' },
          el('span', { class: 'service-item__name', text: it.name }),
          it.detail ? el('span', { class: 'service-item__detail', text: it.detail }) : null)))))));
}

const DEFAULT_MODEL = 'standard';

function renderPricing(section) {
  const inner = shell(section, 'pricing', pricing.title, pricing.lede, pricing.eyebrow);
  const model = models[DEFAULT_MODEL];
  section.dataset.model = DEFAULT_MODEL; // drives the switch's sliding thumb (CSS)

  inner.append(
    el('div', { class: 'pricing-switch', role: 'group', 'aria-label': pricing.switchLabel },
      el('span', { class: 'pricing-switch__thumb', 'aria-hidden': 'true' }),
      Object.values(models).map((m) => el('button', {
        class: 'pricing-switch__btn', type: 'button', 'data-model': m.id,
        'aria-pressed': String(m.id === DEFAULT_MODEL), text: m.label,
      }))),
    el('p', { class: 'pricing-note', 'aria-live': 'polite', text: model.note }),
    el('div', { class: 'plans' }, tiers.map((t) => {
      const p = model.prices[t.tier];
      const groups = serviceGroups.filter((g) => g.from === t.tier);
      return el('article', { class: 'plan', 'data-tier': t.tier },
        el('h3', { class: 'plan__name', text: t.name }),
        el('p', { class: 'plan__price' },
          el('span', { class: 'plan__amount', text: formatUSD(p.monthly) }), ' ',
          el('span', { class: 'plan__per', text: pricing.per }), ' ',
          el('span', { class: 'plan__plus', text: p.share ? pricing.plusShare(p.share) : '' })),
        el('p', { class: 'plan__summary', text: t.summary }),
        el('p', { class: 'plan__setup', text: pricing.setup(formatUSD(SETUP_FEE)) }),
        el('ul', { class: 'plan__features' },
          t.tier > 1 ? el('li', { class: 'plan__features-lead', text: pricing.everythingIn(t.tier - 1) }) : null,
          groups.flatMap((g) => g.items.map((it) => el('li', { text: it.name })))),
        cta('btn btn--ghost', t.name));
    })),
    el('div', { class: 'pricing-trial' },
      el('h3', { text: trial.title }),
      el('p', { text: `${trial.headline}. ${trial.body}` }),
      el('div', { class: 'trial-plans' }, trial.plans.map((tp) =>
        el('div', { class: 'trial-plan' },
          el('p', { class: 'trial-plan__label', text: tp.label }),
          el('p', { class: 'plan__price' },
            el('span', { class: 'plan__amount', text: formatUSD(tp.monthly) }), ' ',
            el('span', { class: 'plan__per', text: pricing.per }), ' ',
            el('span', { class: 'plan__plus', text: pricing.plusShare(tp.share) }))))),
      el('ul', {}, trial.notes.map((n) => el('li', { text: n })))),
    el('div', { class: 'pricing-facts' },
      el('h3', { text: pricing.factsTitle }),
      el('ul', {}, planFacts.map((f) => el('li', { text: f })))),
    el('div', { class: 'breakeven' },
      el('h3', { text: pricing.breakEvenTitle }),
      el('p', { text: breakEven.intro }),
      el('table', { class: 'breakeven__table' },
        el('caption', { text: pricing.breakEvenCaption }),
        el('thead', {}, el('tr', {}, pricing.breakEvenHead.map((h) => el('th', { scope: 'col', text: h })))),
        el('tbody', {}, breakEven.rows.map((r) => el('tr', {},
          el('th', { scope: 'row', text: `Tier ${r.tier}` }),
          el('td', { 'data-label': pricing.breakEvenHead[1], text: r.standard }),
          el('td', { 'data-label': pricing.breakEvenHead[2], text: r.payPerClose }),
          el('td', { 'data-label': pricing.breakEvenHead[3], text: r.breakEven })))))),
  );
}

function renderHow(section) {
  const inner = shell(section, 'how', how.title, null, how.eyebrow);
  inner.append(el('ol', { class: 'steps' }, how.steps.map((s, i) =>
    el('li', { class: 'step' },
      el('span', { class: 'step__num', 'aria-hidden': 'true', text: String(i + 1).padStart(2, '0') }),
      el('h3', { class: 'step__title', text: s.title }),
      el('p', { class: 'step__body', text: s.body })))));
}

function renderBook(section) {
  section.replaceChildren(el('div', { class: 'section__inner' },
    el('div', { class: 'cta-final' },
      // The mark is the static fallback and, with WebGL, the (hidden) slot main.js frames the live emblem into.
      el('img', { class: 'cta-final__mark', src: LOGO_MARK_URL, alt: '', width: 500, height: 500, loading: 'lazy', decoding: 'async' }),
      finalCta.eyebrow ? el('p', { class: 'section__eyebrow', text: finalCta.eyebrow }) : null,
      el('h2', { class: 'section__title', id: 'book-title', text: finalCta.title }),
      el('p', { class: 'cta-final__body', text: finalCta.body }),
      cta('btn btn--primary btn--lg'))));
}

function renderContact(list) {
  const items = [];
  if (CONTACT_EMAIL) items.push(el('li', {}, el('a', { href: `mailto:${CONTACT_EMAIL}`, text: CONTACT_EMAIL })));
  if (CONTACT_PHONE) items.push(el('li', {}, el('a', { href: `tel:${CONTACT_PHONE.replace(/[^\d+]/g, '')}`, text: CONTACT_PHONE })));
  list.replaceChildren(...items);
  list.hidden = items.length === 0;
}

const renderers = {
  slides: renderSlides, services: renderServices, pricing: renderPricing,
  how: renderHow, book: renderBook, contact: renderContact,
};

export function renderSections(doc) {
  d = doc;
  for (const node of doc.querySelectorAll('[data-render]')) renderers[node.dataset.render]?.(node);
  for (const t of doc.querySelectorAll('.slide-title')) splitTitle(t);
}
