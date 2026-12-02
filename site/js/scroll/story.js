// Story DOM: slide activation, dash fills, drifting grid dots, page progress bar.
// Composite-only writes (transform/opacity via class), each only when its rounded value changes.
import { clamp01 } from './scroll-controller.js';

// Contract ranges on story progress; the short gaps between them show no slide (exit/enter beat).
const RANGES = [[-Infinity, 0.2], [0.25, 0.47], [0.52, 0.74], [0.79, Infinity]];
export const activeSlide = (s) => RANGES.findIndex(([a, b], i) => (i === 0 ? s < b : i === 3 ? s > a : s >= a && s <= b));
export const dashFill = (s, i) => clamp01((s - i * 0.25) / 0.25);
// Template updateGridDots: position in % of the line height.
export function dotPercent(i, progress) {
  const startY = (i * 17) % 80 + 10;
  let speed = 90 + (i * 55) % 180;
  if (i % 2 === 0) speed = -speed;
  const y = startY + progress * speed;
  return ((y % 100) + 100) % 100;
}

const r3 = (v) => Math.round(v * 1000) / 1000;

export function createStory(doc) {
  const slides = [...doc.querySelectorAll('.slide[data-slide]')];
  const fills = [...doc.querySelectorAll('.story-dash-fill')];
  const dots = [...doc.querySelectorAll('.grid-overlay .grid-dot')];
  const bar = doc.querySelector('.scroll-progress__bar');
  const hint = doc.querySelector('.story__hint');
  const dashes = doc.querySelector('.story-dashes');
  // Inactive slides stay in the a11y tree (readable) but their CTAs must not take focus.
  const setActive = (el, on) => {
    el.classList.toggle('is-active', on);
    el.querySelector('.slide-actions')?.toggleAttribute('inert', !on);
  };
  for (const el of slides) setActive(el, el.classList.contains('is-active'));

  // One-time inline setup so the scale/translate transforms work whatever the stylesheet says.
  for (const f of fills) Object.assign(f.style, { height: '100%', transformOrigin: '50% 0', transform: 'scaleY(0)' });
  for (const d of dots) d.style.top = '0';
  if (bar) bar.style.transformOrigin = '0 50%';

  // Line heights differ (3rd line starts below the nav), so cache each dot's parent height on resize.
  let heights = [];
  const measure = () => { heights = dots.map((d) => d.parentElement.clientHeight); dotsKey = -1; };
  let dotsKey = -1;
  measure();
  // Lines get their height from CSS that may arrive late; RO also covers viewport resizes.
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(measure);
    new Set(dots.map((d) => d.parentElement)).forEach((l) => ro.observe(l));
  } else window.addEventListener('resize', measure, { passive: true });

  let active = -2, lastFill = fills.map(() => -1), lastBar = -1, hintHidden = null, lastDashOp = -1;

  function update(state) {
    // Text follows the scroll target, not the smoothed value: the camera may glide, the copy must not
    // lag into a gap (slow frames make the smoothed value trail far behind where the reader stopped).
    const idx = activeSlide(state.storyTarget);
    if (idx !== active) {
      for (const el of slides) setActive(el, Number(el.dataset.slide) === idx);
      active = idx;
    }

    fills.forEach((f, i) => {
      const v = r3(dashFill(state.story, i));
      if (v !== lastFill[i]) { f.style.transform = `scaleY(${v})`; lastFill[i] = v; }
    });

    const p = r3(state.progress);
    if (p !== dotsKey) {
      dots.forEach((d, i) => {
        const px = Math.round((dotPercent(i, p) / 100) * heights[i] * 10) / 10;
        d.style.transform = `translate3d(-50%, calc(-50% + ${px}px), 0)`;
      });
      dotsKey = p;
    }

    if (bar && p !== lastBar) { bar.style.transform = `scaleX(${p})`; lastBar = p; }

    const hide = state.story > 0.04;
    if (hint && hide !== hintHidden) { hint.classList.toggle('is-hidden', hide); hintHidden = hide; }

    const op = Math.round((1 - state.pastStory) * 100) / 100;
    if (dashes && op !== lastDashOp) { dashes.style.opacity = op; lastDashOp = op; }
  }

  return { update };
}
