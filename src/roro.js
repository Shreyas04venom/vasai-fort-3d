import * as THREE from 'three';
import { MeshBuilder, matrixAt, makeFlag, localToWorld } from './build.js';
import { createContactShadows } from './shadows.js';

/* ------------------------------------------------------------------ *
 *  Vasai – Bhayandar RoRo terminal at Killa Bandar.
 *
 *  The real service (Suvarnadurga Shipping, opened Feb 2024) runs a
 *  landing-craft style ferry 1.89 nautical miles across Vasai creek
 *  between Vasai West and Bhayandar West, carrying ~100 passengers and
 *  33 cars plus two-wheelers. Here: approach road, ticket office,
 *  waiting shed, queue lanes, concrete slipway, floating pontoon and a
 *  bow-ramp ferry with her vehicle deck and bridge.
 * ------------------------------------------------------------------ */

const TX = 58;          // terminal centre line
const APRON_TOP = 2.7;
const WATERLINE = 0;
const PONTOON_Y = 0.9;
const FERRY_Z = 499;

/* --------------------------- vehicles ------------------------------ */

function car(mb, x, y, z, ry, body = 'bluePaint', o = {}) {
  const l = o.l || 4.2, w = o.w || 1.95;
  mb.addBox(body, w, 0.68, l, x, y + 0.62, z, ry, 0.9);
  mb.addBox(body, w - 0.14, 0.18, l * 0.5, x, y + 1.05, z - l * 0.06, ry, 0.8);
  mb.addBox('iron', w - 0.16, 0.62, l * 0.44, x, y + 1.28, z - l * 0.05, ry, 0.8);
  mb.addBox('steel', w - 0.1, 0.1, l + 0.12, x, y + 0.32, z, ry, 0.8);
  for (const [lx, lz] of [[0.86, 1.35], [0.86, -1.35], [-0.86, 1.35], [-0.86, -1.35]]) {
    const [px, pz] = localToWorld(x, z, ry, lx * (w / 1.95), lz * (l / 4.2));
    mb.addGeo('iron', new THREE.CylinderGeometry(0.33, 0.33, 0.24, 10),
      matrixAt(px, y + 0.33, pz, ry).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)));
  }
  const [gx, gz] = localToWorld(x, z, ry, 0, -l / 2 - 0.02);
  mb.addBox('white', 0.55, 0.18, 0.1, gx, y + 0.7, gz, ry, 0.6);
  mb.addBox('red', 0.4, 0.16, 0.1, gx, y + 0.5, gz, ry, 0.6);
}

function autoRickshaw(mb, x, y, z, ry) {
  mb.addBox('saffron', 1.4, 1.0, 2.4, x, y + 0.72, z + 0.5, ry, 0.9);
  mb.addBox('greenPaint', 1.4, 0.18, 2.2, x, y + 1.28, z + 0.5, ry, 0.8);
  mb.addBox('iron', 1.3, 0.7, 1.2, x, y + 1.5, z - 0.55, ry, 0.8);
  for (const [lx, lz] of [[0, -1.2], [0.7, 0.9], [-0.7, 0.9]]) {
    const [px, pz] = localToWorld(x, z, ry, lx, lz);
    mb.addGeo('iron', new THREE.CylinderGeometry(0.27, 0.27, 0.18, 10),
      matrixAt(px, y + 0.27, pz, ry).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)));
  }
}

function bike(mb, x, y, z, ry) {
  mb.addBox('iron', 0.3, 0.4, 1.6, x, y + 0.55, z, ry, 0.7);
  mb.addBox('red', 0.4, 0.42, 0.7, x, y + 0.82, z - 0.2, ry, 0.7);
  mb.addBox('steel', 0.55, 0.08, 0.1, x, y + 1.05, z - 0.55, ry, 0.5);
  for (const lz of [0.72, -0.72]) {
    const [px, pz] = localToWorld(x, z, ry, 0, lz);
    mb.addGeo('iron', new THREE.TorusGeometry(0.3, 0.07, 5, 12),
      matrixAt(px, y + 0.31, pz, ry + Math.PI / 2));
  }
}

function truck(mb, x, y, z, ry) {
  mb.addBox('steel', 2.5, 2.3, 5.0, x, y + 1.6, z + 1.0, ry, 1.2);
  mb.addBox('white', 2.4, 0.12, 4.8, x, y + 2.8, z + 1.0, ry, 1.0);
  mb.addBox('bluePaint', 2.3, 1.5, 1.9, x, y + 1.3, z - 2.4, ry, 1.0);
  mb.addBox('iron', 2.1, 0.8, 0.12, x, y + 1.9, z - 3.36, ry, 0.8);
  for (const [lx, lz] of [[1.1, 2.0], [-1.1, 2.0], [1.1, -1.9], [-1.1, -1.9], [1.1, 0.4], [-1.1, 0.4]]) {
    const [px, pz] = localToWorld(x, z, ry, lx, lz);
    mb.addGeo('iron', new THREE.CylinderGeometry(0.46, 0.46, 0.3, 10),
      matrixAt(px, y + 0.46, pz, ry).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)));
  }
}

/* ----------------------------- ferry ------------------------------- */

function buildFerry(materials, scene) {
  const mb = new MeshBuilder(materials, []);
  // local coordinates: bow at -Z, stern at +Z
  mb.addBox('bluePaint', 11.4, 1.5, 33.6, 0, 0.55, 0, 0, 2.4);
  mb.addBox('iron', 11.6, 0.4, 33.8, 0, -0.18, 0, 0, 2.4);
  mb.addBox('white', 11.8, 0.35, 34.0, 0, 1.4, 0, 0, 2.6);
  mb.addBox('concrete', 10.8, 0.2, 32.8, 0, 1.72, 0, 0, 3.0);
  // bulwarks
  for (const side of [-1, 1]) {
    mb.addBox('white', 0.28, 1.05, 33.6, side * 5.65, 2.25, 0, 0, 1.6);
  }
  mb.addBox('white', 11.4, 1.05, 0.28, 0, 2.25, 16.6, 0, 1.6);
  // bow ramp lowered onto the pontoon
  mb.addGeo('steel', new THREE.BoxGeometry(8.4, 0.22, 9.6),
    matrixAt(0, 1.45, -20.2, 0).multiply(new THREE.Matrix4().makeRotationX(-0.14)));
  mb.addBox('iron', 8.4, 0.14, 0.4, 0, 2.05, -16.3, 0, 0.9);
  for (const side of [-1, 1]) {
    mb.addBox('steel', 0.16, 0.75, 9.4, side * 4.2, 1.95, -20.2, 0, 0.9);
  }
  // deck railings
  for (const side of [-1, 1]) {
    for (let i = 0; i < 15; i++) {
      mb.addCyl('white', 0.045, 0.045, 1.0, 5, side * 5.6, 2.75, -15.5 + i * 2.2);
    }
    mb.addBox('white', 0.08, 0.08, 32, side * 5.6, 3.2, 0, 0, 0.8);
    mb.addBox('white', 0.08, 0.08, 32, side * 5.6, 2.85, 0, 0, 0.8);
  }
  mb.addBox('white', 11.2, 0.08, 0.08, 0, 3.2, 16.55, 0, 0.8);
  // passenger cabin
  mb.addBox('white', 8.6, 2.6, 13.4, 0, 3.15, 8.4, 0, 2.4);
  mb.addBox('bluePaint', 8.7, 0.85, 13.5, 0, 3.55, 8.4, 0, 1.8);
  for (let i = 0; i < 9; i++) {
    mb.addBox('white', 0.16, 0.95, 1.1, 4.28, 3.55, 3.0 + i * 1.4, 0, 0.8);
    mb.addBox('white', 0.16, 0.95, 1.1, -4.28, 3.55, 3.0 + i * 1.4, 0, 0.8);
  }
  mb.addBox('white', 8.9, 0.3, 13.7, 0, 4.55, 8.4, 0, 2.0);
  mb.addBox('steel', 8.2, 0.1, 13.0, 0, 4.72, 8.4, 0, 1.6);
  // wheelhouse and bridge
  mb.addBox('white', 5.6, 2.0, 4.2, 0, 5.7, 2.4, 0, 1.8);
  mb.addBox('bluePaint', 5.7, 0.8, 4.3, 0, 6.05, 2.4, 0, 1.2);
  mb.addBox('white', 5.9, 0.3, 4.5, 0, 6.85, 2.4, 0, 1.4);
  mb.addCyl('steel', 0.06, 0.06, 1.7, 6, 0, 7.7, 1.2);
  mb.addGeo('silver', new THREE.BoxGeometry(0.9, 0.16, 0.28), matrixAt(0, 8.4, 1.2, 0));
  mb.addGeo('red', new THREE.SphereGeometry(0.13, 8, 6), matrixAt(0, 8.6, 1.2, 0));
  // funnel
  mb.addCyl('saffron', 0.75, 0.9, 1.7, 12, 0, 5.9, 13.4);
  mb.addBox('iron', 1.7, 0.22, 1.7, 0, 6.85, 13.4, 0, 0.9);
  // mast, Indian flag, name board
  mb.addCyl('steel', 0.06, 0.06, 4.2, 6, 0, 5.5, -2.0);
  const flag = makeFlag(0xd86a1f);
  flag.scale.set(0.42, 0.42, 0.42);
  flag.position.set(0.0, 7.3, -2.0);
  // deck cargo: cars, a truck and bikes
  car(mb, -2.9, 1.82, 5.0, 0, 'red');
  car(mb, 2.9, 1.82, 5.0, 0, 'white');
  car(mb, -2.9, 1.82, 10.5, 0, 'bluePaint');
  car(mb, 2.9, 1.82, 10.5, 0, 'silver');
  truck(mb, 2.6, 1.82, -3.2, 0);
  bike(mb, -3.4, 1.82, -5.0, 0.2);
  bike(mb, -2.4, 1.82, -5.2, 0.2);
  // life rings and tyre fenders
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      mb.addGeo('saffron', new THREE.TorusGeometry(0.35, 0.11, 6, 12),
        matrixAt(side * 5.8, 2.5, -8 + i * 7, Math.PI / 2));
      mb.addGeo('iron', new THREE.TorusGeometry(0.55, 0.18, 6, 10),
        matrixAt(side * 5.95, 0.9, -10 + i * 7, Math.PI / 2));
    }
  }
  const group = mb.flush(scene, 'roro-ferry');
  return { group, flag };
}

/* ---------------------------- terminal ----------------------------- */

function signBoard(mb, x, y, z, w, h, ry = 0) {
  mb.addBox('bluePaint', w, h, 0.22, x, y + h / 2, z, ry, 1.4);
  mb.addBox('white', w * 0.92, h * 0.2, 0.08, x, y + h * 0.72, z, ry, 1.0);
  mb.addBox('saffron', w * 0.92, h * 0.16, 0.08, x, y + h * 0.42, z, ry, 1.0);
  mb.addBox('white', w * 0.55, h * 0.14, 0.08, x, y + h * 0.2, z, ry, 1.0);
}

export function buildRoro(scene, ctx) {
  const { materials, colliders } = ctx;
  const mb = new MeshBuilder(materials, colliders);
  const flags = [];

  /* --------------------- apron and retaining wall ------------------ */
  mb.addBox('concrete', 62, 0.6, 54, TX, APRON_TOP - 0.3, 411, 0, 4.0);
  mb.addBox('asphalt', 58, 0.08, 50, TX, APRON_TOP + 0.04, 411, 0, 5.0);
  mb.collide(TX, 411, 62, 54, 0, 0, APRON_TOP + 0.08);
  // seaward retaining wall and piles
  mb.addBox('concrete', 62, 3.6, 1.2, TX, APRON_TOP - 1.8, 438, 0, 3.0);
  for (const side of [-1, 1]) {
    mb.addBox('concrete', 1.2, 3.4, 54, TX + side * 31, APRON_TOP - 1.7, 411, 0, 3.0);
  }
  for (let i = 0; i < 9; i++) {
    mb.addCyl('concrete', 0.45, 0.45, 4.2, 8, TX - 24 + i * 6, APRON_TOP - 2.2, 439.5);
  }
  // kerbs and lane markings for the vehicle queue
  for (const z of [392, 402, 412, 422]) {
    mb.addBox('white', 44, 0.06, 0.16, TX, APRON_TOP + 0.1, z, 0, 0.8);
  }
  for (const x of [-16, -6, 6, 16]) {
    mb.addBox('white', 0.16, 0.06, 34, TX + x, APRON_TOP + 0.1, 410, 0, 0.8);
  }
  for (let i = 0; i < 3; i++) {
    mb.addBox('white', 5.2, 0.06, 0.16, TX - 14 + i * 7.4, APRON_TOP + 0.1, 425, 0, 0.8);
  }
  // painted hatch for the slipway approach
  for (let i = 0; i < 7; i++) {
    mb.addBox('white', 8.0, 0.06, 0.13, TX, APRON_TOP + 0.1, 427 + i * 1.4, 0.0, 0.8);
  }

  /* -------------------------- buildings ---------------------------- */
  // ticket office
  mb.addBox('white', 11, 3.4, 6.4, 36, APRON_TOP + 1.7, 402, 0, 2.6);
  mb.addBox('bluePaint', 11.2, 0.5, 6.6, 36, APRON_TOP + 3.6, 402, 0, 1.8);
  mb.addBox('bluePaint', 7.0, 1.5, 0.14, 36, APRON_TOP + 2.4, 405.25, 0, 1.2);
  mb.addBox('concrete', 12.4, 0.2, 8.0, 36, APRON_TOP + 3.95, 402, 0, 2.4);
  for (let i = 0; i < 3; i++) {
    mb.addBox('silver', 1.4, 1.1, 0.1, 33.4 + i * 2.6, APRON_TOP + 1.9, 405.3, 0, 0.8);
  }
  mb.addBox('wood', 1.2, 2.2, 0.14, 39.8, APRON_TOP + 1.1, 405.25, 0, 1.0);
  signBoard(mb, 36, APRON_TOP + 4.1, 402, 8.4, 1.5, -Math.PI / 2);
  mb.collide(36, 402, 11.6, 7.0, 0, 0.1, APRON_TOP + 4.05);
  // waiting shed with benches
  mb.addBox('concrete', 13.6, 0.2, 8.6, 80, APRON_TOP + 3.1, 402, 0, 2.4);
  for (const [dx, dz] of [[-6, -3.6], [6, -3.6], [-6, 3.6], [6, 3.6]]) {
    mb.addBox('steel', 0.22, 3.0, 0.22, 80 + dx, APRON_TOP + 1.5, 402 + dz, 0, 1.2);
    mb.collide(80 + dx, 402 + dz, 0.6, 0.6, 0, 0.05);
  }
  mb.addBox('steel', 13.6, 0.16, 0.16, 80, APRON_TOP + 3.0, 402 - 3.6, 0, 1.0);
  for (let i = 0; i < 4; i++) {
    mb.addBox('wood', 6.0, 0.12, 0.6, 80, APRON_TOP + 0.55, 399 + i * 2.0, 0, 0.9);
    mb.addBox('wood', 6.0, 0.45, 0.12, 80, APRON_TOP + 0.85, 398.7 + i * 2.0, 0, 0.9);
    mb.addBox('iron', 0.14, 0.55, 0.14, 77.4, APRON_TOP + 0.28, 399 + i * 2.0, 0, 0.6);
    mb.addBox('iron', 0.14, 0.55, 0.14, 82.6, APRON_TOP + 0.28, 399 + i * 2.0, 0, 0.6);
  }
  // toilets and a small office
  mb.addBox('plasterWarm', 7.0, 2.8, 4.4, 80, APRON_TOP + 1.4, 424, 0, 2.4);
  mb.addBox('white', 7.4, 0.24, 4.8, 80, APRON_TOP + 2.9, 424, 0, 1.8);
  for (let i = 0; i < 3; i++) {
    mb.addBox('bluePaint', 0.9, 2.0, 0.1, 78.2 + i * 1.8, APRON_TOP + 1.1, 426.25, 0, 0.8);
  }
  mb.collide(80, 424, 7.4, 4.8, 0, 0.1, APRON_TOP + 3.0);

  // entry arch and boom barriers
  for (const side of [-1, 1]) {
    mb.addBox('steel', 0.5, 6.2, 0.5, TX + side * 9.5, APRON_TOP + 3.1, 388, 0, 1.4);
  }
  mb.addBox('steel', 19.4, 0.5, 0.5, TX, APRON_TOP + 6.2, 388, 0, 1.4);
  signBoard(mb, TX, APRON_TOP + 4.3, 387.6, 12.0, 1.9, 0);
  for (const [bx, bz] of [[TX - 5, 391], [TX + 5, 391]]) {
    mb.addBox('saffron', 0.45, 1.2, 0.45, bx, APRON_TOP + 0.6, bz, 0, 1.0);
    mb.addBox('white', 0.35, 0.16, 7.0, bx, APRON_TOP + 1.25, bz + 3.4, 0, 0.9);
    mb.addBox('red', 0.35, 0.16, 1.0, bx, APRON_TOP + 1.26, bz + 0.6, 0, 0.9);
  }
  // floodlight masts
  for (const [fx, fz] of [[30, 392], [86, 392], [30, 428], [86, 428]]) {
    mb.addCyl('steel', 0.16, 0.2, 9.0, 8, fx, APRON_TOP + 4.5, fz);
    mb.addGeo('silver', new THREE.BoxGeometry(1.3, 0.25, 0.7), matrixAt(fx, APRON_TOP + 9.1, fz, 0));
    mb.collide(fx, fz, 0.7, 0.7, 0, 0.05);
  }
  // cones, drums and a queue of vehicles
  for (let i = 0; i < 6; i++) {
    mb.addGeo('saffron', new THREE.ConeGeometry(0.26, 0.7, 8),
      matrixAt(TX - 8 + i * 3.2, APRON_TOP + 0.35, 430, 0));
  }
  for (let i = 0; i < 4; i++) {
    mb.addCyl('bluePaint', 0.4, 0.4, 0.9, 10, TX + 20 + (i % 2) * 1.2, APRON_TOP + 0.45, 418 + Math.floor(i / 2) * 1.2);
  }
  car(mb, TX - 12, APRON_TOP, 396, 0, 'red');
  car(mb, TX - 12, APRON_TOP, 402.5, 0, 'white');
  car(mb, TX - 12, APRON_TOP, 409, 0, 'silver');
  car(mb, TX - 2, APRON_TOP, 396, 0, 'bluePaint');
  autoRickshaw(mb, TX + 8, APRON_TOP, 397, 0);
  autoRickshaw(mb, TX + 8, APRON_TOP, 402, 0);
  bike(mb, TX + 14, APRON_TOP, 396, 0.1);
  bike(mb, TX + 14, APRON_TOP, 398.4, 0.1);
  bike(mb, TX + 14, APRON_TOP, 400.8, 0.1);
  bike(mb, TX + 14, APRON_TOP, 403.2, 0.1);

  /* ----------------------- slipway and pontoon --------------------- */
  const rampLen = 38, rampDrop = APRON_TOP - 0.55;
  mb.addGeo('concrete', new THREE.BoxGeometry(22, 0.6, rampLen + 2),
    matrixAt(TX, APRON_TOP - rampDrop / 2 - 0.05, 438 + rampLen / 2, 0)
      .multiply(new THREE.Matrix4().makeRotationX(Math.atan2(rampDrop, rampLen))));
  // stepped colliders so the slope can be walked down
  for (let i = 0; i < 8; i++) {
    const t = (i + 0.5) / 8;
    const top = APRON_TOP - rampDrop * t;
    mb.collide(TX, 438 + rampLen * t, 22, rampLen / 8 + 0.2, 0, 0, top);
  }
  for (const side of [-1, 1]) {
    mb.addBox('concrete', 1.0, 1.2, rampLen, TX + side * 11.2, APRON_TOP - rampDrop / 2 + 0.4, 438 + rampLen / 2, 0, 2.0);
  }
  // pontoon
  const pontZ = 486;
  mb.addBox('steel', 26, 0.7, 9.0, TX, PONTOON_Y - 0.35, pontZ, 0, 2.0);
  for (const side of [-1, 1]) {
    mb.addBox('white', 26, 0.9, 0.3, TX, PONTOON_Y + 0.45, pontZ + side * 4.5, 0, 1.2);
    mb.addBox('white', 0.3, 0.9, 9.0, TX + side * 13, PONTOON_Y + 0.45, pontZ, 0, 1.2);
  }
  mb.collide(TX, pontZ, 26, 9, 0, 0, PONTOON_Y + 0.9);
  // rubber tyre fenders and bollards
  for (let i = 0; i < 6; i++) {
    mb.addGeo('iron', new THREE.TorusGeometry(0.5, 0.17, 6, 10),
      matrixAt(TX - 11 + i * 4.4, PONTOON_Y - 0.1, pontZ + 4.7, 0));
  }
  for (const bx of [TX - 8, TX, TX + 8]) {
    mb.addCyl('iron', 0.2, 0.26, 0.7, 8, bx, PONTOON_Y + 0.35, pontZ - 3.6);
  }
  // steel transition plate from the slipway to the pontoon
  mb.addGeo('steel', new THREE.BoxGeometry(18, 0.18, 6.4),
    matrixAt(TX, 0.72, 478, 0).multiply(new THREE.Matrix4().makeRotationX(0.1)));
  // navigation light and life-ring posts on the pontoon
  mb.addCyl('steel', 0.08, 0.1, 2.6, 6, TX + 12, PONTOON_Y + 1.3, pontZ + 4.0);
  mb.addGeo('greenPaint', new THREE.SphereGeometry(0.16, 8, 6), matrixAt(TX + 12, PONTOON_Y + 2.7, pontZ + 4.0, 0));

  /* --------------------------- shoreline --------------------------- */
  // beach palms
  for (const [px, pz, h] of [[18, 430, 8], [22, 440, 7], [100, 432, 8.5], [104, 442, 7.5], [12, 418, 7]]) {
    mb.addCyl('bark', 0.28, 0.42, h * 0.7, 8, px, APRON_TOP - 0.4 + h * 0.35, pz);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      mb.addGeo('frond', new THREE.PlaneGeometry(4.4, 1.2),
        matrixAt(px + Math.cos(a) * 1.9, APRON_TOP + h * 0.62, pz + Math.sin(a) * 1.9, a));
    }
  }
  // fishing boats pulled up on the sand
  for (const [bx, bz, br] of [[24, 448, 0.5], [94, 450, 1.2]]) {
    mb.addGeo('wood', new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
      matrixAt(bx, 0.3, bz, br).multiply(new THREE.Matrix4().makeScale(1.3, 0.6, 3.6)));
    mb.addBox('wood', 2.4, 0.16, 6.4, bx, 0.45, bz, br, 1.4);
  }
  // beach shack and a fish-drying rack
  mb.addBox('wood', 5.0, 2.2, 4.0, 104, APRON_TOP - 0.6, 420, 0.2, 1.8);
  for (const dir of [-1, 1]) {
    mb.addGeo('roof', new THREE.BoxGeometry(6.0, 0.2, 2.6),
      matrixAt(104, APRON_TOP + 1.8, 420 + dir * 1.2, 0.2).multiply(new THREE.Matrix4().makeRotationX(dir * 0.3)));
  }

  /* --------------------- ferry, pontoon-side ----------------------- */
  const ferry = buildFerry(materials, scene);
  ferry.group.position.set(TX, 0, FERRY_Z);
  scene.add(ferry.group);
  if (ferry.flag) {
    ferry.flag.position.set(0, 7.4, -2.0);
    ferry.group.add(ferry.flag);
    flags.push(ferry.flag);
  }

  const group = mb.flush(scene, 'roro');

  createContactShadows(scene, [
    { x: 36, z: 402, w: 14, d: 9 },
    { x: 80, z: 402, w: 15, d: 10 },
    { x: TX, z: 486, w: 28, d: 12 },
  ]);

  function update(t) {
    if (!ferry.group) return;
    ferry.group.position.y = Math.sin(t * 0.52) * 0.11 - 0.02;
    ferry.group.rotation.z = Math.sin(t * 0.37 + 1.2) * 0.006;
    ferry.group.rotation.x = Math.sin(t * 0.61) * 0.004;
  }

  return { group, ferry: ferry.group, flags, update };
}
