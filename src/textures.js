import * as THREE from 'three';

/* ------------------------------------------------------------------ *
 *  Procedural material library
 *  Everything is generated at runtime into offscreen canvases, so the
 *  reconstruction has no external texture dependencies.
 * ------------------------------------------------------------------ */

const cache = new Map();
const S = 512; // default texture size

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(w = S, h = S) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

/** periodic value noise so textures tile seamlessly */
function periodicNoise(seed, period = 8) {
  const r = rng(seed);
  const grid = new Float32Array(period * period);
  for (let i = 0; i < grid.length; i++) grid[i] = r();
  const smooth = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const gx = x * period, gy = y * period;
    const x0 = Math.floor(gx), y0 = Math.floor(gy);
    const tx = smooth(gx - x0), ty = smooth(gy - y0);
    const i0 = ((x0 % period) + period) % period;
    const j0 = ((y0 % period) + period) % period;
    const i1 = (i0 + 1) % period, j1 = (j0 + 1) % period;
    const a = grid[j0 * period + i0], b = grid[j0 * period + i1];
    const c = grid[j1 * period + i0], d = grid[j1 * period + i1];
    return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty;
  };
}

function fbm(seed, octaves = 4, period = 8) {
  const layers = [];
  for (let o = 0; o < octaves; o++) layers.push([periodicNoise(seed + o * 97, period * (o + 1)), 1 / Math.pow(2, o)]);
  const total = layers.reduce((s, l) => s + l[1], 0);
  return (x, y) => {
    let v = 0;
    for (const [fn, amp] of layers) v += fn(x, y) * amp;
    return v / total;
  };
}

function grain(ctx, w, h, amount = 12, seed = 3, mono = true) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const r = rng(seed);
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * amount;
    if (mono) {
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
    } else {
      d[i] = Math.max(0, Math.min(255, d[i] + n));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n * 0.8));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n * 0.6));
    }
  }
  ctx.putImageData(img, 0, 0);
}

function heightToNormal(heightCanvas, strength = 1.6) {
  const w = heightCanvas.width, h = heightCanvas.height;
  const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;
  const out = canvas(w, h);
  const octx = out.getContext('2d');
  const img = octx.createImageData(w, h);
  const d = img.data;
  const at = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const l = at(x - 1, y), r = at(x + 1, y), u = at(x, y - 1), dn = at(x, y + 1);
      const dx = (l - r) * strength;
      const dy = (u - dn) * strength;
      const len = Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      d[i] = ((dx / len) * 0.5 + 0.5) * 255;
      d[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      d[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
      d[i + 3] = 255;
    }
  }
  octx.putImageData(img, 0, 0);
  return out;
}

function toTexture(cnv, repeat = 1, srgb = true) {
  const t = new THREE.CanvasTexture(cnv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/* ------------------------------------------------------------------ *
 *  Laterite stone — the honey/rust coloured basalt-laterite of the fort
 * ------------------------------------------------------------------ */

function lateriteSet() {
  const seed = 1207;
  const w = S, h = S;
  const col = canvas(w, h), hgt = canvas(w, h);
  const c = col.getContext('2d'), hc = hgt.getContext('2d');
  c.fillStyle = '#6d4230'; c.fillRect(0, 0, w, h);
  hc.fillStyle = '#808080'; hc.fillRect(0, 0, w, h);

  const n = fbm(seed, 5, 6);
  const img = c.getImageData(0, 0, w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h;
      const f = n(u * 1.6, v * 1.6);
      const f2 = n(u * 5.2 + 3, v * 5.2 + 7);
      const i = (y * w + x) * 4;
      // warm laterite with pitted variation
      d[i] = 106 + f * 54 + f2 * 20;
      d[i + 1] = 82 + f * 40 + f2 * 16;
      d[i + 2] = 62 + f * 28 + f2 * 14;
      d[i + 3] = 255;
    }
  }
  c.putImageData(img, 0, 0);

  // stone courses
  const rows = 8, blockH = h / rows;
  for (let r = 0; r < rows; r++) {
    const bw = w / (5 + (r % 3));
    const offset = (r % 2) * bw * 0.5;
    c.strokeStyle = 'rgba(48,28,20,0.5)';
    c.lineWidth = 2.2;
    hc.strokeStyle = 'rgba(30,30,30,0.9)';
    hc.lineWidth = 3;
    c.beginPath(); c.moveTo(0, r * blockH); c.lineTo(w, r * blockH); c.stroke();
    hc.beginPath(); hc.moveTo(0, r * blockH); hc.lineTo(w, r * blockH); hc.stroke();
    for (let x = -bw; x < w + bw; x += bw) {
      const px = x + offset;
      c.beginPath(); c.moveTo(px, r * blockH); c.lineTo(px, (r + 1) * blockH); c.stroke();
      hc.beginPath(); hc.moveTo(px, r * blockH); hc.lineTo(px, (r + 1) * blockH); hc.stroke();
    }
  }

  // moss, lichen and water staining
  const r2 = rng(seed + 5);
  for (let i = 0; i < 46; i++) {
    const x = r2() * w, y = r2() * h;
    const rad = 12 + r2() * 62;
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    const green = r2() > 0.45;
    g.addColorStop(0, green ? 'rgba(74,84,44,0.42)' : 'rgba(38,26,20,0.34)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2); c.fill();
    const hg = hc.createRadialGradient(x, y, 0, x, y, rad);
    hg.addColorStop(0, green ? 'rgba(190,190,190,0.5)' : 'rgba(60,60,60,0.4)');
    hg.addColorStop(1, 'rgba(128,128,128,0)');
    hc.fillStyle = hg; hc.beginPath(); hc.arc(x, y, rad, 0, Math.PI * 2); hc.fill();
  }

  // hairline cracks
  c.strokeStyle = 'rgba(30,18,12,0.35)';
  for (let i = 0; i < 26; i++) {
    let x = r2() * w, y = r2() * h;
    c.lineWidth = 0.7 + r2();
    c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 7; k++) {
      x += (r2() - 0.5) * 34; y += r2() * 20;
      c.lineTo(x, y);
    }
    c.stroke();
  }

  grain(c, w, h, 18, 9);
  return {
    map: toTexture(col), normalMap: toTexture(heightToNormal(hgt, 2.2), 1, false),
    roughness: 0.94,
  };
}

/* ------------------------------------------------------------------ *
 *  Lime plaster (Portuguese churches)
 * ------------------------------------------------------------------ */

function plasterSet(tint = [232, 220, 196], seed = 42) {
  const w = S, h = S;
  const col = canvas(w, h), hgt = canvas(w, h);
  const c = col.getContext('2d'), hc = hgt.getContext('2d');
  c.fillStyle = `rgb(${tint.join(',')})`; c.fillRect(0, 0, w, h);
  hc.fillStyle = '#9a9a9a'; hc.fillRect(0, 0, w, h);

  const n = fbm(seed, 5, 5);
  const img = c.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const x = (p % w) / w, y = Math.floor(p / w) / h;
    const f = n(x * 2, y * 2) - 0.5;
    const f2 = n(x * 9 + 4, y * 9 + 1) - 0.5;
    d[i] = Math.max(0, Math.min(255, tint[0] + f * 34 + f2 * 12));
    d[i + 1] = Math.max(0, Math.min(255, tint[1] + f * 32 + f2 * 11));
    d[i + 2] = Math.max(0, Math.min(255, tint[2] + f * 28 + f2 * 10));
  }
  c.putImageData(img, 0, 0);

  // damp stains and flaking patches revealing brick
  const r = rng(seed + 11);
  for (let i = 0; i < 16; i++) {
    const x = r() * w, y = r() * h, rad = 20 + r() * 90;
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(${132 - r() * 40},${108 - r() * 30},${82 - r() * 24},0.16)`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2); c.fill();
  }
  for (let i = 0; i < 10; i++) {
    const x = r() * w, y = r() * h, rad = 8 + r() * 26;
    c.fillStyle = `rgba(${150 + r() * 30},${96 + r() * 30},${70 + r() * 20},0.32)`;
    c.beginPath();
    c.ellipse(x, y, rad, rad * (0.6 + r() * 0.7), r() * 3, 0, Math.PI * 2);
    c.fill();
    const hg = hc.createRadialGradient(x, y, 0, x, y, rad);
    hg.addColorStop(0, 'rgba(150,150,150,0.7)');
    hg.addColorStop(1, 'rgba(154,154,154,0)');
    hc.fillStyle = hg; hc.beginPath(); hc.arc(x, y, rad, 0, Math.PI * 2); hc.fill();
  }
  grain(c, w, h, 10, seed + 3);
  return { map: toTexture(col), normalMap: toTexture(heightToNormal(hgt, 1.1), 1, false) };
}

/* ------------------------------------------------------------------ *
 *  Terracotta roof tiles (Mangalore pattern)
 * ------------------------------------------------------------------ */

function roofSet() {
  const w = S, h = S;
  const col = canvas(w, h), hgt = canvas(w, h);
  const c = col.getContext('2d'), hc = hgt.getContext('2d');
  c.fillStyle = '#8a3d26'; c.fillRect(0, 0, w, h);
  hc.fillStyle = '#606060'; hc.fillRect(0, 0, w, h);

  const rows = 9, rowH = h / rows;
  const r = rng(77);
  for (let ry = 0; ry < rows; ry++) {
    const cols = 8;
    const colW = w / cols;
    for (let cx = 0; cx < cols; cx++) {
      const x = cx * colW + (ry % 2) * colW * 0.5;
      const shade = 0.72 + r() * 0.5;
      c.fillStyle = `rgb(${Math.min(210, 150 * shade) | 0},${Math.min(120, 70 * shade) | 0},${Math.min(80, 46 * shade) | 0})`;
      c.beginPath();
      c.moveTo(x, ry * rowH + rowH * 0.18);
      c.quadraticCurveTo(x + colW * 0.5, ry * rowH - rowH * 0.16, x + colW, ry * rowH + rowH * 0.18);
      c.lineTo(x + colW, (ry + 1) * rowH + 2);
      c.lineTo(x, (ry + 1) * rowH + 2);
      c.closePath(); c.fill();
      c.strokeStyle = 'rgba(52,22,14,0.5)'; c.lineWidth = 1.2; c.stroke();

      // height: ridges of the pattern
      const g = hc.createLinearGradient(x, 0, x + colW, 0);
      g.addColorStop(0, '#3a3a3a'); g.addColorStop(0.5, '#e0e0e0'); g.addColorStop(1, '#3a3a3a');
      hc.fillStyle = g;
      hc.fillRect(x, ry * rowH, colW, rowH);
    }
  }
  // moss in the joints
  const r3 = rng(88);
  for (let i = 0; i < 30; i++) {
    const x = r3() * w, y = r3() * h, rad = 6 + r3() * 26;
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, 'rgba(78,84,46,0.4)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2); c.fill();
  }
  grain(c, w, h, 12, 12);
  return { map: toTexture(col), normalMap: toTexture(heightToNormal(hgt, 2.6), 1, false) };
}

/* ------------------------------------------------------------------ *
 *  Ground surfaces
 * ------------------------------------------------------------------ */

function cobbleSet() {
  const w = S, h = S;
  const col = canvas(w, h), hgt = canvas(w, h);
  const c = col.getContext('2d'), hc = hgt.getContext('2d');
  c.fillStyle = '#4d4640'; c.fillRect(0, 0, w, h);
  hc.fillStyle = '#2e2e2e'; hc.fillRect(0, 0, w, h);
  const r = rng(303);
  const cell = 26;
  for (let y = 0; y < h + cell; y += cell * 0.8) {
    for (let x = 0; x < w + cell; x += cell) {
      const px = x + (r() - 0.5) * 8 + ((y / (cell * 0.8)) % 2) * cell * 0.5;
      const py = y + (r() - 0.5) * 6;
      const rad = cell * (0.3 + r() * 0.14);
      const tone = 108 + r() * 52;
      c.fillStyle = `rgb(${tone},${tone * 0.94},${tone * 0.85})`;
      c.beginPath();
      c.ellipse(px, py, rad, rad * (0.75 + r() * 0.3), r() * 3, 0, Math.PI * 2);
      c.fill();
      const g = hc.createRadialGradient(px, py, 0, px, py, rad);
      g.addColorStop(0, '#d8d8d8'); g.addColorStop(1, '#404040');
      hc.fillStyle = g; hc.beginPath(); hc.arc(px, py, rad, 0, Math.PI * 2); hc.fill();
    }
  }
  grain(c, w, h, 16, 22);
  return { map: toTexture(col), normalMap: toTexture(heightToNormal(hgt, 2.4), 1, false) };
}

function groundSet(base, variance, seed, blades = false) {
  const w = S, h = S;
  const col = canvas(w, h);
  const c = col.getContext('2d');
  c.fillStyle = `rgb(${base.join(',')})`; c.fillRect(0, 0, w, h);
  const n = fbm(seed, 5, 4);
  const img = c.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    const x = (p % w) / w, y = Math.floor(p / w) / h;
    const f = (n(x * 2.4, y * 2.4) - 0.5) * variance;
    const f2 = (n(x * 11 + 2, y * 11 + 6) - 0.5) * variance * 0.5;
    d[i] = Math.max(0, Math.min(255, base[0] + f + f2));
    d[i + 1] = Math.max(0, Math.min(255, base[1] + f * 1.03 + f2));
    d[i + 2] = Math.max(0, Math.min(255, base[2] + f * 0.8 + f2));
  }
  c.putImageData(img, 0, 0);
  if (blades) {
    const r = rng(seed + 17);
    for (let i = 0; i < 3600; i++) {
      const x = r() * w, y = r() * h;
      c.strokeStyle = `rgba(${52 + r() * 40},${64 + r() * 44},${30 + r() * 22},0.5)`;
      c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 3, y - 2 - r() * 5); c.stroke();
    }
  }
  grain(c, w, h, 8, seed + 4);
  return toTexture(col);
}

function frondTexture() {
  const w = 256, h = 512;
  const c = canvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  // rachis
  const rg = ctx.createLinearGradient(0, 0, 0, h);
  rg.addColorStop(0, '#8a9a52');
  rg.addColorStop(1, '#5d7232');
  ctx.strokeStyle = rg;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(w / 2, 0);
  ctx.quadraticCurveTo(w / 2 + 5, h * 0.5, w / 2, h);
  ctx.stroke();
  // leaflets
  for (let i = 0; i < 34; i++) {
    const t = i / 34;
    const y = 8 + t * (h - 24);
    const len = (w * 0.48) * Math.pow(1 - t, 0.55) + 8;
    for (const dir of [-1, 1]) {
      const g = ctx.createLinearGradient(w / 2, y, w / 2 + dir * len, y - 14);
      g.addColorStop(0, '#7d9048');
      g.addColorStop(1, '#3f5a24');
      ctx.strokeStyle = g;
      ctx.lineWidth = 4.5 - t * 1.6;
      ctx.beginPath();
      ctx.moveTo(w / 2, y);
      ctx.quadraticCurveTo(w / 2 + dir * len * 0.55, y - 6, w / 2 + dir * len, y - 16 - t * 8);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function trunkTexture() {
  const w = 256, h = 512;
  const c = canvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6a5a45';
  ctx.fillRect(0, 0, w, h);
  const r = rng(451);
  // vertical fibres
  for (let i = 0; i < 260; i++) {
    const x = r() * w;
    ctx.strokeStyle = `rgba(${40 + r() * 70},${32 + r() * 56},${22 + r() * 40},${0.15 + r() * 0.35})`;
    ctx.lineWidth = 0.6 + r() * 2.4;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    for (let y = 0; y <= h; y += 24) ctx.lineTo(x + Math.sin(y * 0.02 + i) * 2.4, y);
    ctx.stroke();
  }
  // leaf-scar rings
  for (let y = 10; y < h; y += 26) {
    ctx.strokeStyle = `rgba(38,28,18,${0.25 + r() * 0.25})`;
    ctx.lineWidth = 2.5 + r() * 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 16) ctx.lineTo(x, y + Math.sin(x * 0.06) * 1.6);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(180,164,138,0.18)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, y + 3); ctx.lineTo(w, y + 3); ctx.stroke();
  }
  grain(ctx, w, h, 12, 71);
  const tex = toTexture(c, 1);
  tex.repeat.set(2, 2);
  return tex;
}

function waterNormalSet() {
  const w = 256, h = 256;
  const c = canvas(w, h);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const n = fbm(901, 6, 16);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      d[i] = n(x / w * 3, y / h * 3) * 255;
      d[i + 1] = n(x / w * 3 + 5, y / h * 3 + 5) * 255;
      d[i + 2] = 128;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = toTexture(c, 1, false);
  return t;
}

function woodSet() {
  const w = 256, h = 256;
  const c = canvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#4b3320'; ctx.fillRect(0, 0, w, h);
  const r = rng(55);
  for (let i = 0; i < 120; i++) {
    ctx.strokeStyle = `rgba(${30 + r() * 40},${18 + r() * 26},${10 + r() * 16},${0.15 + r() * 0.35})`;
    ctx.lineWidth = 0.6 + r() * 2.4;
    const y = r() * h;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 16) ctx.lineTo(x, y + Math.sin(x * 0.03 + i) * 3 + (r() - 0.5) * 2);
    ctx.stroke();
  }
  grain(ctx, w, h, 12, 8);
  return toTexture(c);
}

/* ------------------------------------------------------------------ *
 *  Public API
 * ------------------------------------------------------------------ */

export function getTextures() {
  if (cache.has('all')) return cache.get('all');
  const t = {
    laterite: lateriteSet(),
    plaster: plasterSet([226, 214, 190], 42),
    plasterWarm: plasterSet([214, 186, 146], 84),
    roof: roofSet(),
    cobble: cobbleSet(),
    grass: groundSet([86, 100, 54], 54, 12, true),
    grassDry: groundSet([132, 122, 74], 46, 19, true),
    dirt: groundSet([128, 104, 76], 44, 23, false),
    detail: groundSet([208, 200, 182], 58, 33, false),
    sand: groundSet([186, 166, 128], 34, 27, false),
    rock: groundSet([96, 88, 80], 58, 31, false),
    wood: woodSet(),
    frond: frondTexture(),
    trunk: trunkTexture(),
    waterNormal: waterNormalSet(),
    stained: makeStainedGlassTexture(),
  };
  cache.set('all', t);
  return t;
}

/* Small texture helpers used by other modules */
export function makeStainedGlassTexture() {
  const w = 256, h = 512;
  const c = canvas(w, h);
  const ctx = c.getContext('2d');
  let seed = 407;
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  ctx.fillStyle = '#1a2233';
  ctx.fillRect(0, 0, w, h);
  const palette = ['#1d3f8c', '#2a5fbf', '#8c1f2a', '#c0392b', '#d9a441', '#e8d18a', '#2f6b46', '#6e3f8a'];
  const cols = 6, rows = 13, pw = w / cols, ph = h / rows;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      ctx.fillStyle = palette[Math.floor(r() * palette.length)];
      ctx.globalAlpha = 0.55 + r() * 0.45;
      ctx.fillRect(i * pw + 3, j * ph + 3, pw - 6, ph - 6);
    }
  }
  ctx.globalAlpha = 1;
  // lead lines
  ctx.strokeStyle = '#0d1016';
  ctx.lineWidth = 4;
  for (let i = 1; i < cols; i++) {
    ctx.beginPath(); ctx.moveTo(i * pw, 0); ctx.lineTo(i * pw, h); ctx.stroke();
  }
  for (let j = 1; j < rows; j++) {
    ctx.beginPath(); ctx.moveTo(0, j * ph); ctx.lineTo(w, j * ph); ctx.stroke();
  }
  // central medallion with a gold cross
  const cx = w / 2, cy = h * 0.4, rad = w * 0.3;
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(232,209,138,0.9)';
  ctx.fillRect(cx - rad * 0.56, cy - 7, rad * 1.12, 14);
  ctx.fillRect(cx - 7, cy - rad * 0.7, 14, rad * 1.25);
  // arched border
  ctx.strokeStyle = '#2b2f36';
  ctx.lineWidth = 16;
  ctx.strokeRect(0, 0, w, h);
  return toTexture(c);
}

export function makeGlowTexture() {
  const c = canvas(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,240,210,1)');
  g.addColorStop(0.25, 'rgba(255,214,150,0.55)');
  g.addColorStop(1, 'rgba(255,190,120,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeShadowTexture() {
  const c = canvas(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(0,0,0,0.62)');
  g.addColorStop(0.45, 'rgba(0,0,0,0.38)');
  g.addColorStop(0.78, 'rgba(0,0,0,0.12)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeLeafTexture() {
  const c = canvas(128, 128);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  const r = rng(1234);
  for (let i = 0; i < 70; i++) {
    const x = 12 + r() * 104, y = 12 + r() * 104;
    const rad = 4 + r() * 13;
    ctx.fillStyle = `rgba(${44 + r() * 54},${74 + r() * 62},${30 + r() * 34},${0.55 + r() * 0.45})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rad, rad * (0.5 + r() * 0.4), r() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
