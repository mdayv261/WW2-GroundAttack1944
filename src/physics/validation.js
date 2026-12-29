// Runs the validation cases (src/aircraft/validationCases.js) through the performance solver and
// reports each row with its error. Used by scripts/validate.mjs and tests/physics/validation.test.js.

import { levelSpeed, bestClimb, timeToHeight, serviceCeiling, stallSpeed } from './performance.js';

/** Mike's acceptance band (brief section 9): within 10% for speed, climb, stall and ceiling. */
export const TOLERANCE = 0.10;
/** Calibration points must reproduce their source closely. */
export const CALIBRATION_TOLERANCE = 0.01;

export function modelValue(model, c, p) {
  switch (p.kind) {
    case 'speed': return levelSpeed(model, p.altitude, c.mass, c.setting, c.stores ?? []);
    case 'climb': return bestClimb(model, p.altitude, c.mass, c.setting).rate;
    case 'time': return timeToHeight(model, p.altitude, c.mass, c.setting);
    case 'ceiling': return serviceCeiling(model, c.mass, c.setting);
    case 'stall': return stallSpeed(model, c.mass, p.flaps ?? 0);
    default: throw new Error(`unknown validation kind ${p.kind}`);
  }
}

/** All rows for one aircraft: { source, label, kind, altitude, target, model, error, pass, ... }. */
export function validateAircraft(model, cases) {
  const rows = [];
  for (const c of cases) {
    for (const p of c.points) {
      const value = modelValue(model, c, p);
      const error = value === null ? null : (value - p.value) / p.value;
      const tol = p.calibration ? CALIBRATION_TOLERANCE : TOLERANCE;
      rows.push({
        source: c.source, label: c.label, setting: c.setting, mass: c.mass, kind: p.kind,
        altitude: p.altitude, flaps: p.flaps, target: p.value, model: value, error,
        calibration: p.calibration ?? false, estimateTarget: Boolean(p.estimateTarget), decision: p.decision,
        pass: error !== null && Math.abs(error) <= tol,
      });
    }
  }
  return rows;
}
