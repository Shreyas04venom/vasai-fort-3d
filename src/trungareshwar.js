import * as THREE from 'three';
import { MeshBuilder, matrixAt, makeFlag, localToWorld, boxGeo } from './build.js';
import { heightAt, TRUNGARESHWAR } from './terrain.js';
import { createContactShadows } from './shadows.js';
import { shivling, brassLamp, templeBell, niche } from './details.js';

/* ------------------------------------------------------------------ *
 *  Trungareshwar Mahadev — the wooded hill shrine east of the fort.
 *  A whitewashed Shiva sanctum under a dome with a brass trishul,
 *  a pillared mandapa, Nandi, the Ram Kund tank, the Khodiyar Mata
 *  shrine with her crocodile, a dharamshala and the hill steps.
 * ------------------------------------------------------------------ */

const CX = TRUNGARESHWAR.x;
const CZ = TRUNGARESHWAR.z;

function trishul(mb, x, y, z, s = 1) {
  mb.addCyl('gold', 0.07 * s, 0.09 * s, 3.4 * s, 8, x, y + 1.7 * s, z);
  mb.addBox('gold', 1.15 * s, 0.1 * s, 0.1 * s, x, y + 3.05 * s, z);
  for (const k of [-1, 0, 1]) {
    mb.addGeo('gold', new THREE.CylinderGeometry(0.055 * s, 0.085 * s, 1.15 * s, 6),
      matrixAt(x + k * 0.5 * s, y + 3.55 * s, z, 0).multiply(new THREE.Matrix4().makeRotationZ(k * -0.1)));
  }
  mb.addGeo('gold', new THREE.ConeGeometry(0.11 * s, 0.7 * s, 8), matrixAt(x, y + 4.4 * s, z, 0));
}

function bell(mb, x, y, z, s = 1) {
  mb.addCyl('brass', 0.05 * s, 0.05 * s, 0.8 * s, 6, x, y + 0.4 * s, z);
  mb.addGeo('brass', new THREE.CylinderGeometry(0.16 * s, 0.42 * s, 0.66 * s, 12), matrixAt(x, y - 0.35 * s, z, 0));
  mb.addGeo('brass', new THREE.SphereGeometry(0.13 * s, 8, 6), matrixAt(x, y - 0.72 * s, z, 0));
}

function nandi(mb, x, y, z, ry) {
  const P = (lx, lz) => localToWorld(x, z, ry, lx, lz);
  mb.addBox('stoneFloor', 3.6, 0.55, 2.4, x, y + 0.27, z, ry, 1.8);
  mb.addBox('marble', 3.0, 0.35, 1.9, x, y + 0.68, z, ry, 1.4);
  const B = y + 1.05;
  mb.addBox('marble', 2.0, 0.9, 1.0, x, B + 0.3, z, ry, 1.4);
  const [hx, hz] = P(0.95, 0);
  mb.addBox('marble', 0.85, 0.72, 0.7, hx, B + 0.6, hz, ry, 1.2);
  const [sx, sz] = P(1.35, 0);
  mb.addBox('marble', 0.5, 0.38, 0.42, sx, B + 0.5, sz, ry, 1.1);
  // hump
  mb.addGeo('marble', new THREE.SphereGeometry(0.62, 10, 8), matrixAt(x, B + 0.72, z, ry)
    .multiply(new THREE.Matrix4().makeScale(1.2, 0.8, 1.0)));
  // horns and legs
  for (const side of [-1, 1]) {
    const [px, pz] = P(1.32, side * 0.26);
    mb.addCyl('brass', 0.03, 0.07, 0.55, 6, px, B + 1.0, pz, side * 0.2);
  }
  for (const [lx, lz] of [[0.7, -0.34], [0.7, 0.34], [-0.7, -0.34], [-0.7, 0.34]]) {
    const [px, pz] = P(lx, lz);
    mb.addBox('marble', 0.22, 0.55, 0.22, px, B - 0.1, pz, ry, 1.1);
  }
  // garland
  mb.addGeo('gold', new THREE.TorusGeometry(0.28, 0.05, 6, 12), matrixAt(hx - 0.3, B + 0.45, hz, ry)
    .multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)));
}

function crocodile(mb, x, y, z, ry) {
  mb.addBox('darkStone', 1.9, 0.34, 0.52, x, y + 0.3, z, ry, 1.2);
  const [sx, sz] = localToWorld(x, z, ry, 1.15, 0);
  mb.addBox('darkStone', 0.78, 0.24, 0.34, sx, y + 0.24, sz, ry, 1.0);
  const [tx, tz] = localToWorld(x, z, ry, -1.35, 0);
  mb.addBox('darkStone', 0.9, 0.16, 0.2, tx, y + 0.22, tz, ry + 0.3, 1.0);
  for (const [lx, lz] of [[0.6, -0.3], [0.6, 0.3], [-0.5, -0.3], [-0.5, 0.3]]) {
    const [px, pz] = localToWorld(x, z, ry, lx, lz);
    mb.addBox('darkStone', 0.18, 0.24, 0.18, px, y + 0.1, pz, ry, 0.8);
  }
  for (let i = 0; i < 4; i++) {
    const [px, pz] = localToWorld(x, z, ry, 0.35 - i * 0.32, 0);
    mb.addGeo('darkStone', new THREE.ConeGeometry(0.1, 0.18, 4), matrixAt(px, y + 0.52, pz, ry));
  }
}

function hillSteps(mb, ax, az, bx, bz, count = 46) {
  const dx = bx - ax, dz = bz - az;
  const len = Math.hypot(dx, dz);
  const ry = Math.atan2(dx, dz);
  const [nx, nz] = [dz / len, -dx / len];
  // flat, level treads climbing a straight flight (quantised, so the
  // risers read as real steps instead of a smooth ramp)
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const x = ax + dx * t;
    const z = az + dz * t;
    // quantise to a riser height so the flight reads as steps, not a ramp
    const ground = heightAt(x, z);
    const top = Math.ceil((ground + 0.12) / 0.3) * 0.3 + 0.06;
    const h = 2.2;
    mb.addBox('sandstone', 3.3, h, len / count + 0.16, x, top - h / 2, z, ry, 1.7);
  }
  // sloped cheek walls that follow the flight
  const segs = 6;
  for (let s = 0; s < segs; s++) {
    const t0 = s / segs, t1 = (s + 1) / segs;
    const x0 = ax + dx * t0, z0 = az + dz * t0;
    const x1 = ax + dx * t1, z1 = az + dz * t1;
    const y0 = heightAt(x0, z0), y1 = heightAt(x1, z1);
    const hlen = Math.hypot(x1 - x0, z1 - z0);
    const segLen = Math.hypot(hlen, y1 - y0) + 0.45;
    const rx = -Math.atan2(y1 - y0, hlen);
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, my = (y0 + y1) / 2;
    for (const side of [-1, 1]) {
      const px = mx + nx * side * 1.95;
      const pz = mz + nz * side * 1.95;
      mb.addGeo('laterite', boxGeo(0.7, 1.05, segLen, 1.6), matrixAt(px, my + 0.55, pz, ry, rx));
    }
  }
  // landing at the head of the flight
  const lx = ax + dx, lz = az + dz;
  mb.addBox('stoneFloor', 5.4, 0.5, 5.0, lx, heightAt(lx, lz) + 0.2, lz, ry, 2.0);
  // lamps up the flight
  for (let i = 1; i < 6; i++) {
    const t = i / 6;
    const x = ax + dx * t + nx * 2.4;
    const z = az + dz * t + nz * 2.4;
    const y = heightAt(x, z);
    mb.addBox('stoneFloor', 0.5, 2.4, 0.5, x, y + 1.2, z, 0, 1.2);
    mb.addBox('stoneFloor', 0.8, 0.24, 0.8, x, y + 2.5, z, 0, 1.0);
    mb.addGeo('brass', new THREE.CylinderGeometry(0.22, 0.26, 0.34, 8), matrixAt(x, y + 2.8, z, 0));
  }
}

function stream(mb, pts) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[i + 1];
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    const y = heightAt(x, z);
    const ry = Math.atan2(x1 - x0, z1 - z0);
    const d = Math.hypot(x1 - x0, z1 - z0);
    mb.addBox('water', 1.1, 0.08, d + 0.4, x, y + 0.06, z, ry, 1.2);
    if (i % 2 === 0) mb.addGeo('darkStone', new THREE.IcosahedronGeometry(0.55, 0), matrixAt(x + 0.9, y + 0.2, z, i));
  }
  const [px, pz] = pts[pts.length - 1];
  const py = heightAt(px, pz);
  mb.addGeo('water', new THREE.CircleGeometry(3.0, 18), matrixAt(px, py + 0.09, pz, 0, -Math.PI / 2));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    mb.addGeo('darkStone', new THREE.IcosahedronGeometry(0.7 + (i % 3) * 0.3, 0),
      matrixAt(px + Math.cos(a) * 3.3, py + 0.25, pz + Math.sin(a) * 3.3, a));
  }
}

export function buildTrungareshwar(scene, ctx) {
  const { materials, colliders } = ctx;
  const mb = new MeshBuilder(materials, colliders);
  const flags = [];

  const Y0 = heightAt(CX, CZ);
  const FL = Y0 + 0.55; // paved terrace level

  /* ------------------------- terrace ------------------------------- */
  mb.addBox('sandstone', 28, 2.0, 23, CX, FL - 1.0, CZ, 0, 3.4);
  mb.collide(CX, CZ, 28, 23, 0, 0, FL + 0.2);

  // approach steps from the west
  for (let i = 0; i < 3; i++) {
    mb.addBox('stoneFloor', 5.2 - i * 0.5, 0.32, 1.3, CX - 14.6 - i * 0.55, FL - 0.7 + i * 0.22, CZ, 0, 2.0);
  }

  /* ------------------------ compound wall -------------------------- */
  const wallY = FL + 0.2;
  const wall = (x, z, w, d) => {
    mb.addBox('white', w, 0.95, d, x, wallY + 0.47, z, 0, 2.2);
    mb.addBox('plasterWarm', w + 0.24, 0.14, d + 0.24, x, wallY + 0.99, z, 0, 1.6);
    mb.collide(x, z, w, d, 0, 0.1);
  };
  wall(CX, CZ - 11.5, 28, 0.55);
  wall(CX, CZ + 11.5, 28, 0.55);
  wall(CX + 14, CZ, 0.55, 23);
  wall(CX - 14, CZ + 7.6, 0.55, 7.8);
  wall(CX - 14, CZ - 7.6, 0.55, 7.8);

  // torana gateway
  for (const side of [-1, 1]) {
    const gz = CZ + side * 3.3;
    mb.addBox('sandstone', 1.3, 3.8, 1.3, CX - 14, wallY + 1.9, gz, 0, 1.8);
    mb.addBox('white', 1.55, 0.3, 1.55, CX - 14, wallY + 3.95, gz, 0, 1.4);
    mb.collide(CX - 14, gz, 1.4, 1.4, 0, 0.05);
  }
  mb.addBox('sandstone', 1.5, 0.7, 8.2, CX - 14, wallY + 4.35, CZ, 0, 1.8);
  mb.addBox('red', 1.6, 0.28, 8.4, CX - 14, wallY + 4.8, CZ, 0, 1.4);
  mb.addBox('gold', 0.9, 0.72, 0.9, CX - 14, wallY + 5.3, CZ, 0, 1.2);
  for (let i = 0; i < 7; i++) {
    const gz = CZ - 3.4 + i * 1.15;
    mb.addGeo('gold', new THREE.ConeGeometry(0.12, 0.45, 6), matrixAt(CX - 14, wallY + 5.0, gz, 0));
  }

  /* ------------------------- main shrine --------------------------- */
  const SX = CX + 4.2, SZ = CZ - 1.5;
  mb.addBox('sandstone', 9.4, 1.0, 9.4, SX, FL + 0.5, SZ, 0, 2.6);
  const S = FL + 1.0;
  for (let i = 0; i < 3; i++) {
    mb.addBox('stoneFloor', 4.6 - i * 0.4, 0.3, 1.2, SX - 5.2 - i * 0.5, FL + 0.15 + i * 0.28, SZ, 0, 1.8);
  }
  // sanctum walls, with the west doorway left open
  mb.addBox('white', 6.6, 5.0, 0.5, SX, S + 2.5, SZ - 3.05, 0, 2.8);
  mb.addBox('white', 6.6, 5.0, 0.5, SX, S + 2.5, SZ + 3.05, 0, 2.8);
  mb.addBox('white', 0.5, 5.0, 5.6, SX + 3.05, S + 2.5, SZ, 0, 2.8);
  for (const side of [-1, 1]) {
    mb.addBox('white', 0.5, 5.0, 2.05, SX - 3.05, S + 2.5, SZ + side * 1.9, 0, 2.8);
  }
  mb.addBox('white', 0.5, 1.55, 1.75, SX - 3.05, S + 4.2, SZ, 0, 2.6);
  // interior: marble floor, lime ceiling, silver-plated door frame
  mb.addBox('marble', 5.5, 0.12, 5.5, SX, S + 0.06, SZ, 0, 1.5);
  mb.addBox('white', 5.6, 0.24, 5.6, SX, S + 4.85, SZ, 0, 1.8);
  for (const side of [-1, 1]) {
    mb.addBox('silver', 0.18, 2.9, 0.2, SX - 3.2, S + 1.5, SZ + side * 0.95, 0, 0.8);
  }
  mb.addBox('silver', 0.26, 0.24, 2.1, SX - 3.2, S + 2.95, SZ, 0, 0.8);
  // the lingam, brass naga, bilva leaves and the dripping vessel
  shivling(mb, SX, S + 0.13, SZ, { s: 0.95, drip: true, dripY: 1.35 });
  // Devi shrine with a lit diya in the north-east corner
  niche(mb, SX + 2.25, S + 0.95, SZ - 2.55, Math.PI, 1.0, 1.5);
  mb.addBox('saffronDeep', 0.55, 0.85, 0.35, SX + 2.25, S + 1.32, SZ - 2.55, Math.PI, 0.8);
  mb.addGeo('saffron', new THREE.SphereGeometry(0.14, 8, 6), matrixAt(SX + 2.25, S + 1.85, SZ - 2.55, 0));
  mb.addGeo('gold', new THREE.ConeGeometry(0.2, 0.32, 8), matrixAt(SX + 2.25, S + 2.06, SZ - 2.55, 0));
  brassLamp(mb, SX + 1.5, S + 0.12, SZ - 2.7);
  brassLamp(mb, SX - 2.0, S + 0.12, SZ + 2.0);
  templeBell(mb, SX - 2.4, S + 3.0, SZ - 1.5, 0.6);
  mb.addBox('cloth', 1.9, 0.5, 0.1, SX - 3.28, S + 3.05, SZ, 0, 1.0);
  mb.addBox('sandstone', 7.1, 0.6, 7.1, SX, S + 0.3, SZ, 0, 2.4);
  mb.addBox('plasterWarm', 7.2, 0.36, 7.2, SX, S + 5.02, SZ, 0, 2.2);
  mb.addBox('white', 7.0, 0.22, 7.0, SX, S + 5.3, SZ, 0, 1.8);
  // dome and finials
  mb.addCyl('white', 3.55, 3.75, 1.15, 22, SX, S + 5.95, SZ);
  mb.addGeo('white', new THREE.SphereGeometry(3.72, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    matrixAt(SX, S + 6.5, SZ, 0));
  mb.addCyl('gold', 0.16, 0.36, 1.2, 10, SX, S + 10.55, SZ);
  trishul(mb, SX, S + 10.9, SZ, 1.7);
  // door, frame and lamps
  mb.addBox('wood', 0.3, 3.1, 1.9, SX - 3.36, S + 1.55, SZ, 0, 1.6);
  mb.addBox('gold', 0.42, 0.28, 2.7, SX - 3.4, S + 3.25, SZ, 0, 1.2);
  for (const side of [-1, 1]) {
    mb.addBox('gold', 0.16, 3.1, 0.22, SX - 3.4, S + 1.55, SZ + side * 1.12, 0, 1.0);
    mb.addGeo('brass', new THREE.SphereGeometry(0.2, 8, 6), matrixAt(SX - 3.5, S + 1.9, SZ + side * 1.55, 0));
  }
  // niches with small deities on the flanks
  for (const side of [-1, 1]) {
    mb.addBox('gold', 0.14, 1.1, 0.7, SX - 3.4, S + 2.4, SZ + side * 2.35, 0, 0.9);
  }
  mb.collide(SX, SZ, 9.4, 9.4, 0, 0, S);
  mb.collide(SX, SZ - 3.05, 6.8, 0.9);
  mb.collide(SX, SZ + 3.05, 6.8, 0.9);
  mb.collide(SX + 3.05, SZ, 0.9, 6.8);
  mb.collide(SX - 3.05, SZ - 1.9, 0.9, 2.1);
  mb.collide(SX - 3.05, SZ + 1.9, 0.9, 2.1);

  /* --------------------------- mandapa ----------------------------- */
  const MX = SX - 6.7, MZ = SZ;
  const MF = FL + 0.5;
  mb.addBox('sandstone', 8.6, 0.9, 8.6, MX, MF - 0.45, MZ, 0, 2.6);
  mb.collide(MX, MZ, 8.6, 8.6, 0, 0, MF);
  const pillarY = MF + 1.75;
  for (const dx of [-3.0, 3.0]) {
    for (const dz of [-3.0, 3.0]) {
      mb.addGeo('sandstone', new THREE.CylinderGeometry(0.3, 0.36, 3.5, 10), matrixAt(MX + dx, pillarY, MZ + dz, 0));
      mb.addBox('white', 0.9, 0.2, 0.9, MX + dx, MF + 3.55, MZ + dz, 0, 1.2);
      mb.addBox('white', 0.95, 0.18, 0.95, MX + dx, MF + 0.15, MZ + dz, 0, 1.2);
    }
  }
  mb.addBox('sandstone', 9.4, 0.45, 9.4, MX, MF + 3.85, MZ, 0, 2.4);
  mb.addBox('plasterWarm', 8.0, 0.36, 8.0, MX, MF + 4.25, MZ, 0, 2.0);
  mb.addBox('sandstone', 5.6, 0.34, 5.6, MX, MF + 4.6, MZ, 0, 1.8);
  mb.addBox('white', 3.0, 0.28, 3.0, MX, MF + 4.9, MZ, 0, 1.4);
  mb.addGeo('gold', new THREE.SphereGeometry(0.42, 10, 8), matrixAt(MX, MF + 5.35, MZ, 0));
  trishul(mb, MX, MF + 5.6, MZ, 0.75);
  bell(mb, MX, MF + 3.4, MZ, 1.2);
  // lamps and offerings in the mandapa
  for (const side of [-1, 1]) {
    brassLamp(mb, MX - 2.4, MF + 0.02, MZ + side * 2.2, 1.1);
    brassLamp(mb, MX + 2.4, MF + 0.02, MZ + side * 2.2, 1.1);
  }
  mb.addBox('marble', 3.2, 0.14, 1.1, MX + 0.4, MF + 0.07, MZ, 0, 1.2);
  brassLamp(mb, MX + 0.4, MF + 0.12, MZ, 0.9);
  mb.addBox('saffron', 0.5, 0.12, 2.6, MX - 2.9, MF + 0.08, MZ, 0, 0.9);
  // saffron cloth swags
  for (const side of [-1, 1]) {
    mb.addBox('cloth', 6.0, 0.5, 0.12, MX, MF + 3.4, MZ + side * 3.0, 0, 1.2);
  }

  /* ---------------------------- Nandi ------------------------------ */
  nandi(mb, CX - 7.2, FL + 0.2, CZ + 7.3, Math.PI * 0.36);

  /* --------------------------- Ram Kund ---------------------------- */
  const KX = CX + 8.4, KZ = CZ + 7.2;
  const KW = 9.2, KD = 8.2;
  mb.addBox('sandstone', KW, 1.3, 0.7, KX, FL + 0.85, KZ - KD / 2, 0, 2.2);
  mb.addBox('sandstone', KW, 1.3, 0.7, KX, FL + 0.85, KZ + KD / 2, 0, 2.2);
  mb.addBox('sandstone', 0.7, 1.3, KD, KX - KW / 2, FL + 0.85, KZ, 0, 2.2);
  mb.addBox('sandstone', 0.7, 1.3, KD, KX + KW / 2, FL + 0.85, KZ, 0, 2.2);
  mb.addBox('stoneFloor', KW - 1.0, 0.6, KD - 1.0, KX, FL + 1.35, KZ, 0, 2.2);
  mb.addGeo('water', new THREE.CircleGeometry(3.4, 20), matrixAt(KX, FL + 1.68, KZ, 0, -Math.PI / 2));
  // descending ghats on the west side
  for (let i = 0; i < 3; i++) {
    mb.addBox('stoneFloor', 1.2, 0.28, KW - 2.2, KX - KW / 2 + 1.4 + i * 1.1, FL + 1.5 - i * 0.24, KZ, 0, 1.8);
  }
  // corner shrines
  for (const dx of [-1, 1]) {
    const [px, pz] = [KX + dx * (KW / 2 + 0.5), KZ + KD / 2 + 0.6];
    mb.addBox('white', 0.7, 1.5, 0.7, px, FL + 1.05, pz, 0, 1.2);
    mb.addBox('red', 0.5, 0.3, 0.5, px, FL + 1.9, pz, 0, 1.0);
  }
  mb.collide(KX, KZ, KW + 0.6, KD + 0.6, 0, 0, FL + 1.3);

  /* ------------------- Khodiyar Mata shrine ------------------------ */
  const HX = CX - 8.2, HZ = CZ + 9.3;
  mb.addBox('stoneFloor', 5.6, 0.5, 5.6, HX, FL + 0.45, HZ, 0, 2.2);
  mb.addBox('red', 4.4, 3.2, 4.0, HX, FL + 2.3, HZ, 0, 2.4);
  mb.addBox('white', 4.7, 0.26, 4.3, HX, FL + 3.95, HZ, 0, 1.8);
  mb.addCyl('white', 1.5, 1.65, 0.6, 12, HX, FL + 4.4, HZ);
  mb.addGeo('white', new THREE.SphereGeometry(1.6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    matrixAt(HX, FL + 4.7, HZ, 0));
  trishul(mb, HX, FL + 5.9, HZ, 0.6);
  mb.addBox('wood', 0.25, 2.1, 1.2, HX - 2.22, FL + 1.45, HZ, 0, 1.3);
  // saffron flags on the corners
  for (const dx of [-1, 1]) {
    mb.addCyl('iron', 0.04, 0.05, 2.6, 6, HX + dx * 2.2, FL + 3.9, HZ - 2.1);
    mb.addGeo('cloth', new THREE.PlaneGeometry(1.0, 0.6), matrixAt(HX + dx * 2.2 + 0.5, FL + 4.9, HZ - 2.1, 0.3));
  }
  mb.collide(HX, HZ, 5.0, 4.6, 0, 0.1);
  crocodile(mb, HX + 2.6, FL + 0.25, HZ + 3.2, -0.5);
  mb.collide(HX + 2.6, HZ + 3.2, 2.6, 1.2, -0.5, 0.1);

  /* -------------------------- ashram ------------------------------- */
  const AX = CX + 6.0, AZ = CZ - 9.6;
  mb.addBox('stoneFloor', 12.6, 0.4, 5.4, AX, FL + 0.2, AZ, 0, 2.4);
  mb.addBox('white', 11.6, 3.0, 4.2, AX, FL + 1.9, AZ, 0, 2.8);
  mb.addBox('plasterWarm', 12.0, 0.3, 4.6, AX, FL + 3.55, AZ, 0, 2.2);
  // tiled roof
  for (const dir of [-1, 1]) {
    mb.addGeo('roof', new THREE.BoxGeometry(12.6, 0.24, 3.0),
      matrixAt(AX, FL + 4.1, AZ + dir * 1.35, 0).multiply(new THREE.Matrix4().makeRotationX(dir * 0.32)));
  }
  mb.addGeo('roof', new THREE.CylinderGeometry(0.18, 0.18, 12.8, 8),
    matrixAt(AX, FL + 4.55, AZ, 0).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)));
  for (let i = -2; i <= 2; i++) {
    mb.addBox('wood', 0.9, 2.0, 0.2, AX + i * 2.1, FL + 1.4, AZ + 2.14, 0, 1.3);
    mb.addBox('wood', 0.4, 1.6, 0.16, AX + i * 2.1, FL + 1.2, AZ + 2.3, 0, 1.2);
  }
  mb.collide(AX, AZ, 12.0, 4.6, 0, 0, FL + 3.4);

  /* ---------------------- deepstambh & yard ------------------------ */
  const LX = CX - 11.3, LZ = CZ + 7.4;
  mb.addBox('stoneFloor', 2.0, 0.9, 2.0, LX, FL + 0.65, LZ, 0, 1.8);
  mb.addCyl('sandstone', 0.42, 0.55, 6.4, 10, LX, FL + 4.2, LZ);
  for (let i = 0; i < 6; i++) {
    const s = 1.3 - i * 0.12;
    mb.addBox('sandstone', s, 0.18, s, LX, FL + 2.0 + i * 0.85, LZ, 0, 1.2);
  }
  mb.addGeo('gold', new THREE.SphereGeometry(0.3, 8, 6), matrixAt(LX, FL + 7.5, LZ, 0));
  mb.collide(LX, LZ, 1.6, 1.6, 0, 0.1);

  // planters, tulsi and lamps in the court
  for (const [px, pz] of [[CX - 6, CZ + 2], [CX + 1.5, CZ + 8.6], [CX + 11, CZ - 4], [CX - 4, CZ - 7]]) {
    mb.addCyl('sandstone', 0.7, 0.78, 0.7, 10, px, FL + 0.55, pz);
    mb.addCyl('white', 0.66, 0.66, 0.1, 10, px, FL + 0.92, pz);
    mb.addGeo('leaf', new THREE.IcosahedronGeometry(0.55, 0), matrixAt(px, FL + 1.35, pz, px));
    mb.addGeo('leafDark', new THREE.IcosahedronGeometry(0.36, 0), matrixAt(px + 0.3, FL + 1.1, pz + 0.2, pz));
  }
  for (const side of [-1, 1]) {
    mb.addBox('sandstone', 0.36, 2.2, 0.36, CX - 14.9, FL + 1.2, CZ + side * 3.4, 0, 1.1);
    mb.addGeo('brass', new THREE.CylinderGeometry(0.26, 0.3, 0.4, 8), matrixAt(CX - 14.9, FL + 2.6, CZ + side * 3.4, 0));
  }

  // dhwaja stambha with a saffron flag
  const FX = CX - 5.0, FZ = CZ + 5.2;
  mb.addCyl('gold', 0.12, 0.18, 12.5, 10, FX, FL + 6.25, FZ);
  mb.addBox('gold', 1.3, 0.14, 0.14, FX, FL + 12.1, FZ);
  mb.addBox('stoneFloor', 0.9, 0.6, 0.9, FX, FL + 0.4, FZ, 0, 1.2);
  const flag = makeFlag(0xd8631c);
  flag.position.set(FX, FL + 12.2, FZ);
  flags.push(flag);

  /* --------------------- rocks, trees, spring --------------------- */
  const edge = 21;
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + 0.3;
    const rr = edge + Math.sin(i * 2.7) * 4;
    const x = CX + Math.cos(a) * rr;
    const z = CZ + Math.sin(a) * rr;
    const y = heightAt(x, z);
    const s = 1.0 + (i % 4) * 0.55;
    mb.addGeo('lateriteDark', new THREE.IcosahedronGeometry(s, 0), matrixAt(x, y + s * 0.25, z, a));
  }
  // shade trees on the terrace edge
  for (const [x, z, h] of [[CX + 17.5, CZ - 11, 8], [CX - 16.5, CZ - 7, 7.5], [CX + 15, CZ + 13, 8.5]]) {
    const y = heightAt(x, z);
    mb.addCyl('bark', 0.35, 0.5, h * 0.7, 8, x, y + h * 0.35, z);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      mb.addGeo(i % 2 ? 'leaf' : 'leafDark', new THREE.IcosahedronGeometry(2.3 + (i % 3) * 0.5, 1),
        matrixAt(x + Math.cos(a) * 2.0, y + h * 0.78, z + Math.sin(a) * 2.0, a)
          .multiply(new THREE.Matrix4().makeScale(1.1, 0.8, 1.1)));
    }
  }

  /* -------------------- wooded hill slopes ----------------------- */
  let rs = 91;
  const rnd = () => { rs = (rs * 16807) % 2147483647; return rs / 2147483647; };
  const stairA = [448, 6], stairB = [471, 38];
  const stairDist = (x, z) => {
    const sx = stairB[0] - stairA[0], sz = stairB[1] - stairA[1];
    const l2 = sx * sx + sz * sz;
    let t = ((x - stairA[0]) * sx + (z - stairA[1]) * sz) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(x - (stairA[0] + t * sx), z - (stairA[1] + t * sz));
  };

  let planted = 0, guard = 0;
  while (planted < 36 && guard < 800) {
    guard++;
    const a = rnd() * Math.PI * 2;
    const rad = 25 + rnd() * 30;
    const x = CX + Math.cos(a) * rad;
    const z = CZ + Math.sin(a) * rad;
    if (stairDist(x, z) < 7) continue;
    const y = heightAt(x, z);
    if (y < 3) continue;
    const h = 7 + rnd() * 8;
    mb.addCyl('bark', 0.26, 0.46, h * 0.62, 7, x, y + h * 0.31, z);
    for (let i = 0; i < 5; i++) {
      const ca = (i / 5) * Math.PI * 2 + a;
      mb.addGeo(i % 2 ? 'leaf' : 'leafDark', new THREE.IcosahedronGeometry(1.8 + rnd() * 1.3, 1),
        matrixAt(x + Math.cos(ca) * 1.7, y + h * 0.62 + rnd() * h * 0.18, z + Math.sin(ca) * 1.7, ca)
          .multiply(new THREE.Matrix4().makeScale(1.15, 0.8, 1.15)));
    }
    planted++;
  }
  for (let i = 0; i < 54; i++) {
    const a = rnd() * Math.PI * 2;
    const rad = 20 + rnd() * 28;
    const x = CX + Math.cos(a) * rad;
    const z = CZ + Math.sin(a) * rad;
    if (stairDist(x, z) < 4.5) continue;
    const y = heightAt(x, z);
    mb.addGeo(rnd() > 0.5 ? 'leaf' : 'leafDark', new THREE.IcosahedronGeometry(0.55 + rnd() * 1.0, 0),
      matrixAt(x, y + 0.5, z, a).multiply(new THREE.Matrix4().makeScale(1.35, 0.8, 1.35)));
  }

  // hill steps up from the village lane
  hillSteps(mb, 448, 6, 471, 38);
  // the spring below the terrace
  stream(mb, [[CX - 2, CZ + 13], [CX - 1, CZ + 18], [CX + 1, CZ + 23], [CX + 3, CZ + 28], [CX + 4, CZ + 33]]);

  const group = mb.flush(scene, 'trungareshwar');

  createContactShadows(scene, [
    { x: CX, z: CZ, w: 30, d: 25 },
    { x: HX, z: HZ, w: 7, d: 7 },
    { x: AX, z: AZ, w: 14, d: 7 },
    { x: KX, z: KZ, w: 11, d: 10 },
  ]);

  return { group, flags };
}
