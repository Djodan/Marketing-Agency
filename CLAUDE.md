# Mavia Solutions LLC marketing site (v2)

This file is the single source of truth for the project (no README or other docs).

## Purpose
Marketing site for Mavia Solutions LLC: "AI growth pods for local businesses". MAIN TAGLINE (owner, round 3):
**"Your 24/7 Agent Workforce"** = `TAGLINE` in `site/data/content.js`. It is the hero H1, the header brand tagline, the
`<title>` "Mavia Solutions | Your 24/7 Agent Workforce", meta description, OG/Twitter title + description, JSON-LD slogan,
the footer CTA title and footer brand block. Supporting copy keeps the private-agent idea: each owner gets their own
private AI agent with full access to make any change they want, and the owner stays in control. The v1 dark Three.js site was rejected by the owner and purged (commit "Purge v1 site").

## Sources of truth
- **Layout / motion / interaction:** `source-materials/Website Template Model.txt` (light-palette "Lumora" studio template).
  Its brand name, copy, photos, partner names, ratings and stats are NEVER shipped; only its structure and motion.
- **All business content and prices:** `source-materials/Pod Pricing Plans.html`. Nothing else may be claimed.
- Originals live at `C:\Users\Administrator\Documents\Mavia Solutions\Marketing Agency`; `source-materials/` is a copy. Never modify either.
- Visual reference (outside the repo, read-only, never copy in): `C:\Users\Administrator\agent-runs\mavia\reference2\` (only SPEC.txt, identical to the template spec, existed in round 1).

## Owner rules
- No invented testimonials, client names, stats, awards or contact details. Copy is quoted/condensed from the pricing page;
  anything else is a marked placeholder (`TODO(owner)`).
- Main CTA "Book a free strategy call" -> `BOOKING_URL` in `site/js/config.js`. While empty, CTAs open the request modal,
  a stub that sends nothing (its note says so).
- Accent = Mavia gold/bronze from the logo (replaces the template orange); light palette kept.
- Modular, no build step: everything web-served in `site/` (css/, js/ ES modules, data/, assets/). Root holds only config,
  CLAUDE.md, skills-lock.json, .gitignore.
- Tagline: change it only in `TAGLINE` (content.js) AND its static mirrors in index.html (title, meta, OG/Twitter, JSON-LD,
  hero H1, footer title, brand tag; they exist for crawlers and the no-JS page). `render.js` fills `[data-tagline]` /
  `[data-tagline-lines]` from TAGLINE at runtime; `qa/shoot.mjs` logs any mirror that doesn't contain it.
- Positioning: never lead with "every call answered" / answering-service language in hero, nav, meta/OG/JSON-LD,
  footer, about or how it works. The agent product name appears ONCE (About caption), from `AGENT_PRODUCT_NAME` in
  `site/data/content.js`. The pricing section stays verbatim even where it says so (see "Verbatim pricing phrases").
- Logo: only the transparent PNGs / their layers; no backing plate, drop shadow or darkening blend.
- Commit locally, never push. Don't start/stop the dev server on 8765 (already running); extra servers use 8766 and are
  stopped by exact PID only.

## v2 plan: template -> Mavia mapping (same order and interaction model)
| Template | Mavia |
|---|---|
| PageLoader 000->100 (1300 ms easeInOutCubic, slide up) | same; logo + "Mavia Solutions", tagline "AI growth pods for local businesses"; skipped under reduced motion |
| Header (absolute): brand, center nav (lg), clock chip (md), Menu | logo + "Mavia Solutions" with TAGLINE as a small line under it; nav Home / Services / Pricing / How it works / Contact (anchors); live clock; Menu |
| Hero: before/after liquid cursor reveal, LUMORA watermark, eyebrow, 3-line H1, rating, 2 CTAs, carousel card, partners, status bar | stock photos (shop counter base, café counter on the brush), "MAVIA" watermark, H1 = TAGLINE in two reveal lines "Your 24/7 / Agent Workforce" + lede "You get your own private AI agent, with full access to make any change you want. You stay in control.", rating -> "Free trial · 1 month on Tiers 1 and 2", CTAs "Book a free strategy call" + "See pricing", **animated layered logo** (see "Logo component"), carousel = Tier 1-3 headline features, partners -> "Your agent works across" (Website, Phone line, CRM, Marketing), status bar "Private · full access" / "In your own private account" |
| About: globe + statement (word reveal) + socials + "About Us" | faint logo; caption "Meet {AGENT_PRODUCT_NAME}, your private AI agent." (the only product-name mention); statement "Your own private AI agent, with full access to your website, CRM and marketing. You ask for a change, it makes it, and you stay in control."; "Pick how you want to pay" + "See pricing" (no socials exist) |
| CreateBand We / Build / -> / Better | Calls / Leads / -> / Deals |
| Portfolio: 4 black cards | `#pods` "Three tiers, one system": Tier 1-3 + Free trial cards with stock photos, prices from the pricing data |
| Services: 4 hover-fill rows | `#services` 5 rows = pricing-page features + their detail line |
| (new) | `#pricing` = the ported Pod Pricing Plans page (see below) |
| (new) | `#how` "How it works": 4 steps (trial, setup and pay-model text quoted from the pricing page; step 3 "Your agent gets to work" = positioning) + click-to-load placeholder YouTube video |
| Stats black panel, scroll count-up | "By the numbers": $750/mo (Standard Tier 1), 1 month (trial), 90 days (CRM tracking), 0% (ad-spend markup) — all printed on the pricing page |
| Footer: CTA, columns, legal, watermark | `#contact`: TAGLINE "Your 24/7 / Agent Workforce" + "Book a free strategy call"; brand block = logo, TAGLINE (gold), short private-agent line; Site / Plans / Contact columns; © Mavia Solutions LLC; "MAVIA" watermark. No Privacy/Terms (pages don't exist) |
| NavMenu overlay, RequestModal (stub) | same; modal "Book a free strategy call" / "Tell us about your business." / Name, Email, Business; submit sends nothing |
Lenis 1.3.23 (vendored, importmap -> js/vendor/lenis.mjs; native scroll fallback) driven by GSAP's ticker, GSAP 3.15.1 +
ScrollTrigger (vendored), Onest 400-700, template rem adaptive grid. No runtime CDN except Google Fonts.

## Pricing port (highest priority: exact)
- `qa/extract-pricing.mjs` reads the original page and **generates** `site/data/pricing.js`: `MARKUP` = the page's `.wrap`
  body verbatim, plus the original script's constants (`MODELS, GROUPS, COST_GROUPS, BUDGET, MARGIN_STD, MARGIN_PPC, CHECK, CROSS`).
  Never hand-edit `site/data/pricing.js`; change the source and re-run the script.
- `site/js/sections/pricing.js` is a line-by-line port of the original script (feature table with check/cross marks,
  Standard / Pay Per Close switch remembered in localStorage `pod-model`, "More details" cost grid with totals, budgets and
  margins, tabs Plans / Pricing justification / Business comparison). `site/css/pricing.css` restyles the original class
  names under `.pod` (Onest, gold accent, template radii). Internal costs, margins and vendors ARE shown (owner request).
- `qa/verify-pricing.mjs` loads the original (file://) and the site in headless Chromium, collects visible text nodes in
  all 6 states (2 models x 3 tabs, details open) and checks the original's nodes are a sub-multiset of the site's, plus all
  126 number tokens. Round 1 result: **PASS, 1281 text nodes, 293 distinct strings, 0 missing** (and it FAILs when a
  string is altered: mutation-tested).
- Intentionally not ported (structure/dev artifacts only, no visible text): the `<title>` "Pod Pricing Plans" (the site has
  its own), the original CSS/fonts (Sora/Inter/JetBrains Mono -> Onest) and dark-mode palette, the script code itself
  (ported, not copied), hash routing of the tabs (`#plans` etc. became ARIA tabs so they don't clash with site anchors),
  element ids (prefixed `pod-`), heading levels (h1/h2/h3 -> h2/h3/h4 under the site's h1).

## Structure
```
site/
  index.html            shell: head/SEO/JSON-LD, SVG icon sprite, loader, header, all sections, menu, modal, importmap
  site.webmanifest
  assets/logos/         Transparent No Words.png (static marks), Transparent With Words.png (og:image)
  assets/logos/layers/  GENERATED by qa/logo-layers.py: hands.png, gear.png, hands-alt.png, gear-alt.png, gear.json
  assets/favicon/       favicon.ico, 16/32, apple-touch, android-chrome 192/512
  assets/images/        stock photos (see credits)
  css/tokens.css        palette, radii, easings, adaptive rem grid
  css/base.css          reset, shell, eyebrow, titles, pill buttons, chips, focus, skip link, .mark (layered logo), gear-spin
  css/chrome.css        loader, header, nav menu, modal, footer
  css/hero.css          hero media, watermark, grid, logo slot, carousel card, includes, status bar
  css/sections.css      about, pill band, pod cards, services rows, how it works + video, stats
  css/pricing.css       ported pricing page styles, scoped to .pod
  css/motion.css        intro + scroll reveals, hover springs (fine pointers only), reduced motion
  data/pricing.js       GENERATED from the pricing page (do not edit)
  data/content.js       TAGLINE, AGENT_PRODUCT_NAME, hero cards, pod cards, services, steps, stats (quoted from the pricing page)
  js/config.js          BOOKING_URL, CTA_LABEL, CONTACT_EMAIL, CONTACT_PHONE, DOMAIN, VIDEO_ID  (TODO(owner))
  js/main.js            entry: adaptive grid, render, pricing, overlays, reveals, stats, Lenis, loader, motion, liquid reveal
  js/vendor/            gsap.min.js + ScrollTrigger.min.js (3.15.1, UMD: loaded as deferred classic scripts in index.html,
                        they can't attach to window from module scope), lenis.mjs (1.3.23, MIT). GSAP: "no charge" license.
  js/motion/engine.js   exports gsap, ScrollTrigger, EASE, reducedMotion, finePointer (reads window.gsap, registers plugin)
  js/motion/prepare.js  prepareMotion (before initReveal): extra [data-reveal] tags, .clip-reveal images, band marquee clones
  js/motion/scroll-fx.js  initScrollFx: scrubbed parallax + section hand-offs
  js/motion/pointer-fx.js initPointerFx: magnetic buttons, pod-card tilt (fine pointers)
  js/motion/pricing-fx.js animatePricing (hook passed to initPricing) + initPricingFx: switch pill, tab bar, panel/figure
                        transitions, details stagger, table row cascade
  js/ui/scroll.js       initScroll (Lenis on gsap.ticker -> ScrollTrigger.update), stopScroll/startScroll lock, scrollToId
  js/ui/loader.js       runLoader -> Promise (resolves when the loader has left)
  js/ui/clock.js        initClock, formatTime, formatDate
  js/ui/overlays.js     initOverlays: menu + modal (focus trap, Esc, inert background, scroll lock), [data-scroll] links, [data-cta]
  js/ui/reveal.js       initReveal ([data-reveal] / [data-lines] / [data-words] -> .is-in once), splitWords
  js/ui/video.js        initVideos: click-to-load youtube-nocookie iframe
  js/ui/scroll-hint.js  initScrollHints(root): wraps the pricing .table-box/.dt-box in .scroller, "Swipe to compare" hint
                        + right edge fade while the table overflows (CSS in pricing.css also makes the first column sticky)
  js/hero/liquid-reveal.js  initLiquidReveal (template brush 143, decay .016, 120 fade frames; fine pointers, not reduced motion)
  js/hero/carousel.js   initCarousel (hero card)
  js/hero/logo-mark.js  initLogoMark (hero logo: pointer tilt + ink-colourway brush trail synced to the CSS gear spin)
  js/sections/render.js renderSections: fills [data-render] slots from data/content.js, [data-tagline]/[data-tagline-lines],
                        the product-name line, contact links from config
  js/sections/pricing.js initPricing(root, { animate }) -> { show(model), route(view) }; animate(kind, apply) wraps clicks
  js/sections/stats.js  initStats: GSAP count-up 0 -> value (1.8 s power3.out, 120 ms stagger) once at "top 85%"
qa/  (gitignored except extract-pricing.mjs, verify-pricing.mjs, shoot.mjs, logo-layers.py, logo-frames.mjs, motion-frames.mjs)
```

### Interface notes
- Root classes on `<html>`: `js` (inline), `reduced-motion`, `app-ready` (main.js ran; without it after 4 s the inline
  script removes `js` so the static page shows), `is-ready` (loader gone: hero intro plays).
- Reveal hooks: `[data-intro]` / `[data-intro-lines]` (hero, on `is-ready`, delay `--d`, line stagger `--stagger`),
  `[data-reveal]` (`--d`, `--ty`), `[data-lines] > .ln > span`, `[data-words]`. Hidden states only under `html.js`.
- `a[data-scroll]` = smooth in-page link; `[data-cta]` = booking CTA (BOOKING_URL or modal).
- Hero logo: `.hero-logo.logo-mark[data-logo-slot]` (`data-alt-hands`/`data-alt-gear` = ink layers) > `.logo-mark__tilt` > two
  `.logo-mark__layer` imgs (+ the JS canvas `.logo-mark__alt`). Small marks: `<span class="mark">` with hands + `.mark__gear`.

## Logo component
- `qa/logo-layers.py` (run `.venv/Scripts/python.exe -I qa/logo-layers.py`; pillow, numpy, scipy in .venv) splits
  `Transparent No Words.png` by connected components: the gear (+ its check-mark hole) is the only near-square mid-size blob
  with a clear gap to the hands/ring, so the split cuts no pixel. Layers stay full 500x500 canvases so they stack exactly;
  the script asserts the recomposite is pixel-identical. Rotation centre = filled-gear centroid refined by minimising the
  difference to itself rotated one tooth (8 teeth): (248.333, 198.992) px = `transform-origin: 49.667% 39.798%`
  (`.mark__gear, .logo-mark__gear` in base.css; re-copy from gear.json if the logo changes). Alt colourway "ink": same
  alpha, colour remapped from the gold's luminance onto an espresso -> bronze ramp (shading kept).
- Motion: gear spins via CSS `gear-spin` (14 s/turn in the hero, 2.6 s in the loader; the header brand gear turns one tooth on
  hover). `initLogoMark` (fine pointer, no reduced motion): tilt toward the pointer inside the hero (max 13 deg, perspective
  900px, exponential ease, reset on pointerleave) and a soft brush mask (radius 20% of the logo) that cuts the ink layers onto
  a canvas over the base. The alt gear is drawn at the CSS animation's `currentTime` angle so both gears stay in sync. The fade
  accelerates (holds briefly, gone ~1 s after the pointer stops); the rAF loop stops once the tilt settles and the trail is empty.
  Touch/coarse pointers: CSS idle sway (`logo-sway`, 9 s). Reduced motion: the global rule stops spin/sway; JS isn't started.
- `node qa/logo-frames.mjs` -> `qa/logo-frames/`: 1-gear-rotation (6 frames/1 s), 2-tilt-corners, 3-colour-pass (sweep +
  fade), 4-rest-vs-original + report.json (round 2: **0 differing pixels** at rest vs the original PNG, 0 console errors).

## Motion (round 4)
GSAP + ScrollTrigger for scroll-linked and interruptible JS motion; CSS transitions/animations for hovers, reveals, menu,
marquee (cheapest tool that works; CSS keeps running off the main thread). Animate transform / opacity / clip-path only
(one exception: the pricing table's height eases when the Pay Per Close line changes it). CSS hovers use the individual
`scale` / `translate` / `rotate` properties so they compose with the `transform` GSAP writes (magnet, tilt, parallax).
- Curves (tokens.css): --ease-soft (.16,1,.3,1) reveals/fills, --ease-spring (.22,1,.36,1) intro/loader, --ease-snap hovers,
  --ease-cubic / --ease-quart line + word reveals, --ease-inout (.77,0,.175,1) menu curtain + sliding indicators.
  JS (engine.js EASE): out = expo.out, soft = power3.out, inOut = power3.inOut; gsap.defaults 0.8 s expo.out.
- Durations: hovers .35-.6 s, indicators .55 s, menu .8 s open / .6 s close (OUT_MS 650), reveals .8-1.2 s with 80-120 ms
  staggers, model swap .15 s out + .6 s in, tab swap .2 s out + .8 s in (70 ms stagger), counters 1.8 s.
- What moves: loader curtain lifts and `is-ready` fires as it starts (hero intro overlaps it; photo settles from scale 1.12);
  reveals ([data-reveal] fade-up, [data-lines] masked lines, [data-words], .clip-reveal clip-path wipe + photo zoom-out on
  pod cards and the video); scrubbed parallax (hero photo yPercent 0->22, hero copy lifts, pod/video photos +-7%, stats
  panel scale .94->1, footer content rises, footer watermark); magnetic pills/menu/close/carousel/play buttons (quickTo,
  strength .3-.4); pod-card tilt (max 5 deg); pill hover fill rising + arrow slide-through; nav/footer underline draws
  left->right; service rows fill from the bottom (scaleY) and text slides; pill band = CSS marquee (3 aria-hidden-safe
  copies, 38 s, pauses on hover); pricing: switch pill (clip-path) and tab underline (transform) slide immediately on click
  and follow aria state (keyboard too), figures cross-fade, panels cross-fade with staggered blocks, "More details" body
  staggers in, feature rows + check/cross marks cascade in once; menu curtain (clip-path) + masked link stagger; Lenis
  anchor scroll 1.4 s expo-out.
- Interruptions: a second switch/tab click finishes the running swap (progress(1)) then animates the new one; CSS
  transitions retarget. ScrollTrigger.refresh() after the loader, fonts, tab switch and details toggle.
- Reduced motion: JS skips Lenis, loader, GSAP effects, marquee, magnet/tilt, counters and pricing transitions (instant,
  so verify-pricing stays synchronous); CSS keeps only .2 s opacity/colour fades (menu cross-fades, no curtain/clip).
  No JS: hidden states only exist under html.js (removed after 4 s if main.js never runs), counters show final values.
- QA: `node qa/motion-frames.mjs` -> qa/motion-frames/*.png contact sheets + report.json: (a) 5 scroll reveals, (b) pricing
  switch, (c) tab switches, (d) menu open/close, (e) loader -> hero, (f) magnetic CTA, (g) 390 px reveals; each strip
  samples a style probe and PASSes only with intermediate values (round 4: 14/14 PASS, 0 console errors).
- Skills used: gsap-core, gsap-scrolltrigger, gsap-performance (official greensock/gsap-skills, project-local), animate
  (Emil Kowalski rules). animation-performance / review-animations were not run as separate passes this round.

## Verbatim pricing phrases (kept on purpose, pricing section only)
"A website, an AI receptionist that answers every call, text and chat, and a CRM, all run for you. That costs less than a
part-time front-desk hire.", "AI receptionist service", "AI receptionist (CloudTalk)" and the source link
".../how-much-does-ai-answering-service-cost/". Outside pricing, the services row "AI receptionist for calls / Answers 24/7,
books and qualifies" and the Tier 1 card title "Website and front desk" stay as feature names (mid-page, not leading).

## Placeholders (all TODO(owner))
- `AGENT_PRODUCT_NAME` = "Grok Bot" in `site/data/content.js` (shown once, About caption).
- `BOOKING_URL` (empty -> CTAs open the stub modal), `CONTACT_EMAIL`, `CONTACT_PHONE` (null = hidden), `DOMAIN` in `site/js/config.js`.
- `site/index.html`: canonical + og:url, absolute og:image once the domain exists; robots.txt/sitemap.xml then.
- `VIDEO_ID` = `aqz-KE-bpKQ` (Big Buck Bunny, Blender Foundation, CC BY) as a dummy; the poster says "Placeholder video".
- Request modal: stub, sends nothing ("Preview form: nothing is sent yet.").
- Stock photos below; modal title "Tell us about your business." and section titles ("Three tiers, one system", "What your
  pod runs", "From trial to your own system", "Straight from the price list.", footer CTA) are structural copy, no claims.
- No Privacy/Terms pages or social links yet.

## Image credits
Downloaded from images.unsplash.com (Unsplash License: free to use, no attribution required). Photographer names could not
be fetched (Unsplash search/API is blocked from this machine); the photo ids identify them at `https://unsplash.com/photos/<id>`.
| File | Unsplash image id |
|---|---|
| hero-base.jpg (shop owner taking a card payment) | photo-1556740738-b6a63e27c4df |
| hero-reveal.jpg (café counter, painted by the cursor) | photo-1556742049-0cfed4f6a45d |
| pod-tier1.jpg (barber) | photo-1622286342621-4bd786c2447c |
| pod-tier2.jpg (café interior) | photo-1554118811-1e0d58224f24 |
| pod-tier3.jpg (contractors on site) | photo-1504307651254-35680f356dfd |
| pod-trial.jpg (clothing boutique) | photo-1441986300917-64674bd600d8 |
| video-poster.jpg (restaurant interior) | photo-1517248135467-4c7edcad34c4 |

## Run / QA
- Preview: http://127.0.0.1:8765/site/ (server already running from the project root). ES modules need http.
- `node qa/extract-pricing.mjs` (regenerate pricing data), `node qa/verify-pricing.mjs` (must PASS),
  `node qa/motion-frames.mjs` (motion strips, see Motion), `node qa/shoot.mjs [outDir]` (`SIZES=1440x900,768x1024,390x844`; hero, per-screen walk, full page, pricing tabs, menu,
  modal, reduced-motion hero; console errors, horizontal overflow, TAGLINE mirrors, nav-link landing (section top at 0 or
  page end) and hero-logo vs face overlap (face centre measured on hero-base.jpg at 1125,400 px) -> `console.log`). Chromium: `%LOCALAPPDATA%\ms-playwright\chromium-1243`.
- Mobile emulation note: with `isMobile` the layout viewport widens to fit overflow, so compare `innerWidth` to the set
  width (shoot.mjs does). Absolutely positioned children escape `overflow:auto` boxes without a positioned ancestor (the
  pricing `.sr` labels did; `.table-box`/`.dt-box` are `position: relative` for that reason).

## Deviations from the template (deliberate)
- Root font-size floor of 14px between 641 and ~1260px (template's vw sizes give 9-11px text there), plus type floors
  `--fs-xs: max(.75rem, 12px)` and `--fs-sm: max(.875rem, 13px)` for labels and small body text.
- `--muted` darkened to #767676 and small grey text alphas raised for 4.5:1 contrast.
- Header nav "Services ▾" dropdown caret, partner grid, star rating, socials, Privacy/Terms dropped (no content for them).
- Liquid reveal only on fine pointers (touch drags scroll the page); Lenis, loader and canvas off under reduced motion.
- Hover springs are CSS transitions with the template's curves, not a JS spring integrator.

## Skills
Project-local (`.claude/skills`, pinned in `skills-lock.json`, reinstall with `npx skills experimental_install`):
accessibility, seo, performance, threejs-* (v1, unused now), copywriting, responsive-design, graphify, gsap-core,
gsap-scrolltrigger, gsap-performance (greensock/gsap-skills). Global/plugins:
frontend-design, impeccable, taste-skill, animate, animation-performance, review-animations, break-ui, playwright-cli.

## graphify
Graph at graphify-out/ (gitignored), project-local install `.venv\Scripts\graphify.exe`. Run `graphify query "<q>"` before
broad code searches when graph.json exists; after code changes `graphify update .`.

## Design detector (impeccable)
`.impeccable/config.json` holds two file-scoped ignores for `site/index.html`: buried-raster (the faint aria-hidden logo
watermark in About) and cramped-padding (full-bleed hero/video media and top-hairline rows, by template design).
Two low-contrast findings stay open on purpose: the decorative aria-hidden MAVIA watermarks (hero, footer); the tool can
only silence low-contrast for the whole file.

## Known issues / next
- The gear's baked-in gradient rotates with it (reads as a moving sheen); a fixed-light gear would need a vector redraw.
- The "With Words" logo is only the og:image/JSON-LD logo; it has no animated version.
- The header is absolute like the template (not fixed), so nav targets land at offset 0; if it is ever made fixed, add an
  offset to `scrollToId` (shoot.mjs will flag it).
- On phones the hero text sits over the photo's subject; a stronger veil (hero.css, < 1024px) keeps it readable.
- The 390 px pricing "Swipe to compare" hint and marquee band were only checked in headless Chromium.
- Tab-switch cross-fade leaves ~0.2 s where neither panel is fully visible (deliberate: no overlap jump).
- Headless Chromium only (no real devices, Safari/Firefox or screen reader).

## Changelog
- 2026-12-02 (v1, rounds 1-7): dark Three.js site; rejected by the owner and removed.
- 2026-12-02 v2 round 1: purge; new template spec; modular light-theme scaffold (loader, header + clock, menu overlay,
  liquid-reveal hero with logo slot, about, pill band, pod cards, services rows, pricing, how it works + video, stats
  count-up, footer, stub modal) with Lenis and Onest; pricing page ported verbatim by script and proven by verify-pricing
  (PASS); stock photos; QA at 1440x900 / 768x1024 / 390x844 with zero console errors and no overflow.
- 2026-12-02 v2 round 2: positioning -> "your own private AI workforce" (hero H1 + lede, meta/OG/JSON-LD, about, how it
  works step 3, footer, hero chips/status, carousel), AGENT_PRODUCT_NAME shown once; animated layered logo (gear split by
  qa/logo-layers.py, pixel-identical at rest, CSS spin, pointer tilt, ink brush trail synced to the spin, touch sway, static
  under reduced motion; drop shadow removed); layered marks in loader (spinning) and header/menu (tooth turn on hover);
  qa/logo-frames.mjs. verify-pricing PASS (1281 nodes, 0 missing); shots at 3 sizes, zero console errors.
- 2026-12-02 v2 round 3: tagline "Your 24/7 Agent Workforce" (TAGLINE in content.js) as hero H1 (line reveal), header brand
  line, title/meta/OG/Twitter/JSON-LD slogan and footer; old "private AI workforce" headline removed. Parity polish vs the
  reference at 1440/390: hero columns top-aligned, pod cards 26rem, stats number rhythm, footer 4 equal columns + tagline
  block, phone hero veil. Pricing: "Swipe to compare" hint, right edge fade and sticky first column on overflowing tables
  (text unchanged). Photo brush pauses while the pointer is over the hero logo. shoot.mjs checks tagline mirrors, nav
  landing and logo/face overlap. verify-pricing PASS (1281 nodes, 0 missing); logo-frames 0 differing px; zero console
  errors at 1440x900, 768x1024, 390x844.
- 2026-12-02 v2 round 4: professional motion. Skills: installed gsap-core, gsap-scrolltrigger, gsap-performance
  (greensock/gsap-skills) + used animate. GSAP 3.15.1 + ScrollTrigger and Lenis
  vendored (no CDN), Lenis on gsap.ticker; new js/motion/ modules: scroll-linked reveals (clip-path image wipes, staggered
  pricing/footer intro), subtle parallax, magnetic buttons, card tilt, pill fill + arrow slide, underline links, service
  row fill, CSS marquee band, eased count-up, pricing switch pill / tab underline / cross-fades / row cascade, menu curtain
  with masked link stagger, loader -> hero overlap. Reduced motion = short fades only. Fixed: "More details" overflowed
  the page at 390 px (grid track grew to the tables' min width; also the cause of the old shoot.mjs click timeout);
  shoot.mjs clicks buttons, not the .pod[data-model] root, and checks overflow with details open. qa/motion-frames.mjs
  14/14 strips with intermediate states; verify-pricing PASS (1281 nodes, 0 missing); zero console errors at
  1440x900, 768x1024, 390x844.
