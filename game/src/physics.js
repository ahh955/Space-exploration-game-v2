// physics.js — thrust, drift, fuel and collisions for Nusantara Reach III.
// The ship flies on a 2D plane (x, z); Three.js renders it in 3D.

function thrustShip(state, dt, power) {
  const diff = buildDifficultyTable()[state.difficulty];
  const burn = 1.6 * power * diff.fuelDrain * dt;
  if (state.fuel <= 0) return false;
  state.fuel = Math.max(0, state.fuel - burn);
  const accel = 46 * power * (1 + state.upgrades.engine * 0.15);
  state.ship.vx += Math.cos(state.ship.heading) * accel * dt;
  state.ship.vz += Math.sin(state.ship.heading) * accel * dt;
  return true;
}

function applyDrift(state, dt) {
  const drag = 0.35;
  state.ship.vx *= Math.pow(1 - drag, dt * 2);
  state.ship.vz *= Math.pow(1 - drag, dt * 2);
  const sp = Math.sqrt(state.ship.vx * state.ship.vx + state.ship.vz * state.ship.vz);
  const max = state.shipSpeed || 62;
  if (sp > max) {
    state.ship.vx = state.ship.vx / sp * max;
    state.ship.vz = state.ship.vz / sp * max;
  }
  state.ship.x += state.ship.vx * dt;
  state.ship.z += state.ship.vz * dt;
  const R = 430;
  const d = Math.sqrt(state.ship.x * state.ship.x + state.ship.z * state.ship.z);
  if (d > R) {
    state.ship.x = state.ship.x / d * R;
    state.ship.z = state.ship.z / d * R;
    state.ship.vx *= -0.4; state.ship.vz *= -0.4;
  }
  state.ship.speed = Math.sqrt(state.ship.vx * state.ship.vx + state.ship.vz * state.ship.vz);
}

function steerShip(state, dt, dir) {
  state.ship.heading += dir * 2.6 * dt;
}

function checkAsteroidCollision(state, system) {
  const diff = buildDifficultyTable()[state.difficulty];
  for (let i = 0; i < system.asteroids.length; i++) {
    const a = system.asteroids[i];
    const d = distance2D(state.ship.x, state.ship.z, a.x, a.z);
    if (d < a.radius + 3.5) {
      const push = angleTo(a.x, a.z, state.ship.x, state.ship.z);
      state.ship.vx += Math.cos(push) * 26;
      state.ship.vz += Math.sin(push) * 26;
      const dmg = Math.round(6 * diff.hullDamage);
      state.hull = Math.max(0, state.hull - dmg);
      state.ship.x = a.x + Math.cos(push) * (a.radius + 4);
      state.ship.z = a.z + Math.sin(push) * (a.radius + 4);
      return { hit: true, damage: dmg, rock: a };
    }
  }
  return { hit: false };
}

function checkPlanetCollision(state, system) {
  for (let i = 0; i < system.planets.length; i++) {
    const p = system.planets[i];
    const d = distance2D(state.ship.x, state.ship.z, p.x, p.z);
    if (d < p.radius + 3) {
      const push = angleTo(p.x, p.z, state.ship.x, state.ship.z);
      state.ship.x = p.x + Math.cos(push) * (p.radius + 3.5);
      state.ship.z = p.z + Math.sin(push) * (p.radius + 3.5);
      state.ship.vx *= -0.3; state.ship.vz *= -0.3;
      return true;
    }
  }
  return false;
}

function jumpFuelCost(state) {
  return jumpBaseCost() + state.systemIndex * jumpCostStep();
}

function canJump(state) {
  const sys = state.world.system;
  const d = distance2D(state.ship.x, state.ship.z, sys.gate.x, sys.gate.z);
  return d < 70 && state.fuel >= jumpFuelCost(state);
}
