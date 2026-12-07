// Proves the site's pricing section replicates source-materials/Pod Pricing Plans.html (round 5: no Pay Per Close).
// 1. Text: for every tab (Managed plans / Individual services / Pricing justification / Business comparison) the
//    original's visible text nodes must be a sub-multiset of the site's #pricing text nodes (same text, at least as often).
// 2. Tables: every table cell's text (th/td) of the original, per tab, must appear in the site's tables.
// 3. Links: every link (text + href) of the original must exist in the site.
// 4. Numbers: every number/price token of the original appears in the site's pricing text.
// 5. Leftover PPC: grep site/ (html/js/css/data, not vendor) for Pay-Per-Close terms; a hit passes only when the same
//    term occurs at least as often in the new source (verbatim), otherwise FAIL.
// 6. Old-only strings: text and $ tokens that exist only in the prior page (with PPC) must not appear anywhere in site/
//    (% tokens: only in html and data, CSS/JS percentages are layout values).
// node qa/verify-pricing.mjs   (site served at 127.0.0.1:8765; exit code 1 on FAIL)
import { chromium } from 'playwright-core';
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

const SRC = 'source-materials/Pod Pricing Plans.html';
const PRIOR = 'source-materials/Pod Pricing Plans - prior (with Pay Per Close).html';
const ORIGINAL = pathToFileURL(path.resolve(SRC)).href;
const SITE = process.env.URL || 'http://127.0.0.1:8765/site/';
const VIEWS = ['plans', 'services', 'justification', 'comparison'];

const browser = await chromium.launch({ executablePath: process.env.LOCALAPPDATA + '\\ms-playwright\\chromium-1243\\chrome-win64\\chrome.exe' });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

// visible text nodes, table cells and links under a root, whitespace-normalised
const collect = (p, sel) => p.evaluate(sel => {
  const root = document.querySelector(sel), norm = s => s.replace(/\s+/g, ' ').trim();
  const vis = el => el.checkVisibility();
  const text = [];
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) {
    const t = norm(n.textContent);
    if (t && vis(n.parentElement)) text.push(t);
  }
  const cells = [...root.querySelectorAll('th, td')].filter(vis).map(c => norm(c.textContent)).filter(Boolean);
  const links = [...root.querySelectorAll('a[href]:not([href^="#"])')] // in-page tab links became ARIA tab buttons.filter(vis).map(a => norm(a.textContent) + ' -> ' + a.href);
  return { text, cells, links };
}, sel);

async function states(p, sel, setView) {
  const res = {};
  for (const v of VIEWS) { await setView(v); res[v] = await collect(p, sel); }
  return res;
}

const po = await ctx.newPage();
await po.goto(ORIGINAL);
const orig = await states(po, '.wrap', async v => { await po.evaluate(v => { location.hash = v; }, v); await po.waitForTimeout(50); });

// the prior page (Standard / Pay Per Close, 3 tabs + "More details") for the old-only string check
const pp = await ctx.newPage();
await pp.goto(pathToFileURL(path.resolve(PRIOR)).href);
const prior = [];
for (const m of ['std', 'ppc']) for (const v of ['plans', 'justification', 'comparison']) {
  await pp.evaluate(() => { location.hash = 'plans'; }); await pp.waitForTimeout(30);
  await pp.click(`.switch [data-model="${m}"]`);
  await pp.evaluate(v => { location.hash = v; document.querySelectorAll('details').forEach(d => { d.open = true; }); }, v);
  await pp.waitForTimeout(30);
  prior.push(...(await collect(pp, '.wrap')).text);
}

const pn = await ctx.newPage();
const errors = [];
pn.on('pageerror', e => errors.push(e.message));
pn.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await pn.goto(SITE, { waitUntil: 'networkidle' });
await pn.waitForFunction(() => document.documentElement.classList.contains('is-ready'));
const site = await states(pn, '#pricing', v => pn.click(`#pricing [role="tab"][data-view="${v}"]`));
await browser.close();

// a is a sub-multiset of b -> list of missing items
function missingFrom(a, b) {
  const have = new Map();
  b.forEach(t => have.set(t, (have.get(t) || 0) + 1));
  return a.filter(t => { const c = have.get(t) || 0; if (c) have.set(t, c - 1); return !c; });
}

let fail = 0, checked = 0;
const allOrig = new Set();
for (const v of VIEWS) for (const kind of ['text', 'cells', 'links']) {
  const missing = missingFrom(orig[v][kind], site[v][kind]);
  if (kind === 'text') orig[v].text.forEach(t => allOrig.add(t));
  checked += orig[v][kind].length;
  console.log(`${missing.length ? 'FAIL' : 'PASS'}  ${v.padEnd(14)} ${kind.padEnd(6)} ${String(orig[v][kind].length).padStart(4)} in original, ${missing.length} missing`);
  missing.forEach(t => console.log(`        missing: ${JSON.stringify(t)}`));
  fail += missing.length;
}
const numRe = /[$~]?\d[\d,.]*(?:%|¢)?/g;
const origNums = new Set([...allOrig].flatMap(t => t.match(numRe) || []));
const siteText = VIEWS.flatMap(v => site[v].text).join(' ');
const missingNums = [...origNums].filter(n => !siteText.includes(n));
console.log(`${missingNums.length ? 'FAIL' : 'PASS'}  numbers: ${origNums.size} distinct number tokens, ${missingNums.length} missing ${missingNums.join(' ')}`);

// ---- site files (served code + data, vendor excluded)
const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const f = path.join(d, e.name);
    if (e.isDirectory()) { if (f !== path.join('site', 'js', 'vendor')) walk(f); }
    else if (/\.(html|m?js|css|json|webmanifest)$/.test(e.name)) files.push(f.split(path.sep).join('/'));
  }
})('site');
const src = fs.readFileSync(SRC, 'utf8');
const count = (s, re) => (s.match(re) || []).length;

console.log('\nLeftover PPC grep over site/ (vendor excluded):');
const TERMS = ['Pay Per Close', 'pay per', 'per close', 'PPC', 'per closed deal', '% of closed', 'break-even', 'Which model'];
let ppcFail = 0;
for (const term of TERMS) {
  const re = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  for (const f of files) {
    const body = fs.readFileSync(f, 'utf8');
    const n = count(body, re);
    if (!n) continue;
    const ok = f === 'site/data/pricing.js' && n <= count(src, re);
    if (!ok) ppcFail++;
    body.split('\n').forEach((line, i) => {
      for (const m of line.matchAll(re)) {
        const ctxt = line.slice(Math.max(0, m.index - 50), m.index + term.length + 40).replace(/\s+/g, ' ');
        console.log(`  ${ok ? 'KEEP' : 'FAIL'}  "${term}"  ${f}:${i + 1}  …${ctxt}…`);
      }
    });
    console.log(ok ? `        -> verbatim from the new source (${count(src, re)}x there, ${n}x here): free-trial cards / closed-deal definition / OuterBox source URL`
      : '        -> not in the new source: remove it');
  }
}
console.log(`${ppcFail ? 'FAIL' : 'PASS'}  leftover PPC: ${ppcFail} unjustified file/term hits`);

// old-only: prior visible text (>= 8 chars) not found anywhere in the new page's text, plus prior-only $ / % tokens
const newText = VIEWS.flatMap(v => orig[v].text).join('\n');
const oldOnly = [...new Set(prior)].filter(t => t.length >= 8 && !newText.includes(t));
const tokRe = /\$\d[\d,.]*|(?<![\d.])\d[\d,.]*%/g;
const newToks = new Set(newText.match(tokRe));
const oldToks = [...new Set(prior.join('\n').match(tokRe))].filter(t => !newToks.has(t));
const oldHits = [];
for (const f of files) {
  if (f === 'site/data/pricing.js') continue; // generated from the new source (extract-pricing.mjs asserts it)
  const body = fs.readFileSync(f, 'utf8');
  for (const t of oldOnly) if (body.includes(t)) oldHits.push(`${f}: ${JSON.stringify(t)}`);
  for (const t of oldToks) {
    if (t.endsWith('%') && !/\.html$|^site\/data\//.test(f)) continue; // CSS/JS percentages are layout values, not prices
    const re = new RegExp('(?<![\\d.$])' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (t.endsWith('%') ? '' : '(?![\\d,])'));
    if (re.test(body)) oldHits.push(`${f}: ${t}`);
  }
}
console.log(`${oldHits.length ? 'FAIL' : 'PASS'}  old-only strings: ${oldOnly.length} prior-only texts + ${oldToks.length} prior-only $/% tokens (${oldToks.join(' ')}), ${oldHits.length} found in site/`);
oldHits.forEach(h => console.log('        ' + h));

if (errors.length) console.log('FAIL  page errors: ' + errors.join(' | '));
const ok = !fail && !missingNums.length && !errors.length && !ppcFail && !oldHits.length;
console.log(`\n${ok ? 'PASS' : 'FAIL'}: ${checked} text nodes / cells / links over ${VIEWS.length} tabs, ${allOrig.size} distinct strings, ${fail} missing.`);
process.exit(ok ? 0 : 1);
