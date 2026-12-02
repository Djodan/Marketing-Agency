// The Mavia emblem as real geometry: torus ring, hand-authored gear with a checkmark hole,
// and hands + motion lines traced at runtime from the transparent logo PNG.
// Logo units: ring radius = 1, +y up, emblem facing +z.
import * as THREE from 'three';

const SCALE = 1.15; // ring diameter ~2.35 world units
const BASE_Y = -0.12;

export async function createHeroLogo(scene, { textureUrl, renderer, mobile = false } = {}) {
  // Gold comes from vertex colours (see tint) so material colour stays white.
  const satin = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.34, envMapIntensity: 0.75 });
  const polished = new THREE.MeshPhysicalMaterial({
    vertexColors: true, metalness: 1, roughness: 0.2, clearcoat: 0.5, clearcoatRoughness: 0.12, envMapIntensity: 0.9,
  });

  let trace = null;
  try {
    trace = await traceLogo(textureUrl);
  } catch {
    trace = null; // shortcut: trace failure falls back to ring + gear only
  }

  const object = new THREE.Group(); // pivot: tilt/float happen here
  const emblem = new THREE.Group();
  object.add(emblem);

  // Ring: a round tube reads as a solid gold band from every orbit angle.
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1, trace ? Math.max(trace.ringTube, 0.024) : 0.026, mobile ? 12 : 16, mobile ? 120 : 180),
    satin,
  );
  emblem.add(ring);

  // Gear: authored, placed and sized from the trace when available.
  const gear = trace?.gear ?? { x: 0, y: 0.235, r: 0.345 };
  const gearMesh = new THREE.Mesh(extrude([gearShape(gear.r)], 0.15, 0.022), polished);
  gearMesh.position.set(gear.x, gear.y, 0.02);
  emblem.add(gearMesh);

  if (trace?.shapes.length) emblem.add(new THREE.Mesh(extrude(trace.shapes, 0.1, 0.007), satin));

  for (const m of emblem.children) tint(m.geometry, m.position.x);
  emblem.scale.setScalar(SCALE);
  object.position.y = BASE_Y;
  scene.add(object);

  // A flat badge seen from behind shows its relief mirrored. When the camera crosses to the back
  // half-space, mirror the emblem in x so the mark always reads correctly. The swap happens while
  // the badge is edge-on to the camera, where an x-mirror projects to (almost) the same silhouette.
  // Negative scale is safe: three.js flips the face winding for negative-determinant matrices.
  const camLocal = new THREE.Vector3();
  let back = false;
  function faceCamera(camera) {
    if (!camera) return;
    object.updateMatrixWorld();
    const z = object.worldToLocal(camLocal.copy(camera.position)).z;
    if ((z < 0) !== back) { back = z < 0; emblem.scale.x = back ? -SCALE : SCALE; }
  }

  let restSet = false;
  function update({ time, pointerX = 0, pointerY = 0, reducedMotion = false, camera }) {
    faceCamera(camera);
    if (reducedMotion) {
      if (!restSet) { object.rotation.set(0, 0, 0); object.position.y = BASE_Y; restSet = true; }
      return;
    }
    restSet = false;
    object.rotation.y = pointerX * 0.25 + Math.sin(time * 0.35) * 0.12;
    object.rotation.x = pointerY * 0.15 + Math.sin(time * 0.27) * 0.035;
    object.position.y = BASE_Y + Math.sin(time * 0.8) * 0.035;
  }

  return { object, update };
}

// Logo-style horizontal gradient: deep bronze at the sides, pale gold toward the centre line.
const BRONZE = new THREE.Color('#7f4c1a'), PALE = new THREE.Color('#f4cd72'), tmp = new THREE.Color();
function tint(geo, offsetX) {
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.abs(pos.getX(i) + offsetX)) ** 1.15;
    tmp.copy(PALE).lerp(BRONZE, t).toArray(col, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

function extrude(shapes, depth, bevel) {
  const geo = new THREE.ExtrudeGeometry(shapes, {
    depth,
    curveSegments: 12,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel, // keep the side wall on the traced outline so thin strokes don't merge
    bevelSegments: 3,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

// 8-tooth gear (tooth at 12 o'clock) with the checkmark cut through it. r = tooth tip radius.
function gearShape(r) {
  const TEETH = 8, rootR = r * 0.79, tipHalf = 0.15, baseHalf = 0.215, ARC = 4;
  const pts = [];
  for (let i = 0; i < TEETH; i++) {
    const a = Math.PI / 2 + (i * Math.PI * 2) / TEETH;
    const next = a + (Math.PI * 2) / TEETH;
    pts.push(polar(rootR, a - baseHalf), polar(r, a - tipHalf), polar(r, a + tipHalf), polar(rootR, a + baseHalf));
    for (let k = 1; k < ARC; k++) {
      const t = a + baseHalf + ((next - baseHalf - (a + baseHalf)) * k) / ARC;
      pts.push(polar(rootR, t));
    }
  }
  const shape = new THREE.Shape(pts);
  shape.holes.push(new THREE.Path(thickPolyline([[-0.36, 0.0], [-0.13, -0.22], [0.27, 0.2]].map(([x, y]) => [x * r, y * r]), 0.085 * r)));
  return shape;
}

function polar(r, a) { return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); }

// Outline of a 3-point polyline stroke with mitered elbow and square ends.
function thickPolyline([a, b, c], w) {
  const n = (p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); return [-dy / l, dx / l]; };
  const n1 = n(a, b), n2 = n(b, c);
  const m = [n1[0] + n2[0], n1[1] + n2[1]];
  const k = w / (m[0] * n1[0] + m[1] * n1[1]); // miter length
  const P = (p, d, s) => new THREE.Vector2(p[0] + d[0] * s, p[1] + d[1] * s);
  return [P(a, n1, w), P(b, m, k), P(c, n2, w), P(c, n2, -w), P(b, m, -k), P(a, n1, -w)];
}

// --- PNG tracing -------------------------------------------------------------------------------
// Alpha-threshold the logo, walk pixel-edge contours, drop the ring and gear (rebuilt cleanly
// above) and return the remaining parts (hands, motion lines) as THREE.Shapes in logo units.
async function traceLogo(url) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const N = Math.min(512, img.naturalWidth, img.naturalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = N;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, N, N);
  const data = ctx.getImageData(0, 0, N, N).data;
  canvas.width = canvas.height = 0; // release the backing store

  const on = (x, y) => x >= 0 && y >= 0 && x < N && y < N && data[(y * N + x) * 4 + 3] > 127;
  const loops = edgeLoops(N, on);

  const outers = [], holes = [];
  for (const pts of loops) {
    const area = signedArea(pts);
    const item = { pts, area: Math.abs(area), box: bbox(pts), holes: [] };
    (area > 0 ? outers : holes).push(item);
  }
  for (const h of holes) {
    let best = null;
    for (const o of outers) if (o.area > h.area && inside(h.pts[0], o.pts) && (!best || o.area < best.area)) best = o;
    best?.holes.push(h);
  }
  outers.sort((p, q) => boxSize(q.box) - boxSize(p.box));
  const ringItem = outers[0];
  if (!ringItem || boxSize(ringItem.box) < N * 0.7 || !ringItem.holes.length) throw new Error('ring not found');

  const rb = ringItem.box, ib = ringItem.holes.sort((p, q) => q.area - p.area)[0].box;
  const cx = (rb[0] + rb[2]) / 2, cy = (rb[1] + rb[3]) / 2;
  const ro = boxSize(rb) / 2, ri = boxSize(ib) / 2, R = (ro + ri) / 2;
  const toLogo = ([x, y]) => new THREE.Vector2((x - cx) / R, -(y - cy) / R);

  // Gear = the part whose box contains the point just above centre (where the gear sits).
  const gx = cx, gy = cy - R * 0.2;
  const gearItem = outers.find((o) => o !== ringItem && o.box[0] < gx && o.box[2] > gx && o.box[1] < gy && o.box[3] > gy);
  let gear = null;
  if (gearItem) {
    const b = gearItem.box;
    const c = toLogo([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]);
    gear = { x: c.x, y: c.y, r: boxSize(b) / 2 / R };
  }

  const minArea = (N / 500) ** 2 * 25;
  const shapes = [];
  for (const o of outers) {
    if (o === ringItem || o === gearItem || o.area < minArea) continue;
    const shape = new THREE.Shape(smooth(o.pts).map(toLogo));
    for (const h of o.holes) if (h.area >= minArea * 0.3) shape.holes.push(new THREE.Path(smooth(h.pts).map(toLogo)));
    shapes.push(shape);
  }
  if (!shapes.length) throw new Error('no hands traced');
  return { shapes, gear, ringTube: (ro - ri) / 2 / R };
}

// Closed contours along pixel edges, filled pixels on the right (screen coords): outers have
// positive shoelace area, holes negative. Saddles turn right (4-connectivity).
function edgeLoops(N, on) {
  const W = N + 1;
  const out = new Map(); // vertex -> [targets]
  const add = (x0, y0, x1, y1) => {
    const k = y0 * W + x0;
    const list = out.get(k);
    if (list) list.push(y1 * W + x1); else out.set(k, [y1 * W + x1]);
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (!on(x, y)) continue;
    if (!on(x, y - 1)) add(x, y, x + 1, y);
    if (!on(x + 1, y)) add(x + 1, y, x + 1, y + 1);
    if (!on(x, y + 1)) add(x + 1, y + 1, x, y + 1);
    if (!on(x - 1, y)) add(x, y + 1, x, y);
  }
  const loops = [];
  for (const [start, list] of out) {
    while (list.length) {
      const pts = [];
      let prev = start, cur = list.pop();
      pts.push([start % W, (start / W) | 0]);
      while (cur !== start) {
        pts.push([cur % W, (cur / W) | 0]);
        const opts = out.get(cur);
        let pick = 0;
        if (opts.length > 1) {
          const dx = cur % W - prev % W, dy = ((cur / W) | 0) - ((prev / W) | 0);
          const rx = -dy, ry = dx; // right turn in screen coords
          const i = opts.findIndex((t) => t % W - cur % W === rx && ((t / W) | 0) - ((cur / W) | 0) === ry);
          if (i >= 0) pick = i;
        }
        prev = cur;
        cur = opts.splice(pick, 1)[0];
      }
      loops.push(pts);
    }
  }
  return loops;
}

// Staircase -> edge midpoints -> Douglas-Peucker -> one Chaikin pass.
function smooth(pts) {
  const n = pts.length;
  const mid = pts.map((p, i) => { const q = pts[(i + 1) % n]; return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; });
  let far = 0, fd = -1;
  for (let i = 1; i < mid.length; i++) { const d = (mid[i][0] - mid[0][0]) ** 2 + (mid[i][1] - mid[0][1]) ** 2; if (d > fd) { fd = d; far = i; } }
  const eps = 0.75;
  const simple = [...rdp(mid.slice(0, far + 1), eps).slice(0, -1), ...rdp([...mid.slice(far), mid[0]], eps).slice(0, -1)];
  const res = [];
  for (let i = 0; i < simple.length; i++) {
    const p = simple[i], q = simple[(i + 1) % simple.length];
    res.push([p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]);
  }
  return res;
}

function rdp(pts, eps) {
  if (pts.length < 3) return pts;
  const [ax, ay] = pts[0], [bx, by] = pts[pts.length - 1];
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
  let idx = 0, max = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / len;
    if (d > max) { max = d; idx = i; }
  }
  if (max <= eps) return [pts[0], pts[pts.length - 1]];
  return [...rdp(pts.slice(0, idx + 1), eps).slice(0, -1), ...rdp(pts.slice(idx), eps)];
}

function signedArea(pts) {
  let s = 0;
  for (let i = 0, n = pts.length; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; s += p[0] * q[1] - q[0] * p[1]; }
  return s / 2;
}

function bbox(pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  return [x0, y0, x1, y1];
}

function boxSize(b) { return Math.max(b[2] - b[0], b[3] - b[1]); }

function inside([x, y], poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
