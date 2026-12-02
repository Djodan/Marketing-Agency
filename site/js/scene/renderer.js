// Renderer, scene, camera and lights (template setup) plus the scroll-driven camera orbit.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const LERP_PER_FRAME = 0.025; // template camera smoothing at 60 fps

export function createRenderer(canvas, { dpr, mobile }) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: dpr < 2, // MSAA buys little on top of a 2x pixel ratio
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0; // template used 2.2 without an env map; the room env carries most of the light here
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
  const key = new THREE.SpotLight('#ffffff', 18.0, 0, Math.PI / 4, 0.9);
  key.position.set(4, 6, 3);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#e3f2ff', 10.0);
  rim.position.set(-5, 3, -4);
  scene.add(rim);
  const fill = new THREE.DirectionalLight('#fff3e6', 0.8);
  fill.position.set(-2, -4, 2);
  scene.add(fill);

  const target = new THREE.Vector3();
  const look = new THREE.Vector3();
  let lastTime = 0;

  function setSize(w, h) {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function updateCamera(progress, { reducedMotion = false, mobile: isMobile = mobile } = {}) {
    const s = Math.sin(progress * Math.PI);
    const phi = progress * Math.PI * 2;
    let radius = 4.2 - s * 0.6;
    let y = 0.35 + s * 0.8;
    const ease = (Math.cos(Math.min(1, progress / 0.28) * Math.PI) + 1) * 0.5; // 1 -> 0
    if (isMobile || camera.aspect < 1) {
      // Portrait: hero text sits at the bottom, so centre the emblem, pull back until it fits
      // the narrow width and lift it into the upper half.
      const fit = Math.min(1.9, Math.max(1, 1.05 / camera.aspect));
      radius *= fit;
      y += 0.3 * fit;
      look.set(0, -0.15 - 0.72 * fit * ease, 0);
    } else {
      look.set(-0.9 * ease, -0.15, 0);
    }
    target.set(radius * Math.sin(phi), y, radius * Math.cos(phi));

    const now = performance.now();
    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.1) : 1 / 60;
    lastTime = now;
    if (reducedMotion) camera.position.copy(target);
    else camera.position.lerp(target, 1 - Math.pow(1 - LERP_PER_FRAME, dt * 60));
    camera.lookAt(look);
  }

  return { renderer, scene, camera, setSize, updateCamera };
}
