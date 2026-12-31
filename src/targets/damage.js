// How weapons damage ground targets (Phase 5 part B; D58). Pure.
//   - A round that hits is checked against the armour of the face it strikes, thicker as the hit
//     grows more oblique; if it gets through, its energy (motion plus any explosive filling) counts
//     against the target's toughness. Rounds that do not get through do nothing.
//   - A burst (bomb or rocket) damages everything near it by the scaled distance Z = d / W^(1/3)
//     against each target's kill and damage distances.
// A target's health runs from 1 (intact) to 0 (destroyed); below 0.5 it is damaged.

import { unwrap } from '../aircraft/common.js';
import { TARGET_TYPES, OWN_BLAST, FILLING_ENERGY } from './targetTypes.js';

const TYPES = unwrap(TARGET_TYPES);
const FILL_J = unwrap(FILLING_ENERGY);
const OWN = unwrap(OWN_BLAST);
/** Most health a charge below a target's minimum filling can take off it (estimate). */
const SMALL_CHARGE_CAP = 0.15;
/** Rounds of this calibre (m) and above are cannon shells; 25 mm and above count as 30 mm (D59). */
const CANNON_CALIBRE = 0.019;
const HEAVY_CANNON_CALIBRE = 0.025;
/** Steepest obliquity counted (rad): beyond it a round glances off. */
const MAX_OBLIQUITY = 1.3;

/** A target in the world: type, centre of its base (m), heading (rad, as the aircraft's), and its state. */
export function createTarget(type, x, y, z, heading, extra = {}) {
  const def = TYPES[type];
  const [l, w, h] = def.size;
  return { id: 0, type, def, name: def.name, pos: { x, y, z }, heading, size: { l: extra.length ?? l, w: extra.width ?? w, h: extra.height ?? h }, health: 1, state: 'intact', ...extra };
}

/** Armour penetration (mm) of a round after `range` m, from its [[range, mm], ...] table (clamped at the ends). */
export function penetrationAt(table, range) {
  if (!table?.length) return 0;
  if (range <= table[0][0]) return table[0][1];
  for (let k = 1; k < table.length; k += 1) {
    if (range <= table[k][0]) {
      const [r0, p0] = table[k - 1];
      const [r1, p1] = table[k];
      return p0 + ((p1 - p0) * (range - r0)) / (r1 - r0);
    }
  }
  return table[table.length - 1][1];
}

/** The face a target-local outward normal { along, up, across } belongs to. */
export function faceOf(n) {
  if (Math.abs(n.up) > 0.5) return 'top';
  if (Math.abs(n.along) > Math.abs(n.across)) return n.along > 0 ? 'front' : 'rear';
  return 'side';
}

/**
 * A round strikes a target. hit: { normal (target-local outward unit normal), cosIncidence (cos of
 * the angle between the round's path and the normal) }; round: { mass, filling, penetration
 * table, speed (m/s at impact), range (m flown), calibre (m) }. Returns { penetrated, face, damage (health lost) }.
 * A tank that counts cannon hits (D59) loses a share of its health to every cannon shell, whatever its armour.
 */
export function roundHit(target, hit, round) {
  const face = faceOf(hit.normal);
  const hits = target.def.cannonHits;
  if (hits && (round.calibre ?? 0) >= CANNON_CALIBRE) {
    return { penetrated: true, face, damage: 1 / (round.calibre >= HEAVY_CANNON_CALIBRE ? hits.cannon30 : hits.cannon20) };
  }
  const armour = target.def.armour[face] ?? 0;
  const obliquity = Math.acos(Math.min(1, Math.abs(hit.cosIncidence)));
  let penetrated = armour <= 0;
  if (!penetrated && obliquity < MAX_OBLIQUITY) {
    penetrated = penetrationAt(round.penetration, round.range) >= armour / Math.cos(obliquity);
  }
  if (!penetrated) return { penetrated, face, damage: 0 };
  const energy = 0.5 * round.mass * round.speed * round.speed + (round.filling ?? 0) * FILL_J;
  return { penetrated, face, damage: energy / target.def.toughness };
}

/** Health lost (0..1) to a burst of `filling` kg at distance d (m), by the scaled kill and damage distances. */
export function blastLoss(blast, d, filling) {
  if (filling <= 0) return 0;
  const z = d / Math.cbrt(filling);
  // A target that needs a big charge (a bridge) only takes light damage from small ones.
  const cap = blast.minFilling && filling < blast.minFilling ? SMALL_CHARGE_CAP : 1;
  if (z <= blast.kill) return cap;
  if (z >= blast.damage) return 0;
  return Math.min(cap, 0.6 * (blast.damage - z) / (blast.damage - blast.kill)); // short of a kill, at most 0.6
}

/** Take health off a target; returns its new state when that changes (damaged or destroyed), else null. */
export function applyLoss(target, loss) {
  if (target.state === 'destroyed' || loss <= 0) return null;
  const before = target.state;
  target.health = Math.max(0, target.health - loss);
  if (target.health < 1e-9) target.health = 0; // three thirds make a whole
  target.state = target.health <= 0 ? 'destroyed' : target.health < 0.5 ? 'damaged' : 'intact';
  return target.state !== before ? target.state : null;
}

/** Distance (m) from a point to the nearest point of a target's box. */
export function distanceToTarget(t, x, y, z) {
  const dx = x - t.pos.x;
  const dz = z - t.pos.z;
  const ux = Math.sin(t.heading);
  const uz = -Math.cos(t.heading);
  const along = dx * ux + dz * uz;
  const across = -dx * uz + dz * ux;
  const a = Math.max(0, Math.abs(along) - t.size.l / 2);
  const c = Math.max(0, Math.abs(across) - t.size.w / 2);
  const u = y < t.pos.y ? t.pos.y - y : Math.max(0, y - t.pos.y - t.size.h);
  return Math.hypot(a, c, u);
}

/** A burst near the player's own aircraft: 'destroyed', 'damaged' (with the share of damage) or null. */
export function ownBlast(d, filling) {
  if (filling <= 0) return null;
  const z = d / Math.cbrt(filling);
  if (z <= OWN.kill) return { result: 'destroyed', share: 1 };
  if (z < OWN.damage) return { result: 'damaged', share: (OWN.damage - z) / (OWN.damage - OWN.kill) };
  return null;
}
