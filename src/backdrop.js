import * as THREE from 'three';

/* ------------------------------------------------------------------ *
 *  The mainland beyond the creek: a soft, hazy ridge line seen through
 *  the coastal air behind the fort.
 * ------------------------------------------------------------------ */

function mulberry(seed) {
  let t = seed;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildBackdrop(scene) {
  const rand = mulberry(23);
  const group = new THREE.Group();
  group.name = 'backdrop';

  // unlit haze colours: distance, not scale-model hills
  // dark bases so that, once the atmospheric fog mixes in, they settle
  // into a soft grey-green haze instead of blowing out to white
  const ridgeMats = [0x2c3d38, 0x34463f, 0x263732].map((c) => new THREE.MeshBasicMaterial({
    color: c, fog: true,
  }));

  // one low, continuous coast range, its feet below the waterline
  for (let i = 0; i < 26; i++) {
    const a = -1.5 + (i / 26) * 3.0;
    const dist = 2550 + rand() * 500;
    const radius = 420 + rand() * 360;
    const height = 42 + rand() * 60;
    const geo = new THREE.ConeGeometry(radius, height, 7, 1);
    const mesh = new THREE.Mesh(geo, ridgeMats[i % 3]);
    mesh.position.set(Math.cos(a) * dist, height / 2 - 22, Math.sin(a) * dist);
    mesh.rotation.y = rand() * 3;
    mesh.scale.z = 0.5 + rand() * 0.4;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    group.add(mesh);
  }

  group.traverse((o) => { o.castShadow = false; o.receiveShadow = false; });
  scene.add(group);
  return group;
}
