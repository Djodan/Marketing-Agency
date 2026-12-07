// Entry: render content, then loader -> hero intro, smooth scroll, overlays, reveals, hero effects, pricing, stats.
import { initScroll } from './ui/scroll.js';
import { runLoader } from './ui/loader.js';
import { initClock } from './ui/clock.js';
import { initOverlays } from './ui/overlays.js';
import { initReveal } from './ui/reveal.js';
import { initVideos } from './ui/video.js';
import { initScrollHints } from './ui/scroll-hint.js';
import { initLiquidReveal } from './hero/liquid-reveal.js';
import { initCarousel } from './hero/carousel.js';
import { initLogoMark } from './hero/logo-mark.js';
import { renderSections } from './sections/render.js';
import { initPricing } from './sections/pricing.js';
import { initStats } from './sections/stats.js';
import { ScrollTrigger, finePointer, reducedMotion } from './motion/engine.js';
import { prepareMotion } from './motion/prepare.js';
import { initScrollFx } from './motion/scroll-fx.js';
import { initPointerFx } from './motion/pointer-fx.js';
import { animatePricing, initPricingFx } from './motion/pricing-fx.js';

const html = document.documentElement;

// Template adaptive grid: above 1920px the rem keeps growing (damped); below, the CSS media queries drive it.
function applyAdaptiveGrid() {
  const FONT_BASE = 16, baseWidth = 1920, coef = 0.6666;
  const size = FONT_BASE - (FONT_BASE * (((baseWidth - innerWidth) / baseWidth) * 100 * coef)) / 100;
  if (size > FONT_BASE) html.style.fontSize = size + 'px';
  else html.style.removeProperty('font-size');
}
applyAdaptiveGrid();
addEventListener('resize', applyAdaptiveGrid);

renderSections(document);
const pricingRoot = document.querySelector('.pod[data-render="pricing"]');
const pricing = initPricing(pricingRoot, { animate: animatePricing });
// footer "Plans" links open their pricing tab while the page scrolls there
document.querySelectorAll('[data-pod-view]').forEach(a => a.addEventListener('click', () => pricing.route(a.dataset.podView)));
pricingRoot.querySelector('header h2').id = 'pod-pricing-title';
initScrollHints(pricingRoot);
initClock();
initOverlays();
initVideos();
initCarousel(document.querySelector('[data-carousel]'));
prepareMotion(document, { reducedMotion });
initReveal(document, { reducedMotion });
initStats(document.querySelector('.stats'), { reducedMotion });
html.classList.add('app-ready');

const scrollReady = initScroll({ reducedMotion });
// hand-off: the hero intro starts while the loader curtain is still lifting
await runLoader({ reducedMotion, onLeave: () => html.classList.add('is-ready') });
await scrollReady;
html.classList.add('is-ready');

if (!reducedMotion) {
  initScrollFx(document);
  initPricingFx(pricingRoot);
  if (finePointer) initPointerFx(document);
  ScrollTrigger.refresh(); // triggers made while the loader held the scroll lock measured a locked page
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

const media = document.querySelector('[data-liquid]');
if (media && !reducedMotion && finePointer) initLiquidReveal(media);
const logo = document.querySelector('.logo-mark');
if (logo && !reducedMotion && finePointer) initLogoMark(logo); // touch: CSS idle sway; reduced motion: static
