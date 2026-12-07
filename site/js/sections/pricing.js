// Renders the ported Pod Pricing Plans page into a root element. Logic is a line-by-line port of the original page
// script (same strings, same math); only the hash-routed tabs became ARIA tabs so they don't fight the site's anchors.
import { MARKUP, MODELS, GROUPS, CHECK, CROSS, COST_GROUPS, BUDGET, MARGIN_STD, SERVICES, SVC_GROUPS, VIEWS } from '../../data/pricing.js';

function mark(on) {
  return on
    ? '<span class="mark y">' + CHECK + '<span class="sr">Included</span></span>'
    : '<span class="mark n">' + CROSS + '<span class="sr">Not included</span></span>';
}

function money(v) { return '$' + v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function fmt(n) { return '$' + n.toLocaleString('en-US'); }

function costCell(items, top) {
  const cls = top ? ' class="top"' : '';
  if (!items) return '<td' + cls + '>' + mark(0) + '</td>';
  let sum = 0, h = '';
  items.forEach(it => {
    sum += it[1];
    h += '<div class="li' + (it[1] ? '' : ' inc') + '"><span class="n">' + it[0] + (it[2] ? '<span class="usage">usage</span>' : '') +
      '</span><span class="v">' + (it[1] ? money(it[1]) : 'Included') + '</span></div>';
  });
  if (sum) h += '<div class="cell-sum"><span>Per month</span><span>' + money(sum) + '</span></div>';
  return '<td' + cls + '>' + h + '</td>';
}

// `animate(apply)` lets the motion layer wrap a tab change; default: instant.
export function initPricing(root, { animate = apply => apply() } = {}) {
  root.innerHTML = MARKUP;
  const $ = s => root.querySelector(s);

  // feature table
  let html = '';
  GROUPS.forEach(g => {
    html += '<tr class="group"><td colspan="4">' + g[0] + '</td></tr>';
    g[1].forEach(r => {
      html += '<tr><td>' + r[0] + (r[1] ? '<span class="sub">' + r[1] + '</span>' : '') + '</td>' +
        '<td>' + mark(r[2]) + '</td><td>' + mark(r[3]) + '</td><td class="top">' + mark(r[4]) + '</td></tr>';
    });
  });
  $('#pod-rows').innerHTML = html;

  // plan codes + prices (the original's show("std"); its model switch is gone and every `plus` is null, so no extra line)
  const m = MODELS.std;
  [0, 1, 2].forEach(i => {
    $('[data-code="' + (i + 1) + '"]').textContent = m.prefix + '-T' + (i + 1);
    $('[data-price="' + (i + 1) + '"]').innerHTML = m.prices[i] + ' <small>/mo</small>';
  });

  // cost grid (Pricing justification: "Where the running cost goes")
  const totals = [0, 0, 0];
  let ch = '';
  COST_GROUPS.forEach(g => {
    ch += '<tr class="group"><td colspan="4">' + g[0] + '</td></tr>';
    g[1].forEach(r => {
      ch += '<tr><td class="svc">' + r[0] + '</td>';
      r[1].forEach((items, i) => {
        if (items) items.forEach(it => { totals[i] += it[1]; });
        ch += costCell(items, i === 2);
      });
      ch += '</tr>';
    });
  });
  ch += '<tr class="grand"><td>Total per client per month</td>' + totals.map((t, i) =>
    '<td' + (i === 2 ? ' class="top"' : '') + '><span class="big">' + money(t) + '</span><div class="muted">Budget $' + BUDGET[i] + '</div>' +
    '<div class="muted">Margin ' + MARGIN_STD[i] + '</div></td>'
  ).join('') + '</tr>';
  $('#pod-cost-rows').innerHTML = ch;
  totals.forEach((t, i) => {
    $('[data-tot="' + i + '"]').innerHTML = money(t) + '<small>to run, per month · budget $' + BUDGET[i] + '</small>';
  });

  // individual services: [name, what it does, software, price, setup, included from tier, running cost]
  $('#pod-svc-rows').innerHTML = SVC_GROUPS.map(g =>
    '<tr class="group"><td colspan="8">' + g[0] + '</td></tr>' + g[1].map(k => {
      const v = SERVICES[k];
      return '<tr><td>' + v[0] + '<span class="sub">' + v[1] + '</span><span class="sw-sub">Runs on ' + v[2] + '</span></td>' +
        '<td class="num"><span class="p">' + fmt(v[3]) + '</span><span class="u"> /mo</span></td>' +
        '<td class="num">' + fmt(v[6]) + '</td>' +
        '<td class="num fee">' + fmt(v[3] - v[6]) + '</td>' +
        '<td class="num">' + fmt(v[4]) + '</td>' +
        '<td>' + mark(v[5] <= 1) + '</td><td>' + mark(v[5] <= 2) + '</td><td class="top">' + mark(true) + '</td></tr>';
    }).join('')
  ).join('');

  // page tabs (original: hash routed; here ARIA tabs with arrow-key support)
  const tabs = [...root.querySelectorAll('[role="tab"]')];
  let current = 'plans';
  function route(v, focus) {
    current = v;
    VIEWS.forEach(n => { $('#pod-view-' + n).hidden = n !== v; });
    tabs.forEach(t => {
      const on = t.dataset.view === v;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
  }
  const go = (v, focus) => {
    if (v === current) { if (focus) route(v, true); return; }
    animate(() => route(v, focus));
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => go(t.dataset.view));
    t.addEventListener('keydown', e => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      go(tabs[(i + step + tabs.length) % tabs.length].dataset.view, true);
    });
  });
  return { route: go };
}
