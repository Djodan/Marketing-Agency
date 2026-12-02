// Hero logo: layered transparent PNGs (static hands + ring, CSS-spun gear) that tilt toward the pointer, plus a
// pass-over brush trail (the template liquid-reveal technique) that paints the "ink" colourway over the base.
// Layers come from qa/logo-layers.py; the gear spins via a CSS animation, the canvas reads its currentTime so the
// alt gear stays in sync. Call only on fine pointers without reduced motion (touch gets a CSS sway instead).
const MAX_TILT = 13;          // deg
const TILT_EASE = 7;          // 1/s, exponential approach (frame-rate independent)
const BRUSH = 0.2;            // brush radius as a share of the logo width
const FADE_DRAW = 0.02;       // alpha removed per frame while painting
const fadeIdle = k => 0.015 + k * 0.0022; // accelerating fade: holds briefly, ~99% gone ~1 s after the pointer stops
const IDLE_FRAMES = 75;

export function initLogoMark(root) {
  const tiltEl = root.querySelector('.logo-mark__tilt');
  const gearEl = root.querySelector('.logo-mark__gear');
  const region = root.closest('section') || document.body;
  // gear rotation centre as a share of the box (computed transform-origin is px at the current size)
  const [fx, fy] = getComputedStyle(gearEl).transformOrigin.split(' ').map((v, i) => parseFloat(v) / (i ? gearEl.offsetHeight : gearEl.offsetWidth));

  const canvas = document.createElement('canvas');
  canvas.className = 'logo-mark__alt';
  canvas.setAttribute('aria-hidden', 'true');
  tiltEl.append(canvas);
  const ctx = canvas.getContext('2d');
  const mask = document.createElement('canvas'), mctx = mask.getContext('2d');
  const load = src => Object.assign(new Image(), { src, decoding: 'async' });
  const handsAlt = load(root.dataset.altHands), gearAlt = load(root.dataset.altGear);

  let size = 0, dpr = 1, radius = 0, brush = null;
  let tx = 0, ty = 0, rx = 0, ry = 0, last = null, points = [], idle = IDLE_FRAMES + 1, raf = 0, prevT = 0;

  function resize() {
    size = root.clientWidth;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = canvas.height = mask.width = mask.height = Math.max(1, Math.round(size * dpr));
    radius = BRUSH * size * dpr;
    // pre-rendered soft round brush (white, alpha falloff), stamped many times per frame
    brush = document.createElement('canvas');
    brush.width = brush.height = Math.ceil(radius * 2);
    const b = brush.getContext('2d'), g = b.createRadialGradient(radius, radius, 0, radius, radius, radius);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.55, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    b.fillStyle = g;
    b.fillRect(0, 0, brush.width, brush.height);
  }

  function gearAngle() {
    const a = gearEl.getAnimations()[0];
    if (!a || a.currentTime == null) return 0;
    const d = a.effect.getComputedTiming().duration;
    return ((a.currentTime % d) / d) * Math.PI * 2;
  }

  function drawTrail() {
    const drawing = points.length > 0;
    if (drawing) idle = 0; else if (++idle > IDLE_FRAMES) { mctx.clearRect(0, 0, mask.width, mask.height); ctx.clearRect(0, 0, canvas.width, canvas.height); return false; }
    mctx.globalCompositeOperation = 'destination-out';
    mctx.fillStyle = `rgba(0,0,0,${drawing ? FADE_DRAW : fadeIdle(idle)})`;
    mctx.fillRect(0, 0, mask.width, mask.height);
    mctx.globalCompositeOperation = 'source-over';
    for (const [x, y] of points) mctx.drawImage(brush, x - radius, y - radius);
    points = [];
    // alt colourway (gear at the live CSS angle), cut to the trail
    const ox = fx * canvas.width, oy = fy * canvas.height;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(handsAlt, 0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(gearAngle());
    ctx.translate(-ox, -oy);
    ctx.drawImage(gearAlt, 0, 0, canvas.width, canvas.height);
    ctx.restore();
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(mask, 0, 0);
    return true;
  }

  function tick(t) {
    raf = 0;
    const dt = Math.min((t - (prevT || t)) / 1000, 0.05);
    prevT = t;
    const k = 1 - Math.exp(-TILT_EASE * dt);
    rx += (tx - rx) * k; ry += (ty - ry) * k;
    tiltEl.style.transform = `rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
    const trail = drawTrail();
    if (trail || Math.abs(tx - rx) + Math.abs(ty - ry) > 0.01) raf = requestAnimationFrame(tick);
    else prevT = 0;
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };

  function onMove(e) {
    const r = root.getBoundingClientRect(); // untilted box: the tilt is small enough to ignore for hit mapping
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2, reach = Math.max(r.width * 1.6, 320);
    const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / reach)), ny = Math.max(-1, Math.min(1, (e.clientY - cy) / reach));
    ty = nx * MAX_TILT; tx = -ny * MAX_TILT; // face turns toward the pointer
    if (brush && handsAlt.complete && gearAlt.complete) {
      const x = (e.clientX - r.left) * dpr, y = (e.clientY - r.top) * dpr;
      if (x < -radius || y < -radius || x > mask.width + radius || y > mask.height + radius) last = null;
      else {
        if (last) {
          const dx = x - last[0], dy = y - last[1], n = Math.min(Math.ceil(Math.hypot(dx, dy) / Math.max(radius * 0.25, 1)), 60);
          for (let i = 1; i <= n; i++) points.push([last[0] + dx * i / n, last[1] + dy * i / n]);
        } else points.push([x, y]);
        last = [x, y];
      }
    }
    wake();
  }
  function onLeave() { tx = ty = 0; last = null; wake(); }

  resize();
  new ResizeObserver(resize).observe(root);
  region.addEventListener('pointermove', onMove, { passive: true });
  region.addEventListener('pointerleave', onLeave);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { points = []; onLeave(); } });
}
