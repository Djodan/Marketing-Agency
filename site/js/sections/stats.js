// Template stats count-up: value = round(progress * target), progress 0 when the item's top meets the viewport
// bottom ("top bottom") and 1 when its centre meets the viewport centre ("center center"). Throttled to ~30 ms.
import { onScroll } from '../ui/scroll.js';

export function countProgress(top, height, vh) {
  return Math.min(1, Math.max(0, (vh - top) / (vh / 2 + height / 2)));
}

export function initStats(root, { reducedMotion }) {
  const nums = [...root.querySelectorAll('[data-count]')];
  if (reducedMotion || !nums.length) return;
  let lastRun = 0, pending = 0;
  const update = () => {
    lastRun = performance.now(); pending = 0;
    const vh = innerHeight;
    nums.forEach(el => {
      const r = el.getBoundingClientRect();
      const text = Math.round(countProgress(r.top, r.height, vh) * Number(el.dataset.count)).toLocaleString('en-US');
      if (el.textContent !== text) el.textContent = text;
    });
  };
  onScroll(() => {
    if (pending) return;
    pending = setTimeout(update, Math.max(0, 30 - (performance.now() - lastRun)));
  });
  addEventListener('resize', update);
  update();
}
