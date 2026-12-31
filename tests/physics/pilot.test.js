import { describe, it, expect } from 'vitest';
import { createPilot, updatePilot, visionTargets, pilotControls, VISION } from '../../src/physics/pilot.js';

const hold = (pilot, nz, seconds, dt = 1 / 120) => {
  for (let t = 0; t < seconds - 1e-9; t += dt) updatePilot(pilot, nz, dt);
  return pilot;
};

describe('pilot g tolerance (D15, D44, D64)', () => {
  it('greys from +5 g to full blackout at +6 g; reddens from -2 g to full redout at -3 g', () => {
    expect(visionTargets(1)).toEqual({ grey: 0, red: 0 });
    expect(visionTargets(5).grey).toBe(0);
    expect(visionTargets(5.5).grey).toBeCloseTo(0.5, 9);
    expect(visionTargets(6).grey).toBe(1);
    expect(visionTargets(-2).red).toBe(0);
    expect(visionTargets(-2.5).red).toBeCloseTo(0.5, 9);
    expect(visionTargets(-3).red).toBe(1);
  });
  it('blackout builds over the onset time and clears over the recovery time', () => {
    const p = hold(createPilot(), 6.3, VISION.onsetSeconds / 2); // past blackout, short of G-LOC
    expect(p.grey).toBeGreaterThan(0.4);
    expect(p.grey).toBeLessThan(0.6);
    hold(p, 6.3, VISION.onsetSeconds);
    expect(p.grey).toBe(1);
    expect(p.out).toBeNull(); // blacked out but still conscious: still flying
    hold(p, 1, VISION.recoverySeconds / 2);
    expect(p.grey).toBeGreaterThan(0.4);
    hold(p, 1, VISION.recoverySeconds);
    expect(p.grey).toBe(0);
  });
  it('a brief pull past +6.7 g greys the view but does not knock the pilot out', () => {
    const p = hold(createPilot(), 7.2, 1);
    expect(p.grey).toBeGreaterThan(0.2);
    expect(p.out).toBeNull();
    hold(p, 1, 5);
    hold(p, 7.2, VISION.onsetSeconds * 0.9); // exposure faded in between, so not out yet
    expect(p.out).toBeNull();
  });
  it('held past +6.7 g the pilot loses consciousness, and comes round 12 s after the g eases', () => {
    const p = hold(createPilot(), 7.2, VISION.onsetSeconds + 0.05);
    expect(p.out).toBe('gloc');
    hold(p, 7.2, 5); // still pulling: the recovery clock does not start
    expect(p.out).toBe('gloc');
    hold(p, 1, VISION.unconsciousSeconds - 0.5);
    expect(p.out).toBe('gloc');
    expect(p.grey).toBe(1);
    hold(p, 1, 1);
    expect(p.out).toBeNull();
    hold(p, 1, VISION.recoverySeconds);
    expect(p.grey).toBe(0);
  });
  it('held beyond -3 g the pilot is incapacitated; at exactly -3 g only redded out', () => {
    const a = hold(createPilot(), -3, VISION.onsetSeconds + 0.5);
    expect(a.red).toBe(1);
    expect(a.out).toBeNull();
    const b = hold(createPilot(), -3.5, VISION.onsetSeconds + 0.05);
    expect(b.out).toBe('redout');
    expect(b.grey).toBe(0);
    hold(b, 1, VISION.unconsciousSeconds + 0.1);
    expect(b.out).toBeNull();
  });
  it('an unconscious pilot lets go of the stick, rudder and brakes; levers stay where they were', () => {
    const controls = { pitch: 1, roll: -0.5, yaw: 0.3, brake: 1, brakeLeft: 1, brakeRight: 0, throttle: 0.8, pitchTrim: 0.2, flaps: 0.5 };
    expect(pilotControls(createPilot(), controls)).toBe(controls);
    const out = pilotControls(hold(createPilot(), 7.2, VISION.onsetSeconds + 0.05), controls);
    expect(out).toMatchObject({ pitch: 0, roll: 0, yaw: 0, brake: 0, brakeLeft: 0, brakeRight: 0, throttle: 0.8, pitchTrim: 0.2, flaps: 0.5 });
  });
});
