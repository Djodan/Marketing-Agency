// Renders the ported Pod Pricing Plans page into a root element. Logic is a line-by-line port of the original page
// script (same strings, same math); only the hash-routed tabs became ARIA tabs so they don't fight the site's anchors.
import { MARKUP, MODELS, GROUPS, CHECK, CROSS, COST_GROUPS, BUDGET, MARGIN_STD, MARGIN_PPC } from '../../data/pricing.js';

const VIEWS = ['plans', 'justification', 'comparison'];

function mark(on) {
  return on
    ? '<span class="mark y">' + CHECK + '<span class="sr">Included</span></span>'
    : '<span class="mark n">' + CROSS + '<span class="sr">Not included</span></span>';
}

function money(v) { return '$' + v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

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

// `animate(kind, apply)` lets the motion layer wrap a model/view change (kind 'model' | 'view'); default: instant.
export function initPricing(root, { animate = (kind, apply) => apply() } = {}) {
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

  // model switch
  const buttons = root.querySelectorAll('.switch button');
  function show(key) {
    const m = MODELS[key];
    [0, 1, 2].forEach(i => {
      $('[data-code="' + (i + 1) + '"]').textContent = m.prefix + '-T' + (i + 1);
      $('[data-price="' + (i + 1) + '"]').innerHTML =
        m.prices[i] + ' <small>/mo</small>' + (m.plus[i] ? '<span class="plus">+ ' + m.plus[i] + ' per closed deal</span>' : '');
    });
    $('#pod-model-note').textContent = m.note;
    buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.model === key ? 'true' : 'false'));
    root.dataset.model = key;
    try { localStorage.setItem('pod-model', key); } catch (e) { /* storage blocked: choice just isn't remembered */ }
  }
  buttons.forEach(b => b.addEventListener('click', () => {
    if (root.dataset.model !== b.dataset.model) animate('model', () => show(b.dataset.model));
  }));

  // cost grid (More details)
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
    '<div class="muted">Standard margin ' + MARGIN_STD[i] + '<br>Pay Per Close margin with no deals ' + MARGIN_PPC[i] + '</div></td>'
  ).join('') + '</tr>';
  $('#pod-cost-rows').innerHTML = ch;
  totals.forEach((t, i) => {
    $('[data-tot="' + i + '"]').innerHTML = money(t) + '<small>to run, per month · budget $' + BUDGET[i] + '</small>';
  });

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
    animate('view', () => route(v, focus));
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

  let start = 'std';
  try { const saved = localStorage.getItem('pod-model'); if (MODELS[saved]) start = saved; } catch (e) { /* default */ }
  show(start);
  return { show, route };
}
