import * as THREE from 'three';
import { matrixAt, localToWorld } from './build.js';

/* ------------------------------------------------------------------ *
 *  Interior furnishings shared by the churches, the Vajreshwari
 *  mandir and the hill shrine: altars, retables, statues, crucifixes,
 *  pews, lamps, Shivlings and the Devi murti.
 * ------------------------------------------------------------------ */

const TAU = Math.PI * 2;

/* --------------------------- Christianity -------------------------- */

/** Robed saint / Jesus statue on a small plinth, facing local -Z. */
export function saintStatue(mb, x, y, z, ry = 0, o = {}) {
  const s = (o.h || 2.15) / 2.15;
  const robe = o.robe || 'marble';
  const skin = o.skin || 'marble';
  mb.addBox('marble', 1.0 * s, 0.26 * s, 0.8 * s, x, y + 0.13 * s, z, ry, 1.0);
  mb.addBox('gold', 1.06 * s, 0.06 * s, 0.86 * s, x, y + 0.28 * s, z, ry, 1.0);
  // long robe
  mb.addCyl(robe, 0.26 * s, 0.46 * s, 1.25 * s, 12, x, y + 0.92 * s, z, ry);
  // chest and shoulders
  mb.addBox(robe, 0.52 * s, 0.56 * s, 0.34 * s, x, y + 1.62 * s, z, ry, 0.9);
  // arms, open in blessing
  for (const side of [-1, 1]) {
    const [ax, az] = localToWorld(x, z, ry, side * 0.28 * s, -0.04 * s);
    mb.addGeo(robe, new THREE.CylinderGeometry(0.075 * s, 0.1 * s, 0.7 * s, 8),
      matrixAt(ax, y + 1.5 * s, az, ry)
        .multiply(new THREE.Matrix4().makeRotationZ(side * 0.5)));
    const [hx, hz] = localToWorld(x, z, ry, side * 0.44 * s, -0.1 * s);
    mb.addGeo(skin, new THREE.SphereGeometry(0.07 * s, 8, 6), matrixAt(hx, y + 1.2 * s, hz, ry));
  }
  // head, hair, halo
  mb.addGeo(skin, new THREE.SphereGeometry(0.16 * s, 12, 10), matrixAt(x, y + 2.02 * s, z, ry));
  mb.addGeo('bark', new THREE.SphereGeometry(0.175 * s, 10, 8, 0, TAU, 0, Math.PI * 0.62),
    matrixAt(x, y + 2.05 * s, z, ry));
  if (o.halo !== false) {
    mb.addGeo('gold', new THREE.TorusGeometry(0.2 * s, 0.028 * s, 6, 16),
      matrixAt(x, y + 2.06 * s, z + 0.03, ry));
  }
  // mantle falling behind
  mb.addBox(robe, 0.6 * s, 1.0 * s, 0.12 * s, x, y + 1.35 * s, localToWorld(x, z, ry, 0, 0.2)[1], ry, 0.9);
  if (o.book) {
    const [bx, bz] = localToWorld(x, z, ry, -0.18 * s, -0.34 * s);
    mb.addBox('bark', 0.34 * s, 0.09 * s, 0.26 * s, bx, y + 1.32 * s, bz, ry + 0.3, 0.8);
  }
}

/** Standing crucifix with corpus — the focus of every altar. */
export function crucifix(mb, x, y, z, ry = 0, o = {}) {
  const s = (o.h || 2.6) / 2.6;
  mb.addBox('bark', 0.24 * s, 2.6 * s, 0.16 * s, x, y + 1.3 * s, z, ry, 0.7);
  mb.addBox('bark', 1.4 * s, 0.22 * s, 0.16 * s, x, y + 1.92 * s, z, ry, 0.7);
  mb.addBox('gold', 0.4 * s, 0.14 * s, 0.06 * s, x, y + 2.52 * s, z, ry, 0.5);
  // corpus
  const [cx2, cz2] = localToWorld(x, z, ry, 0, 0.12);
  mb.addBox('marble', 0.22 * s, 0.62 * s, 0.14 * s, cx2, y + 1.62 * s, cz2, ry, 0.6);
  mb.addBox('marble', 0.16 * s, 0.4 * s, 0.12 * s, cx2, y + 1.1 * s, cz2, ry, 0.6);
  mb.addGeo('marble', new THREE.SphereGeometry(0.1 * s, 8, 6), matrixAt(cx2, y + 2.0 * s, cz2, ry));
  for (const side of [-1, 1]) {
    const [ax, az] = localToWorld(cx2, cz2, ry, side * 0.38 * s, 0);
    mb.addBox('marble', 0.68 * s, 0.09 * s, 0.09 * s, ax, y + 1.86 * s, az, ry, 0.5);
  }
  mb.addBox('cloth', 0.24 * s, 0.16 * s, 0.16 * s, cx2, y + 1.31 * s, cz2, ry, 0.5);
}

/** Stone altar with gradine, tabernacle, candlesticks and a crucifix. */
export function altarTable(mb, x, y, z, ry = 0, o = {}) {
  const w = o.w || 3.4;
  const d = o.d || 1.1;
  const h = o.h || 1.15;
  // predella + steps
  mb.addBox('stoneFloor', w + 1.6, 0.22, d + 1.6, x, y + 0.11, z, ry, 1.6);
  mb.addBox('marble', w, h, d, x, y + 0.75, z, ry, 1.2);
  // frontal (antependium)
  const [fx, fz] = localToWorld(x, z, ry, 0, -(d / 2 + 0.03));
  mb.addBox(o.cloth || 'cloth', w - 0.3, h - 0.24, 0.08, fx, y + 0.76, fz, ry, 0.9);
  mb.addBox('gold', w - 0.22, 0.1, 0.11, fx, y + 1.22, fz, ry, 0.7);
  mb.addBox('gold', 0.9, 0.5, 0.11, fx, y + 0.86, fz, ry, 0.7);
  // mensa slab
  mb.addBox('marble', w + 0.3, 0.14, d + 0.3, x, y + 1.4, z, ry, 1.2);
  // gradine + tabernacle
  const [gx, gz] = localToWorld(x, z, ry, 0, d * 0.24);
  mb.addBox('marble', w, 0.34, d * 0.5, gx, y + 1.66, gz, ry, 1.0);
  mb.addBox('gold', 0.86, 0.72, 0.6, gx, y + 2.06, gz, ry, 0.7);
  mb.addBox('saffronDeep', 0.4, 0.5, 0.06, gx, y + 2.02, localToWorld(gx, gz, ry, 0, -0.32)[1], ry, 0.6);
  // candlesticks
  const n = o.candles ?? 4;
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : (i / (n - 1) - 0.5);
    const [px, pz] = localToWorld(x, z, ry, t * (w - 0.7), d * 0.24);
    mb.addCyl('brass', 0.05, 0.16, 0.5, 8, px, y + 1.62, pz);
    mb.addCyl('white', 0.035, 0.045, 0.42, 6, px, y + 2.06, pz);
    mb.addGeo('gold', new THREE.ConeGeometry(0.045, 0.16, 6), matrixAt(px, y + 2.34, pz, 0));
  }
  // cross above the tabernacle
  mb.addBox('bark', 0.1, 1.15, 0.08, gx, y + 2.95, gz, ry, 0.6);
  mb.addBox('bark', 0.55, 0.09, 0.08, gx, y + 3.22, gz, ry, 0.6);
  mb.addGeo('gold', new THREE.SphereGeometry(0.055, 6, 5), matrixAt(gx, y + 2.9, gz, 0));
}

/** Gilded retable with niches and statues, set against a sanctuary wall. */
export function reredos(mb, x, y, z, ry = 0, o = {}) {
  const w = o.w || 6.6;
  const h = o.h || 7.4;
  const [dx, dz] = localToWorld(x, z, ry, 0, 0.25);
  mb.addBox('sandstone', w + 0.6, 0.5, 1.1, dx, y + 0.25, dz, ry, 1.6);
  mb.addBox('marble', w, h, 0.55, dx, y + h / 2, dz, ry, 1.4);
  mb.addBox('gold', w + 0.24, 0.22, 0.66, dx, y + h + 0.1, dz, ry, 1.0);
  // three framed niches
  for (let i = -1; i <= 1; i++) {
    const [nx, nz] = localToWorld(dx, dz, ry, i * w * 0.29, -0.32);
    mb.addBox('saffronDeep', w * 0.23, h * 0.6, 0.12, nx, y + h * 0.46, nz, ry, 0.9);
    mb.addBox('gold', w * 0.26, h * 0.63, 0.06, nx, y + h * 0.46, nz, ry, 1.1);
    // small statue in the central niche only, painted panels on the flanks
    if (i === 0) {
      const [sx, sz] = localToWorld(nx, nz, ry, 0, -0.2);
      saintStatue(mb, sx, y + h * 0.2, sz, ry, { h: 2.6, robe: 'saffron', halo: true });
    } else {
      const [px, pz] = localToWorld(nx, nz, ry, 0, -0.16);
      mb.addBox('plasterWarm', w * 0.15, h * 0.34, 0.06, px, y + h * 0.4, pz, ry, 0.8);
      mb.addBox('red', w * 0.11, h * 0.26, 0.06, px, y + h * 0.4, pz, ry, 0.7);
    }
  }
  // crowning pediment
  const tri = new THREE.Shape();
  tri.moveTo(-w * 0.34, 0); tri.lineTo(w * 0.34, 0); tri.lineTo(0, 1.7); tri.closePath();
  const g = new THREE.ExtrudeGeometry(tri, { depth: 0.4, bevelEnabled: false });
  g.translate(0, 0, -0.2);
  mb.addGeo('gold', g, matrixAt(dx, y + h + 0.3, dz, ry));
  mb.addGeo('gold', new THREE.SphereGeometry(0.16, 8, 6), matrixAt(dx, y + h + 2.2, dz, 0));
}

/** Wooden pew with a panelled back and kneeler. */
export function pew(mb, x, y, z, ry = 0, len = 3.6) {
  const [bx, bz] = localToWorld(x, z, ry, 0, 0.42);
  mb.addBox('pewWood', len, 0.11, 0.5, x, y + 0.47, z, ry, 0.8);
  mb.addBox('pewWood', len, 0.62, 0.09, bx, y + 0.78, bz, ry, 0.8);
  mb.addBox('pewWood', len, 0.1, 0.42, localToWorld(x, z, ry, 0, 0.62)[0], y + 1.07,
    localToWorld(x, z, ry, 0, 0.62)[1], ry, 0.8);
  for (const side of [-1, 1]) {
    const [ex, ez] = localToWorld(x, z, ry, side * (len / 2 - 0.08), 0.2);
    mb.addBox('pewWood', 0.1, 1.0, 0.7, ex, y + 0.52, ez, ry, 0.8);
  }
  const [kx, kz] = localToWorld(x, z, ry, 0, -0.32);
  mb.addBox('pewWood', len - 0.3, 0.1, 0.22, kx, y + 0.14, kz, ry, 0.7);
}

/** Iron candle rack with a row of lit candles. */
export function candleStand(mb, x, y, z, o = {}) {
  const rows = o.rows || 3;
  mb.addBox('iron', 0.7, 0.1, 0.5, x, y + 0.05, z, 0, 0.8);
  mb.addBox('iron', 0.09, 1.2, 0.09, x, y + 0.62, z, 0, 0.7);
  for (let r = 0; r < rows; r++) {
    const yy = y + 0.55 + r * 0.34;
    mb.addBox('brass', 0.9 - r * 0.12, 0.06, 0.3, x, yy, z, 0, 0.8);
    for (let i = 0; i < 4; i++) {
      const px = x + (i - 1.5) * (0.2 - r * 0.02);
      mb.addCyl('white', 0.028, 0.032, 0.2, 6, px, yy + 0.12, z);
      mb.addGeo('gold', new THREE.ConeGeometry(0.03, 0.1, 6), matrixAt(px, yy + 0.27, z, 0));
    }
  }
}

/** Brass sanctuary lamp hanging on a chain. */
export function hangingLamp(mb, x, y, z, drop = 3.2) {
  mb.addCyl('iron', 0.018, 0.018, drop, 5, x, y - drop / 2, z);
  mb.addGeo('brass', new THREE.CylinderGeometry(0.16, 0.3, 0.34, 10), matrixAt(x, y - drop, z, 0));
  mb.addGeo('gold', new THREE.SphereGeometry(0.1, 8, 6), matrixAt(x, y - drop - 0.24, z, 0));
  mb.addGeo('gold', new THREE.ConeGeometry(0.06, 0.16, 6), matrixAt(x, y - drop - 0.4, z, 0));
}

/** Holy water stoup by the door. */
export function stoup(mb, x, y, z) {
  mb.addBox('marble', 0.36, 0.9, 0.36, x, y + 0.45, z, 0, 0.8);
  mb.addGeo('marble', new THREE.CylinderGeometry(0.42, 0.3, 0.3, 12), matrixAt(x, y + 1.04, z, 0));
  mb.addGeo('water', new THREE.CircleGeometry(0.34, 14), matrixAt(x, y + 1.19, z, 0, -Math.PI / 2));
}

/** Stations of the Cross: framed relief panels along a nave wall. */
export function stations(mb, x, y, z, ry, count = 7, spacing = 3.4) {
  for (let i = 0; i < count; i++) {
    const [px, pz] = localToWorld(x, z, ry, (i - (count - 1) / 2) * spacing, 0);
    mb.addBox('wood', 1.1, 1.35, 0.1, px, y + 1.65, pz, ry, 0.7);
    mb.addBox('plasterWarm', 0.86, 1.1, 0.06, px, y + 1.65, pz, ry, 0.6);
    mb.addBox('bark', 0.1, 0.6, 0.05, px, y + 1.75, pz, ry, 0.5);
    mb.addBox('bark', 0.36, 0.09, 0.05, px, y + 1.9, pz, ry, 0.5);
    mb.addBox('gold', 0.34, 0.1, 0.03, px, y + 1.12, pz, ry, 0.4);
  }
}

/** Leaded stained-glass window set into a wall opening. */
export function stainedWindow(mb, x, y, z, ry, w = 2.6, h = 5.4) {
  mb.addBox('stainedGlass', w, h, 0.12, x, y + h / 2, z, ry, 1.0);
  // mullion and frame
  mb.addBox('plasterBare', 0.11, h, 0.24, x, y + h / 2, z, ry, 0.7);
  mb.addBox('plasterBare', w + 0.44, 0.18, 0.34, x, y + h + 0.08, z, ry, 0.8);
  mb.addBox('plasterBare', w + 0.34, 0.22, 0.34, x, y - 0.06, z, ry, 0.8);
  for (const side of [-1, 1]) {
    const [fx, fz] = localToWorld(x, z, ry, side * (w / 2 + 0.12), 0);
    mb.addBox('plasterBare', 0.22, h + 0.2, 0.34, fx, y + h / 2, fz, ry, 0.8);
  }
}

/** Marble communion rail with turned balusters. */
export function balustrade(mb, x, y, z, ry, len = 9) {
  const n = Math.max(3, Math.round(len / 0.42));
  for (let i = 0; i < n; i++) {
    const [px, pz] = localToWorld(x, z, ry, (i / (n - 1) - 0.5) * len, 0);
    mb.addGeo('marble', new THREE.CylinderGeometry(0.06, 0.09, 0.72, 6), matrixAt(px, y + 0.36, pz, 0));
  }
  mb.addBox('marble', len, 0.16, 0.34, x, y + 0.82, z, ry, 1.0);
  mb.addBox('marble', len, 0.12, 0.28, x, y + 0.06, z, ry, 1.0);
  // central gate
  const [gx, gz] = localToWorld(x, z, ry, 0, 0);
  mb.addBox('gold', 0.1, 0.7, 0.4, gx, y + 0.42, gz, ry, 0.6);
}

/* ----------------------------- Hinduism ---------------------------- */

/** Brass trishul on a stand. */
export function trishulStand(mb, x, y, z, s = 1) {
  mb.addCyl('brass', 0.05 * s, 0.08 * s, 2.6 * s, 8, x, y + 1.3 * s, z);
  mb.addBox('brass', 1.0 * s, 0.08 * s, 0.08 * s, x, y + 2.25 * s, z, 0, 0.8);
  for (const k of [-1, 0, 1]) {
    mb.addGeo('brass', new THREE.CylinderGeometry(0.04 * s, 0.055 * s, 1.0 * s, 6),
      matrixAt(x + k * 0.42 * s, y + 2.72 * s, z, 0).multiply(new THREE.Matrix4().makeRotationZ(k * -0.09)));
  }
  mb.addGeo('brass', new THREE.ConeGeometry(0.09 * s, 0.55 * s, 8), matrixAt(x, y + 3.42 * s, z, 0));
  mb.addBox('stoneFloor', 0.7 * s, 0.24 * s, 0.7 * s, x, y + 0.12 * s, z, 0, 0.9);
}

/** Shiva lingam on its yoni base, with brass naga, bilva leaves and a drip. */
export function shivling(mb, x, y, z, o = {}) {
  const s = o.s || 1;
  // yoni / pitha
  mb.addGeo('darkStone', new THREE.CylinderGeometry(0.95 * s, 1.05 * s, 0.26 * s, 18), matrixAt(x, y + 0.13 * s, z, 0));
  mb.addGeo('marble', new THREE.CylinderGeometry(0.82 * s, 0.9 * s, 0.12 * s, 18), matrixAt(x, y + 0.31 * s, z, 0));
  // spout towards the door (local -Z)
  mb.addBox('darkStone', 0.4 * s, 0.14 * s, 0.55 * s,
    x, y + 0.12 * s, z - 0.95 * s, o.ry || 0, 0.9);
  // lingam
  mb.addGeo('darkStone', new THREE.CylinderGeometry(0.27 * s, 0.32 * s, 0.9 * s, 16), matrixAt(x, y + 0.8 * s, z, 0));
  mb.addGeo('darkStone', new THREE.SphereGeometry(0.275 * s, 14, 10, 0, TAU, 0, Math.PI / 2),
    matrixAt(x, y + 1.25 * s, z, 0));
  // three vibhuti bands
  for (const k of [-0.12, 0, 0.12]) {
    mb.addGeo('white', new THREE.TorusGeometry(0.275 * s, 0.014 * s, 4, 14), matrixAt(x, y + (0.96 + k) * s, z, 0)
      .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
  }
  // brass naga coiled round the lingam
  if (o.serpent !== false) {
    for (const yy of [0.7, 0.92, 1.14]) {
      mb.addGeo('brass', new THREE.TorusGeometry(0.31 * s, 0.032 * s, 5, 16), matrixAt(x, y + yy * s, z, 0)
        .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
    }
    const hx = x + 0.2 * s, hz = z + 0.12 * s;
    mb.addGeo('brass', new THREE.ConeGeometry(0.1 * s, 0.3 * s, 6), matrixAt(hx, y + 1.45 * s, hz, 0.2));
    mb.addGeo('brass', new THREE.SphereGeometry(0.06 * s, 6, 5), matrixAt(hx, y + 1.63 * s, hz, 0));
  }
  // bilva leaves and flowers
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    mb.addGeo('leaf', new THREE.SphereGeometry(0.09 * s, 6, 5),
      matrixAt(x + Math.cos(a) * 0.42 * s, y + 0.38 * s, z + Math.sin(a) * 0.42 * s, a)
        .multiply(new THREE.Matrix4().makeScale(1.6, 0.5, 1)));
  }
  mb.addGeo('saffronDeep', new THREE.TorusGeometry(0.3 * s, 0.04 * s, 4, 14), matrixAt(x, y + 0.42 * s, z, 0)
    .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
  // brass vessel above, water falling drop by drop
  if (o.drip !== false) {
    const dy = o.dripY || 1.4;
    mb.addCyl('brass', 0.03 * s, 0.03 * s, dy * s, 6, x, y + (1.25 + dy / 2) * s, z);
    mb.addGeo('brass', new THREE.SphereGeometry(0.19 * s, 10, 8, 0, TAU, 0, Math.PI / 2),
      matrixAt(x, y + (1.25 + dy) * s, z, 0).multiply(new THREE.Matrix4().makeRotationX(Math.PI)));
    mb.addGeo('water', new THREE.CylinderGeometry(0.018 * s, 0.012 * s, 0.5 * s, 5),
      matrixAt(x, y + (1.25 + dy - 0.3) * s, z, 0));
  }
  // brass lamps either side
  for (const side of [-1, 1]) {
    const lx = x + side * 0.95 * s;
    mb.addCyl('brass', 0.05 * s, 0.09 * s, 0.5 * s, 8, lx, y + 0.25 * s, z + 0.2 * s);
    mb.addGeo('brass', new THREE.CylinderGeometry(0.16 * s, 0.1 * s, 0.14 * s, 10), matrixAt(lx, y + 0.54 * s, z + 0.2 * s, 0));
    mb.addGeo('gold', new THREE.ConeGeometry(0.05 * s, 0.18 * s, 6), matrixAt(lx, y + 0.72 * s, z + 0.2 * s, 0));
  }
  // offering tray
  mb.addGeo('brass', new THREE.CylinderGeometry(0.5 * s, 0.44 * s, 0.06 * s, 16), matrixAt(x, y + 0.34 * s, z - 1.35 * s, 0));
}

/** Painted tiger — the Devi's vahana. */
export function tiger(mb, x, y, z, ry = 0, s = 1) {
  mb.addBox('saffron', 1.7 * s, 0.58 * s, 0.6 * s, x, y + 0.7 * s, z, ry, 0.9);
  const [hx, hz] = localToWorld(x, z, ry, 0.98 * s, 0);
  mb.addBox('saffron', 0.62 * s, 0.56 * s, 0.55 * s, hx, y + 0.92 * s, hz, ry, 0.9);
  mb.addBox('saffron', 0.3 * s, 0.26 * s, 0.4 * s, localToWorld(hx, hz, ry, 0.36, 0)[0], y + 0.78 * s,
    localToWorld(hx, hz, ry, 0.36, 0)[1], ry, 0.8);
  for (const side of [-1, 1]) {
    const [ex, ez] = localToWorld(hx, hz, ry, 0.1, side * 0.22);
    mb.addGeo('saffron', new THREE.ConeGeometry(0.1 * s, 0.16 * s, 4), matrixAt(ex, y + 1.26 * s, ez, ry));
  }
  for (const [lx, lz] of [[0.62, -0.24], [0.62, 0.24], [-0.62, -0.24], [-0.62, 0.24]]) {
    const [px, pz] = localToWorld(x, z, ry, lx, lz);
    mb.addBox('saffron', 0.26 * s, 0.5 * s, 0.26 * s, px, y + 0.25 * s, pz, ry, 0.8);
  }
  for (let i = 0; i < 5; i++) {
    const [px, pz] = localToWorld(x, z, ry, -0.6 * s + i * 0.3 * s, 0.32 * s);
    mb.addBox('bark', 0.09 * s, 0.5 * s, 0.04 * s, px, y + 0.86 * s, pz, ry, 0.6);
  }
  const [tx, tz] = localToWorld(x, z, ry, -0.95 * s, 0.1 * s);
  mb.addGeo('saffron', new THREE.CylinderGeometry(0.06 * s, 0.04 * s, 0.9 * s, 6), matrixAt(tx, y + 1.2 * s, tz, ry)
    .multiply(new THREE.Matrix4().makeRotationZ(0.5)));
}

/** Seated four-armed Devi — saffron murti with khadga, gada and trishul. */
export function deviMurti(mb, x, y, z, ry = 0, o = {}) {
  const s = o.s || 1;
  // lotus seat
  mb.addGeo('gold', new THREE.CylinderGeometry(0.95 * s, 0.72 * s, 0.22 * s, 16), matrixAt(x, y + 0.11 * s, z, ry));
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    mb.addGeo('saffron', new THREE.ConeGeometry(0.13 * s, 0.26 * s, 5),
      matrixAt(x + Math.cos(a) * 0.82 * s, y + 0.2 * s, z + Math.sin(a) * 0.82 * s, a));
  }
  // crossed legs
  mb.addBox('saffron', 0.95 * s, 0.4 * s, 0.62 * s, x, y + 0.42 * s, z, ry, 0.8);
  mb.addBox('saffronDeep', 0.8 * s, 0.18 * s, 0.5 * s, x, y + 0.66 * s, z, ry, 0.7);
  // torso
  mb.addBox('saffron', 0.62 * s, 0.82 * s, 0.42 * s, x, y + 1.22 * s, z, ry, 0.8);
  mb.addBox('saffronDeep', 0.5 * s, 0.36 * s, 0.44 * s, x, y + 1.0 * s, z, ry, 0.7);
  // four arms
  const arms = [
    { dx: -0.4, dz: -0.06, tilt: 0.2, len: 0.9 },
    { dx: 0.4, dz: -0.06, tilt: -0.2, len: 0.9 },
  ];
  for (const a of arms) {
    const [ax, az] = localToWorld(x, z, ry, a.dx * s, a.dz * s);
    mb.addGeo('saffron', new THREE.CylinderGeometry(0.075 * s, 0.1 * s, a.len * s, 8),
      matrixAt(ax, y + 1.24 * s, az, ry)
        .multiply(new THREE.Matrix4().makeRotationZ(a.tilt)));
    const [hx, hz] = localToWorld(x, z, ry, (a.dx + Math.sin(a.tilt) * a.len * 0.55) * s, a.dz * s);
    mb.addGeo('saffron', new THREE.SphereGeometry(0.08 * s, 8, 6), matrixAt(hx, y + 0.86 * s, hz, ry));
  }
  // khadga (sword) held in the right hand
  const [sx, sz] = localToWorld(x, z, ry, -0.62 * s, -0.22 * s);
  mb.addBox('silver', 0.07 * s, 1.05 * s, 0.1 * s, sx, y + 1.05 * s, sz, ry, 0.6);
  mb.addBox('gold', 0.26 * s, 0.08 * s, 0.13 * s, sx, y + 0.55 * s, sz, ry, 0.6);
  mb.addGeo('silver', new THREE.ConeGeometry(0.06 * s, 0.24 * s, 4), matrixAt(sx, y + 1.68 * s, sz, ry));
  // gada (mace) held in the left hand
  const [mx, mz] = localToWorld(x, z, ry, 0.62 * s, -0.22 * s);
  mb.addCyl('gold', 0.045 * s, 0.05 * s, 0.85 * s, 8, mx, y + 0.9 * s, mz);
  mb.addGeo('gold', new THREE.SphereGeometry(0.15 * s, 10, 8), matrixAt(mx, y + 1.38 * s, mz, 0));
  // trishul beside her
  trishulStand(mb, localToWorld(x, z, ry, -1.35 * s, 0.1)[0], y, localToWorld(x, z, ry, -1.35 * s, 0.1)[1], 0.75 * s);
  // head, crown, third eye, garland
  mb.addGeo('saffron', new THREE.SphereGeometry(0.19 * s, 12, 10), matrixAt(x, y + 1.83 * s, z, ry));
  mb.addGeo('bark', new THREE.SphereGeometry(0.2 * s, 10, 8, 0, TAU, 0, Math.PI * 0.6),
    matrixAt(x, y + 1.86 * s, z + 0.02 * s, ry));
  for (let i = 0; i < 3; i++) {
    const cs = 0.25 - i * 0.055;
    mb.addGeo('gold', new THREE.CylinderGeometry(cs * s, (cs + 0.035) * s, 0.09 * s, 10),
      matrixAt(x, y + (1.98 + i * 0.085) * s, z, ry));
  }
  mb.addGeo('gold', new THREE.ConeGeometry(0.085 * s, 0.24 * s, 8), matrixAt(x, y + (2.22) * s, z, ry));
  // eyes
  for (const side of [-1, 1]) {
    const [ex, ez] = localToWorld(x, z, ry, side * 0.065 * s, -0.17 * s);
    mb.addGeo('bark', new THREE.SphereGeometry(0.022 * s, 6, 5), matrixAt(ex, y + 1.88 * s, ez, ry));
  }
  for (let i = 0; i < 3; i++) {
    const a = -0.5 + i * 0.5;
    mb.addGeo('gold', new THREE.SphereGeometry(0.045 * s, 6, 5),
      matrixAt(x + Math.sin(a) * 0.22 * s, y + 2.24 * s, z + Math.cos(a) * 0.1 * s, a));
  }
  mb.addGeo('gold', new THREE.TorusGeometry(0.2 * s, 0.03 * s, 4, 14), matrixAt(x, y + 1.52 * s, z + 0.02 * s, ry)
    .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
  // earrings
  for (const side of [-1, 1]) {
    mb.addGeo('gold', new THREE.TorusGeometry(0.06 * s, 0.015 * s, 4, 8),
      matrixAt(x + side * 0.2 * s, y + 1.76 * s, z, ry));
  }
}

/** White marble Nandi bull, facing local +X. */
export function nandiFigure(mb, x, y, z, ry = 0, s = 1) {
  const P = (lx, lz) => localToWorld(x, z, ry, lx, lz);
  mb.addBox('stoneFloor', 3.6 * s, 0.5 * s, 2.4 * s, x, y + 0.25 * s, z, ry, 1.5);
  mb.addBox('marble', 3.0 * s, 0.32 * s, 1.9 * s, x, y + 0.66 * s, z, ry, 1.2);
  const B = y + 0.98 * s;
  mb.addBox('marble', 1.9 * s, 0.86 * s, 0.95 * s, x, B + 0.3 * s, z, ry, 1.1);
  const [hx, hz] = P(0.92 * s, 0);
  mb.addBox('marble', 0.8 * s, 0.7 * s, 0.66 * s, hx, B + 0.58 * s, hz, ry, 1.0);
  const [sx, sz] = P(1.3 * s, 0);
  mb.addBox('marble', 0.46 * s, 0.36 * s, 0.4 * s, sx, B + 0.48 * s, sz, ry, 0.9);
  mb.addGeo('marble', new THREE.SphereGeometry(0.6 * s, 10, 8), matrixAt(x, B + 0.7 * s, z, ry)
    .multiply(new THREE.Matrix4().makeScale(1.2, 0.8, 1.0)));
  for (const side of [-1, 1]) {
    const [px, pz] = P(1.28 * s, side * 0.25 * s);
    mb.addCyl('brass', 0.025 * s, 0.06 * s, 0.5 * s, 6, px, B + 0.95 * s, pz, side * 0.2);
  }
  for (const [lx, lz] of [[0.66, -0.32], [0.66, 0.32], [-0.66, -0.32], [-0.66, 0.32]]) {
    const [px, pz] = P(lx * s, lz * s);
    mb.addBox('marble', 0.2 * s, 0.55 * s, 0.2 * s, px, B - 0.1 * s, pz, ry, 0.9);
  }
  mb.addGeo('gold', new THREE.TorusGeometry(0.26 * s, 0.045 * s, 5, 12),
    matrixAt(hx - 0.28 * s, B + 0.42 * s, hz, ry).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)));
}

/** Temple bell hanging from a bracket. */
export function templeBell(mb, x, y, z, s = 1) {
  mb.addBox('wood', 1.3 * s, 0.18 * s, 0.18 * s, x + 0.4 * s, y + 1.25 * s, z, 0, 0.8);
  mb.addCyl('brass', 0.04 * s, 0.04 * s, 0.55 * s, 6, x, y + 0.98 * s, z);
  mb.addGeo('brass', new THREE.CylinderGeometry(0.2 * s, 0.34 * s, 0.42 * s, 12), matrixAt(x, y + 0.52 * s, z, 0));
  mb.addGeo('brass', new THREE.SphereGeometry(0.11 * s, 8, 6), matrixAt(x, y + 0.28 * s, z, 0));
  mb.addGeo('brass', new THREE.SphereGeometry(0.07 * s, 6, 5), matrixAt(x, y + 1.22 * s, z, 0));
}

/** Small brass oil lamp on a stand. */
export function brassLamp(mb, x, y, z, s = 1) {
  mb.addCyl('brass', 0.05 * s, 0.1 * s, 0.55 * s, 8, x, y + 0.28 * s, z);
  mb.addGeo('brass', new THREE.CylinderGeometry(0.18 * s, 0.12 * s, 0.12 * s, 10), matrixAt(x, y + 0.6 * s, z, 0));
  mb.addGeo('gold', new THREE.ConeGeometry(0.05 * s, 0.2 * s, 6), matrixAt(x, y + 0.78 * s, z, 0));
}

/** Gold kalash finial for a shikhara. */
export function kalash(mb, x, y, z, s = 1) {
  mb.addGeo('gold', new THREE.CylinderGeometry(0.3 * s, 0.42 * s, 0.36 * s, 12), matrixAt(x, y + 0.18 * s, z, 0));
  mb.addGeo('gold', new THREE.SphereGeometry(0.42 * s, 12, 10), matrixAt(x, y + 0.62 * s, z, 0));
  mb.addGeo('gold', new THREE.ConeGeometry(0.16 * s, 0.5 * s, 8), matrixAt(x, y + 1.12 * s, z, 0));
  mb.addGeo('gold', new THREE.SphereGeometry(0.1 * s, 8, 6), matrixAt(x, y + 1.44 * s, z, 0));
}

/** Arched devotional niche cut into a wall, with a lamp shelf. */
export function niche(mb, x, y, z, ry, w = 1.6, h = 2.4, mat = 'sandstone') {
  mb.addBox(mat, w + 0.4, h + 0.3, 0.3, x, y + h / 2, z, ry, 1.2);
  const [nx2, nz2] = localToWorld(x, z, ry, 0, -0.11);
  mb.addBox('saffron', w, h, 0.16, nx2, y + h / 2, nz2, ry, 1.0);
  mb.addBox('gold', w + 0.6, 0.16, 0.38, x, y + h + 0.1, z, ry, 0.8);
  mb.addBox('gold', 0.5, 0.1, 0.32, x, y + 0.5, z, ry, 0.6);
}
