import { describe, it, expect } from 'vitest';
import { ratingPower, createEngine, engineStep } from '../../src/physics/engine.js';
import { propellerThrust } from '../../src/physics/propeller.js';
import { createControlInput, POWER } from '../../src/core/controlInput.js';
import { buildModel } from '../../src/physics/aircraftModel.js';
import { bf109g6 } from '../../src/aircraft/bf109g6.js';
import { UNIT } from '../../src/core/units.js';

const rating = { rpm: 2600, power: [[0, 1e6], [5000, 0.9e6]] };

describe('piston engine', () => {
  it('follows the data table up to full-throttle height (no speed)', () => {
    expect(ratingPower(rating, 0, 0, 0.75, 1.15)).toBeCloseTo(1e6, 0);
    expect(ratingPower(rating, 2500, 0, 0.75, 1.15)).toBeCloseTo(0.95e6, 0);
    expect(ratingPower(rating, 5000, 0, 0.75, 1.15)).toBeCloseTo(0.9e6, 0);
  });
  it('loses power above full-throttle height, faster with a larger lapse', () => {
    const p1 = ratingPower(rating, 8000, 0, 0.75, 1.0);
    const p2 = ratingPower(rating, 8000, 0, 0.75, 1.3);
    expect(p1).toBeLessThan(0.9e6 * 0.8);
    expect(p2).toBeLessThan(p1);
  });
  it('ram pressure at speed restores power above full-throttle height', () => {
    expect(ratingPower(rating, 7000, 15000, 0.75, 1.15)).toBeGreaterThan(ratingPower(rating, 7000, 0, 0.75, 1.15));
  });
  it('Bf 109 MW 50 runs 10 minutes, twice, then falls back to emergency power, 1.42 ata (S6)', () => {
    const model = buildModel(bf109g6);
    const engine = createEngine(model.engine);
    const c = createControlInput();
    c.throttle = 1;
    c.powerLevel = POWER.BOOST;
    const dt = 1;
    let r;
    for (let t = 0; t < 599; t += dt) r = engineStep(engine, c, 0, 0, dt);
    expect(r.rating).toBe('boost');
    for (let t = 0; t < 5; t += dt) r = engineStep(engine, c, 0, 0, dt);
    expect(r.rating).toBe('emergency');
    c.powerLevel = POWER.NORMAL;
    engineStep(engine, c, 0, 0, dt); // pilot switches MW 50 off
    c.powerLevel = POWER.BOOST;
    r = engineStep(engine, c, 0, 0, dt);
    expect(r.rating).toBe('boost'); // second use
    for (let t = 0; t < 600; t += dt) r = engineStep(engine, c, 0, 0, dt);
    c.powerLevel = POWER.NORMAL;
    engineStep(engine, c, 0, 0, dt);
    c.powerLevel = POWER.BOOST;
    r = engineStep(engine, c, 0, 0, dt);
    expect(r.rating).toBe('emergency'); // no third use of MW 50
  });
  it('DB 605 AM with MW 50 gives 1800 PS at sea level (S42)', () => {
    const model = buildModel(bf109g6);
    expect(ratingPower(model.engine.ratings.boost, 0, 0, 0, 1) / UNIT.PS).toBeCloseTo(1800, 0);
  });
});

describe('propeller', () => {
  const prop = { diameter: 3.3, profileEfficiency: 0.85 };
  it('gives finite static thrust from momentum theory', () => {
    const T = propellerThrust(prop, 1e6, 0, 1.225);
    const A = (Math.PI * 3.3 ** 2) / 4;
    expect(T).toBeCloseTo(Math.cbrt((0.85e6) ** 2 * 2 * 1.225 * A), -1);
  });
  it('approaches efficiency × power ÷ speed at high speed, never more', () => {
    const T = propellerThrust(prop, 1e6, 180, 1.225);
    expect(T).toBeLessThan(0.85e6 / 180);
    expect(T).toBeGreaterThan(0.95 * (0.85e6 / 180));
  });
});

describe('boost gauge and rudder trim', async () => {
  const { manifoldPressure } = await import('../../src/physics/engine.js');
  const { fw190a8 } = await import('../../src/aircraft/fw190a8.js');
  const { createFlightState, computeForces } = await import('../../src/physics/flightModel.js');
  it('Fw 190: 1.32 ata at full climb-and-combat power, 1.42 ata on emergency, low height (S1)', () => {
    const model = buildModel(fw190a8);
    const engine = createEngine(model.engine);
    const c = createControlInput();
    c.throttle = 1;
    engineStep(engine, c, 1000, 0, 0);
    expect(manifoldPressure(engine, c, 1000, 0) / UNIT.ATA).toBeCloseTo(1.32, 3);
    c.powerLevel = POWER.EMERGENCY;
    engineStep(engine, c, 1000, 0, 0);
    expect(manifoldPressure(engine, c, 1000, 0) / UNIT.ATA).toBeCloseTo(1.42, 3);
    c.powerLevel = POWER.NORMAL;
    c.throttle = 0;
    engineStep(engine, c, 1000, 0, 0);
    expect(manifoldPressure(engine, c, 1000, 0)).toBeLessThan(0.7 * UNIT.ATA);
  });
  it('boost falls above the full-throttle height', () => {
    const model = buildModel(fw190a8);
    const engine = createEngine(model.engine);
    const c = createControlInput();
    c.throttle = 1;
    engineStep(engine, c, 9000, 0, 0);
    expect(manifoldPressure(engine, c, 9000, 0) / UNIT.ATA).toBeLessThan(1.1);
  });
  it('rudder trim yaws the aircraft like rudder', () => {
    const model = buildModel(fw190a8);
    const s = createFlightState(model, { speed: 120 });
    const c = createControlInput();
    const base = computeForces(model, s, c, 0).moment.y;
    c.rudderTrim = 1;
    const trimmed = computeForces(model, s, c, 0).moment.y;
    expect(trimmed).toBeLessThan(base); // nose right = negative yaw moment about +Y
  });
});
