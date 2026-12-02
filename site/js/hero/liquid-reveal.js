// Template "LiquidReveal": the pointer paints a soft, decaying brush trail of a second image over the base image.
// Parameters are the template's (brush 143 CSS px, decay 0.016/frame, fade after 120 idle frames).
const BRUSH = 143, DECAY = 0.016, FADE_FRAMES = 120;

export function initLiquidReveal(container) {
  const afterSrc = container.dataset.after;
  const canvas = document.createElement('canvas');
  canvas.className = 'hero__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  container.append(canvas);
  const ctx = canvas.getContext('2d');
  const cover = document.createElement('canvas'), cctx = cover.getContext('2d');
  const brush = document.createElement('canvas'), bctx = brush.getContext('2d');
  const img = new Image();
  img.decoding = 'async';
  img.src = afterSrc;

  let dpr = 1, radius = BRUSH, diam = 0, rect = container.getBoundingClientRect();
  let points = [], last = null, idle = FADE_FRAMES + 1, raf = 0;

  function resize() {
    rect = container.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = cover.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = cover.height = Math.max(1, Math.round(rect.height * dpr));
    radius = BRUSH * dpr;
    diam = brush.width = brush.height = Math.ceil(radius * 2);
    if (img.complete && img.naturalWidth) {
      const s = Math.max(cover.width / img.naturalWidth, cover.height / img.naturalHeight);
      const w = img.naturalWidth * s, h = img.naturalHeight * s;
      cctx.drawImage(img, (cover.width - w) / 2, (cover.height - h) / 2, w, h);
    }
  }

  function stamp(x, y) {
    const c = diam / 2;
    bctx.clearRect(0, 0, diam, diam);
    bctx.globalCompositeOperation = 'source-over';
    const g = bctx.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.55, 'rgba(255,255,255,.82)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    bctx.fillStyle = g;
    bctx.fillRect(0, 0, diam, diam);
    bctx.globalCompositeOperation = 'source-in';
    bctx.drawImage(cover, x - c, y - c, diam, diam, 0, 0, diam, diam);
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(brush, x - c, y - c);
  }

  function tick() {
    raf = 0;
    const drawing = points.length > 0;
    if (drawing) idle = 0; else if (++idle > FADE_FRAMES) return;
    const fade = drawing ? DECAY : Math.min(DECAY + idle * 0.004, 0.5);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = `rgba(0,0,0,${fade})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (drawing) { points.forEach(p => stamp(p[0], p[1])); points = []; }
    if (idle === FADE_FRAMES) ctx.clearRect(0, 0, canvas.width, canvas.height);
    raf = requestAnimationFrame(tick);
  }

  function onMove(e) {
    if (!img.naturalWidth) return;
    // over the hero logo its own ink trail runs; pause the photo brush there (the trail fades out) so they don't fight
    if (e.target.closest?.('.logo-mark')) { last = null; return; }
    rect = container.getBoundingClientRect(); // cheap enough per pointer event, keeps up with scrolling
    const x = (e.clientX - rect.left) * dpr, y = (e.clientY - rect.top) * dpr;
    if (x < -radius || y < -radius || x > canvas.width + radius || y > canvas.height + radius) { last = null; return; }
    if (last) {
      const dx = x - last[0], dy = y - last[1], dist = Math.hypot(dx, dy);
      const n = Math.min(Math.ceil(dist / Math.max(radius * 0.3, 1)), 60);
      for (let i = 1; i <= n; i++) points.push([last[0] + dx * i / n, last[1] + dy * i / n]);
    } else points.push([x, y]);
    last = [x, y];
    if (!raf) raf = requestAnimationFrame(tick);
  }

  img.addEventListener('load', resize);
  new ResizeObserver(resize).observe(container);
  addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { points = []; last = null; } });
}
