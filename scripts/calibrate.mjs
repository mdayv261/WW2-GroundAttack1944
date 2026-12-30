// Fits the calibrated values (src/aircraft/calibration.js) and rewrites that file. Each value is
// fitted to the one validation point marked `calibration: '<name>'` in validationCases.js:
//   cd0          zero-lift drag coefficient, to a level speed;
//   fsPower      Typhoon Sabre power at the F.S. full-throttle height, to a climb rate;
//   speedLoss    Me 262 jet thrust loss with forward speed, to the sea-level top speed;
//   dropTankDragArea  Mosquito drop tanks, to the speed difference with and without them;
// plus the Bf 109 gondola drag area, so two underwing guns cost 7 mph at top speed (S10), and
//   tailIncidence  each tailplane's rigging, so level cruise needs no elevator trim (D46).
// Values that affect each other are fitted in turn, three rounds. Run: npm run calibrate.

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { AIRCRAFT } from '../src/aircraft/index.js';
import { CALIBRATION } from '../src/aircraft/calibration.js';
import { validationCases } from '../src/aircraft/validationCases.js';
import { buildModel } from '../src/physics/aircraftModel.js';
import { levelSpeed, cruiseTrim } from '../src/physics/performance.js';
import { modelValue } from '../src/physics/validation.js';
import { UNIT } from '../src/core/units.js';

const OUT = fileURLToPath(new URL('../src/aircraft/calibration.js', import.meta.url));

/** Bisection: find x in [lo, hi] where f(x) = target. `rising` says whether f grows with x. */
function solve(f, target, lo, hi, rising) {
  for (let i = 0; i < 50; i += 1) {
    const mid = (lo + hi) / 2;
    if ((f(mid) < target) === rising) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

/** How each named value is applied to a built model, its search range, and its direction. */
const APPLY = {
  cd0: { set: (m, x) => { m.cd0 = x; }, lo: 0.005, hi: 0.06, digits: 5 },
  fsPower: {
    set: (m, x) => { const t = m.engine.ratings.combat.power; t[t.length - 1] = [t[t.length - 1][0], x]; },
    lo: 5e5, hi: 2.5e6, digits: 0,
  },
  speedLoss: { set: (m, x) => { m.engine.speedLoss = x; }, lo: 0, hi: 1.5, digits: 4 },
  dropTankDragArea: { set: (m, x) => { m.stores.dropTanks.dragArea = x; }, lo: 0, hi: 1, digits: 4 },
  tailIncidence: { set: (m, x) => { m.surfaces.tail.incidence = x; }, digits: 5 },
};

const result = structuredClone(CALIBRATION);
const modelWith = (id) => {
  const m = buildModel(AIRCRAFT[id]);
  for (const [k, x] of Object.entries({ ...result.shared, ...result[id] })) APPLY[k]?.set(m, x);
  return m;
};

for (let round = 0; round < 3; round += 1) {
  for (const id of Object.keys(AIRCRAFT)) {
    for (const c of validationCases[id]) {
      for (const p of c.points.filter((q) => q.calibration)) {
        const how = APPLY[p.calibration];
        const f = (x) => {
          const m = modelWith(id);
          how.set(m, x);
          const v = modelValue(m, c, p);
          return v ?? 0;
        };
        // Direction: does the checked quantity rise with the value? Test the two ends.
        const rising = f(how.hi) > f(how.lo);
        const target = how.shared ? result.shared : result[id];
        target[p.calibration] = Number(solve(f, p.value, how.lo, how.hi, rising).toFixed(how.digits));
      }
    }
    // Pitch rigging: the tail angle the elevator supplies at cruise moves into the tailplane setting, so
    // the elevator (and trim) read zero there. The tail's angle of attack adds incidence and elevator.
    for (let k = 0; k < 3; k += 1) {
      const m = modelWith(id);
      const t = cruiseTrim(m);
      if (!t) throw new Error(`${id}: no level flight at the rigging condition`);
      result[id].tailIncidence = Number((m.surfaces.tail.incidence - t.elevator * m.controls.elevator).toFixed(APPLY.tailIncidence.digits));
    }
  }
}

// Gondola drag: 7 mph slower than the clean G-6 at its speed calibration point (S10).
{
  const model = modelWith('bf109g6');
  const h = 6500;
  const mass = 3200;
  const target = levelSpeed(model, h, mass, 'combat') - 7 * UNIT.MPH;
  const withArea = (area) => levelSpeed({ ...model, stores: { gondolas: { dragArea: area } } }, h, mass, 'combat', ['gondolas']) ?? 0;
  result.bf109g6.gondolaDragArea = Number(solve(withArea, target, 0, 0.5, false).toFixed(4));
}

for (const [id, v] of Object.entries(result)) console.log(id, JSON.stringify(v));
const body = Object.entries(result)
  .map(([id, v]) => `  ${id}: { ${Object.entries(v).map(([k, x]) => `${k}: ${x}`).join(', ')} },`)
  .join('\n');
writeFileSync(OUT, `// Values fitted by \`npm run calibrate\` (scripts/calibrate.mjs). Do not edit by hand: run the
// script, which rewrites this file. Each value is fitted to one sourced figure, named in the
// aircraft file where it is used; every other validation row stays an independent check.

export const CALIBRATION = {
${body}
};
`);
console.log(`wrote ${OUT}`);
