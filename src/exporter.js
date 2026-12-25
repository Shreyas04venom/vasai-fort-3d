import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

/* ------------------------------------------------------------------ *
 *  GLB export: bake the procedural scene (or one part of it) into a
 *  binary glTF file that opens in Blender, Unity, Unreal, three.js…
 * ------------------------------------------------------------------ */

export const EXPORT_PARTS = {
  site: { label: 'Full site', groups: null, file: 'vasai-fort.glb' },
  fort: { label: 'Ramparts & gates', groups: ['fort'], file: 'vasai-fort-ramparts.glb' },
  buildings: { label: 'Churches & fort', groups: ['buildings'], file: 'vasai-fort-buildings.glb' },
  trungareshwar: { label: 'Trungareshwar temple', groups: ['trungareshwar'], file: 'vasai-trungareshwar.glb' },
  vajreshwari: { label: 'Vajreshwari mandir', groups: ['vajreshwari'], file: 'vasai-vajreshwari-mandir.glb' },
  roro: { label: 'RoRo terminal', groups: ['roro', 'roro-ferry'], file: 'vasai-roro-terminal.glb' },
  terrain: { label: 'Terrain & roads', groups: ['terrain', 'roads'], file: 'vasai-fort-terrain.glb' },
  nature: { label: 'Trees & props', groups: ['vegetation', 'props'], file: 'vasai-fort-nature.glb' },
};

/** Nodes that belong to the viewport only (sky shader, water, sprites…). */
const SKIP = new Set(['skydome', 'water', 'clouds', 'visitors', 'birds', 'contact-shadows', 'backdrop']);

function isExportable(node) {
  if (!node.isMesh || node.isInstancedMesh || node.isSkinnedMesh) return false;
  const mat = node.material;
  if (!mat) return false;
  if (Array.isArray(mat)) return mat.every((m) => !m.isShaderMaterial);
  return !mat.isShaderMaterial;
}

function copyMesh(src, root) {
  if (!isExportable(src)) return;
  const mesh = new THREE.Mesh(src.geometry, src.material);
  mesh.name = src.name || src.material?.name || 'mesh';
  src.updateWorldMatrix(true, false);
  src.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale);
  root.add(mesh);
}

/**
 * Build a GLB for one part of the scene.
 * @param {THREE.Scene} scene
 * @param {string} part key of EXPORT_PARTS
 * @param {{download?: boolean, maxTextureSize?: number}} opts
 * @returns {Promise<{bytes: number, meshes: number, name: string}>}
 */
export async function exportGLB(scene, part = 'site', opts = {}) {
  const def = EXPORT_PARTS[part] || EXPORT_PARTS.site;
  const root = new THREE.Group();
  root.name = `VasaiFort_${part}`;

  const wanted = def.groups;
  const picks = [];
  scene.children.forEach((child) => {
    if (SKIP.has(child.name)) return;
    if (child.name === 'terrain' || child.isMesh) {
      if (!wanted || wanted.includes(child.name) || (wanted.includes('terrain') && child.name === 'terrain')) picks.push(child);
      return;
    }
    if (!wanted || wanted.includes(child.name)) picks.push(child);
  });

  for (const pick of picks) {
    if (pick.isMesh) copyMesh(pick, root);
    else pick.traverse((o) => copyMesh(o, root));
  }

  root.updateMatrixWorld(true);
  const meshes = root.children.length;

  const exporter = new GLTFExporter();
  const result = await new Promise((resolve, reject) => {
    exporter.parse(root, resolve, reject, {
      binary: true,
      onlyVisible: true,
      maxTextureSize: opts.maxTextureSize || 2048,
    });
  });
  const buffer = result instanceof ArrayBuffer ? result : result.buffer;
  const name = def.file;

  if (opts.download !== false) {
    const blob = new Blob([buffer], { type: 'model/gltf-binary' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 8000);
  }

  // free the temporary wrapper (geometry and textures are shared with the scene)
  root.clear();

  return { bytes: buffer.byteLength, meshes, name };
}
