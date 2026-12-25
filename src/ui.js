import { FORT_POLYGON, ROADS, LANDMARKS } from './layout.js';

/* ------------------------------------------------------------------ *
 *  HUD, minimap and panels
 * ------------------------------------------------------------------ */

export class UI {
  constructor(opts) {
    this.opts = opts;
    this.colliders = opts.colliders;
    this.hud = document.getElementById('hud');
    this.loader = document.getElementById('loader');
    this.loadbar = document.getElementById('loadbar');
    this.loadstatus = document.getElementById('loadstatus');
    this.minimap = document.getElementById('minimap');
    this.mctx = this.minimap.getContext('2d');
    this.poiLabel = document.getElementById('poiLabel');
    this.clockLabel = document.getElementById('clockLabel');
    this.fpsEl = document.getElementById('fps');
    this.caption = document.getElementById('tourCaption');
    this.enterPrompt = document.getElementById('enterPrompt');
    this.dirn = document.getElementById('dirn');
    this.bear = document.getElementById('bear');
    this.quality = document.getElementById('quality');
    this.uiVisible = true;
    this._frames = 0;
    this._fpsTime = 0;

    this.buildLandmarkList();
    this.bind();
  }

  setProgress(pct, label) {
    this.loadbar.style.width = `${Math.round(pct * 100)}%`;
    if (label) this.loadstatus.textContent = label;
  }

  hideLoader() {
    this.loader.classList.add('done');
    setTimeout(() => { this.loader.style.display = 'none'; }, 1200);
  }

  showHud() {
    this.hud.classList.remove('hidden');
  }

  buildLandmarkList() {
    const list = document.getElementById('landmarks');
    list.innerHTML = '';
    for (const l of LANDMARKS) {
      const li = document.createElement('li');
      li.innerHTML = `<span>${l.name}</span><span>${l.sub.split('·')[0].trim()}</span>`;
      li.addEventListener('click', (e) => {
        e.stopPropagation();
        document.body.classList.remove('menu-open');
        this.opts.onLandmark(l);
      });
      list.appendChild(li);
    }
  }

  bind() {
    const slider = document.getElementById('timeSlider');
    slider.addEventListener('input', () => {
      const v = parseFloat(slider.value);
      this.clockLabel.textContent = this.formatClock(v);
      this.opts.onTime(v);
    });
    this.clockLabel.textContent = this.formatClock(parseFloat(slider.value));

    document.querySelectorAll('#topbar .modes button').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.opts.onMode(btn.dataset.mode);
      });
    });

    document.getElementById('enterBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      this.opts.onEnter();
    });
    this.enterPrompt.addEventListener('click', (e) => {
      if (e.target !== this.enterPrompt) return;
      this.opts.onEnter();
    });

    document.getElementById('crowdToggle').addEventListener('change', (e) => {
      this.opts.onCrowd(e.target.checked);
    });

    this.quality.addEventListener('change', () => this.opts.onQuality(this.quality.value));

    document.querySelectorAll('[data-export]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (btn.disabled || !this.opts.onExport) return;
        btn.disabled = true;
        const label = btn.textContent;
        btn.textContent = 'EXPORTING…';
        try {
          await this.opts.onExport(btn.dataset.export);
        } catch (err) {
          console.error('GLB export failed', err);
          this.setExportStatus('Export failed — see console');
        } finally {
          btn.disabled = false;
          btn.textContent = label;
        }
      });
    });

    const menuBtn = document.getElementById('menuBtn');
    if (menuBtn) {
      menuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        document.body.classList.toggle('menu-open');
      });
    }
    this.minimap.addEventListener('click', () => this.opts.onMinimapClick && this.opts.onMinimapClick());
  }

  setExportStatus(text) {
    const el = document.getElementById('exportStatus');
    if (!el) return;
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(this._exportTimer);
    this._exportTimer = setTimeout(() => el.classList.remove('show'), 7000);
  }

  formatClock(h) {
    const hh = Math.floor(h);
    const mm = Math.floor((h - hh) * 60);
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }

  setMode(mode) {
    document.querySelectorAll('#topbar .modes button').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === mode);
    });
  }

  setLocked(locked) {
    this.enterPrompt.classList.toggle('hidden', locked);
  }

  setCinemaCaption(stop) {
    if (!stop) {
      this.caption.classList.add('hidden');
      return;
    }
    this.caption.innerHTML = `<div class="t">${stop.name}</div><div class="d">${stop.sub || ''}</div>`;
    this.caption.classList.remove('hidden');
  }

  toggleUI() {
    this.uiVisible = !this.uiVisible;
    this.hud.classList.toggle('hidden', !this.uiVisible);
    if (this.opts.onUIToggle) this.opts.onUIToggle(this.uiVisible);
  }

  updateFPS(dt) {
    this._frames++;
    this._fpsTime += dt;
    if (this._fpsTime > 0.5) {
      const fps = Math.round(this._frames / this._fpsTime);
      this.fpsEl.textContent = `${fps} FPS · ${this.opts.getQualityLabel ? this.opts.getQualityLabel() : ''}`;
      this._frames = 0;
      this._fpsTime = 0;
    }
  }

  updateCompass(yaw) {
    let deg = ((-yaw * 180) / Math.PI) % 360;
    if (deg < 0) deg += 360;
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    this.dirn.textContent = dirs[Math.round(deg / 45) % 8];
    this.bear.textContent = `${String(Math.round(deg)).padStart(3, '0')}°`;
  }

  setPOI(name) {
    if (this._poi !== name) {
      this._poi = name;
      this.poiLabel.textContent = name;
    }
  }

  drawMinimap(px, pz, yaw, mode) {
    const ctx = this.mctx;
    const S = this.minimap.width;
    const c = S / 2;
    const scale = mode === 'cinema' ? 0.34 : 0.52;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, S, S);
    ctx.save();
    ctx.beginPath();
    ctx.arc(c, c, c - 2, 0, Math.PI * 2);
    ctx.clip();

    // sea
    ctx.fillStyle = '#1b343a';
    ctx.fillRect(0, 0, S, S);

    // heading-up transform
    const co = Math.cos(yaw), si = Math.sin(yaw);
    ctx.setTransform(
      co * scale, si * scale,
      -si * scale, co * scale,
      c - (px * co - pz * si) * scale,
      c - (px * si + pz * co) * scale
    );

    // island landmass
    ctx.fillStyle = '#4c4c3a';
    ctx.beginPath();
    ctx.ellipse(-20, -10, 560, 470, 0, 0, Math.PI * 2);
    ctx.fill();

    // fort interior
    ctx.fillStyle = '#625d45';
    ctx.beginPath();
    FORT_POLYGON.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z)));
    ctx.closePath();
    ctx.fill();

    // roads
    ctx.strokeStyle = 'rgba(190,172,140,0.75)';
    ctx.lineWidth = 4 / scale * 0.5;
    for (const pts of Object.values(ROADS)) {
      ctx.beginPath();
      pts.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z)));
      ctx.stroke();
    }

    // building footprints
    ctx.fillStyle = 'rgba(38,32,26,0.55)';
    for (const b of this.colliders) {
      if (!b.top) continue;
      ctx.fillRect(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0);
    }

    // ramparts
    ctx.strokeStyle = '#d5c39c';
    ctx.lineWidth = 7 / scale * 0.5;
    ctx.beginPath();
    FORT_POLYGON.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z)));
    ctx.closePath();
    ctx.stroke();

    // landmarks
    for (const l of LANDMARKS) {
      ctx.fillStyle = l === this._active ? '#ffd58a' : 'rgba(217,178,106,0.85)';
      ctx.beginPath();
      ctx.arc(l.view.x, l.view.z, 3.4 / scale * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // view cone
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const grd = ctx.createRadialGradient(c, c, 2, c, c, 46);
    grd.addColorStop(0, 'rgba(255,235,190,0.22)');
    grd.addColorStop(1, 'rgba(255,235,190,0)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.arc(c, c, 46, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5);
    ctx.closePath();
    ctx.fill();

    // player
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.moveTo(c, c - 6);
    ctx.lineTo(c + 4.5, c + 5);
    ctx.lineTo(c, c + 2.5);
    ctx.lineTo(c - 4.5, c + 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // ring
    ctx.strokeStyle = 'rgba(232,223,207,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(c, c, c - 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  setActiveLandmark(l) {
    this._active = l;
  }
}
