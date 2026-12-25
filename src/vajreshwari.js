import * as THREE from 'three';
import { MeshBuilder, matrixAt, makeFlag, localToWorld, boxGeo } from './build.js';
import { createContactShadows } from './shadows.js';
import { GROUND_Y } from './layout.js';
import {
  deviMurti, tiger, shivling, nandiFigure, brassLamp, templeBell,
  trishulStand, kalash, niche, saintStatue,
} from './details.js';

/* ------------------------------------------------------------------ *
 *  Vajreshwari Devi Mandir — the temple Chimaji Appa raised inside the
 *  fort after the Maratha capture of Bassein in 1739.
 *
 *  Built like a small fort: battlemented enclosure, bastions and a
 *  Nagarkhana gateway. Inside, a pillared sabha mandapa leads to the
 *  Devi's garbhagriha (saffron murti with khadga, gada and trishul,
 *  with her tiger vahana), a second domed sanctum holds Ganesh,
 *  Bhairava, Hanuman and Morbadevi, and a separate Nageshwar shrine
 *  with a Shivling and Nandi stands beside the Nagesh Mahatirtha tank.
 * ------------------------------------------------------------------ */

const Y = GROUND_Y;
const CX = -96;
const CZ = 176;
const HALF_X = 19;
const HALF_Z = 15;
const COURT = Y + 0.5;

/* ------------------------------ helpers ---------------------------- */

function shikharaTower(mb, x, y, z, size = 7, tiers = 7) {
  // a gently curving tower rather than a straight staircase
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const s = size * (1 - t * 0.46) * (1 - Math.pow(t, 2.6) * 0.28);
    const h = (size * 0.82) / tiers;
    mb.addBox('sandstone', s, h * 1.04, s, x, y + h * (i + 0.5), z, 0, 2.2);
    // shallow vertical ribs instead of horizontal bands
    if (t < 0.9) {
      for (const dx of [-0.3, -0.1, 0.1, 0.3]) {
        mb.addBox('plasterWarm', s * 0.055, h * 0.98, s + 0.05,
          x + dx * s, y + h * (i + 0.5), z, 0, 1.3);
      }
    }
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      mb.addBox('sandstone', s * 0.19, h * 0.72, s * 0.19,
        x + dx * s * 0.47, y + h * (i + 0.5), z + dz * s * 0.47, 0, 1.6);
    }
  }
  const top = y + size * 0.82;
  // amalaka disc and kalash finial
  mb.addGeo('white', new THREE.CylinderGeometry(size * 0.33, size * 0.4, 0.32, 16), matrixAt(x, top + 0.16, z, 0));
  mb.addGeo('white', new THREE.SphereGeometry(size * 0.25, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    matrixAt(x, top + 0.32, z, 0));
  kalash(mb, x, top + 0.45, z, size / 8);
  return top + 1.3;
}

function crenellate(mb, x, z, len, ry, yTop) {
  const n = Math.max(2, Math.round(len / 1.5));
  for (let i = 0; i < n; i++) {
    const [px, pz] = localToWorld(x, z, ry, (i / (n - 1) - 0.5) * (len - 1.0), 0);
    mb.addBox('plasterWarm', 0.85, 0.7, 0.75, px, yTop + 0.35, pz, ry, 1.3);
  }
}

function bastion(mb, x, z, r, h) {
  mb.addCyl('plasterWarm', r * 0.9, r, h, 14, x, Y + h / 2, z);
  mb.addCyl('white', r * 1.04, r * 0.98, 0.22, 14, x, Y + h + 0.11, z);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    mb.addBox('plasterWarm', 0.6, 0.62, 0.42,
      x + Math.cos(a) * r * 0.92, Y + h + 0.5, z + Math.sin(a) * r * 0.92, -a, 1.2);
  }
  mb.collide(x, z, r * 2.1, r * 2.1, 0, 0.1);
}

/** Small subsidiary murti on a pedestal. */
function minorMurti(mb, x, y, z, ry, o = {}) {
  const s = o.s || 1;
  const mat = o.mat || 'darkStone';
  mb.addBox('sandstone', 0.9 * s, 0.3 * s, 0.7 * s, x, y + 0.15 * s, z, ry, 0.9);
  mb.addBox('gold', 0.96 * s, 0.06 * s, 0.76 * s, x, y + 0.31 * s, z, ry, 0.8);
  mb.addBox(mat, 0.52 * s, 0.7 * s, 0.36 * s, x, y + 0.7 * s, z, ry, 0.8);
  mb.addGeo(mat, new THREE.SphereGeometry(0.17 * s, 10, 8), matrixAt(x, y + 1.15 * s, z, ry));
  // crown / turban
  mb.addGeo(o.crownMat || 'gold', new THREE.ConeGeometry(0.2 * s, 0.34 * s, 8), matrixAt(x, y + 1.35 * s, z, ry));
  if (o.moustache) {
    mb.addBox('white', 0.3 * s, 0.06 * s, 0.06 * s, x, y + 1.08 * s, localToWorld(x, z, ry, 0, -0.17 * s)[1], ry, 0.5);
  }
  if (o.turban) {
    mb.addGeo('saffron', new THREE.SphereGeometry(0.24 * s, 10, 8), matrixAt(x, y + 1.3 * s, z, ry));
    mb.addGeo('gold', new THREE.ConeGeometry(0.1 * s, 0.3 * s, 6), matrixAt(x, y + 1.55 * s, z, ry));
  }
  for (const side of [-1, 1]) {
    const [ax, az] = localToWorld(x, z, ry, side * 0.3 * s, 0);
    mb.addBox(mat, 0.13 * s, 0.5 * s, 0.16 * s, ax, y + 0.72 * s, az, ry, 0.6);
  }
}

/* ------------------------------- build ----------------------------- */

export function buildVajreshwari(scene, ctx) {
  const { materials, colliders } = ctx;
  const mb = new MeshBuilder(materials, colliders);
  const flags = [];

  /* ------------------------- paved court -------------------------- */
  mb.addBox('stoneFloor', HALF_X * 2, 0.5, HALF_Z * 2, CX, Y + 0.25, CZ, 0, 3.0);
  mb.addBox('marble', 3.4, 0.06, 26, CX, COURT + 0.03, CZ, 0, 1.6);

  /* ----------------------- enclosure walls ------------------------ */
  const WH = 3.4, WT = 0.9;
  const wy = Y + WH / 2;
  // north + south
  mb.addBox('plasterWarm', HALF_X * 2, WH, WT, CX, wy, CZ - HALF_Z, 0, 2.8);
  mb.addBox('plasterWarm', HALF_X * 2, WH, WT, CX, wy, CZ + HALF_Z, 0, 2.8);
  mb.addBox('white', HALF_X * 2 + 0.3, 0.18, WT + 0.3, CX, Y + WH + 0.09, CZ - HALF_Z, 0, 1.8);
  mb.addBox('white', HALF_X * 2 + 0.3, 0.18, WT + 0.3, CX, Y + WH + 0.09, CZ + HALF_Z, 0, 1.8);
  crenellate(mb, CX, CZ - HALF_Z, HALF_X * 2, 0, Y + WH + 0.18);
  crenellate(mb, CX, CZ + HALF_Z, HALF_X * 2, 0, Y + WH + 0.18);
  mb.collide(CX, CZ - HALF_Z, HALF_X * 2, WT + 0.4, 0, 0.1);
  mb.collide(CX, CZ + HALF_Z, HALF_X * 2, WT + 0.4, 0, 0.1);
  // east wall
  mb.addBox('plasterWarm', WT, WH, HALF_Z * 2, CX + HALF_X, wy, CZ, 0, 2.8);
  mb.addBox('white', WT + 0.3, 0.18, HALF_Z * 2 + 0.3, CX + HALF_X, Y + WH + 0.09, CZ, 0, 1.8);
  crenellate(mb, CX + HALF_X, CZ, HALF_Z * 2, Math.PI / 2, Y + WH + 0.18);
  mb.collide(CX + HALF_X, CZ, WT + 0.4, HALF_Z * 2, 0, 0.1);
  // west wall, split by the gateway
  for (const side of [-1, 1]) {
    const segLen = HALF_Z - 3.6;
    mb.addBox('plasterWarm', WT, WH, segLen, CX - HALF_X, wy, CZ + side * (3.6 + segLen / 2), 0, 2.8);
    mb.addBox('white', WT + 0.3, 0.18, segLen, CX - HALF_X, Y + WH + 0.09, CZ + side * (3.6 + segLen / 2), 0, 1.8);
    crenellate(mb, CX - HALF_X, CZ + side * (3.6 + segLen / 2), segLen, Math.PI / 2, Y + WH + 0.18);
    mb.collide(CX - HALF_X, CZ + side * (3.6 + segLen / 2), WT + 0.4, segLen, 0, 0.1);
  }
  // corner bastions
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    bastion(mb, CX + sx * (HALF_X - 0.4), CZ + sz * (HALF_Z - 0.4), 2.5, WH + 1.1);
  }

  /* ---------------------- Nagarkhana gateway ---------------------- */
  const GX = CX - HALF_X;
  // threshold platform and steps down to the lane
  mb.addBox('stoneFloor', 9, 0.8, 8.4, GX + 0.4, Y + 0.4, CZ, 0, 2.0);
  mb.collide(GX + 0.4, CZ, 9, 8.4, 0, 0, Y + 0.8);
  for (let i = 0; i < 3; i++) {
    mb.addBox('sandstone', 7.4 - i * 0.3, 0.24, 1.1, GX - 4.0 - i * 0.95, Y + 0.66 - i * 0.24, CZ, 0, 1.8);
    mb.collide(GX - 4.0 - i * 0.95, CZ, 7.4 - i * 0.3, 1.3, 0, 0.05, Y + 0.66 - i * 0.24);
  }
  // golden Kurma (tortoise) on the middle step, as at Vajreshwari
  mb.addGeo('gold', new THREE.SphereGeometry(0.42, 12, 8), matrixAt(GX - 5.0, Y + 0.62, CZ + 2.6, 0)
    .multiply(new THREE.Matrix4().makeScale(1.35, 0.55, 1.0)));
  mb.addGeo('gold', new THREE.SphereGeometry(0.16, 8, 6), matrixAt(GX - 4.5, Y + 0.6, CZ + 2.6, 0));
  for (let i = 0; i < 4; i++) {
    mb.addGeo('gold', new THREE.ConeGeometry(0.08, 0.14, 4),
      matrixAt(GX - 5.2 + (i % 2) * 0.5, Y + 0.55, CZ + 2.6 + (i < 2 ? -0.28 : 0.28), 0));
  }
  // gate piers, arch and doors
  for (const side of [-1, 1]) {
    mb.addBox('plasterWarm', 2.2, 6.4, 2.2, GX, Y + 3.2, CZ + side * 3.4, 0, 2.6);
    mb.addBox('white', 2.7, 0.3, 2.7, GX, Y + 6.55, CZ + side * 3.4, 0, 1.8);
    mb.addBox('wood', 0.24, 3.0, 2.0, GX - 1.15, Y + 1.9, CZ + side * 1.35, 0, 1.4);
    mb.addBox('gold', 0.1, 2.4, 1.8, GX - 1.28, Y + 1.9, CZ + side * 1.35, 0, 1.0);
    mb.collide(GX, CZ + side * 3.4, 2.6, 2.6, 0, 0.1);
  }
  const gateArch = new THREE.Shape();
  gateArch.absarc(0, 0, 3.1, Math.PI, 0, false);
  gateArch.lineTo(3.1, -0.6); gateArch.lineTo(-3.1, -0.6); gateArch.closePath();
  mb.addGeo('plasterWarm', new THREE.ExtrudeGeometry(gateArch, { depth: 2.2, bevelEnabled: false, curveSegments: 16 }),
    matrixAt(GX, Y + 5.2, CZ, Math.PI / 2));
  // drum house storey with balcony and dome
  mb.addBox('plasterWarm', 8.4, 3.0, 7.4, GX, Y + 8.0, CZ, 0, 2.6);
  mb.addBox('white', 9.0, 0.3, 8.0, GX, Y + 9.6, CZ, 0, 1.8);
  for (let i = 0; i < 3; i++) {
    mb.addGeo('plasterWarm', new THREE.CylinderGeometry(0.24, 0.24, 2.2, 8),
      matrixAt(GX - 4.3, Y + 8.0, CZ - 2.2 + i * 2.2, 0));
  }
  mb.addBox('wood', 0.3, 1.2, 6.2, GX - 4.4, Y + 8.2, CZ, 0, 1.2);
  mb.addCyl('white', 2.9, 3.1, 0.8, 18, GX, Y + 10.15, CZ);
  mb.addGeo('white', new THREE.SphereGeometry(3.05, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    matrixAt(GX, Y + 10.55, CZ, 0));
  kalash(mb, GX, Y + 13.3, CZ, 0.85);
  for (const side of [-1, 1]) {
    mb.addBox('sandstone', 0.5, 1.5, 0.5, GX - 3.6, Y + 8.4, CZ + side * 2.6, 0, 1.1);
    mb.addGeo('brass', new THREE.CylinderGeometry(0.24, 0.28, 0.4, 8), matrixAt(GX - 3.6, Y + 9.3, CZ + side * 2.6, 0));
  }

  /* --------------------- raised jagati platform -------------------- */
  const PLX = CX - 1.0, PLZ = CZ - 2.0;
  const PW = 25, PD = 17;
  const PT = Y + 1.15;
  mb.addBox('stoneFloor', PW, 1.15, PD, PLX, Y + 0.575, PLZ, 0, 2.6);
  mb.addBox('marble', PW + 0.4, 0.14, PD + 0.4, PLX, PT + 0.07, PLZ, 0, 1.8);
  mb.collide(PLX, PLZ, PW, PD, 0, 0, PT);
  // five steps up from the court, west side
  for (let i = 0; i < 5; i++) {
    const y = Y + 0.23 + i * 0.23;
    mb.addBox('sandstone', 6.4, 0.23, 1.0, PLX - PW / 2 - 0.55 - i * 0.95, y, PLZ + 1.0, 0, 1.8);
    mb.collide(PLX - PW / 2 - 0.55 - i * 0.95, PLZ + 1.0, 6.4, 1.2, 0, 0.05, y + 0.11);
  }
  for (const side of [-1, 1]) {
    mb.addBox('plasterWarm', 1.0, 1.5, 1.0, PLX - PW / 2 - 4.4, PT + 0.4, PLZ + 1.0 + side * 3.4, 0, 1.6);
    mb.addBox('gold', 0.7, 0.5, 0.7, PLX - PW / 2 - 4.4, PT + 1.35, PLZ + 1.0 + side * 3.4, 0, 1.0);
  }

  /* ------------------------ sabha mandapa -------------------------- */
  const MX = CX - 7.5, MZ = CZ - 2.0;
  const MW = 11, MD = 10;
  mb.addBox('marble', MW - 1.0, 0.1, MD - 1.0, MX, PT + 0.16, MZ, 0, 1.6);
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      const px = MX - MW / 2 + 0.65 + i * ((MW - 1.3) / 3);
      const pz = MZ - MD / 2 + 0.65 + j * ((MD - 1.3) / 3);
      mb.addCyl('sandstone', 0.3, 0.38, 3.9, 10, px, PT + 1.95, pz);
      mb.addBox('white', 0.9, 0.2, 0.9, px, PT + 3.98, pz, 0, 1.1);
      mb.addBox('white', 0.95, 0.22, 0.95, px, PT + 0.11, pz, 0, 1.1);
      mb.collide(px, pz, 1.0, 1.0, 0, 0.05);
    }
  }
  // carved beams and tiered roof with a dome
  mb.addBox('sandstone', MW + 1.4, 0.42, MD + 1.4, MX, PT + 4.3, MZ, 0, 2.2);
  mb.addBox('plasterWarm', MW + 0.6, 0.34, MD + 0.6, MX, PT + 4.68, MZ, 0, 1.6);
  mb.addBox('sandstone', MW - 2.4, 0.3, MD - 2.4, MX, PT + 4.98, MZ, 0, 1.4);
  mb.addCyl('white', 2.1, 2.4, 0.7, 16, MX, PT + 5.5, MZ);
  mb.addGeo('white', new THREE.SphereGeometry(2.3, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    matrixAt(MX, PT + 5.85, MZ, 0));
  kalash(mb, MX, PT + 7.9, MZ, 0.7);
  // the great bell (ghanta) and lamps
  templeBell(mb, MX, PT + 3.3, MZ, 1.5);
  for (const side of [-1, 1]) {
    brassLamp(mb, MX - 4.2, PT + 0.15, MZ + side * 3.4, 1.2);
    brassLamp(mb, MX + 4.2, PT + 0.15, MZ + side * 3.4, 1.2);
    mb.addBox('cloth', MW - 1.6, 0.55, 0.12, MX, PT + 3.75, MZ + side * 4.2, 0, 1.2);
  }
  mb.addBox('marble', 3.6, 0.16, 1.2, MX - 1.5, PT + 0.2, MZ + 3.0, 0, 1.2);
  mb.addGeo('brass', new THREE.CylinderGeometry(0.5, 0.42, 0.1, 14), matrixAt(MX - 1.5, PT + 0.32, MZ + 3.0, 0));

  /* ---------------------- Devi garbhagriha ------------------------ */
  const DX = CX + 8.0, DZ = CZ - 2.0;
  const DS = 7.4;
  // antarala (vestibule) connecting mandapa and sanctum
  for (const side of [-1, 1]) {
    mb.addBox('sandstone', 6.6, 3.6, 0.8, MX + MW / 2 + 3.1, PT + 1.8, MZ + side * 2.4, 0, 2.4);
    mb.collide(MX + MW / 2 + 3.1, MZ + side * 2.4, 6.6, 1.1);
  }
  mb.addBox('sandstone', 6.6, 0.7, 5.6, MX + MW / 2 + 3.1, PT + 3.95, MZ, 0, 2.2);
  mb.addBox('marble', 6.4, 0.12, 5.0, MX + MW / 2 + 3.1, PT + 0.14, MZ, 0, 1.6);
  // sanctum walls with the west doorway
  const sy = PT + 2.6;
  mb.addBox('sandstone', DS, 5.2, 0.75, DX, sy, DZ - DS / 2, 0, 2.6);
  mb.addBox('sandstone', DS, 5.2, 0.75, DX, sy, DZ + DS / 2, 0, 2.6);
  mb.addBox('sandstone', 0.75, 5.2, DS - 1.5, DX + DS / 2, sy, DZ, 0, 2.6);
  for (const side of [-1, 1]) {
    mb.addBox('sandstone', 0.75, 5.2, 2.3, DX - DS / 2, sy, DZ + side * 2.55, 0, 2.6);
    mb.collide(DX - DS / 2, DZ + side * 2.55, 1.1, 2.6, 0, 0.05);
  }
  mb.addBox('sandstone', 0.75, 2.0, 2.8, DX - DS / 2, PT + 4.2, DZ, 0, 2.4);
  mb.addBox('white', DS + 0.6, 0.34, DS + 0.6, DX, PT + 5.35, DZ, 0, 1.8);
  shikharaTower(mb, DX, PT + 5.5, DZ, DS + 0.3, 8);
  // silver door frame, threshold and hanging bell
  for (const side of [-1, 1]) {
    mb.addBox('silver', 0.2, 3.4, 0.26, DX - DS / 2 - 0.1, PT + 1.85, DZ + side * 1.15, 0, 0.9);
  }
  mb.addBox('silver', 0.3, 0.3, 2.7, DX - DS / 2 - 0.1, PT + 3.55, DZ, 0, 0.9);
  mb.addBox('gold', 0.42, 0.16, 2.9, DX - DS / 2 - 0.1, PT + 3.8, DZ, 0, 0.8);
  mb.addBox('marble', 5.8, 0.14, 5.8, DX, PT + 0.2, DZ, 0, 1.6);
  mb.addBox('red', 1.4, 0.06, 4.6, DX - 1.7, PT + 0.28, DZ, 0, 1.0);
  mb.addBox('gold', 1.5, 0.04, 0.16, DX - 1.7, PT + 0.32, DZ - 2.2, 0, 0.8);
  mb.addBox('white', 5.8, 0.3, 5.8, DX, PT + 5.0, DZ, 0, 1.8);
  // lime-washed lining so the sanctum reads bright inside
  mb.addBox('white', 6.7, 4.4, 0.1, DX, PT + 2.55, DZ - 3.25, 0, 2.0);
  mb.addBox('white', 6.7, 4.4, 0.1, DX, PT + 2.55, DZ + 3.25, 0, 2.0);
  mb.addBox('white', 0.1, 4.4, 6.7, DX + 3.25, PT + 2.55, DZ, 0, 2.0);
  mb.addBox('gold', 6.8, 0.12, 0.16, DX, PT + 4.4, DZ - 3.3, 0, 1.2);
  mb.addBox('gold', 6.8, 0.12, 0.16, DX, PT + 4.4, DZ + 3.3, 0, 1.2);
  templeBell(mb, DX - 2.3, PT + 4.0, DZ, 0.75);
  // Vajreshwari Devi, tiger vahana, attendants and offerings
  deviMurti(mb, DX + 0.2, PT + 0.27, DZ, Math.PI / 2, { s: 0.82 });
  tiger(mb, DX + 2.35, PT + 0.27, DZ + 2.3, Math.PI, 0.6);
  for (const side of [-1, 1]) {
    niche(mb, DX + DS / 2 - 0.4, PT + 1.3, DZ + side * 2.1, Math.PI / 2, 1.3, 2.1);
    brassLamp(mb, DX - 2.6, PT + 0.24, DZ + side * 2.4, 1.1);
  }
  trishulStand(mb, DX - 2.9, PT + 0.24, DZ + 2.7, 1.1);
  mb.addBox('marble', 1.4, 0.5, 1.2, DX + 2.6, PT + 0.5, DZ - 2.6, 0, 1.1);
  mb.addBox('silver', 1.0, 0.2, 0.9, DX + 2.6, PT + 0.85, DZ - 2.6, 0, 0.9);
  // sanctum wall colliders (doorway between the vestibule and sanctum stays open)
  mb.collide(DX, DZ - DS / 2, DS, 1.1);
  mb.collide(DX, DZ + DS / 2, DS, 1.1);
  mb.collide(DX + DS / 2, DZ, 1.1, DS);

  // saffron dhwaja on the shikhara
  const flag = makeFlag(0xd8631c);
  flag.position.set(DX - 1.2, PT + 14.2, DZ);
  flags.push(flag);
  mb.addCyl('gold', 0.1, 0.14, 5.0, 8, DX - 1.2, PT + 11.7, DZ);

  /* ----------- second sanctum: Ganesh, Bhairava, Hanuman ---------- */
  const SX2 = CX + 5.6, SZ2 = CZ - 8.6;
  mb.addBox('stoneFloor', 7.2, 0.5, 5.8, SX2, PT + 0.25, SZ2, 0, 1.8);
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    mb.addCyl('sandstone', 0.26, 0.32, 3.3, 8, SX2 + dx * 2.7, PT + 2.15, SZ2 + dz * 2.0);
    mb.collide(SX2 + dx * 2.7, SZ2 + dz * 2.0, 0.7, 0.7);
  }
  mb.addBox('sandstone', 6.6, 0.34, 5.2, SX2, PT + 3.9, SZ2, 0, 2.0);
  mb.addBox('white', 6.0, 0.3, 4.8, SX2, PT + 4.2, SZ2, 0, 1.8);
  mb.addCyl('white', 1.9, 2.1, 0.6, 16, SX2, PT + 4.65, SZ2);
  mb.addGeo('white', new THREE.SphereGeometry(2.05, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    matrixAt(SX2, PT + 4.95, SZ2, 0));
  kalash(mb, SX2, PT + 7.0, SZ2, 0.6);
  // Ganesh, Bhairava, Hanuman (moustache and Peshwa turban) and Morbadevi
  minorMurti(mb, SX2 - 2.0, PT + 0.1, SZ2 - 1.5, 0, { mat: 'red', crownMat: 'gold', s: 1.0 });
  minorMurti(mb, SX2 + 2.0, PT + 0.1, SZ2 - 1.5, 0, { mat: 'darkStone', crownMat: 'silver', s: 1.0 });
  minorMurti(mb, SX2 - 2.0, PT + 0.1, SZ2 + 1.7, 0,
    { mat: 'saffronDeep', turban: true, moustache: true, s: 1.05 });
  minorMurti(mb, SX2 + 2.0, PT + 0.1, SZ2 + 1.7, 0, { mat: 'saffron', crownMat: 'gold', s: 1.0 });
  for (const dx of [-2.0, 2.0]) {
    mb.addBox('marble', 1.1, 0.2, 1.7, SX2 + dx * 0.9, PT + 0.18, SZ2 + 0.1, 0, 1.0);
    brassLamp(mb, SX2 + dx * 0.35, PT + 0.12, SZ2 + 0.6, 0.8);
  }
  mb.addBox('cloth', 5.0, 0.4, 0.12, SX2, PT + 3.5, SZ2 - 2.3, 0, 1.0);

  /* ------------------- Nageshwar Shiva shrine --------------------- */
  const NX = CX + 9.0, NZ = CZ + 11.2;
  const nBase = COURT;
  mb.addBox('stoneFloor', 6.6, 0.6, 6.0, NX, nBase + 0.3, NZ, 0, 2.0);
  mb.addBox('marble', 5.6, 0.12, 5.0, NX, nBase + 0.66, NZ, 0, 1.5);
  // sanctum walls, entrance on the west
  mb.addBox('plasterWarm', 5.6, 3.4, 0.6, NX, nBase + 2.3, NZ - 2.4, 0, 2.2);
  mb.addBox('plasterWarm', 5.6, 3.4, 0.6, NX, nBase + 2.3, NZ + 2.4, 0, 2.2);
  mb.addBox('plasterWarm', 0.6, 3.4, 4.0, NX + 2.5, nBase + 2.3, NZ, 0, 2.2);
  for (const side of [-1, 1]) {
    mb.addBox('plasterWarm', 0.6, 3.4, 1.55, NX - 2.5, nBase + 2.3, NZ + side * 1.75, 0, 2.2);
  }
  mb.addBox('white', 5.8, 0.3, 4.6, NX, nBase + 4.0, NZ, 0, 1.8);
  mb.addCyl('white', 2.1, 2.3, 0.6, 16, NX, nBase + 4.45, NZ);
  mb.addGeo('white', new THREE.SphereGeometry(2.25, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    matrixAt(NX, nBase + 4.75, NZ, 0));
  kalash(mb, NX, nBase + 6.7, NZ, 0.6);
  shivling(mb, NX + 0.2, nBase + 0.78, NZ, { s: 1.05, drip: true, dripY: 1.5 });
  for (const side of [-1, 1]) brassLamp(mb, NX - 1.9, nBase + 0.74, NZ + side * 1.2, 0.9);
  niche(mb, NX + 2.3, nBase + 1.5, NZ - 1.2, Math.PI / 2, 1.0, 1.6);
  mb.collide(NX, NZ - 2.4, 5.6, 1.1);
  mb.collide(NX, NZ + 2.4, 5.6, 1.1);
  mb.collide(NX + 2.5, NZ, 1.1, 5.0);
  mb.collide(NX - 2.5, NZ - 1.75, 1.1, 1.7);
  mb.collide(NX - 2.5, NZ + 1.75, 1.1, 1.7);
  // Nandi facing the lingam
  nandiFigure(mb, NX - 7.3, COURT + 0.05, NZ, 0, 0.95);
  mb.collide(NX - 7.3, NZ, 3.6, 2.0);
  // Nagesh Mahatirtha tank with ghats
  const KX = CX - 8.5, KZ = CZ + 11.0, KW = 9.0, KD = 5.6;
  for (const [ox, oz, w, d] of [[0, -KD / 2, KW, 0.7], [0, KD / 2, KW, 0.7], [-KW / 2, 0, 0.7, KD], [KW / 2, 0, 0.7, KD]]) {
    mb.addBox('sandstone', w, 1.1, d, KX + ox, COURT + 0.55, KZ + oz, 0, 2.0);
    mb.addBox('white', w + 0.1, 0.16, d + 0.1, KX + ox, COURT + 1.15, KZ + oz, 0, 1.4);
  }
  mb.addBox('stoneFloor', KW - 1.0, 0.4, KD - 1.0, KX, COURT + 0.6, KZ, 0, 1.8);
  mb.addGeo('water', new THREE.CircleGeometry(3.6, 20), matrixAt(KX, COURT + 0.86, KZ, 0, -Math.PI / 2));
  for (let i = 0; i < 3; i++) {
    mb.addBox('stoneFloor', 1.1, 0.22, KW - 2.2, KX - KW / 2 + 1.3 + i * 1.0, COURT + 0.72 - i * 0.2, KZ, 0, 1.6);
  }
  mb.collide(KX, KZ, KW + 0.8, KD + 0.8, 0, 0, COURT + 1.2);

  /* ---------------------- court furnishings ----------------------- */
  // deepstambh (lamp tower)
  const LX = CX - 11.5, LZ = CZ - 8.0;
  mb.addBox('stoneFloor', 2.2, 0.9, 2.2, LX, COURT + 0.45, LZ, 0, 1.8);
  mb.addCyl('sandstone', 0.45, 0.6, 7.0, 10, LX, COURT + 4.4, LZ);
  for (let i = 0; i < 7; i++) {
    const s = 1.5 - i * 0.13;
    mb.addBox('sandstone', s, 0.18, s, LX, COURT + 1.9 + i * 0.9, LZ, 0, 1.2);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      mb.addGeo('gold', new THREE.ConeGeometry(0.06, 0.16, 5),
        matrixAt(LX + Math.cos(a) * (s / 2 + 0.06), COURT + 1.98 + i * 0.9, LZ + Math.sin(a) * (s / 2 + 0.06), 0));
    }
  }
  kalash(mb, LX, COURT + 8.15, LZ, 0.55);
  mb.collide(LX, LZ, 2.0, 2.0, 0, 0.1);
  // dhwaja stambha with saffron flag
  const FX = CX - 11.5, FZ = CZ + 7.4;
  mb.addCyl('gold', 0.12, 0.2, 13.0, 10, FX, COURT + 6.5, FZ);
  mb.addBox('gold', 1.5, 0.14, 0.14, FX, COURT + 13.0, FZ);
  mb.addBox('stoneFloor', 1.1, 0.7, 1.1, FX, COURT + 0.35, FZ, 0, 1.2);
  const flag2 = makeFlag(0xd8631c);
  flag2.position.set(FX, COURT + 13.05, FZ);
  flags.push(flag2);
  mb.collide(FX, FZ, 1.0, 1.0, 0, 0.1);
  // tulsi vrindavan and planters
  mb.addBox('white', 2.0, 1.4, 2.0, CX - 4.5, COURT + 0.7, CZ + 9.0, 0, 1.6);
  mb.addBox('saffron', 2.2, 0.2, 2.2, CX - 4.5, COURT + 1.45, CZ + 9.0, 0, 1.2);
  mb.addGeo('leaf', new THREE.IcosahedronGeometry(0.75, 0), matrixAt(CX - 4.5, COURT + 2.0, CZ + 9.0, 0));
  mb.collide(CX - 4.5, CZ + 9.0, 2.2, 2.2, 0, 0.05);
  for (const [px, pz] of [[CX - 13.5, CZ + 3.4], [CX - 13.5, CZ - 3.4], [CX + 5.5, CZ + 6.0], [CX + 13.0, CZ - 8.0]]) {
    mb.addCyl('sandstone', 0.7, 0.8, 0.7, 10, px, COURT + 0.35, pz);
    mb.addGeo('leafDark', new THREE.IcosahedronGeometry(0.55, 0), matrixAt(px, COURT + 1.05, pz, px));
  }
  // stone lions flanking the gateway inside
  for (const side of [-1, 1]) {
    mb.addBox('sandstone', 1.0, 0.8, 1.4, CX - 16.6, COURT + 0.4, CZ + side * 4.6, 0, 1.2);
    mb.addBox('sandstone', 0.7, 0.9, 0.8, CX - 16.6, COURT + 1.2, CZ + side * 4.6, 0, 1.0);
    mb.addGeo('sandstone', new THREE.SphereGeometry(0.34, 10, 8), matrixAt(CX - 16.4, COURT + 1.65, CZ + side * 4.6, 0));
    mb.collide(CX - 16.6, CZ + side * 4.6, 1.2, 1.6, 0, 0.05);
  }
  // garland and coconut stalls by the gate
  for (const side of [-1, 1]) {
    mb.addBox('wood', 2.4, 0.1, 1.0, GX + 2.6, COURT + 0.95, CZ + side * 5.2, 0, 0.9);
    mb.addBox('wood', 0.12, 0.9, 0.12, GX + 1.6, COURT + 0.5, CZ + side * 5.2, 0, 0.8);
    mb.addBox('wood', 0.12, 0.9, 0.12, GX + 3.6, COURT + 0.5, CZ + side * 5.2, 0, 0.8);
    for (let i = 0; i < 4; i++) {
      mb.addGeo('saffron', new THREE.TorusGeometry(0.15, 0.05, 5, 10),
        matrixAt(GX + 2.0 + i * 0.45, COURT + 1.05, CZ + side * 5.2, 0));
    }
  }

  const group = mb.flush(scene, 'vajreshwari');
  for (const f of flags) scene.add(f);

  createContactShadows(scene, [
    { x: CX, z: CZ, w: 40, d: 32 },
    { x: DX, z: DZ, w: 10, d: 10 },
    { x: NX, z: NZ, w: 8, d: 8 },
    { x: GX, z: CZ, w: 12, d: 12 },
  ]);

  return { group, flags };
}
