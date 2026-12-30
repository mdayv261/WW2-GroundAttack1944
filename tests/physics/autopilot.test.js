// Autopilot (D45): heading and height hold for every aircraft, at low and high speed.

import { describe, it, expect } from 'vitest';
import { AIRCRAFT } from '../../src/aircraft/index.js';
import { buildModel } from '../../src/physics/aircraftModel.js';
import { createFlightState, step } from '../../src/physics/flightModel.js';
import { levelTrim } from '../../src/physics/performance.js';
import { createControlInput } from '../../src/core/controlInput.js';
import { PHYSICS_STEP_S } from '../../src/core/constants.js';
import {
  createAutopilot, engageAutopilot, autopilotControls, pilotOverride, attitudeOf, angleDiff, AUTOPILOT,
} from '../../src/physics/autopilot.js';

/** Trimmed level flight at `speed` and `altitude`, then optionally disturbed. */
function startFlight(model, speed, altitude, throttle) {
  const trim = levelTrim(model, speed, altitude, model.mass.reference, throttle);
  const s = createFlightState(model, { altitude, speed, pitch: trim?.pitch ?? 0 });
  const c = createControlInput();
  c.throttle = throttle;
  c.pitch = trim?.elevator ?? 0;
  return { s, c };
}

/** Fly with the autopilot for `seconds`; returns the worst errors over the last `settle` seconds. */
function hold(model, s, c, ap, seconds, settle = 10) {
  const steps = Math.round(seconds / PHYSICS_STEP_S);
  let worstHeading = 0;
  let worstHeight = 0;
  let maxG = 0;
  for (let i = 0; i < steps && !s.crashed; i += 1) {
    step(model, s, autopilotControls(ap, s, c, PHYSICS_STEP_S), PHYSICS_STEP_S);
    maxG = Math.max(maxG, Math.abs(s.out.nz ?? 1));
    if (i * PHYSICS_STEP_S > seconds - settle) {
      worstHeading = Math.max(worstHeading, Math.abs(angleDiff(ap.heading, attitudeOf(s).heading)));
      worstHeight = Math.max(worstHeight, Math.abs(ap.height - s.pos.y));
    }
  }
  return { worstHeading, worstHeight, maxG, crashed: s.crashed };
}

describe('helpers', () => {
  it('wraps heading differences to -180..180', () => {
    expect(angleDiff(10, 350)).toBe(20);
    expect(angleDiff(350, 10)).toBe(-20);
    expect(angleDiff(180, 0)).toBe(-180);
  });
  it('a firm stick or rudder movement takes over; a joystick at rest does not', () => {
    expect(pilotOverride({ pitch: 0.02, roll: -0.03, yaw: 0 })).toBe(false);
    expect(pilotOverride({ pitch: 0, roll: AUTOPILOT.overrideStick + 0.05, yaw: 0 })).toBe(true);
    expect(pilotOverride({ pitch: 0, roll: 0, yaw: -0.5 })).toBe(true);
  });
});

describe.each(Object.keys(AIRCRAFT))('autopilot: %s', (id) => {
  const model = buildModel(AIRCRAFT[id]);

  it('refuses to switch on with the aircraft on the ground', () => {
    const s = createFlightState(model, { onGround: true });
    expect(engageAutopilot(createAutopilot(), s, createControlInput())).toBe(false);
  });

  for (const [speed, altitude] of [[110, 1000], [170, 4000]]) {
    it(`holds heading and height at ${speed} m/s, ${altitude} m`, () => {
      const { s, c } = startFlight(model, speed, altitude, 0.7);
      const ap = createAutopilot();
      expect(engageAutopilot(ap, s, c)).toBe(true);
      const r = hold(model, s, c, ap, 60);
      expect(r.crashed).toBe(false);
      expect(r.worstHeading).toBeLessThan(2);
      expect(r.worstHeight).toBeLessThan(20);
    });
  }

  it('levels out of a banked climb and settles on the heading and height it was switched on at', () => {
    const { s, c } = startFlight(model, 140, 2000, 0.8);
    // Roll into a climbing right turn by hand.
    const elevator = c.pitch;
    c.roll = 0.15; c.pitch += 0.05;
    for (let i = 0; i < 2 / PHYSICS_STEP_S; i += 1) step(model, s, c, PHYSICS_STEP_S);
    c.roll = 0; c.pitch = elevator;
    expect(attitudeOf(s).bank).toBeGreaterThan(15);
    const ap = createAutopilot();
    engageAutopilot(ap, s, createControlInput());
    const r = hold(model, s, c, ap, 90);
    expect(r.crashed).toBe(false);
    expect(r.maxG).toBeLessThan(AUTOPILOT.maxG + 0.5);
    expect(r.worstHeading).toBeLessThan(2);
    expect(r.worstHeight).toBeLessThan(20);
    expect(Math.abs(attitudeOf(s).bank)).toBeLessThan(3);
  });

  it('recovers from a steep bank without pulling more than about +2.5 g', () => {
    const { s, c } = startFlight(model, 140, 3000, 0.8);
    const elevator = c.pitch;
    c.roll = 0.4;
    for (let i = 0; i < 2.5 / PHYSICS_STEP_S && Math.abs(attitudeOf(s).bank) < 100; i += 1) step(model, s, c, PHYSICS_STEP_S);
    c.roll = 0; c.pitch = elevator;
    expect(Math.abs(attitudeOf(s).bank)).toBeGreaterThan(70);
    const ap = createAutopilot();
    engageAutopilot(ap, s, createControlInput());
    const r = hold(model, s, c, ap, 90);
    expect(r.crashed).toBe(false);
    expect(r.maxG).toBeLessThan(AUTOPILOT.maxG + 0.7);
    expect(r.worstHeading).toBeLessThan(2);
    expect(r.worstHeight).toBeLessThan(20);
  });
});
