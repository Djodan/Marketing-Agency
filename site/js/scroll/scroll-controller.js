// Scroll state for the frame loop. scrollY comes from a passive listener; layout is measured
// only on init/resize/ResizeObserver, never per frame.
import { lerpFactor } from '../utils/pointer.js';

export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export function createScrollController({ story, reducedMotion }) {
  const state = { y: 0, target: 0, progress: 0, velocity: 0, storyTarget: 0, story: 0, pastStory: 0 };
  let y = window.scrollY, maxScroll = 0, vh = 1, storyTop = 0, storyHeight = 0;

  function measure() {
    vh = window.innerHeight || 1;
    maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
    if (story) {
      // offsetTop is relative to offsetParent; sum the chain so a positioned ancestor can't skew it
      let top = 0;
      for (let el = story; el; el = el.offsetParent) top += el.offsetTop;
      storyTop = top;
      storyHeight = story.offsetHeight;
    }
    y = window.scrollY;
  }

  measure();
  window.addEventListener('scroll', () => { y = window.scrollY; }, { passive: true });
  window.addEventListener('resize', measure, { passive: true });
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    if (story) ro.observe(story);
  }
  window.addEventListener('load', measure, { once: true });
  document.fonts?.ready.then(measure);

  // Snap on the very first update so a reload mid-page doesn't sweep from 0.
  let first = true;

  function update(dt) {
    state.y = y;
    state.target = maxScroll > 0 ? clamp01(y / maxScroll) : 0;
    const storyRange = storyHeight - vh;
    state.storyTarget = storyRange > 0 ? clamp01((y - storyTop) / storyRange) : (y >= storyTop ? 1 : 0);
    state.pastStory = clamp01((y - (storyTop + storyHeight - vh)) / vh);

    if (reducedMotion || first) {
      state.progress = state.target;
      state.story = state.storyTarget;
      first = false;
    } else {
      const k = lerpFactor(0.025, dt);
      state.progress += (state.target - state.progress) * k;
      state.story += (state.storyTarget - state.story) * k;
      // settle exactly so DOM writes downstream stop once at rest
      if (Math.abs(state.target - state.progress) < 1e-5) state.progress = state.target;
      if (Math.abs(state.storyTarget - state.story) < 1e-5) state.story = state.storyTarget;
    }
    state.velocity = reducedMotion ? 0 : Math.abs(state.target - state.progress);
    return state;
  }

  return { state, update };
}
