// Scroll reveals (play once): [data-reveal] fade-up blocks, [data-lines] line reveals, [data-words] word reveals.
// Hero items ([data-intro], [data-intro-lines]) are driven by html.is-ready instead (set when the loader leaves).

export function splitWords(el) {
  let i = 0;
  const walk = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 1) { walk(n); return; }
      if (n.nodeType !== 3 || !n.textContent.trim()) return;
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.append(part); return; }
        const w = document.createElement('span');
        w.className = 'w';
        w.style.setProperty('--wi', i++);
        w.textContent = part;
        frag.append(w);
      });
      n.replaceWith(frag);
    });
  };
  walk(el);
}

export function initReveal(root = document, { reducedMotion } = {}) {
  root.querySelectorAll('[data-words]').forEach(splitWords);
  const targets = root.querySelectorAll('[data-reveal], [data-lines], [data-words]');
  if (reducedMotion || !('IntersectionObserver' in window)) { targets.forEach(t => t.classList.add('is-in')); return; }
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  targets.forEach(t => io.observe(t));
  // A focused element must never stay invisible (keyboard users tabbing ahead of the scroll).
  root.addEventListener('focusin', e => e.target.closest('[data-reveal]')?.classList.add('is-in'));
}
