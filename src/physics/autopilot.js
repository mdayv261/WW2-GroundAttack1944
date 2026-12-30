// Autopilot: heading and height hold (D45, the product owner's request; not historical: none of
// these fighters had one). When switched on it holds the heading and height the aircraft had at
// that moment: it levels the wings and the climb first, then turns back and settles. It flies
// through the same ControlInput as the pilot (stick and rudder only), so the flight model is
// unchanged (D3); throttle, trim, flaps, gear and the levers stay with the pilot.
//   - Height: a climb or descent rate in proportion to the height error (limited), turned into a
//     pitch attitude (flight-path angle plus angle of attack), held by the elevator with an
//     integrator that finds the trim.
//   - Heading: a bank angle in proportion to the heading error (limited), held by the ailerons;
//     the rudder keeps the sideslip at zero (with an integrator for propeller torque).
//   - Steeply banked (or upside down) it rolls level first, then works on the height, and keeps
//     the g between 0 and +2.5 while it recovers.
//   - Gains are scaled by dynamic pressure, so the same settings suit slow and fast flight.
// Pure: no page, no rendering.

import { rotate, vec, clamp } from '../core/math3.js';

/** Controller settings (design choices, not aircraft data). */
export const AUTOPILOT = Object.freeze({
  maxBank: 20, // degrees, the steepest turn it makes
  bankPerHeading: 2.5, // degrees of bank per degree of heading error
  maxClimbRate: 5, // m/s (about 1,000 ft/min), climbing or descending to recover height
  climbPerMetre: 0.08, // m/s of climb per metre of height error
  pitchPerClimb: 0.6, // extra degrees of attitude per m/s of climb-rate error
  // Gains per degree (and per degree per second), at the reference dynamic pressure.
  pitchGain: 0.05, pitchIntegral: 0.03, pitchDamping: 0.03,
  bankGain: 0.03, rollDamping: 0.012,
  slipGain: 0.08, slipIntegral: 0.05, yawDamping: 0.03,
  levelFirstBank: 30, // degrees: banked more than this, it rolls level before working on the height
  levelOnlyBank: 60, // degrees: banked more than this, it only rolls (the elevator is held)
  maxG: 2.5, minG: 0, // g it keeps within while recovering
  gGain: 0.15, // elevator per g beyond those limits
  qRef: 6000, // Pa, dynamic pressure the gains are set for (about 100 m/s at sea level)
  maxGainScale: 3, // the gains grow at low dynamic pressure, but no more than this
  overrideStick: 0.35, // the pilot moving the stick or rudder past this hands control back
});

const DEG = 180 / Math.PI;

/** Pitch, bank and heading in degrees (heading clockwise from north, bank positive right wing down). */
export function attitudeOf(state) {
  const f = rotate(state.q, vec(1, 0, 0));
  const r = rotate(state.q, vec(0, 0, 1));
  const u = rotate(state.q, vec(0, 1, 0));
  const heading = (Math.atan2(f.x, -f.z) * DEG + 360) % 360;
  return { pitch: Math.asin(clamp(f.y, -1, 1)) * DEG, bank: Math.atan2(-r.y, u.y) * DEG, heading };
}

/** Difference a - b in degrees, wrapped to -180..180. */
export const angleDiff = (a, b) => ((((a - b) % 360) + 540) % 360) - 180;

export function createAutopilot() {
  return { on: false, heading: 0, height: 0, pitchI: 0, yawI: 0 };
}

/**
 * Switch on, holding the present heading and height. Refused on the ground or after a crash:
 * returns false then.
 */
export function engageAutopilot(ap, state, controls) {
  if (!state || state.crashed || state.onGround) return false;
  const vel = state.vel;
  // The heading the aircraft is travelling on, so a turn in progress ends on its present track.
  const track = Math.hypot(vel.x, vel.z) > 1 ? (Math.atan2(vel.x, -vel.z) * DEG + 360) % 360 : attitudeOf(state).heading;
  Object.assign(ap, { on: true, heading: track, height: state.pos.y, pitchI: controls.pitch, yawI: controls.yaw });
  return true;
}

export function disengageAutopilot(ap) {
  ap.on = false;
}

/** True when the pilot's own stick or rudder is moved firmly enough to take over. */
export function pilotOverride(controls) {
  const lim = AUTOPILOT.overrideStick;
  return Math.abs(controls.pitch) > lim || Math.abs(controls.roll) > lim || Math.abs(controls.yaw) > lim;
}

/** The controls the aircraft receives this step: the pilot's, with stick and rudder flown by the autopilot. */
export function autopilotControls(ap, state, controls, dt) {
  if (!ap.on || !state.out?.air) return controls;
  const A = AUTOPILOT;
  const att = attitudeOf(state);
  const speed = Math.max(state.out.speed, 1);
  const k = Math.min(A.maxGainScale, A.qRef / Math.max(state.out.qDyn, 1));
  const p = state.omega.x * DEG; // roll rate, positive rolling right
  const q = state.omega.z * DEG; // pitch rate, positive nose up
  const r = state.omega.y * DEG; // yaw rate, positive nose left

  // Height: wanted climb rate, then the attitude that gives it.
  const climbWanted = clamp((ap.height - state.pos.y) * A.climbPerMetre, -A.maxClimbRate, A.maxClimbRate);
  const pathAngle = Math.asin(clamp(climbWanted / speed, -1, 1)) * DEG;
  const pitchWanted = pathAngle + state.out.alpha * DEG * Math.cos(att.bank / DEG) + A.pitchPerClimb * (climbWanted - state.vel.y);
  // Steeply banked, the elevator would only tighten a turn: roll level first.
  const share = clamp((A.levelOnlyBank - Math.abs(att.bank)) / (A.levelOnlyBank - A.levelFirstBank), 0, 1);
  const pitchError = clamp(pitchWanted - att.pitch, -15, 15) * share;
  ap.pitchI = clamp(ap.pitchI + pitchError * A.pitchIntegral * k * dt, -1, 1);
  const nz = state.out.nz ?? 1;
  const gLimit = nz > A.maxG ? (A.maxG - nz) * A.gGain : nz < A.minG ? (A.minG - nz) * A.gGain : 0;
  const pitch = clamp(ap.pitchI + k * (pitchError * A.pitchGain - q * A.pitchDamping) + gLimit, -1, 1);

  // Heading: wanted bank, held by the ailerons.
  const headingError = angleDiff(ap.heading, att.heading);
  const bankWanted = clamp(headingError * A.bankPerHeading, -A.maxBank, A.maxBank);
  const roll = clamp(k * ((bankWanted - att.bank) * A.bankGain - p * A.rollDamping), -1, 1);

  // Rudder: no sideslip.
  const slip = state.out.beta * DEG; // positive: the air comes from the right of the nose
  ap.yawI = clamp(ap.yawI + slip * A.slipIntegral * k * dt, -1, 1);
  const yaw = clamp(ap.yawI + k * (slip * A.slipGain + r * A.yawDamping), -1, 1);

  return { ...controls, pitch, roll, yaw };
}
