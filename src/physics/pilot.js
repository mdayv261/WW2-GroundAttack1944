// The pilot's tolerance of g, without a g-suit (product owner's figures, D15): vision greys as g
// builds towards +6 g and blacks out at +6 g; negative g reddens it, redout at -2 g. The effect
// takes a few seconds to build and to clear, as blood takes time to drain and return. Player and
// AI pilots share this state: an AI pilot blacked out cannot see either (D3).

import { PILOT_LIMITS } from './structure.js';

/** Onset and recovery (estimates; the product owner may adjust them after flying, D37). */
export const VISION = Object.freeze({
  greyMargin: 1.5, // greying starts this many g below the blackout limit
  redMargin: 1, // reddening starts this many g above (less negative than) the redout limit
  onsetSeconds: 3, // time to reach the full effect when held past the limit
  recoverySeconds: 4, // time to clear fully once the g is relieved
});

export function createPilot() {
  return { grey: 0, red: 0 };
}

/** How far towards full effect the g asks for, 0..1, for blackout (grey) and redout (red). */
export function visionTargets(nz) {
  const greyStart = PILOT_LIMITS.blackout - VISION.greyMargin;
  const redStart = PILOT_LIMITS.redout + VISION.redMargin;
  return {
    grey: Math.min(1, Math.max(0, (nz - greyStart) / VISION.greyMargin)),
    red: Math.min(1, Math.max(0, (redStart - nz) / VISION.redMargin)),
  };
}

/** Advance the pilot's vision by dt seconds at load factor nz. */
export function updatePilot(pilot, nz, dt) {
  const target = visionTargets(nz);
  for (const key of ['grey', 'red']) {
    const rate = target[key] > pilot[key] ? 1 / VISION.onsetSeconds : 1 / VISION.recoverySeconds;
    const stepSize = rate * dt;
    pilot[key] += Math.max(-stepSize, Math.min(stepSize, target[key] - pilot[key]));
  }
  return pilot;
}
