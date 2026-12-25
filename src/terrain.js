import * as THREE from 'three';
import { getTextures, makeLeafTexture } from './textures.js';
import { ROADS, WATER_Y, GROUND_Y, isInsideFort, FORT_POLYGON } from './layout.js';

/* ------------------------------------------------------------------ *
 *  Terrain, water and roads
 * ------------------------------------------------------------------ */

const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}
function fbm(x, y) {
  let v = 0, amp = 0.5, f = 1;
  for (let i = 0; i < 4; i++) { v += vnoise(x * f, y * f) * amp; f *= 2; amp *= 0.5; }
  return v;
}

const COAST = { cx: -20, cz: -10, rx: 560, rz: 470 };

/** island radius factor at a point (1 = coastline) */
export function coastFactor(x, z) {
  const dx = (x - COAST.cx) / COAST.rx;
  const dz = (z - COAST.cz) / COAST.rz;
  const r = Math.hypot(dx, dz);
  const a = Math.atan2(dz, dx);
  const wob = 1 + 0.045 * Math.sin(a * 5 + 1.2) + 0.03 * Math.sin(a * 9 + 0.6);
  return r / wob;
}

/* ------------------------- Tungareshwar hill ----------------------- */

/** The wooded hill east of the fort that carries the Trungareshwar shrine. */
export const TRUNGARESHWAR = { x: 487, z: 46, r: 52, plateau: 23, top: 22 };

export function trungareshwarHeight(x, z) {
  const d = Math.hypot(x - TRUNGARESHWAR.x, z - TRUNGARESHWAR.z);
  if (d >= TRUNGARESHWAR.r) return 0;
  const t = THREE.MathUtils.clamp(
    (TRUNGARESHWAR.r - d) / (TRUNGARESHWAR.r - TRUNGARESHWAR.plateau), 0, 1);
  return TRUNGARESHWAR.top * t * t * (3 - 2 * t);
}

export function heightAt(x, z) {
  const base = baseHeight(x, z);
  const r = coastFactor(x, z);
  if (r > 0.975) return base;
  const mask = THREE.MathUtils.clamp((0.975 - r) / 0.05, 0, 1);
  return base + trungareshwarHeight(x, z) * mask;
}

function baseHeight(x, z) {
  if (isInsideFort(x, z)) {
    // flat precinct, with a very shallow undulation
    return GROUND_Y + (fbm(x * 0.01, z * 0.01) - 0.5) * 0.12;
  }
  const r = coastFactor(x, z);
  const undulation = (fbm(x * 0.012 + 4, z * 0.012 + 9) - 0.5) * 1.2;
  if (r < 0.90) {
    // level ground through the precinct and the old town
    return GROUND_Y + undulation * 0.8;
  }
  if (r < 1.0) {
    const t = (r - 0.90) / 0.10;
    const s = t * t * (3 - 2 * t);
    return THREE.MathUtils.lerp(GROUND_Y + undulation * 0.4, 0.12, s);
  }
  if (r < 1.08) {
    const t = (r - 1.0) / 0.08;
    return THREE.MathUtils.lerp(0.12, -1.6, t);
  }
  return -1.6 - (r - 1.08) * 10;
}

export function buildTerrain(scene) {
  const tex = getTextures();
  const size = 2600;
  const seg = 360;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const grassA = new THREE.Color('#74844c');
  const grassB = new THREE.Color('#8f9159');
  const dry = new THREE.Color('#ae9f72');
  const sand = new THREE.Color('#d8c69c');
  const mud = new THREE.Color('#8a7a62');
  const rock = new THREE.Color('#9d9485');
  const forest = new THREE.Color('#455b31');

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = heightAt(x, z);
    pos.setY(i, y);

    const cf = coastFactor(x, z);
    const n = fbm(x * 0.02, z * 0.02);
    const inside = isInsideFort(x, z);

    if (cf > 1.0) c.copy(mud);
    else if (cf > 0.94) c.copy(mud).lerp(sand, (cf - 0.94) / 0.06);
    else if (cf > 0.86) c.copy(sand).lerp(grassB, (0.94 - cf) / 0.08);
    else {
      c.copy(grassA).lerp(grassB, n);
      const patch = fbm(x * 0.0055 + 11, z * 0.0055 + 3);
      c.lerp(dry, Math.max(0, patch - 0.45) * 0.9);
      if (inside) c.lerp(dry, 0.3 + n * 0.24);
      if (n > 0.62) c.lerp(rock, 0.22);
    }
    const fine = fbm(x * 0.42 + 3, z * 0.42 + 7);
    c.multiplyScalar((0.98 + n * 0.26) * (0.94 + (fine - 0.5) * 0.18));

    // Tungareshwar rises as a wooded, rocky bluff above the town
    const hill = trungareshwarHeight(x, z);
    if (hill > 0.4) {
      const t = Math.min(1, hill / 18);
      c.lerp(forest, 0.34 + t * 0.3);
      if (n > 0.56) c.lerp(rock, 0.16 + t * 0.22);
      c.multiplyScalar(1 - t * 0.12);
    }
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const baseMap = tex.detail.clone();
  baseMap.needsUpdate = true;
  baseMap.wrapS = baseMap.wrapT = THREE.RepeatWrapping;
  baseMap.repeat.set(320, 320);

  const mat = new THREE.MeshStandardMaterial({
    map: baseMap,
    vertexColors: true,
    roughness: 1,
    metalness: 0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = 'terrain';
  scene.add(mesh);
  return mesh;
}

/* ------------------------------- water ----------------------------- */

export function buildWater(scene, sunDir, opts = {}) {
  const tex = getTextures();
  const normalTex = tex.waterNormal.clone();
  normalTex.wrapS = normalTex.wrapT = THREE.RepeatWrapping;
  normalTex.needsUpdate = true;

  const uniforms = {
    uTime: { value: 0 },
    uSun: { value: sunDir.clone() },
    uSunColor: { value: new THREE.Color('#ffd9a8') },
    uDeep: { value: new THREE.Color('#2c5f66') },
    uShallow: { value: new THREE.Color('#6a9d87') },
    uSky: { value: new THREE.Color('#b3ccd4') },
    uNormal: { value: normalTex },
    uCoast: { value: new THREE.Vector4(COAST.cx, COAST.cz, COAST.rx, COAST.rz) },
    uFogColor: { value: new THREE.Color('#b9c6c4') },
    uFogNear: { value: 300 },
    uFogFar: { value: 2400 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uTime;
      uniform vec3 uSun, uSunColor, uDeep, uShallow, uSky, uFogColor;
      uniform sampler2D uNormal;
      uniform vec4 uCoast;
      uniform float uFogNear, uFogFar;
      varying vec3 vWorld;

      vec2 waveNormal(vec2 p, float t) {
        vec3 a = texture2D(uNormal, p * 0.022 + vec2(t * 0.005, t * 0.003)).rgb * 2.0 - 1.0;
        vec3 b = texture2D(uNormal, p * 0.0055 - vec2(t * 0.002, t * 0.0035)).rgb * 2.0 - 1.0;
        vec3 c = texture2D(uNormal, p * 0.085 + vec2(-t * 0.009, t * 0.006)).rgb * 2.0 - 1.0;
        return normalize(a.xy * 0.42 + b.xy * 0.95 + c.xy * 0.1 + vec2(0.0, 0.001));
      }

      void main() {
        vec2 p = vWorld.xz;
        vec2 n2 = waveNormal(p, uTime);
        float camDist = length(cameraPosition - vWorld);
        float detailFade = smoothstep(1400.0, 80.0, camDist);
        float nStrength = 0.075 * mix(0.45, 1.0, detailFade);
        vec3 N = normalize(vec3(n2.x * nStrength, 1.0, n2.y * nStrength));
        vec3 V = normalize(cameraPosition - vWorld);
        float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);

        // shoreline distance (approximate the island ellipse)
        float r = length(vec2((p.x - uCoast.x) / uCoast.z, (p.y - uCoast.y) / uCoast.w));
        float shallow = 1.0 - smoothstep(0.92, 1.14, r);

        vec3 water = mix(uDeep, uShallow, shallow * 0.85);
        vec3 skyRef = mix(uSky, uSunColor, 0.12);
        vec3 col = mix(water, skyRef, clamp(fres * 0.62 + 0.05, 0.0, 0.85));

        // sun glitter
        vec3 H = normalize(uSun + V);
        float spec = pow(max(dot(N, H), 0.0), 900.0);
        float sparkle = pow(max(dot(N, H), 0.0), 60.0) * 0.03;
        col += uSunColor * (spec * 1.8 + sparkle);

        // foam / wet sand line near the coast
        float foam = smoothstep(0.018, 0.0, abs(r - 0.995)) * (0.35 + 0.35 * sin(uTime * 0.8 + p.x * 0.05));
        col = mix(col, vec3(0.86, 0.87, 0.82), clamp(foam, 0.0, 0.3));

        // atmospheric fog
        float d = length(cameraPosition - vWorld);
        float f = smoothstep(uFogNear, uFogFar, d);
        col = mix(col, uFogColor, f * 0.95);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const geo = new THREE.PlaneGeometry(6000, 6000, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = WATER_Y;
  mesh.name = 'water';
  scene.add(mesh);

  // shallow mud/water skin just below the surface for a wet look near shore
  return { mesh, uniforms };
}

/* ------------------------------- roads ----------------------------- */

function ribbon(points, width, y, uvScale = 0.14) {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false, 'catmullrom', 0.35
  );
  const divisions = Math.max(24, Math.floor(curve.getLength() / 3));
  const pts = curve.getSpacedPoints(divisions);
  const verts = [], uvs = [], idx = [];
  let run = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    const tx = next.x - prev.x, tz = next.z - prev.z;
    const l = Math.hypot(tx, tz) || 1;
    const nx = -tz / l, nz = tx / l;
    const w = width * (0.5 + 0.12 * Math.sin(i * 0.13));
    const h1 = heightAt(p.x + nx * w * 0.5, p.z + nz * w * 0.5) + y;
    const h2 = heightAt(p.x - nx * w * 0.5, p.z - nz * w * 0.5) + y;
    verts.push(p.x + nx * w, Math.max(h1, heightAt(p.x, p.z) + y - 0.02), p.z + nz * w);
    verts.push(p.x - nx * w, Math.max(h2, heightAt(p.x, p.z) + y - 0.02), p.z - nz * w);
    if (i > 0) run += pts[i].distanceTo(pts[i - 1]);
    uvs.push(0, run * uvScale, 1, run * uvScale);
    if (i < pts.length - 1) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function buildRoads(scene) {
  const tex = getTextures();
  const cobble = tex.cobble.map.clone();
  cobble.wrapS = cobble.wrapT = THREE.RepeatWrapping;
  cobble.repeat.set(3, 1);
  cobble.needsUpdate = true;
  const cobbleN = tex.cobble.normalMap.clone();
  cobbleN.wrapS = cobbleN.wrapT = THREE.RepeatWrapping;
  cobbleN.repeat.set(3, 1);
  cobbleN.needsUpdate = true;

  const cobbleMat = new THREE.MeshStandardMaterial({
    map: cobble, normalMap: cobbleN, roughness: 0.95, metalness: 0,
    color: 0xb9ae9c, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const dirtMat = new THREE.MeshStandardMaterial({
    map: tex.dirt, color: 0xb8a482, roughness: 1,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const asphaltMat = new THREE.MeshStandardMaterial({
    map: tex.detail, color: 0x4c4e4e, roughness: 0.96,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });

  const group = new THREE.Group();
  group.name = 'roads';
  const widths = {
    main: 7.5, north: 6, south: 5.5, village: 8, toStJoseph: 4.4, toJesuit: 4.0,
    toFranciscan: 5.2, toVajreshwari: 5.4, toRoro: 9.0,
  };
  for (const [k, pts] of Object.entries(ROADS)) {
    const w = widths[k] || 5;
    const mat = k === 'toRoro' ? asphaltMat
      : (k === 'main' || k === 'village' ? cobbleMat
        : (k === 'toStJoseph' || k === 'toJesuit' ? dirtMat : cobbleMat));
    const m = new THREE.Mesh(ribbon(pts, w, 0.11, k === 'main' ? 0.11 : 0.15), mat);
    m.receiveShadow = true;
    group.add(m);
  }

  // open plaza in front of the land gate + inside the gate
  const plazaMat = cobbleMat.clone();
  plazaMat.map = cobble.clone();
  plazaMat.map.repeat.set(9, 9);
  plazaMat.map.needsUpdate = true;
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(64, 62), plazaMat);
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(344, heightAt(344, -78) + 0.09, -78);
  plaza.receiveShadow = true;
  group.add(plaza);
  scene.add(group);
  return group;
}

/* --------------------------- ground dressing ----------------------- */

export function buildGrass(scene, count = 9000) {
  const tex = getTextures();
  const bladeTex = makeLeafTexture();
  const geo = new THREE.PlaneGeometry(0.9, 0.7);
  geo.translate(0, 0.42, 0);
  const mat = new THREE.MeshStandardMaterial({
    map: bladeTex, transparent: true, alphaTest: 0.32, side: THREE.DoubleSide,
    roughness: 1, color: 0x9fae6c, depthWrite: false,
  });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();
  let seed = 7;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  let n = 0;
  let guard = 0;
  while (n < count && guard < count * 6) {
    guard++;
    const x = (rand() - 0.5) * 1150;
    const z = (rand() - 0.5) * 900;
    if (coastFactor(x, z) > 0.9) continue;
    // no grass through the ferry apron or the temple paving
    if (x > 20 && x < 98 && z > 376 && z < 486) continue;
    if (x > -121 && x < -71 && z > 154 && z < 198) continue;
    const y = heightAt(x, z);
    if (y < 1.0) continue;
    p.set(x, y, z);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * Math.PI);
    const sc = 0.55 + rand() * 1.0;
    s.set(sc, sc * (0.8 + rand() * 0.7), sc);
    m.compose(p, q, s);
    inst.setMatrixAt(n++, m);
  }
  inst.count = n;
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = false;
  inst.receiveShadow = false;
  scene.add(inst);
  return inst;
}
