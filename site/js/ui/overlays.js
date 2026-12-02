// Full-screen nav menu and request modal: fade in/out, scroll lock, Escape, focus trap, background inert,
// focus returned to the opener. The modal form is a stub: it never sends anything.
import { stopScroll, startScroll, scrollToId } from './scroll.js';
import { BOOKING_URL } from '../config.js';

const BACKGROUND = () => document.querySelectorAll('body > header, body > main, body > footer, .skip-link');
const FOCUSABLE = 'a[href], button:not([disabled]), input, textarea, select, [tabindex]:not([tabindex="-1"])';
const OUT_MS = 650; // longest close transition (menu curtain .6s)

function overlay(el, { onClose } = {}) {
  let opener = null, timer = 0;
  const onKey = e => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    const items = [...el.querySelectorAll(FOCUSABLE)].filter(n => n.offsetParent !== null);
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  function open(from) {
    clearTimeout(timer);
    opener = from || document.activeElement;
    el.hidden = false;
    el.getBoundingClientRect(); // commit the hidden state so the fade runs
    el.classList.add('is-open');
    BACKGROUND().forEach(n => { n.inert = true; });
    stopScroll();
    document.addEventListener('keydown', onKey);
    (el.querySelector('[data-autofocus]') || el.querySelector(FOCUSABLE))?.focus({ preventScroll: true });
  }
  function close({ restoreFocus = true } = {}) {
    if (el.hidden) return;
    el.classList.remove('is-open');
    BACKGROUND().forEach(n => { n.inert = false; });
    startScroll();
    document.removeEventListener('keydown', onKey);
    timer = setTimeout(() => { el.hidden = true; onClose?.(); }, OUT_MS);
    if (restoreFocus) opener?.focus?.({ preventScroll: true });
  }
  return { open, close, get isOpen() { return !el.hidden && el.classList.contains('is-open'); } };
}

export function initOverlays() {
  const menuEl = document.getElementById('nav-menu');
  const modalEl = document.getElementById('request-modal');
  const menuBtn = document.querySelector('[data-open-menu]');
  const form = modalEl.querySelector('form');
  const formState = modalEl.querySelector('.modal__form-state');
  const done = modalEl.querySelector('.modal__done');
  const submitLabel = form.querySelector('[type=submit] .pill__label');

  const resetForm = () => { form.reset(); formState.hidden = false; done.hidden = true; submitLabel.textContent = 'Send request'; };
  const menu = overlay(menuEl, { onClose: () => menuBtn.setAttribute('aria-expanded', 'false') });
  const modal = overlay(modalEl, { onClose: () => setTimeout(resetForm, 300) });

  menuBtn.addEventListener('click', () => { menuBtn.setAttribute('aria-expanded', 'true'); menu.open(menuBtn); });
  menuEl.querySelector('[data-close-menu]').addEventListener('click', () => menu.close());
  modalEl.querySelectorAll('[data-close-modal]').forEach(b => b.addEventListener('click', () => modal.close()));
  modalEl.addEventListener('click', e => { if (e.target === modalEl) modal.close(); });

  form.addEventListener('submit', e => {
    e.preventDefault(); // stub: no network call
    submitLabel.textContent = 'Sending…';
    setTimeout(() => { formState.hidden = true; done.hidden = false; done.querySelector('h2').focus(); }, 600);
  });

  // In-page links: smooth scroll (closing the menu first when they live in it).
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-scroll]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    if (!document.getElementById(id)) return;
    e.preventDefault();
    if (menuEl.contains(a)) { menu.close({ restoreFocus: false }); setTimeout(() => scrollToId(id), 60); }
    else scrollToId(id);
  });

  // CTAs: real booking link when the owner sets one, otherwise the stub request modal.
  document.querySelectorAll('[data-cta]').forEach(a => { if (BOOKING_URL) a.href = BOOKING_URL; });
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-cta]');
    if (!a || BOOKING_URL) return;
    e.preventDefault();
    if (menuEl.contains(a)) menu.close({ restoreFocus: false });
    modal.open(menuEl.contains(a) ? menuBtn : a);
  });

  return { menu, modal };
}
