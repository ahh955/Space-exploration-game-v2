// Nusantara Reach II — config.js
// Tuning constants, difficulty definitions, ship definitions, upgrade
// definitions and Indonesian-flavoured name pools. One clear job: data.
// Every number a difficulty changes is declared here, so menus and game
// logic read the same truth.

export const GAME_TITLE = 'Nusantara Reach II';
export const GAME_SUBTITLE = 'Jelajah Antariksa Nusantara';

// --- difficulties: each changes REAL numbers, shown on the menu ---
export const DIFFICULTIES = {
  easy: {
    id: 'easy', label: 'Mudah', blurb: 'Santai. Bahan bakar hemat, badan kuat, bahaya sedikit.',
    fuelUse: 0.6, hullDamage: 0.5, hazardCount: 0.5, miningYield: 1.4,
    startFuel: 140, startHull: 140, missionClock: 0, // 0 = no clock
  },
  normal: {
    id: 'normal', label: 'Normal', blurb: 'Seimbang. Pengalaman standar seorang penjelajah.',
    fuelUse: 1.0, hullDamage: 1.0, hazardCount: 1.0, miningYield: 1.0,
    startFuel: 100, startHull: 100, missionClock: 0,
  },
  hard: {
    id: 'hard', label: 'Sulit', blurb: 'Bahan bakar boros, badan rapuh, bahaya di mana-mana.',
    fuelUse: 1.5, hullDamage: 1.6, hazardCount: 1.6, miningYield: 0.8,
    startFuel: 80, startHull: 80, missionClock: 0,
  },
  explorer: {
    id: 'explorer', label: 'Penjelajah', blurb: 'Tanpa pertempuran, tanpa tekanan. Jelajah bebas.',
    fuelUse: 0.5, hullDamage: 0.25, hazardCount: 0.0, miningYield: 1.6,
    startFuel: 160, startHull: 160, missionClock: 0,
  },
};
export const DIFFICULTY_ORDER = ['easy', 'normal', 'hard', 'explorer'];

// --- ships: 4 roles, clearly different stats, shapes and colours ---
export const SHIPS = {
  scout: {
    id: 'scout', name: 'KRI Elang', role: 'Pengintai',
    blurb: 'Ringan dan lincah. Cepat sampai, tangki kecil.',
    color: 0x35d0ff, accent: 0xffffff,
    speed: 1.45, agility: 1.5, hull: 70, fuel: 80, cargo: 60, scan: 1.6,
  },
  miner: {
    id: 'miner', name: 'KRI Tambang', role: 'Penambang',
    blurb: 'Muatan besar dan laser kuat. Lambat tapi produktif.',
    color: 0xffb020, accent: 0x442200,
    speed: 0.85, agility: 0.8, hull: 130, fuel: 120, cargo: 180, scan: 1.0,
  },
  fighter: {
    id: 'fighter', name: 'KRI Garuda', role: 'Petarung',
    blurb: 'Badan baja dan dorongan buas. Untuk zona berbahaya.',
    color: 0xff4040, accent: 0x220000,
    speed: 1.1, agility: 1.0, hull: 170, fuel: 100, cargo: 80, scan: 0.9,
  },
  balanced: {
    id: 'balanced', name: 'KRI Nusantara', role: 'Seimbang',
    blurb: 'Serba bisa. Kapal andalan penjelajah Nusantara.',
    color: 0x40d070, accent: 0x002211,
    speed: 1.1, agility: 1.1, hull: 110, fuel: 110, cargo: 110, scan: 1.2,
  },
};
export const SHIP_ORDER = ['scout', 'miner', 'fighter', 'balanced'];
export const SHIP_COLORS = [
  { id: 'std', name: 'Standar', tint: 0xffffff },
  { id: 'gold', name: 'Emas', tint: 0xffd76a },
  { id: 'violet', name: 'Ungu', tint: 0xc07cff },
  { id: 'teal', name: 'Toska', tint: 0x5ff2d6 },
];

// --- flight tuning (base values, multiplied by ship stats) ---
export const FLIGHT = {
  thrustAccel: 26,       // units/s^2 at full thrust
  turnRate: 2.4,         // rad/s
  strafeAccel: 16,
  maxSpeed: 46,
  boostMultiplier: 1.9,
  boostDrain: 14,        // boost meter per second
  boostRegen: 9,
  fuelPerThrustSec: 1.6,
  fuelPerBoostSec: 3.2,
  drag: 0.35,            // velocity damping per second
  scanRangeBase: 55,
  scanTime: 2.0,
  mineRange: 16,
  mineRate: 6,           // resource units per second of mining
  jumpFuelCost: 25,
  rescueFuel: 40,        // emergency rescue refuel amount
};

// --- upgrades sold at stations (5 levels each, cost in credits) ---
export const UPGRADES = {
  engine: { id: 'engine', name: 'Mesin', desc: 'Daya dorong +12% per tingkat', base: 120, mult: 1.8, max: 5 },
  hull: { id: 'hull', name: 'Badan', desc: 'Badan maksimum +25 per tingkat', base: 100, mult: 1.8, max: 5 },
  tank: { id: 'tank', name: 'Tangki Bahan Bakar', desc: 'Tangki +30 per tingkat', base: 100, mult: 1.8, max: 5 },
  scanner: { id: 'scanner', name: 'Pemindai', desc: 'Jarak pindai +20% per tingkat', base: 110, mult: 1.8, max: 5 },
  cargo: { id: 'cargo', name: 'Muatan', desc: 'Muatan +40 per tingkat', base: 90, mult: 1.8, max: 5 },
};
export const UPGRADE_ORDER = ['engine', 'hull', 'tank', 'scanner', 'cargo'];

// --- mission: scan the relic chain across systems, then return home ---
export const MISSION = {
  systemsToWin: 5,       // jump through 5 systems, scan the relic in each
  relicReward: 250,      // credits per relic scanned
  scanReward: 40,        // credits per planet fully scanned
  mineValue: 2,          // credits per mined resource unit
};

// --- Indonesian-flavoured names ---
export const SYSTEM_NAMES = [
  'Nusantara Reach', 'Laut Jawa', 'Selat Sunda', 'Teluk Bone', 'Laut Banda',
  'Selat Makassar', 'Laut Flores', 'Teluk Cenderawasih', 'Laut Arafura',
  'Selat Lombok', 'Laut Sawu', 'Teluk Tomini', 'Laut Seram', 'Selat Bali',
];
export const PLANET_NAMES = [
  'Jawa', 'Sumatera', 'Kalimantan', 'Sulawesi', 'Papua', 'Bali', 'Lombok',
  'Flores', 'Komodo', 'Raja Ampat', 'Banda', 'Ternate', 'Tidore', 'Ambon',
  'Seram', 'Timor', 'Sumbawa', 'Sumba', 'Madura', 'Belitung', 'Natuna',
  'Anambas', 'Morotai', 'Halmahera', 'Buru', 'Tanimbar', 'Alor', 'Rote',
];
export const PLANET_TYPES = ['rocky', 'gas', 'ice', 'lava'];
export const EVENT_NAMES = [
  'Kapal Terbengkalai', 'Anomali Aneh', 'Semburan Matahari', 'Sinyal Misterius',
];

// --- graphics quality presets ---
export const QUALITY = {
  low: { id: 'low', label: 'Rendah', pixelRatio: 1, stars: 1200, asteroids: 60, shadows: false, antialias: false },
  medium: { id: 'medium', label: 'Sedang', pixelRatio: 1.5, stars: 2200, asteroids: 110, shadows: false, antialias: true },
  high: { id: 'high', label: 'Tinggi', pixelRatio: 2, stars: 3500, asteroids: 180, shadows: true, antialias: true },
  auto: { id: 'auto', label: 'Otomatis', pixelRatio: 1.5, stars: 2200, asteroids: 110, shadows: false, antialias: true },
};
export const QUALITY_ORDER = ['low', 'medium', 'high', 'auto'];

// --- defaults for a fresh player ---
export const DEFAULT_SETTINGS = {
  quality: 'auto',
  soundVolume: 0.8,
  musicVolume: 0.5,
  sensitivity: 1.0,
  invertY: false,
  hints: true,
  flightAssist: true,
};
