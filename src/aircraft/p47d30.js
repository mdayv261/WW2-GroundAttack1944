// Republic P-47D-30 Thunderbolt (R-2800-59, turbocharged, water injection, dive-recovery flaps), D14.
// Figures: docs/AIRCRAFT_DATA.md, section "Republic P-47D Thunderbolt".

import { UNIT } from '../core/units.js';
import { sourced, estimate, calibrated } from './common.js';
import { CALIBRATION } from './calibration.js';

const HP = UNIT.HP;
const CAL = CALIBRATION.p47d30;

export const p47d30 = {
  id: 'p47d30',
  name: 'Republic P-47D-30 Thunderbolt',
  side: 'Allied',
  nation: 'US',
  mass: {
    reference: sourced(13230 * UNIT.LB, 'S23', 'Gross weight (D-40 specification)'),
    empty: sourced(10000 * UNIT.LB, 'S23'),
    fuel: estimate(1030, 'S41 game value 1.03 t (D13)'),
  },
  dimensions: {
    span: sourced(12.43, 'S23'),
    length: sourced(11.02, 'S23'),
    wingArea: sourced(300 * UNIT.SQFT, 'S17'),
  },
  wing: {
    clMax: estimate(1.4, 'No sourced stall speed for the P-47; typical clean maximum lift of a 1940s fighter wing. Gives about 111 mph clean at 13,230 lb; accepted by the product owner (D30)'),
    cd0: calibrated(CAL.cd0, 'S23: 430 mph at 25,400 ft, military power, 13,230 lb'),
  },
  tail: {
    horizontalIncidence: calibrated(CAL.tailIncidence, 'Rigging (D46): the tailplane setting at which level flight at 350 km/h indicated, 3,000 m, needs no elevator trim'),
  },
  flaps: {
    maxAngle: sourced(40 * UNIT.DEG, 'S17', 'Landing flaps about 40° fully down, read from Fig. 18 (approach condition); blow-up flaps that close as speed rises above about 145 mph'),
    takeoffAngle: estimate(20 * UNIT.DEG, 'Take-off flap setting not found; half travel, the usual intermediate setting'),
    speedLimits: estimate([[20 * UNIT.DEG, 469 * UNIT.KMH], [40 * UNIT.DEG, 320 * UNIT.KMH]], 'S41 (game website, D13): take-off flaps 469 km/h, landing 320 km/h IAS. No period figure found'),
    blowUp: sourced({ fullTo: 145 * UNIT.MPH, at: 175 * UNIT.MPH, angleAt: 28 * UNIT.DEG }, 'S17', 'Blow-up flaps: fully down (about 40°) up to about 145 mph IAS, about 28° at 175 mph (Fig. 18); taken to keep closing at the same rate above that (estimate)'),
  },
  engine: {
    name: 'Pratt & Whitney R-2800-59',
    reduction: estimate(0.45, 'Propeller to crankshaft speed ratio; not found'),
    rotation: estimate(1, 'Propeller turns clockwise seen from behind; not found'),
    sfc: estimate(0.33 / 3.6e6, 'Fuel use 0.33 kg/kWh for a turbocharged radial at high power; not found'),
    lapse: estimate(1.0, 'Exhaust-driven turbocharger: above its critical height power falls in proportion to air density'),
    ratings: {
      combat: {
        rpm: sourced(2700, 'S23'),
        boost: sourced(65 * UNIT.INHG, 'S23', '65 inHg without water injection'),
        power: sourced([[0, 2000 * HP], [7620, 2000 * HP]], 'S23', 'Military 2,000 hp held by the turbocharger to 25,000 ft'),
      },
      boost: {
        rpm: sourced(2700, 'S23'),
        boost: sourced(70 * UNIT.INHG, 'S23', '70 inHg with water injection'),
        power: [
          sourced([0, 2300 * HP], 'S23', 'With water injection'),
          estimate([6700, 2300 * HP], 'Turbocharger critical height with water injection not found; set so the speed peak with ram falls near S23\'s 23,200 ft'),
        ],
      },
    },
  },
  propeller: { diameter: sourced(13 * UNIT.FT, 'S23'), blades: sourced(4, 'S17') },
  gear: { track: estimate(4.7, 'Wide-track undercarriage; width not found'), cgHeight: estimate(2.0, 'Long legs for the 13 ft propeller; not found') },
  compressibility: {
    mcrit: estimate(0.72, 'Critical Mach number not found; thick-section wing, typical figure'),
    diveFlapRelief: estimate(0.8, 'Share of the compressibility nose-down tuck removed by the dive-recovery flaps'),
    diveFlapDrag: estimate(0.012, 'Drag coefficient of the extended dive-recovery flaps, on wing area'),
  },
  structure: {
    breakPositive: estimate(12, 'S41 game value ≈ +12 g (D13, D15)'),
    breakNegative: estimate(-5, 'S41 game value ≈ -5 g (D13, D15)'),
  },
};
