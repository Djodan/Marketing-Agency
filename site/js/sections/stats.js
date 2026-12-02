// Stats count-up: each number counts from 0 to its value with an ease-out once it scrolls into view
// (staggered across the row). The rendered HTML already holds the final values, so no JS = correct numbers.
import { gsap, ScrollTrigger, EASE } from '../motion/engine.js';

export function initStats(root, { reducedMotion }) {
  const nums = [...root.querySelectorAll('[data-count]')];
  if (reducedMotion || !nums.length) return;
  const fmt = v => Math.round(v).toLocaleString('en-US');
  nums.forEach(el => { el.textContent = '0'; });
  ScrollTrigger.create({
    trigger: root.querySelector('.stats__grid'),
    start: 'top 85%',
    once: true,
    onEnter: () => nums.forEach((el, i) => {
      const o = { v: 0 };
      gsap.to(o, { v: Number(el.dataset.count), duration: 1.8, delay: 0.15 + i * 0.12, ease: EASE.soft,
        onUpdate: () => { el.textContent = fmt(o.v); } });
    }),
  });
}
