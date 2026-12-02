// Pricing motion. Text is never changed here: pricing.js still writes every string; this only wraps its model /
// view changes in transitions (via the `animate` hook) and adds aria-hidden indicators.
//  - model switch: sliding pill (clip-path), old figures fade up/out, new ones rise in, the table eases its height
//  - tabs: sliding underline (transform), panel cross-fade with its blocks staggered in
//  - "More details": body blocks stagger in on open; feature rows + check/cross marks cascade in on first view
import { gsap, ScrollTrigger, EASE } from './engine.js';

let root = null, modelTl = null, viewTl = null;

// kind 'model' | 'view'; apply() performs the real (synchronous) change. Before init / reduced motion: instant.
export function animatePricing(kind, apply) {
  if (!root) { apply(); return; }
  (kind === 'model' ? swapModel : swapView)(apply);
}

function swapModel(apply) {
  modelTl?.progress(1).kill(); // a second click finishes the first swap instantly, then animates the new one
  const box = root.querySelector('#pod-view-plans .table-box');
  const figures = root.querySelectorAll('[data-code], [data-price], #pod-model-note');
  const h0 = box.offsetHeight;
  modelTl = gsap.timeline()
    .to(figures, { autoAlpha: 0, y: -8, duration: 0.15, ease: 'power2.out' })
    .call(() => {
      apply();
      const h1 = box.offsetHeight;
      if (Math.abs(h1 - h0) > 1) gsap.fromTo(box, { height: h0, overflowY: 'hidden' },
        { height: h1, duration: 0.5, ease: EASE.inOut, clearProps: 'height,overflowY' });
    })
    .fromTo(figures, { autoAlpha: 0, y: 12 },
      { autoAlpha: 1, y: 0, duration: 0.6, ease: EASE.out, stagger: 0.04, clearProps: 'opacity,visibility,transform' });
}

function swapView(apply) {
  viewTl?.progress(1).kill();
  const from = root.querySelector('.view:not([hidden])');
  viewTl = gsap.timeline()
    .to(from, { autoAlpha: 0, y: 10, duration: 0.2, ease: 'power2.out' })
    .call(() => {
      gsap.set(from, { clearProps: 'opacity,visibility,transform' });
      apply();
      const to = root.querySelector('.view:not([hidden])');
      gsap.fromTo(to.children, { autoAlpha: 0, y: 24 },
        { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.07, clearProps: 'opacity,visibility,transform' });
      ScrollTrigger.refresh();
    });
}

// Sliding indicators follow aria state, so they also track keyboard (arrow-key) changes.
// They also jump to the clicked button at once (the aria change lands after the content fade-out).
function follow(buttons, attr, place) {
  const update = () => place(buttons.find(b => b.getAttribute(attr) === 'true'));
  buttons.forEach(b => b.addEventListener('click', () => place(b)));
  const mo = new MutationObserver(update);
  buttons.forEach(b => mo.observe(b, { attributes: true, attributeFilter: [attr] }));
  new ResizeObserver(update).observe(buttons[0].parentElement);
  update();
}

function switchPill(group) {
  const pill = document.createElement('span');
  pill.className = 'switch__pill';
  pill.setAttribute('aria-hidden', 'true');
  group.prepend(pill);
  group.classList.add('has-pill');
  follow([...group.querySelectorAll('button')], 'aria-pressed', b => {
    const right = group.clientWidth - b.offsetLeft - b.offsetWidth, bottom = group.clientHeight - b.offsetTop - b.offsetHeight;
    pill.style.clipPath = `inset(${b.offsetTop}px ${right}px ${bottom}px ${b.offsetLeft}px round 9999px)`;
  });
}

function tabBar(tablist) {
  const bar = document.createElement('span');
  bar.className = 'tabs__bar';
  bar.setAttribute('aria-hidden', 'true');
  tablist.append(bar);
  tablist.classList.add('has-bar');
  follow([...tablist.querySelectorAll('[role="tab"]')], 'aria-selected', t => {
    bar.style.transform = `translateX(${t.offsetLeft}px) scaleX(${t.offsetWidth / 100})`;
  });
}

export function initPricingFx(el) {
  root = el;
  switchPill(root.querySelector('.switch'));
  tabBar(root.querySelector('.tabs'));
  // indicators must not slide in from 0 on first paint
  requestAnimationFrame(() => root.classList.add('fx-ready'));

  const more = root.querySelector('details.more');
  more?.addEventListener('toggle', () => {
    if (more.open) gsap.fromTo(more.querySelector('.more-body').children, { autoAlpha: 0, y: 18 },
      { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.08, clearProps: 'opacity,visibility,transform' });
    ScrollTrigger.refresh();
  });

  const table = root.querySelector('#pod-view-plans .table-box');
  gsap.timeline({ scrollTrigger: { trigger: table, start: 'top 82%', once: true } })
    .from(table.querySelectorAll('thead .tier'), { autoAlpha: 0, y: 16, duration: 0.7, stagger: 0.08, clearProps: 'opacity,visibility,transform' })
    .from(table.querySelectorAll('#pod-rows tr'), { autoAlpha: 0, y: 14, duration: 0.6, stagger: 0.03, clearProps: 'opacity,visibility,transform' }, 0.15)
    .from(table.querySelectorAll('#pod-rows .mark'), { scale: 0.4, autoAlpha: 0, duration: 0.5, ease: 'back.out(2)', stagger: 0.012, clearProps: 'opacity,visibility,transform' }, 0.3);
}
