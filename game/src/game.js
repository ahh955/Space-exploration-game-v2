// Nusantara Reach II — game.js
// The game itself: state machine, main loop, saving, scanning, mining,
// jumping, shop, events, win/lose, tutorial, rescue. It owns the rules;
// render.js owns the picture, menus.js owns the screens, hud.js owns
// the numbers on screen.

import { DIFFICULTIES, SHIPS, SHIP_COLORS, UPGRADES, MISSION, FLIGHT } from './config.js';
import { buildSystem, nearestPlanet } from './world.js';
import { makeFlightState, stepFlight, collideWorld } from './physics.js';
import { makeHud } from './hud.js';
import { makeMenus } from './menus.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { buildShip } from './ships.js';
import { GameRenderer } from './render.js';
import { Effects } from './effects.js';
import { clamp, fmtInt, fmtTime, dist3 } from './util.js';

const SAVE_KEY = 'nusantara-reach-2-save-v1';

export function makeGame(canvas) {
  const audio = makeAudio();
  const input = makeInput();
  const hud = makeHud();
  let renderer = null;
  let effects = null;
  let menus = null;

  const S = {
    screen: 'title', // title|difficulty|ships|settings|howto|credits|playing|paused|shop|gameover|win
    prevScreen: 'title',
    settings: null,
    difficulty: DIFFICULTIES.normal,
    ship: SHIPS.balanced,
    colorId: 'std',
    systemIndex: 0,
    sys: null,
    flight: null,
    upgrades: { engine: 0, hull: 0, tank: 0, scanner: 0, cargo: 0 },
    credits: 0,
    cargo: 0,
    relics: 0,
    time: 0,
    distance: 0,
    systemsVisited: 1,
    targetId: null,
    scanTarget: null,
    scanProgress: 0,
    mineTarget: null,
    tutorialStep: 0,
    tutorialDone: false,
    zoom: 1,
    shipGroup: null,
    lastHitAt: 0,
    jumpCooldown: 0,
    saveExists: false,
  };

  function cargoMax() {
    return S.ship.cargo * (1 + 0.4 * (S.upgrades.cargo || 0));
  }
  function fuelMax() {
    return S.difficulty.startFuel * (S.ship.fuel / 100) * (1 + 0.3 * (S.upgrades.tank || 0));
  }
  function hullMax() {
    return S.difficulty.startHull * (S.ship.hull / 100) + 25 * (S.upgrades.hull || 0);
  }
  function scanRange() {
    return FLIGHT.scanRangeBase * S.ship.scan * (1 + 0.2 * (S.upgrades.scanner || 0));
  }

  // ---------- setup ----------
  function init(settings) {
    S.settings = settings;
    renderer = new GameRenderer(canvas, qualityPreset());
    effects = new Effects(renderer.scene);
    menus = makeMenus({
      onNewGame: (diffId, shipId, colorId) => startNew(diffId, shipId, colorId),
      onContinue: () => continueGame(),
      onResume: () => setScreen('playing'),
      onRestart: () => startNew(S.difficulty.id, S.ship.id, S.colorId),
      onQuitToMenu: () => toTitle(),
      onSettingsChanged: (s) => applySettings(s),
      onBuyUpgrade: (id) => buyUpgrade(id),
      onCloseShop: () => setScreen('playing'),
      onTutorialDone: () => { S.tutorialDone = true; menus.showTutorial(false); saveGame(); },
      onRescue: () => rescue(),
      onShipPreview: (shipId) => previewShip(shipId),
      onOpenShop: () => openShop(),
    });
    menus.setSettings(settings);
    menus.setContinueVisible(loadSave(true) !== null);
    input.bindTouch();
    input.state.assist = settings.flightAssist;
    input.state.sensitivity = settings.sensitivity;
    input.state.invertY = settings.invertY;
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && S.screen === 'playing') setScreen('paused');
    });
    window.addEventListener('blur', () => {
      if (S.screen === 'playing') setScreen('paused');
    });
    canvas.addEventListener('click', (e) => {
      if (S.screen !== 'playing') return;
      audio.unlock();
      input.clickAt(e.clientX, e.clientY);
    });
    canvas.addEventListener('touchstart', () => audio.unlock(), { passive: true });
    onResize();
    menus.show('screen-title');
    requestAnimationFrame(loop);
  }

  function qualityPreset() {
    const q = S.settings.quality;
    if (q === 'low') return { pixelRatio: 1, stars: 1200, asteroids: 60, shadows: false, antialias: false };
    if (q === 'high') return { pixelRatio: 2, stars: 3500, asteroids: 180, shadows: true, antialias: true };
    return { pixelRatio: 1.5, stars: 2200, asteroids: 110, shadows: false, antialias: true };
  }

  function applySettings(s) {
    S.settings = s;
    if (renderer) renderer.setQuality(qualityPreset());
    audio.setVolumes(s.soundVolume, s.musicVolume);
    input.state.assist = s.flightAssist;
    input.state.sensitivity = s.sensitivity;
    input.state.invertY = s.invertY;
    try { localStorage.setItem(SAVE_KEY + '-settings', JSON.stringify(s)); } catch { /* no storage: keep playing */ }
  }

  function onResize() {
    const w = window.innerWidth, h = window.innerHeight;
    if (renderer) renderer.resize(w, h);
  }

  // ---------- screens ----------
  function setScreen(name) {
    S.prevScreen = S.screen;
    S.screen = name;
    if (name === 'playing') {
      menus.show('hud');
      if (!S.tutorialDone && S.settings.hints) menus.showTutorial(true);
    } else if (name === 'paused') {
      menus.show('screen-pause');
    } else if (name === 'shop') {
      menus.show('screen-shop');
      menus.renderShop(S.credits, S.upgrades);
    } else {
      menus.show(`screen-${name}`);
    }
  }

  function toTitle() {
    saveGame();
    if (renderer) renderer.menuBackground(0);
    setScreen('title');
    menus.setContinueVisible(loadSave(true) !== null);
  }

  // ---------- ship preview (title screen 3D background) ----------
  function previewShip(shipId) {
    if (!renderer) return;
    const ship = SHIPS[shipId];
    const tint = (SHIP_COLORS.find((c) => c.id === S.colorId) || SHIP_COLORS[0]).tint;
    const group = buildShip(shipId, ship.color, tint);
    group.scale.setScalar(2.2);
    renderer.setShipModel(group);
    S.shipGroup = group;
  }

  // ---------- new game / continue / save ----------
  function startNew(diffId, shipId, colorId) {
    S.difficulty = DIFFICULTIES[diffId];
    S.ship = SHIPS[shipId];
    S.colorId = colorId;
    S.systemIndex = 0;
    S.upgrades = { engine: 0, hull: 0, tank: 0, scanner: 0, cargo: 0 };
    S.credits = 50;
    S.cargo = 0;
    S.relics = 0;
    S.time = 0;
    S.distance = 0;
    S.systemsVisited = 1;
    S.tutorialStep = 0;
    S.tutorialDone = false;
    S.targetId = null;
    // Fresh ship: fuel and hull reset (a retry after game over must not
    // start dead).
    S.flight = makeFlightState(S.ship, S.difficulty);
    loadSystem(0);
    setScreen('playing');
    hud.log(`Misi: pindai Relik di ${MISSION.systemsToWin} sistem, lalu kembali. Selamat terbang, Kapten!`, 'good');
    hud.log('Tutorial: W/↑ dorong · A/D belok · X tahan untuk memindai · C tambang asteroid.', 'info');
    audio.unlock();
  }

  function continueGame() {
    const save = loadSave();
    if (!save) return;
    S.difficulty = DIFFICULTIES[save.difficulty];
    S.ship = SHIPS[save.ship];
    S.colorId = save.colorId;
    S.systemIndex = save.systemIndex;
    S.upgrades = save.upgrades;
    S.credits = save.credits;
    S.cargo = save.cargo;
    S.relics = save.relics;
    S.time = save.time;
    S.distance = save.distance;
    S.systemsVisited = save.systemsVisited;
    S.tutorialDone = true;
    loadSystem(S.systemIndex);
    S.flight.fuel = save.fuel;
    S.flight.hull = save.hull;
    setScreen('playing');
    hud.log('Simpanan dimuat. Lanjutkan misi!', 'good');
  }

  function saveGame() {
    if (!S.flight || S.screen === 'title') return;
    const data = {
      difficulty: S.difficulty.id, ship: S.ship.id, colorId: S.colorId,
      systemIndex: S.systemIndex, upgrades: S.upgrades, credits: S.credits,
      cargo: S.cargo, relics: S.relics, time: S.time, distance: S.distance,
      systemsVisited: S.systemsVisited,
      fuel: S.flight.fuel, hull: S.flight.hull,
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch { /* ignore */ }
  }

  function loadSave(peekOnly) {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !DIFFICULTIES[data.difficulty] || !SHIPS[data.ship]) return null;
      return peekOnly ? data : data;
    } catch { return null; }
  }

  // ---------- systems ----------
  function loadSystem(index) {
    S.sys = buildSystem(index, S.difficulty);
    S.systemIndex = index;
    if (!S.flight) {
      S.flight = makeFlightState(S.ship, S.difficulty);
    } else {
      // Keep fuel/hull across jumps; respawn near the gate entry point.
      S.flight.pos = { x: 0, y: 4, z: 60 };
      S.flight.vel = { x: 0, y: 0, z: 0 };
      S.flight.angle = Math.PI;
    }
    renderer.buildSystem(S.sys);
    const tint = (SHIP_COLORS.find((c) => c.id === S.colorId) || SHIP_COLORS[0]).tint;
    const group = buildShip(S.ship.id, S.ship.color, tint);
    group.scale.setScalar(1.5);
    renderer.setShipModel(group);
    S.shipGroup = group;
    effects.clear();
    S.targetId = S.sys.relic.planetId;
    S.scanTarget = null;
    S.scanProgress = 0;
    S.mineTarget = null;
    hud.log(`Memasuki ${S.sys.name} — sistem ${index + 1}.`, 'info');
  }

  function jumpNext() {
    if (S.systemIndex + 1 >= MISSION.systemsToWin && S.relics >= MISSION.systemsToWin) {
      winGame();
      return;
    }
    if (S.flight.fuel < FLIGHT.jumpFuelCost) {
      hud.log('Bahan bakar tidak cukup untuk lompat! Isi di stasiun atau minta penyelamatan.', 'bad');
      audio.error();
      return;
    }
    S.flight.fuel -= FLIGHT.jumpFuelCost;
    audio.jump();
    effects.explosion(S.flight.pos, 0xc07cff, 2);
    S.systemsVisited++;
    loadSystem(S.systemIndex + 1);
    hud.log(`Lompat ke ${S.sys.name}!`, 'good');
    saveGame();
  }

  // ---------- shop ----------
  function openShop() {
    if (S.screen !== 'playing' && S.screen !== 'paused') return;
    setScreen('shop');
  }

  function buyUpgrade(id) {
    const u = UPGRADES[id];
    const lvl = S.upgrades[id] || 0;
    if (lvl >= u.max) return;
    const cost = Math.round(u.base * Math.pow(u.mult, lvl));
    if (S.credits < cost) { audio.error(); return; }
    S.credits -= cost;
    S.upgrades[id] = lvl + 1;
    if (id === 'tank') S.flight.fuelMax = fuelMax();
    if (id === 'hull') { S.flight.hullMax = hullMax(); S.flight.hull = Math.min(S.flight.hullMax, S.flight.hull + 25); }
    audio.buy();
    hud.log(`${u.name} naik ke tingkat ${lvl + 1}!`, 'good');
    menus.renderShop(S.credits, S.upgrades);
    saveGame();
  }

  // ---------- rescue (fuel empty must never soft-lock) ----------
  function rescue() {
    const cost = S.credits >= 100 ? 100 : 0;
    S.credits -= cost;
    S.flight.fuel = FLIGHT.rescueFuel;
    if (cost === 0) S.flight.hull = Math.max(10, S.flight.hull - 20);
    hud.log(cost > 0 ? 'Tim penyelamat datang! Bahan bakar +40 (100 kredit).' : 'Tim penyelamat datang gratis, tapi badan kapal rusak (-20).', 'good');
    menus.hideRescue();
    audio.discover();
  }

  // ---------- win / lose ----------
  function summaryHtml() {
    return `<div>Jarak tempuh: <b>${fmtInt(S.distance)} u</b></div>` +
      `<div>Sistem dikunjungi: <b>${S.systemsVisited}</b></div>` +
      `<div>Relik ditemukan: <b>${S.relics}/${MISSION.systemsToWin}</b></div>` +
      `<div>Kredit: <b>${fmtInt(S.credits)}</b> · Muatan: <b>${Math.floor(S.cargo)}</b></div>` +
      `<div>Waktu: <b>${fmtTime(S.time)}</b> · Kapal: <b>${S.ship.name}</b> · ${S.difficulty.label}</div>`;
  }
  function winGame() {
    saveGame();
    try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
    audio.discover();
    menus.showWin(summaryHtml());
    S.screen = 'win';
  }
  function loseGame(reason) {
    audio.explosion();
    effects.explosion(S.flight.pos, 0xff6030, 2.5);
    saveGame();
    menus.showGameOver(`<div>${reason}</div>` + summaryHtml());
    S.screen = 'gameover';
  }

  // ---------- per-frame ----------
  let lastT = 0;
  function loop(t) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (t - lastT) / 1000 || 0.016));
    lastT = t;
    if (S.screen === 'title' || S.screen === 'difficulty' || S.screen === 'ships' || S.screen === 'settings' || S.screen === 'howto' || S.screen === 'credits') {
      renderer.menuBackground(dt);
      return;
    }
    if (S.screen !== 'playing') return;
    update(dt);
  }

  function update(dt) {
    const inp = input.poll();
    if (inp.pause) { setScreen('paused'); return; }
    S.time += dt;
    S.jumpCooldown = Math.max(0, S.jumpCooldown - dt);

    // Wheel zoom (desktop): track via wheel listener below.
    const f = S.flight;
    const before = { x: f.pos.x, y: f.pos.y, z: f.pos.z };
    stepFlight(f, inp, S.ship, S.upgrades, { fuelUse: S.difficulty.fuelUse }, dt);
    S.distance += dist3(before, f.pos);

    // Collisions.
    const now = performance.now();
    for (const hit of collideWorld(f, S.sys, S.difficulty)) {
      if (now - S.lastHitAt > 700) {
        S.lastHitAt = now;
        f.hull -= hit.damage;
        effects.burst(f.pos, 0xff8030, 18, 10);
        audio.explosion();
        hud.log(`Tabrakan dengan ${hit.name}! Badan -${Math.round(hit.damage)}.`, 'bad');
      }
    }
    if (f.hull <= 0) { loseGame('Badan kapal hancur. Misi berakhir.'); return; }

    // Fuel empty -> rescue option (never a soft-lock). Hide the tutorial
    // first: both boxes are centred and must never overlap.
    if (f.fuel <= 0) {
      menus.showTutorial(false);
      menus.showRescue(S.credits);
      f.fuel = 0;
    } else {
      menus.hideRescue();
    }

    // Targeting: nearest unscanned planet / asteroid / station / gate.
    updateTargeting(inp, dt);

    // Scanning.
    updateScan(inp, dt);
    // Mining.
    updateMine(inp, dt);
    // Interactions: station shop, gate jump, events.
    if (inp.interact) tryInteract();

    // Engine audio + thrust effect.
    audio.setEngine(f.thrusting, f.boosting ? 1 : f.thrusting ? 0.6 : 0);
    if (S.shipGroup) {
      effects.setThrust(S.shipGroup.userData.flameAnchor, f.thrusting, f.boosting ? 1 : 0.6);
    }
    effects.setBoost(f.boosting);
    effects.update(dt);

    // Render.
    renderer.update(dt, {
      shipPos: f.pos, shipAngle: f.angle, shipVel: f.vel,
      thrusting: f.thrusting, boosting: f.boosting,
      zoom: S.zoom, follow: true,
    });
    if (S.shipGroup) {
      S.shipGroup.position.set(f.pos.x, f.pos.y, f.pos.z);
      S.shipGroup.rotation.set(0, f.angle, 0);
      S.shipGroup.rotation.z = f.roll;
      S.shipGroup.rotation.x = f.pitch * 0.5;
    }

    // HUD.
    const { planet } = nearestPlanet(S.sys, f.pos);
    hud.update({
      fuel: f.fuel, fuelMax: fuelMax(), hull: f.hull, hullMax: hullMax(),
      boost: f.boost, speed: f.speed, credits: S.credits,
      cargo: S.cargo, cargoMax: cargoMax(),
      systemName: S.sys.name, systemIndex: S.systemIndex,
      objective: objectiveText(),
      targetName: planet ? planet.name : '', targetDist: planet ? dist3(f.pos, planet.pos) - planet.radius : 0,
      relics: S.relics, relicsTotal: MISSION.systemsToWin, time: S.time,
      scanTarget: S.scanTarget ? S.scanTarget.name : null, scanProgress: S.scanProgress,
      shipName: S.ship.name, difficultyLabel: S.difficulty.label,
    });
    hud.drawRadar(S.sys, f.pos, S.targetId);
  }

  function objectiveText() {
    if (S.relics >= MISSION.systemsToWin) return 'Semua relik ditemukan! Lompat lewat gerbang untuk pulang.';
    const relicPlanet = S.sys.planets.find((p) => p.id === S.sys.relic.planetId);
    if (relicPlanet && relicPlanet.scanned) return `Relik sistem ini didapat. Lompat ke sistem ${S.systemIndex + 2}.`;
    return `Pindai Relik di ${relicPlanet ? relicPlanet.name : 'planet target'} (tahan X di dekatnya).`;
  }

  function updateTargeting(inp, dt) {
    // Auto-target: relic planet first, else nearest unscanned planet.
    if (!S.targetId) S.targetId = S.sys.relic.planetId;
  }

  function updateScan(inp, dt) {
    const f = S.flight;
    // Find a planet in scan range.
    let target = null;
    for (const p of S.sys.planets) {
      if (p.scanned) continue;
      if (dist3(f.pos, p.pos) - p.radius <= scanRange()) { target = p; break; }
    }
    if (target && inp.scan) {
      if (!S.scanTarget || S.scanTarget.id !== target.id) {
        S.scanTarget = target; S.scanProgress = target.scan || 0;
        audio.scan();
      }
      S.scanProgress += dt / FLIGHT.scanTime;
      target.scan = S.scanProgress;
      if (S.scanProgress >= 1) {
        target.scanned = true;
        S.scanTarget = null; S.scanProgress = 0;
        S.credits += MISSION.scanReward;
        effects.scanRing(target.pos, target.radius + 12, 0x35d0ff);
        audio.discover();
        hud.log(`${target.name} dipindai! ${target.fact} (+${MISSION.scanReward} kredit)`, 'good');
        if (target.id === S.sys.relic.planetId) {
          S.relics++;
          S.credits += MISSION.relicReward;
          hud.log(`RELIK DITEMUKAN: ${S.sys.relic.name}! (+${MISSION.relicReward} kredit)`, 'good');
          if (S.relics >= MISSION.systemsToWin) {
            hud.log('Semua relik ditemukan — kembali lewat gerbang lompat!', 'good');
          }
        }
        saveGame();
      }
    } else {
      S.scanTarget = null; S.scanProgress = target ? target.scan || 0 : 0;
    }
  }

  function updateMine(inp, dt) {
    const f = S.flight;
    let target = null;
    for (const a of S.sys.asteroids) {
      if (a.ore <= 0) continue;
      if (dist3(f.pos, a.pos) - a.radius <= FLIGHT.mineRange) { target = a; break; }
    }
    S.mineTarget = target;
    if (target && inp.mine) {
      if (S.cargo >= cargoMax()) {
        hud.log('Muatan penuh! Jual di stasiun.', 'bad');
        return;
      }
      const rate = FLIGHT.mineRate * S.difficulty.miningYield * dt;
      const got = Math.min(rate, target.ore, cargoMax() - S.cargo);
      target.ore -= got;
      S.cargo += got;
      if (Math.random() < dt * 6) audio.mine();
      if (target.ore <= 0) {
        effects.burst(target.pos, 0xffb020, 14, 8);
        hud.log(`Asteroid habis ditambang. Muatan +${Math.floor(S.cargo)} total.`, 'info');
      }
    }
  }

  function tryInteract() {
    const f = S.flight;
    // Station: within 22 units -> shop (sell cargo first).
    if (S.sys.station && dist3(f.pos, S.sys.station.pos) <= 24) {
      if (S.cargo > 0) {
        const earned = Math.floor(S.cargo) * MISSION.mineValue;
        S.credits += earned;
        hud.log(`Muatan dijual di ${S.sys.station.name}: +${fmtInt(earned)} kredit.`, 'good');
        S.cargo = 0;
        audio.buy();
      }
      if (f.fuel < fuelMax()) {
        const need = Math.ceil(fuelMax() - f.fuel);
        const cost = Math.ceil(need * 0.5);
        if (S.credits >= cost) {
          S.credits -= cost;
          f.fuel = fuelMax();
          hud.log(`Bahan bakar diisi penuh (-${fmtInt(cost)} kredit).`, 'good');
        }
      }
      openShop();
      return;
    }
    // Gate: within 20 units -> jump.
    if (S.sys.gate && dist3(f.pos, S.sys.gate.pos) <= 22 && S.jumpCooldown <= 0) {
      S.jumpCooldown = 1;
      jumpNext();
      return;
    }
    // Events: within 14 units -> collect.
    for (const ev of S.sys.events) {
      if (!ev.visited && dist3(f.pos, ev.pos) <= 16) {
        ev.visited = true;
        if (ev.kind === 'Semburan Matahari') {
          f.hull -= 15 * S.difficulty.hullDamage;
          effects.burst(f.pos, 0xffd27a, 20, 12);
          hud.log('Semburan matahari! Badan -15. Jauhi bintang saat suar aktif.', 'bad');
        } else {
          S.credits += ev.reward;
          effects.scanRing(ev.pos, 14, 0xffb020);
          audio.discover();
          hud.log(`${ev.kind} ditemukan! +${ev.reward} kredit.`, 'good');
        }
        saveGame();
        return;
      }
    }
  }

  // Wheel zoom.
  window.addEventListener('wheel', (e) => {
    if (S.screen !== 'playing') return;
    S.zoom = clamp(S.zoom + (e.deltaY > 0 ? 0.12 : -0.12), 0.55, 1.8);
  }, { passive: true });

  // Test hooks (documented, no UI, do not change the rules): the
  // play-test harness drives the game through these, the same way the
  // kit starter's shots.js drives its game. Not a cheat: nothing here
  // is reachable from the game's own interface.
  window.__NR2 = {
    state: S,
    teleport(x, y, z) {
      if (!S.flight) return;
      S.flight.pos = { x, y, z: z ?? 0 };
      S.flight.vel = { x: 0, y: 0, z: 0 };
    },
    setFuel(v) { if (S.flight) S.flight.fuel = v; },
    setHull(v) { if (S.flight) S.flight.hull = v; },
    setCredits(v) { S.credits = v; },
    setRelics(v) { S.relics = v; },
    system() { return S.sys; },
    flight() { return S.flight; },
    loadSystem(i) { loadSystem(i); },
  };

  return { init, getState: () => S };
}
