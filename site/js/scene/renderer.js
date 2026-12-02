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
  [0.00, 0.00, 3.35, 0.25, -0.21], // hero: wide-ish, emblem right of the headline, bleeding off the bottom
  [0.14, 0.16, 3.2, 0.32, -0.22],
  [0.29, 0.95, 2.6, 1.15, -0.25], // slide 1 (text left): high three-quarter close pass, edge and rim catch the key
  [0.44, 1.3, 2.5, 0.95, -0.26],
  [0.56, TAU / 2 + 0.55, 2.95, -0.55, 0.23], // slide 2 (text right): low pass round the back face
  [0.71, TAU / 2 + 0.9, 2.8, -0.35, 0.24],
  [0.84, TAU - 0.42, 2.35, 0.2, -0.06], // slide 3 (text left): close front pass, emblem fills the frame
  [1.00, TAU - 0.12, 2.45, 0.15, -0.08],
];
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
  panel(5, 3, [5, 6, 4], '#ffd29a', 5); // warm key softbox, high front right
  panel(0.35, 8, [6, 0, -1.5], '#fff4e6', 10); // hard white strip, right
  panel(7, 0.3, [0, 4.5, 5], '#ffe9c8', 4); // thin overhead strip: the streak across the face
  panel(5, 2.6, [2.5, 2.2, 6.5], '#ffc477', 1.4); // broad warm card behind the camera: faces seen head-on glow gold
  panel(1.2, 5, [-4, 0.5, 5.5], '#ffe2b8', 3); // narrow card front left: a second highlight band on the relief
  panel(0.5, 8, [-6, 1, -3], '#6f9cff', 9); // sapphire rim strip, back left
  panel(3, 3, [-5, -2, 4], '#ffb36b', 0.6); // dim warm bounce, low left
  panel(12, 12, [0, -7, 0], '#2a1608', 0.35); // floor glow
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
  const key = new THREE.SpotLight('#ffd9a6', 160.0, 0, Math.PI / 4, 0.8);
  key.position.set(4, 6, 3.5);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#7fa6ff', 9.0);
  rim.position.set(-5, 2.5, -4);
  scene.add(rim);
  const rim2 = new THREE.DirectionalLight('#9bb8ff', 4.0); // opposite rim so the back passes get an edge too
  rim2.position.set(5, 1, -5);
  scene.add(rim2);
  const fill = new THREE.DirectionalLight('#ffb06b', 0.6);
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

  function updateCamera(progress, { reducedMotion = false, mobile: isMobile = mobile } = {}) {
    const t = pose(progress);
    let lookY = -0.15;
    if (isMobile || camera.aspect < 1) {
      // Portrait: pull back in proportion to the narrow width (the emblem still bleeds on the close
      // passes), keep it near centre and lift it into the upper part, above the bottom-pinned copy.
      const fit = Math.min(1.8, Math.max(1, 0.7 / camera.aspect));
      t.radius *= fit;
      t.shift *= 0.2;
      lookY -= 2 * t.radius * TAN_HALF_FOV * 0.17;
    }
    const now = performance.now();
    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.1) : 1 / 60;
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
