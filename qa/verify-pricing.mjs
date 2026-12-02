// Proves the site's pricing section contains every visible text node of the original Pod Pricing Plans page.
// For each state (model Standard / Pay Per Close x tab Plans / Pricing justification / Business comparison, with
// "More details" open) it collects the visible text nodes of the original (.wrap) and of the new #pricing section,
// then checks the original's nodes are a sub-multiset of the new nodes (same text, at least as many times).
// node qa/verify-pricing.mjs   (site served at 127.0.0.1:8765; exit code 1 on FAIL)
import { chromium } from 'playwright-core';
import path from 'path';
import { pathToFileURL } from 'url';

const ORIGINAL = pathToFileURL(path.resolve('source-materials/Pod Pricing Plans.html')).href;
const SITE = process.env.URL || 'http://127.0.0.1:8765/site/';
const MODELS = { std: 'Standard', ppc: 'Pay Per Close' };
const VIEWS = ['plans', 'justification', 'comparison'];

const browser = await chromium.launch({ executablePath: process.env.LOCALAPPDATA + '\\ms-playwright\\chromium-1243\\chrome-win64\\chrome.exe' });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

// visible text nodes under a root, whitespace-normalised
const collect = (p, sel) => p.evaluate(sel => {
  const root = document.querySelector(sel), out = [];
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) {
    const t = n.textContent.replace(/\s+/g, ' ').trim();
    if (t && n.parentElement.checkVisibility()) out.push(t);
  }
  return out;
}, sel);

async function states(p, sel, setModel, setView) {
  const res = {};
  for (const m of Object.keys(MODELS)) for (const v of VIEWS) {
    await setView('plans'); await setModel(m); await setView(v); // the model switch lives in the Plans tab
    await p.evaluate(sel => document.querySelectorAll(sel + ' details').forEach(d => { d.open = true; }), sel);
    res[`${m}/${v}`] = await collect(p, sel);
  }
  return res;
}

const po = await ctx.newPage();
await po.goto(ORIGINAL);
const orig = await states(po, '.wrap',
  m => po.click(`.switch [data-model="${m}"]`),
  async v => { await po.evaluate(v => { location.hash = v; }, v); await po.waitForTimeout(50); });

const pn = await ctx.newPage();
const errors = [];
pn.on('pageerror', e => errors.push(e.message));
await pn.goto(SITE, { waitUntil: 'networkidle' });
await pn.waitForFunction(() => document.documentElement.classList.contains('is-ready'));
const site = await states(pn, '#pricing',
  m => pn.click(`#pricing .switch [data-model="${m}"]`),
  v => pn.click(`#pricing [role="tab"][data-view="${v}"]`));
await browser.close();

let fail = 0, checked = 0;
const allOrig = new Set();
for (const key of Object.keys(orig)) {
  const have = new Map();
  site[key].forEach(t => have.set(t, (have.get(t) || 0) + 1));
  const missing = [];
  for (const t of orig[key]) {
    allOrig.add(t); checked++;
    const c = have.get(t) || 0;
    if (c > 0) have.set(t, c - 1); else missing.push(t);
  }
  console.log(`${missing.length ? 'FAIL' : 'PASS'}  ${key.padEnd(22)} ${orig[key].length} original text nodes, ${missing.length} missing`);
  missing.forEach(t => console.log(`        missing: ${JSON.stringify(t)}`));
  fail += missing.length;
}
// every number/price token of the original appears in the new section's text too
const numRe = /[$~]?\d[\d,.]*(?:%|¢)?/g;
const origNums = new Set([...allOrig].flatMap(t => t.match(numRe) || []));
const siteText = Object.values(site).flat().join(' ');
const missingNums = [...origNums].filter(n => !siteText.includes(n));
console.log(`${missingNums.length ? 'FAIL' : 'PASS'}  numbers: ${origNums.size} distinct number tokens, ${missingNums.length} missing ${missingNums.join(' ')}`);
if (errors.length) console.log('FAIL  page errors: ' + errors.join(' | '));
const ok = !fail && !missingNums.length && !errors.length;
console.log(`\n${ok ? 'PASS' : 'FAIL'}: ${checked} text nodes over ${Object.keys(orig).length} states, ${allOrig.size} distinct strings, ${fail} missing.`);
process.exit(ok ? 0 : 1);
