// One-time environment probe. dpr is capped here so every consumer gets the same budget.
function canWebGL() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext(); // free the throwaway context
    return true;
  } catch {
    return false;
  }
}

export function detectEnv() {
  const mq = (q) => window.matchMedia(q).matches;
  const reducedMotion = mq('(prefers-reduced-motion: reduce)');
  const touch = mq('(hover: none), (pointer: coarse)');
  const mobile = window.innerWidth < 768 || (touch && Math.min(screen.width, screen.height) < 820);
  const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
  return { reducedMotion, touch, mobile, webgl: canWebGL(), dpr };
}
