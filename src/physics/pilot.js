// The pilot's tolerance of g, without a g-suit (product owner's figures, D15 as amended by D44, D64):
//   - positive g greys the vision from +5 g to full blackout at +6 g; held past +6.7 g the pilot
//     loses consciousness (G-LOC);
//   - negative g reddens it from -2 g to full redout at -3 g; held beyond -3 g the pilot is
//     incapacitated.
// Each effect takes a few seconds to build and to clear, as blood takes time to drain and return,
// so a brief spike past a limit only partly greys the view. An unconscious or incapacitated pilot
// lets go of the controls (stick, rudder and brakes centred; levers stay where they were) until
// some seconds after the g is relieved. Player and AI pilots share this state (D3, D44).

import { PILOT_LIMITS } from './structure.js';

/** Onset and recovery times. */
export const VISION = Object.freeze({
  onsetSeconds: 3, // time to reach the full effect, or to lose consciousness, when held past the limit (estimate, D37)
  recoverySeconds: 4, // time for the vision to clear fully once the g is relieved (estimate, D37)
  unconsciousSeconds: 12, // time out of action after the g is relieved (product owner's choice, D44)
});

export function createPilot() {
  // exposure: 0..1, how close the pilot is to losing consciousness; out: null, 'gloc' or 'redout'.
  return { grey: 0, red: 0, exposure: 0, out: null, outFor: 0 };
}

/** How far towards full effect the g asks for, 0..1, for blackout (grey) and redout (red). */
export function visionTargets(nz) {
  const L = PILOT_LIMITS;
  return {
    grey: Math.min(1, Math.max(0, (nz - L.greyStart) / (L.blackout - L.greyStart))),
    red: Math.min(1, Math.max(0, (L.redStart - nz) / (L.redStart - L.redout))),
  };
}

/** Which incapacitating limit the g is past, if any: 'gloc', 'redout' or null. */
export function pastLimit(nz) {
  if (nz > PILOT_LIMITS.gLoc) return 'gloc';
  if (nz < PILOT_LIMITS.incapacitated) return 'redout';
  return null;
}

/** Move value towards target, at most `rise` up or `fall` down per call. */
const approach = (value, target, rise, fall) => value + Math.max(-fall, Math.min(rise, target - value));

/** Advance the pilot by dt seconds at load factor nz. */
export function updatePilot(pilot, nz, dt) {
  const past = pastLimit(nz);
  const onset = dt / VISION.onsetSeconds;
  const recovery = dt / VISION.recoverySeconds;

  // Consciousness: exposure builds while held past a limit and fades once inside them.
  if (pilot.out) {
    pilot.outFor = past ? 0 : pilot.outFor + dt; // the clock starts once the g is relieved
    if (pilot.outFor >= VISION.unconsciousSeconds) { pilot.out = null; pilot.outFor = 0; pilot.exposure = 0; }
  } else {
    pilot.exposure = approach(pilot.exposure, past ? 1 : 0, onset, recovery);
    if (pilot.exposure >= 1) { pilot.out = past; pilot.outFor = 0; }
  }

  // Vision: held fully black (G-LOC) or fully red (redout) while out, otherwise follows the g.
  const target = visionTargets(nz);
  if (pilot.out === 'gloc') target.grey = 1;
  if (pilot.out === 'redout') target.red = 1;
  for (const key of ['grey', 'red']) pilot[key] = approach(pilot[key], target[key], onset, recovery);
  return pilot;
}

/** The controls the aircraft receives: the pilot's own, or hands off while out of action. */
export function pilotControls(pilot, controls) {
  if (!pilot?.out) return controls;
  return { ...controls, pitch: 0, roll: 0, yaw: 0, brake: 0, brakeLeft: 0, brakeRight: 0 };
}
