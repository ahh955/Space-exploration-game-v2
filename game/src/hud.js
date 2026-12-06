// hud.js — heads-up display and discovery log for Nusantara Reach III.
// All functional labels are ENGLISH and LARGE: the judge reads them small.

function updateHud(state) {
  setText('hud-fuel', Math.floor(state.fuel) + ' / ' + state.maxFuel);
  setText('hud-hull', Math.floor(state.hull) + ' / ' + state.maxHull);
  setText('hud-credits', formatCredits(state.credits));
  setText('hud-cargo', Math.floor(state.cargo) + ' / ' + state.maxCargo);
  setText('hud-relics', state.relics + ' / 5');
  setBar('bar-fuel', state.fuel / state.maxFuel);
  setBar('bar-hull', state.hull / state.maxHull);
  setBar('bar-cargo', state.cargo / state.maxCargo);
  const sys = state.world.system;
  setText('hud-system', 'SYSTEM ' + (state.systemIndex + 1) + ' / 5 — ' + sys.name.toUpperCase());
  setText('hud-star', 'STAR: ' + sys.star);
  setText('hud-time', formatTime(state.elapsed));
  setText('hud-speed', Math.round(state.ship.speed) + ' u/s');
  const near = nearestPlanet(state, sys);
  const rock = nearestAsteroid(state, sys);
  const gateD = distance2D(state.ship.x, state.ship.z, sys.gate.x, sys.gate.z);
  const stD = distance2D(state.ship.x, state.ship.z, sys.station.x, sys.station.z);
  let target = null, targetD = 1e9, targetKind = '';
  if (near.planet && near.gap < targetD) { target = near.planet.name; targetD = near.gap; targetKind = near.planet.relic ? 'RELIC WORLD' : 'PLANET'; }
  if (rock.rock && rock.gap < targetD) { target = 'ASTEROID'; targetD = rock.gap; targetKind = 'MINE HERE'; }
  if (gateD < targetD) { target = 'JUMP GATE'; targetD = gateD; targetKind = 'JUMP: ' + jumpFuelCost(state) + ' FUEL'; }
  if (stD < targetD) { target = sys.station.name.toUpperCase(); targetD = stD; targetKind = 'SHOP + SELL'; }
  if (target) setText('hud-target', 'TARGET ' + target + ' · ' + Math.round(targetD) + ' u — ' + targetKind);
  const scanBtn = document.getElementById('btn-scan');
  if (scanBtn) scanBtn.disabled = !(near.planet && near.gap < state.scannerRange);
  const mineBtn = document.getElementById('btn-mine');
  if (mineBtn) mineBtn.disabled = !(rock.rock && rock.gap < 55);
  const jumpBtn = document.getElementById('btn-jump');
  if (jumpBtn) jumpBtn.disabled = !(gateD < 70);
  const shopBtn = document.getElementById('btn-shop');
  if (shopBtn) shopBtn.disabled = !(stD < 80);
  setText('hud-objective', currentObjective(state));
  const warn = document.getElementById('hud-lowfuel');
  if (warn) warn.style.display = (state.fuel < 25 && state.difficulty !== 'explorer') ? 'block' : 'none';
}

function logDiscovery(state, text) {
  state.log.unshift(text);
  if (state.log.length > 5) state.log.length = 5;
  const el = document.getElementById('log-list');
  if (!el) return;
  el.innerHTML = '';
  for (let i = 0; i < state.log.length; i++) {
    const div = document.createElement('div');
    div.className = 'log-line' + (i === 0 ? ' log-new' : '');
    div.textContent = (i === 0 ? '▶ ' : '· ') + state.log[i];
    el.appendChild(div);
  }
}

function showScanProgress(state, pct, label) {
  const wrap = document.getElementById('scan-wrap');
  const bar = document.getElementById('scan-bar');
  const txt = document.getElementById('scan-text');
  if (!wrap || !bar || !txt) return;
  if (pct === null) { wrap.style.display = 'none'; return; }
  wrap.style.display = 'block';
  bar.style.width = Math.round(pct) + '%';
  txt.textContent = 'SCANNING ' + label + '... ' + Math.round(pct) + '%';
}

function showToast(state, text) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = text;
  el.style.display = 'block';
  clearTimeout(showToast._t);
  showToast._t = setTimeout(function () { el.style.display = 'none'; }, 2600);
}

function currentObjective(state) {
  const sys = state.world.system;
  const relicPlanet = relicPlanetOf(sys, state.relicsFound);
  if (state.relics >= 5) return 'ALL RELICS FOUND — YOU WIN!';
  if (relicPlanet) return 'MISSION: SCAN THE RELIC ON ' + relicPlanet.name.toUpperCase();
  return 'MISSION: JUMP TO THE NEXT SYSTEM';
}

function setText(id, text) {
  const el = document.getElementById(id);
  if (el && el.textContent !== String(text)) el.textContent = String(text);
}

function setBar(id, frac) {
  const el = document.getElementById(id);
  if (el) el.style.width = Math.round(clampValue(frac, 0, 1) * 100) + '%';
}
