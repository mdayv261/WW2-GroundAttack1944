// Runs the validation cases (src/aircraft/validationCases.js) through the performance solver and
// reports each row with its error. Used by scripts/validate.mjs and tests/physics/validation.test.js.

import { levelSpeed, bestClimb, timeToHeight, serviceCeiling, stallSpeed } from './performance.js';
import { scriptedTakeoff } from './scriptedPilot.js';
import { minControlSpeed, minSingleEngineSpeed, engineOutSpeed } from './engineOut.js';

const takeoffCache = new WeakMap(); // one scripted take-off per case and model

/** Mike's acceptance band (brief section 9): within 10% for speed, climb, stall and ceiling. */
export const TOLERANCE = 0.10;
/** Calibration points must reproduce their source closely. */
export const CALIBRATION_TOLERANCE = 0.01;

export function modelValue(model, c, p) {
  switch (p.kind) {
    case 'speed': return levelSpeed(model, p.altitude, c.mass, c.setting, c.stores ?? []);
    case 'climb': return bestClimb(model, p.altitude, c.mass, c.setting, c.stores ?? []).rate;
    case 'time': return timeToHeight(model, p.altitude, c.mass, c.setting, 100, c.stores ?? []);
    case 'ceiling': return serviceCeiling(model, c.mass, c.setting, c.stores ?? []);
    case 'stall': return stallSpeed(model, c.mass, p.flaps ?? 0);
    case 'vmc': return minControlSpeed(model, p.altitude ?? 0, c.mass, { setting: c.setting });
    case 'minOneEngine': return minSingleEngineSpeed(model, p.altitude ?? 0, c.mass, { setting: c.setting });
    case 'oneEngineSpeed': return engineOutSpeed(model, p.altitude, c.mass, { setting: c.setting });
    case 'takeoffRun': return takeoff(model, c).groundRun;
    case 'takeoff20': return takeoff(model, c).distance20;
    default: throw new Error(`unknown validation kind ${p.kind}`);
  }
}

function takeoff(model, c) {
  let byCase = takeoffCache.get(model);
  if (!byCase) takeoffCache.set(model, (byCase = new Map()));
  if (!byCase.has(c)) byCase.set(c, scriptedTakeoff(model, { mass: c.mass, setting: c.setting }));
  return byCase.get(c);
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
        calibration: p.calibration ?? false, estimateTarget: Boolean(p.estimateTarget), decision: p.decision, reportOnly: p.reportOnly,
        pass: error !== null && Math.abs(error) <= tol,
      });
    }
  }
  return rows;
}
