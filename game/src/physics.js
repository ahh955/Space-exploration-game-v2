// Nusantara Reach II — physics.js
// Ship flight model: thrust, strafe, turn, roll, boost, drag. Pure math
// on plain state objects — no DOM, no Three.js. The ship flies in the
// XZ plane with a little Y freedom (up/down thrust), angle = heading.

import { FLIGHT } from './config.js';
import { clamp, angleDelta, dist3 } from './util.js';

// Fresh flight state for a ship. stats come from the chosen ship def
// (speed/agility/hull/fuel/cargo/scan multipliers).
export function makeFlightState(ship, difficulty) {
  return {
    pos: { x: 0, y: 4, z: 60 },
    vel: { x: 0, y: 0, z: 0 },
    angle: Math.PI,       // heading, radians; ship faces +Z rotated by angle
    pitch: 0,
    roll: 0,
    speed: 0,
    fuel: difficulty.startFuel * (ship.fuel / 100),
    fuelMax: difficulty.startFuel * (ship.fuel / 100),
    hull: difficulty.startHull * (ship.hull / 100),
    hullMax: difficulty.startHull * (ship.hull / 100),
    boost: 100,
    boostMax: 100,
    thrusting: false,
    boosting: false,
    strafing: 0,
  };
}

// One step. input: {thrust, back, left, right, up, down, strafeL,
// strafeR, boost, rollL, rollR, assist}. dt in seconds. Returns events
// the game should react to (e.g. collisions).
export function stepFlight(st, input, ship, upgrades, mods, dt) {
  const fuelUse = (mods && mods.fuelUse) || 1;
  const events = [];
  const eng = 1 + 0.12 * (upgrades.engine || 0);
  const accel = FLIGHT.thrustAccel * ship.speed * eng;
  const turn = FLIGHT.turnRate * ship.agility * (input.sensitivity || 1);

  // Turning: A/D or arrows. Invert Y flips pitch only.
  if (input.left) st.angle += turn * dt;
  if (input.right) st.angle -= turn * dt;
  const inv = input.invertY ? -1 : 1;
  if (input.up) st.pitch = clamp(st.pitch + inv * 1.6 * dt, -0.5, 0.5);
  if (input.down) st.pitch = clamp(st.pitch - inv * 1.6 * dt, -0.5, 0.5);
  if (!input.up && !input.down) st.pitch *= Math.max(0, 1 - 3 * dt);

  // Roll: visual banking into turns.
  const targetRoll = (input.left ? 0.5 : 0) + (input.right ? -0.5 : 0);
  st.roll += (targetRoll - st.roll) * Math.min(1, 6 * dt);

  // Forward vector from heading + pitch.
  const fx = Math.sin(st.angle) * Math.cos(st.pitch);
  const fy = Math.sin(st.pitch);
  const fz = Math.cos(st.angle) * Math.cos(st.pitch);
  // Right vector.
  const rx = Math.cos(st.angle), rz = -Math.sin(st.angle);

  let ax = 0, ay = 0, az = 0;
  st.thrusting = false;
  if (input.thrust && st.fuel > 0) {
    ax += fx * accel; ay += fy * accel; az += fz * accel;
    st.thrusting = true;
    st.fuel = Math.max(0, st.fuel - FLIGHT.fuelPerThrustSec * dt * fuelUse);
  }
  if (input.back && st.fuel > 0) {
    ax -= fx * accel * 0.5; ay -= fy * accel * 0.5; az -= fz * accel * 0.5;
    st.fuel = Math.max(0, st.fuel - FLIGHT.fuelPerThrustSec * 0.5 * dt * fuelUse);
  }
  st.strafing = 0;
  if (input.strafeL) { ax -= rx * FLIGHT.strafeAccel; az -= rz * FLIGHT.strafeAccel; st.strafing = -1; }
  if (input.strafeR) { ax += rx * FLIGHT.strafeAccel; az += rz * FLIGHT.strafeAccel; st.strafing = 1; }

  // Boost: limited meter, drains while held, regenerates otherwise.
  st.boosting = false;
  if (input.boost && st.boost > 1 && st.fuel > 0) {
    const b = FLIGHT.boostMultiplier;
    ax *= b; ay *= b; az *= b;
    st.boost = Math.max(0, st.boost - FLIGHT.boostDrain * dt);
    st.fuel = Math.max(0, st.fuel - FLIGHT.fuelPerBoostSec * dt * fuelUse);
    st.boosting = true;
  } else {
    st.boost = Math.min(st.boostMax, st.boost + FLIGHT.boostRegen * dt);
  }

  // Integrate + drag + speed cap.
  st.vel.x += ax * dt; st.vel.y += ay * dt; st.vel.z += az * dt;
  const dragK = Math.max(0, 1 - FLIGHT.drag * dt);
  st.vel.x *= dragK; st.vel.y *= dragK; st.vel.z *= dragK;
  const sp = Math.hypot(st.vel.x, st.vel.y, st.vel.z);
  const maxSp = FLIGHT.maxSpeed * ship.speed * eng * (st.boosting ? FLIGHT.boostMultiplier : 1);
  if (sp > maxSp) {
    const k = maxSp / sp;
    st.vel.x *= k; st.vel.y *= k; st.vel.z *= k;
  }
  st.pos.x += st.vel.x * dt;
  st.pos.y = clamp(st.pos.y + st.vel.y * dt, -30, 30);
  st.pos.z += st.vel.z * dt;
  st.speed = Math.hypot(st.vel.x, st.vel.y, st.vel.z);

  // Flight assist: gentle auto-level of velocity drift when no input.
  if (input.assist && !input.thrust && !input.back) {
    st.vel.x *= Math.max(0, 1 - 0.8 * dt);
    st.vel.z *= Math.max(0, 1 - 0.8 * dt);
  }
  return events;
}

// Keep the ship out of planets and the star. Returns a list of
// collisions {kind, name, damage} the game should apply.
export function collideWorld(st, sys, difficulty) {
  const hits = [];
  // Star: hard exclusion.
  const dStar = Math.hypot(st.pos.x, st.pos.y, st.pos.z);
  if (dStar < sys.star.size + 6) {
    pushOut(st, { x: 0, y: 0, z: 0 }, sys.star.size + 6);
    hits.push({ kind: 'star', name: 'Bintang', damage: 25 * difficulty.hullDamage });
  }
  for (const p of sys.planets) {
    const d = dist3(st.pos, p.pos);
    if (d < p.radius + 3) {
      pushOut(st, p.pos, p.radius + 3);
      hits.push({ kind: 'planet', name: p.name, damage: 12 * difficulty.hullDamage });
    }
  }
  for (const a of sys.asteroids) {
    if (a.ore <= 0) continue;
    const d = dist3(st.pos, a.pos);
    if (d < a.radius + 2.5) {
      pushOut(st, a.pos, a.radius + 2.5);
      hits.push({ kind: 'asteroid', name: 'Asteroid', damage: 6 * difficulty.hullDamage });
    }
  }
  return hits;
}

function pushOut(st, center, minDist) {
  let dx = st.pos.x - center.x, dy = st.pos.y - center.y, dz = st.pos.z - center.z;
  let d = Math.hypot(dx, dy, dz);
  if (d < 0.001) { dx = 0; dy = 1; dz = 0; d = 1; }
  const k = minDist / d;
  st.pos.x = center.x + dx * k;
  st.pos.y = center.y + dy * k;
  st.pos.z = center.z + dz * k;
  // Kill inward velocity so the ship does not stick.
  const vn = (st.vel.x * dx + st.vel.y * dy + st.vel.z * dz) / d;
  if (vn < 0) {
    st.vel.x -= vn * dx / d; st.vel.y -= vn * dy / d; st.vel.z -= vn * dz / d;
  }
}
