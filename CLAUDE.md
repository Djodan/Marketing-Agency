# Mavia Solutions LLC marketing site

This file is the single source of truth for the project (no README or other docs).

## Purpose
Marketing website for Mavia Solutions LLC, an agency selling "AI growth pods" to local businesses:
website, AI receptionist (calls/texts/chat), CRM and marketing run as one managed system.
Plans and pricing come ONLY from `source-materials/Pod Pricing Plans.html` (do not invent numbers):
- Free trial 1 month, $0/mo + 20% (T1) / 25% (T2) per closed deal, shared account. Tier 3 has no trial.
- Standard: T1 $750/mo, T2 $1,250/mo, T3 $1,750/mo. Pay Per Close: T1 $550 + 8%, T2 $850 + 10%, T3 $1,150 + 12%.
- $1,000 one-time setup on every paid plan. Ad spend is paid by the client directly, never marked up.
Never add testimonials, stats, client names, results, addresses, emails or phone numbers that were not provided.

## Owner decisions (do not change without the owner)
1. Hero 3D object = the Mavia logo (ring + gear with checkmark + two hands), built in Three.js as real
   extruded geometry with a bronze/gold PBR material and environment lighting. No external 3D assets.
2. Main CTA text: "Book a free strategy call". All CTA hrefs come from `BOOKING_URL` in `site/js/config.js`
   (placeholder `#book` until the owner provides a real link).
3. Theme: dark, cinematic, thin nav, large display headline, bronze/gold accents. Structure follows
   `source-materials/Website Template Model.txt` (scroll-driven Three.js stage, orbiting object, forge sparks,
   liquid wave shader, slides, grid lines, scroll progress, double-ring cursor, Italiana/Outfit/Playfair Display),
   with all template ("Laocoön / Bronze and Time") copy replaced by Mavia content.
4. Modular structure (overrides the template's "one self-contained index.html"): native ES modules + importmap,
   no build step, everything web-served lives in `site/`.

## Stack
- Static HTML/CSS/JS in `site/`, native ES modules, no build step, no framework.
- Three.js r0.160 via unpkg importmap (`three`, `three/addons/`). Google Fonts via CSS `@import` in tokens.css.
- Content is data (`site/data/*.js`) rendered into the HTML shell at load by `site/js/sections/render.js`.

## Rules
- Only read/write files inside this project folder.
- Never print or commit secrets, passwords, API keys or `.env` files.
- Do not push or create remote repos unless the owner asks. Commit locally with small, clear messages.
- Never change `source-materials/` (read-only originals).
- Check responsive layout (390 / 768 / 1440), accessibility (contrast, alt text, focus, reduced motion)
  and performance (composite-only CSS animation, DPR caps, pause when hidden).

## Interface contract (module APIs, DOM, CSS variables)

### Page model
- `canvas#webgl` is `position: fixed` behind everything (z `--z-canvas`). `.grid-overlay` and `.scroll-progress` are fixed on top of it.
- `section#story.story` is `var(--story-height)` tall (520vh desktop, 340vh mobile; only when `html.js`, else 100vh).
  Inside it, `.story__stage` is `position: sticky; top: 0; height: 100vh` and holds the slides.
- After the story, normal-flow sections: `#services`, `#pricing`, `#how`, `#book`, then `footer.site-footer`.
  main.js fades the canvas to opacity 0.28 over the first viewport after the story.

### Root state classes (on `<html>`)
`js` (inline script), `reduced-motion`, `touch`, `has-cursor` (cursor.js, only when the custom cursor runs),
`webgl-ready` (3D rendering; hide `.hero-fallback`), `no-webgl` (WebGL/module failure; show `.hero-fallback` with CSS glow).
Before either `webgl-ready` or `no-webgl` is set, the fallback image is hidden but space is not reserved.
`.hero-fallback` is also shown when JS is off (no `html.js`).

### DOM (static, in `site/index.html`)
- `.cursor-inner`, `.cursor-outer` (aria-hidden)
- `.grid-overlay > .grid-horizontal-line`, `.grid-lines > .grid-line × 5 > .grid-dot.top/.bottom`; 5th line is
  `.story-progress-container > .story-dashes > .story-dash × 4 > .story-dash-fill`
- `.scroll-progress > .scroll-progress__bar` (scaleX = page progress)
- `header.site-nav > a.site-nav__brand, button.site-nav__toggle[aria-expanded][aria-controls=site-nav-links],
  nav.site-nav__menu > ul#site-nav-links.site-nav__links > li > a.nav-link, a.btn.btn--primary.btn--sm.site-nav__cta[data-cta]`
- `#story .story__stage > img.hero-fallback, .slide.slide--hero.is-active[data-slide=0] (h1.slide-title, .desc-row > p.slide-desc × 2,
  .slide-actions > a.btn), .story__slides[data-render=slides], p.story__hint`
- `section.section#services|#pricing|#how|#book[data-render=…]` (empty, filled by render.js)
- `footer.site-footer > .site-footer__inner > a.site-footer__brand, p.site-footer__tagline, ul.site-footer__contact[data-render=contact], p.site-footer__legal`
- Any element with `[data-cta]` gets `href = BOOKING_URL` (main.js; render.js sets it directly for what it renders).

### DOM rendered by `sections/render.js` (class names the styles must target)
- Slides 1..3 into `.story__slides`: `article.slide.slide--n[data-slide=n] > h2.slide-title + p.slide-desc`.
  Every `.slide-title` (including the static h1) is split into `span.char` (inside an aria-hidden wrapper, `--i` index
  var for the 0.035s stagger, `<br>` kept) plus a visually hidden `span.sr-only` holding the full text.
- Section shell: `section > .section__inner > header.section__head > h2.section__title#<id>-title + p.section__lede`
- Services: `.services-grid > article.service-group[data-tier=1|2|3] > header.service-group__head (h3.service-group__title,
  p.service-group__tier "Included from Tier n") + ul.service-list > li.service-item > span.service-item__name + span.service-item__detail`
- Pricing: `.pricing-switch[role=group][aria-label] > button.pricing-switch__btn[data-model=standard|payPerClose][aria-pressed]`,
  `p.pricing-note[aria-live=polite]`, `.plans > article.plan[data-tier] (.plan--featured on Tier 2)` containing
  `h3.plan__name, p.plan__code, p.plan__price > span.plan__amount + span.plan__per + span.plan__plus, p.plan__summary,
  p.plan__setup, ul.plan__features > li, a.btn[data-cta]`; `.pricing-trial` (h3, p, `.trial-plans > .trial-plan`, ul notes);
  `.pricing-facts > ul > li`; `.breakeven` with `table.breakeven__table` (caption, thead, tbody).
- How it works: `ol.steps > li.step > span.step__num (aria-hidden) + h3.step__title + p.step__body`
- Final CTA: `.cta-final > h2.section__title#book-title + p + a.btn.btn--primary.btn--lg[data-cta]`
- Buttons everywhere: `.btn` + `.btn--primary` (gold fill) | `.btn--ghost` (outline) | `.btn--sm` | `.btn--lg`; `.btn__dot` = template circle.
- State classes: `.is-active` (slides), `.is-open` (mobile nav), `.is-scrolled` (nav after 10px), `.is-current` + `aria-current` (nav link).

### JS modules (all ES modules; named exports)
| Module | Export | Contract |
|---|---|---|
| `js/config.js` | `BOOKING_URL, CTA_LABEL, CONTACT_EMAIL, CONTACT_PHONE, COMPANY_NAME, LOGO_MARK_URL` | placeholders marked `TODO(owner)` |
| `data/pricing.js` | `SETUP_FEE, models, serviceGroups, tiers, trial, breakEven, planFacts, setupDescription, formatUSD` | facts from the pricing source only |
| `data/copy.js` | `nav, slides, services, pricing, how, finalCta, footer` | copy |
| `js/utils/env.js` | `detectEnv() → { reducedMotion, touch, mobile, webgl, dpr }` | `dpr` already capped (≤2 desktop, ≤1.5 mobile) |
| `js/utils/pointer.js` | `createPointer({enabled}) → { x, y, update(dt) }` | x,y smoothed in −1..1 (template lerp 0.05/frame, dt-corrected); 0 when disabled |
| `js/scroll/scroll-controller.js` | `createScrollController({story, reducedMotion}) → { state, update(dt) → state }` | `state = { y, target, progress, velocity, storyTarget, story, pastStory }`; progress/story in 0..1, smoothed (template lerp 0.025, dt-corrected; snapped when reduced motion); `pastStory` 0..1 over the first viewport after `#story`. Reads `scrollY` from a passive scroll listener and layout sizes only on resize/ResizeObserver (no layout reads per frame). |
| `js/scroll/story.js` | `createStory(document) → { update(state) }` | toggles `.is-active` on `.slide[data-slide]` from `state.story` (ranges: 0 `<0.20`, 1 `0.25–0.47`, 2 `0.52–0.74`, 3 `>0.79`), dash fills (`transform: scaleY`), grid dots (`transform: translateY`), progress bar (`scaleX` of `state.progress`). Writes DOM only when values change. |
| `js/scene/renderer.js` | `createRenderer(canvas, {dpr, mobile}) → { renderer, scene, camera, setSize(w,h), updateCamera(progress, {reducedMotion, mobile}) }` | template renderer/camera/fog/ACES + RoomEnvironment PMREM + key/rim/fill lights; orbit = template formula |
| `js/scene/shader-background.js` | `createShaderBackground(camera, {animated}) → { uniforms, update({time, progress, pointerX, pointerY}), setSize(w,h) }` | template liquid wave plane as camera child, bronze → sapphire |
| `js/scene/sparks.js` | `createSparks(scene, {count}) → { points, update({dt, time, velocity}), dispose() }` | template forge sparks |
| `js/scene/hero-logo.js` | `async createHeroLogo(scene, {textureUrl, renderer, mobile}) → { object, update({time, dt, pointerX, pointerY, progress, reducedMotion}) }` | 3D Mavia emblem, adds itself to scene |
| `js/ui/cursor.js` | `initCursor() → { destroy }` | double-ring cursor; adds `html.has-cursor`; own rAF + listeners; grows on `a, button, [role=button], label` hover |
| `js/ui/nav.js` | `initNav(headerEl)` | mobile toggle (Esc closes, link click closes), `.is-scrolled`, current-section highlight via IntersectionObserver |
| `js/ui/pricing-toggle.js` | `initPricingToggle(sectionEl)` | switches Standard / Pay Per Close prices in place, updates aria-pressed + note |
| `js/sections/render.js` | `renderSections(document)` | fills every `[data-render]` from data, splits slide titles into chars |
| `js/main.js` | (entry) | wires everything, owns the rAF loop, visibility pause, canvas dim, fallback classes |

Tokens: see `site/css/tokens.css` (`--c-*` colors, `--f-*` fonts, `--fs-*` sizes, `--gutter`, `--section-pad`,
`--maxw`, `--measure`, `--nav-h`, `--story-height`, `--ease-*`, `--dur-*`, `--z-*`).

<!-- Sections below are completed at the end of the build. -->
