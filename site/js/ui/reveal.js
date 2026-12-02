// Section reveals: section titles get the slides' per-letter blur-up, blocks fade up in a stagger.
// Adds .is-in once per element when it enters the viewport. CSS hides only under html.js, and
// reduced motion (or no IntersectionObserver) shows everything at once.
import { splitTitle } from '../sections/render.js';

const BLOCKS = '.section__head, .service-group, .plan, .pricing-trial, .pricing-facts, .breakeven, .step, .cta-final';

export function initReveal(doc, { reducedMotion }) {
  for (const t of doc.querySelectorAll('.section .section__title')) {
    t.classList.add('reveal-title');
    splitTitle(t);
  }
  const els = [...doc.querySelectorAll(BLOCKS)];
  // Stagger siblings of the same kind (cards in a row, steps in a list).
  for (const e of els) {
    const sibs = [...e.parentElement.children].filter((c) => c.className === e.className);
    e.style.setProperty('--r', sibs.indexOf(e));
    e.setAttribute('data-reveal', '');
  }
  if (reducedMotion || !('IntersectionObserver' in window)) {
    for (const e of els) e.classList.add('is-in');
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      en.target.classList.add('is-in');
      io.unobserve(en.target);
    }
  }, { rootMargin: '0px 0px -10% 0px' });
  for (const e of els) io.observe(e);
}
