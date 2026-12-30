// Hawker Typhoon Mk Ib (Napier Sabre IIA, four-blade propeller).
// Figures: docs/AIRCRAFT_DATA.md, section "Hawker Typhoon Mk Ib".

import { UNIT } from '../core/units.js';
import { sourced, estimate, calibrated } from './common.js';
import { CALIBRATION } from './calibration.js';

const HP = UNIT.HP;
const CAL = CALIBRATION.typhoon1b;

export const typhoon1b = {
  id: 'typhoon1b',
  name: 'Hawker Typhoon Mk Ib',
  side: 'Allied',
  nation: 'GB',
  mass: {
    reference: sourced(11400 * UNIT.LB, 'S24', 'Gross weight'),
    empty: sourced(8840 * UNIT.LB, 'S24'),
    fuel: estimate(510, 'S44 game value 0.51 t (D13)'),
  },
  dimensions: {
    span: sourced(12.67, 'S24'),
    length: sourced(9.74, 'S24'),
    wingArea: sourced(279 * UNIT.SQFT, 'S24'),
  },
  wing: {
    clMax: estimate(1.45, 'Thick NACA 22-series wing, clean; checked against S24\'s 88 mph stall'),
    cd0: calibrated(CAL.cd0, 'S24: 422 mph at 12,500 ft, Sabre IIA, 11,400 lb'),
  },
  tail: {
    horizontalIncidence: calibrated(CAL.tailIncidence, 'Rigging (D46): the tailplane setting at which level flight at 350 km/h indicated, 3,000 m, needs no elevator trim'),
  },
  flaps: {
    maxAngle: estimate(60 * UNIT.DEG, 'Split flaps; no Typhoon figure found in an allowed source. Typical fully-down angle of a split landing flap'),
    takeoffAngle: estimate(20 * UNIT.DEG, 'Take-off flap setting not found in an allowed source; a third of travel'),
    speedLimits: estimate([[20 * UNIT.DEG, 450 * UNIT.KMH], [60 * UNIT.DEG, 320 * UNIT.KMH]], 'Landing flaps 320 km/h IAS from S44 (game website, D13); take-off setting not given, 450 km/h estimated between the Bf 109 and P-47 figures'),
  },
  engine: {
    name: 'Napier Sabre IIA',
    reduction: estimate(0.274, 'Sabre II production reduction gear 0.274:1 (S32 lists it for the Sabre II)'),
    rotation: estimate(1, 'Propeller turns clockwise seen from behind; not found'),
    sfc: estimate(0.33 / 3.6e6, 'Fuel use 0.33 kg/kWh at high power; not found'),
    ratings: {
      combat: {
        rpm: sourced(3700, 'S24', 'F.S. supercharger climb at 3,700 rpm'),
        boost: sourced(101325 + 9 * UNIT.PSI, 'S32', 'Maximum boost +9 lb/sq in (gauge, above one standard atmosphere)'),
        power: [
          sourced([0, 2180 * HP], 'S24'),
          estimate([1500, 2180 * HP], 'Sabre IIA power against height not found: rated power assumed held to a medium-supercharger (M.S.) full-throttle height of 1,500 m'),
          calibrated([3350, CAL.fsPower], 'S24: 2,740 ft/min at 14,300 ft in F.S. gear; the F.S. full-throttle height (estimate) is set so the speed peak with ram falls at S24\'s 12,500 ft'),
        ],
      },
    },
  },
  propeller: {
    diameter: estimate(14 * UNIT.FT, 'Diameter not found; typical four-blade de Havilland/Rotol propeller of the period'),
    blades: sourced(4, 'S24'),
  },
  gear: { track: sourced(13 * UNIT.FT + 6.75 * UNIT.IN, 'S24', 'Wide track of 13 ft 6 3/4 in'), cgHeight: estimate(1.8, 'Tall undercarriage under a thick wing; not found') },
  compressibility: { mcrit: estimate(0.7, 'Critical Mach number not found; thick wing section, low figure; S44 game Mach limit 0.81') },
  structure: {
    breakPositive: estimate(11, 'S44 game value ≈ +11 g (D13, D15)'),
    breakNegative: estimate(-6, 'S44 game value ≈ -6 g (D13, D15)'),
  },
};
