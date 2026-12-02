// Header: mobile menu toggle, scrolled state, current-section highlight.
const SECTIONS = ['services', 'pricing', 'how', 'book'];

export function initNav(headerEl) {
  if (!headerEl) return;
  const toggle = headerEl.querySelector('.site-nav__toggle');
  const links = [...headerEl.querySelectorAll('.nav-link')];

  // Mobile menu
  const label = toggle?.querySelector('.site-nav__toggle-label');
  const behind = document.querySelectorAll('.skip-link, main#main, footer.site-footer');
  const setOpen = (open) => {
    headerEl.classList.toggle('is-open', open);
    toggle?.setAttribute('aria-expanded', String(open));
    if (label) label.textContent = open ? 'Close' : 'Menu';
    for (const el of behind) el.inert = open; // keep focus inside the full-screen panel
  };
  // Panel only exists below 768px (nav.css); close it when the viewport grows so inert never sticks.
  window.matchMedia('(max-width: 767px)').addEventListener('change', (e) => { if (!e.matches) setOpen(false); });
  toggle?.addEventListener('click', () => setOpen(!headerEl.classList.contains('is-open')));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && headerEl.classList.contains('is-open')) { setOpen(false); toggle?.focus(); }
  });
  headerEl.addEventListener('click', (e) => { if (e.target.closest('.site-nav__menu a, .site-nav__cta')) setOpen(false); });

  // Scrolled state (scrollY is not a layout read)
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; headerEl.classList.toggle('is-scrolled', window.scrollY > 10); });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Current section: whichever section crosses the middle band of the viewport
  if (!('IntersectionObserver' in window)) return;
  const visible = new Set();
  const setCurrent = () => {
    const id = SECTIONS.find((s) => visible.has(s));
    for (const a of links) {
      const on = a.getAttribute('href') === `#${id}`;
      a.classList.toggle('is-current', on);
      if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
    }
  };
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id);
    setCurrent();
  }, { rootMargin: '-45% 0px -50% 0px' });
  for (const id of SECTIONS) { const s = document.getElementById(id); if (s) io.observe(s); }
}
