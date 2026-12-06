// world.js — deterministic star-system generation for Nusantara Reach III.
// Same seed always builds the same systems, asteroids, stations and gates.

function generateStarSystem(systemIndex, seed) {
  const def = buildStarSystems()[systemIndex];
  const rng = mulberry32(seed + systemIndex * 7919 + 13);
  const asteroids = generateAsteroidField(rng, def);
  const station = { x: def.planets[0].x + 95, z: def.planets[0].z + 55, name: def.name + ' Station' };
  const gate = { x: -def.planets[0].x * 0.55, z: -def.planets[0].z * 0.55 - 40, name: 'Jump Gate' };
  const moons = [];
  for (let i = 0; i < def.planets.length; i++) {
    const p = def.planets[i];
    if (rng() < 0.75) {
      moons.push({ name: p.name + ' Moon', x: p.x + 58 + rng() * 20, z: p.z - 42 - rng() * 18, radius: 9 + rng() * 5, parent: p.name });
    }
  }
  return {
    index: systemIndex, name: def.name, star: def.star, starColor: def.starColor,
    reward: def.reward, planets: def.planets, asteroids: asteroids,
    station: station, gate: gate, moons: moons,
    starX: 0, starZ: -420
  };
}

function generateAsteroidField(rng, def) {
  const rocks = [];
  const count = 14;
  for (let i = 0; i < count; i++) {
    let x = (rng() - 0.5) * 640;
    let z = (rng() - 0.5) * 640;
    let ok = true;
    for (let j = 0; j < def.planets.length; j++) {
      if (distance2D(x, z, def.planets[j].x, def.planets[j].z) < def.planets[j].radius + 55) { ok = false; break; }
    }
    if (!ok) { x = 260 + rng() * 90; z = -260 + rng() * 90; }
    rocks.push({ x: x, z: z, radius: 7 + rng() * 8, ore: 4 + Math.floor(rng() * 9), mined: 0, spin: rng() * Math.PI * 2 });
  }
  return rocks;
}

function placeRelic(system, planetName) {
  for (let i = 0; i < system.planets.length; i++) {
    if (system.planets[i].name === planetName) return system.planets[i];
  }
  return system.planets[0];
}

function nearestPlanet(state, system) {
  let best = null, bestD = 1e9;
  for (let i = 0; i < system.planets.length; i++) {
    const p = system.planets[i];
    const d = distance2D(state.ship.x, state.ship.z, p.x, p.z) - p.radius;
    if (d < bestD) { bestD = d; best = p; }
  }
  return { planet: best, gap: bestD };
}

function nearestAsteroid(state, system) {
  let best = null, bestD = 1e9;
  for (let i = 0; i < system.asteroids.length; i++) {
    const a = system.asteroids[i];
    if (a.mined >= a.ore) continue;
    const d = distance2D(state.ship.x, state.ship.z, a.x, a.z) - a.radius;
    if (d < bestD) { bestD = d; best = a; }
  }
  return { rock: best, gap: bestD };
}

function systemRewardFor(index) { return buildStarSystems()[index].reward; }

function relicPlanetOf(system, relicsFound) {
  for (let i = 0; i < system.planets.length; i++) {
    if (system.planets[i].relic && relicsFound.indexOf(system.planets[i].name) < 0) return system.planets[i];
  }
  return null;
}

function currentSystem(state) { return state.world.system; }
