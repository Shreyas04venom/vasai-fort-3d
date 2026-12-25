import * as THREE from 'three';
import { MeshBuilder, localToWorld, matrixAt } from './build.js';
import { ROADS, distToSegment, GROUND_Y } from './layout.js';
import { heightAt, coastFactor } from './terrain.js';
import { createContactShadows } from './shadows.js';

/* ------------------------------------------------------------------ *
 *  Palms, canopy trees, shrubs, mangroves
 * ------------------------------------------------------------------ */

function roadDistance(x, z) {
  let best = 99;
  for (const pts of Object.values(ROADS)) {
    for (let i = 0; i < pts.length - 1; i++) {
      const d = distToSegment(x, z, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
      if (d < best) best = d;
    }
  }
  return best;
}

function free(x, z, colliders, clearance = 2.6, roadClear = 5.5) {
  if (heightAt(x, z) < 1.2) return false;
  // keep the Vajreshwari courtyard and the RoRo apron clear of planting
  if (x > -120 && x < -72 && z > 155 && z < 197) return false;
  if (x > 22 && x < 96 && z > 378 && z < 482) return false;
  for (const c of colliders) {
    if (x > c.x0 - clearance && x < c.x1 + clearance && z > c.z0 - clearance && z < c.z1 + clearance) return false;
  }
  return roadDistance(x, z) > roadClear;
}

function frondGeometry(len = 4, width = 1.05) {
  const seg = 9;
  const verts = [], uvs = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    const z = t * len;
    const droop = -len * 0.55 * t * t;
    const w = width * 0.5 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.55) * (1 - t * 0.15);
    verts.push(-w, droop, z);
    verts.push(w, droop, z);
    verts.push(0, droop + 0.09 * (1 - t), z); // midrib
    uvs.push(0, t, 1, t, 0.5, t);
    if (i < seg) {
      const a = i * 3;
      const b = (i + 1) * 3;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
      idx.push(a, b, a + 2, a + 2, b, b + 2);
      idx.push(a + 2, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const FROND = frondGeometry(4.4, 2.1);

const shadowSpots = [];

function palm(mb, x, z, height = 9, lean = 0.1, ry = 0) {
  shadowSpots.push({ x: x + Math.cos(ry + 0.9) * lean * height * 0.5, z: z + Math.sin(ry + 0.9) * lean * height * 0.5, w: height * 0.85, d: height * 0.8, ry: ry });
  const segs = 5;
  const baseY = heightAt(x, z);
  const leanDir = ry + 0.9;
  for (let i = 0; i < segs; i++) {
    const t = i / segs;
    const h = height / segs;
    const off = lean * height * t * t;
    const px = x + Math.cos(leanDir) * off;
    const pz = z + Math.sin(leanDir) * off;
    const rB = 0.34 - t * 0.13;
    const rT = 0.34 - (t + 1 / segs) * 0.13;
    mb.addGeo('bark', new THREE.CylinderGeometry(Math.max(0.09, rT), rB, h * 1.04, 8),
      matrixAt(px, baseY + h * (i + 0.5), pz, 0, 0, -lean * 0.32));
  }
  const crownX = x + Math.cos(leanDir) * lean * height;
  const crownZ = z + Math.sin(leanDir) * lean * height;
  const crownY = baseY + height;

  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + ry;
    const m = matrixAt(crownX, crownY, crownZ, a)
      .multiply(new THREE.Matrix4().makeRotationX(-0.55 + (i % 3) * 0.2))
      .multiply(new THREE.Matrix4().makeRotationZ((i % 2 ? 0.24 : -0.2)));
    mb.addGeo('frond', FROND.clone().scale(0.85 + (i % 4) * 0.09, 1, 0.9 + (i % 3) * 0.07), m);
  }
  // coconut cluster
  for (let i = 0; i < 4; i++) {
    const a = ry + i * 1.7;
    mb.addGeo('coconut', new THREE.IcosahedronGeometry(0.19, 0),
      matrixAt(crownX + Math.cos(a) * 0.32, crownY - 0.28 - (i % 2) * 0.18, crownZ + Math.sin(a) * 0.32, a));
  }
}

function broadleaf(mb, x, z, height = 11, spread = 6, seed = 1) {
  shadowSpots.push({ x, z, w: spread * 2.1, d: spread * 2.0, ry: seed });
  const baseY = heightAt(x, z);
  mb.addGeo('bark', new THREE.CylinderGeometry(0.4, 0.72, height * 0.62, 8),
    matrixAt(x, baseY + height * 0.31, z, 0));
  const r = pseudo(seed);
  const branches = 4;
  for (let i = 0; i < branches; i++) {
    const a = (i / branches) * Math.PI * 2 + seed;
    const bx = x + Math.cos(a) * spread * 0.35;
    const bz = z + Math.sin(a) * spread * 0.35;
    mb.addGeo('bark', new THREE.CylinderGeometry(0.16, 0.3, height * 0.5, 7),
      matrixAt(bx, baseY + height * 0.66, bz, -a, 0, 0.5));
  }
  const clusters = 7;
  for (let i = 0; i < clusters; i++) {
    const a = r() * Math.PI * 2;
    const rad = spread * (0.15 + r() * 0.55);
    const cx = x + Math.cos(a) * rad;
    const cz = z + Math.sin(a) * rad;
    const cy = baseY + height * (0.68 + r() * 0.26);
    const s = spread * (0.34 + r() * 0.3);
    mb.addGeo(i % 3 === 0 ? 'leafDark' : 'leaf', new THREE.IcosahedronGeometry(s, 1),
      matrixAt(cx, cy, cz, r() * 3).multiply(new THREE.Matrix4().makeScale(1.1, 0.78, 1.1)));
  }
  // hanging aerial roots for a banyan feel
  if (height > 12) {
    for (let i = 0; i < 5; i++) {
      const a = r() * Math.PI * 2;
      const rx = x + Math.cos(a) * spread * 0.5;
      const rz = z + Math.sin(a) * spread * 0.5;
      mb.addGeo('bark', new THREE.CylinderGeometry(0.06, 0.09, height * 0.4, 5),
        matrixAt(rx, baseY + height * 0.45, rz, 0));
    }
  }
}

function shrub(mb, x, z, s = 1.1, mat = 'leafDark') {
  const y = heightAt(x, z);
  mb.addGeo(mat, new THREE.IcosahedronGeometry(s, 0),
    matrixAt(x, y + s * 0.55, z, x * 0.3).multiply(new THREE.Matrix4().makeScale(1.2, 0.85, 1.2)));
  mb.addGeo(mat, new THREE.IcosahedronGeometry(s * 0.7, 0),
    matrixAt(x + s * 0.4, y + s * 0.4, z + s * 0.3, z * 0.3));
}

function mangrove(mb, x, z, seed = 1) {
  const y = heightAt(x, z);
  const r = pseudo(seed);
  const h = 1.6 + r() * 1.9;
  for (let i = 0; i < 3; i++) {
    const a = r() * Math.PI * 2;
    mb.addGeo('bark', new THREE.CylinderGeometry(0.05, 0.12, h, 5),
      matrixAt(x + Math.cos(a) * 0.3, y + h / 2, z + Math.sin(a) * 0.3, 0, 0, 0.16));
  }
  for (let i = 0; i < 3; i++) {
    const a = r() * Math.PI * 2;
    mb.addGeo('leafDark', new THREE.IcosahedronGeometry(0.75 + r() * 0.6, 0),
      matrixAt(x + Math.cos(a) * 0.6, y + h + 0.1, z + Math.sin(a) * 0.6, a)
        .multiply(new THREE.Matrix4().makeScale(1.3, 0.6, 1.3)));
  }
}

function pseudo(seed) {
  let s = seed * 16807 + 11;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s % 10000) / 10000;
  };
}

/* ------------------------------ planting --------------------------- */

export function buildVegetation(scene, ctx) {
  const { materials, colliders } = ctx;
  const mb = new MeshBuilder(materials, colliders);
  const r = pseudo(97);

  // deliberate planting: coconut groves and avenue trees
  const coconutGrove = [
    [-120, 40], [-108, 52], [-132, 56], [-96, 34], [-84, 46],
    [150, -60], [162, -48], [176, -62], [138, -76],
    [430, 40], [442, 52], [466, 44], [480, 30], [418, 18],
    [-250, 120], [-268, 132], [-282, 116],
    [8, -190], [-24, -206], [30, -180], [52, -196],
  ];
  for (const [x, z] of coconutGrove) {
    palm(mb, x, z, 8 + r() * 4, 0.1 + r() * 0.12, r() * 6);
  }

  // avenue palms along the approach road
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const x = 330 + t * 176;
    const z = -74 + t * 66;
    palm(mb, x + 7, z - 9, 9 + r() * 3, 0.08, r() * 6);
    palm(mb, x + 7, z + 9, 8.4 + r() * 3, 0.1, r() * 6);
  }

  // scattered palms inside and around the fort
  let placed = 0, guard = 0;
  while (placed < 105 && guard < 3600) {
    guard++;
    const x = (r() - 0.5) * 1100;
    const z = (r() - 0.5) * 900;
    if (!free(x, z, colliders, 5, 6)) continue;
    const inside = Math.abs(x) < 330 && Math.abs(z) < 250;
    if (inside && r() > 0.78) continue;
    palm(mb, x, z, 7 + r() * 5, 0.05 + r() * 0.15, r() * 6.28);
    placed++;
  }

  // canopy trees: mango, banyan, tamarind
  const trees = [
    [-70, 96, 15, 9], [112, 168, 13, 7.5], [232, 60, 14, 8.5],
    [-186, 116, 12, 7], [-12, 208, 15, 9], [196, -150, 12, 7],
    [-60, 152, 16, 9.5], [386, -130, 13, 7], [402, 60, 14, 8],
    [-140, 20, 11, 6.5], [70, -190, 12, 7], [-300, -140, 11, 6],
    [520, -80, 14, 8], [540, 30, 12, 7],
    // old town gardens and courtyard trees inside the enceinte
    [-300, 60, 12, 7], [-230, -30, 13, 7.5], [-160, 120, 14, 8],
    [-60, -160, 12, 7], [40, -140, 11, 6.5], [100, 40, 13, 7.5],
    [180, -40, 12, 7], [210, 140, 15, 8.5], [280, -190, 11, 6],
    [-260, -120, 12, 7], [120, 200, 14, 8], [-100, -230, 12, 7],
    [250, 90, 13, 7.5], [-30, 200, 12, 7], [330, 60, 11, 6.5],
    [40, 60, 10, 6], [-190, 40, 12, 7], [160, 20, 11, 6.5],
  ];
  for (const [x, z, h, sp] of trees) {
    broadleaf(mb, x, z, h, sp, x + z);
  }

  // undergrowth
  let shrubsN = 0;
  guard = 0;
  while (shrubsN < 150 && guard < 4000) {
    guard++;
    const x = (r() - 0.5) * 1200;
    const z = (r() - 0.5) * 950;
    if (!free(x, z, colliders, 1.5, 7)) continue;
    shrub(mb, x, z, 0.7 + r() * 1.3, r() > 0.5 ? 'leaf' : 'leafDark');
    shrubsN++;
  }

  // mangroves on the tidal flats
  let mangroves = 0;
  guard = 0;
  while (mangroves < 190 && guard < 6000) {
    guard++;
    const x = (r() - 0.5) * 1500;
    const z = (r() - 0.5) * 1300;
    const cf = coastFactor(x, z);
    if (cf < 0.9 || cf > 1.04) continue;
    // keep the RoRo terminal and its slipway clear of mangroves
    if (Math.hypot(x - 58, z - 460) < 95) continue;
    const h = heightAt(x, z);
    if (h < -0.4 || h > 1.1) continue;
    mangrove(mb, x, z, mangroves * 7 + 3);
    mangroves++;
  }

  mb.flush(scene, 'vegetation');
  createContactShadows(scene, shadowSpots);
  return { count: placed + trees.length + shrubsN + mangroves, shadows: shadowSpots.length };
}
