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
   with all of the template's own brand, copy, images and 3D model replaced by Mavia content.
4. Modular structure (overrides the template's "one self-contained index.html"): native ES modules + importmap,
   no build step, everything web-served lives in `site/`.

## Stack
- Static HTML/CSS/JS in `site/`, native ES modules, no build step, no framework.
- Three.js r0.160 via unpkg importmap (`three`, `three/addons/`). Google Fonts via `<link>` in `site/index.html` (preconnect + `display=swap`).
- Content is data (`site/data/*.js`) rendered into the HTML shell at load by `site/js/sections/render.js`.

## Original source (owner's source of truth)
- Template and materials originals live at `C:\Users\Administrator\Documents\Mavia Solutions\Marketing Agency` (Website Template Model.txt, Pod Pricing Plans.html, Mavia Solutions LLC Logos\). Never modify or delete them.
- `source-materials/` is a byte-identical copy (SHA-256 checked 2026-12-01). If the originals change, re-copy them into `source-materials/` and update `site/data/` and this file.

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
  Sections are transparent (own glow pools via `.section::before`), so the canvas and grid run behind the whole page:
  main.js dims the canvas to 0.1 by `pastStory` 0.75, hides the emblem there, then brings the wave/spark world back to
  0.4 and renders it at half frame rate below the story. At `#book` the canvas returns to full opacity and the emblem is
  framed live into the CTA's mark slot (right half on desktop, above the copy below 900px).

### Root state classes (on `<html>`)
`js` (inline script), `reduced-motion`, `touch`, `has-cursor` (cursor.js, only when the custom cursor runs),
`hero-tall` (main.js: hero copy + nav would not fit the screen, e.g. large text zoom; `.story__stage` grows to `--stage-h` and sticks by its bottom edge, slides use a fixed 28px bottom),
`app-ready` (main.js ran; if missing after 4 s the inline script removes `js` so the no-JS layout shows), `webgl-ready` (3D rendering; hide `.hero-fallback`), `no-webgl` (WebGL/module failure; show `.hero-fallback` with CSS glow).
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
- Section shell: `section > .section__inner > header.section__head > p.section__eyebrow + h2.section__title#<id>-title + p.section__lede`
  (titles get `.reveal-title` and the same char split as slides, done by `ui/reveal.js`)
- Services: `.services-grid > article.service-group[data-tier=1|2|3] > header.service-group__head (h3.service-group__title,
  p.service-group__tier "Included from Tier n") + ul.service-list > li.service-item > span.service-item__name + span.service-item__detail`
- Pricing: `#pricing[data-model]` always set; `.pricing-switch[role=group][aria-label] > span.pricing-switch__thumb[aria-hidden] (CSS slides it from data-model) + button.pricing-switch__btn[data-model=standard|payPerClose][aria-pressed]`,
  `p.pricing-note[aria-live=polite]`, `.plans > article.plan[data-tier]` (all equal: the source names no recommended tier; all plan CTAs `.btn--ghost`) containing
  `h3.plan__name, p.plan__price > span.plan__amount + span.plan__per + span.plan__plus, p.plan__summary,
  p.plan__setup, ul.plan__features > li, a.btn[data-cta]`; `.pricing-trial` (h3, p, `.trial-plans > .trial-plan`, ul notes);
  `.pricing-facts > ul > li`; `.breakeven` with `table.breakeven__table` (caption, thead, tbody; `td[data-label]` for the stacked mobile layout).
- How it works: `ol.steps > li.step > span.step__num (aria-hidden) + h3.step__title + p.step__body`
- Final CTA: `.cta-final > img.cta-final__mark (decorative logo PNG) + p.section__eyebrow + h2.section__title#book-title + p.cta-final__body + a.btn.btn--primary.btn--lg[data-cta]`.
  Grid: copy in column 1, mark in column 2 (stacked, mark first, below 900px). The PNG is the fallback (no JS / `no-webgl`);
  under `webgl-ready` it is `visibility: hidden` and serves as the slot main.js measures to place the live 3D emblem.
- Buttons everywhere: `.btn` + `.btn--primary` (gold fill) | `.btn--ghost` (outline) | `.btn--sm` | `.btn--lg`; `.btn__dot` = template circle.
- Also rendered (added during the build): `span.word` (nowrap word wrapper in titles), `li.plan__features-lead`, `p.trial-plan__label`,
  `.trial-plan` reusing `.plan__price/.plan__amount/.plan__per/.plan__plus`, `#pricing[data-model]`, h3 headings in `.pricing-facts` and `.breakeven`.
- State classes: `[data-reveal]` + `.is-in` (ui/reveal.js; stagger index `--r`), `.story__hint.is-hidden` (after story 0.04), inactive slides' `.slide-actions[inert]`, `.is-active` (slides), `.is-open` (mobile nav), `.is-scrolled` (nav after 10px), `.is-current` + `aria-current` (nav link; gold hairline `::after` scaleX). Mobile menu overlay: items rise in a CSS stagger
  (`nav-item-in` keyframes) with `01`-style counters.

### JS modules (all ES modules; named exports)
| Module | Export | Contract |
|---|---|---|
| `js/config.js` | `BOOKING_URL, CTA_LABEL, CONTACT_EMAIL, CONTACT_PHONE, LOGO_MARK_URL` | placeholders marked `TODO(owner)` |
| `data/pricing.js` | `SETUP_FEE, models, serviceGroups, tiers, trial, breakEven, planFacts, formatUSD` | facts from the pricing source only |
| `data/copy.js` | `slides, services, pricing, how, finalCta` (nav links and footer text are static in index.html) | copy |
| `js/utils/env.js` | `detectEnv() → { reducedMotion, touch, mobile, webgl, dpr }` | `dpr` already capped (≤2 desktop, ≤1.5 mobile) |
| `js/utils/pointer.js` | `createPointer({enabled}) → { x, y, update(dt) }`; `lerpFactor(perFrame, dt)` | x,y smoothed in −1..1 (template lerp 0.05/frame, dt-corrected); 0 when disabled |
| `js/scroll/scroll-controller.js` | `createScrollController({story, reducedMotion}) → { state, update(dt) → state }`; `clamp01` | `state = { y, target, progress, velocity, storyTarget, story, pastStory }`; progress/story in 0..1, smoothed (template lerp 0.025, dt-corrected; snapped when reduced motion); `pastStory` 0..1 over the first viewport after `#story`. Reads `scrollY` from a passive scroll listener and layout sizes only on resize/ResizeObserver (no layout reads per frame). |
| `js/scroll/story.js` | `createStory(document) → { update(state) }`; pure helpers `activeSlide, dashFill, dotPercent` (tested by qa/scroll-math.test.mjs) | toggles `.is-active` on `.slide[data-slide]` from `state.storyTarget` (unsmoothed, so copy never lags into a gap while the camera glides; ranges: 0 `<0.20`, 1 `0.25–0.47`, 2 `0.52–0.74`, 3 `>0.79`), dash fills from `state.story` (`transform: scaleY`), grid dots (`transform: translateY`), progress bar (`scaleX` of `state.progress`). Writes DOM only when values change. |
| `js/scene/renderer.js` | `createRenderer(canvas, {dpr, mobile}) → { renderer, scene, camera, setSize(w,h), updateCamera(progress, {reducedMotion, mobile, cta, band}) }` | template renderer/camera/fog/ACES + custom high-contrast studio env (black room, warm softboxes, white + sapphire strips, PMREM) + warm key / fill (world) + sapphire rims attached to the camera (always behind the emblem from the lens, so the back pass no longer washes silver); `cta = {x, y, size}` (NDC centre, diameter as a fraction of viewport height) pans a fixed 3/4 view so the emblem sits in the CTA slot, unsmoothed so it scrolls with the page (portrait: near-frontal `CTA_PHI_PORTRAIT` 0.16 and a vertical tilt instead of a pan, so the field never mirrors the grey card or the dark floor); camera = `KEYS` choreography over story progress (phi, radius 2.35-3.9, height, screen-space shift along the camera right vector): wide hero with the emblem in the right half clear of the headline, high close pass for slide 1, low back pass with emblem left for slide 2, close front pass filling the frame for slide 3; slide holds stay at a 3/4 angle (edge-on only inside the moves); smoothed in polar space (never cuts toward the emblem); portrait pulls back by aspect (phones width-bound `0.7/aspect`, portrait tablets a fixed 1.7; radius and height scaled together, so angles and reflections match desktop) and lifts the emblem above the copy; on the portrait hero hold, `band = {top, bottom}` (viewport fractions between the nav and the headline, from main.js) fits the emblem into that strip (blends out toward slide 1) |
| `js/scene/shader-background.js` | `createShaderBackground(camera, {animated}) → { uniforms, update({time, progress, palette, pointerX, pointerY}), setSize(w,h) }` | template liquid wave plane as camera child; `progress` (story) drives the wave deformation and a hero-only warm bloom + brighter arc, `palette` (page progress, like the template) drives bronze → sapphire; dark band under the nav; DPR-independent (`uAspect` instead of `uResolution`) |
| `js/scene/sparks.js` | `createSparks(scene, {count}) → { points, update({dt, time, velocity}), dispose() }` | template forge sparks, kept in a cylinder r ≤ 1.85 (closest camera pass ~2.35) so none drifts into the lens |
| `js/scene/hero-logo.js` | `async createHeroLogo(scene, {textureUrl, mobile}) → { object, update({time, pointerX, pointerY, reducedMotion}) }` (extra fields ignored) | 3D Mavia medallion, adds itself to scene: lathed body ~26% as thick as wide (raised rim, logo ring as a bead, recessed field, fine shallow reeded edge), relief on both faces (back = front turned 180° about y, so both read correctly), near-black neutral bronze (brown-olive) + polished gold relief MeshPhysical with clearcoat and procedural noise roughness/bump; relief caps carry a generated pillow normal map (silhouettes rasterised, blurred, slope -> normal; side walls point at a flat texel) so hands/gear read domed and sculpted; 2 draw calls |
| `js/ui/cursor.js` | `initCursor() → { destroy }` | double-ring cursor; adds `html.has-cursor`; own rAF + listeners; grows on `a, button, [role=button], label` hover |
| `js/ui/nav.js` | `initNav(headerEl)` | mobile toggle (Esc closes, link click closes, label Menu/Close, main/footer/skip-link `inert` while open, closes on resize to desktop), `.is-scrolled`, current-section highlight (`aria-current=location`) |
| `js/ui/reveal.js` | `initReveal(document, {reducedMotion})` | splits `.section .section__title` into chars, marks section heads/cards/steps `[data-reveal]` with `--r`, adds `.is-in` once via IntersectionObserver (all at once with reduced motion); CSS in motion.css hides only under `html.js` |
| `js/ui/pricing-toggle.js` | `initPricingToggle(sectionEl)` | switches Standard / Pay Per Close prices in place, updates aria-pressed + note |
| `js/sections/render.js` | `renderSections(document)`; `splitTitle(titleEl)` | fills every `[data-render]` from data, splits slide titles into chars |
| `js/main.js` | (entry) | wires everything, owns the rAF loop, visibility pause, canvas dim + emblem hide below the story, CTA slot measure and hero strip / `hero-tall` measure (resize/ResizeObserver only) and live emblem at `#book`, fallback classes; camera orbit and wave deformation run on `state.story` (full 360 inside the story), the shader palette on `state.progress` (bronze → sapphire over the whole page) |

Tokens: see `site/css/tokens.css` (`--c-*` colors, `--f-*` fonts, `--fs-*` sizes, `--gutter`, `--section-pad`,
`--maxw`, `--measure`, `--nav-h`, `--story-height`, `--ease-*`, `--dur-*`, `--z-*`).

## Folder structure
```
CLAUDE.md                 this file (the only doc)
skills-lock.json          lockfile for project-scoped skills (npx skills); restore with `npx skills experimental_install`
.gitignore                ignores qa/, graphify-out/, .venv/, node_modules/, .env
.claude/                  Claude Code project config: settings.json (graphify hooks), CLAUDE.md (pointer here), skills/
source-materials/         read-only originals: Pod Pricing Plans.html, Website Template Model.txt, logo pack
site/                     everything web-served
  index.html              shell: meta/OG/JSON-LD/favicons, fonts, importmap, static hero + nav + footer, empty [data-render] sections
  site.webmanifest        PWA manifest (name, icons, black theme)
  assets/favicon/         favicon.ico, 16/32 png, apple-touch-icon, android-chrome 192/512
  assets/logos/           Transparent No Words.png (nav, footer, fallback, 3D trace source), Black With Words.png (og:image)
  css/tokens.css          design tokens: colors, fonts, type scale, spacing, story height, easing, z-index
  css/base.css            reset, body type, links, .btn variants, focus ring, .sr-only, skip link, scrollbar
  css/layout.css          fixed canvas, grid overlay + dots + story dashes, scroll progress bar, section shell
  css/nav.css             thin fixed header, dotted links, CTA pill, mobile menu panel
  css/hero.css            story stage (sticky), slides + per-letter reveal, fallback logo glow, scroll hint
  css/sections.css        services tiers, how-it-works steps, final CTA, footer, noscript note
  css/pricing.css         model switch, plan cards, trial panel, plan facts, break-even table
  css/cursor.css          double-ring cursor (only under html.has-cursor)
  css/motion.css          smooth scroll, section reveal (letters + fade-up), all reduced-motion overrides
  data/copy.js            story slides 1-3, section titles/ledes, steps, CTA copy, UI labels
  data/pricing.js         plans, prices, features, trial, break-even, plan facts (pricing source only)
  js/config.js            BOOKING_URL and other TODO(owner) placeholders
  js/main.js              bootstrap: render, UI, scroll, rAF loop, visibility pause, canvas dim + half-rate world below the story, lazy 3D import, fallback classes
  js/scene/renderer.js    WebGLRenderer, scene, camera, studio env map, lights, keyframed scroll camera + responsive framing
  js/scene/hero-logo.js   3D Mavia medallion: lathed body + reeded edge, hands traced from the PNG alpha, authored gear with check hole, relief on both faces
  js/scene/shader-background.js  liquid wave shader plane (bronze to sapphire), camera child
  js/scene/sparks.js      forge sparks (additive points, scroll-velocity turbulence)
  js/scroll/scroll-controller.js smoothed page + story progress, velocity, pastStory (no per-frame layout reads)
  js/scroll/story.js      slide activation, inert hidden CTAs, story dashes, grid dots, progress bar, scroll hint
  js/sections/render.js   builds services/pricing/how/CTA/contact/slides DOM from data, splits titles into chars
  js/ui/cursor.js         double-ring cursor (fine pointers only, idle-stops, hidden-tab pause)
  js/ui/nav.js            mobile menu, scrolled state, current section
  js/ui/reveal.js         section title letter split + IntersectionObserver reveals
  js/ui/pricing-toggle.js Standard / Pay Per Close switch (aria-pressed, live note, remembers choice)
  js/utils/env.js         detectEnv: reduced motion, touch, mobile, WebGL check, capped DPR
  js/utils/pointer.js     smoothed normalized pointer (dt-corrected lerp)
qa/  (gitignored)         screenshot scripts and output; see "QA process"
graphify-out/ (gitignored) knowledge graph
.venv/ (gitignored)       project-local Python env with graphify
```

## Run / preview locally
From the project root: `python -m http.server 8765 --bind 127.0.0.1`, then open http://127.0.0.1:8765/site/ .
Any static server works; deploy by uploading the `site/` folder (relative paths only).
ES modules need http(s): opening index.html from disk (file://) will not run the JS.

## Placeholders to replace (all marked `TODO(owner)`)
- **Booking link**: `site/js/config.js` → `BOOKING_URL` (currently `#book`, which scrolls to the final CTA). Every
  "Book a free strategy call" button reads it.
- **Contact**: `CONTACT_EMAIL` / `CONTACT_PHONE` in `site/js/config.js` (null = hidden). When set they render as
  mailto/tel links in the footer.
- **Domain**: in `site/index.html` add `<link rel="canonical">` and `og:url`, and make `og:image` an absolute URL.
  Add `robots.txt` / `sitemap.xml` to `site/` once the domain is known.
- Legal pages (privacy, terms) and social links don't exist yet; add them to the footer in `site/index.html` when they do.

## Editing content
- **Prices / plans / features**: `site/data/pricing.js` only, kept in line with `source-materials/Pod Pricing Plans.html`.
  `models` = Standard and Pay Per Close prices per tier; `serviceGroups` = features (`from` = first tier that includes it);
  `trial`, `breakEven`, `planFacts` = the rest. Internal costs, margins and vendors in the source are intentionally NOT published.
- **Copy**: `site/data/copy.js` (slides 1-3, section titles/ledes, steps, CTA, labels). The hero headline and its two
  paragraphs are static in `site/index.html` so they render without JS. Slide titles: 2 short lines, `\n` = line break.
- **Look**: `site/css/tokens.css` (colors, fonts, sizes). Story length: `--story-height`.

## Skills
Pre-existing (global `~/.claude/skills` or plugins): frontend-design (plugin), impeccable (plugin), design-taste-frontend /
taste-skill (plugin), animate, animation-performance, review-animations, break-ui, playwright-cli, find-skills.
Project-local before this build: graphify (`.claude/skills/graphify`, used with the `.venv` install).

Installed for this project after `find-skills` discovery (`npx skills find ...`), with
`npx skills add <repo> -s <skill> -a claude-code -y --copy` (project scope, no `-g`, copied into `.claude/skills/`,
pinned in `skills-lock.json`). All are markdown only; audited: no scripts, no runtime fetches, no credential prompts.
Verified nothing was written to the global skills folder.

| Skill | Source | Why |
|---|---|---|
| accessibility, seo, performance | addyosmani/web-quality-skills (~48-77K installs) | WCAG 2.2, SEO/meta, web performance |
| threejs-fundamentals, threejs-geometry, threejs-materials, threejs-shaders | cloudai-x/threejs-skills (~26-31K installs) | scene, extrusion, PBR, GLSL (examples target r0.186; this site stays on r0.160) |
| copywriting | coreyhaines31/marketingskills (~275K installs) | landing/pricing copy |
| responsive-design | wshobson/agents (~23K installs) | breakpoints, fluid type |

Discovered but not installed: greensock gsap-scrolltrigger (the spec uses a hand-rolled lerp, no scroll library), and
low-install landing-page / WebGL-shader skills (not enough reputation).
Reinstall all project skills: `npx skills experimental_install` (reads `skills-lock.json`).

| Agent | Skills used |
|---|---|
| lead (integrator) | find-skills, frontend-design, seo (head tags, JSON-LD), graphify |
| hero-3d | threejs-fundamentals, threejs-geometry, threejs-materials, animation-performance, animate |
| effects | threejs-shaders, animation-performance |
| sections-copy | copywriting |
| styles | frontend-design, impeccable, design-taste-frontend, responsive-design, accessibility, animation-performance, animate, break-ui |
| scroll-perf | animation-performance, performance, accessibility, animate, review-animations |
| perf-a11y-review | accessibility, performance, seo, animation-performance, review-animations, break-ui, playwright-cli |
| visual-qa | playwright-cli, break-ui, review-animations, impeccable, design-taste-frontend, frontend-design, responsive-design, copywriting |
| structure-review | (see Agents used) |

## graphify
Knowledge graph at graphify-out/ (gitignored), built with the project-local install (`.venv\Scripts\graphify.exe`;
put `.venv\Scripts` first on PATH; do not use a global graphify).
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read
  for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the
  graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"`
  for focused concepts; `graphify section "<heading>"` prints a Markdown section.
- If graphify-out/wiki/index.md exists, use it for broad navigation. Read graphify-out/GRAPH_REPORT.md only for broad
  architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` (AST-only, no API cost). Full rebuild incl. docs: `/graphify .`.
- `.claude/settings.json` installs graphify hook-guards for search/read/compact.

## QA process
Screenshots are review-only and live in gitignored `qa/`.
1. Serve: `python -m http.server 8765 --bind 127.0.0.1` (project root).
2. One-time: `cd qa && npm init -y && npm i playwright-core` (local, not global). It drives the Playwright Chromium already in
   `%LOCALAPPDATA%\ms-playwright\chromium-1243` with `--use-angle=swiftshader --enable-unsafe-swiftshader` so WebGL renders headless.
3. `node qa/shoot.mjs` → `qa/screenshots/desktop-0N-*.png` (1440×900: hero, story 35/62/90 %, services, pricing, how, bottom),
   `mobile-0N-*.png` (390×844: hero, services, pricing, bottom), `reduced-01-hero.png`, and `console.log` (errors/warnings,
   page errors, failed requests). `QA_ONLY=desktop|mobile|reduced` limits the run. Waits 3 s after load, 2.8 s per scroll.
   If `qa/` is gone, recreate shoot.mjs from that description (story positions = `#story.offsetTop + f × (offsetHeight − innerHeight)`).
4. Look at every PNG, fix, re-shoot. Round 5 added: type-seq.mjs (slide entry/exit frames, transitions frozen and stepped
   120ms), nav5.mjs (active hairline + mobile menu stagger), walk.mjs (whole page one screen at a time, `SIZES=390x844,768x1024`),
   sheet.mjs <dir> <prefix> <out.png> (contact sheet). Note: with mobile emulation `innerWidth` grows with overflow, so check
   `document.documentElement.scrollWidth` against the viewport width you set. Other checks agents left in qa/: a11y-perf-audit.mjs (keyboard, fallbacks, perf),
   visual-extra.mjs (tablet, menu, pricing toggle, hover), break-crops.mjs (worst-case text), scroll-math.test.mjs (math asserts),
   story-a11y-check.mjs, check-nav.mjs, styles-shift.mjs (no layout shift on pricing toggle), story-shots.mjs <outDir>
   (desktop + mobile at story positions; `ONLY=desk|mob`, `FR=0,0.4,...`), r6-holds.mjs <outDir> (settled story holds,
   `SIZES=1440x900,390x844 FR=0,0.36,0.63,0.9 SETTLE=ms`). The python server refuses connections under parallel browser
   load: run pages one at a time.
   Round 7 added: r7-zoom.mjs (200% text zoom: hero vs nav at 390/768/1440), r7-cta.mjs <outDir> (final CTA, `RM=1` freezes
   the sway), r7-classes.mjs (root classes + horizontal overflow at 7 sizes), cmp-shoot.mjs (reference positions, `SETTLE=ms`).

## Known limitations
- QA ran in headless Chromium with SwiftShader (software WebGL); no real-GPU, Safari/Firefox, screen-reader or real-device testing.
- The medallion relief is a straight extrusion; the rounded, domed look of the hands/gear comes from a normal map, so the
  silhouette edge is still a straight wall (visible edge-on). The checkmark has square ends.
- Headless SwiftShader renders ~1.5 fps, so the smoothed camera needs 20-30 s to settle; shots taken sooner catch a transition (edge-on emblem, or the back face briefly washed pale while the camera passes straight behind it). Slide text no longer lags (driven by the scroll target). `qa/r4-hero.mjs` shoots the hero at 1280/1440/1920 plus story frames.
- `filter: blur` on title letters is the one non-composite animation (template signature; off below 768px and with reduced motion).
- Without JS, services and pricing are not rendered (a noscript note says so); hero, nav and footer still work.
- Booking link, contact details, domain, canonical/OG absolute URLs and legal pages are placeholders (see above).
- Slide exits use the template direction/curve but a compressed ripple (0.5s, 0.01s stagger) instead of the template's
  0.8s/0.035s: our slides share the left column, so the full exit overlapped the next title (see qa/type-seq.mjs).
- The shader palette follows page progress like the template (round 6; round 1 had it complete within the story).
- The pillow normal map is built on the main thread at load (1024² on desktop, 512² on mobile, a few tens of ms on a
  real machine); load long tasks of 0.3-0.7 s seen in SwiftShader are mostly the 3D build.
- At 200% text zoom (tested as `html { font-size: 200% }`) the hero stage grows and scrolls (`hero-tall`), but the emblem then
  sits behind the copy (text keeps its shadow/pool), the desktop nav links crowd the brand at 768px, and a 390px phone shows a 1px
  horizontal overflow. Real browser text-zoom settings were not tested.
- The relief's gold brightness depends on the exact view angle and the emblem's idle sway; with the sway frozen, desktop and
  phone CTA read the same (dark field, moderate relief), so a headless shot can catch it brighter or duller.
- `source-materials/Website Template Model.txt` (the owner's read-only original) still contains the reference template's brand
  names and copy; nothing from it is used in `site/`.
- Fonts and Three.js load from third-party CDNs (fonts.googleapis.com, unpkg.com); if unpkg is blocked the hero shows the static logo.

## Agents used
Built by a lead/integrator plus parallel Claude sub-agents, each owning separate files (no two agents on one file at once).
| Agent | Owned | What it did |
|---|---|---|
| lead | index.html, main.js, config.js, tokens.css, data drafts, CLAUDE.md, qa/shoot.mjs | brief + contract, skill discovery/install, integration, SEO head, perf freeze below story, script-failure fallback, final QA |
| hero-3d | js/scene/renderer.js, hero-logo.js | traced/extruded 3D logo, gold PBR + RoomEnvironment, scroll orbit, desktop/tablet/mobile framing |
| effects | js/scene/sparks.js, shader-background.js, js/ui/cursor.js, css/cursor.css | forge sparks, DPR-independent wave shader, composite-only double-ring cursor |
| sections-copy | data/*.js, js/sections/render.js, js/ui/nav.js, pricing-toggle.js | fact-checked copy, DOM rendering, char split, accessible pricing switch, mobile menu with inert/focus handling |
| styles | css/* except tokens.css and cursor.css | layout at 390/768/1440, slides, pricing, sections, reduced motion, overflow guards |
| scroll-perf | js/scroll/*, js/utils/* | smoothed scroll state without per-frame layout reads, slides/dashes/dots/progress, env detection, pointer |
| perf-a11y-review | (review only, rounds 1 and 6) | keyboard/focus, contrast, reduced motion, CDN/JS-off fallbacks, render cost; found hidden-focus and menu focus leaks |
| visual-qa | (review only, rounds 1, 2 and 6; round 6 interrupted, finished by the lead) | screenshots at 3 sizes (round 6: 5 sizes x story holds + sections, qa/r6-vqa), break-ui worst-case text, motion review; 9 issues in round 1, none in round 2 |
| structure-review | (review only) | folder/dead-file audit, CLAUDE.md accuracy, fact check against the pricing source |
| content-check (round 6) | (review only) | every price/feature vs the pricing source, invented-claim scan, CTA/BOOKING_URL wiring: no errors, 2 wording notes |
| break-ui (round 6) | (review only) | long tokens + 200% text zoom at 390/768/1440 (qa/r6-break): button/switch/footer/table overflow findings |

## Changelog
- 2026-12-02: Scaffolding and source materials committed; project-scoped web skills installed.
- 2026-12-02: Built the modular site (3D logo hero, effects, story slides, services, pricing, how it works, CTA, footer).
- 2026-12-02: QA round 1: logo framing clears the headline, tighter pricing header.
- 2026-12-02: Review fixes: no focus on hidden slide CTAs, mobile menu focus containment, render freeze below the story,
  fonts via <link>, script-failure fallback, overflow guards, exit transitions, scroll hint/dashes fade, unused logos removed.
- 2026-12-02: Mobile emblem framing; dead exports removed; documentation finalized.
- 2026-12-02: Polish round 1: emblem reads correctly from behind (x-mirror on the back half-space); sparks confined to a
  camera-safe cylinder; camera orbit smoothed in polar space; orbit + shader palette now complete within the story (were
  on page progress, so the 360 never finished); emblem framed left of slide 2's right column; title blur 12px (spec);
  stronger key light / less flat env fill; plan codes (STD-T1 etc.) removed from the visible pricing UI (kept in data).
- 2026-12-02: Round 2, sculptural hero: emblem rebuilt as a heavy cast medallion (lathed body, raised rim + ring bead,
  recessed field, reeded edge, relief on both faces, x-mirror hack removed); dark bronze + gold physical materials with
  clearcoat and procedural noise roughness/bump; custom high-contrast studio env + warm key / sapphire rim lights;
  keyframed camera with close passes, height changes and left/right drift per slide (emblem ~80-100% of viewport
  height, bleeds off-frame); sparks cylinder r 1.85; title text-shadow and stronger mobile floor scrim.
- 2026-12-02: Round 3, cinematic sections: sections transparent over the living wave/spark world (emblem hidden below the
  story, world back at 40% opacity, half frame rate) with grid lines and bronze glow pools throughout; section titles
  reuse the per-letter blur-up on enter (ui/reveal.js, IntersectionObserver, once) and blocks fade up in a stagger;
  tracked eyebrow labels; services with roman tier numerals; pricing as equal dark-glass cards (source names no
  recommended tier) with a sliding-thumb model switch, aligned rows (subgrid) and a stacked break-even table on phones;
  how-it-works as a drawn hairline rail with gold nodes and thin numerals (vertical timeline on phones); full-height
  final CTA with the logo mark and a breathing glow; thin one-row footer.
- 2026-12-02: Round 4, hero/3D refinement: hero camera pulled back with the emblem in the right half (headline
  fully clear at 1280x720, 1440x900, 1920x1080, 390x844) plus a dark pool behind the hero copy; bronze darkened and
  neutralised (near-black brown-olive field, muted gold relief, warm-white env/lights instead of orange, faint
  sapphire glints, weaker rim lights and white strip so flat faces don't wash out); edge reeding made fine and
  shallow; slide holds kept at 3/4 angles; slides switch on the scroll target, not the smoothed value; dt cap 0.1 -> 0.25 s
  so smoothing settles on slow devices; portrait camera scales height with the pull-back. Optional live 3D medallion
  in the final CTA not done (it would sit behind the centred CTA headline; needs a CTA layout change first).
- 2026-12-02: Round 5, motion & feel: reference timings checked (letters 50px/12px blur/0.035s/0.8s ease-out-quart, desc 0.4s
  delay, scroll lerp 0.025, pointer 0.05, cursor ring 0.2 all already matched); slide exit = template sink + blur in reading
  order with a compressed ripple; nav type at 11px/0.2em, active section as a growing gold hairline, mobile menu as a solid
  overlay with numbered items rising in a stagger; shader crest/palette back to the template values (brighter glowing arc,
  stronger blue) and sparks untone-mapped like the template; rim lights ride on the camera so the back face stays dark
  bronze; final CTA redesigned like the hero (copy left, live 3D emblem right, PNG fallback); fixes from the 390/768 walk
  (CTA pool widened the phone page to 476px and pushed the Menu button off-screen; footer tagline collapsed at 768).
  Agents: effects (shader-background.js, sparks.js), hero-3d (renderer.js, main.js, CTA in render.js/sections.css; stalled
  near the end, finished by the lead), lead (hero.css, nav.css, motion.css, tokens.css, layout.css, QA, docs).
- 2026-12-02: Round 6, material & regression QA: relief caps get a generated pillow normal map (domed, polished gold with
  warm-white sheen instead of flat murky slabs), brighter gold (envMapIntensity 2, clearcoat 0.7), 6 bevel segments, a warm
  softbox behind the medallion in the studio env so the back face's relief reads gold on the slide 2 pass; hero wave arc
  30% brighter plus a warm bloom behind the emblem (hero only), dark band under the nav; palette now on page progress
  (bronze through the story, sapphire toward the end, like the reference); portrait tablet camera pull-back (768x1024 ring
  no longer hits the headline). Regression fixes: buttons wrap instead of overflowing at 200% zoom, pricing switch labels
  wrap on phones, footer contact row spans at tablet, worst-case long-token guards, slide 3 copy gets the hero's dark pool,
  Scroll hint contrast, revealed cards never hide a focused CTA, fallback logo clear of the headline, step 3 copy says
  24/7 only for calls (source); final-CTA copy pool no longer overhangs the live emblem (it was dimming the relief
  to murky brown). Visual QA at 1440x900, 1280x720, 1920x1080, 768x1024, 390x844 (settled story holds + every section,
  qa/r6-vqa): no overflow, zero console errors. Agents: content-check, perf-a11y-review, break-ui (report-only, finished);
  visual-qa was interrupted (sub-agents stalled/interrupted twice in rounds 5-6), so the lead finished its QA directly
  and did all edits. Skills: threejs-materials/-shaders (pillow normal map, shader bloom), accessibility, break-ui,
  responsive-design, copywriting (content check).
- 2026-12-02: Round 7, final polish: phone hero (360x780, 390x844, 414x896) fits the emblem into the measured strip between
  the nav and the headline (main.js passes `band`, renderer.js solves radius and look height; ring ~74% of the width, clear
  gap above "Every call"); phone/tablet final CTA turned near-frontal and tilted instead of panned (the 3/4 field mirrored
  a grey softbox, and the pan put the camera under the emblem), and the section's top veil and glow pool no longer sit over
  the stacked emblem; large text zoom: `hero-tall` grows the sticky stage so the hero copy starts below the nav and scrolls
  into view; dead `SPARK_RADIUS` export removed; template brand name removed from this file. Structure audit: root holds only
  config + CLAUDE.md + skills-lock.json; no other-brand names/assets in `site/`; every price matches the pricing source;
  BOOKING_URL wiring intact. Re-shot at the reference positions (15 s settle, qa/cmp7) and 7 viewport sizes: zero console
  errors, no horizontal overflow. Done by the lead alone (no sub-agents).

## Overnight polish loop (rounds 1-7)
1. Polish 1: emblem reads from behind, sparks kept out of the lens, polar-smoothed orbit, title blur, pricing codes hidden.
2. Sculptural hero: emblem rebuilt as a cast medallion with dark bronze + gold physical materials, studio env, close-pass camera.
3. Cinematic sections: living wave/spark world behind transparent sections, letter reveals, glass pricing, editorial steps, full-height CTA.
4. Hero/3D refinement: headline clear at every desktop size, neutral dark bronze, fine reeding, 3/4 holds, slide text on the scroll target.
5. Motion & feel: template timings verified, slide exits, nav hairline + mobile menu overlay, brighter wave arc, live 3D emblem in the CTA.
6. Material & regression QA: pillow-normal gold relief, hero bloom, page-paced palette, tablet framing, 200%-zoom and long-token fixes.
7. Final polish: phone hero clear of the headline, phone CTA contrast, tall-hero scrolling at large text zoom, structure/content audit, docs.
