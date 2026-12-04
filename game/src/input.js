// Nusantara Reach II — input.js
// Keyboard + mouse + touch controls. Produces one plain input object per
// frame: {thrust, back, left, right, up, down, strafeL, strafeR, boost,
// rollL, rollR, assist, sensitivity, invertY, scan, mine, interact,
// pause, any}. Touch shows an on-screen joystick (left) and buttons
// (right); the DOM for those lives in index.html, this file only wires it.

export function makeInput() {
  const keys = new Set();
  const state = {
    thrust: false, back: false, left: false, right: false,
    up: false, down: false, strafeL: false, strafeR: false,
    boost: false, scan: false, mine: false, interact: false,
    pause: false, assist: true, sensitivity: 1, invertY: false,
    joyX: 0, joyY: 0, joyActive: false,
    touchBoost: false, touchScan: false, touchMine: false,
  };
  let pausePressed = false;
  let interactPressed = false;

  const KEYMAP = {
    KeyW: 'thrust', ArrowUp: 'thrust',
    KeyS: 'back', ArrowDown: 'back',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    KeyQ: 'strafeL', KeyE: 'strafeR',
    KeyR: 'up', KeyF: 'down',
    ShiftLeft: 'boost', ShiftRight: 'boost',
    KeyX: 'scan', KeyC: 'mine', KeyZ: 'scan',
    Space: 'scan',
  };

  function onKeyDown(e) {
    if (e.repeat) return;
    const name = KEYMAP[e.code];
    if (name) {
      keys.add(e.code);
      state[name] = true;
      if (e.code === 'Space' || e.code === 'KeyX') e.preventDefault();
    }
    if (e.code === 'Escape' || e.code === 'KeyP') pausePressed = true;
    if (e.code === 'Enter') interactPressed = true;
  }
  function onKeyUp(e) {
    keys.delete(e.code);
    const name = KEYMAP[e.code];
    if (name) {
      // Key may still be held via another code mapping to same action.
      state[name] = [...keys].some((c) => KEYMAP[c] === name);
    }
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => {
    keys.clear();
    for (const k of ['thrust', 'back', 'left', 'right', 'up', 'down', 'strafeL', 'strafeR', 'boost', 'scan', 'mine']) state[k] = false;
  });

  // Mouse: click a HUD target marker to set it as target (handled by
  // game.js via clickTarget callback); hold left button = thrust.
  let mouseDown = false;
  let clickTarget = null;
  window.addEventListener('mousedown', (e) => {
    if (e.target && e.target.closest && e.target.closest('button, .menu, .panel, input, select')) return;
    mouseDown = true;
  });
  window.addEventListener('mouseup', () => { mouseDown = false; });
  window.addEventListener('mousemove', (e) => { state.mouseX = e.clientX; state.mouseY = e.clientY; });

  // Touch joystick + buttons (DOM ids from index.html).
  function bindTouch() {
    const joy = document.getElementById('joy');
    const knob = document.getElementById('joy-knob');
    if (!joy || !knob) return;
    let joyId = null;
    const setKnob = (dx, dy) => {
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
    };
    joy.addEventListener('touchstart', (e) => {
      const t = e.changedTouches[0];
      joyId = t.identifier;
      state.joyActive = true;
      e.preventDefault();
    }, { passive: false });
    joy.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier !== joyId) continue;
        const r = joy.getBoundingClientRect();
        let dx = t.clientX - (r.left + r.width / 2);
        let dy = t.clientY - (r.top + r.height / 2);
        const max = r.width / 2 - 10;
        const len = Math.hypot(dx, dy);
        if (len > max) { dx = dx / len * max; dy = dy / len * max; }
        setKnob(dx, dy);
        state.joyX = dx / max;
        state.joyY = dy / max;
      }
      e.preventDefault();
    }, { passive: false });
    const endJoy = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier !== joyId) continue;
        joyId = null; state.joyActive = false;
        state.joyX = 0; state.joyY = 0; setKnob(0, 0);
      }
    };
    joy.addEventListener('touchend', endJoy);
    joy.addEventListener('touchcancel', endJoy);
    const bindBtn = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('touchstart', (e) => { state[key] = true; e.preventDefault(); }, { passive: false });
      el.addEventListener('touchend', () => { state[key] = false; });
      el.addEventListener('touchcancel', () => { state[key] = false; });
    };
    bindBtn('btn-thrust', 'touchThrust');
    bindBtn('btn-boost', 'touchBoost');
    bindBtn('btn-scan', 'touchScan');
    bindBtn('btn-mine', 'touchMine');
    const pauseBtn = document.getElementById('btn-pause');
    if (pauseBtn) pauseBtn.addEventListener('click', () => { pausePressed = true; });
  }

  return {
    state,
    bindTouch,
    // Called once per frame by game.js; merges keyboard + touch into the
    // flight input and consumes edge-triggered presses.
    poll() {
      const s = state;
      const out = {
        thrust: s.thrust || s.touchThrust || (s.joyActive && s.joyY < -0.35),
        back: s.back || (s.joyActive && s.joyY > 0.6),
        left: s.left || (s.joyActive && s.joyX < -0.35),
        right: s.right || (s.joyActive && s.joyX > 0.35),
        up: s.up, down: s.down,
        strafeL: s.strafeL, strafeR: s.strafeR,
        boost: s.boost || s.touchBoost,
        scan: s.scan || s.touchScan,
        mine: s.mine || s.touchMine,
        interact: interactPressed,
        pause: pausePressed,
        assist: s.assist, sensitivity: s.sensitivity, invertY: s.invertY,
        mouseDown,
      };
      pausePressed = false;
      interactPressed = false;
      return out;
    },
    setClickTarget(fn) { clickTarget = fn; },
    clickAt(x, y) { if (clickTarget) clickTarget(x, y); },
  };
}
