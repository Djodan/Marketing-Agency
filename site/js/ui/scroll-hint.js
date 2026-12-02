// Horizontal-scroll affordance for wide tables (pricing on phones): wraps each box in .scroller, adds a
// "Swipe to compare" hint and toggles classes for the edge fade. Text inside the tables is untouched.
export function initScrollHints(root, selector = '.table-box, .dt-box') {
  root.querySelectorAll(selector).forEach(box => {
    const wrap = document.createElement('div');
    wrap.className = 'scroller';
    box.before(wrap);
    wrap.innerHTML = '<p class="scroller__hint" aria-hidden="true">Swipe to compare <span>→</span></p>';
    wrap.append(box);
    const update = () => {
      const max = box.scrollWidth - box.clientWidth;
      wrap.classList.toggle('is-scrollable', max > 1);
      wrap.classList.toggle('is-start', box.scrollLeft <= 1);
      wrap.classList.toggle('is-end', box.scrollLeft >= max - 1);
    };
    box.addEventListener('scroll', update, { passive: true });
    new ResizeObserver(update).observe(box); // also fires when a hidden tab / closed <details> becomes visible
    update();
  });
}
