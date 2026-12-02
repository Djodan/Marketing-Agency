# Mavia Solutions LLC marketing site (v2)

This file is the single source of truth for the project (no README or other docs).

## Purpose
Marketing site for Mavia Solutions LLC: "AI growth pods for local businesses" (website, AI receptionist, CRM and
marketing run as one managed system). The v1 dark Three.js site was rejected by the owner and purged (commit "Purge v1 site").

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
- Commit locally, never push. Don't start/stop the dev server on 8765 (already running); extra servers use 8766 and are
  stopped by exact PID only.

## v2 plan: template -> Mavia mapping (same order and interaction model)
| Template | Mavia |
|---|---|
| PageLoader 000->100 (1300 ms easeInOutCubic, slide up) | same; logo + "Mavia Solutions", tagline "AI growth pods for local businesses"; skipped under reduced motion |
| Header (absolute): brand, center nav (lg), clock chip (md), Menu | logo + "Mavia Solutions"; nav Home / Services / Pricing / How it works / Contact (anchors); live clock; Menu |
| Hero: before/after liquid cursor reveal, LUMORA watermark, eyebrow, 3-line H1, rating, 2 CTAs, carousel card, partners, status bar | stock photos (shop counter base, café counter on the brush), "MAVIA" watermark, H1 "Website, front desk / and marketing, / all run for you.", rating -> "Free trial · 1 month on Tiers 1 and 2", CTAs "Book a free strategy call" + "See pricing", **logo slot** (`.hero-logo[data-logo-slot]`, static PNG now, layered animated logo next round), carousel = the 3 feature groups, partners -> "One managed system" (Website, AI receptionist, CRM, Marketing), status bar |
| About: globe + statement (word reveal) + socials + "About Us" | faint logo; statement "Every plan runs your website, AI receptionist, CRM and marketing as one managed system."; "Pick how you want to pay" + "See pricing" (no socials exist) |
| CreateBand We / Build / -> / Better | Calls / Leads / -> / Deals |
| Portfolio: 4 black cards | `#pods` "Three tiers, one system": Tier 1-3 + Free trial cards with stock photos, prices from the pricing data |
| Services: 4 hover-fill rows | `#services` 5 rows = pricing-page features + their detail line |
| (new) | `#pricing` = the ported Pod Pricing Plans page (see below) |
| (new) | `#how` "How it works": 4 steps quoted from the trial/setup/model text + click-to-load placeholder YouTube video |
| Stats black panel, scroll count-up | "By the numbers": $750/mo (Standard Tier 1), 1 month (trial), 90 days (CRM tracking), 0% (ad-spend markup) — all printed on the pricing page |
| Footer: CTA, columns, legal, watermark | `#contact`: "Run your front desk and marketing as one system." + "Book a free strategy call"; Site / Plans / Contact columns; © Mavia Solutions LLC; "MAVIA" watermark. No Privacy/Terms (pages don't exist) |
| NavMenu overlay, RequestModal (stub) | same; modal "Book a free strategy call" / "Tell us about your business." / Name, Email, Business; submit sends nothing |
Lenis 1.3.23 via importmap (dynamic import; native scroll fallback), Onest 400-700, template rem adaptive grid.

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
  assets/logos/         Transparent No Words.png (marks everywhere), Transparent With Words.png (og:image)
  assets/favicon/       favicon.ico, 16/32, apple-touch, android-chrome 192/512
  assets/images/        stock photos (see credits)
  css/tokens.css        palette, radii, easings, adaptive rem grid
  css/base.css          reset, shell, eyebrow, titles, pill buttons, chips, focus, skip link
  css/chrome.css        loader, header, nav menu, modal, footer
  css/hero.css          hero media, watermark, grid, logo slot, carousel card, includes, status bar
  css/sections.css      about, pill band, pod cards, services rows, how it works + video, stats
  css/pricing.css       ported pricing page styles, scoped to .pod
  css/motion.css        intro + scroll reveals, hover springs (fine pointers only), reduced motion
  data/pricing.js       GENERATED from the pricing page (do not edit)
  data/content.js       hero cards, pod cards, services, steps, stats (quoted from the pricing page)
  js/config.js          BOOKING_URL, CTA_LABEL, CONTACT_EMAIL, CONTACT_PHONE, DOMAIN, VIDEO_ID  (TODO(owner))
  js/main.js            entry: adaptive grid, render, pricing, overlays, reveals, stats, Lenis, loader, liquid reveal
  js/ui/scroll.js       initScroll (Lenis), stopScroll/startScroll lock, scrollToId, onScroll
  js/ui/loader.js       runLoader -> Promise (resolves when the loader has left)
  js/ui/clock.js        initClock, formatTime, formatDate
  js/ui/overlays.js     initOverlays: menu + modal (focus trap, Esc, inert background, scroll lock), [data-scroll] links, [data-cta]
  js/ui/reveal.js       initReveal ([data-reveal] / [data-lines] / [data-words] -> .is-in once), splitWords
  js/ui/video.js        initVideos: click-to-load youtube-nocookie iframe
  js/hero/liquid-reveal.js  initLiquidReveal (template brush 143, decay .016, 120 fade frames; fine pointers, not reduced motion)
  js/hero/carousel.js   initCarousel (hero card)
  js/sections/render.js renderSections: fills [data-render] slots from data/content.js + contact links from config
  js/sections/pricing.js initPricing(root) -> { show(model), route(view) }
  js/sections/stats.js  initStats count-up ("top bottom" -> "center center"), countProgress
qa/  (gitignored except extract-pricing.mjs, verify-pricing.mjs, shoot.mjs)
```

### Interface notes
- Root classes on `<html>`: `js` (inline), `reduced-motion`, `app-ready` (main.js ran; without it after 4 s the inline
  script removes `js` so the static page shows), `is-ready` (loader gone: hero intro plays).
- Reveal hooks: `[data-intro]` / `[data-intro-lines]` (hero, on `is-ready`, delay `--d`, line stagger `--stagger`),
  `[data-reveal]` (`--d`, `--ty`), `[data-lines] > .ln > span`, `[data-words]`. Hidden states only under `html.js`.
- `a[data-scroll]` = smooth in-page link; `[data-cta]` = booking CTA (BOOKING_URL or modal).
- Hero logo slot: replace the `<img>` inside `.hero-logo[data-logo-slot]` with the layered logo component.

## Placeholders (all TODO(owner))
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
  `node qa/shoot.mjs [outDir]` (`SIZES=1440x900,768x1024,390x844`; hero, per-screen walk, full page, pricing tabs, menu,
  modal, reduced-motion hero; console errors + horizontal overflow -> `console.log`). Chromium: `%LOCALAPPDATA%\ms-playwright\chromium-1243`.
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
accessibility, seo, performance, threejs-* (v1, unused now), copywriting, responsive-design, graphify. Global/plugins:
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
- Next round: layered animated logo in the hero slot.
- On phones the pricing comparison tables scroll horizontally (as in the original page); no scroll hint yet.
- Headless Chromium only (no real devices, Safari/Firefox or screen reader).

## Changelog
- 2026-12-02 (v1, rounds 1-7): dark Three.js site; rejected by the owner and removed.
- 2026-12-02 v2 round 1: purge; new template spec; modular light-theme scaffold (loader, header + clock, menu overlay,
  liquid-reveal hero with logo slot, about, pill band, pod cards, services rows, pricing, how it works + video, stats
  count-up, footer, stub modal) with Lenis and Onest; pricing page ported verbatim by script and proven by verify-pricing
  (PASS); stock photos; QA at 1440x900 / 768x1024 / 390x844 with zero console errors and no overflow.
