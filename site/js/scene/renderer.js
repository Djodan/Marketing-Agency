// Renderer, scene, camera, studio lighting and the scroll-choreographed camera.
import * as THREE from 'three';

const LERP_PER_FRAME = 0.025; // template camera smoothing at 60 fps
const TAN_HALF_FOV = Math.tan((50 / 2) * Math.PI / 180);
const TAU = Math.PI * 2;

// Camera choreography over story progress (slides: hero <0.20, 1 0.25-0.47, 2 0.52-0.74, 3 >0.79).
// [p, phi (orbit angle, 0 = front), radius, camera height, framing shift as a fraction of the
// visible width (+ = emblem left of centre)]. Pairs of keys per slide give a slow drift while the
// text reads; the gaps between slides are the sweeping moves.
const KEYS = [
  [0.00, 0.00, 3.9, 0.25, -0.29], // hero: emblem in the right half, clear of the headline column
  [0.14, 0.2, 3.7, 0.32, -0.28],
  // Holds stay at a 3/4 angle (phi <= ~0.85 rad off a face) so the relief always reads; the edge-on
  // moments only happen inside the moves between slides.
  [0.29, 0.62, 2.7, 1.05, -0.25], // slide 1 (text left): high three-quarter close pass, rim catches the key
  [0.44, 0.85, 2.6, 0.9, -0.26],
  [0.56, TAU / 2 + 0.5, 2.95, -0.55, 0.23], // slide 2 (text right): low pass round the back face
  [0.71, TAU / 2 + 0.75, 2.8, -0.35, 0.24],
  [0.84, TAU - 0.42, 2.35, 0.2, -0.06], // slide 3 (text left): close front pass, emblem fills the frame
  [1.00, TAU - 0.12, 2.45, 0.15, -0.08],
];
const MEDALLION_D = 2.65; // world diameter of the emblem (hero-logo SCALE x rim radius x 2)
const CTA_PHI = 0.42; // final CTA: 3/4 view, face turned toward the copy on the left
// Portrait CTA: the emblem sits on the optical axis, so 0.42 is a true 3/4 there and the field mirrors the
// grey card behind the camera (from ~0.45 up). Desktop's off-axis pan cancels most of the turn (~0.06 rad
// seen); 0.16 keeps the scroll-linked turn plus the emblem's sway below that.
const CTA_PHI_PORTRAIT = 0.16;
const CTA_Y = -0.12; // emblem centre height (hero-logo BASE_Y)
const smooth = (t) => t * t * (3 - 2 * t);
function pose(p) {
  let i = 0;
  while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = smooth(Math.min(1, Math.max(0, (p - a[0]) / (b[0] - a[0]))));
  return { phi: a[1] + (b[1] - a[1]) * t, radius: a[2] + (b[2] - a[2]) * t, y: a[3] + (b[3] - a[3]) * t, shift: a[4] + (b[4] - a[4]) * t };
}

// High-contrast studio: black room, a few bright softboxes and strips. Metal mostly reflects black,
// so it reads dark with hard specular streaks (cast bronze on a stage) instead of flat even gold.
function studioEnvironment(renderer) {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0.012, 0.009, 0.007);
  const panel = (w, h, pos, color, power) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    env.add(m);
  };
  panel(5, 3, [5, 6, 4], '#ffe8cc', 5); // warm key softbox, high front right
  panel(0.3, 8, [6, 0, -1.5], '#fff4e6', 6); // hard white strip, right (brighter blows the back face out to white on the slide 2 pass)
  panel(7, 0.3, [0, 4.5, 5], '#ffe9c8', 4); // thin overhead strip: the streak across the face
  panel(5, 2.6, [2.5, 2.2, 6.5], '#f2dcc0', 0.7); // broad soft card behind the camera: head-on faces get a neutral sheen, not orange
  panel(1.2, 5, [-4, 0.5, 5.5], '#fff1de', 3); // narrow card front left: a second highlight band on the relief
  panel(4, 2.2, [-2.5, 4.5, -5.5], '#ffe2bd', 2.2); // warm card high behind: the back face's relief catches gold, not only blue rims
  panel(0.5, 8, [-6, 1, -3], '#6f9cff', 9); // sapphire rim strip, back left
  panel(0.3, 6, [-5.5, -1, 3], '#8fb0ff', 2.5); // faint cool strip front left: sapphire glints on the rim from the front too
  panel(3, 3, [-5, -2, 4], '#d9b48a', 0.5); // dim warm bounce, low left
  panel(12, 12, [0, -7, 0], '#1c140c', 0.35); // floor glow
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(env, 0.02).texture;
  pmrem.dispose();
  env.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return tex;
}

export function createRenderer(canvas, { dpr, mobile }) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: dpr < 2, // MSAA buys little on top of a 2x pixel ratio
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#000000');
  scene.fog = new THREE.FogExp2('#000000', 0.01);
  scene.environment = studioEnvironment(renderer);

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0.25, 3.35);
  scene.add(camera); // the shader background plane is a camera child

  // Chiaroscuro rig, no shadow maps (nothing for the emblem to cast onto): strong warm key,
  // cool sapphire rim from behind (ties in the shader palette), faint warm fill from below.
  scene.add(new THREE.AmbientLight('#ffffff', 0.04));
  const key = new THREE.SpotLight('#ffeedd', 160.0, 0, Math.PI / 4, 0.8);
  key.position.set(4, 6, 3.5);
  scene.add(key);
  // Rims ride on the camera (target stays at the origin) so they always sit behind the emblem as seen
  // from the lens: world-fixed rims faced the slide 2 back pass head-on and washed the back face silver.
  // Positions = the old world rims minus the hero camera position, so the hero lighting is unchanged.
  const rim = new THREE.DirectionalLight('#7fa6ff', 4.5);
  rim.position.set(-5, 2.25, -7.9);
  camera.add(rim);
  const rim2 = new THREE.DirectionalLight('#9bb8ff', 2.5);
  rim2.position.set(5, 0.75, -8.9);
  camera.add(rim2);
  const fill = new THREE.DirectionalLight('#c9a27a', 0.5);
  fill.position.set(-2, -4, 3);
  scene.add(fill);

  const orbit = { phi: 0, radius: 0, y: 0, shift: 0 }; // smoothed in polar space so the camera never cuts a chord toward the emblem
  const look = new THREE.Vector3();
  let lastTime = 0;
  let first = true;

  function setSize(w, h) {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  // cta = { x, y, size }: put the emblem centre at NDC (x, y) with its diameter = size x viewport height
  // (the final CTA's mark slot, scroll-tracked by main.js). Unsmoothed so it moves with the page; the
  // story orbit state is left untouched and picks up where it was on the way back up.
  function frameCta({ x, y, size }, reducedMotion) {
    const r = MEDALLION_D / (2 * TAN_HALF_FOV * size);
    const phi = (camera.aspect < 1 ? CTA_PHI_PORTRAIT : CTA_PHI) - (reducedMotion ? 0 : y * 0.2); // slow scroll-linked turn as it rises in
    const halfH = r * TAN_HALF_FOV, halfW = halfH * camera.aspect;
    // pure pan (camera and target move together) so the angle and reflections match wherever it sits
    const px = -x * halfW, py = -y * halfH;
    const rx = Math.cos(phi), rz = -Math.sin(phi);
    // Portrait: the slot sits above centre, and a vertical pan dropped the camera below the emblem, so the
    // relief mirrored the dark floor; tilt instead (camera stays slightly above, like desktop).
    const camY = CTA_Y + r * 0.1 + (camera.aspect < 1 ? 0 : py);
    camera.position.set(r * Math.sin(phi) + rx * px, camY, r * Math.cos(phi) + rz * px);
    look.set(rx * px, CTA_Y + py, rz * px);
    camera.lookAt(look);
    lastTime = performance.now();
  }

  // band = { top, bottom }: free strip above the hero headline (fractions of viewport height, main.js).
  function updateCamera(progress, { reducedMotion = false, mobile: isMobile = mobile, cta = null, band = null } = {}) {
    if (cta) return frameCta(cta, reducedMotion);
    const t = pose(progress);
    let lookY = -0.15;
    if (isMobile || camera.aspect < 1) {
      // Portrait: pull back in proportion to the narrow width (the emblem still bleeds on the close
      // passes), keep it near centre and lift it into the upper part, above the bottom-pinned copy.
      // Phones are width-bound (0.7 / aspect); portrait tablets (aspect ~0.75) are height-bound, where that
      // formula gave no pull-back and the ring ran into the headline.
      const fit = Math.min(1.8, Math.max(1, 0.7 / camera.aspect, camera.aspect > 0.6 ? 1.7 : 1));
      t.radius *= fit;
      t.y *= fit; // same viewing angles as desktop, just farther (keeps the reflections/lighting identical)
      t.shift *= 0.2;
      lookY -= 2 * t.radius * TAN_HALF_FOV * 0.2;
      // Hero hold on portrait: fit the emblem into the strip between the nav and the headline (blends out
      // over the move to slide 1). As big as the strip allows, capped so the ring never exceeds the width.
      const w = band ? 1 - smooth(Math.min(1, Math.max(0, (progress - KEYS[1][0]) / (KEYS[2][0] - KEYS[1][0])))) : 0;
      if (w > 0) {
        const size = (band.bottom - band.top) * 0.86; // diameter / viewport height, leaves a gap over the title
        const yc = 1 - (band.top + band.bottom); // strip centre in NDC
        const rH = Math.max(MEDALLION_D / (2 * TAN_HALF_FOV * size), MEDALLION_D / (2 * TAN_HALF_FOV * camera.aspect * 0.94));
        const r = t.radius + (rH - t.radius) * w;
        t.y *= r / t.radius;
        t.radius = r;
        // look target that puts the emblem centre (y = CTA_Y) at NDC yc, exact for a level orbit
        const down = Math.atan((t.y - CTA_Y) / r) + Math.atan(yc * TAN_HALF_FOV);
        const heroLook = t.y - r * Math.tan(down);
        lookY = -0.15 - 2 * r * TAN_HALF_FOV * 0.2;
        lookY += (heroLook - lookY) * w;
      }
    }
    const now = performance.now();
    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.25) : 1 / 60;
    lastTime = now;
    // first frame: start at the pose, no fly-in
    const k = reducedMotion || first ? 1 : 1 - Math.pow(1 - LERP_PER_FRAME, dt * 60);
    first = false;
    for (const key of ['phi', 'radius', 'y', 'shift']) orbit[key] += (t[key] - orbit[key]) * k;
    camera.position.set(orbit.radius * Math.sin(orbit.phi), orbit.y, orbit.radius * Math.cos(orbit.phi));
    // Framing shift is screen-space: along the camera's right vector (cos phi, 0, -sin phi).
    const shift = 2 * orbit.radius * TAN_HALF_FOV * camera.aspect * orbit.shift;
    look.set(Math.cos(orbit.phi) * shift, lookY, -Math.sin(orbit.phi) * shift);
    camera.lookAt(look);
  }

  return { renderer, scene, camera, setSize, updateCamera };
}
