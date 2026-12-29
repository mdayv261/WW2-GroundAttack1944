// The Phase 1 exit check: every sourced performance figure is matched within the product owner's
// 10% band (calibration points within 1%). Rows awaiting a decision are listed, not counted.

import { describe, it, expect } from 'vitest';
import { AIRCRAFT } from '../../src/aircraft/index.js';
import { validationCases } from '../../src/aircraft/validationCases.js';
import { buildModel } from '../../src/physics/aircraftModel.js';
import { validateAircraft } from '../../src/physics/validation.js';

describe.each(Object.keys(AIRCRAFT))('validation: %s', (id) => {
  const rows = validateAircraft(buildModel(AIRCRAFT[id]), validationCases[id]);
  it.each(rows.filter((r) => !r.decision && !r.reportOnly).map((r) => [`${r.source} ${r.kind} ${r.altitude ?? ''} ${r.label}`, r]))('%s', (_, r) => {
    expect(r.model, 'no solution').not.toBeNull();
    expect(r.pass, `error ${(r.error * 100).toFixed(1)}%`).toBe(true);
  });
  it('covers speed and ceiling, and climb or time to height', () => {
    const kinds = new Set(rows.map((r) => r.kind));
    expect(kinds.has('speed')).toBe(true);
    expect(kinds.has('ceiling')).toBe(true);
    expect(kinds.has('climb') || kinds.has('time')).toBe(true);
  });
});
