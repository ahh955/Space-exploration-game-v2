// ships.js — ship selection and ship stat derivation for Nusantara Reach III.

function selectShip(shipId) {
  const roster = buildShipRoster();
  for (let i = 0; i < roster.length; i++) {
    if (roster[i].id === shipId) return roster[i];
  }
  return roster[0];
}

function applyShipStats(state) {
  const ship = selectShip(state.shipId);
  const diff = buildDifficultyTable()[state.difficulty];
  state.maxFuel = Math.round(ship.fuel * (state.difficulty === 'explorer' ? 9 : 1));
  state.maxHull = ship.hull;
  state.maxCargo = ship.cargo;
  state.fuel = Math.min(diff.startFuel, state.maxFuel);
  if (state.difficulty === 'explorer') state.fuel = state.maxFuel;
  state.hull = state.maxHull;
  state.credits = diff.startCredits;
  state.shipSpeed = 62 * ship.speed;
  state.scannerRange = 95 * ship.scanner;
  return ship;
}

function applyUpgradeStats(state) {
  const ship = selectShip(state.shipId);
  state.maxFuel = Math.round(ship.fuel + state.upgrades.tank * 40);
  state.maxHull = ship.hull + state.upgrades.hull * 40;
  state.maxCargo = ship.cargo + state.upgrades.cargo * 20;
  state.shipSpeed = 62 * ship.speed * (1 + state.upgrades.engine * 0.15);
  state.scannerRange = 95 * ship.scanner * (1 + state.upgrades.scanner * 0.25);
  state.fuel = Math.min(state.fuel, state.maxFuel);
  state.hull = Math.min(state.hull, state.maxHull);
  state.cargo = Math.min(state.cargo, state.maxCargo);
}

function shipColorHex(state) { return selectShip(state.shipId).color; }

function shipAccentHex(state) { return selectShip(state.shipId).accent; }

function shipByIndex(index) {
  const roster = buildShipRoster();
  return roster[((index % roster.length) + roster.length) % roster.length];
}
