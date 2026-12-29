// Twins and the jet: engines as a list (src/physics/powerplant.js), flying on one engine
// (src/physics/engineOut.js), automatic slats and the nosewheel. Sourced checks of the single-engine
// speeds are in the validation table (S15, S47); these check the behaviour behind them.

import { describe, it, expect } from 'vitest';
import { AIRCRAFT } from '../../src/aircraft/index.js';
import { buildModel } from '../../src/physics/aircraftModel.js';
import { createFlightState, step } from '../../src/physics/flightModel.js';
import { levelTrim } from '../../src/physics/performance.js';
import { engineOutTrim, bestEngineOutClimb, minControlSpeed } from '../../src/physics/engineOut.js';
import { createControlInput } from '../../src/core/controlInput.js';
import { rotate, vec } from '../../src/core/math3.js';
import { PHYSICS_STEP_S } from '../../src/core/constants.js';

const DEG = 180 / Math.PI;
const heading = (s) => { const f = rotate(s.q, vec(1, 0, 0)); return Math.atan2(f.x, -f.z) * DEG; };
const TWINS = ['p38j25', 'mosquitofb6', 'me262a1a'];

describe('engines as a list', () => {
  it('the single-engine fighters have one engine on the thrust line', () => {
    for (const id of ['p47d30', 'typhoon1b', 'bf109g6', 'fw190a8']) {
      const m = buildModel(AIRCRAFT[id]);
      expect(m.engines).toHaveLength(1);
      expect(m.engines[0].pos).toEqual(vec(0, 0, 0));
    }
  });
  it('the twins and the jet have two engines, one either side', () => {
    for (const id of TWINS) {
      const m = buildModel(AIRCRAFT[id]);
      expect(m.engines).toHaveLength(2);
      expect(m.engines[0].pos.z).toBeLessThan(0);
      expect(m.engines[1].pos.z).toBeGreaterThan(0);
    }
  });
  it('counter-rotating propellers (P-38, S15) cancel their torque: no rigging needed; the Mosquito is rigged', () => {
    expect(buildModel(AIRCRAFT.p38j25).rigAileron).toBe(0);
    expect(buildModel(AIRCRAFT.mosquitofb6).rigAileron).not.toBe(0);
    expect(buildModel(AIRCRAFT.me262a1a).rigAileron).toBe(0);
  });
  it('stopping an engine with its switch takes away its thrust', () => {
    const m = buildModel(AIRCRAFT.mosquitofb6);
    const s = createFlightState(m, { altitude: 2000, speed: 110 });
    const c = createControlInput();
    c.throttle = 1;
    c.engines = [{ throttle: 1, run: false, feather: false, start: 0 }, { throttle: 1, run: true, feather: false, start: 0 }];
    step(m, s, c, PHYSICS_STEP_S);
    expect(s.out.engines[0].running).toBe(false);
    expect(s.out.engines[0].thrust).toBe(0);
    expect(s.out.engines[1].thrust).toBeGreaterThan(1000);
  });
});

describe.each(TWINS)('one engine stopped: %s', (id) => {
  const model = buildModel(AIRCRAFT[id]);
  const mass = model.mass.reference;

  it('yaws towards the dead engine with the controls left alone', () => {
    const V = model.jet ? 140 : 100;
    const trim = levelTrim(model, V, 2000, mass, 1);
    const s = createFlightState(model, { altitude: 2000, speed: V, pitch: trim.pitch });
    const c = createControlInput();
    c.throttle = 1;
    c.pitch = trim.elevator;
    c.engines = [{ throttle: 1, run: false, feather: false, start: 0 }, { throttle: 1, run: true, feather: false, start: 0 }];
    for (let i = 0; i < 3 / PHYSICS_STEP_S; i += 1) step(model, s, c, PHYSICS_STEP_S);
    expect(heading(s)).toBeLessThan(-3); // left engine dead: the nose swings left
  });
  it('can be held straight with rudder and aileron well above the minimum control speed', () => {
    // Wings level: then the rudder alone balances the yaw (with a bank, the bank's sideslip helps).
    const t = engineOutTrim(model, model.jet ? 140 : 100, 1000, mass, { feathered: true, bank: 0 });
    expect(t).not.toBeNull();
    expect(Math.abs(t.rudder)).toBeLessThan(1);
    expect(t.rudder).toBeGreaterThan(0); // right rudder against a dead left engine
  });
  it('has a minimum control speed between the stall and the cruise', () => {
    const v = minControlSpeed(model, 0, mass, { setting: model.hasEmergency ? 'emergency' : 'combat' });
    expect(v).not.toBeNull();
    expect(v).toBeGreaterThan(40);
    expect(v).toBeLessThan(110);
  });
  if (!model.jet) {
    it('climbs better with the dead propeller feathered than windmilling', () => {
      const f = bestEngineOutClimb(model, 1000, mass, { feathered: true });
      const w = bestEngineOutClimb(model, 1000, mass, { feathered: false });
      expect(f.rate).toBeGreaterThan(w.rate + 0.5);
      expect(f.rate).toBeGreaterThan(0); // holds height on one engine, feathered
    });
  }
});

describe('Me 262 automatic slats (S47) and nosewheel', () => {
  const model = buildModel(AIRCRAFT.me262a1a);
  it('the slats stay shut in fast flight and open near the stall', () => {
    const fast = createFlightState(model, { altitude: 2000, speed: 200 });
    const c = createControlInput();
    c.throttle = 1;
    const trim = levelTrim(model, 200, 2000, model.mass.reference, 1);
    c.pitch = trim.elevator;
    fast.q = createFlightState(model, { altitude: 2000, speed: 200, pitch: trim.pitch }).q;
    for (let i = 0; i < 120; i += 1) step(model, fast, c, PHYSICS_STEP_S);
    expect(fast.slats).toBe(0);
    const slow = createFlightState(model, { altitude: 2000, speed: 80, pitch: 0.15 });
    c.throttle = 0.3;
    c.pitch = 0.6;
    for (let i = 0; i < 240; i += 1) step(model, slow, c, PHYSICS_STEP_S);
    expect(slow.slats).toBeGreaterThan(0.9);
  });
  it('stands level on its nosewheel, which carries a small share of the weight', () => {
    const nose = model.undercarriage.wheels.find((w) => w.name === 'nose');
    expect(nose).toBeDefined();
    expect(nose.share).toBeGreaterThan(0.05);
    expect(nose.share).toBeLessThan(0.2);
    expect(model.undercarriage.threePoint).toBe(0);
  });
});
