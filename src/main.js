import * as THREE from 'three';
import { createMaterials } from './build.js';
import { createSky } from './sky.js';
import { buildTerrain, buildWater, buildRoads, buildGrass, heightAt } from './terrain.js';
import { buildFort } from './fort.js';
import { buildBuildings } from './buildings.js';
import { buildVegetation } from './vegetation.js';
import { buildProps } from './props.js';
import { Controller } from './controls.js';
import { UI } from './ui.js';
import { LANDMARKS, SPAWN } from './layout.js';
import { buildTrungareshwar } from './trungareshwar.js';
import { buildVajreshwari } from './vajreshwari.js';
import { buildRoro } from './roro.js';
import { buildBackdrop } from './backdrop.js';
import { exportGLB } from './exporter.js';
import { detectMobile, initTouch, initOrientation, requestLandscape } from './mobile.js';

/* ------------------------------------------------------------------ *
 *  VASAI FORT — real-time reconstruction
 * ------------------------------------------------------------------ */

const DEVICE = detectMobile();
const MOBILE = DEVICE.mobile;

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, MOBILE ? 1.25 : 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.38;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xb9c6c4, 380, 3500);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.12, 8000);

const sky = createSky(scene, renderer);
const colliders = [];

const water = { uniforms: null };
let flagsRef = [];

let controller;
let ui;
let props;
let roro = null;
let crowdVisible = true;
let currentHour = parseFloat(document.getElementById('timeSlider').value);
let quality = 'balanced';
let minimapTimer = 0;

/* --------------------------- tour stops ---------------------------- */

const tourStops = LANDMARKS.map((l) => {
  const v = l.view;
  const eye = v.absolute ? v.h : heightAt(v.x, v.z) + v.h;
  const pos = new THREE.Vector3(v.x, eye, v.z);
  const cp = Math.cos(v.pitch);
  const dir = new THREE.Vector3(
    -Math.sin(v.yaw) * cp,
    Math.sin(v.pitch),
    -Math.cos(v.yaw) * cp
  );
  return {
    pos,
    target: pos.clone().addScaledVector(dir, 42),
    name: l.name,
    sub: l.sub,
    landmark: l,
  };
});

/* ----------------------------- quality ----------------------------- */

function applyQuality(q) {
  quality = q;
  const dpr = window.devicePixelRatio || 1;
  const cap = (v) => Math.min(dpr, MOBILE ? Math.min(v, 1.35) : v);
  if (q === 'high') {
    renderer.setPixelRatio(cap(2));
    renderer.shadowMap.enabled = true;
    sky.sun.castShadow = true;
    setShadowSize(2048);
  } else if (q === 'balanced') {
    renderer.setPixelRatio(cap(1.5));
    renderer.shadowMap.enabled = true;
    sky.sun.castShadow = true;
    setShadowSize(1536);
  } else {
    renderer.setPixelRatio(cap(1.0));
    renderer.shadowMap.enabled = false;
    sky.sun.castShadow = false;
  }
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function setShadowSize(size) {
  if (sky.sun.shadow.mapSize.x === size) return;
  sky.sun.shadow.mapSize.set(size, size);
  if (sky.sun.shadow.map) {
    sky.sun.shadow.map.dispose();
    sky.sun.shadow.map = null;
  }
}

/* ---------------------------- time of day -------------------------- */

function applyTime(hours) {
  currentHour = hours;
  const info = sky.setTime(hours);
  scene.fog.color.copy(info.fogColor);
  scene.fog.near = 380;
  scene.fog.far = 3500;

  if (water.uniforms) {
    water.uniforms.uSun.value.copy(info.sunDirection);
    water.uniforms.uSunColor.value.copy(info.sunColor);
    water.uniforms.uFogColor.value.copy(info.fogColor);
    if (info.skyColor) water.uniforms.uSky.value.copy(info.skyColor);
    water.uniforms.uSunColor.value.multiplyScalar(0.9 + Math.sin(info.t * Math.PI) * 0.5);
  }
}

/* ------------------------------ build ------------------------------ */

const wait = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

async function build() {
  ui = new UI({
    colliders,
    onTime: (h) => applyTime(h),
    onMode: (mode) => {
      controller.setMode(mode);
      ui.setMode(mode);
    },
    onEnter: () => {
      if (MOBILE) {
        requestLandscape();
        ui.setLocked(true);
      } else {
        controller.lock();
      }
    },
    onExport: async (part) => {
      const res = await exportGLB(scene, part);
      ui.setExportStatus(`${res.name} · ${(res.bytes / 1048576).toFixed(1)} MB`);
    },
    onLandmark: (l) => {
      ui.setActiveLandmark(l);
      const v = l.view;
      controller.teleport({
        x: v.x, z: v.z, h: v.h,
        yaw: v.yaw, pitch: v.pitch,
        absolute: v.absolute,
      }, 'walk');
      ui.setPOI(l.name);
    },
    onCrowd: (v) => { crowdVisible = v; if (props) props.group.visible = v; },
    onQuality: (q) => applyQuality(q),
    onToggleUI: () => ui.toggleUI(),
    onLock: (locked) => ui.setLocked(locked),
    onCinemaCaption: (stop) => ui.setCinemaCaption(stop),
    getQualityLabel: () => quality,
  });

  ui.setProgress(0.06, 'Mixing laterite and lime plaster…');
  await wait();
  const materials = createMaterials();

  ui.setProgress(0.16, 'Raising the sky over the creek…');
  applyTime(currentHour);
  await wait();

  ui.setProgress(0.26, 'Shaping the headland and tidal flats…');
  buildTerrain(scene);
  await wait();

  ui.setProgress(0.38, 'Filling the anchorage…');
  const sunDir = sky.state.sunDirection.clone().normalize();
  const w = buildWater(scene, sunDir);
  water.uniforms = w.uniforms;
  applyTime(currentHour);
  await wait();

  ui.setProgress(0.43, 'Raising the far shore and mainland hills…');
  buildBackdrop(scene);
  await wait();

  ui.setProgress(0.46, 'Laying the cobbled lanes…');
  buildRoads(scene);
  await wait();

  ui.setProgress(0.58, 'Building 4.5 km of ramparts and eleven bastions…');
  const fort = buildFort(scene, { materials, colliders });
  await wait();

  ui.setProgress(0.70, 'Restoring the churches, citadel and temple…');
  const buildings = buildBuildings(scene, { materials, colliders });
  await wait();

  ui.setProgress(0.74, 'Raising the Vajreshwari mandir…');
  const mandir = buildVajreshwari(scene, { materials, colliders });
  await wait();

  ui.setProgress(0.76, 'Launching the creek ferry at Killa Bandar…');
  roro = buildRoro(scene, { materials, colliders });
  await wait();

  ui.setProgress(0.78, 'Climbing the Trungareshwar hill…');
  const shrine = buildTrungareshwar(scene, { materials, colliders });
  const flags = [...fort.flags, ...buildings.flags, ...shrine.flags, ...mandir.flags, ...roro.flags];
  flagsRef = flags;
  flags.forEach((f, i) => { f.userData.phase = i * 1.7; f.userData.base = f.geometry.attributes.position.array.slice(); });
  await wait();

  ui.setProgress(0.86, 'Planting coconut groves and mangroves…');
  buildVegetation(scene, { materials, colliders });
  await wait();

  ui.setProgress(0.95, 'Bringing the fort to life…');
  props = buildProps(scene, { materials, colliders });
  buildGrass(scene, MOBILE ? 6000 : 26000);
  await wait();

  controller = new Controller(camera, canvas, colliders, {
    onMode: (mode) => {
      ui.setMode(mode);
      if (mode !== 'cinema') ui.setCinemaCaption(null);
    },
    onLock: (locked) => ui.setLocked(locked),
    onToggleUI: () => ui.toggleUI(),
    onCinemaCaption: (stop) => ui.setCinemaCaption(stop),
    tourStops,
  });

  controller.teleport({ ...SPAWN, h: 1.7 }, 'walk');
  ui.setActiveLandmark(LANDMARKS[0]);
  if (MOBILE) initTouch(controller);
  initOrientation();

  ui.setProgress(1, 'Welcome to Vasai.');
  await new Promise((r) => setTimeout(r, 500));
  ui.hideLoader();
  ui.showHud();
  ui.setMode('walk');

  animate();
}

/* ------------------------------ flags ------------------------------ */

function animateFlags(time) {
  flagsRef.forEach((f) => {
    const pos = f.geometry.attributes.position;
    const base = f.userData.base;
    if (!base) return;
    const t = time * 3.2 + (f.userData.phase || 0);
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3];
      const y = base[i * 3 + 1];
      const k = Math.max(0, x / 4.2);
      pos.setXYZ(i, x, y + Math.sin(t + x * 0.9) * 0.06 * k, Math.sin(t + x * 1.3) * 0.3 * k);
    }
    pos.needsUpdate = true;
  });
}

/* ------------------------------- loop ------------------------------ */

let last = performance.now();

function animate() {
  requestAnimationFrame(animate);
  const now = performance.now();
  const dt = Math.min(0.06, (now - last) / 1000);
  last = now;
  const t = now / 1000;

  if (controller) controller.update(dt);
  if (props) props.update(dt, t);
  if (roro) roro.update(t);
  if (water.uniforms) water.uniforms.uTime.value += dt;
  sky.update(dt);
  animateFlags(t);

  if (ui && controller) {
    ui.updateFPS(dt);
    ui.updateCompass(controller.yaw);
    minimapTimer += dt;
    if (minimapTimer > 0.1) {
      minimapTimer = 0;
      ui.drawMinimap(controller.position.x, controller.position.z, controller.yaw, controller.mode);
    }
    if (controller.mode !== 'cinema') {
      let nearest = null;
      let best = 62;
      for (const l of LANDMARKS) {
        const d = Math.hypot(l.view.x - controller.position.x, l.view.z - controller.position.z);
        if (d < best) { best = d; nearest = l; }
      }
      ui.setPOI(nearest ? nearest.name : 'Fort Precinct');
    }
  }

  // keep the shadow frustum wrapped around the player so shadows stay crisp
  if (sky.sun && sky.sun.castShadow) {
    const d = sky.state.sunDirection;
    sky.sun.position.set(
      camera.position.x + d.x * 700,
      camera.position.y + d.y * 700,
      camera.position.z + d.z * 700
    );
    sky.sun.target.position.set(camera.position.x, camera.position.y, camera.position.z);
    sky.sun.target.updateMatrixWorld();
  }

  renderer.render(scene, camera);
}

/* ----------------------------- events ------------------------------ */

function resize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(() => { resize(); applyQuality(quality); }, 320));

canvas.addEventListener('click', () => {
  if (MOBILE) return;
  if (controller && !controller.locked && controller.mode !== 'cinema') controller.lock();
});

const qualitySelect = document.getElementById('quality');
if (qualitySelect) qualitySelect.value = MOBILE ? 'fast' : 'balanced';
applyQuality(MOBILE ? 'fast' : 'balanced');
build().catch((err) => {
  window.__buildError = err && (err.stack || String(err));
  console.error(err);
  const status = document.getElementById('loadstatus');
  if (status) status.textContent = 'Failed to build the scene — see console.';
});

// expose for debugging / screenshots
window.__vasai = {
  get scene() { return scene; },
  get camera() { return camera; },
  get controller() { return controller; },
  get renderer() { return renderer; },
  get sky() { return sky; },
  get colliders() { return colliders; },
  get THREE() { return THREE; },
  get mobile() { return MOBILE; },
  applyTime,
  exportGLB: (part = 'site', opts = {}) => exportGLB(scene, part, opts),
};
