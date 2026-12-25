/* ------------------------------------------------------------------ *
 *  Touch controls and landscape handling.
 *  Left thumb steers, right thumb looks, with run / jump / fly buttons.
 * ------------------------------------------------------------------ */

export function detectMobile() {
  const coarse = typeof window !== 'undefined' &&
    (window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window);
  const small = Math.min(window.innerWidth, window.innerHeight) < 900;
  return { coarse, mobile: coarse && small };
}

export function initTouch(controller) {
  const root = document.getElementById('touch');
  const stick = document.getElementById('stick');
  const knob = document.getElementById('stickKnob');
  const look = document.getElementById('lookZone');
  const runBtn = document.getElementById('runBtn');
  const jumpBtn = document.getElementById('jumpBtn');
  const camBtn = document.getElementById('camBtn');
  if (!root || !stick || !look) return;

  root.classList.remove('hidden');
  document.body.classList.add('touch');
  const enterBtn = document.getElementById('enterBtn');
  if (enterBtn) enterBtn.textContent = 'TAP TO EXPLORE';

  const R = 46;
  let stickId = null;
  let cx = 0, cy = 0;

  const moveKnob = (dx, dy) => {
    const l = Math.hypot(dx, dy);
    const k = l > R ? R / l : 1;
    knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    controller.setTouchMove((dx * k) / R, (dy * k) / R);
  };

  stick.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    stickId = e.pointerId;
    stick.setPointerCapture(e.pointerId);
    const r = stick.getBoundingClientRect();
    cx = r.left + r.width / 2;
    cy = r.top + r.height / 2;
    moveKnob(e.clientX - cx, e.clientY - cy);
  });
  stick.addEventListener('pointermove', (e) => {
    if (e.pointerId !== stickId) return;
    moveKnob(e.clientX - cx, e.clientY - cy);
  });
  const releaseStick = (e) => {
    if (e.pointerId !== stickId) return;
    stickId = null;
    knob.style.transform = 'translate(0, 0)';
    controller.setTouchMove(0, 0);
  };
  stick.addEventListener('pointerup', releaseStick);
  stick.addEventListener('pointercancel', releaseStick);
  stick.addEventListener('lostpointercapture', releaseStick);

  let lookId = null;
  let lx = 0, ly = 0;
  look.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    lookId = e.pointerId;
    lx = e.clientX;
    ly = e.clientY;
    look.setPointerCapture(e.pointerId);
  });
  look.addEventListener('pointermove', (e) => {
    if (e.pointerId !== lookId) return;
    controller.addLook(e.clientX - lx, e.clientY - ly, 0.0034);
    lx = e.clientX;
    ly = e.clientY;
  });
  const releaseLook = (e) => {
    if (e.pointerId !== lookId) return;
    lookId = null;
  };
  look.addEventListener('pointerup', releaseLook);
  look.addEventListener('pointercancel', releaseLook);

  const holdRun = (on) => {
    controller.setTouchRun(on);
    runBtn.classList.toggle('active', on);
  };
  runBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); holdRun(true); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) {
    runBtn.addEventListener(ev, () => holdRun(false));
  }
  jumpBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    controller.jump();
    jumpBtn.classList.add('active');
    setTimeout(() => jumpBtn.classList.remove('active'), 180);
  });
  camBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const next = controller.mode === 'fly' ? 'walk' : 'fly';
    controller.setMode(next);
    camBtn.textContent = next === 'fly' ? 'WALK' : 'FLY';
  });

  window.addEventListener('resize', () => {
    if (stickId === null) return;
    const r = stick.getBoundingClientRect();
    cx = r.left + r.width / 2;
    cy = r.top + r.height / 2;
  });

  return {
    setMode(mode) { camBtn.textContent = mode === 'fly' ? 'WALK' : 'FLY'; },
  };
}

let orientationCheck = null;

export function initOrientation() {
  const overlay = document.getElementById('rotateOverlay');
  if (!overlay) return;
  const check = () => {
    const portrait = window.innerHeight > window.innerWidth * 1.02;
    const touch = document.body.classList.contains('touch');
    overlay.classList.toggle('show', touch && portrait);
  };
  orientationCheck = check;
  window.addEventListener('resize', check);
  window.addEventListener('orientationchange', () => setTimeout(check, 250));
  document.addEventListener('fullscreenchange', () => setTimeout(check, 150));
  screen.orientation?.addEventListener?.('change', () => setTimeout(check, 150));
  overlay.addEventListener('pointerdown', check);
  // guard against a stale prompt left behind by a transient resize
  setInterval(check, 1200);
  setTimeout(check, 0);
  return check;
}

/** Best-effort fullscreen + landscape lock; must run inside a user gesture. */
export async function requestLandscape() {
  try {
    if (document.fullscreenEnabled && !document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
    }
  } catch { /* ignored — some browsers refuse */ }
  try {
    await screen.orientation?.lock?.('landscape');
  } catch { /* ignored — desktop and iOS Safari do not support it */ }
  // the viewport settles asynchronously around fullscreen changes
  for (const ms of [120, 350, 800, 1500, 2400]) {
    setTimeout(() => orientationCheck && orientationCheck(), ms);
  }
}
