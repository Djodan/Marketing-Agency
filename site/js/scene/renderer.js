// Renderer, scene, camera and lights (template setup) plus the scroll-driven camera orbit.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const LERP_PER_FRAME = 0.025; // template camera smoothing at 60 fps
const ramp = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const TAN_HALF_FOV = Math.tan((50 / 2) * Math.PI / 180);

export function createRenderer(canvas, { dpr, mobile }) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: dpr < 2, // MSAA buys little on top of a 2x pixel ratio
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15; // template used 2.2 without an env map; the room env carries most of the light here
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#000000');
  scene.fog = new THREE.FogExp2('#000000', 0.01);

  // Studio reflections so metal reads as polished gold; background stays black.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment(renderer);
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  room.dispose?.();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0.2, 3.0);
  scene.add(camera); // the shader background plane is a camera child

  // Template chiaroscuro rig, no shadow maps (nothing for the emblem to cast onto).
  scene.add(new THREE.AmbientLight('#ffffff', 0.1));
  // Template key 18 assumed no env map; with physical falloff (~7.8 units away) it barely registered.
  const key = new THREE.SpotLight('#ffffff', 90.0, 0, Math.PI / 4, 0.9);
  key.position.set(4, 6, 3);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#e3f2ff', 10.0);
  rim.position.set(-5, 3, -4);
  scene.add(rim);
  const fill = new THREE.DirectionalLight('#fff3e6', 0.8);
  fill.position.set(-2, -4, 2);
  scene.add(fill);

  const orbit = { phi: 0, radius: 0, y: 0 }; // smoothed in polar space so the camera never cuts a chord toward the emblem
  const look = new THREE.Vector3();
  let lastTime = 0;
  let first = true;

  function setSize(w, h) {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  let shift = 0;
  function updateCamera(progress, { reducedMotion = false, mobile: isMobile = mobile } = {}) {
    shift = 0;
    const s = Math.sin(progress * Math.PI);
    const phi = progress * Math.PI * 2;
    // Template orbit pulled back 17% so the ring never exceeds ~60% of the viewport height.
    let radius = (4.2 - s * 0.6) * 1.17;
    let y = 0.35 + s * 0.8;
    const ease = (Math.cos(Math.min(1, progress / 0.28) * Math.PI) + 1) * 0.5; // 1 -> 0
    if (isMobile || camera.aspect < 1) {
      // Portrait: hero text sits at the bottom, so centre the emblem, pull back until it fits
      // the narrow width and lift it into the top of the screen.
      const fit = Math.min(1.72, Math.max(1, 1.0 / camera.aspect));
      radius *= fit;
      y += 0.3 * fit;
      look.set(0, -0.15 - (1 + 0.4 * Math.max(0, fit - 1.35)) * fit * ease, 0);
    } else {
      // Screen-space framing as a fraction of the visible width, applied along the camera's right
      // vector so it holds at every orbit angle: emblem right of the hero copy, then left of slide 2's
      // right-hand column (story 0.52-0.74), centred otherwise.
      const visibleWidth = 2 * radius * TAN_HALF_FOV * camera.aspect;
      shift = visibleWidth * (-0.2 * ease + 0.15 * (ramp(progress, 0.44, 0.54) - ramp(progress, 0.72, 0.8)));
      look.set(0, -0.15, 0);
    }
    const now = performance.now();
    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.1) : 1 / 60;
    lastTime = now;
    // first frame: start at the pose, no fly-in
    const k = reducedMotion || first ? 1 : 1 - Math.pow(1 - LERP_PER_FRAME, dt * 60);
    orbit.phi += (phi - orbit.phi) * k;
    orbit.radius += (radius - orbit.radius) * k;
    orbit.y += (y - orbit.y) * k;
    first = false;
    camera.position.set(orbit.radius * Math.sin(orbit.phi), orbit.y, orbit.radius * Math.cos(orbit.phi));
    look.x += Math.cos(orbit.phi) * shift; // camera right = (cos phi, 0, -sin phi)
    look.z -= Math.sin(orbit.phi) * shift;
    camera.lookAt(look);
  }

  return { renderer, scene, camera, setSize, updateCamera };
}
