// Lenis smooth scroll (template), the scroll lock used by loader / menu / modal, and smooth anchor scrolling.
// Lenis loads from the CDN; if it fails (or reduced motion is on) native scrolling is used.
let lenis = null;
const html = document.documentElement;

export async function initScroll({ reducedMotion }) {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  if (reducedMotion) return null;
  try {
    const { default: Lenis } = await import('lenis');
    lenis = new Lenis({ smoothWheel: true });
    if (html.style.overflow === 'hidden') lenis.stop(); // loader / overlay already holds the lock
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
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
  if (lenis) lenis.scrollTo(el, { duration: 1.2 });
  else el.scrollIntoView({ behavior: html.classList.contains('reduced-motion') ? 'auto' : 'smooth' });
}

export function onScroll(fn) {
  if (lenis) lenis.on('scroll', fn);
  else addEventListener('scroll', fn, { passive: true });
}
