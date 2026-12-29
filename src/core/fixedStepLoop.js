// Fixed-step simulation loop.
//
// The screen redraws at whatever rate the computer manages (often 60 Hz, sometimes less), but
// physics must always advance in identical small steps so that the flight model behaves the same
// on every machine and in every test. Elapsed real time is poured into an "accumulator"; each
// time it holds a full step, one physics step runs. The leftover fraction (alpha, 0 to 1) tells
// the renderer how far to blend between the last two physics states for smooth motion.

import { PHYSICS_STEP_S, MAX_STEPS_PER_FRAME } from './constants.js';

/**
 * @param {object} options
 * @param {(dt: number) => void} options.step  advances the simulation by exactly dt seconds
 * @param {number} [options.stepSeconds]       fixed step length (default: the 120 Hz step)
 * @param {number} [options.maxStepsPerFrame]  catch-up cap after a stall
 */
export function createFixedStepLoop({
  step,
  stepSeconds = PHYSICS_STEP_S,
  maxStepsPerFrame = MAX_STEPS_PER_FRAME,
}) {
  let accumulator = 0;
  let totalSteps = 0;

  /**
   * Feed in the real time since the last frame.
   * @param {number} frameSeconds
   * @returns {{ steps: number, alpha: number, droppedSeconds: number }}
   */
  function advance(frameSeconds) {
    accumulator += Math.max(0, frameSeconds);

    let steps = 0;
    while (accumulator >= stepSeconds && steps < maxStepsPerFrame) {
      step(stepSeconds);
      accumulator -= stepSeconds;
      steps += 1;
    }

    // After a stall, throw away whatever could not be caught up, keeping only the part of one
    // step, so the next frame starts fresh instead of trying to run seconds of physics at once.
    let droppedSeconds = 0;
    if (accumulator >= stepSeconds) {
      const keep = accumulator % stepSeconds;
      droppedSeconds = accumulator - keep;
      accumulator = keep;
    }

    totalSteps += steps;
    return { steps, alpha: accumulator / stepSeconds, droppedSeconds };
  }

  return {
    advance,
    get totalSteps() {
      return totalSteps;
    },
  };
}
