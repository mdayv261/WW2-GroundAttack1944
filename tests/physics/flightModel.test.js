// Time-stepped handling checks of the flight model at 120 Hz: trimmed flight, stall, spin and
// recovery, torque swing, compressibility and dive flaps, and g limits.

import { describe, it, expect } from 'vitest';
import { AIRCRAFT } from '../../src/aircraft/index.js';
import { buildModel } from '../../src/physics/aircraftModel.js';
import { createFlightState, step, computeForces } from '../../src/physics/flightModel.js';
import { levelTrim } from '../../src/physics/performance.js';
import { checkStructure, PILOT_LIMITS } from '../../src/physics/structure.js';
import { createControlInput } from '../../src/core/controlInput.js';
import { rotate, vec } from '../../src/core/math3.js';
import { PHYSICS_STEP_S } from '../../src/core/constants.js';

const DEG = 180 / Math.PI;
const bank = (s) => Math.asin(-rotate(s.q, vec(0, 0, 1)).y) * DEG;

function fly(model, state, controls, seconds, each) {
  const steps = Math.round(seconds / PHYSICS_STEP_S);
  for (let i = 0; i < steps; i += 1) {
    if (each) each(i * PHYSICS_STEP_S, controls, state);
    step(model, state, controls, PHYSICS_STEP_S);
  }
  return state;
}

describe.each(Object.keys(AIRCRAFT))('handling: %s', (id) => {
  const model = buildModel(AIRCRAFT[id]);

  it('flies trimmed and hands-off for 10 s without diverging', () => {
    const trim = levelTrim(model, 120, 3000, model.mass.reference, 0.6);
    expect(trim).not.toBeNull();
    const s = createFlightState(model, { altitude: 3000, speed: 120, pitch: trim.pitch });
    const c = createControlInput();
    c.throttle = 0.6;
    c.pitch = trim.elevator;
    fly(model, s, c, 10);
    expect(Math.abs(s.pos.y - 3000)).toBeLessThan(150);
    expect(Math.abs(bank(s))).toBeLessThan(30);
    expect(s.out.speed).toBeGreaterThan(100);
    expect(s.out.speed).toBeLessThan(140);
  });

  // Propellers all turning one way leave a twist in the airflow and the torque, so a wing drops at
  // the stall. Counter-rotating propellers (P-38) and jets stall straight ahead: the P-38 manual's
  // "well controlled stall" with the ailerons still effective (S15), the Me 262's "stalls good,
  // with no tendency to spin" (S47).
  const turning = model.engines.reduce((sum, e) => sum + e.rotation, 0);
  it(turning !== 0 ? 'stalls with power off and full back stick: a wing drops'
    : 'stalls with power off and full back stick, straight ahead (S15, S47)', () => {
    const s = createFlightState(model, { altitude: 4000, speed: 90, pitch: 0.05 });
    const c = createControlInput();
    c.throttle = 0;
    let maxRoll = 0;
    let stalled = 0;
    fly(model, s, c, turning !== 0 ? 8 : 12, (t, ctl, st) => {
      ctl.pitch = Math.min(1, t / 3);
      maxRoll = Math.max(maxRoll, Math.abs(st.omega.x) * DEG);
      stalled = Math.max(stalled, st.out.stalled ?? 0);
    });
    if (turning !== 0) {
      expect(stalled).toBeGreaterThan(0.5);
      expect(maxRoll).toBeGreaterThan(30);
    } else {
      expect(stalled).toBeGreaterThan(0.3);
      expect(maxRoll).toBeLessThan(30);
    }
  });

  it('spins with full back stick and rudder, and recovers with opposite rudder and stick forward', () => {
    const s = createFlightState(model, { altitude: 6000, speed: 90, pitch: 0.05 });
    const c = createControlInput();
    c.throttle = 0;
    let spinYaw = 0;
    fly(model, s, c, 14, (t, ctl, st) => {
      ctl.pitch = t < 3 ? t / 3 : 1;
      ctl.yaw = t >= 4 ? 1 : 0;
      if (t > 8) spinYaw = Math.max(spinYaw, Math.abs(st.omega.y) * DEG);
    });
    expect(spinYaw).toBeGreaterThan(40); // autorotation: about one turn in 9 s or faster (no sourced spin rate; D46)
    let unstalledSince = null;
    // Standard recovery: full opposite rudder and stick forward until the rotation stops, then
    // centralise the controls (holding the stick forward would push it into a negative stall).
    // "Opposite" means against the rotation actually happening: a positive yaw rate turns the
    // nose left, which right rudder (+1) stops.
    let rotating = true;
    fly(model, s, c, 12, (t, ctl, st) => {
      if (t > 1 && Math.abs(st.omega.y) * DEG < 15) rotating = false;
      ctl.yaw = rotating ? Math.sign(st.omega.y) : 0;
      ctl.pitch = rotating ? -0.6 : 0;
      if ((st.out.stalled ?? 1) < 0.1) unstalledSince ??= t;
      else unstalledSince = null;
    });
    // Recovered: the wing has flown unstalled for at least 3 s and the aircraft is gaining speed
    // in the dive (the pull-out itself is the pilot's job).
    expect(unstalledSince).not.toBeNull();
    expect(unstalledSince).toBeLessThan(9);
    expect(s.out.speed).toBeGreaterThan(70);
    expect(s.crashed).toBe(false);
  });

  it(turning !== 0 ? 'swings left at low speed and full power (clockwise propeller seen from behind)'
    : 'does not swing at low speed and full power (counter-rotating propellers, or jets)', () => {
    const s = createFlightState(model, { altitude: 2000, speed: 60, pitch: 0.1 });
    const c = createControlInput();
    c.throttle = 1;
    fly(model, s, c, 3);
    if (turning !== 0) expect(bank(s)).toBeLessThan(0);
    else expect(Math.abs(bank(s))).toBeLessThan(1);
  });
});

describe('compressibility and dive-recovery flaps (P-47D-30)', () => {
  const model = buildModel(AIRCRAFT.p47d30);
  const momentAt = (mach, diveFlaps) => {
    const h = 7000;
    const s = createFlightState(model, { altitude: h, speed: mach * 312.3, pitch: -0.5 });
    const c = createControlInput();
    c.diveFlaps = diveFlaps;
    return computeForces(model, s, c, 0).moment.z;
  };
  it('tucks the nose down above the critical Mach number', () => {
    const tuck = (m) => momentAt(m, false) - momentAt(0.6, false) * (m / 0.6) ** 2;
    expect(tuck(0.8)).toBeLessThan(0);
  });
  it('the dive-recovery flaps remove most of the tuck', () => {
    const extra = momentAt(0.8, true) - momentAt(0.8, false);
    expect(extra).toBeGreaterThan(0); // nose-up relative to flaps in
  });
});

describe('g limits (D15)', () => {
  const model = buildModel(AIRCRAFT.fw190a8);
  it('overstresses past the design load and breaks past the break-up load', () => {
    const s = createFlightState(model);
    checkStructure(model, s, 5);
    expect(s.structure.overstressed).toBe(false);
    checkStructure(model, s, 7);
    expect(s.structure.overstressed).toBe(true);
    expect(s.structure.broken).toBe(false);
    checkStructure(model, s, 14);
    expect(s.structure.broken).toBe(true);
  });
  it('reports the pilot blacked out from +6 g, past G-LOC above +6.7 g, redded out at -3 g and incapacitated beyond', () => {
    const s = createFlightState(model);
    checkStructure(model, s, 6.3);
    expect(s.structure.pilot).toBe('blackout');
    checkStructure(model, s, 7);
    expect(s.structure.pilot).toBe('gloc');
    checkStructure(model, s, -3);
    expect(s.structure.pilot).toBe('redout');
    checkStructure(model, s, -3.5);
    expect(s.structure.pilot).toBe('incapacitated');
    checkStructure(model, s, 1);
    expect(s.structure.pilot).toBe('normal');
  });
  it('a sustained hard pull knocks the pilot out, and the aircraft then ignores the stick (D44)', () => {
    const s = createFlightState(model, { altitude: 2000, speed: 230 });
    const c = createControlInput();
    c.throttle = 1;
    // A hard sustained pull: the stick eased back to 20% of its travel, about +8 to +10 g at this speed.
    let peak = 0;
    fly(model, s, c, 5, (t, ctl, st) => {
      peak = Math.max(peak, st.out.nz ?? 0);
      ctl.pitch = Math.min(0.2, 0.2 * t);
    });
    expect(s.structure.broken).toBe(false);
    expect(peak).toBeGreaterThan(PILOT_LIMITS.gLoc);
    expect(s.pilot.out).toBe('gloc');
    expect(s.out.nz).toBeLessThan(PILOT_LIMITS.gLoc); // hands off, the aircraft has eased the pull itself
    // Out cold: back stick now does exactly what a released stick does.
    const a = structuredClone(s);
    const b = structuredClone(s);
    step(model, a, c, PHYSICS_STEP_S);
    step(model, b, { ...c, pitch: 0 }, PHYSICS_STEP_S);
    expect(a.omega).toEqual(b.omega);
  });
});
