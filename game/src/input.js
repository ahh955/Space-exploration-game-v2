// input.js — keyboard, mouse and touch controls for Nusantara Reach III.

function bindKeyboardControls(state, actions) {
  const keys = {};
  window.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    keys[e.code] = true;
    if (e.code === 'KeyE') actions.scanPlanet();
    if (e.code === 'KeyF') actions.mineAsteroid();
    if (e.code === 'KeyJ') actions.jumpThroughGate();
    if (e.code === 'KeyB') actions.openStationShop();
    if (e.code === 'KeyM') actions.toggleStarMap();
    if (e.code === 'KeyP' || e.code === 'Escape') actions.togglePause();
    if (e.code === 'Space') { e.preventDefault(); actions.boostShip(); }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.code) >= 0) e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { keys[e.code] = false; });
  state.keys = keys;
}

function bindTouchControls(state, actions) {
  const btn = function (id, down, up) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', function (e) { e.preventDefault(); down(); });
    if (up) {
      el.addEventListener('pointerup', up);
      el.addEventListener('pointerleave', up);
    }
  };
  btn('btn-thrust', function () { state.keys['KeyW'] = true; }, function () { state.keys['KeyW'] = false; });
  btn('btn-left', function () { state.keys['KeyA'] = true; }, function () { state.keys['KeyA'] = false; });
  btn('btn-right', function () { state.keys['KeyD'] = true; }, function () { state.keys['KeyD'] = false; });
  btn('btn-scan', function () { actions.scanPlanet(); });
  btn('btn-mine', function () { actions.mineAsteroid(); });
  btn('btn-jump', function () { actions.jumpThroughGate(); });
  btn('btn-shop', function () { actions.openStationShop(); });
  btn('btn-map', function () { actions.toggleStarMap(); });
  btn('btn-boost', function () { actions.boostShip(); });
  btn('btn-pause', function () { actions.togglePause(); });
  btn('btn-mute', function () { actions.toggleMute(); });
}

function bindMouseSteering(state, actions) {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) return;
  // Click the sky ahead of the ship to boost toward it: the heading snaps
  // to the click direction, so mouse-only players can steer too.
  canvas.addEventListener('click', function (e) {
    if (!state.started || state.over || state.paused) return;
    const dx = e.clientX - window.innerWidth / 2;
    const dy = e.clientY - window.innerHeight / 2;
    if (Math.abs(dx) < 40 && Math.abs(dy) < 40) return;
    // Screen-up is the ship's heading; screen-right is heading + 90 deg.
    state.ship.heading = clampAngle(state.ship.heading + Math.atan2(dx, -dy));
    actions.boostShip();
  });
}

function readSteering(state) {
  const k = state.keys || {};
  let steer = 0;
  if (k['KeyA'] || k['ArrowLeft']) steer -= 1;
  if (k['KeyD'] || k['ArrowRight']) steer += 1;
  const thrust = (k['KeyW'] || k['ArrowUp']) ? 1 : 0;
  const brake = (k['KeyS'] || k['ArrowDown']) ? 1 : 0;
  return { steer: steer, thrust: thrust, brake: brake };
}
