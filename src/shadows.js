import * as THREE from 'three';
import { makeShadowTexture } from './textures.js';
import { heightAt } from './terrain.js';

/* ------------------------------------------------------------------ *
 *  Baked contact shadows: soft, ground-hugging decals that anchor
 *  buildings, trees and rock to the terrain regardless of sun angle.
 * ------------------------------------------------------------------ */

export function createContactShadows(scene, spots) {
  const tex = makeShadowTexture();
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    opacity: 0.9,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });

  const inst = new THREE.InstancedMesh(geo, mat, spots.length);
  inst.name = 'contact-shadows';
  inst.renderOrder = 1;
  inst.frustumCulled = false;

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const p = new THREE.Vector3();

  spots.forEach((spot, i) => {
    const y = heightAt(spot.x, spot.z) + 0.055;
    p.set(spot.x, y, spot.z);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), spot.ry || 0);
    s.set(spot.w, 1, spot.d);
    m.compose(p, q, s);
    inst.setMatrixAt(i, m);
  });
  inst.instanceMatrix.needsUpdate = true;
  scene.add(inst);
  return inst;
}
