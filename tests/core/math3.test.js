import { describe, it, expect } from 'vitest';
import { vec, rotate, rotateInv, qFromHeadingPitchBank, qIntegrate, quat, length, interpTable } from '../../src/core/math3.js';

const close = (a, b, eps = 1e-9) => {
  expect(a.x).toBeCloseTo(b.x, 6);
  expect(a.y).toBeCloseTo(b.y, 6);
  expect(a.z).toBeCloseTo(b.z, 6);
};

describe('math3: axes and rotations', () => {
  it('heading 0 points the nose north (world -Z), heading 90° east (+X)', () => {
    close(rotate(qFromHeadingPitchBank(0, 0, 0), vec(1, 0, 0)), vec(0, 0, -1));
    close(rotate(qFromHeadingPitchBank(Math.PI / 2, 0, 0), vec(1, 0, 0)), vec(1, 0, 0));
  });
  it('positive pitch raises the nose; positive bank lowers the right wing', () => {
    expect(rotate(qFromHeadingPitchBank(0, 0.3, 0), vec(1, 0, 0)).y).toBeCloseTo(Math.sin(0.3), 9);
    expect(rotate(qFromHeadingPitchBank(0, 0, 0.3), vec(0, 0, 1)).y).toBeCloseTo(-Math.sin(0.3), 9);
  });
  it('rotateInv undoes rotate', () => {
    const q = qFromHeadingPitchBank(1.1, -0.4, 0.7);
    close(rotateInv(q, rotate(q, vec(1, 2, 3))), vec(1, 2, 3));
  });
  it('integrating a constant roll rate for 1 s rolls by that angle and keeps unit length', () => {
    let q = quat();
    for (let i = 0; i < 1200; i += 1) q = qIntegrate(q, vec(0.5, 0, 0), 1 / 1200);
    const right = rotate(q, vec(0, 0, 1));
    expect(right.y).toBeCloseTo(-Math.sin(0.5), 4);
    expect(length(rotate(q, vec(1, 0, 0)))).toBeCloseTo(1, 9);
  });
  it('interpolates tables and clamps at the ends', () => {
    const t = [[0, 10], [10, 20]];
    expect(interpTable(t, 5)).toBe(15);
    expect(interpTable(t, -1)).toBe(10);
    expect(interpTable(t, 99)).toBe(20);
  });
});
