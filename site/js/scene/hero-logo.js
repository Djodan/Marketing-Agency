// The Mavia emblem as a cast medallion: a thick lathed body (raised outer rim with the logo ring as a
// bead, recessed field, reeded edge) carrying the hands, motion lines and gear/check as raised relief
// on both faces. Logo units: ring radius = 1, +y up, front face toward +z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const SCALE = 1.15; // medallion diameter ~2.6 world units
const BASE_Y = -0.12;
const FIELD = 0.16; // recessed field height on each face; edge half-thickness 0.2, rim top 0.27

export async function createHeroLogo(scene, { textureUrl, mobile = false } = {}) {
  let trace = null;
  try {
    trace = await traceLogo(textureUrl);
  } catch {
    trace = null; // shortcut: trace failure falls back to medallion + gear only
  }

  const noise = noiseTexture(mobile ? 128 : 256);
  // Dark cast bronze under a clear lacquer: the coat throws white streaks over deep brown, like
  // patinated metal; the polished relief is brighter gold so the mark pops off the field.
  const bronze = new THREE.MeshPhysicalMaterial({
    vertexColors: true, metalness: 1, roughness: 0.5, roughnessMap: noise, bumpMap: noise, bumpScale: 0.6,
    clearcoat: 0.6, clearcoatRoughness: 0.14,
  });
  // Relief tops carry a pillow normal map (blurred silhouette -> slope), so the flat cut-out slabs
  // read as sculpted, rounded casting: the domed edges sweep through the softboxes and catch a warm
  // white sheen while the field stays dark.
  const g = trace?.gear ?? { x: 0, y: 0.235, r: 0.345 };
  const gear = gearShape(g.r);
  const gold = new THREE.MeshPhysicalMaterial({
    color: '#e2b66c', metalness: 1, roughness: 0.26, roughnessMap: noise,
    normalMap: pillowNormalMap([[gear, g.x, g.y], ...(trace?.shapes ?? []).map((sh) => [sh, 0, 0])], mobile ? 512 : 1024),
    normalScale: new THREE.Vector2(1, 1),
    clearcoat: 0.7, clearcoatRoughness: 0.08, envMapIntensity: 2,
  });

  const object = new THREE.Group(); // pivot: tilt/float happen here
  const emblem = new THREE.Group();
  object.add(emblem);
  emblem.add(new THREE.Mesh(medallionBody(trace ? Math.max(trace.ringTube, 0.045) : 0.05, mobile ? 360 : 720), bronze));

  // Relief: gear (authored) + traced hands/motion lines, one merged mesh for both faces.
  // The back copy is the front turned 180 deg about y, so each face reads correctly (no mirroring).
  const parts = [extrude([gear], 0.15, 0.022, g.x, g.y)];
  if (trace?.shapes.length) parts.push(extrude(trace.shapes, 0.11, 0.008));
  const front = mergeGeometries(parts);
  front.translate(0, 0, FIELD + 0.045); // sunk ~0.03 into the field, stands ~0.12 proud
  const back = front.clone().rotateY(Math.PI);
  emblem.add(new THREE.Mesh(mergeGeometries([front, back]), gold));

  emblem.scale.setScalar(SCALE);
  object.position.y = BASE_Y;
  scene.add(object);

  let restSet = false;
  function update({ time, pointerX = 0, pointerY = 0, reducedMotion = false }) {
    if (reducedMotion) {
      if (!restSet) { object.rotation.set(0, 0, 0); object.position.y = BASE_Y; restSet = true; }
      return;
    }
    restSet = false;
    object.rotation.y = pointerX * 0.2 + Math.sin(time * 0.35) * 0.1;
    object.rotation.x = pointerY * 0.12 + Math.sin(time * 0.27) * 0.035;
    object.position.y = BASE_Y + Math.sin(time * 0.8) * 0.035;
  }

  return { object, update };
}

// Lathed medallion body, axis = z. Profile (radius, height) runs from the back centre out over the
// rim, along the edge and back in over the front. Extra points hug every hard corner so the smooth
// lathe normals only bend inside a thin band (the flat field stays flat).
function medallionBody(bead, segments) {
  const face = (s) => { // s = +1 front, -1 back; points from the centre outward
    const pts = [[0, FIELD], [0.45, FIELD], [0.84, FIELD], [0.875, FIELD + 0.008], [0.895, FIELD + 0.04],
      [0.9, 0.235], [0.915, 0.262], [0.94, 0.27]];
    for (let k = 1; k < 12; k++) { // logo ring as a half-round bead on the rim
      const a = Math.PI - (k / 12) * Math.PI;
      pts.push([1 + Math.cos(a) * 0.06, 0.27 + Math.sin(a) * bead * 1.2]);
    }
    pts.push([1.06, 0.27], [1.09, 0.266], [1.115, 0.252], [1.132, 0.232], [1.14, 0.21], [1.142, 0.2]);
    return pts.map(([r, h]) => [r, h * s]);
  };
  const prof = [...face(-1), [1.142, -0.19], [1.142, 0.19], ...face(1).reverse()];
  const geo = new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), segments);
  geo.rotateX(Math.PI / 2); // lathe axis y -> z (height becomes +z = front)

  // Reeding: fine, shallow radial ridges on the edge band (coarse ones read as a gear edge-on).
  const pos = geo.attributes.position, RIDGES = segments / 4;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), r = Math.hypot(x, y);
    if (r > 1.141 && Math.abs(z) < 0.195) {
      const k = 1 + (0.0018 * (0.5 + 0.5 * Math.cos(Math.atan2(y, x) * RIDGES))) / r;
      pos.setXY(i, x * k, y * k);
    }
  }
  geo.computeVertexNormals();
  // Weld the seam normals (the first and last ring of lathe vertices share positions).
  const n = prof.length, nor = geo.attributes.normal, v = new THREE.Vector3(), w = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const b = segments * n + i;
    v.fromBufferAttribute(nor, i).add(w.fromBufferAttribute(nor, b)).normalize();
    nor.setXYZ(i, v.x, v.y, v.z); nor.setXYZ(b, v.x, v.y, v.z);
  }

  // Colour: deep neutral bronze (brown-olive, near black) field and edge; the rim and bead are a muted
  // old gold. Contrast comes from the speculars, not from a saturated albedo.
  const col = new Float32Array(pos.count * 3), c = new THREE.Color();
  const FIELD_C = new THREE.Color('#2d2416'), RIM_C = new THREE.Color('#a98650'), EDGE_C = new THREE.Color('#3c3020');
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getY(i)), z = Math.abs(pos.getZ(i));
    if (r < 0.88) c.copy(FIELD_C).lerp(RIM_C, Math.max(0, (r - 0.6) / 0.28) * 0.25);
    else if (z < 0.2 && r > 1.13) c.copy(EDGE_C);
    else c.copy(RIM_C);
    c.toArray(col, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

// Tileable value noise (4 octaves), ~0.8 +- 0.12: roughness multiplier and bump, so the even CG
// sheen breaks up into cast metal without changing the mean roughness much.
function noiseTexture(N) {
  const octaves = [[8, 0.3], [16, 0.25], [32, 0.25], [64, 0.2]].map(([s, amp]) => ({ s, amp, g: Float32Array.from({ length: s * s }, Math.random) }));
  const fade = (t) => t * t * (3 - 2 * t);
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = 0;
    for (const { s, amp, g } of octaves) {
      const fx = (x / N) * s, fy = (y / N) * s, x0 = fx | 0, y0 = fy | 0, tx = fade(fx - x0), ty = fade(fy - y0);
      const at = (i, j) => g[(j % s) * s + (i % s)];
      v += amp * (at(x0, y0) * (1 - tx) * (1 - ty) + at(x0 + 1, y0) * tx * (1 - ty) + at(x0, y0 + 1) * (1 - tx) * ty + at(x0 + 1, y0 + 1) * tx * ty);
    }
    const o = (y * N + x) * 4;
    data[o] = data[o + 1] = data[o + 2] = Math.round(255 * Math.min(1, Math.max(0, 0.8 + (v - 0.5) * 0.28)));
    data[o + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, N, N);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function extrude(shapes, depth, bevel, x = 0, y = 0) {
  const geo = new THREE.ExtrudeGeometry(shapes, {
    depth,
    curveSegments: 12,
    bevelEnabled: true,
    bevelThickness: bevel * 1.6,
    bevelSize: bevel,
    bevelOffset: -bevel, // keep the side wall on the traced outline so thin strokes don't merge
    bevelSegments: 6,
  });
  geo.translate(x, y, -depth / 2);
  // UVs for the pillow map: caps get logo-space (x, y) -> PILLOW_SPAN square; side walls and bevels
  // point at the flat corner texel so the map leaves them alone.
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (const { start, count, materialIndex } of geo.groups) {
    for (let i = start; i < start + count; i++) {
      if (materialIndex === 0) uv.setXY(i, (pos.getX(i) / PILLOW_SPAN + 1) / 2, (1 - pos.getY(i) / PILLOW_SPAN) / 2);
      else uv.setXY(i, 0, 0);
    }
  }
  return geo;
}

// Tangent-space normal map of the relief silhouettes: rasterise, blur (3 box passes ~ gaussian) into a
// height field, slope -> normal. Texture rows run with v, columns with u, so (-dh/dx, -dh/dy, 1) is
// already in the TBN that three derives from the UVs.
const PILLOW_SPAN = 1.1; // texture covers logo units [-1.1, 1.1]
function pillowNormalMap(items, N) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = N;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.setTransform(N / (2 * PILLOW_SPAN), 0, 0, N / (2 * PILLOW_SPAN), N / 2, N / 2); // logo -> pixel, rows = (1 - y) / 2
  ctx.fillStyle = '#fff';
  for (const [shape, dx, dy] of items) {
    const { shape: outer, holes } = shape.extractPoints(12);
    ctx.beginPath();
    for (const loop of [outer, ...holes]) loop.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p.x + dx, -(p.y + dy)));
    ctx.fill('evenodd');
  }
  const src = ctx.getImageData(0, 0, N, N).data;
  canvas.width = canvas.height = 0;
  let h = new Float32Array(N * N), tmp = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) h[i] = src[i * 4 + 3] / 255;
  const r = Math.round(N / 100); // blur radius: domes roll off over ~0.05 logo units (thin strokes become round rods)
  const box = (a, b, stride, step) => { // running-sum box blur along one axis
    for (let line = 0; line < N; line++) {
      const o = line * stride;
      let sum = 0;
      for (let k = -r; k <= r; k++) sum += a[o + Math.min(N - 1, Math.max(0, k)) * step];
      for (let i = 0; i < N; i++) {
        b[o + i * step] = sum / (2 * r + 1);
        sum += a[o + Math.min(N - 1, i + r + 1) * step] - a[o + Math.max(0, i - r) * step];
      }
    }
  };
  for (let pass = 0; pass < 3; pass++) { box(h, tmp, N, 1); box(tmp, h, 1, N); }
  const data = new Uint8Array(N * N * 4), s = r * 2.6; // s: edge tilt ~45 deg at the outline
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const at = (i, j) => h[Math.min(N - 1, Math.max(0, j)) * N + Math.min(N - 1, Math.max(0, i))];
    const nx = -(at(x + 1, y) - at(x - 1, y)) * 0.5 * s, ny = -(at(x, y + 1) - at(x, y - 1)) * 0.5 * s;
    const l = Math.hypot(nx, ny, 1), o = (y * N + x) * 4;
    data[o] = 127.5 + 127.5 * nx / l; data[o + 1] = 127.5 + 127.5 * ny / l; data[o + 2] = 127.5 + 127.5 / l; data[o + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, N, N);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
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
