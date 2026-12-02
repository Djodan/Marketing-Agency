// Pointer micro-interactions (fine pointers only): magnetic buttons and pod-card tilt. gsap.quickTo reuses one
// tween per property, so pointermove never piles up tweens. CSS hover states use the individual `scale` /
// `translate` properties, which compose with the `transform` GSAP writes here.
import { gsap } from './engine.js';

function magnetic(el, strength) {
  const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' });
  const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' });
  let r = null;
  el.addEventListener('pointerenter', () => { r = el.getBoundingClientRect(); });
  el.addEventListener('pointermove', e => {
    r ||= el.getBoundingClientRect();
    xTo((e.clientX - r.left - r.width / 2) * strength);
    yTo((e.clientY - r.top - r.height / 2) * strength);
  });
  el.addEventListener('pointerleave', () => { r = null; xTo(0); yTo(0); });
}

function tilt(card, max = 5) {
  gsap.set(card, { transformPerspective: 1000 });
  const rx = gsap.quickTo(card, 'rotationX', { duration: 0.7, ease: 'power3.out' });
  const ry = gsap.quickTo(card, 'rotationY', { duration: 0.7, ease: 'power3.out' });
  card.addEventListener('pointermove', e => {
    const r = card.getBoundingClientRect();
    ry(((e.clientX - r.left) / r.width - 0.5) * 2 * max);
    rx(-((e.clientY - r.top) / r.height - 0.5) * 2 * max);
  });
  card.addEventListener('pointerleave', () => { rx(0); ry(0); });
}

export function initPointerFx(doc) {
  doc.querySelectorAll('.pill, .menu-btn, .nav-menu__close').forEach(el => magnetic(el, 0.3));
  doc.querySelectorAll('.hero-card__btn, .video__play').forEach(el => magnetic(el, 0.4));
  doc.querySelectorAll('.pod-card').forEach(c => tilt(c));
}
