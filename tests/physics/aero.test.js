import { describe, it, expect } from 'vitest';
import { liftSlope, liftCurve } from '../../src/physics/aero.js';

const s = { slope: 4.5, alpha0: -0.025, clMax: 1.45, clMin: -1.16 };
const DEG = Math.PI / 180;

describe('lift curve', () => {
  it('finite wings have less lift slope than 2π, approaching it at high aspect ratio', () => {
    expect(liftSlope(6)).toBeLessThan(2 * Math.PI);
    expect(liftSlope(6)).toBeGreaterThan(4);
    expect(liftSlope(50)).toBeGreaterThan(liftSlope(6));
  });
  it('is straight at small angles with the given slope', () => {
    expect(liftCurve(s, 2 * DEG).cl).toBeCloseTo(s.slope * (2 * DEG - s.alpha0), 9);
  });
  it('reaches exactly CLmax, then loses lift past the stall', () => {
    let best = 0;
    for (let a = 0; a < 30 * DEG; a += 0.05 * DEG) best = Math.max(best, liftCurve(s, a).cl);
    expect(best).toBeCloseTo(s.clMax, 3);
    expect(liftCurve(s, 25 * DEG).cl).toBeLessThan(0.8 * s.clMax);
    expect(liftCurve(s, 25 * DEG).stalled).toBe(1);
    expect(liftCurve(s, 25 * DEG).cdStall).toBeGreaterThan(0.3);
  });
  it('stalls negative at the negative limit', () => {
    let worst = 0;
    for (let a = 0; a > -30 * DEG; a -= 0.05 * DEG) worst = Math.min(worst, liftCurve(s, a).cl);
    expect(worst).toBeCloseTo(s.clMin, 3);
  });
});
