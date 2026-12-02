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
  const op = ps < LOGO_OUT ? 1 - (ps / LOGO_OUT) * 0.9 : 0.1 + ((ps - LOGO_OUT) / (1 - LOGO_OUT)) * 0.3;
  const opacity = Math.round(op * 100) / 100;
  if (opacity !== lastOpacity) { canvas.style.opacity = opacity; lastOpacity = opacity; }

  if (!stage) return;
  const isBelow = ps >= LOGO_OUT;
  if (isBelow !== below) { below = isBelow; stage.logo.object.visible = !below; needsRender = true; }
  if (env.reducedMotion && !needsRender) return; // static composed hero: render only on resize
  // shortcut: half frame rate below the story (ambient only); drop if it ever looks steppy on real GPUs
  if (below && !needsRender && (++tick & 1)) return;

  // The full 360 orbit and bronze -> sapphire palette play across the story (template: whole page).
  const progress = env.reducedMotion ? 0 : s.story;
  stage.updateCamera(progress, { reducedMotion: env.reducedMotion, mobile: env.mobile });
  stage.bg.update({ time: elapsed, progress, pointerX: pointer.x, pointerY: pointer.y });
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
