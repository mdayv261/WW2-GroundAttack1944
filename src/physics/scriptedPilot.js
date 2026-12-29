// A scripted pilot that flies a standard take-off, used to check take-off distances against the
// sources (validation) and in the tests. It flies with the same ControlInput as the player.
// Technique, as in the period pilot's notes:
//   1. full take-off power, flaps at the take-off setting, brakes off. A jet is run up on the brakes
//      with the throttles opened only as fast as the engines follow (S47), then the brakes come off;
//   2. rudder keeps the heading, aileron keeps the wings level; with a castoring tail or nose wheel,
//      differential brakes help the rudder until the rudder alone is enough;
//   3. tailwheel aircraft: stick forward to raise the tail as speed builds (a nosewheel aircraft
//      runs level);
//   4. at 1.1 × the stall speed (take-off flaps) rotate and lift off;
//   5. once airborne, hold the lift-off attitude until a few metres up, then undercarriage up and
//      climb out holding a steady airspeed (1.3 × the stall speed) until 20 m above the runway.

import { rotate, vec, clamp } from '../core/math3.js';
import { createFlightState, step } from './flightModel.js';
import { createControlInput, POWER } from '../core/controlInput.js';
import { stallSpeed } from './performance.js';
import { PHYSICS_STEP_S } from '../core/constants.js';

/** Technique and controller settings (pilot choices, not aircraft data). */
export const TAKEOFF = Object.freeze({
  flaps: 0.5, // take-off flap setting (the half stop)
  tailUpFraction: 0.5, // raise the tail from this fraction of the stall speed
  rotateFactor: 1.1, // lift off at this multiple of the stall speed
  tailUpPitch: 3, // degrees, attitude with the tail up
  rotatePitch: 11, // degrees, attitude to lift off
  rotatePitchNose: 8, // degrees, a nosewheel aircraft's lift-off attitude (keeps the tail clear)
  brakeSteerGain: 0.6, // differential brake per unit of rudder, castoring wheel, below brakeSteerSpeed
  brakeSteerSpeed: 25, // m/s
  jetLead: 1000, // rpm: open a jet's throttle only this far ahead of the engine (S47)
  jetRunUp: 8500, // rpm both jets reach on the brakes before the brakes come off
  climbSpeedFactor: 1.3, // climb out at this multiple of the stall speed
  speedGain: 1.2, // degrees of attitude per m/s of speed error in the climb-out
  minClimbPitch: 6, // degrees, attitude limits in the climb-out
  maxClimbPitch: 20,
  gearUpHeight: 3, // m above the runway before the undercarriage is raised
  screenHeight: 20, // m, the German "Startstrecke bis 20 m"
  maxSeconds: 90,
  // Proportional and damping gains per degree, and per degree per second.
  headingGain: 0.15, yawDamping: 0.05,
  bankGain: 0.08, rollDamping: 0.02,
  pitchGain: 0.08, pitchDamping: 0.02,
});

const DEG = 180 / Math.PI;

function attitude(s) {
  const f = rotate(s.q, vec(1, 0, 0));
  const r = rotate(s.q, vec(0, 0, 1));
  const u = rotate(s.q, vec(0, 1, 0));
  return { pitch: Math.asin(f.y) * DEG, bank: Math.atan2(-r.y, u.y) * DEG, heading: Math.atan2(f.x, -f.z) * DEG };
}

/**
 * Fly a take-off from rest. options: { mass, setting ('combat' | 'emergency' | 'boost'), surface,
 * brakeSteer (default true: differential brakes help a castoring wheel at low speed; false: rudder only) }.
 * Returns { groundRun (m), distance20 (m), liftoffSpeed (m/s), crash, maxHeading (deg) }.
 */
export function scriptedTakeoff(model, options = {}) {
  const T = TAKEOFF;
  const mass = options.mass ?? model.mass.reference;
  const s = createFlightState(model, { onGround: true, mass, surface: options.surface ?? 'paved' });
  const c = createControlInput();
  c.gearDown = true;
  c.throttle = 1;
  c.flaps = T.flaps;
  c.powerLevel = { emergency: POWER.EMERGENCY, boost: POWER.BOOST }[options.setting] ?? POWER.NORMAL;
  const vStall = stallSpeed(model, mass, T.flaps);
  const nose = model.undercarriage.layout === 'nosewheel';
  const castor = model.undercarriage.tailwheel === 'castor';
  const rotatePitch = nose ? T.rotatePitchNose : T.rotatePitch;
  const jet = model.jet ? model.engine : null;
  if (jet) c.throttle = 0;
  const restHeight = s.pos.y;
  const start = { x: s.pos.x, z: s.pos.z };
  let groundRun = null; // where the wheels last left the ground (any hop before that is part of the run)
  let liftoffSpeed = null;
  let airborneSince = null;
  let maxHeading = 0;
  const dt = PHYSICS_STEP_S;

  for (let i = 0; i < T.maxSeconds / dt && !s.crashed; i += 1) {
    const a = attitude(s);
    const v = Math.hypot(s.vel.x, s.vel.z);
    const yawRate = s.omega.y * DEG; // positive = nose turning left
    c.yaw = clamp(-a.heading * T.headingGain + yawRate * T.yawDamping, -1, 1);
    c.roll = clamp(-a.bank * T.bankGain - s.omega.x * DEG * T.rollDamping, -1, 1);
    c.brake = castor && options.brakeSteer !== false && s.onGround && v < T.brakeSteerSpeed ? Math.min(1, Math.abs(c.yaw) * T.brakeSteerGain) : 0;
    if (jet) {
      const rpm = Math.min(...s.engines.map((e) => e.rpm));
      c.throttle = clamp((rpm + T.jetLead - jet.idleRpm) / (jet.maxRpm - jet.idleRpm), 0, 1);
      if (rpm < T.jetRunUp) {
        c.brake = 1; // run up on the brakes
        start.x = s.pos.x;
        start.z = s.pos.z;
      }
    }
    let target;
    if (!s.onGround && airborneSince !== null && s.pos.y - restHeight > T.gearUpHeight) {
      c.gearDown = false;
      // Hold the climb speed: too fast, raise the nose; too slow, lower it.
      target = clamp(a.pitch + T.speedGain * (v - T.climbSpeedFactor * vStall), T.minClimbPitch, T.maxClimbPitch);
    } else if (!s.onGround && airborneSince !== null) target = rotatePitch; // just airborne: hold the attitude
    else if (v >= T.rotateFactor * vStall) target = rotatePitch;
    else if (!nose && v >= T.tailUpFraction * vStall) target = T.tailUpPitch;
    else target = null; // hold the stick neutral until the tail can be raised
    c.pitch = target === null ? 0 : clamp((target - a.pitch) * T.pitchGain - s.omega.z * DEG * T.pitchDamping, -1, 1);

    step(model, s, c, dt);
    maxHeading = Math.max(maxHeading, Math.abs(a.heading));
    const dist = Math.hypot(s.pos.x - start.x, s.pos.z - start.z);
    if (s.onGround) {
      airborneSince = null;
      groundRun = dist;
      liftoffSpeed = v;
    } else if (airborneSince === null) airborneSince = i;
    if (s.pos.y - restHeight >= T.screenHeight) {
      return { groundRun, distance20: dist, liftoffSpeed, crash: null, maxHeading };
    }
  }
  return { groundRun, distance20: null, liftoffSpeed, crash: s.crashReason, maxHeading };
}
