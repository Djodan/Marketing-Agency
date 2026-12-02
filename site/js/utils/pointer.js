// Pointer position normalized to -1..1, smoothed like the template (lerp 0.05 per 60fps frame).
export const lerpFactor = (perFrame, dt) => 1 - Math.pow(1 - perFrame, dt * 60);

export function createPointer({ enabled }) {
  let tx = 0, ty = 0;
  const p = { x: 0, y: 0, update(dt) {
    if (!enabled) return;
    const k = lerpFactor(0.05, dt);
    p.x += (tx - p.x) * k;
    p.y += (ty - p.y) * k;
  } };
  if (enabled) {
    window.addEventListener('pointermove', (e) => {
      tx = (e.clientX / window.innerWidth) * 2 - 1;
      ty = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });
  }
  return p;
}
