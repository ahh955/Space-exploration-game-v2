// Nusantara Reach II — world.js
// Procedural star-system generation. Deterministic: the same system
// index always builds the same system (seeded PRNG). A system is plain
// data; render.js turns it into meshes, physics.js turns it into
// collision. Planets carry scan state, asteroids carry ore, the station
// and jump gate are the two places that change the run.

import { SYSTEM_NAMES, PLANET_NAMES, PLANET_TYPES, EVENT_NAMES, MISSION } from './config.js';
import { makeRng, hashSeed, pick, range, rangeInt, dist3 } from './util.js';

const WORLD_RADIUS = 260; // systems span about this far from the star

// Build one system. index 0 is home (Nusantara Reach); later systems
// get harder names and more hazards. Returns plain data.
export function buildSystem(index, difficulty) {
  const rng = makeRng(hashSeed(`sys-${index}`));
  const name = SYSTEM_NAMES[index % SYSTEM_NAMES.length] +
    (index >= SYSTEM_NAMES.length ? ` ${Math.floor(index / SYSTEM_NAMES.length) + 1}` : '');
  const starHue = pick(rng, [0xffd27a, 0xfff2c0, 0xffb066, 0x9fd8ff, 0xff9a7a]);
  const sys = {
    index,
    name,
    seed: hashSeed(`sys-${index}`),
    star: { color: starHue, size: range(rng, 16, 22) },
    planets: [],
    asteroids: [],
    station: null,
    gate: null,
    events: [],
    relic: null,
    relicScanned: false,
  };

  // Planets: 3-6 per system, spread in a disc around the star.
  const planetCount = rangeInt(rng, 3, 6);
  const usedNames = new Set();
  for (let i = 0; i < planetCount; i++) {
    let pname = pick(rng, PLANET_NAMES);
    while (usedNames.has(pname)) pname = pick(rng, PLANET_NAMES);
    usedNames.add(pname);
    const type = pick(rng, PLANET_TYPES);
    const angle = (i / planetCount) * Math.PI * 2 + range(rng, -0.3, 0.3);
    const dist = range(rng, 70, WORLD_RADIUS);
    const radius = type === 'gas' ? range(rng, 14, 20) : range(rng, 6, 11);
    const planet = {
      id: `p${index}-${i}`,
      name: pname,
      type,
      pos: { x: Math.cos(angle) * dist, y: range(rng, -14, 14), z: Math.sin(angle) * dist },
      radius,
      seed: rangeInt(rng, 1, 1e9),
      ring: type === 'gas' && rng() < 0.7,
      scan: 0,            // 0..1 scan progress
      scanned: false,
      resource: type === 'lava' ? 'Kristal Lava' : type === 'ice' ? 'Es Purba' : type === 'gas' ? 'Gas Helium-3' : 'Bijih Logam',
      fact: planetFact(rng, pname, type),
    };
    if (rng() < 0.45) {
      planet.moon = { radius: range(rng, 1.6, 3), dist: radius + range(rng, 6, 10), seed: rangeInt(rng, 1, 1e9) };
    }
    sys.planets.push(planet);
  }

  // The relic: one special planet per system holds the mission relic.
  const relicPlanet = sys.planets[rangeInt(rng, 0, sys.planets.length - 1)];
  sys.relic = { planetId: relicPlanet.id, name: `Relik ${relicPlanet.name}` };

  // Asteroid field: a belt on one side of the system.
  const beltAngle = range(rng, 0, Math.PI * 2);
  const beltCount = Math.round(90 * difficulty.hazardCount + 40);
  for (let i = 0; i < beltCount; i++) {
    const a = beltAngle + range(rng, -0.5, 0.5);
    const d = range(rng, 120, WORLD_RADIUS + 40);
    sys.asteroids.push({
      id: `a${index}-${i}`,
      pos: { x: Math.cos(a) * d, y: range(rng, -20, 20), z: Math.sin(a) * d },
      radius: range(rng, 1.5, 4.5),
      seed: rangeInt(rng, 1, 1e9),
      ore: rangeInt(rng, 8, 30), // resource units left to mine
    });
  }

  // Station: near the first planet, always present.
  const p0 = sys.planets[0];
  sys.station = {
    pos: { x: p0.pos.x + 24, y: p0.pos.y + 6, z: p0.pos.z + 10 },
    name: `Stasiun ${p0.name}`,
  };

  // Jump gate: far side of the system.
  const gateAngle = beltAngle + Math.PI;
  sys.gate = {
    pos: { x: Math.cos(gateAngle) * (WORLD_RADIUS + 30), y: 0, z: Math.sin(gateAngle) * (WORLD_RADIUS + 30) },
    name: 'Gerbang Lompat',
  };

  // Random events: derelict, anomaly, flare, signal (0-2 per system).
  const eventCount = difficulty.hazardCount === 0 ? 1 : rangeInt(rng, 1, 2);
  for (let i = 0; i < eventCount; i++) {
    const kind = pick(rng, EVENT_NAMES);
    const a = range(rng, 0, Math.PI * 2);
    const d = range(rng, 50, WORLD_RADIUS);
    sys.events.push({
      id: `e${index}-${i}`,
      kind,
      pos: { x: Math.cos(a) * d, y: range(rng, -10, 10), z: Math.sin(a) * d },
      visited: false,
      reward: kind === 'Kapal Terbengkalai' ? 120 : kind === 'Anomali Aneh' ? 90 : kind === 'Sinyal Misterius' ? 150 : 0,
    });
  }
  return sys;
}

function planetFact(rng, name, type) {
  const facts = {
    rocky: [`${name} menyimpan jejak sungai purba di khatulistiwa.`, `Kawah terbesar ${name} selebar 40 km.`, `Angin ${name} mencapai 200 km/jam di musim badai.`],
    gas: [`${name} punya badai yang sudah berputar 300 tahun.`, `Cincin ${name} terbuat dari es dan batu.`, `Satu hari di ${name} hanya 9 jam.`],
    ice: [`Di bawah es ${name} ada lautan cair yang hangat.`, `Gletser ${name} bergerak 2 meter per hari.`, `Aurora ${name} terlihat dari orbit.`],
    lava: [`Lava ${name} mengalir seperti sungai di malam hari.`, `Gunung ${name} meletus tiap 11 tahun.`, `Permukaan ${name} mencapai 800 derajat.`],
  };
  return pick(rng, facts[type]);
}

export function nearestPlanet(sys, pos) {
  let best = null, bestD = Infinity;
  for (const p of sys.planets) {
    const d = dist3(pos, p.pos) - p.radius;
    if (d < bestD) { bestD = d; best = p; }
  }
  return { planet: best, surfaceDist: bestD };
}
