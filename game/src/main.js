// main.js — boot for Nusantara Reach III: renderer, scene, loop,
// menu wiring, screenshot staging (?shot=cover|scan|map|mine) and the
// window.NR3 test hook used by the headless play-test.

function bootGame() {
  const canvas = document.getElementById('game-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050914);
  scene.fog = new THREE.FogExp2(0x050914, 0.0009);
  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 3000);
  camera.position.set(0, 13.5, 335);
  const ambient = new THREE.AmbientLight(0x8899bb, 0.75);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xfff2cc, 1.5);
  sun.position.set(120, 180, -220);
  scene.add(sun);
  const fill = new THREE.PointLight(0x66aaff, 0.7, 600);
  fill.position.set(-80, 60, 120);
  scene.add(fill);

  const render = {
    renderer: renderer, scene: scene, camera: camera,
    systemGroup: null, shipMesh: null, planetMeshes: [], rockMeshes: [], moonMeshes: [],
    station: null, gate: null,
    radarCtx: document.getElementById('radar') ? document.getElementById('radar').getContext('2d') : null
  };
  buildStarfield(scene, 20261204);
  buildNebula(scene, 20261204);

  const state = newGameState();
  state.world = { system: null };
  state.render = render;
  state.audio = { ctx: null, muted: false, hum: null };
  state.fx = buildEffectPool(scene);
  state.steerInput = 0;
  state.thrusting = false;
  G = state;
  window.NR3 = state;
  window.NR3API = {
    state: state,
    scanPlanet: function () { return scanPlanet(state); },
    mineAsteroid: function () { return mineAsteroid(state); },
    jumpThroughGate: function () { return jumpThroughGate(state); },
    buyUpgrade: function (id) { return buyUpgrade(state, id); },
    sellCargo: function () { return sellCargo(state); },
    refuelShip: function () { return refuelShip(state); },
    startNewGame: function (d, s) { const ns = startNewGame(state, d, s); window.NR3 = ns; window.NR3API.state = ns; return ns; },
    continueSavedGame: function () { return continueSavedGame(state); },
    showWinScreen: function () { showWinScreen(state); },
    showGameOver: function (r) { showGameOver(state, r || 'Test game over.'); },
    openStarMap: function () { openStarMap(state); },
    openStationShop: function () { state.shopForce = true; openStationShop(state); },
    closeStationShop: function () { closeStationShop(state); },
    applyShotMode: function (m) { return applyShotMode(state, m); },
    saveGame: function () { return saveGame(state); },
    loadGame: function () { return loadGame(state); }
  };

  state.render.shipMesh = buildShipMesh(state);
  scene.add(state.render.shipMesh);
  buildSystemScene(render, state);

  bindKeyboardControls(state, {
    scanPlanet: function () { scanPlanet(state); },
    mineAsteroid: function () { mineAsteroid(state); },
    jumpThroughGate: function () { jumpThroughGate(state); },
    openStationShop: function () { openStationShop(state); },
    toggleStarMap: function () { toggleStarMap(state); },
    togglePause: function () { togglePause(state); },
    boostShip: function () { boostShip(state); },
    toggleMute: function () { toggleMute(state); }
  });
  bindTouchControls(state, {
    scanPlanet: function () { scanPlanet(state); },
    mineAsteroid: function () { mineAsteroid(state); },
    jumpThroughGate: function () { jumpThroughGate(state); },
    openStationShop: function () { openStationShop(state); },
    toggleStarMap: function () { toggleStarMap(state); },
    togglePause: function () { togglePause(state); },
    boostShip: function () { boostShip(state); },
    toggleMute: function () { toggleMute(state); }
  });

  bindMouseSteering(state, {
    boostShip: function () { boostShip(state); }
  });

  document.addEventListener('pointerdown', function () { initAudioContext(state.audio); }, { once: true });
  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  wireMenuButtons(state);
  buildShipPicker(state);
  buildDifficultyPicker(state);

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const autostart = params.get('autostart');
  if (shot) {
    startNewGame(state, 'normal', 'kri-nusantara');
    applyShotMode(state, shot);
    state.started = true;
  } else if (autostart === '1') {
    startNewGame(state, 'normal', 'kri-nusantara');
  } else {
    showMenuScreen(state);
    state.started = false;
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    try { gameLoop(state, render, dt); } catch (err) { console.error(err); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  document.body.classList.add('booted');
}

function togglePause(state) {
  if (!state.started || state.over) return;
  state.paused = !state.paused;
  showToast(state, state.paused ? 'PAUSED — press P to resume.' : 'Resumed.');
  const el = document.getElementById('btn-pause');
  if (el) el.textContent = state.paused ? '▶ RESUME' : 'II PAUSE';
}

function toggleMute(state) {
  state.muted = !state.muted;
  state.audio.muted = state.muted;
  if (state.muted) stopEngineHum(state.audio);
  const el = document.getElementById('btn-mute');
  if (el) el.textContent = state.muted ? '🔇 MUTED' : '🔊 SOUND';
}

function wireMenuButtons(state) {
  const startBtn = document.getElementById('btn-start');
  if (startBtn) startBtn.addEventListener('click', function () {
    initAudioContext(state.audio);
    const ns = startNewGame(state, state.menuDifficulty || 'normal', state.menuShip || 'kri-nusantara');
    window.NR3 = ns; window.NR3API.state = ns;
    G = ns;
  });
  const contBtn = document.getElementById('btn-continue');
  if (contBtn) {
    const hasSave = !!loadGame(state);
    contBtn.style.display = hasSave ? 'block' : 'none';
    contBtn.addEventListener('click', function () {
      initAudioContext(state.audio);
      const ns = continueSavedGame(state);
      if (ns) { window.NR3 = ns; window.NR3API.state = ns; G = ns; }
    });
  }
  const howBtn = document.getElementById('btn-how');
  if (howBtn) howBtn.addEventListener('click', function () {
    const h = document.getElementById('how-panel');
    if (h) h.style.display = h.style.display === 'block' ? 'none' : 'block';
  });
  const againBtn = document.getElementById('btn-again');
  if (againBtn) againBtn.addEventListener('click', function () {
    const ns = startNewGame(state, state.difficulty, state.shipId);
    window.NR3 = ns; window.NR3API.state = ns; G = ns;
  });
  const menuBtn = document.getElementById('btn-to-menu');
  if (menuBtn) menuBtn.addEventListener('click', function () {
    const end = document.getElementById('end-screen');
    if (end) end.style.display = 'none';
    state.started = false;
    showMenuScreen(state);
  });
  const closeMap = document.getElementById('btn-close-map');
  if (closeMap) closeMap.addEventListener('click', function () { closeStarMap(state); });
}

function buildShipPicker(state) {
  const wrap = document.getElementById('ship-picker');
  if (!wrap) return;
  const roster = buildShipRoster();
  state.menuShip = 'kri-nusantara';
  wrap.innerHTML = '';
  for (let i = 0; i < roster.length; i++) {
    const s = roster[i];
    const b = document.createElement('button');
    b.className = 'pick-btn' + (i === 0 ? ' pick-sel' : '');
    b.textContent = s.name + ' — ' + s.desc;
    b.setAttribute('data-ship', s.id);
    b.addEventListener('click', function () {
      state.menuShip = this.getAttribute('data-ship');
      const all = wrap.querySelectorAll('.pick-btn');
      for (let j = 0; j < all.length; j++) all[j].classList.remove('pick-sel');
      this.classList.add('pick-sel');
    });
    wrap.appendChild(b);
  }
}

function buildDifficultyPicker(state) {
  const wrap = document.getElementById('diff-picker');
  if (!wrap) return;
  const diffs = buildDifficultyTable();
  state.menuDifficulty = 'normal';
  wrap.innerHTML = '';
  const order = ['easy', 'normal', 'hard', 'explorer'];
  for (let i = 0; i < order.length; i++) {
    const key = order[i];
    const b = document.createElement('button');
    b.className = 'pick-btn' + (key === 'normal' ? ' pick-sel' : '');
    b.textContent = diffs[key].label + (key === 'explorer' ? ' (NO LOSE)' : '');
    b.setAttribute('data-diff', key);
    b.addEventListener('click', function () {
      state.menuDifficulty = this.getAttribute('data-diff');
      const all = wrap.querySelectorAll('.pick-btn');
      for (let j = 0; j < all.length; j++) all[j].classList.remove('pick-sel');
      this.classList.add('pick-sel');
    });
    wrap.appendChild(b);
  }
}

// Staged screenshot states: real renders of the live game, positioned so
// each shot shows ship + planet/site + resource figures + discovery log.
function applyShotMode(state, mode) {
  state.shotMode = mode;
  const sys = state.world.system;
  const seram = sys.planets[0];
  const lombok = sys.planets[1];
  if (mode === 'cover') {
    state.credits = 1240; state.fuel = 86; state.hull = 104; state.cargo = 12;
    state.relics = 1; state.relicsFound = ['Seram'];
    // Park the ship between Seram and the station so the ringed planet,
    // its moon, the station and the star all share one frame.
    state.ship.x = 30; state.ship.z = 130;
    state.ship.heading = angleTo(state.ship.x, state.ship.z, seram.x, seram.z);
    state.ship.vx = Math.cos(state.ship.heading) * 12;
    state.ship.vz = Math.sin(state.ship.heading) * 12;
    state.log = [];
    logDiscovery(state, 'RELIC FOUND on Seram: +290 credits! (1/5)');
    logDiscovery(state, 'SCAN Lombok: rich ore veins mapped, +24 credits.');
    logDiscovery(state, 'MINED 6 ore from asteroid (12/40 cargo).');
    logDiscovery(state, 'LAUNCH from Nusantara Station — find all 5 RELICS to win.');
    // Keep stray asteroids out of the cover frame: a rock right beside the
    // camera reads as a grey slab and hides the planet and station.
    hideNearRocks(state, 150);
  } else if (mode === 'scan') {
    state.credits = 640; state.fuel = 72; state.hull = 98; state.cargo = 6;
    state.ship.x = seram.x - 78; state.ship.z = seram.z + 62;
    state.ship.heading = angleTo(state.ship.x, state.ship.z, seram.x, seram.z);
    state.log = [];
    logDiscovery(state, 'SCAN Seram: relic signal STRONG — hold the beam!');
    logDiscovery(state, 'MINED 6 ore from asteroid (6/40 cargo).');
    logDiscovery(state, 'LAUNCH from Nusantara Station — find all 5 RELICS to win.');
    state.scanning = { planet: seram, t: 1.9, total: 3.0 };
    showScanProgress(state, 63, 'SERAM');
    spawnScanBeam(state.fx, state.render.scene, { x: state.ship.x, z: state.ship.z }, { x: seram.x, z: seram.z });
    state.scanning = null;
    state.scanFrozen = { planet: seram, pct: 63 };
  } else if (mode === 'map') {
    state.credits = 1890; state.fuel = 94; state.hull = 110; state.cargo = 22;
    state.relics = 2; state.relicsFound = ['Seram', 'Madura'];
    state.systemIndex = 1;
    buildSystemScene(state.render, state);
    const sys2 = state.world.system;
    state.ship.x = sys2.planets[0].x - 110; state.ship.z = sys2.planets[0].z + 130;
    state.ship.heading = angleTo(state.ship.x, state.ship.z, sys2.planets[0].x, sys2.planets[0].z);
    state.log = [];
    logDiscovery(state, 'RELIC FOUND on Madura: +464 credits! (2/5)');
    logDiscovery(state, 'JUMPED to Madura system — gate cost 22 fuel. Reward here: 160 cr.');
    logDiscovery(state, 'SOLD 18 ore at Nusantara Station: +216 credits.');
    openStarMap(state);
  } else if (mode === 'mine') {
    state.credits = 980; state.fuel = 64; state.hull = 96; state.cargo = 31;
    const rock = sys.asteroids[0];
    // Park 120 u from the rock, sideways off the rock–Seram line: from
    // there the rock and Seram sit ~60 deg apart, so the ringed planet
    // stays visible beside the asteroid being mined.
    const a = angleTo(seram.x, seram.z, rock.x, rock.z); // Seram -> rock
    const d = a + Math.PI; // rock -> Seram
    state.ship.x = rock.x + Math.cos(d + Math.PI / 2) * 120;
    state.ship.z = rock.z + Math.sin(d + Math.PI / 2) * 120;
    const hRock = angleTo(state.ship.x, state.ship.z, rock.x, rock.z);
    let hSeram = angleTo(state.ship.x, state.ship.z, seram.x, seram.z);
    let h1 = hRock;
    if (hSeram - h1 > Math.PI) hSeram -= Math.PI * 2;
    if (h1 - hSeram > Math.PI) h1 -= Math.PI * 2;
    // Aim at Seram: the ringed planet centres the frame and the rock
    // being mined sits off to one side, still in frame.
    state.ship.heading = hSeram;
    state.log = [];
    logDiscovery(state, 'MINED 3 ore from asteroid (31/40 cargo).');
    logDiscovery(state, 'MINED 3 ore from asteroid (28/40 cargo).');
    logDiscovery(state, 'SCAN Banda: rich ore veins mapped, +48 credits.');
    logDiscovery(state, 'RELIC FOUND on Seram: +290 credits! (1/5)');
    state.relics = 1; state.relicsFound = ['Seram'];
    hideNearRocks(state, 90, rock);
    spawnExplosionBurst(state.fx, state.render.scene, rock.x, rock.z, 0xff9f43);
  }
  updateHud(state);
  drawRadar(state.render, state);
  return true;
}

// Hide the meshes of asteroids close to the ship (staging only): a rock
// beside the camera fills the frame. `except` keeps one rock visible.
function hideNearRocks(state, radius, except) {
  const sys = state.world.system;
  const meshes = state.render.rockMeshes || [];
  for (let i = 0; i < sys.asteroids.length && i < meshes.length; i++) {
    const rock = sys.asteroids[i];
    if (except && rock === except) continue;
    if (distance2D(state.ship.x, state.ship.z, rock.x, rock.z) < radius) meshes[i].visible = false;
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootGame);
} else {
  bootGame();
}
