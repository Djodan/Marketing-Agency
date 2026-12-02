// Lenis smooth scroll (template), the scroll lock used by loader / menu / modal, and smooth anchor scrolling.
// Lenis is vendored (js/vendor/lenis.mjs via the importmap) and driven by GSAP's ticker so ScrollTrigger reads
// the same scroll position every frame. Reduced motion or a load failure: native scrolling.
import { gsap, ScrollTrigger } from '../motion/engine.js';

let lenis = null;
const html = document.documentElement;
const expoOut = t => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

export async function initScroll({ reducedMotion }) {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  if (reducedMotion) return null;
  try {
    const { default: Lenis } = await import('lenis');
    lenis = new Lenis({ smoothWheel: true, autoRaf: false });
    if (html.style.overflow === 'hidden') lenis.stop(); // loader / overlay already holds the lock
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  } catch (e) {
    console.warn('Lenis unavailable, using native scroll', e);
  }
  return lenis;
}

export function stopScroll() {
  lenis?.stop();
  Object.assign(html.style, { position: 'relative', overflow: 'hidden', height: '100%' });
}

export function startScroll() {
  lenis?.start();
  ['position', 'overflow', 'height'].forEach(p => html.style.removeProperty(p));
}

export function scrollToId(id) {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { duration: 1.4, easing: expoOut });
  else el.scrollIntoView({ behavior: html.classList.contains('reduced-motion') ? 'auto' : 'smooth' });
}
