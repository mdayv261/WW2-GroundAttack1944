// Flight of shells, bullets, rockets and bombs: gravity, air drag and (for a rocket) motor thrust,
// integrated in small steps in world axes (+X east, +Y up, +Z south). Pure: no rendering (D3).
//
// Drag: a = rho v² Cd A / (2 m) against the motion. Cd = form × the drag curve below, a typical
// shape for a pointed projectile (flat below Mach 0.8, rising through the sound barrier, then
// falling slowly). Each round's form factor is fitted to its period firing table where one exists
// (src/weapons/weaponData.js, tests/weapons/ballistics.test.js).

import { atmosphere } from '../physics/atmosphere.js';
import { G0 } from '../core/units.js';
import { interpTable } from '../core/math3.js';

/** Drag coefficient against Mach for a pointed projectile, before the form factor (estimate: typical shape). */
export const DRAG_CURVE = [[0, 0.2], [0.7, 0.2], [0.85, 0.22], [0.95, 0.3], [1.05, 0.42], [1.2, 0.41], [1.5, 0.37], [2, 0.32], [2.5, 0.29], [3, 0.27]];

/** Deceleration per unit speed squared (1/m) for a projectile at height h (m) and speed v (m/s). */
export function dragFactor(round, h, v) {
  const air = atmosphere(h);
  const cd = round.form * interpTable(DRAG_CURVE, v / air.speedOfSound);
  return (air.density * cd * round.area) / (2 * round.mass);
}

/**
 * One step of a projectile p = { pos, vel, round, age } (SI, world axes). round: { mass, area,
 * form, thrust?: { accel (m/s², along the motion), burn (s) } }. Changes p in place.
 */
export function stepProjectile(p, dt) {
  const { vel } = p;
  const v = Math.hypot(vel.x, vel.y, vel.z) || 1e-9;
  let a = -dragFactor(p.round, p.pos.y, v) * v * v; // m/s² along the motion
  const t = p.round.thrust;
  if (t && p.age < t.burn) a += t.accel;
  vel.x += (a * vel.x / v) * dt;
  vel.y += (a * vel.y / v - G0) * dt;
  vel.z += (a * vel.z / v) * dt;
  p.pos.x += vel.x * dt;
  p.pos.y += vel.y * dt;
  p.pos.z += vel.z * dt;
  p.age += dt;
}

/**
 * Fire a round horizontally at muzzle velocity v0 from height h and fly it to horizontal range x:
 * { t (s), v (m/s), drop (m) }, or null if it falls short. For the firing-table checks.
 */
export function flyTo(round, v0, x, h = 0, dt = 1 / 2000) {
  const p = { pos: { x: 0, y: h, z: 0 }, vel: { x: v0, y: 0, z: 0 }, round, age: 0 };
  while (p.pos.x < x) {
    const before = { ...p.pos };
    const vBefore = Math.hypot(p.vel.x, p.vel.y);
    stepProjectile(p, dt);
    if (p.vel.x <= 1 || p.age > 60) return null;
    if (p.pos.x >= x) {
      const f = (x - before.x) / (p.pos.x - before.x);
      const y = before.y + (p.pos.y - before.y) * f;
      const v = vBefore + (Math.hypot(p.vel.x, p.vel.y) - vBefore) * f;
      return { t: p.age - dt * (1 - f), v, drop: h - y };
    }
  }
  return null;
}
