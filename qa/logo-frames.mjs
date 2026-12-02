// Hero logo frame strips: gear rotation (6 frames / 1 s), tilt (pointer at 4 corners), colour pass (pointer path,
// 6 frames), plus an at-rest check that the layered logo renders identically to the original PNG.
// node qa/logo-frames.mjs [outDir]   (server on 127.0.0.1:8765 must already run) -> qa/logo-frames/*.png
import { chromium } from 'playwright-core';
import fs from 'fs';

const OUT = process.argv[2] || 'qa/logo-frames';
const URL = process.env.URL || 'http://127.0.0.1:8765/site/';
fs.mkdirSync(OUT, { recursive: true });
const errors = [];
const browser = await chromium.launch({ executablePath: process.env.LOCALAPPDATA + '\\ms-playwright\\chromium-1243\\chrome-win64\\chrome.exe' });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
p.on('pageerror', e => errors.push(e.message));
await p.goto(URL, { waitUntil: 'networkidle' });
await p.waitForFunction(() => document.documentElement.classList.contains('is-ready'));
await p.waitForTimeout(1500);

const box = await p.locator('.logo-mark').boundingBox();
const pad = 24, clip = { x: box.x - pad, y: box.y - pad, width: box.width + pad * 2, height: box.height + pad * 2 };
const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
const shot = () => p.screenshot({ clip });

async function strip(name, frames, labels) {
  const page = await ctx.newPage();
  const imgs = frames.map((b, i) => `<figure><img src="data:image/png;base64,${b.toString('base64')}"><figcaption>${labels[i]}</figcaption></figure>`).join('');
  await page.setContent(`<body style="margin:0;display:flex;gap:8px;padding:8px;background:#222;font:12px sans-serif;color:#ddd;width:max-content">${imgs}</body>
    <style>figure{margin:0}img{display:block;width:${clip.width}px}</style>`);
  await page.waitForTimeout(100);
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  await page.close();
}

// 1) gear rotation: pointer parked outside the hero so nothing else moves
await p.mouse.move(cx, 2000); await p.mouse.move(5, 899);
await p.evaluate(() => window.scrollTo(0, 0));
await p.waitForTimeout(1200);
const rot = [];
for (let i = 0; i < 6; i++) { rot.push(await shot()); await p.waitForTimeout(200 - 30); }
await strip('1-gear-rotation', rot, rot.map((_, i) => `t≈${i * 200} ms`));

// 2) tilt: pointer at the 4 corners around the logo, settle, capture
const tilt = [], R = Math.max(box.width * 1.6, 320);
const corners = [[-1, -1, 'top-left'], [1, -1, 'top-right'], [1, 1, 'bottom-right'], [-1, 1, 'bottom-left']];
for (const [sx, sy] of corners) {
  await p.mouse.move(cx + sx * R, cy + sy * R, { steps: 12 });
  await p.waitForTimeout(1600);
  tilt.push(await shot());
}
await strip('2-tilt-corners', tilt, corners.map(c => c[2]));

// 3) colour pass: sweep across the logo, capture during and after the sweep (fade back ~1 s)
await p.mouse.move(box.x - 40, cy - box.height * 0.3);
await p.waitForTimeout(1500);
const pass = [], labels = [];
const path = [[0.05, 0.25], [0.35, 0.45], [0.6, 0.3], [0.9, 0.55]];
for (let i = 0; i < path.length; i++) {
  await p.mouse.move(box.x + path[i][0] * box.width, box.y + path[i][1] * box.height, { steps: 10 });
  if (i >= 1) { pass.push(await shot()); labels.push(`sweep ${i}`); }
}
for (const ms of [400, 500, 600]) { await p.waitForTimeout(ms); pass.push(await shot()); labels.push(`+${ms} ms idle`); }
await strip('3-colour-pass', pass, labels);

// 4) at rest: layered logo (gear at 0°, no tilt/trail) vs the original PNG in the same box
await p.mouse.move(5, 899); await p.waitForTimeout(2000);
await p.addStyleTag({ content: '.logo-mark__gear{animation:none!important}.logo-mark__tilt{transform:none!important}.hero__canvas{display:none}' });
await p.waitForTimeout(300);
const layered = await shot();
await p.evaluate(() => {
  const t = document.querySelector('.logo-mark__tilt');
  t.innerHTML = '<img class="logo-mark__layer" src="assets/logos/Transparent%20No%20Words.png" alt="">';
  return t.querySelector('img').decode();
});
await p.waitForTimeout(300);
const original = await shot();
const diff = await p.evaluate(async ([a, b]) => {
  const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; });
  const [ia, ib] = await Promise.all([load(a), load(b)]);
  const px = img => { const c = new OffscreenCanvas(img.width, img.height), x = c.getContext('2d'); x.drawImage(img, 0, 0); return x.getImageData(0, 0, img.width, img.height).data; };
  const da = px(ia), db = px(ib);
  let n = 0, max = 0;
  for (let i = 0; i < da.length; i += 4) {
    const d = Math.max(Math.abs(da[i] - db[i]), Math.abs(da[i + 1] - db[i + 1]), Math.abs(da[i + 2] - db[i + 2]));
    if (d > 0) n++; if (d > max) max = d;
  }
  return { pixels: da.length / 4, differing: n, maxChannelDelta: max };
}, [layered.toString('base64'), original.toString('base64')]);
await strip('4-rest-vs-original', [layered, original], ['layered, at rest', 'original PNG']);

const report = { rest: diff, consoleErrors: errors };
fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 1));
console.log(JSON.stringify(report));
await browser.close();
