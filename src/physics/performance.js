// Steady-flight performance solver, used to check the flight model against sourced figures.
// It uses exactly the same force calculation as the flight (computeForces), so the validation
// tests the real model, not a separate formula.
//
//   level speed:  the fastest speed at which thrust balances drag in level, trimmed flight;
//   climb rate:   spare thrust × speed ÷ weight, at the best climb speed;
//   time to height: adds up the climb in 100 m steps;
//   ceiling:      the height where the best climb rate falls to 100 ft/min;
//   stall speed:  the 1 g speed at the wing's maximum lift (equivalent airspeed).

import { vec, rotate, qFromHeadingPitchBank, dot } from '../core/math3.js';
import { G0, UNIT } from '../core/units.js';
import { atmosphere, SEA_LEVEL } from './atmosphere.js';
import { createFlightState, computeForces } from './flightModel.js';
import { createControlInput, POWER } from '../core/controlInput.js';

const CEILING_CLIMB = 100 * UNIT.FPM; // service ceiling definition, 100 ft/min
const DOWNWASH_PASSES = 3; // passes to settle the tail's downwash on the wing's lift in a trim

function controlsFor(setting, cooling) {
  const c = createControlInput();
  c.throttle = 1;
  c.coolingFlaps = cooling;
  c.powerLevel = setting === 'boost' ? POWER.BOOST : setting === 'emergency' ? POWER.EMERGENCY : POWER.NORMAL;
  return c;
}

/**
 * Trim the aircraft in level flight at true speed V and height h: find the pitch attitude and
 * elevator that balance lift with weight and zero the pitching moment. Climbs are flown with the
 * radiator or cowl flaps open (cooling = 1), level speeds with them closed. Returns the excess thrust
 * (N, along the flight path) or null if no trim exists (too slow: the wing has stalled).
 */
export function trimLevel(model, V, h, mass, setting = 'combat', stores = [], cooling = 0, detail = false, throttle = 1) {
  const state = createFlightState(model, { altitude: h, speed: V, mass, stores });
  const controls = controlsFor(setting, cooling);
  controls.throttle = throttle;
  const weight = mass * G0;
  let theta = 0.05;
  let elev = 0;
  for (let i = 0; i < 40; i += 1) {
    const res = residuals(model, state, controls, V, theta, elev, weight);
    if (Math.abs(res.lift) < 1 && Math.abs(res.moment) < 1) return detail ? { excess: res.excess, elevator: elev, pitch: theta } : res.excess;
    // Numerical Jacobian, 2 × 2 Newton step.
    const d = 1e-4;
    const a = residuals(model, state, controls, V, theta + d, elev, weight);
    const b = residuals(model, state, controls, V, theta, elev + d, weight);
    const j11 = (a.lift - res.lift) / d;
    const j12 = (b.lift - res.lift) / d;
    const j21 = (a.moment - res.moment) / d;
    const j22 = (b.moment - res.moment) / d;
    const det = j11 * j22 - j12 * j21;
    if (Math.abs(det) < 1e-9) return null;
    theta -= (res.lift * j22 - res.moment * j12) / det;
    elev -= (j11 * res.moment - j21 * res.lift) / det;
    if (theta > 0.5 || theta < -0.3 || Math.abs(elev) > 3) return null;
  }
  return null;
}

function residuals(model, state, controls, V, theta, elev, weight) {
  state.q = qFromHeadingPitchBank(0, theta, 0);
  state.vel = vec(0, 0, -V); // heading north, level
  state.omega = vec();
  controls.pitch = elev;
  // The downwash at the tail follows the wing's lift: settle it before reading the forces.
  for (let k = 0; k < DOWNWASH_PASSES; k += 1) state.wingCl = computeForces(model, state, controls, 0).wingCl;
  const { force, moment } = computeForces(model, state, controls, 0);
  const fWorld = rotate(state.q, force);
  if (state.out.stalled > 0.02) return { lift: 1e9, moment: 1e9, excess: 0 };
  return { lift: fWorld.y - weight, moment: moment.z, excess: dot(fWorld, vec(0, 0, -1)) };
}

/**
 * Elevator (stick, -1..1) and pitch attitude for level flight at speed V and height h with the
 * given throttle. Used to start an air start trimmed. Returns null if no trim exists.
 */
export function levelTrim(model, V, h, mass, throttle) {
  return trimLevel(model, V, h, mass, 'combat', [], 0, true, throttle);
}

/** Bisection on x in [lo, hi] for the root of f, which changes sign across the range; `rising` if f grows with x. */
function bisect(f, lo, hi, rising, steps = 40) {
  for (let i = 0; i < steps; i += 1) {
    const mid = (lo + hi) / 2;
    if ((f(mid) < 0) === rising) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * The aircraft's cruise rigging condition (D46): level flight at the pitch-rigging height, either at the
 * rigging indicated speed with the throttle that holds it level, or (a jet) at the cruise rpm and the
 * speed that rpm holds level. Returns { V (m/s true), h, throttle }, or null if it cannot fly level there.
 */
export function cruiseCondition(model) {
  const rig = model.pitchRigging;
  const h = rig.height;
  const mass = model.mass.reference;
  if (model.jet && rig.rpm) {
    const e = model.engine;
    const throttle = (rig.rpm - e.idleRpm) / (e.maxRpm - e.idleRpm);
    const excess = (V) => trimLevel(model, V, h, mass, 'combat', [], 0, false, throttle) ?? -1e9;
    const V = bisect(excess, 1.3 * stallSpeed(model, mass) / Math.sqrt(atmosphere(h).density / SEA_LEVEL.density), 320, false);
    return { V, h, throttle };
  }
  const V = rig.ias / Math.sqrt(atmosphere(h).density / SEA_LEVEL.density);
  const excess = (throttle) => trimLevel(model, V, h, mass, 'combat', [], 0, false, throttle) ?? -1e9;
  if (excess(1) < 0) return null;
  return { V, h, throttle: bisect(excess, 0, 1, true) };
}

/** Stick position (-1..1) needed for level flight at the cruise rigging condition; 0 once rigged (D46). */
export function cruiseTrim(model) {
  const c = cruiseCondition(model);
  if (!c) return null;
  return { ...c, ...levelTrim(model, c.V, c.h, model.mass.reference, c.throttle) };
}

/** Fastest level speed (m/s true) at height h, or null. */
export function levelSpeed(model, h, mass, setting = 'combat', stores = []) {
  let lo = 120;
  let hi = 300;
  const excess = (V) => trimLevel(model, V, h, mass, setting, stores);
  if ((excess(lo) ?? -1) <= 0) return null;
  for (let i = 0; i < 50 && hi - lo > 0.01; i += 1) {
    const mid = (lo + hi) / 2;
    const e = excess(mid);
    if (e !== null && e > 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Best climb rate (m/s) and its speed at height h. */
export function bestClimb(model, h, mass, setting = 'combat', stores = []) {
  const weight = mass * G0;
  const rate = (V) => {
    const e = trimLevel(model, V, h, mass, setting, stores, 1);
    return e === null ? -Infinity : (e * V) / weight;
  };
  // Golden-section search over speed.
  let a = 60;
  let b = 200;
  const k = (Math.sqrt(5) - 1) / 2;
  let c = b - k * (b - a);
  let d = a + k * (b - a);
  let fc = rate(c);
  let fd = rate(d);
  for (let i = 0; i < 40; i += 1) {
    if (fc > fd) { b = d; d = c; fd = fc; c = b - k * (b - a); fc = rate(c); }
    else { a = c; c = d; fc = fd; d = a + k * (b - a); fd = rate(d); }
  }
  return { rate: Math.max(fc, fd), speed: (a + b) / 2 };
}

/** Seconds to climb from sea level to height H at best climb speed. */
export function timeToHeight(model, H, mass, setting = 'combat', stepM = 100, stores = []) {
  let t = 0;
  for (let h = 0; h < H; h += stepM) {
    const r = bestClimb(model, h + stepM / 2, mass, setting, stores).rate;
    if (r <= 0) return Infinity;
    t += Math.min(stepM, H - h) / r;
  }
  return t;
}

/** Service ceiling (m): where the best climb falls to 100 ft/min. */
export function serviceCeiling(model, mass, setting = 'combat', stores = []) {
  let lo = 0;
  let hi = 15000;
  for (let i = 0; i < 30 && hi - lo > 10; i += 1) {
    const mid = (lo + hi) / 2;
    if (bestClimb(model, mid, mass, setting, stores).rate > CEILING_CLIMB) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** 1 g stall speed (m/s equivalent airspeed) with flaps 0..1 down (and automatic slats open). */
export function stallSpeed(model, mass, flaps = 0) {
  const clMax = model.surfaces.wingLeft.clMax + flaps * model.flaps.clMaxAdd + (model.slats?.clMaxAdd ?? 0); // slats open near the stall
  return Math.sqrt((2 * mass * G0) / (SEA_LEVEL.density * model.wingArea * clMax));
}

export { atmosphere };
