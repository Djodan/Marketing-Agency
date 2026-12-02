// Bootstrap. Content and UI never depend on Three.js: the 3D scene is loaded with a
// dynamic import, so a CDN or WebGL failure only swaps the hero for the static logo.
import { BOOKING_URL, LOGO_MARK_URL } from './config.js';
import { renderSections } from './sections/render.js';
import { initNav } from './ui/nav.js';
import { initPricingToggle } from './ui/pricing-toggle.js';
import { initCursor } from './ui/cursor.js';
import { initReveal } from './ui/reveal.js';
import { detectEnv } from './utils/env.js';
import { createPointer } from './utils/pointer.js';
import { createScrollController } from './scroll/scroll-controller.js';
import { createStory } from './scroll/story.js';

const root = document.documentElement;
const env = detectEnv();
root.classList.toggle('reduced-motion', env.reducedMotion);
root.classList.toggle('touch', env.touch);

root.classList.add('js'); // re-add in case the inline 4s fallback removed it on a slow load
renderSections(document);
for (const a of document.querySelectorAll('[data-cta]')) a.href = BOOKING_URL;
for (const el of document.querySelectorAll('[data-year]')) el.textContent = new Date().getFullYear();

initNav(document.querySelector('.site-nav'));
initPricingToggle(document.getElementById('pricing'));
initReveal(document, { reducedMotion: env.reducedMotion });
if (!env.touch && !env.reducedMotion) initCursor();

const scroll = createScrollController({ story: document.getElementById('story'), reducedMotion: env.reducedMotion });
const story = createStory(document);
root.classList.add('app-ready');
const pointer = createPointer({ enabled: !env.touch && !env.reducedMotion });
const canvas = document.getElementById('webgl');

let stage = null; // { renderer, scene, camera, setSize, updateCamera, bg, sparks, logo }
let lastOpacity = -1;
let needsRender = true;
let below = false; // past the story: emblem hidden, the wave world keeps going at half rate
let tick = 0;
const LOGO_OUT = 0.75; // pastStory at which the emblem leaves and the world fades back in

// Final CTA: the emblem comes back framed into the (invisible) fallback mark slot. Layout is read only
// on resize / ResizeObserver; per frame we only use scrollY. offsetTop ignores the reveal transform.
const mark = document.querySelector('#book .cta-final__mark');
let slot = null; // { cx, cy (document px of the slot centre), size (px) }
let vw = window.innerWidth, vh = window.innerHeight;
let lastCtaY = null;
function measureSlot() {
  vw = window.innerWidth; vh = window.innerHeight;
  if (!mark || !mark.offsetHeight) { slot = null; return; }
  let top = 0, left = 0;
  for (let el = mark; el; el = el.offsetParent) { top += el.offsetTop; left += el.offsetLeft; }
  slot = { cx: left + mark.offsetWidth / 2, cy: top + mark.offsetHeight / 2, size: mark.offsetHeight };
  needsRender = true;
}

// Hero layout (resize / ResizeObserver only): the free strip between the nav and the headline, which the
// portrait camera fits the emblem into, and the tall-hero case (e.g. 200% text zoom on a phone): when the
// bottom-pinned copy is taller than the stage below the nav, the stage grows and sticks by its bottom
// edge, so the page scrolls the copy up from under the nav instead of the headline sliding beneath it.
const stageEl = document.querySelector('.story__stage');
const heroSlide = document.querySelector('.slide--hero');
const navEl = document.querySelector('.site-nav');
let band = null;
function measureHero() {
  if (!stageEl || !heroSlide) return;
  const h = window.innerHeight, navH = navEl ? navEl.offsetHeight : 0;
  // natural .slide bottom gap (hero.css: 28px on phones, 12% above); under hero-tall it is a fixed 28px
  const gap = matchMedia('(max-width: 767px)').matches ? 28 : 0.12 * h;
  const tall = heroSlide.offsetHeight + navH + 24 + gap > h;
  const need = Math.max(h, heroSlide.offsetHeight + navH + 24 + 28);
  root.classList.toggle('hero-tall', tall);
  stageEl.style.setProperty('--stage-h', tall ? `${Math.ceil(need)}px` : '');
  const title = heroSlide.querySelector('.slide-title');
  const titleTop = heroSlide.offsetTop + (title ? title.offsetTop : 0);
  band = !tall && titleTop > navH ? { top: navH / h, bottom: titleTop / h } : null;
  needsRender = true;
}
const measure = () => { measureHero(); measureSlot(); };
measure();
if ('ResizeObserver' in window) {
  const ro = new ResizeObserver(measure);
  ro.observe(document.body);
  if (mark) ro.observe(mark);
  if (heroSlide) ro.observe(heroSlide);
}
window.addEventListener('load', measure, { once: true });
document.fonts?.ready.then(measure);

async function initScene() {
  if (!env.webgl) throw new Error('WebGL unavailable');
  const [{ createRenderer }, { createShaderBackground }, { createSparks }, { createHeroLogo }] = await Promise.all([
    import('./scene/renderer.js'),
    import('./scene/shader-background.js'),
    import('./scene/sparks.js'),
    import('./scene/hero-logo.js'),
  ]);
  const r = createRenderer(canvas, { dpr: env.dpr, mobile: env.mobile });
  const bg = createShaderBackground(r.camera, { animated: !env.reducedMotion });
  const sparks = env.reducedMotion ? null : createSparks(r.scene, { count: env.mobile ? 160 : 450 });
  const logo = await createHeroLogo(r.scene, { textureUrl: LOGO_MARK_URL, mobile: env.mobile });
  stage = { ...r, bg, sparks, logo };
  resize();
  root.classList.add('webgl-ready');
}

function resize() {
  if (!stage) return;
  const w = window.innerWidth, h = window.innerHeight;
  measure();
  stage.setSize(w, h);
  stage.bg.setSize(w, h);
  needsRender = true;
}

let last = performance.now(), elapsed = 0, rafId = 0;
function frame(now) {
  rafId = requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, 0.25); // high enough that smoothing still settles at a few fps
  last = now;
  if (!env.reducedMotion) elapsed += dt;

  const s = scroll.update(dt);
  story.update(s);
  pointer.update(dt);

  // Past the story the emblem dims out, then the wave/spark world comes back at 40% behind the sections.
  const ps = s.pastStory;
  let op = ps < LOGO_OUT ? 1 - (ps / LOGO_OUT) * 0.9 : 0.1 + ((ps - LOGO_OUT) / (1 - LOGO_OUT)) * 0.3;
  // Final CTA: slot centre in viewport px; the canvas brightens back to full as the slot rises in.
  let cta = null;
  if (slot && ps >= 1) {
    const cy = slot.cy - s.y;
    if (cy > -slot.size && cy < vh + slot.size) cta = { x: (2 * slot.cx) / vw - 1, y: 1 - (2 * cy) / vh, size: (slot.size / vh) * (vw < vh ? 0.84 : 1) }; // portrait: the near rim projects past the slot onto the eyebrow
    const vis = Math.min(1, Math.max(0, (vh - (cy - slot.size / 2)) / (vh * 0.7)));
    op += (1 - op) * vis * vis * (3 - 2 * vis);
  }
  const opacity = Math.round(op * 100) / 100;
  if (opacity !== lastOpacity) { canvas.style.opacity = opacity; lastOpacity = opacity; }

  if (!stage) return;
  const isBelow = ps >= LOGO_OUT && !cta;
  if (isBelow !== below) { below = isBelow; stage.logo.object.visible = !below; needsRender = true; }
  const ctaY = cta ? Math.round(cta.y * 1000) : null;
  if (ctaY !== lastCtaY) { lastCtaY = ctaY; needsRender = true; }
  if (env.reducedMotion && !needsRender) return; // static composition: render only on resize / CTA scroll
  // shortcut: half frame rate below the story (ambient only); drop if it ever looks steppy on real GPUs
  if (below && !needsRender && (++tick & 1)) return;

  // The full 360 orbit plays across the story; the bronze -> sapphire palette over the whole page (template).
  const progress = env.reducedMotion ? 0 : s.story;
  stage.updateCamera(progress, { reducedMotion: env.reducedMotion, mobile: env.mobile, cta, band });
  stage.bg.update({ time: elapsed, progress, palette: s.progress, pointerX: pointer.x, pointerY: pointer.y });
  stage.sparks?.update({ dt, time: elapsed, velocity: s.velocity });
  stage.logo.update({ time: elapsed, dt, pointerX: pointer.x, pointerY: pointer.y, progress, reducedMotion: env.reducedMotion });
  stage.renderer.render(stage.scene, stage.camera);
  needsRender = false;
}

function start() { if (!rafId) { last = performance.now(); rafId = requestAnimationFrame(frame); } }
function stop() { cancelAnimationFrame(rafId); rafId = 0; }

document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
window.addEventListener('resize', resize, { passive: true });

start();
initScene().catch((err) => {
  root.classList.add('no-webgl');
  console.info('3D hero disabled, showing static logo:', err.message);
});
