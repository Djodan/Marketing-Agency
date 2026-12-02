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

const html = document.documentElement;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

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
initPricing(pricingRoot);
pricingRoot.querySelector('header h2').id = 'pod-pricing-title';
initScrollHints(pricingRoot);
initClock();
initOverlays();
initVideos();
initCarousel(document.querySelector('[data-carousel]'));
initReveal(document, { reducedMotion });
initStats(document.querySelector('.stats'), { reducedMotion });
html.classList.add('app-ready');

const scrollReady = initScroll({ reducedMotion });
await runLoader({ reducedMotion });
await scrollReady;
html.classList.add('is-ready');

const media = document.querySelector('[data-liquid]');
if (media && !reducedMotion && finePointer) initLiquidReveal(media);
const logo = document.querySelector('.logo-mark');
if (logo && !reducedMotion && finePointer) initLogoMark(logo); // touch: CSS idle sway; reduced motion: static
