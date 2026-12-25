import * as THREE from 'three';

/* ------------------------------------------------------------------ *
 *  Sky dome, sun and atmosphere
 *  A hand-tuned gradient dome — full control over zenith, horizon,
 *  haze and sun glow so the sky stays rich under ACES tone mapping.
 * ------------------------------------------------------------------ */

function cloudTexture(seed = 5) {
  const w = 256, h = 256;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const hash = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + seed) * 43758.5453;
    return s - Math.floor(s);
  };
  const vn = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), cc = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return (a * (1 - u) + b * u) * (1 - v) + (cc * (1 - u) + d * u) * v;
  };
  const fbm = (x, y) => {
    let v = 0, amp = 0.5, f = 1;
    for (let i = 0; i < 5; i++) { v += vn(x * f, y * f) * amp; f *= 2; amp *= 0.5; }
    return v;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const nx = x / w * 3.2 + seed, ny = y / h * 3.2;
      const v = fbm(nx, ny) * 0.8 + fbm(nx * 2.6 + 4, ny * 2.6 + 1) * 0.2;
      const edge = Math.sin((x / w) * Math.PI) * Math.sin((y / h) * Math.PI);
      const a = Math.max(0, (v - 0.46) * 2.6) * edge;
      const i = (y * w + x) * 4;
      img.data[i] = 255;
      img.data[i + 1] = 253;
      img.data[i + 2] = 247;
      img.data[i + 3] = Math.min(255, a * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const C = (hex) => ({
  r: ((hex >> 16) & 255) / 255,
  g: ((hex >> 8) & 255) / 255,
  b: (hex & 255) / 255,
});
const lerpC = (a, b, t) => ({
  r: a.r + (b.r - a.r) * t,
  g: a.g + (b.g - a.g) * t,
  b: a.b + (b.b - a.b) * t,
});

const DAY_ZENITH = C(0x2f74b4);
const DAY_HORIZON = C(0xd6e4e9);
const DUSK_ZENITH = C(0x33507e);
const DUSK_HORIZON = C(0xf2ab72);
const DAY_SUN = C(0xfff4de);
const DUSK_SUN = C(0xff9c54);

export function createSky(scene) {
  const uniforms = {
    uZenith: { value: new THREE.Vector3(DAY_ZENITH.r, DAY_ZENITH.g, DAY_ZENITH.b) },
    uHorizon: { value: new THREE.Vector3(DAY_HORIZON.r, DAY_HORIZON.g, DAY_HORIZON.b) },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uSunColor: { value: new THREE.Vector3(1, 0.95, 0.85) },
    uSunGlow: { value: 0.7 },
    uHaze: { value: 0.5 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
        gl_Position.z = gl_Position.w;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform vec3 uZenith, uHorizon, uSunColor, uSunDir;
      uniform float uSunGlow, uHaze;
      varying vec3 vDir;

      void main() {
        vec3 dir = normalize(vDir);
        float h = dir.y;

        float grad = pow(clamp(h, 0.0, 1.0), 0.58);
        vec3 col = mix(uHorizon, uZenith, grad);

        // warm haze band hugging the horizon
        float haze = exp(-max(h, 0.0) * 10.0) * uHaze;
        col = mix(col, uHorizon * 1.04, haze * 0.75);

        // sun disc and broad glow
        float cosSun = max(dot(dir, uSunDir), 0.0);
        float disc = pow(cosSun, 2400.0) * 2.0;
        float glow = pow(cosSun, 16.0) * 0.34 + pow(cosSun, 3.0) * 0.1;
        col += uSunColor * (disc + glow) * uSunGlow;

        if (h < 0.0) {
          col = mix(col, uHorizon * 0.7, clamp(-h * 3.0, 0.0, 1.0));
        }

        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `,
  });

  const dome = new THREE.Mesh(new THREE.SphereGeometry(6000, 40, 22), mat);
  dome.name = 'skydome';
  dome.frustumCulled = false;
  dome.renderOrder = -100;
  scene.add(dome);

  const sun = new THREE.DirectionalLight(0xfff0d8, 3.0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const d = 430;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 2400;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.4;
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun);
  scene.add(sun.target);

  const hemi = new THREE.HemisphereLight(0xbed6e8, 0x8a7355, 1.0);
  scene.add(hemi);

  const bounce = new THREE.DirectionalLight(0xcfc0a8, 0.4);
  bounce.position.set(0.4, 0.35, 0.7);
  scene.add(bounce);

  const ambient = new THREE.AmbientLight(0xd7d2c6, 0.55);
  scene.add(ambient);

  // clouds as soft billboards around the horizon
  const cloudGroup = new THREE.Group();
  cloudGroup.name = 'clouds';
  const cloudSprites = [];
  for (let i = 0; i < 16; i++) {
    const m = new THREE.SpriteMaterial({
      map: cloudTexture(3 + i), transparent: true, opacity: 0.3,
      depthWrite: false, fog: false, color: 0xffffff,
    });
    const s = new THREE.Sprite(m);
    const a = (i / 16) * Math.PI * 2 + (i % 3) * 0.4;
    const elev = 0.1 + ((i * 7) % 5) * 0.055;
    const r = 3400;
    s.position.set(Math.cos(a) * Math.cos(elev) * r, Math.sin(elev) * r + 120, Math.sin(a) * Math.cos(elev) * r);
    const scale = 900 + (i % 4) * 320;
    s.scale.set(scale, scale * 0.52, 1);
    s.userData = { baseOpacity: 0.16 + (i % 3) * 0.08, a, speed: 0.004 + (i % 5) * 0.0015 };
    cloudGroup.add(s);
    cloudSprites.push(s);
  }
  scene.add(cloudGroup);

  const state = {
    sunDirection: new THREE.Vector3(0, 1, 0),
    sunColor: new THREE.Color(),
    fogColor: new THREE.Color(),
    elevation: 40,
    azimuth: 240,
    t: 0.6,
    sun, hemi, clouds: cloudGroup,
  };

  const sunPos = new THREE.Vector3();

  function setTime(hours) {
    const t = THREE.MathUtils.clamp((hours - 5.6) / (19.4 - 5.6), 0, 1);
    state.t = t;
    const arc = Math.sin(t * Math.PI);
    const elevation = arc * 71 + 2.5;
    const azimuth = 102 + t * 150;
    state.elevation = elevation;
    state.azimuth = azimuth;

    const phi = THREE.MathUtils.degToRad(90 - elevation);
    const theta = THREE.MathUtils.degToRad(azimuth);
    sunPos.setFromSphericalCoords(1, phi, theta);
    state.sunDirection.copy(sunPos);

    const day = THREE.MathUtils.clamp((arc - 0.2) / 0.55, 0, 1);
    const zenith = lerpC(DUSK_ZENITH, DAY_ZENITH, day);
    const horizon = lerpC(DUSK_HORIZON, DAY_HORIZON, day);
    const sunC = lerpC(DUSK_SUN, DAY_SUN, day);

    uniforms.uZenith.value.set(zenith.r, zenith.g, zenith.b);
    uniforms.uHorizon.value.set(horizon.r, horizon.g, horizon.b);
    uniforms.uSunDir.value.copy(sunPos);
    uniforms.uSunColor.value.set(sunC.r, sunC.g, sunC.b);
    uniforms.uSunGlow.value = 0.5 + (1 - day) * 0.85;
    uniforms.uHaze.value = 0.45 + (1 - day) * 0.35;

    sun.position.copy(sunPos).multiplyScalar(950);
    sun.target.position.set(0, 0, 0);
    sun.target.updateMatrixWorld();
    sun.color.setRGB(sunC.r, sunC.g, sunC.b, THREE.SRGBColorSpace);
    sun.intensity = 2.2 + arc * 2.6;

    hemi.color.setRGB(
      0.62 + (1 - day) * 0.26,
      0.75 - (1 - day) * 0.06,
      0.87 - (1 - day) * 0.38,
      THREE.SRGBColorSpace
    );
    hemi.groundColor.setRGB(0.43, 0.35, 0.27, THREE.SRGBColorSpace);
    hemi.intensity = 0.85 + arc * 0.45;
    bounce.intensity = 0.28 + arc * 0.22;

    const fog = new THREE.Color().setRGB(horizon.r, horizon.g, horizon.b, THREE.SRGBColorSpace);
    state.fogColor.copy(fog);
    state.sunColor.copy(sun.color);
    state.skyColor = fog.clone().lerp(new THREE.Color().setRGB(zenith.r, zenith.g, zenith.b, THREE.SRGBColorSpace), 0.3);

    cloudSprites.forEach((s) => {
      s.material.opacity = s.userData.baseOpacity * (0.6 + day * 0.5);
      s.material.color.copy(new THREE.Color(1, 1, 1).lerp(fog, (1 - day) * 0.6));
    });

    return {
      sunDirection: sunPos.clone(),
      sunColor: sun.color.clone(),
      fogColor: fog.clone(),
      skyColor: state.skyColor.clone(),
      elevation,
      t,
    };
  }

  function update(dt) {
    cloudSprites.forEach((s) => {
      s.userData.a += dt * s.userData.speed * 0.08;
      const a = s.userData.a;
      const elev = Math.max(0.05, s.position.y / 3400);
      s.position.x = Math.cos(a) * Math.cos(elev) * 3400;
      s.position.z = Math.sin(a) * Math.cos(elev) * 3400;
    });
  }

  return { state, setTime, update, sun, sky: dome, uniforms };
}
