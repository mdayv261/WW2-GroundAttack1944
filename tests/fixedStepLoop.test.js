import { describe, it, expect } from 'vitest';
import { createFixedStepLoop } from '../src/core/fixedStepLoop.js';
import { PHYSICS_RATE_HZ, PHYSICS_STEP_S, MAX_STEPS_PER_FRAME } from '../src/core/constants.js';

function runFor(seconds, frameRateHz) {
  const dts = [];
  const loop = createFixedStepLoop({ step: (dt) => dts.push(dt) });
  const frames = Math.round(seconds * frameRateHz);
  for (let i = 0; i < frames; i += 1) loop.advance(1 / frameRateHz);
  return { loop, dts };
}

describe('fixed-step loop', () => {
  it('runs physics at 120 Hz', () => {
    expect(PHYSICS_RATE_HZ).toBe(120);
    expect(PHYSICS_STEP_S).toBeCloseTo(1 / 120, 12);
  });

  it.each([30, 60, 75, 144])('runs 120 equal steps per second at %i frames/s', (fps) => {
    const { loop, dts } = runFor(10, fps);
    // Floating-point leftovers can hold back the very last step; never more than one.
    expect(loop.totalSteps).toBeGreaterThanOrEqual(1199);
    expect(loop.totalSteps).toBeLessThanOrEqual(1200);
    expect(dts.every((dt) => dt === PHYSICS_STEP_S)).toBe(true);
  });

  it('caps catch-up after a stall and drops the rest', () => {
    const loop = createFixedStepLoop({ step: () => {} });
    const result = loop.advance(2.0); // a 2-second freeze
    expect(result.steps).toBe(MAX_STEPS_PER_FRAME);
    expect(result.droppedSeconds).toBeGreaterThan(1.8);
    expect(result.alpha).toBeGreaterThanOrEqual(0);
    expect(result.alpha).toBeLessThan(1);
  });

  it('gives a blend fraction between 0 and 1', () => {
    const loop = createFixedStepLoop({ step: () => {} });
    const r = loop.advance(PHYSICS_STEP_S * 2.5);
    expect(r.steps).toBe(2);
    expect(r.alpha).toBeCloseTo(0.5, 6);
  });

  it('ignores negative frame times', () => {
    const loop = createFixedStepLoop({ step: () => {} });
    expect(loop.advance(-1).steps).toBe(0);
  });
});
