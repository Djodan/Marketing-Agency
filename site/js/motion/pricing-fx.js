// Pricing motion. Text is never changed here: pricing.js still writes every string; this only wraps its tab changes
// in transitions (via the `animate` hook) and adds an aria-hidden indicator.
//  - tabs: sliding underline (transform), panel cross-fade with its blocks staggered in, the panel eases from the old
//    panel's height to its own, and the new panel's check/cross marks cascade in
//  - feature rows + check/cross marks of the Plans table cascade in on first view
import { gsap, ScrollTrigger, EASE } from './engine.js';

let root = null, viewTl = null;

// apply() performs the real (synchronous) tab change. Before init / reduced motion: instant.
export function animatePricing(apply) {
  if (!root) { apply(); return; }
  viewTl?.progress(1).kill(); // a second click finishes the running swap instantly, then animates the new one
  const from = root.querySelector('.view:not([hidden])');
  const h0 = from.offsetHeight;
  viewTl = gsap.timeline()
    .to(from, { autoAlpha: 0, y: 10, duration: 0.2, ease: 'power2.out' })
    .call(() => {
      gsap.set(from, { clearProps: 'opacity,visibility,transform' });
      apply();
      const to = root.querySelector('.view:not([hidden])');
      const h1 = to.offsetHeight;
      if (Math.abs(h1 - h0) > 1) gsap.fromTo(to, { height: h0, overflow: 'hidden' },
        { height: h1, duration: 0.6, ease: EASE.inOut, clearProps: 'height,overflow', onComplete: () => ScrollTrigger.refresh() });
      gsap.fromTo(to.children, { autoAlpha: 0, y: 24 },
        { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.07, clearProps: 'opacity,visibility,transform' });
      const marks = to.querySelectorAll('tbody .mark');
      if (marks.length) gsap.fromTo(marks, { scale: 0.4, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.5,
        ease: 'back.out(2)', stagger: { amount: 0.4 }, delay: 0.2, clearProps: 'opacity,visibility,transform' });
      ScrollTrigger.refresh();
    });
}

// The sliding indicator follows aria state, so they also track keyboard (arrow-key) changes.
// It also jumps to the clicked tab at once (the aria change lands after the content fade-out).
function follow(buttons, attr, place) {
  const update = () => place(buttons.find(b => b.getAttribute(attr) === 'true'));
  buttons.forEach(b => b.addEventListener('click', () => place(b)));
  const mo = new MutationObserver(update);
  buttons.forEach(b => mo.observe(b, { attributes: true, attributeFilter: [attr] }));
  new ResizeObserver(update).observe(buttons[0].parentElement);
  update();
}

function tabBar(tablist) {
  const bar = document.createElement('span');
  bar.className = 'tabs__bar';
  bar.setAttribute('aria-hidden', 'true');
  tablist.append(bar);
  tablist.classList.add('has-bar');
  follow([...tablist.querySelectorAll('[role="tab"]')], 'aria-selected', t => {
    // y: tabs wrap to two rows on phones, so the bar moves to the selected tab's row
    const y = t.offsetTop + t.offsetHeight - tablist.clientHeight;
    bar.style.transform = `translate(${t.offsetLeft}px, ${y}px) scaleX(${t.offsetWidth / 100})`;
  });
}

export function initPricingFx(el) {
  root = el;
  tabBar(root.querySelector('.tabs'));
  // the indicator must not slide in from 0 on first paint
  requestAnimationFrame(() => root.classList.add('fx-ready'));

  const table = root.querySelector('#pod-view-plans .table-box');
  gsap.timeline({ scrollTrigger: { trigger: table, start: 'top 82%', once: true } })
    .from(table.querySelectorAll('thead .tier'), { autoAlpha: 0, y: 16, duration: 0.7, stagger: 0.08, clearProps: 'opacity,visibility,transform' })
    .from(table.querySelectorAll('#pod-rows tr'), { autoAlpha: 0, y: 14, duration: 0.6, stagger: 0.03, clearProps: 'opacity,visibility,transform' }, 0.15)
    .from(table.querySelectorAll('#pod-rows .mark'), { scale: 0.4, autoAlpha: 0, duration: 0.5, ease: 'back.out(2)', stagger: 0.012, clearProps: 'opacity,visibility,transform' }, 0.3);
}
