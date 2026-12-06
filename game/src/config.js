// config.js — game data for Nusantara Reach III: difficulties, ships,
// star systems, upgrades and tuning. No logic here, only data factories.

function buildDifficultyTable() {
  return {
    easy:      { label: 'EASY',      fuelDrain: 0.55, hullDamage: 0.6,  scanTime: 2.2, reward: 1.15, startFuel: 140, startCredits: 120 },
    normal:    { label: 'NORMAL',    fuelDrain: 1.0,  hullDamage: 1.0,  scanTime: 3.0, reward: 1.0,  startFuel: 110, startCredits: 50 },
    hard:      { label: 'HARD',      fuelDrain: 1.45, hullDamage: 1.5,  scanTime: 3.8, reward: 0.9,  startFuel: 90,  startCredits: 25 },
    explorer:  { label: 'EXPLORER',  fuelDrain: 0.0,  hullDamage: 0.0,  scanTime: 2.0, reward: 1.0,  startFuel: 999, startCredits: 50 }
  };
}

function buildShipRoster() {
  return [
    { id: 'kri-nusantara', name: 'KRI Nusantara', desc: 'Balanced survey frigate', speed: 1.0,  hull: 110, fuel: 110, cargo: 40, scanner: 1.0, color: 0x37d67a, accent: 0xffd23f },
    { id: 'garuda-swift',  name: 'Garuda Swift',  desc: 'Fast scout, light hull',   speed: 1.35, hull: 80,  fuel: 90,  cargo: 26, scanner: 1.2, color: 0x4fc3f7, accent: 0xffffff },
    { id: 'komodo-hauler', name: 'Komodo Hauler', desc: 'Heavy miner, big cargo',   speed: 0.8,  hull: 160, fuel: 130, cargo: 70, scanner: 0.9, color: 0xff9f43, accent: 0x2ed573 },
    { id: 'cendrawasih',   name: 'Cendrawasih',   desc: 'Deep scanner, long range',  speed: 0.95, hull: 95,  fuel: 120, cargo: 34, scanner: 1.6, color: 0xc56cf0, accent: 0xffeaa7 }
  ];
}

function buildStarSystems() {
  return [
    { name: 'Nusantara',  star: 'Solana Prime', starColor: 0xffd27a, reward: 100,
      planets: [
        { name: 'Seram',   type: 'ringed', color: 0xd8a35d, radius: 46, x: 170,  z: -60, relic: true,  ore: 3 },
        { name: 'Lombok',  type: 'ocean',  color: 0x3f8fd2, radius: 30, x: -190, z: 150, relic: false, ore: 2 },
        { name: 'Banda',   type: 'volcanic', color: 0xc0392b, radius: 22, x: 60,  z: 260, relic: false, ore: 4 } ] },
    { name: 'Madura',     star: 'Madura Star', starColor: 0xff9d7a, reward: 160,
      planets: [
        { name: 'Madura',  type: 'desert', color: 0xe0a458, radius: 38, x: -160, z: -140, relic: true,  ore: 3 },
        { name: 'Bawean',  type: 'ice',    color: 0xbfe6ff, radius: 26, x: 200,  z: 90,  relic: false, ore: 2 } ] },
    { name: 'Flores',     star: 'Flores Sun', starColor: 0x9fd2ff, reward: 240,
      planets: [
        { name: 'Flores',  type: 'jungle', color: 0x2e9e5b, radius: 42, x: 150,  z: 170, relic: true,  ore: 4 },
        { name: 'Sumba',   type: 'ringed', color: 0x9b7ed9, radius: 30, x: -210, z: -60, relic: false, ore: 3 },
        { name: 'Savu',    type: 'ice',    color: 0xcfe9ff, radius: 20, x: 40,   z: -240, relic: false, ore: 2 } ] },
    { name: 'Papua',      star: 'Papua Star', starColor: 0x7affc4, reward: 340,
      planets: [
        { name: 'Papua',   type: 'jungle', color: 0x1f8f4d, radius: 48, x: -180, z: 120, relic: true,  ore: 5 },
        { name: 'Biak',    type: 'ocean',  color: 0x2f6fd2, radius: 28, x: 190,  z: -160, relic: false, ore: 3 } ] },
    { name: 'Maluku',     star: 'Maluku Star', starColor: 0xff7ad9, reward: 500,
      planets: [
        { name: 'Maluku',  type: 'volcanic', color: 0xe74c3c, radius: 44, x: 120,  z: -190, relic: true,  ore: 6 },
        { name: 'Ternate', type: 'ringed', color: 0xe8c468, radius: 32, x: -150, z: -190, relic: false, ore: 4 },
        { name: 'Tidore',  type: 'ice',    color: 0xd6f2ff, radius: 22, x: 230,  z: 140, relic: false, ore: 3 } ] }
  ];
}

function buildUpgradeCatalog() {
  return [
    { id: 'engine',  name: 'ENGINE',    desc: 'Faster thrust, +15% speed',  base: 120, max: 5 },
    { id: 'hull',    name: 'HULL',      desc: 'Stronger hull, +40 max',     base: 140, max: 5 },
    { id: 'tank',    name: 'FUEL TANK', desc: 'Bigger tank, +40 fuel',      base: 110, max: 5 },
    { id: 'scanner', name: 'SCANNER',   desc: 'Faster scans, +25% range',   base: 150, max: 5 },
    { id: 'cargo',   name: 'CARGO',     desc: 'Bigger hold, +20 cargo',     base: 100, max: 5 }
  ];
}

function buildEventTable() {
  return [
    { id: 'solar-flare',  text: 'Solar flare! Hull -8, shields hold.', hull: -8 },
    { id: 'derelict',     text: 'Derelict freighter found: +120 credits salvage.', credits: 120 },
    { id: 'pirate',       text: 'Pirate ambush! Hull -15, they flee.', hull: -15 },
    { id: 'comet',        text: 'Comet ice harvested: +10 cargo ore.', ore: 10 },
    { id: 'signal',       text: 'Ancient signal echoes: scanner boosted.', scanBoost: true }
  ];
}

function oreSellPrice() { return 12; }

function jumpBaseCost() { return 18; }

function jumpCostStep() { return 4; }

// Global mutable game state (one object, created fresh per run).
var G = null;
function newGameState() {
  return {
    started: false, paused: false, over: false, won: false,
    difficulty: 'normal', shipId: 'kri-nusantara',
    systemIndex: 0, seed: 20261204,
    fuel: 110, maxFuel: 110, hull: 110, maxHull: 110,
    credits: 50, cargo: 0, maxCargo: 40, relics: 0, relicsFound: [],
    scanProgress: 0, scanning: null, mining: null,
    ship: { x: 0, z: 320, vx: 0, vz: 0, heading: -Math.PI / 2, speed: 0 },
    upgrades: { engine: 0, hull: 0, tank: 0, scanner: 0, cargo: 0 },
    log: [], elapsed: 0, jumps: 0, mined: 0, scanned: 0,
    systems: buildStarSystems(), eventsSeen: 0, scanBoost: false,
    shotMode: null, muted: false
  };
}
