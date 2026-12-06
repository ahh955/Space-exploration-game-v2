// menus.js — star map, station shop, win and game-over screens.
// The shop and map are overlays: the 3D world stays visible behind them.

function openStarMap(state) {
  const panel = document.getElementById('starmap');
  if (!panel) return;
  const list = document.getElementById('starmap-list');
  const systems = buildStarSystems();
  let html = '';
  for (let i = 0; i < systems.length; i++) {
    const s = systems[i];
    const done = i < state.systemIndex;
    const here = i === state.systemIndex;
    const relicDone = state.relicsFound.length > i;
    html += '<div class="map-row' + (here ? ' map-here' : '') + '">'
      + '<span class="map-num">' + (i + 1) + '</span>'
      + '<span class="map-name">' + s.name.toUpperCase() + '</span>'
      + '<span class="map-reward">REWARD ' + s.reward + ' CR</span>'
      + '<span class="map-cost">' + (here ? '◉ YOU ARE HERE' : (done ? '✓ VISITED' : 'JUMP COST ' + (18 + i * 4) + ' FUEL')) + '</span>'
      + '<span class="map-relic">' + (relicDone ? '★ RELIC FOUND' : '☆ RELIC HIDDEN') + '</span>'
      + '</div>';
  }
  list.innerHTML = html;
  panel.style.display = 'block';
  state.mapOpen = true;
}

function closeStarMap(state) {
  const panel = document.getElementById('starmap');
  if (panel) panel.style.display = 'none';
  state.mapOpen = false;
}

function toggleStarMap(state) {
  if (state.mapOpen) closeStarMap(state); else openStarMap(state);
}

function openStationShop(state) {
  const sys = state.world.system;
  const d = distance2D(state.ship.x, state.ship.z, sys.station.x, sys.station.z);
  if (d >= 90 && !state.shopForce) { showToast(state, 'Fly to the STATION to trade (green square on radar).'); return; }
  const panel = document.getElementById('shop');
  if (!panel) return;
  renderShopRows(state);
  panel.style.display = 'block';
  state.shopOpen = true;
  playCoinSound(state.audio);
}

function closeStationShop(state) {
  const panel = document.getElementById('shop');
  if (panel) panel.style.display = 'none';
  state.shopOpen = false;
  state.shopForce = false;
}

function renderShopRows(state) {
  const list = document.getElementById('shop-list');
  const catalog = buildUpgradeCatalog();
  setText('shop-credits', formatCredits(state.credits));
  setText('shop-cargo', Math.floor(state.cargo) + ' ORE — SELL VALUE ' + formatCredits(Math.floor(state.cargo) * oreSellPrice()) + ' CR');
  let html = '';
  for (let i = 0; i < catalog.length; i++) {
    const u = catalog[i];
    const lvl = state.upgrades[u.id];
    const maxed = lvl >= u.max;
    const price = maxed ? 0 : u.base * (lvl + 1);
    html += '<div class="shop-row"><span class="shop-name">' + u.name + ' ' + '★'.repeat(lvl) + '☆'.repeat(u.max - lvl) + '</span>'
      + '<span class="shop-desc">' + u.desc + '</span>'
      + '<button class="shop-buy" data-up="' + u.id + '" ' + (maxed || state.credits < price ? 'disabled' : '') + '>'
      + (maxed ? 'MAXED' : 'BUY ' + price + ' CR') + '</button></div>';
  }
  list.innerHTML = html;
  const btns = list.querySelectorAll('.shop-buy');
  for (let i = 0; i < btns.length; i++) {
    btns[i].addEventListener('click', function () { buyUpgrade(state, this.getAttribute('data-up')); });
  }
  const sellBtn = document.getElementById('btn-sell');
  if (sellBtn) {
    sellBtn.disabled = state.cargo <= 0;
    sellBtn.onclick = function () { sellCargo(state); };
  }
  const closeBtn = document.getElementById('btn-close-shop');
  if (closeBtn) closeBtn.onclick = function () { closeStationShop(state); };
  const refuelBtn = document.getElementById('btn-refuel');
  if (refuelBtn) {
    const need = Math.ceil(state.maxFuel - state.fuel);
    refuelBtn.disabled = need <= 0 || state.credits < need * 2;
    refuelBtn.textContent = 'REFUEL ' + need + ' FUEL — ' + (need * 2) + ' CR';
    refuelBtn.onclick = function () { refuelShip(state); };
  }
}

function buyUpgrade(state, upgradeId) {
  const catalog = buildUpgradeCatalog();
  let up = null;
  for (let i = 0; i < catalog.length; i++) if (catalog[i].id === upgradeId) up = catalog[i];
  if (!up) return false;
  const lvl = state.upgrades[upgradeId];
  if (lvl >= up.max) return false;
  const price = up.base * (lvl + 1);
  if (state.credits < price) { showToast(state, 'Not enough credits for ' + up.name + '.'); return false; }
  state.credits -= price;
  state.upgrades[upgradeId] = lvl + 1;
  applyUpgradeStats(state);
  logDiscovery(state, 'UPGRADE BOUGHT: ' + up.name + ' Lv' + (lvl + 1) + ' (-' + price + ' cr)');
  playCoinSound(state.audio);
  renderShopRows(state);
  updateHud(state);
  return true;
}

function refuelShip(state) {
  const need = Math.ceil(state.maxFuel - state.fuel);
  if (need <= 0) return false;
  const cost = need * 2;
  if (state.credits < cost) { showToast(state, 'Not enough credits to refuel.'); return false; }
  state.credits -= cost;
  state.fuel = state.maxFuel;
  logDiscovery(state, 'REFUELLED: tank full (' + state.maxFuel + ' fuel, -' + cost + ' cr)');
  playCoinSound(state.audio);
  renderShopRows(state);
  updateHud(state);
  return true;
}

function showWinScreen(state) {
  state.won = true;
  state.over = true;
  const panel = document.getElementById('end-screen');
  const title = document.getElementById('end-title');
  const body = document.getElementById('end-body');
  if (title) title.textContent = '★ ALL 5 RELICS FOUND ★';
  if (body) body.innerHTML = 'You mapped the Nusantara Reach and brought every relic home.<br>'
    + 'TIME ' + formatTime(state.elapsed) + ' · CREDITS ' + formatCredits(state.credits)
    + ' · JUMPS ' + state.jumps + ' · ORE MINED ' + state.mined;
  if (panel) panel.style.display = 'block';
  playWinFanfare(state.audio);
}

function showGameOver(state, reason) {
  state.over = true;
  const panel = document.getElementById('end-screen');
  const title = document.getElementById('end-title');
  const body = document.getElementById('end-body');
  if (title) title.textContent = 'MISSION FAILED';
  if (body) body.innerHTML = reason + '<br>RELICS ' + state.relics + ' / 5 · TIME ' + formatTime(state.elapsed)
    + '<br>Press NEW GAME to fly again.';
  if (panel) panel.style.display = 'block';
  playAlarmSound(state.audio);
}

function showMenuScreen(state) {
  const panel = document.getElementById('menu-screen');
  if (panel) panel.style.display = 'block';
}

function hideMenuScreen() {
  const panel = document.getElementById('menu-screen');
  if (panel) panel.style.display = 'none';
}
