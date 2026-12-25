import * as THREE from 'three';
import { GROUND_Y } from './layout.js';
import { MeshBuilder, boxGeo, archPanel, localToWorld, matrixAt, makeFlag } from './build.js';
import { createContactShadows } from './shadows.js';
import {
  saintStatue, crucifix, altarTable, reredos, pew, candleStand, hangingLamp,
  stoup, stations, stainedWindow, balustrade, shivling, deviMurti, tiger,
  nandiFigure, templeBell, brassLamp, trishulStand, kalash, niche,
} from './details.js';

/* ------------------------------------------------------------------ *
 *  Churches, citadel, town and temple
 * ------------------------------------------------------------------ */

const Y = GROUND_Y;

/* ------------------------------ helpers ---------------------------- */

function archedWall(mb, matKey, o) {
  const {
    length, height, thick, bays, archW, archH, x, y, z, ry,
    ruin = 0, tile = 2.8, style = 'round', collider = true, pier = 1.0,
  } = o;
  const bw = length / bays;
  for (let i = 0; i < bays; i++) {
    const lx = -length / 2 + bw * (i + 0.5);
    const [wx, wz] = localToWorld(x, z, ry, lx, 0);
    let h = height;
    if (ruin > 0) {
      const f = Math.abs(Math.sin(i * 2.1 + 1.7));
      h = height * (1 - ruin * f);
    }
    if (h < 1.4) continue;
    const g = archPanel(bw - 0.02, h, thick,
      Math.min(archW, bw * 0.66), Math.min(archH, h * 0.66), tile, style);
    mb.addGeo(matKey, g, matrixAt(wx, y, wz, ry));
  }
  // piers between bays
  for (let i = 1; i < bays; i++) {
    const lx = -length / 2 + bw * i;
    const [wx, wz] = localToWorld(x, z, ry, lx, 0);
    mb.addBox(matKey, pier, height * (ruin ? 0.72 : 0.94), thick + 0.5, wx, y + height * (ruin ? 0.36 : 0.47), wz, ry, tile);
  }
  if (collider) mb.collide(x, z, length, thick + 0.6, ry, 0.1);
}

function tileRoof(mb, o) {
  const {
    w, l, x, y, z, ry = 0, pitch = 0.42, overhang = 0.8,
    mat = 'roof', thick = 0.26, gable = false, gableMat = 'plaster',
  } = o;
  const half = w / 2 + overhang;
  const slope = half / Math.cos(pitch);
  const rise = half * Math.tan(pitch);
  for (const dir of [-1, 1]) {
    const m = matrixAt(x, y, z, ry)
      .multiply(new THREE.Matrix4().makeTranslation(dir * half * 0.5, rise * 0.5, 0))
      .multiply(new THREE.Matrix4().makeRotationZ(-dir * pitch));
    mb.addGeo(mat, boxGeo(slope, thick, l + overhang * 2, 2.2), m);
  }
  // ridge
  mb.addGeo(mat, new THREE.CylinderGeometry(0.28, 0.28, l + overhang * 2, 8),
    matrixAt(x, y + rise, z, ry).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
  if (gable) {
    for (const s of [-1, 1]) {
      const [gx, gz] = localToWorld(x, z, ry, 0, s * (l / 2 - 0.1));
      mb.addGeo(gableMat, new THREE.CylinderGeometry(w / 2, w / 2, 0.5, 3, 1, false),
        matrixAt(gx, y, gz, ry).multiply(new THREE.Matrix4().makeRotationX(s * Math.PI / 2)));
    }
  }
}

function cross(mb, x, y, z, s = 1, mat = 'marble') {
  mb.addBox(mat, 0.26 * s, 2.2 * s, 0.26 * s, x, y + 1.1 * s, z);
  mb.addBox(mat, 1.3 * s, 0.24 * s, 0.24 * s, x, y + 1.45 * s, z);
}

function column(mb, x, y, z, h, r = 0.42, mat = 'plaster', base = true) {
  mb.addCyl(mat, r * 0.86, r, h, 10, x, y + h / 2, z);
  if (base) {
    mb.addBox(mat, r * 2.7, 0.22, r * 2.7, x, y + 0.11, z);
    mb.addBox(mat, r * 2.5, 0.2, r * 2.5, x, y + h - 0.1, z);
  }
}

function barrelVault(len, radius, thick) {
  const s = new THREE.Shape();
  s.moveTo(-radius, 0);
  s.absarc(0, 0, radius, Math.PI, 0, true);
  s.lineTo(radius - thick, 0);
  s.absarc(0, 0, radius - thick, 0, Math.PI, false);
  s.lineTo(-radius, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: 16 });
  g.translate(0, 0, -len / 2);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.35, uv.getY(i) * 0.35);
  return g;
}

function roseWindow(mb, x, y, z, r, ry, mat = 'plaster') {
  mb.addGeo(mat, new THREE.TorusGeometry(r, r * 0.16, 8, 24), matrixAt(x, y, z, ry));
  mb.addBox(mat, r * 2, 0.14, 0.14, x, y, z, ry, 1.2);
  mb.addGeo(mat, new THREE.BoxGeometry(0.14, r * 2, 0.14), matrixAt(x, y, z, ry));
}

function limeFinish(mb, matKey, w, h, d, x, y, z, ry, tile = 2.8) {
  mb.addBox(matKey, w, h, d, x, y, z, ry, tile);
}

/* -------------------------- St Joseph's ---------------------------- */

function stJoseph(mb, flags) {
  const cx = -140, cz = -120;
  const naveL = 36, naveW = 15, wallH = 13.2, t = 1.35;

  mb.addBox('stoneFloor', naveL + 6, 0.7, naveW + 6, cx, Y + 0.35, cz, 0, 2.5);

  // side walls, roofless, with tall arched openings
  for (const side of [-1, 1]) {
    archedWall(mb, 'plaster', {
      length: naveL, height: wallH, thick: t, bays: 5, archW: 3.5, archH: 7.4,
      x: cx, y: Y, z: cz + side * (naveW / 2), ry: 0, ruin: 0.16, collider: true,
    });
  }

  // west chancel with barrel vault
  const chW = 11;
  mb.addBox('plaster', chW, 11.4, 1.3, cx - naveL / 2 - chW / 2, Y + 5.7, cz - naveW / 2, 0, 2.8);
  mb.addBox('plaster', chW, 11.4, 1.3, cx - naveL / 2 - chW / 2, Y + 5.7, cz + naveW / 2, 0, 2.8);
  mb.addBox('plaster', 1.4, 11.4, naveW, cx - naveL / 2 - chW, Y + 5.7, cz, 0, 2.8);
  mb.addGeo('plaster', barrelVault(chW + 0.6, naveW / 2, 0.55),
    matrixAt(cx - naveL / 2 - chW / 2, Y + 11.2, cz, 0)
      .multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)));
  mb.collide(cx - naveL / 2 - chW / 2, cz - naveW / 2, chW + 1.2, 1.7, 0, 0.15);
  mb.collide(cx - naveL / 2 - chW / 2, cz + naveW / 2, chW + 1.2, 1.7, 0, 0.15);
  mb.collide(cx - naveL / 2 - chW, cz, 1.5, naveW + 2, 0, 0.15);

  // apse arch
  mb.addGeo('plaster', archPanel(naveW, wallH, 1.1, 8.2, 9.2, 2.6),
    matrixAt(cx - naveL / 2, Y, cz, Math.PI / 2));

  // east facade: tall, with the great portal and oculus
  const fh = 15.5;
  mb.addGeo('plaster', archPanel(naveW + 0.6, fh, 1.5, 5.0, 7.6, 2.7, 'round'),
    matrixAt(cx + naveL / 2, Y, cz, Math.PI / 2));
  mb.addBox('plaster', naveW + 1.4, 0.5, 2.0, cx + naveL / 2, Y + fh, cz, Math.PI / 2, 2.6);
  roseWindow(mb, cx + naveL / 2 + 0.1, Y + 12.4, cz, 1.9, Math.PI / 2);
  // the great portal stays open so the nave can be walked
  for (const side of [-1, 1]) mb.collide(cx + naveL / 2, cz + side * 5.15, 2.3, 5.4, 0, 0.2);

  // bell tower — the tallest ruin in the fort
  const tx = cx - naveL / 2 - 2.5, tz = cz - naveW / 2 - 3.0;
  const tw = 8.4;
  mb.addBox('plaster', tw + 1.2, 1.0, tw + 1.2, tx, Y + 0.5, tz, 0, 2.4);
  mb.addBox('plaster', tw, 13.5, tw, tx, Y + 7.25, tz, 0, 3.0);
  mb.addBox('plaster', tw - 0.6, 11.5, tw - 0.6, tx, Y + 19.75, tz, 0, 2.8);
  // belfry openings
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) / 2;
    const px = tx + Math.sin(a) * (tw / 2 - 0.35);
    const pz = tz + Math.cos(a) * (tw / 2 - 0.35);
    mb.addGeo('plaster', archPanel(2.8, 5.4, 0.5, 1.9, 3.0, 1.8),
      matrixAt(px, Y + 24.3, pz, a));
  }
  mb.addBox('plasterBare', tw + 0.6, 0.55, tw + 0.6, tx, Y + 25.9, tz, 0, 2.0);
  // balustrade posts
  for (let i = 0; i < 5; i++) {
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const px = tx + dx * (tw / 2 + 0.2) - dx * i * 0.9;
      const pz = tz + dz * (tw / 2 + 0.2);
      mb.addBox('plasterBare', 0.34, 0.75, 0.34, px, Y + 26.6, pz, 0, 1.2);
    }
  }
  mb.addBox('plasterBare', tw + 0.9, 0.22, tw + 0.9, tx, Y + 27.05, tz, 0, 1.6);
  mb.collide(tx, tz, tw + 1.5, tw + 1.5, 0, 0.2);

  // south transept chapel, groin vault
  const chx = cx + 2, chz = cz + naveW / 2 + 4.5;
  mb.addBox('plaster', 9, 8.2, 9, chx, Y + 4.1, chz, 0, 2.8);
  mb.addBox('plasterBare', 9.8, 0.5, 9.8, chx, Y + 8.45, chz, 0, 2.2);
  mb.addGeo('plaster', archPanel(6.4, 6.8, 0.9, 4.2, 4.4, 2.4),
    matrixAt(chx - 4.55, Y, chz, Math.PI / 2));
  mb.collide(chx, chz, 9, 9, 0, 0.2);

  // interior: fallen beams, altar, tombstones
  const rng = pseudoSeed(71);
  for (let i = 0; i < 7; i++) {
    mb.addBox('wood', 0.32, 0.32, 7 + rng() * 6,
      cx - 12 + rng() * 26, Y + 0.85, cz - 4 + rng() * 8, rng() * 3, 1.2);
  }
  for (let i = 0; i < 8; i++) {
    mb.addBox('marble', 1.1, 0.14, 2.1, cx - 13 + rng() * 24, Y + 0.75, cz - 5 + rng() * 10, rng() * 0.5, 1.4);
  }
  mb.addBox('stoneFloor', 4.4, 1.1, 2.2, cx - 13, Y + 1.25, cz, 0, 1.6);
  mb.addBox('marble', 1.4, 0.8, 1.2, cx - 13, Y + 2.2, cz, 0, 1.0);
  cross(mb, cx - 13, Y + 2.6, cz, 0.7);

  /* ------------------ interior: sanctuary and fittings -------------- */
  const FL = Y + 0.72;
  const chX = cx - naveL / 2 - chW / 2;
  // worn marble aisle and flagstone bays
  mb.addBox('marble', 33, 0.05, 3.0, cx, FL + 0.03, cz, 0, 1.6);
  for (let i = 0; i < 18; i++) {
    mb.addBox('marble', 1.3, 0.05, 1.3, cx - 15 + (i % 6) * 1.4, FL + 0.04,
      cz - 2.0 + Math.floor(i / 6) * 1.2, 0, 1.0);
  }
  // sanctuary platform in the chancel, three steps up
  mb.addBox('stoneFloor', chW - 0.8, 0.46, naveW - 2.4, chX, FL + 0.23, cz, 0, 1.8);
  mb.addBox('marble', chW - 1.8, 0.16, naveW - 3.6, chX, FL + 0.52, cz, 0, 1.6);
  for (let i = 0; i < 3; i++) {
    mb.addBox('stoneFloor', 1.0, 0.18, 8.4 - i * 0.8,
      cx - naveL / 2 - chW + 1.2 + i * 1.05, FL + 0.09 + i * 0.15, cz, 0, 1.4);
  }
  // high altar, gilded retable, crucifix and candles
  altarTable(mb, chX + 1.6, FL + 0.62, cz, Math.PI / 2, { w: 6.4, d: 1.2, h: 1.15, candles: 6 });
  reredos(mb, chX - 2.4, FL + 0.62, cz, Math.PI / 2, { w: 7.6, h: 8.6 });
  mb.collide(chX + 1.5, cz, 2.2, 6.8, 0, 0.1);
  mb.addBox('marble', 7.0, 0.16, 1.4, chX + 3.6, FL + 0.62, cz, 0, 1.4);
  balustrade(mb, cx - naveL / 2 + 1.0, FL, cz, Math.PI / 2, 10.4);
  crucifix(mb, chX + 4.6, FL + 0.6, cz - 1.1, -Math.PI / 2, { h: 3.0 });
  // side chapels: small altars with saints in the nave bays
  for (const side of [-1, 1]) {
    const zWall = cz + side * (naveW / 2 - 1.2);
    altarTable(mb, cx - 5, FL, zWall, side > 0 ? 0 : Math.PI, { w: 2.8, d: 0.9, h: 1.0, candles: 2 });
    saintStatue(mb, cx - 5, FL + 1.45, zWall - side * 0.75, side > 0 ? 0 : Math.PI,
      { h: 2.1, robe: side > 0 ? 'saffron' : 'marble', book: side > 0 });
    stations(mb, cx - 6, Y + 2.2, cz + side * (naveW / 2 - 0.85), side > 0 ? 0 : Math.PI, 6, 4.3);
  }
  // rows of pews, still facing the high altar
  for (let i = 0; i < 7; i++) {
    const px = cx - 10 + i * 2.9;
    for (const side of [-1, 1]) {
      const tilt = i === 5 && side < 0 ? 0.16 : 0;
      pew(mb, px, FL, cz + side * 4.4, Math.PI / 2 + tilt, 5.2);
      mb.collide(px, cz + side * 4.4, 1.2, 5.2);
    }
  }
  // baptismal font, stoup, candle rack and a fallen column
  mb.addGeo('marble', new THREE.CylinderGeometry(0.72, 0.56, 1.0, 8), matrixAt(cx + 14.5, FL + 0.5, cz + 4.6, 0));
  mb.addGeo('water', new THREE.CircleGeometry(0.6, 12), matrixAt(cx + 14.5, FL + 1.02, cz + 4.6, 0, -Math.PI / 2));
  mb.addBox('wood', 1.6, 0.12, 1.6, cx + 14.5, FL + 1.14, cz + 4.6, 0.2, 1.0);
  mb.collide(cx + 14.5, cz + 4.6, 1.6, 1.6);
  stoup(mb, cx + 15.0, FL, cz - 5.4);
  candleStand(mb, cx - 7.5, FL, cz - 5.6);
  // a fallen column and its capital near the entrance
  mb.addGeo('marble', new THREE.CylinderGeometry(0.38, 0.4, 4.4, 14),
    matrixAt(cx + 13.5, FL + 0.4, cz - 5.0, 0)
      .multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2))
      .multiply(new THREE.Matrix4().makeRotationY(0.22)));
  mb.addBox('marble', 1.0, 0.4, 1.0, cx + 15.9, FL + 0.2, cz - 5.3, 0.2);
  mb.collide(cx + 13.5, cz - 5.0, 4.6, 1.2);

}

/* --------------------------- Jesuit church ------------------------- */

function jesuit(mb, flags) {
  const cx = 90, cz = -126;
  const L = 38, W = 20, wallH = 13.5, t = 1.4;
  const fz = cz + L / 2; // facade faces south

  mb.addBox('stoneFloor', W + 8, 0.8, L + 10, cx, Y + 0.4, cz, 0, 2.6);

  // nave walls
  for (const side of [-1, 1]) {
    archedWall(mb, 'plaster', {
      length: L - 6, height: wallH, thick: t, bays: 4, archW: 3.0, archH: 6.2,
      x: cx + side * (W / 2), y: Y, z: cz, ry: Math.PI / 2, ruin: 0, pier: 0.9,
    });
  }

  // facade
  const fw = W + 2.5, fh = 16.5;
  mb.addGeo('plaster', archPanel(fw, fh, 1.7, 5.4, 8.0, 2.8, 'round'),
    matrixAt(cx, Y, fz, 0));
  mb.addBox('plasterWarm', fw + 1.8, 0.7, 2.2, cx, Y + fh, fz, 0, 2.4);
  // pilasters
  for (const dx of [-9.2, -5.6, 5.6, 9.2]) {
    mb.addBox('plasterWarm', 1.2, fh, 1.0, cx + dx, Y + fh / 2, fz + 0.9, 0, 2.6);
    mb.addBox('plasterWarm', 1.7, 0.5, 1.2, cx + dx, Y + fh - 0.4, fz + 0.9, 0, 2.0);
  }
  // portal surround + steps
  mb.addGeo('plasterWarm', archPanel(8.4, 10.6, 0.5, 5.2, 7.6, 2.4),
    matrixAt(cx, Y, fz + 1.05, 0));
  for (let i = 0; i < 3; i++) {
    mb.addBox('stoneFloor', 10 - i * 0.8, 0.28, 1.4, cx, Y + 0.14 + i * 0.28, fz + 1.6 + i * 1.3, 0, 2.0);
  }
  // pediment
  const tri = new THREE.Shape();
  tri.moveTo(-fw / 2 - 0.8, 0); tri.lineTo(fw / 2 + 0.8, 0); tri.lineTo(0, 6.4); tri.closePath();
  const ped = new THREE.ExtrudeGeometry(tri, { depth: 1.6, bevelEnabled: false });
  ped.translate(0, 0, -0.8);
  mb.addGeo('plasterWarm', ped, matrixAt(cx, Y + fh + 0.35, fz, 0));
  cross(mb, cx, Y + fh + 6.4, fz, 1.5, 'marble');
  roseWindow(mb, cx, Y + 14.1, fz + 1.35, 1.7, 0, 'plasterWarm');
  // portal is left open
  for (const side of [-1, 1]) mb.collide(cx + side * 6.98, fz, 8.55, 3.4, 0, 0.2);

  // tiled gable roof
  tileRoof(mb, { w: W, l: L - 2, x: cx, y: Y + wallH, z: cz, ry: Math.PI / 2, pitch: 0.4, gable: true, gableMat: 'plaster' });

  // apse (north end)
  mb.addCyl('plaster', 9.2, 9.2, 11, 16, cx, Y + 5.5, cz - L / 2 + 2, 0);
  mb.addGeo('plaster', new THREE.SphereGeometry(9.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    matrixAt(cx, Y + 11, cz - L / 2 + 2, 0));
  mb.collide(cx, cz - L / 2 + 2, 17, 17, 0, 0.2);

  // side chapel volumes with lean-to roofs
  for (const side of [-1, 1]) {
    const scx = cx + side * (W / 2 + 3.4);
    mb.addBox('plaster', 6.4, 8.4, 13, scx, Y + 4.2, cz + 4, 0, 2.6);
    tileRoof(mb, { w: 6.4, l: 13, x: scx, y: Y + 8.4, z: cz + 4, ry: 0, pitch: 0.35, overhang: 0.5 });
    mb.collide(scx, cz + 4, 6.4, 13, 0, 0.2);
  }

  // detached belfry at the north-west corner
  const bx = cx - W / 2 - 4.5, bz = cz - L / 2 - 1;
  mb.addBox('plasterWarm', 6.2, 15.5, 6.2, bx, Y + 7.75, bz, 0, 2.8);
  mb.addBox('plasterWarm', 7.0, 0.6, 7.0, bx, Y + 15.7, bz, 0, 2.2);
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) / 2;
    const px = bx + Math.sin(a) * 3.1, pz = bz + Math.cos(a) * 3.1;
    mb.addGeo('plasterWarm', archPanel(2.2, 3.8, 0.45, 1.5, 2.0, 1.6), matrixAt(px, Y + 11.4, pz, a));
  }
  // bell
  mb.addGeo('brass', new THREE.CylinderGeometry(0.55, 0.9, 1.2, 12), matrixAt(bx, Y + 12.2, bz, 0));
  mb.collide(bx, bz, 7, 7, 0, 0.2);

  /* ----------------- interior: nave, pews and sanctuary ------------- */
  const FL = Y + 0.82;
  const apseZ = cz - L / 2 + 2;
  const sancZ = apseZ + 11.5;
  // marble floor with a darker carpet strip down the aisle
  mb.addBox('marble', W - 2.4, 0.08, L - 7.5, cx, FL + 0.04, cz + 0.8, 0, 2.0);
  mb.addBox('stoneFloor', 3.2, 0.1, L - 7.5, cx, FL + 0.06, cz + 0.8, 0, 1.4);
  // boarded timber ceiling and tie beams under the roof
  mb.addBox('bark', W - 1.8, 0.18, L - 4.5, cx, Y + 12.4, cz, 0, 3.2);
  for (let i = 0; i < 7; i++) {
    mb.addBox('bark', W - 1.4, 0.34, 0.36, cx, Y + 12.1, cz - 13 + i * 4.3, 0, 2.2);
  }
  // sanctuary platform, high altar and retable before the apse
  mb.addBox('stoneFloor', 14, 0.3, 5.4, cx, FL + 0.15, sancZ, 0, 1.8);
  mb.addBox('marble', 13, 0.16, 4.6, cx, FL + 0.39, sancZ, 0, 1.8);
  for (let i = 0; i < 2; i++) {
    mb.addBox('stoneFloor', 9 - i * 1.2, 0.16, 1.0, cx, FL + 0.1 + i * 0.14, sancZ + 2.2 + i * 0.9, 0, 1.4);
  }
  altarTable(mb, cx, FL + 0.48, sancZ, Math.PI, { w: 5.2, d: 1.2, h: 1.15, candles: 6 });
  reredos(mb, cx, FL + 0.48, apseZ + 9.35, Math.PI, { w: 8.6, h: 9.2 });
  mb.collide(cx, sancZ, 6.0, 1.8, 0, 0.1);
  balustrade(mb, cx, FL, sancZ + 3.6, 0, 11.2);
  crucifix(mb, cx + 3.4, FL + 0.4, sancZ + 0.4, Math.PI, { h: 3.1 });
  saintStatue(mb, cx - 6.6, FL + 0.5, apseZ + 9.6, Math.PI, { h: 2.5, robe: 'cloth' });
  saintStatue(mb, cx + 6.6, FL + 0.5, apseZ + 9.6, Math.PI, { h: 2.5, robe: 'saffron' });
  // six rows of pews each side of the central aisle
  for (let i = 0; i < 6; i++) {
    const pz = cz + 0.5 + i * 3.2;
    for (const side of [-1, 1]) {
      pew(mb, cx + side * 4.8, FL, pz, 0, 6.2);
      mb.collide(cx + side * 4.8, pz, 6.2, 1.2);
    }
  }
  // stained glass set into each arched bay of the nave
  for (const zz of [-138, -130, -122, -114]) {
    for (const side of [-1, 1]) stainedWindow(mb, cx + side * 10.2, Y + 1.15, zz, Math.PI / 2, 2.6, 4.5);
  }
  // side altars and their saints against the nave walls
  for (const side of [-1, 1]) {
    altarTable(mb, cx + side * 8.9, FL, -115, side > 0 ? Math.PI / 2 : -Math.PI / 2,
      { w: 2.9, d: 0.9, h: 1.0, candles: 2 });
    saintStatue(mb, cx + side * 9.0, FL + 1.4, -115, side > 0 ? Math.PI / 2 : -Math.PI / 2, { h: 2.0 });
  }
  // pulpit with sounding board and stair
  const puX = cx + 8.4, puZ = -121;
  mb.addCyl('wood', 0.5, 0.62, 2.2, 6, puX, FL + 0.9, puZ);
  mb.addGeo('wood', new THREE.CylinderGeometry(0.95, 0.8, 1.15, 6), matrixAt(puX, FL + 2.1, puZ, 0));
  mb.addGeo('wood', new THREE.CylinderGeometry(1.15, 1.0, 0.25, 6), matrixAt(puX, FL + 3.4, puZ, 0));
  mb.addBox('gold', 0.1, 0.9, 1.2, puX - 0.95, FL + 2.2, puZ, 0, 0.7);
  for (let i = 0; i < 4; i++) {
    mb.addBox('wood', 0.5, 0.2, 0.9, puX + 0.2, FL + 0.2 + i * 0.4, puZ + 1.4 + i * 0.45, 0, 0.8);
  }
  mb.collide(puX, puZ, 2.0, 2.0, 0, 0.1);
  // confessional against the east wall
  mb.addBox('wood', 0.2, 2.6, 3.4, cx + 9.0, FL + 1.3, -102.5, 0, 1.4);
  mb.addBox('wood', 1.6, 2.6, 0.2, cx + 8.2, FL + 1.3, -100.9, 0, 1.4);
  mb.addBox('wood', 1.6, 2.6, 0.2, cx + 8.2, FL + 1.3, -104.1, 0, 1.4);
  mb.addBox('cloth', 0.1, 1.8, 0.9, cx + 8.1, FL + 1.1, -102.5, 0, 1.0);
  mb.collide(cx + 8.6, -102.5, 1.6, 3.6, 0, 0.1);
  // choir loft and organ pipes above the entrance
  mb.addBox('wood', W - 2.4, 0.22, 3.6, cx, Y + 7.6, -109.6, 0, 1.8);
  for (let i = 0; i < 11; i++) {
    const px = cx - 4.4 + i * 0.88;
    mb.addCyl('silver', 0.07, 0.09, 1.4 + (i % 3) * 0.5, 8, px, Y + 8.9, -111.1, 0);
  }
  mb.addBox('bark', 10.4, 1.9, 0.5, cx, Y + 8.7, -111.4, 0, 1.4);
  for (let i = 0; i < 14; i++) {
    mb.addBox('wood', 0.09, 0.7, 0.09, cx - 9.2 + i * 1.42, Y + 8.3, -107.9, 0, 0.6);
  }
  mb.addBox('wood', W - 2.2, 0.12, 0.3, cx, Y + 8.7, -107.9, 0, 1.0);
  // hanging sanctuary lamps and stoups by the door
  for (const zz of [-118, -124, -130]) hangingLamp(mb, cx, Y + 12.3, zz, 3.6);
  stoup(mb, cx - 3.2, FL, -108.4);
  stoup(mb, cx + 3.2, FL, -108.4);
  candleStand(mb, cx - 6.8, FL, sancZ + 4.4);

}

/* ------------------------- Franciscan church ----------------------- */

function franciscan(mb, flags) {
  const cx = 175, cz = 82;
  const L = 34, W = 16, wallH = 11.5;

  mb.addBox('stoneFloor', L + 5, 0.6, W + 5, cx, Y + 0.3, cz, 0, 2.6);

  for (const side of [-1, 1]) {
    archedWall(mb, 'plasterBare', {
      length: L, height: wallH, thick: 1.5, bays: 4, archW: 5.0, archH: 6.6,
      x: cx, y: Y, z: cz + side * (W / 2), ry: 0, ruin: 0.34, style: 'pointed',
    });
  }
  // west facade (faces the lane)
  const fh = 13.4;
  mb.addGeo('plasterBare', archPanel(W + 1, fh, 1.6, 5.2, 7.6, 2.8, 'pointed'),
    matrixAt(cx - L / 2, Y, cz, Math.PI / 2));
  roseWindow(mb, cx - L / 2 - 0.9, Y + 10.6, cz, 2.1, Math.PI / 2, 'plasterBare');
  mb.addBox('plasterBare', W + 1.4, 0.5, 2.0, cx - L / 2, Y + fh, cz, Math.PI / 2, 2.4);
  for (const side of [-1, 1]) mb.collide(cx - L / 2, cz + side * 5.3, 1.7, 5.4, 0, 0.2);

  // east wall, lower and broken
  mb.addBox('plasterBare', 1.4, 8.2, W, cx + L / 2, Y + 4.1, cz, 0, 2.8);
  mb.addBox('plasterBare', 1.4, 5.0, 4.0, cx + L / 2 - 0.2, Y + 2.5, cz - 4, 0.1, 2.8);

  // columns along the nave
  for (let i = 0; i < 4; i++) {
    for (const side of [-1, 1]) {
      column(mb, cx - L / 2 + 5 + i * 7.4, Y + 0.6, cz + side * (W / 2 - 2.6), 8.4, 0.5, 'plasterBare');
    }
  }

  // tombstone floor
  const rng = pseudoSeed(19);
  for (let i = 0; i < 34; i++) {
    const px = cx - L / 2 + 2 + rng() * (L - 4);
    const pz = cz - W / 2 + 1.4 + rng() * (W - 2.8);
    mb.addBox('marble', 0.95, 0.14, 1.85, px, Y + 0.62, pz, rng() * 0.4, 1.2);
    mb.addBox('marble', 0.7, 0.06, 1.5, px, Y + 0.7, pz, rng() * 0.4, 1.2);
  }

  // cloister south of the nave
  const ccx = cx, ccz = cz + W / 2 + 12;
  const cw = 26;
  mb.addBox('stoneFloor', cw + 4, 0.5, cw + 4, ccx, Y + 0.25, ccz, 0, 2.6);
  const sides = [
    { x: ccx, z: ccz - cw / 2, ry: 0, len: cw },
    { x: ccx, z: ccz + cw / 2, ry: 0, len: cw },
    { x: ccx - cw / 2, z: ccz, ry: Math.PI / 2, len: cw },
    { x: ccx + cw / 2, z: ccz, ry: Math.PI / 2, len: cw },
  ];
  for (const s of sides) {
    const n = 7;
    for (let i = 0; i < n; i++) {
      const lx = -s.len / 2 + 1.2 + (s.len - 2.4) * (i / (n - 1));
      const [px, pz] = localToWorld(s.x, s.z, s.ry, lx, 0);
      column(mb, px, Y + 0.6, pz, 3.4, 0.38, 'plasterBare');
      if (i < n - 1) {
        const [ax, az] = localToWorld(s.x, s.z, s.ry, lx + (s.len - 2.4) / (n - 1) / 2, 0);
        mb.addGeo('plasterBare', archPanel((s.len - 2.4) / (n - 1), 3.2, 0.42, (s.len - 2.4) / (n - 1) * 0.7, 1.5, 1.8, 'round'),
          matrixAt(ax, Y + 4.0, az, s.ry));
      }
    }
    mb.addBox('plasterBare', s.len, 0.45, 0.7, s.x, Y + 5.1, s.z, s.ry, 2.2);
    // lean-to roof over the ambulatory
    const [rx, rz] = localToWorld(s.x, s.z, s.ry, 0, 1.5);
    tileRoof(mb, { w: 3.4, l: s.len + 1, x: rx, y: Y + 5.1, z: rz, ry: s.ry, pitch: 0.28, overhang: 0.4 });
  }
  mb.collide(ccx, ccz - cw / 2, cw, 1.2, 0, 0.2);
  mb.collide(ccx, ccz + cw / 2, cw, 1.2, 0, 0.2);
  mb.collide(ccx - cw / 2, ccz, 1.2, cw, 0, 0.2);
  mb.collide(ccx + cw / 2, ccz, 1.2, cw, 0, 0.2);

  // garden cross
  const [gx, gz] = [cx + 6, ccz + 3];
  mb.addBox('marble', 1.4, 0.7, 1.4, gx, Y + 0.35, gz);
  mb.addBox('marble', 0.4, 2.6, 0.4, gx, Y + 1.9, gz);
  mb.addBox('marble', 1.1, 0.3, 0.3, gx, Y + 2.8, gz);

  /* ------------------ interior: sanctuary and chapels --------------- */
  const FL = Y + 0.62;
  mb.addBox('marble', L - 4, 0.06, 3.0, cx, FL + 0.03, cz, 0, 1.6);
  // sanctuary at the east end
  mb.addBox('stoneFloor', 5.6, 0.4, W - 2.6, cx + L / 2 - 4.4, FL + 0.2, cz, 0, 1.8);
  altarTable(mb, cx + L / 2 - 5.2, FL + 0.4, cz, Math.PI / 2, { w: 4.2, d: 1.0, h: 1.0, candles: 4 });
  reredos(mb, cx + L / 2 - 1.5, FL + 0.4, cz, Math.PI / 2, { w: 4.8, h: 6.6 });
  mb.collide(cx + L / 2 - 5.2, cz, 2.0, 5.0, 0, 0.1);
  crucifix(mb, cx + L / 2 - 6.8, FL + 0.3, cz - 1.4, -Math.PI / 2, { h: 2.6 });
  // side altars in the arcade bays
  for (const side of [-1, 1]) {
    altarTable(mb, cx - 3, FL, cz + side * (W / 2 - 1.4), side > 0 ? 0 : Math.PI,
      { w: 2.6, d: 0.9, h: 0.95, candles: 2 });
    saintStatue(mb, cx - 3, FL + 1.3, cz + side * (W / 2 - 1.0), side > 0 ? 0 : Math.PI, { h: 2.0 });
  }
  // pews facing the high altar
  for (let i = 0; i < 5; i++) {
    const px = cx - 9 + i * 3.2;
    for (const side of [-1, 1]) {
      pew(mb, px, FL, cz + side * 4.2, -Math.PI / 2, 5.6);
      mb.collide(px, cz + side * 4.2, 1.2, 5.6);
    }
  }
  // cloister garth: herb beds, a well and planting
  for (const [ox, oz] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) {
    mb.addBox('stoneFloor', 6, 0.25, 6, ccx + ox, Y + 0.42, ccz + oz, 0, 1.6);
    mb.addBox('darkStone', 5.4, 0.2, 5.4, ccx + ox, Y + 0.58, ccz + oz, 0, 1.4);
    mb.addGeo('leafDark', new THREE.IcosahedronGeometry(1.2, 0), matrixAt(ccx + ox, Y + 1.2, ccz + oz, ox + oz));
    mb.addGeo('leaf', new THREE.IcosahedronGeometry(0.7, 0), matrixAt(ccx + ox + 1.2, Y + 1.0, ccz + oz - 1.0, ox));
  }
  mb.addCyl('lateriteDark', 1.2, 1.35, 1.0, 12, ccx, Y + 0.5, ccz);
  mb.addGeo('water', new THREE.CircleGeometry(0.95, 12), matrixAt(ccx, Y + 1.02, ccz, 0, -Math.PI / 2));
  mb.collide(ccx, ccz, 2.8, 2.8, 0, 0.1);

}

/* --------------------------- Misericórdia -------------------------- */

function misericordia(mb) {
  const cx = -303, cz = -62;
  const L = 15, W = 9, H = 8.2;

  mb.addBox('stoneFloor', L + 3, 0.5, W + 3, cx, Y + 0.25, cz, 0, 2.4);
  archedWall(mb, 'plasterBare', {
    length: L, height: H, thick: 1.2, bays: 3, archW: 2.6, archH: 4.4,
    x: cx, y: Y, z: cz - W / 2, ry: 0, ruin: 0.42,
  });
  archedWall(mb, 'plasterBare', {
    length: L, height: H, thick: 1.2, bays: 3, archW: 2.6, archH: 4.4,
    x: cx, y: Y, z: cz + W / 2, ry: 0, ruin: 0.55,
  });
  // gable end facing the rampart
  mb.addGeo('plasterBare', archPanel(W, H + 2, 1.4, 3.0, 4.6, 2.6),
    matrixAt(cx - L / 2, Y, cz, Math.PI / 2));
  const tri = new THREE.Shape();
  tri.moveTo(-W / 2, 0); tri.lineTo(W / 2, 0); tri.lineTo(0, 3.2); tri.closePath();
  const g = new THREE.ExtrudeGeometry(tri, { depth: 1.2, bevelEnabled: false });
  g.translate(0, 0, -0.6);
  mb.addGeo('plasterBare', g, matrixAt(cx - L / 2, Y + H + 2, cz, Math.PI / 2));
  cross(mb, cx - L / 2 - 0.6, Y + H + 5.1, cz, 0.8, 'plasterBare');
  mb.addBox('plasterBare', 1.3, 6.2, W, cx + L / 2, Y + 3.1, cz, 0, 2.6);
  // walkable walls, with the west arch left open
  mb.collide(cx, cz - W / 2, L, 1.5, 0, 0.15);
  mb.collide(cx, cz + W / 2, L, 1.5, 0, 0.15);
  mb.collide(cx + L / 2, cz, 1.6, W + 1, 0, 0.15);
  for (const side of [-1, 1]) mb.collide(cx - L / 2, cz + side * 3.1, 1.6, 2.9, 0, 0.15);

  /* ----------------------- interior fittings ------------------------ */
  const FL = Y + 0.5;
  mb.addBox('stoneFloor', L - 2.4, 0.16, W - 2.2, cx, FL + 0.08, cz, 0, 1.6);
  altarTable(mb, cx + L / 2 - 3.2, FL + 0.2, cz, Math.PI / 2, { w: 3.0, d: 0.9, h: 1.0, candles: 2 });
  crucifix(mb, cx + L / 2 - 0.9, FL + 0.2, cz, Math.PI / 2, { h: 2.2 });
  saintStatue(mb, cx - 2.5, FL + 0.2, cz - 2.6, 0, { h: 1.9, robe: 'saffron' });
  mb.addBox('marble', 2.2, 0.9, 1.0, cx - 3.6, FL + 0.55, cz + 2.3, 0.1, 1.2);
  mb.addBox('marble', 2.4, 0.18, 1.2, cx - 3.6, FL + 1.06, cz + 2.3, 0.1, 1.0);
  for (let i = 0; i < 5; i++) {
    mb.addBox('marble', 1.0, 0.12, 1.9, cx - 5.2 + i * 2.1, FL + 0.2, cz - 1.3, 0.05, 1.1);
  }
  candleStand(mb, cx + 2.2, FL, cz + 2.6);
}

/* ------------------------------ citadel ---------------------------- */

function citadel(mb) {
  const cx = -245, cz = -188;
  const w = 46, d = 38, h = 6.2;

  mb.addBox('lateriteDark', w + 2, 0.8, d + 2, cx, Y + 0.4, cz, 0, 2.6);
  // perimeter walls with a gate on the east
  mb.addBox('laterite', w, h, 1.6, cx, Y + h / 2, cz - d / 2, 0, 2.8);
  mb.addBox('laterite', w, h, 1.6, cx, Y + h / 2, cz + d / 2, 0, 2.8);
  mb.addBox('laterite', 1.6, h, d, cx - w / 2, Y + h / 2, cz, 0, 2.8);
  mb.addBox('laterite', 1.6, h, d * 0.42, cx + w / 2, Y + h / 2, cz - d * 0.29, 0, 2.8);
  mb.addBox('laterite', 1.6, h, d * 0.42, cx + w / 2, Y + h / 2, cz + d * 0.29, 0, 2.8);
  mb.addGeo('laterite', archPanel(9, h + 1.5, 1.5, 3.6, 4.2, 2.6),
    matrixAt(cx + w / 2, Y, cz, Math.PI / 2));
  mb.collide(cx, cz - d / 2, w, 2.4, 0, 0.2);
  mb.collide(cx, cz + d / 2, w, 2.4, 0, 0.2);
  mb.collide(cx - w / 2, cz, 2.4, d, 0, 0.2);
  mb.collide(cx + w / 2, cz - d * 0.29, 2.4, d * 0.42, 0, 0.2);
  mb.collide(cx + w / 2, cz + d * 0.29, 2.4, d * 0.42, 0, 0.2);

  // corner turrets
  for (const [sx, sz] of [[-1, -1], [1, 1]]) {
    mb.addCyl('laterite', 2.9, 3.3, h + 3, 12, cx + sx * w / 2, Y + (h + 3) / 2, cz + sz * d / 2);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      mb.addBox('laterite', 1.0, 0.9, 0.5,
        cx + sx * w / 2 + Math.cos(a) * 2.8, Y + h + 3.5, cz + sz * d / 2 + Math.sin(a) * 2.8, -a);
    }
  }

  // keep
  const kx = cx - 12, kz = cz - 8;
  mb.addBox('laterite', 11, 16, 11, kx, Y + 8, kz, 0, 3.0);
  mb.addBox('lateriteDark', 12.2, 0.5, 12.2, kx, Y + 16.2, kz, 0, 2.2);
  for (let i = 0; i < 4; i++) {
    for (let j = -2; j <= 2; j++) {
      const px = kx + (i < 2 ? (i ? 5.4 : -5.4) : j * 2.2);
      const pz = kz + (i < 2 ? j * 2.2 : (i === 2 ? 5.4 : -5.4));
      mb.addBox('laterite', 1.2, 1.1, 0.55, px, Y + 17.0, pz, i < 2 ? 0 : Math.PI / 2);
    }
  }
  mb.addGeo('laterite', archPanel(3.2, 4.2, 0.6, 1.7, 2.0, 2.0),
    matrixAt(kx, Y, kz + 5.55, 0));
  // slit windows
  for (let i = 0; i < 3; i++) {
    mb.addBox('iron', 0.22, 1.3, 0.4, kx - 5.55, Y + 7 + i * 3, kz - 2 + i * 2, 0);
  }
  mb.collide(kx, kz, 11.6, 11.6, 0, 0.2);

  // storehouse + tiled roof
  const sx = cx + 10, sz = cz + 6;
  mb.addBox('plasterBare', 16, 5.4, 8, sx, Y + 2.7, sz, 0, 2.8);
  tileRoof(mb, { w: 8, l: 16, x: sx, y: Y + 5.4, z: sz, ry: Math.PI / 2, pitch: 0.34, overhang: 0.6 });
  mb.collide(sx, sz, 16.6, 8.6, 0, 0.2);

  // cistern
  const wx = cx + 8, wz = cz - 10;
  mb.addCyl('lateriteDark', 2.6, 2.8, 1.1, 16, wx, Y + 0.55, wz);
  mb.addCyl('stoneFloor', 2.1, 2.1, 0.1, 16, wx, Y + 0.62, wz);
  mb.addGeo('water', new THREE.CircleGeometry(2.0, 16), matrixAt(wx, Y + 0.72, wz, 0, -Math.PI / 2));

  // benches and stores inside
  for (let i = 0; i < 5; i++) {
    mb.addBox('wood', 1.2, 0.9, 3.4, cx + 6 + i * 2.4, Y + 0.45, cz - 12, 0.3, 1.4);
  }
}

/* ------------------------------ temple ----------------------------- */

function shikhara(mb, x, y, z, size = 7, tiers = 7) {
  // stepped, tapering curvilinear tower
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const s = size * (1 - t * 0.62);
    const h = (size * 0.85) / tiers;
    mb.addBox('sandstone', s, h, s, x, y + h * (i + 0.5), z, 0, 2.2);
    // carved band
    mb.addBox('white', s + 0.24, 0.14, s + 0.24, x, y + h * (i + 0.92), z, 0, 1.6);
    // corner offsets
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      mb.addBox('sandstone', s * 0.26, h * 0.8, s * 0.26,
        x + dx * s * 0.44, y + h * (i + 0.5), z + dz * s * 0.44, 0, 1.8);
    }
  }
  const topY = y + size * 0.85;
  mb.addGeo('white', new THREE.CylinderGeometry(size * 0.34, size * 0.4, 0.5, 16), matrixAt(x, topY + 0.25, z, 0));
  mb.addGeo('white', new THREE.SphereGeometry(size * 0.27, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), matrixAt(x, topY + 0.5, z, 0));
  mb.addCyl('gold', 0.16, 0.28, 1.5, 10, x, topY + 1.55, z);
  mb.addGeo('gold', new THREE.SphereGeometry(0.26, 10, 8), matrixAt(x, topY + 2.35, z, 0));
}

function temple(mb, flags) {
  const cx = 468, cz = -64;
  const px = 22, pz = 19;
  // compound
  mb.addBox('stoneFloor', px + 4, 0.6, pz + 4, cx, Y + 0.3, cz, 0, 2.6);
  const wallH = 2.4;
  mb.addBox('white', px + 4, wallH, 0.7, cx, Y + wallH / 2, cz - pz / 2 - 2, 0, 2.2);
  mb.addBox('white', px + 4, wallH, 0.7, cx, Y + wallH / 2, cz + pz / 2 + 2, 0, 2.2);
  mb.addBox('white', 0.7, wallH, pz + 4, cx - px / 2 - 2, Y + wallH / 2, cz, 0, 2.2);
  mb.addBox('white', 0.7, wallH, pz + 4, cx + px / 2 + 2, Y + wallH / 2, cz, 0, 2.2);
  mb.collide(cx, cz - pz / 2 - 2, px + 4, 1.0, 0, 0.2);
  mb.collide(cx, cz + pz / 2 + 2, px + 4, 1.0, 0, 0.2);
  mb.collide(cx - px / 2 - 2, cz - pz / 2 - 0.5, 1.0, pz - 4, 0, 0.2);
  mb.collide(cx - px / 2 - 2, cz + pz / 2 + 0.5, 1.0, pz - 4, 0, 0.2);
  mb.collide(cx + px / 2 + 2, cz, 1.0, pz + 4, 0, 0.2);

  // gateway (torana) facing west
  mb.addBox('white', 1.3, 4.8, 1.3, cx - px / 2 - 2, Y + 2.4, cz - 3, 0, 2.0);
  mb.addBox('white', 1.3, 4.8, 1.3, cx - px / 2 - 2, Y + 2.4, cz + 3, 0, 2.0);
  mb.addBox('sandstone', 1.8, 0.9, 8.4, cx - px / 2 - 2, Y + 5.2, cz, Math.PI / 2, 2.0);
  mb.addBox('red', 0.2, 0.5, 8.0, cx - px / 2 - 2.05, Y + 4.7, cz, Math.PI / 2, 1.4);

  // plinth (jagati)
  mb.addBox('sandstone', 17, 1.1, 16, cx, Y + 1.15, cz, 0, 2.6);
  mb.addBox('white', 17.3, 0.2, 16.3, cx, Y + 1.78, cz, 0, 2.0);
  // steps on the west
  for (let i = 0; i < 3; i++) {
    mb.addBox('sandstone', 4.6 - i * 0.4, 0.36, 1.2, cx - 8.5 - i * 0.5, Y + 0.3 + i * 0.36, cz, 0, 1.8);
  }

  // mandapa: pillars and tiered roof
  const mandW = 9, mandD = 9, mandX = cx - 3.0, mandZ = cz;
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      if (i > 0 && i < 3 && j > 0 && j < 3) continue;
      const x = mandX - mandW / 2 + 0.9 + i * ((mandW - 1.8) / 3);
      const z = mandZ - mandD / 2 + 0.9 + j * ((mandD - 1.8) / 3);
      mb.addGeo('sandstone', new THREE.CylinderGeometry(0.32, 0.38, 3.4, 8), matrixAt(x, Y + 1.9 + 1.7, z, 0));
      mb.addBox('white', 0.9, 0.22, 0.9, x, Y + 1.9 + 3.4, z, 0, 1.2);
    }
  }
  mb.addBox('sandstone', mandW + 1.6, 0.4, mandD + 1.6, mandX, Y + 1.9 + 3.75, mandZ, 0, 2.2);
  // tiered roof
  let ry = Y + 1.9 + 3.95;
  for (let i = 0; i < 3; i++) {
    const s = (mandW + 1.2) * (1 - i * 0.2);
    mb.addBox('sandstone', s, 0.5, s, mandX, ry + 0.25, mandZ, 0, 2.2);
    mb.addBox('white', s + 0.2, 0.12, s + 0.2, mandX, ry + 0.55, mandZ, 0, 1.6);
    ry += 0.85;
  }
  mb.addGeo('gold', new THREE.SphereGeometry(0.4, 10, 8), matrixAt(mandX, ry + 0.3, mandZ, 0));

  // garbhagriha: walls with a west doorway, the Devi enshrined within
  const gx = cx + 5.6;
  const gY = Y + 1.9;
  mb.addBox('sandstone', 7.2, 4.4, 0.6, gx, gY + 2.2, cz - 3.3, 0, 2.6);
  mb.addBox('sandstone', 7.2, 4.4, 0.6, gx, gY + 2.2, cz + 3.3, 0, 2.6);
  mb.addBox('sandstone', 0.6, 4.4, 6.0, gx + 3.3, gY + 2.2, cz, 0, 2.6);
  for (const side of [-1, 1]) {
    mb.addBox('sandstone', 0.6, 4.4, 2.35, gx - 3.3, gY + 2.2, cz + side * 2.12, 0, 2.6);
  }
  mb.addBox('sandstone', 0.6, 1.4, 1.9, gx - 3.3, gY + 3.7, cz, 0, 2.2);
  mb.addBox('white', 7.6, 0.3, 7.6, gx, gY + 4.55, cz, 0, 2.0);
  shikhara(mb, gx, gY + 4.7, cz, 7.6, 7);
  // silver-plated doorway, threshold and hanging bell
  for (const side of [-1, 1]) {
    mb.addBox('silver', 0.16, 3.0, 0.24, gx - 3.4, gY + 1.5, cz + side * 1.02, 0, 0.9);
  }
  mb.addBox('silver', 0.22, 0.26, 2.3, gx - 3.4, gY + 3.0, cz, 0, 0.9);
  mb.addBox('gold', 0.34, 0.16, 2.5, gx - 3.4, gY + 3.2, cz, 0, 0.8);
  mb.addBox('sandstone', 0.9, 0.16, 2.2, gx - 2.9, gY + 0.08, cz, 0, 1.2);
  templeBell(mb, gx - 2.55, gY + 3.45, cz, 0.6);
  // marble sanctum floor and carved ceiling
  mb.addBox('marble', 5.9, 0.14, 5.9, gx, gY + 0.07, cz, 0, 1.6);
  mb.addBox('sandstone', 5.9, 0.26, 5.9, gx, gY + 4.3, cz, 0, 1.8);
  // Vajreshwari Devi on her lotus throne, tiger at her feet
  deviMurti(mb, gx + 0.3, gY + 0.14, cz, Math.PI / 2, { s: 0.8 });
  tiger(mb, gx + 2.3, gY + 0.14, cz + 1.6, Math.PI, 0.5);
  niche(mb, gx + 3.05, gY + 1.2, cz - 2.2, Math.PI / 2, 1.1, 1.7);
  niche(mb, gx + 3.05, gY + 1.2, cz + 2.2, Math.PI / 2, 1.1, 1.7);
  brassLamp(mb, gx - 2.4, gY + 0.14, cz - 2.2);
  brassLamp(mb, gx - 2.4, gY + 0.14, cz + 2.2);
  trishulStand(mb, gx - 2.7, gY + 0.14, cz + 2.6, 0.9);
  mb.collide(gx, cz - 3.3, 7.2, 1.0);
  mb.collide(gx, cz + 3.3, 7.2, 1.0);
  mb.collide(gx + 3.3, cz, 1.0, 7.2);
  mb.collide(gx - 3.3, cz - 2.12, 1.0, 2.4);
  mb.collide(gx - 3.3, cz + 2.12, 1.0, 2.4);

  // dhwaja stambha (flag pole) and lamp tower
  mb.addCyl('gold', 0.14, 0.22, 11, 10, cx - 9.5, Y + 6.6, cz + 5.5);
  mb.addBox('gold', 1.2, 0.16, 0.16, cx - 9.5, Y + 11.2, cz + 5.5);
  const flag = makeFlag(0xd86a1f);
  flag.position.set(cx - 9.5, Y + 11.1, cz + 5.5);
  flags.push(flag);

  // deepmalaya — tiered lamp tower
  const lx = cx + 9.2, lz = cz + 7.6;
  for (let i = 0; i < 5; i++) {
    const s = 2.2 - i * 0.34;
    mb.addBox('sandstone', s, 0.55, s, lx, Y + 0.8 + i * 1.15, lz, 0, 1.6);
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2;
      mb.addGeo('gold', new THREE.SphereGeometry(0.1, 6, 5),
        matrixAt(lx + Math.cos(a) * (s / 2 + 0.1), Y + 1.1 + i * 1.15, lz + Math.sin(a) * (s / 2 + 0.1), 0));
    }
  }
  mb.collide(lx, lz, 2.4, 2.4, 0, 0.1);

  // tulsi shrine
  mb.addBox('white', 1.6, 1.3, 1.6, cx - 8.4, Y + 1.1, cz - 5.4, 0, 1.6);
  mb.addBox('red', 1.8, 0.2, 1.8, cx - 8.4, Y + 1.85, cz - 5.4, 0, 1.2);

  /* ------------ Nageshwar Shiva shrine, north of the mandapa -------- */
  const nY = Y + 1.9;
  const nx = cx - 3.0, nz = cz - 6.9;
  mb.addBox('sandstone', 4.8, 4.2, 0.55, nx, nY + 2.1, nz - 1.5, 0, 2.4);
  mb.addBox('sandstone', 0.55, 4.2, 3.0, nx - 2.15, nY + 2.1, nz, 0, 2.4);
  mb.addBox('sandstone', 0.55, 4.2, 3.0, nx + 2.15, nY + 2.1, nz, 0, 2.4);
  for (const side of [-1, 1]) {
    mb.addBox('sandstone', 1.4, 4.2, 0.55, nx + side * 1.4, nY + 2.1, nz + 1.5, 0, 2.4);
  }
  mb.addBox('sandstone', 4.5, 1.5, 0.55, nx, nY + 3.4, nz + 1.5, 0, 2.2);
  mb.addBox('white', 4.8, 0.3, 3.9, nx, nY + 4.3, nz, 0, 1.8);
  mb.addCyl('white', 1.9, 2.1, 0.7, 16, nx, nY + 4.75, nz);
  mb.addGeo('white', new THREE.SphereGeometry(2.0, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    matrixAt(nx, nY + 5.1, nz, 0));
  kalash(mb, nx, nY + 6.9, nz, 0.7);
  mb.addBox('marble', 3.8, 0.14, 2.7, nx, nY + 0.08, nz, 0, 1.5);
  shivling(mb, nx, nY + 0.15, nz, { s: 0.92, drip: true, dripY: 1.4 });
  brassLamp(mb, nx - 1.5, nY + 0.15, nz - 0.95);
  brassLamp(mb, nx + 1.5, nY + 0.15, nz - 0.95);
  niche(mb, nx, nY + 1.5, nz - 1.32, Math.PI, 1.0, 1.4);
  mb.collide(nx, nz - 1.5, 4.8, 1.0);
  mb.collide(nx - 2.15, nz, 1.0, 3.2);
  mb.collide(nx + 2.15, nz, 1.0, 3.2);
  mb.collide(nx - 1.4, nz + 1.5, 1.6, 1.0);
  mb.collide(nx + 1.4, nz + 1.5, 1.6, 1.0);
  nandiFigure(mb, nx, nY + 0.03, cz - 2.4, Math.PI / 2, 0.8);
  mb.collide(nx, cz - 2.4, 2.4, 1.5);
  // brass lamps and a garland stall in the courtyard
  brassLamp(mb, cx - 9.5, Y + 1.86, cz + 2.2, 1.2);
  brassLamp(mb, cx - 9.5, Y + 1.86, cz - 2.2, 1.2);
  for (const side of [-1, 1]) {
    mb.addBox('saffron', 0.5, 0.1, 2.4, cx - 8.6, Y + 1.95, cz + side * 4.6, 0, 0.9);
    mb.addBox('gold', 0.4, 0.1, 2.2, cx - 8.6, Y + 2.02, cz + side * 4.6, 0, 0.8);
  }
}

/* --------------------------- town ruins ---------------------------- */

function pseudoSeed(seed) {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function town(mb) {
  const rand = pseudoSeed(211);
  const startX = -10, startZ = 20;
  const cols = 6, rows = 4;
  const cellX = 30, cellZ = 34;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = startX + c * cellX + (rand() - 0.5) * 5;
      const cz = startZ + r * cellZ + (rand() - 0.5) * 5;
      // keep the lanes clear
      if (Math.abs(cx - 20) < 12) continue;
      if (Math.hypot(cx - 90, cz + 120) < 40) continue;
      if (Math.hypot(cx - 175, cz - 82) < 34) continue;
      if (rand() > 0.82) continue;

      const w = 12 + rand() * 6;
      const d = 9 + rand() * 5;
      const h = 1.6 + rand() * 3.4;
      const ry = (rand() - 0.5) * 0.16;

      // plinth and low ruined walls
      mb.addBox('stoneFloor', w + 1.4, 0.35, d + 1.4, cx, Y + 0.18, cz, ry, 2.4);
      const wallMat = rand() > 0.5 ? 'laterite' : 'plasterBare';
      mb.addBox(wallMat, w, h, 0.7, cx, Y + h / 2, cz - d / 2, ry, 2.6);
      mb.addBox(wallMat, w, h * (0.55 + rand() * 0.45), 0.7, cx, Y + h * 0.3, cz + d / 2, ry, 2.6);
      mb.addBox(wallMat, 0.7, h * 0.8, d, cx - w / 2, Y + h * 0.4, cz, ry, 2.6);
      // doorway gap on the lane side
      mb.addBox(wallMat, 0.7, h * (0.5 + rand() * 0.4), d * 0.34, cx + w / 2, Y + h * 0.3, cz - d * 0.3, ry, 2.6);
      mb.addBox(wallMat, 0.7, h * 0.35, d * 0.34, cx + w / 2, Y + h * 0.18, cz + d * 0.3, ry, 2.6);

      // part of a gable
      if (rand() > 0.5) {
        const tri = new THREE.Shape();
        tri.moveTo(-w / 2, 0); tri.lineTo(w / 2, 0); tri.lineTo(0, 2.2 + rand() * 1.4); tri.closePath();
        const g = new THREE.ExtrudeGeometry(tri, { depth: 0.6, bevelEnabled: false });
        g.translate(0, 0, -0.3);
        const [gx, gz] = localToWorld(cx, cz, ry, 0, -d / 2);
        mb.addGeo(wallMat, g, matrixAt(gx, Y + h, gz, ry));
      }

      // occasional surviving roof
      if (rand() > 0.68 && h > 3) {
        tileRoof(mb, { w, l: d, x: cx, y: Y + h, z: cz, ry: ry + Math.PI / 2, pitch: 0.36, overhang: 0.4 });
      }

      // fallen masonry and a doorway
      mb.addBox('lateriteDark', 1.4, 0.5, 0.9, cx + w * 0.2, Y + 0.3, cz + d * 0.1, rand() * 3, 1.6);
      if (rand() > 0.55) {
        mb.addCyl('stoneFloor', 1.1, 1.1, 0.7, 10, cx - w * 0.25, Y + 0.35, cz - d * 0.2);
      }
      mb.collide(cx, cz, w, d, ry, 0.1);
    }
  }

  // a stone cross at the crossroads
  const px = 46, pz = -6;
  mb.addBox('stoneFloor', 3.2, 0.6, 3.2, px, Y + 0.3, pz, 0.2, 1.8);
  mb.addBox('marble', 1.0, 1.2, 1.0, px, Y + 1.2, pz, 0.2, 1.4);
  mb.addBox('marble', 0.5, 4.6, 0.5, px, Y + 4.1, pz, 0.2, 1.4);
  mb.addBox('marble', 2.0, 0.42, 0.42, px, Y + 5.4, pz, 0.2, 1.4);
  mb.collide(px, pz, 2.4, 2.4, 0, 0.1);
}

/* ------------------------------ wells ------------------------------ */

function well(mb, x, z, r = 2.3) {
  mb.addCyl('lateriteDark', r, r + 0.25, 1.3, 16, x, Y + 0.65, z);
  mb.addCyl('stoneFloor', r - 0.35, r - 0.35, 0.12, 16, x, Y + 1.18, z);
  mb.addGeo('water', new THREE.CircleGeometry(r - 0.3, 16), matrixAt(x, Y + 1.22, z, 0, -Math.PI / 2));
  for (const side of [-1, 1]) {
    mb.addBox('laterite', 0.4, 2.6, 0.4, x + side * (r - 0.2), Y + 2.3, z, 0, 1.4);
  }
  mb.addBox('wood', r * 2.1, 0.28, 0.34, x, Y + 3.55, z, 0, 1.2);
  mb.addCyl('wood', 0.12, 0.12, 0.4, 8, x, Y + 3.2, z);
  mb.collide(x, z, r * 2 + 0.6, r * 2 + 0.6, 0, 0.1);
}

/* ------------------------------ build ------------------------------ */

export function buildBuildings(scene, ctx) {
  const { materials, colliders } = ctx;
  const mb = new MeshBuilder(materials, colliders);
  const flags = [];

  stJoseph(mb, flags);
  jesuit(mb, flags);
  franciscan(mb, flags);
  misericordia(mb);
  citadel(mb);
  temple(mb, flags);
  town(mb);
  well(mb, -30, 30);
  well(mb, 96, 148);
  well(mb, 344, -86, 2.0);

  const group = mb.flush(scene, 'buildings');
  for (const f of flags) scene.add(f);

  // soft grounding under the mass of each monument
  createContactShadows(scene, [
    { x: -140, z: -120, w: 56, d: 34 },
    { x: 90, z: -126, w: 44, d: 62 },
    { x: 175, z: 92, w: 50, d: 60 },
    { x: -303, z: -62, w: 24, d: 18 },
    { x: -245, z: -188, w: 58, d: 50 },
    { x: 468, z: -64, w: 34, d: 30 },
    { x: -96, z: 176, w: 14, d: 14 },
    { x: 312, z: -74, w: 34, d: 26 },
    { x: -290, z: 105, w: 24, d: 20 },
  ]);

  return { group, flags, solid: colliders };
}
