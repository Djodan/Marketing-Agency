// Fills the [data-render] slots in index.html from site/data/content.js.
import { heroCards, pods, services, steps, stats, AGENT_PRODUCT_NAME, TAGLINE } from '../../data/content.js';
import { CONTACT_EMAIL, CONTACT_PHONE } from '../config.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const icon = id => `<svg class="ico" aria-hidden="true"><use href="#${id}"/></svg>`;
const pad = k => String(k + 1).padStart(2, '0');

const templates = {
  heroCards: () => heroCards.map(c =>
    `<div class="hero-card__item"><p class="hero-card__caption">${esc(c.caption)}</p><p class="hero-card__title">${esc(c.title)}</p></div>`).join(''),

  pods: () => pods.map((p, k) => `
    <li data-reveal style="--d:${k * 90}ms;--ty:48px">
      <a class="pod-card" href="#pricing" data-scroll>
        <img class="pod-card__img" src="assets/images/${p.img}" alt="${esc(p.alt)}" loading="lazy" width="1200" height="800">
        <span class="pod-card__top"><span>${esc(p.meta)}</span><span class="pod-card__badge">${icon('i-arrow-ur')}</span></span>
        <span class="pod-card__body">
          <h3 class="pod-card__title">${esc(p.title)}</h3>
          <span class="pod-card__desc">${esc(p.desc)}</span>
          <span class="pod-card__tags">${p.tags.map(t => `<span class="chip">${esc(t)}</span>`).join('')}</span>
        </span>
      </a>
    </li>`).join(''),

  services: () => services.map((s, k) => `
    <li data-reveal style="--d:${k * 80}ms">
      <a class="svc-row" href="#pricing" data-scroll>
        <span class="svc-row__num">${pad(k)}</span>
        <h3 class="svc-row__title">${esc(s.title)}</h3>
        <span class="svc-row__desc">${esc(s.desc)}</span>
        <span class="svc-row__badge">${icon('i-arrow-ur')}</span>
      </a>
    </li>`).join(''),

  steps: () => steps.map((s, k) => `
    <li class="step" data-reveal style="--d:${k * 90}ms">
      <span class="step__num" aria-hidden="true">${pad(k)}</span>
      <h3 class="step__title">${esc(s.title)}</h3>
      <p class="step__body">${esc(s.body)}</p>
    </li>`).join(''),

  stats: () => stats.map((s, k) => {
    const full = `${s.prefix || ''}${s.value.toLocaleString('en-US')}${s.suffix || ''}`;
    return `
    <li class="stat" data-reveal style="--d:${k * 90}ms;--ty:20px">
      <p class="stat__num" aria-hidden="true">${esc(s.prefix || '')}<span data-count="${s.value}">${s.value.toLocaleString('en-US')}</span>${s.suffix ? `<span class="stat__unit">${esc(s.suffix)}</span>` : ''}</p>
      <p class="stat__label"><span class="sr-only">${esc(full)}: </span>${esc(s.label)}</p>
    </li>`;
  }).join(''),

  contact: el => el.innerHTML + [
    CONTACT_EMAIL && `<li><a href="mailto:${esc(CONTACT_EMAIL)}"><span>${esc(CONTACT_EMAIL)}</span></a></li>`,
    CONTACT_PHONE && `<li><a href="tel:${esc(CONTACT_PHONE.replace(/[^\d+]/g, ''))}"><span>${esc(CONTACT_PHONE)}</span></a></li>`,
  ].filter(Boolean).join(''),
};

export function renderSections(doc = document) {
  doc.querySelectorAll('[data-render]').forEach(el => {
    const t = templates[el.dataset.render];
    if (t) el.innerHTML = t(el);
  });
  doc.querySelectorAll('[data-agent-line]').forEach(el => { el.textContent = `Meet ${AGENT_PRODUCT_NAME}, your private AI agent.`; });
  doc.querySelectorAll('[data-tagline]').forEach(el => { el.textContent = TAGLINE; });
  // two reveal lines, last two words on line 2 ("Your 24/7" / "Agent Workforce")
  const words = TAGLINE.split(' '), lines = [words.slice(0, -2).join(' '), words.slice(-2).join(' ')].filter(Boolean);
  doc.querySelectorAll('[data-tagline-lines]').forEach(el => { el.innerHTML = lines.map(l => `<span class="ln"><span>${esc(l)}</span></span>`).join(' '); });
  doc.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
}
