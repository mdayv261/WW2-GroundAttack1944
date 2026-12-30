// Pitch rigging, static margin, flap stops and the trim display (D46).

import { describe, it, expect } from 'vitest';
import { AIRCRAFT } from '../../src/aircraft/index.js';
import { buildModel } from '../../src/physics/aircraftModel.js';
import { createFlightState, computeForces } from '../../src/physics/flightModel.js';
import { cruiseCondition, cruiseTrim, levelTrim } from '../../src/physics/performance.js';
import { atmosphere } from '../../src/physics/atmosphere.js';
import { createControlInput } from '../../src/core/controlInput.js';
import { applyAction, nextFlapStop } from '../../src/input/actions.js';
import { trimDegrees } from '../../src/ui/debugOverlay.js';
import { qFromHeadingPitchBank, vec } from '../../src/core/math3.js';
import { UNIT } from '../../src/core/units.js';

const DEG = 180 / Math.PI;

/** Stick-fixed static margin (fraction of the mean chord): -dCm/dCL, with the downwash settled at each angle. */
function staticMargin(model, V = 120, h = 3000) {
  const s = createFlightState(model, { altitude: h, speed: V });
  const c = createControlInput();
  c.throttle = 0.5;
  const at = (a) => {
    s.q = qFromHeadingPitchBank(0, a, 0);
    s.vel = vec(0, 0, -V);
    s.omega = vec();
    let r;
    for (let k = 0; k < 6; k += 1) { r = computeForces(model, s, c, 0); s.wingCl = r.wingCl; }
    return computeForces(model, s, c, 0);
  };
  const a = at(0.02);
  const b = at(0.06);
  const qS = 0.5 * atmosphere(h).density * V * V * model.wingArea;
  return -((b.moment.z - a.moment.z) / (qS * model.chord)) / ((b.force.y - a.force.y) / qS);
}

describe.each(Object.keys(AIRCRAFT))('rigging: %s', (id) => {
  const model = buildModel(AIRCRAFT[id]);

  it('flies level hands-off with the elevator trim at 0° at its cruise rigging condition', () => {
    const t = cruiseTrim(model);
    expect(t).not.toBeNull();
    expect(Math.abs(t.elevator * model.controls.elevator * DEG)).toBeLessThan(0.05);
  });

  it('has a stick-fixed static margin of about 10% of the chord (typical WWII fighter)', () => {
    const sm = staticMargin(model);
    expect(sm).toBeGreaterThan(0.05);
    expect(sm).toBeLessThan(0.15);
  });

  it('can be trimmed hands-off from 300 km/h to 650 km/h within its trim range', () => {
    const range = model.controls.trim * model.controls.elevator * DEG;
    for (const kmh of [300, 450, 650]) {
      const t = levelTrim(model, kmh * UNIT.KMH, 3000, model.mass.reference, 0.7);
      expect(Math.abs(t.elevator * model.controls.elevator * DEG)).toBeLessThan(range);
    }
  });

  it('has a take-off flap setting, and lever stops from up to fully down (D48)', () => {
    const { stops, takeoff } = model.flaps;
    expect(takeoff).toBeCloseTo(model.flaps.takeoffAngle / model.flaps.maxAngle, 9);
    expect(stops[0]).toBe(0);
    expect(stops[stops.length - 1]).toBe(1);
    // Fixed positions include the take-off setting; 10° steps may fall either side of it (Mosquito 15°).
    if (model.flaps.fixedPositions) expect(stops).toContain(takeoff);
  });
});

describe('Me 262 cruise (S47)', () => {
  it('cruises level at 8,400 rpm close to the handbook\'s 750 km/h', () => {
    const c = cruiseCondition(buildModel(AIRCRAFT.me262a1a));
    expect(c.V / UNIT.KMH).toBeGreaterThan(700);
    expect(c.V / UNIT.KMH).toBeLessThan(800);
  });
});

describe('flap lever and trim display', () => {
  const me262 = buildModel(AIRCRAFT.me262a1a);
  it('the flap key steps 10° at a time on the Me 262, matching its 10° flap marks (S47)', () => {
    const c = createControlInput();
    const seen = [];
    for (let i = 0; i < 6; i += 1) { applyAction('flapsDown', c, me262); seen.push(Math.round(c.flaps * me262.flaps.maxAngle / UNIT.DEG)); }
    expect(seen).toEqual([10, 20, 30, 40, 50, 50]);
  });
  it('flaps down and up buttons stop at each end', () => {
    expect(nextFlapStop([0, 0.4, 1], 1, 1)).toBeNull();
    expect(nextFlapStop([0, 0.4, 1], 0, -1)).toBeNull();
    expect(nextFlapStop([0, 0.4, 1], 0.4, 1)).toBe(1);
    expect(nextFlapStop([0, 0.4, 1], 0.4, -1)).toBe(0);
  });
  it('shows trim as the tailplane angle, + nose up, ±3.9° at the ends', () => {
    const c = createControlInput();
    c.pitchTrim = 1;
    expect(trimDegrees(me262, c)).toBeCloseTo(3.87, 1);
    c.pitchTrim = -0.5;
    expect(trimDegrees(me262, c)).toBeLessThan(0);
  });
});
