// Flap speed limits and overspeed damage (D47). Each aircraft's flaps have a limiting indicated
// airspeed that falls as they go further down (data `flaps.speedLimits`: [angle, IAS] points,
// interpolated). Over the limit:
//   - up to `margin` over: a warning only;
//   - beyond that, damage builds, faster the further over (`buildSeconds` from none to torn away
//     at 10% over);
//   - at `jamAt` the bent flaps jam where they are and no longer answer the lever;
//   - at full damage one flap tears away: that wing loses its flap lift and the aircraft rolls
//     towards it, and the torn structure adds drag. Repaired only by a restart.
// The P-47D-30's blow-up flaps (S17) are pushed back by the airflow above a set speed, which keeps
// them inside their limit. Pure physics: no page code (D3).

import { clamp } from '../core/math3.js';

const REFERENCE_OVERSPEED = 0.1; // `buildSeconds` is the time to full damage at 10% over the limit
const FLAPS_DOWN = 0.02; // share of full travel below which the flaps count as up

export function createFlapDamage() {
  // level: 0..1; over: how far over the limit now (fraction, 0 when within it); torn: 'left' | 'right' | null
  return { level: 0, over: 0, jammed: false, torn: null, events: 0 };
}

/** Limiting indicated airspeed (m/s) with the flaps at `angle` (rad), from the aircraft's [angle, IAS] points. */
export function flapLimit(flaps, angle) {
  const pts = flaps.speedLimits;
  if (angle <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i += 1) {
    if (angle <= pts[i][0]) {
      const t = (angle - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]);
      return pts[i - 1][1] + t * (pts[i][1] - pts[i - 1][1]);
    }
  }
  return pts[pts.length - 1][1];
}

/**
 * Blow-up flaps (P-47D-30, S17): the largest angle (rad) the airflow lets the flaps hold at indicated
 * airspeed `ias`, or the full angle for flaps without the feature.
 */
export function blowUpAngle(flaps, ias) {
  const b = flaps.blowUp;
  if (!b) return flaps.maxAngle;
  if (ias <= b.fullTo) return flaps.maxAngle;
  const perMs = (flaps.maxAngle - b.angleAt) / (b.at - b.fullTo);
  return clamp(flaps.maxAngle - perMs * (ias - b.fullTo), 0, flaps.maxAngle);
}

/** Where the flaps are driven this step (share of full travel): the lever, unless jammed or blown back. */
export function flapTarget(model, state, lever) {
  if (state.flapDamage.jammed) return state.flaps;
  const ias = state.out.ias ?? 0;
  return Math.min(clamp(lever, 0, 1), blowUpAngle(model.flaps, ias) / model.flaps.maxAngle);
}

/**
 * Advance the damage by dt at the present flap position and indicated airspeed. Returns the damage
 * state; `events` counts each new stage (jammed, torn) so the display can announce it.
 */
export function updateFlapDamage(model, state, dt) {
  const d = state.flapDamage;
  const D = model.flapDamage;
  const ias = state.out.ias ?? 0;
  if (state.flaps < FLAPS_DOWN || d.torn) {
    d.over = 0;
    return d;
  }
  const limit = flapLimit(model.flaps, state.flaps * model.flaps.maxAngle);
  d.over = Math.max(0, ias / limit - 1);
  const beyond = d.over - D.margin;
  if (beyond > 0) {
    const rate = beyond / (REFERENCE_OVERSPEED - D.margin) / D.buildSeconds;
    d.level = Math.min(1, d.level + rate * dt);
    if (!d.jammed && d.level >= D.jamAt) { d.jammed = true; d.events += 1; }
    if (d.level >= 1) {
      // The flap on the side meeting the faster air (sideslip) goes first; the right one if level.
      d.torn = (state.out.beta ?? 0) < 0 ? 'left' : 'right';
      d.jammed = true;
      d.events += 1;
    }
  }
  return d;
}

/** Flap share (0..1) on each wing, for lift: a torn flap carries nothing. */
export function flapSides(state) {
  const t = state.flapDamage?.torn;
  return { left: t === 'left' ? 0 : state.flaps, right: t === 'right' ? 0 : state.flaps };
}
