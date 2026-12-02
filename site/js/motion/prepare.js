// Runs before initReveal: tags extra reveal targets and builds the pill-band marquee. Markup-only changes
// (attributes, aria-hidden clones); the hidden start states live in motion.css under html.js.

const stagger = (els, step = 90, base = 0) => els.forEach((el, i) => {
  el.setAttribute('data-reveal', '');
  el.style.setProperty('--d', `${base + i * step}ms`);
});

export function prepareMotion(doc, { reducedMotion }) {
  // pricing intro (header + tabs) and footer columns fade up in sequence; text and order untouched
  stagger([...doc.querySelectorAll('#pricing .pod > header > *, #pricing .pod > .tabs')]);
  stagger([...doc.querySelectorAll('.footer__cols > div, .footer__legal')], 80);
  // images open with a clip-path wipe + inner zoom-out
  doc.querySelectorAll('.pods__grid > li, .video[data-reveal]').forEach(el => el.classList.add('clip-reveal'));

  // pill band -> continuous marquee (3 identical copies, CSS translates by one copy). Reduced motion: static row.
  const band = doc.querySelector('.band');
  const list = band?.querySelector('.band__list');
  if (!list || reducedMotion) return;
  const track = document.createElement('div');
  track.className = 'band__track';
  list.before(track);
  track.append(list);
  for (let k = 0; k < 2; k++) {
    const copy = list.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    track.append(copy);
  }
  band.classList.add('band--marquee');
}
