import * as THREE from 'three';
import {
  FORT_POLYGON, WALL_HEIGHT, WALL_THICK, GROUND_Y, BASTION_NAMES,
  LAND_GATE, SEA_GATE,
} from './layout.js';
import { MeshBuilder, boxGeo, archPanel, localToWorld, matrixAt, makeFlag } from './build.js';

/* ------------------------------------------------------------------ *
 *  The enceinte: 4.5 km of laterite ramparts, eleven bastions,
 *  the Land Gate and the Sea Gate.
 * ------------------------------------------------------------------ */

const H = WALL_HEIGHT;
const T = WALL_THICK;

function edgeData(i) {
  const a = FORT_POLYGON[i];
  const b = FORT_POLYGON[(i + 1) % FORT_POLYGON.length];
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  const ry = Math.atan2(-dz, dx);
  // outward normal for a CCW polygon in x/z
  const nx = dz / len, nz = -dx / len;
  return { a, b, dx, dz, len, ry, nx, nz, mx: (a[0] + b[0]) / 2, mz: (a[1] + b[1]) / 2 };
}

function merlons(builder, matKey, cx, cz, ry, len, y, opts = {}) {
  const spacing = opts.spacing || 2.55;
  const mw = opts.width || 1.45;
  const mh = opts.height || 1.25;
  const mt = opts.thick || 0.6;
  const count = Math.max(2, Math.floor(len / spacing));
  const step = len / count;
  for (let i = 0; i < count; i++) {
    if (opts.skip && opts.skip(i, count)) continue;
    const lx = -len / 2 + step * (i + 0.5);
    const [x, z] = localToWorld(cx, cz, ry, lx, opts.offset || 0);
    builder.addBox(matKey, mw, mh, mt, x, y + mh / 2, z, ry, 1.5);
  }
}

function crenelRing(builder, matKey, cx, cz, radius, y, count = 16) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const x = cx + Math.cos(a) * radius;
    const z = cz + Math.sin(a) * radius;
    builder.addBox(matKey, 1.5, 1.25, 0.62, x, y + 0.62, z, -a + Math.PI / 2, 1.5);
  }
}

function rubble(builder, cx, cz, ry, span, amount = 10, seed = 1) {
  let s = seed * 9301 + 49297;
  const rand = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let i = 0; i < amount; i++) {
    const lx = (rand() - 0.5) * span;
    const lz = (rand() - 0.5) * 7 - 2.5;
    const [x, z] = localToWorld(cx, cz, ry, lx, lz);
    const w = 0.6 + rand() * 1.9;
    const h = 0.3 + rand() * 0.9;
    builder.addBox('lateriteDark', w, h, w * (0.6 + rand() * 0.8),
      x, GROUND_Y + h / 2, z, rand() * Math.PI, 2.2);
  }
}

function wallRun(builder, edge, gap) {
  const { mx, mz, ry, len, nx, nz } = edge;
  const segments = [];
  if (gap) {
    const half = gap.width / 2;
    const usable = len / 2 - half;
    if (usable > 1.5) {
      segments.push({ centerT: -(half + usable / 2), length: usable });
      segments.push({ centerT: half + usable / 2, length: usable });
    }
  } else {
    segments.push({ centerT: 0, length: len });
  }

  const ruined = edge.index === 2 || edge.index === 8;
  const height = ruined ? H * 0.62 : H;

  for (const seg of segments) {
    const [cx, cz] = localToWorld(mx, mz, ry, seg.centerT, 0);
    const L = seg.length;
    const baseY = GROUND_Y;

    // battered plinth
    builder.addBox('lateriteDark', L, 1.15, T + 1.1, cx, baseY + 0.575, cz, ry, 2.4);
    // main curtain
    builder.addBox('laterite', L, height, T, cx, baseY + height / 2, cz, ry, 3.1);
    // string course
    builder.addBox('lateriteDark', L, 0.3, T + 0.38, cx, baseY + height * 0.56, cz, ry, 2.4);
    // wall-walk slab
    builder.addBox('lateriteDark', L, 0.32, T + 0.55, cx, baseY + height + 0.16, cz, ry, 2.4);

    // parapet + merlons on the outer face
    if (!ruined) {
      const [px, pz] = localToWorld(cx, cz, ry, 0, -T / 2 + 0.25);
      builder.addBox('laterite', L, 0.75, 0.5, px, baseY + height + 0.7, pz, ry, 2.2);
      merlons(builder, 'laterite', cx, cz, ry, L, baseY + height + 1.05, { offset: -T / 2 + 0.25, skip: (i) => (edge.index === 6 && i % 7 === 3) });
      // low inner parapet
      const [ix, iz] = localToWorld(cx, cz, ry, 0, T / 2 - 0.2);
      builder.addBox('laterite', L, 0.6, 0.4, ix, baseY + height + 0.6, iz, ry, 2.2);
    } else {
      merlons(builder, 'lateriteDark', cx, cz, ry, L, baseY + height + 0.4, {
        offset: -T / 2 + 0.2, height: 0.9, skip: (i, n) => i > n * 0.55,
      });
      rubble(builder, cx, cz, ry, L, 14, 3 + edge.index);
    }

    // buttresses on the inner face
    const nBut = Math.max(1, Math.floor(L / 20));
    for (let i = 0; i < nBut; i++) {
      const lx = -L / 2 + (L / (nBut + 1)) * (i + 1);
      const [bx, bz] = localToWorld(cx, cz, ry, lx, T / 2 + 0.55);
      builder.addBox('laterite', 2.4, height * 0.82, 1.2, bx, baseY + height * 0.41, bz, ry, 2.8);
    }

    // collision: split along the run so angled walls behave
    const chunks = Math.max(2, Math.round(L / 14));
    for (let i = 0; i < chunks; i++) {
      const lx = -L / 2 + (L / chunks) * (i + 0.5);
      const [wx, wz] = localToWorld(cx, cz, ry, lx, 0);
      builder.collide(wx, wz, Math.max(3, L / chunks), T + 1.2, ry, 0.3, GROUND_Y + height + 0.5);
    }

    // the 1739 breach at São Sebastião: patched masonry, slightly paler
    if (edge.index === 0) {
      const [bx, bz] = localToWorld(cx, cz, ry, L * 0.18, -T / 2 - 0.08);
      builder.addBox('lateriteRepair', L * 0.2, height * 0.92, T * 0.35, bx, baseY + height * 0.46, bz, ry, 2.6);
    }
  }

  // a stair up to the rampart every other edge
  if (edge.index % 2 === 0 && !ruined) {
    for (let i = 0; i < 15; i++) {
      const h = Math.max(0.6, (height / 15) * (i + 1));
      const [sx, sz] = localToWorld(mx, mz, ry, len * 0.32, T / 2 + 1.0 + i * 1.0);
      builder.addBox('lateriteDark', 4.6, h, 1.05, sx, GROUND_Y + h / 2, sz, ry, 2.2);
    }
  }
}

function bastion(builder, index, round) {
  const p = FORT_POLYGON[index];
  const e1 = edgeData((index - 1 + FORT_POLYGON.length) % FORT_POLYGON.length);
  const e2 = edgeData(index);
  let ox = e1.nx + e2.nx, oz = e1.nz + e2.nz;
  const ol = Math.hypot(ox, oz) || 1;
  ox /= ol; oz /= ol;
  const cx = p[0] + ox * 1.2, cz = p[1] + oz * 1.2;
  const bh = H + 2.2;
  const y0 = GROUND_Y;
  const name = BASTION_NAMES[index];

  if (round) {
    builder.addCyl('lateriteDark', 10.6, 11.8, 1.3, 22, cx, y0 + 0.65, cz);
    builder.addCyl('laterite', 8.9, 10.4, bh, 22, cx, y0 + bh / 2, cz);
    builder.addCyl('lateriteDark', 9.35, 9.35, 0.42, 22, cx, y0 + bh + 0.2, cz);
    for (let i = 0; i < 3; i++) {
      builder.addCyl('lateriteDark', 9.4, 9.4, 0.22, 22, cx, y0 + 3.2 + i * 2.4, cz);
    }
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      const x = cx + Math.cos(a) * 8.65;
      const z = cz + Math.sin(a) * 8.65;
      builder.addBox('laterite', 1.6, 1.3, 0.62, x, y0 + bh + 1.03, z, -a + Math.PI / 2, 1.5);
    }
    builder.collide(cx, cz, 21, 21, 0, 0.4, y0 + bh + 0.5);
  } else {
    builder.addBox('lateriteDark', 19.5, 1.3, 19.5, cx, y0 + 0.65, cz, 0, 2.6);
    builder.addBox('laterite', 17.4, bh, 17.4, cx, y0 + bh / 2, cz, 0, 2.9);
    builder.addBox('lateriteDark', 18.1, 0.4, 18.1, cx, y0 + bh + 0.2, cz, 0, 2.4);
    // corbelled string courses
    for (let i = 0; i < 3; i++) {
      builder.addBox('lateriteDark', 17.9, 0.24, 17.9, cx, y0 + 3.1 + i * 2.4, cz, 0, 2.4);
    }
    const sides = [
      { off: [0, -8.45], along: [1, 0] }, { off: [0, 8.45], along: [1, 0] },
      { off: [-8.45, 0], along: [0, 1] }, { off: [8.45, 0], along: [0, 1] },
    ];
    for (const s of sides) {
      for (let i = -3; i <= 3; i++) {
        const x = cx + s.off[0] + s.along[0] * i * 2.4;
        const z = cz + s.off[1] + s.along[1] * i * 2.4;
        builder.addBox('laterite', 1.55, 1.3, 0.62, x, y0 + bh + 1.02, z, s.along[0] ? Math.PI / 2 : 0, 1.5);
      }
    }
    builder.collide(cx, cz, 18.4, 18.4, 0, 0.4, y0 + bh + 0.5);
  }

  // gun platform details: flag, small magazine
  if (index === 0 || index === 9 || index === 5) {
    const fy = y0 + bh + 0.4;
    builder.addCyl('iron', 0.07, 0.09, 6.5, 6, cx, fy + 3.25, cz);
    builder.addCyl('brass', 0.13, 0.13, 0.3, 6, cx, fy + 6.4, cz);
    builder.addBox('lateriteDark', 3.2, 1.7, 2.6, cx + 2, y0 + bh + 1.25, cz + 2, 0.2, 1.8);
  }

  return { name, cx, cz, ox, oz, top: y0 + bh };
}

function addCannon(builder, x, y, z, ry) {
  const M = matrixAt(x, y, z, ry)
    .multiply(new THREE.Matrix4().makeTranslation(0, 1.25, -1.0))
    .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
  const barrel = new THREE.CylinderGeometry(0.22, 0.4, 3.5, 14);
  builder.addGeo('iron', barrel, M.clone());
  const ring = new THREE.TorusGeometry(0.36, 0.09, 6, 14);
  for (let i = 0; i < 3; i++) {
    builder.addGeo('iron', ring.clone(), M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.6 - i * 1.1, 0)));
  }
  // carriage
  const [cgx, cgz] = localToWorld(x, z, ry, 0, 0.35);
  builder.addBox('wood', 1.7, 0.55, 1.9, cgx, y + 0.55, cgz, ry, 1.5);
  const wheel = new THREE.TorusGeometry(0.5, 0.1, 6, 14);
  for (const side of [-0.95, 0.95]) {
    const [wx, wz] = localToWorld(x, z, ry, side, 0.4);
    builder.addGeo('wood', wheel.clone(), matrixAt(wx, y + 0.5, wz, ry + Math.PI / 2));
  }
}

function landGate(builder, flags) {
  const { x, z, angle } = LAND_GATE;
  const ry = angle;
  const y = GROUND_Y;
  const walkTop = y + 16.4;
  const inward = 1; // local +z points inside

  // inner gatehouse: two towers flanking an arch
  for (const side of [-1, 1]) {
    const [tx, tz] = localToWorld(x, z, ry, side * 7.2, 0);
    builder.addBox('lateriteDark', 8.0, 1.2, 8.0, tx, y + 0.6, tz, ry, 2.4);
    builder.addBox('laterite', 7.2, 15.6, 7.2, tx, y + 7.8, tz, ry, 2.9);
    builder.addBox('lateriteDark', 7.8, 0.45, 7.8, tx, y + 15.85, tz, ry, 2.4);
    builder.addBox('lateriteDark', 8.2, 0.35, 8.2, tx, y + 12.4, tz, ry, 2.2);
    crenelRing(builder, 'laterite', tx, tz, 3.2, y + 16.1, 8);
    builder.collide(tx, tz, 7.4, 7.4, ry, 0.2, walkTop);
  }

  // arch panel across the passage
  const panel = archPanel(15.4, 10.6, 1.5, 6.4, 5.6, 2.6, 'round');
  builder.addGeo('laterite', panel, matrixAt(x, y, z, ry));
  // inner face framing
  builder.addBox('lateriteDark', 15.4, 0.5, 1.9, x, y + 10.35, z, ry, 2.4);
  // colliders either side of the opening so the passage stays walkable
  for (const side of [-1, 1]) {
    const [cx, cz] = localToWorld(x, z, ry, side * 5.4, 0);
    builder.collide(cx, cz, 4.6, 2.4, ry, 0.1);
  }

  // the outer gatehouse, 13 m farther out (local -z), offset for the bottleneck
  const [ox, oz] = localToWorld(x, z, ry, 3.5, -14);
  for (const side of [-1, 1]) {
    const [tx, tz] = localToWorld(ox, oz, ry, side * 6.0, 0);
    builder.addBox('laterite', 5.4, 11.2, 6.4, tx, y + 5.6, tz, ry, 2.9);
    builder.addBox('lateriteDark', 5.8, 0.4, 6.8, tx, y + 11.4, tz, ry, 2.4);
    crenelRing(builder, 'laterite', tx, tz, 2.2, y + 11.6, 6);
    builder.collide(tx, tz, 5.8, 6.8, ry, 0.2);
  }
  const outerPanel = archPanel(13.2, 9.2, 1.3, 5.4, 4.9, 2.6, 'round');
  builder.addGeo('laterite', outerPanel, matrixAt(ox, y, oz, ry));
  for (const side of [-1, 1]) {
    const [cx, cz] = localToWorld(ox, oz, ry, side * 5.0, 0);
    builder.collide(cx, cz, 3.2, 2.2, ry, 0.1);
  }

  // passage walls linking the two gatehouses
  for (const side of [-1, 1]) {
    const [sx, sz] = localToWorld(x, z, ry, side * 5.8, -7.0);
    builder.addBox('laterite', 1.0, 7.2, 12.4, sx, y + 3.6, sz, ry, 2.6);
  }
  // paving through the passage
  const [fx, fz] = localToWorld(x, z, ry, 1.7, -6.5);
  builder.addBox('stoneFloor', 10.6, 0.18, 16, fx, y + 0.09, fz, ry, 2.2);

  // teak doors, one leaf ajar
  const [dx, dz] = localToWorld(x, z, ry, -1.6, 0);
  builder.addBox('wood', 3.1, 5.5, 0.28, dx, y + 2.75, dz, ry + 0.18, 1.6);
  const [d2x, d2z] = localToWorld(x, z, ry, 1.62, 0.1);
  builder.addBox('wood', 3.1, 5.5, 0.28, d2x, y + 2.75, d2z, ry - 0.05, 1.6);
  // iron studs
  for (let i = 0; i < 5; i++) {
    const [sx, sz] = localToWorld(x, z, ry, -2.9 + i * 0.55, -0.16);
    builder.addBox('iron', 0.1, 0.1, 0.1, sx, y + 2.4, sz, ry);
  }

  // carved inscription slab above the inner arch
  builder.addBox('marble', 2.6, 0.9, 0.16, x, y + 8.6, z, ry, 1.2);

  // flag
  addFlagOnTop(builder, flags, x, y + 16.4, z, ry);

  // steps up to the wall-walk
  for (let i = 0; i < 14; i++) {
    const [sx, sz] = localToWorld(x, z, ry, 11.8, 0.6 + i * 1.0);
    builder.addBox('lateriteDark', 4.6, 0.85, 1.05, sx, y + 0.42 + i * 0.72, sz, ry, 2.2);
  }
}

function addFlagOnTop(builder, flags, x, y, z, ry) {
  builder.addCyl('iron', 0.08, 0.1, 9, 8, x, y + 4.5, z);
  const flag = makeFlag(0xa8382a);
  flag.position.set(x, y + 8.4, z);
  flag.rotation.y = ry;
  flag.userData.pole = new THREE.Vector3(x, y + 8.4, z);
  flags.push(flag);
}

function seaGate(builder, flags) {
  const { x, z, angle } = SEA_GATE;
  const ry = angle;
  const y = GROUND_Y;

  for (const side of [-1, 1]) {
    const [tx, tz] = localToWorld(x, z, ry, side * 6.2, 0);
    builder.addBox('laterite', 5.0, 11.6, 5.6, tx, y + 5.8, tz, ry, 2.9);
    builder.addBox('lateriteDark', 5.4, 0.4, 6.0, tx, y + 11.8, tz, ry, 2.4);
  }
  const panel = archPanel(12.8, 9.0, 1.5, 5.2, 4.6, 2.6, 'round');
  builder.addGeo('laterite', panel, matrixAt(x, y, z, ry));
  for (const side of [-1, 1]) {
    const [cx, cz] = localToWorld(x, z, ry, side * 4.6, 0);
    builder.collide(cx, cz, 3.6, 2.4, ry, 0.1);
  }

  // wooden sea doors
  for (const side of [-1, 1]) {
    const [dx, dz] = localToWorld(x, z, ry, side * 1.3, -0.2);
    builder.addBox('wood', 2.6, 4.6, 0.3, dx, y + 2.3, dz, ry, 1.5);
  }

  // steps down toward the water
  for (let i = 0; i < 10; i++) {
    const [sx, sz] = localToWorld(x, z, ry, 0, -2.0 - i * 1.1);
    builder.addBox('lateriteDark', 12.4, 0.55, 1.1, sx, y - 0.1 - i * 0.3, sz, ry, 2.2);
  }
  addFlagOnTop(builder, flags, x, y + 12.0, z, ry);
}

export function buildFort(scene, ctx) {
  const { materials, colliders } = ctx;
  const builder = new MeshBuilder(materials, colliders);
  const flags = [];
  const bastions = [];

  const gateEdges = { [LAND_GATE.edge]: { width: 17 }, [SEA_GATE.edge]: { width: 13 } };

  for (let i = 0; i < FORT_POLYGON.length; i++) {
    const e = edgeData(i);
    e.index = i;
    wallRun(builder, e, gateEdges[i]);
  }

  for (let i = 0; i < FORT_POLYGON.length; i++) {
    const round = i === 0 || i === 5 || i === 9;
    bastions.push(bastion(builder, i, round));
  }

  landGate(builder, flags);
  seaGate(builder, flags);

  // cannons on the seaward bastions
  const gunSpots = [
    [0, 0], [9, 0], [8, 1], [10, 1], [7, 0], [1, 1], [4, 1],
  ];
  for (const [bi, variant] of gunSpots) {
    const B = bastions[bi];
    const baseAng = Math.atan2(B.ox, B.oz);
    const spread = variant ? 0.5 : 0;
    for (let k = -1; k <= 1; k++) {
      const a = baseAng + k * 0.55 + spread;
      const r = 5.2;
      const x = B.cx + Math.sin(a) * r;
      const z = B.cz + Math.cos(a) * r;
      addCannon(builder, x, B.top + 0.4, z, a);
    }
  }

  const group = builder.flush(scene, 'fort');

  for (const f of flags) scene.add(f);

  return { group, flags, bastions, solid: builder.colliders };
}
