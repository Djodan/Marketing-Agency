// v2 screenshots + console check. node qa/shoot.mjs [outDir]  (server on 127.0.0.1:8765 must already run)
// Per size: hero after the loader, full page after a slow scroll (so reveals fire), plus menu/modal/pricing tabs.
import { chromium } from 'playwright-core';
import fs from 'fs';

const OUT = process.argv[2] || 'qa/shots';
const URL = process.env.URL || 'http://127.0.0.1:8765/site/';
const SIZES = (process.env.SIZES || '1440x900,768x1024,390x844').split(',').map(s => s.split('x').map(Number));
fs.mkdirSync(OUT, { recursive: true });
const log = [];
const browser = await chromium.launch({ executablePath: process.env.LOCALAPPDATA + '\\ms-playwright\\chromium-1243\\chrome-win64\\chrome.exe' });

async function page(w, h, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: opts.reduced ? 'reduce' : 'no-preference', hasTouch: w < 800, isMobile: w < 800 });
  const p = await ctx.newPage();
  const tag = `${w}x${h}${opts.reduced ? '-rm' : ''}`;
  p.on('console', m => { if (['error', 'warning'].includes(m.type())) log.push(`[${tag}] ${m.type()}: ${m.text()}`); });
  p.on('pageerror', e => log.push(`[${tag}] pageerror: ${e.message}`));
  p.on('requestfailed', r => log.push(`[${tag}] failed: ${r.url()} ${r.failure()?.errorText}`));
  await p.goto(URL, { waitUntil: 'networkidle' });
  await p.waitForFunction(() => document.documentElement.classList.contains('is-ready'), null, { timeout: 15000 });
  await p.waitForTimeout(1500);
  return { p, ctx, tag };
}

for (const [w, h] of SIZES) {
  const { p, ctx, tag } = await page(w, h);
  await p.screenshot({ path: `${OUT}/${tag}-01-hero.png` });
  // tagline: every static mirror matches TAGLINE from site/data/content.js
  const tl = await p.evaluate(async () => {
    const { TAGLINE } = await import('./data/content.js');
    const meta = n => document.querySelector(`meta[name="${n}"], meta[property="${n}"]`)?.content || '';
    const norm = s => s.replace(/\s+/g, ' ').trim();
    const where = { title: document.title, description: meta('description'), 'og:title': meta('og:title'), 'og:description': meta('og:description'),
      'twitter:title': meta('twitter:title'), 'twitter:description': meta('twitter:description'), 'json-ld': document.querySelector('script[type="application/ld+json"]').textContent,
      h1: norm(document.querySelector('#hero-title').textContent), footer: norm(document.querySelector('.footer__title').textContent), brand: document.querySelector('.header .brand__tag').textContent };
    return Object.entries(where).filter(([, v]) => !v.includes(TAGLINE)).map(([k]) => k);
  });
  if (tl.length) log.push(`[${tag}] tagline missing in: ${tl.join(', ')}`);
  // hero logo must not cover the face in the base photo (face centre measured on hero-base.jpg, 2000x1333)
  const face = await p.evaluate(() => {
    const img = document.querySelector('.hero__img'), r = img.getBoundingClientRect(), cs = getComputedStyle(img);
    const s = Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s;
    const [px, py] = cs.objectPosition.split(' ').map(v => parseFloat(v) / 100);
    const fx = r.left + (r.width - w) * px + 1125 * s, fy = r.top + (r.height - h) * py + 400 * s, fr = 110 * s;
    const l = document.querySelector('.hero-logo').getBoundingClientRect();
    const dx = Math.max(l.left - fx, 0, fx - l.right), dy = Math.max(l.top - fy, 0, fy - l.bottom);
    return { overlap: Math.hypot(dx, dy) < fr, fx: Math.round(fx), fy: Math.round(fy) };
  });
  if (face.overlap) log.push(`[${tag}] hero logo overlaps the face at ${face.fx},${face.fy}`);
  // every nav link lands on its section (top within 4px of the viewport top, or the page is scrolled to the end)
  for (const sel of await p.$$eval(w >= 1024 ? '.header__nav a' : '.nav-menu__nav a', as => as.map(a => a.getAttribute('href')))) {
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(200);
    if (w >= 1024) await p.click(`.header__nav a[href="${sel}"]`);
    else { await p.click('[data-open-menu]'); await p.waitForTimeout(700); await p.click(`.nav-menu__nav a[href="${sel}"]`); }
    await p.waitForTimeout(2200);
    const land = await p.evaluate(id => ({ top: document.querySelector(id).getBoundingClientRect().top, end: innerHeight + scrollY >= document.documentElement.scrollHeight - 2 }), sel);
    if (Math.abs(land.top) > 4 && !land.end) log.push(`[${tag}] nav ${sel} landed at top=${Math.round(land.top)}`);
  }
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(400);
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  let k = 0;
  for (let y = 0; y < H; y += h) {
    await p.evaluate(y => window.scrollTo(0, y), y); await p.waitForTimeout(1300);
    await p.screenshot({ path: `${OUT}/${tag}-w${String(++k).padStart(2, '0')}.png` });
  }
  const overflow = await p.evaluate(w => Math.max(innerWidth, document.documentElement.scrollWidth) - w, w);
  if (overflow > 0) log.push(`[${tag}] horizontal overflow ${overflow}px`);
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(600);
  await p.screenshot({ path: `${OUT}/${tag}-02-full.png`, fullPage: true });
  // pricing tabs
  for (const v of ['justification', 'comparison']) {
    await p.click(`#pricing [data-view="${v}"]`);
    await p.locator('#pricing').screenshot({ path: `${OUT}/${tag}-03-pricing-${v}.png` });
  }
  await p.click('#pricing [data-view="plans"]');
  await p.click('#pricing button[data-model="ppc"]');
  await p.waitForTimeout(1000); // let the model cross-fade finish
  await p.evaluate(() => { document.querySelector('#pricing details').open = true; });
  const ovDetails = await p.evaluate(w => Math.max(innerWidth, document.documentElement.scrollWidth) - w, w);
  if (ovDetails > 0) log.push(`[${tag}] horizontal overflow ${ovDetails}px with More details open`);
  await p.locator('#pricing').screenshot({ path: `${OUT}/${tag}-03-pricing-plans-ppc.png` });
  await p.click('#pricing button[data-model="std"]');
  // menu + modal
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(400);
  await p.click('[data-open-menu]'); await p.waitForTimeout(900);
  await p.screenshot({ path: `${OUT}/${tag}-04-menu.png` });
  await p.keyboard.press('Escape'); await p.waitForTimeout(600);
  await p.click('.hero [data-cta]'); await p.waitForTimeout(700);
  await p.screenshot({ path: `${OUT}/${tag}-05-modal.png` });
  await ctx.close();
}
{ // reduced motion: no loader, everything visible
  const { p, ctx, tag } = await page(1440, 900, { reduced: true });
  await p.screenshot({ path: `${OUT}/${tag}-01-hero.png` });
  await ctx.close();
}
await browser.close();
fs.writeFileSync(`${OUT}/console.log`, log.join('\n') + '\n');
console.log(log.length ? log.join('\n') : 'console: clean');
