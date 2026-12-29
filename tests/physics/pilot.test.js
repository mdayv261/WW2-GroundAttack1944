import { describe, it, expect } from 'vitest';
import { createPilot, updatePilot, visionTargets, VISION } from '../../src/physics/pilot.js';

const hold = (pilot, nz, seconds, dt = 1 / 120) => {
  for (let t = 0; t < seconds; t += dt) updatePilot(pilot, nz, dt);
  return pilot;
};

describe('pilot g tolerance (D15)', () => {
  it('no effect in normal flight, greying from 4.5 g, full blackout asked at +6 g, redout at -2 g', () => {
    expect(visionTargets(1)).toEqual({ grey: 0, red: 0 });
    expect(visionTargets(4.5).grey).toBe(0);
    expect(visionTargets(5.25).grey).toBeCloseTo(0.5, 9);
    expect(visionTargets(6).grey).toBe(1);
    expect(visionTargets(-1).red).toBe(0);
    expect(visionTargets(-2).red).toBe(1);
  });
  it('blackout builds over the onset time and clears over the recovery time', () => {
    const p = hold(createPilot(), 7, VISION.onsetSeconds / 2);
    expect(p.grey).toBeGreaterThan(0.4);
    expect(p.grey).toBeLessThan(0.6);
    hold(p, 7, VISION.onsetSeconds);
    expect(p.grey).toBe(1);
    hold(p, 1, VISION.recoverySeconds / 2);
    expect(p.grey).toBeGreaterThan(0.4);
    hold(p, 1, VISION.recoverySeconds);
    expect(p.grey).toBe(0);
  });
  it('a short pull past +6 g only greys the vision', () => {
    const p = hold(createPilot(), 7, 1);
    expect(p.grey).toBeLessThan(0.4);
    expect(p.grey).toBeGreaterThan(0.2);
  });
  it('negative g reddens the vision', () => {
    const p = hold(createPilot(), -3, VISION.onsetSeconds + 0.1);
    expect(p.red).toBe(1);
    expect(p.grey).toBe(0);
  });
});
