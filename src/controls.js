import * as THREE from 'three';
import { heightAt } from './terrain.js';
import { WATER_Y } from './layout.js';

/* ------------------------------------------------------------------ *
 *  Player controller: walk / fly / cinematic
 * ------------------------------------------------------------------ */

const EYE = 1.7;
const RADIUS = 0.46;

export class Controller {
  constructor(camera, dom, colliders, hooks = {}) {
    this.camera = camera;
    this.dom = dom;
    this.colliders = colliders;
    this.hooks = hooks;
    this.position = new THREE.Vector3(0, 0, 0);
    this.velocity = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0;
    this.mode = 'walk';
    this.keys = new Set();
    this.locked = false;
    this.onGround = true;
    this.bob = 0;
    this.cinema = null;
    this.tourIndex = 0;
    this.tourTime = 0;
    this.touchMove = new THREE.Vector2();
    this.touchRun = false;
    this.touchJump = false;

    camera.rotation.order = 'YXZ';

    this._onKeyDown = (e) => {
      const k = e.code;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(k);
      if (k === 'KeyF') this.setMode(this.mode === 'fly' ? 'walk' : 'fly');
      if (k === 'KeyT') this.toggleTour();
      if (k === 'KeyH') this.hooks.onToggleUI && this.hooks.onToggleUI();
      if (k === 'Escape' && this.locked) document.exitPointerLock();
    };
    this._onKeyUp = (e) => this.keys.delete(e.code);
    this._onMouseMove = (e) => {
      if (!this.locked || this.mode === 'cinema') return;
      const s = 0.0022;
      this.yaw -= e.movementX * s;
      this.pitch -= e.movementY * s;
      this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch));
    };
    this._onLockChange = () => {
      this.locked = document.pointerLockElement === this.dom;
      this.hooks.onLock && this.hooks.onLock(this.locked);
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    document.addEventListener('mousemove', this._onMouseMove);
    document.addEventListener('pointerlockchange', this._onLockChange);
  }

  lock() {
    if (this.mode === 'cinema') this.setMode('walk');
    this.dom.requestPointerLock && this.dom.requestPointerLock();
  }

  /* ---- touch input (mobile) ---- */

  addLook(dx, dy, sens = 0.0032) {
    if (this.mode === 'cinema') return;
    this.yaw -= dx * sens;
    this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - dy * sens));
  }

  setTouchMove(x, y) {
    this.touchMove.set(x, y);
  }

  setTouchRun(v) { this.touchRun = v; }

  jump() { this.touchJump = true; }

  setMode(mode) {
    if (this.mode === mode) return;
    this.mode = mode;
    this.velocity.set(0, 0, 0);
    document.body.classList.toggle('fly', mode === 'fly');
    document.body.classList.toggle('cinema', mode === 'cinema');
    if (mode === 'cinema') {
      this.cinema = { segment: 0, t: 0, hold: 0 };
      this.tourTime = 0;
      if (this.locked) document.exitPointerLock();
      this.hooks.onCinemaCaption && this.hooks.onCinemaCaption(this.hooks.tourStops?.[0]);
    } else {
      this.hooks.onCinemaCaption && this.hooks.onCinemaCaption(null);
      if (mode === 'fly') this.position.y = heightAt(this.position.x, this.position.z) + Math.max(2, this.position.y - heightAt(this.position.x, this.position.z) + 3);
    }
    this.hooks.onMode && this.hooks.onMode(mode);
  }

  toggleTour() {
    this.setMode(this.mode === 'cinema' ? 'walk' : 'cinema');
  }

  teleport(target, mode = 'walk') {
    this.position.set(target.x, 0, target.z);
    const h = target.h !== undefined ? target.h : EYE;
    this.position.y = target.absolute
      ? h - EYE
      : heightAt(target.x, target.z) + h - EYE;
    this.yaw = target.yaw ?? this.yaw;
    this.pitch = target.pitch ?? 0;
    this.velocity.set(0, 0, 0);
    this.onGround = true;
    if (mode !== this.mode) this.setMode(mode);
    else document.body.classList.toggle('fly', mode === 'fly');
    this.updateCamera(0);
  }

  supportHeight(x, z, feetY) {
    let support = heightAt(x, z);
    if (support < WATER_Y - 0.6) support = WATER_Y - 0.45;
    for (const c of this.colliders) {
      if (!c.top) continue;
      if (x > c.x0 - 0.2 && x < c.x1 + 0.2 && z > c.z0 - 0.2 && z < c.z1 + 0.2) {
        if (feetY > c.top - 1.1 && c.top > support) support = c.top;
      }
    }
    return support;
  }

  resolveCollisions(x, z) {
    for (let iter = 0; iter < 3; iter++) {
      let hit = false;
      for (const c of this.colliders) {
        // walk over anything we are already standing on top of
        if (c.top && this.position.y > c.top - 0.6) continue;
        if (x > c.x0 - RADIUS && x < c.x1 + RADIUS && z > c.z0 - RADIUS && z < c.z1 + RADIUS) {
          const dl = x - (c.x0 - RADIUS);
          const dr = (c.x1 + RADIUS) - x;
          const dt = z - (c.z0 - RADIUS);
          const db = (c.z1 + RADIUS) - z;
          const m = Math.min(dl, dr, dt, db);
          if (m === dl) x = c.x0 - RADIUS;
          else if (m === dr) x = c.x1 + RADIUS;
          else if (m === dt) z = c.z0 - RADIUS;
          else z = c.z1 + RADIUS;
          hit = true;
        }
      }
      if (!hit) break;
    }
    return [x, z];
  }

  update(dt) {
    const running = this.keys.has('ShiftLeft') || this.touchRun;
    const speed = this.mode === 'fly' ? 26 : (running ? 9.6 : 4.2);
    const fwd = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const move = new THREE.Vector3();
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) move.add(fwd);
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) move.sub(fwd);
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) move.add(right);
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) move.sub(right);
    if (this.touchMove.lengthSq() > 0.001) {
      move.addScaledVector(fwd, -this.touchMove.y * 1.15);
      move.addScaledVector(right, this.touchMove.x * 1.15);
    }

    if (this.mode === 'cinema') {
      this.updateCinema(dt);
      return;
    }

    if (this.mode === 'fly') {
      if (this.keys.has('Space')) move.y += 1;
      if (this.keys.has('ControlLeft') || this.keys.has('KeyC')) move.y -= 1;
      if (move.lengthSq() > 0) move.normalize();
      const target = move.multiplyScalar(speed);
      this.velocity.lerp(target, 1 - Math.pow(0.001, dt));
      this.position.addScaledVector(this.velocity, dt);
      this.position.y = Math.max(WATER_Y + 0.6, this.position.y);
      const [nx, nz] = this.resolveCollisions(this.position.x, this.position.z);
      // in fly mode only block low obstacles if we are below their top
      const feet = this.position.y;
      const blocked = this.colliders.some((c) => feet < (c.top || 60) &&
        nx > c.x0 - 0.4 && nx < c.x1 + 0.4 && nz > c.z0 - 0.4 && nz < c.z1 + 0.4);
      if (!blocked) { this.position.x = nx; this.position.z = nz; }
      this.updateCamera(dt);
      return;
    }

    // ---- walk ----
    if (move.lengthSq() > 0) move.normalize();
    const target = move.multiplyScalar(speed);
    this.velocity.x = THREE.MathUtils.damp(this.velocity.x, target.x, 12, dt);
    this.velocity.z = THREE.MathUtils.damp(this.velocity.z, target.z, 12, dt);
    this.velocity.y -= 24 * dt;

    let nx = this.position.x + this.velocity.x * dt;
    let nz = this.position.z + this.velocity.z * dt;
    [nx, nz] = this.resolveCollisions(nx, nz);

    const support = this.supportHeight(nx, nz, this.position.y);
    const nextY = this.position.y + this.velocity.y * dt;

    if (nextY <= support + 0.02) {
      if (this.onGround && (this.keys.has('Space') || this.touchJump)) {
        this.velocity.y = 8.2;
        this.touchJump = false;
        this.onGround = false;
      } else {
        this.velocity.y = 0;
        this.position.y = support;
        this.onGround = true;
      }
    } else {
      this.position.y = nextY;
      this.onGround = false;
    }
    // step up small ledges
    const aheadSupport = this.supportHeight(nx, nz, this.position.y + 0.85);
    if (aheadSupport > this.position.y && aheadSupport - this.position.y < 0.9) {
      this.position.y = aheadSupport;
      this.velocity.y = 0;
      this.onGround = true;
    }

    this.position.x = nx;
    this.position.z = nz;

    const speedNow = Math.hypot(this.velocity.x, this.velocity.z);
    this.bob += dt * speedNow * 2.4;
    this.updateCamera(dt, speedNow);
  }

  updateCamera(dt, speedNow = 0) {
    const bobY = this.onGround && this.mode === 'walk'
      ? Math.sin(this.bob) * 0.035 * Math.min(1, speedNow / 4)
      : 0;
    const eye = this.position.y + EYE + bobY;
    this.camera.position.set(this.position.x, eye, this.position.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }

  updateCinema(dt) {
    const stops = this.hooks.tourStops;
    if (!stops || !stops.length) return;
    this.tourTime += dt;
    const segLen = 9.5;
    const holdLen = 2.2;
    const total = stops.length * (segLen);
    this.tourTime = this.tourTime % total;
    const idx = Math.floor(this.tourTime / segLen);
    const local = (this.tourTime % segLen) / segLen;
    const a = stops[idx];
    const b = stops[(idx + 1) % stops.length];
    const ease = local < 0.5 ? 2 * local * local : 1 - Math.pow(-2 * local + 2, 2) / 2;
    const k = Math.min(1, Math.max(0, (local - 0.08) / 0.84));
    const e2 = k * k * (3 - 2 * k);
    const pa = a.pos, pb = b.pos;
    this.camera.position.set(
      THREE.MathUtils.lerp(pa.x, pb.x, e2),
      THREE.MathUtils.lerp(pa.y, pb.y, e2) + Math.sin(this.tourTime * 0.5) * 0.5,
      THREE.MathUtils.lerp(pa.z, pb.z, e2)
    );
    const lookA = a.target, lookB = b.target;
    const lx = THREE.MathUtils.lerp(lookA.x, lookB.x, e2);
    const ly = THREE.MathUtils.lerp(lookA.y, lookB.y, e2);
    const lz = THREE.MathUtils.lerp(lookA.z, lookB.z, e2);
    this.camera.lookAt(lx, ly, lz);
    const current = local < 0.45 ? a : b;
    if (this.hooks.onCinemaCaption && current !== this._lastCaption) {
      this._lastCaption = current;
      this.hooks.onCinemaCaption(current);
    }
  }
}
