// Motion QA: records mid-transition frame strips (server on 127.0.0.1:8765 must already run).
// node qa/motion-frames.mjs  ->  qa/motion-frames/<strip>.png (contact sheet, frame times in ms) + report.json
// Each strip also samples a style probe per frame; a strip PASSes when the probe takes intermediate values
// (not only its start and end), i.e. the change is a transition and not a jump.
import { chromium } from 'playwright-core';
import fs from 'fs';

const OUT = 'qa/motion-frames';
const URL = process.env.URL || 'http://127.0.0.1:8765/site/';
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.LOCALAPPDATA + '\\ms-playwright\\chromium-1243\\chrome-win64\\chrome.exe' });
const report = { strips: {}, errors: [] };

async function open(w, h, { wait = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800, isMobile: w < 800 });
  const p = await ctx.newPage();
  p.on('console', m => { if (m.type() === 'error') report.errors.push(`[${w}] ${m.text()}`); });
  p.on('pageerror', e => report.errors.push(`[${w}] pageerror: ${e.message}`));
  await p.goto(URL, { waitUntil: wait ? 'networkidle' : 'commit' });
  if (wait) { await p.waitForFunction(() => document.documentElement.classList.contains('is-ready')); await p.waitForTimeout(2200); }
  return p;
}

// probe(page) -> string describing the animated state of the strip's subject
async function strip(name, p, { count = 7, every = 100, clip, probe, act }) {
  const frames = [], t0 = Date.now();
  if (act) await act();
  for (let i = 0; i < count; i++) {
    const due = t0 + i * every;
    if (Date.now() < due) await p.waitForTimeout(due - Date.now());
    const t = Date.now() - t0;
    const value = probe ? await p.evaluate(probe) : '';
    const buf = await p.screenshot({ clip, type: 'jpeg', quality: 70 });
    frames.push({ t, value, src: 'data:image/jpeg;base64,' + buf.toString('base64') });
  }
  const values = frames.map(f => f.value);
  const distinct = new Set(values).size;
  const pass = !probe || distinct >= 3; // start, end and at least one state in between
  report.strips[name] = { pass, distinct, values: frames.map(f => `${f.t}ms ${f.value}`) };
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name.padEnd(24)} ${distinct} distinct probe values over ${frames.length} frames`);
  await sheet(name, frames);
}

// contact sheet: frames side by side with their timestamps
async function sheet(name, frames) {
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 400 } });
  const p = await ctx.newPage();
  await p.setContent(`<body style="margin:0;background:#222;font:12px system-ui;color:#eee"><h3 style="margin:8px">${name}</h3>
    <div style="display:grid;grid-template-columns:repeat(${Math.min(frames.length, 4)},1fr);gap:6px;padding:6px">${frames.map(f =>
      `<figure style="margin:0"><img src="${f.src}" style="width:100%;display:block"><figcaption>${f.t} ms · ${f.value}</figcaption></figure>`).join('')}</div></body>`);
  await p.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  await ctx.close();
}

const css = (sel, props) => new Function(`const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return 'missing';
  const s = getComputedStyle(el); return ${JSON.stringify(props)}.map(k => s[k]).join(' | ');`);
const jump = (p, sel, ratio = 0.85) => p.evaluate(([sel, ratio]) => {
  const el = document.querySelector(sel);
  window.scrollTo(0, el.getBoundingClientRect().top + scrollY - innerHeight * ratio);
}, [sel, ratio]);

// (e) loader -> hero hand-off (fresh page, frames from the start)
{
  const p = await open(1440, 900, { wait: false });
  await p.waitForSelector('.loader');
  await p.waitForTimeout(900);
  await strip('e-loader-to-hero', p, { count: 12, every: 150, probe: () => {
    const l = document.querySelector('.loader'), img = document.querySelector('.hero__img');
    return `loader ${l ? getComputedStyle(l).transform : 'gone'} | photo scale ${getComputedStyle(img).scale}`;
  } });
  await p.context().close();
}

const p = await open(1440, 900);

// (a) scroll reveals at 5 positions
for (const [i, sel] of ['.about__statement', '.pods__grid', '.services__list', '.how__steps', '.stats__grid'].entries()) {
  await strip(`a${i + 1}-reveal-${sel.slice(1).split('_')[0]}`, p, { count: 8, every: 100, act: () => jump(p, sel, 0.65),
    probe: css(`${sel} [data-reveal], ${sel} .w, ${sel} [data-count]`, ['opacity', 'transform']) });
}

// (b) pricing: Managed plans -> Individual services (bar slides, panel cross-fades and eases its height, marks pop in)
await jump(p, '#pricing .tabs', 0.25);
await p.waitForTimeout(1500);
const box = await p.evaluate(() => { const r = document.querySelector('#pricing .tabs').getBoundingClientRect(); return { x: 0, y: Math.max(0, r.top - 20), width: 1440, height: 620 }; });
await strip('b-tab-services', p, { count: 9, every: 80, clip: box, act: () => p.click('#pricing [role="tab"][data-view="services"]'),
  probe: () => { const v = document.querySelector('#pod-view-services'), m = v.querySelector('tbody .mark');
    return `bar ${getComputedStyle(document.querySelector('.tabs__bar')).transform} | h ${v.style.height || 'auto'} | mark ${getComputedStyle(m).opacity} ${getComputedStyle(m).transform}`; } });

// (c) further tab switches
await strip('c-tab-justification', p, { count: 8, every: 80, clip: box, act: () => p.click('#pricing [role="tab"][data-view="justification"]'),
  probe: () => `bar ${getComputedStyle(document.querySelector('.tabs__bar')).transform} | panel ${getComputedStyle(document.querySelector('#pod-view-justification > *') || document.body).opacity}` });
await strip('c-tab-plans', p, { count: 8, every: 80, clip: box, act: () => p.click('#pricing [role="tab"][data-view="plans"]'),
  probe: () => `bar ${getComputedStyle(document.querySelector('.tabs__bar')).transform}` });

// (d) menu open and close
await p.evaluate(() => window.scrollTo(0, 0));
await p.waitForTimeout(600);
const menuProbe = css('#nav-menu', ['clipPath']);
await strip('d-menu-open', p, { count: 9, every: 100, act: () => p.click('[data-open-menu]'), probe: menuProbe });
await strip('d-menu-close', p, { count: 7, every: 100, act: () => p.click('[data-close-menu]'), probe: menuProbe });

// (f) magnetic hover on the hero CTA (pointer to the right of its centre)
await p.waitForTimeout(800);
const cta = await p.locator('.hero__ctas .pill--dark').boundingBox();
await p.mouse.move(cta.x - 40, cta.y - 40);
await strip('f-magnetic-cta', p, { count: 8, every: 80, clip: { x: cta.x - 60, y: cta.y - 40, width: cta.width + 120, height: cta.height + 80 },
  act: () => p.mouse.move(cta.x + cta.width * 0.85, cta.y + cta.height * 0.8, { steps: 4 }),
  probe: () => { const el = document.querySelector('.hero__ctas .pill--dark'); return `${getComputedStyle(el).transform} | fill ${getComputedStyle(el, '::before').transform}`; } });
await p.context().close();

// (g) 390 phone: scroll reveal of the pod cards + services
{
  const m = await open(390, 844);
  await strip('g-phone-pods', m, { count: 8, every: 100, act: () => jump(m, '.pods__grid', 0.7), probe: css('.pods__grid [data-reveal]', ['opacity', 'clipPath']) });
  await strip('g-phone-services', m, { count: 8, every: 100, act: () => jump(m, '.services__list', 0.7), probe: css('.services__list [data-reveal]', ['opacity', 'transform']) });
  await m.context().close();
}

await browser.close();
fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2));
const failed = Object.entries(report.strips).filter(([, s]) => !s.pass).map(([k]) => k);
console.log(`\n${failed.length || report.errors.length ? 'FAIL' : 'PASS'}: ${Object.keys(report.strips).length} strips, ${failed.length} without intermediate states${failed.length ? ' (' + failed.join(', ') + ')' : ''}, ${report.errors.length} console errors`);
report.errors.forEach(e => console.log('  ' + e));
process.exit(failed.length || report.errors.length ? 1 : 0);
