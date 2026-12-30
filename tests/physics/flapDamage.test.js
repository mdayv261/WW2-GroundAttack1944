// Flap speed limits and overspeed damage (D47).

import { describe, it, expect } from 'vitest';
import { AIRCRAFT } from '../../src/aircraft/index.js';
import { buildModel } from '../../src/physics/aircraftModel.js';
import { createFlightState, step } from '../../src/physics/flightModel.js';
import { levelTrim } from '../../src/physics/performance.js';
import { createControlInput } from '../../src/core/controlInput.js';
import { flapLimit, blowUpAngle } from '../../src/physics/flapDamage.js';
import { rotate, vec } from '../../src/core/math3.js';
import { UNIT } from '../../src/core/units.js';
import { PHYSICS_STEP_S } from '../../src/core/constants.js';

const DEG = 180 / Math.PI;
const bank = (s) => Math.asin(-rotate(s.q, vec(0, 0, 1)).y) * DEG;

/** Trimmed level flight at sea level and `kmh` (true = indicated here), flaps set to `flaps` already out. */
function flying(model, kmh, flaps) {
  const V = kmh * UNIT.KMH;
  const trim = levelTrim(model, V, 200, model.mass.reference, 0.7);
  const s = createFlightState(model, { altitude: 200, speed: V, pitch: trim?.pitch ?? 0 });
  s.flaps = flaps;
  const c = createControlInput();
  c.throttle = 0.7;
  c.flaps = flaps;
  c.pitch = trim?.elevator ?? 0;
  return { s, c };
}

const run = (model, s, c, seconds, each) => {
  for (let i = 0; i < seconds / PHYSICS_STEP_S && !s.crashed; i += 1) {
    if (each) each(s, c);
    step(model, s, c, PHYSICS_STEP_S);
  }
};

describe('flap limit speeds', () => {
  it('P-38: maneuver flaps 250 mph, full flaps 150 mph (S15)', () => {
    const f = buildModel(AIRCRAFT.p38j25).flaps;
    expect(flapLimit(f, 25 / DEG) / UNIT.MPH).toBeCloseTo(250, 6);
    expect(flapLimit(f, 50 / DEG) / UNIT.MPH).toBeCloseTo(150, 6);
    expect(flapLimit(f, 37.5 / DEG) / UNIT.MPH).toBeCloseTo(200, 6); // halfway between
    expect(flapLimit(f, 10 / DEG) / UNIT.MPH).toBeCloseTo(250, 6); // below the first point
  });
  it('Mosquito: up to 25° 175 knots, fully down 130 knots (S57)', () => {
    const f = buildModel(AIRCRAFT.mosquitofb6).flaps;
    expect(flapLimit(f, 15 / DEG) / UNIT.KT).toBeCloseTo(175, 6);
    expect(flapLimit(f, 45 / DEG) / UNIT.KT).toBeCloseTo(130, 6);
  });
  it('every aircraft has a lower limit fully down than at take-off', () => {
    for (const id of Object.keys(AIRCRAFT)) {
      const f = buildModel(AIRCRAFT[id]).flaps;
      expect(flapLimit(f, f.maxAngle)).toBeLessThan(flapLimit(f, f.takeoffAngle));
    }
  });
});

describe('P-47D-30 blow-up flaps (S17)', () => {
  const p47 = buildModel(AIRCRAFT.p47d30);
  it('fully down up to 145 mph, about 28° at 175 mph', () => {
    expect(blowUpAngle(p47.flaps, 140 * UNIT.MPH) * DEG).toBeCloseTo(40, 6);
    expect(blowUpAngle(p47.flaps, 175 * UNIT.MPH) * DEG).toBeCloseTo(28, 6);
  });
  it('full flap selected at 450 km/h: the airflow holds them back and they are not damaged', () => {
    const { s, c } = flying(p47, 450, 0);
    c.flaps = 1;
    run(p47, s, c, 8);
    expect(s.flaps * p47.flaps.maxAngle * DEG).toBeLessThan(10);
    expect(s.flapDamage.level).toBe(0);
  });
  it('other aircraft have no blow-up: full flaps follow the lever at any speed', () => {
    const bf = buildModel(AIRCRAFT.bf109g6);
    expect(blowUpAngle(bf.flaps, 400 * UNIT.KMH)).toBe(bf.flaps.maxAngle);
  });
});

describe('overspeed damage (Bf 109 G-6, full flaps limit 260 km/h)', () => {
  const bf = buildModel(AIRCRAFT.bf109g6);
  it('within the 5% margin: a warning only, no damage', () => {
    const { s, c } = flying(bf, 268, 1); // about 3% over
    run(bf, s, c, 0.5);
    expect(s.flapDamage.over).toBeGreaterThan(0);
    run(bf, s, c, 2);
    expect(s.flapDamage.level).toBe(0);
  });
  it('well over: the flaps jam, then one tears away and the aircraft rolls towards it', () => {
    const { s, c } = flying(bf, 330, 1); // about 27% over
    let jammedAt = null;
    let tornAt = null;
    let t = 0;
    run(bf, s, c, 3, (st) => {
      t += PHYSICS_STEP_S;
      if (st.flapDamage.jammed && jammedAt === null) jammedAt = t;
      if (st.flapDamage.torn && tornAt === null) tornAt = { t, bank: bank(st) };
    });
    expect(jammedAt).not.toBeNull();
    expect(tornAt).not.toBeNull();
    expect(jammedAt).toBeLessThan(tornAt.t);
    expect(tornAt.t).toBeLessThan(2); // faster than the 2 s at 10% over
    // The lever no longer moves them.
    const before = s.flaps;
    c.flaps = 0;
    run(bf, s, c, 1);
    expect(s.flaps).toBe(before);
    // A torn right flap leaves the left wing with more lift: the aircraft rolls right.
    const side = s.flapDamage.torn === 'right' ? 1 : -1;
    const b0 = bank(s);
    run(bf, s, c, 1.5);
    expect(side * (bank(s) - b0)).toBeGreaterThan(5);
  });
  it('a restart repairs the flaps', () => {
    expect(createFlightState(bf).flapDamage).toEqual({ level: 0, over: 0, jammed: false, torn: null, events: 0 });
  });
});
