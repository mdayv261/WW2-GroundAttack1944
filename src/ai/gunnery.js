// Air-to-air gunnery for an AI pilot (Phase 6; D63): where to point the aircraft so its rounds meet
// the target (the target's motion relative to the shooter over the rounds' time of flight, from the
// firing table, and their drop), and when to fire (within the skill's range, the nose close enough
// to the aim point). The aim wanders by the skill's error, as a pilot's judgement of deflection. Pure.

import { unwrap } from '../aircraft/common.js';
import { GUNS, roundOf } from '../weapons/weaponData.js';
import { firingTable, lookUp } from '../weapons/firingTable.js';
import { rotate, vec } from '../core/math3.js';

const GUN = unwrap(GUNS);
/** Nose within this angle (rad, 2°) of the aim point, plus the skill's error, before firing (design choice). */
export const FIRE_CONE = 0.035;
/** m: at longer range the cone narrows to this width at the target, about a wingspan (D65). */
export const FIRE_WIDTH = 8;

const table = (type) => firingTable(`gun:${type}`, roundOf(GUN[type], 'gun'), GUN[type].velocity, 1200);

/** The main gun type of an armament (the most guns), for its firing table. */
export function mainGun(arm) {
  const count = {};
  for (const g of arm.guns) count[g.type] = (count[g.type] ?? 0) + 1;
  return Object.entries(count).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'browning50';
}

/**
 * Where to point to hit a target. lead (0..1): the share of the needed deflection the pilot pulls.
 * Returns { dir (world unit vector from the shooter), range (m), t (s) }.
 */
export function aimAt(shooter, target, gunType, lead = 1) {
  const rows = table(gunType);
  const dx0 = target.pos.x - shooter.pos.x;
  const dy0 = target.pos.y - shooter.pos.y;
  const dz0 = target.pos.z - shooter.pos.z;
  const range = Math.hypot(dx0, dy0, dz0);
  const rel = { x: target.vel.x - shooter.vel.x, y: target.vel.y - shooter.vel.y, z: target.vel.z - shooter.vel.z };
  let { t, drop } = lookUp(rows, range);
  let ax = dx0;
  let ay = dy0;
  let az = dz0;
  for (let k = 0; k < 3; k += 1) {
    ax = dx0 + rel.x * t * lead;
    ay = dy0 + rel.y * t * lead + drop;
    az = dz0 + rel.z * t * lead;
    ({ t, drop } = lookUp(rows, Math.hypot(ax, ay, az)));
  }
  const n = Math.hypot(ax, ay, az) || 1;
  return { dir: vec(ax / n, ay / n, az / n), range, t };
}

/** Should the pilot fire? The nose (body X) within the cone of the aim direction, inside fire range. */
export function shouldFire(shooterState, aim, fireRange, error, width = FIRE_WIDTH) {
  if (aim.range > fireRange) return false;
  const nose = rotate(shooterState.q, vec(1, 0, 0));
  const c = nose.x * aim.dir.x + nose.y * aim.dir.y + nose.z * aim.dir.z;
  return Math.acos(Math.min(1, c)) < Math.min(FIRE_CONE, Math.atan(width / Math.max(1, aim.range))) + error;
}
