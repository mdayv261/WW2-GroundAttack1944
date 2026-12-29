import { describe, it, expect } from 'vitest';
import { needleAngle, altimeterAngles } from '../../src/ui/gauges.js';
import { BOOST_DIALS, attitude } from '../../src/ui/instruments.js';
import { qFromHeadingPitchBank } from '../../src/core/math3.js';
import { UNIT } from '../../src/core/units.js';

describe('gauge maths', () => {
  it('maps a value onto the dial sweep and clamps at the stops', () => {
    expect(needleAngle(0, 0, 100, -1, 2)).toBe(-1);
    expect(needleAngle(50, 0, 100, -1, 2)).toBe(0);
    expect(needleAngle(150, 0, 100, -1, 2)).toBe(1);
  });
  it('altimeter: long hand one turn per 1,000, short hand one turn per 10,000', () => {
    const a = altimeterAngles(2500, 1000);
    expect(a.long).toBeCloseTo(Math.PI, 9);
    expect(a.short).toBeCloseTo(0.25 * 2 * Math.PI, 9);
  });
  it('boost dials read in Hg, RAF lb/sq in (gauge) and ata', () => {
    expect(BOOST_DIALS.inHg.from(70 * UNIT.INHG)).toBeCloseTo(70, 6);
    expect(BOOST_DIALS.lb.from(101325 + 9 * UNIT.PSI)).toBeCloseTo(9, 6);
    expect(BOOST_DIALS.ata.from(1.42 * UNIT.ATA)).toBeCloseTo(1.42, 6);
  });
  it('attitude reads heading, pitch and bank back from the orientation', () => {
    const a = attitude(qFromHeadingPitchBank((90 * Math.PI) / 180, 0.2, -0.3));
    expect(a.heading).toBeCloseTo(90, 6);
    expect(a.pitch).toBeCloseTo(0.2, 6);
    expect(a.bank).toBeCloseTo(-0.3, 6);
  });
});
