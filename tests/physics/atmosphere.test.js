import { describe, it, expect } from 'vitest';
import { atmosphere, pressureAltitude, equivalentAirspeed } from '../../src/physics/atmosphere.js';

// ICAO standard atmosphere table values.
const TABLE = [
  { h: 0, T: 288.15, p: 101325, rho: 1.2250, a: 340.29 },
  { h: 5000, T: 255.65, p: 54020, rho: 0.73612, a: 320.53 },
  { h: 11000, T: 216.65, p: 22632, rho: 0.36392, a: 295.07 },
  { h: 15000, T: 216.65, p: 12045, rho: 0.19367, a: 295.07 },
];

describe('International Standard Atmosphere', () => {
  it.each(TABLE)('matches the table at $h m', (row) => {
    const air = atmosphere(row.h);
    expect(air.temperature).toBeCloseTo(row.T, 2);
    expect(air.pressure / row.p).toBeCloseTo(1, 3);
    expect(air.density / row.rho).toBeCloseTo(1, 3);
    expect(air.speedOfSound).toBeCloseTo(row.a, 1);
  });
  it('pressure altitude inverts the pressure', () => {
    for (const h of [0, 1234, 6000, 11000, 13500]) expect(pressureAltitude(atmosphere(h).pressure)).toBeCloseTo(h, 3);
  });
  it('equivalent airspeed equals true airspeed at sea level and is lower aloft', () => {
    expect(equivalentAirspeed(100, 0)).toBeCloseTo(100, 6);
    expect(equivalentAirspeed(100, 6000)).toBeLessThan(80);
  });
});
