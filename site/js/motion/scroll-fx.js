// Scroll-linked (scrubbed) motion: subtle parallax on the hero and section photos, section hand-offs
// (stats panel settles in, footer rises from underneath). Transform only; created top-to-bottom.
import { gsap } from './engine.js';

const scrub = (target, from, to, trigger, start = 'top bottom', end = 'bottom top') =>
  target && gsap.fromTo(target, from, { ...to, ease: 'none', scrollTrigger: { trigger, start, end, scrub: true } });

export function initScrollFx(doc) {
  const hero = doc.querySelector('.hero');
  // hero photo drifts down at ~1/4 speed while the copy lifts away faster (depth)
  scrub(hero.querySelector('.hero__media'), { yPercent: 0 }, { yPercent: 22 }, hero, 'top top');
  scrub(hero.querySelector('.hero__grid'), { y: 0 }, { y: () => -innerHeight * 0.12 }, hero, 'top top');

  doc.querySelectorAll('.pod-card__img, .video__poster img').forEach(img =>
    scrub(img, { yPercent: -7 }, { yPercent: 7 }, img.parentElement));

  const stats = doc.querySelector('.stats > .shell');
  scrub(stats, { scale: 0.94, transformOrigin: '50% 100%' }, { scale: 1 }, stats, 'top bottom', 'top 45%');

  const footer = doc.querySelector('.footer');
  scrub(footer.querySelector('.footer__inner'), { yPercent: -12 }, { yPercent: 0 }, footer, 'top bottom', 'top 25%');
  scrub(footer.querySelector('.footer__watermark'), { yPercent: 45 }, { yPercent: 0 }, footer, 'top bottom', 'bottom bottom');
}
