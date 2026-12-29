// Flying on one engine: the steady straight flight a pilot holds after an engine stops on a twin
// or the jet. Same force calculation as the flight (computeForces), like the other validation
// solvers (performance.js).
//
// With one engine dead, the live engine's thrust and the dead one's drag yaw the aircraft towards
// the dead engine. The pilot holds the heading with rudder, keeps a small bank towards the live
// engine (5°, the usual technique and the standard test condition) and uses aileron against the
// roll. The solver finds the attitude, sideslip, elevator, rudder and aileron that balance every
// force and moment. From that:
//   - climb on one engine: spare thrust × speed ÷ weight;
//   - minimum control speed: the lowest speed at which full rudder (or full aileron) still holds
//     the heading. Below it the aircraft yaws and rolls towards the dead engine.

import { vec, rotate, qFromHeadingPitchBank, dot } from '../core/math3.js';
import { G0, UNIT } from '../core/units.js';
import { createFlightState, computeForces } from './flightModel.js';
import { createControlInput, POWER } from '../core/controlInput.js';
import { stallSpeed } from './performance.js';
import { atmosphere, SEA_LEVEL } from './atmosphere.js';

/** The standard bank towards the live engine (rad). */
export const LIVE_ENGINE_BANK = 5 * UNIT.DEG;

/** Controls with engine `dead` stopped (feathered or windmilling) and the other at `throttle` (default full). */
export function engineOutControls(model, dead, feathered, setting, throttle = 1) {
  const c = createControlInput();
  c.throttle = throttle;
  c.powerLevel = setting === 'boost' ? POWER.BOOST : setting === 'emergency' ? POWER.EMERGENCY : POWER.NORMAL;
  c.engines = model.engines.map((_, i) => ({ throttle, run: i !== dead, feather: i === dead && feathered, start: 0 }));
  return c;
}

/** Solve A x = b (small dense system) by Gaussian elimination with pivoting. */
function solveLinear(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let k = 0; k < n; k += 1) {
    let p = k;
    for (let i = k + 1; i < n; i += 1) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
    if (Math.abs(M[p][k]) < 1e-12) return null;
    [M[k], M[p]] = [M[p], M[k]];
    for (let i = k + 1; i < n; i += 1) {
      const f = M[i][k] / M[k][k];
      for (let j = k; j <= n; j += 1) M[i][j] -= f * M[k][j];
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i -= 1) {
    let s = M[i][n];
    for (let j = i + 1; j < n; j += 1) s -= M[i][j] * x[j];
    x[i] = s / M[i][i];
  }
  return x;
}

/**
 * Trim for straight flight at true speed V (m/s) and height h (m) with engine `dead` stopped.
 * opts: { dead (engine index, default 0 = left), feathered (default true), setting ('combat' |
 * 'emergency' | 'boost'), throttle (live engine, default 1), bank (rad towards the live engine, default 5°) }.
 * Returns { excess (N along the path), climb (m/s), rudder, aileron, elevator (stick units, -1..1
 * is full travel), sideslip (rad) } or null if no trim exists (stalled or diverged).
 */
export function engineOutTrim(model, V, h, mass, opts = {}) {
  const dead = opts.dead ?? 0;
  const live = model.engines.findIndex((_, i) => i !== dead);
  const towardsLive = Math.sign(model.engines[live].pos.z) || 1; // +1: live engine on the right
  const bank = towardsLive * (opts.bank ?? LIVE_ENGINE_BANK); // positive bank = right wing down
  const state = createFlightState(model, { altitude: h, speed: V, mass });
  const controls = engineOutControls(model, dead, opts.feathered ?? true, opts.setting ?? 'combat', opts.throttle ?? 1);
  const weight = mass * G0;

  // Unknowns: heading of the nose off the track (sideslip), pitch, elevator, rudder, aileron.
  const residuals = (x) => {
    state.q = qFromHeadingPitchBank(x[0], x[1], bank);
    state.vel = vec(0, 0, -V); // flying north, level
    state.omega = vec();
    controls.pitch = x[2];
    controls.yaw = x[3];
    controls.roll = x[4];
    const { force, moment } = computeForces(model, state, controls, 0);
    const f = rotate(state.q, force);
    const stalled = state.out.stalled > 0.02;
    return { r: [f.y - weight, f.x, moment.x, moment.y, moment.z], excess: dot(f, vec(0, 0, -1)), stalled };
  };
  let x = [0, 0.05, 0, 0, 0];
  for (let it = 0; it < 80; it += 1) {
    const res = residuals(x);
    if (res.stalled) return null;
    if (res.r.every((v) => Math.abs(v) < 1)) {
      return { excess: res.excess, climb: (res.excess * V) / weight, sideslip: x[0], elevator: x[2], rudder: x[3], aileron: x[4] };
    }
    const d = 1e-5;
    const J = res.r.map(() => new Array(5).fill(0));
    for (let j = 0; j < 5; j += 1) {
      const xp = [...x];
      xp[j] += d;
      const rp = residuals(xp).r;
      for (let i = 0; i < 5; i += 1) J[i][j] = (rp[i] - res.r[i]) / d;
    }
    const step = solveLinear(J, res.r.map((v) => -v));
    if (!step) return null;
    // Damped Newton: limit each step (attitudes 0.05 rad, controls 0.3 of full travel), since the
    // forces are far from linear in the sideslip.
    const limit = Math.max(Math.abs(step[0]) / 0.05, Math.abs(step[1]) / 0.05, ...step.slice(2).map((v) => Math.abs(v) / 0.3), 1);
    x = x.map((v, i) => v + step[i] / limit);
    if (Math.abs(x[0]) > 0.5 || x[1] > 0.5 || x[1] < -0.3 || x.slice(2).some((v) => Math.abs(v) > 5)) return null;
  }
  return null;
}

/** Climb rate (m/s) on one engine at speed V; null if it cannot be trimmed. */
export function engineOutClimb(model, V, h, mass, opts = {}) {
  return engineOutTrim(model, V, h, mass, opts)?.climb ?? null;
}

/** Best climb rate (m/s) on one engine and its speed, searching between lo and hi (m/s true). */
export function bestEngineOutClimb(model, h, mass, opts = {}, lo = 60, hi = 160) {
  let best = { rate: -Infinity, speed: null };
  for (let V = lo; V <= hi; V += 2) {
    const r = engineOutClimb(model, V, h, mass, opts);
    if (r !== null && r > best.rate) best = { rate: r, speed: V };
  }
  return best;
}

/**
 * Can the pilot hold straight flight at V? The controls stop at full travel, so past full rudder
 * (or aileron) no trim exists: the solver returns null.
 */
function controllable(model, V, h, mass, opts) {
  return engineOutTrim(model, V, h, mass, opts) !== null;
}

/**
 * Minimum control speed (m/s true; equal to indicated at sea level): dead engine windmilling, the
 * other at full power, 5° bank towards the live engine. Returns null if controllable at every speed
 * down to just above the stall (the limit is then the stall).
 */
export function minControlSpeed(model, h, mass, opts = {}) {
  const o = { feathered: false, ...opts };
  let hi = 150;
  if (!controllable(model, hi, h, mass, o)) return Infinity;
  let lo = 1.1 * stallSpeed(model, mass, 0) / Math.sqrt(atmosphere(h).density / SEA_LEVEL.density);
  if (controllable(model, lo, h, mass, o)) return null;
  for (let i = 0; i < 30 && hi - lo > 0.05; i += 1) {
    const mid = (lo + hi) / 2;
    if (controllable(model, mid, h, mass, o)) hi = mid; else lo = mid;
  }
  return (lo + hi) / 2;
}

/** Fastest level speed (m/s true) on one engine (feathered), or null. */
export function engineOutSpeed(model, h, mass, opts = {}) {
  const excess = (V) => engineOutTrim(model, V, h, mass, { feathered: true, ...opts })?.excess ?? -1;
  let lo = 1.3 * stallSpeed(model, mass, 0) / Math.sqrt(atmosphere(h).density / SEA_LEVEL.density);
  let hi = 280;
  if (excess(lo) <= 0) return null;
  for (let i = 0; i < 40 && hi - lo > 0.05; i += 1) {
    const mid = (lo + hi) / 2;
    if (excess(mid) > 0) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Lowest speed (m/s true) at which the aircraft can be flown on one engine: some power on the live
 * engine both keeps it straight (within full rudder) and holds height. This is the pilot's technique
 * in the P-38 manual (S15): "reduce power to gain directional control", then "as much power as you
 * can hold". opts as engineOutTrim; the dead engine is feathered unless opts.feathered is false.
 */
export function minSingleEngineSpeed(model, h, mass, opts = {}) {
  const o = { feathered: true, ...opts };
  const flyable = (V) => {
    // The most power the rudder can hold at this speed: from full power down in 5% steps (the 5° bank
    // towards the live engine is only right when that engine is pulling hard, so the scan starts there).
    for (let throttle = 1; throttle >= 0.3; throttle -= 0.05) {
      const t = engineOutTrim(model, V, h, mass, { ...o, throttle });
      if (t !== null) return t.climb >= 0;
    }
    return false;
  };
  for (let V = 1.05 * stallSpeed(model, mass, 0) / Math.sqrt(atmosphere(h).density / SEA_LEVEL.density); V < 150; V += 1) {
    if (flyable(V)) return V;
  }
  return null;
}
