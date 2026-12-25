import * as THREE from 'three';
import { MeshBuilder, matrixAt, localToWorld } from './build.js';
import { ROADS, GROUND_Y, SEA_GATE, LAND_GATE } from './layout.js';
import { heightAt } from './terrain.js';

/* ------------------------------------------------------------------ *
 *  Boats, visitors, birds and small props
 * ------------------------------------------------------------------ */

function boat(mb, x, z, ry, scale = 1) {
  const y = 0.15;
  const hull = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  mb.addGeo('wood', hull,
    matrixAt(x, y, z, ry).multiply(new THREE.Matrix4().makeScale(1.5 * scale, 0.85 * scale, 4.6 * scale)));
  const inner = new THREE.SphereGeometry(0.86, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  mb.addGeo('bark', inner,
    matrixAt(x, y + 0.16, z, ry).multiply(new THREE.Matrix4().makeScale(1.32 * scale, 0.7 * scale, 4.3 * scale)));
  // gunwale
  mb.addBox('wood', 2.7 * scale, 0.18, 8.4 * scale, x, y + 0.34, z, ry, 1.4);
  // cross thwarts
  for (let i = -2; i <= 2; i++) {
    const [bx, bz] = localToWorld(x, z, ry, 0, i * 1.5 * scale);
    mb.addBox('wood', 2.5 * scale, 0.12, 0.34, bx, y + 0.5, bz, ry, 1.2);
  }
  // mast + lateen yard
  mb.addCyl('wood', 0.09, 0.12, 4.2 * scale, 8, x, y + 2.1 * scale, z);
  mb.addGeo('wood', new THREE.CylinderGeometry(0.07, 0.07, 3.6 * scale, 6),
    matrixAt(x, y + 3.0 * scale, z + 0.6 * scale, ry).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2.6)));
  // tattered sail
  mb.addBox('cloth', 0.06, 2.0 * scale, 2.4 * scale, x + 0.5 * scale, y + 3.1 * scale, z + 0.9 * scale, ry + 0.15, 1.6);
}

function personGeometry(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.22, 0.72, 4, 8),
    new THREE.MeshStandardMaterial({ color, roughness: 0.85 })
  );
  body.position.y = 1.02;
  body.castShadow = true;
  g.add(body);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.145, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x9a6b4a, roughness: 0.8 })
  );
  head.position.y = 1.63;
  head.castShadow = true;
  g.add(head);
  const legs = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.08, 0.62, 6),
    new THREE.MeshStandardMaterial({ color: 0x2e2e30, roughness: 0.9 })
  );
  legs.position.y = 0.34;
  g.add(legs);
  if (Math.random() > 0.55) {
    const hat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.1, 10),
      new THREE.MeshStandardMaterial({ color: 0xd8c9a8, roughness: 0.9 })
    );
    hat.position.y = 1.76;
    g.add(hat);
  }
  return g;
}

const COLORS = [0xd8d2c1, 0xb84a3a, 0x3a5a80, 0xd9a441, 0x4c6b48, 0x8b6fa8, 0xe0e0dc, 0x2f3a44];

export function buildProps(scene, ctx) {
  const { materials, colliders } = ctx;
  const mb = new MeshBuilder(materials, colliders);

  // boats in the creek and pulled up near the sea gate
  const boats = [
    [-472, 150, 0.5, 1.1], [-508, 92, 1.2, 1.0], [-430, 224, 0.2, 0.9],
    [-392, 300, 1.6, 1.0], [-540, 30, 0.9, 1.2], [-206, 300, 2.2, 0.9],
    [430, 300, 1.0, 1.0],
  ];
  for (const [x, z, ry, s] of boats) boat(mb, x, z, ry, s);

  // shoreline props: anchors, rope coils, pots, fish-drying racks
  mb.addBox('stoneFloor', 7, 0.4, 4.6, -430, 0.35, 126, 0.2, 1.8);
  for (let i = 0; i < 4; i++) {
    mb.addGeo('iron', new THREE.TorusGeometry(0.45, 0.1, 6, 12),
      matrixAt(-436 + i * 2.4, 0.4, 130, 0.2, -Math.PI / 2, 0));
  }
  for (let i = 0; i < 6; i++) {
    mb.addGeo('red', new THREE.CylinderGeometry(0.26, 0.18, 0.5, 10),
      matrixAt(-404 + (i % 3) * 1.4, 0.55, 116 + Math.floor(i / 3) * 1.4, i));
  }
  // fish drying racks
  for (const [rx, rz] of [[-400, 140], [-386, 152]]) {
    for (const s of [-1, 1]) {
      mb.addBox('wood', 0.16, 2.1, 0.16, rx + s * 1.6, 1.35, rz, 0, 1.2);
    }
    mb.addBox('wood', 3.4, 0.12, 0.14, rx, 2.35, rz, 0, 1.2);
    for (let i = 0; i < 4; i++) {
      mb.addBox('cloth', 0.5, 0.7, 0.06, rx - 1.2 + i * 0.8, 1.95, rz, 0.1, 1.0);
    }
  }

  // low signboards at the gates
  for (const gate of [LAND_GATE, SEA_GATE]) {
    const [sx, sz] = localToWorld(gate.x, gate.z, gate.angle, 9, 6);
    mb.addBox('wood', 0.16, 1.7, 0.16, sx - 0.9, GROUND_Y + 0.85, sz, gate.angle, 1.2);
    mb.addBox('wood', 0.16, 1.7, 0.16, sx + 0.9, GROUND_Y + 0.85, sz, gate.angle, 1.2);
    mb.addBox('wood', 2.6, 0.9, 0.12, sx, GROUND_Y + 1.85, sz, gate.angle, 1.2);
  }

  // market clutter in the town ruins
  const clutter = [
    [-6, 62, 'wood'], [14, 96, 'red'], [64, 120, 'wood'], [108, 44, 'bark'],
    [166, 138, 'wood'], [-110, 60, 'red'], [30, 176, 'wood'],
  ];
  for (const [x, z, mat] of clutter) {
    mb.addGeo(mat, new THREE.CylinderGeometry(0.55, 0.42, 0.9, 10),
      matrixAt(x, GROUND_Y + 0.45, z, x));
    mb.addGeo(mat, new THREE.CylinderGeometry(0.4, 0.34, 0.7, 9),
      matrixAt(x + 0.9, GROUND_Y + 0.35, z + 0.5, z));
  }

  // crates and barrels at the citadel
  for (let i = 0; i < 6; i++) {
    const [cx, cz] = localToWorld(-245, -188, 0, 6 + i * 1.6, 10);
    mb.addBox('wood', 1.1, 1.0, 1.1, cx, GROUND_Y + 0.5, cz, i * 0.4, 1.2);
  }

  mb.flush(scene, 'props');

  /* --------------------------- visitors ---------------------------- */
  const people = [];
  const group = new THREE.Group();
  group.name = 'visitors';
  const paths = [
    ROADS.main, ROADS.village, ROADS.south, ROADS.toStJoseph, ROADS.toJesuit,
  ];
  for (let i = 0; i < 18; i++) {
    const path = paths[i % paths.length];
    const curve = new THREE.CatmullRomCurve3(path.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const p = personGeometry(COLORS[i % COLORS.length]);
    const offset = (i / 18) + Math.random() * 0.05;
    p.userData = {
      curve, t: offset % 1, speed: 0.008 + Math.random() * 0.012,
      dir: Math.random() > 0.5 ? 1 : -1, phase: Math.random() * 6.28,
      lateral: (Math.random() - 0.5) * 3.2,
    };
    group.add(p);
    people.push(p);
  }
  scene.add(group);

  /* ----------------------------- birds ----------------------------- */
  const birds = [];
  const birdGroup = new THREE.Group();
  const birdMat = new THREE.MeshStandardMaterial({ color: 0x24242a, roughness: 0.8, side: THREE.DoubleSide });
  const wingGeo = new THREE.PlaneGeometry(1.5, 0.34);
  wingGeo.translate(0.75, 0, 0);
  for (let i = 0; i < 14; i++) {
    const b = new THREE.Group();
    const l = new THREE.Mesh(wingGeo, birdMat);
    const r = new THREE.Mesh(wingGeo, birdMat);
    r.rotation.y = Math.PI;
    b.add(l, r);
    b.userData = {
      radius: 55 + Math.random() * 90,
      cx: (Math.random() - 0.5) * 500,
      cz: (Math.random() - 0.5) * 360,
      y: 34 + Math.random() * 40,
      speed: 0.12 + Math.random() * 0.18,
      phase: Math.random() * 6.28,
      wingL: l, wingR: r,
    };
    birdGroup.add(b);
    birds.push(b);
  }
  scene.add(birdGroup);

  function update(dt, time) {
    for (const p of people) {
      const u = p.userData;
      u.t += u.speed * dt * u.dir;
      if (u.t > 1) { u.t = 1; u.dir = -1; }
      if (u.t < 0) { u.t = 0; u.dir = 1; }
      const pt = u.curve.getPointAt(Math.min(0.999, Math.max(0.001, u.t)));
      const tan = u.curve.getTangentAt(Math.min(0.999, Math.max(0.001, u.t)));
      const nx = -tan.z, nz = tan.x;
      const x = pt.x + nx * u.lateral;
      const z = pt.z + nz * u.lateral;
      const y = heightAt(x, z);
      p.position.set(x, y + Math.abs(Math.sin(time * 4 + u.phase)) * 0.06, z);
      p.rotation.y = Math.atan2(tan.x * u.dir, tan.z * u.dir);
    }
    for (const b of birds) {
      const u = b.userData;
      const a = time * u.speed + u.phase;
      b.position.set(u.cx + Math.cos(a) * u.radius, u.y + Math.sin(a * 2) * 2.5, u.cz + Math.sin(a) * u.radius);
      b.rotation.y = -a + Math.PI / 2;
      const flap = Math.sin(time * 7 + u.phase) * 0.55;
      u.wingL.rotation.z = flap;
      u.wingR.rotation.z = -flap;
    }
  }

  return { update, people, group, birdGroup };
}
