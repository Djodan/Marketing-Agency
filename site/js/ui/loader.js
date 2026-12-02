// Intro loader: counts 000 -> 100 over FILL_MS (easeInOutCubic), then slides up and removes itself.
// onLeave fires as the curtain starts to lift so the hero intro overlaps it (loader -> hero hand-off).
import { stopScroll, startScroll } from './scroll.js';

const FILL_MS = 1300;
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function runLoader({ reducedMotion, onLeave }) {
  const el = document.querySelector('.loader');
  return new Promise(resolve => {
    if (!el || reducedMotion) { el?.remove(); resolve(); return; }
    stopScroll();
    const fill = el.querySelector('.loader__fill');
    const count = el.querySelector('.loader__count');
    const t0 = performance.now();
    const tick = now => {
      const p = Math.round(ease(Math.min((now - t0) / FILL_MS, 1)) * 100);
      fill.style.transform = `scaleX(${p / 100})`;
      count.textContent = String(p).padStart(3, '0');
      if (p < 100) { requestAnimationFrame(tick); return; }
      el.classList.add('is-leaving');
      onLeave?.();
      let done = false;
      const finish = () => { if (done) return; done = true; el.remove(); startScroll(); resolve(); };
      el.addEventListener('transitionend', e => { if (e.target === el) finish(); });
      setTimeout(finish, 1200); // safety if transitionend never fires
    };
    requestAnimationFrame(tick);
  });
}
