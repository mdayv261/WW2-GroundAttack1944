// Ground handling: resting on the wheels, brakes, steering, crash rules and the scripted take-off.

import { describe, it, expect } from 'vitest';
import { AIRCRAFT } from '../../src/aircraft/index.js';
import { buildModel } from '../../src/physics/aircraftModel.js';
import { createFlightState, step } from '../../src/physics/flightModel.js';
import { wheelBrake } from '../../src/physics/undercarriage.js';
import { scriptedTakeoff } from '../../src/physics/scriptedPilot.js';
import { createControlInput } from '../../src/core/controlInput.js';
import { rotate, vec } from '../../src/core/math3.js';
import { G0 } from '../../src/core/units.js';
import { PHYSICS_STEP_S } from '../../src/core/constants.js';

const DEG = 180 / Math.PI;
const heading = (s) => { const f = rotate(s.q, vec(1, 0, 0)); return Math.atan2(f.x, -f.z) * DEG; };
const groundSpeed = (s) => Math.hypot(s.vel.x, s.vel.z);
function run(model, s, c, seconds) {
  for (let i = 0; i < seconds / PHYSICS_STEP_S; i += 1) step(model, s, c, PHYSICS_STEP_S);
  return s;
}
/** Like run, but a jet's throttle is opened towards `throttle` no faster than the engines follow (S47). */
function runOpening(model, s, c, throttle, seconds) {
  if (!model.jet) { c.throttle = throttle; return run(model, s, c, seconds); }
  const e = model.engine;
  for (let i = 0; i < seconds / PHYSICS_STEP_S; i += 1) {
    const rpm = Math.min(...s.engines.map((x) => x.rpm));
    c.throttle = Math.min(throttle, (rpm + 1000 - e.idleRpm) / (e.maxRpm - e.idleRpm));
    step(model, s, c, PHYSICS_STEP_S);
  }
  return s;
}
const parked = (model) => {
  const s = createFlightState(model, { onGround: true });
  const c = createControlInput();
  c.gearDown = true;
  c.throttle = 0;
  return { s, c };
};

describe.each(Object.keys(AIRCRAFT))('undercarriage: %s', (id) => {
  const model = buildModel(AIRCRAFT[id]);

  // A castoring tail or nose wheel does not steer: the pilot steers with the brakes, which the
  // rudder pedals share out (S47 for the Me 262). A jet needs about 5,000 rpm to taxi (S47), and
  // time to spool up to it.
  const castor = model.undercarriage.tailwheel === 'castor';
  const taxiThrottle = model.jet ? 0.5 : 0.3;
  const taxiTime = model.jet ? 20 : 4;

  it('rests on its three wheels at its ground attitude, carrying its weight', () => {
    const { s, c } = parked(model);
    c.brake = 1;
    run(model, s, c, 3);
    expect(s.crashed).toBe(false);
    expect(s.onGround).toBe(true);
    const total = s.out.ground.loads.reduce((a, b) => a + b, 0);
    expect(total / (s.mass * G0)).toBeCloseTo(1, 1);
    expect(groundSpeed(s)).toBeLessThan(0.3);
  });

  it('right rudder turns it right while taxiing, left rudder left', () => {
    for (const [yaw, sign] of [[1, 1], [-1, -1]]) {
      const { s, c } = parked(model);
      c.yaw = yaw;
      if (castor) c.brake = 0.4;
      runOpening(model, s, c, taxiThrottle, model.jet ? taxiTime : 3);
      expect(Math.sign(heading(s))).toBe(sign);
      expect(Math.abs(heading(s))).toBeGreaterThan(5);
    }
  });

  it('brakes stop it from taxi speed', () => {
    const { s, c } = parked(model);
    runOpening(model, s, c, taxiThrottle, taxiTime);
    expect(groundSpeed(s)).toBeGreaterThan(5);
    c.throttle = 0;
    c.brake = 1;
    run(model, s, c, 8);
    expect(groundSpeed(s)).toBeLessThan(0.5);
    expect(s.crashed).toBe(false);
  });

  it('a scripted take-off lifts off and climbs to 20 m, holding the heading within 10°', () => {
    const setting = model.hasEmergency ? 'emergency' : 'combat';
    const r = scriptedTakeoff(model, { setting });
    expect(r.crash).toBeNull();
    expect(r.groundRun).toBeGreaterThan(150);
    expect(r.distance20).toBeGreaterThan(r.groundRun);
    expect(r.maxHeading).toBeLessThan(10);
  });
});

describe('Mosquito take-off swing (D42)', () => {
  it('the rudder alone holds the take-off within 10°, with the centring tailwheel', () => {
    const model = buildModel(AIRCRAFT.mosquitofb6);
    const r = scriptedTakeoff(model, { setting: 'emergency', brakeSteer: false });
    expect(r.crash).toBeNull();
    expect(r.maxHeading).toBeLessThan(10);
  });
  it('a free castor (no centring) could not be held with the rudder alone', () => {
    const model = buildModel(AIRCRAFT.mosquitofb6);
    model.undercarriage.castorGrip = 0;
    expect(scriptedTakeoff(model, { setting: 'emergency', brakeSteer: false }).maxHeading).toBeGreaterThan(30);
  });
});

describe('ground crashes and gear', () => {
  const model = buildModel(AIRCRAFT.fw190a8);
  it('a belly landing (gear up) is a crash', () => {
    const s = createFlightState(model, { altitude: 1.5, speed: 50, pitch: 0.05 });
    const c = createControlInput();
    c.throttle = 0;
    run(model, s, c, 3);
    expect(s.crashed).toBe(true);
  });
  it('touching down faster than the gear can take (S29: 4.5 m/s for the Fw 190) collapses it', () => {
    const s = createFlightState(model, { onGround: true });
    s.pos = vec(s.pos.x, s.pos.y + 1.5, s.pos.z);
    s.vel = vec(0, -6, 0);
    const c = createControlInput();
    c.gearDown = true;
    run(model, s, c, 1);
    expect(s.crashReason).toMatch(/hard landing/);
  });
  it('the undercarriage will not retract with weight on the wheels, and takes time to move in the air', () => {
    const { s, c } = parked(model);
    c.gearDown = false;
    run(model, s, c, 2);
    expect(s.gearPos).toBe(1);
    const air = createFlightState(model, { altitude: 2000, speed: 120 });
    air.gearPos = 1;
    const ca = createControlInput();
    ca.gearDown = false;
    run(model, air, ca, 2);
    expect(air.gearPos).toBeGreaterThan(0);
    expect(air.gearPos).toBeLessThan(1);
  });
  it('the brake lever and rudder brake one wheel more (differential braking)', () => {
    expect(wheelBrake({ brake: 1, yaw: 1 }, 'right')).toBe(1);
    expect(wheelBrake({ brake: 1, yaw: 1 }, 'left')).toBe(0);
    expect(wheelBrake({ brake: 1, yaw: 0 }, 'left')).toBe(1);
    expect(wheelBrake({ brake: 0, yaw: 1 }, 'right')).toBe(0);
  });
  it('the left and right brakes work one wheel each, whatever the rudder (D41)', () => {
    expect(wheelBrake({ brakeLeft: 1, yaw: 1 }, 'left')).toBe(1);
    expect(wheelBrake({ brakeLeft: 1, yaw: 1 }, 'right')).toBe(0);
    expect(wheelBrake({ brakeRight: 1 }, 'right')).toBe(1);
    expect(wheelBrake({ brake: 1, yaw: -1, brakeRight: 0.5 }, 'right')).toBe(0.5);
  });
  it('the Mosquito turns towards the wheel braked on its own', () => {
    const m = buildModel(AIRCRAFT.mosquitofb6);
    for (const [side, sign] of [['brakeRight', 1], ['brakeLeft', -1]]) {
      const { s, c } = parked(m);
      c.throttle = 0.15;
      c[side] = 1;
      run(m, s, c, 5);
      expect(Math.sign(heading(s))).toBe(sign);
      expect(Math.abs(heading(s))).toBeGreaterThan(20);
    }
  });
});
