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
  await p.click('#pricing [data-model="ppc"]');
  await p.evaluate(() => { document.querySelector('#pricing details').open = true; });
  await p.locator('#pricing').screenshot({ path: `${OUT}/${tag}-03-pricing-plans-ppc.png` });
  await p.click('#pricing [data-model="std"]');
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
