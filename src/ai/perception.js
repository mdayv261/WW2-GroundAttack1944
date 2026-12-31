// What an AI pilot sees (Phase 6; D63, D65): enemies ahead within visual range, behind only when he
// checks his six, and none hidden in the sun's glare unless they are close (how close depends on
// his awareness of the sun, by skill: "keep the sun behind you", S89). Also who is on his tail and
// whether a pass is head-on. Pure.

import { rotate, vec } from '../core/math3.js';
import { SUN } from '../world/sun.js';

/** Perception settings (design choices). */
export const SEE = Object.freeze({
  visualRange: 6000, // m
  frontCone: Math.cos((110 * Math.PI) / 180), // sees within 110° of the nose without turning his head
  sunCone: Math.cos((12 * Math.PI) / 180), // within 12° of the sun, an aircraft is lost in the glare
  threatRange: 1000, threatNose: Math.cos((25 * Math.PI) / 180), threatTail: Math.cos((70 * Math.PI) / 180),
  headOn: Math.cos((30 * Math.PI) / 180), headOnRange: [300, 2500], // nose to nose within 30° each, in this range
  bouncedRange: 1500, // m: a fighter-bomber seeing an enemy coming at him inside this drops his stores
});

const len = (x, y, z) => Math.hypot(x, y, z) || 1;
const nose = (q) => rotate(q, vec(1, 0, 0));

/** Distance (m) between two states. */
export const distance = (a, b) => Math.hypot(a.pos.x - b.pos.x, a.pos.y - b.pos.y, a.pos.z - b.pos.z);

/** Is `other` seen by `me`? Ahead (or anywhere while checking six) within range, not lost in the sun beyond sunRange. */
export function sees(meState, other, checking, sunRange = 1500, sun = SUN) {
  const dx = other.state.pos.x - meState.pos.x;
  const dy = other.state.pos.y - meState.pos.y;
  const dz = other.state.pos.z - meState.pos.z;
  const d = len(dx, dy, dz);
  if (d > SEE.visualRange) return false;
  if ((dx * sun.x + dy * sun.y + dz * sun.z) / d > SEE.sunCone && d > sunRange) return false;
  if (checking) return true;
  const n = nose(meState.q);
  return (n.x * dx + n.y * dy + n.z * dz) / d > SEE.frontCone;
}

/** Is `other` on `me`'s tail, nose on? */
export function threatens(meState, other) {
  const dx = meState.pos.x - other.state.pos.x;
  const dy = meState.pos.y - other.state.pos.y;
  const dz = meState.pos.z - other.state.pos.z;
  const d = len(dx, dy, dz);
  if (d > SEE.threatRange) return false;
  const theirs = nose(other.state.q);
  const mine = nose(meState.q);
  const pointing = (theirs.x * dx + theirs.y * dy + theirs.z * dz) / d;
  const behind = (mine.x * dx + mine.y * dy + mine.z * dz) / d; // they are behind me
  return pointing > SEE.threatNose && behind > SEE.threatTail;
}

/** Are the two nose to nose within the head-on range? */
export function headOn(a, b) {
  const dx = b.pos.x - a.pos.x;
  const dy = b.pos.y - a.pos.y;
  const dz = b.pos.z - a.pos.z;
  const d = len(dx, dy, dz);
  if (d < SEE.headOnRange[0] || d > SEE.headOnRange[1]) return false;
  const na = nose(a.q);
  const nb = nose(b.q);
  return (na.x * dx + na.y * dy + na.z * dz) / d > SEE.headOn && -(nb.x * dx + nb.y * dy + nb.z * dz) / d > SEE.headOn;
}

/** Is `target` in front of `me` (within 90° of the nose)? */
export function ahead(meState, target) {
  const n = nose(meState.q);
  return n.x * (target.pos.x - meState.pos.x) + n.y * (target.pos.y - meState.pos.y) + n.z * (target.pos.z - meState.pos.z) > 0;
}

/** Unit direction from a state to a point. */
export function toward(st, p) {
  const dx = p.x - st.pos.x;
  const dy = p.y - st.pos.y;
  const dz = p.z - st.pos.z;
  const n = len(dx, dy, dz);
  return vec(dx / n, dy / n, dz / n);
}

/** Is `other` coming at `me`: within range and its nose on me (any aspect)? A fighter-bomber's "bounced". */
export function comingAt(meState, other, range = SEE.bouncedRange) {
  const dx = meState.pos.x - other.state.pos.x;
  const dy = meState.pos.y - other.state.pos.y;
  const dz = meState.pos.z - other.state.pos.z;
  const d = len(dx, dy, dz);
  if (d > range) return false;
  const n = nose(other.state.q);
  return (n.x * dx + n.y * dy + n.z * dz) / d > SEE.threatNose;
}
