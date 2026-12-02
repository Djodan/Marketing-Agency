// Standard / Pay Per Close switch. Rewrites text in the existing nodes only, so layout never rebuilds.
import { models, formatUSD } from '../../data/pricing.js';
import { pricing } from '../../data/copy.js';

const KEY = 'mavia-pricing-model';

export function initPricingToggle(sectionEl) {
  const buttons = sectionEl?.querySelectorAll('.pricing-switch__btn');
  if (!buttons?.length) return;
  const note = sectionEl.querySelector('.pricing-note');
  const plans = sectionEl.querySelectorAll('.plans .plan[data-tier]');

  function show(id, persist) {
    const m = models[id];
    if (!m) return;
    for (const plan of plans) {
      const p = m.prices[plan.dataset.tier];
      plan.querySelector('.plan__code').textContent = p.code;
      plan.querySelector('.plan__amount').textContent = formatUSD(p.monthly);
      plan.querySelector('.plan__plus').textContent = p.share ? pricing.plusShare(p.share) : '';
    }
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.model === id));
    if (note) note.textContent = m.note;
    sectionEl.dataset.model = id;
    if (persist) try { localStorage.setItem(KEY, id); } catch {}
  }

  for (const b of buttons) b.addEventListener('click', () => show(b.dataset.model, true));

  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch {}
  if (saved && saved !== 'standard') show(saved, false);
}
