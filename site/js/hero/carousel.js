// Template "HeroCard": click the card or Next to advance, Prev to go back; items swap with a short slide.
export function initCarousel(row) {
  const slot = row.querySelector('.hero-card__slot');
  const items = [...slot.children];
  const dots = row.querySelector('.hero-card__dots');
  const n = items.length;
  if (!n) return;
  dots.innerHTML = items.map(() => '<span></span>').join('');
  let i = 0;
  const paint = () => {
    items.forEach((it, k) => {
      it.classList.toggle('is-active', k === i);
      it.setAttribute('aria-hidden', k === i ? 'false' : 'true');
    });
    [...dots.children].forEach((d, k) => d.classList.toggle('is-active', k === i));
  };
  const go = step => {
    slot.style.setProperty('--dir', step > 0 ? 1 : -1);
    items[i].classList.remove('is-active');
    i = (i + step + n) % n;
    paint();
  };
  row.addEventListener('click', e => {
    const b = e.target.closest('[data-step]');
    go(b ? Number(b.dataset.step) : 1);
  });
  paint();
}
