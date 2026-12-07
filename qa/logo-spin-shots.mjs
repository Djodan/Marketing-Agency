// Screenshots of header + hero logo at 1440 and 390 (two moments, to show the gear turned) + gear angles -> qa/screens/logo-spin/
import { chromium } from 'playwright-core';
import fs from 'fs';
const OUT = 'qa/screens/logo-spin'; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.LOCALAPPDATA + '/ms-playwright/chromium-1243/chrome-win64/chrome.exe' });
const report = {};
for (const [w, h, mobile] of [[1440, 900, false], [390, 844, true]]) {
  for (const reduced of [false, true]) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    const errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => m.type() === 'error' && errors.push(m.text()));
    await page.goto('http://127.0.0.1:8765/site/', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.documentElement.classList.contains('is-ready'), null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(2500);
    const angles = () => page.$$eval('.mark__gear, .logo-mark__gear', els => els.map(e => {
      const m = new DOMMatrix(getComputedStyle(e).transform); return { cls: e.className, anim: getComputedStyle(e).animationName, deg: +(Math.atan2(m.b, m.a) * 180 / Math.PI).toFixed(1) };
    }));
    const a1 = await angles();
    const tag = `${w}${reduced ? '-reduced' : ''}`;
    if (!reduced) await page.screenshot({ path: `${OUT}/${tag}-a.png` });
    await page.waitForTimeout(2000);
    const a2 = await angles();
    await page.screenshot({ path: `${OUT}/${tag}${reduced ? '' : '-b'}.png` });
    if (!reduced) await page.locator('header .brand__mark').screenshot({ path: `${OUT}/${tag}-header-mark.png` }).catch(() => {});
    report[tag] = { a1, a2, errors };
    await page.close();
  }
}
fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, (k, v) => k === 'cls' ? v.split(' ').pop() : v));
await browser.close();
