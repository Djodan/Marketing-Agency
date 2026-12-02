// Forge sparks (template port): additive point sprites rising around the hero, 60% molten gold-orange,
// 40% icy blue. Fast scrolling (velocity) speeds them up and adds turbulence. No per-frame allocation.
import * as THREE from 'three';

// Sparks live in a vertical cylinder around the emblem. The closest camera orbit radius is ~2.3
// (renderer.js close passes), so r <= 1.85 keeps every spark >= 0.45 units from the lens at any
// orbit angle: no spark can drift into the camera and bloom into a big soft glow.
export const SPARK_RADIUS = 1.85;
const R2 = SPARK_RADIUS * SPARK_RADIUS;

function createSparkTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 16; canvas.height = 16;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
  gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
  gradient.addColorStop(0.25, 'rgba(255, 255, 255, 0.85)');
  gradient.addColorStop(0.6, 'rgba(255, 255, 255, 0.3)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 16, 16);
  return new THREE.CanvasTexture(canvas);
}

export function createSparks(scene, { count = 450 } = {}) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  // Per-particle physics, struct-of-arrays: speedX, speedY, speedZ, swaySpeed, swayRadius, phase.
  const data = new Float32Array(count * 6);

  for (let i = 0; i < count; i++) {
    const p = i * 3, d = i * 6;
    const r = Math.sqrt(Math.random()) * SPARK_RADIUS, a = Math.random() * Math.PI * 2; // uniform over the disc
    positions[p] = Math.cos(a) * r;
    positions[p + 1] = (Math.random() - 0.5) * 5.0 - 0.5;
    positions[p + 2] = Math.sin(a) * r;

    if (Math.random() < 0.6) { // molten orange, nudged toward gold
      colors[p] = 1.0;
      colors[p + 1] = 0.48 + Math.random() * 0.17;
      colors[p + 2] = 0.08 + Math.random() * 0.1;
    } else { // icy blue (matches the rim light)
      colors[p] = 0.55 + Math.random() * 0.15;
      colors[p + 1] = 0.82 + Math.random() * 0.12;
      colors[p + 2] = 1.0;
    }

    data[d] = (Math.random() - 0.5) * 0.4;
    data[d + 1] = 0.15 + Math.random() * 0.3;
    data[d + 2] = (Math.random() - 0.5) * 0.4;
    data[d + 3] = 0.5 + Math.random() * 1.5;
    data[d + 4] = 0.05 + Math.random() * 0.15;
    data[d + 5] = Math.random() * Math.PI * 2;
  }

  const geometry = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', posAttr);
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const map = createSparkTexture();
  const material = new THREE.PointsMaterial({
    size: 0.025,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    map,
    toneMapped: false, // template renders sparks without tone mapping (ACES would dull them)
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false; // particles move; the initial bounding sphere would go stale
  scene.add(points);

  return {
    points,
    update({ dt = 0, time = 0, velocity = 0 }) {
      const speed = (1.0 + velocity * 9.0) * dt;
      const sway = (1.0 + velocity * 0.8 * 4.0) * dt;
      for (let i = 0; i < count; i++) {
        const p = i * 3, d = i * 6;
        positions[p] += data[d] * speed;
        positions[p + 1] += data[d + 1] * speed;
        positions[p + 2] += data[d + 2] * speed;
        const a = time * data[d + 3] + data[d + 5];
        const r = data[d + 4] * sway;
        positions[p] += Math.sin(a) * r;
        positions[p + 2] += Math.cos(a) * r;
        if (positions[p + 1] > 3.0 || positions[p] * positions[p] + positions[p + 2] * positions[p + 2] > R2) {
          positions[p + 1] = -2.5;
          positions[p] = (Math.random() - 0.5) * 3.0;
          positions[p + 2] = (Math.random() - 0.5) * 3.0;
        }
      }
      posAttr.needsUpdate = true;
    },
    dispose() {
      scene.remove(points);
      geometry.dispose();
      material.dispose();
      map.dispose();
    },
  };
}
