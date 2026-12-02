// Double-ring cursor (template): the inner dot snaps to the pointer, the outer ring trails it.
// Moves with transform only; the rAF loop runs only while the ring is still catching up.
const HOVER = 'a, button, [role=button], label';

export function initCursor() {
  const root = document.documentElement;
  const inner = document.querySelector('.cursor-inner');
  const outer = document.querySelector('.cursor-outer');
  const ok = inner && outer && matchMedia('(pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!ok) return { destroy() {} };

  root.classList.add('has-cursor');
  let x = 0, y = 0, ox = 0, oy = 0, seen = false, raf = 0, last = 0;

  const place = (el, px, py) => { el.style.transform = `translate3d(${px}px, ${py}px, 0)`; };

  function tick(now) {
    // Template lerp 0.2 per 60fps frame, made frame-rate independent.
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    const k = 1 - Math.pow(0.8, dt * 60);
    ox += (x - ox) * k;
    oy += (y - oy) * k;
    if (Math.abs(x - ox) < 0.1 && Math.abs(y - oy) < 0.1) { ox = x; oy = y; raf = 0; }
    else raf = requestAnimationFrame(tick);
    place(outer, ox, oy);
  }
  const wake = () => { if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const setVisible = (v) => { inner.classList.toggle('is-visible', v); outer.classList.toggle('is-visible', v); };

  function onMove(e) {
    x = e.clientX; y = e.clientY;
    place(inner, x, y);
    if (!seen) { seen = true; ox = x; oy = y; place(outer, x, y); }
    setVisible(true);
    wake();
  }
  function onOver(e) { outer.classList.toggle('is-hover', !!e.target.closest?.(HOVER)); }
  const onLeave = () => setVisible(false);
  const onVisibility = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else wake(); };

  window.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerover', onOver, { passive: true });
  root.addEventListener('mouseleave', onLeave);
  document.addEventListener('visibilitychange', onVisibility);

  return {
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerover', onOver);
      root.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      root.classList.remove('has-cursor');
      setVisible(false);
    },
  };
}
