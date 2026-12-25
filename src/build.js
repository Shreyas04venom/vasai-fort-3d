import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getTextures, makeStainedGlassTexture } from './textures.js';

/* ------------------------------------------------------------------ *
 *  Shared geometry helpers
 * ------------------------------------------------------------------ */

export function createMaterials() {
  const t = getTextures();
  const std = (o) => new THREE.MeshStandardMaterial(o);

  const mats = {
    laterite: std({
      map: t.laterite.map, normalMap: t.laterite.normalMap,
      roughness: 0.95, metalness: 0, color: 0xffffff,
      normalScale: new THREE.Vector2(0.9, 0.9),
    }),
    lateriteDark: std({
      map: t.laterite.map, normalMap: t.laterite.normalMap,
      roughness: 1, color: 0x9a8b7d,
      normalScale: new THREE.Vector2(1.1, 1.1),
    }),
    lateriteRepair: std({
      map: t.laterite.map, normalMap: t.laterite.normalMap,
      roughness: 0.95, color: 0xc9b6a0,
    }),
    plaster: std({
      map: t.plaster.map, normalMap: t.plaster.normalMap,
      roughness: 0.92, color: 0xd6ccb8,
    }),
    plasterWarm: std({
      map: t.plasterWarm.map, normalMap: t.plaster.normalMap,
      roughness: 0.9, color: 0xd9c7a8,
    }),
    plasterBare: std({
      map: t.laterite.map, normalMap: t.laterite.normalMap,
      roughness: 0.96, color: 0xe8d6bd,
    }),
    roof: std({
      map: t.roof.map, normalMap: t.roof.normalMap,
      roughness: 0.82, color: 0xffffff,
    }),
    wood: std({
      map: t.wood, roughness: 0.8, color: 0xd9bb8d,
    }),
    pewWood: std({ color: 0x8b5f3b, roughness: 0.84 }),
    iron: std({ color: 0x3b3a37, roughness: 0.55, metalness: 0.45 }),
    brass: std({ color: 0xc79a4e, roughness: 0.42, metalness: 0.5 }),
    stoneFloor: std({
      map: t.cobble.map, normalMap: t.cobble.normalMap,
      roughness: 0.95, color: 0xc2b5a3,
    }),
    sandstone: std({
      map: t.plaster.map, normalMap: t.plaster.normalMap,
      roughness: 0.85, color: 0xe6c193,
    }),
    white: std({ color: 0xf0e7d6, roughness: 0.75 }),
    red: std({ color: 0xa8352a, roughness: 0.7 }),
    gold: std({ color: 0xdfae44, roughness: 0.34, metalness: 0.5 }),
    cloth: std({ color: 0x9c3a2c, roughness: 0.85, side: THREE.DoubleSide }),
    clothGreen: std({ color: 0x2f5a41, roughness: 0.85, side: THREE.DoubleSide }),
    marble: std({ color: 0xded5c2, roughness: 0.5 }),
    darkStone: std({ map: t.rock, roughness: 1, color: 0x8f8579 }),
    bark: std({ map: t.trunk, color: 0xc2b49c, roughness: 1 }),
    frond: std({
      map: t.frond, alphaTest: 0.36, transparent: false,
      side: THREE.DoubleSide, roughness: 0.92, color: 0xcfd8a8,
    }),
    leaf: std({ color: 0x57722f, roughness: 0.92, side: THREE.DoubleSide, flatShading: true }),
    leafDark: std({ color: 0x3b5227, roughness: 0.95, side: THREE.DoubleSide, flatShading: true }),
    coconut: std({ color: 0x6b5230, roughness: 0.9 }),
    water: std({ color: 0x1b3336, roughness: 0.12, metalness: 0.5, envMapIntensity: 1.4 }),
    saffron: std({ color: 0xe07a1a, roughness: 0.62 }),
    saffronDeep: std({ color: 0xb3501a, roughness: 0.7 }),
    silver: std({ color: 0xdfe3e8, roughness: 0.38, metalness: 0.3 }),
    stainedGlass: std({
      map: t.stained, emissiveMap: t.stained, emissive: 0xffffff,
      emissiveIntensity: 0.42, roughness: 0.4, metalness: 0.05,
    }),
    concrete: std({ color: 0x93918a, roughness: 0.92 }),
    asphalt: std({ color: 0x3c3e3f, roughness: 0.96 }),
    steel: std({ color: 0x9aa1a7, roughness: 0.55, metalness: 0.28 }),
    bluePaint: std({ color: 0x1d4c78, roughness: 0.6 }),
    greenPaint: std({ color: 0x2d6b4e, roughness: 0.7 }),
  };
  return mats;
}

/** Box geometry whose UVs are scaled to metres, so stone never stretches. */
export function boxGeo(w, h, d, tile = 2.7) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      uv.setXY(k, uv.getX(k) * dims[f][0] / tile, uv.getY(k) * dims[f][1] / tile);
    }
  }
  uv.needsUpdate = true;
  return g;
}

/** Rectangular panel with an arched opening cut through it (local xy plane). */
export function archPanel(w, h, depth, archW, archH, tile = 2.7, archStyle = 'round') {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(w / 2, h);
  shape.lineTo(-w / 2, h);
  shape.closePath();

  const hole = new THREE.Path();
  const hw = archW / 2;
  hole.moveTo(-hw, 0);
  hole.lineTo(hw, 0);
  hole.lineTo(hw, archH);
  if (archStyle === 'round') {
    hole.absarc(0, archH, hw, 0, Math.PI, false);
  } else {
    // pointed / ogee-ish arch
    hole.quadraticCurveTo(hw, archH + archW * 0.55, 0, archH + archW * 0.62);
    hole.quadraticCurveTo(-hw, archH + archW * 0.55, -hw, archH);
  }
  hole.lineTo(-hw, 0);
  shape.holes.push(hole);

  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 14 });
  g.translate(0, 0, -depth / 2);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tile, uv.getY(i) / tile);
  uv.needsUpdate = true;
  return g;
}

export function localToWorld(cx, cz, ry, lx, lz) {
  const c = Math.cos(ry), s = Math.sin(ry);
  return [cx + lx * c + lz * s, cz - lx * s + lz * c];
}

export function matrixAt(x, y, z, ry = 0, rx = 0, rz = 0) {
  return new THREE.Matrix4()
    .makeTranslation(x, y, z)
    .multiply(new THREE.Matrix4().makeRotationY(ry))
    .multiply(new THREE.Matrix4().makeRotationX(rx))
    .multiply(new THREE.Matrix4().makeRotationZ(rz));
}

/** Accumulates transformed geometry per material and merges into few draw calls. */
export class MeshBuilder {
  constructor(materials, colliders) {
    this.mats = materials;
    this.buckets = new Map();
    this.colliders = colliders || [];
    this.extras = new THREE.Group();
  }

  addGeo(matKey, geo, matrix) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (matrix) g.applyMatrix4(matrix);
    g.deleteAttribute('tangent');
    if (!this.buckets.has(matKey)) this.buckets.set(matKey, []);
    this.buckets.get(matKey).push(g);
  }

  addBox(matKey, w, h, d, x, y, z, ry = 0, tile = 2.7) {
    this.addGeo(matKey, boxGeo(w, h, d, tile), matrixAt(x, y, z, ry));
  }

  addCyl(matKey, rTop, rBot, h, seg, x, y, z, ry = 0) {
    this.addGeo(matKey, new THREE.CylinderGeometry(rTop, rBot, h, seg), matrixAt(x, y, z, ry));
  }

  /** register an axis-aligned collision box for a rotated footprint */
  collide(cx, cz, w, d, ry = 0, pad = 0, top = null) {
    const c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry));
    const ex = (w * c + d * s) / 2 + pad;
    const ez = (w * s + d * c) / 2 + pad;
    this.colliders.push({ x0: cx - ex, x1: cx + ex, z0: cz - ez, z1: cz + ez, top });
  }

  flush(scene, name = 'merged') {
    const group = new THREE.Group();
    group.name = name;
    for (const [key, list] of this.buckets) {
      if (!list.length) continue;
      const geo = mergeGeometries(list, false);
      if (!geo) continue;
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, this.mats[key]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      for (const g of list) g.dispose();
    }
    scene.add(group);
    return group;
  }
}

/* small helpers ----------------------------------------------------- */

export function addFlagPole(builder, x, y, z, height = 12) {
  builder.addCyl('iron', 0.09, 0.11, height, 8, x, y + height / 2, z);
  builder.addCyl('brass', 0.16, 0.16, 0.4, 8, x, y + height, z);
}

export function makeFlag(color = 0xb04a2a) {
  const geo = new THREE.PlaneGeometry(4.2, 2.6, 16, 6);
  geo.translate(2.1, -1.3, 0);
  const mat = new THREE.MeshStandardMaterial({
    color, roughness: 0.9, side: THREE.DoubleSide, map: null,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.userData.base = geo.attributes.position.array.slice();
  return mesh;
}
