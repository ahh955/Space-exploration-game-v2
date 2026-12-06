// game.js — core loop of Nusantara Reach III: scan, mine, sell, jump,
// discover relics, win and lose. Every loop verb lives here.

function scanPlanet(state) {
  if (!state.started || state.over || state.paused) return false;
  const sys = state.world.system;
  const near = nearestPlanet(state, sys);
  if (!near.planet || near.gap > state.scannerRange) {
    showToast(state, 'No planet in scan range — fly closer (blue ring on radar).');
    return false;
  }
  if (state.scanning) return false;
  const diff = buildDifficultyTable()[state.difficulty];
  const time = diff.scanTime * (state.scanBoost ? 0.6 : 1) / (1 + state.upgrades.scanner * 0.2);
  state.scanning = { planet: near.planet, t: 0, total: time };
  playScanSound(state.audio);
  showScanProgress(state, 0, near.planet.name.toUpperCase());
  return true;
}

function finishScan(state) {
  const scan = state.scanning;
  state.scanning = null;
  showScanProgress(state, null);
  state.scanned++;
  const planet = scan.planet;
  const already = state.relicsFound.indexOf(planet.name) >= 0;
  if (planet.relic && !already) {
    discoverRelic(state, planet);
  } else if (planet.relic && already) {
    logDiscovery(state, 'SCAN ' + planet.name + ': relic already recovered here.');
    showToast(state, 'Relic already found on ' + planet.name + '.');
  } else {
    const ore = planet.ore * 12;
    state.credits += ore;
    logDiscovery(state, 'SCAN ' + planet.name + ': rich ore veins mapped, +' + ore + ' credits.');
    showToast(state, 'Scan complete: ore survey +' + ore + ' cr.');
    playCoinSound(state.audio);
  }
  updateHud(state);
}

function discoverRelic(state, planet) {
  const diff = buildDifficultyTable()[state.difficulty];
  const reward = Math.round(systemRewardFor(state.systemIndex) * 2.9 * diff.reward);
  state.relics++;
  state.relicsFound.push(planet.name);
  state.credits += reward;
  logDiscovery(state, 'RELIC FOUND on ' + planet.name + ': +' + reward + ' credits! (' + state.relics + '/5)');
  showToast(state, '★ RELIC FOUND on ' + planet.name + ' — +' + reward + ' cr!');
  spawnSparkleRing(state.fx, state.render.scene, planet.x, planet.z, 0xffd23f);
  playRelicSound(state.audio);
  if (state.relics >= 5) { setTimeout(function () { showWinScreen(state); }, 900); }
}

function mineAsteroid(state) {
  if (!state.started || state.over || state.paused) return false;
  const sys = state.world.system;
  const rock = nearestAsteroid(state, sys);
  if (!rock.rock || rock.gap > 55) {
    showToast(state, 'No asteroid in mining range — fly closer (grey dots on radar).');
    return false;
  }
  if (state.cargo >= state.maxCargo) {
    showToast(state, 'Cargo full! Sell ore at the STATION.');
    return false;
  }
  const take = Math.min(3, rock.rock.ore - rock.rock.mined, state.maxCargo - state.cargo);
  if (take <= 0) return false;
  rock.rock.mined += take;
  state.cargo += take;
  state.mined += take;
  spawnExplosionBurst(state.fx, state.render.scene, rock.rock.x, rock.rock.z, 0xff9f43);
  playMineSound(state.audio);
  logDiscovery(state, 'MINED ' + take + ' ore from asteroid (' + Math.floor(state.cargo) + '/' + state.maxCargo + ' cargo).');
  updateHud(state);
  return true;
}

function sellCargo(state) {
  if (state.cargo <= 0) return 0;
  const value = Math.floor(state.cargo) * oreSellPrice();
  state.credits += value;
  logDiscovery(state, 'SOLD ' + Math.floor(state.cargo) + ' ore at ' + state.world.system.station.name + ': +' + value + ' credits.');
  state.cargo = 0;
  playCoinSound(state.audio);
  renderShopRows(state);
  updateHud(state);
  return value;
}

function jumpThroughGate(state) {
  if (!state.started || state.over || state.paused) return false;
  const sys = state.world.system;
  const d = distance2D(state.ship.x, state.ship.z, sys.gate.x, sys.gate.z);
  if (d >= 70) { showToast(state, 'Fly to the JUMP GATE (purple ring on radar).'); return false; }
  const cost = jumpFuelCost(state);
  if (state.fuel < cost) { showToast(state, 'Not enough fuel to jump — need ' + cost + ' fuel. Refuel at the station.'); return false; }
  if (state.systemIndex >= 4) { showToast(state, 'This is the last system — the final relic is here.'); return false; }
  state.fuel -= cost;
  state.systemIndex++;
  state.jumps++;
  state.ship.x = 0; state.ship.z = 320;
  state.ship.vx = 0; state.ship.vz = 0;
  state.ship.heading = -Math.PI / 2;
  buildSystemScene(state.render, state);
  spawnJumpFlash(state.fx, state.render.scene, state.ship.x, state.ship.z);
  const next = state.world.system;
  playJumpSound(state.audio);
  logDiscovery(state, 'JUMPED to ' + next.name + ' system — gate cost ' + cost + ' fuel. Reward here: ' + next.reward + ' cr.');
  showToast(state, 'Welcome to ' + next.name + ' — scan the relic world!');
  maybeTriggerEvent(state);
  updateHud(state);
  return true;
}

function maybeTriggerEvent(state) {
  if (state.difficulty === 'explorer') return;
  const rng = mulberry32(state.seed + state.jumps * 331 + state.systemIndex * 17);
  if (rng() < 0.45) {
    const events = buildEventTable();
    const ev = events[Math.floor(rng() * events.length)];
    state.eventsSeen++;
    if (ev.hull) {
      state.hull = Math.max(1, state.hull + ev.hull);
      playAlarmSound(state.audio);
    }
    if (ev.credits) state.credits += ev.credits;
    if (ev.ore) state.cargo = Math.min(state.maxCargo, state.cargo + ev.ore);
    if (ev.scanBoost) state.scanBoost = true;
    logDiscovery(state, 'EVENT: ' + ev.text);
  }
}

function boostShip(state) {
  if (!state.started || state.over || state.paused) return;
  if (state.fuel <= 0) return;
  state.ship.vx += Math.cos(state.ship.heading) * 30;
  state.ship.vz += Math.sin(state.ship.heading) * 30;
  state.fuel = Math.max(0, state.fuel - 4);
  spawnThrustParticles(state.fx, state.render.scene, state.ship.x, 0, state.ship.z, state.ship.heading, 0x66ccff);
}

function startNewGame(state, difficulty, shipId) {
  // Reset the SAME state object in place (never swap it): the render loop,
  // keyboard handlers and window.NR3 all close over this one object, so a
  // fresh object here would leave the loop driving a dead game.
  const keepKeys = state.keys || {};
  const keepWorld = state.world, keepRender = state.render;
  const keepAudio = state.audio, keepFx = state.fx;
  const fresh = newGameState();
  Object.assign(state, fresh);
  state.world = keepWorld; state.render = keepRender;
  state.audio = keepAudio; state.fx = keepFx;
  state.keys = keepKeys;
  state.steerInput = 0; state.thrusting = false;
  state.mapOpen = false; state.shopOpen = false;
  state.difficulty = difficulty || 'normal';
  state.shipId = shipId || 'kri-nusantara';
  state.started = true;
  applyShipStats(state);
  // Rebuild the ship mesh for the chosen ship.
  if (state.render && state.render.shipMesh) {
    state.render.scene.remove(state.render.shipMesh);
    state.render.shipMesh = buildShipMesh(state);
    state.render.scene.add(state.render.shipMesh);
  }
  buildSystemScene(state.render, state);
  logDiscovery(state, 'LAUNCH from Nusantara Station — find all 5 RELICS to win.');
  logDiscovery(state, 'SHIP ' + selectShip(state.shipId).name + ' · ' + buildDifficultyTable()[state.difficulty].label + ' mode.');
  hideMenuScreen();
  const end = document.getElementById('end-screen');
  if (end) end.style.display = 'none';
  updateHud(state);
  return state;
}

function saveGame(state) {
  try {
    const data = {
      difficulty: state.difficulty, shipId: state.shipId, systemIndex: state.systemIndex,
      fuel: state.fuel, hull: state.hull, credits: state.credits, cargo: state.cargo,
      relics: state.relics, relicsFound: state.relicsFound, upgrades: state.upgrades,
      elapsed: state.elapsed, jumps: state.jumps, mined: state.mined,
      ship: { x: state.ship.x, z: state.ship.z, heading: state.ship.heading },
      log: state.log
    };
    localStorage.setItem('nusantara-reach-3-save', JSON.stringify(data));
    return true;
  } catch (e) { return false; }
}

function loadGame(state) {
  try {
    const raw = localStorage.getItem('nusantara-reach-3-save');
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data.systemIndex !== 'number') return null;
    return data;
  } catch (e) { return null; }
}

function continueSavedGame(state) {
  const data = loadGame(state);
  if (!data) { showToast(state, 'No saved game found.'); return false; }
  const fresh = startNewGame(state, data.difficulty, data.shipId);
  fresh.systemIndex = data.systemIndex;
  fresh.fuel = data.fuel; fresh.hull = data.hull; fresh.credits = data.credits;
  fresh.cargo = data.cargo; fresh.relics = data.relics; fresh.relicsFound = data.relicsFound || [];
  fresh.upgrades = data.upgrades || fresh.upgrades;
  fresh.elapsed = data.elapsed || 0; fresh.jumps = data.jumps || 0; fresh.mined = data.mined || 0;
  fresh.log = data.log || [];
  applyUpgradeStats(fresh);
  buildSystemScene(fresh.render, fresh);
  if (data.ship) {
    fresh.ship.x = data.ship.x; fresh.ship.z = data.ship.z; fresh.ship.heading = data.ship.heading;
  }
  logDiscovery(fresh, 'CONTINUED saved mission — ' + fresh.relics + '/5 relics found.');
  updateHud(fresh);
  return fresh;
}

function checkLoseConditions(state) {
  if (state.over || !state.started || state.difficulty === 'explorer') return;
  if (state.hull <= 0) { showGameOver(state, 'Your hull was destroyed.'); return; }
  if (state.fuel <= 0 && state.ship.speed < 1.5) {
    const sys = state.world.system;
    const stD = distance2D(state.ship.x, state.ship.z, sys.station.x, sys.station.z);
    if (stD > 80) { showGameOver(state, 'Out of fuel, adrift far from any station.'); }
  }
}

function gameLoop(state, render, dt) {
  if (!state.started || state.paused || state.over) {
    renderScene(render, state, dt);
    return;
  }
  state.elapsed += dt;
  const input = readSteering(state);
  state.steerInput = input.steer;
  if (input.steer !== 0) steerShip(state, dt, input.steer);
  state.thrusting = false;
  if (input.thrust) {
    state.thrusting = thrustShip(state, dt, 1);
    if (state.thrusting) {
      spawnThrustParticles(state.fx, render.scene, state.ship.x, 0, state.ship.z, state.ship.heading, 0xffb347);
      setEngineHum(state.audio, 1);
    }
  } else {
    setEngineHum(state.audio, 0);
  }
  if (input.brake) {
    state.ship.vx *= Math.pow(0.2, dt);
    state.ship.vz *= Math.pow(0.2, dt);
  }
  applyDrift(state, dt);
  const hit = checkAsteroidCollision(state, state.world.system);
  if (hit.hit) {
    spawnExplosionBurst(state.fx, render.scene, state.ship.x, state.ship.z, 0xff5a5a);
    logDiscovery(state, 'HULL HIT asteroid! -' + hit.damage + ' hull.');
    playAlarmSound(state.audio);
    updateHud(state);
  }
  checkPlanetCollision(state, state.world.system);
  if (state.scanning) {
    state.scanning.t += dt;
    const pct = state.scanning.t / state.scanning.total * 100;
    showScanProgress(state, Math.min(100, pct), state.scanning.planet.name.toUpperCase());
    const beamTarget = state.scanning.planet;
    spawnScanBeam(state.fx, render.scene, { x: state.ship.x, z: state.ship.z }, { x: beamTarget.x, z: beamTarget.z });
    if (state.scanning.t >= state.scanning.total) finishScan(state);
  }
  updateEffects(state.fx, dt);
  renderScene(render, state, dt);
  drawRadar(render, state);
  if (Math.floor(state.elapsed * 2) !== Math.floor((state.elapsed - dt) * 2)) {
    updateHud(state);
    if (Math.floor(state.elapsed) % 20 === 0) saveGame(state);
  }
  checkLoseConditions(state);
}
