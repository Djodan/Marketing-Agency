// Liquid-bronze wave backdrop (template shader, ported). A 30x30 plane parented to the camera
// at local z -8, drawn first, never depth-tested. Palette migrates bronze/gold -> sapphire over the page.
import * as THREE from 'three';

const vertexShader = /* glsl */ `
  uniform float uAspect;
  varying vec2 vScreen;
  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    // Same space as the template's (gl_FragCoord - 0.5*res) / res.y, but from NDC so it is DPR-independent.
    vec2 ndc = gl_Position.xy / gl_Position.w;
    vScreen = vec2(ndc.x * uAspect, ndc.y) * 0.5;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec2 vScreen;
  uniform float uTime;
  uniform float uAspect;
  uniform vec2 uMouse;
  uniform float uScroll;
  uniform float uPalette;

  void main() {
    vec2 uv = vScreen;
    float aspect = uAspect;

    float time = uTime * 0.08; // extremely slow, calm breathing
    float scroll = uScroll;

    float angle1 = 0.6;
    float angle2 = -0.7;
    float angle3 = 1.2;
    float freq1 = 2.4;
    float freq2 = 3.2;
    float freq3 = 4.0;

    vec2 warpedUv = uv;
    float scrollDeform = scroll * 5.0;
    warpedUv.x += sin(uv.y * 2.5 + time * 0.2 + scrollDeform) * 0.35;
    warpedUv.y += cos(uv.x * 2.5 - time * 0.15 - scrollDeform * 0.8) * 0.35;
    warpedUv.x += sin(uv.y * 1.2 - time * 0.1 - scrollDeform * 1.5) * 0.25;
    warpedUv.y += cos(uv.x * 1.2 + time * 0.18 + scrollDeform * 1.2) * 0.25;

    vec2 scrollDrift = vec2(scroll * 0.04, -scroll * 0.02);
    vec2 mouseShift = vec2(uMouse.x * aspect * 0.05, uMouse.y * 0.05);
    warpedUv += scrollDrift + mouseShift;

    vec2 dir1 = vec2(cos(angle1), sin(angle1));
    vec2 dir2 = vec2(cos(angle2), sin(angle2));
    vec2 dir3 = vec2(cos(angle3), sin(angle3));

    float w1 = sin(dot(warpedUv, dir1) * freq1 + time * 1.0);
    float w2 = cos(dot(warpedUv, dir2) * freq2 - time * 1.4 + w1 * 0.4);
    float w3 = sin(dot(warpedUv, dir3) * freq3 + time * 1.8 + w2 * 0.5);
    float waveField = w1 * 0.50 + w2 * 0.35 + w3 * 0.15;

    float wideSheen = pow(max(0.0, 1.0 - abs(waveField - 0.1)), 2.5);
    float crispSpecular = pow(max(0.0, 1.0 - abs(waveField - 0.15)), 8.0);
    float crest = wideSheen * 0.5 + crispSpecular * 0.9; // template weights: broad glowing arc

    // Top palette: molten bronze (template values).
    vec3 c0_shadow = vec3(0.0010, 0.0006, 0.0004);
    vec3 c0_wave1  = vec3(0.085, 0.040, 0.015);
    vec3 c0_wave2  = vec3(0.050, 0.022, 0.008);
    vec3 c0_crest  = vec3(0.45, 0.30, 0.18);
    // Bottom palette: deep sapphire / blue steel.
    vec3 c1_shadow = vec3(0.0004, 0.0006, 0.0012);
    vec3 c1_wave1  = vec3(0.015, 0.035, 0.065);
    vec3 c1_wave2  = vec3(0.008, 0.020, 0.045);
    vec3 c1_crest  = vec3(0.18, 0.35, 0.55);

    float t = smoothstep(0.0, 1.0, uPalette); // page progress, like the template: bronze through most of the story
    vec3 colShadow = mix(c0_shadow, c1_shadow, t);
    vec3 colWave1  = mix(c0_wave1, c1_wave1, t);
    vec3 colWave2  = mix(c0_wave2, c1_wave2, t);
    vec3 colCrest  = mix(c0_crest, c1_crest, t);

    vec3 color = colShadow;
    color = mix(color, colWave2, smoothstep(-0.6, 0.2, waveField));
    color = mix(color, colWave1, smoothstep(0.0, 0.8, waveField));
    // Hero only: the arc burns brighter and a warm bloom sits behind the emblem (right half on wide
    // screens, upper centre on portrait), fading out over the first stretch of the story.
    float hero = 1.0 - smoothstep(0.0, 0.18, scroll);
    color += colCrest * crest * 1.4 * (1.0 + 0.3 * hero); // template value 1.4
    vec2 bloomAt = aspect > 1.0 ? vec2(0.27 * aspect, 0.02) : vec2(0.0, 0.2);
    color += c0_crest * 0.32 * hero * exp(-dot(uv - bloomAt, uv - bloomAt) / 0.09);

    float vignette = 1.0 - dot(uv, uv) * 0.12;
    color *= vignette;
    // Extra shade under the hero copy (bottom-left) so text keeps its contrast.
    color *= 1.0 - 0.25 * smoothstep(0.9, 0.0, length(uv - vec2(-0.5 * aspect, -0.5)));
    // and a band under the nav so a crest passing the top edge never washes out the 11px links
    color *= 1.0 - 0.5 * smoothstep(0.32, 0.5, uv.y);

    // Written as-is (no tone mapping / colorspace chunks), exactly like the template: dark, deep values.
    gl_FragColor = vec4(color, 1.0);
  }
`;

export function createShaderBackground(camera, { animated = true } = {}) {
  const uniforms = {
    uTime: { value: 0 },
    uAspect: { value: window.innerWidth / Math.max(1, window.innerHeight) },
    uMouse: { value: new THREE.Vector2(0, 0) },
    uScroll: { value: 0 },
    uPalette: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthWrite: false, depthTest: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), material);
  mesh.position.set(0, 0, -8);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  camera.add(mesh);

  return {
    uniforms,
    update({ time = 0, progress = 0, palette = progress, pointerX = 0, pointerY = 0 }) {
      if (animated) uniforms.uTime.value = time;
      uniforms.uScroll.value = progress;
      uniforms.uPalette.value = palette;
      uniforms.uMouse.value.set(pointerX, -pointerY);
    },
    setSize(w, h) {
      uniforms.uAspect.value = w / Math.max(1, h);
    },
  };
}
